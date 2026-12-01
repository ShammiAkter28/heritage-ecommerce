package com.heritage.bd.repository;

import com.heritage.bd.entity.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {
  Optional<AppUser> findByEmailIgnoreCase(String email);
  Optional<AppUser> findByEmailIgnoreCaseAndIsActive(String email, Integer isActive);
  boolean existsByEmailIgnoreCase(String email);
}
