const CACHE = 'bball-v14';
const ASSETS = [
  './', './index.html', './styles.css', './app.js', './manifest.json', './icons/icon.svg',
  './icons/logo.png', './icons/workout.png', './icons/add.png', './icons/exercises.png',
  './icons/profile.png', './icons/profile-girl.png', './icons/calendar.png', './icons/stats.png', './icons/target.png',
  './icons/timer.png', './icons/settings.png',
  './icons/nav-workout-off.png', './icons/nav-workout-on.png',
  './icons/nav-exercises-off.png', './icons/nav-exercises-on.png',
  './icons/nav-timer-off.png', './icons/nav-timer-on.png',
  './icons/nav-stats-off.png', './icons/nav-stats-on.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request).then(resp => {
      if (e.request.method === 'GET' && resp.ok) {
        const copy = resp.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return resp;
    }).catch(() => caches.match('./index.html')))
  );
});
