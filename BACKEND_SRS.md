# NutriCart AI — Backend SRS & Real Database / AI Migration Guide

## 1. Backend File Structure (`/server`)

```text
server/
├── .env                          # Local runtime secrets (PORT, JWT_SECRET, GEMINI_API_KEY, CLIENT_URL)
├── .env.example                  # Template for environment variables
├── package.json                  # ESM config ("type": "module"), deps, and "test:api" script
├── server.js                     # Express entry point: middleware, route mounts, cron init, error handler
├── middleware/
│   ├── authMiddleware.js         # protect (JWT cookie/Bearer verification) & requireAdmin (role === 'admin')
│   └── errorMiddleware.js        # notFound (404) & centralized errorHandler (JSON formatting)
├── repositories/
│   └── memoryStore.js            # Pre-seeded in-memory store + 18 async DB-like repository methods
├── utils/
│   └── pantryCalculator.js       # Weighted burn-rate smoothing, statusTier, enrichPantryItem
├── jobs/
│   └── pantryCron.js             # Daily midnight node-cron job (0 0 * * *) for pantry refresh logs
├── controllers/
│   ├── authController.js         # register, login, demoLogin, getMe, logout
│   ├── productController.js      # listProducts (search/filter), getProductById
│   ├── pantryController.js       # getPantry, snoozePantryItem, markPantryDepleted
│   ├── orderController.js        # placeOrder (atomic checkout + pantry update), getMyOrders
│   ├── adminController.js        # product CRUD, adminGetOrders, status updates, analytics
│   └── aiController.js           # generateMealToCart (Gemini 2.5 Flash + budget guardrail + knapsack fallback)
├── routes/
│   ├── authRoutes.js             # /api/auth
│   ├── productRoutes.js          # /api/products
│   ├── pantryRoutes.js           # /api/pantry
│   ├── orderRoutes.js            # /api/orders
│   ├── adminRoutes.js            # /api/admin
│   └── aiRoutes.js               # /api/ai (with express-rate-limit: 10 req / 15 min)
└── scripts/
    └── smokeTest.js              # Automated Node fetch suite covering 27 API & edge-case checks
```

---

## 2. Request & Data Flow Architecture

```text
Client / Fetch Request
   │
   ▼
[server.js Global Middleware]
   ├── cors({ origin: CLIENT_URL, credentials: true })
   ├── express.json()               (parses JSON; invalid JSON -> 400 in errorHandler)
   └── cookieParser()               (parses HTTP-only JWT cookie)
   │
   ▼
[Route & Security Layer]
   ├── Public Routes:      /api/health, /api/auth/(register|login|demo-login|logout), /api/products
   ├── Rate-Limited Route: /api/ai/meal-to-cart  -> express-rate-limit (10 req / 15 min)
   ├── Protected Routes:   /api/auth/me, /api/pantry/*, /api/orders/* -> protect()
   └── Admin Routes:       /api/admin/* -> protect() -> requireAdmin()
   │
   ▼
[Controller & Business Logic Layer]
   ├── Validates request payloads & numeric constraints
   ├── Uses utils/pantryCalculator.js (burn-rate & tier math) or @google/genai + knapsack fallback
   └── Never touches raw arrays or DB drivers directly
   │
   ▼
[Repository Abstraction Layer: repositories/memoryStore.js]
   └── 18 async functions (User, Product, Pantry, Order) — drop-in replaceable by MongoDB/Mongoose
   │
   ▼
[Response / Centralized Error Middleware]
   └── Returns JSON response or formats errors via notFound / errorHandler (no server crashes)
```

**Background Cron Flow (`jobs/pantryCron.js`):**
- Started once on boot in `server.js` via `startPantryCron()`.
- Runs daily at midnight (`0 0 * * *`) to compute critical pantry counts across tracked items without blocking server startup.

---

## 3. Authentication, Session & RBAC Flow

1. **Password Security (`bcryptjs`):**
   - Registration hashes passwords with `bcrypt.hash(password, 10)` and stores only `passwordHash`.
   - Login verifies with `bcrypt.compare(password, user.passwordHash)`.
   - `sanitizeUser()` in `middleware/authMiddleware.js` strips `passwordHash` before returning any user JSON or attaching `req.user`.
2. **Dual Token Delivery (`JWT` Cookie + Bearer Header):**
   - `issueAuthResponse()` in `controllers/authController.js` signs `{ userId: user._id, role: user.role }` with `JWT_SECRET` (`7d` expiry).
   - Sets an HTTP-only cookie (`token`, `httpOnly: true`, `sameSite: 'lax'`, `secure` in production, 7-day maxAge) **and** returns `{ user, token }` in JSON.
   - `protect` in `middleware/authMiddleware.js` checks `req.cookies?.token` first, then falls back to `Authorization: Bearer <token>`.
   - Missing/invalid token → HTTP `401`.
