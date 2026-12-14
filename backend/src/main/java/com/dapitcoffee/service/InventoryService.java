package com.dapitcoffee.service;

import com.dapitcoffee.dto.ApiDtos.*;
import com.dapitcoffee.dto.DtoMapper;
import com.dapitcoffee.entity.*;
import com.dapitcoffee.exception.ApiException;
import com.dapitcoffee.messaging.EventPublisher;
import com.dapitcoffee.messaging.NotificationEvent;
import com.dapitcoffee.repository.*;
import com.dapitcoffee.security.CurrentUserService;
import com.dapitcoffee.security.Roles;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class InventoryService {

    private final InventoryItemRepository itemRepository;
    private final InventoryTransactionRepository transactionRepository;
    private final StockAlertRepository alertRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final SupplierRepository supplierRepository;
    private final DtoMapper mapper;
    private final CurrentUserService currentUserService;
    private final EventPublisher eventPublisher;
    private final ActivityLogService activityLogService;

    public InventoryService(InventoryItemRepository itemRepository,
                            InventoryTransactionRepository transactionRepository,
                            StockAlertRepository alertRepository,
                            ProductRepository productRepository,
                            UserRepository userRepository,
                            SupplierRepository supplierRepository,
                            DtoMapper mapper,
                            CurrentUserService currentUserService,
                            EventPublisher eventPublisher,
                            ActivityLogService activityLogService) {
        this.itemRepository = itemRepository;
        this.transactionRepository = transactionRepository;
        this.alertRepository = alertRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.supplierRepository = supplierRepository;
        this.mapper = mapper;
        this.currentUserService = currentUserService;
        this.eventPublisher = eventPublisher;
        this.activityLogService = activityLogService;
    }

    // ------------------------------------------------------------------ CRUD
    @Transactional(readOnly = true)
    public List<InventoryResponse> list() {
        return itemRepository.findAllByOrderByNameAsc().stream().map(mapper::inventory).toList();
    }

    @Transactional(readOnly = true)
    public InventoryResponse get(Long id) {
        return mapper.inventory(itemRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Inventory item not found.")));
    }

    @Transactional
    public InventoryResponse create(InventoryRequest request) {
        if (itemRepository.existsByNameIgnoreCase(request.name().trim())) {
            throw ApiException.conflict("An inventory item with that name already exists.");
        }
        InventoryItem item = new InventoryItem();
        item.setName(request.name().trim());
        item.setCategory(request.category().trim());
        item.setUnit(request.unit().trim());
        item.setCurrentStock(request.currentStock());
        item.setMinimumStock(request.minimumStock());
        item.setUnitCost(request.unitCost());
        item.setExpirationDate(request.expirationDate());
        item.setActive(request.active() == null || request.active());
        item.setSupplier(resolveSupplier(request.supplierId()));
        itemRepository.save(item);

        if (item.getCurrentStock().compareTo(BigDecimal.ZERO) > 0) {
            record(item, InventoryTransactionType.INITIAL, item.getCurrentStock(),
                    BigDecimal.ZERO, item.getCurrentStock(),
                    "Opening stock for new inventory item", null);
        }
        evaluateAlerts(item);
        refreshAllProductAvailability(false);
        activityLogService.logCurrent("INVENTORY_CREATED", "Added inventory item " + item.getName());
        return mapper.inventory(item);
    }

    @Transactional
    public InventoryResponse update(Long id, InventoryRequest request) {
        InventoryItem item = itemRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Inventory item not found."));
        itemRepository.findByNameIgnoreCase(request.name().trim())
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw ApiException.conflict("An inventory item with that name already exists.");
                });

        BigDecimal previous = item.getCurrentStock();
        BigDecimal requested = request.currentStock();
        if (requested.compareTo(item.getCurrentStock()) != 0) {
            if (requested.compareTo(BigDecimal.ZERO) < 0) {
                throw ApiException.badRequest("Stock cannot be negative.");
            }
            item.setCurrentStock(requested);
            record(item, InventoryTransactionType.ADJUSTMENT, requested.subtract(previous),
                    previous, requested, "Stock corrected from inventory edit form", null);
        }
        item.setName(request.name().trim());
        item.setCategory(request.category().trim());
        item.setUnit(request.unit().trim());
        item.setMinimumStock(request.minimumStock());
        item.setUnitCost(request.unitCost());
        item.setExpirationDate(request.expirationDate());
        item.setActive(request.active() == null || request.active());
        item.setSupplier(resolveSupplier(request.supplierId()));
        itemRepository.save(item);

        evaluateAlerts(item);
        refreshAllProductAvailability(false);
        activityLogService.logCurrent("INVENTORY_UPDATED", "Updated inventory item " + item.getName());
        return mapper.inventory(item);
    }

    @Transactional
    public MessageResponse delete(Long id) {
        InventoryItem item = itemRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Inventory item not found."));
        item.setActive(false);
        itemRepository.save(item);
        alertRepository.findByInventoryItem_IdAndResolvedFalse(id).forEach(alert -> {
            alert.setResolved(true);
            alert.setResolvedAt(LocalDateTime.now());
            alertRepository.save(alert);
        });
        refreshAllProductAvailability(false);
        activityLogService.logCurrent("INVENTORY_DEACTIVATED", "Deactivated inventory item " + item.getName());
        return new MessageResponse(item.getName() + " has been deactivated. Historical transactions are preserved.");
    }

    // -------------------------------------------------------------- MOVEMENTS
    @Transactional
    public InventoryResponse restock(Long id, StockMovementRequest request) {
        InventoryItem item = itemRepository.lockAllByIdIn(List.of(id)).stream().findFirst()
                .orElseThrow(() -> ApiException.notFound("Inventory item not found."));
        BigDecimal previous = item.getCurrentStock();
        BigDecimal updated = previous.add(request.quantity());
        item.setCurrentStock(updated);
        if (request.expirationDate() != null) {
            item.setExpirationDate(request.expirationDate());
        }
        if (request.supplierId() != null) {
            item.setSupplier(resolveSupplier(request.supplierId()));
        }
        itemRepository.save(item);
        record(item, InventoryTransactionType.STOCK_IN, request.quantity(), previous, updated,
                request.reason(), null);
        evaluateAlerts(item);
        refreshAllProductAvailability(true);
        activityLogService.logCurrent("STOCK_RECEIVED",
                "Restocked " + request.quantity() + " " + item.getUnit() + " of " + item.getName());
        return mapper.inventory(item);
    }

    @Transactional
    public InventoryResponse adjust(Long id, StockAdjustmentRequest request) {
        InventoryItem item = itemRepository.lockAllByIdIn(List.of(id)).stream().findFirst()
                .orElseThrow(() -> ApiException.notFound("Inventory item not found."));
        BigDecimal previous = item.getCurrentStock();
        BigDecimal updated = previous.add(request.quantity());
        if (updated.compareTo(BigDecimal.ZERO) < 0) {
            throw ApiException.badRequest("This adjustment would make stock negative. Current stock is "
                    + previous.stripTrailingZeros().toPlainString() + " " + item.getUnit() + ".");
        }
        item.setCurrentStock(updated);
        itemRepository.save(item);
        record(item, InventoryTransactionType.ADJUSTMENT, request.quantity(), previous, updated,
                request.reason(), null);
        evaluateAlerts(item);
        refreshAllProductAvailability(true);
        activityLogService.logCurrent("STOCK_ADJUSTED",
                "Adjusted " + item.getName() + " by " + request.quantity() + " " + item.getUnit());
        return mapper.inventory(item);
    }

    // ----------------------------------------------------------------- ALERTS
    @Transactional(readOnly = true)
    public List<StockAlertResponse> alerts(boolean onlyOpen) {
        List<StockAlert> alerts = onlyOpen
                ? alertRepository.findByResolvedFalseOrderByCreatedAtDesc()
                : alertRepository.findAllByOrderByCreatedAtDesc();
        return alerts.stream().map(mapper::stockAlert).toList();
    }

    @Transactional
    public void evaluateAlerts(InventoryItem item) {
        List<StockAlert> open = alertRepository.findByInventoryItem_IdAndResolvedFalse(item.getId());
        boolean out = item.getCurrentStock().compareTo(BigDecimal.ZERO) <= 0;
        boolean low = !out && item.getCurrentStock().compareTo(item.getMinimumStock()) <= 0;

        if (!out && !low) {
            for (StockAlert alert : open) {
                alert.setResolved(true);
                alert.setResolvedAt(LocalDateTime.now());
                alertRepository.save(alert);
            }
            return;
        }

        StockAlertType target = out ? StockAlertType.OUT_OF_STOCK : StockAlertType.LOW_STOCK;
        // An out-of-stock condition supersedes an unresolved low-stock alert.
        for (StockAlert alert : open) {
            if (alert.getAlertType() != target) {
                alert.setResolved(true);
                alert.setResolvedAt(LocalDateTime.now());
                alertRepository.save(alert);
            }
        }
        boolean alreadyOpen = open.stream().anyMatch(a -> a.getAlertType() == target);
        if (alreadyOpen) {
            return;
        }

        String message = out
                ? "OUT OF STOCK: " + item.getName() + " is currently unavailable."
                : "LOW STOCK ALERT: " + item.getName() + " inventory is below the minimum stock level. Please restock.";
        StockAlert alert = new StockAlert();
        alert.setInventoryItem(item);
        alert.setAlertType(target);
        alert.setMessage(message);
        alertRepository.save(alert);
        notifyStockTeam(item, target, message);
    }

    // ------------------------------------------------------- PRODUCT AVAILABILITY
    @Transactional
    public void refreshAllProductAvailability(boolean notifyChanges) {
        for (Product product : productRepository.findByActiveTrueOrderByNameAsc()) {
            refreshProductAvailability(product, notifyChanges);
        }
    }

    @Transactional
    public void refreshProductAvailability(Product product) {
        refreshProductAvailability(product, false);
    }

    @Transactional
    public void refreshProductAvailability(Product product, boolean notifyChanges) {
        if (product == null || !product.isActive()) {
            return;
        }
        boolean previous = product.isAvailable();
        boolean canFulfill = product.getRecipe() == null || recipeCanBeFulfilled(product.getRecipe());
        boolean next = !product.isManuallyDisabled() && canFulfill;
        if (previous != next) {
            product.setAvailable(next);
            productRepository.save(product);
            if (notifyChanges) {
                notifyProductAvailability(product, next, canFulfill);
            }
        }
    }

    @Transactional(readOnly = true)
    public boolean recipeCanBeFulfilled(Recipe recipe) {
        if (recipe == null || !recipe.isActive()) {
            return true;
        }
        return recipe.getIngredients().stream().allMatch(ingredient ->
                ingredient.getInventoryItem().isActive()
                        && ingredient.getInventoryItem().getCurrentStock()
                        .compareTo(ingredient.getQuantity()) >= 0);
    }

    // ------------------------------------------------------------ TRANSACTIONS
    @Transactional(readOnly = true)
    public List<InventoryTransactionResponse> transactions() {
        return transactionRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(mapper::inventoryTransaction).toList();
    }

    @Transactional(readOnly = true)
    public List<InventoryTransactionResponse> itemTransactions(Long itemId) {
        return transactionRepository.findByInventoryItem_IdOrderByCreatedAtDesc(itemId).stream()
                .map(mapper::inventoryTransaction).toList();
    }

    public void record(InventoryItem item, InventoryTransactionType type, BigDecimal quantity,
                       BigDecimal previous, BigDecimal next, String reason, String reference) {
        InventoryTransaction tx = new InventoryTransaction();
        tx.setInventoryItem(item);
        tx.setTransactionType(type);
        tx.setQuantity(quantity);
        tx.setPreviousStock(previous);
        tx.setNewStock(next);
        tx.setReason(reason);
        tx.setReference(reference);
        currentUserService.currentUser().ifPresent(tx::setPerformedBy);
        transactionRepository.save(tx);
    }

    private void notifyStockTeam(InventoryItem item, StockAlertType type, String message) {
        List<Long> recipients = new ArrayList<>();
        userRepository.findAllByRole_NameInOrderByCreatedAtDesc(Roles.INVENTORY_ROLES)
                .stream().filter(User::isActive).forEach(user -> recipients.add(user.getId()));
        if (recipients.isEmpty()) {
            return;
        }
        String title = type == StockAlertType.OUT_OF_STOCK ? "OUT OF STOCK" : "LOW STOCK ALERT";
        eventPublisher.publish(new NotificationEvent(
                recipients,
                title,
                message + " Current stock: " + item.getCurrentStock().stripTrailingZeros().toPlainString()
                        + " " + item.getUnit() + " (minimum " + item.getMinimumStock().stripTrailingZeros().toPlainString()
                        + " " + item.getUnit() + ").",
                "INVENTORY",
                "/admin/inventory"
        ));
    }

    private void notifyProductAvailability(Product product, boolean available, boolean canFulfill) {
        List<Long> recipients = new ArrayList<>();
        userRepository.findAllByRole_NameInOrderByCreatedAtDesc(Roles.MANAGEMENT_ROLES)
                .stream().filter(User::isActive).forEach(user -> recipients.add(user.getId()));
        if (recipients.isEmpty()) {
            return;
        }
        String message = available
                ? product.getName() + " is available again and can now be ordered."
                : product.getName() + " was automatically marked unavailable because "
                + (canFulfill ? "it was manually disabled." : "required ingredients are out of stock.");
        eventPublisher.publish(new NotificationEvent(recipients, "Product availability changed",
                message, "INVENTORY", "/admin/products"));
    }

    static LocalDate today() {
        return LocalDate.now();
    }

    private Supplier resolveSupplier(Long supplierId) {
        if (supplierId == null) {
            return null;
        }
        return supplierRepository.findById(supplierId)
                .orElseThrow(() -> ApiException.badRequest("The selected supplier no longer exists."));
    }
}
