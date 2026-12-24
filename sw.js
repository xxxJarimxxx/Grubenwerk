// Grubenwerk – sw.js (Service Worker)
// Macht das Spiel offline spielbar: Alle Dateien werden zwischengespeichert.
// Mit Internet wird immer zuerst die neueste Version geholt (neue Abende kommen sofort an),
// ohne Internet nimmt das Spiel die gespeicherte Kopie.
// Neue Datei im Ordner js/? Dann hier in die Liste schreiben.
const CACHE = 'grubenwerk-v4';
const FILES = [
  './', './index.html', './css/style.css', './manifest.webmanifest',
  './fonts/alegreya-sans-500.woff2', './fonts/alegreya-sans-800.woff2',
  './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png', './icons/favicon-32.png',
  "./js/ansicht.js",
  "./js/anzeige.js",
  "./js/bauen.js",
  "./js/bergmann.js",
  "./js/daten.js",
  "./js/dorf-zeichnen.js",
  "./js/dorf.js",
  "./js/graben.js",
  "./js/hoehle.js",
  "./js/lager.js",
  "./js/licht.js",
  "./js/rucksack.js",
  "./js/schmelze.js",
  "./js/speichern.js",
  "./js/start.js",
  "./js/steuerung.js",
  "./js/treppen.js",
  "./js/aufzug.js",
  "./js/welt-zeichnen.js",
  "./js/welt.js",
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })                      // zuerst die neueste Version
      .then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))   // offline: gespeicherte Kopie
  );
});
