package com.heritage.bd.service;

import com.heritage.bd.entity.AppUser;
import com.heritage.bd.entity.OtpVerification;
import com.heritage.bd.entity.UserSession;
import com.heritage.bd.exception.ApiException;
import com.heritage.bd.repository.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

@Service
public class AuthService {
  private static final Logger log = LoggerFactory.getLogger(AuthService.class);
  private static final SecureRandom OTP_RANDOM = new SecureRandom();
  private static final Pattern BD_PHONE = Pattern.compile("^(\\+?880|0)1[3-9]\\d{8}$");
  private static final Pattern INTL_PHONE = Pattern.compile("^\\+?[1-9]\\d{6,14}$");
  private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
  private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

  private final AppUserRepository userRepo;
  private final UserSessionRepository sessionRepo;
  private final OtpVerificationRepository otpRepo;
  private final ShoppingCartRepository cartRepo;
  private final UserAddressRepository addressRepo;
  private final OrderRepository orderRepo;
  private final PaymentTransactionRepository paymentRepo;
  private final SessionRegionService sessionService;
  private final boolean exposeOtpPreview;

  public AuthService(
      AppUserRepository userRepo,
      UserSessionRepository sessionRepo,
      OtpVerificationRepository otpRepo,
      ShoppingCartRepository cartRepo,
      UserAddressRepository addressRepo,
      OrderRepository orderRepo,
      PaymentTransactionRepository paymentRepo,
      SessionRegionService sessionService,
      @Value("${heritage.otp.expose-preview:true}") boolean exposeOtpPreview) {
    this.userRepo = userRepo;
    this.sessionRepo = sessionRepo;
    this.otpRepo = otpRepo;
    this.cartRepo = cartRepo;
    this.addressRepo = addressRepo;
    this.orderRepo = orderRepo;
    this.paymentRepo = paymentRepo;
    this.sessionService = sessionService;
    this.exposeOtpPreview = exposeOtpPreview;
  }

  public static String normalizeBdPhone(String raw) {
    if (raw == null) return "";
    String cleaned = raw.replaceAll("[\\s-]", "");
    if (cleaned.startsWith("+880")) return "0" + cleaned.substring(4);
    if (cleaned.startsWith("880")) return "0" + cleaned.substring(3);
    return cleaned;
  }

  public static boolean isValidBdPhone(String raw) {
    return BD_PHONE.matcher(raw == null ? "" : raw.replaceAll("[\\s-]", "")).matches();
  }

  public static boolean isValidOtpPhone(String raw, String countryCode) {
    String cleaned = raw == null ? "" : raw.replaceAll("[\\s()-]", "");
    if (isValidBdPhone(cleaned)) return true;
    return !"BD".equalsIgnoreCase(countryCode) && INTL_PHONE.matcher(cleaned).matches();
  }

  public static String normalizeOtpPhone(String raw, String countryCode) {
    String cleaned = raw == null ? "" : raw.replaceAll("[\\s()-]", "");
    if (cleaned.isEmpty()) return "";
    if (isValidBdPhone(cleaned)) return normalizeBdPhone(cleaned);
    if (!"BD".equalsIgnoreCase(countryCode) && INTL_PHONE.matcher(cleaned).matches()) {
      return cleaned.startsWith("+") ? cleaned : "+" + cleaned;
    }
    return cleaned;
  }

  private static String generateSixDigitOtp() {
    return String.valueOf(100000 + OTP_RANDOM.nextInt(900000));
  }

  private static String hashOtp(String otp) {
    try {
      MessageDigest md = MessageDigest.getInstance("SHA-256");
      byte[] digest = md.digest((otp == null ? "" : otp.trim()).getBytes(StandardCharsets.UTF_8));
      return HexFormat.of().formatHex(digest);
    } catch (Exception e) {
      throw new IllegalStateException("SHA-256 unavailable", e);
    }
  }

  private static String maskEmail(String email) {
    int idx = email.indexOf('@');
    if (idx <= 0) return email;
    String local = email.substring(0, idx);
    String visible = local.substring(0, Math.min(2, local.length()));
    return visible + "***" + email.substring(idx);
  }

  private static String maskPhone(String phone) {
    if (phone == null || phone.length() <= 5) return "***";
    return phone.substring(0, 3) + "****" + phone.substring(phone.length() - 4);
  }

  @Transactional
  public Map<String, Object> requestOtp(UserSession session, String fullNameRaw, String emailRaw, String phoneRaw, String countryCodeRaw) {
    String email = emailRaw == null ? "" : emailRaw.trim().toLowerCase();
    if (!EMAIL_PATTERN.matcher(email).matches()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter a valid email address.");
    }

    String targetCountry = (countryCodeRaw == null || countryCodeRaw.isBlank())
        ? session.getCountryCode()
        : countryCodeRaw.trim().toUpperCase().substring(0, Math.min(2, countryCodeRaw.trim().length()));

    if (!isValidOtpPhone(phoneRaw, targetCountry)) {
      throw new ApiException(
          HttpStatus.BAD_REQUEST,
          "BD".equals(targetCountry)
              ? "Please enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX)."
              : "Please enter a valid phone number (e.g. 017XXXXXXXX or +14155550199).");
    }

    String phone = normalizeOtpPhone(phoneRaw, targetCountry);
    AppUser existingUser = userRepo.findByEmailIgnoreCase(email).orElse(null);
    String fullName = fullNameRaw != null && !fullNameRaw.isBlank()
        ? fullNameRaw.trim()
        : (existingUser != null ? existingUser.getFullName() : "");

    if (fullName.length() < 2) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter your full name (min 2 characters).");
    }

