package com.dapitcoffee.controller;

import com.dapitcoffee.dto.ApiDtos.*;
import com.dapitcoffee.entity.PaymentMethod;
import com.dapitcoffee.service.InventoryService;
import com.dapitcoffee.service.OrderService;
import com.dapitcoffee.service.PaymentService;
import com.dapitcoffee.service.ReportService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/staff")
public class StaffController {

    private final OrderService orderService;
    private final PaymentService paymentService;
    private final InventoryService inventoryService;
    private final ReportService reportService;

    public StaffController(OrderService orderService,
                           PaymentService paymentService,
                           InventoryService inventoryService,
                           ReportService reportService) {
        this.orderService = orderService;
        this.paymentService = paymentService;
        this.inventoryService = inventoryService;
        this.reportService = reportService;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        return reportService.staffDashboard();
    }

    @GetMapping("/orders")
    public List<OrderResponse> orders(@RequestParam(required = false) String status) {
        return orderService.staffOrders(status);
    }

    @GetMapping("/orders/{id}")
    public OrderResponse order(@PathVariable Long id) {
        return orderService.getOrder(id);
    }

    @PutMapping("/orders/{id}/status")
    public OrderResponse updateStatus(@PathVariable Long id, @Valid @RequestBody OrderStatusRequest request) {
        return orderService.updateStatus(id, request);
    }

    @GetMapping("/payments/pending")
    @PreAuthorize("hasAnyRole('CASHIER','STAFF','ADMIN','SYSTEM_ADMIN')")
    public List<PaymentResponse> pendingPayments() {
        return paymentService.pending();
    }

    @GetMapping("/payments/cash")
    @PreAuthorize("hasAnyRole('CASHIER','STAFF','ADMIN','SYSTEM_ADMIN')")
    public List<PaymentResponse> cashPayments() {
        return paymentService.byMethod(PaymentMethod.CASH);
    }

    @GetMapping("/payments/gcash")
    @PreAuthorize("hasAnyRole('CASHIER','STAFF','ADMIN','SYSTEM_ADMIN')")
    public List<PaymentResponse> gcashPayments() {
        return paymentService.byMethod(PaymentMethod.GCASH);
    }

    @PutMapping("/payments/{id}/verify")
    @PreAuthorize("hasAnyRole('CASHIER','STAFF','ADMIN','SYSTEM_ADMIN')")
    public PaymentResponse verify(@PathVariable Long id, @RequestBody(required = false) VerifyPaymentRequest request) {
        return paymentService.verify(id, request);
    }

    @PutMapping("/payments/{id}/reject")
    @PreAuthorize("hasAnyRole('CASHIER','STAFF','ADMIN','SYSTEM_ADMIN')")
    public PaymentResponse reject(@PathVariable Long id, @Valid @RequestBody RejectPaymentRequest request) {
        return paymentService.reject(id, request);
    }

    @PutMapping("/payments/{id}/refund")
    @PreAuthorize("hasAnyRole('CASHIER','STAFF','ADMIN','SYSTEM_ADMIN')")
    public PaymentResponse refund(@PathVariable Long id, @RequestBody(required = false) VerifyPaymentRequest request) {
        return paymentService.refund(id, request);
    }

    @GetMapping("/payments/verifications")
    @PreAuthorize("hasAnyRole('CASHIER','STAFF','ADMIN','SYSTEM_ADMIN')")
    public List<PaymentVerificationResponse> verificationRecords() {
        return paymentService.verificationRecords();
    }

    @GetMapping("/inventory/alerts")
    @PreAuthorize("hasAnyRole('INVENTORY_STAFF','STAFF','ADMIN','SYSTEM_ADMIN')")
    public List<StockAlertResponse> alerts(@RequestParam(defaultValue = "false") boolean onlyOpen) {
        return inventoryService.alerts(onlyOpen);
    }

    @GetMapping("/inventory/transactions")
    @PreAuthorize("hasAnyRole('INVENTORY_STAFF','STAFF','ADMIN','SYSTEM_ADMIN')")
    public List<InventoryTransactionResponse> transactions() {
        return inventoryService.transactions();
    }
}
