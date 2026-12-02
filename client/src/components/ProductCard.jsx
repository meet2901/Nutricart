import { useState } from 'react';
import { Plus, Minus, Flame, Dumbbell, Leaf } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';

const TAG_LABELS = {
  vegetarian: 'Vegetarian',
  vegan: 'Vegan',
  'egg-free': 'Egg-Free',
  'gluten-free': 'Gluten-Free',
  'high-protein': 'High-Protein',
};

export default function ProductCard({ product }) {
  const { cartItems, addItem, updateQty } = useCart();
  const [imgError, setImgError] = useState(false);

  const cartItem = cartItems.find((item) => item._id === product._id);
  const qtyInCart = cartItem?.qty || 0;

  const proteinGrams = product.nutritionPerUnit?.proteinGrams ?? 0;
  const calories = product.nutritionPerUnit?.calories ?? 0;
  const isOutOfStock = product.stock <= 0;
  const isLowStock = !isOutOfStock && product.stock < 10;

  const visibleTags = (product.dietaryTags || []).filter((tag) =>
    ['vegan', 'egg-free', 'high-protein', 'gluten-free'].includes(tag)
  );

  return (
    <div className="group bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-emerald-200 transition-all flex flex-col">
      {/* Image & Top Badges */}
      <div className="relative h-44 bg-slate-100 overflow-hidden">
        {!imgError && product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-emerald-50 via-slate-50 to-emerald-100 flex flex-col items-center justify-center text-emerald-700 px-4 text-center">
            <Leaf className="h-8 w-8 mb-1.5 text-emerald-600" />
            <span className="text-xs font-semibold text-slate-600">{product.category}</span>
          </div>
        )}

        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/95 text-slate-700 border border-slate-200 shadow-sm">
          {product.category}
        </span>

        <span
          className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shadow-sm ${
            isOutOfStock
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : isLowStock
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
          }`}
        >
          {isOutOfStock ? 'Out of Stock' : isLowStock ? `Only ${product.stock} left` : 'In Stock'}
        </span>
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-1">
            {product.name}
          </h3>
          <span className="shrink-0 text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
            {product.unit}
          </span>
        </div>

        <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
          {product.description}
        </p>

        {/* Highlighted Nutrition Pill */}
        <div className="mt-3 inline-flex flex-wrap items-center gap-2 px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
          <span className="inline-flex items-center gap-1">
            <Dumbbell className="h-3.5 w-3.5 text-emerald-600" />
            {proteinGrams}g Protein
          </span>
          <span className="text-emerald-300">•</span>
          <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
            <Flame className="h-3.5 w-3.5 text-amber-500" />
            {calories} kcal
          </span>
        </div>

        {/* Dietary Tag Badges */}
        {visibleTags.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {visibleTags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200"
              >
                {TAG_LABELS[tag] || tag}
              </span>
            ))}
          </div>
        )}

        {/* Price & Action Footer */}
        <div className="mt-auto pt-4 flex items-center justify-between gap-3">
          <div>
            <span className="text-lg font-bold text-slate-900">₹{product.price}</span>
            <span className="block text-[10px] text-slate-400">per {product.unit}</span>
          </div>

          {isOutOfStock ? (
            <button
              type="button"
              disabled
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-400 cursor-not-allowed"
            >
              Sold Out
            </button>
          ) : qtyInCart === 0 ? (
            <button
              type="button"
              onClick={() => addItem(product, 1)}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          ) : (
            <div className="inline-flex items-center rounded-xl border border-emerald-600 bg-emerald-50 overflow-hidden">
              <button
                type="button"
                aria-label={`Decrease quantity of ${product.name}`}
                onClick={() => updateQty(product._id, qtyInCart - 1)}
                className="px-2.5 py-2 text-emerald-700 hover:bg-emerald-100 transition-colors"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="px-2.5 text-xs font-bold text-emerald-900 min-w-[1.75rem] text-center">
                {qtyInCart}
              </span>
              <button
                type="button"
                aria-label={`Increase quantity of ${product.name}`}
                disabled={qtyInCart >= product.stock}
                onClick={() => updateQty(product._id, qtyInCart + 1)}
                className="px-2.5 py-2 text-emerald-700 hover:bg-emerald-100 disabled:opacity-40 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
