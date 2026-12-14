package com.dapitcoffee.service;

import com.dapitcoffee.dto.ApiDtos.*;
import com.dapitcoffee.dto.DtoMapper;
import com.dapitcoffee.entity.*;
import com.dapitcoffee.exception.ApiException;
import com.dapitcoffee.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ReportService {

    private static final DateTimeFormatter DAY_LABEL = DateTimeFormatter.ofPattern("MMM d", Locale.ENGLISH);

    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentVerificationRepository verificationRepository;
    private final InventoryItemRepository inventoryItemRepository;
    private final InventoryTransactionRepository transactionRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final StockAlertRepository alertRepository;
    private final DtoMapper mapper;

    public ReportService(OrderRepository orderRepository,
                         PaymentRepository paymentRepository,
                         PaymentVerificationRepository verificationRepository,
                         InventoryItemRepository inventoryItemRepository,
                         InventoryTransactionRepository transactionRepository,
                         ProductRepository productRepository,
                         UserRepository userRepository,
                         StockAlertRepository alertRepository,
                         DtoMapper mapper) {
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.verificationRepository = verificationRepository;
        this.inventoryItemRepository = inventoryItemRepository;
        this.transactionRepository = transactionRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.alertRepository = alertRepository;
        this.mapper = mapper;
    }

    // ------------------------------------------------------------------- SALES
    @Transactional(readOnly = true)
    public Map<String, Object> salesReport(LocalDate from, LocalDate to) {
        validateRange(from, to);
        LocalDateTime start = from.atStartOfDay();
        LocalDateTime end = to.plusDays(1).atStartOfDay();
        List<Order> orders = orderRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(o -> !o.getCreatedAt().isBefore(start) && o.getCreatedAt().isBefore(end))
                .toList();
        List<Order> paid = orders.stream()
                .filter(o -> o.getPaymentStatus() == PaymentStatus.PAID)
                .toList();

        BigDecimal totalRevenue = paid.stream().map(Order::getTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal average = paid.isEmpty() ? BigDecimal.ZERO
                : totalRevenue.divide(BigDecimal.valueOf(paid.size()), 2, RoundingMode.HALF_UP);

        Map<LocalDate, BigDecimal> revenueByDate = new HashMap<>();
        Map<LocalDate, Integer> ordersByDate = new HashMap<>();
        for (Order order : orders) {
            LocalDate date = order.getCreatedAt().toLocalDate();
            ordersByDate.merge(date, 1, Integer::sum);
            if (order.getPaymentStatus() == PaymentStatus.PAID) {
                revenueByDate.merge(date, order.getTotal(), BigDecimal::add);
            }
        }
        List<Map<String, Object>> revenueByDay = new ArrayList<>();
        for (LocalDate date = from; !date.isAfter(to); date = date.plusDays(1)) {
            Map<String, Object> day = new LinkedHashMap<>();
            day.put("date", date.toString());
            day.put("label", date.format(DAY_LABEL));
            day.put("revenue", revenueByDate.getOrDefault(date, BigDecimal.ZERO));
            day.put("orders", ordersByDate.getOrDefault(date, 0));
            revenueByDay.add(day);
        }

        Map<String, long[]> productQty = new LinkedHashMap<>();
        Map<String, BigDecimal> productRevenue = new LinkedHashMap<>();
        Map<String, BigDecimal> categoryRevenue = new LinkedHashMap<>();
        for (Order order : paid) {
            for (OrderItem item : order.getItems()) {
                productQty.computeIfAbsent(item.getProductName(), k -> new long[1])[0] += item.getQuantity();
                productRevenue.merge(item.getProductName(), item.getSubtotal(), BigDecimal::add);
                String category = item.getProduct() != null && item.getProduct().getCategory() != null
                        ? item.getProduct().getCategory().getName() : "Uncategorized";
                categoryRevenue.merge(category, item.getSubtotal(), BigDecimal::add);
            }
        }
        List<Map<String, Object>> topProducts = productRevenue.entrySet().stream()
                .sorted(Map.Entry.<String, BigDecimal>comparingByValue().reversed())
                .limit(8)
                .map(entry -> {
                    Map<String, Object> product = new LinkedHashMap<>();
                    product.put("name", entry.getKey());
                    product.put("quantity", productQty.getOrDefault(entry.getKey(), new long[1])[0]);
                    product.put("revenue", entry.getValue());
                    return product;
                }).toList();
        List<Map<String, Object>> categoryBreakdown = categoryRevenue.entrySet().stream()
                .sorted(Map.Entry.<String, BigDecimal>comparingByValue().reversed())
                .map(entry -> {
                    Map<String, Object> category = new LinkedHashMap<>();
                    category.put("name", entry.getKey());
                    category.put("revenue", entry.getValue());
                    return category;
                }).toList();

        List<Payment> payments = paymentRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(p -> !p.getCreatedAt().isBefore(start) && p.getCreatedAt().isBefore(end))
                .toList();
        Map<String, Map<String, Object>> paymentBreakdown = new LinkedHashMap<>();
        for (Payment payment : payments) {
            Map<String, Object> row = paymentBreakdown.computeIfAbsent(payment.getMethod().name(), method -> {
                Map<String, Object> created = new LinkedHashMap<>();
                created.put("method", method);
                created.put("count", 0L);
                created.put("amount", BigDecimal.ZERO);
                return created;
            });
            row.put("count", (Long) row.get("count") + 1);
            if (payment.getStatus() == PaymentStatus.PAID) {
                row.put("amount", ((BigDecimal) row.get("amount")).add(payment.getExpectedAmount()));
            }
        }

        Map<String, Long> statusBreakdown = orders.stream()
                .collect(Collectors.groupingBy(o -> o.getStatus().name(), TreeMap::new, Collectors.counting()));

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("from", from.toString());
        result.put("to", to.toString());
        result.put("currency", "PHP");
        result.put("totalRevenue", totalRevenue);
        result.put("totalOrders", orders.size());
        result.put("paidOrders", paid.size());
        result.put("averageOrderValue", average);
        result.put("completedOrders", statusBreakdown.getOrDefault("COMPLETED", 0L));
        result.put("cancelledOrders", statusBreakdown.getOrDefault("CANCELLED", 0L));
        result.put("revenueByDay", revenueByDay);
        result.put("topProducts", topProducts);
        result.put("categoryBreakdown", categoryBreakdown);
        result.put("paymentBreakdown", new ArrayList<>(paymentBreakdown.values()));
        result.put("statusBreakdown", statusBreakdown);
        return result;
    }

    // -------------------------------------------------------------- INVENTORY
    @Transactional(readOnly = true)
    public Map<String, Object> inventoryReport() {
        List<InventoryItem> items = inventoryItemRepository.findAllByOrderByNameAsc();
        List<InventoryResponse> low = items.stream().filter(InventoryItem::isLowStock).map(mapper::inventory).toList();
        List<InventoryResponse> out = items.stream().filter(i -> !i.isLowStock() && i.isOutOfStock())
                .map(mapper::inventory).toList();
        BigDecimal totalValue = items.stream()
                .map(i -> i.getCurrentStock().multiply(i.getUnitCost()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, BigDecimal> valueByCategory = new LinkedHashMap<>();
        for (InventoryItem item : items) {
            valueByCategory.merge(item.getCategory(),
                    item.getCurrentStock().multiply(item.getUnitCost()), BigDecimal::add);
        }
        List<Map<String, Object>> categories = valueByCategory.entrySet().stream()
                .map(e -> {
                    Map<String, Object> map = new LinkedHashMap<>();
                    map.put("category", e.getKey());
                    map.put("value", e.getValue());
                    return map;
                }).toList();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalIngredients", items.size());
        result.put("availableItems", items.stream().filter(i -> !i.isLowStock() && !i.isOutOfStock()).count());
        result.put("lowStockCount", low.size());
        result.put("outOfStockCount", out.size());
        result.put("totalStockValue", totalValue);
        result.put("lowStockItems", low);
        result.put("outOfStockItems", out);
        result.put("items", items.stream().map(mapper::inventory).toList());
        result.put("valueByCategory", categories);
        result.put("recentTransactions", transactionRepository.findTop15ByOrderByCreatedAtDesc().stream()
                .map(mapper::inventoryTransaction).toList());
        result.put("openAlerts", alertRepository.findByResolvedFalseOrderByCreatedAtDesc().stream()
                .map(mapper::stockAlert).toList());
        return result;
    }

    // --------------------------------------------------------------- PAYMENTS
    @Transactional(readOnly = true)
    public Map<String, Object> paymentsReport() {
        List<Payment> payments = paymentRepository.findAllByOrderByCreatedAtDesc();
        BigDecimal paidTotal = payments.stream().filter(p -> p.getStatus() == PaymentStatus.PAID)
                .map(Payment::getExpectedAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal cashTotal = payments.stream()
                .filter(p -> p.getStatus() == PaymentStatus.PAID && p.getMethod() == PaymentMethod.CASH)
                .map(Payment::getExpectedAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal gcashTotal = payments.stream()
                .filter(p -> p.getStatus() == PaymentStatus.PAID && p.getMethod() == PaymentMethod.GCASH)
                .map(Payment::getExpectedAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal pendingTotal = payments.stream()
                .filter(p -> p.getStatus() == PaymentStatus.PENDING_VERIFICATION)
                .map(Payment::getExpectedAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (PaymentStatus status : PaymentStatus.values()) {
            byStatus.put(status.name(), payments.stream().filter(p -> p.getStatus() == status).count());
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalPayments", payments.size());
        result.put("paidTotal", paidTotal);
        result.put("cashTotal", cashTotal);
        result.put("gcashTotal", gcashTotal);
        result.put("pendingTotal", pendingTotal);
        result.put("pendingCount", payments.stream().filter(p -> p.getStatus() == PaymentStatus.PENDING_VERIFICATION).count());
        result.put("rejectedCount", payments.stream().filter(p -> p.getStatus() == PaymentStatus.REJECTED).count());
        result.put("refundedCount", payments.stream().filter(p -> p.getStatus() == PaymentStatus.REFUNDED).count());
        result.put("byStatus", byStatus);
        result.put("payments", payments.stream().map(mapper::payment).toList());
        result.put("verifications", verificationRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(mapper::verification).toList());
        return result;
    }

    // ----------------------------------------------------------------- ORDERS
    @Transactional(readOnly = true)
    public Map<String, Object> ordersReport() {
        List<Order> orders = orderRepository.findAllByOrderByCreatedAtDesc();
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (OrderStatus status : OrderStatus.values()) {
            byStatus.put(status.name(), orders.stream().filter(o -> o.getStatus() == status).count());
        }
        LocalDateTime start = LocalDate.now().atStartOfDay();
        LocalDateTime end = LocalDate.now().plusDays(1).atStartOfDay();
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalOrders", orders.size());
        result.put("todayOrders", orders.stream()
                .filter(o -> !o.getCreatedAt().isBefore(start) && o.getCreatedAt().isBefore(end)).count());
        result.put("cancelledOrders", byStatus.getOrDefault("CANCELLED", 0L));
        result.put("byStatus", byStatus);
        result.put("recentOrders", orders.stream().limit(20).map(mapper::order).toList());
        return result;
    }

    // -------------------------------------------------------------- DASHBOARDS
    @Transactional(readOnly = true)
    public Map<String, Object> adminDashboard() {
        LocalDateTime start = LocalDate.now().atStartOfDay();
        LocalDateTime end = LocalDate.now().plusDays(1).atStartOfDay();
        List<Order> recent = orderRepository.findTop10ByOrderByCreatedAtDesc();
        List<Payment> payments = paymentRepository.findAllByOrderByCreatedAtDesc();
        List<InventoryItem> items = inventoryItemRepository.findAllByOrderByNameAsc();

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalRevenue", orderRepository.sumPaidRevenue());
        summary.put("todayRevenue", orderRepository.sumPaidRevenueBetween(start, end));
        summary.put("totalOrders", orderRepository.count());
        summary.put("todayOrders", orderRepository.countByCreatedAtBetween(start, end));
        summary.put("pendingOrders", orderRepository.countByStatus(OrderStatus.PENDING));
        summary.put("activeOrders", orderRepository.countByStatus(OrderStatus.ACCEPTED)
                + orderRepository.countByStatus(OrderStatus.PREPARING)
                + orderRepository.countByStatus(OrderStatus.READY_FOR_PICKUP));
        summary.put("completedOrders", orderRepository.countByStatus(OrderStatus.COMPLETED));
        summary.put("pendingPayments", paymentRepository.countByStatus(PaymentStatus.PENDING_VERIFICATION));
        summary.put("totalCustomers", userRepository.countByRole_Name("CUSTOMER"));
        summary.put("totalStaff", userRepository.countByRole_Name("STAFF"));
        summary.put("totalProducts", productRepository.countByActiveTrue());
        summary.put("lowStockCount", items.stream().filter(InventoryItem::isLowStock).count());
        summary.put("outOfStockCount", items.stream().filter(InventoryItem::isOutOfStock).count());
        summary.put("openAlerts", alertRepository.countByResolvedFalse());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("summary", summary);
        result.put("recentOrders", recent.stream().map(mapper::order).toList());
        result.put("openAlerts", alertRepository.findByResolvedFalseOrderByCreatedAtDesc().stream()
                .limit(6).map(mapper::stockAlert).toList());
        result.put("pendingPayments", payments.stream()
                .filter(p -> p.getStatus() == PaymentStatus.PENDING_VERIFICATION)
                .limit(6).map(mapper::payment).toList());
        result.put("lowStockItems", items.stream().filter(InventoryItem::isLowStock)
                .limit(6).map(mapper::inventory).toList());
        result.put("sales", salesReport(LocalDate.now().minusDays(6), LocalDate.now()));
        return result;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> staffDashboard() {
        LocalDateTime start = LocalDate.now().atStartOfDay();
        LocalDateTime end = LocalDate.now().plusDays(1).atStartOfDay();
        List<Order> recent = orderRepository.findTop10ByOrderByCreatedAtDesc();
        List<Payment> pending = paymentRepository.findByStatusOrderByCreatedAtDesc(PaymentStatus.PENDING_VERIFICATION);
        List<InventoryItem> items = inventoryItemRepository.findAllByOrderByNameAsc();

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("todayOrders", orderRepository.countByCreatedAtBetween(start, end));
        summary.put("todayRevenue", orderRepository.sumPaidRevenueBetween(start, end));
        summary.put("incomingOrders", orderRepository.countByStatus(OrderStatus.PENDING));
        summary.put("preparingOrders", orderRepository.countByStatus(OrderStatus.PREPARING));
        summary.put("readyOrders", orderRepository.countByStatus(OrderStatus.READY_FOR_PICKUP));
        summary.put("pendingPayments", pending.size());
        summary.put("lowStockCount", items.stream().filter(InventoryItem::isLowStock).count());
        summary.put("outOfStockCount", items.stream().filter(InventoryItem::isOutOfStock).count());
        summary.put("openAlerts", alertRepository.countByResolvedFalse());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("summary", summary);
        result.put("recentOrders", recent.stream().map(mapper::order).toList());
        result.put("pendingPayments", pending.stream().limit(8).map(mapper::payment).toList());
        result.put("lowStockItems", items.stream()
                .filter(i -> i.isLowStock() || i.isOutOfStock())
                .limit(8).map(mapper::inventory).toList());
        result.put("openAlerts", alertRepository.findByResolvedFalseOrderByCreatedAtDesc().stream()
                .limit(8).map(mapper::stockAlert).toList());
        return result;
    }

    private void validateRange(LocalDate from, LocalDate to) {
        if (from == null || to == null) {
            throw ApiException.badRequest("Both start and end dates are required.");
        }
        if (from.isAfter(to)) {
            throw ApiException.badRequest("Start date cannot be after the end date.");
        }
        if (from.isBefore(LocalDate.now().minusYears(5))) {
            throw ApiException.badRequest("Date range is too far in the past.");
        }
    }
}
