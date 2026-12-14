package com.dapitcoffee.repository;

import com.dapitcoffee.entity.Payment;
import com.dapitcoffee.entity.PaymentMethod;
import com.dapitcoffee.entity.PaymentStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    String GRAPH = "order,customer,verifiedBy";

    @EntityGraph(attributePaths = {"order", "customer", "verifiedBy"})
    List<Payment> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"order", "customer", "verifiedBy"})
    List<Payment> findByStatusOrderByCreatedAtDesc(PaymentStatus status);

    @EntityGraph(attributePaths = {"order", "customer", "verifiedBy"})
    List<Payment> findByStatusAndMethodOrderByCreatedAtDesc(PaymentStatus status, PaymentMethod method);

    @EntityGraph(attributePaths = {"order", "customer", "verifiedBy"})
    List<Payment> findByMethodOrderByCreatedAtDesc(PaymentMethod method);

    @EntityGraph(attributePaths = {"order", "customer", "verifiedBy"})
    List<Payment> findByCustomer_IdOrderByCreatedAtDesc(Long customerId);

    @EntityGraph(attributePaths = {"order", "customer", "verifiedBy"})
    Optional<Payment> findDetailedById(Long id);

    @EntityGraph(attributePaths = {"order", "customer", "verifiedBy"})
    Optional<Payment> findByOrder_Id(Long orderId);

    Optional<Payment> findByGcashReferenceIgnoreCase(String gcashReference);
    boolean existsByGcashReferenceIgnoreCase(String gcashReference);
    long countByStatus(PaymentStatus status);
    long countByStatusAndMethod(PaymentStatus status, PaymentMethod method);
}
