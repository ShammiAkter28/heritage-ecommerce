package com.heritage.bd.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "PAYMENT_TRANSACTIONS")
public class PaymentTransaction {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "TRANSACTION_ID")
  private Long transactionId;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "ORDER_ID", nullable = false)
  private Order order;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "USER_ID")
  private AppUser user;

  @Column(name = "PAYMENT_METHOD", nullable = false, length = 20)
  private String paymentMethod;

  @Column(name = "GATEWAY_PROVIDER", nullable = false, length = 100)
  private String gatewayProvider;

  @Column(name = "GATEWAY_REF", nullable = false, unique = true, length = 80)
  private String gatewayRef;

  @Column(name = "AMOUNT_BDT", nullable = false, precision = 12, scale = 2)
  private BigDecimal amountBdt;

  @Column(name = "CURRENCY", nullable = false, length = 3)
  private String currency = "BDT";

  @Column(name = "PAYMENT_STATUS", nullable = false, length = 20)
  private String paymentStatus = "PAID";

  @Column(name = "PAYER_PHONE", length = 20)
  private String payerPhone;

  @Column(name = "PAID_AT")
  private Instant paidAt;

  @Column(name = "CREATED_AT", nullable = false, updatable = false)
  private Instant createdAt = Instant.now();

  public Long getTransactionId() { return transactionId; }
  public Order getOrder() { return order; }
  public void setOrder(Order order) { this.order = order; }
  public AppUser getUser() { return user; }
  public void setUser(AppUser user) { this.user = user; }
  public String getPaymentMethod() { return paymentMethod; }
  public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
  public String getGatewayProvider() { return gatewayProvider; }
  public void setGatewayProvider(String gatewayProvider) { this.gatewayProvider = gatewayProvider; }
  public String getGatewayRef() { return gatewayRef; }
  public void setGatewayRef(String gatewayRef) { this.gatewayRef = gatewayRef; }
  public BigDecimal getAmountBdt() { return amountBdt; }
  public void setAmountBdt(BigDecimal amountBdt) { this.amountBdt = amountBdt; }
  public String getCurrency() { return currency; }
  public void setCurrency(String currency) { this.currency = currency; }
  public String getPaymentStatus() { return paymentStatus; }
  public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }
  public String getPayerPhone() { return payerPhone; }
  public void setPayerPhone(String payerPhone) { this.payerPhone = payerPhone; }
  public Instant getPaidAt() { return paidAt; }
  public void setPaidAt(Instant paidAt) { this.paidAt = paidAt; }
  public Instant getCreatedAt() { return createdAt; }
}
