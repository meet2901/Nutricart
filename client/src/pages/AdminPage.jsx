import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Package,
  AlertTriangle,
  ClipboardList,
  Dumbbell,
  Plus,
  Pencil,
  Trash2,
  Search,
  X,
  BarChart3,
  Check,
  Leaf,
  Store,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  getAdminAnalytics,
  getProducts,
  saveAdminProduct,
  deleteAdminProduct,
  getAllOrders,
  updateOrderStatus,
} from '../services/apiService.js';
import { useAuth } from '../context/AuthContext.jsx';

const CATEGORIES = [
  'Dairy & Alternatives',
  'Grains & Oats',
  'Plant Protein',
  'Fresh Produce',
  'Pantry Staples',
  'Supplements & Seeds',
];

const DIETARY_TAGS = ['vegetarian', 'vegan', 'egg-free', 'gluten-free', 'high-protein'];
const ORDER_STATUSES = ['Order Placed', 'Packing', 'Out for Delivery', 'Delivered'];

const SOURCE_LABELS = {
  ai_meal_planner: 'AI Meal Planner',
  pantry_restock: 'Pantry Restock',
  manual: 'Manual',
};

const EMPTY_FORM = {
  _id: '',
  name: '',
  description: '',
  category: CATEGORIES[0],
  price: '',
  unit: '500 g',
  stock: 20,
  imageUrl: '',
  proteinGrams: 20,
  calories: 250,
  dietaryTags: ['vegetarian', 'egg-free'],
};

