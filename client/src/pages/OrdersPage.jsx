import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Sparkles,
  PackageCheck,
  ShoppingBag,
  RotateCcw,
  Clock,
  Dumbbell,
  Calendar,
} from 'lucide-react';
import { getMyOrders, getProducts } from '../services/apiService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

const SOURCE_META = {
  ai_meal_planner: {
    label: 'AI Meal Planner',
    icon: Sparkles,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  pantry_restock: {
    label: 'Pantry Restock',
    icon: PackageCheck,
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  manual: {
    label: 'Manual',
    icon: ShoppingBag,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

const STATUS_BADGE = {
  Delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Out for Delivery': 'bg-sky-50 text-sky-700 border-sky-200',
  Packing: 'bg-amber-50 text-amber-800 border-amber-200',
  'Order Placed': 'bg-slate-100 text-slate-800 border-slate-300',
};

const formatDate = (iso) => {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
};

export default function OrdersPage() {
  const { user, loading: authLoading, demoLogin } = useAuth();
  const { addMultipleItems, openDrawer } = useCart();

  const [orders, setOrders] = useState([]);
  const [productMap, setProductMap] = useState(new Map());
  const [loading, setLoading] = useState(true);
  const [launchingDemo, setLaunchingDemo] = useState(false);

  const loadOrders = useCallback(async () => {
    if (!user) {
      setOrders([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [ordersRes, productsRes] = await Promise.all([getMyOrders(), getProducts()]);
      setOrders(ordersRes?.orders || []);
      setProductMap(new Map((productsRes?.products || []).map((p) => [p._id, p])));
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    loadOrders();
    const handleRefresh = () => loadOrders();
    window.addEventListener('nutricart:data-updated', handleRefresh);
    return () => window.removeEventListener('nutricart:data-updated', handleRefresh);
  }, [authLoading, user?._id, loadOrders]);

  const handleReorderAll = (order) => {
    const restockLines = order.items
      .map((line) => {
        const liveProduct = productMap.get(line.productId);
        if (liveProduct && liveProduct.stock > 0) {
          return { product: liveProduct, qty: line.qty };
        }
        return {
          product: {
            _id: line.productId,
            name: line.name,
            price: line.priceAtPurchase,
            unit: '1 unit',
            stock: 10,
            nutritionPerUnit: { proteinGrams: line.proteinAtPurchase || 0 },
          },
          qty: line.qty,
        };
      })
      .filter(Boolean);

    if (restockLines.length > 0) {
      addMultipleItems(restockLines);
      openDrawer();
    }
  };

  if (!authLoading && !user) {
    return (
      <main className="max-w-xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm">
          <div className="h-14 w-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto mb-4">
            <ClipboardList className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Sign In to View Order History</h1>
          <p className="text-sm text-slate-600 mt-2">
            Launch Demo Shopper to inspect 4 historical delivered orders or place a new instant order.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              disabled={launchingDemo}
              onClick={async () => {
                setLaunchingDemo(true);
                try {
                  await demoLogin('shopper');
                } finally {
                  setLaunchingDemo(false);
                }
              }}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors disabled:opacity-60"
            >
              {launchingDemo ? 'Launching...' : 'Launch Demo Shopper'}
            </button>
            <Link
              to="/login"
              className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold transition-colors"
            >
              Go to Login
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <ClipboardList className="h-6 w-6 text-emerald-600" />
            My Orders
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Track live deliveries and 1-click reorder your high-protein grocery baskets.
          </p>
        </div>

        <Link
          to="/"
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
        >
          Shop More Groceries
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="bg-white border border-slate-200 rounded-2xl p-6 animate-pulse space-y-3"
            >
              <div className="h-5 bg-slate-200 rounded w-1/3" />
              <div className="h-4 bg-slate-100 rounded w-2/3" />
              <div className="h-16 bg-slate-100 rounded-xl w-full" />
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <ClipboardList className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-900">No orders placed yet</h2>
          <p className="text-sm text-slate-500 mt-1">
            Start building a cart from the storefront or launch the AI Meal-to-Cart planner.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
          >
            Explore Storefront
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const sourceMeta = SOURCE_META[order.orderSource] || SOURCE_META.manual;
            const SourceIcon = sourceMeta.icon;
            const statusClass = STATUS_BADGE[order.status] || STATUS_BADGE['Order Placed'];

            return (
              <article
                key={order._id}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4"
              >
                {/* Header Row */}
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        Order #{String(order._id).slice(-8)}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusClass}`}
                      >
                        {order.status}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${sourceMeta.badgeClass}`}
                      >
                        <SourceIcon className="h-3 w-3" />
                        {sourceMeta.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(order.createdAt)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {order.deliverySlot}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-lg font-bold text-slate-900">₹{order.totalAmount}</div>
                      <div className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <Dumbbell className="h-3.5 w-3.5" />
                        {order.totalProteinGrams}g protein
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleReorderAll(order)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold transition-colors"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reorder All
                    </button>
                  </div>
                </div>

                {/* Itemized List */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${order._id}-${item.productId}-${idx}`}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                    >
                      <div className="min-w-0 pr-2">
                        <span className="font-semibold text-slate-800">
                          {item.qty} × {item.name}
                        </span>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="font-bold text-slate-900">
                          ₹{item.priceAtPurchase * item.qty}
                        </span>
                        <span className="ml-2 text-emerald-700 font-medium">
                          ({(item.proteinAtPurchase || 0) * item.qty}g)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
