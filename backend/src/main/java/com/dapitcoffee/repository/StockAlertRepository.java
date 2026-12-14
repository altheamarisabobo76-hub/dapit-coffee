package com.dapitcoffee.repository;

import com.dapitcoffee.entity.StockAlert;
import com.dapitcoffee.entity.StockAlertType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StockAlertRepository extends JpaRepository<StockAlert, Long> {

    @EntityGraph(attributePaths = {"inventoryItem"})
    List<StockAlert> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"inventoryItem"})
    List<StockAlert> findByResolvedFalseOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"inventoryItem"})
    List<StockAlert> findByInventoryItem_IdOrderByCreatedAtDesc(Long itemId);

    List<StockAlert> findByInventoryItem_IdAndResolvedFalse(Long itemId);

    boolean existsByInventoryItem_IdAndAlertTypeAndResolvedFalse(Long itemId, StockAlertType alertType);

    long countByResolvedFalse();
}
