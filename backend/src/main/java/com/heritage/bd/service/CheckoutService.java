package com.heritage.bd.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heritage.bd.entity.*;
import com.heritage.bd.exception.ApiException;
import com.heritage.bd.exception.BdOnlyRestrictionException;
import com.heritage.bd.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.Year;
import java.util.*;

@Service
public class CheckoutService {
  private static final Set<String> BD_DIVISIONS = Set.of(
      "Dhaka", "Chattogram", "Rajshahi", "Khulna",
      "Barishal", "Sylhet", "Rangpur", "Mymensingh"
  );

  private record GatewayMeta(String provider, String prefix, String status) {}

  private static final Map<String, GatewayMeta> PAYMENT_PROVIDERS = Map.of(
      "BKASH", new GatewayMeta("bKash Merchant Gateway", "BKS", "PAID"),
      "NAGAD", new GatewayMeta("Nagad Digital Payment", "NGD", "PAID"),
      "ROCKET", new GatewayMeta("DBBL Rocket Mobile Banking", "RKT", "PAID"),
      "BD_CARD", new GatewayMeta("SSLCommerz Bangladesh Card", "SSL", "PAID"),
      "COD", new GatewayMeta("Dhaka Heritage Courier COD", "COD", "PENDING_COD")
  );

  private static final SecureRandom RANDOM = new SecureRandom();
  private final ObjectMapper objectMapper;
  private final SessionRegionService sessionService;
  private final CartService cartService;
  private final UserAddressRepository addressRepo;
  private final ShoppingCartRepository cartRepo;
  private final ProductRepository productRepo;
  private final OrderRepository orderRepo;
  private final OrderItemRepository orderItemRepo;
  private final PaymentTransactionRepository paymentRepo;

  public CheckoutService(
      ObjectMapper objectMapper,
      SessionRegionService sessionService,
      CartService cartService,
      UserAddressRepository addressRepo,
      ShoppingCartRepository cartRepo,
      ProductRepository productRepo,
      OrderRepository orderRepo,
      OrderItemRepository orderItemRepo,
      PaymentTransactionRepository paymentRepo) {
    this.objectMapper = objectMapper;
    this.sessionService = sessionService;
    this.cartService = cartService;
    this.addressRepo = addressRepo;
    this.cartRepo = cartRepo;
    this.productRepo = productRepo;
    this.orderRepo = orderRepo;
    this.orderItemRepo = orderItemRepo;
    this.paymentRepo = paymentRepo;
  }

  @Transactional
  public UserAddress createBdAddress(UserSession session, Map<String, Object> body) {
    String countryCode = String.valueOf(body.getOrDefault("countryCode", "BD")).trim().toUpperCase();
    sessionService.requireBangladeshAccess(session, countryCode);

    String recipientName = String.valueOf(body.getOrDefault("recipientName", "")).trim();
    String phone = AuthService.normalizeBdPhone(String.valueOf(body.getOrDefault("phone", "")));
    String division = String.valueOf(body.getOrDefault("division", "")).trim();
    String district = String.valueOf(body.getOrDefault("district", "")).trim();
    String postalCode = String.valueOf(body.getOrDefault("postalCode", "")).trim();
    String streetAddress = String.valueOf(body.getOrDefault("streetAddress", "")).trim();

    if (recipientName.isEmpty() || district.isEmpty() || streetAddress.isEmpty()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Recipient name, district, and street address are required.");
    }
    if (!BD_DIVISIONS.contains(division)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Please select a valid Bangladesh division.");
    }
    if (!AuthService.isValidBdPhone(phone)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Enter a valid Bangladesh phone number (e.g. 017XXXXXXXX).");
    }
    if (!postalCode.matches("\\d{4}")) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Bangladesh postal codes must be 4 digits (e.g. 1212).");
    }

