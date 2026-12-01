package com.heritage.bd;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.heritage.bd.entity.Product;
import com.heritage.bd.entity.ProductCategory;
import com.heritage.bd.repository.ProductCategoryRepository;
import com.heritage.bd.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class HeritageApiIntegrationTest {
  @Autowired private MockMvc mockMvc;
  @Autowired private ObjectMapper objectMapper;
  @Autowired private ProductCategoryRepository categoryRepo;
  @Autowired private ProductRepository productRepo;

  private Long seededProductId;

  @BeforeEach
  void seed() {
    if (productRepo.count() == 0) {
      ProductCategory cat = new ProductCategory();
      cat.setName("Jamdani & Muslin");
      cat.setSlug("jamdani-muslin");
      cat.setOriginRegion("Sonargaon, Narayanganj");
      cat.setDescription("Handloom muslin.");
      cat = categoryRepo.save(cat);

      Product p = new Product();
      p.setCategory(cat);
      p.setSku("HRT-JAM-001");
      p.setName("Dhakai Jamdani Saree");
      p.setSlug("dhakai-jamdani-saree");
      p.setArtisanName("Ustad Karim Guild");
      p.setHeritageOrigin("Rupganj, Narayanganj");
      p.setCraftEra("17th Century");
      p.setStory("Handwoven over 45 days.");
      p.setMaterial("100-count cotton");
      p.setDimensions("5.5m x 1.18m");
      p.setPriceBdt(BigDecimal.valueOf(24500));
      p.setStockQty(5);
      p.setImageUrl("/images/jamdani-saree.jpg");
      p = productRepo.save(p);
      seededProductId = p.getProductId();
    } else {
      seededProductId = productRepo.findAll().get(0).getProductId();
    }
  }

  @Test
  void worldwideVisitorCanBrowseButCannotAddToCartOutsideBd() throws Exception {
    MvcResult sessionRes = mockMvc.perform(get("/api/session?country=US"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.countryCode").value("US"))
        .andExpect(jsonPath("$.canPurchase").value(false))
        .andReturn();

    String token = objectMapper.readTree(sessionRes.getResponse().getContentAsString()).get("sessionToken").asText();

    mockMvc.perform(get("/api/products").header("X-Session-Token", token))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.products", hasSize(greaterThanOrEqualTo(1))));

    mockMvc.perform(post("/api/cart/items")
            .header("X-Session-Token", token)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"productId\":" + seededProductId + ",\"quantity\":1}"))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.code").value("BD_ONLY_RESTRICTION"));
  }

  @Test
  void bdVisitorCanRegisterAddToCartAndCheckout() throws Exception {
    MvcResult sessionRes = mockMvc.perform(get("/api/session?country=BD"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.canPurchase").value(true))
        .andReturn();
    String token = objectMapper.readTree(sessionRes.getResponse().getContentAsString()).get("sessionToken").asText();

    mockMvc.perform(post("/api/auth/register")
            .header("X-Session-Token", token)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"fullName\":\"Nusrat Jahan\",\"email\":\"nusrat@bd.test\",\"phone\":\"01811223344\",\"password\":\"secret123\"}"))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.user.EMAIL").value("nusrat@bd.test"));

    mockMvc.perform(post("/api/cart/items")
            .header("X-Session-Token", token)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"productId\":" + seededProductId + ",\"quantity\":1,\"countryCode\":\"BD\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.cart.itemCount").value(1));

    MvcResult checkoutRes = mockMvc.perform(post("/api/checkout")
            .header("X-Session-Token", token)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"deliveryCountryCode\":\"BD\",\"paymentMethod\":\"BKASH\",\"payerPhone\":\"01811223344\",\"address\":{\"countryCode\":\"BD\",\"recipientName\":\"Nusrat Jahan\",\"phone\":\"01811223344\",\"division\":\"Dhaka\",\"district\":\"Dhaka\",\"postalCode\":\"1207\",\"streetAddress\":\"Dhanmondi\"}}"))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.order.DELIVERY_COUNTRY_CODE").value("BD"))
        .andExpect(jsonPath("$.transaction.PAYMENT_METHOD").value("BKASH"))
        .andReturn();

    JsonNode node = objectMapper.readTree(checkoutRes.getResponse().getContentAsString());
    assert node.get("order").get("ORDER_NUMBER").asText().startsWith("HRT-");
  }

  @Test
  void userStartsWithEmailAndPhoneOtpVerification() throws Exception {
    MvcResult sessionRes = mockMvc.perform(get("/api/session?country=BD"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.otpVerified").value(false))
        .andReturn();
    String token = objectMapper.readTree(sessionRes.getResponse().getContentAsString()).get("sessionToken").asText();

    MvcResult otpReqRes = mockMvc.perform(post("/api/auth/otp/request")
            .header("X-Session-Token", token)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"fullName\":\"Tariqul Islam\",\"email\":\"tariqul@heritage.bd\",\"phone\":\"01712345678\",\"countryCode\":\"BD\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.challengeId").isNumber())
        .andExpect(jsonPath("$.devOtpPreview.emailOtp").isString())
        .andExpect(jsonPath("$.devOtpPreview.phoneOtp").isString())
        .andReturn();

    JsonNode otpNode = objectMapper.readTree(otpReqRes.getResponse().getContentAsString());
    long challengeId = otpNode.get("challengeId").asLong();
    String emailOtp = otpNode.get("devOtpPreview").get("emailOtp").asText();
    String phoneOtp = otpNode.get("devOtpPreview").get("phoneOtp").asText();

    mockMvc.perform(post("/api/auth/otp/verify")
            .header("X-Session-Token", token)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"challengeId\":" + challengeId + ",\"emailOtp\":\"" + emailOtp + "\",\"phoneOtp\":\"" + phoneOtp + "\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.verificationComplete").value(true))
        .andExpect(jsonPath("$.otpVerified").value(true))
        .andExpect(jsonPath("$.emailVerified").value(true))
        .andExpect(jsonPath("$.phoneVerified").value(true))
        .andExpect(jsonPath("$.user.EMAIL").value("tariqul@heritage.bd"))
        .andExpect(jsonPath("$.user.PHONE").value("01712345678"));
  }
}
