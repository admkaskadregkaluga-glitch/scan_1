// Push-уведомления (OneSignal): их обработчики подключаются к этому же service worker.
// Если не получилось загрузить (нет сети при установке), приложение работает как обычно.
try { importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js'); } catch (e) {}

const CACHE = 'scanner-v45'; // менять при каждом обновлении index.html

const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/splash.png',
  // адреса должны совпадать с теми, что подключены в index.html
  'https://unpkg.com/@zxing/library@0.19.3',
  'https://cdn.jsdelivr.net/npm/tesseract.js@4/dist/tesseract.min.js'
];

self.addEventListener('install', e => {
  // каждый файл кладём отдельно: если одного нет (например, иконки), установка не падает
  e.waitUntil(
    caches.open(CACHE).then(c =>
      Promise.all(ASSETS.map(url => c.add(url).catch(() => {})))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const req = e.request;

  // POST и запросы в Apps Script не трогаем — отправку и очередь ведёт страница
  if (req.method !== 'GET') return;
  if (req.url.includes('script.google.com')) return;

  // Кэшируем только свои файлы и библиотеки с CDN. Чужие запросы (API «Аршина», OneSignal и т.п.)
  // не перехватываем: иначе в кэше застряли бы устаревшие ответы.
  const u = new URL(req.url);
  const own = u.origin === self.location.origin;
  const lib = /^(unpkg\.com|cdn\.jsdelivr\.net|cdn\.onesignal\.com)$/.test(u.hostname);
  if (!own && !lib) return;

  // Сначала кеш, потом сеть (с обновлением кеша в фоне)
  e.respondWith(
    caches.match(req).then(cached => {
      const network = fetch(req).then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => cached || Response.error());
      return cached || network;
    })
  );
});
