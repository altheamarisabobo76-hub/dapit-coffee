package com.dapitcoffee.repository;

import com.dapitcoffee.entity.InventoryTransaction;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InventoryTransactionRepository extends JpaRepository<InventoryTransaction, Long> {

    @EntityGraph(attributePaths = {"inventoryItem", "performedBy"})
    List<InventoryTransaction> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"inventoryItem", "performedBy"})
    List<InventoryTransaction> findTop15ByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"inventoryItem", "performedBy"})
    List<InventoryTransaction> findByInventoryItem_IdOrderByCreatedAtDesc(Long itemId);
}