    if (!targetCountry.equals(session.getCountryCode())) {
      sessionService.switchRegion(session, targetCountry, null);
    }

    otpRepo.findBySessionSessionIdAndStatus(session.getSessionId(), "PENDING")
        .forEach(old -> {
          old.setStatus("SUPERSEDED");
          otpRepo.save(old);
        });

    String emailOtp = generateSixDigitOtp();
    String phoneOtp = generateSixDigitOtp();

    OtpVerification challenge = new OtpVerification();
    challenge.setSession(session);
    challenge.setUser(existingUser);
    challenge.setFullName(fullName);
    challenge.setEmail(email);
    challenge.setPhone(phone);
    challenge.setEmailOtpHash(hashOtp(emailOtp));
    challenge.setPhoneOtpHash(hashOtp(phoneOtp));
    challenge.setExpiresAt(Instant.now().plus(10, ChronoUnit.MINUTES));
    challenge = otpRepo.save(challenge);

    log.info("[OTP DISPATCH] Email -> {}: {} | Phone -> {}: {}", email, emailOtp, phone, phoneOtp);

    Map<String, Object> response = new LinkedHashMap<>();
    response.put("challengeId", challenge.getOtpId());
    response.put("email", email);
    response.put("phone", phone);
    response.put("maskedEmail", maskEmail(email));
    response.put("maskedPhone", maskPhone(phone));
    response.put("expiresInSeconds", 600);
    response.put("channelStatus", Map.of("emailVerified", false, "phoneVerified", false));
    if (exposeOtpPreview) {
      response.put("devOtpPreview", Map.of("emailOtp", emailOtp, "phoneOtp", phoneOtp));
    }
    response.put("message", "6-digit verification OTPs sent to your email and phone number.");
    return response;
  }

  public record OtpVerifyResult(boolean verificationComplete, boolean emailVerified, boolean phoneVerified, UserSession session) {}

  @Transactional(noRollbackFor = ApiException.class)
  public OtpVerifyResult verifyOtp(UserSession session, Long challengeId, String emailOtpRaw, String phoneOtpRaw) {
    if (challengeId == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "OTP challengeId is required.");
    }
    String emailOtp = emailOtpRaw == null ? "" : emailOtpRaw.trim();
    String phoneOtp = phoneOtpRaw == null ? "" : phoneOtpRaw.trim();
    if (emailOtp.isEmpty() && phoneOtp.isEmpty()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter the Email OTP and Phone OTP.");
    }

    OtpVerification challenge = otpRepo.findByOtpIdAndSessionSessionId(challengeId, session.getSessionId())
        .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "OTP challenge is no longer active. Please request a new OTP."));

    if (!"PENDING".equals(challenge.getStatus())) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "OTP challenge is no longer active. Please request a new OTP.");
    }
    if (!challenge.getExpiresAt().isAfter(Instant.now())) {
      challenge.setStatus("EXPIRED");
      otpRepo.save(challenge);
      throw new ApiException(HttpStatus.BAD_REQUEST, "OTP has expired. Please request a new OTP.");
    }
    if (challenge.getAttempts() >= challenge.getMaxAttempts()) {
      challenge.setStatus("EXPIRED");
      otpRepo.save(challenge);
      throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Too many failed OTP attempts. Please request a new OTP.");
    }

    boolean nextEmailVerified = Integer.valueOf(1).equals(challenge.getEmailVerified());
    boolean nextPhoneVerified = Integer.valueOf(1).equals(challenge.getPhoneVerified());
    List<String> errors = new ArrayList<>();

    if (!nextEmailVerified) {
      if (emailOtp.isEmpty()) {
        errors.add("Email OTP is required");
      } else if (hashOtp(emailOtp).equals(challenge.getEmailOtpHash())) {
        nextEmailVerified = true;
      } else {
        errors.add("Invalid Email OTP");
      }
    }

    if (!nextPhoneVerified) {
      if (phoneOtp.isEmpty()) {
        errors.add("Phone OTP is required");
      } else if (hashOtp(phoneOtp).equals(challenge.getPhoneOtpHash())) {
        nextPhoneVerified = true;
      } else {
        errors.add("Invalid Phone OTP");
      }
    }

    if (!errors.isEmpty()) {
      int nextAttempts = challenge.getAttempts() + 1;
      challenge.setEmailVerified(nextEmailVerified ? 1 : 0);
      challenge.setPhoneVerified(nextPhoneVerified ? 1 : 0);
      challenge.setAttempts(nextAttempts);
      if (nextAttempts >= challenge.getMaxAttempts()) {
        challenge.setStatus("EXPIRED");
      }
      otpRepo.save(challenge);
      throw new ApiException(HttpStatus.BAD_REQUEST, String.join(" & ", errors) + ".");
    }

    if (!nextEmailVerified || !nextPhoneVerified) {
      challenge.setEmailVerified(nextEmailVerified ? 1 : 0);
      challenge.setPhoneVerified(nextPhoneVerified ? 1 : 0);
      otpRepo.save(challenge);
      return new OtpVerifyResult(false, nextEmailVerified, nextPhoneVerified, session);
    }

    AppUser user = userRepo.findByEmailIgnoreCase(challenge.getEmail()).orElse(null);
    Instant now = Instant.now();
    if (user == null) {
      user = new AppUser();
      user.setFullName(challenge.getFullName());
      user.setEmail(challenge.getEmail());
      user.setPhone(challenge.getPhone());
      user.setEmailVerified(1);
      user.setPhoneVerified(1);
      user.setEmailVerifiedAt(now);
      user.setPhoneVerifiedAt(now);
      byte[] randomBytes = new byte[24];
      OTP_RANDOM.nextBytes(randomBytes);
      user.setPasswordHash(passwordEncoder.encode(HexFormat.of().formatHex(randomBytes)));
      user.setCountryCode(session.getCountryCode());
      user.setRole("CUSTOMER");
      user = userRepo.save(user);
    } else {
      if (challenge.getFullName() != null && !challenge.getFullName().isBlank()) {
        user.setFullName(challenge.getFullName());
      }
      user.setPhone(challenge.getPhone());
      user.setEmailVerified(1);
      user.setPhoneVerified(1);
      if (user.getEmailVerifiedAt() == null) user.setEmailVerifiedAt(now);
      user.setPhoneVerifiedAt(now);
      user.setUpdatedAt(now);
      user = userRepo.save(user);
    }

    challenge.setUser(user);
    challenge.setEmailVerified(1);
    challenge.setPhoneVerified(1);
    challenge.setStatus("VERIFIED");
    challenge.setVerifiedAt(now);
    otpRepo.save(challenge);

    session.setOtpVerified(1);
    session.setEmailVerified(1);
    session.setPhoneVerified(1);
    session.setOtpVerifiedAt(now);
    UserSession bound = bindUserToSession(user, session);
    return new OtpVerifyResult(true, true, true, bound);
  }

  @Transactional
  public UserSession register(UserSession session, String fullName, String email, String phoneRaw, String password) {
    if (fullName == null || fullName.isBlank() || email == null || email.isBlank() || password == null || password.length() < 6) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Full name, valid email, and password (min 6 chars) are required.");
    }
    String normalizedEmail = email.trim().toLowerCase();
    String phone = normalizeBdPhone(phoneRaw);
    if (!phone.isBlank() && !isValidBdPhone(phone)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).");
    }
    if (userRepo.existsByEmailIgnoreCase(normalizedEmail)) {
      throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists.");
    }

    AppUser user = new AppUser();
    user.setFullName(fullName.trim());
    user.setEmail(normalizedEmail);
    user.setPhone(phone.isBlank() ? null : phone);
    user.setPasswordHash(passwordEncoder.encode(password));
    user.setCountryCode("BD");
    user.setRole("CUSTOMER");
    user = userRepo.save(user);

    return bindUserToSession(user, session);
  }

  @Transactional
  public UserSession login(UserSession session, String email, String password) {
    AppUser user = userRepo.findByEmailIgnoreCaseAndIsActive(email == null ? "" : email.trim(), 1)
        .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));
    if (!passwordEncoder.matches(password == null ? "" : password, user.getPasswordHash())) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
    }
    return bindUserToSession(user, session);
  }

  @Transactional
  public UserSession logout(UserSession session, HttpServletRequest req, HttpServletResponse res) {
    session.setIsRevoked(1);
    session.setUpdatedAt(Instant.now());
    sessionRepo.save(session);
    return sessionService.createFreshSession(req, res, session.getCountryCode());
  }

  private UserSession bindUserToSession(AppUser user, UserSession session) {
    session.setUser(user);
    session.setLoginAt(Instant.now());
    session.setLastActiveAt(Instant.now());
    session.setUpdatedAt(Instant.now());
    session = sessionRepo.save(session);

    cartRepo.findBySessionSessionIdAndStatusAndUserIsNull(session.getSessionId(), "ACTIVE")
        .forEach(cart -> { cart.setUser(user); cart.setUpdatedAt(Instant.now()); cartRepo.save(cart); });

    addressRepo.findBySessionTokenAndUserIsNull(session.getSessionToken())
        .forEach(addr -> { addr.setUser(user); addressRepo.save(addr); });

    orderRepo.findBySessionSessionIdAndUserIsNull(session.getSessionId())
        .forEach(order -> {
          order.setUser(user);
          orderRepo.save(order);
          paymentRepo.findByOrderOrderId(order.getOrderId()).forEach(tx -> {
            if (tx.getUser() == null) {
              tx.setUser(user);
              paymentRepo.save(tx);
            }
          });
        });

    return session;
  }
}
