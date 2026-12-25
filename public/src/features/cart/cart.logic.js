// قواعد السلة
export function addItem(cart, partId, max) {
  const qty = cart.find((i) => i.partId === partId)?.qty ?? 0;
  if (qty >= max) return cart;
  return [...cart.filter((i) => i.partId !== partId), { partId, qty: qty + 1 }];
}
export const removeItem = (cart, partId) => cart.filter((i) => i.partId !== partId);
