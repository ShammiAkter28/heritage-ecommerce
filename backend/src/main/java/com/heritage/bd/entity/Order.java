package com.heritage.bd.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "ORDERS")
public class Order {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ORDER_ID")
  private Long orderId;

  @Column(name = "ORDER_NUMBER", nullable = false, unique = true, length = 40)
  private String orderNumber;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "USER_ID")
  private AppUser user;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "SESSION_ID")
  private UserSession session;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "ADDRESS_ID", nullable = false)
  private UserAddress address;

  @Lob
  @Column(name = "SHIPPING_SNAPSHOT_JSON", nullable = false)
  private String shippingSnapshotJson;

  @Column(name = "DELIVERY_COUNTRY_CODE", nullable = false, length = 2)
  private String deliveryCountryCode = "BD";

  @Column(name = "SUBTOTAL_BDT", nullable = false, precision = 12, scale = 2)
  private BigDecimal subtotalBdt;

  @Column(name = "SHIPPING_FEE_BDT", nullable = false, precision = 12, scale = 2)
  private BigDecimal shippingFeeBdt = BigDecimal.ZERO;

  @Column(name = "TOTAL_BDT", nullable = false, precision = 12, scale = 2)
  private BigDecimal totalBdt;

  @Column(name = "CURRENCY", nullable = false, length = 3)
  private String currency = "BDT";

  @Column(name = "ORDER_STATUS", nullable = false, length = 30)
  private String orderStatus = "CONFIRMED";

  @Column(name = "NOTES", length = 500)
  private String notes;

  @OneToMany(mappedBy = "order", cascade = CascadeType.ALL)
  private List<OrderItem> items = new ArrayList<>();

  @OneToMany(mappedBy = "order", cascade = CascadeType.ALL)
  private List<PaymentTransaction> transactions = new ArrayList<>();

  @Column(name = "CREATED_AT", nullable = false, updatable = false)
  private Instant createdAt = Instant.now();

  public Long getOrderId() { return orderId; }
  public String getOrderNumber() { return orderNumber; }
  public void setOrderNumber(String orderNumber) { this.orderNumber = orderNumber; }
  public AppUser getUser() { return user; }
  public void setUser(AppUser user) { this.user = user; }
  public UserSession getSession() { return session; }
  public void setSession(UserSession session) { this.session = session; }
  public UserAddress getAddress() { return address; }
  public void setAddress(UserAddress address) { this.address = address; }
  public String getShippingSnapshotJson() { return shippingSnapshotJson; }
  public void setShippingSnapshotJson(String shippingSnapshotJson) { this.shippingSnapshotJson = shippingSnapshotJson; }
  public String getDeliveryCountryCode() { return deliveryCountryCode; }
  public void setDeliveryCountryCode(String deliveryCountryCode) { this.deliveryCountryCode = deliveryCountryCode; }
  public BigDecimal getSubtotalBdt() { return subtotalBdt; }
  public void setSubtotalBdt(BigDecimal subtotalBdt) { this.subtotalBdt = subtotalBdt; }
  public BigDecimal getShippingFeeBdt() { return shippingFeeBdt; }
  public void setShippingFeeBdt(BigDecimal shippingFeeBdt) { this.shippingFeeBdt = shippingFeeBdt; }
  public BigDecimal getTotalBdt() { return totalBdt; }
  public void setTotalBdt(BigDecimal totalBdt) { this.totalBdt = totalBdt; }
  public String getCurrency() { return currency; }
  public void setCurrency(String currency) { this.currency = currency; }
  public String getOrderStatus() { return orderStatus; }
  public void setOrderStatus(String orderStatus) { this.orderStatus = orderStatus; }
  public String getNotes() { return notes; }
  public void setNotes(String notes) { this.notes = notes; }
  public List<OrderItem> getItems() { return items; }
  public List<PaymentTransaction> getTransactions() { return transactions; }
  public Instant getCreatedAt() { return createdAt; }
}
