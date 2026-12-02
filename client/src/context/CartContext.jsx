import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';

const CART_STORAGE_KEY = 'nutricart_cart';

const CartContext = createContext(null);

const readStoredCart = () => {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    // Filter out any legacy non-ObjectId mock entries cleanly
    return parsed.filter((item) => Boolean(item?._id) && !String(item._id).startsWith('prod_'));
  } catch {
    return [];
  }
};

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(readStoredCart);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const addItem = useCallback((product, qty = 1) => {
    const prodId = product?._id;
    if (!prodId) return;
    const addAmount = Math.max(1, Number(qty) || 1);

    setCartItems((prev) => {
      const idx = prev.findIndex((item) => item._id === prodId);
      const maxStock = typeof product.stock === 'number' ? product.stock : 99;
      if (maxStock <= 0) return prev;

      if (idx >= 0) {
        const next = [...prev];
        const updatedQty = Math.min(maxStock, next[idx].qty + addAmount);
        next[idx] = { ...next[idx], ...product, _id: prodId, productId: prodId, qty: updatedQty };
        return next;
      }

      return [
        ...prev,
        {
          ...product,
          _id: prodId,
          productId: prodId,
          qty: Math.min(maxStock, addAmount),
        },
      ];
    });
  }, []);

  const addMultipleItems = useCallback((itemsArray = []) => {
    if (!Array.isArray(itemsArray) || itemsArray.length === 0) return;

    setCartItems((prev) => {
      const map = new Map(prev.map((item) => [item._id, { ...item }]));

      for (const entry of itemsArray) {
        const product = entry?.product || entry;
        const prodId = product?._id || entry?.productId;
        if (!prodId) continue;
        const qtyToAdd = Math.max(1, Number(entry?.qty ?? entry?.quantity ?? 1) || 1);
        const maxStock = typeof product.stock === 'number' ? product.stock : 99;
        if (maxStock <= 0) continue;

        const existing = map.get(prodId);
        if (existing) {
          map.set(prodId, {
            ...existing,
            ...product,
            _id: prodId,
            productId: prodId,
            qty: Math.min(maxStock, existing.qty + qtyToAdd),
          });
        } else {
          map.set(prodId, {
            ...product,
            _id: prodId,
            productId: prodId,
            qty: Math.min(maxStock, qtyToAdd),
          });
        }
      }

      return Array.from(map.values());
    });
  }, []);

  const updateQty = useCallback((productId, newQty) => {
    const qtyNum = Number(newQty);
    setCartItems((prev) => {
      if (Number.isNaN(qtyNum) || qtyNum <= 0) {
        return prev.filter((item) => item._id !== productId && item.productId !== productId);
      }
      return prev.map((item) => {
        if (item._id !== productId && item.productId !== productId) return item;
        const maxStock = typeof item.stock === 'number' ? item.stock : 99;
        return { ...item, qty: Math.min(maxStock, Math.max(1, qtyNum)) };
      });
    });
  }, []);

  const removeItem = useCallback((productId) => {
    setCartItems((prev) =>
      prev.filter((item) => item._id !== productId && item.productId !== productId)
    );
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const derived = useMemo(() => {
    let totalItemsCount = 0;
    let totalAmount = 0;
    let totalProteinGrams = 0;

    for (const item of cartItems) {
      const q = item.qty || 0;
      totalItemsCount += q;
      totalAmount += (item.price || 0) * q;
      totalProteinGrams += (item.nutritionPerUnit?.proteinGrams || 0) * q;
    }

    return { totalItemsCount, totalAmount, totalProteinGrams };
  }, [cartItems]);

  const value = {
    cartItems,
    isDrawerOpen,
    ...derived,
    openDrawer,
    closeDrawer,
    addItem,
    addMultipleItems,
    updateQty,
    removeItem,
    clearCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
