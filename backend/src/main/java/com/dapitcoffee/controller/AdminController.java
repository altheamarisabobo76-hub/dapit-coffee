package com.dapitcoffee.controller;

import com.dapitcoffee.dto.ApiDtos.*;
import com.dapitcoffee.entity.PaymentMethod;
import com.dapitcoffee.service.*;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final CatalogService catalogService;
    private final InventoryService inventoryService;
    private final RecipeService recipeService;
    private final ReportService reportService;
    private final PaymentService paymentService;
    private final OrderService orderService;
    private final UserAdminService userAdminService;
    private final SettingsService settingsService;
    private final PromotionService promotionService;
    private final SupplierService supplierService;
    private final ReportExportService reportExportService;

    public AdminController(CatalogService catalogService,
                           InventoryService inventoryService,
                           RecipeService recipeService,
                           ReportService reportService,
                           PaymentService paymentService,
                           OrderService orderService,
                           UserAdminService userAdminService,
                           SettingsService settingsService,
                           PromotionService promotionService,
                           SupplierService supplierService,
                           ReportExportService reportExportService) {
        this.catalogService = catalogService;
        this.inventoryService = inventoryService;
        this.recipeService = recipeService;
        this.reportService = reportService;
        this.paymentService = paymentService;
        this.orderService = orderService;
        this.userAdminService = userAdminService;
        this.settingsService = settingsService;
        this.promotionService = promotionService;
        this.supplierService = supplierService;
        this.reportExportService = reportExportService;
    }

    // ---------------------------------------------------------------- DASHBOARD
    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        return reportService.adminDashboard();
    }

    // ---------------------------------------------------------------- PRODUCTS
    @GetMapping("/products")
    public List<ProductResponse> products() {
        return catalogService.adminProducts();
    }

    @PostMapping("/products")
    public ResponseEntity<ProductResponse> createProduct(@Valid @RequestBody ProductRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(catalogService.createProduct(request));
    }

    @PutMapping("/products/{id}")
    public ProductResponse updateProduct(@PathVariable Long id, @Valid @RequestBody ProductRequest request) {
        return catalogService.updateProduct(id, request);
    }

    @DeleteMapping("/products/{id}")
    public MessageResponse deleteProduct(@PathVariable Long id) {
        return catalogService.deleteProduct(id);
    }

    // -------------------------------------------------------------- CATEGORIES
    @GetMapping("/categories")
    public List<CategoryResponse> categories() {
        return catalogService.adminCategories();
    }

    @PostMapping("/categories")
    public ResponseEntity<CategoryResponse> createCategory(@Valid @RequestBody CategoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(catalogService.createCategory(request));
    }

    @PutMapping("/categories/{id}")
    public CategoryResponse updateCategory(@PathVariable Long id, @Valid @RequestBody CategoryRequest request) {
        return catalogService.updateCategory(id, request);
    }

    @DeleteMapping("/categories/{id}")
    public MessageResponse deleteCategory(@PathVariable Long id) {
        return catalogService.deleteCategory(id);
    }

    // ------------------------------------------------------------------ ORDERS
    @GetMapping("/orders")
    public List<OrderResponse> orders(@RequestParam(required = false) String status) {
        return orderService.staffOrders(status);
    }

    // ---------------------------------------------------------------- PAYMENTS
    @GetMapping("/payments")
    public List<PaymentResponse> payments() {
        return paymentService.all();
    }

    @GetMapping("/payments/cash")
    public List<PaymentResponse> cashPayments() {
        return paymentService.byMethod(PaymentMethod.CASH);
    }

    @GetMapping("/payments/gcash")
    public List<PaymentResponse> gcashPayments() {
        return paymentService.byMethod(PaymentMethod.GCASH);
    }

    @GetMapping("/payments/pending")
    public List<PaymentResponse> pendingPayments() {
        return paymentService.pending();
    }

    @GetMapping("/payments/verifications")
    public List<PaymentVerificationResponse> verifications() {
        return paymentService.verificationRecords();
    }

    // --------------------------------------------------------------- INVENTORY
    @GetMapping("/inventory")
    public List<InventoryResponse> inventory() {
        return inventoryService.list();
    }

    @PostMapping("/inventory")
    public ResponseEntity<InventoryResponse> createInventory(@Valid @RequestBody InventoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(inventoryService.create(request));
    }

    @PutMapping("/inventory/{id}")
    public InventoryResponse updateInventory(@PathVariable Long id, @Valid @RequestBody InventoryRequest request) {
        return inventoryService.update(id, request);
    }

    @DeleteMapping("/inventory/{id}")
    public MessageResponse deleteInventory(@PathVariable Long id) {
        return inventoryService.delete(id);
    }

    @PostMapping("/inventory/{id}/restock")
    public InventoryResponse restock(@PathVariable Long id, @Valid @RequestBody StockMovementRequest request) {
        return inventoryService.restock(id, request);
    }

    @PostMapping("/inventory/{id}/adjust")
    public InventoryResponse adjust(@PathVariable Long id, @Valid @RequestBody StockAdjustmentRequest request) {
        return inventoryService.adjust(id, request);
    }

    @GetMapping("/inventory/alerts")
    public List<StockAlertResponse> alerts(@RequestParam(defaultValue = "false") boolean onlyOpen) {
        return inventoryService.alerts(onlyOpen);
    }

    @GetMapping("/inventory/transactions")
    public List<InventoryTransactionResponse> transactions(@RequestParam(required = false) Long itemId) {
        return itemId == null ? inventoryService.transactions() : inventoryService.itemTransactions(itemId);
    }

    @GetMapping("/inventory/{id}/transactions")
    public List<InventoryTransactionResponse> itemTransactions(@PathVariable Long id) {
        return inventoryService.itemTransactions(id);
    }

    // ----------------------------------------------------------------- RECIPES
    @GetMapping("/recipes")
    public List<RecipeResponse> recipes() {
        return recipeService.list();
    }

    @PostMapping("/recipes")
    public ResponseEntity<RecipeResponse> createRecipe(@Valid @RequestBody RecipeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(recipeService.create(request));
    }

    @PutMapping("/recipes/{id}")
    public RecipeResponse updateRecipe(@PathVariable Long id, @Valid @RequestBody RecipeRequest request) {
        return recipeService.update(id, request);
    }

    @DeleteMapping("/recipes/{id}")
    public MessageResponse deleteRecipe(@PathVariable Long id) {
        return recipeService.delete(id);
    }

    @GetMapping("/recipes/product/{productId}")
    public RecipeResponse recipeForProduct(@PathVariable Long productId) {
        return recipeService.byProduct(productId);
    }

    // ------------------------------------------------------------------- USERS
    @GetMapping("/customers")
    public List<CustomerResponse> customers() {
        return userAdminService.customers();
    }

    @GetMapping("/staff")
    public List<UserResponse> staff() {
        return userAdminService.staff();
    }

    @PostMapping("/staff")
    public ResponseEntity<UserResponse> createStaff(@Valid @RequestBody StaffCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userAdminService.createStaff(request));
    }

    @PutMapping("/users/{id}/status")
    public UserResponse updateUserStatus(@PathVariable Long id, @Valid @RequestBody StatusUpdateRequest request) {
        return userAdminService.updateStatus(id, request);
    }

    // ---------------------------------------------------------------- REPORTS
    @GetMapping("/reports/sales")
    public Map<String, Object> salesReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        LocalDate end = to == null ? LocalDate.now() : to;
        LocalDate start = from == null ? end.minusDays(29) : from;
        return reportService.salesReport(start, end);
    }

    @GetMapping("/reports/inventory")
    public Map<String, Object> inventoryReport() {
        return reportService.inventoryReport();
    }

    @GetMapping("/reports/sales/export")
    public ResponseEntity<byte[]> exportSalesReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "csv") String format) {
        LocalDate end = to == null ? LocalDate.now() : to;
        LocalDate start = from == null ? end.minusDays(29) : from;
        boolean pdf = "pdf".equalsIgnoreCase(format);
        byte[] body = pdf
                ? reportExportService.pdf(start, end)
                : reportExportService.csv(start, end);
        String filename = "dapit-sales-report-" + start + "-to-" + end + (pdf ? ".pdf" : ".csv");
        return ResponseEntity.ok()
                .header("Content-Disposition", "attachment; filename=\"" + filename + "\"")
                .contentType(org.springframework.http.MediaType.parseMediaType(
                        pdf ? "application/pdf" : "text/csv; charset=UTF-8"))
                .body(body);
    }

    @GetMapping("/reports/payments")
    public Map<String, Object> paymentsReport() {
        return reportService.paymentsReport();
    }

    @GetMapping("/reports/orders")
    public Map<String, Object> ordersReport() {
        return reportService.ordersReport();
    }

    // ---------------------------------------------------------- SIZES/ADD-ONS
    @PostMapping("/products/{productId}/sizes")
    public ResponseEntity<ProductSizeResponse> createSize(@PathVariable Long productId,
                                                          @Valid @RequestBody ProductSizeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(catalogService.addSize(productId, request));
    }

    @PutMapping("/sizes/{sizeId}")
    public ProductSizeResponse updateSize(@PathVariable Long sizeId,
                                          @Valid @RequestBody ProductSizeRequest request) {
        return catalogService.updateSize(sizeId, request);
    }

    @DeleteMapping("/sizes/{sizeId}")
    public MessageResponse deleteSize(@PathVariable Long sizeId) {
        return catalogService.deleteSize(sizeId);
    }

    @GetMapping("/add-ons")
    public List<AddOnResponse> addOns(@RequestParam(defaultValue = "false") boolean activeOnly) {
        return catalogService.addOns(activeOnly);
    }

    @PostMapping("/add-ons")
    public ResponseEntity<AddOnResponse> createAddOn(@Valid @RequestBody AddOnRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(catalogService.createAddOn(request));
    }

    @PutMapping("/add-ons/{id}")
    public AddOnResponse updateAddOn(@PathVariable Long id, @Valid @RequestBody AddOnRequest request) {
        return catalogService.updateAddOn(id, request);
    }

    @DeleteMapping("/add-ons/{id}")
    public MessageResponse deleteAddOn(@PathVariable Long id) {
        return catalogService.deleteAddOn(id);
    }

    // ------------------------------------------------------------- PROMOTIONS
    @GetMapping("/promotions")
    public List<PromotionResponse> promotions() {
        return promotionService.adminPromotions();
    }

    @PostMapping("/promotions")
    public ResponseEntity<PromotionResponse> createPromotion(@Valid @RequestBody PromotionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(promotionService.create(request));
    }

    @PutMapping("/promotions/{id}")
    public PromotionResponse updatePromotion(@PathVariable Long id,
                                             @Valid @RequestBody PromotionRequest request) {
        return promotionService.update(id, request);
    }

    @DeleteMapping("/promotions/{id}")
    public MessageResponse deletePromotion(@PathVariable Long id) {
        return promotionService.delete(id);
    }

    // -------------------------------------------------------------- SUPPLIERS
    @GetMapping("/suppliers")
    public List<SupplierResponse> suppliers(@RequestParam(defaultValue = "false") boolean activeOnly) {
        return supplierService.list(activeOnly);
    }

    @PostMapping("/suppliers")
    public ResponseEntity<SupplierResponse> createSupplier(@Valid @RequestBody SupplierRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(supplierService.create(request));
    }

    @PutMapping("/suppliers/{id}")
    public SupplierResponse updateSupplier(@PathVariable Long id, @Valid @RequestBody SupplierRequest request) {
        return supplierService.update(id, request);
    }

    @DeleteMapping("/suppliers/{id}")
    public MessageResponse deleteSupplier(@PathVariable Long id) {
        return supplierService.delete(id);
    }

    // --------------------------------------------------------------- SETTINGS
    @GetMapping("/settings")
    public List<com.dapitcoffee.entity.SystemSetting> settings() {
        return settingsService.all();
    }

    @PutMapping("/settings")
    public MessageResponse updateSettings(@Valid @RequestBody SettingUpdateRequest request) {
        return settingsService.update(request);
    }
}
