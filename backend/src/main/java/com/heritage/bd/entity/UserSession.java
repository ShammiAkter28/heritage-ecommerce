package com.heritage.bd.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "USER_SESSIONS")
public class UserSession {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "SESSION_ID")
  private Long sessionId;

  @Column(name = "SESSION_TOKEN", nullable = false, unique = true, length = 128)
  private String sessionToken;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "USER_ID")
  private AppUser user;

  @Column(name = "COUNTRY_CODE", nullable = false, length = 2)
  private String countryCode = "BD";

  @Column(name = "VIEW_CURRENCY", nullable = false, length = 3)
  private String viewCurrency = "BDT";

  @Column(name = "IP_REGION", length = 100)
  private String ipRegion = "Dhaka, BD";

  @Column(name = "USER_AGENT", length = 300)
  private String userAgent;

  @Column(name = "OTP_VERIFIED", nullable = false)
  private Integer otpVerified = 0;

  @Column(name = "EMAIL_VERIFIED", nullable = false)
  private Integer emailVerified = 0;

  @Column(name = "PHONE_VERIFIED", nullable = false)
  private Integer phoneVerified = 0;

  @Column(name = "OTP_VERIFIED_AT")
  private Instant otpVerifiedAt;

  @Column(name = "LOGIN_AT")
  private Instant loginAt;

  @Column(name = "LAST_ACTIVE_AT", nullable = false)
  private Instant lastActiveAt = Instant.now();

  @Column(name = "IS_REVOKED", nullable = false)
  private Integer isRevoked = 0;

  @Column(name = "EXPIRES_AT", nullable = false)
  private Instant expiresAt;

  @Column(name = "CREATED_AT", nullable = false, updatable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "UPDATED_AT", nullable = false)
  private Instant updatedAt = Instant.now();

  public Long getSessionId() { return sessionId; }
  public void setSessionId(Long sessionId) { this.sessionId = sessionId; }
  public String getSessionToken() { return sessionToken; }
  public void setSessionToken(String sessionToken) { this.sessionToken = sessionToken; }
  public AppUser getUser() { return user; }
  public void setUser(AppUser user) { this.user = user; }
  public String getCountryCode() { return countryCode; }
  public void setCountryCode(String countryCode) { this.countryCode = countryCode; }
  public String getViewCurrency() { return viewCurrency; }
  public void setViewCurrency(String viewCurrency) { this.viewCurrency = viewCurrency; }
  public String getIpRegion() { return ipRegion; }
  public void setIpRegion(String ipRegion) { this.ipRegion = ipRegion; }
  public String getUserAgent() { return userAgent; }
  public void setUserAgent(String userAgent) { this.userAgent = userAgent; }
  public Integer getOtpVerified() { return otpVerified; }
  public void setOtpVerified(Integer otpVerified) { this.otpVerified = otpVerified; }
  public Integer getEmailVerified() { return emailVerified; }
  public void setEmailVerified(Integer emailVerified) { this.emailVerified = emailVerified; }
  public Integer getPhoneVerified() { return phoneVerified; }
  public void setPhoneVerified(Integer phoneVerified) { this.phoneVerified = phoneVerified; }
  public Instant getOtpVerifiedAt() { return otpVerifiedAt; }
  public void setOtpVerifiedAt(Instant otpVerifiedAt) { this.otpVerifiedAt = otpVerifiedAt; }
  public Instant getLoginAt() { return loginAt; }
  public void setLoginAt(Instant loginAt) { this.loginAt = loginAt; }
  public Instant getLastActiveAt() { return lastActiveAt; }
  public void setLastActiveAt(Instant lastActiveAt) { this.lastActiveAt = lastActiveAt; }
  public Integer getIsRevoked() { return isRevoked; }
  public void setIsRevoked(Integer isRevoked) { this.isRevoked = isRevoked; }
  public Instant getExpiresAt() { return expiresAt; }
  public void setExpiresAt(Instant expiresAt) { this.expiresAt = expiresAt; }
  public Instant getCreatedAt() { return createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
