// زيارة واحدة لكل جلسة.
try {
  if (!sessionStorage.getItem('v')) { sessionStorage.setItem('v', '1'); fetch('/api/visit', { method: 'POST' }).catch(() => {}); }
} catch { /* التخزين مقفول */ }
