package com.dapitcoffee.controller;

import com.dapitcoffee.dto.ApiDtos.*;
import com.dapitcoffee.service.CatalogService;
import com.dapitcoffee.service.PromotionService;
import com.dapitcoffee.service.SettingsService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
public class MenuController {

    private final CatalogService catalogService;
    private final SettingsService settingsService;
    private final PromotionService promotionService;

    public MenuController(CatalogService catalogService, SettingsService settingsService,
                          PromotionService promotionService) {
        this.catalogService = catalogService;
        this.settingsService = settingsService;
        this.promotionService = promotionService;
    }

    @GetMapping("/api/menu")
    public List<ProductResponse> menu(@RequestParam(required = false) Long categoryId,
                                      @RequestParam(required = false) String search,
                                      @RequestParam(defaultValue = "true") boolean includeUnavailable) {
        return catalogService.menu(categoryId, search, includeUnavailable);
    }

    @GetMapping("/api/menu/{id}")
    public ProductResponse product(@PathVariable Long id) {
        return catalogService.product(id);
    }

    @GetMapping("/api/categories")
    public List<CategoryResponse> categories() {
        return catalogService.publicCategories();
    }

    @GetMapping("/api/public/settings")
    public Map<String, String> publicSettings() {
        return settingsService.publicSettings();
    }

    @GetMapping("/api/public/promotions")
    public List<PromotionResponse> promotions() {
        return promotionService.publicPromotions();
    }

    @GetMapping("/api/public/add-ons")
    public List<AddOnResponse> addOns() {
        return catalogService.addOns(true);
    }

    @GetMapping("/api/public/promotions/validate")
    public PromoQuoteResponse validatePromo(@RequestParam String code,
                                            @RequestParam java.math.BigDecimal subtotal) {
        return promotionService.quote(code, subtotal);
    }
}
