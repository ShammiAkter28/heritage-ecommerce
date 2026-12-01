package com.heritage.bd.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "SHOPPING_CARTS")
public class ShoppingCart {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "CART_ID")
  private Long cartId;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "USER_ID")
  private AppUser user;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "SESSION_ID")
  private UserSession session;

  @Column(name = "COUNTRY_CODE", nullable = false, length = 2)
  private String countryCode = "BD";

  @Column(name = "STATUS", nullable = false, length = 20)
  private String status = "ACTIVE";

  @OneToMany(mappedBy = "cart", cascade = CascadeType.ALL, orphanRemoval = true)
  private List<CartItem> items = new ArrayList<>();

  @Column(name = "CREATED_AT", nullable = false, updatable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "UPDATED_AT", nullable = false)
  private Instant updatedAt = Instant.now();

  public Long getCartId() { return cartId; }
  public AppUser getUser() { return user; }
  public void setUser(AppUser user) { this.user = user; }
  public UserSession getSession() { return session; }
  public void setSession(UserSession session) { this.session = session; }
  public String getCountryCode() { return countryCode; }
  public void setCountryCode(String countryCode) { this.countryCode = countryCode; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public List<CartItem> getItems() { return items; }
  public Instant getCreatedAt() { return createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
