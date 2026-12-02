# NutriCart AI — Terminal Start Commands & Login Credentials

## 1. Prerequisites Check (MongoDB)
Make sure MongoDB is running locally on `127.0.0.1:27017` (database: `nutricart_ai`).
If the Windows MongoDB service is not running, start it or run `mongod`:
```powershell
# Check if MongoDB is listening on port 27017
Test-NetConnection 127.0.0.1 -Port 27017
```

---

## 2. Terminal 1 — Seed Database & Start Backend (`/server`)
Open a terminal in `d:\gemini\server`:

```powershell
cd d:\gemini\server

# 1. Install dependencies (only needed once)
npm install

# 2. Seed MongoDB (36 products, 2 users, 4 historical orders, 10 pantry items)
npm run seed

# 3. Start the Express + MongoDB backend server (http://localhost:5000)
npm start
# Or for auto-reload while editing:
# npm run dev
```

**Verify Backend is Running:**
- Open in browser or PowerShell: `http://localhost:5000/api/health`
- Expected JSON: `{"status":"ok","mode":"mongodb","database":"connected",...}`

**Optional — Run Backend API Smoke Tests (27 checks):**
*(Run in another terminal while backend is running on port 5000)*
```powershell
cd d:\gemini\server
npm run test:api
```

---

## 3. Terminal 2 — Start Frontend (`/client`)
Open a second terminal in `d:\gemini\client`:

```powershell
cd d:\gemini\client

# 1. Install dependencies (only needed once)
npm install

# 2. Start the Vite React dev server (http://localhost:5173)
npm run dev
```

**Production Build Check:**
```powershell
cd d:\gemini\client
npm run build
```

---

## 4. Application URLs
- **Frontend App:** `http://localhost:5173`
- **Login Page:** `http://localhost:5173/login`
- **AI Meal-to-Cart Builder:** `http://localhost:5173/ai-planner`
- **Predictive Pantry:** `http://localhost:5173/pantry`
- **My Orders:** `http://localhost:5173/orders`
- **Admin Dashboard:** `http://localhost:5173/admin`
- **Backend API Base:** `http://localhost:5000/api`

---

## 5. Pre-Seeded User Login IDs & Passwords

| Account Role | Name | Email (Login ID) | Password | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Shopper** | Demo Shopper | `demo@nutricart.app` | `Demo@123` | Pre-seeded with 4 historical Delivered orders & 10 Pantry items across Critical, Running Low, and Well Stocked tiers. |
| **Admin** | Demo Store Admin | `admin@nutricart.app` | `Admin@123` | Full access to `/admin` Inventory CRUD, Low-Stock Alerts, AI Demand Chart, and Order Status updates. |

> **Tip:** You can also log in with **1 click** using the **Demo Shopper** / **Demo Admin** buttons in the top navbar or on `http://localhost:5173/login`, or toggle anytime via **"Switch to Admin View"** in the navbar.
