import { safely } from './safe.js';
// مسارات بالشكل #/path
export const parsePath = (hash) => '/' + String(hash).replace(/^#\/?/, '').split('?')[0].replace(/\/+$/, '');

// /part/x و /store/x و /c/x روابط حقيقية لمحركات البحث.
export const fromPath = (p) => (/^\/(part|store)\//.test(p) ? `/${p.split('/')[1]}` : /^\/c\//.test(p) ? '/parts' : '/');

export function startRouter({ routes, outlet, ctx, notFound, failed, onChange, guards = [] }) {
  let turn = 0;
  const render = async () => {
    const mine = ++turn, path = location.hash ? parsePath(location.hash) : fromPath(location.pathname);
    let stop = null;
    for (const g of guards) stop ??= await safely(() => g.check(ctx, path), null);
    const view = stop ?? await safely(async () => (await (routes.get(path) ?? notFound)(ctx)) ?? failed(ctx), null, 15000) ?? failed(ctx);
    if (mine !== turn) return; // المستخدم انتقل لصفحة تانية
    outlet.replaceChildren(view);
    onChange(path);
  };
  addEventListener('hashchange', render);
  render();
}
