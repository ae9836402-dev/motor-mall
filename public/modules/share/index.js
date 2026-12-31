// مشاركة القطعة.
import { el } from '../../core/dom.js';
import { words } from '../../core/i18n.js';

const render = ({ t }, id, part) => {
  const url = `${location.origin}/part/${id}`;
  const button = el('button', { type: 'button', textContent: t('share.button'), onclick: async () => {
    try {
      if (navigator.share) await navigator.share({ title: part?.title, url });
      else { await navigator.clipboard.writeText(url); button.textContent = t('share.copied'); }
    } catch { /* المستخدم لغى */ }
  } });
  const whatsapp = el('a', { className: 'btn', target: '_blank', rel: 'noopener', textContent: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(`${part?.title ?? ''} ${url}`)}` });
  return el('div', { className: 'filters' }, button, whatsapp);
};

export default {
  id: 'share',
  requires: ['parts'],
  slots: { 'part:sections': [{ order: 1, render }] },
  strings: words({ button: ['شارك القطعة', 'Share'], copied: ['اتنسخ الرابط', 'Link copied'] }),
};
