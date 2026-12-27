import { el, page, card, field, param } from '../../core/dom.js';
import { words } from '../../core/i18n.js';
import { getFirebase } from '../../core/firebase.js';

async function published(fb) {
  const found = await fb.store.getDocs(fb.store.query(fb.store.collection(fb.db, 'posts'), fb.store.where('published', '==', true), fb.store.limit(50)));
  return found.docs.map((d) => ({ id: d.id, ...d.data() }));
}
const tile = (p) => el('a', { className: 'card', href: `#/post?id=${p.id}` }, el('strong', { textContent: p.title }));

async function list({ t }) {
  const fb = await getFirebase();
  const posts = fb ? await published(fb) : [];
  return page(t('blog.title'), t('blog.intro'), posts.length ? el('div', { className: 'grid' }, ...posts.map(tile)) : card(t('blog.none')));
}
async function show({ t }) {
  const fb = await getFirebase();
  const post = fb && param('id') ? (await fb.store.getDoc(fb.store.doc(fb.db, 'posts', param('id')))).data() : null;
  return post ? page(post.title, '', el('article', { className: 'card pre', textContent: post.body })) : page(t('notFound'), t('notFoundHint'));
}
async function section({ t }) {
  const fb = await getFirebase();
  const posts = fb ? (await published(fb)).slice(0, 3) : [];
  return posts.length ? el('section', {}, el('h2', { textContent: t('blog.title') }), el('div', { className: 'grid' }, ...posts.map(tile))) : null;
}

async function admin({ t }, fb) {
  const col = fb.store.collection(fb.db, 'posts');
  const editor = (id, post = {}) => {
    const title = el('input', { required: true, maxLength: 150, value: post.title ?? '' });
    const body = el('textarea', { required: true, rows: 12, maxLength: 20000, value: post.body ?? '' });
    const live = el('input', { type: 'checkbox', checked: post.published ?? false });
    const note = el('p', { role: 'status' });
    const write = el('button', { type: 'button', textContent: t('blog.ai'), onclick: async () => {
      if (!title.value.trim()) return title.focus();
      write.disabled = true;
      note.textContent = t('blog.writing');
      try {
        const res = await fetch('/api/ai-article', { method: 'POST', headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` }, body: JSON.stringify({ topic: title.value }) });
        if (!res.ok) throw new Error(`ai ${res.status}`);
        body.value = (await res.json()).text;
        live.checked = false; // المسودة تتراجع قبل النشر
        note.textContent = t('blog.review');
      } catch (error) { console.error(error); note.textContent = t('failed'); }
      write.disabled = false;
    } });
    const form = el('form', { className: 'card stack' }, field(t('blog.name'), title), write, field(t('blog.body'), body), field(t('blog.publish'), live), el('button', { type: 'submit', className: 'btn', textContent: t('blog.save') }), note);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = { title: title.value.trim(), body: body.value.trim(), published: live.checked };
      try {
        await (id ? fb.store.setDoc(fb.store.doc(fb.db, 'posts', id), data) : fb.store.addDoc(col, data));
        note.textContent = t('blog.saved');
        if (!id) form.reset();
      } catch (error) { console.error(error); note.textContent = t('failed'); }
    });
    return form;
  };
  const all = (await fb.store.getDocs(col)).docs;
  return el('div', {}, el('details', {}, el('summary', { textContent: t('blog.add') }), editor()),
    ...all.map((d) => el('details', {}, el('summary', { textContent: d.data().title }), editor(d.id, d.data()))));
}

export default {
  id: 'blog',
  routes: { '/blog': list, '/post': show },
  slots: {
    'home:sections': [{ order: 50, render: section }],
    footer: [{ order: 9, path: '/blog', label: 'blog.title' }],
    'admin:tabs': [{ order: 60, label: 'blog.title', render: admin }],
  },
  strings: words({ title: ['المدونة', 'Blog'], intro: ['مقالات صيانة وقطع غيار.', 'Car care and parts.'], none: ['لسه مفيش مقالات.', 'No articles yet.'], add: ['مقال جديد', 'New article'], name: ['العنوان أو الموضوع', 'Title or topic'], body: ['المقال', 'Article'], publish: ['منشور', 'Published'], ai: ['اكتب مسودة بالذكاء الاصطناعي', 'Draft with AI'], writing: ['جاري الكتابة…', 'Writing…'], review: ['راجع المسودة قبل النشر.', 'Review before publishing.'], save: ['حفظ', 'Save'], saved: ['تم الحفظ.', 'Saved.'] }),
};
