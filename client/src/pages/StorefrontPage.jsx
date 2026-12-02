import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Search,
  ArrowRight,
  SlidersHorizontal,
  RotateCcw,
  PackageSearch,
  Check,
} from 'lucide-react';
import { getProducts } from '../services/apiService.js';
import ProductCard from '../components/ProductCard.jsx';

const CATEGORIES = [
  'All',
  'Dairy & Alternatives',
  'Grains & Oats',
  'Plant Protein',
  'Fresh Produce',
  'Pantry Staples',
  'Supplements & Seeds',
];

const DIETARY_FILTERS = [
  { id: 'vegetarian', label: 'Vegetarian' },
  { id: 'vegan', label: 'Vegan' },
  { id: 'egg-free', label: 'Egg-Free' },
  { id: 'high-protein', label: 'High-Protein' },
];

const MAX_PRICE_OPTIONS = [
  { value: '', label: 'Any Price' },
  { value: '100', label: 'Under ₹100' },
  { value: '150', label: 'Under ₹150' },
  { value: '200', label: 'Under ₹200' },
  { value: '300', label: 'Under ₹300' },
  { value: '500', label: 'Under ₹500' },
];

function ProductSkeleton() {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden animate-pulse">
      <div className="h-44 bg-slate-200" />
      <div className="p-4 space-y-3">
        <div className="h-4 bg-slate-200 rounded w-3/4" />
        <div className="h-3 bg-slate-100 rounded w-full" />
        <div className="h-6 bg-emerald-100 rounded-xl w-2/3" />
        <div className="pt-2 flex items-center justify-between">
          <div className="h-6 bg-slate-200 rounded w-16" />
          <div className="h-9 bg-slate-200 rounded-xl w-20" />
        </div>
      </div>
    </div>
  );
}

export default function StorefrontPage() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedTags, setSelectedTags] = useState([]);
  const [maxPrice, setMaxPrice] = useState('');

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // 300ms debounce on search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    getProducts({
      search: debouncedSearch,
      category: selectedCategory === 'All' ? '' : selectedCategory,
      tags: selectedTags,
      maxPrice: maxPrice || null,
    })
      .then((result) => {
        if (active) setProducts(result?.products || []);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch, selectedCategory, selectedTags, maxPrice]);

  const toggleTag = (tagId) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]
    );
  };

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedCategory('All');
    setSelectedTags([]);
    setMaxPrice('');
  };

  const hasActiveFilters =
    Boolean(searchInput) ||
    selectedCategory !== 'All' ||
    selectedTags.length > 0 ||
    Boolean(maxPrice);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-900 via-emerald-800 to-slate-900 text-white p-6 sm:p-8 shadow-sm">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300 bg-white/10 border border-white/15 px-3 py-1 rounded-full mb-3">
              <Sparkles className="h-3.5 w-3.5" />
              LLM-Powered Hyperlocal Grocery
            </span>
            <h1 className="text-xl sm:text-3xl font-bold tracking-tight leading-snug">
              Tell our AI your weekly protein &amp; budget goal—get a matched grocery cart in seconds
            </h1>
            <p className="text-emerald-100/85 text-sm mt-2">
              Every staple is macro-verified in INR (₹) with real-time stock checks and smart pantry replenishment tracking.
            </p>
          </div>

          <div className="shrink-0">
            <Link
              to="/ai-planner"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-sm transition-colors"
            >
              <Sparkles className="h-4 w-4" />
              <span>Launch AI Meal-to-Cart</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
        {/* Top Row: Search + Max Price */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search oats, tofu, soya chunks..."
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <SlidersHorizontal className="h-4 w-4 text-slate-500 hidden sm:block" />
            <select
              aria-label="Filter by maximum price"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-full sm:w-44 px-3 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            >
              {MAX_PRICE_OPTIONS.map((opt) => (
                <option key={opt.value || 'all'} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Dietary Toggles & Results Count */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 mr-1">Dietary:</span>
            {DIETARY_FILTERS.map((filter) => {
              const active = selectedTags.includes(filter.id);
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => toggleTag(filter.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`h-3.5 w-3.5 rounded flex items-center justify-center border ${
                      active
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {active && <Check className="h-2.5 w-2.5" />}
                  </span>
                  {filter.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>
              Showing <strong className="text-slate-800">{products.length}</strong> items
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-semibold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, idx) => (
            <ProductSkeleton key={idx} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
            <PackageSearch className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900">No matching groceries found</h2>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Try clearing one of your dietary filters, raising the price limit, or searching for another staple.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
}