3. **Role-Based Access Control (`requireAdmin`):**
   - Checks `req.user?.role === 'admin'`.
   - Non-admin shoppers hitting `/api/admin/*` receive HTTP `403 Forbidden`.
4. **Demo Auth Flow (`POST /api/auth/demo-login`):**
   - Accepts `{ role: "shopper" | "admin" }`, looks up `'demo@nutricart.app'` or `'admin@nutricart.app'`, and issues a real signed JWT cookie + token with zero password friction.

---

## 4. Data Structures (Current In-Memory Models in `repositories/memoryStore.js`)

### 4.1 `User`
- `_id`: String (`'user_demo_shopper'`, `'user_demo_admin'`, or `'user_...'`)
- `name`: String
- `email`: String (lowercase, unique)
- `passwordHash`: String (bcrypt hash; `'Demo@123'` for demo shopper, `'Admin@123'` for demo admin)
- `role`: `'shopper'` | `'admin'`
- `dietaryPreferences`: `[String]` (e.g., `['vegetarian', 'egg-free']`)
- `defaultDailyProteinTarget`: Number (default `90`)
- `createdAt`: Date

### 4.2 `Product` (36 Pre-Seeded Items: `'prod_01'` – `'prod_36'`)
- `_id`: String
- `name`, `description`: String
- `category`: `'Dairy & Alternatives'` | `'Grains & Oats'` | `'Plant Protein'` | `'Fresh Produce'` | `'Pantry Staples'` | `'Supplements & Seeds'`
- `price`: Number (INR `₹`)
- `unit`: String (e.g., `'200 g'`, `'1 kg'`, `'1 L'`)
- `stock`: Number (`>= 0`)
- `imageUrl`: String
- `dietaryTags`: `[String]` (`'vegetarian'`, `'vegan'`, `'egg-free'`, `'gluten-free'`, `'high-protein'`)
- `nutritionPerUnit`: `{ proteinGrams, calories, carbsGrams, fatsGrams }`
- `defaultShelfLifeDays`: Number
- `avgDailyConsumptionUnits`: Number
- `aiSelectionCount`: Number

### 4.3 `PantryItem` (10 Pre-Seeded Items: `'pan_01'` – `'pan_10'`)
- `_id`: String
- `userId`: String (ref `'User'`)
- `productId`: String (ref `'Product'`)
- `lastPurchasedDate`: Date
- `lastQuantityBought`: Number
- `purchaseHistory`: `[{ date: Date, qty: Number }]`
- `calculatedDailyBurnRate`: Number (smoothed via `0.7 * observedRate + 0.3 * previousRate`)
- `predictedRunOutDate`: Date
- `isSnoozedUntil`: Date | `null`
- **Computed on read by `utils/pantryCalculator.js`:**
  - `estimatedDaysRemaining`: Number (`>= 0`)
  - `statusTier`: `'critical'` (`0–2d`), `'low'` (`3–5d`), `'good'` (`6+d`)
  - `avgReorderDays`: Number

### 4.4 `Order` (4 Historical Delivered Orders: `'ord_1001'` – `'ord_1004'` at 32, 21, 11, 3 days ago)
- `_id`: String
- `userId`: String
- `items`: `[{ productId, name, qty, priceAtPurchase, proteinAtPurchase }]`
- `totalAmount`: Number (`₹`)
- `totalProteinGrams`: Number (`g`)
- `orderSource`: `'ai_meal_planner'` | `'pantry_restock'` | `'manual'`
- `deliverySlot`: `'Express 30 mins'` | `'Morning 7-9 AM'` | `'Evening 6-8 PM'`
- `status`: `'Order Placed'` | `'Packing'` | `'Out for Delivery'` | `'Delivered'`
- `createdAt`: Date

---

## 5. Complete API Endpoints Reference (Including Demo Endpoints)

### Health
| Method & Path | Auth | Request | Response (`200`) |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | Public | — | `{ status: "ok", mode: "memory", timestamp }` |

