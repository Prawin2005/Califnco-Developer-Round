import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { canAccessWholesalePricing } from '../constants/schema';

export function computeCartUnitPrice(item, isWholesale) {
  return isWholesale
    ? Number(item.wholesalePrice || 0)
    : Number(item.retailPrice || 0);
}

export function computeCartTotals(items, isWholesale) {
  let totalUnits = 0;
  let subtotal = 0;
  for (const item of items) {
    const qty = Number(item.quantity || 0);
    totalUnits += qty;
    subtotal += computeCartUnitPrice(item, isWholesale) * qty;
  }
  return { totalUnits, subtotal };
}

const CartContext = createContext(null);

export function CartProvider({ user, children }) {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const isWholesale = canAccessWholesalePricing(user);
  const storageKey = `califnco_cart_${user?.uid || 'anon'}`;

  useEffect(() => {
    let active = true;
    setLoaded(false);
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (!active) return;
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setItems(parsed.filter((it) => it && it.productId && it.quantity > 0));
          } else {
            setItems([]);
          }
        } else {
          setItems([]);
        }
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [storageKey]);

  const persist = useCallback(
    (nextItems) => {
      AsyncStorage.setItem(storageKey, JSON.stringify(nextItems)).catch(() => {});
    },
    [storageKey],
  );

  const addProduct = useCallback(
    (product, quantity = 1) => {
      if (!product?.isActive || Number(product.stock || 0) <= 0) {
        return `${product?.name || 'Product'} is currently out of stock.`;
      }
      if (quantity <= 0) return 'Quantity must be at least 1.';

      let errorMessage = null;
      setItems((prev) => {
        const idx = prev.findIndex((e) => e.productId === product.id);
        let next;
        if (idx >= 0) {
          const current = prev[idx];
          const nextQty = current.quantity + quantity;
          if (nextQty > product.stock) {
            errorMessage = `Only ${product.stock} unit(s) available in stock.`;
            return prev;
          }
          next = [...prev];
          next[idx] = { ...current, quantity: nextQty, stock: product.stock };
        } else {
          const clamped = Math.min(quantity, product.stock);
          next = [
            ...prev,
            {
              productId: product.id,
              name: product.name,
              category: product.category,
              imageUrl: product.imageUrl,
              retailPrice: Number(product.retailPrice || 0),
              wholesalePrice: Number(product.wholesalePrice || 0),
              stock: Number(product.stock || 0),
              quantity: clamped,
            },
          ];
        }
        persist(next);
        return next;
      });
      return errorMessage;
    },
    [persist],
  );

  const updateQuantity = useCallback(
    (productId, quantity) => {
      let errorMessage = null;
      setItems((prev) => {
        const idx = prev.findIndex((e) => e.productId === productId);
        if (idx < 0) return prev;
        if (quantity <= 0) {
          const next = prev.filter((e) => e.productId !== productId);
          persist(next);
          return next;
        }
        const current = prev[idx];
        if (current.stock > 0 && quantity > current.stock) {
          errorMessage = `Maximum ${current.stock} unit(s) available in stock.`;
          return prev;
        }
        const next = [...prev];
        next[idx] = { ...current, quantity };
        persist(next);
        return next;
      });
      return errorMessage;
    },
    [persist],
  );

  const removeItem = useCallback(
    (productId) => {
      setItems((prev) => {
        const next = prev.filter((e) => e.productId !== productId);
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const clearCart = useCallback(() => {
    setItems([]);
    persist([]);
  }, [persist]);

  const quantityOf = useCallback(
    (productId) => items.find((e) => e.productId === productId)?.quantity || 0,
    [items],
  );

  const { totalUnits, subtotal } = computeCartTotals(items, isWholesale);

  return (
    <CartContext.Provider
      value={{
        items,
        loaded,
        isEmpty: items.length === 0,
        isWholesale,
        totalUnits,
        subtotal,
        addProduct,
        updateQuantity,
        removeItem,
        clearCart,
        quantityOf,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
