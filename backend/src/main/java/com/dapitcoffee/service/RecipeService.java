package com.dapitcoffee.service;

import com.dapitcoffee.dto.ApiDtos.*;
import com.dapitcoffee.dto.DtoMapper;
import com.dapitcoffee.entity.*;
import com.dapitcoffee.exception.ApiException;
import com.dapitcoffee.repository.InventoryItemRepository;
import com.dapitcoffee.repository.ProductRepository;
import com.dapitcoffee.repository.RecipeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class RecipeService {

    private final RecipeRepository recipeRepository;
    private final ProductRepository productRepository;
    private final InventoryItemRepository inventoryItemRepository;
    private final InventoryService inventoryService;
    private final DtoMapper mapper;
    private final ActivityLogService activityLogService;

    public RecipeService(RecipeRepository recipeRepository,
                         ProductRepository productRepository,
                         InventoryItemRepository inventoryItemRepository,
                         InventoryService inventoryService,
                         DtoMapper mapper,
                         ActivityLogService activityLogService) {
        this.recipeRepository = recipeRepository;
        this.productRepository = productRepository;
        this.inventoryItemRepository = inventoryItemRepository;
        this.inventoryService = inventoryService;
        this.mapper = mapper;
        this.activityLogService = activityLogService;
    }

    @Transactional(readOnly = true)
    public List<RecipeResponse> list() {
        return recipeRepository.findAllByOrderByUpdatedAtDesc().stream().map(mapper::recipe).toList();
    }

    @Transactional(readOnly = true)
    public RecipeResponse byProduct(Long productId) {
        return recipeRepository.findDetailedByProductId(productId)
                .map(mapper::recipe)
                .orElseThrow(() -> ApiException.notFound("No recipe has been configured for this product yet."));
    }

    @Transactional
    public RecipeResponse create(RecipeRequest request) {
        Product product = productRepository.findDetailedById(request.productId())
                .orElseThrow(() -> ApiException.notFound("Product not found."));
        if (recipeRepository.existsByProduct_Id(product.getId())) {
            throw ApiException.conflict("This product already has a recipe. Edit the existing recipe instead.");
        }
        Recipe recipe = new Recipe();
        recipe.setProduct(product);
        apply(recipe, request);
        recipeRepository.save(recipe);
        product.setRecipe(recipe);
        inventoryService.refreshProductAvailability(product, true);
        activityLogService.logCurrent("RECIPE_CREATED", "Created recipe for " + product.getName());
        return mapper.recipe(recipe);
    }

    @Transactional
    public RecipeResponse update(Long id, RecipeRequest request) {
        Recipe recipe = recipeRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Recipe not found."));
        if (!recipe.getProduct().getId().equals(request.productId())) {
            throw ApiException.badRequest("A recipe cannot be moved to another product. Delete and recreate it instead.");
        }
        apply(recipe, request);
        recipeRepository.save(recipe);
        Product product = recipe.getProduct();
        product.setRecipe(recipe);
        inventoryService.refreshProductAvailability(product, true);
        activityLogService.logCurrent("RECIPE_UPDATED", "Updated recipe for " + product.getName());
        return mapper.recipe(recipe);
    }

    @Transactional
    public MessageResponse delete(Long id) {
        Recipe recipe = recipeRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Recipe not found."));
        Product product = recipe.getProduct();
        product.setRecipe(null);
        productRepository.save(product);
        recipeRepository.delete(recipe);
        inventoryService.refreshProductAvailability(product, true);
        activityLogService.logCurrent("RECIPE_DELETED", "Deleted recipe for " + product.getName());
        return new MessageResponse("Recipe removed. " + product.getName() + " no longer consumes inventory automatically.");
    }

    private void apply(Recipe recipe, RecipeRequest request) {
        if (request.ingredients() == null || request.ingredients().isEmpty()) {
            throw ApiException.badRequest("A recipe needs at least one ingredient.");
        }
        Set<Long> seen = new HashSet<>();
        for (RecipeIngredientRequest ingredient : request.ingredients()) {
            if (ingredient.inventoryItemId() == null || ingredient.quantity() == null
                    || ingredient.quantity().signum() <= 0) {
                throw ApiException.badRequest("Every ingredient needs a valid item and quantity greater than zero.");
            }
            if (!seen.add(ingredient.inventoryItemId())) {
                throw ApiException.badRequest("The same ingredient cannot be added twice to a recipe.");
            }
        }

        recipe.setName(request.name().trim());
        recipe.setInstructions(request.instructions());
        recipe.setActive(request.active() == null || request.active());
        recipe.clearIngredients();
        // Flush the orphan removals before inserting replacements so the
        // (recipe_id, inventory_item_id) unique constraint is never violated.
        recipeRepository.flush();
        for (RecipeIngredientRequest ingredientRequest : request.ingredients()) {
            InventoryItem item = inventoryItemRepository.findById(ingredientRequest.inventoryItemId())
                    .orElseThrow(() -> ApiException.notFound("Inventory item not found."));
            if (!item.isActive()) {
                throw ApiException.badRequest(item.getName() + " is deactivated and cannot be added to a recipe.");
            }
            RecipeIngredient ingredient = new RecipeIngredient();
            ingredient.setInventoryItem(item);
            ingredient.setQuantity(ingredientRequest.quantity());
            ingredient.setNotes(ingredientRequest.notes());
            recipe.addIngredient(ingredient);
        }
    }
}
