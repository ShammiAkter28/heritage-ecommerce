package com.heritage.bd.controller;

import com.heritage.bd.entity.UserAddress;
import com.heritage.bd.entity.UserSession;
import com.heritage.bd.repository.UserAddressRepository;
import com.heritage.bd.service.CheckoutService;
import com.heritage.bd.service.SessionRegionService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/addresses")
public class AddressController {
  private final SessionRegionService sessionService;
  private final UserAddressRepository addressRepo;
  private final CheckoutService checkoutService;

  public AddressController(
      SessionRegionService sessionService,
      UserAddressRepository addressRepo,
      CheckoutService checkoutService) {
    this.sessionService = sessionService;
    this.addressRepo = addressRepo;
    this.checkoutService = checkoutService;
  }

  @GetMapping
  public Map<String, Object> listAddresses(HttpServletRequest req, HttpServletResponse res) {
    UserSession session = sessionService.getOrCreateSession(req, res);
    List<UserAddress> list = session.getUser() != null
        ? addressRepo.findByUserUserIdOrSessionTokenOrderByIsDefaultDescAddressIdDesc(
            session.getUser().getUserId(), session.getSessionToken())
        : addressRepo.findBySessionTokenOrderByIsDefaultDescAddressIdDesc(session.getSessionToken());

    List<Map<String, Object>> dtos = list.stream().map(a -> {
      Map<String, Object> m = new LinkedHashMap<>();
      m.put("ADDRESS_ID", a.getAddressId());
      m.put("RECIPIENT_NAME", a.getRecipientName());
      m.put("PHONE", a.getPhone());
      m.put("DIVISION", a.getDivision());
      m.put("DISTRICT", a.getDistrict());
      m.put("POSTAL_CODE", a.getPostalCode());
      m.put("STREET_ADDRESS", a.getStreetAddress());
      m.put("COUNTRY_CODE", a.getCountryCode());
      m.put("IS_DEFAULT", a.getIsDefault());
      return m;
    }).toList();

    return Map.of("addresses", dtos);
  }

  @PostMapping
  public ResponseEntity<Map<String, Object>> createAddress(
      HttpServletRequest req,
      HttpServletResponse res,
      @RequestBody Map<String, Object> body) {
    UserSession session = sessionService.getOrCreateSession(req, res);
    UserAddress saved = checkoutService.createBdAddress(session, body);
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("address", Map.of(
        "ADDRESS_ID", saved.getAddressId(),
        "RECIPIENT_NAME", saved.getRecipientName(),
        "PHONE", saved.getPhone(),
        "DIVISION", saved.getDivision(),
        "DISTRICT", saved.getDistrict(),
        "POSTAL_CODE", saved.getPostalCode(),
        "STREET_ADDRESS", saved.getStreetAddress(),
        "COUNTRY_CODE", saved.getCountryCode()
    )));
  }
}
