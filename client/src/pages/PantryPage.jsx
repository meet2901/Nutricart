import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PackageCheck,
  AlertTriangle,
  Clock,
  CheckCircle2,
  ShoppingCart,
  AlarmClockPlus,
  Flame,
  TrendingDown,
  Leaf,
  Sparkles,
} from 'lucide-react';
import {
  getPantryItems,
  snoozePantryItem,
  markPantryDepleted,
} from '../services/apiService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

const TIER_CONFIG = [
  {
    key: 'critical',
    title: 'Critical — Running Out Soon (0–2 Days Left)',
    icon: AlertTriangle,
    headerClass: 'text-rose-800 bg-rose-50 border-rose-200',
    barClass: 'bg-rose-600',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
  },
  {
    key: 'low',
    title: 'Running Low (3–5 Days Left)',
    icon: Clock,
    headerClass: 'text-amber-800 bg-amber-50 border-amber-200',
    barClass: 'bg-amber-500',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  {
    key: 'good',
    title: 'Well Stocked (6+ Days Left)',
    icon: CheckCircle2,
    headerClass: 'text-emerald-800 bg-emerald-50 border-emerald-200',
    barClass: 'bg-emerald-600',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
];

function PantryItemCard({ item, tierStyle, busyId, onAddToCart, onDeplete, onSnooze }) {
  const [imgError, setImgError] = useState(false);
  const { product, estimatedDaysRemaining, avgReorderDays, calculatedDailyBurnRate } = item;

  const isBusy = busyId === item._id;
  const pct =
    estimatedDaysRemaining === 0
      ? 0
      : Math.min(100, Math.max(8, Math.round((estimatedDaysRemaining / Math.max(1, avgReorderDays)) * 100)));

  const daysLabel =
    estimatedDaysRemaining === 0
      ? 'Finished'
      : estimatedDaysRemaining === 1
        ? '~1 day left'
        : `~${estimatedDaysRemaining} days left`;

  const burnDisplay = Number((calculatedDailyBurnRate || 0.1).toFixed(2));

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col justify-between gap-4">
      <div className="space-y-3">
        {/* Product Row */}
        <div className="flex items-start gap-3">
          <div className="h-14 w-14 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
            {!imgError && product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <Leaf className="h-6 w-6 text-emerald-600" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-1">
                {product.name}
              </h3>
              <span className="text-sm font-bold text-slate-900 shrink-0">₹{product.price}</span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {product.unit} • {product.category}
            </p>
          </div>
        </div>

        {/* Depletion Progress Bar */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-500 font-medium">Estimated stock remaining</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${tierStyle.badgeClass}`}
            >
              {daysLabel}
            </span>
          </div>
          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${tierStyle.barClass}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Consumption Insight Label */}
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-100 text-[11px] text-slate-600 font-medium">
          <TrendingDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <span>
            Usually reordered every <strong className="text-slate-800">{avgReorderDays} days</strong> • ~{burnDisplay} packs/day
          </span>
        </div>
      </div>

      {/* Three Action Buttons */}
      <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-100">
        <button
          type="button"
          disabled={isBusy || product.stock <= 0}
          onClick={() => onAddToCart(product)}
          className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors disabled:opacity-50"
        >
          <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
          <span>+ Add</span>
        </button>

        <button
          type="button"
          disabled={isBusy || estimatedDaysRemaining === 0}
          onClick={() => onDeplete(item._id)}
          className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-semibold transition-colors disabled:opacity-40"
        >
          <Flame className="h-3.5 w-3.5 shrink-0" />
          <span>Finished</span>
        </button>

        <button
          type="button"
          disabled={isBusy}
          onClick={() => onSnooze(item._id)}
          className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold transition-colors disabled:opacity-50"
        >
          <AlarmClockPlus className="h-3.5 w-3.5 shrink-0" />
          <span>Snooze 4d</span>
        </button>
      </div>
    </div>
  );
}

export default function PantryPage() {
  const { user, loading: authLoading, demoLogin } = useAuth();
  const { addItem, addMultipleItems, openDrawer } = useCart();

  const [pantryItems, setPantryItems] = useState([]);
  const [pantrySummary, setPantrySummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [launchingDemo, setLaunchingDemo] = useState(false);

  const loadPantry = useCallback(async () => {
    if (!user) {
      setPantryItems([]);
      setPantrySummary(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await getPantryItems();
      setPantryItems(res?.items || []);
      setPantrySummary(res?.summary || null);
    } catch {
      setPantryItems([]);
      setPantrySummary(null);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    loadPantry();
    const handleRefresh = () => loadPantry();
    window.addEventListener('nutricart:data-updated', handleRefresh);
    window.addEventListener('nutricart:pantry-updated', handleRefresh);
    return () => {
      window.removeEventListener('nutricart:data-updated', handleRefresh);
      window.removeEventListener('nutricart:pantry-updated', handleRefresh);
    };
  }, [authLoading, user?._id, loadPantry]);

  const grouped = useMemo(() => {
    const critical = pantryItems.filter((i) => i.statusTier === 'critical');
    const low = pantryItems.filter((i) => i.statusTier === 'low');
    const good = pantryItems.filter((i) => i.statusTier === 'good');
    const criticalCost =
      pantrySummary?.estimatedCriticalRestockCost ??
      critical.reduce((sum, i) => sum + (i.product?.price || 0), 0);
    return { critical, low, good, criticalCost };
  }, [pantryItems, pantrySummary]);

  const handleAddSingle = (product) => {
    addItem({ ...product, orderSource: 'pantry_restock' }, 1);
  };

  const handleRestockAllCritical = () => {
    if (grouped.critical.length === 0) return;
    const payload = grouped.critical
      .filter((i) => i.product && i.product.stock > 0)
      .map((i) => ({
        product: { ...i.product, orderSource: 'pantry_restock' },
        qty: 1,
      }));
    if (payload.length > 0) {
      addMultipleItems(payload);
      openDrawer();
    }
  };

  const handleSnooze = async (id) => {
    setBusyId(id);
    try {
      await snoozePantryItem(id);
      await loadPantry();
      window.dispatchEvent(new CustomEvent('nutricart:pantry-updated'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeplete = async (id) => {
    setBusyId(id);
    try {
      await markPantryDepleted(id);
      await loadPantry();
      window.dispatchEvent(new CustomEvent('nutricart:pantry-updated'));
    } finally {
      setBusyId(null);
    }
  };

  if (!authLoading && !user) {
    return (
      <main className="max-w-xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm">
          <div className="h-14 w-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto mb-4">
            <PackageCheck className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Sign In to View Predictive Pantry</h1>
          <p className="text-sm text-slate-600 mt-2">
            Launch the pre-seeded Demo Shopper account in one click to inspect Critical, Running Low, and Well-Stocked pantry predictions.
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
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header & One-Click Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
            <PackageCheck className="h-3.5 w-3.5" />
            Burn-Rate Replenishment Engine
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
            Predictive Pantry Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Depletion estimates automatically calibrate from your order intervals. Snooze or mark items finished early anytime.
          </p>
        </div>

        <button
          type="button"
          disabled={grouped.critical.length === 0 || loading}
          onClick={handleRestockAllCritical}
          className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold shadow-sm transition-colors disabled:opacity-50"
        >
          <ShoppingCart className="h-4 w-4" />
          <span>
            Restock All Critical Items ({grouped.critical.length} • ₹{grouped.criticalCost})
          </span>
        </button>
      </div>

      {/* Top KPI Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-rose-700">
            <span className="text-xs font-bold uppercase tracking-wider">
              Critical Items (0–2 Days Left)
            </span>
            <AlertTriangle className="h-5 w-5" />
          </div>
          <p className="text-3xl font-bold text-rose-900 mt-2">{grouped.critical.length}</p>
          <p className="text-xs text-rose-700 mt-1">Need immediate restock</p>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-amber-800">
            <span className="text-xs font-bold uppercase tracking-wider">
              Running Low (3–5 Days Left)
            </span>
            <Clock className="h-5 w-5" />
          </div>
          <p className="text-3xl font-bold text-amber-900 mt-2">{grouped.low.length}</p>
          <p className="text-xs text-amber-800 mt-1">Upcoming this week</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-bold uppercase tracking-wider">
              Estimated Critical Restock Cost
            </span>
            <Sparkles className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">₹{grouped.criticalCost}</p>
          <p className="text-xs text-slate-500 mt-1">
            {grouped.criticalCost >= 499
              ? 'Qualifies for FREE Express Delivery'
              : '1-click cart bundling ready'}
          </p>
        </div>
      </section>

      {/* Pantry Tier Sections */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="bg-white border border-slate-200 rounded-2xl p-5 h-52 animate-pulse"
            />
          ))}
        </div>
      ) : pantryItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <PackageCheck className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-900">Your pantry tracker is empty</h2>
          <p className="text-sm text-slate-500 mt-1">
            Place an order from the Storefront or launch the Demo Shopper account to inspect pre-seeded pantry predictions.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
          >
            Browse Storefront
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {TIER_CONFIG.map((tier) => {
            const TierIcon = tier.icon;
            const list = grouped[tier.key];
            return (
              <section key={tier.key} className="space-y-3">
                <div
                  className={`flex items-center justify-between px-4 py-2.5 rounded-xl border ${tier.headerClass}`}
                >
                  <h2 className="text-sm font-bold flex items-center gap-2">
                    <TierIcon className="h-4 w-4" />
                    {tier.title}
                  </h2>
                  <span className="text-xs font-bold">{list.length} items</span>
                </div>

                {list.length === 0 ? (
                  <p className="text-xs text-slate-500 px-2 py-2">
                    No items currently in this tier.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {list.map((item) => (
                      <PantryItemCard
                        key={item._id}
                        item={item}
                        tierStyle={tier}
                        busyId={busyId}
                        onAddToCart={handleAddSingle}
                        onDeplete={handleDeplete}
                        onSnooze={handleSnooze}
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
