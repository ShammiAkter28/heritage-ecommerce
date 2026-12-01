package com.heritage.bd.controller;

import com.heritage.bd.entity.AppUser;
import com.heritage.bd.entity.UserSession;
import com.heritage.bd.service.CartService;
import com.heritage.bd.service.SessionRegionService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.bind.annotation.*;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class SessionController {
  private final SessionRegionService sessionService;
  private final CartService cartService;

  public SessionController(SessionRegionService sessionService, CartService cartService) {
    this.sessionService = sessionService;
    this.cartService = cartService;
  }

  @GetMapping("/health")
  public Map<String, Object> health() {
    return Map.of("ok", true, "database", "Oracle 12c", "middleware", "Spring Boot REST API", "policy", "WORLDWIDE_BROWSE_BD_ONLY_PURCHASE");
  }

  @GetMapping("/session")
  public Map<String, Object> getSession(HttpServletRequest req, HttpServletResponse res) {
    UserSession session = sessionService.getOrCreateSession(req, res);
    return buildSessionPayload(session);
  }

  @PostMapping("/session/region")
  public Map<String, Object> switchRegion(
      HttpServletRequest req,
      HttpServletResponse res,
      @RequestBody Map<String, String> body) {
    UserSession session = sessionService.getOrCreateSession(req, res);
    UserSession updated = sessionService.switchRegion(session, body.get("countryCode"), body.get("viewCurrency"));
    return buildSessionPayload(updated);
  }

  public Map<String, Object> buildSessionPayload(UserSession session) {
    AppUser u = session.getUser();
    Map<String, Object> userMap = null;
    if (u != null) {
      userMap = new LinkedHashMap<>();
      userMap.put("USER_ID", u.getUserId());
      userMap.put("FULL_NAME", u.getFullName());
      userMap.put("EMAIL", u.getEmail());
      userMap.put("PHONE", u.getPhone());
      userMap.put("EMAIL_VERIFIED", u.getEmailVerified());
      userMap.put("PHONE_VERIFIED", u.getPhoneVerified());
      userMap.put("COUNTRY_CODE", u.getCountryCode());
      userMap.put("ROLE", u.getRole());
    }

    Map<String, Object> cart = cartService.buildCartPayload(session);
    SessionRegionService.RegionPreset preset = SessionRegionService.REGION_PRESETS.get(session.getCountryCode());

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("sessionToken", session.getSessionToken());
    out.put("countryCode", session.getCountryCode());
    out.put("countryName", preset != null ? preset.name() : session.getCountryCode());
    out.put("viewCurrency", session.getViewCurrency());
    out.put("ipRegion", session.getIpRegion());
    out.put("canPurchase", "BD".equals(session.getCountryCode()));
    out.put("otpVerified", Integer.valueOf(1).equals(session.getOtpVerified()));
    out.put("emailVerified", Integer.valueOf(1).equals(session.getEmailVerified()) || (u != null && Integer.valueOf(1).equals(u.getEmailVerified())));
    out.put("phoneVerified", Integer.valueOf(1).equals(session.getPhoneVerified()) || (u != null && Integer.valueOf(1).equals(u.getPhoneVerified())));
    out.put("bdOnlyPolicy", Map.of("worldwideBrowse", true, "cartAndPurchaseCountry", "BD", "currency", "BDT"));
    out.put("user", userMap);
    out.put("cartSummary", Map.of("itemCount", cart.get("itemCount"), "subtotalBdt", cart.get("subtotalBdt")));
    return out;
  }
}
