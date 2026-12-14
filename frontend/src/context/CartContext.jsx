import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const CartContext = createContext(null);
const STORAGE_KEY = "dapit_cart";

const readCart = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && item.productId && Number(item.quantity) > 0)
      .map((item) => ({
        ...item,
        lineId: item.lineId || String(item.productId),
        addOnIds: Array.isArray(item.addOnIds) ? item.addOnIds : [],
        addOnNames: Array.isArray(item.addOnNames) ? item.addOnNames : [],
        sugarLevel: item.sugarLevel || null,
      }));
  } catch {
    return [];
  }
};

const buildLineId = (productId, sizeId, addOnIds, sugarLevel) =>
  `${productId}|${sizeId || ""}|${[...(addOnIds || [])].sort((a, b) => a - b).join("+")}|${sugarLevel || ""}`;

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const add = useCallback((product, quantity = 1, notes = "", selection = {}) => {
    if (!product?.id) return;
    const size = selection.size || null;
    const addOns = selection.addOns || [];
    const sugarLevel = selection.sugarLevel || null;
    const addOnIds = addOns.map((addOn) => addOn.id);
    const addOnNames = addOns.map((addOn) => addOn.name);
    const addOnTotal = addOns.reduce((sum, addOn) => sum + Number(addOn.price || 0), 0);
    const sizeAdjustment = Number(size?.priceAdjustment || 0);
    const unitPrice = Number(product.price) + sizeAdjustment + addOnTotal;
    const lineId = buildLineId(product.id, size?.id, addOnIds, sugarLevel);

    setItems((current) => {
      const existing = current.find((item) => item.lineId === lineId);
      if (existing) {
        return current.map((item) =>
          item.lineId === lineId
            ? {
                ...item,
                quantity: Math.min(50, item.quantity + quantity),
                notes: notes || item.notes,
                price: unitPrice,
                name: product.name,
                imageUrl: product.imageUrl,
              }
            : item
        );
      }
      return [
        ...current,
        {
          lineId,
          productId: product.id,
          name: product.name,
          basePrice: Number(product.price),
          price: unitPrice,
          imageUrl: product.imageUrl,
          quantity: Math.min(50, Math.max(1, quantity)),
          notes,
          sizeId: size?.id || null,
          sizeName: size?.name || null,
          sizeAdjustment,
          addOnIds,
          addOnNames,
          addOnTotal,
          sugarLevel,
        },
      ];
    });
  }, []);

  const setQuantity = useCallback((lineId, quantity) => {
    const next = Math.max(0, Math.min(50, Number(quantity) || 0));
    setItems((current) =>
      next === 0
        ? current.filter((item) => item.lineId !== lineId)
        : current.map((item) => (item.lineId === lineId ? { ...item, quantity: next } : item))
    );
  }, []);

  const setNotes = useCallback((lineId, notes) => {
    setItems((current) =>
      current.map((item) => (item.lineId === lineId ? { ...item, notes } : item))
    );
  }, []);

  const remove = useCallback((lineId) => {
    setItems((current) => current.filter((item) => item.lineId !== lineId));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const count = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [items]
  );
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0),
    [items]
  );

  const value = useMemo(
    () => ({ items, add, setQuantity, setNotes, remove, clear, count, subtotal }),
    [items, add, setQuantity, setNotes, remove, clear, count, subtotal]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}
