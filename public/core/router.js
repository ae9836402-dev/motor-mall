import { safely } from './safe.js';
// مسارات بالشكل #/path
export const parsePath = (hash) => '/' + String(hash).replace(/^#\/?/, '').split('?')[0].replace(/\/+$/, '');

export function startRouter({ routes, outlet, ctx, notFound, failed, onChange, guards = [] }) {
  let turn = 0;
  const render = async () => {
    const mine = ++turn, path = location.hash ? parsePath(location.hash) : location.pathname.match(/^\/(part|store)\//) ? `/${location.pathname.split('/')[1]}` : '/';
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
