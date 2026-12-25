// التنقل بين الصفحات: #/الصفحة/الرقم
import { el } from './dom.js';
export const pathFromHash = (hash) => hash.replace(/^#/, '') || '/';

export function startRouter(routes, root) {
  let latest = 0;
  const render = async () => {
    const turn = ++latest;
    const [, name = '', id] = pathFromHash(location.hash).split('/');
    const page = routes[`/${name}`] ?? routes['/'];
    let view;
    try { view = await page(id); }
    catch (error) {
      console.error(error);
      view = el('p', { className: 'block', textContent: 'الصفحة ماحملتش. راجع إعدادات Firebase والاتصال.' });
    }
    if (turn === latest) root.replaceChildren(view);
  };
  addEventListener('hashchange', render);
  render();
}
