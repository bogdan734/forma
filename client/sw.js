// Приложение открывается без сети. Список файлов и номер сборки подставляет scripts/build.mjs
const FILES = [], NAME = 'forma-' + '0', KEEP = 'forma-keep';
addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(a => Promise.all(a.filter(k => k !== NAME && k !== KEEP).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.pathname.startsWith('/api/')) return;
  // Страницу берём свежую, а из памяти только когда сети нет. Остальное меняется вместе с номером сборки
  if (e.request.mode === 'navigate') return e.respondWith(fetch(e.request).catch(() => caches.match('./')));
  // Шрифты и модель для камеры большие: качаем один раз. У чужих шрифтов ответ непрозрачный, ошибку в нём не видно
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) || u.pathname.startsWith('/app/pose/')) return e.respondWith(caches.open(KEEP).then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok || n.type === 'opaque') c.put(e.request, n.clone()); return n }))));
  if (u.origin === location.origin) e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
