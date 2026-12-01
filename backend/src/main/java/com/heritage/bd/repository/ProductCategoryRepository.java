package com.heritage.bd.repository;

import com.heritage.bd.entity.ProductCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProductCategoryRepository extends JpaRepository<ProductCategory, Long> {
  List<ProductCategory> findByIsActiveOrderByDisplayOrderAscCategoryIdAsc(Integer isActive);
}
