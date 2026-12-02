import { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Sliders,
  IndianRupee,
  Check,
  Plus,
  Minus,
  ShoppingCart,
  Dumbbell,
  CalendarDays,
  Utensils,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Leaf,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import { generateMealPlan } from '../services/apiService.js';
import { useCart } from '../context/CartContext.jsx';

const PRESET_CHIPS = [
  {
    label: 'High-protein veg (4d, ₹1,200)',
    goalText: 'High-protein vegetarian groceries for 4 days under ₹1,200',
    days: 4,
    maxBudget: 1200,
    exclusions: ['egg-free'],
  },
  {
    label: 'Clean Vegan 5-Day Prep (₹1,500)',
    goalText: 'Clean Vegan 5-Day Prep under ₹1,500',
    days: 5,
    maxBudget: 1500,
    exclusions: ['vegan', 'egg-free'],
  },
  {
    label: '3-Day Student Essentials (₹700)',
    goalText: 'Quick 3-Day Student Essentials under ₹700',
    days: 3,
    maxBudget: 700,
    exclusions: ['egg-free'],
  },
];

const EXCLUSION_OPTIONS = [
  { id: 'egg-free', label: 'Egg-Free' },
  { id: 'vegan', label: 'Vegan' },
  { id: 'gluten-free', label: 'Gluten-Free' },
];

const LOADING_STEPS = [
  'Filtering in-stock catalog...',
  'Optimizing macros & budget...',
  'Verifying prices...',
];

const MACRO_COLORS = ['#059669', '#334155', '#f59e0b'];

export default function AiPlannerPage() {
  const { addMultipleItems, openDrawer } = useCart();

  const [goalText, setGoalText] = useState(PRESET_CHIPS[0].goalText);
  const [days, setDays] = useState(4);
  const [maxBudget, setMaxBudget] = useState(1200);
  const [exclusions, setExclusions] = useState(['egg-free']);

  const [loading, setLoading] = useState(false);
  const [loadingStepIdx, setLoadingStepIdx] = useState(0);
  const [error, setError] = useState('');

  const [plan, setPlan] = useState(null);
  const [editableItems, setEditableItems] = useState([]);
  const [expandedDay, setExpandedDay] = useState(1);

  useEffect(() => {
    if (!loading) {
      setLoadingStepIdx(0);
      return;
    }
    const interval = setInterval(() => {
      setLoadingStepIdx((prev) => (prev + 1) % LOADING_STEPS.length);
    }, 450);
    return () => clearInterval(interval);
  }, [loading]);

  const applyPreset = (preset) => {
    setGoalText(preset.goalText);
    setDays(preset.days);
    setMaxBudget(preset.maxBudget);
    setExclusions(preset.exclusions);
    setError('');
  };

  const toggleExclusion = (id) => {
    setExclusions((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleGenerate = async (e) => {
    e?.preventDefault();
    setError('');
    setLoading(true);
    setLoadingStepIdx(0);

    try {
      // Allow progressive loading indicator steps to be visible briefly
      await new Promise((r) => setTimeout(r, 750));
      const result = await generateMealPlan({
        goalText,
        days,
        maxBudget: Number(maxBudget) || 1200,
        exclusions,
      });
      setPlan(result);
      setEditableItems(
        result.selectedItems.map((item) => ({
          ...item,
          checked: true,
        }))
      );
      setExpandedDay(1);
    } catch (err) {
      setError(err?.message || 'Unable to generate meal plan.');
    } finally {
      setLoading(false);
    }
  };

  const toggleItemChecked = (productId) => {
    setEditableItems((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, checked: !item.checked } : item
      )
    );
  };

  const adjustItemQty = (productId, delta) => {
    setEditableItems((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        const maxStock = item.product?.stock ?? 99;
        const nextQty = Math.min(maxStock, Math.max(1, item.quantity + delta));
        return { ...item, quantity: nextQty };
      })
    );
  };

  const liveMetrics = useMemo(() => {
    const checked = editableItems.filter((item) => item.checked);
    let totalCost = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFats = 0;

    for (const entry of checked) {
      const qty = entry.quantity || 1;
      const p = entry.product;
      totalCost += (p?.price || 0) * qty;
      totalProtein += (p?.nutritionPerUnit?.proteinGrams || 0) * qty;
      totalCarbs += (p?.nutritionPerUnit?.carbsGrams || 0) * qty;
      totalFats += (p?.nutritionPerUnit?.fatsGrams || 0) * qty;
    }

    const dailyProtein = Math.round(totalProtein / Math.max(1, days));
    const macroData = [
      { name: 'Protein (g)', value: Math.max(1, Math.round(totalProtein)) },
      { name: 'Carbs (g)', value: Math.max(1, Math.round(totalCarbs)) },
      { name: 'Fats (g)', value: Math.max(1, Math.round(totalFats)) },
    ];

    return {
      checkedCount: checked.length,
      checkedItems: checked,
      totalCost,
      totalProtein,
      dailyProtein,
      macroData,
    };
  }, [editableItems, days]);

  const budgetNum = Math.max(100, Number(maxBudget) || 1200);
  const isOverBudget = liveMetrics.totalCost > budgetNum;
  const budgetPct = Math.min(100, Math.round((liveMetrics.totalCost / budgetNum) * 100));

  const handleAddPlanToCart = () => {
    if (liveMetrics.checkedItems.length === 0) return;
    const payload = liveMetrics.checkedItems.map((entry) => ({
      product: { ...entry.product, orderSource: 'ai_meal_planner' },
      qty: entry.quantity,
    }));
    addMultipleItems(payload);
    openDrawer();
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Page Header */}
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
          <Sparkles className="h-3.5 w-3.5" />
          AI Meal-to-Cart Engine
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
          Build Your Goal-Matched Grocery Cart
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Describe your nutrition target and budget. Our planner filters live in-stock staples, optimizes protein-per-rupee, and verifies exact INR totals.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Configuration Panel */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
          <form onSubmit={handleGenerate} className="space-y-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                1. Your Meal &amp; Protein Goal
              </label>
              <textarea
                rows={3}
                value={goalText}
                onChange={(e) => setGoalText(e.target.value)}
                placeholder="e.g., High-protein vegetarian groceries for 4 days under ₹1,200"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 resize-none"
              />
            </div>

            {/* Quick-Fill Preset Chips */}
            <div>
              <span className="block text-xs font-semibold text-slate-500 mb-2">
                Quick-Fill Presets:
              </span>
              <div className="flex flex-wrap gap-2">
                {PRESET_CHIPS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="text-left px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Days Slider */}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <label className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                  <CalendarDays className="h-3.5 w-3.5 text-emerald-600" />
                  Plan Duration
                </label>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-900 text-white text-xs font-bold">
                  {days} {days === 1 ? 'Day' : 'Days'}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={7}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                <span>1 day</span>
                <span>4 days</span>
                <span>7 days</span>
              </div>
            </div>

            {/* Max Budget */}
            <div>
              <label className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                <IndianRupee className="h-3.5 w-3.5 text-emerald-600" />
                Max Budget (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500">
                  ₹
                </span>
                <input
                  type="number"
                  min={200}
                  max={10000}
                  step={50}
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(e.target.value)}
                  className="w-full pl-8 pr-4 py-2.5 text-sm font-semibold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Dietary Exclusions */}
            <div>
              <label className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                <Sliders className="h-3.5 w-3.5 text-emerald-600" />
                Dietary Guardrails
              </label>
              <div className="flex flex-wrap gap-2">
                {EXCLUSION_OPTIONS.map((opt) => {
                  const active = exclusions.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleExclusion(opt.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5" />}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-70"
            >
              <Sparkles className="h-4 w-4" />
              <span>{loading ? LOADING_STEPS[loadingStepIdx] : 'Generate Meal-to-Cart Plan'}</span>
            </button>
          </form>
        </section>

        {/* Right Interactive Results Panel */}
        <section className="lg:col-span-7 space-y-5">
          {loading ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center animate-pulse">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {LOADING_STEPS[loadingStepIdx]}
                  </p>
                  <p className="text-xs text-slate-500">
                    Step {loadingStepIdx + 1} of {LOADING_STEPS.length}
                  </p>
                </div>
              </div>
              <div className="space-y-3 animate-pulse">
                <div className="h-20 bg-slate-100 rounded-xl" />
                <div className="h-44 bg-slate-100 rounded-xl" />
                <div className="h-28 bg-slate-100 rounded-xl" />
              </div>
            </div>
          ) : !plan ? (
            <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center">
              <div className="h-14 w-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <Utensils className="h-7 w-7" />
              </div>
              <h2 className="text-base font-bold text-slate-900">
                Ready to build your smart grocery basket
              </h2>
              <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                Choose a quick-fill preset on the left or customize your days, budget, and dietary filters, then click <strong>Generate Meal-to-Cart Plan</strong>.
              </p>
            </div>
          ) : (
            <>
              {/* Summary + Budget Meter + Recharts Macro Chart */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">AI Basket Summary</h2>
                    <p className="text-xs text-slate-600 mt-1">{plan.planSummary}</p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold shrink-0">
                    <Dumbbell className="h-4 w-4 text-emerald-600" />
                    <span>~{liveMetrics.dailyProtein}g Protein / day</span>
                  </div>
                </div>

                {/* Live Budget Meter */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between text-xs font-bold mb-2">
                    <span className="text-slate-700">Live Budget Meter</span>
                    <span className={isOverBudget ? 'text-rose-600' : 'text-emerald-700'}>
                      ₹{liveMetrics.totalCost} / ₹{budgetNum}
                      {isOverBudget ? ' (Over budget)' : ' (Within budget)'}
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isOverBudget ? 'bg-rose-500' : 'bg-emerald-600'
                      }`}
                      style={{ width: `${budgetPct}%` }}
                    />
                  </div>
                </div>

                {/* Recharts Macro Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-1">
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={liveMetrics.macroData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={44}
                          outerRadius={72}
                          paddingAngle={3}
                        >
                          {liveMetrics.macroData.map((entry, idx) => (
                            <Cell
                              key={entry.name}
                              fill={MACRO_COLORS[idx % MACRO_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip formatter={(val) => `${val}g`} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Total Basket Macros ({days} Days)
                    </h3>
                    {liveMetrics.macroData.map((macro, idx) => (
                      <div
                        key={macro.name}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                      >
                        <span className="inline-flex items-center gap-2 font-semibold text-slate-700">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: MACRO_COLORS[idx] }}
                          />
                          {macro.name}
                        </span>
                        <span className="font-bold text-slate-900">{macro.value}g</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Interactive Matched Grocery Checklist */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900">
                    Matched Grocery Checklist ({liveMetrics.checkedCount}/{editableItems.length})
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddPlanToCart}
                    disabled={liveMetrics.checkedCount === 0}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    Add Entire Plan to Cart (₹{liveMetrics.totalCost})
                  </button>
                </div>

                <div className="space-y-2.5">
                  {editableItems.map((entry) => {
                    const p = entry.product;
                    const lineTotal = (p?.price || 0) * entry.quantity;
                    const lineProtein = (p?.nutritionPerUnit?.proteinGrams || 0) * entry.quantity;

                    return (
                      <div
                        key={entry.productId}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border transition-colors ${
                          entry.checked
                            ? 'bg-white border-slate-200'
                            : 'bg-slate-50 border-slate-200 opacity-60'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            type="button"
                            aria-label={`Toggle ${p?.name}`}
                            onClick={() => toggleItemChecked(entry.productId)}
                            className={`mt-0.5 h-5 w-5 rounded flex items-center justify-center border shrink-0 transition-colors ${
                              entry.checked
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'bg-white border-slate-300'
                            }`}
                          >
                            {entry.checked && <Check className="h-3.5 w-3.5" />}
                          </button>

                          <div className="h-11 w-11 rounded-lg bg-emerald-50 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                            {p?.imageUrl ? (
                              <img
                                src={p.imageUrl}
                                alt={p.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Leaf className="h-5 w-5 text-emerald-600" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-slate-900">{p?.name}</span>
                              <span className="text-[11px] font-medium text-slate-500">
                                {p?.unit} • ₹{p?.price}
                              </span>
                            </div>
                            <span className="inline-block mt-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                              {entry.mealUsageNote}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4 pl-8 sm:pl-0 shrink-0">
                          <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white overflow-hidden">
                            <button
                              type="button"
                              aria-label={`Decrease ${p?.name}`}
                              onClick={() => adjustItemQty(entry.productId, -1)}
                              className="px-2 py-1 text-slate-700 hover:bg-slate-100"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-bold text-slate-900">
                              {entry.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase ${p?.name}`}
                              disabled={entry.quantity >= (p?.stock ?? 99)}
                              onClick={() => adjustItemQty(entry.productId, 1)}
                              className="px-2 py-1 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="text-right min-w-[4.5rem]">
                            <div className="text-sm font-bold text-slate-900">₹{lineTotal}</div>
                            <div className="text-[11px] font-semibold text-emerald-700">
                              {lineProtein}g prot
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Day-by-Day Meal Outline */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-3">
                <h3 className="text-base font-bold text-slate-900">Day-by-Day Meal Outline</h3>
                <div className="space-y-2">
                  {plan.dailyMealOutline.map((dayPlan) => {
                    const isOpen = expandedDay === dayPlan.day;
                    return (
                      <div
                        key={dayPlan.day}
                        className="border border-slate-200 rounded-xl overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedDay(isOpen ? null : dayPlan.day)}
                          className="w-full px-4 py-3 bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-left transition-colors"
                        >
                          <span className="text-sm font-bold text-slate-900">
                            Day {dayPlan.day} Meal Prep
                          </span>
                          {isOpen ? (
                            <ChevronUp className="h-4 w-4 text-slate-500" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-slate-500" />
                          )}
                        </button>
                        {isOpen && (
                          <div className="p-4 bg-white grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                            <div className="p-3 rounded-lg bg-emerald-50/60 border border-emerald-100">
                              <span className="block font-bold text-emerald-800 uppercase text-[10px] mb-1">
                                Breakfast
                              </span>
                              <p className="text-slate-700 leading-relaxed">{dayPlan.breakfast}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                              <span className="block font-bold text-slate-700 uppercase text-[10px] mb-1">
                                Lunch
                              </span>
                              <p className="text-slate-700 leading-relaxed">{dayPlan.lunch}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                              <span className="block font-bold text-slate-700 uppercase text-[10px] mb-1">
                                Dinner
                              </span>
                              <p className="text-slate-700 leading-relaxed">{dayPlan.dinner}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
