package com.heritage.bd.controller;

import com.heritage.bd.entity.UserSession;
import com.heritage.bd.service.CartService;
import com.heritage.bd.service.SessionRegionService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/cart")
public class CartController {
  private final SessionRegionService sessionService;
  private final CartService cartService;

  public CartController(SessionRegionService sessionService, CartService cartService) {
    this.sessionService = sessionService;
    this.cartService = cartService;
  }

  @GetMapping
  public Map<String, Object> getCart(HttpServletRequest req, HttpServletResponse res) {
    UserSession session = sessionService.getOrCreateSession(req, res);
    return cartService.buildCartPayload(session);
  }

  @PostMapping("/items")
  public Map<String, Object> addItem(
      HttpServletRequest req,
      HttpServletResponse res,
      @RequestBody Map<String, Object> body) {
    UserSession session = sessionService.getOrCreateSession(req, res);
    Long productId = Long.valueOf(String.valueOf(body.get("productId")));
    Integer quantity = body.get("quantity") != null ? Integer.valueOf(String.valueOf(body.get("quantity"))) : 1;
    String countryCode = body.get("countryCode") != null ? String.valueOf(body.get("countryCode")) : "BD";
    return cartService.addItem(session, productId, quantity, countryCode);
  }

  @PatchMapping("/items/{itemId}")
  public Map<String, Object> updateItem(
      HttpServletRequest req,
      HttpServletResponse res,
      @PathVariable Long itemId,
      @RequestBody Map<String, Object> body) {
    UserSession session = sessionService.getOrCreateSession(req, res);
    int quantity = Integer.parseInt(String.valueOf(body.get("quantity")));
    return cartService.updateItemQty(session, itemId, quantity);
  }

  @DeleteMapping("/items/{itemId}")
  public Map<String, Object> deleteItem(
      HttpServletRequest req,
      HttpServletResponse res,
      @PathVariable Long itemId) {
    UserSession session = sessionService.getOrCreateSession(req, res);
    return cartService.removeItem(session, itemId);
  }
}
