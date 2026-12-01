package com.heritage.bd.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {
  @ExceptionHandler(BdOnlyRestrictionException.class)
  public ResponseEntity<Map<String, Object>> handleBdOnly(BdOnlyRestrictionException ex) {
    return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
        "error", ex.getMessage(),
        "code", "BD_ONLY_RESTRICTION",
        "currentCountry", ex.getCurrentCountry(),
        "requestedDeliveryCountry", ex.getRequestedDeliveryCountry(),
        "allowedCountry", "BD"
    ));
  }

  @ExceptionHandler(ApiException.class)
  public ResponseEntity<Map<String, Object>> handleApi(ApiException ex) {
    return ResponseEntity.status(ex.getStatus()).body(Map.of("error", ex.getMessage()));
  }
}
