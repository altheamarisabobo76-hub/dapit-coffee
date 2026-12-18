# Dapit Coffee â€” Ordering, Payment & Inventory System

A complete, full-stack coffee shop platform. Guests browse the live menu and build a cart; customers
check out, pay by GCash or cash, and track their order. Staff verify payments and move orders through
preparation. Administrators manage the catalog, recipes, stock, accounts, and reports. System
administrators get environment health, audit logs, and backup guidance.

Everything is backed by a real Spring Boot API and MySQL database â€” there are no mock screens or
hard-coded dashboard numbers.

---

## Quick start (PowerShell)

Copy-paste from the project root (`DapitCoffee`). Steps 1 and 2 use MySQL on the default port `3306`;
if your server uses another port, see the `DAPIT_DB_URL` note below.

```powershell
# 1) Import the schema + seed data (enter your MySQL root password when prompted)
#    PowerShell does not support "<" redirection, so hand the command to CMD:
cmd /c '"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p < ".\database\dapit_coffee_shop.sql"'

# 2) Build and start the backend (leave this terminal running)
cd backend
$env:DAPIT_RABBIT_ENABLED = "false"   # optional: keep it true if RabbitMQ is installed
# Set this only if your MySQL root account has a password:
# $env:DAPIT_DB_PASSWORD = "your_mysql_password"
mvn clean package -DskipTests
java -jar target\dapit-coffee-backend-1.0.0.jar

# 3) In a SECOND PowerShell terminal, start the frontend
cd frontend
npm.cmd install
npm.cmd run dev
```

Then open <http://localhost:5173> and sign in with `customer@example.com / Customer@123` or
`admin@dapitcoffee.com / Admin@123`.

**Using a MySQL instance on a non-default port** (for example a portable server on `3307`):

```powershell
$env:DAPIT_DB_URL = "jdbc:mysql://127.0.0.1:3307/dapit_coffee_shop?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&connectionTimeZone=LOCAL&characterEncoding=UTF-8"
$env:DAPIT_DB_USERNAME = "root"
$env:DAPIT_DB_PASSWORD = ""
$env:DAPIT_RABBIT_ENABLED = "false"
```

If `npm` is blocked by the execution policy, always call `npm.cmd` as shown. If `mvn` is not on
`PATH`, call it by full path, e.g.
`& "C:\Program Files\apache-maven-3.9.15\bin\mvn.cmd" clean package -DskipTests`.

---

## 1. Feature highlights

### Storefront
- Premium, responsive coffee-shop UI (espresso, cream and caramel palette).
- Menu with the six shop categories (`Hot Coffee`, `Iced Coffee`, `Non-Coffee`, `Sodas`, `Rice Meals`,
  `Snacks`), search, featured and best-seller flags, and product detail pages.
- Drinks from the shop's printed menu â€” caramel and Spanish lattes, Matcha Espresso, Biscoff and Nutella
  lines, fruit sodas â€” plus rice meals (Sisig Rice, Shawarma Rice, Creamy Chicken), Fries, Shawarma Wrap,
  and Nachos.
- Product sizes and sugar levels for drinks, plus global add-ons available on coffee-bar drinks only (not
  sodas, rice meals, or snacks), with server-calculated price adjustments.
- Promo codes validated on the server and applied to the order total.
- Persistent cart (saved in the browser) for guests and signed-in customers. Each size/add-on/sugar-level
  combination is kept as its own cart line.
- Guests can browse and fill a cart, but checkout requires an account.
- Pickup time selection and optional order notes.
- Live availability: a product is hidden from ordering when its recipe ingredients run out.

