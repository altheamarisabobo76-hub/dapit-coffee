package com.dapitcoffee.repository;

import com.dapitcoffee.entity.InventoryItem;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface InventoryItemRepository extends JpaRepository<InventoryItem, Long> {
    List<InventoryItem> findAllByOrderByNameAsc();
    List<InventoryItem> findByActiveTrueOrderByNameAsc();
    List<InventoryItem> findByActiveTrue();
    Optional<InventoryItem> findByNameIgnoreCase(String name);
    boolean existsByNameIgnoreCase(String name);
    long countByActiveTrue();
    long countBySupplier_Id(Long supplierId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from InventoryItem i where i.id in :ids order by i.id asc")
    List<InventoryItem> lockAllByIdIn(@Param("ids") Collection<Long> ids);
}
