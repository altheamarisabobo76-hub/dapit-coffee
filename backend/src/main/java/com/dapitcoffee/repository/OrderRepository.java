package com.dapitcoffee.repository;

import com.dapitcoffee.entity.Order;
import com.dapitcoffee.entity.OrderStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    @EntityGraph(attributePaths = {"customer", "items", "items.product", "payment", "payment.verifiedBy"})
    List<Order> findByCustomer_IdOrderByCreatedAtDesc(Long customerId);

    @EntityGraph(attributePaths = {"customer", "items", "items.product", "payment", "payment.verifiedBy"})
    List<Order> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"customer", "items", "items.product", "payment", "payment.verifiedBy"})
    List<Order> findByStatusInOrderByCreatedAtDesc(Collection<OrderStatus> statuses);

    @EntityGraph(attributePaths = {"customer", "items", "items.product", "payment", "payment.verifiedBy"})
    List<Order> findTop10ByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"customer", "items", "items.product", "payment", "payment.verifiedBy"})
    @Query("select o from Order o where o.id = :id")
    Optional<Order> findDetailedById(@Param("id") Long id);

    @EntityGraph(attributePaths = {"customer", "items", "items.product", "payment", "payment.verifiedBy"})
    Optional<Order> findByReference(String reference);

    @EntityGraph(attributePaths = {"customer", "items", "items.product", "payment", "payment.verifiedBy"})
    Optional<Order> findByCustomer_IdAndId(Long customerId, Long id);

    long countByStatus(OrderStatus status);
    long countByCreatedAtBetween(LocalDateTime from, LocalDateTime to);
    long countByPaymentStatus(com.dapitcoffee.entity.PaymentStatus status);

    @Query("select coalesce(sum(o.total), 0) from Order o where o.paymentStatus = com.dapitcoffee.entity.PaymentStatus.PAID")
    BigDecimal sumPaidRevenue();

    @Query("select coalesce(sum(o.total), 0) from Order o where o.paymentStatus = com.dapitcoffee.entity.PaymentStatus.PAID and o.createdAt between :from and :to")
    BigDecimal sumPaidRevenueBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);
}
