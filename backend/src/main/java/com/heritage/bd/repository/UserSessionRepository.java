package com.heritage.bd.repository;

import com.heritage.bd.entity.UserSession;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.Optional;

public interface UserSessionRepository extends JpaRepository<UserSession, Long> {
  Optional<UserSession> findBySessionTokenAndIsRevokedAndExpiresAtAfter(
      String sessionToken, Integer isRevoked, Instant now);
}
