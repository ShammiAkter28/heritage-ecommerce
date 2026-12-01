package com.heritage.bd.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "OTP_VERIFICATIONS")
public class OtpVerification {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "OTP_ID")
  private Long otpId;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "SESSION_ID", nullable = false)
  private UserSession session;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "USER_ID")
  private AppUser user;

  @Column(name = "FULL_NAME", nullable = false, length = 150)
  private String fullName;

  @Column(name = "EMAIL", nullable = false, length = 180)
  private String email;

  @Column(name = "PHONE", nullable = false, length = 20)
  private String phone;

  @Column(name = "EMAIL_OTP_HASH", nullable = false, length = 255)
  private String emailOtpHash;

  @Column(name = "PHONE_OTP_HASH", nullable = false, length = 255)
  private String phoneOtpHash;

  @Column(name = "EMAIL_VERIFIED", nullable = false)
  private Integer emailVerified = 0;

  @Column(name = "PHONE_VERIFIED", nullable = false)
  private Integer phoneVerified = 0;

  @Column(name = "ATTEMPTS", nullable = false)
  private Integer attempts = 0;

  @Column(name = "MAX_ATTEMPTS", nullable = false)
  private Integer maxAttempts = 5;

  @Column(name = "STATUS", nullable = false, length = 20)
  private String status = "PENDING";

  @Column(name = "EXPIRES_AT", nullable = false)
  private Instant expiresAt;

  @Column(name = "VERIFIED_AT")
  private Instant verifiedAt;

  @Column(name = "CREATED_AT", nullable = false, updatable = false)
  private Instant createdAt = Instant.now();

  public Long getOtpId() { return otpId; }
  public void setOtpId(Long otpId) { this.otpId = otpId; }
  public UserSession getSession() { return session; }
  public void setSession(UserSession session) { this.session = session; }
  public AppUser getUser() { return user; }
  public void setUser(AppUser user) { this.user = user; }
  public String getFullName() { return fullName; }
  public void setFullName(String fullName) { this.fullName = fullName; }
  public String getEmail() { return email; }
  public void setEmail(String email) { this.email = email; }
  public String getPhone() { return phone; }
  public void setPhone(String phone) { this.phone = phone; }
  public String getEmailOtpHash() { return emailOtpHash; }
  public void setEmailOtpHash(String emailOtpHash) { this.emailOtpHash = emailOtpHash; }
  public String getPhoneOtpHash() { return phoneOtpHash; }
  public void setPhoneOtpHash(String phoneOtpHash) { this.phoneOtpHash = phoneOtpHash; }
  public Integer getEmailVerified() { return emailVerified; }
  public void setEmailVerified(Integer emailVerified) { this.emailVerified = emailVerified; }
  public Integer getPhoneVerified() { return phoneVerified; }
  public void setPhoneVerified(Integer phoneVerified) { this.phoneVerified = phoneVerified; }
  public Integer getAttempts() { return attempts; }
  public void setAttempts(Integer attempts) { this.attempts = attempts; }
  public Integer getMaxAttempts() { return maxAttempts; }
  public void setMaxAttempts(Integer maxAttempts) { this.maxAttempts = maxAttempts; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public Instant getExpiresAt() { return expiresAt; }
  public void setExpiresAt(Instant expiresAt) { this.expiresAt = expiresAt; }
  public Instant getVerifiedAt() { return verifiedAt; }
  public void setVerifiedAt(Instant verifiedAt) { this.verifiedAt = verifiedAt; }
  public Instant getCreatedAt() { return createdAt; }
}
