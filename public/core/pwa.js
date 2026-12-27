// لو التسجيل وقع، الموقع يشتغل عادي.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch((error) => console.error(error));