    UserAddress addr = new UserAddress();
    addr.setUser(session.getUser());
    addr.setSessionToken(session.getSessionToken());
    addr.setRecipientName(recipientName);
    addr.setPhone(phone);
    addr.setDivision(division);
    addr.setDistrict(district);
    addr.setPostalCode(postalCode);
    addr.setStreetAddress(streetAddress);
    addr.setCountryCode("BD");
    addr.setIsDefault(1);
    return addressRepo.save(addr);
  }

  @Transactional
  @SuppressWarnings("unchecked")
  public Map<String, Object> checkout(UserSession session, Map<String, Object> body) {
    String deliveryCountry = String.valueOf(body.getOrDefault("deliveryCountryCode", "BD")).trim().toUpperCase();
    sessionService.requireBangladeshAccess(session, deliveryCountry);

    ShoppingCart cart = cartService.findActiveCart(session)
        .filter(c -> !c.getItems().isEmpty())
        .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Your Bangladesh shopping cart is empty."));

    String paymentMethod = String.valueOf(body.getOrDefault("paymentMethod", "")).trim().toUpperCase();
    GatewayMeta gateway = PAYMENT_PROVIDERS.get(paymentMethod);
    if (gateway == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Select a supported Bangladesh payment method (BKASH, NAGAD, ROCKET, BD_CARD, or COD).");
    }

    String payerPhoneRaw = body.get("payerPhone") != null ? String.valueOf(body.get("payerPhone")) : null;
    String payerPhone = payerPhoneRaw != null ? AuthService.normalizeBdPhone(payerPhoneRaw) : null;
    if (Set.of("BKASH", "NAGAD", "ROCKET").contains(paymentMethod) && !AuthService.isValidBdPhone(payerPhone)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Enter a valid Bangladesh wallet number for " + paymentMethod + ".");
    }

    UserAddress address;
    if (body.get("addressId") != null) {
      Long addrId = Long.valueOf(String.valueOf(body.get("addressId")));
      address = addressRepo.findById(addrId)
          .filter(a -> "BD".equals(a.getCountryCode()))
          .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Selected Bangladesh delivery address not found."));
    } else {
      Map<String, Object> addrMap = (Map<String, Object>) body.getOrDefault("address", Map.of());
      String addrCountry = String.valueOf(addrMap.getOrDefault("countryCode", deliveryCountry)).trim().toUpperCase();
      if (!"BD".equals(addrCountry)) {
        throw new BdOnlyRestrictionException(session.getCountryCode(), addrCountry);
      }
      address = createBdAddress(session, addrMap);
    }

    BigDecimal subtotal = BigDecimal.ZERO;
    for (CartItem ci : cart.getItems()) {
      int updatedRows = productRepo.decrementStock(ci.getProduct().getProductId(), ci.getQuantity());
      if (updatedRows == 0) {
        throw new ApiException(HttpStatus.CONFLICT, "Insufficient stock for " + ci.getProduct().getName());
      }
      subtotal = subtotal.add(ci.getProduct().getPriceBdt().multiply(BigDecimal.valueOf(ci.getQuantity())));
    }

    BigDecimal shippingFee = CartService.calculateShippingBdt(subtotal, address.getDivision());
    BigDecimal total = subtotal.add(shippingFee);
    String orderNumber = "HRT-" + Year.now().getValue() + "-" + (100000 + RANDOM.nextInt(900000));
    String gatewayRef = gateway.prefix() + "-" + Long.toHexString(RANDOM.nextLong()).toUpperCase();

    Order order = new Order();
    order.setOrderNumber(orderNumber);
    order.setUser(session.getUser());
    order.setSession(session);
    order.setAddress(address);
    order.setDeliveryCountryCode("BD");
    order.setSubtotalBdt(subtotal);
    order.setShippingFeeBdt(shippingFee);
    order.setTotalBdt(total);
    order.setCurrency("BDT");
    order.setOrderStatus("CONFIRMED");
    order.setNotes(body.get("notes") != null ? String.valueOf(body.get("notes")) : null);
    try {
      order.setShippingSnapshotJson(objectMapper.writeValueAsString(Map.of(
          "RECIPIENT_NAME", address.getRecipientName(),
          "PHONE", address.getPhone(),
          "DIVISION", address.getDivision(),
          "DISTRICT", address.getDistrict(),
          "POSTAL_CODE", address.getPostalCode(),
          "STREET_ADDRESS", address.getStreetAddress(),
          "COUNTRY_CODE", "BD"
      )));
    } catch (Exception e) {
      order.setShippingSnapshotJson("{}");
    }
    order = orderRepo.save(order);

    List<Map<String, Object>> itemViews = new ArrayList<>();
    for (CartItem ci : cart.getItems()) {
      OrderItem oi = new OrderItem();
      oi.setOrder(order);
      oi.setProduct(ci.getProduct());
      oi.setProductName(ci.getProduct().getName());
      oi.setSku(ci.getProduct().getSku());
      oi.setQuantity(ci.getQuantity());
      oi.setUnitPriceBdt(ci.getProduct().getPriceBdt());
      oi.setLineTotalBdt(ci.getProduct().getPriceBdt().multiply(BigDecimal.valueOf(ci.getQuantity())));
      oi = orderItemRepo.save(oi);
      itemViews.add(Map.of(
          "ORDER_ITEM_ID", oi.getOrderItemId(),
          "PRODUCT_NAME", oi.getProductName(),
          "SKU", oi.getSku(),
          "QUANTITY", oi.getQuantity(),
          "UNIT_PRICE_BDT", oi.getUnitPriceBdt(),
          "LINE_TOTAL_BDT", oi.getLineTotalBdt()
      ));
    }

    PaymentTransaction tx = new PaymentTransaction();
    tx.setOrder(order);
    tx.setUser(session.getUser());
    tx.setPaymentMethod(paymentMethod);
    tx.setGatewayProvider(gateway.provider());
    tx.setGatewayRef(gatewayRef);
    tx.setAmountBdt(total);
    tx.setCurrency("BDT");
    tx.setPaymentStatus(gateway.status());
    tx.setPayerPhone(payerPhone != null ? payerPhone : address.getPhone());
    tx.setPaidAt("PAID".equals(gateway.status()) ? Instant.now() : null);
    tx = paymentRepo.save(tx);

    cart.setStatus("CONVERTED");
    cart.setUpdatedAt(Instant.now());
    cartRepo.save(cart);

    return Map.of(
        "message", "Order confirmed for Bangladesh delivery.",
        "order", Map.of(
            "ORDER_ID", order.getOrderId(),
            "ORDER_NUMBER", order.getOrderNumber(),
            "DELIVERY_COUNTRY_CODE", order.getDeliveryCountryCode(),
            "TOTAL_BDT", order.getTotalBdt(),
            "CURRENCY", order.getCurrency(),
            "ORDER_STATUS", order.getOrderStatus()
        ),
        "items", itemViews,
        "transaction", Map.of(
            "TRANSACTION_ID", tx.getTransactionId(),
            "PAYMENT_METHOD", tx.getPaymentMethod(),
            "GATEWAY_PROVIDER", tx.getGatewayProvider(),
            "GATEWAY_REF", tx.getGatewayRef(),
            "PAYMENT_STATUS", tx.getPaymentStatus(),
            "AMOUNT_BDT", tx.getAmountBdt()
        )
    );
  }
}
