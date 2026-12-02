# NutriCart AI — Frontend SRS & Real-Backend Migration Guide

## Part 1 — Complete Frontend SRS

### 1. Architecture & Tech Stack
- **Framework & Build:** React 18 + Vite 7 (`client/package.json`, `client/vite.config.js` with `manualChunks` for `react`, `recharts`, and `icons`).
- **Styling:** Tailwind CSS 3 (`client/tailwind.config.js`, `client/src/index.css`) using an `emerald` and `slate` design system.
- **Libraries:** `react-router-dom` (client-side routing), `lucide-react` (icons), `recharts` (macro donut & AI demand bar charts), `axios` (installed for real API migration).
- **Entry & Providers:** `client/src/main.jsx` wraps `<App />` inside `<AuthProvider>` and `<CartProvider>`. `client/src/App.jsx` mounts `<Navbar />`, `<CartDrawer />`, and 6 routes.

---

### 2. Global State Providers (`client/src/context/`)

#### `AuthContext.jsx` (`client/src/context/AuthContext.jsx`)
- **State:** `user`, `loading`, `isAdmin` (`user?.role === 'admin'`).
- **Hydration:** Calls `apiService.getCurrentUser()` on mount.
- **Methods:**
  - `demoLogin(role)`: Instant login for `'shopper'` or `'admin'`.
  - `login(email, password)`: Standard email/password login.
  - `register(formData)`: Registers a new shopper with dietary preferences.
  - `logout()`: Clears active session.
  - `switchRole()`: 1-click toggle between `shopper` and `admin` demo accounts.

#### `CartContext.jsx` (`client/src/context/CartContext.jsx`)
- **State:** `cartItems` (persisted in `localStorage` under `nutricart_cart`), `isDrawerOpen`.
- **Derived Values:** `totalItemsCount`, `totalAmount` (`₹`), `totalProteinGrams` (`g`).
- **Methods:** `openDrawer()`, `closeDrawer()`, `addItem(product, qty)`, `addMultipleItems(itemsArray)` (deduplicates and caps at `stock`), `updateQty(productId, newQty)`, `removeItem(productId)`, `clearCart()`.

---

### 3. Shared UI Components (`client/src/components/`)

#### `Navbar.jsx` (`client/src/components/Navbar.jsx`)
- Sticky header with **NutriCart AI** brand logo and active-styled links:
  - **Storefront** (`/`)
  - **AI Meal-to-Cart** (`/ai-planner`)
  - **Predictive Pantry** (`/pantry`) with live red badge showing count of `'critical'` pantry items
  - **My Orders** (`/orders`)
- 1-click **"Switch to Admin View"** / **"Switch to Shopper View"** pill button calling `switchRole()` and navigating to `/admin` or `/`.
- Cart trigger button showing item count, `₹{totalAmount}`, and `{totalProteinGrams}g protein` (`openDrawer()`).
- Top quick-launch demo bar (**Demo Shopper**, **Demo Admin**, **Login**) when signed out, plus responsive mobile menu.
- Listens for `nutricart:pantry-updated` and `nutricart:data-updated` window events to keep the critical badge synced.

#### `ProductCard.jsx` (`client/src/components/ProductCard.jsx`)
- Displays product image (with `Leaf` fallback on load error), category pill, unit weight, price (`₹`), and stock badge (`In Stock`, amber `Only X left` when `< 10`, or `Out of Stock`).
- Highlighted Nutrition Pill: `{proteinGrams}g Protein • {calories} kcal` + dietary tag badges (`Vegan`, `Egg-Free`, `High-Protein`, `Gluten-Free`).
- Interactive `+ Add` button that transforms into a `- qty +` stepper synced with `CartContext`.

#### `CartDrawer.jsx` (`client/src/components/CartDrawer.jsx`)
- Slide-over right drawer with backdrop and `Escape` key closing.
- `₹499` Free Express Delivery progress bar (`₹30` delivery fee below `₹499`).
- Cart item list with thumbnails, `+/-` steppers, trash removal, item subtotal `₹`, and protein `g`.
- Delivery slot selector (`Express 30 mins`, `Morning 7–9 AM`, `Evening 6–8 PM`).
- **"Place Instant Order"** triggers `apiService.placeOrder()`, clears cart, shows order confirmation receipt with links to `/orders` and `/pantry`, and dispatches `nutricart:data-updated`.

