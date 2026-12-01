package com.heritage.bd.repository;

import com.heritage.bd.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long> {
  List<Order> findByUserUserIdOrSessionSessionIdOrderByOrderIdDesc(Long userId, Long sessionId);
  List<Order> findBySessionSessionIdOrderByOrderIdDesc(Long sessionId);
  List<Order> findBySessionSessionIdAndUserIsNull(Long sessionId);
}
