// تنبيه لما النت يقطع، ويختفي لما يرجع.
import { words } from '../../core/i18n.js';

if (globalThis.document) {
  const show = () => {
    let bar = document.querySelector('.offline');
    if (navigator.onLine) return bar?.remove();
    if (!bar) { bar = document.createElement('div'); bar.className = 'offline'; document.body.append(bar); }
    bar.textContent = document.documentElement.lang === 'en' ? 'No internet connection' : 'مفيش اتصال بالإنترنت';
  };
  addEventListener('online', show);
  addEventListener('offline', show);
}

export default { id: 'offline', strings: words({}) };