---

### 4. Pages & Routes (`client/src/pages/`)

| Route | Component File | Functional Requirements |
| :--- | :--- | :--- |
| `/` | `client/src/pages/StorefrontPage.jsx` | Hero banner CTA to `/ai-planner`, 300ms debounced search bar, max-price dropdown, scrollable category pills (6 categories + `All`), dietary toggles (`Vegetarian`, `Vegan`, `Egg-Free`, `High-Protein`), skeleton loaders, 1–4 col grid, and empty-state reset button. |
| `/ai-planner` | `client/src/pages/AiPlannerPage.jsx` | Goal prompt textarea, 3 quick-fill preset chips, `1–7` day slider, max budget (`₹`) input, dietary exclusion pills, 3-step progressive loading states, live Budget Meter, `Recharts` macro Donut chart (Protein/Carbs/Fats), editable checklist with checkboxes & steppers, Day 1–N meal outline, and **"Add Entire Plan to Cart"** CTA (`orderSource: 'ai_meal_planner'`). |
| `/pantry` | `client/src/pages/PantryPage.jsx` | 3 KPI summary cards (Critical `0–2d`, Running Low `3–5d`, Estimated Critical Restock Cost), **"Restock All Critical Items"** button, 3 color-coded sections, depletion progress bars, reorder cycle insight label, and `+ Add`, `Finished` (`markPantryDepleted`), and `Snooze 4d` (`snoozePantryItem`) actions. |
| `/orders` | `client/src/pages/OrdersPage.jsx` | Order cards displaying Order ID, date, status badge, source badge (`AI Meal Planner`, `Pantry Restock`, `Manual`), itemized cost & protein breakdown, and **"Reorder All"** button. |
| `/login` | `client/src/pages/LoginPage.jsx` | One-click **"Launch Demo Shopper (Pre-Seeded Pantry)"** & **"Launch Demo Store Admin"** buttons, plus tabbed **Sign In** and **Create Account** forms with dietary preference checkboxes. |
| `/admin` | `client/src/pages/AdminPage.jsx` | Admin role guard (with 1-click **"Switch to Demo Admin"**), 4 KPI cards, amber Low-Stock (`<10`) banner with `+20 units` quick restock, `Recharts` Top 5 AI-Recommended Products `BarChart`, searchable SKU table + Add/Edit modal + Delete, and Orders fulfillment status dropdown (`Order Placed` → `Packing` → `Out for Delivery` → `Delivered`). |

---

## Part 2 — Where Dummy Data Is Used (Exact File Paths)

Because all UI pages and contexts communicate **only** through `apiService.js`, dummy data is isolated cleanly:

1. **Primary Dummy Dataset — `client/src/data/mockDatabase.js`**
   - `MOCK_USERS`: Pre-seeded `shopper` (`u1`, `demo@nutricart.app`) and `admin` (`u2`, `admin@nutricart.app`).
   - `MOCK_PRODUCTS`: 36 hardcoded grocery SKUs (`p1`–`p36`) across 6 categories with INR prices, stock, Unsplash URLs, nutrition macros, and `aiSelectionCount`.
   - `INITIAL_ORDERS`: 4 historical `Delivered` orders (`ord-1001`–`ord-1004`) dated 32, 21, 11, and 3 days ago.
   - `INITIAL_PANTRY`: 10 pre-seeded pantry items (`pan-1`–`pan-10`) spanning Critical (`0–2d`), Running Low (`3–5d`), and Well Stocked (`6+d`).

2. **Simulated Backend & `localStorage` Layer — `client/src/services/apiService.js`**
   - Persists fake DB tables in `localStorage` (`nutricart_products`, `nutricart_users`, `nutricart_session`, `nutricart_orders`, `nutricart_pantry`) and simulates latency with `delay(250)`.
   - Hardcodes demo credentials (`'demo123'`, `'admin123'`) inside `ensureSeeded()`.
   - Simulates AI planning (`generateMealPlan`) in the browser using a greedy protein-per-rupee knapsack instead of calling a backend LLM endpoint.
   - Falls back to `activeUserId = currentUser?.id || 'u1'` in `getPantryItems()`, `placeOrder()`, and `getMyOrders()`.

