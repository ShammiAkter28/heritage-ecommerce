package com.heritage.bd.repository;

import com.heritage.bd.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {
  List<Product> findByIsActiveOrderByIsFeaturedDescProductIdAsc(Integer isActive);
  List<Product> findByCategorySlugAndIsActiveOrderByIsFeaturedDescProductIdAsc(String slug, Integer isActive);
  Optional<Product> findBySlugAndIsActive(String slug, Integer isActive);
  long countByCategoryCategoryIdAndIsActive(Long categoryId, Integer isActive);

  @Modifying
  @Query("UPDATE Product p SET p.stockQty = p.stockQty - :qty WHERE p.productId = :productId AND p.stockQty >= :qty")
  int decrementStock(@Param("productId") Long productId, @Param("qty") Integer qty);
}
