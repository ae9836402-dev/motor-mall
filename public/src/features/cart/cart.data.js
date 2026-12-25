// السلة محفوظة على جهاز العميل
const KEY = 'cart';
export function readCart() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? []; } catch { return []; }
}
export const writeCart = (cart) => localStorage.setItem(KEY, JSON.stringify(cart));
