package com.dapitcoffee.config;

import com.dapitcoffee.entity.*;
import com.dapitcoffee.repository.*;
import com.dapitcoffee.service.InventoryService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Seeds the database on first boot if the SQL file has not been imported.
 * Existing data is never overwritten.
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final InventoryItemRepository inventoryItemRepository;
    private final RecipeRepository recipeRepository;
    private final SystemSettingRepository settingRepository;
    private final StockAlertRepository alertRepository;
    private final ActivityLogRepository activityLogRepository;
    private final SupplierRepository supplierRepository;
    private final AddOnRepository addOnRepository;
    private final PromotionRepository promotionRepository;
    private final ProductSizeRepository productSizeRepository;
    private final PasswordEncoder passwordEncoder;
    private final InventoryService inventoryService;

    @Value("${app.seed.enabled:true}")
    private boolean seedEnabled;

    public DataSeeder(RoleRepository roleRepository,
                      UserRepository userRepository,
                      CategoryRepository categoryRepository,
                      ProductRepository productRepository,
                      InventoryItemRepository inventoryItemRepository,
                      RecipeRepository recipeRepository,
                      SystemSettingRepository settingRepository,
                      StockAlertRepository alertRepository,
                      ActivityLogRepository activityLogRepository,
                      SupplierRepository supplierRepository,
                      AddOnRepository addOnRepository,
                      PromotionRepository promotionRepository,
                      ProductSizeRepository productSizeRepository,
                      PasswordEncoder passwordEncoder,
                      InventoryService inventoryService) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.inventoryItemRepository = inventoryItemRepository;
        this.recipeRepository = recipeRepository;
        this.settingRepository = settingRepository;
        this.alertRepository = alertRepository;
        this.activityLogRepository = activityLogRepository;
        this.supplierRepository = supplierRepository;
        this.addOnRepository = addOnRepository;
        this.promotionRepository = promotionRepository;
        this.productSizeRepository = productSizeRepository;
        this.passwordEncoder = passwordEncoder;
        this.inventoryService = inventoryService;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!seedEnabled) {
            return;
        }
        seedRoles();
        seedUsers();
        seedCategories();
        seedSuppliers();
        seedInventory();
        seedProducts();
        seedProductSizes();
        seedAddOns();
        seedPromotions();
        seedRecipes();
        seedSettings();
        seedAlerts();
        seedActivity();
        inventoryService.refreshAllProductAvailability(false);
        log.info("Dapit Coffee seed check complete.");
    }

    private void seedRoles() {
        createRole("SYSTEM_ADMIN", "System owner with full platform and security access");
        createRole("ADMIN", "Shop administrator / owner");
        createRole("STAFF", "General staff with cashier and barista access");
        createRole("CASHIER", "Cashier: order intake, cash recording and GCash verification");
        createRole("BARISTA", "Barista: order preparation and status updates");
        createRole("INVENTORY_STAFF", "Inventory staff: stock, recipes, suppliers and alerts");
        createRole("CUSTOMER", "Online ordering customer");
    }

    private void createRole(String name, String description) {
        if (roleRepository.findByName(name).isEmpty()) {
            roleRepository.save(new Role(name, description));
        }
    }

    private void seedUsers() {
        createUser("Maria Dapit", "sysadmin@dapitcoffee.com", "SysAdmin@123", "0917 000 0001", "Dapit Coffee HQ", "SYSTEM_ADMIN");
        createUser("Carlos Dapit", "admin@dapitcoffee.com", "Admin@123", "0917 000 0002", "123 Coffee Lane, Dapit", "ADMIN");
        createUser("Andrea Reyes", "staff@dapitcoffee.com", "Staff@123", "0917 000 0003", "Dapit Coffee Store", "STAFF");
        createUser("Miguel Santos", "barista@dapitcoffee.com", "Staff@123", "0917 000 0004", "Dapit Coffee Store", "BARISTA");
        createUser("Bea Villanueva", "cashier@dapitcoffee.com", "Staff@123", "0917 000 0005", "Dapit Coffee Store", "CASHIER");
        createUser("Nico Ramos", "inventory@dapitcoffee.com", "Staff@123", "0917 000 0006", "Dapit Coffee Store", "INVENTORY_STAFF");
        createUser("Liza Mendoza", "customer@example.com", "Customer@123", "0918 111 2233", "Brgy. Poblacion, Dapit", "CUSTOMER");
        createUser("Juan Dela Cruz", "juan@example.com", "Customer@123", "0919 222 3344", "Brgy. San Jose, Dapit", "CUSTOMER");
    }

    private void createUser(String name, String email, String password, String phone, String address, String roleName) {
        if (userRepository.existsByEmailIgnoreCase(email)) {
            return;
        }
        User user = new User();
        user.setFullName(name);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setPhone(phone);
        user.setAddress(address);
        user.setRole(roleRepository.findByName(roleName).orElseThrow());
        user.setActive(true);
        userRepository.save(user);
    }

    private void seedCategories() {
        if (categoryRepository.count() > 0) {
            return;
        }
        createCategory("Hot Coffee", "Espresso-based hot coffee drinks", 1);
        createCategory("Iced Coffee", "Chilled espresso and coffee drinks", 2);
        createCategory("Non-Coffee", "Matcha, milk, and fruit drinks", 3);
        createCategory("Sodas", "Fruity sodas served ice-cold", 4);
        createCategory("Rice Meals", "Hearty rice meals and savory plates", 5);
        createCategory("Snacks", "Fries, wraps, and shareable bites", 6);
    }

    private void createCategory(String name, String description, int order) {
        Category category = new Category();
        category.setName(name);
        category.setDescription(description);
        category.setDisplayOrder(order);
        category.setActive(true);
        categoryRepository.save(category);
    }

    private void seedSuppliers() {
        if (supplierRepository.count() > 0) {
            return;
        }
        supplier("Dapit Coffee Roasters", "Rina Salazar", "0917 555 0101",
                "orders@dapitroasters.ph", "14 Highlands Ave, Benguet", "Single-origin beans, roasted weekly.");
        supplier("Valley Fresh Dairy", "Mark Tan", "0917 555 0102",
                "sales@valleyfresh.ph", "88 Farm Road, Laguna", "Fresh milk, butter, cream cheese, eggs.");
        supplier("Sweetleaf Syrups PH", "Joy Lim", "0917 555 0103",
                "hello@sweetleaf.ph", "22B Commerce St, Metro Manila", "Caramel, vanilla, chocolate and fruit syrups.");
        supplier("Bake & Brew Supply", "Ella Cruz", "0917 555 0104",
                "support@bakeandbrew.ph", "55 Baker Lane, Cavite", "Flour, sugar, matcha and dry goods.");
        supplier("EcoPack Solutions", "Ronnie Uy", "0917 555 0105",
                "orders@ecopack.ph", "9 Industrial Park, Bulacan", "Paper cups, lids and packaging.");
        supplier("Poblacion Fresh Market", "Lito Garcia", "0917 555 0106",
                "orders@poblacionfresh.ph", "Public Market, Dapit", "Fresh meat, vegetables and daily produce.");
    }

    private void supplier(String name, String contact, String phone, String email, String address, String notes) {
        Supplier supplier = new Supplier();
        supplier.setName(name);
        supplier.setContactPerson(contact);
        supplier.setPhone(phone);
        supplier.setEmail(email);
        supplier.setAddress(address);
        supplier.setNotes(notes);
        supplier.setActive(true);
        supplierRepository.save(supplier);
    }

    private void seedInventory() {
        if (inventoryItemRepository.count() > 0) {
            return;
        }
        // Coffee bar
        inv("Coffee Beans", "Coffee", "g", 2500, 300, "0.90", 90);
        inv("Fresh Milk", "Dairy", "ml", 8000, 1500, "0.08", 7);
        inv("Cream", "Dairy", "ml", 1500, 300, "0.18", 14);
        inv("Sugar", "Dry Goods", "g", 8000, 1000, "0.05", null);
        inv("Matcha Powder", "Powders", "g", 600, 150, "1.20", 120);
        inv("Chocolate Syrup", "Syrups", "ml", 1500, 400, "0.15", 60);
        inv("Caramel Syrup", "Syrups", "ml", 1500, 400, "0.20", 60);
        inv("Vanilla Syrup", "Syrups", "ml", 1200, 300, "0.20", 60);
        inv("Hazelnut Syrup", "Syrups", "ml", 1000, 250, "0.22", 60);
        inv("Biscoff Spread", "Syrups", "g", 900, 200, "0.45", 45);
        inv("Nutella", "Syrups", "g", 900, 200, "0.40", 45);
        inv("Oreo Crumbs", "Dry Goods", "g", 700, 150, "0.35", 60);
        inv("Pistachio Syrup", "Syrups", "ml", 800, 200, "0.30", 60);
        inv("Blueberry Syrup", "Syrups", "ml", 900, 250, "0.20", 45);
        inv("Green Apple Syrup", "Syrups", "ml", 900, 250, "0.20", 45);
        inv("Lychee Syrup", "Syrups", "ml", 900, 250, "0.20", 45);
        inv("Four Seasons Syrup", "Syrups", "ml", 900, 250, "0.20", 45);
        inv("Lemonade Concentrate", "Syrups", "ml", 900, 250, "0.15", 45);
        inv("Strawberry Syrup", "Syrups", "ml", 900, 300, "0.20", 45);
        inv("Sea Salt", "Dry Goods", "g", 500, 100, "0.10", null);
        inv("Kit Kat", "Dry Goods", "pcs", 200, 50, "12.00", 120);
        inv("Soda Water", "Beverages", "ml", 10000, 2000, "0.03", null);
        inv("Whipped Cream", "Dairy", "ml", 1000, 250, "0.25", 20);
        inv("Ice", "Supplies", "g", 15000, 3000, "0.01", null);

        // Kitchen
        inv("Rice", "Dry Goods", "g", 10000, 2000, "0.02", null);
        inv("Pork", "Meat", "g", 2500, 500, "0.28", 3);
        inv("Chicken", "Meat", "g", 3500, 700, "0.24", 3);
        inv("Eggs", "Dairy", "pcs", 60, 24, "8.00", 14);
        inv("Tortilla", "Dry Goods", "pcs", 150, 30, "15.00", 30);
        inv("Potatoes", "Produce", "g", 4000, 800, "0.05", 14);
        inv("Nacho Chips", "Dry Goods", "g", 1500, 400, "0.12", 60);
        inv("Cheese", "Dairy", "g", 1200, 300, "0.40", 20);
        inv("Vegetables", "Produce", "g", 2500, 500, "0.06", 7);
        inv("Cooking Oil", "Dry Goods", "ml", 2000, 400, "0.08", null);
        inv("Shawarma Sauce", "Syrups", "g", 1200, 300, "0.15", 30);
        inv("Sisig Seasoning", "Dry Goods", "g", 500, 100, "0.20", 90);

        // Packaging
        inv("Paper Cups", "Packaging", "pcs", 500, 100, "3.00", null);
        inv("Plastic Cups", "Packaging", "pcs", 500, 100, "2.50", null);
        inv("Cup Lids", "Packaging", "pcs", 700, 150, "1.00", null);
        inv("Straws", "Packaging", "pcs", 800, 150, "0.50", null);
        inv("Meal Box", "Packaging", "pcs", 400, 100, "6.00", null);
    }

    private void inv(String name, String category, String unit, double stock, double min, String cost, Integer expiresInDays) {
        InventoryItem item = new InventoryItem();
        item.setName(name);
        item.setCategory(category);
        item.setUnit(unit);
        item.setCurrentStock(BigDecimal.valueOf(stock));
        item.setMinimumStock(BigDecimal.valueOf(min));
        item.setUnitCost(new BigDecimal(cost));
        item.setExpirationDate(expiresInDays == null ? null : LocalDate.now().plusDays(expiresInDays));
        item.setActive(true);
        item.setSupplier(supplierFor(category));
        inventoryItemRepository.save(item);
    }

    private Supplier supplierFor(String category) {
        String name = switch (category) {
            case "Coffee", "Powders" -> "Dapit Coffee Roasters";
            case "Dairy" -> "Valley Fresh Dairy";
            case "Syrups", "Beverages" -> "Sweetleaf Syrups PH";
            case "Dry Goods" -> "Bake & Brew Supply";
            case "Packaging", "Supplies" -> "EcoPack Solutions";
            case "Meat", "Produce" -> "Poblacion Fresh Market";
            default -> "Bake & Brew Supply";
        };
        return supplierRepository.findByNameIgnoreCase(name).orElse(null);
    }

    private void seedProductSizes() {
        if (productSizeRepository.count() > 0) {
            return;
        }
        Map<String, Product> products = new HashMap<>();
        productRepository.findAll().forEach(p -> products.put(p.getName(), p));
        String[] drinks = {"Cinema Latte", "Spanish Latte", "Caramel Macchiato", "Hazelnut Latte",
                "Biscoff Latte", "Americano", "Vanilla Latte", "Sea Salt Latte", "Salted Caramel",
                "Ice Cafe Mocha", "Nutella Latte", "Matcha Espresso", "Matcha Seasalt", "Matcha Berry",
                "Creamy Kit Kat", "Matcha Latte", "Matcha Biscoff", "Matcha Oreo", "Strawberry Milk",
                "Blueberry Milk", "Pistachio Vanilla", "Oreo Milk", "Nutella Milk", "Biscoff Milk",
                "Blueberry Soda", "Green Apple Soda", "Strawberry Soda", "Lychee Soda",
                "Four Seasons Soda", "Blue Lemonade"};
        for (String name : drinks) {
            Product product = products.get(name);
            if (product == null) {
                continue;
            }
            size(product, "Small", "0.00", 1);
            size(product, "Medium", "25.00", 2);
            size(product, "Large", "45.00", 3);
        }
        String[] food = {"Sisig Rice", "Shawarma Rice", "Creamy Chicken", "Fries", "Shawarma Wrap", "Nachos"};
        for (String name : food) {
            Product product = products.get(name);
            if (product == null) {
                continue;
            }
            size(product, "Regular", "0.00", 1);
        }
    }

    private void size(Product product, String name, String adjustment, int order) {
        ProductSize size = new ProductSize();
        size.setProduct(product);
        size.setName(name);
        size.setPriceAdjustment(new BigDecimal(adjustment));
        size.setDisplayOrder(order);
        size.setActive(true);
        productSizeRepository.save(size);
    }

    private void seedAddOns() {
        if (addOnRepository.count() > 0) {
            return;
        }
        addOn("Extra Espresso Shot", "30.00", 1);
        addOn("Oat Milk", "35.00", 2);
        addOn("Vanilla Syrup", "20.00", 3);
        addOn("Caramel Drizzle", "20.00", 4);
        addOn("Extra Ice", "0.00", 5);
        addOn("Whipped Cream", "15.00", 6);
    }

    private void addOn(String name, String price, int order) {
        AddOn addOn = new AddOn();
        addOn.setName(name);
        addOn.setPrice(new BigDecimal(price));
        addOn.setDisplayOrder(order);
        addOn.setActive(true);
        addOnRepository.save(addOn);
    }

    private void seedPromotions() {
        if (promotionRepository.count() > 0) {
            return;
        }
        promotion("DAPIT10", "10% Off Your Order", "Take 10% off any order with no minimum spend.",
                DiscountType.PERCENT, "10.00", "0.00", null, 500);
        promotion("COFFEE50", "PHP 50 Off Coffee Runs", "Save PHP 50 on orders of PHP 300 or more.",
                DiscountType.FIXED, "50.00", "300.00", null, 200);
        promotion("WELCOME15", "New Customer Welcome", "15% off your very first Dapit Coffee order.",
                DiscountType.PERCENT, "15.00", "150.00", null, 100);
    }

    private void promotion(String code, String name, String description, DiscountType type,
                           String value, String minimum, Integer usageLimit, Integer totalLimit) {
        Promotion promotion = new Promotion();
        promotion.setCode(code);
        promotion.setName(name);
        promotion.setDescription(description);
        promotion.setDiscountType(type);
        promotion.setDiscountValue(new BigDecimal(value));
        promotion.setMinimumSpend(new BigDecimal(minimum));
        promotion.setActive(true);
        promotion.setUsageLimit(totalLimit);
        promotionRepository.save(promotion);
    }

    private void seedProducts() {
        if (productRepository.count() > 0) {
            return;
        }
        Map<String, Category> categories = new HashMap<>();
        categoryRepository.findAll().forEach(c -> categories.put(c.getName(), c));
        Category hotCoffee = categories.get("Hot Coffee");
        Category icedCoffee = categories.get("Iced Coffee");
        Category nonCoffee = categories.get("Non-Coffee");
        Category sodas = categories.get("Sodas");
        Category riceMeals = categories.get("Rice Meals");
        Category snacks = categories.get("Snacks");

        // ----------------------------------------------------------- HOT COFFEE
        product("Cinema Latte", "A buttery caramel latte with a movie-night twist and a soft vanilla finish.",
                "145.00", hotCoffee, "/products/caramel-macchiato.jpg", true, true);
        product("Spanish Latte", "Espresso mellowed with sweet condensed-style milk. Smooth and comforting.",
                "100.00", hotCoffee, "/products/hazelnut-latte.jpg", false, true);
        product("Caramel Macchiato", "Vanilla-kissed milk, bold espresso, and a caramel drizzle finish.",
                "100.00", hotCoffee, "/products/caramel-macchiato.jpg", false, true);
        product("Hazelnut Latte", "Toasty hazelnut folded into steamed milk and a double shot of espresso.",
                "100.00", hotCoffee, "/products/hazelnut-latte.jpg", false, false);
        product("Biscoff Latte", "Silky latte swirled with spiced Biscoff cookie spread.",
                "125.00", hotCoffee, "/products/matcha-biscoff.jpg", true, false);
        product("Americano", "A clean double espresso lengthened with hot water.",
                "85.00", hotCoffee, "/products/sea-salt-latte.jpg", false, false);
        product("Vanilla Latte", "Classic espresso and steamed milk with a warm vanilla note.",
                "100.00", hotCoffee, "/products/matcha-latte.jpg", false, false);
        product("Sea Salt Latte", "Creamy latte finished with a delicate sea-salt foam.",
                "100.00", hotCoffee, "/products/sea-salt-latte.jpg", false, false);
        product("Salted Caramel", "Sweet caramel and a pinch of sea salt over espresso and milk.",
                "105.00", hotCoffee, "/products/salted-caramel.jpg", false, false);

        // ---------------------------------------------------------- ICED COFFEE
        product("Ice Cafe Mocha", "Chilled espresso, chocolate, and milk poured over ice.",
                "110.00", icedCoffee, "/products/creamy-kitkat.jpg", true, false);
        product("Nutella Latte", "Espresso and milk blended with rich Nutella and served cold.",
                "120.00", icedCoffee, "/products/nutella-milk.jpg", true, false);
        product("Matcha Espresso", "An energising layer of matcha over a bold espresso base.",
                "130.00", icedCoffee, "/products/matcha-latte.jpg", false, false);
        product("Matcha Seasalt", "Iced matcha latte with a gentle sea-salt cream finish.",
                "130.00", icedCoffee, "/products/matcha-latte-2.jpg", false, false);
        product("Matcha Berry", "Matcha and milk brightened with sweet strawberry syrup.",
                "125.00", icedCoffee, "/products/matcha-oreo.jpg", false, false);
        product("Creamy Kit Kat", "A creamy chocolate coffee shake blended with crunchy Kit Kat pieces.",
                "130.00", icedCoffee, "/products/creamy-kitkat.jpg", true, true);

        // ----------------------------------------------------------- NON-COFFEE
        product("Matcha Latte", "Ceremonial-grade matcha whisked with milk for an earthy, gently sweet cup.",
                "120.00", nonCoffee, "/products/matcha-latte.jpg", true, true);
        product("Matcha Biscoff", "Matcha latte sweetened with spiced Biscoff spread.",
                "130.00", nonCoffee, "/products/matcha-biscoff.jpg", false, false);
        product("Matcha Oreo", "Matcha milk blended with crunchy Oreo cookie crumbs.",
                "125.00", nonCoffee, "/products/matcha-oreo.jpg", false, false);
        product("Strawberry Milk", "Fresh milk shaken with ripe strawberry syrup and ice.",
                "100.00", nonCoffee, "/products/strawberry-milk.jpg", false, false);
        product("Blueberry Milk", "Creamy milk with a bright blueberry swirl, served over ice.",
                "100.00", nonCoffee, "/products/blueberry-milk.jpg", false, false);
        product("Pistachio Vanilla", "Nutty pistachio and vanilla milk for a smooth, dessert-like sip.",
                "130.00", nonCoffee, "/products/pistachio-vanilla.jpg", false, false);
        product("Oreo Milk", "Cold milk blended with chocolate cookie crumbs and a soft cream finish.",
                "100.00", nonCoffee, "/products/oreo-milk.jpg", false, false);
        product("Nutella Milk", "Rich chocolate-hazelnut milk, shaken with ice.",
                "120.00", nonCoffee, "/products/nutella-milk.jpg", false, false);
        product("Biscoff Milk", "Creamy milk with a generous swirl of spiced Biscoff spread.",
                "130.00", nonCoffee, "/products/biscoff-milk.jpg", false, false);

        // ---------------------------------------------------------------- SODAS
        product("Blueberry Soda", "Sparkling soda with a sweet-tart blueberry finish.",
                "55.00", sodas, "/products/blueberry-soda.jpg", false, true);
        product("Green Apple Soda", "Crisp green-apple soda with a refreshing fizzy bite.",
                "55.00", sodas, "/products/green-apple-soda.jpg", false, false);
        product("Strawberry Soda", "Strawberry soda served ice-cold and lightly sparkling.",
                "55.00", sodas, "/products/strawberry-soda.jpg", false, false);
        product("Lychee Soda", "Fragrant lychee soda with a clean, floral sweetness.",
                "55.00", sodas, "/products/lychee-soda.jpg", false, true);
        product("Four Seasons Soda", "A tropical mix of citrus and fruit flavours over sparkling water.",
                "55.00", sodas, "/products/four-seasons-soda.jpg", true, false);
        product("Blue Lemonade", "Tangy lemonade with a blueberry twist, served over ice.",
                "55.00", sodas, "/products/blue-lemonade.jpg", true, false);

        // ------------------------------------------------------------ RICE MEALS
        product("Sisig Rice", "Sizzling pork sisig with calamansi, egg, and steamed rice.",
                "89.00", riceMeals, "/products/sisig-rice.jpg", true, true);
        product("Shawarma Rice", "Seasoned chicken shawarma over rice with garlic sauce and vegetables.",
                "89.00", riceMeals, "/products/shawarma-rice.jpg", true, false);
        product("Creamy Chicken", "Tender chicken in a rich cream sauce served with steamed rice.",
                "89.00", riceMeals, "/products/shawarma-rice.jpg", false, false);

        // ---------------------------------------------------------------- SNACKS
        product("Fries", "Golden shoestring fries tossed with sea salt.",
                "50.00", snacks, "/products/fries.jpg", true, true);
        product("Shawarma Wrap", "Warm tortilla filled with chicken shawarma, vegetables, and garlic sauce.",
                "69.00", snacks, "/products/shawarma-wrap.jpg", true, false);
        product("Nachos", "Crunchy nacho chips topped with melted cheese and fresh vegetables.",
                "50.00", snacks, "/products/nachos.jpg", true, false);
    }

    private String coffeeImg(String id) {
        return "https://images.unsplash.com/photo-" + id + "?auto=format&fit=crop&w=800&q=80";
    }

    private String foodImg(String id) {
        return "https://images.unsplash.com/photo-" + id + "?auto=format&fit=crop&w=800&q=80";
    }

    private void product(String name, String description, String price, Category category, String image,
                         boolean featured, boolean bestSeller) {
        Product product = new Product();
        product.setName(name);
        product.setDescription(description);
        product.setPrice(new BigDecimal(price));
        product.setCategory(category);
        product.setImageUrl(image);
        product.setFeatured(featured);
        product.setBestSeller(bestSeller);
        product.setActive(true);
        product.setManuallyDisabled(false);
        product.setAvailable(true);
        productRepository.save(product);
    }

    private void seedRecipes() {
        if (recipeRepository.count() > 0 || productRepository.count() == 0 || inventoryItemRepository.count() == 0) {
            return;
        }
        Map<String, Product> products = new HashMap<>();
        productRepository.findAll().forEach(p -> products.put(p.getName(), p));
        Map<String, InventoryItem> inv = new HashMap<>();
        inventoryItemRepository.findAll().forEach(i -> inv.put(i.getName(), i));

        // ----------------------------------------------------------- HOT COFFEE
        recipe(products.get("Cinema Latte"), "Cinema Latte Recipe",
                "Pull espresso, steam milk, add caramel and vanilla, then finish with a light foam.",
                ing(inv, "Coffee Beans", 18, "Fresh Milk", 180, "Sugar", 10, "Caramel Syrup", 15,
                        "Vanilla Syrup", 5, "Paper Cups", 1, "Cup Lids", 1));
        recipe(products.get("Spanish Latte"), "Spanish Latte Recipe",
                "Pull espresso, stir in sweetened condensed-style milk, top with hot milk.",
                ing(inv, "Coffee Beans", 20, "Fresh Milk", 140, "Sugar", 15, "Paper Cups", 1, "Cup Lids", 1));
        recipe(products.get("Caramel Macchiato"), "Caramel Macchiato Recipe",
                "Add caramel to the cup, pour steamed milk and espresso, finish with caramel drizzle.",
                ing(inv, "Coffee Beans", 18, "Fresh Milk", 180, "Sugar", 10, "Caramel Syrup", 20,
                        "Paper Cups", 1, "Cup Lids", 1));
        recipe(products.get("Hazelnut Latte"), "Hazelnut Latte Recipe",
                "Pull espresso, add hazelnut syrup and steamed milk, stir gently.",
                ing(inv, "Coffee Beans", 18, "Fresh Milk", 180, "Sugar", 10, "Hazelnut Syrup", 20,
                        "Paper Cups", 1, "Cup Lids", 1));
        recipe(products.get("Biscoff Latte"), "Biscoff Latte Recipe",
                "Melt Biscoff into espresso, add steamed milk, and top with a little foam.",
                ing(inv, "Coffee Beans", 18, "Fresh Milk", 180, "Sugar", 10, "Biscoff Spread", 25,
                        "Paper Cups", 1, "Cup Lids", 1));
        recipe(products.get("Americano"), "Americano Recipe",
                "Pull a double espresso, then add hot water. Serve hot.",
                ing(inv, "Coffee Beans", 18, "Paper Cups", 1, "Cup Lids", 1));
        recipe(products.get("Vanilla Latte"), "Vanilla Latte Recipe",
                "Pull espresso, add vanilla syrup and steamed milk, finish with foam.",
                ing(inv, "Coffee Beans", 18, "Fresh Milk", 180, "Sugar", 10, "Vanilla Syrup", 20,
                        "Paper Cups", 1, "Cup Lids", 1));
        recipe(products.get("Sea Salt Latte"), "Sea Salt Latte Recipe",
                "Pull espresso, steam milk with a pinch of sea salt, and pour.",
                ing(inv, "Coffee Beans", 18, "Fresh Milk", 180, "Sugar", 8, "Sea Salt", 2,
                        "Paper Cups", 1, "Cup Lids", 1));
        recipe(products.get("Salted Caramel"), "Salted Caramel Recipe",
                "Combine espresso, caramel syrup, steamed milk, and a pinch of sea salt.",
                ing(inv, "Coffee Beans", 18, "Fresh Milk", 160, "Sugar", 10, "Caramel Syrup", 20,
                        "Sea Salt", 2, "Paper Cups", 1, "Cup Lids", 1));

        // ---------------------------------------------------------- ICED COFFEE
        recipe(products.get("Ice Cafe Mocha"), "Ice Cafe Mocha Recipe",
                "Mix espresso with chocolate and milk, pour over ice, and stir.",
                ing(inv, "Coffee Beans", 20, "Fresh Milk", 120, "Chocolate Syrup", 25, "Sugar", 10,
                        "Ice", 150, "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));
        recipe(products.get("Nutella Latte"), "Nutella Latte Recipe",
                "Blend Nutella with warm espresso, add cold milk and ice.",
                ing(inv, "Coffee Beans", 20, "Fresh Milk", 150, "Nutella", 25, "Sugar", 8,
                        "Ice", 150, "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));
        recipe(products.get("Matcha Espresso"), "Matcha Espresso Recipe",
                "Pour matcha and milk over ice, then float a fresh espresso shot on top.",
                ing(inv, "Matcha Powder", 6, "Coffee Beans", 18, "Fresh Milk", 150, "Sugar", 10,
                        "Ice", 150, "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));
        recipe(products.get("Matcha Seasalt"), "Matcha Seasalt Recipe",
                "Whisk matcha with milk, add a sea-salt cream layer, and serve over ice.",
                ing(inv, "Matcha Powder", 8, "Fresh Milk", 180, "Sugar", 12, "Sea Salt", 2,
                        "Ice", 150, "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));
        recipe(products.get("Matcha Berry"), "Matcha Berry Recipe",
                "Mix matcha and milk, add strawberry syrup, and pour over ice.",
                ing(inv, "Matcha Powder", 8, "Fresh Milk", 160, "Strawberry Syrup", 25, "Sugar", 10,
                        "Ice", 150, "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));
        recipe(products.get("Creamy Kit Kat"), "Creamy Kit Kat Recipe",
                "Blend espresso, milk, chocolate, and Kit Kat with ice; top with whipped cream.",
                ing(inv, "Coffee Beans", 18, "Fresh Milk", 150, "Chocolate Syrup", 20, "Kit Kat", 1,
                        "Sugar", 10, "Ice", 150, "Whipped Cream", 30, "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));

        // ----------------------------------------------------------- NON-COFFEE
        recipe(products.get("Matcha Latte"), "Matcha Latte Recipe",
                "Whisk matcha with a little warm water, add milk and sugar, serve.",
                ing(inv, "Matcha Powder", 8, "Fresh Milk", 180, "Sugar", 15, "Paper Cups", 1, "Cup Lids", 1));
        recipe(products.get("Matcha Biscoff"), "Matcha Biscoff Recipe",
                "Whisk matcha with milk, stir in Biscoff, and serve over ice.",
                ing(inv, "Matcha Powder", 8, "Fresh Milk", 180, "Biscoff Spread", 25, "Sugar", 10,
                        "Ice", 150, "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));
        recipe(products.get("Matcha Oreo"), "Matcha Oreo Recipe",
                "Mix matcha and milk, add Oreo crumbs, and pour over ice.",
                ing(inv, "Matcha Powder", 8, "Fresh Milk", 180, "Oreo Crumbs", 20, "Sugar", 12,
                        "Ice", 150, "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));
        recipe(products.get("Strawberry Milk"), "Strawberry Milk Recipe",
                "Shake milk, strawberry syrup, and sugar with ice.",
                ing(inv, "Fresh Milk", 200, "Strawberry Syrup", 40, "Sugar", 10,
                        "Ice", 150, "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));
        recipe(products.get("Blueberry Milk"), "Blueberry Milk Recipe",
                "Shake milk, blueberry syrup, and sugar with ice.",
                ing(inv, "Fresh Milk", 200, "Blueberry Syrup", 40, "Sugar", 10,
                        "Ice", 150, "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));
        recipe(products.get("Pistachio Vanilla"), "Pistachio Vanilla Recipe",
                "Shake milk with pistachio and vanilla syrups, then pour over ice.",
                ing(inv, "Fresh Milk", 200, "Pistachio Syrup", 25, "Vanilla Syrup", 10, "Sugar", 10,
                        "Ice", 150, "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));
        recipe(products.get("Oreo Milk"), "Oreo Milk Recipe",
                "Blend milk, Oreo crumbs, and sugar with ice until smooth.",
                ing(inv, "Fresh Milk", 200, "Oreo Crumbs", 25, "Sugar", 12,
                        "Ice", 150, "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));
        recipe(products.get("Nutella Milk"), "Nutella Milk Recipe",
                "Blend milk with Nutella and sugar, then pour over ice.",
                ing(inv, "Fresh Milk", 200, "Nutella", 30, "Sugar", 8,
                        "Ice", 150, "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));
        recipe(products.get("Biscoff Milk"), "Biscoff Milk Recipe",
                "Blend milk with Biscoff spread and sugar, then pour over ice.",
                ing(inv, "Fresh Milk", 200, "Biscoff Spread", 30, "Sugar", 8,
                        "Ice", 150, "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));

        // ---------------------------------------------------------------- SODAS
        recipe(products.get("Blueberry Soda"), "Blueberry Soda Recipe",
                "Pour blueberry syrup into a cup, add soda water and ice, and stir.",
                ing(inv, "Blueberry Syrup", 30, "Soda Water", 250, "Ice", 150,
                        "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));
        recipe(products.get("Green Apple Soda"), "Green Apple Soda Recipe",
                "Pour green apple syrup into a cup, add soda water and ice, and stir.",
                ing(inv, "Green Apple Syrup", 30, "Soda Water", 250, "Ice", 150,
                        "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));
        recipe(products.get("Strawberry Soda"), "Strawberry Soda Recipe",
                "Pour strawberry syrup into a cup, add soda water and ice, and stir.",
                ing(inv, "Strawberry Syrup", 30, "Soda Water", 250, "Ice", 150,
                        "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));
        recipe(products.get("Lychee Soda"), "Lychee Soda Recipe",
                "Pour lychee syrup into a cup, add soda water and ice, and stir.",
                ing(inv, "Lychee Syrup", 30, "Soda Water", 250, "Ice", 150,
                        "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));
        recipe(products.get("Four Seasons Soda"), "Four Seasons Soda Recipe",
                "Mix four seasons syrup with soda water and ice.",
                ing(inv, "Four Seasons Syrup", 30, "Soda Water", 250, "Ice", 150,
                        "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));
        recipe(products.get("Blue Lemonade"), "Blue Lemonade Recipe",
                "Combine lemonade concentrate, blueberry syrup, soda water, and ice.",
                ing(inv, "Lemonade Concentrate", 40, "Blueberry Syrup", 15, "Soda Water", 220,
                        "Ice", 150, "Plastic Cups", 1, "Cup Lids", 1, "Straws", 1));

        // ------------------------------------------------------------ RICE MEALS
        recipe(products.get("Sisig Rice"), "Sisig Rice Recipe",
                "Saute pork with sisig seasoning, serve over rice with vegetables and egg.",
                ing(inv, "Rice", 200, "Pork", 120, "Vegetables", 30, "Eggs", 1, "Cooking Oil", 10,
                        "Sisig Seasoning", 8, "Meal Box", 1));
        recipe(products.get("Shawarma Rice"), "Shawarma Rice Recipe",
                "Cook seasoned chicken, serve over rice with vegetables and garlic sauce.",
                ing(inv, "Rice", 200, "Chicken", 120, "Vegetables", 30, "Shawarma Sauce", 25,
                        "Cooking Oil", 8, "Meal Box", 1));
        recipe(products.get("Creamy Chicken"), "Creamy Chicken Recipe",
                "Simmer chicken in cream, season, and serve with rice and vegetables.",
                ing(inv, "Rice", 200, "Chicken", 150, "Cream", 60, "Vegetables", 30,
                        "Cooking Oil", 8, "Meal Box", 1));

        // ---------------------------------------------------------------- SNACKS
        recipe(products.get("Fries"), "Fries Recipe",
                "Cut potatoes into strips, fry until golden, and season with sea salt.",
                ing(inv, "Potatoes", 200, "Cooking Oil", 30, "Sea Salt", 2, "Meal Box", 1));
        recipe(products.get("Shawarma Wrap"), "Shawarma Wrap Recipe",
                "Fill a warm tortilla with chicken, vegetables, and garlic sauce, then roll.",
                ing(inv, "Tortilla", 1, "Chicken", 100, "Vegetables", 30, "Shawarma Sauce", 20,
                        "Meal Box", 1));
        recipe(products.get("Nachos"), "Nachos Recipe",
                "Top nacho chips with melted cheese and fresh vegetables.",
                ing(inv, "Nacho Chips", 100, "Cheese", 50, "Vegetables", 20, "Meal Box", 1));
    }

    private Map<String, BigDecimal> ing(Map<String, InventoryItem> inventory, Object... pairs) {
        Map<String, BigDecimal> map = new LinkedHashMap<>();
        for (int i = 0; i < pairs.length; i += 2) {
            String name = (String) pairs[i];
            Number qty = (Number) pairs[i + 1];
            if (inventory.containsKey(name)) {
                map.put(name, new BigDecimal(qty.toString()));
            }
        }
        return map;
    }

    private void recipe(Product product, String name, String instructions, Map<String, BigDecimal> ingredients) {
        if (product == null) {
            return;
        }
        Recipe recipe = new Recipe();
        recipe.setProduct(product);
        recipe.setName(name);
        recipe.setInstructions(instructions);
        recipe.setActive(true);
        ingredients.forEach((itemName, qty) -> {
            inventoryItemRepository.findByNameIgnoreCase(itemName).ifPresent(item -> {
                RecipeIngredient ingredient = new RecipeIngredient();
                ingredient.setInventoryItem(item);
                ingredient.setQuantity(qty);
                recipe.addIngredient(ingredient);
            });
        });
        recipeRepository.save(recipe);
        product.setRecipe(recipe);
        productRepository.save(product);
    }

    private void seedSettings() {
        if (settingRepository.count() > 0) {
            return;
        }
        setting("shop.name", "Dapit Coffee", "Public shop display name");
        setting("shop.tagline", "Your Favorite Coffee, Just a Few Clicks Away", "Public brand tagline");
        setting("shop.address", "123 Coffee Lane, Poblacion, Dapit, Philippines", "Pickup / store address");
        setting("shop.contact", "+63 917 123 4567", "Public contact number");
        setting("shop.email", "hello@dapitcoffee.com", "Public email address");
        setting("shop.hours", "Monday - Sunday, 7:00 AM - 9:00 PM", "Store operating hours");
        setting("gcash.account_name", "Dapit Coffee", "GCash account name shown at checkout");
        setting("gcash.account_number", "0917 123 4567", "GCash mobile number shown at checkout");
        setting("gcash.instructions", "Send the exact amount to the Dapit Coffee GCash account. Use your order reference as the GCash message. After paying, enter the GCash Reference ID below so our staff can verify your payment.", "Payment instructions shown to customers");
        setting("order.pickup_estimate", "15 - 20 minutes", "Typical order preparation time");
        setting("inventory.default_minimum", "500", "Default minimum stock for new ingredients");
    }

    private void setting(String key, String value, String description) {
        SystemSetting setting = new SystemSetting();
        setting.setSettingKey(key);
        setting.setSettingValue(value);
        setting.setDescription(description);
        settingRepository.save(setting);
    }

    private void seedAlerts() {
        if (alertRepository.count() > 0) {
            return;
        }
        inventoryItemRepository.findAllByOrderByNameAsc().forEach(inventoryService::evaluateAlerts);
    }

    private void seedActivity() {
        if (activityLogRepository.count() > 0) {
            return;
        }
        ActivityLog log = new ActivityLog();
        log.setUser(userRepository.findByEmailIgnoreCase("admin@dapitcoffee.com").orElse(null));
        log.setAction("SYSTEM_SETUP");
        log.setDetails("Dapit Coffee initial data created by the application seeder.");
        log.setIpAddress("127.0.0.1");
        activityLogRepository.save(log);
    }
}
