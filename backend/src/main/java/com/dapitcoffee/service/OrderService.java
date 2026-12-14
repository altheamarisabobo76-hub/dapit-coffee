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
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class OrderService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String REFERENCE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final java.util.Set<String> SUGAR_LEVELS =
            java.util.Set.of("0%", "25%", "50%", "75%", "100%");

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final ProductSizeRepository productSizeRepository;
    private final AddOnRepository addOnRepository;
    private final InventoryItemRepository inventoryItemRepository;
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final DtoMapper mapper;
    private final CurrentUserService currentUserService;
    private final EventPublisher eventPublisher;
    private final InventoryService inventoryService;
    private final PromotionService promotionService;
    private final ActivityLogService activityLogService;

    public OrderService(OrderRepository orderRepository,
                        ProductRepository productRepository,
                        ProductSizeRepository productSizeRepository,
                        AddOnRepository addOnRepository,
                        InventoryItemRepository inventoryItemRepository,
                        PaymentRepository paymentRepository,
                        UserRepository userRepository,
                        DtoMapper mapper,
                        CurrentUserService currentUserService,
                        EventPublisher eventPublisher,
                        InventoryService inventoryService,
                        PromotionService promotionService,
                        ActivityLogService activityLogService) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.productSizeRepository = productSizeRepository;
        this.addOnRepository = addOnRepository;
        this.inventoryItemRepository = inventoryItemRepository;
        this.paymentRepository = paymentRepository;
        this.userRepository = userRepository;
        this.mapper = mapper;
        this.currentUserService = currentUserService;
        this.eventPublisher = eventPublisher;
        this.inventoryService = inventoryService;
        this.promotionService = promotionService;
        this.activityLogService = activityLogService;
    }

    // ------------------------------------------------------------- CREATE ORDER
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public OrderResponse createOrder(CreateOrderRequest request) {
        User customer = currentUserService.requireUser();
        if (!"CUSTOMER".equals(customer.getRoleName())) {
            throw ApiException.forbidden("Only customer accounts can place online orders.");
        }
        PaymentMethod method = parseMethod(request.paymentMethod());
        OrderType orderType = parseOrderType(request.orderType());
        if (request.pickupTime().isBefore(LocalDateTime.now().minusMinutes(5))) {
            throw ApiException.badRequest("Please choose a pickup time in the future.");
        }

        // Consolidate identical configurations (product + size + add-ons + notes).
        Map<LineKey, Integer> quantities = new LinkedHashMap<>();
        Set<Long> productIds = new LinkedHashSet<>();
        Set<Long> sizeIds = new LinkedHashSet<>();
        Set<Long> addOnIds = new LinkedHashSet<>();
        for (OrderItemRequest item : request.items()) {
            if (item.productId() == null || item.quantity() == null || item.quantity() < 1) {
                throw ApiException.badRequest("Each order item needs a valid product and quantity.");
            }
            List<Long> selectedAddOns = item.addOnIds() == null ? List.of()
                    : item.addOnIds().stream().filter(Objects::nonNull).distinct().sorted().toList();
            String notes = item.specialInstructions() == null || item.specialInstructions().isBlank()
                    ? null : item.specialInstructions().trim();
            String sugarLevel = item.sugarLevel() == null || item.sugarLevel().isBlank()
                    ? null : item.sugarLevel().trim();
            LineKey key = new LineKey(item.productId(), item.sizeId(), selectedAddOns, notes, sugarLevel);
            quantities.merge(key, item.quantity(), Integer::sum);
            productIds.add(item.productId());
            if (item.sizeId() != null) {
                sizeIds.add(item.sizeId());
            }
            addOnIds.addAll(selectedAddOns);
        }
        if (quantities.isEmpty()) {
            throw ApiException.badRequest("Your cart is empty.");
        }

        List<Product> products = productRepository.findByIdInOrderByNameAsc(new ArrayList<>(productIds));
        if (products.size() != productIds.size()) {
            throw ApiException.badRequest("One or more products in your cart no longer exist.");
        }
        Map<Long, Product> productMap = products.stream()
                .collect(Collectors.toMap(Product::getId, p -> p));
        Map<Long, ProductSize> sizeMap = new HashMap<>();
        if (!sizeIds.isEmpty()) {
            productSizeRepository.findAllById(sizeIds).forEach(size -> sizeMap.put(size.getId(), size));
        }
        Map<Long, AddOn> addOnMap = new HashMap<>();
        if (!addOnIds.isEmpty()) {
            addOnRepository.findAllById(addOnIds).forEach(addOn -> addOnMap.put(addOn.getId(), addOn));
        }

        Map<Long, Integer> productQuantities = new LinkedHashMap<>();
        Map<LineKey, BigDecimal> linePrices = new HashMap<>();
        Map<LineKey, String> lineSizes = new HashMap<>();
        Map<LineKey, String> lineAddOns = new HashMap<>();
        Map<LineKey, String> lineSugarLevels = new HashMap<>();
        BigDecimal subtotal = BigDecimal.ZERO;

        for (Map.Entry<LineKey, Integer> entry : quantities.entrySet()) {
            LineKey key = entry.getKey();
            Product product = productMap.get(key.productId());
            int qty = entry.getValue();
            if (!product.isActive() || product.isManuallyDisabled()) {
                throw ApiException.conflict(product.getName() + " is no longer available on the menu.");
            }
            if (!product.isAvailable()) {
                throw ApiException.conflict(product.getName()
                        + " is currently unavailable. Please remove it from your cart and try again.");
            }
            if (product.getRecipe() != null && !inventoryService.recipeCanBeFulfilled(product.getRecipe())) {
                throw ApiException.conflict(product.getName()
                        + " cannot be prepared right now because ingredients are insufficient.");
            }
            if (!product.supportsAddOns() && !key.addOnIds().isEmpty()) {
                throw ApiException.badRequest("Add-ons are not available for " + product.getName() + ".");
            }
            if (!product.isDrink() && key.sugarLevel() != null && !key.sugarLevel().isBlank()) {
                throw ApiException.badRequest("Sugar levels are not available for " + product.getName() + ".");
            }
            if (product.isDrink()) {
                String sugarLevel = key.sugarLevel() == null ? "100%" : key.sugarLevel();
                if (!SUGAR_LEVELS.contains(sugarLevel)) {
                    throw ApiException.badRequest("Please choose a valid sugar level for "
                            + product.getName() + ".");
                }
                lineSugarLevels.put(key, sugarLevel);
            }

            BigDecimal unitPrice = product.getPrice();
            if (key.sizeId() != null) {
                ProductSize size = sizeMap.get(key.sizeId());
                if (size == null || !size.isActive()
                        || !size.getProduct().getId().equals(product.getId())) {
                    throw ApiException.badRequest("The selected size for " + product.getName()
                            + " is no longer available.");
                }
                unitPrice = unitPrice.add(size.getPriceAdjustment());
                lineSizes.put(key, size.getName());
            }
            List<String> chosenAddOns = new ArrayList<>();
            for (Long addOnId : key.addOnIds()) {
                AddOn addOn = addOnMap.get(addOnId);
                if (addOn == null || !addOn.isActive()) {
                    throw ApiException.badRequest("One of the selected add-ons is no longer available.");
                }
                unitPrice = unitPrice.add(addOn.getPrice());
                chosenAddOns.add(addOn.getName());
            }
            if (!chosenAddOns.isEmpty()) {
                lineAddOns.put(key, String.join(", ", chosenAddOns));
            }
            BigDecimal unit = unitPrice.setScale(2, RoundingMode.HALF_UP);
            linePrices.put(key, unit);
            subtotal = subtotal.add(unit.multiply(BigDecimal.valueOf(qty)));
            productQuantities.merge(product.getId(), qty, Integer::sum);
        }
        subtotal = subtotal.setScale(2, RoundingMode.HALF_UP);

        PromotionService.AppliedPromotion applied = promotionService.apply(request.promoCode(), subtotal);
        BigDecimal discount = applied == null ? BigDecimal.ZERO.setScale(2) : applied.discount();
        BigDecimal total = subtotal.subtract(discount).setScale(2, RoundingMode.HALF_UP);

        Set<Long> ingredientIds = new TreeSet<>();
        Map<Long, BigDecimal> requirements = new HashMap<>();
        for (Map.Entry<Long, Integer> entry : productQuantities.entrySet()) {
            Product product = productMap.get(entry.getKey());
            int qty = entry.getValue();
            if (product.getRecipe() != null) {
                for (RecipeIngredient ingredient : product.getRecipe().getIngredients()) {
                    BigDecimal needed = ingredient.getQuantity().multiply(BigDecimal.valueOf(qty));
                    requirements.merge(ingredient.getInventoryItem().getId(), needed, BigDecimal::add);
                    ingredientIds.add(ingredient.getInventoryItem().getId());
                }
            }
        }

        // Lock every required ingredient in a deterministic order to avoid deadlocks.
        Map<Long, InventoryItem> locked = new HashMap<>();
        if (!ingredientIds.isEmpty()) {
            for (InventoryItem item : inventoryItemRepository.lockAllByIdIn(ingredientIds)) {
                locked.put(item.getId(), item);
            }
        }
        List<String> shortages = new ArrayList<>();
        for (Map.Entry<Long, BigDecimal> required : requirements.entrySet()) {
            InventoryItem item = locked.get(required.getKey());
            if (item == null || !item.isActive()) {
                shortages.add("an ingredient required for one of your drinks");
                continue;
            }
            if (item.getCurrentStock().compareTo(required.getValue()) < 0) {
                shortages.add(item.getName() + " (needs "
                        + required.getValue().stripTrailingZeros().toPlainString() + " "
                        + item.getUnit() + ", available "
                        + item.getCurrentStock().stripTrailingZeros().toPlainString() + " " + item.getUnit() + ")");
            }
        }
        if (!shortages.isEmpty()) {
            throw ApiException.conflict("Insufficient ingredients for this order: "
                    + String.join(", ", shortages) + ". Please adjust your cart.");
        }

        String reference = generateReference();
        Order order = new Order();
        order.setReference(reference);
        order.setCustomer(customer);
        order.setCustomerName(request.customerName().trim());
        order.setContactNumber(request.contactNumber().trim());
        order.setPickupTime(request.pickupTime());
        order.setSpecialInstructions(request.specialInstructions());
        order.setOrderType(orderType);
        order.setPaymentMethod(method);
        order.setPaymentStatus(PaymentStatus.UNPAID);
        order.setStatus(OrderStatus.PENDING);
        order.setSubtotal(subtotal);
        order.setDiscountAmount(discount);
        order.setPromoCode(applied == null ? null : applied.promotion().getCode());
        order.setTotal(total);

        for (Map.Entry<LineKey, Integer> entry : quantities.entrySet()) {
            LineKey key = entry.getKey();
            Product product = productMap.get(key.productId());
            int qty = entry.getValue();
            BigDecimal unit = linePrices.get(key);
            OrderItem item = new OrderItem();
            item.setProduct(product);
            item.setProductName(product.getName());
            item.setUnitPrice(unit);
            item.setQuantity(qty);
            item.setSubtotal(unit.multiply(BigDecimal.valueOf(qty)).setScale(2, RoundingMode.HALF_UP));
            item.setSpecialInstructions(key.notes());
            item.setSizeName(lineSizes.get(key));
            item.setAddOnNames(lineAddOns.get(key));
            item.setSugarLevel(lineSugarLevels.get(key));
            order.addItem(item);
        }
        orderRepository.save(order);
        if (applied != null) {
            promotionService.recordUse(applied.promotion());
        }

        // Deduct ingredients now that the order is confirmed and all rows are locked.
        for (Map.Entry<Long, BigDecimal> required : requirements.entrySet()) {
            InventoryItem item = locked.get(required.getKey());
            BigDecimal previous = item.getCurrentStock();
            BigDecimal next = previous.subtract(required.getValue());
            if (next.compareTo(BigDecimal.ZERO) < 0) {
                throw ApiException.conflict("Stock for " + item.getName() + " changed while placing the order. Please try again.");
            }
            item.setCurrentStock(next);
            inventoryItemRepository.save(item);
            inventoryService.record(item, InventoryTransactionType.ORDER_DEDUCTION,
                    required.getValue().negate(), previous, next,
                    "Ingredient usage for order " + reference, reference);
        }
        for (InventoryItem item : locked.values()) {
            inventoryService.evaluateAlerts(item);
        }

        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setCustomer(customer);
        payment.setMethod(method);
        payment.setStatus(PaymentStatus.UNPAID);
        payment.setExpectedAmount(total);
        paymentRepository.save(payment);
        order.setPayment(payment);
        orderRepository.save(order);

        inventoryService.refreshAllProductAvailability(true);

        notifyCustomerOrderPlaced(customer, order);
        notifyStaffNewOrder(order);
        activityLogService.log(customer, "ORDER_PLACED",
                "Placed order " + reference + " (" + method.name() + ", PHP " + subtotal + ")");

        return mapper.order(order);
    }

    // ------------------------------------------------------------------- READS
    @Transactional(readOnly = true)
    public List<OrderResponse> myOrders() {
        User user = currentUserService.requireUser();
        return orderRepository.findByCustomer_IdOrderByCreatedAtDesc(user.getId()).stream()
                .map(mapper::order).toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrder(Long id) {
        User user = currentUserService.requireUser();
        Order order = orderRepository.findDetailedById(id)
                .orElseThrow(() -> ApiException.notFound("Order not found."));
        boolean staff = Roles.isStaff(user.getRoleName());
        if (!staff && !order.getCustomer().getId().equals(user.getId())) {
            throw ApiException.forbidden("You do not have access to this order.");
        }
        return mapper.order(order);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> staffOrders(String status) {
        List<Order> orders;
        if (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)) {
            orders = orderRepository.findAllByOrderByCreatedAtDesc();
        } else if ("ACTIVE".equalsIgnoreCase(status)) {
            orders = orderRepository.findByStatusInOrderByCreatedAtDesc(List.of(
                    OrderStatus.PENDING, OrderStatus.ACCEPTED, OrderStatus.PREPARING, OrderStatus.READY_FOR_PICKUP));
        } else {
            OrderStatus target = parseStatus(status);
            orders = orderRepository.findByStatusInOrderByCreatedAtDesc(List.of(target));
        }
        return orders.stream().map(mapper::order).toList();
    }

    // ----------------------------------------------------------- STATUS UPDATES
    @Transactional
    public OrderResponse updateStatus(Long id, OrderStatusRequest request) {
        User staff = currentUserService.requireUser();
        Order order = orderRepository.findDetailedById(id)
                .orElseThrow(() -> ApiException.notFound("Order not found."));
        OrderStatus target = parseStatus(request.status());
        OrderStatus current = order.getStatus();
        if (current == target) {
            return mapper.order(order);
        }
        if (current == OrderStatus.COMPLETED || current == OrderStatus.CANCELLED) {
            throw ApiException.conflict("This order is already " + current.name().toLowerCase().replace('_', ' ')
                    + " and can no longer be updated.");
        }
        if (!allowedTransitions(current).contains(target)) {
            throw ApiException.badRequest("Orders cannot move directly from " + current.name()
                    + " to " + target.name() + ".");
        }
        if (target == OrderStatus.COMPLETED && order.getPaymentStatus() != PaymentStatus.PAID) {
            throw ApiException.conflict("Payment must be recorded and verified before this order can be completed.");
        }

        if (target == OrderStatus.CANCELLED) {
            String reason = request.cancellationReason() != null && !request.cancellationReason().isBlank()
                    ? request.cancellationReason().trim()
                    : (request.note() == null || request.note().isBlank() ? "Cancelled by staff" : request.note().trim());
            order.setCancellationReason(reason);
            if (current == OrderStatus.PENDING || current == OrderStatus.ACCEPTED) {
                restoreIngredients(order, staff);
            }
        }

        order.setStatus(target);
        if (target == OrderStatus.CANCELLED) {
            promotionService.releaseForOrder(order.getPromoCode());
        }
        orderRepository.save(order);
        notifyCustomerStatus(order);
        if (target == OrderStatus.CANCELLED) {
            notifyStaffCancellation(order);
        }
        activityLogService.log(staff, "ORDER_STATUS_UPDATED",
                "Order " + order.getReference() + " moved from " + current + " to " + target);
        return mapper.order(order);
    }

    @Transactional
    public OrderResponse cancelMyOrder(Long id, CancelOrderRequest request) {
        User customer = currentUserService.requireUser();
        Order order = orderRepository.findByCustomer_IdAndId(customer.getId(), id)
                .orElseThrow(() -> ApiException.notFound("Order not found."));
        if (order.getStatus() != OrderStatus.PENDING && order.getStatus() != OrderStatus.ACCEPTED) {
            throw ApiException.conflict("This order can no longer be cancelled online. Please contact the shop.");
        }
        order.setStatus(OrderStatus.CANCELLED);
        order.setCancellationReason(request == null || request.reason() == null || request.reason().isBlank()
                ? "Cancelled by customer" : request.reason().trim());
        restoreIngredients(order, customer);
        promotionService.releaseForOrder(order.getPromoCode());
        orderRepository.save(order);
        notifyCustomerStatus(order);
        notifyStaffCancellation(order);
        activityLogService.log(customer, "ORDER_CANCELLED", "Customer cancelled order " + order.getReference());
        return mapper.order(order);
    }

    private void restoreIngredients(Order order, User actor) {
        Set<Long> ids = new TreeSet<>();
        Map<Long, BigDecimal> requirements = new HashMap<>();
        for (OrderItem orderItem : order.getItems()) {
            Product product = orderItem.getProduct();
            if (product == null || product.getRecipe() == null) {
                continue;
            }
            for (RecipeIngredient ingredient : product.getRecipe().getIngredients()) {
                BigDecimal qty = ingredient.getQuantity().multiply(BigDecimal.valueOf(orderItem.getQuantity()));
                requirements.merge(ingredient.getInventoryItem().getId(), qty, BigDecimal::add);
                ids.add(ingredient.getInventoryItem().getId());
            }
        }
        if (ids.isEmpty()) {
            return;
        }
        Map<Long, InventoryItem> locked = new HashMap<>();
        for (InventoryItem item : inventoryItemRepository.lockAllByIdIn(ids)) {
            locked.put(item.getId(), item);
        }
        for (Map.Entry<Long, BigDecimal> entry : requirements.entrySet()) {
            InventoryItem item = locked.get(entry.getKey());
            if (item == null) {
                continue;
            }
            BigDecimal previous = item.getCurrentStock();
            BigDecimal next = previous.add(entry.getValue());
            item.setCurrentStock(next);
            inventoryItemRepository.save(item);
            inventoryService.record(item, InventoryTransactionType.ORDER_RESTORE, entry.getValue(),
                    previous, next, "Ingredients restored for cancelled order " + order.getReference(),
                    order.getReference());
            inventoryService.evaluateAlerts(item);
        }
        inventoryService.refreshAllProductAvailability(true);
    }

    private Set<OrderStatus> allowedTransitions(OrderStatus status) {
        return switch (status) {
            case PENDING -> EnumSet.of(OrderStatus.ACCEPTED, OrderStatus.CANCELLED);
            case ACCEPTED -> EnumSet.of(OrderStatus.PREPARING, OrderStatus.CANCELLED);
            case PREPARING -> EnumSet.of(OrderStatus.READY_FOR_PICKUP, OrderStatus.CANCELLED);
            case READY_FOR_PICKUP -> EnumSet.of(OrderStatus.COMPLETED, OrderStatus.CANCELLED);
            default -> EnumSet.noneOf(OrderStatus.class);
        };
    }

    // ----------------------------------------------------------------- HELPERS
    private String generateReference() {
        String date = LocalDate.now().format(DateTimeFormatter.ofPattern("yyMMdd"));
        for (int attempt = 0; attempt < 25; attempt++) {
            StringBuilder suffix = new StringBuilder();
            for (int i = 0; i < 5; i++) {
                suffix.append(REFERENCE_CHARS.charAt(RANDOM.nextInt(REFERENCE_CHARS.length())));
            }
            String reference = "DPT-" + date + "-" + suffix;
            if (orderRepository.findByReference(reference).isEmpty()) {
                return reference;
            }
        }
        throw ApiException.conflict("Unable to generate an order reference. Please try again.");
    }

    private PaymentMethod parseMethod(String value) {
        try {
            return PaymentMethod.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            throw ApiException.badRequest("Payment method must be CASH or GCASH.");
        }
    }

    private OrderStatus parseStatus(String value) {
        try {
            return OrderStatus.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            throw ApiException.badRequest("Unknown order status: " + value);
        }
    }

    private OrderType parseOrderType(String value) {
        if (value == null || value.isBlank()) {
            return OrderType.TAKE_OUT;
        }
        try {
            return OrderType.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            throw ApiException.badRequest("Order type must be DINE_IN or TAKE_OUT.");
        }
    }

    private List<Long> staffRecipients() {
        return userRepository.findAllByRole_NameInOrderByCreatedAtDesc(Roles.STAFF_ROLES)
                .stream().filter(User::isActive).map(User::getId).toList();
    }

    private void notifyCustomerOrderPlaced(User customer, Order order) {
        String paymentNote = order.getPaymentMethod() == PaymentMethod.GCASH
                ? " Complete your GCash payment and submit the reference ID so staff can verify it."
                : " Please pay at the counter when you pick up your order.";
        eventPublisher.publish(new NotificationEvent(
                List.of(customer.getId()),
                "Order placed successfully",
                "Your order " + order.getReference() + " for PHP " + order.getTotal() + " has been received."
                        + paymentNote,
                "ORDER",
                "/my-orders"
        ));
    }

    private void notifyStaffNewOrder(Order order) {
        List<Long> recipients = staffRecipients();
        if (recipients.isEmpty()) {
            return;
        }
        eventPublisher.publish(new NotificationEvent(
                recipients,
                "New customer order",
                order.getCustomerName() + " placed " + order.getReference() + " (PHP " + order.getTotal()
                        + ", " + order.getPaymentMethod() + ").",
                "ORDER",
                "/staff/orders"
        ));
    }

    private void notifyCustomerStatus(Order order) {
        String message = switch (order.getStatus()) {
            case PENDING -> "Your order " + order.getReference() + " is waiting for staff confirmation.";
            case ACCEPTED -> "Your order " + order.getReference() + " has been accepted by the shop.";
            case PREPARING -> "Your order " + order.getReference() + " is now being prepared.";
            case READY_FOR_PICKUP -> "Your order " + order.getReference() + " is ready for pickup.";
            case COMPLETED -> "Your order " + order.getReference() + " has been completed. Enjoy your coffee!";
            case CANCELLED -> "Your order " + order.getReference() + " was cancelled."
                    + (order.getCancellationReason() == null ? "" : " Reason: " + order.getCancellationReason());
        };
        eventPublisher.publish(new NotificationEvent(
                List.of(order.getCustomer().getId()),
                "Order " + order.getStatus().name().toLowerCase(Locale.ROOT).replace('_', ' '),
                message,
                "ORDER",
                "/my-orders"
        ));
    }

    private void notifyStaffCancellation(Order order) {
        List<Long> recipients = staffRecipients();
        if (recipients.isEmpty()) {
            return;
        }
        eventPublisher.publish(new NotificationEvent(
                recipients,
                "Order cancelled",
                order.getReference() + " was cancelled. " + (order.getCancellationReason() == null ? "" : order.getCancellationReason()),
                "ORDER",
                "/staff/orders"
        ));
    }

    /** Identifies a unique cart line: product + size + add-ons + sugar + notes. */
    private record LineKey(Long productId, Long sizeId, List<Long> addOnIds, String notes,
                           String sugarLevel) {
    }
}
