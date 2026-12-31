// صفحة الاستقبال: تحميل التصميم وأنيميشنه، وتنضيفه لما المستخدم يسيب الصفحة.
import { el } from '../../core/dom.js';
import { carPicker, years, condSelect, labels } from '../../core/cars.js';
import * as arabic from './markup.js';
import * as english from './markup-en.js';

const loaded = new Map();
const script = (src) => {
  if (!loaded.has(src)) loaded.set(src, new Promise((res, rej) => document.head.append(el('script', { src, async: false, onload: res, onerror: () => { loaded.delete(src); rej(new Error(src)); } }))));
  return loaded.get(src);
};
const parse = (html) => {
  const box = el('div', { className: 'lp' });
  box.append(...new DOMParser().parseFromString(html, 'text/html').body.childNodes);
  return box;
};

function animate(root) {
  let lenis, tick;
  const ctx = gsap.context(() => {
 gsap.registerPlugin(ScrollTrigger);
 if(window.Lenis){lenis=new Lenis();lenis.on('scroll',ScrollTrigger.update);tick=t=>lenis.raf(t*1000);gsap.ticker.add(tick);gsap.ticker.lagSmoothing(0)}
 gsap.from('.in',{y:50,opacity:0,stagger:.15,duration:1,ease:'power3.out'});
 gsap.from('#car',{x:-200,opacity:0,duration:1.4,ease:'power3.out'});
 const s={trigger:'.hero',start:'top top',end:'bottom top',scrub:1};
 gsap.to('.wheel',{rotation:-720,transformOrigin:'50% 50%',scrollTrigger:s});
 gsap.to('#road',{strokeDashoffset:-400,scrollTrigger:s});
 gsap.to('#car',{x:-90,scrollTrigger:s});
 gsap.utils.toArray('.spin').forEach(e=>gsap.to(e,{rotation:360,svgOrigin:'100 100',duration:14,repeat:-1,ease:'none'}));
 const tr=document.querySelector('.track'),d=()=>Math.max(0,tr.scrollWidth-innerWidth);
 gsap.to(tr,{x:()=>(document.documentElement.dir==='rtl'?1:-1)*d(),ease:'none',scrollTrigger:{trigger:'.pin',start:'top 60px',end:()=>'+='+d(),pin:true,scrub:1,invalidateOnRefresh:true}});
 gsap.utils.toArray('.stop,.row,.tile,h2').forEach(e=>gsap.from(e,{y:60,opacity:0,duration:.8,scrollTrigger:{trigger:e,start:'top 88%'}}));
 gsap.fromTo('#needle',{rotation:0,svgOrigin:'200 200'},{rotation:165,svgOrigin:'200 200',scrollTrigger:{start:0,end:600,scrub:1}});
 gsap.to('#mq',{xPercent:-50,duration:22,repeat:-1,ease:'none'});
 const p=document.getElementById('say');
 p.innerHTML=p.textContent.split(' ').map(w=>'<span>'+w+'</span>').join(' ');
 gsap.from('#say span',{opacity:.12,stagger:.1,scrollTrigger:{trigger:p,start:'top 80%',end:'bottom 45%',scrub:true}});
 gsap.from('.pt',{y:i=>i%2?-160:160,rotation:i=>i%2?90:-90,opacity:0,stagger:.1,scrollTrigger:{trigger:'.parts',start:'top 95%',end:'center 55%',scrub:1}});
 gsap.utils.toArray('.spin2').forEach(e=>gsap.to(e,{rotation:360,svgOrigin:'50 50',duration:12,repeat:-1,ease:'none'}));
 gsap.to('#drv',{y:()=>document.querySelector('.road').offsetHeight-70,ease:'none',scrollTrigger:{trigger:'.road',start:'top center',end:'bottom center',scrub:.5,invalidateOnRefresh:true}});
  }, root);
  document.fonts.ready.then(() => root.isConnected && ScrollTrigger.refresh());
  return () => { ctx.revert(); if (lenis) { gsap.ticker.remove(tick); lenis.destroy(); } };
}

export function landing(sections, cars, lang) {
  const { top, rest } = lang === 'en' ? english : arabic;
  if (!document.querySelector('link[data-lp]')) document.head.append(el('link', { rel: 'stylesheet', href: '/modules/home/landing.css', 'data-lp': '' }));
  const head = parse(top), tail = parse(rest);
  const live = el('div', { className: 'live' });
  const root = el('div', {}, head, live, tail);
  Promise.resolve(sections).then((list) => { live.append(...list.filter(Boolean)); globalThis.ScrollTrigger?.refresh(); });
  const form = head.querySelector('form');
  let { make, model } = carPicker([], lang);
  const year = years(labels(lang).year), cond = condSelect(lang);
  form.querySelector('button').before(make, model, year, cond);
  Promise.resolve(cars).then((list) => {
    const next = carPicker(list ?? [], lang);
    make.replaceWith(next.make); model.replaceWith(next.model); ({ make, model } = next);
  });
  form.onsubmit = (e) => { e.preventDefault(); location.hash = `#/parts?${new URLSearchParams({ q: form.q.value, make: make.value, model: model.value, year: year.value, cond: cond.value })}`; };
  root.querySelectorAll('[data-find]').forEach((a) => { a.onclick = (e) => { e.preventDefault(); head.querySelector('#find').scrollIntoView({ behavior: 'smooth', block: 'center' }); }; });

  let stop, left = false;
  addEventListener('hashchange', () => { left = true; stop?.(); }, { once: true });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    Promise.all(['gsap.min', 'ScrollTrigger.min', 'lenis.min'].map((n) => script(`/vendor/${n}.js`))).then(() => {
      let tries = 0;
      const start = () => { if (left) return; if (root.isConnected) stop = animate(root); else if (tries++ < 600) requestAnimationFrame(start); };
      start();
    }).catch(console.warn); // الصفحة تفضل شغالة من غير أنيميشن
  }
  return root;
}
