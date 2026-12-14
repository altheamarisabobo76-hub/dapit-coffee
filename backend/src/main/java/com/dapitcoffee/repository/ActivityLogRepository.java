package com.dapitcoffee.repository;

import com.dapitcoffee.entity.ActivityLog;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ActivityLogRepository extends JpaRepository<ActivityLog, Long> {

    @EntityGraph(attributePaths = {"user"})
    List<ActivityLog> findAllByOrderByCreatedAtDesc(Pageable pageable);

    @EntityGraph(attributePaths = {"user"})
    List<ActivityLog> findAllByOrderByCreatedAtDesc();

    long countByCreatedAtAfter(java.time.LocalDateTime after);
}
