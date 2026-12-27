// نفس الحساب في firestore.rules.
export function price(part, qty, coupon) {
  const gross = part.price * qty;
  if (!coupon || coupon.ownerId !== part.ownerId) return { total: gross };
  const discount = Math.round(gross * coupon.percent) / 100;
  return { total: gross - discount, discount, coupon: coupon.code };
}

