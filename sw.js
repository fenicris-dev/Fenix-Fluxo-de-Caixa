/* Fênix | Fluxo de Caixa — service worker (v2.8): o app abre e funciona sem internet. */
var CACHE = 'fenix-fluxo-de-caixa-v2.8';
var CASCA = ['./', './index.html', './manifest.webmanifest', './Icon/icon-192.png', './Icon/icon-512.png', './Icon/icon-maskable-512.png', './Icon/apple-touch-icon.png', './Icon/favicon-64.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return Promise.all(CASCA.map(function (u) { return c.add(u).catch(function () {}); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('fenix-fluxo-de-caixa-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin === location.origin) {
    // navegação: rede primeiro (pega versão nova), cai para o cache sem internet
    if (r.mode === 'navigate') {
      e.respondWith(fetch(r).then(function (res) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put('./index.html', cp); }); return res; })
        .catch(function () { return caches.match('./index.html').then(function (m) { return m || caches.match('./'); }); }));
      return;
    }
    e.respondWith(caches.match(r).then(function (m) {
      var rede = fetch(r).then(function (res) { if (res && res.ok) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, cp); }); } return res; }).catch(function () { return m; });
      return m || rede;
    }));
    return;
  }
  // partes do Firebase (gstatic) guardadas para uso offline do Fênix Core
  if (/(^|\.)gstatic\.com$/.test(u.hostname) && u.pathname.indexOf('/firebasejs/') === 0) {
    e.respondWith(caches.match(r).then(function (m) {
      return m || fetch(r).then(function (res) { if (res && res.ok) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, cp); }); } return res; });
    }));
  }
});
