package com.dapitcoffee.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(length = 1000)
    private String description;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(nullable = false)
    private boolean available = true;

    @Column(name = "manually_disabled", nullable = false)
    private boolean manuallyDisabled = false;

    @Column(nullable = false)
    private boolean active = true;

    @Column(nullable = false)
    private boolean featured = false;

    @Column(name = "best_seller", nullable = false)
    private boolean bestSeller = false;

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("displayOrder ASC, id ASC")
    @BatchSize(size = 50)
    private java.util.List<ProductSize> sizes = new java.util.ArrayList<>();

    @OneToOne(mappedBy = "product", fetch = FetchType.LAZY)
    private Recipe recipe;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public Category getCategory() {
        return category;
    }

    public void setCategory(Category category) {
        this.category = category;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public boolean isAvailable() {
        return available;
    }

    public void setAvailable(boolean available) {
        this.available = available;
    }

    public boolean isManuallyDisabled() {
        return manuallyDisabled;
    }

    public void setManuallyDisabled(boolean manuallyDisabled) {
        this.manuallyDisabled = manuallyDisabled;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public boolean isFeatured() {
        return featured;
    }

    public void setFeatured(boolean featured) {
        this.featured = featured;
    }

    public boolean isBestSeller() {
        return bestSeller;
    }

    public void setBestSeller(boolean bestSeller) {
        this.bestSeller = bestSeller;
    }

    public java.util.List<ProductSize> getSizes() {
        return sizes;
    }

    public void setSizes(java.util.List<ProductSize> sizes) {
        this.sizes = sizes;
    }

    /**
     * Drinks (hot coffee, iced coffee, non-coffee, frappes, sodas) support sugar levels.
     * Pastries/rice meals and snacks do not.
     */
    public boolean isDrink() {
        return switch (categoryName()) {
            case "hot coffee", "iced coffee", "non-coffee", "frappes", "sodas" -> true;
            default -> false;
        };
    }

    /** Add-ons apply to coffee-bar drinks, but not to bottled-style sodas or food. */
    public boolean supportsAddOns() {
        return switch (categoryName()) {
            case "hot coffee", "iced coffee", "non-coffee", "frappes" -> true;
            default -> false;
        };
    }

    private String categoryName() {
        if (category == null || category.getName() == null) {
            return "";
        }
        return category.getName().trim().toLowerCase(java.util.Locale.ROOT);
    }

    public Recipe getRecipe() {
        return recipe;
    }

    public void setRecipe(Recipe recipe) {
        this.recipe = recipe;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
