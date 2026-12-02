# NutriCart AI — Smart Hyperlocal Grocery & Meal-to-Cart Platform

A full-stack MERN + AI hyperlocal grocery e-commerce web application featuring an **LLM-Powered "Meal-to-Cart" Planner** (`@google/genai` + deterministic knapsack fallback) and a **Predictive Pantry Replenishment Engine** with burn-rate smoothing.

---

## Key Features
- **AI "Meal-to-Cart" Planner (`/ai-planner`):**
  - Pre-filters live in-stock MongoDB products matching dietary guardrails (`egg-free`, `vegan`, `gluten-free`).
  - Uses Google Gemini (`gemini-2.5-flash`) structured JSON output with `<user_goal>` XML delimiter prompt-injection defense and a 12-second `AbortController` timeout.
  - Automatically falls back to a deterministic protein-per-rupee knapsack selector if `GEMINI_API_KEY` is blank or unavailable.
  - Verifies prices, stock limits, and `maxBudget` strictly on the backend (trims lowest protein-per-rupee items if over budget).
- **Predictive Pantry Engine (`/pantry`):**
  - Computes weighted burn rates (`0.7 * observedRate + 0.3 * previousRate`) from order history.
  - Categorizes household staples into **Critical (0–2d)**, **Running Low (3–5d)**, and **Well Stocked (6+d)** with 1-click **Restock All Critical**, **Snooze 4d**, and **Finished Early** actions, plus a daily midnight `node-cron` task.
- **Atomic Checkout & Order Tracking (`/orders`):**
  - Performs conditional MongoDB inventory decrements (`stock >= qty`) with full rollback on any insufficient-stock item, then upserts pantry predictions.
- **Admin Inventory & AI Demand Insights (`/admin`):**
  - Role-guarded operations dashboard with Recharts Top 5 AI-Recommended Products bar chart, Low-Stock (`<10`) alerts, full product CRUD, and order fulfillment status progression.
- **One-Click Recruiter Demo Mode (`/login` & Navbar):**
  - Instant **Demo Shopper** (pre-seeded with 4 historical orders & 10 pantry items across all 3 tiers) and **Demo Store Admin** toggles.

---

## Architecture & Project Structure

```text
├── client/                     # React 18 + Vite 7 + Tailwind CSS + Recharts SPA
│   ├── vercel.json             # SPA fallback rewrite rules for Vercel
│   ├── .env.example            # VITE_API_URL template
│   └── src/
│       ├── context/            # AuthContext & CartContext (localStorage cart)
│       ├── components/         # Navbar, ProductCard, CartDrawer
│       ├── pages/              # StorefrontPage, AiPlannerPage, PantryPage, OrdersPage, LoginPage, AdminPage
│       └── services/           # Axios client + API methods + 25s cold-start timeout
└── server/                     # Node.js + Express + Mongoose + @google/genai
    ├── .env.example            # PORT, MONGO_URI, JWT_SECRET, GEMINI_API_KEY, CLIENT_URL, NODE_ENV
    ├── config/db.js            # MongoDB connection setup
    ├── models/                 # User, Product, PantryItem, Order Mongoose schemas
    ├── middleware/             # JWT auth (cookie + Bearer), admin RBAC, JSON error handler
    ├── controllers/            # auth, product, pantry, order, admin, ai controllers
    ├── routes/                 # /api/auth, /api/products, /api/pantry, /api/orders, /api/admin, /api/ai
    ├── jobs/pantryCron.js      # Midnight node-cron pantry refresh
    ├── seed/seed.js            # Idempotent MongoDB seeder (36 SKUs, 2 users, 4 orders, 10 pantry items)
    └── scripts/smokeTest.js    # 27-check end-to-end API smoke test suite
```

---

## Quick Local Setup

### 1. Environment Setup
- Copy `server/.env.example` to `server/.env` and set `MONGO_URI` and `JWT_SECRET` (optional `GEMINI_API_KEY`).
- Copy `client/.env.example` to `client/.env` (`VITE_API_URL=http://localhost:5000/api`).

### 2. Backend (`/server`)
```bash
cd server
npm install
npm run seed      # Seeds 36 products, 2 demo accounts, 4 historical orders, 10 pantry items
npm start         # Runs Express on http://localhost:5000
npm run test:api  # Runs 27 live API smoke tests (while server is running)
```

### 3. Frontend (`/client`)
```bash
cd client
npm install
npm run dev       # Runs Vite dev server on http://localhost:5173
npm run build     # Production build to client/dist/
```

---

## Pre-Seeded Demo Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| **Shopper** | `demo@nutricart.app` | `Demo@123` |
| **Admin** | `admin@nutricart.app` | `Admin@123` |

---

## API Overview
| Prefix | Key Endpoints | Auth |
| :--- | :--- | :--- |
| `/api/health` | `GET /` | Public |
| `/api/auth` | `POST /register`, `POST /login`, `POST /demo-login`, `GET /me`, `POST /logout` | Public / JWT |
| `/api/products` | `GET /` (search, category, tags, maxPrice, inStockOnly), `GET /:id` | Public |
| `/api/ai` | `POST /meal-to-cart` (rate-limited: 10 req / 15m) | Public |
| `/api/pantry` | `GET /`, `PATCH /:id/snooze`, `PATCH /:id/depleted` | JWT |
| `/api/orders` | `POST /` (atomic checkout + rollback), `GET /my` | JWT |
| `/api/admin` | `POST/PUT/DELETE /products`, `GET /orders`, `PATCH /orders/:id/status`, `GET /analytics` | JWT + Admin |
