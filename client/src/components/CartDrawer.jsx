import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  Truck,
  Dumbbell,
  Clock,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Leaf,
  ArrowRight,
} from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { placeOrder } from '../services/apiService.js';

const FREE_DELIVERY_THRESHOLD = 499;
const DELIVERY_FEE = 30;
const DELIVERY_SLOTS = ['Express 30 mins', 'Morning 7-9 AM', 'Evening 6-8 PM'];

function CartItemRow({ item, onUpdateQty, onRemove }) {
  const [imgError, setImgError] = useState(false);
  const itemProtein = (item.nutritionPerUnit?.proteinGrams || 0) * item.qty;
  const itemSubtotal = (item.price || 0) * item.qty;

  return (
    <div className="flex gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
      <div className="h-16 w-16 rounded-lg overflow-hidden bg-white border border-slate-200 shrink-0 flex items-center justify-center">
        {!imgError && item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <Leaf className="h-6 w-6 text-emerald-600" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-slate-900 truncate">{item.name}</h4>
            <p className="text-xs text-slate-500">{item.unit}</p>
          </div>
          <button
            type="button"
            aria-label={`Remove ${item.name}`}
            onClick={() => onRemove(item._id)}
            className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white overflow-hidden">
            <button
              type="button"
              aria-label={`Decrease ${item.name} quantity`}
              onClick={() => onUpdateQty(item._id, item.qty - 1)}
              className="px-2 py-1 text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="px-2.5 text-xs font-bold text-slate-900 min-w-[1.5rem] text-center">
              {item.qty}
            </span>
            <button
              type="button"
              aria-label={`Increase ${item.name} quantity`}
              disabled={typeof item.stock === 'number' && item.qty >= item.stock}
              onClick={() => onUpdateQty(item._id, item.qty + 1)}
              className="px-2 py-1 text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="text-right">
            <div className="text-sm font-bold text-slate-900">₹{itemSubtotal}</div>
            <div className="text-[11px] font-semibold text-emerald-700">
              {itemProtein}g protein
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CartDrawer() {
  const {
    cartItems,
    isDrawerOpen,
    totalItemsCount,
    totalAmount,
    totalProteinGrams,
    closeDrawer,
    updateQty,
    removeItem,
    clearCart,
  } = useCart();

  const { user, demoLogin } = useAuth();
  const navigate = useNavigate();
  const [deliverySlot, setDeliverySlot] = useState(DELIVERY_SLOTS[0]);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  useEffect(() => {
    if (!isDrawerOpen) {
      setError('');
      return;
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setPlacedOrder(null);
        closeDrawer();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isDrawerOpen, closeDrawer]);

  useEffect(() => {
    if (cartItems.length > 0 && placedOrder) {
      setPlacedOrder(null);
    }
  }, [cartItems.length, placedOrder]);

  if (!isDrawerOpen) return null;

  const unlockedFreeDelivery = totalAmount >= FREE_DELIVERY_THRESHOLD;
  const amountNeeded = Math.max(0, FREE_DELIVERY_THRESHOLD - totalAmount);
  const progressPct = Math.min(100, Math.round((totalAmount / FREE_DELIVERY_THRESHOLD) * 100));
  const deliveryFee = cartItems.length === 0 || unlockedFreeDelivery ? 0 : DELIVERY_FEE;
  const grandTotal = totalAmount + deliveryFee;

  const handleClose = () => {
    setPlacedOrder(null);
    setError('');
    closeDrawer();
  };

  const handlePlaceOrder = async () => {
    if (cartItems.length === 0) return;
    setError('');
    setPlacingOrder(true);
    try {
      if (!user) {
        await demoLogin('shopper');
      }
      const orderSource = cartItems.find((i) => i.orderSource)?.orderSource || 'manual';
      const { order } = await placeOrder({
        items: cartItems.map((i) => ({ productId: i._id, qty: i.qty })),
        deliverySlot,
        orderSource,
      });
      clearCart();
      setPlacedOrder(order);
      window.dispatchEvent(new CustomEvent('nutricart:data-updated'));
      window.dispatchEvent(new CustomEvent('nutricart:pantry-updated'));
    } catch (err) {
      setError(err?.message || 'Unable to place order.');
    } finally {
      setPlacingOrder(false);
    }
  };

  const goToRoute = (path) => {
    handleClose();
    navigate(path);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={handleClose}
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-slate-200">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
              <ShoppingCart className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Your NutriCart</h2>
              <p className="text-xs text-slate-500">
                {totalItemsCount} {totalItemsCount === 1 ? 'item' : 'items'} in basket
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close cart drawer"
            onClick={handleClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Success Receipt Modal/State */}
        {placedOrder ? (
          <div className="flex-1 p-6 flex flex-col justify-center items-center text-center overflow-y-auto">
            <div className="h-14 w-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              Instant Checkout Confirmed
            </span>
            <h3 className="text-xl font-bold text-slate-900 mt-3">
              Order #{String(placedOrder._id).slice(-6)} Placed!
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Scheduled for <strong className="text-slate-900">{placedOrder.deliverySlot}</strong>. Your Predictive Pantry timers have been updated automatically.
            </p>

            <div className="w-full mt-6 bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Items Purchased</span>
                <span className="font-semibold text-slate-900">{placedOrder.items.length}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Total Protein Secured</span>
                <span className="font-bold text-emerald-700">
                  {placedOrder.totalProteinGrams}g
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-base font-bold text-slate-900">
                <span>Order Total</span>
                <span>₹{placedOrder.totalAmount}</span>
              </div>
            </div>

            <div className="w-full mt-6 space-y-2.5">
              <button
                type="button"
                onClick={() => goToRoute('/orders')}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>View My Orders</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => goToRoute('/pantry')}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold transition-colors"
              >
                Inspect Updated Pantry
              </button>
            </div>
          </div>
        ) : cartItems.length === 0 ? (
          /* Empty Cart State */
          <div className="flex-1 p-6 flex flex-col justify-center items-center text-center">
            <div className="h-14 w-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-4">
              <ShoppingCart className="h-7 w-7" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Your cart is empty</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-xs">
              Add high-protein staples from the storefront or let our AI build a goal-matched basket.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row gap-2.5 w-full max-w-xs">
              <button
                type="button"
                onClick={() => goToRoute('/')}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
              >
                Browse Store
              </button>
              <button
                type="button"
                onClick={() => goToRoute('/ai-planner')}
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" />
                AI Planner
              </button>
            </div>
          </div>
        ) : (
          /* Active Cart Body + Checkout Footer */
          <>
            {/* Free Delivery Progress Bar */}
            <div className="px-5 py-3 bg-emerald-50/70 border-b border-emerald-100">
              <div className="flex items-center gap-2 text-xs font-semibold mb-1.5">
                <Truck className="h-4 w-4 text-emerald-600 shrink-0" />
                {unlockedFreeDelivery ? (
                  <span className="text-emerald-800">
                    You unlocked FREE Express Delivery!
                  </span>
                ) : (
                  <span className="text-slate-700">
                    Add <strong className="text-emerald-700">₹{amountNeeded}</strong> more for FREE Express Delivery
                  </span>
                )}
              </div>
              <div className="h-2 w-full bg-emerald-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {error && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {cartItems.map((item) => (
                <CartItemRow
                  key={item._id}
                  item={item}
                  onUpdateQty={updateQty}
                  onRemove={removeItem}
                />
              ))}
            </div>

            {/* Nutrition & Bill Summary + Checkout Controls */}
            <div className="border-t border-slate-200 bg-white px-5 py-4 space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between text-emerald-800 font-semibold pb-2 border-b border-slate-200">
                  <span className="inline-flex items-center gap-1.5">
                    <Dumbbell className="h-3.5 w-3.5 text-emerald-600" />
                    Total Cart Protein
                  </span>
                  <span className="text-sm font-bold">{totalProteinGrams}g</span>
                </div>

                <div className="flex justify-between text-slate-600">
                  <span>Items Subtotal ({totalItemsCount})</span>
                  <span className="font-semibold text-slate-900">₹{totalAmount}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Fee</span>
                  <span className={`font-semibold ${deliveryFee === 0 ? 'text-emerald-700' : 'text-slate-900'}`}>
                    {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold text-slate-900">
                  <span>Grand Total</span>
                  <span>₹{grandTotal}</span>
                </div>
              </div>

              {/* Delivery Slot Selector */}
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
                  <Clock className="h-3.5 w-3.5 text-emerald-600" />
                  Delivery Slot
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {DELIVERY_SLOTS.map((slot) => {
                    const active = deliverySlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setDeliverySlot(slot)}
                        className={`px-2 py-2 rounded-lg text-[11px] font-semibold border transition-colors text-center ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={handlePlaceOrder}
                disabled={placingOrder}
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition-colors disabled:opacity-60"
              >
                {placingOrder ? 'Placing Order...' : `Place Instant Order • ₹${grandTotal}`}
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
