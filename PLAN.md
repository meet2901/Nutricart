# NutriCart AI — What We Are Building (Simple Summary)

Here is a simple point-by-point breakdown of what we are going to build for **NutriCart AI**:

## 1. Project Setup
- Create a clean two-folder workspace: `/server` (Node.js + Express + MongoDB) and `/client` (React + Vite + Tailwind CSS).
- Add `.env.example` files in both folders so the app runs cleanly with or without a `GEMINI_API_KEY`.

## 2. Database & Sample Data (MongoDB)
- **4 Models:** `User` (shopper/admin + dietary goals), `Product` (prices in ₹, stock, protein/macro info), `PantryItem` (burn rate & run-out date), and `Order` (items, macros, delivery slot, status).
- **Seed Script (`npm run seed`):**
  - Adds **36 realistic grocery products** across 6 categories (Dairy & Alternatives, Grains & Oats, Plant Protein, Fresh Produce, Pantry Staples, Supplements & Seeds).
  - Creates **2 demo accounts**: Demo Shopper (`demo@nutricart.app`) and Demo Admin (`admin@nutricart.app`).
  - Pre-loads **4 past orders** (32, 21, 11, and 3 days ago) and matching pantry items so the shopper immediately sees **Critical (0–2 days)**, **Running Low (3–5 days)**, and **Well Stocked (6+ days)** items.

## 3. Backend APIs (`/server`)
- **Auth (`/api/auth`):** Standard register/login with JWT HTTP-only cookies plus **1-click Demo Login** for Shopper and Admin.
- **Catalog (`/api/products`):** Search, category filter, dietary tags, max price, and in-stock filter.
- **AI Meal-to-Cart (`/api/ai/meal-to-cart`):**
  - Pre-filters in-stock items matching dietary rules.
  - Calls Google Gemini (`gemini-2.5-flash`) via `@google/genai` with structured JSON output and XML prompt-injection protection.
  - Double-checks stock, exact cost, and budget on the backend (trims items if over budget).
  - Includes a deterministic **protein-per-rupee knapsack fallback** if the API key is missing or times out (>12s).
- **Predictive Pantry (`/api/pantry`):**
  - Calculates smoothed daily burn rates from order history.
  - Supports **Snooze 4 days** and **Finished Early** actions, plus a daily midnight `node-cron` recalculation job.
- **Atomic Checkout (`/api/orders`):** Decrements stock safely with rollback on failure, creates the order, and updates pantry depletion timers.
- **Admin (`/api/admin`):** Full product CRUD, order status progression, low-stock alerts, and top AI-recommended product analytics.

## 4. Frontend UI (`/client`)
- **Top Navbar & Cart Drawer:** Navigation links, red critical-pantry badge, 1-click **"Switch to Admin View"** toggle, and a slide-over Cart & Checkout drawer (with `₹499` free-delivery progress bar and macro summary).
- **One-Click Demo Banner & Login Page:** Instant buttons to launch Demo Shopper or Demo Admin.
- **Storefront (`/`):** Hero banner, category pills, dietary filters, debounced search, product cards with protein/calorie badges, and `+ Add` steppers.
- **AI Meal-to-Cart Builder (`/ai-planner`):** Goal input, preset chips, days slider, budget input, progressive loading states, budget meter, Recharts macro chart, editable item list, day-by-day meal plan, and **"Add Entire Plan to Cart"**.
- **Predictive Pantry (`/pantry`):** KPI summary, **"Restock All Critical Items"** button, and 3 color-coded sections with depletion progress bars and reorder insights.
- **Admin Dashboard (`/admin`):** Recharts bar chart of top AI-selected products, low-stock alerts table, product add/edit modal, and order status updater.

## 5. Verification & Docs
- Install packages, run the seed script, start backend and frontend servers, and test every flow in the browser.
- Write a complete `README.md` at the project root.
