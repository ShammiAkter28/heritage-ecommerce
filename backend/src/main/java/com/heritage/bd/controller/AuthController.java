package com.heritage.bd.controller;

import com.heritage.bd.entity.UserSession;
import com.heritage.bd.service.AuthService;
import com.heritage.bd.service.SessionRegionService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
  private final SessionRegionService sessionService;
  private final AuthService authService;
  private final SessionController sessionController;

  public AuthController(SessionRegionService sessionService, AuthService authService, SessionController sessionController) {
    this.sessionService = sessionService;
    this.authService = authService;
    this.sessionController = sessionController;
  }

  @PostMapping("/otp/request")
  public Map<String, Object> requestOtp(
      HttpServletRequest req,
      HttpServletResponse res,
      @RequestBody Map<String, String> body) {
    UserSession session = sessionService.getOrCreateSession(req, res);
    return authService.requestOtp(
        session,
        body.get("fullName"),
        body.get("email"),
        body.get("phone"),
        body.get("countryCode"));
  }

  @PostMapping("/otp/verify")
  public Map<String, Object> verifyOtp(
      HttpServletRequest req,
      HttpServletResponse res,
      @RequestBody Map<String, Object> body) {
    UserSession session = sessionService.getOrCreateSession(req, res);
    Object challengeRaw = body.get("challengeId");
    Long challengeId = challengeRaw instanceof Number n
        ? n.longValue()
        : (challengeRaw != null && !challengeRaw.toString().isBlank() ? Long.parseLong(challengeRaw.toString()) : null);
    AuthService.OtpVerifyResult result = authService.verifyOtp(
        session,
        challengeId,
        body.get("emailOtp") != null ? body.get("emailOtp").toString() : null,
        body.get("phoneOtp") != null ? body.get("phoneOtp").toString() : null);

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("verificationComplete", result.verificationComplete());
    out.put("channelStatus", Map.of("emailVerified", result.emailVerified(), "phoneVerified", result.phoneVerified()));
    if (result.verificationComplete()) {
      out.putAll(sessionController.buildSessionPayload(result.session()));
    } else {
      out.put("message", "Partial verification saved. Please verify both Email and Phone OTPs.");
    }
    return out;
  }

  @PostMapping("/register")
  public ResponseEntity<Map<String, Object>> register(
      HttpServletRequest req,
      HttpServletResponse res,
      @RequestBody Map<String, String> body) {
    UserSession session = sessionService.getOrCreateSession(req, res);
    UserSession updated = authService.register(
        session,
        body.get("fullName"),
        body.get("email"),
        body.get("phone"),
        body.get("password"));
    return ResponseEntity.status(HttpStatus.CREATED).body(sessionController.buildSessionPayload(updated));
  }

  @PostMapping("/login")
  public Map<String, Object> login(
      HttpServletRequest req,
      HttpServletResponse res,
      @RequestBody Map<String, String> body) {
    UserSession session = sessionService.getOrCreateSession(req, res);
    UserSession updated = authService.login(session, body.get("email"), body.get("password"));
    return sessionController.buildSessionPayload(updated);
  }

  @PostMapping("/logout")
  public Map<String, Object> logout(HttpServletRequest req, HttpServletResponse res) {
    UserSession session = sessionService.getOrCreateSession(req, res);
    UserSession fresh = authService.logout(session, req, res);
    return sessionController.buildSessionPayload(fresh);
  }
}
