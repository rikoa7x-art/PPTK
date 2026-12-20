"use strict";
/* =====================================================================
   Tertib PPTK — pendaftaran service worker (PWA/offline).

   Hanya didaftarkan di https atau localhost. Dari file:// aplikasi
   tetap jalan penuh tanpa service worker, dan tidak ada error di
   konsol. Kegagalan mendaftar tidak pernah mengganggu aplikasi:
   offline hanyalah bonus, data tetap di localStorage.
   ===================================================================== */
function bolehDaftarSw(protokol, host){
  return protokol === "https:" ||
         host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}
if(typeof navigator !== "undefined" && "serviceWorker" in navigator &&
   typeof location !== "undefined" && bolehDaftarSw(location.protocol, location.hostname)){
  window.addEventListener("load", function(){
    /* Jalur relatif terhadap halaman, jadi benar juga di subfolder
       GitHub Pages (nama-pengguna.github.io/nama-repo/). */
    navigator.serviceWorker.register("sw.js").catch(function(){ /* diam saja */ });
  });
}
