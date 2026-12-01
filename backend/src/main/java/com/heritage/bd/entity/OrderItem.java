package com.heritage.bd.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "ORDER_ITEMS")
public class OrderItem {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ORDER_ITEM_ID")
  private Long orderItemId;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "ORDER_ID", nullable = false)
  private Order order;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "PRODUCT_ID", nullable = false)
  private Product product;

  @Column(name = "PRODUCT_NAME", nullable = false, length = 200)
  private String productName;

  @Column(name = "SKU", nullable = false, length = 50)
  private String sku;

  @Column(name = "QUANTITY", nullable = false)
  private Integer quantity;

  @Column(name = "UNIT_PRICE_BDT", nullable = false, precision = 12, scale = 2)
  private BigDecimal unitPriceBdt;

  @Column(name = "LINE_TOTAL_BDT", nullable = false, precision = 12, scale = 2)
  private BigDecimal lineTotalBdt;

  public Long getOrderItemId() { return orderItemId; }
  public Order getOrder() { return order; }
  public void setOrder(Order order) { this.order = order; }
  public Product getProduct() { return product; }
  public void setProduct(Product product) { this.product = product; }
  public String getProductName() { return productName; }
  public void setProductName(String productName) { this.productName = productName; }
  public String getSku() { return sku; }
  public void setSku(String sku) { this.sku = sku; }
  public Integer getQuantity() { return quantity; }
  public void setQuantity(Integer quantity) { this.quantity = quantity; }
  public BigDecimal getUnitPriceBdt() { return unitPriceBdt; }
  public void setUnitPriceBdt(BigDecimal unitPriceBdt) { this.unitPriceBdt = unitPriceBdt; }
  public BigDecimal getLineTotalBdt() { return lineTotalBdt; }
  public void setLineTotalBdt(BigDecimal lineTotalBdt) { this.lineTotalBdt = lineTotalBdt; }
}
