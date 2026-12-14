package com.dapitcoffee.service;

import com.dapitcoffee.dto.ApiDtos.*;
import com.dapitcoffee.dto.DtoMapper;
import com.dapitcoffee.entity.DiscountType;
import com.dapitcoffee.entity.Promotion;
import com.dapitcoffee.exception.ApiException;
import com.dapitcoffee.repository.PromotionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Service
public class PromotionService {

    private final PromotionRepository promotionRepository;
    private final DtoMapper mapper;
    private final ActivityLogService activityLogService;

    public PromotionService(PromotionRepository promotionRepository,
                            DtoMapper mapper,
                            ActivityLogService activityLogService) {
        this.promotionRepository = promotionRepository;
        this.mapper = mapper;
        this.activityLogService = activityLogService;
    }

    @Transactional(readOnly = true)
    public List<PromotionResponse> adminPromotions() {
        return promotionRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(mapper::promotion).toList();
    }

    @Transactional(readOnly = true)
    public List<PromotionResponse> publicPromotions() {
        return promotionRepository.findByActiveTrueOrderByCreatedAtDesc().stream()
                .filter(Promotion::isCurrentlyActive)
                .map(mapper::promotion).toList();
    }

    @Transactional
    public PromotionResponse create(PromotionRequest request) {
        String code = normalizeCode(request.code());
        if (promotionRepository.findByCodeIgnoreCase(code).isPresent()) {
            throw ApiException.conflict("A promotion with that code already exists.");
        }
        Promotion promotion = new Promotion();
        apply(promotion, request, code);
        promotionRepository.save(promotion);
        activityLogService.logCurrent("PROMOTION_CREATED",
                "Created promotion " + promotion.getCode() + " (" + promotion.getName() + ")");
        return mapper.promotion(promotion);
    }

    @Transactional
    public PromotionResponse update(Long id, PromotionRequest request) {
        Promotion promotion = promotionRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Promotion not found."));
        String code = normalizeCode(request.code());
        promotionRepository.findByCodeIgnoreCase(code)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw ApiException.conflict("A promotion with that code already exists.");
                });
        apply(promotion, request, code);
        promotionRepository.save(promotion);
        activityLogService.logCurrent("PROMOTION_UPDATED", "Updated promotion " + promotion.getCode());
        return mapper.promotion(promotion);
    }

    @Transactional
    public MessageResponse delete(Long id) {
        Promotion promotion = promotionRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Promotion not found."));
        promotion.setActive(false);
        promotionRepository.save(promotion);
        activityLogService.logCurrent("PROMOTION_DEACTIVATED", "Deactivated promotion " + promotion.getCode());
        return new MessageResponse(promotion.getCode() + " has been deactivated.");
    }

    /**
     * Validates a promo code against a server-calculated subtotal. The returned discount is
     * guaranteed not to exceed the subtotal.
     */
    @Transactional
    public AppliedPromotion apply(String rawCode, BigDecimal subtotal) {
        if (rawCode == null || rawCode.isBlank()) {
            return null;
        }
        Promotion promotion = promotionRepository.findByCodeIgnoreCase(normalizeCode(rawCode))
                .orElseThrow(() -> ApiException.badRequest("That promo code is not valid."));
        if (!promotion.isCurrentlyActive()) {
            throw ApiException.conflict("That promo code is no longer active.");
        }
        if (promotion.getMinimumSpend() != null
                && subtotal.compareTo(promotion.getMinimumSpend()) < 0) {
            throw ApiException.conflict("This promo requires a minimum spend of PHP "
                    + promotion.getMinimumSpend().setScale(2, RoundingMode.HALF_UP).toPlainString() + ".");
        }
        BigDecimal discount;
        if (promotion.getDiscountType() == DiscountType.PERCENT) {
            discount = subtotal.multiply(promotion.getDiscountValue())
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        } else {
            discount = promotion.getDiscountValue();
        }
        if (discount.compareTo(subtotal) > 0) {
            discount = subtotal;
        }
        discount = discount.setScale(2, RoundingMode.HALF_UP);
        return new AppliedPromotion(promotion, discount);
    }

    @Transactional
    public void recordUse(Promotion promotion) {
        if (promotion == null) {
            return;
        }
        promotion.setUsedCount(promotion.getUsedCount() + 1);
        promotionRepository.save(promotion);
    }

    @Transactional
    public void recordCancellation(Promotion promotion) {
        if (promotion == null || promotion.getUsedCount() <= 0) {
            return;
        }
        promotion.setUsedCount(promotion.getUsedCount() - 1);
        promotionRepository.save(promotion);
    }

    /** Frees up one redemption when an order that used a code is cancelled. */
    @Transactional
    public void releaseForOrder(String promoCode) {
        if (promoCode == null || promoCode.isBlank()) {
            return;
        }
        promotionRepository.findByCodeIgnoreCase(promoCode.trim().toUpperCase(Locale.ROOT))
                .ifPresent(this::recordCancellation);
    }

    /** Quote a promo code without redeeming it so the checkout can show the discount. */
    @Transactional
    public PromoQuoteResponse quote(String code, BigDecimal subtotal) {
        BigDecimal safeSubtotal = subtotal == null || subtotal.compareTo(BigDecimal.ZERO) < 0
                ? BigDecimal.ZERO : subtotal.setScale(2, RoundingMode.HALF_UP);
        AppliedPromotion applied = apply(code, safeSubtotal);
        if (applied == null) {
            throw ApiException.badRequest("Enter a promo code to apply.");
        }
        BigDecimal total = safeSubtotal.subtract(applied.discount()).setScale(2, RoundingMode.HALF_UP);
        return new PromoQuoteResponse(applied.promotion().getCode(), applied.promotion().getName(),
                applied.discount(), safeSubtotal, total);
    }

    private void apply(Promotion promotion, PromotionRequest request, String code) {
        DiscountType type;
        try {
            type = DiscountType.valueOf(request.discountType().trim().toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            throw ApiException.badRequest("Discount type must be PERCENT or FIXED.");
        }
        if (type == DiscountType.PERCENT && request.discountValue().compareTo(BigDecimal.valueOf(100)) > 0) {
            throw ApiException.badRequest("A percentage discount cannot be more than 100%.");
        }
        if (request.startsAt() != null && request.endsAt() != null
                && request.startsAt().isAfter(request.endsAt())) {
            throw ApiException.badRequest("The promotion start date must be before the end date.");
        }
        promotion.setCode(code);
        promotion.setName(request.name().trim());
        promotion.setDescription(request.description());
        promotion.setDiscountType(type);
        promotion.setDiscountValue(request.discountValue());
        promotion.setMinimumSpend(request.minimumSpend() == null ? BigDecimal.ZERO : request.minimumSpend());
        promotion.setStartsAt(request.startsAt());
        promotion.setEndsAt(request.endsAt());
        promotion.setActive(request.active() == null || request.active());
        promotion.setUsageLimit(request.usageLimit());
        if (promotion.getUsedCount() < 0) {
            promotion.setUsedCount(0);
        }
    }

    private String normalizeCode(String code) {
        String normalized = code == null ? "" : code.trim().toUpperCase(Locale.ROOT);
        if (normalized.isBlank()) {
            throw ApiException.badRequest("Promo code is required.");
        }
        return normalized;
    }

    public record AppliedPromotion(Promotion promotion, BigDecimal discount) {
    }
}
