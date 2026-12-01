package com.heritage.bd.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.heritage.bd.entity.Order;
import com.heritage.bd.entity.PaymentTransaction;
import com.heritage.bd.entity.UserSession;
import com.heritage.bd.repository.OrderRepository;
import com.heritage.bd.service.CheckoutService;
import com.heritage.bd.service.SessionRegionService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api")
public class CheckoutOrderController {
  private final SessionRegionService sessionService;
  private final CheckoutService checkoutService;
  private final OrderRepository orderRepo;
  private final ObjectMapper objectMapper;

  public CheckoutOrderController(
      SessionRegionService sessionService,
      CheckoutService checkoutService,
      OrderRepository orderRepo,
      ObjectMapper objectMapper) {
    this.sessionService = sessionService;
    this.checkoutService = checkoutService;
    this.orderRepo = orderRepo;
    this.objectMapper = objectMapper;
  }

  @PostMapping("/checkout")
  public ResponseEntity<Map<String, Object>> checkout(
      HttpServletRequest req,
      HttpServletResponse res,
      @RequestBody Map<String, Object> body) {
    UserSession session = sessionService.getOrCreateSession(req, res);
    return ResponseEntity.status(HttpStatus.CREATED).body(checkoutService.checkout(session, body));
  }

  @GetMapping("/orders")
  @Transactional(readOnly = true)
  public Map<String, Object> listOrders(HttpServletRequest req, HttpServletResponse res) {
    UserSession session = sessionService.getOrCreateSession(req, res);
    List<Order> orders = session.getUser() != null
        ? orderRepo.findByUserUserIdOrSessionSessionIdOrderByOrderIdDesc(
            session.getUser().getUserId(), session.getSessionId())
        : orderRepo.findBySessionSessionIdOrderByOrderIdDesc(session.getSessionId());

    List<Map<String, Object>> hydrated = orders.stream().map(o -> {
      PaymentTransaction tx = o.getTransactions().isEmpty() ? null : o.getTransactions().get(0);
      Map<String, Object> shippingMap = Map.of();
      try {
        shippingMap = objectMapper.readValue(o.getShippingSnapshotJson(), new TypeReference<>() {});
      } catch (Exception ignored) {}

      Map<String, Object> m = new LinkedHashMap<>();
      m.put("ORDER_ID", o.getOrderId());
      m.put("ORDER_NUMBER", o.getOrderNumber());
      m.put("USER_ID", o.getUser() != null ? o.getUser().getUserId() : null);
      m.put("DELIVERY_COUNTRY_CODE", o.getDeliveryCountryCode());
      m.put("SUBTOTAL_BDT", o.getSubtotalBdt());
      m.put("SHIPPING_FEE_BDT", o.getShippingFeeBdt());
      m.put("TOTAL_BDT", o.getTotalBdt());
      m.put("CURRENCY", o.getCurrency());
      m.put("ORDER_STATUS", o.getOrderStatus());
      m.put("PAYMENT_METHOD", tx != null ? tx.getPaymentMethod() : null);
      m.put("GATEWAY_PROVIDER", tx != null ? tx.getGatewayProvider() : null);
      m.put("GATEWAY_REF", tx != null ? tx.getGatewayRef() : null);
      m.put("PAYMENT_STATUS", tx != null ? tx.getPaymentStatus() : null);
      m.put("shippingAddress", shippingMap);
      m.put("items", o.getItems().stream().map(it -> Map.of(
          "ORDER_ITEM_ID", it.getOrderItemId(),
          "PRODUCT_NAME", it.getProductName(),
          "SKU", it.getSku(),
          "QUANTITY", it.getQuantity(),
          "UNIT_PRICE_BDT", it.getUnitPriceBdt(),
          "LINE_TOTAL_BDT", it.getLineTotalBdt()
      )).toList());
      return m;
    }).toList();

    return Map.of("orders", hydrated);
  }
}
