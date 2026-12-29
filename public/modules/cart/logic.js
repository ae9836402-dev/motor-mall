const KEY = 'cart';
export const clampQty = (q) => Math.min(99, Math.max(1, Math.trunc(Number(q)) || 1));
export function read() {
  try {
    const items = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(items) ? items.filter((i) => typeof i?.id === 'string').map((i) => ({ id: i.id, qty: clampQty(i.qty) })) : [];
  } catch { return []; }
}
export function write(items) {
  try { localStorage.setItem(KEY, JSON.stringify(items)); globalThis.dispatchEvent?.(new Event('cart:changed')); return true; } catch { return false; }
}
export const add = (items, id) => (items.some((i) => i.id === id) ? items : [...items, { id, qty: 1 }]);
