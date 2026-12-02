import axios from 'axios';

const TOKEN_KEY = 'nutricart_token';

const rawUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');
const baseURL = rawUrl.endsWith('/api') ? rawUrl : `${rawUrl}/api`;

const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 25000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'Request failed';
    const err = new Error(message);
    err.status = error.response?.status;
    return Promise.reject(err);
  }
);

// ==========================================
// 1. Auth
// ==========================================

export async function demoLogin(role = 'shopper') {
  const data = await api.post('/auth/demo-login', { role });
  if (data?.token) {
    localStorage.setItem(TOKEN_KEY, data.token);
  }
  return data.user;
}

export async function login(email, password) {
  const data = await api.post('/auth/login', { email, password });
  if (data?.token) {
    localStorage.setItem(TOKEN_KEY, data.token);
  }
  return data.user;
}

export async function register(formData) {
  const data = await api.post('/auth/register', formData);
  if (data?.token) {
    localStorage.setItem(TOKEN_KEY, data.token);
  }
  return data.user;
}

export async function getCurrentUser() {
  if (!localStorage.getItem(TOKEN_KEY)) {
    return null;
  }
  try {
    const data = await api.get('/auth/me');
    return data?.user ?? null;
  } catch (err) {
    if (err.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      return null;
    }
    throw err;
  }
}

export async function logout() {
  try {
    return await api.post('/auth/logout');
  } finally {
    localStorage.removeItem(TOKEN_KEY);
  }
}

// ==========================================
// 2. Catalog
// ==========================================

export async function getProducts({
  search = '',
  category = '',
  tags = [],
  maxPrice = null,
  inStockOnly = false,
} = {}) {
  const params = {};
  if (search) params.search = search;
  if (category && category !== 'All') params.category = category;
  if (Array.isArray(tags) && tags.length > 0) params.tags = tags.join(',');
  if (maxPrice !== null && maxPrice !== '') params.maxPrice = maxPrice;
  if (inStockOnly) params.inStockOnly = 'true';

  return api.get('/products', { params });
}

export async function getProductById(id) {
  return api.get(`/products/${id}`);
}

// ==========================================
// 3. AI Meal-to-Cart
// ==========================================

export async function generateMealPlan(payload) {
  return api.post('/ai/meal-to-cart', payload);
}

// ==========================================
// 4. Predictive Pantry
// ==========================================

export async function getPantryItems() {
  return api.get('/pantry');
}

export async function snoozePantryItem(id) {
  return api.patch(`/pantry/${id}/snooze`);
}

export async function markPantryDepleted(id) {
  return api.patch(`/pantry/${id}/depleted`);
}

// ==========================================
// 5. Orders & Admin
// ==========================================

export async function placeOrder(payload) {
  return api.post('/orders', payload);
}

export async function getMyOrders() {
  return api.get('/orders/my');
}

export async function getAdminAnalytics() {
  return api.get('/admin/analytics');
}

export async function saveAdminProduct(productData) {
  if (productData?._id) {
    return api.put(`/admin/products/${productData._id}`, productData);
  }
  return api.post('/admin/products', productData);
}

export async function deleteAdminProduct(id) {
  return api.delete(`/admin/products/${id}`);
}

export async function getAllOrders() {
  return api.get('/admin/orders');
}

export async function updateOrderStatus(id, status) {
  return api.patch(`/admin/orders/${id}/status`, { status });
}
