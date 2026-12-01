package com.heritage.bd.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "PRODUCT_CATEGORIES")
public class ProductCategory {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "CATEGORY_ID")
  private Long categoryId;

  @Column(name = "NAME", nullable = false, length = 120)
  private String name;

  @Column(name = "SLUG", nullable = false, unique = true, length = 120)
  private String slug;

  @Column(name = "ORIGIN_REGION", nullable = false, length = 150)
  private String originRegion;

  @Column(name = "DESCRIPTION", nullable = false, length = 1000)
  private String description;

  @Column(name = "IMAGE_URL", length = 300)
  private String imageUrl;

  @Column(name = "DISPLAY_ORDER", nullable = false)
  private Integer displayOrder = 0;

  @Column(name = "IS_ACTIVE", nullable = false)
  private Integer isActive = 1;

  @Column(name = "CREATED_AT", nullable = false, updatable = false)
  private Instant createdAt = Instant.now();

  public Long getCategoryId() { return categoryId; }
  public String getName() { return name; }
  public void setName(String name) { this.name = name; }
  public String getSlug() { return slug; }
  public void setSlug(String slug) { this.slug = slug; }
  public String getOriginRegion() { return originRegion; }
  public void setOriginRegion(String originRegion) { this.originRegion = originRegion; }
  public String getDescription() { return description; }
  public void setDescription(String description) { this.description = description; }
  public String getImageUrl() { return imageUrl; }
  public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
  public Integer getDisplayOrder() { return displayOrder; }
  public void setDisplayOrder(Integer displayOrder) { this.displayOrder = displayOrder; }
  public Integer getIsActive() { return isActive; }
  public void setIsActive(Integer isActive) { this.isActive = isActive; }
  public Instant getCreatedAt() { return createdAt; }
}
