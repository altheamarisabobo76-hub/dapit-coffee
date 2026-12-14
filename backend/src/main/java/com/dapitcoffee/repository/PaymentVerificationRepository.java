package com.dapitcoffee.repository;

import com.dapitcoffee.entity.PaymentVerification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PaymentVerificationRepository extends JpaRepository<PaymentVerification, Long> {

    @EntityGraph(attributePaths = {"payment", "payment.order", "payment.customer", "staff"})
    List<PaymentVerification> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"payment", "payment.order", "payment.customer", "staff"})
    List<PaymentVerification> findByPayment_IdOrderByCreatedAtDesc(Long paymentId);
}
