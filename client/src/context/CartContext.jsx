import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { apiFetch } from '../lib/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

const CART_KEY = 'baali-cart-v1';
const DEFAULT_SETTINGS = { freeDeliveryThreshold: 499, deliveryFee: 49, gstPercentage: 0 };

const parseFinite = (val, fallback) => {
  if (val === undefined || val === null || val === '') return fallback;
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
};

const readCart = () => {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const toCartItem = (product, qty = 1) => ({
  id: product.id || product.slug,
  productId: product.productId || (product._id ? String(product._id) : null),
  slug: product.slug || product.id,
  name: product.name,
  nameHi: product.nameHi || '',
  price: product.price,
  mrp: product.mrp ?? product.price,
  image: product.image || product.images?.[0]?.url || '',
  stock: product.stock,
  qty,
});

const mapServerCartItems = (serverItems = []) =>
  serverItems
    .filter((entry) => entry.product)
    .map((entry) => ({
      id: entry.product.slug || String(entry.product._id),
      productId: String(entry.product._id),
      slug: entry.product.slug || String(entry.product._id),
      name: entry.product.name,
      nameHi: entry.product.nameHi || '',
      price: entry.product.price,
      mrp: entry.product.mrp ?? entry.product.price,
      image: entry.product.image || entry.product.images?.[0]?.url || '',
      stock: entry.product.stock,
      qty: entry.quantity,
    }));

export function CartProvider({ children }) {
  const { isAuthenticated, token } = useAuth();
  const [items, setItems] = useState(readCart);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const prevTokenRef = useRef(token);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  useEffect(() => {
    let cancelled = false;
    apiFetch('/api/settings')
      .then((res) => {
        if (cancelled || !res?.data) return;
        setSettings({
          freeDeliveryThreshold: parseFinite(res.data.freeDeliveryThreshold, 499),
          deliveryFee: Number(res.data.deliveryFee) || 0,
          gstPercentage: parseFinite(res.data.gstPercentage, 0),
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const prevToken = prevTokenRef.current;
    prevTokenRef.current = token;

    if (!isAuthenticated || !token) {
      if (prevToken && !token) {
        setItems([]);
        try {
          localStorage.removeItem(CART_KEY);
        } catch {
          // ignore storage errors
        }
      }
      return;
    }

    const justLoggedIn = !prevToken && Boolean(token);
    const guestItems = justLoggedIn
      ? itemsRef.current.filter((item) => item.productId && item.qty > 0)
      : [];

    let cancelled = false;
    (async () => {
      try {
        if (guestItems.length > 0) {
          for (const guestItem of guestItems) {
            if (cancelled) return;
            await apiFetch('/api/cart', {
              method: 'POST',
              token,
              body: JSON.stringify({
                productId: guestItem.productId,
                quantity: guestItem.qty,
              }),
            }).catch(() => {});
          }
        }
        const res = await apiFetch('/api/cart', { token });
        if (cancelled || !res?.data?.items) return;
        if (res.data.items.length > 0 || guestItems.length > 0) {
          setItems(mapServerCartItems(res.data.items));
        }
      } catch {
        // ignore transient sync error
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, token]);

  const showToast = useCallback((message, type = 'success') => {
    clearTimeout(toastTimer.current);
    setToast({ message, type, key: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const addItem = useCallback((product, qty = 1) => {
    const productId = product.productId || (product._id ? String(product._id) : null);
    setItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        const nextQty = Math.min(existing.qty + qty, product.stock ?? existing.stock ?? 99);
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: nextQty, productId: item.productId || productId } : item
        );
      }
      return [...prev, toCartItem(product, Math.min(qty, product.stock ?? 99))];
    });

    if (isAuthenticated && token && productId) {
      apiFetch('/api/cart', {
        method: 'POST',
        token,
        body: JSON.stringify({ productId, quantity: qty }),
      }).catch(() => {});
    }

    showToast(`${product.nameHi || product.name} कार्ट में जोड़ा गया`);
  }, [isAuthenticated, token, showToast]);

  const removeItem = useCallback((id) => {
    const target = itemsRef.current.find((item) => item.id === id);
    setItems((prev) => prev.filter((item) => item.id !== id));
    if (isAuthenticated && token && target?.productId) {
      apiFetch(`/api/cart/${target.productId}`, { method: 'DELETE', token }).catch(() => {});
    }
  }, [isAuthenticated, token]);

  const updateQty = useCallback((id, qty) => {
    const target = itemsRef.current.find((item) => item.id === id);
    const max = target?.stock ?? 99;
    const clamped = Math.min(Math.max(qty, 0), max);

    setItems((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          return { ...item, qty: Math.min(Math.max(qty, 0), item.stock ?? 99) };
        })
        .filter((item) => item.qty > 0)
    );

    if (isAuthenticated && token && target?.productId) {
      if (clamped <= 0) {
        apiFetch(`/api/cart/${target.productId}`, { method: 'DELETE', token }).catch(() => {});
      } else {
        apiFetch(`/api/cart/${target.productId}`, {
          method: 'PUT',
          token,
          body: JSON.stringify({ quantity: clamped }),
        }).catch(() => {});
      }
    }
  }, [isAuthenticated, token]);

  const clearCart = useCallback(() => {
    setItems([]);
    if (isAuthenticated && token) {
      apiFetch('/api/cart', { method: 'DELETE', token }).catch(() => {});
    }
  }, [isAuthenticated, token]);

  const freeShippingThreshold = parseFinite(settings.freeDeliveryThreshold, 499);
  const configuredDeliveryFee = Number(settings.deliveryFee) || 0;
  const gstPercentage = parseFinite(settings.gstPercentage, 0);

  const totalItems = useMemo(() => items.reduce((sum, item) => sum + item.qty, 0), [items]);
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.qty, 0),
    [items]
  );
  const grossSubtotal = useMemo(
    () => items.reduce((sum, item) => sum + (item.mrp ?? item.price) * item.qty, 0),
    [items]
  );
  const savings = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + Math.max((item.mrp ?? item.price) - item.price, 0) * item.qty,
        0
      ),
    [items]
  );
  const shipping =
    subtotal === 0 || grossSubtotal >= freeShippingThreshold ? 0 : configuredDeliveryFee;
  const gstAmount = Math.round(subtotal * gstPercentage) / 100;
  const total = Math.round((subtotal + shipping + gstAmount + Number.EPSILON) * 100) / 100;

  const value = useMemo(
    () => ({
      items,
      totalItems,
      subtotal,
      grossSubtotal,
      savings,
      shipping,
      deliveryFee: configuredDeliveryFee,
      gstPercentage,
      gstAmount,
      total,
      freeShippingThreshold,
      isCartOpen,
      openCart,
      closeCart,
      addItem,
      removeItem,
      updateQty,
      clearCart,
      toast,
      showToast,
    }),
    [
      items,
      totalItems,
      subtotal,
      grossSubtotal,
      savings,
      shipping,
      configuredDeliveryFee,
      gstPercentage,
      gstAmount,
      total,
      freeShippingThreshold,
      isCartOpen,
      openCart,
      closeCart,
      addItem,
      removeItem,
      updateQty,
      clearCart,
      toast,
      showToast,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
}