function ProductFormModal({ initialData, onClose, onSave }) {
  const [form, setForm] = useState(() =>
    initialData
      ? {
          _id: initialData._id || '',
          name: initialData.name || '',
          description: initialData.description || '',
          category: initialData.category || CATEGORIES[0],
          price: initialData.price ?? '',
          unit: initialData.unit || '500 g',
          stock: initialData.stock ?? 0,
          imageUrl: initialData.imageUrl || '',
          proteinGrams: initialData.nutritionPerUnit?.proteinGrams ?? 0,
          calories: initialData.nutritionPerUnit?.calories ?? 0,
          dietaryTags: initialData.dietaryTags || ['vegetarian', 'egg-free'],
        }
      : EMPTY_FORM
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [onClose]);

  const toggleTag = (tag) => {
    setForm((prev) => ({
      ...prev,
      dietaryTags: prev.dietaryTags.includes(tag)
        ? prev.dietaryTags.filter((t) => t !== tag)
        : [...prev.dietaryTags, tag],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        _id: form._id || undefined,
        name: form.name.trim(),
        description:
          form.description.trim() || `${form.name.trim()} (${form.unit}) — hyperlocal fresh staple.`,
        category: form.category,
        price: Number(form.price) || 0,
        unit: form.unit.trim() || '1 pack',
        stock: Math.max(0, Number(form.stock) || 0),
        imageUrl: form.imageUrl.trim(),
        dietaryTags: form.dietaryTags,
        nutritionPerUnit: {
          proteinGrams: Number(form.proteinGrams) || 0,
          calories: Number(form.calories) || 0,
          carbsGrams: initialData?.nutritionPerUnit?.carbsGrams ?? 20,
          fatsGrams: initialData?.nutritionPerUnit?.fatsGrams ?? 5,
        },
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" />
      <div className="relative z-10 w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            {form._id ? 'Edit Product' : 'Add New Product'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Product Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Organic Moong Sprouts"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Unit Size</label>
              <input
                type="text"
                required
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                placeholder="e.g., 500 g"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Price (₹)</label>
              <input
                type="number"
                required
                min={1}
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Stock</label>
              <input
                type="number"
                required
                min={0}
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Protein (g)</label>
              <input
                type="number"
                required
                min={0}
                value={form.proteinGrams}
                onChange={(e) => setForm({ ...form, proteinGrams: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Calories</label>
              <input
                type="number"
                required
                min={0}
                value={form.calories}
                onChange={(e) => setForm({ ...form, calories: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Dietary Tags</label>
            <div className="flex flex-wrap gap-1.5">
              {DIETARY_TAGS.map((tag) => {
                const active = form.dietaryTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {active && <Check className="h-3 w-3" />}
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : form._id ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminPage() {
  const { isAdmin, loading: authLoading, demoLogin } = useAuth();

  const [analytics, setAnalytics] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [modalProduct, setModalProduct] = useState(null); // null | {} | product
  const [switchingAdmin, setSwitchingAdmin] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [stats, productsRes, ordersRes] = await Promise.all([
        getAdminAnalytics(),
        getProducts(),
        getAllOrders(),
      ]);
      setAnalytics(stats);
      setProducts(productsRes?.products || []);
      setOrders(ordersRes?.orders || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      loadDashboard();
    }
  }, [isAdmin, loadDashboard]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, search]);

  const chartData = useMemo(() => {
    return (analytics?.topAiProducts || []).map((p) => ({
      name: p.name.length > 18 ? `${p.name.slice(0, 16)}…` : p.name,
      fullName: p.name,
      selections: p.aiSelectionCount || 0,
    }));
  }, [analytics]);

  const handleSwitchToAdmin = async () => {
    setSwitchingAdmin(true);
    try {
      await demoLogin('admin');
    } finally {
      setSwitchingAdmin(false);
    }
  };

  const handleSaveProduct = async (productData) => {
    await saveAdminProduct(productData);
    await loadDashboard();
  };

  const handleDeleteProduct = async (id) => {
    await deleteAdminProduct(id);
    await loadDashboard();
  };

  const handleQuickRestock = async (product) => {
    await saveAdminProduct({ ...product, stock: (product.stock || 0) + 20 });
    await loadDashboard();
  };

  const handleStatusChange = async (orderId, nextStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o._id === orderId ? { ...o, status: nextStatus } : o))
    );
    await updateOrderStatus(orderId, nextStatus);
  };

  if (!authLoading && !isAdmin) {
    return (
      <main className="max-w-xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm">
          <div className="h-14 w-14 rounded-2xl bg-slate-900 text-emerald-400 flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Store Admin Access Required</h1>
          <p className="text-sm text-slate-600 mt-2">
            Switch to the pre-seeded Demo Store Admin account in one click to manage inventory, low-stock alerts, and AI demand insights.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              disabled={switchingAdmin}
              onClick={handleSwitchToAdmin}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors disabled:opacity-60"
            >
              {switchingAdmin ? 'Switching...' : 'Switch to Demo Admin'}
            </button>
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold transition-colors"
            >
              <Store className="h-4 w-4" />
              Back to Storefront
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
            <ShieldCheck className="h-3.5 w-3.5" />
            Operations &amp; AI Demand Console
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
            Store Inventory &amp; AI Insights
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setModalProduct({})}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add New Product
        </button>
      </div>

      {/* Top Operations KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Total Catalog SKUs</span>
            <Package className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">
            {analytics?.totalSkus ?? products.length}
          </p>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-amber-800">
            <span className="text-xs font-bold uppercase tracking-wider">
              Low-Stock Alerts (&lt;10)
            </span>
            <AlertTriangle className="h-5 w-5" />
          </div>
          <p className="text-3xl font-bold text-amber-900 mt-2">
            {analytics?.lowStockProducts?.length ?? 0}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Total Orders</span>
            <ClipboardList className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">
            {analytics?.totalOrders ?? orders.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">₹{analytics?.totalRevenue ?? 0} revenue</p>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-emerald-800">
            <span className="text-xs font-bold uppercase tracking-wider">Protein Delivered</span>
            <Dumbbell className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-emerald-900 mt-2">
            {((analytics?.totalProteinDeliveredGrams ?? 0) / 1000).toFixed(2)} kg
          </p>
        </div>
      </section>

      {/* Low-Stock Alert Banner */}
      {!loading && analytics?.lowStockProducts?.length > 0 && (
        <section className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>Warehouse Low-Stock Alerts (Stock &lt; 10 units)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {analytics.lowStockProducts.map((item) => (
              <div
                key={item._id}
                className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-white border border-amber-200 text-xs"
              >
                <span className="font-semibold text-slate-900">{item.name}</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                  {item.stock} left
                </span>
                <button
                  type="button"
                  onClick={() => handleQuickRestock(item)}
                  className="text-emerald-700 hover:text-emerald-800 font-bold"
                >
                  +20 units
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* AI Demand Analytics Chart */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-emerald-600" />
              Top 5 AI-Recommended Products
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ranked by how often the Meal-to-Cart planner selects each SKU for shopper goals.
            </p>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip
                formatter={(val) => [`${val} AI picks`, 'Selections']}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
              />
              <Bar dataKey="selections" fill="#059669" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Product Inventory Manager */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">
            Product Inventory ({filteredProducts.length})
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SKUs or categories..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px]">
                <th className="py-3 pr-4">Product</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Price</th>
                <th className="py-3 px-3">Protein</th>
                <th className="py-3 px-3">Stock</th>
                <th className="py-3 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.map((product) => (
                <tr key={product._id} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-lg bg-emerald-50 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Leaf className="h-4 w-4 text-emerald-600" />
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900">{product.name}</div>
                        <div className="text-slate-500">{product.unit}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-slate-600">{product.category}</td>
                  <td className="py-3 px-3 font-bold text-slate-900">₹{product.price}</td>
                  <td className="py-3 px-3 font-semibold text-emerald-700">
                    {product.nutritionPerUnit?.proteinGrams ?? 0}g
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                        product.stock <= 0
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : product.stock < 10
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {product.stock}
                    </span>
                  </td>
                  <td className="py-3 pl-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setModalProduct(product)}
                      aria-label={`Edit ${product.name}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-slate-700 hover:bg-slate-100 font-semibold mr-1"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(product._id)}
                      aria-label={`Delete ${product.name}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 font-semibold"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Incoming Orders Fulfillment Table */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900">
          Incoming Orders Fulfillment ({orders.length})
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px]">
                <th className="py-3 pr-4">Order</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Items</th>
                <th className="py-3 px-3">Source</th>
                <th className="py-3 px-3">Total</th>
                <th className="py-3 pl-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((order) => {
                const itemsSummary = order.items
                  .map((i) => `${i.qty}× ${i.name}`)
                  .slice(0, 2)
                  .join(', ');
                const extraCount = order.items.length > 2 ? ` +${order.items.length - 2} more` : '';

                return (
                  <tr key={order._id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-bold text-slate-900">
                      #{String(order._id).slice(-8)}
                    </td>
                    <td className="py-3 px-3 text-slate-700 font-medium">
                      {order.customer?.name ||
                        (order.userId === 'user_demo_shopper' ? 'Demo Shopper' : order.userId)}
                    </td>
                    <td className="py-3 px-3 text-slate-600 max-w-xs truncate">
                      {itemsSummary}
                      {extraCount}
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                        {SOURCE_LABELS[order.orderSource] || 'Manual'}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-900">₹{order.totalAmount}</td>
                    <td className="py-3 pl-3 text-right">
                      <select
                        aria-label={`Order status for ${order._id}`}
                        value={order.status}
                        onChange={(e) => handleStatusChange(order._id, e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {modalProduct !== null && (
        <ProductFormModal
          initialData={modalProduct._id ? modalProduct : null}
          onClose={() => setModalProduct(null)}
          onSave={handleSaveProduct}
        />
      )}
    </main>
  );
}
