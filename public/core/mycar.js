// عربية المستخدم المحفوظة على جهازه، علشان تتملى لوحدها في الطلبات والبحث.
const KEY = 'mycar';
export function myCar() { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } }
export function setMyCar(car) { try { if (car) localStorage.setItem(KEY, JSON.stringify(car)); else localStorage.removeItem(KEY); } catch { /* التخزين مقفول */ } }
