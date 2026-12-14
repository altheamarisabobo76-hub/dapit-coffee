package com.dapitcoffee.repository;

import com.dapitcoffee.entity.Recipe;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface RecipeRepository extends JpaRepository<Recipe, Long> {

    @EntityGraph(attributePaths = {"product", "product.category", "ingredients", "ingredients.inventoryItem"})
    List<Recipe> findAllByOrderByUpdatedAtDesc();

    @EntityGraph(attributePaths = {"product", "product.category", "ingredients", "ingredients.inventoryItem"})
    @Query("select r from Recipe r where r.product.id = :productId")
    Optional<Recipe> findDetailedByProductId(@Param("productId") Long productId);

    Optional<Recipe> findByProduct_Id(Long productId);
    boolean existsByProduct_Id(Long productId);
    long countByActiveTrue();
}
