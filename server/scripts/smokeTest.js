import assert from 'node:assert/strict';

const BASE_URL = process.env.API_URL || 'http://localhost:5000/api';

const results = [];

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, options);
  const text = await res.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { res, status: res.status, headers: res.headers, body };
}

function record(group, endpoint, expected, actual, note = '') {
  results.push({ group, endpoint, expected, actual, note });
}

function extractTokenCookie(headers) {
  const setCookie = headers.get('set-cookie') || '';
  const match = setCookie.match(/token=([^;]+)/);
  return match ? `token=${match[1]}` : '';
}

async function runSmokeTests() {
  console.log(`Running NutriCart AI API smoke tests against ${BASE_URL}...\n`);

  // ==========================================
  // Group 1: Health & Server Status
  // ==========================================
  {
    const { status, body } = await request('/health');
    assert.equal(status, 200, `GET /health failed: ${JSON.stringify(body)}`);
    assert.equal(body.status, 'ok');
    assert.equal(body.database, 'connected');
    record('1. Health', 'GET /api/health', '200', `${status}`, `database=${body.database}`);
  }

  // ==========================================
  // Group 2: Authentication & Session Flow
  // ==========================================
  let shopperToken = '';
  let shopperCookie = '';
  let adminToken = '';

  {
    const rShopper = await request('/auth/demo-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'shopper' }),
    });
    assert.equal(rShopper.status, 200, `Shopper demo-login failed: ${JSON.stringify(rShopper.body)}`);
    assert.equal(rShopper.body.user.role, 'shopper');
    assert.ok(rShopper.body.token);
    shopperToken = rShopper.body.token;
    shopperCookie = extractTokenCookie(rShopper.headers);
    assert.ok(shopperCookie.startsWith('token='), 'Expected Set-Cookie token header');
    record('2. Auth', 'POST /api/auth/demo-login (shopper)', '200', `${rShopper.status}`, 'Token + Set-Cookie');

    const rAdmin = await request('/auth/demo-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'admin' }),
    });
    assert.equal(rAdmin.status, 200);
    assert.equal(rAdmin.body.user.role, 'admin');
    assert.ok(rAdmin.body.token);
    adminToken = rAdmin.body.token;
    record('2. Auth', 'POST /api/auth/demo-login (admin)', '200', `${rAdmin.status}`, 'Admin token issued');

    const regEmail = `smoke_${Date.now()}@nutricart.app`;
    const regPass = 'SmokePass@123';
    const rReg = await request('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Smoke Test User',
        email: regEmail,
        password: regPass,
        dietaryPreferences: ['vegetarian'],
      }),
    });
    assert.ok(rReg.status === 201 || rReg.status === 200, `Register failed: ${rReg.status}`);
    assert.equal(rReg.body.user.passwordHash, undefined, 'passwordHash must never be returned');
    record('2. Auth', 'POST /api/auth/register', '201', `${rReg.status}`, 'Shopper created without hash leak');

    const rBadLogin = await request('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'demo@nutricart.app', password: 'WrongPassword!' }),
    });
    assert.equal(rBadLogin.status, 401);
    record('2. Auth', 'POST /api/auth/login (invalid)', '401', `${rBadLogin.status}`, 'Rejected invalid password');

    const rRegLogin = await request('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: regEmail, password: regPass }),
    });
    assert.equal(rRegLogin.status, 200);
    assert.equal(rRegLogin.body.user.email, regEmail);
    record('2. Auth', 'POST /api/auth/login (registered)', '200', `${rRegLogin.status}`, 'Registered shopper signed in');

    const rMeBearer = await request('/auth/me', {
      headers: { Authorization: `Bearer ${shopperToken}` },
    });
    assert.equal(rMeBearer.status, 200);
    assert.equal(rMeBearer.body.user.email, 'demo@nutricart.app');

    const rMeCookie = await request('/auth/me', {
      headers: { Cookie: shopperCookie },
    });
    assert.equal(rMeCookie.status, 200);
    assert.equal(rMeCookie.body.user.email, 'demo@nutricart.app');
    record('2. Auth', 'GET /api/auth/me (Bearer & Cookie)', '200', `${rMeBearer.status} / ${rMeCookie.status}`, 'Both auth modes verified');

    const rMeUnauth = await request('/auth/me');
    assert.equal(rMeUnauth.status, 401);
    record('2. Auth', 'GET /api/auth/me (unauth)', '401', `${rMeUnauth.status}`, 'Blocked missing token');

    const rLogout = await request('/auth/logout', { method: 'POST' });
    assert.equal(rLogout.status, 200);
    record('2. Auth', 'POST /api/auth/logout', '200', `${rLogout.status}`, 'Cookie cleared');
  }

  // ==========================================
  // Group 3: Catalog & Multi-Filter Search
  // ==========================================
  let catalogMap = new Map();
  let firstProdId = '';
  let secondProdId = '';
  {
    const rAll = await request('/products');
    assert.equal(rAll.status, 200);
    assert.equal(rAll.body.count, 36);
    assert.equal(rAll.body.products.length, 36);
    catalogMap = new Map(rAll.body.products.map((p) => [p._id, p]));
    firstProdId = rAll.body.products[0]._id;
    secondProdId = rAll.body.products[1]._id;
    record('3. Catalog', 'GET /api/products', '200', `${rAll.status}`, '36 seeded products');

    const rOats = await request('/products?search=oats');
    assert.equal(rOats.status, 200);
    assert.ok(rOats.body.count >= 1);
    for (const p of rOats.body.products) {
      const hay = `${p.name} ${p.description} ${p.category} ${(p.dietaryTags || []).join(' ')}`.toLowerCase();
      assert.ok(hay.includes('oats'), `${p.name} should match search=oats`);
    }
    record('3. Catalog', 'GET /api/products?search=oats', '200', `${rOats.status}`, `${rOats.body.count} matches`);

    const rTags = await request('/products?tags=vegetarian,high-protein&maxPrice=300');
    assert.equal(rTags.status, 200);
    assert.ok(rTags.body.count >= 1);
    for (const p of rTags.body.products) {
      assert.ok(p.price <= 300, `${p.name} exceeds ₹300`);
      assert.ok(
        p.dietaryTags.includes('vegetarian') && p.dietaryTags.includes('high-protein'),
        `${p.name} missing required tags`
      );
    }
    record('3. Catalog', 'GET /api/products (tags & maxPrice)', '200', `${rTags.status}`, `${rTags.body.count} filtered items <= ₹300`);

    const rValid = await request(`/products/${firstProdId}`);
    assert.equal(rValid.status, 200);
    assert.equal(rValid.body._id, firstProdId);

    const rMissing = await request('/products/invalid_id_999');
    assert.equal(rMissing.status, 404);
    record('3. Catalog', 'GET /api/products/:id (valid / invalid)', '200 / 404', `${rValid.status} / ${rMissing.status}`, 'Single lookup & 404 check');
  }

  // ==========================================
  // Group 4: Predictive Pantry & Burn-Rate Engine
  // ==========================================
  {
    const rUnauth = await request('/pantry');
    assert.equal(rUnauth.status, 401);
    record('4. Pantry', 'GET /api/pantry (unauth)', '401', `${rUnauth.status}`, 'Protected endpoint enforced');

    const rPantry = await request('/pantry', {
      headers: { Cookie: shopperCookie },
    });
    assert.equal(rPantry.status, 200);
    assert.ok(rPantry.body.items.length >= 6);
    for (let i = 0; i < rPantry.body.items.length; i += 1) {
      const item = rPantry.body.items[i];
      assert.ok(['critical', 'low', 'good'].includes(item.statusTier));
      if (i > 0) {
        assert.ok(
          item.estimatedDaysRemaining >= rPantry.body.items[i - 1].estimatedDaysRemaining,
          'Pantry items must be sorted ascending by estimatedDaysRemaining'
        );
      }
    }
    assert.equal(typeof rPantry.body.criticalCount, 'number');
    assert.equal(typeof rPantry.body.lowCount, 'number');
    record('4. Pantry', 'GET /api/pantry', '200', `${rPantry.status}`, `${rPantry.body.items.length} sorted items`);

    const critItem = rPantry.body.items.find((i) => i.statusTier === 'critical');
    assert.ok(critItem, 'Expected critical item for snooze test');
    const rSnooze = await request(`/pantry/${critItem._id}/snooze`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${shopperToken}` },
    });
    assert.equal(rSnooze.status, 200);
    assert.ok(
      Math.abs(rSnooze.body.estimatedDaysRemaining - (critItem.estimatedDaysRemaining + 4)) <= 1,
      `Expected +4d snooze from ${critItem.estimatedDaysRemaining}, got ${rSnooze.body.estimatedDaysRemaining}`
    );
    record('4. Pantry', 'PATCH /api/pantry/:id/snooze', '200', `${rSnooze.status}`, `${critItem.estimatedDaysRemaining}d -> ${rSnooze.body.estimatedDaysRemaining}d`);

    const goodItem = rPantry.body.items.find((i) => i.statusTier === 'good');
    assert.ok(goodItem, 'Expected good item for depleted test');
    const rDeplete = await request(`/pantry/${goodItem._id}/depleted`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${shopperToken}` },
    });
    assert.equal(rDeplete.status, 200);
    assert.equal(rDeplete.body.statusTier, 'critical');
    assert.equal(rDeplete.body.estimatedDaysRemaining, 0);
    record('4. Pantry', 'PATCH /api/pantry/:id/depleted', '200', `${rDeplete.status}`, `Moved ${goodItem.product.name} to critical (0d)`);
  }

  // ==========================================
  // Group 5: Atomic Order Checkout & Rollback
  // ==========================================
  let createdOrderId = '';
  {
    const p1Before = (await request(`/products/${firstProdId}`)).body;
    const p2Before = (await request(`/products/${secondProdId}`)).body;

    const rOrder = await request('/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${shopperToken}`,
      },
      body: JSON.stringify({
        items: [{ productId: firstProdId, qty: 2 }],
        deliverySlot: 'Express 30 mins',
        orderSource: 'pantry_restock',
      }),
    });
    assert.equal(rOrder.status, 201, `Order creation failed: ${JSON.stringify(rOrder.body)}`);
    createdOrderId = rOrder.body.order._id;
    const p1After = (await request(`/products/${firstProdId}`)).body;
    assert.equal(p1After.stock, p1Before.stock - 2);

    const pantryAfterOrder = (
      await request('/pantry', { headers: { Authorization: `Bearer ${shopperToken}` } })
    ).body;
    const updatedPaneerPantry = pantryAfterOrder.items.find((i) => i.productId === firstProdId);
    assert.ok(updatedPaneerPantry);
    assert.equal(updatedPaneerPantry.lastQuantityBought, 2);
    assert.equal(updatedPaneerPantry.statusTier, 'good');
    record('5. Orders', 'POST /api/orders (valid)', '201', `${rOrder.status}`, 'Stock -2 & pantry updated');

    const rFailOrder = await request('/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${shopperToken}`,
      },
      body: JSON.stringify({
        items: [
          { productId: firstProdId, qty: 1 },
          { productId: secondProdId, qty: 99999 },
        ],
        deliverySlot: 'Express 30 mins',
      }),
    });
    assert.equal(rFailOrder.status, 400);
    const p1Verify = (await request(`/products/${firstProdId}`)).body;
    const p2Verify = (await request(`/products/${secondProdId}`)).body;
    assert.equal(p1Verify.stock, p1After.stock, 'Atomic rollback failed for prod_01');
    assert.equal(p2Verify.stock, p2Before.stock, 'Atomic rollback failed for prod_02');
    record('5. Orders', 'POST /api/orders (qty=99999 rollback)', '400', `${rFailOrder.status}`, 'Zero stock corruption');

    const rMyOrders = await request('/orders/my', {
      headers: { Authorization: `Bearer ${shopperToken}` },
    });
    assert.equal(rMyOrders.status, 200);
    assert.equal(rMyOrders.body.orders[0]._id, createdOrderId);
    record('5. Orders', 'GET /api/orders/my', '200', `${rMyOrders.status}`, 'Newest order listed first');
  }

  // ==========================================
  // Group 6 & 8: AI Meal-to-Cart & Rate Limiter Headers
  // ==========================================
  {
    const rAi = await request('/ai/meal-to-cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        goalText: 'High-protein vegetarian groceries for 4 days under 1200',
        days: 4,
        maxBudget: 1200,
        exclusions: ['egg-free'],
      }),
    });
    assert.equal(rAi.status, 200, `AI planner failed: ${JSON.stringify(rAi.body)}`);
    assert.ok(rAi.body.estimatedTotalCost <= 1200);
    assert.equal(rAi.body.dailyMealOutline.length, 4);
    assert.ok(rAi.body.selectedItems.length > 0);
    for (const item of rAi.body.selectedItems) {
      const p = catalogMap.get(item.productId);
      assert.ok(p, `Unknown productId ${item.productId}`);
      assert.ok(p.stock > 0);
      assert.ok(p.dietaryTags.includes('egg-free'));
    }
    record('6. AI Planner', 'POST /api/ai/meal-to-cart', '200', `${rAi.status}`, `₹${rAi.body.estimatedTotalCost} <= ₹1200, 4d`);

    const rateLimitHeader =
      rAi.headers.get('ratelimit-limit') || rAi.headers.get('x-ratelimit-limit');
    assert.ok(rateLimitHeader, 'Expected express-rate-limit RateLimit-Limit header');
    record('8. Rate Limit', 'POST /api/ai/meal-to-cart headers', 'RateLimit-Limit', `${rateLimitHeader}`, 'Limiter active');
  }

  // ==========================================
  // Group 7: RBAC & Admin Operations
  // ==========================================
  {
    const rForbidden = await request('/admin/analytics', {
      headers: { Authorization: `Bearer ${shopperToken}` },
    });
    assert.equal(rForbidden.status, 403);
    record('7. Admin/RBAC', 'GET /api/admin/analytics (shopper)', '403', `${rForbidden.status}`, 'RBAC blocked shopper');

    const rAnalytics = await request('/admin/analytics', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(rAnalytics.status, 200);
    assert.equal(rAnalytics.body.topAiProducts.length, 5);
    assert.ok(Array.isArray(rAnalytics.body.lowStockProducts));
    record('7. Admin/RBAC', 'GET /api/admin/analytics (admin)', '200', `${rAnalytics.status}`, 'Top 5 AI + low-stock returned');

    const rCreate = await request('/admin/products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'Smoke Test Chia',
        category: 'Supplements & Seeds',
        price: 199,
        unit: '200 g',
        stock: 15,
        nutritionPerUnit: { proteinGrams: 35, calories: 950, carbsGrams: 80, fatsGrams: 60 },
      }),
    });
    assert.equal(rCreate.status, 201);
    const createdProdId = rCreate.body.product._id;

    const rUpdate = await request(`/admin/products/${createdProdId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ price: 179, stock: 22 }),
    });
    assert.equal(rUpdate.status, 200);
    assert.equal(rUpdate.body.product.price, 179);

    const rDelete = await request(`/admin/products/${createdProdId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(rDelete.status, 200);
    record('7. Admin/RBAC', 'POST/PUT/DELETE /api/admin/products', '201/200/200', `${rCreate.status}/${rUpdate.status}/${rDelete.status}`, 'Full SKU CRUD verified');

    const rAdminOrders = await request('/admin/orders', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(rAdminOrders.status, 200);
    assert.ok(rAdminOrders.body.orders.length >= 4);

    const rPatchStatus = await request(`/admin/orders/${createdOrderId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'Packing' }),
    });
    assert.equal(rPatchStatus.status, 200);
    assert.equal(rPatchStatus.body.order.status, 'Packing');
    record('7. Admin/RBAC', 'GET /admin/orders & PATCH status', '200 / 200', `${rAdminOrders.status} / ${rPatchStatus.status}`, 'Order status -> Packing');

    const rInvalidPrice = await request('/admin/products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ name: 'Bad SKU', category: 'Pantry Staples', price: 'not-a-number' }),
    });
    assert.equal(rInvalidPrice.status, 400);

    const rMalformedJson = await request('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"email": bad-json',
    });
    assert.equal(rMalformedJson.status, 400);
    record('9. Guardrails', 'Invalid NaN price & malformed JSON', '400 / 400', `${rInvalidPrice.status} / ${rMalformedJson.status}`, 'Clean 400s without 500 crashes');
  }

  console.table(results);
  console.log(`\nALL ${results.length} SMOKE CHECKS PASSED WITH 0 FAILURES.`);
}

runSmokeTests().catch((err) => {
  console.error('\nSMOKE TEST FAILED:', err);
  process.exit(1);
});
