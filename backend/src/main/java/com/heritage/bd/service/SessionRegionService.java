package com.heritage.bd.service;

import com.heritage.bd.entity.UserSession;
import com.heritage.bd.exception.BdOnlyRestrictionException;
import com.heritage.bd.repository.UserSessionRepository;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.Map;

@Service
public class SessionRegionService {
  private static final SecureRandom RANDOM = new SecureRandom();

  public static final Map<String, RegionPreset> REGION_PRESETS = Map.of(
      "BD", new RegionPreset("Bangladesh", "Dhaka, BD", "BDT"),
      "US", new RegionPreset("United States", "New York, US", "USD"),
      "GB", new RegionPreset("United Kingdom", "London, GB", "GBP"),
      "DE", new RegionPreset("Germany / EU", "Berlin, DE", "EUR"),
      "AE", new RegionPreset("United Arab Emirates", "Dubai, AE", "USD"),
      "JP", new RegionPreset("Japan", "Tokyo, JP", "USD"),
      "CA", new RegionPreset("Canada", "Toronto, CA", "USD"),
      "AU", new RegionPreset("Australia", "Sydney, AU", "USD")
  );

  public record RegionPreset(String name, String ipRegion, String defaultCurrency) {}

  private final UserSessionRepository sessionRepo;

  public SessionRegionService(UserSessionRepository sessionRepo) {
    this.sessionRepo = sessionRepo;
  }

  @Transactional
  public UserSession getOrCreateSession(HttpServletRequest req, HttpServletResponse res) {
    String token = resolveToken(req);
    String headerCountry = req.getHeader("X-Country-Code");
    String queryCountry = req.getParameter("country");

    UserSession session = null;
    if (token != null && !token.isBlank()) {
      session = sessionRepo.findBySessionTokenAndIsRevokedAndExpiresAtAfter(token, 0, Instant.now()).orElse(null);
    }

    if (session == null) {
      String initialCountry = normalizeCountry(headerCountry != null ? headerCountry : queryCountry);
      session = createFreshSession(req, res, initialCountry);
    } else if (headerCountry != null && !headerCountry.isBlank()) {
      String override = normalizeCountry(headerCountry);
      if (!override.equals(session.getCountryCode())) {
        RegionPreset preset = REGION_PRESETS.getOrDefault(override, new RegionPreset(override, override + " International", "BD".equals(override) ? "BDT" : "USD"));
        session.setCountryCode(override);
        session.setIpRegion(preset.ipRegion());
        session.setViewCurrency(preset.defaultCurrency());
        session.setLastActiveAt(Instant.now());
        session.setUpdatedAt(Instant.now());
        session = sessionRepo.save(session);
      }
    } else {
      session.setLastActiveAt(Instant.now());
      session = sessionRepo.save(session);
    }

    return session;
  }

  @Transactional
  public UserSession createFreshSession(HttpServletRequest req, HttpServletResponse res, String countryCode) {
    String normalized = normalizeCountry(countryCode);
    RegionPreset preset = REGION_PRESETS.getOrDefault(normalized, new RegionPreset(normalized, normalized + " International", "BD".equals(normalized) ? "BDT" : "USD"));

    byte[] bytes = new byte[24];
    RANDOM.nextBytes(bytes);
    String newToken = HexFormat.of().formatHex(bytes);

    UserSession s = new UserSession();
    s.setSessionToken(newToken);
    s.setCountryCode(normalized);
    s.setViewCurrency(preset.defaultCurrency());
    s.setIpRegion(preset.ipRegion());
    String ua = req.getHeader("User-Agent");
    s.setUserAgent(ua == null ? "Unknown" : ua.substring(0, Math.min(ua.length(), 290)));
    s.setExpiresAt(Instant.now().plus(30, ChronoUnit.DAYS));
    s.setLastActiveAt(Instant.now());
    s = sessionRepo.save(s);

    ResponseCookie cookie = ResponseCookie.from("heritage_sid", newToken)
        .path("/")
        .httpOnly(true)
        .sameSite("Lax")
        .maxAge(30L * 24 * 60 * 60)
        .build();
    res.addHeader("Set-Cookie", cookie.toString());
    return s;
  }

  @Transactional
  public UserSession switchRegion(UserSession session, String nextCountryRaw, String viewCurrency) {
    String nextCountry = normalizeCountry(nextCountryRaw);
    RegionPreset preset = REGION_PRESETS.getOrDefault(nextCountry, new RegionPreset(nextCountry, nextCountry + " International", "BD".equals(nextCountry) ? "BDT" : "USD"));
    session.setCountryCode(nextCountry);
    session.setViewCurrency(viewCurrency != null && !viewCurrency.isBlank() ? viewCurrency.trim().toUpperCase() : preset.defaultCurrency());
    session.setIpRegion(preset.ipRegion());
    session.setLastActiveAt(Instant.now());
    session.setUpdatedAt(Instant.now());
    return sessionRepo.save(session);
  }

  public void requireBangladeshAccess(UserSession session, String requestedDeliveryCountry) {
    String effective = requestedDeliveryCountry == null || requestedDeliveryCountry.isBlank()
        ? session.getCountryCode()
        : requestedDeliveryCountry.trim().toUpperCase();
    if (!"BD".equals(session.getCountryCode()) || !"BD".equals(effective)) {
      throw new BdOnlyRestrictionException(session.getCountryCode(), effective);
    }
  }

  private String resolveToken(HttpServletRequest req) {
    String headerToken = req.getHeader("X-Session-Token");
    if (headerToken != null && !headerToken.isBlank()) return headerToken.trim();
    if (req.getCookies() != null) {
      for (Cookie c : req.getCookies()) {
        if ("heritage_sid".equals(c.getName()) && c.getValue() != null && !c.getValue().isBlank()) {
          return c.getValue().trim();
        }
      }
    }
    return null;
  }

  private String normalizeCountry(String raw) {
    if (raw == null || raw.isBlank()) return "BD";
    String c = raw.trim().toUpperCase();
    return c.length() > 2 ? c.substring(0, 2) : c;
  }
}
