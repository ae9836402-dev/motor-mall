// رسوم SVG بسيطة بدون مكتبات.
const make = (name, attrs, ...children) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.append(...children);
  return node;
};
export function lineChart(points, label) {
  const top = Math.max(1, ...points.map((p) => p.value));
  const x = (i) => 30 + (i * 560) / Math.max(1, points.length - 1);
  const y = (v) => 150 - (v / top) * 130;
  const text = (tx, ty, value, anchor) => { const n = make('text', { x: tx, y: ty, 'font-size': 11, fill: 'currentColor', 'text-anchor': anchor }); n.textContent = value; return n; };
  return make('svg', { viewBox: '0 0 600 175', role: 'img', 'aria-label': label, class: 'chart' },
    make('path', { d: 'M30 20V150H590', fill: 'none', stroke: 'currentColor', 'stroke-opacity': '.2' }),
    make('polyline', { points: points.map((p, i) => `${x(i)},${y(p.value)}`).join(' '), fill: 'none', stroke: '#c8102e', 'stroke-width': 3 }),
    ...points.map((p, i) => make('circle', { cx: x(i), cy: y(p.value), r: 3, fill: '#c8102e' }, (() => { const n = make('title', {}); n.textContent = `${p.label}: ${p.value}`; return n; })())),
    text(26, 24, Math.round(top), 'end'), text(30, 168, points[0]?.label ?? '', 'start'), text(590, 168, points.at(-1)?.label ?? '', 'end'));
}
export function donut(parts, label) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  let used = 0;
  const circle = (color, share, offset) => make('circle', { cx: 60, cy: 60, r: 45, fill: 'none', stroke: color, 'stroke-width': 18, pathLength: 100, 'stroke-dasharray': `${share} ${100 - share}`, 'stroke-dashoffset': -offset });
  const rings = parts.filter((p) => p.value).map((p) => { const share = (p.value / total) * 100; const ring = circle(p.color, share, used); used += share; return ring; });
  const center = make('text', { x: 60, y: 66, 'text-anchor': 'middle', 'font-size': 18, fill: 'currentColor' });
  center.textContent = total;
  return make('svg', { viewBox: '0 0 120 120', role: 'img', 'aria-label': label, class: 'donut' }, ...(rings.length ? rings : [circle('#8884', 100, 0)]), center);
}
