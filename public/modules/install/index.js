// زرار «ثبّت التطبيق» (أندرويد وكروم)، وخطوات للآيفون.
import { el } from '../../core/dom.js';
import { words } from '../../core/i18n.js';

let prompt = null;
globalThis.addEventListener?.('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

const render = ({ t }) => {
  if (standalone() || (!prompt && !ios())) return null;
  return el('button', { type: 'button', className: 'icon', textContent: '⬇', title: t('install.button'), 'aria-label': t('install.button'), onclick: async () => {
    if (prompt) { prompt.prompt(); prompt = null; return; }
    const dialog = el('dialog', { className: 'authcard' }, el('p', { textContent: t('install.ios') }), el('button', { type: 'button', className: 'btn', textContent: t('install.ok'), onclick: () => dialog.remove() }));
    document.body.append(dialog); dialog.showModal();
  } });
};

export default {
  id: 'install',
  slots: { 'header:icons': [{ order: 5, render }] },
  strings: words({ button: ['ثبّت التطبيق', 'Install app'], ios: ['من زرار المشاركة في Safari اختار «إضافة إلى الشاشة الرئيسية».', 'In Safari, tap Share then "Add to Home Screen".'], ok: ['تمام', 'OK'] }),
};
