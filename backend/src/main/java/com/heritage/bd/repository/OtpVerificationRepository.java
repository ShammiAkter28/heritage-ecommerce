package com.heritage.bd.repository;

import com.heritage.bd.entity.OtpVerification;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface OtpVerificationRepository extends JpaRepository<OtpVerification, Long> {
  Optional<OtpVerification> findByOtpIdAndSessionSessionId(Long otpId, Long sessionId);
  List<OtpVerification> findBySessionSessionIdAndStatus(Long sessionId, String status);
}
