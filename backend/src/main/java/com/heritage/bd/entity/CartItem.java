package com.heritage.bd.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "CART_ITEMS", uniqueConstraints = @UniqueConstraint(columnNames = {"CART_ID", "PRODUCT_ID"}))
public class CartItem {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "CART_ITEM_ID")
  private Long cartItemId;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "CART_ID", nullable = false)
  private ShoppingCart cart;

  @ManyToOne(fetch = FetchType.EAGER)
  @JoinColumn(name = "PRODUCT_ID", nullable = false)
  private Product product;

  @Column(name = "QUANTITY", nullable = false)
  private Integer quantity;

  @Column(name = "UNIT_PRICE_BDT", nullable = false, precision = 12, scale = 2)
  private BigDecimal unitPriceBdt;

  @Column(name = "ADDED_AT", nullable = false, updatable = false)
  private Instant addedAt = Instant.now();

  public Long getCartItemId() { return cartItemId; }
  public ShoppingCart getCart() { return cart; }
  public void setCart(ShoppingCart cart) { this.cart = cart; }
  public Product getProduct() { return product; }
  public void setProduct(Product product) { this.product = product; }
  public Integer getQuantity() { return quantity; }
  public void setQuantity(Integer quantity) { this.quantity = quantity; }
  public BigDecimal getUnitPriceBdt() { return unitPriceBdt; }
  public void setUnitPriceBdt(BigDecimal unitPriceBdt) { this.unitPriceBdt = unitPriceBdt; }
  public Instant getAddedAt() { return addedAt; }
}
