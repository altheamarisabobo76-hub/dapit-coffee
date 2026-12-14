package com.dapitcoffee.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * All request and response payloads for the Dapit Coffee REST API.
 * Grouping them in one file keeps the API contract easy to review.
 */
public final class ApiDtos {

    private ApiDtos() {
    }

    // ------------------------------------------------------------------ AUTH
    public record RegisterRequest(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Email @Size(max = 150) String email,
            @NotBlank @Size(min = 6, max = 72) String password,
            @Size(max = 30) String phone,
            @Size(max = 255) String address) {
    }

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password) {
    }

    public record AuthResponse(String token, String tokenType, UserResponse user) {
    }

    public record ProfileUpdateRequest(
            @NotBlank @Size(max = 120) String fullName,
            @Size(max = 30) String phone,
            @Size(max = 255) String address) {
    }

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 6, max = 72) String newPassword) {
    }

    public record UserResponse(
            Long id,
            String fullName,
            String email,
            String phone,
            String address,
            String role,
            boolean active,
            LocalDateTime createdAt,
            Long orderCount,
            BigDecimal totalSpent) {
    }

    // -------------------------------------------------------------- CATALOG
    public record CategoryResponse(
            Long id,
            String name,
            String description,
            int displayOrder,
            boolean active,
            long productCount) {
    }

    public record CategoryRequest(
            @NotBlank @Size(max = 80) String name,
            @Size(max = 255) String description,
            Integer displayOrder,
            Boolean active) {
    }

    public record ProductResponse(
            Long id,
            String name,
            String description,
            BigDecimal price,
            Long categoryId,
            String category,
            boolean drink,
            String imageUrl,
            boolean available,
            boolean manuallyDisabled,
            boolean active,
            boolean featured,
            boolean bestSeller,
            boolean hasRecipe,
            BigDecimal recipeCost,
            List<ProductSizeResponse> sizes,
            List<AddOnResponse> addOns) {
    }

    public record ProductSizeResponse(
            Long id,
            String name,
            BigDecimal priceAdjustment,
            int displayOrder,
            boolean active) {
    }

    public record ProductSizeRequest(
            @NotBlank @Size(max = 60) String name,
            @NotNull BigDecimal priceAdjustment,
            Integer displayOrder,
            Boolean active) {
    }

    public record AddOnResponse(
            Long id,
            String name,
            BigDecimal price,
            int displayOrder,
            boolean active) {
    }

    public record AddOnRequest(
            @NotBlank @Size(max = 80) String name,
            @NotNull @DecimalMin("0.00") BigDecimal price,
            Integer displayOrder,
            Boolean active) {
    }

    public record ProductRequest(
            @NotBlank @Size(max = 120) String name,
            @Size(max = 1000) String description,
            @NotNull @DecimalMin("0.00") BigDecimal price,
            @NotNull Long categoryId,
            @Size(max = 500) String imageUrl,
            Boolean featured,
            Boolean bestSeller,
            Boolean manuallyDisabled,
            Boolean active) {
    }

    // ---------------------------------------------------------------- ORDERS
    public record OrderItemRequest(
            @NotNull Long productId,
            @NotNull @Min(1) @Max(50) Integer quantity,
            @Size(max = 500) String specialInstructions,
            Long sizeId,
            List<Long> addOnIds,
            @Size(max = 20) String sugarLevel) {
    }

    public record CreateOrderRequest(
            @NotEmpty @Size(max = 40) List<OrderItemRequest> items,
            @NotBlank @Size(max = 120) String customerName,
            @NotBlank @Size(max = 30) String contactNumber,
            @NotNull LocalDateTime pickupTime,
            @Size(max = 1000) String specialInstructions,
            @NotNull String paymentMethod,
            @Size(max = 20) String orderType,
            @Size(max = 40) String promoCode) {
    }

    public record OrderItemResponse(
            Long id,
            Long productId,
            String productName,
            BigDecimal unitPrice,
            int quantity,
            BigDecimal subtotal,
            String specialInstructions,
            String imageUrl,
            String sizeName,
            String addOnNames,
            String sugarLevel) {
    }

    public record OrderResponse(
            Long id,
            String reference,
            Long customerId,
            String customerName,
            String contactNumber,
            String status,
            String orderType,
            String paymentMethod,
            String paymentStatus,
            BigDecimal subtotal,
            BigDecimal total,
            String specialInstructions,
            LocalDateTime pickupTime,
            String cancellationReason,
            LocalDateTime createdAt,
            LocalDateTime updatedAt,
            List<OrderItemResponse> items,
            PaymentResponse payment,
            BigDecimal discountAmount,
            String promoCode) {
    }

    public record OrderStatusRequest(
            @NotBlank String status,
            @Size(max = 500) String note,
            @Size(max = 500) String cancellationReason) {
    }

    public record CancelOrderRequest(@Size(max = 500) String reason) {
    }

    // -------------------------------------------------------------- PAYMENTS
    public record GcashSubmitRequest(
            @NotNull Long orderId,
            @NotBlank @Size(min = 4, max = 100) String gcashReference,
            @NotNull @DecimalMin("0.01") BigDecimal submittedAmount,
            @Size(max = 500) String notes) {
    }

    public record CashPaymentRequest(
            @NotNull Long orderId,
            @NotNull @DecimalMin("0.00") BigDecimal amountReceived,
            @Size(max = 500) String notes) {
    }

    public record VerifyPaymentRequest(@Size(max = 500) String notes) {
    }

    public record RejectPaymentRequest(@NotBlank @Size(max = 500) String reason) {
    }

    public record PaymentResponse(
            Long id,
            Long orderId,
            String orderReference,
            Long customerId,
            String customerName,
            String method,
            String status,
            BigDecimal expectedAmount,
            BigDecimal submittedAmount,
            String gcashReference,
            LocalDateTime submittedAt,
            LocalDateTime verifiedAt,
            String verifiedBy,
            String rejectionReason,
            String proofFileName,
            boolean proofAvailable,
            LocalDateTime createdAt) {
    }

    public record PaymentVerificationResponse(
            Long id,
            Long paymentId,
            String orderReference,
            String customerName,
            String action,
            String gcashReference,
            BigDecimal expectedAmount,
            BigDecimal submittedAmount,
            String notes,
            String staffName,
            LocalDateTime createdAt) {
    }

    // ------------------------------------------------------------- INVENTORY
    public record InventoryRequest(
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Size(max = 80) String category,
            @NotBlank @Size(max = 20) String unit,
            @NotNull @DecimalMin("0.00") BigDecimal currentStock,
            @NotNull @DecimalMin("0.00") BigDecimal minimumStock,
            @NotNull @DecimalMin("0.00") BigDecimal unitCost,
            LocalDate expirationDate,
            Boolean active,
            Long supplierId) {
    }

    public record InventoryResponse(
            Long id,
            String name,
            String category,
            String unit,
            BigDecimal currentStock,
            BigDecimal minimumStock,
            BigDecimal unitCost,
            BigDecimal stockValue,
            LocalDate expirationDate,
            boolean active,
            boolean lowStock,
            boolean outOfStock,
            LocalDateTime updatedAt,
            Long supplierId,
            String supplierName) {
    }

    public record StockMovementRequest(
            @NotNull @DecimalMin(value = "0.01") BigDecimal quantity,
            @NotBlank @Size(max = 500) String reason,
            LocalDate expirationDate,
            Long supplierId) {
    }

    public record StockAdjustmentRequest(
            @NotNull BigDecimal quantity,
            @NotBlank @Size(max = 500) String reason) {
    }

    public record InventoryTransactionResponse(
            Long id,
            Long inventoryItemId,
            String itemName,
            String unit,
            String type,
            BigDecimal quantity,
            BigDecimal previousStock,
            BigDecimal newStock,
            String reason,
            String reference,
            String performedBy,
            LocalDateTime createdAt) {
    }

    public record StockAlertResponse(
            Long id,
            Long inventoryItemId,
            String itemName,
            String unit,
            BigDecimal currentStock,
            BigDecimal minimumStock,
            String alertType,
            String message,
            boolean resolved,
            LocalDateTime createdAt,
            LocalDateTime resolvedAt) {
    }

    // ---------------------------------------------------------------- RECIPE
    public record RecipeIngredientRequest(
            @NotNull Long inventoryItemId,
            @NotNull @DecimalMin(value = "0.01") BigDecimal quantity,
            @Size(max = 255) String notes) {
    }

    public record RecipeRequest(
            @NotNull Long productId,
            @NotBlank @Size(max = 120) String name,
            @Size(max = 1000) String instructions,
            @NotEmpty List<RecipeIngredientRequest> ingredients,
            Boolean active) {
    }

    public record RecipeIngredientResponse(
            Long id,
            Long inventoryItemId,
            String itemName,
            String unit,
            BigDecimal quantity,
            BigDecimal unitCost,
            BigDecimal lineCost,
            String notes) {
    }

    public record RecipeResponse(
            Long id,
            Long productId,
            String productName,
            String name,
            String instructions,
            boolean active,
            BigDecimal estimatedCost,
            List<RecipeIngredientResponse> ingredients,
            LocalDateTime updatedAt) {
    }

    // ----------------------------------------------------------- NOTIFICATION
    public record NotificationResponse(
            Long id,
            String title,
            String message,
            String type,
            String link,
            boolean read,
            LocalDateTime createdAt) {
    }

    public record UnreadCountResponse(long unread) {
    }

    // ----------------------------------------------------------------- USERS
    public record CustomerResponse(
            Long id,
            String fullName,
            String email,
            String phone,
            String address,
            boolean active,
            LocalDateTime createdAt,
            long orderCount,
            BigDecimal totalSpent) {
    }

    public record StaffCreateRequest(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 72) String password,
            @Size(max = 30) String phone,
            @Size(max = 255) String address,
            String role) {
    }

    public record RoleUpdateRequest(@NotBlank String role) {
    }

    public record StatusUpdateRequest(@NotNull Boolean active) {
    }

    public record SettingUpdateRequest(@NotEmpty Map<String, String> settings) {
    }

    public record ActivityLogResponse(
            Long id,
            String userName,
            String action,
            String details,
            String ipAddress,
            LocalDateTime createdAt) {
    }

    // ------------------------------------------------------- PROMOTIONS/SUPPLIERS
    public record PromotionResponse(
            Long id,
            String code,
            String name,
            String description,
            String discountType,
            BigDecimal discountValue,
            BigDecimal minimumSpend,
            LocalDateTime startsAt,
            LocalDateTime endsAt,
            boolean active,
            Integer usageLimit,
            int usedCount,
            boolean currentlyActive) {
    }

    public record PromotionRequest(
            @NotBlank @Size(max = 40) String code,
            @NotBlank @Size(max = 120) String name,
            @Size(max = 500) String description,
            @NotBlank String discountType,
            @NotNull @DecimalMin("0.01") BigDecimal discountValue,
            @DecimalMin("0.00") BigDecimal minimumSpend,
            LocalDateTime startsAt,
            LocalDateTime endsAt,
            Boolean active,
            @Min(1) Integer usageLimit) {
    }

    public record SupplierResponse(
            Long id,
            String name,
            String contactPerson,
            String phone,
            String email,
            String address,
            String notes,
            boolean active,
            long itemCount,
            LocalDateTime createdAt) {
    }

    public record SupplierRequest(
            @NotBlank @Size(max = 120) String name,
            @Size(max = 120) String contactPerson,
            @Size(max = 30) String phone,
            @Email @Size(max = 150) String email,
            @Size(max = 255) String address,
            @Size(max = 500) String notes,
            Boolean active) {
    }

    public record PromoQuoteResponse(
            String code,
            String name,
            BigDecimal discount,
            BigDecimal subtotal,
            BigDecimal total) {
    }

    public record MessageResponse(String message) {
    }
}
