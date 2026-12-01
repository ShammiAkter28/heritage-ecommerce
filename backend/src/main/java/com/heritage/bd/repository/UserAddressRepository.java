package com.heritage.bd.repository;

import com.heritage.bd.entity.UserAddress;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface UserAddressRepository extends JpaRepository<UserAddress, Long> {
  List<UserAddress> findByUserUserIdOrSessionTokenOrderByIsDefaultDescAddressIdDesc(Long userId, String sessionToken);
  List<UserAddress> findBySessionTokenOrderByIsDefaultDescAddressIdDesc(String sessionToken);
  List<UserAddress> findBySessionTokenAndUserIsNull(String sessionToken);
}
