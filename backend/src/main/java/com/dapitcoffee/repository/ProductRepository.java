package com.dapitcoffee.repository;

import com.dapitcoffee.entity.Product;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    String DETAILS = "category,recipe,recipe.ingredients,recipe.ingredients.inventoryItem";

    @EntityGraph(attributePaths = {"category", "recipe", "recipe.ingredients", "recipe.ingredients.inventoryItem"})
    List<Product> findAllByOrderByNameAsc();

    @EntityGraph(attributePaths = {"category", "recipe", "recipe.ingredients", "recipe.ingredients.inventoryItem"})
    List<Product> findByActiveTrueOrderByNameAsc();

    @EntityGraph(attributePaths = {"category", "recipe", "recipe.ingredients", "recipe.ingredients.inventoryItem"})
    List<Product> findByIdInOrderByNameAsc(List<Long> ids);

    @EntityGraph(attributePaths = {"category", "recipe", "recipe.ingredients", "recipe.ingredients.inventoryItem"})
    List<Product> findByCategory_IdAndActiveTrueOrderByNameAsc(Long categoryId);

    @EntityGraph(attributePaths = {"category", "recipe", "recipe.ingredients", "recipe.ingredients.inventoryItem"})
    List<Product> findByActiveTrueAndAvailableTrueOrderByNameAsc();

    @EntityGraph(attributePaths = {"category", "recipe", "recipe.ingredients", "recipe.ingredients.inventoryItem"})
    List<Product> findByActiveTrueAndFeaturedTrueOrderByNameAsc();

    @EntityGraph(attributePaths = {"category", "recipe", "recipe.ingredients", "recipe.ingredients.inventoryItem"})
    List<Product> findByActiveTrueAndBestSellerTrueOrderByNameAsc();

    @EntityGraph(attributePaths = {"category", "recipe", "recipe.ingredients", "recipe.ingredients.inventoryItem"})
    Optional<Product> findDetailedById(Long id);

    boolean existsByNameIgnoreCase(String name);
    long countByActiveTrue();
    long countByCategory_Id(Long categoryId);
    long countByAvailableTrueAndActiveTrue();
}
