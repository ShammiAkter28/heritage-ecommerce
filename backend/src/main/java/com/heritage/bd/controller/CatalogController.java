package com.heritage.bd.controller;

import com.heritage.bd.entity.Product;
import com.heritage.bd.entity.ProductCategory;
import com.heritage.bd.exception.ApiException;
import com.heritage.bd.repository.ProductCategoryRepository;
import com.heritage.bd.repository.ProductRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api")
public class CatalogController {
  private final ProductCategoryRepository categoryRepo;
  private final ProductRepository productRepo;

  public CatalogController(ProductCategoryRepository categoryRepo, ProductRepository productRepo) {
    this.categoryRepo = categoryRepo;
    this.productRepo = productRepo;
  }

  @GetMapping("/categories")
  public Map<String, Object> listCategories() {
    List<Map<String, Object>> categories = categoryRepo.findByIsActiveOrderByDisplayOrderAscCategoryIdAsc(1).stream()
        .map(c -> toCategoryDto(c))
        .toList();
    return Map.of("categories", categories);
  }

  @GetMapping("/products")
  public Map<String, Object> listProducts(
      @RequestParam(required = false) String category,
      @RequestParam(required = false) String q,
      @RequestParam(required = false) String featured) {
    List<Product> base = (category != null && !category.isBlank() && !"all".equalsIgnoreCase(category))
        ? productRepo.findByCategorySlugAndIsActiveOrderByIsFeaturedDescProductIdAsc(category, 1)
        : productRepo.findByIsActiveOrderByIsFeaturedDescProductIdAsc(1);

    String query = q == null ? "" : q.trim().toLowerCase();
    List<Map<String, Object>> products = base.stream()
        .filter(p -> !"1".equals(featured) || Integer.valueOf(1).equals(p.getIsFeatured()))
        .filter(p -> query.isEmpty()
            || p.getName().toLowerCase().contains(query)
            || p.getArtisanName().toLowerCase().contains(query)
            || p.getHeritageOrigin().toLowerCase().contains(query)
            || p.getStory().toLowerCase().contains(query)
            || p.getCategory().getName().toLowerCase().contains(query))
        .map(this::toProductDto)
        .toList();

    return Map.of("products", products);
  }

  @GetMapping("/products/{slug}")
  public Map<String, Object> getProduct(@PathVariable String slug) {
    Product p = productRepo.findBySlugAndIsActive(slug, 1)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Heritage piece not found."));
    return Map.of("product", toProductDto(p));
  }

  private Map<String, Object> toCategoryDto(ProductCategory c) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("CATEGORY_ID", c.getCategoryId());
    m.put("NAME", c.getName());
    m.put("SLUG", c.getSlug());
    m.put("ORIGIN_REGION", c.getOriginRegion());
    m.put("DESCRIPTION", c.getDescription());
    m.put("IMAGE_URL", c.getImageUrl());
    m.put("DISPLAY_ORDER", c.getDisplayOrder());
    m.put("PRODUCT_COUNT", productRepo.countByCategoryCategoryIdAndIsActive(c.getCategoryId(), 1));
    return m;
  }

  private Map<String, Object> toProductDto(Product p) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("PRODUCT_ID", p.getProductId());
    m.put("CATEGORY_ID", p.getCategory().getCategoryId());
    m.put("CATEGORY_NAME", p.getCategory().getName());
    m.put("CATEGORY_SLUG", p.getCategory().getSlug());
    m.put("CATEGORY_REGION", p.getCategory().getOriginRegion());
    m.put("SKU", p.getSku());
    m.put("NAME", p.getName());
    m.put("SLUG", p.getSlug());
    m.put("ARTISAN_NAME", p.getArtisanName());
    m.put("HERITAGE_ORIGIN", p.getHeritageOrigin());
    m.put("CRAFT_ERA", p.getCraftEra());
    m.put("STORY", p.getStory());
    m.put("MATERIAL", p.getMaterial());
    m.put("DIMENSIONS", p.getDimensions());
    m.put("PRICE_BDT", p.getPriceBdt());
    m.put("COMPARE_AT_BDT", p.getCompareAtBdt());
    m.put("STOCK_QTY", p.getStockQty());
    m.put("IMAGE_URL", p.getImageUrl());
    m.put("IS_FEATURED", p.getIsFeatured());
    m.put("BD_ONLY_PURCHASE", p.getBdOnlyPurchase());
    return m;
  }
}