3. **Minor UI Fallbacks in Pages & Context**
   - `client/src/pages/LoginPage.jsx` (lines 32–33): Pre-fills `signInEmail` (`'demo@nutricart.app'`) and `signInPassword` (`'demo123'`).
   - `client/src/pages/AdminPage.jsx` (line 661): Maps `order.userId === 'u1' ? 'Demo Shopper' : order.userId` instead of reading `order.userId?.name`.
   - `client/src/pages/OrdersPage.jsx` (lines 90–99): Uses a fallback object (`unit: '1 unit'`, `stock: 10`) if a reordered product ID is absent from `productMap`.
   - `client/src/context/CartContext.jsx`: Stores `cartItems` in `localStorage` (`nutricart_cart`) — can remain as client-side cart persistence while prices/stock are verified by `POST /api/orders`.

---

## Part 3 — How & Where to Replace Dummy Data (Easy 4-Step Migration)

You **do not need to rewrite any UI pages or Context providers**. Only update `client/src/services/apiService.js` and 2 minor UI lines:

### Step 1 — Configure `axios` in `client/src/services/apiService.js`
Create `client/.env` with:
```env
VITE_API_URL=http://localhost:5000/api
```
Replace the `localStorage` helpers at the top of `client/src/services/apiService.js` with:
```js
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true, // sends HTTP-only JWT cookies
});

// Normalize MongoDB _id -> id so existing UI components keep working unchanged
const withId = (doc) => (doc && doc._id && !doc.id ? { ...doc, id: doc._id } : doc);
```

### Step 2 — Swap Each Function Body in `client/src/services/apiService.js`

| Function in `apiService.js` | Real Backend Endpoint Replacement |
| :--- | :--- |
| `demoLogin(role)` | `api.post('/auth/demo-login', { role })` |
| `login(email, password)` | `api.post('/auth/login', { email, password })` |
| `register(data)` | `api.post('/auth/register', data)` |
| `getCurrentUser()` | `api.get('/auth/me')` (catch `401` → return `null`) |
| `logout()` | `api.post('/auth/logout')` |
| `getProducts(filters)` | `api.get('/products', { params: { ...filters, tags: filters.tags?.join(',') } })` (map `withId`) |
| `generateMealPlan(body)` | `api.post('/ai/meal-to-cart', body)` (map `withId` on `selectedItems[i].product`) |
| `getPantryItems()` | `api.get('/pantry')` (map `withId` on each item and `item.productId` → `product`) |
| `snoozePantryItem(id)` | `api.patch(\`/pantry/${id}/snooze\`)` |
| `markPantryDepleted(id)` | `api.patch(\`/pantry/${id}/depleted\`)` |
| `placeOrder(body)` | `api.post('/orders', body)` |
| `getMyOrders()` | `api.get('/orders/my')` (map `withId`) |
| `getAdminAnalytics()` | `api.get('/admin/analytics')` |
| `saveAdminProduct(data)` | `data.id ? api.put(\`/admin/products/${data.id}\`, data) : api.post('/admin/products', data)` |
| `deleteAdminProduct(id)` | `api.delete(\`/admin/products/${id}\`)` |
| `getAllOrders()` | `api.get('/admin/orders')` (map `withId`) |
| `updateOrderStatus(id, status)` | `api.patch(\`/admin/orders/${id}/status\`, { status })` |

### Step 3 — Update 2 Minor UI Lines
1. **`client/src/pages/AdminPage.jsx` (line 661):** Change `{order.userId === 'u1' ? 'Demo Shopper' : order.userId}` to `{order.userId?.name || order.userId}` (once `GET /api/admin/orders` populates `userId`).
2. **`client/src/pages/LoginPage.jsx` (lines 32–33):** Optionally clear the pre-filled `signInEmail` / `signInPassword` defaults for production.

### Step 4 — Clean Up Dummy Files & Storage
- Delete `client/src/data/mockDatabase.js` after removing its import from `client/src/services/apiService.js`.
- Clear `nutricart_products`, `nutricart_users`, `nutricart_session`, `nutricart_orders`, and `nutricart_pantry` from browser `localStorage` so no stale mock data remains.
