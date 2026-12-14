package com.dapitcoffee.repository;

import com.dapitcoffee.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Long> {
    List<Category> findAllByOrderByDisplayOrderAsc();
    List<Category> findByActiveTrueOrderByDisplayOrderAsc();
    Optional<Category> findByNameIgnoreCase(String name);
    long countByActiveTrue();
}
