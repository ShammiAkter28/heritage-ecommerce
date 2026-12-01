package com.heritage.bd.controller;

import com.heritage.bd.repository.*;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class SchemaOverviewController {
  private final AppUserRepository userRepo;
  private final UserSessionRepository sessionRepo;
  private final OtpVerificationRepository otpRepo;
  private final UserAddressRepository addressRepo;
  private final ProductCategoryRepository categoryRepo;
  private final ProductRepository productRepo;
  private final ShoppingCartRepository cartRepo;
  private final CartItemRepository cartItemRepo;
  private final OrderRepository orderRepo;
  private final OrderItemRepository orderItemRepo;
  private final PaymentTransactionRepository paymentRepo;

  public SchemaOverviewController(
      AppUserRepository userRepo,
      UserSessionRepository sessionRepo,
      OtpVerificationRepository otpRepo,
      UserAddressRepository addressRepo,
      ProductCategoryRepository categoryRepo,
      ProductRepository productRepo,
      ShoppingCartRepository cartRepo,
      CartItemRepository cartItemRepo,
      OrderRepository orderRepo,
      OrderItemRepository orderItemRepo,
      PaymentTransactionRepository paymentRepo) {
    this.userRepo = userRepo;
    this.sessionRepo = sessionRepo;
    this.otpRepo = otpRepo;
    this.addressRepo = addressRepo;
    this.categoryRepo = categoryRepo;
    this.productRepo = productRepo;
    this.cartRepo = cartRepo;
    this.cartItemRepo = cartItemRepo;
    this.orderRepo = orderRepo;
    this.orderItemRepo = orderItemRepo;
    this.paymentRepo = paymentRepo;
  }

  @GetMapping("/schema-overview")
  public Map<String, Object> schemaOverview() {
    List<Map<String, Object>> tables = List.of(
        table("APP_USERS", userRepo.count(), List.of("USER_ID", "FULL_NAME", "EMAIL", "PHONE", "EMAIL_VERIFIED", "PHONE_VERIFIED", "COUNTRY_CODE", "ROLE"), List.of()),
        table("USER_SESSIONS", sessionRepo.count(), List.of("SESSION_ID", "SESSION_TOKEN", "USER_ID", "OTP_VERIFIED", "COUNTRY_CODE", "LOGIN_AT", "IS_REVOKED"),
            List.of(fk("USER_ID", "APP_USERS", "USER_ID"))),
        table("OTP_VERIFICATIONS", otpRepo.count(), List.of("OTP_ID", "SESSION_ID", "USER_ID", "EMAIL", "PHONE", "EMAIL_VERIFIED", "PHONE_VERIFIED", "STATUS"),
            List.of(fk("SESSION_ID", "USER_SESSIONS", "SESSION_ID"), fk("USER_ID", "APP_USERS", "USER_ID"))),
        table("USER_ADDRESSES", addressRepo.count(), List.of("ADDRESS_ID", "USER_ID", "DIVISION", "DISTRICT", "POSTAL_CODE", "COUNTRY_CODE"),
            List.of(fk("USER_ID", "APP_USERS", "USER_ID"))),
        table("PRODUCT_CATEGORIES", categoryRepo.count(), List.of("CATEGORY_ID", "NAME", "SLUG", "ORIGIN_REGION"), List.of()),
        table("PRODUCTS", productRepo.count(), List.of("PRODUCT_ID", "CATEGORY_ID", "SKU", "NAME", "PRICE_BDT", "BD_ONLY_PURCHASE"),
            List.of(fk("CATEGORY_ID", "PRODUCT_CATEGORIES", "CATEGORY_ID"))),
        table("SHOPPING_CARTS", cartRepo.count(), List.of("CART_ID", "USER_ID", "SESSION_ID", "COUNTRY_CODE", "STATUS"),
            List.of(fk("USER_ID", "APP_USERS", "USER_ID"), fk("SESSION_ID", "USER_SESSIONS", "SESSION_ID"))),
        table("CART_ITEMS", cartItemRepo.count(), List.of("CART_ITEM_ID", "CART_ID", "PRODUCT_ID", "QUANTITY", "UNIT_PRICE_BDT"),
            List.of(fk("CART_ID", "SHOPPING_CARTS", "CART_ID"), fk("PRODUCT_ID", "PRODUCTS", "PRODUCT_ID"))),
        table("ORDERS", orderRepo.count(), List.of("ORDER_ID", "ORDER_NUMBER", "USER_ID", "ADDRESS_ID", "DELIVERY_COUNTRY_CODE", "TOTAL_BDT"),
            List.of(fk("USER_ID", "APP_USERS", "USER_ID"), fk("ADDRESS_ID", "USER_ADDRESSES", "ADDRESS_ID"))),
        table("ORDER_ITEMS", orderItemRepo.count(), List.of("ORDER_ITEM_ID", "ORDER_ID", "PRODUCT_ID", "QUANTITY", "LINE_TOTAL_BDT"),
            List.of(fk("ORDER_ID", "ORDERS", "ORDER_ID"), fk("PRODUCT_ID", "PRODUCTS", "PRODUCT_ID"))),
        table("PAYMENT_TRANSACTIONS", paymentRepo.count(), List.of("TRANSACTION_ID", "ORDER_ID", "USER_ID", "PAYMENT_METHOD", "GATEWAY_REF", "AMOUNT_BDT"),
            List.of(fk("ORDER_ID", "ORDERS", "ORDER_ID"), fk("USER_ID", "APP_USERS", "USER_ID")))
    );
    return Map.of("database", "Oracle 12c", "middleware", "Spring Boot 3.3 REST API", "tables", tables);
  }

  private Map<String, Object> table(String name, long count, List<String> cols, List<Map<String, String>> fks) {
    return Map.of(
        "tableName", name,
        "rowCount", count,
        "columns", cols.stream().map(c -> Map.of("name", c, "pk", c.endsWith("_ID") && cols.indexOf(c) == 0)).toList(),
        "foreignKeys", fks
    );
  }

  private Map<String, String> fk(String from, String table, String to) {
    return Map.of("from", from, "table", table, "to", to);
  }
}
