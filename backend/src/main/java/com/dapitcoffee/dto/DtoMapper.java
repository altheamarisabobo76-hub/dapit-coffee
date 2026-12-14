package com.dapitcoffee.dto;

import com.dapitcoffee.entity.*;
import com.dapitcoffee.repository.AddOnRepository;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

import static com.dapitcoffee.dto.ApiDtos.*;

@Component
public class DtoMapper {

    private final AddOnRepository addOnRepository;

    public DtoMapper(AddOnRepository addOnRepository) {
        this.addOnRepository = addOnRepository;
    }

    public UserResponse user(User user) {
        return user(user, null, null);
    }

    public UserResponse user(User user, Long orderCount, BigDecimal totalSpent) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getAddress(),
                user.getRoleName(),
                user.isActive(),
                user.getCreatedAt(),
                orderCount,
                totalSpent
        );
    }

    public CategoryResponse category(Category category, long productCount) {
        return new CategoryResponse(
                category.getId(),
                category.getName(),
                category.getDescription(),
                category.getDisplayOrder(),
                category.isActive(),
                productCount
        );
    }

    public ProductResponse product(Product product) {
        Recipe recipe = product.getRecipe();
        BigDecimal recipeCost = recipe == null ? null : recipeCost(recipe);
        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getDescription(),
                product.getPrice(),
                product.getCategory().getId(),
                product.getCategory().getName(),
                product.isDrink(),
                product.getImageUrl(),
                product.isAvailable(),
                product.isManuallyDisabled(),
                product.isActive(),
                product.isFeatured(),
                product.isBestSeller(),
                recipe != null,
                recipeCost,
                product.getSizes().stream().map(this::productSize).toList(),
                product.supportsAddOns()
                        ? addOnRepository.findAllByOrderByDisplayOrderAscIdAsc().stream().map(this::addOn).toList()
                        : java.util.List.of()
        );
    }

    public ProductSizeResponse productSize(ProductSize size) {
        return new ProductSizeResponse(
                size.getId(),
                size.getName(),
                size.getPriceAdjustment(),
                size.getDisplayOrder(),
                size.isActive()
        );
    }

    public AddOnResponse addOn(AddOn addOn) {
        return new AddOnResponse(
                addOn.getId(),
                addOn.getName(),
                addOn.getPrice(),
                addOn.getDisplayOrder(),
                addOn.isActive()
        );
    }

    public PromotionResponse promotion(Promotion promotion) {
        return new PromotionResponse(
                promotion.getId(),
                promotion.getCode(),
                promotion.getName(),
                promotion.getDescription(),
                promotion.getDiscountType().name(),
                promotion.getDiscountValue(),
                promotion.getMinimumSpend(),
                promotion.getStartsAt(),
                promotion.getEndsAt(),
                promotion.isActive(),
                promotion.getUsageLimit(),
                promotion.getUsedCount(),
                promotion.isCurrentlyActive()
        );
    }

    public SupplierResponse supplier(Supplier supplier, long itemCount) {
        return new SupplierResponse(
                supplier.getId(),
                supplier.getName(),
                supplier.getContactPerson(),
                supplier.getPhone(),
                supplier.getEmail(),
                supplier.getAddress(),
                supplier.getNotes(),
                supplier.isActive(),
                itemCount,
                supplier.getCreatedAt()
        );
    }

    public OrderResponse order(Order order) {
        List<OrderItemResponse> items = order.getItems().stream().map(this::orderItem).toList();
        PaymentResponse payment = order.getPayment() == null ? null : payment(order.getPayment());
        return new OrderResponse(
                order.getId(),
                order.getReference(),
                order.getCustomer().getId(),
                order.getCustomerName(),
                order.getContactNumber(),
                order.getStatus().name(),
                order.getOrderType() == null ? "TAKE_OUT" : order.getOrderType().name(),
                order.getPaymentMethod().name(),
                order.getPaymentStatus().name(),
                order.getSubtotal(),
                order.getTotal(),
                order.getSpecialInstructions(),
                order.getPickupTime(),
                order.getCancellationReason(),
                order.getCreatedAt(),
                order.getUpdatedAt(),
                items,
                payment,
                order.getDiscountAmount(),
                order.getPromoCode()
        );
    }

    public OrderItemResponse orderItem(OrderItem item) {
        String image = item.getProduct() == null ? null : item.getProduct().getImageUrl();
        return new OrderItemResponse(
                item.getId(),
                item.getProduct() == null ? null : item.getProduct().getId(),
                item.getProductName(),
                item.getUnitPrice(),
                item.getQuantity(),
                item.getSubtotal(),
                item.getSpecialInstructions(),
                image,
                item.getSizeName(),
                item.getAddOnNames(),
                item.getSugarLevel()
        );
    }

    public PaymentResponse payment(Payment payment) {
        return new PaymentResponse(
                payment.getId(),
                payment.getOrder().getId(),
                payment.getOrder().getReference(),
                payment.getCustomer().getId(),
                payment.getCustomer().getFullName(),
                payment.getMethod().name(),
                payment.getStatus().name(),
                payment.getExpectedAmount(),
                payment.getSubmittedAmount(),
                payment.getGcashReference(),
                payment.getSubmittedAt(),
                payment.getVerifiedAt(),
                payment.getVerifiedBy() == null ? null : payment.getVerifiedBy().getFullName(),
                payment.getRejectionReason(),
                payment.getProofFileName(),
                payment.getProofStoragePath() != null,
                payment.getCreatedAt()
        );
    }

    public PaymentVerificationResponse verification(PaymentVerification verification) {
        Payment payment = verification.getPayment();
        return new PaymentVerificationResponse(
                verification.getId(),
                payment.getId(),
                payment.getOrder().getReference(),
                payment.getCustomer().getFullName(),
                verification.getAction().name(),
                verification.getGcashReference(),
                verification.getExpectedAmount(),
                verification.getSubmittedAmount(),
                verification.getNotes(),
                verification.getStaff().getFullName(),
                verification.getCreatedAt()
        );
    }

    public InventoryResponse inventory(InventoryItem item) {
        BigDecimal value = item.getCurrentStock().multiply(item.getUnitCost());
        return new InventoryResponse(
                item.getId(),
                item.getName(),
                item.getCategory(),
                item.getUnit(),
                item.getCurrentStock(),
                item.getMinimumStock(),
                item.getUnitCost(),
                value,
                item.getExpirationDate(),
                item.isActive(),
                item.isLowStock(),
                item.isOutOfStock(),
                item.getUpdatedAt(),
                item.getSupplier() == null ? null : item.getSupplier().getId(),
                item.getSupplier() == null ? null : item.getSupplier().getName()
        );
    }

    public InventoryTransactionResponse inventoryTransaction(InventoryTransaction tx) {
        return new InventoryTransactionResponse(
                tx.getId(),
                tx.getInventoryItem().getId(),
                tx.getInventoryItem().getName(),
                tx.getInventoryItem().getUnit(),
                tx.getTransactionType().name(),
                tx.getQuantity(),
                tx.getPreviousStock(),
                tx.getNewStock(),
                tx.getReason(),
                tx.getReference(),
                tx.getPerformedBy() == null ? "System" : tx.getPerformedBy().getFullName(),
                tx.getCreatedAt()
        );
    }

    public StockAlertResponse stockAlert(StockAlert alert) {
        InventoryItem item = alert.getInventoryItem();
        return new StockAlertResponse(
                alert.getId(),
                item.getId(),
                item.getName(),
                item.getUnit(),
                item.getCurrentStock(),
                item.getMinimumStock(),
                alert.getAlertType().name(),
                alert.getMessage(),
                alert.isResolved(),
                alert.getCreatedAt(),
                alert.getResolvedAt()
        );
    }

    public RecipeResponse recipe(Recipe recipe) {
        List<RecipeIngredientResponse> ingredients = recipe.getIngredients().stream()
                .map(this::recipeIngredient)
                .toList();
        return new RecipeResponse(
                recipe.getId(),
                recipe.getProduct().getId(),
                recipe.getProduct().getName(),
                recipe.getName(),
                recipe.getInstructions(),
                recipe.isActive(),
                recipeCost(recipe),
                ingredients,
                recipe.getUpdatedAt()
        );
    }

    public RecipeIngredientResponse recipeIngredient(RecipeIngredient ingredient) {
        BigDecimal lineCost = ingredient.getQuantity().multiply(ingredient.getInventoryItem().getUnitCost());
        return new RecipeIngredientResponse(
                ingredient.getId(),
                ingredient.getInventoryItem().getId(),
                ingredient.getInventoryItem().getName(),
                ingredient.getInventoryItem().getUnit(),
                ingredient.getQuantity(),
                ingredient.getInventoryItem().getUnitCost(),
                lineCost,
                ingredient.getNotes()
        );
    }

    public NotificationResponse notification(Notification notification) {
        return new NotificationResponse(
                notification.getId(),
                notification.getTitle(),
                notification.getMessage(),
                notification.getType().name(),
                notification.getLink(),
                notification.isRead(),
                notification.getCreatedAt()
        );
    }

    public CustomerResponse customer(User user, long orderCount, BigDecimal totalSpent) {
        return new CustomerResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getAddress(),
                user.isActive(),
                user.getCreatedAt(),
                orderCount,
                totalSpent
        );
    }

    public ActivityLogResponse activity(ActivityLog log) {
        return new ActivityLogResponse(
                log.getId(),
                log.getUser() == null ? "System" : log.getUser().getFullName(),
                log.getAction(),
                log.getDetails(),
                log.getIpAddress(),
                log.getCreatedAt()
        );
    }

    private BigDecimal recipeCost(Recipe recipe) {
        return recipe.getIngredients().stream()
                .map(i -> i.getQuantity().multiply(i.getInventoryItem().getUnitCost()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
