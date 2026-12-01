package com.heritage.bd.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "USER_ADDRESSES")
public class UserAddress {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ADDRESS_ID")
  private Long addressId;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "USER_ID")
  private AppUser user;

  @Column(name = "SESSION_TOKEN", length = 128)
  private String sessionToken;

  @Column(name = "RECIPIENT_NAME", nullable = false, length = 150)
  private String recipientName;

  @Column(name = "PHONE", nullable = false, length = 20)
  private String phone;

  @Column(name = "DIVISION", nullable = false, length = 40)
  private String division;

  @Column(name = "DISTRICT", nullable = false, length = 80)
  private String district;

  @Column(name = "POSTAL_CODE", nullable = false, length = 10)
  private String postalCode;

  @Column(name = "STREET_ADDRESS", nullable = false, length = 300)
  private String streetAddress;

  @Column(name = "COUNTRY_CODE", nullable = false, length = 2)
  private String countryCode = "BD";

  @Column(name = "IS_DEFAULT", nullable = false)
  private Integer isDefault = 0;

  @Column(name = "CREATED_AT", nullable = false, updatable = false)
  private Instant createdAt = Instant.now();

  public Long getAddressId() { return addressId; }
  public void setAddressId(Long addressId) { this.addressId = addressId; }
  public AppUser getUser() { return user; }
  public void setUser(AppUser user) { this.user = user; }
  public String getSessionToken() { return sessionToken; }
  public void setSessionToken(String sessionToken) { this.sessionToken = sessionToken; }
  public String getRecipientName() { return recipientName; }
  public void setRecipientName(String recipientName) { this.recipientName = recipientName; }
  public String getPhone() { return phone; }
  public void setPhone(String phone) { this.phone = phone; }
  public String getDivision() { return division; }
  public void setDivision(String division) { this.division = division; }
  public String getDistrict() { return district; }
  public void setDistrict(String district) { this.district = district; }
  public String getPostalCode() { return postalCode; }
  public void setPostalCode(String postalCode) { this.postalCode = postalCode; }
  public String getStreetAddress() { return streetAddress; }
  public void setStreetAddress(String streetAddress) { this.streetAddress = streetAddress; }
  public String getCountryCode() { return countryCode; }
  public void setCountryCode(String countryCode) { this.countryCode = countryCode; }
  public Integer getIsDefault() { return isDefault; }
  public void setIsDefault(Integer isDefault) { this.isDefault = isDefault; }
  public Instant getCreatedAt() { return createdAt; }
}
