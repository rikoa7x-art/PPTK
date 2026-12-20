"use strict";
/* =====================================================================
   Tertib PPTK — service worker.
   Menyimpan aset aplikasi sendiri supaya halaman terbuka offline
   sesudah kunjungan pertama. TIDAK menyimpan dan tidak mengirim data
   PPTK ke mana pun: data kegiatan hanya ada di localStorage browser
   dan tidak pernah melewati jaringan.

   Naikkan VERSI_CACHE setiap kali aset berubah; cache lama berawalan
   "tertib-pptk-" dibersihkan saat service worker baru aktif.
   ===================================================================== */
var VERSI_CACHE = "v3.0.1";
var NAMA_CACHE = "tertib-pptk-" + VERSI_CACHE;
var ASET = [
  "./",
  "./index.html",
  "./assets/css/app.css",
  "./assets/js/data-template.js",
  "./assets/js/app.js",
  "./assets/js/pwa.js",
  "./assets/img/logo.svg",
  "./assets/img/favicon.svg",
  "./assets/img/icon-192.png",
  "./assets/img/icon-512.png",
  "./manifest.webmanifest"
];

self.addEventListener("install", function(e){
  e.waitUntil(
    caches.open(NAMA_CACHE)
      .then(function(c){ return c.addAll(ASET); })
      .then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys().then(function(nama){
      return Promise.all(nama
        .filter(function(n){ return n.indexOf("tertib-pptk-") === 0 && n !== NAMA_CACHE; })
        .map(function(n){ return caches.delete(n); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function(e){
  var req = e.request;
  if(req.method !== "GET") return;
  var url = new URL(req.url);
  if(url.origin !== self.location.origin) return; /* aset sendiri saja */

  if(req.mode === "navigate"){
    /* Halaman: jaringan dulu supaya pembaruan cepat sampai,
       cache kalau sedang tidak ada sinyal. */
    e.respondWith(
      fetch(req).then(function(res){
        var salinan = res.clone();
        caches.open(NAMA_CACHE).then(function(c){ c.put("./index.html", salinan); });
        return res;
      }).catch(function(){
        return caches.match("./index.html").then(function(r){ return r || caches.match("./"); });
      })
    );
    return;
  }

  /* Aset: cache dulu (cepat dan offline), lalu segarkan di belakang. */
  e.respondWith(
    caches.match(req).then(function(cached){
      var jaringan = fetch(req).then(function(res){
        if(res && res.ok){
          var salinan = res.clone();
          caches.open(NAMA_CACHE).then(function(c){ c.put(req, salinan); });
        }
        return res;
      }).catch(function(){ return cached; });
      return cached || jaringan;
    })
  );
});
