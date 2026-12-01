package com.heritage.bd.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "PRODUCTS")
public class Product {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "PRODUCT_ID")
  private Long productId;

  @ManyToOne(fetch = FetchType.EAGER)
  @JoinColumn(name = "CATEGORY_ID", nullable = false)
  private ProductCategory category;

  @Column(name = "SKU", nullable = false, unique = true, length = 50)
  private String sku;

  @Column(name = "NAME", nullable = false, length = 200)
  private String name;

  @Column(name = "SLUG", nullable = false, unique = true, length = 200)
  private String slug;

  @Column(name = "ARTISAN_NAME", nullable = false, length = 150)
  private String artisanName;

  @Column(name = "HERITAGE_ORIGIN", nullable = false, length = 150)
  private String heritageOrigin;

  @Column(name = "CRAFT_ERA", nullable = false, length = 150)
  private String craftEra;

  @Lob
  @Column(name = "STORY", nullable = false)
  private String story;

  @Column(name = "MATERIAL", nullable = false, length = 300)
  private String material;

  @Column(name = "DIMENSIONS", nullable = false, length = 200)
  private String dimensions;

  @Column(name = "PRICE_BDT", nullable = false, precision = 12, scale = 2)
  private BigDecimal priceBdt;

  @Column(name = "COMPARE_AT_BDT", precision = 12, scale = 2)
  private BigDecimal compareAtBdt;

  @Column(name = "STOCK_QTY", nullable = false)
  private Integer stockQty = 0;

  @Column(name = "IMAGE_URL", nullable = false, length = 300)
  private String imageUrl;

  @Lob
  @Column(name = "GALLERY_JSON")
  private String galleryJson = "[]";

  @Column(name = "IS_FEATURED", nullable = false)
  private Integer isFeatured = 0;

  @Column(name = "BD_ONLY_PURCHASE", nullable = false)
  private Integer bdOnlyPurchase = 1;

  @Column(name = "IS_ACTIVE", nullable = false)
  private Integer isActive = 1;

  @Column(name = "CREATED_AT", nullable = false, updatable = false)
  private Instant createdAt = Instant.now();

  public Long getProductId() { return productId; }
  public ProductCategory getCategory() { return category; }
  public void setCategory(ProductCategory category) { this.category = category; }
  public String getSku() { return sku; }
  public void setSku(String sku) { this.sku = sku; }
  public String getName() { return name; }
  public void setName(String name) { this.name = name; }
  public String getSlug() { return slug; }
  public void setSlug(String slug) { this.slug = slug; }
  public String getArtisanName() { return artisanName; }
  public void setArtisanName(String artisanName) { this.artisanName = artisanName; }
  public String getHeritageOrigin() { return heritageOrigin; }
  public void setHeritageOrigin(String heritageOrigin) { this.heritageOrigin = heritageOrigin; }
  public String getCraftEra() { return craftEra; }
  public void setCraftEra(String craftEra) { this.craftEra = craftEra; }
  public String getStory() { return story; }
  public void setStory(String story) { this.story = story; }
  public String getMaterial() { return material; }
  public void setMaterial(String material) { this.material = material; }
  public String getDimensions() { return dimensions; }
  public void setDimensions(String dimensions) { this.dimensions = dimensions; }
  public BigDecimal getPriceBdt() { return priceBdt; }
  public void setPriceBdt(BigDecimal priceBdt) { this.priceBdt = priceBdt; }
  public BigDecimal getCompareAtBdt() { return compareAtBdt; }
  public void setCompareAtBdt(BigDecimal compareAtBdt) { this.compareAtBdt = compareAtBdt; }
  public Integer getStockQty() { return stockQty; }
  public void setStockQty(Integer stockQty) { this.stockQty = stockQty; }
  public String getImageUrl() { return imageUrl; }
  public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
  public String getGalleryJson() { return galleryJson; }
  public Integer getIsFeatured() { return isFeatured; }
  public Integer getBdOnlyPurchase() { return bdOnlyPurchase; }
  public Integer getIsActive() { return isActive; }
  public Instant getCreatedAt() { return createdAt; }
}
