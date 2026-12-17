// Keeps the site and all its texts on the device so it works without a connection.
var V = "24";
var CACHE = "wh-" + V;
var DATA = ["wcf", "lc", "sc", "harmony", "psalter", "form-of-government", "directory-publick-worship",
  "directory-family-worship", "sum-of-saving-knowledge", "gebbie", "murray-minority-report"];
var PRECACHE = ["/", "/css/site.css?v=" + V, "/js/app.js?v=" + V, "/img/prc-emblem.png", "/img/logo.svg",
  "/manifest.webmanifest", "/img/icon-192.png", "/js/music.js?v=" + V, "/music/tuneInfos.json?v=" + V, "/music/recommendations.json?v=" + V].concat(DATA.map(function (d) { return "/data/" + d + ".json?v=" + V; }));

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(PRECACHE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname === "/version.json") return;
  if (req.mode === "navigate") {
    // Pages: newest from the network, the saved copy when offline.
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) { return hit || caches.match("/"); });
    }));
    return;
  }
  // Files and texts: the saved copy first (they are versioned), else fetch and save.
  e.respondWith(caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return res;
    });
  }));
});