### Orders & payments
- Backend recalculates every price and total from MySQL product prices â€” client totals are never trusted.
- Order lifecycle: `PENDING â†’ ACCEPTED â†’ PREPARING â†’ READY_FOR_PICKUP â†’ COMPLETED`, plus `CANCELLED`.
- GCash flow: customer submits reference + amount â†’ `PENDING_VERIFICATION` â†’ staff verifies or rejects.
  - Reference numbers must be unique.
  - The submitted amount must exactly match the order total.
  - Customers can upload a GCash receipt/proof image; staff preview it before verifying.
  - The verifier's name and verification time are stored on the payment.
  - Rejection requires a reason; the customer is notified.
  - Only staff, admin, or system admin can verify.
- Cash flow: staff records cash at the counter (amount must cover the total).
- Promotions: percent or fixed-amount codes with optional minimum spend, usage limit and date window.
  Usage is recorded on the order and released again if an eligible order is cancelled.
- An order must be `PAID` before staff can mark it `COMPLETED`.
- Customers can cancel eligible orders; cancellation restores inventory.

### Inventory & recipes
- Ingredients with stock, unit, minimum level, unit cost, expiration date, and an optional supplier.
- Supplier directory with contact details, delivery notes, and linked ingredient counts.
- Recipes map products to ingredient quantities.
- Placing an order deducts all recipe ingredients inside a single transaction.
  - Rows are locked with `PESSIMISTIC_WRITE`, ordered by ID, to prevent double-selling and races.
  - Stock can never go negative; insufficient stock rejects the order.
- Cancelling a `PENDING` or `ACCEPTED` order restores the ingredients.
- Low-stock and out-of-stock alerts are generated automatically with de-duplication (one open alert per
  item/type) and resolved automatically when stock recovers.
- Full stock movement ledger: order deduction, restoration, restock, adjustment, initial stock.

### Dashboards
- **Staff:** live dashboard, order queue, payment verification, stock alerts.
- **Admin:** revenue/order/customer KPIs, sales chart and PDF/CSV export, catalog CRUD, categories,
  sizes and add-ons, promotions, recipes, inventory, suppliers, customers, staff accounts, reports
  (sales, inventory, payments, orders), and shop settings.
- **System admin:** API + MySQL + RabbitMQ health, all users and roles, activity/system logs, backup
  guidance and backup audit records.

### Notifications
- In-app notification feed with unread count and mark-read history.
- Real-time delivery over a native WebSocket at `/ws/notifications?token=<jwt>`.
- Published through RabbitMQ when available.
- If RabbitMQ is unavailable, notifications are persisted directly to MySQL and pushed over the
  WebSocket so the shop keeps working (`DAPIT_RABBIT_ENABLED=false`).

---

## 2. Technology stack

| Layer     | Technology |
|-----------|------------|
| Frontend  | React 18, Vite 6, React Router 6, Axios, Recharts, Lucide icons |
| Backend   | Java 21+, Spring Boot 3.5.6, Spring Security, Spring Data JPA, Bean Validation |
| Auth      | JWT (JJWT 0.12.6), BCrypt password hashing, role-based access control |
| Database  | MySQL 8.x (`dapit_coffee_shop`) |
| Realtime  | Native WebSocket (`/ws/notifications`) |
| Exports   | OpenPDF (server-side PDF) + UTF-8 CSV |
| Messaging | RabbitMQ (optional, with local fallback) |
| Build     | Maven (backend), npm (frontend) |

---

## 3. Project structure

