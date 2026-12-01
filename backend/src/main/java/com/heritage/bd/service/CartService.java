package com.heritage.bd.service;

import com.heritage.bd.entity.CartItem;
import com.heritage.bd.entity.Product;
import com.heritage.bd.entity.ShoppingCart;
import com.heritage.bd.entity.UserSession;
import com.heritage.bd.exception.ApiException;
import com.heritage.bd.repository.CartItemRepository;
import com.heritage.bd.repository.ProductRepository;
import com.heritage.bd.repository.ShoppingCartRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;

@Service
public class CartService {
  private final ShoppingCartRepository cartRepo;
  private final CartItemRepository cartItemRepo;
  private final ProductRepository productRepo;
  private final SessionRegionService sessionService;

  public CartService(
      ShoppingCartRepository cartRepo,
      CartItemRepository cartItemRepo,
      ProductRepository productRepo,
      SessionRegionService sessionService) {
    this.cartRepo = cartRepo;
    this.cartItemRepo = cartItemRepo;
    this.productRepo = productRepo;
    this.sessionService = sessionService;
  }

  public Optional<ShoppingCart> findActiveCart(UserSession session) {
    if (session.getUser() != null) {
      Optional<ShoppingCart> byUser = cartRepo.findFirstByStatusAndUserUserIdOrderByCartIdDesc("ACTIVE", session.getUser().getUserId());
      if (byUser.isPresent()) return byUser;
    }
    return cartRepo.findFirstByStatusAndSessionSessionIdOrderByCartIdDesc("ACTIVE", session.getSessionId());
  }

  @Transactional(readOnly = true)
  public Map<String, Object> buildCartPayload(UserSession session) {
    Optional<ShoppingCart> opt = findActiveCart(session);
    if (opt.isEmpty()) {
      return Map.of(
          "cartId", "",
          "items", List.of(),
          "itemCount", 0,
          "subtotalBdt", BigDecimal.ZERO,
          "canPurchase", "BD".equals(session.getCountryCode()),
          "countryCode", session.getCountryCode(),
          "shippingEstimateInsideDhaka", BigDecimal.ZERO,
          "shippingEstimateOutsideDhaka", BigDecimal.ZERO
      );
    }

    ShoppingCart cart = opt.get();
    List<Map<String, Object>> items = new ArrayList<>();
    int count = 0;
    BigDecimal subtotal = BigDecimal.ZERO;

    for (CartItem ci : cart.getItems()) {
      Product p = ci.getProduct();
      count += ci.getQuantity();
      subtotal = subtotal.add(p.getPriceBdt().multiply(BigDecimal.valueOf(ci.getQuantity())));

      Map<String, Object> row = new LinkedHashMap<>();
      row.put("CART_ITEM_ID", ci.getCartItemId());
      row.put("PRODUCT_ID", p.getProductId());
      row.put("QUANTITY", ci.getQuantity());
      row.put("UNIT_PRICE_BDT", ci.getUnitPriceBdt());
      row.put("NAME", p.getName());
      row.put("SLUG", p.getSlug());
      row.put("SKU", p.getSku());
      row.put("IMAGE_URL", p.getImageUrl());
      row.put("HERITAGE_ORIGIN", p.getHeritageOrigin());
      row.put("STOCK_QTY", p.getStockQty());
      row.put("CURRENT_PRICE_BDT", p.getPriceBdt());
      items.add(row);
    }

    Map<String, Object> payload = new LinkedHashMap<>();
    payload.put("cartId", cart.getCartId());
    payload.put("items", items);
    payload.put("itemCount", count);
    payload.put("subtotalBdt", subtotal);
    payload.put("canPurchase", "BD".equals(session.getCountryCode()));
    payload.put("countryCode", session.getCountryCode());
    payload.put("shippingEstimateInsideDhaka", calculateShippingBdt(subtotal, "Dhaka"));
    payload.put("shippingEstimateOutsideDhaka", calculateShippingBdt(subtotal, "Chattogram"));
    return payload;
  }

  @Transactional
  public Map<String, Object> addItem(UserSession session, Long productId, Integer qtyRaw, String countryCode) {
    sessionService.requireBangladeshAccess(session, countryCode);
    int quantity = Math.max(1, Math.min(20, qtyRaw == null ? 1 : qtyRaw));

    Product product = productRepo.findById(productId)
        .filter(p -> Integer.valueOf(1).equals(p.getIsActive()))
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found."));

    if (product.getStockQty() < 1) {
      throw new ApiException(HttpStatus.CONFLICT, "This heritage piece is currently sold out.");
    }

    ShoppingCart cart = findActiveCart(session).orElseGet(() -> {
      ShoppingCart c = new ShoppingCart();
      c.setUser(session.getUser());
      c.setSession(session);
      c.setCountryCode("BD");
      c.setStatus("ACTIVE");
      return cartRepo.save(c);
    });

    CartItem existing = cart.getItems().stream()
        .filter(i -> i.getProduct().getProductId().equals(productId))
        .findFirst()
        .orElse(null);

    int nextQty = (existing != null ? existing.getQuantity() : 0) + quantity;
    if (nextQty > product.getStockQty()) {
      throw new ApiException(HttpStatus.CONFLICT, "Only " + product.getStockQty() + " authentic piece(s) remaining.");
    }

    if (existing != null) {
      existing.setQuantity(nextQty);
      existing.setUnitPriceBdt(product.getPriceBdt());
      cartItemRepo.save(existing);
    } else {
      CartItem ci = new CartItem();
      ci.setCart(cart);
      ci.setProduct(product);
      ci.setQuantity(quantity);
      ci.setUnitPriceBdt(product.getPriceBdt());
      cart.getItems().add(ci);
      cartItemRepo.save(ci);
    }

    cart.setUpdatedAt(Instant.now());
    cartRepo.save(cart);

    return Map.of(
        "message", product.getName() + " added to your Bangladesh cart.",
        "cart", buildCartPayload(session)
    );
  }

  @Transactional
  public Map<String, Object> updateItemQty(UserSession session, Long itemId, int quantity) {
    sessionService.requireBangladeshAccess(session, "BD");
    ShoppingCart cart = findActiveCart(session)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Active cart not found."));

    CartItem item = cart.getItems().stream()
        .filter(i -> i.getCartItemId().equals(itemId))
        .findFirst()
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Cart item not found."));

    if (quantity <= 0) {
      cart.getItems().remove(item);
      cartItemRepo.delete(item);
    } else {
      if (quantity > item.getProduct().getStockQty()) {
        throw new ApiException(HttpStatus.CONFLICT, "Only " + item.getProduct().getStockQty() + " unit(s) available.");
      }
      item.setQuantity(quantity);
      cartItemRepo.save(item);
    }
    return Map.of("cart", buildCartPayload(session));
  }

  @Transactional
  public Map<String, Object> removeItem(UserSession session, Long itemId) {
    return updateItemQty(session, itemId, 0);
  }

  public static BigDecimal calculateShippingBdt(BigDecimal subtotal, String division) {
    if (subtotal.compareTo(BigDecimal.ZERO) <= 0) return BigDecimal.ZERO;
    if (subtotal.compareTo(BigDecimal.valueOf(15000)) >= 0) return BigDecimal.ZERO;
    return "Dhaka".equalsIgnoreCase(division) ? BigDecimal.valueOf(80) : BigDecimal.valueOf(150);
  }
}
