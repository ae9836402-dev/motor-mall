export function checkPart({ title, price, stock }) {
  if (title.trim().length < 3) return 'errTitle';
  if (!(price > 0)) return 'errPrice';
  if (!Number.isInteger(stock) || stock < 0) return 'errStock';
  return null;
}
export function filterParts(parts, { q = '', cat = '', store = '', sort = '' }) {
  const needle = q.trim().toLowerCase();
  const found = parts.filter((p) => (!cat || p.category === cat) && (!store || p.storeId === store)
    && (!needle || `${p.title} ${p.sub} ${p.description}`.toLowerCase().includes(needle)));
  if (sort === 'cheap') found.sort((a, b) => a.price - b.price);
  if (sort === 'costly') found.sort((a, b) => b.price - a.price);
  return found;
}