```
DapitCoffee/
â”œâ”€â”€ backend/
â”‚   â”œâ”€â”€ pom.xml
â”‚   â””â”€â”€ src/main/
â”‚       â”œâ”€â”€ java/com/dapitcoffee/
â”‚       â”‚   â”œâ”€â”€ config/          # Security, CORS, RabbitMQ, data seeder
â”‚       â”‚   â”œâ”€â”€ controller/      # REST controllers (auth, menu, orders, payments, staff, admin, sysadmin)
â”‚       â”‚   â”œâ”€â”€ dto/             # Request/response records + mapper
â”‚       â”‚   â”œâ”€â”€ entity/          # JPA entities and enums
â”‚       â”‚   â”œâ”€â”€ exception/       # API error handling
â”‚       â”‚   â”œâ”€â”€ repository/      # Spring Data repositories
â”‚       â”‚   â”œâ”€â”€ security/        # JWT filter, user details, current-user helper
â”‚       â”‚   â””â”€â”€ service/         # Business logic
â”‚       â””â”€â”€ resources/application.properties
â”œâ”€â”€ frontend/
â”‚   â”œâ”€â”€ package.json
â”‚   â”œâ”€â”€ public/
â”‚   â”‚   â”œâ”€â”€ logo.jpg                # Shop logo used in the UI and as the favicon
â”‚   â”‚   â”œâ”€â”€ menu-poster.png         # Full printed menu board from the latest poster (linked from the home page)
â”‚   â”‚   â”œâ”€â”€ categories/             # Home category card photos (see "Image credits")
â”‚   â”‚   â””â”€â”€ products/               # Soda photos cropped from the printed menu board
â”‚   â”œâ”€â”€ vite.config.js           # Dev server + /api proxy to :8080
â”‚   â””â”€â”€ src/
â”‚       â”œâ”€â”€ api/                 # Axios client + endpoint wrappers
â”‚       â”œâ”€â”€ components/          # Layouts, modals, shared workspaces
â”‚       â”œâ”€â”€ context/             # Auth, Cart, Notifications, Toasts
â”‚       â”œâ”€â”€ pages/               # Public, staff/, admin/, sysadmin/
â”‚       â”œâ”€â”€ styles/global.css
â”‚       â””â”€â”€ utils/format.js
â”œâ”€â”€ database/
â”‚   â””â”€â”€ dapit_coffee_shop.sql      # Full schema + seed data
â”œâ”€â”€ uploads/
â”‚   â””â”€â”€ payment-proofs/            # GCash proof images (default storage location)
â””â”€â”€ README.md
```

---

## 4. Prerequisites

Install these before running:

1. **Java JDK 21+** â€” verify with `java -version`.
2. **Maven 3.9+** â€” verify with `mvn -version`.
3. **Node.js 18+ and npm** â€” verify with `node -v` and `npm -v`.
4. **MySQL 8.x** (MySQL Community Server, XAMPP, or MySQL in Docker).
5. **VS Code** (recommended) with the *Extension Pack for Java* and *ES7+ React/Redux/React-Native*
   extensions, or simply use the integrated terminal.
6. **RabbitMQ** (optional). The system works with local notifications if RabbitMQ is not installed.

> On Windows PowerShell, if `npm` is blocked by the execution policy, use `npm.cmd` instead of `npm`.

---

## 5. Database setup

You can either import the provided SQL file (recommended â€” it includes polished sample data) or let
the backend create and seed the database on first boot.

### Option A â€” MySQL Workbench (recommended)

1. Open MySQL Workbench and connect to your local server.
2. Open `database/dapit_coffee_shop.sql` (**File â†’ Open SQL Script**).
3. Run the whole script (the lightning bolt icon).
4. Confirm `dapit_coffee_shop` appears in the schemas list.

The script creates the database, all tables, constraints/indexes, demo users, categories, products,
sizes, add-ons, promotions, suppliers, inventory, recipes, notifications, and settings. It is a clean
seed (no sample orders), so revenue reports start at zero until you place real orders.

### Option B â€” XAMPP (phpMyAdmin)

1. Start **Apache** and **MySQL** from the XAMPP Control Panel.
2. Open <http://localhost/phpmyadmin>.
3. Go to **Import**, choose `database/dapit_coffee_shop.sql`, and click **Go**.
4. Default XAMPP MySQL credentials are usually user `root` with an empty password, which matches the
   backend defaults.

### Option C â€” Command line

```powershell
cmd /c '"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p < "C:\path\to\DapitCoffee\database\dapit_coffee_shop.sql"'
```

Or (MySQL 8, no redirection):

```powershell
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p -e "SOURCE C:/path/to/DapitCoffee/database/dapit_coffee_shop.sql"
```

