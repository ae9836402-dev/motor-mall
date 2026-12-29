// بناء العناصر بدون innerHTML، لمنع حقن الأكواد.
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key in node) node[key] = value; else node.setAttribute(key, value);
  }
  node.append(...children.filter((c) => c != null && c !== false));
  return node;
}

// كل صفحة: عنوان + سطر يشرح فايدتها + محتواها.
export const page = (title, intro, ...content) =>
  el('div', {}, el('header', { className: 'page-head' }, el('h1', { textContent: title }), el('p', { textContent: intro })), ...content);

export const param = (name) => new URLSearchParams(location.hash.split('?')[1]).get(name)
  ?? (location.hash ? null : (name === 'id' && location.pathname.match(/^\/(?:part|store)\/([A-Za-z0-9_-]+)$/)?.[1])
    || (name === 'cat' && location.pathname.match(/^\/c\/([a-z-]+)$/)?.[1]) || null);
export const card = (text) => el('p', { className: 'card', textContent: text });
export const field = (label, input) => el('label', {}, label, input);