### Authentication (`/api/auth`)
| Method & Path | Auth | Request Body | Response / Status |
| :--- | :--- | :--- | :--- |
| `POST /api/auth/register` | Public | `{ name, email, password, dietaryPreferences?, defaultDailyProteinTarget? }` | `201`: `{ user, token }` + `Set-Cookie` (`409` if email exists) |
| `POST /api/auth/login` | Public | `{ email, password }` | `200`: `{ user, token }` + `Set-Cookie` (`401` if invalid) |
| `POST /api/auth/demo-login` *(Demo)* | Public | `{ role: "shopper" \| "admin" }` | `200`: `{ user, token }` + `Set-Cookie` |
| `GET /api/auth/me` | `protect` | — | `200`: `{ user }` (`401` if unauthenticated) |
| `POST /api/auth/logout` | Public | — | `200`: `{ message: "Logged out" }` (clears cookie) |

### Catalog (`/api/products`)
| Method & Path | Auth | Query / Params | Response |
| :--- | :--- | :--- | :--- |
| `GET /api/products` | Public | `?search=&category=&tags=a,b&maxPrice=&inStockOnly=true` | `200`: `{ count, products }` |
| `GET /api/products/:id` | Public | `:id` (e.g., `prod_01`) | `200`: product object (`404` if missing) |

### Predictive Pantry (`/api/pantry`)
| Method & Path | Auth | Params | Response |
| :--- | :--- | :--- | :--- |
| `GET /api/pantry` | `protect` | — | `200`: `{ items, criticalCount, lowCount, estimatedCriticalRestockCost }` sorted asc |
| `PATCH /api/pantry/:id/snooze` | `protect` | `:id` (pantry item ID) | `200`: enriched item pushed `+4` days (`403`/`404` checks) |
| `PATCH /api/pantry/:id/depleted` | `protect` | `:id` (pantry item ID) | `200`: enriched item set to `0` days / `'critical'` + burn rate `+20%` |

### Orders (`/api/orders`)
| Method & Path | Auth | Request Body | Response |
| :--- | :--- | :--- | :--- |
| `POST /api/orders` | `protect` | `{ items: [{ productId, qty }], deliverySlot, orderSource }` | `201`: `{ order }` + atomic stock decrement + pantry upsert (`400` if low stock) |
| `GET /api/orders/my` | `protect` | — | `200`: `{ count, orders }` sorted newest first |

### AI Meal-to-Cart (`/api/ai`)
| Method & Path | Auth / Limit | Request Body | Response |
| :--- | :--- | :--- | :--- |
| `POST /api/ai/meal-to-cart` | Rate-limit: `10 / 15m` | `{ goalText, days, maxBudget, exclusions }` | `200`: `{ planSummary, estimatedDailyProtein, estimatedTotalCost, selectedItems, dailyMealOutline, usedFallback }` |

### Admin Operations (`/api/admin`)
| Method & Path | Auth | Request | Response |
| :--- | :--- | :--- | :--- |
| `POST /api/admin/products` | `protect + requireAdmin` | Product payload | `201`: `{ product }` (`400` on invalid/negative numbers) |
| `PUT /api/admin/products/:id` | `protect + requireAdmin` | Partial product updates | `200`: `{ product }` (`404` if missing) |
| `DELETE /api/admin/products/:id` | `protect + requireAdmin` | `:id` | `200`: `{ message: "Product deleted", deletedId }` |
| `GET /api/admin/orders` | `protect + requireAdmin` | — | `200`: `{ count, orders }` (includes `customer: { _id, name, email }`) |
| `PATCH /api/admin/orders/:id/status` | `protect + requireAdmin` | `{ status }` | `200`: `{ order }` (`Order Placed` / `Packing` / `Out for Delivery` / `Delivered`) |
| `GET /api/admin/analytics` | `protect + requireAdmin` | — | `200`: `{ totalSkus, lowStockProducts, totalOrders, totalRevenue, totalProteinDeliveredGrams, topAiProducts }` |

---

## 6. Where Demo / In-Memory Data Lives & How to Replace It (Easiest Way)

### Where Dummy / Demo Logic Currently Exists
1. **`server/repositories/memoryStore.js` (All Data):** Holds the in-memory `users`, `products`, `orders`, and `pantryItems` arrays plus all 18 query functions.
2. **`server/controllers/authController.js` (`demoLogin`):** Provides the 1-click recruiter demo login endpoint (`POST /api/auth/demo-login`).
3. **`server/controllers/aiController.js` (`runDeterministicKnapsack`):** Runs automatically when `GEMINI_API_KEY` in `server/.env` is blank.
4. **`server/jobs/pantryCron.js` (line 8):** Currently checks `findPantryByUserId('user_demo_shopper')` for the midnight log check.

---

### Easiest Step-by-Step Replacement Guide (Portion 3 → Production)

