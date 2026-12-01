package com.heritage.bd.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "APP_USERS")
public class AppUser {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "USER_ID")
  private Long userId;

  @Column(name = "FULL_NAME", nullable = false, length = 150)
  private String fullName;

  @Column(name = "EMAIL", nullable = false, unique = true, length = 180)
  private String email;

  @Column(name = "PHONE", length = 20)
  private String phone;

  @Column(name = "EMAIL_VERIFIED", nullable = false)
  private Integer emailVerified = 0;

  @Column(name = "PHONE_VERIFIED", nullable = false)
  private Integer phoneVerified = 0;

  @Column(name = "EMAIL_VERIFIED_AT")
  private Instant emailVerifiedAt;

  @Column(name = "PHONE_VERIFIED_AT")
  private Instant phoneVerifiedAt;

  @Column(name = "PASSWORD_HASH", nullable = false, length = 255)
  private String passwordHash;

  @Column(name = "COUNTRY_CODE", nullable = false, length = 2)
  private String countryCode = "BD";

  @Column(name = "ROLE", nullable = false, length = 20)
  private String role = "CUSTOMER";

  @Column(name = "IS_ACTIVE", nullable = false)
  private Integer isActive = 1;

  @Column(name = "CREATED_AT", nullable = false, updatable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "UPDATED_AT", nullable = false)
  private Instant updatedAt = Instant.now();

  public Long getUserId() { return userId; }
  public void setUserId(Long userId) { this.userId = userId; }
  public String getFullName() { return fullName; }
  public void setFullName(String fullName) { this.fullName = fullName; }
  public String getEmail() { return email; }
  public void setEmail(String email) { this.email = email; }
  public String getPhone() { return phone; }
  public void setPhone(String phone) { this.phone = phone; }
  public Integer getEmailVerified() { return emailVerified; }
  public void setEmailVerified(Integer emailVerified) { this.emailVerified = emailVerified; }
  public Integer getPhoneVerified() { return phoneVerified; }
  public void setPhoneVerified(Integer phoneVerified) { this.phoneVerified = phoneVerified; }
  public Instant getEmailVerifiedAt() { return emailVerifiedAt; }
  public void setEmailVerifiedAt(Instant emailVerifiedAt) { this.emailVerifiedAt = emailVerifiedAt; }
  public Instant getPhoneVerifiedAt() { return phoneVerifiedAt; }
  public void setPhoneVerifiedAt(Instant phoneVerifiedAt) { this.phoneVerifiedAt = phoneVerifiedAt; }
  public String getPasswordHash() { return passwordHash; }
  public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
  public String getCountryCode() { return countryCode; }
  public void setCountryCode(String countryCode) { this.countryCode = countryCode; }
  public String getRole() { return role; }
  public void setRole(String role) { this.role = role; }
  public Integer getIsActive() { return isActive; }
  public void setIsActive(Integer isActive) { this.isActive = isActive; }
  public Instant getCreatedAt() { return createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