### Option D â€” Let the backend seed itself

If you skip the SQL import, the backend creates the database (via `createDatabaseIfNotExist=true`),
creates tables with `spring.jpa.hibernate.ddl-auto=update`, and seeds demo data on first start
(`DataSeeder`, controlled by `DAPIT_SEED_ENABLED`). Existing rows are never overwritten.

---

## 6. Running the backend

### 6.1 Configuration

All settings have sensible defaults. Override only what you need. The backend reads environment
variables (Spring Boot relaxed binding also accepts the `DAPIT_*` names shown here):

| Variable | Default | Purpose |
|----------|---------|---------|
| `DAPIT_PORT` | `8080` | API port |
| `DAPIT_DB_URL` | `jdbc:mysql://localhost:3306/dapit_coffee_shop?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&connectionTimeZone=LOCAL&characterEncoding=UTF-8` | JDBC URL |
| `DAPIT_DB_USERNAME` | `root` | MySQL user |
| `DAPIT_DB_PASSWORD` | *(empty)* | MySQL password |
| `DAPIT_DDL_AUTO` | `update` | Hibernate schema mode |
| `DAPIT_JWT_SECRET` | dev secret | JWT signing key â€” **change in production** |
| `DAPIT_JWT_EXPIRATION_MS` | `86400000` | Token lifetime (24h) |
| `DAPIT_CORS_ORIGINS` | localhost:5173/4173/3000 | Allowed browser origins |
| `DAPIT_RABBIT_ENABLED` | `true` | Enable RabbitMQ publishing/listening |
| `DAPIT_SEED_ENABLED` | `true` | Seed demo data when tables are empty |
| `DAPIT_PROOF_DIR` | `uploads/payment-proofs` | Folder where GCash proof images are stored (5 MB limit). Relative paths resolve from the backend working directory; when started from `backend/`, the default becomes `backend/uploads/payment-proofs`. |
| `RABBITMQ_HOST` / `RABBITMQ_PORT` | `localhost` / `5672` | Broker |
| `RABBITMQ_USERNAME` / `RABBITMQ_PASSWORD` | `guest` / `guest` | Broker credentials |

If your MySQL root account has a password, set it in the terminal session before starting:

```powershell
$env:DAPIT_DB_PASSWORD="your_mysql_password"
```

### 6.2 Run with Maven

From the project root:

```powershell
cd backend
mvn spring-boot:run
```

### 6.3 Run the packaged JAR

```powershell
cd backend
mvn clean package -DskipTests
java -jar target\dapit-coffee-backend-1.0.0.jar
```

The API starts on <http://localhost:8080>. Quick check:

```powershell
Invoke-RestMethod http://localhost:8080/actuator/health
```

### 6.4 Using VS Code

1. Open the `DapitCoffee` folder in VS Code.
2. Open **Terminal â†’ New Terminal** (PowerShell).
3. Run the backend commands above in one terminal.
4. Open a second terminal for the frontend (below).
5. Optional: install the *Spring Boot Dashboard* extension and run the application from the Java panel.

### 6.5 RabbitMQ (optional)

With RabbitMQ running, notifications flow through exchange `dapit.events`, queue
`dapit.notifications.queue`, routing key `notification`. The health page shows broker status.

Install options:

