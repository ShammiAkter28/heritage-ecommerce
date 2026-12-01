package com.heritage.bd.repository;

import com.heritage.bd.entity.ShoppingCart;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ShoppingCartRepository extends JpaRepository<ShoppingCart, Long> {
  Optional<ShoppingCart> findFirstByStatusAndUserUserIdOrderByCartIdDesc(String status, Long userId);
  Optional<ShoppingCart> findFirstByStatusAndSessionSessionIdOrderByCartIdDesc(String status, Long sessionId);
  List<ShoppingCart> findBySessionSessionIdAndStatusAndUserIsNull(Long sessionId, String status);
}
