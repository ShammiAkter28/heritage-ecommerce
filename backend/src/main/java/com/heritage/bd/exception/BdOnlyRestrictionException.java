package com.heritage.bd.exception;

public class BdOnlyRestrictionException extends RuntimeException {
  private final String currentCountry;
  private final String requestedDeliveryCountry;

  public BdOnlyRestrictionException(String currentCountry, String requestedDeliveryCountry) {
    super("Worldwide visitors can explore the entire heritage showcase, while Add to Cart and Purchasing are exclusively enabled within Bangladesh (BD).");
    this.currentCountry = currentCountry;
    this.requestedDeliveryCountry = requestedDeliveryCountry;
  }

  public String getCurrentCountry() { return currentCountry; }
  public String getRequestedDeliveryCountry() { return requestedDeliveryCountry; }
}
