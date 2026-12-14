package com.dapitcoffee.service;

import com.dapitcoffee.dto.ApiDtos.*;
import com.dapitcoffee.dto.DtoMapper;
import com.dapitcoffee.entity.Category;
import com.dapitcoffee.entity.Product;
import com.dapitcoffee.entity.ProductSize;
import com.dapitcoffee.entity.AddOn;
import com.dapitcoffee.exception.ApiException;
import com.dapitcoffee.repository.AddOnRepository;
import com.dapitcoffee.repository.CategoryRepository;
import com.dapitcoffee.repository.ProductRepository;
import com.dapitcoffee.repository.ProductSizeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;

@Service
public class CatalogService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final ProductSizeRepository productSizeRepository;
    private final AddOnRepository addOnRepository;
    private final DtoMapper mapper;
    private final InventoryService inventoryService;
    private final ActivityLogService activityLogService;

    public CatalogService(ProductRepository productRepository,
                          CategoryRepository categoryRepository,
                          ProductSizeRepository productSizeRepository,
                          AddOnRepository addOnRepository,
                          DtoMapper mapper,
                          InventoryService inventoryService,
                          ActivityLogService activityLogService) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.productSizeRepository = productSizeRepository;
        this.addOnRepository = addOnRepository;
        this.mapper = mapper;
        this.inventoryService = inventoryService;
        this.activityLogService = activityLogService;
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> menu(Long categoryId, String search, boolean includeUnavailable) {
        List<Product> products = categoryId == null
                ? productRepository.findByActiveTrueOrderByNameAsc()
                : productRepository.findByCategory_IdAndActiveTrueOrderByNameAsc(categoryId);
        String query = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        return products.stream()
                .filter(p -> includeUnavailable || p.isAvailable())
                .filter(p -> query.isEmpty()
                        || p.getName().toLowerCase(Locale.ROOT).contains(query)
                        || (p.getDescription() != null && p.getDescription().toLowerCase(Locale.ROOT).contains(query)))
                .map(mapper::product)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> adminProducts() {
        return productRepository.findAllByOrderByNameAsc().stream().map(mapper::product).toList();
    }

    @Transactional(readOnly = true)
    public ProductResponse product(Long id) {
        Product product = productRepository.findDetailedById(id)
                .orElseThrow(() -> ApiException.notFound("Product not found."));
        return mapper.product(product);
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> publicCategories() {
        return categoryRepository.findByActiveTrueOrderByDisplayOrderAsc().stream()
                .map(c -> mapper.category(c, productRepository.countByCategory_Id(c.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> adminCategories() {
        return categoryRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(c -> mapper.category(c, productRepository.countByCategory_Id(c.getId())))
                .toList();
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest request) {
        if (productRepository.existsByNameIgnoreCase(request.name().trim())) {
            throw ApiException.conflict("A product with that name already exists.");
        }
        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> ApiException.notFound("Category not found."));
        Product product = new Product();
        apply(product, request, category);
        product.setAvailable(!product.isManuallyDisabled());
        productRepository.save(product);
        activityLogService.logCurrent("PRODUCT_CREATED", "Created product " + product.getName());
        return mapper.product(product);
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        Product product = productRepository.findDetailedById(id)
                .orElseThrow(() -> ApiException.notFound("Product not found."));
        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> ApiException.notFound("Category not found."));
        productRepository.findAllByOrderByNameAsc().stream()
                .filter(p -> !p.getId().equals(id) && p.getName().equalsIgnoreCase(request.name().trim()))
                .findFirst()
                .ifPresent(p -> {
                    throw ApiException.conflict("A product with that name already exists.");
                });
        apply(product, request, category);
        if (product.isManuallyDisabled() || !product.isActive()) {
            product.setAvailable(false);
        } else {
            inventoryService.refreshProductAvailability(product);
        }
        productRepository.save(product);
        activityLogService.logCurrent("PRODUCT_UPDATED", "Updated product " + product.getName());
        return mapper.product(product);
    }

    @Transactional
    public MessageResponse deleteProduct(Long id) {
        Product product = productRepository.findDetailedById(id)
                .orElseThrow(() -> ApiException.notFound("Product not found."));
        product.setActive(false);
        product.setManuallyDisabled(true);
        product.setAvailable(false);
        productRepository.save(product);
        activityLogService.logCurrent("PRODUCT_DEACTIVATED", "Deactivated product " + product.getName());
        inventoryService.refreshProductAvailability(product);
        return new MessageResponse(product.getName() + " has been removed from the active menu.");
    }

    @Transactional
    public CategoryResponse createCategory(CategoryRequest request) {
        if (categoryRepository.findByNameIgnoreCase(request.name().trim()).isPresent()) {
            throw ApiException.conflict("A category with that name already exists.");
        }
        Category category = new Category();
        apply(category, request);
        categoryRepository.save(category);
        activityLogService.logCurrent("CATEGORY_CREATED", "Created category " + category.getName());
        return mapper.category(category, 0);
    }

    @Transactional
    public CategoryResponse updateCategory(Long id, CategoryRequest request) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Category not found."));
        categoryRepository.findByNameIgnoreCase(request.name().trim())
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw ApiException.conflict("A category with that name already exists.");
                });
        apply(category, request);
        categoryRepository.save(category);
        activityLogService.logCurrent("CATEGORY_UPDATED", "Updated category " + category.getName());
        return mapper.category(category, productRepository.countByCategory_Id(id));
    }

    @Transactional
    public MessageResponse deleteCategory(Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Category not found."));
        if (productRepository.countByCategory_Id(id) > 0) {
            throw ApiException.conflict("This category still contains products. Move or deactivate those products first.");
        }
        categoryRepository.delete(category);
        activityLogService.logCurrent("CATEGORY_DELETED", "Deleted category " + category.getName());
        return new MessageResponse("Category deleted.");
    }

    private void apply(Product product, ProductRequest request, Category category) {
        product.setName(request.name().trim());
        product.setDescription(request.description());
        product.setPrice(request.price() == null ? BigDecimal.ZERO : request.price());
        product.setCategory(category);
        product.setImageUrl(request.imageUrl());
        product.setFeatured(Boolean.TRUE.equals(request.featured()));
        product.setBestSeller(Boolean.TRUE.equals(request.bestSeller()));
        product.setManuallyDisabled(Boolean.TRUE.equals(request.manuallyDisabled()));
        product.setActive(request.active() == null || request.active());
    }

    // ---------------------------------------------------------- SIZES & ADD-ONS
    @Transactional
    public ProductSizeResponse addSize(Long productId, ProductSizeRequest request) {
        Product product = productRepository.findDetailedById(productId)
                .orElseThrow(() -> ApiException.notFound("Product not found."));
        ProductSize size = new ProductSize();
        size.setProduct(product);
        apply(size, request);
        productSizeRepository.save(size);
        activityLogService.logCurrent("PRODUCT_SIZE_CREATED",
                "Added size " + size.getName() + " to " + product.getName());
        return mapper.productSize(size);
    }

    @Transactional
    public ProductSizeResponse updateSize(Long sizeId, ProductSizeRequest request) {
        ProductSize size = productSizeRepository.findById(sizeId)
                .orElseThrow(() -> ApiException.notFound("Product size not found."));
        apply(size, request);
        productSizeRepository.save(size);
        activityLogService.logCurrent("PRODUCT_SIZE_UPDATED",
                "Updated size " + size.getName() + " for " + size.getProduct().getName());
        return mapper.productSize(size);
    }

    @Transactional
    public MessageResponse deleteSize(Long sizeId) {
        ProductSize size = productSizeRepository.findById(sizeId)
                .orElseThrow(() -> ApiException.notFound("Product size not found."));
        size.setActive(false);
        productSizeRepository.save(size);
        return new MessageResponse(size.getName() + " is no longer offered for "
                + size.getProduct().getName() + ".");
    }

    private void apply(ProductSize size, ProductSizeRequest request) {
        size.setName(request.name().trim());
        size.setPriceAdjustment(request.priceAdjustment());
        size.setDisplayOrder(request.displayOrder() == null ? 0 : request.displayOrder());
        size.setActive(request.active() == null || request.active());
    }

    @Transactional(readOnly = true)
    public List<AddOnResponse> addOns(boolean activeOnly) {
        List<AddOn> addOns = activeOnly
                ? addOnRepository.findByActiveTrueOrderByDisplayOrderAscIdAsc()
                : addOnRepository.findAllByOrderByDisplayOrderAscIdAsc();
        return addOns.stream().map(mapper::addOn).toList();
    }

    @Transactional
    public AddOnResponse createAddOn(AddOnRequest request) {
        if (addOnRepository.existsByNameIgnoreCase(request.name().trim())) {
            throw ApiException.conflict("An add-on with that name already exists.");
        }
        AddOn addOn = new AddOn();
        apply(addOn, request);
        addOnRepository.save(addOn);
        activityLogService.logCurrent("ADD_ON_CREATED", "Created add-on " + addOn.getName());
        return mapper.addOn(addOn);
    }

    @Transactional
    public AddOnResponse updateAddOn(Long id, AddOnRequest request) {
        AddOn addOn = addOnRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Add-on not found."));
        addOnRepository.findByNameIgnoreCase(request.name().trim())
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw ApiException.conflict("An add-on with that name already exists.");
                });
        apply(addOn, request);
        addOnRepository.save(addOn);
        activityLogService.logCurrent("ADD_ON_UPDATED", "Updated add-on " + addOn.getName());
        return mapper.addOn(addOn);
    }

    @Transactional
    public MessageResponse deleteAddOn(Long id) {
        AddOn addOn = addOnRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Add-on not found."));
        addOn.setActive(false);
        addOnRepository.save(addOn);
        return new MessageResponse(addOn.getName() + " has been deactivated.");
    }

    private void apply(AddOn addOn, AddOnRequest request) {
        addOn.setName(request.name().trim());
        addOn.setPrice(request.price());
        addOn.setDisplayOrder(request.displayOrder() == null ? 0 : request.displayOrder());
        addOn.setActive(request.active() == null || request.active());
    }

    private void apply(Category category, CategoryRequest request) {
        category.setName(request.name().trim());
        category.setDescription(request.description());
        category.setDisplayOrder(request.displayOrder() == null ? 0 : request.displayOrder());
        category.setActive(request.active() == null || request.active());
    }
}