- **Docker:** `docker run -d --name dapit-rabbit -p 5672:5672 -p 15672:15672 rabbitmq:3-management`
  (management UI at <http://localhost:15672>, guest/guest).
- **Windows:** install Erlang then the RabbitMQ server; it registers as a Windows service.
- **Chocolatey:** `choco install rabbitmq`.

If the broker is not available, either leave it running with RabbitMQ disabled:

```powershell
$env:DAPIT_RABBIT_ENABLED="false"
```

or let the app detect the outage. In both cases, notifications are still saved to MySQL.

---

## 7. Running the frontend

```powershell
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>.

The Vite dev server proxies `/api` to `http://localhost:8080`, so no CORS setup is needed in
development. To point the frontend at a different API, create `frontend/.env.local`:

```
VITE_API_URL=http://localhost:8080/api
```

Production build and preview:

```powershell
npm run build
npm run preview     # serves the build on http://localhost:4173 with the same /api proxy
```

To serve the built `dist/` from any static host, set `VITE_API_URL` to the deployed API URL and make
sure that origin is included in `DAPIT_CORS_ORIGINS`.

---

## 8. Demo accounts

| Role | Email | Password |
|------|-------|----------|
| System Admin | `sysadmin@dapitcoffee.com` | `SysAdmin@123` |
| Owner / Administrator | `admin@dapitcoffee.com` | `Admin@123` |
| Cashier | `cashier@dapitcoffee.com` | `Staff@123` |
| Barista | `barista@dapitcoffee.com` | `Staff@123` |
| Inventory Staff | `inventory@dapitcoffee.com` | `Staff@123` |
| Staff (general) | `staff@dapitcoffee.com` | `Staff@123` |
| Customer | `customer@example.com` | `Customer@123` |
| Customer | `juan@example.com` | `Customer@123` |

Sign in at `/login`. Each role is redirected to its own workspace.

---

## 9. Suggested end-to-end test

1. **Guest:** open the home page, add drinks to the cart, open the cart â€” it persists after refresh.
2. **Sizes, sugar & add-ons:** open a drink, pick a size, sugar level, and add-ons; the price updates and the
   cart keeps each combination as a separate line. Sodas keep sugar levels but no add-ons. Open a rice meal or snack: sugar levels and add-ons are not
   shown.
3. **Checkout gate:** click checkout while signed out â†’ you are sent to login, then returned to checkout.
4. **Promo code:** at checkout enter `DAPIT10` and apply it; the server returns the discount and the total
   drops by 10%. Try an invalid code â†’ a clear error is shown.
5. **Place a GCash order:** sign in as `customer@example.com`, choose GCash, place the order, then submit a
   reference, the exact total, and (optionally) a receipt image. The order shows `PENDING_VERIFICATION`.
6. **Verify (staff):** sign in as `staff@dapitcoffee.com`, open **Payments â†’ Pending verification**,
   open the proof image, and verify the reference. The order becomes `PAID` and stores your verifier ID/time.
   - Try a duplicate reference â†’ `409`.
   - Try a wrong amount â†’ `400`.
7. **Prepare:** in **Staff â†’ Orders**, accept, prepare, and mark ready for pickup, then completed
   (only possible after payment).
8. **Inventory:** open **Admin â†’ Inventory â†’ Stock movements** and confirm ingredient deductions.
   Coffee Beans is seeded below its minimum, and Vanilla Syrup is out of stock, so alerts exist.
9. **Cancellation:** place another order, then cancel it while `PENDING` or `ACCEPTED` from
   **My Orders**; verify the ingredients were restored and any promo usage released.
10. **Admin extras:** create a supplier, assign it to an ingredient, restock that ingredient, add a size
    or add-on, and create a new promo code.
11. **Reject:** submit a GCash payment with a made-up reference. As staff, reject it with a reason and
    confirm the customer notification contains that reason.
12. **Reports:** open **Admin â†’ Reports** and switch between Sales, Inventory, Payments, and Orders.
    Download the server-generated Sales CSV and PDF, and use Print for a paper copy.
13. **Realtime:** keep the customer notification bell open in one browser and trigger a status change in
    another; the badge updates without a refresh over the WebSocket.
14. **System console:** sign in as `sysadmin@dapitcoffee.com`, review health, change a test user's role,
    inspect activity logs, and record a backup note.

---

## 10. Business rules enforced by the backend

- **Authentication:** JWT bearer tokens; passwords hashed with BCrypt. Deactivated accounts cannot sign in.
- **Roles:** `CUSTOMER`, `STAFF`, `CASHIER`, `BARISTA`, `INVENTORY_STAFF`, `ADMIN`, `SYSTEM_ADMIN`.
  - `/api/staff/**` â†’ staff, cashier, barista, inventory staff, admin, system admin (method-level
    `@PreAuthorize` narrows payment verification, alerts, and stock transactions to the right jobs)
  - `/api/admin/**` â†’ admin, system admin
  - `/api/sysadmin/**` â†’ system admin only
- **Cart & totals:** only product IDs, quantities, size IDs, add-on IDs, and a promo code are sent; unit
  prices, discounts, and totals come from MySQL.
- **Availability:** a product is orderable only when active, not manually disabled, and all recipe
  ingredients have enough stock.
- **Sizes, sugar & add-ons:** the server validates that the size belongs to the product and that add-ons are
  active, then adds their adjustments to the unit price. Sugar levels (`0%`, `25%`, `50%`, `75%`, `100%`) are
  accepted for drinks only. Add-ons are accepted for coffee-bar drinks; sodas, rice meals, and snacks cannot
  use add-ons, and food cannot use sugar levels.
- **Promotions:** the server checks code, active window, usage limit, and minimum spend, then calculates the
  discount itself. Promo usage is recorded with the order.
- **Payments:** GCash reference unique; submitted amount must equal the total; proof images limited to 5 MB;
  cash recorded by staff must be at least the total; rejection reason required; refunds tracked with staff
  notes.
- **Orders:** cannot complete before payment; only `PENDING`/`ACCEPTED` cancellations restore stock and
  release promo usage.
- **Inventory:** transactional locking, sorted row locks, no negative stock, automatic alerts with dedupe,
  and supplier tracking on items and deliveries.
- **Deletion:** products, categories, and inventory items are soft-deactivated so history and reports stay
  intact. Deleting a recipe removes automatic ingredient tracking for that product.

---

## 11. Database tables

`roles`, `users`, `categories`, `products`, `product_sizes`, `add_ons`, `promotions`, `suppliers`,
`inventory_items`, `recipes`, `recipe_ingredients`, `orders`, `order_items`, `payments`,
`payment_verifications`, `stock_alerts`, `inventory_transactions`, `notifications`, `activity_logs`, and
`system_settings`.

Seed data includes 8 demo accounts, 6 menu categories, 36 products, 96 product sizes, 6 add-ons,
3 promotions, 6 suppliers, 41 ingredients, 36 recipes, and shop settings. Orders, payments, and
notifications are created only when you use the app, so reports are always based on real activity.

---

## 12. API overview

| Area | Endpoint examples |
|------|-------------------|
| Auth | `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/change-password` |
| Public menu | `GET /api/menu`, `GET /api/menu/{id}`, `GET /api/categories`, `GET /api/public/settings`, `GET /api/public/promotions`, `GET /api/public/add-ons`, `GET /api/public/promotions/validate?code=&subtotal=` |
| Orders | `POST /api/orders`, `GET /api/orders/my-orders`, `GET /api/orders/{id}`, `PUT /api/orders/{id}/cancel` |
| Payments | `POST /api/payments/gcash/submit`, `POST /api/payments/cash`, `GET /api/payments/my-payments`, `POST /api/payments/{id}/proof`, `GET /api/payments/{id}/proof` |
| Notifications | `GET /api/notifications`, `GET /api/notifications/unread-count`, `PUT /api/notifications/{id}/read`, `PUT /api/notifications/read-all` |
| Realtime | `WS /ws/notifications?token=<jwt>` |
| Staff | `/api/staff/dashboard`, `/api/staff/orders/**`, `/api/staff/payments/**` (verify/reject/refund), `/api/staff/inventory/**` |
| Admin | `/api/admin/dashboard`, `/api/admin/products`, `/api/admin/products/{id}/sizes`, `/api/admin/sizes/{id}`, `/api/admin/add-ons`, `/api/admin/promotions`, `/api/admin/suppliers`, `/api/admin/categories`, `/api/admin/recipes`, `/api/admin/inventory`, `/api/admin/customers`, `/api/admin/staff`, `/api/admin/reports/**`, `/api/admin/reports/sales/export?format=pdf|csv`, `/api/admin/settings` |
| System admin | `/api/sysadmin/health`, `/api/sysadmin/users`, `/api/sysadmin/activity-logs`, `/api/sysadmin/system-logs`, `/api/sysadmin/backup` |

Errors return JSON with `status`, `message`, and optional field details. HTTP status codes are meaningful
(`400` validation, `401` unauthenticated, `403` forbidden, `404` missing, `409` conflict).

---

## 13. Building the deliverable ZIP

From the project root in PowerShell:

```powershell
Compress-Archive -Path backend,frontend,database,uploads,README.md,.gitignore -DestinationPath DapitCoffee.zip -Force
```

Exclude generated folders to keep the archive small:

```powershell
# If you already built, remove or exclude node_modules, target, and dist before zipping.
Remove-Item -Recurse -Force frontend\node_modules, backend\target, frontend\dist -ErrorAction SilentlyContinue
```

---

## 14. Troubleshooting

| Symptom | Fix |
|---------|-----|
| `Access denied for user 'root'@'localhost'` | Set `DAPIT_DB_PASSWORD` to your real MySQL password, or reset the root password. |
| `Communications link failure` | MySQL is not running, or the port/host is wrong. Start the service or XAMPP MySQL. |
| `Port 8080 already in use` | Stop the other process, or run with `$env:DAPIT_PORT="8081"` and update the Vite proxy target. |
| Frontend calls fail with 404 | Backend is not running, or it is on a different port. Check `frontend/vite.config.js`. |
| Page shows "Please sign in to continue" | Token expired or missing. Sign in again. |
| CORS error in the browser | Add the frontend origin to `DAPIT_CORS_ORIGINS`, or use the dev proxy. |
| RabbitMQ connection warnings but app works | Expected fallback. Set `DAPIT_RABBIT_ENABLED=false` to silence the warnings. |
| `npm` blocked by execution policy | Use `npm.cmd run dev` / `npm.cmd install`. |
| Recipe update fails on Windows | Fixed in the current source; rebuild the backend jar after pulling. |
| Stock never deducts | The product has no active recipe. Add one under **Admin â†’ Recipes**. |
| GCash proof upload fails | Make sure `uploads/payment-proofs` exists and is writable, and the file is 5 MB or smaller. |
| WebSocket notifications do not appear | Confirm the backend is reachable, the JWT is still valid, and no proxy blocks `/ws/notifications`. |
| Reports PDF is empty | Sales reports include paid + completed orders only; place and verify a test order first. |

---

## 15. PowerShell smoke test

Run this after the backend is up to confirm the API, authentication, menu, and promo engine work.
Change `$base` if you started the backend on another port.

```powershell
$base = "http://localhost:8080"

# Health
Invoke-RestMethod "$base/actuator/health"

# Menu + server-side promo quote
$menu = Invoke-RestMethod "$base/api/menu"
"menu items: $($menu.Count)"
$quote = Invoke-RestMethod "$base/api/public/promotions/validate?code=DAPIT10&subtotal=380"
$quote | ConvertTo-Json -Compress      # {"code":"DAPIT10",...,"total":342.00}

# Sign in and keep the JWT for authenticated calls
$login = Invoke-RestMethod -Method Post "$base/api/auth/login" -ContentType "application/json" `
  -Body '{"email":"customer@example.com","password":"Customer@123"}'
$headers = @{ Authorization = "Bearer $($login.token)" }
Invoke-RestMethod "$base/api/auth/me" -Headers $headers
Invoke-RestMethod "$base/api/notifications/unread-count" -Headers $headers

# Staff-only endpoint with a staff token
$staff = Invoke-RestMethod -Method Post "$base/api/auth/login" -ContentType "application/json" `
  -Body '{"email":"staff@dapitcoffee.com","password":"Staff@123"}'
Invoke-RestMethod "$base/api/staff/dashboard" -Headers @{ Authorization = "Bearer $($staff.token)" }
```

Expected results: health `UP`, 36 menu items, a `DAPIT10` discount of `38.00` (total `342.00`), the
customer profile returned, an unread notification count (`0` for a freshly seeded customer), and the
staff dashboard payload. Place real orders through the UI to populate sales reports.

---

## 16. Security notes

- Change `DAPIT_JWT_SECRET` before deploying anywhere real.
- Use a dedicated MySQL user with a strong password instead of `root`.
- Serve the frontend over HTTPS and restrict `DAPIT_CORS_ORIGINS`.
- Back up `dapit_coffee_shop` regularly (see the system console backup page for commands).
- The seeded accounts are for local demonstration only; deactivate or change their passwords for
  production use.

---

## 17. License / course use

Built as a complete capstone-style system for Dapit Coffee. All code, schema, and seed data are included
in this repository for demonstration and educational use.

---

## 18. Image credits

The product photos in `frontend/public/products/` and the menu board image (`menu-poster.png`)
are crops of the shop's own printed menu board. The home category card photos in
`frontend/public/categories/` are freely licensed photos from Wikimedia Commons:

| File | Source | Author | License |
| --- | --- | --- | --- |
| `hot-coffee.jpg` | [Cup of coffee with latte art 2016](https://commons.wikimedia.org/wiki/File:Cup_of_coffee_with_latte_art_2016.jpg) | Abdulrohmatt | CC BY-SA 4.0 |
| `iced-coffee.jpg` | [Iced Coffee in Glass - Sunshine Coffee](https://commons.wikimedia.org/wiki/File:Iced_Coffee_in_Glass_-_Sunshine_Coffee_-_Laramie_Cafe_(53838344552).jpg) | Tony Webster | CC BY 2.0 |
| `non-coffee.jpg` | [Matcha latte in tall glass](https://commons.wikimedia.org/wiki/File:Matcha_latte_in_tall_glass.jpg) | Derjochenmeyer | CC BY-SA 4.0 |
| `rice-meals.jpg` | [Sisig with rice on a plate](https://commons.wikimedia.org/wiki/File:Sisig_with_rice_on_a_plate.jpg) | Aerous | CC BY-SA 4.0 |
| `snacks.jpg` | [Basket of French Fries](https://commons.wikimedia.org/wiki/File:Basket_of_French_Fries.JPG) | Ceeseven | CC BY-SA 4.0 |

Each photo was center-cropped to 4:3 and resized to 1200x900 for the category cards.

---

## 19. Deploy to Render

`render.yaml` defines three resources:

- `dapit-mysql` — MySQL 8 private service with a persistent disk. Render generates
  `MYSQL_PASSWORD` and `MYSQL_ROOT_PASSWORD`; nothing secret is committed. **This is a paid
  private service plus disk** (Render does not offer managed MySQL).
- `dapit-coffee-backend` — Spring Boot API built from `backend/Dockerfile` (JDK 21). It reads the
  generated MySQL credentials from the private service and receives the frontend URL via CORS.
- `dapit-coffee-frontend` — Vite static site. Its `VITE_API_ORIGIN` is injected from the backend
  service URL, so production API and WebSocket calls go to the deployed backend automatically.

`DAPIT_JWT_SECRET` is generated by Render. RabbitMQ and mail are disabled in the blueprint; the app
falls back to local processing. On an empty database, `DataSeeder` seeds roles, users, categories,
inventory and products automatically.

To deploy: push this repository to GitHub, then in Render choose **New → Blueprint** and select the
repository. Render creates all three resources from `render.yaml`. After the first deploy, visit
the frontend URL, then check `<backend-url>/actuator/health` (it should return `UP`).