Because all 8 consumer files (`authMiddleware.js`, `authController.js`, `productController.js`, `pantryController.js`, `orderController.js`, `adminController.js`, `aiController.js`, `pantryCron.js`) **only call the 18 async functions from `repositories/`**, you do **not** have to rewrite your routes or controllers.

#### A. Replace In-Memory Arrays with Real MongoDB (`mongoose`)
1. **Install Mongoose & Configure URI:**
   - Run `npm install mongoose` inside `/server`.
   - Add `MONGO_URI=mongodb://127.0.0.1:27017/nutricart` to `server/.env` and `server/.env.example`.
2. **Create `server/config/db.js` & Call in `server.js`:**
   - Connect via `await mongoose.connect(process.env.MONGO_URI)` before `app.listen()`.
   - Update `GET /api/health` in `server.js` from `mode: 'memory'` to `mode: 'mongodb'`.
3. **Create 4 Mongoose Models in `server/models/`:**
   - `User.js`, `Product.js` (add text index on `name`), `PantryItem.js`, and `Order.js` matching the exact schemas in Section 4.
4. **Create `server/repositories/mongoStore.js` Exporting the Exact Same 18 Functions:**
   - Keep identical signatures and return plain JS objects (`.lean()`) so existing controllers work without changes:
     - **Users:** `findUserByEmail`, `findUserById`, `createUser` → `User.findOne({ email }).lean()`, `User.findById(id).lean()`, `User.create(...)`.
     - **Products:** `findProducts`, `findProductById`, `createProduct`, `updateProduct`, `deleteProduct`, `incrementAiSelection` → Mongoose `Product.find(query).lean()`, `findByIdAndUpdate`, `updateMany({ _id: { $in: ids } }, { $inc: { aiSelectionCount: 1 } })`.
     - **Atomic Stock (`decrementStockAtomic`):** Loop items with `Product.findOneAndUpdate({ _id: item.productId, stock: { $gte: qty } }, { $inc: { stock: -qty } })`. If any fails, roll back previously decremented items with `{ $inc: { stock: +qty } }` and throw `Insufficient stock`!
     - **Pantry:** `findPantryByUserId`, `findPantryItemById`, `upsertPantryFromOrder` (using `calculateUpdatedBurnRate` from `utils/pantryCalculator.js`), `updatePantryItem`.
     - **Orders:** `createOrder`, `findOrdersByUserId`, `findAllOrders`, `updateOrderStatus`.
5. **Create `server/seed/seed.js` (`npm run seed`):**
   - Move the initial 36 products, 2 demo users, 4 historical orders, and 10 pantry items from `memoryStore.js` into an idempotent seed script that populates MongoDB once.
6. **Swap the Repository Import in One Clean Way:**
   - Either create `server/repositories/index.js` (`export * from './mongoStore.js'`) and point the 8 importing files to `'../repositories/index.js'`, **or** directly change `'../repositories/memoryStore.js'` → `'../repositories/mongoStore.js'` in those 8 files:
     - `server/middleware/authMiddleware.js`
     - `server/controllers/authController.js`
     - `server/controllers/productController.js`
     - `server/controllers/pantryController.js`
     - `server/controllers/orderController.js`
     - `server/controllers/adminController.js`
     - `server/controllers/aiController.js`
     - `server/jobs/pantryCron.js`
7. **Re-Verify with Zero Guesswork:**
   - Run `npm run seed` and then `npm run test:api` (`server/scripts/smokeTest.js`) — update `prod_01` / `prod_02` ID lookups in `smokeTest.js` from hardcoded `'prod_01'` to the first two IDs from `GET /api/products` so all 27 assertions pass against MongoDB ObjectIds too!

#### B. Enable Real Gemini AI (`@google/genai`)
- Paste your Google AI Studio key into `server/.env`:
  ```env
  GEMINI_API_KEY=your_real_gemini_api_key_here
  ```
- **Zero code changes required:** `aiController.js` automatically switches from `usedFallback: true` to live `gemini-2.5-flash` structured JSON output, while keeping the 12s timeout, XML injection guard, and backend price/stock/budget guardrail active.

#### C. Optional Production Hardening (Removing Demo Accounts)
- If deploying for real customers instead of a recruiter showcase:
  - Remove or guard `router.post('/demo-login', ...)` in `server/routes/authRoutes.js`.
  - Update `server/jobs/pantryCron.js` to iterate all active users instead of `'user_demo_shopper'`.
  - Connect `/client/src/services/apiService.js` to the Express server using the 4-step guide in `FRONTEND_SRS.md`.
