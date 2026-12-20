"use strict";
/* =====================================================================
   Tertib PPTK v2 — Puskesmas Tanjungwangi (logika aplikasi)
   Alat kendali PPTK yang bekerja offline: kegiatan, RAB, checklist
   SPJ 20 dokumen, kendali pagu, matrix & schedule template, jadwal,
   10 dokumen cetak A4, backup JSON/CSV.

   Dimuat SESUDAH data-template.js (skrip klasik, tanpa build, jalan
   dari file:// dan GitHub Pages). Data tersimpan di localStorage
   browser ini dengan kunci yang sama sejak versi pertama
   (pptkTanjungwangiV1), jadi data lama langsung terbaca. Tidak ada
   backend, login, analitik, CDN, atau kiriman ke internet sama sekali.
   Cadangkan berkala lewat menu Backup & Data.

   Bukan aplikasi resmi Dinas Kesehatan atau Kementerian Kesehatan.
   ===================================================================== */

/* ---------------- Data ---------------- */
function dataAwal(){
  return {
    versi: 1,
    pengaturan: {
      namaPuskesmas: "UPTD Puskesmas Tanjungwangi",
      alamat: "Jl. Raya Tanjungwangi–Subang KM 05, Kecamatan Cijambe 41286",
      telepon: "", email: "",
      tahunAnggaran: String(new Date().getFullYear() + (new Date().getMonth() === 11 ? 1 : 0)),
      kapusNama: "", kapusNip: "", kapusJabatan: "Kepala UPTD Puskesmas Tanjungwangi",
      pptkNama: "", pptkNip: "", pptkJabatan: "Pejabat Pelaksana Teknis Kegiatan (PPTK)",
      bendaharaNama: "", bendaharaNip: "", bendaharaJabatan: "Bendahara Pengeluaran"
    },
    anggaran: [], kegiatan: [], backupTerakhir: ""
  };
}
var data = muatData();
function muatData(){
  try{
    var mentah = localStorage.getItem(KUNCI);
    if(!mentah) return dataAwal();
    var d = JSON.parse(mentah);
    if(!d || !Array.isArray(d.kegiatan) || !Array.isArray(d.anggaran)) return dataAwal();
    return normalisasiData(d);
  }catch(e){ return dataAwal(); }
}
/* Data dari localStorage atau berkas impor tidak dipercaya begitu saja:
   berkas bisa terpotong, diedit tangan, atau berasal dari versi lain.
   Semuanya dibentuk ulang ke bentuk yang dikenal aplikasi supaya satu
   baris rusak tidak membuat seluruh halaman kosong. Id dibatasi huruf,
   angka, - dan _ (id masuk ke handler inline, jadi id karangan dari
   berkas impor tidak boleh bisa menjadi kode), id ganda diganti, dan
   tautan anggaran mengikuti id barunya. Tanggal yang tidak ada di
   kalender dan angka negatif dikosongkan, bukan digeser atau ditebak. */
function teksAman(v){ return typeof v === "string" ? v : (typeof v === "number" && isFinite(v) ? String(v) : ""); }
function objekSaja(v){ return !!v && typeof v === "object" && !Array.isArray(v); }
function idAman(v, terpakai){
  var s = teksAman(v);
  if(!/^[A-Za-z0-9_-]+$/.test(s) || terpakai[s]){ do{ s = uid(); }while(terpakai[s]); }
  terpakai[s] = 1; return s;
}
function tanggalAman(v){ v = teksAman(v); return keTanggal(v) ? v : ""; }
function takNegatif(v){ v = teksAman(v); return v && angka(v) < 0 ? "" : v; }
function normalisasiData(d){
  var hasil = dataAwal();
  var p = objekSaja(d.pengaturan) ? d.pengaturan : {};
  Object.keys(hasil.pengaturan).forEach(function(n){
    if(typeof p[n] === "string" || typeof p[n] === "number") hasil.pengaturan[n] = teksAman(p[n]);
  });
  hasil.backupTerakhir = (typeof d.backupTerakhir === "string" &&
    keTanggal(d.backupTerakhir.slice(0,10))) ? d.backupTerakhir : "";
  var petaAnggaran = {}, terpakaiA = {};
  hasil.anggaran = (Array.isArray(d.anggaran) ? d.anggaran : []).filter(objekSaja).map(function(a){
    var lama = teksAman(a.id);
    var baru = {id:idAman(a.id, terpakaiA), subkegiatan:teksAman(a.subkegiatan),
      sumber:teksAman(a.sumber), kodeRekening:teksAman(a.kodeRekening),
      pagu:takNegatif(a.pagu), catatan:teksAman(a.catatan), contoh:!!a.contoh};
    if(lama && !petaAnggaran[lama]) petaAnggaran[lama] = baru.id;
    return baru;
  });
  var terpakaiK = {};
  hasil.kegiatan = (Array.isArray(d.kegiatan) ? d.kegiatan : []).filter(objekSaja).map(function(a){
    var k = {id:idAman(a.id, terpakaiK)};
    ["nama","subkegiatan","klaster","program","sumber","kodeRekening","jam","desa","lokasi",
     "sasaran","jumlahSasaran","tujuan","output","latarBelakang","caraPelaksanaan","pj","catatan",
     "nomorSuratTugas","penerimaKuitansi","penyedia","dasarPesanan","lapPelaksanaan","lapHasil",
     "lapMasalah","lapTindakLanjut"].forEach(function(n){ k[n] = teksAman(a[n]); });
    k.anggaranId = petaAnggaran[teksAman(a.anggaranId)] || "";
    k.tanggal = tanggalAman(a.tanggal);
    k.tanggalSuratTugas = tanggalAman(a.tanggalSuratTugas);
    k.tanggalDiserahkan = tanggalAman(a.tanggalDiserahkan);
    k.nilaiManual = takNegatif(a.nilaiManual);
    k.statusManual = STATUS_MANUAL.indexOf(a.statusManual) >= 0 ? a.statusManual : "";
    k.contoh = !!a.contoh;
    if(teksAman(a.asal)) k.asal = teksAman(a.asal);
    k.petugas = (Array.isArray(a.petugas) ? a.petugas : []).filter(objekSaja).map(function(x){
      var pajak = teksAman(x.pajak);
      if(pajak && (angka(pajak) < 0 || angka(pajak) > 100)) pajak = "";
      return {nama:teksAman(x.nama), nip:teksAman(x.nip), jabatan:teksAman(x.jabatan),
        peran:teksAman(x.peran), jumlah:takNegatif(x.jumlah), pajak:pajak};
    });
    k.rab = (Array.isArray(a.rab) ? a.rab : []).filter(objekSaja).map(function(x){
      return {uraian:teksAman(x.uraian), volume:takNegatif(x.volume), satuan:teksAman(x.satuan),
        harga:takNegatif(x.harga), dasar:teksAman(x.dasar)};
    });
    var c = Array.isArray(a.checklist) ? a.checklist : [];
    k.checklist = DOKUMEN_SPJ.map(function(_, i){
      var x = objekSaja(c[i]) ? c[i] : {};
      return {status:["Belum","Ada","Tidak perlu"].indexOf(x.status) >= 0 ? x.status : "Belum",
        catatan:teksAman(x.catatan)};
    });
    return k;
  });
  return hasil;
}
var _simpanGagal = false;
function simpan(){
  try{ localStorage.setItem(KUNCI, JSON.stringify(data)); _simpanGagal = false; return true; }
  catch(e){
    /* Tandai, supaya pesan "tersimpan" dari pemanggilnya tidak menimpa
       kabar gagal ini (lihat toast). */
    _simpanGagal = true;
    toast("Gagal menyimpan ke browser. Segera unduh backup JSON.");
    return false;
  }
}
function uid(){ return "id" + Date.now().toString(36) + Math.random().toString(36).slice(2,8); }

/* ---------------- Pembantu umum ---------------- */
function esc(s){
  return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
  });
}
function angka(v){
  if(typeof v === "number") return isFinite(v) ? v : 0;
  var s = String(v == null ? "" : v).replace(/[^\d,.\-]/g,"");
  /* "0.125" dari kolom angka adalah desimal, bukan 125. Titik ribuan
     hanya dibuang kalau di depannya ada angka selain nol tunggal. */
  if(/^-?0\.\d+$/.test(s)) return parseFloat(s);
  var n = parseFloat(s.replace(/\.(?=\d{3}(\D|$))/g,"").replace(",","."));
  return isFinite(n) ? n : 0;
}
function rp(n){
  n = Math.round(angka(n));
  var s = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,".");
  return (n < 0 ? "-Rp" : "Rp") + s;
}
function rpTanpa(n){ return rp(n).replace("-Rp","-").replace("Rp",""); }
function pad(n){ return (n < 10 ? "0" : "") + n; }
function hariIniISO(){ var d = new Date(); return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()); }
function bulanIni(){ return hariIniISO().slice(0,7); }
function keTanggal(iso){
  if(!iso) return null;
  var b = String(iso).split("-");
  if(b.length !== 3 || !/^\d{4}$/.test(b[0]) || !/^\d{1,2}$/.test(b[1]) || !/^\d{1,2}$/.test(b[2])) return null;
  var d = new Date(+b[0], +b[1]-1, +b[2]);
  /* 31 Februari tidak boleh diam-diam menjadi 3 Maret. */
  return (d.getFullYear() === +b[0] && d.getMonth() === +b[1]-1 && d.getDate() === +b[2]) ? d : null;
}
function fmtTanggal(iso, denganHari){
  var d = keTanggal(iso);
  if(!d) return "—";
  var s = d.getDate() + " " + BULAN[d.getMonth()] + " " + d.getFullYear();
  return denganHari ? HARI[d.getDay()] + ", " + s : s;
}
function namaBulan(ym){
  if(!ym) return "";
  var b = String(ym).split("-");
  if(b.length !== 2 || !/^\d{4}$/.test(b[0]) || !(+b[1] >= 1 && +b[1] <= 12)) return "";
  return BULAN[+b[1]-1] + " " + b[0];
}
function titik(n){ var s=""; for(var i=0;i<(n||28);i++) s+="."; return '<span class="titik">'+s+"</span>"; }
function atauTitik(v,n){ v = String(v==null?"":v).trim(); return v ? esc(v) : titik(n); }
function terbilang(n){
  n = Math.round(angka(n)); /* sebulat rp(), supaya angka dan hurufnya sama */
  if(n === 0) return "Nol rupiah";
  var negatif = n < 0; n = Math.abs(n);
  var satuan = ["","satu","dua","tiga","empat","lima","enam","tujuh","delapan","sembilan","sepuluh","sebelas"];
  function kata(x){
    if(x < 12) return satuan[x];
    if(x < 20) return kata(x-10) + " belas";
    if(x < 100) return kata(Math.floor(x/10)) + " puluh" + (x%10 ? " " + kata(x%10) : "");
    if(x < 200) return "seratus" + (x%100 ? " " + kata(x%100) : "");
    if(x < 1000) return kata(Math.floor(x/100)) + " ratus" + (x%100 ? " " + kata(x%100) : "");
    if(x < 2000) return "seribu" + (x%1000 ? " " + kata(x%1000) : "");
    if(x < 1e6) return kata(Math.floor(x/1000)) + " ribu" + (x%1000 ? " " + kata(x%1000) : "");
    if(x < 1e9) return kata(Math.floor(x/1e6)) + " juta" + (x%1e6 ? " " + kata(x%1e6) : "");
    if(x < 1e12) return kata(Math.floor(x/1e9)) + " miliar" + (x%1e9 ? " " + kata(x%1e9) : "");
    if(x < 1e15) return kata(Math.floor(x/1e12)) + " triliun" + (x%1e12 ? " " + kata(x%1e12) : "");
    return String(x);
  }
  var s = (negatif ? "minus " : "") + kata(n) + " rupiah";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/* ---------------- Hitungan kegiatan ---------------- */
function kegiatanById(id){ return data.kegiatan.find(function(k){ return k.id === id; }); }
function anggaranById(id){ return data.anggaran.find(function(a){ return a.id === id; }); }
function totalRab(k){
  return (k.rab || []).reduce(function(s,r){ return s + angka(r.volume) * angka(r.harga); }, 0);
}
function nilaiKegiatan(k){
  var t = totalRab(k);
  return t > 0 ? t : angka(k.nilaiManual);
}
function checklistKosong(){ return DOKUMEN_SPJ.map(function(){ return {status:"Belum", catatan:""}; }); }
function progresSpj(k){
  var c = (k.checklist && k.checklist.length === 20) ? k.checklist : checklistKosong();
  var ada = 0, perlu = 0, belum = [];
  c.forEach(function(x,i){
    if(x.status === "Tidak perlu") return;
    perlu++;
    if(x.status === "Ada") ada++; else belum.push(i);
  });
  return {ada:ada, perlu:perlu, belum:belum,
    persen: perlu === 0 ? 100 : Math.round(ada / perlu * 100)};
}
function statusSaran(k){
  var p = progresSpj(k);
  if(p.belum.length === 0) return "Lengkap"; /* termasuk semua "Tidak perlu" */
  if(p.ada === 0) return "Belum dibuat";
  return "Kurang dokumen";
}
function statusEfektif(k){
  return STATUS_MANUAL.indexOf(k.statusManual) >= 0 ? k.statusManual : statusSaran(k);
}
function sudahDiserahkan(k){
  var s = statusEfektif(k);
  return s === "Diserahkan" || s === "Terbayar" || !!k.tanggalDiserahkan;
}
/* Hari kerja (Senin–Jumat) yang sudah lewat sejak tanggal kegiatan, tidak
   menghitung hari kegiatannya sendiri. Hari libur nasional tidak dihitung
   khusus karena kalendernya berubah tiap tahun. */
function hariKerjaLewat(iso){
  var d = keTanggal(iso);
  if(!d) return 0;
  var kini = keTanggal(hariIniISO());
  if(kini <= d) return 0;
  var n = 0, x = new Date(d);
  while(x < kini){
    x.setDate(x.getDate() + 1);
    if(x.getDay() !== 0 && x.getDay() !== 6) n++;
  }
  return n;
}
function terlambat(k){ return !sudahDiserahkan(k) && hariKerjaLewat(k.tanggal) > 5; }
function kelasStatus(s){
  return {"Belum dibuat":"abu","Kurang dokumen":"kuning","Lengkap":"hijau",
    "Diserahkan":"biru","Terbayar":"hijau","Bermasalah":"merah-pil"}[s] || "abu";
}
function pilStatus(k){
  var s = statusEfektif(k);
  var h = '<span class="pil '+kelasStatus(s)+'">'+esc(s)+"</span>";
  if(terlambat(k)) h += ' <span class="pil merah-pil">Terlambat '+hariKerjaLewat(k.tanggal)+" hari kerja</span>";
  return h;
}
function normalNama(s){ return String(s||"").trim().toLowerCase().replace(/\s+/g," "); }
/* Petugas yang sama tercatat di dua kegiatan atau lebih pada tanggal yang sama.
   Ini peringatan untuk diperiksa, bukan vonis: dua kegiatan di gedung yang sama
   bisa saja sah, tapi transport/honornya tidak boleh dobel. */
function daftarBentrok(){
  var peta = {};
  data.kegiatan.forEach(function(k){
    if(!k.tanggal) return;
    var terlihat = {};
    (k.petugas || []).forEach(function(p){
      var n = normalNama(p.nama);
      if(!n || terlihat[n]) return;
      terlihat[n] = 1;
      var kunci = k.tanggal + "|" + n;
      if(!peta[kunci]) peta[kunci] = {tanggal:k.tanggal, nama:String(p.nama).trim(), kegiatan:[]};
      peta[kunci].kegiatan.push(k);
    });
  });
  return Object.keys(peta).map(function(x){ return peta[x]; })
    .filter(function(x){ return x.kegiatan.length > 1; })
    .sort(function(a,b){ return a.tanggal < b.tanggal ? -1 : 1; });
}
function bentrokKegiatan(id){
  return daftarBentrok().filter(function(b){
    return b.kegiatan.some(function(k){ return k.id === id; });
  });
}
function realisasiAnggaran(a){
  var terkait = data.kegiatan.filter(function(k){ return k.anggaranId === a.id; });
  var nilai = terkait.reduce(function(s,k){ return s + nilaiKegiatan(k); }, 0);
  var pagu = angka(a.pagu);
  return {kegiatan:terkait, nilai:nilai, pagu:pagu, sisa:pagu - nilai,
    persen: pagu > 0 ? nilai / pagu * 100 : (nilai > 0 ? 999 : 0)};
}
function urutTanggal(a,b){
  if(a.tanggal !== b.tanggal) return (a.tanggal||"9999") < (b.tanggal||"9999") ? -1 : 1;
  return String(a.jam||"") < String(b.jam||"") ? -1 : 1;
}

/* ---------------- Kerangka tampilan ---------------- */
var layar = {nama:"dashboard", id:""};
var filter = {cari:"", bulan:"", klaster:"", program:"", desa:"", sumber:"", status:""};
var filterJadwal = {bulan:bulanIni(), klaster:"", desa:""};
var bulanDashboard = bulanIni();
var cetakPilihan = {kegiatanId:"", dokumen:"kak"};
var draf = null;         /* kegiatan yang sedang diisi di formulir */
var drafAnggaran = null; /* baris anggaran yang sedang diisi */

/* ---------------- Ikon garis (SVG sebaris, tanpa pustaka) ----------------
   Satu gaya untuk semua: kisi 24, garis currentColor, ujung membulat.
   Tidak ada emoji dan tidak ada berkas ikon dari internet. */
var IKON = {
  dashboard:'<rect x="3.5" y="3.5" width="7" height="9" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="5.5" rx="1.6"/><rect x="13.5" y="12" width="7" height="8.5" rx="1.6"/><rect x="3.5" y="15.5" width="7" height="5" rx="1.6"/>',
  clipboard:'<rect x="5.5" y="4.5" width="13" height="16.5" rx="2"/><path d="M9.5 4.5a2.5 2.5 0 0 1 5 0"/><path d="m9.2 13.8 2 2 3.8-4.3"/>',
  kalender:'<rect x="3.5" y="5" width="17" height="16" rx="2.2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M7.5 14h.01M12 14h.01M16.5 14h.01M7.5 17.5h.01M12 17.5h.01"/>',
  matrix:'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9.2 9.5v10M14.8 9.5v10"/>',
  schedule:'<path d="M10 6h10.5M10 12h10.5M10 18h10.5"/><path d="m3.5 6 1.4 1.4L7.6 4.6M3.5 12l1.4 1.4 2.7-2.8M3.5 18l1.4 1.4 2.7-2.8"/>',
  anggaran:'<rect x="2.5" y="6" width="19" height="12" rx="2.2"/><circle cx="12" cy="12" r="3"/><path d="M6 9.6h.01M18 14.4h.01"/>',
  cetak:'<path d="M7 8V3.5h10V8"/><rect x="3.5" y="8" width="17" height="8" rx="2"/><path d="M7 13.5h10v7H7z"/><path d="M17.2 11h.01"/>',
  backup:'<ellipse cx="12" cy="5.5" rx="7.5" ry="2.6"/><path d="M4.5 5.5v13c0 1.4 3.4 2.6 7.5 2.6s7.5-1.2 7.5-2.6v-13"/><path d="M4.5 12c0 1.4 3.4 2.6 7.5 2.6s7.5-1.2 7.5-2.6"/>',
  pengaturan:'<path d="M4 7h8.5M17.5 7H20M4 12h2.5M11.5 12H20M4 17h8.5M17.5 17H20"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="12" r="2.2"/><circle cx="15" cy="17" r="2.2"/>',
  panduan:'<path d="M12 6.6C10 4.9 7 4.4 3.5 5.1v13.8c3.5-.7 6.5-.2 8.5 1.5 2-1.7 5-2.2 8.5-1.5V5.1C17 4.4 14 4.9 12 6.6Z"/><path d="M12 6.6v13.8"/>',
  cari:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  tambah:'<path d="M12 5v14M5 12h14"/>',
  bulan:'<path d="M20 14.6A8.2 8.2 0 1 1 9.4 4a6.6 6.6 0 0 0 10.6 10.6Z"/>',
  matahari:'<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  tutup:'<path d="m6 6 12 12M18 6 6 18"/>',
  unduh:'<path d="M12 4v10.5M7.6 10.6 12 15l4.4-4.4"/><path d="M4 19.5h16"/>',
  peringatan:'<path d="M12 4.2 3 19.8h18Z"/><path d="M12 10v4.2M12 17.2h.01"/>',
  jam:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.2V12l3.4 2"/>',
  filter:'<path d="M4 5h16l-6.2 7.1V19l-3.6 1.6v-8.5Z"/>',
  centang:'<circle cx="12" cy="12" r="8.5"/><path d="m8.2 12.4 2.6 2.6 5-5.6"/>',
  grafik:'<path d="M4 3.5V20h16.5"/><path d="M8.5 16.5v-4.5M12.5 16.5V8.5M16.5 16.5v-6.5"/>',
  orang:'<circle cx="9" cy="8.5" r="3.4"/><path d="M3.5 20c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><path d="M16 5.4a3.4 3.4 0 0 1 0 6.2M17.8 15.3c1.6.7 2.6 2.3 3 4.7"/>',
  dompet:'<rect x="3.5" y="6" width="17" height="13" rx="2.5"/><path d="M3.5 9.8h17M16.6 14.6h.01"/>',
  perisai:'<path d="M12 3.2 19 5.6v5.9c0 4.6-2.9 7.7-7 9.3-4.1-1.6-7-4.7-7-9.3V5.6Z"/><path d="m9 11.8 2.2 2.2 3.9-4.3"/>'
};
function ikon(nama){
  return '<svg class="ikon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" '+
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+
    (IKON[nama] || IKON.clipboard)+"</svg>";
}

/* Menu berkelompok: yang dibuka tiap hari di atas, template di tengah,
   urusan uang dan berkas sesudahnya, sisanya di bawah. */
var MENU = [
  ["Utama", [
    ["dashboard","dashboard","Dashboard"],
    ["kegiatan","clipboard","Kegiatan & SPJ"],
    ["jadwal","kalender","Jadwal Saya"]
  ]],
  ["Perencanaan", [
    ["matrix","matrix","Matrix Kegiatan"],
    ["schedule","schedule","Schedule Usulan"]
  ]],
  ["Keuangan & berkas", [
    ["anggaran","anggaran","Anggaran & Pagu"],
    ["cetak","cetak","Cetak Dokumen"],
    ["backup","backup","Backup & Data"]
  ]],
  ["Lainnya", [
    ["pengaturan","pengaturan","Pengaturan"],
    ["panduan","panduan","Panduan Singkat"]
  ]]
];
var JUDUL_LAYAR = {dashboard:"Dashboard", kegiatan:"Kegiatan & SPJ", formulir:"Formulir kegiatan",
  detail:"Rincian kegiatan", jadwal:"Jadwal Saya", matrix:"Matrix Kegiatan",
  schedule:"Schedule Usulan", anggaran:"Anggaran & Pagu", cetak:"Cetak Dokumen",
  backup:"Backup & Data", pengaturan:"Pengaturan", panduan:"Panduan Singkat"};
var VERSI_APP = "3.1.0";

/* Umur backup dalam hari; -1 kalau belum pernah. */
function umurBackupHari(){
  if(!data.backupTerakhir) return -1;
  var d = keTanggal(String(data.backupTerakhir).slice(0,10));
  if(!d) return -1;
  return Math.round((keTanggal(hariIniISO()) - d) / 86400000);
}
function gambarNav(){
  var telat = data.kegiatan.filter(terlambat).length;
  document.getElementById("nav").innerHTML = MENU.map(function(grup){
    return '<div class="grup-menu" aria-hidden="true">'+esc(grup[0])+"</div>"+
      grup[1].map(function(m){
        var aktif = layar.nama === m[0] ||
          (m[0] === "kegiatan" && (layar.nama === "formulir" || layar.nama === "detail"));
        var lencana = (m[0] === "kegiatan" && telat)
          ? '<span class="lencana" title="'+telat+' SPJ terlambat" aria-label="'+telat+' SPJ terlambat">'+telat+"</span>" : "";
        return '<button type="button" class="'+(aktif?"aktif":"")+'"'+(aktif?' aria-current="page"':"")+
          ' onclick="ke(\''+m[0]+'\')">'+ikon(m[1])+"<span>"+esc(m[2])+"</span>"+lencana+"</button>";
      }).join("");
  }).join("");
  document.getElementById("merekNama").textContent = data.pengaturan.namaPuskesmas || "Puskesmas Tanjungwangi";
  var umur = umurBackupHari();
  var kelas = umur < 0 ? "bahaya" : umur > 30 ? "awas" : "";
  var teksBackup = umur < 0 ? "<strong>Belum pernah dibackup.</strong> Unduh backup JSON di menu Backup &amp; Data."
    : "Backup terakhir <strong>"+fmtTanggal(String(data.backupTerakhir).slice(0,10))+"</strong>"+
      (umur > 30 ? " — sudah "+umur+" hari, sebaiknya diulangi." : ".");
  document.getElementById("sampingBawah").innerHTML =
    "Tahun anggaran <strong>"+esc(data.pengaturan.tahunAnggaran||"—")+"</strong> · "+
    data.kegiatan.length+" kegiatan tercatat"+
    '<div class="status-backup"><span class="titik-status '+kelas+'" aria-hidden="true"></span><span>'+teksBackup+"</span></div>"+
    '<div style="margin-top:.5rem;opacity:.75">Tertib PPTK v'+VERSI_APP+" · data hanya di browser ini</div>"+
    /* Di HP tombol tema dan backup cepat pindah ke laci ini supaya
       bilah atas tinggal judul, cari, tambah, dan keluar. Di laptop
       keduanya disembunyikan CSS, jadi tampilan laptop tidak berubah. */
    '<div class="khusus-hp aksi-laci">'+
    '<button type="button" onclick="ubahTema();gambarNav()">'+ikon(temaSekarang()==="gelap"?"matahari":"bulan")+
      "<span>"+(temaSekarang()==="gelap"?"Mode terang":"Mode gelap")+"</span></button>"+
    '<button type="button" onclick="unduhBackup(true)">'+ikon("unduh")+"<span>Backup JSON sekarang</span></button></div>";
  var judul = document.getElementById("judulAtas");
  if(judul) judul.textContent = JUDUL_LAYAR[layar.nama] || "Dashboard";
  var sub = document.getElementById("subAtas");
  if(sub) sub.textContent = data.pengaturan.namaPuskesmas || "Puskesmas Tanjungwangi";
  gambarNavBawah(telat);
  pasangTombolCariHp();
}
/* ---------------- Navigasi bawah HP (v3.1) ----------------
   Lima tujuan yang paling sering dipakai, selalu dalam jangkauan
   jempol. "Menu" membuka laci yang sama dengan sidebar, jadi tidak
   ada menu yang hilang. Hanya digambar CSS pada layar sempit; di
   laptop elemen ini tidak ditampilkan sama sekali. Schedule dipilih
   mendampingi Jadwal karena dari sanalah kegiatan diimpor; Matrix
   tetap satu ketukan lewat Menu. */
var MENU_BAWAH = [
  ["dashboard","dashboard","Dashboard"],
  ["kegiatan","clipboard","Kegiatan"],
  ["jadwal","kalender","Jadwal"],
  ["schedule","schedule","Schedule"]
];
function gambarNavBawah(telat){
  if(!document.body) return;
  var bar = document.getElementById("navBawah");
  if(!bar){
    bar = document.createElement("nav");
    bar.id="navBawah"; bar.className = "nav-bawah no-print";
    bar.setAttribute("aria-label","Navigasi bawah");
    document.body.appendChild(bar);
  }
  var diLaci = ["matrix","anggaran","cetak","backup","pengaturan","panduan"].indexOf(layar.nama) >= 0;
  bar.innerHTML = MENU_BAWAH.map(function(m){
      var aktif = layar.nama === m[0] ||
        (m[0] === "kegiatan" && (layar.nama === "formulir" || layar.nama === "detail"));
      var lencana = (m[0] === "kegiatan" && telat)
        ? '<span class="lencana-bawah" aria-label="'+telat+' SPJ terlambat">'+telat+"</span>" : "";
      return '<button type="button" class="'+(aktif?"aktif":"")+'"'+(aktif?' aria-current="page"':"")+
        ' onclick="ke(\''+m[0]+'\')"><span class="ikon-bawah">'+ikon(m[1])+lencana+"</span>"+
        "<span>"+esc(m[2])+"</span></button>";
    }).join("")+
    '<button type="button" class="'+(diLaci?"aktif":"")+'" aria-haspopup="true" onclick="bukaSamping()">'+
    '<span class="ikon-bawah">'+ikon("menu")+"</span><span>Menu</span></button>";
}
/* Ikon cari di bilah atas HP: kolom pencarian baru turun sebagai
   baris sendiri sesudah diketuk, jadi bilah atas tetap satu baris. */
function pasangTombolCariHp(){
  if(document.getElementById("btnCariHp")) return;
  var bar = document.querySelector(".topbar"); if(!bar) return;
  var cari = document.querySelector(".cari-cepat"); if(!cari) return;
  var b = document.createElement("button");
  b.type = "button"; b.id="btnCariHp"; b.className = "btn-ikon btn-cari-hp";
  b.setAttribute("aria-label","Cari kegiatan"); b.setAttribute("aria-expanded","false");
  b.title = "Cari kegiatan";
  b.innerHTML = ikon("cari");
  b.onclick = function(){
    var buka = !document.body.classList.contains("cari-terbuka");
    document.body.classList.toggle("cari-terbuka", buka);
    b.setAttribute("aria-expanded", buka ? "true" : "false");
    if(buka){ var el = document.getElementById("cariCepatInput"); if(el) el.focus(); }
  };
  bar.insertBefore(b, cari);
}
function ke(nama, id){
  layar = {nama:nama, id:id || ""};
  if(nama !== "formulir") draf = null;
  if(nama !== "anggaran") drafAnggaran = null;
  tutupSamping();
  gambar();
  window.scrollTo(0,0);
}
function gambar(){
  gambarNav();
  var isi = document.getElementById("isi");
  var f = {dashboard:layarDashboard, kegiatan:layarKegiatan, formulir:layarFormulir,
    detail:layarDetail, jadwal:layarJadwal, matrix:layarMatrix, schedule:layarSchedule, anggaran:layarAnggaran, cetak:layarCetak,
    backup:layarBackup, pengaturan:layarPengaturan, panduan:layarPanduan}[layar.nama];
  isi.innerHTML = f ? f() : layarDashboard();
  polesTampilan(isi);
  if(isi.classList){ isi.classList.remove("masuk"); void isi.offsetWidth; isi.classList.add("masuk"); }
}
/* Sentuhan akhir yang sama untuk semua layar, supaya tiap layar tidak
   perlu mengulanginya: tabel panjang masuk wadah bergulir dengan kepala
   lengket, dan tiap kotak filter diberi judul kecil berikon. Lembar
   dokumen cetak tidak disentuh sama sekali. */
function polesTampilan(isi){
  if(!isi || !isi.querySelectorAll) return;
  Array.prototype.forEach.call(isi.querySelectorAll("table"), function(t){
    if(t.closest && (t.closest("#lembar") || t.closest(".wadah-tabel"))) return;
    var wadah = document.createElement("div");
    var baris = t.tBodies && t.tBodies[0] ? t.tBodies[0].rows.length : 0;
    wadah.className = "wadah-tabel" + (baris > 12 ? " bergulir" : "");
    t.parentNode.insertBefore(wadah, t);
    wadah.appendChild(t);
  });
  Array.prototype.forEach.call(isi.querySelectorAll(".filter"), function(f){
    if(f.querySelector(".dok-pilihan")) return;
    if(!f.querySelector(".filter-judul")){
      var j = document.createElement("div");
      j.className = "filter-judul";
      j.innerHTML = ikon("filter")+"<span>Saring tampilan</span>";
      f.insertBefore(j, f.firstChild);
    }
    pasangFilterLipat(f);
  });
  /* Tabel daftar diberi label kolom dari kepalanya sendiri, supaya di
     HP tiap baris bisa digambar CSS sebagai kartu bertumpuk berlabel
     tanpa mengubah isi, urutan, atau logika layarnya. Lembar dokumen
     cetak (#lembar) tidak pernah disentuh. */
  Array.prototype.forEach.call(isi.querySelectorAll("table"), function(t){
    if(t.closest && t.closest("#lembar")) return;
    t.classList.add("kartu-hp");
    var label = Array.prototype.map.call(t.querySelectorAll("th"), function(th){
      return String(th.textContent || "").replace(/\s+/g," ").trim();
    });
    Array.prototype.forEach.call(t.querySelectorAll("tr"), function(tr){
      var sel = tr.querySelectorAll("td"), kolom = 0;
      Array.prototype.forEach.call(sel, function(td){
        var rentang = parseInt(td.getAttribute("colspan"), 10) || 1, i = kolom;
        kolom += rentang; /* baris total ber-colspan tidak menggeser label sesudahnya */
        if(rentang > 1){ td.classList.add("sel-lebar"); return; }
        if(!td.getAttribute("data-l") && label[i]) td.setAttribute("data-l", label[i]);
        if(td.querySelector("button")) td.classList.add("sel-aksi");
        else if(!String(td.textContent || "").trim()) td.classList.add("sel-kosong");
      });
    });
  });
  /* Bilah aksi lengket HP: simpan formulir dan cetak dokumen selalu
     dalam jangkauan jempol, tepat di atas navigasi bawah. Tombol
     aslinya tetap ada; bilah ini disembunyikan CSS di layar lebar. */
  if(layar.nama === "formulir" || (layar.nama === "cetak" && isi.querySelector("#lembar"))){
    var bilah = document.createElement("div");
    bilah.className = "bilah-lengket no-print";
    bilah.innerHTML = layar.nama === "formulir"
      ? '<button type="button" class="btn utama" onclick="simpanKegiatan()">'+ikon("centang")+" Simpan kegiatan</button>"
      : '<button type="button" class="btn utama" onclick="window.print()">'+ikon("cetak")+" Cetak dokumen ini</button>";
    isi.appendChild(bilah);
  }
}
/* Filter yang bisa dilipat di HP (v3.1). Pencarian (atau medan pertama
   bila tidak ada pencarian, misalnya bulan pada Jadwal) selalu
   terlihat; sisanya baru turun sesudah tombol Filter diketuk. Keadaan
   terbuka diingat per layar, karena tiap perubahan filter menggambar
   ulang layar — tanpa ini panelnya menutup sendiri di tengah dipakai.
   Logika saringnya sendiri tidak berubah sama sekali. */
var _filterTerbuka = {};
function pasangFilterLipat(f){
  var kisi = f.querySelector(".kisi"); if(!kisi || f.querySelector(".tombol-filter")) return;
  var medan = Array.prototype.filter.call(kisi.children, function(x){ return x.tagName === "DIV"; });
  if(medan.length < 3) return;
  var utama = null;
  medan.forEach(function(m){ if(!utama && m.querySelector('input[type="search"]')) utama = m; });
  if(!utama) utama = medan[0];
  utama.classList.add("medan-utama");
  var aktif = 0;
  medan.forEach(function(m){
    if(m === utama) return;
    var lab = m.querySelector("label");
    if(lab && String(lab.textContent).trim() === "Tampilan") return; /* pilihan tampilan bukan saringan */
    var isian = m.querySelector("select") || m.querySelector("input");
    if(isian && String(isian.value || "").trim()) aktif++;
  });
  f.classList.add("lipat");
  if(_filterTerbuka[layar.nama]) f.classList.add("terbuka");
  var b = document.createElement("button");
  b.type = "button"; b.className = "tombol-filter";
  b.setAttribute("aria-expanded", _filterTerbuka[layar.nama] ? "true" : "false");
  b.setAttribute("onclick","alihFilter(this)");
  b.innerHTML = ikon("filter")+"<span>Filter</span>"+
    (aktif ? '<span class="jumlah-filter" aria-label="'+aktif+' filter aktif">'+aktif+"</span>" : "")+
    '<svg class="ikon-svg panah-filter" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9.5 6 6 6-6"/></svg>';
  /* Tombolnya duduk di dalam kisi tepat sesudah medan utama, jadi di
     HP urutannya pencarian dulu, baru tombol Filter, baru saringannya.
     Di laptop tombol ini disembunyikan CSS dan kisinya utuh. */
  kisi.insertBefore(b, kisi.children[Array.prototype.indexOf.call(kisi.children, utama) + 1] || null);
}
function alihFilter(b){
  var f = b.closest ? b.closest(".filter") : null; if(!f) return;
  var buka = !f.classList.contains("terbuka");
  f.classList.toggle("terbuka", buka);
  _filterTerbuka[layar.nama] = buka;
  b.setAttribute("aria-expanded", buka ? "true" : "false");
}

/* ---------------- Laci menu (HP), pencarian cepat, tema ---------------- */
function bukaSamping(){
  document.body.classList.add("samping-terbuka");
  var b = document.getElementById("btnMenu");
  if(b) b.setAttribute("aria-expanded","true");
}
function tutupSamping(){
  if(document.body) document.body.classList.remove("samping-terbuka");
  var b = document.getElementById("btnMenu");
  if(b) b.setAttribute("aria-expanded","false");
}
function cariCepat(nilai){
  var q = String(nilai || "").trim();
  saringDanKeKegiatan({cari:q});
  var el = document.getElementById("fCari");
  if(el && q){ el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
}
/* Tema tersimpan di kunci sendiri, terpisah dari data PPTK, supaya
   backup/pulih data tidak ikut mengubah tampilan. Awalnya terang. */
var KUNCI_TEMA = "pptkTema";
function temaSekarang(){
  return document.documentElement.getAttribute("data-tema") === "gelap" ? "gelap" : "terang";
}
function terapkanTema(tema){
  document.documentElement.setAttribute("data-tema", tema === "gelap" ? "gelap" : "terang");
  var b = document.getElementById("btnTema");
  if(b){
    b.innerHTML = ikon(tema === "gelap" ? "matahari" : "bulan");
    b.setAttribute("aria-label", tema === "gelap" ? "Ganti ke mode terang" : "Ganti ke mode gelap");
    b.setAttribute("title", tema === "gelap" ? "Mode terang" : "Mode gelap");
  }
}
function ubahTema(){
  var baru = temaSekarang() === "gelap" ? "terang" : "gelap";
  try{ localStorage.setItem(KUNCI_TEMA, baru); }catch(e){}
  terapkanTema(baru);
}

var toastTimer = null;
function toast(pesan){
  if(_simpanGagal && String(pesan).indexOf("Gagal menyimpan") !== 0){ _simpanGagal = false; return; }
  var t = document.getElementById("toast");
  t.innerHTML = ikon("centang")+"<span>"+esc(pesan)+"</span>";
  t.classList.add("tampil");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ t.classList.remove("tampil"); }, 3400);
}
var aksiKonfirmasi = null;
function konfirmasi(judul, pesan, labelTombol, aksi, bahaya){
  aksiKonfirmasi = aksi;
  document.getElementById("modal").innerHTML =
    "<h2>"+esc(judul)+"</h2><p>"+pesan+"</p>"+
    '<div class="baris-tombol"><button class="btn" onclick="tutupModal()">Batal</button>'+
    '<button class="btn '+(bahaya?"bahaya":"utama")+'" onclick="jalankanKonfirmasi()">'+esc(labelTombol)+"</button></div>";
  document.getElementById("tirai").classList.add("tampil");
}
function tutupModal(){ document.getElementById("tirai").classList.remove("tampil"); aksiKonfirmasi = null; }
function jalankanKonfirmasi(){ var a = aksiKonfirmasi; tutupModal(); if(a) a(); }
document.getElementById("tirai").addEventListener("click", function(e){
  if(e.target === this) tutupModal();
});
function pilihanHtml(daftar, terpilih, kosong){
  var h = kosong != null ? '<option value="">'+esc(kosong)+"</option>" : "";
  daftar.forEach(function(v){
    h += '<option value="'+esc(v)+'"'+(v === terpilih ? " selected" : "")+">"+esc(v)+"</option>";
  });
  if(terpilih && daftar.indexOf(terpilih) < 0)
    h += '<option value="'+esc(terpilih)+'" selected>'+esc(terpilih)+"</option>";
  return h;
}
function daftarDesa(){
  var s = DESA.slice();
  data.kegiatan.forEach(function(k){ if(k.desa && s.indexOf(k.desa) < 0) s.push(k.desa); });
  return s;
}
function semuaProgram(){
  var s = [];
  KLASTER.forEach(function(k){ KLASTER_PROGRAM[k].forEach(function(p){ if(s.indexOf(p)<0) s.push(p); }); });
  return s;
}
function kosongHtml(judul, pesan, tombol){
  return '<div class="kartu kosong"><div class="besar" aria-hidden="true">'+ikon("clipboard")+'</div><h2>'+esc(judul)+"</h2><p>"+pesan+"</p>"+
    (tombol ? '<div class="baris-tombol">'+tombol+"</div>" : "")+"</div>";
}
function kotakBahayaHtml(){
  return '<div class="sorotan kuning-kotak"><h2 style="margin:0;display:flex;gap:.55rem;align-items:center">'+ikon("peringatan")+' Tanda bahaya — jangan ditandatangani</h2><ul>'+
    TANDA_BAHAYA.map(function(t){ return "<li>"+esc(t)+"</li>"; }).join("")+"</ul></div>";
}
/* ---------------- Dashboard ---------------- */
function saringDanKeKegiatan(perubahan){
  filter = {cari:"", bulan:"", klaster:"", program:"", desa:"", sumber:"", status:""};
  Object.assign(filter, perubahan || {});
  ke("kegiatan");
}
/* ---- Grafik batang CSS dari data nyata ----
   Lebar batang selalu terhadap nilai terbesar di kelompoknya (atau
   terhadap pagu untuk sumber dana). Data kosong dikatakan kosong,
   bukan digambar seolah-olah ada. */
function barisGrafik(label, nilai, maks, teksNilai, kelas, klik, keterangan){
  var persen = maks > 0 ? Math.max(0, Math.min(100, nilai / maks * 100)) : 0;
  var isi = '<span class="grafik-label" title="'+esc(label)+'">'+esc(label)+"</span>"+
    '<span class="grafik-nilai">'+teksNilai+"</span>"+
    '<span class="grafik-jalur" role="img" aria-label="'+esc(label)+": "+esc(String(teksNilai).replace(/<[^>]*>/g,""))+'">'+
      '<i class="'+(nilai > 0 ? (kelas||"") : "nol")+'" style="width:'+persen.toFixed(1)+'%"></i></span>'+
    (keterangan ? '<span class="grafik-ket">'+keterangan+"</span>" : "");
  return klik
    ? '<button type="button" class="grafik-baris" onclick="'+klik+'">'+isi+"</button>"
    : '<div class="grafik-baris">'+isi+"</div>";
}
function salamWaktu(){
  var j = new Date().getHours();
  return j < 11 ? "Selamat pagi" : j < 15 ? "Selamat siang" : j < 19 ? "Selamat sore" : "Selamat malam";
}

function layarDashboard(){
  var semua = data.kegiatan.slice().sort(urutTanggal);
  var bulanIniList = semua.filter(function(k){ return (k.tanggal||"").slice(0,7) === bulanDashboard; });
  var belumLengkap = semua.filter(function(k){
    var s = statusEfektif(k); return s === "Belum dibuat" || s === "Kurang dokumen" || s === "Bermasalah";
  });
  var telat = semua.filter(terlambat);
  var kini = hariIniISO();
  var terdekat = semua.filter(function(k){ return k.tanggal && k.tanggal >= kini; }).slice(0,6);
  var bentrok = daftarBentrok().filter(function(b){ return b.tanggal >= kini; });
  var paguLewat = data.anggaran.map(function(a){ return {a:a, r:realisasiAnggaran(a)}; })
    .filter(function(x){ return x.r.sisa < 0; });
  var umurBackup = umurBackupHari();

  var ringkas = !semua.length
    ? "Belum ada kegiatan tercatat. Mulai dari pengaturan dan baris anggaran DPA/RBA, lalu catat kegiatan pertama sejak KAK-nya dibuat."
    : "<strong>"+bulanIniList.length+" kegiatan</strong> pada "+esc(namaBulan(bulanDashboard))+
      ", <strong>"+belumLengkap.length+" SPJ</strong> belum lengkap"+
      (telat.length ? ", dan <strong>"+telat.length+"</strong> sudah lewat 5 hari kerja." : ", dan tidak ada yang lewat 5 hari kerja.");
  var h = '<section class="hero"><div class="salam">'+salamWaktu()+" · "+fmtTanggal(kini,true)+"</div>"+
    "<h1>Berkas tertib, kepala tenang.</h1>"+
    '<p class="ringkas">'+ringkas+" Tahun anggaran "+esc(data.pengaturan.tahunAnggaran||"—")+
    " · "+esc(data.pengaturan.namaPuskesmas||"Puskesmas Tanjungwangi")+".</p>"+
    '<div class="baris-hero no-print"><label for="bulanDash">Bulan</label>'+
    '<input id="bulanDash" type="month" value="'+esc(bulanDashboard)+'" onchange="bulanDashboard=this.value||bulanIni();gambar()">'+
    '<button class="btn utama" onclick="kegiatanBaru()">'+ikon("tambah")+" Tambah kegiatan</button>"+
    '<button class="btn samar" onclick="ke(\'jadwal\')">'+ikon("kalender")+" Jadwal saya</button></div></section>";

  if(!semua.length && !data.anggaran.length){
    h += kosongHtml("Masih kosong, dan memang mulai dari kosong",
      "Isi dulu nama penandatangan di <strong>Pengaturan</strong>, lalu masukkan baris anggaran dari DPA/RBA, baru catat kegiatan pertama. Kalau mau melihat cara kerjanya dulu, muat satu contoh kegiatan TBC Gunungtua — contoh itu bisa dihapus lagi dengan satu tombol.",
      '<button class="btn utama" onclick="ke(\'pengaturan\')">Isi pengaturan</button>'+
      '<button class="btn" onclick="muatContoh()">Muat contoh</button>'+
      '<button class="btn" onclick="ke(\'panduan\')">Baca panduan singkat</button>');
    return h + kotakBahayaHtml();
  }

  /* ---- Angka kunci (semuanya bisa diklik menuju daftarnya) ---- */
  var nilaiBulan = bulanIniList.reduce(function(s,k){ return s+nilaiKegiatan(k); },0);
  function kpi(kelas, chip, namaIkon, label, angkaKpi, ket, klik, persen){
    return '<button type="button" class="kartu-angka '+kelas+'" onclick="'+klik+'">'+
      '<span class="kepala-kpi"><span class="chip-ikon '+chip+'">'+ikon(namaIkon)+"</span>"+
      '<span class="label">'+label+"</span></span>"+
      '<span class="angka">'+angkaKpi+"</span>"+
      '<span class="ket">'+ket+"</span>"+
      (typeof persen === "number" && isFinite(persen)
        ? '<span class="kpi-batang" aria-hidden="true"><i style="width:'+Math.max(0,Math.min(100,Math.round(persen)))+'%"></i></span>' : "")+
      "</button>";
  }
  h += '<div class="kisi kisi-4" style="margin-bottom:1.1rem">'+
    kpi("","","kalender","Kegiatan "+esc(namaBulan(bulanDashboard)), bulanIniList.length,
      "Nilai "+rp(nilaiBulan)+" · klik untuk melihat daftarnya",
      "saringDanKeKegiatan({bulan:bulanDashboard})", semua.length ? bulanIniList.length/semua.length*100 : 0)+
    kpi("hati","kuning","clipboard","SPJ belum lengkap", belumLengkap.length,
      "Belum dibuat, kurang dokumen, atau bermasalah",
      "saringDanKeKegiatan({status:'__belum'})", semua.length ? belumLengkap.length/semua.length*100 : 0)+
    kpi("awas","merah-chip","jam","SPJ terlambat", telat.length,
      "Kegiatan lewat lebih dari 5 hari kerja, berkas belum diserahkan",
      "saringDanKeKegiatan({status:'__terlambat'})", semua.length ? telat.length/semua.length*100 : 0)+
    kpi("","emas","anggaran","Baris anggaran", data.anggaran.length,
      paguLewat.length ? '<span class="merah">'+paguLewat.length+" melewati pagu</span>" : "Tidak ada yang melewati pagu",
      "ke('anggaran')", data.anggaran.length ? paguLewat.length/data.anggaran.length*100 : 0)+
    "</div>";

  /* ---- Perlu perhatian: satu panel, bukan tumpukan kotak ---- */
  var butir = [];
  if(telat.length) butir.push(
    '<div class="butir-perhatian"><span class="chip-ikon merah-chip">'+ikon("jam")+"</span>"+
    '<div class="isi-butir"><h3>'+telat.length+" SPJ sudah lewat 5 hari kerja</h3><ul>"+
      telat.slice(0,8).map(function(k){
        var p = progresSpj(k);
        return '<li><a href="#" onclick="ke(\'detail\',\''+k.id+'\');return false"><strong>'+esc(k.nama)+"</strong></a> — "+
          fmtTanggal(k.tanggal)+", "+esc(k.desa)+". Lewat <strong>"+hariKerjaLewat(k.tanggal)+" hari kerja</strong>, "+
          "dokumen "+p.ada+" dari "+p.perlu+(k.pj ? ". Penanggung jawab: "+esc(k.pj) : "")+".</li>";
      }).join("")+(telat.length>8 ? "<li>…dan "+(telat.length-8)+" kegiatan lagi di daftar Kegiatan &amp; SPJ.</li>" : "")+
    "</ul></div></div>");
  if(paguLewat.length) butir.push(
    '<div class="butir-perhatian"><span class="chip-ikon merah-chip">'+ikon("anggaran")+"</span>"+
    '<div class="isi-butir"><h3>Pagu terlampaui pada '+paguLewat.length+" baris anggaran</h3><ul>"+
      paguLewat.map(function(x){
        return "<li><strong>"+esc(x.a.subkegiatan)+"</strong> ("+esc(x.a.sumber)+") — pagu "+rp(x.r.pagu)+
          ", sudah terpakai "+rp(x.r.nilai)+", lebih <strong>"+rp(-x.r.sisa)+"</strong>. "+
          "Jangan ditambal sumber dana lain; bicarakan revisinya.</li>";
      }).join("")+"</ul></div></div>");
  if(bentrok.length) butir.push(
    '<div class="butir-perhatian"><span class="chip-ikon kuning">'+ikon("orang")+"</span>"+
    '<div class="isi-butir"><h3>Petugas tercatat di lebih dari satu kegiatan pada hari yang sama</h3>'+
    '<p class="kecil" style="margin:.1rem 0 0">Belum tentu salah — dua kegiatan di gedung yang sama bisa sah. Yang harus diperiksa: apakah orangnya benar-benar bisa hadir di keduanya, dan transport/honornya tidak dibayar dua kali.</p><ul>'+
      bentrok.slice(0,8).map(function(b){
        return "<li><strong>"+esc(b.nama)+"</strong>, "+fmtTanggal(b.tanggal,true)+": "+
          b.kegiatan.map(function(k){
            return '<a href="#" onclick="ke(\'detail\',\''+k.id+'\');return false">'+esc(k.nama)+"</a> ("+esc(k.desa)+")";
          }).join(" · ")+"</li>";
      }).join("")+"</ul></div></div>");
  if(semua.length && (umurBackup < 0 || umurBackup > 30)) butir.push(
    '<div class="butir-perhatian"><span class="chip-ikon kuning">'+ikon("backup")+"</span>"+
    '<div class="isi-butir"><h3>'+(umurBackup < 0 ? "Data ini belum pernah dibackup" : "Backup terakhir sudah "+umurBackup+" hari lalu")+"</h3>"+
    "<p>Data hanya tersimpan di browser ini. Kalau perangkatnya rusak atau riwayat browser dibersihkan, datanya ikut hilang. "+
    '<a href="#" onclick="ke(\'backup\');return false">Unduh backup JSON sekarang</a>, lalu ulangi tiap akhir bulan.</p></div></div>');

  h += '<section class="perhatian"><div class="kepala-panel"><span class="chip-ikon '+
      (butir.length ? "merah-chip" : "")+'">'+ikon(butir.length ? "peringatan" : "centang")+"</span>"+
    "<h2>Perlu perhatian</h2>"+
    '<span class="jumlah-masalah'+(butir.length ? "" : " aman")+'">'+
      (butir.length ? butir.length+" hal" : "tidak ada yang mendesak")+"</span></div>"+
    (butir.length ? butir.join("")
      : '<div class="butir-perhatian"><div class="isi-butir"><p style="margin:0">Tidak ada SPJ lewat 5 hari kerja, tidak ada pagu terlampaui, tidak ada petugas yang tercatat dobel pada hari mendatang, dan backup masih segar. Itu menurut data yang tercatat di sini — berkas yang belum dicatat tentu belum terlihat.</p></div></div>')+
    "</section>";

  /* ---- Grafik: status SPJ dan kegiatan per klaster ---- */
  var warnaStatus = {"Belum dibuat":"abu","Kurang dokumen":"kuning","Lengkap":"hijau",
    "Diserahkan":"biru","Terbayar":"emas","Bermasalah":"merah-batang"};
  var perStatus = STATUS_SEMUA.map(function(s){
    return {status:s, jumlah:semua.filter(function(k){ return statusEfektif(k) === s; }).length};
  });
  var maksStatus = Math.max.apply(null, perStatus.map(function(x){ return x.jumlah; }).concat([0]));
  var perKlaster = KLASTER.map(function(kl){
    var daftar = semua.filter(function(k){ return k.klaster === kl; });
    return {klaster:kl, jumlah:daftar.length,
      telat:daftar.filter(terlambat).length,
      nilai:daftar.reduce(function(s,k){ return s+nilaiKegiatan(k); },0)};
  });
  var tanpaKlaster = semua.filter(function(k){ return KLASTER.indexOf(k.klaster) < 0; }).length;
  var maksKlaster = Math.max.apply(null, perKlaster.map(function(x){ return x.jumlah; }).concat([tanpaKlaster,0]));

  h += '<div class="kisi kisi-2" style="margin-bottom:1.1rem">'+
    '<div class="kartu" data-grafik="status"><h2>'+ikon("grafik")+" SPJ per status</h2>"+
    '<p class="kecil">Seluruh '+semua.length+" kegiatan tercatat. Klik barisnya untuk membuka daftarnya.</p>"+
    (semua.length
      ? '<div class="grafik">'+perStatus.map(function(x){
          return barisGrafik(x.status, x.jumlah, maksStatus,
            x.jumlah+' <span class="dari">kegiatan</span>', warnaStatus[x.status],
            "saringDanKeKegiatan({status:'"+esc(x.status)+"'})");
        }).join("")+"</div>"
      : '<div class="grafik-kosong">Belum ada kegiatan, jadi belum ada yang bisa digambar.</div>')+
    "</div>"+
    '<div class="kartu" data-grafik="klaster"><h2>'+ikon("matrix")+" Kegiatan per klaster</h2>"+
    '<p class="kecil">Seluruh kegiatan tercatat, beserta nilai dan yang terlambat. Klik untuk menyaring.</p>'+
    (semua.length
      ? '<div class="grafik">'+perKlaster.map(function(x){
          return barisGrafik(x.klaster, x.jumlah, maksKlaster,
            x.jumlah+' <span class="dari">kegiatan</span>', "hijau",
            "saringDanKeKegiatan({klaster:'"+esc(x.klaster)+"'})",
            x.jumlah ? rp(x.nilai)+(x.telat ? ' · <span class="merah">'+x.telat+" SPJ terlambat</span>" : " · tidak ada yang terlambat") : "belum ada kegiatan");
        }).join("")+
        (tanpaKlaster ? barisGrafik("Klaster belum diisi / lain", tanpaKlaster, maksKlaster,
          tanpaKlaster+' <span class="dari">kegiatan</span>', "abu", "",
          "Lengkapi klasternya supaya masuk hitungan klaster.") : "")+
        "</div>"
      : '<div class="grafik-kosong">Belum ada kegiatan, jadi belum ada yang bisa digambar.</div>')+
    "</div></div>";

  /* ---- Nilai per sumber dana terhadap pagu + kegiatan terdekat ---- */
  var perSumber = SUMBER.map(function(s){
    var daftar = semua.filter(function(k){ return k.sumber === s; });
    var pagu = data.anggaran.filter(function(a){ return a.sumber === s; })
      .reduce(function(x,a){ return x+angka(a.pagu); },0);
    return {sumber:s, jumlah:daftar.length,
      nilai:daftar.reduce(function(x,k){ return x+nilaiKegiatan(k); },0), pagu:pagu};
  }).filter(function(x){ return x.jumlah || x.pagu; });
  var tanpaSumber = semua.filter(function(k){ return SUMBER.indexOf(k.sumber) < 0; });
  var maksNilai = Math.max.apply(null, perSumber.map(function(x){ return x.nilai; }).concat([0]));

  h += '<div class="kisi kisi-2" style="margin-bottom:1.1rem">'+
    '<div class="kartu" data-grafik="sumber"><h2>'+ikon("anggaran")+" Nilai per sumber dana</h2>"+
    '<p class="kecil">Batangnya terhadap pagu tercatat di sumber itu. Tiap sumber berdiri sendiri — sisa di satu sumber bukan alasan menambal sumber lain.</p>';
  if(!perSumber.length)
    h += '<div class="grafik-kosong">Belum ada kegiatan atau baris anggaran. Masukkan pagu DPA/RBA di menu Anggaran &amp; Pagu supaya realisasinya tergambar di sini.</div>';
  else h += '<div class="grafik">'+perSumber.map(function(x){
      var lewat = x.pagu > 0 && x.nilai > x.pagu;
      var persen = x.pagu > 0 ? x.nilai / x.pagu * 100 : 0;
      return barisGrafik(x.sumber,
        x.nilai,
        x.pagu > 0 ? x.pagu : maksNilai,
        rp(x.nilai)+(x.pagu ? ' <span class="dari">dari '+rp(x.pagu)+"</span>" : ""),
        lewat ? "merah-batang" : persen > 90 ? "kuning" : "hijau",
        "saringDanKeKegiatan({sumber:'"+esc(x.sumber)+"'})",
        x.jumlah+" kegiatan · "+
        (x.pagu
          ? (lewat ? '<span class="merah">melewati pagu '+rp(x.nilai-x.pagu)+"</span>"
                   : persen.toFixed(1).replace(".",",")+"% pagu terpakai, sisa "+rp(x.pagu-x.nilai))
          : "pagu belum tercatat, batang terhadap sumber terbesar"));
    }).join("")+"</div>";
  if(tanpaSumber.length) h += '<p class="merah" style="margin-top:.7rem">'+tanpaSumber.length+" kegiatan belum punya sumber dana yang jelas.</p>";
  h += "</div>";

  h += '<div class="kartu"><h2>'+ikon("kalender")+" Kegiatan terdekat</h2>";
  if(!terdekat.length) h += '<p>Tidak ada kegiatan mendatang yang tercatat.</p><div class="baris-tombol"><button class="btn" onclick="kegiatanBaru()">'+ikon("tambah")+' Tambah kegiatan</button><button class="btn" onclick="ke(\'jadwal\')">Lihat jadwal</button></div>';
  else h += terdekat.map(function(k){
      var p = progresSpj(k);
      return '<div class="jadwal-item" onclick="ke(\'detail\',\''+k.id+'\')" role="button" tabindex="0" '+
        'onkeydown="if(event.key===\'Enter\')ke(\'detail\',\''+k.id+'\')">'+
        '<div class="jam">'+fmtTanggal(k.tanggal).replace(/ \d{4}$/,"")+'<div class="kecil">'+esc(HARI[keTanggal(k.tanggal).getDay()])+"</div></div>"+
        '<div style="flex:1;min-width:0"><strong>'+esc(k.nama)+"</strong>"+
        '<div class="kecil">'+esc(k.program)+" · "+esc(k.desa)+(k.jam?" · "+esc(k.jam):"")+" · "+esc(k.sumber||"sumber dana belum diisi")+"</div>"+
        '<div style="margin-top:.3rem;display:flex;gap:.6rem;align-items:center;flex-wrap:wrap">'+pilStatus(k)+
        '<span class="batang" style="flex:0 0 90px"><i style="width:'+p.persen+'%"></i></span>'+
        '<span class="kecil">dokumen '+p.persen+"%</span></div></div></div>";
    }).join("");
  h += "</div></div>";

  /* ---- Ritme bulan terpilih ---- */
  var bulanSelesai = bulanIniList.filter(function(k){ return sudahDiserahkan(k); }).length;
  var persenBulan = bulanIniList.length ? Math.round(bulanSelesai / bulanIniList.length * 100) : 0;
  h += '<div class="kartu"><h2>'+ikon("centang")+" Ritme "+esc(namaBulan(bulanDashboard))+"</h2>"+
    (bulanIniList.length
      ? '<div class="batang" style="height:12px;margin:.4rem 0 .7rem"><i style="width:'+persenBulan+'%"></i></div>'+
        "<p>Dari <strong>"+bulanIniList.length+" kegiatan</strong>, <strong>"+bulanSelesai+"</strong> berkasnya sudah diserahkan atau terbayar ("+persenBulan+"%). Target yang dipakai aplikasi ini: berkas lengkap paling lambat <strong>5 hari kerja</strong> sesudah kegiatan, dan petugas menyerahkan laporan ke PPTK paling lambat 3 hari kerja.</p>"
      : "<p>Belum ada kegiatan pada "+esc(namaBulan(bulanDashboard))+". Catat kegiatan sejak KAK dibuat, jangan menunggu SPJ-nya menumpuk di akhir bulan.</p>")+
    "</div>";
  return h + kotakBahayaHtml();
}

/* ---------------- Daftar kegiatan ---------------- */
function kegiatanTersaring(){
  var cari = filter.cari.trim().toLowerCase().replace(/\s+/g," ");
  return data.kegiatan.slice().sort(urutTanggal).filter(function(k){
    if(filter.bulan && (k.tanggal||"").slice(0,7) !== filter.bulan) return false;
    if(filter.klaster && k.klaster !== filter.klaster) return false;
    if(filter.program && k.program !== filter.program) return false;
    if(filter.desa && k.desa !== filter.desa) return false;
    if(filter.sumber && k.sumber !== filter.sumber) return false;
    if(filter.status === "__terlambat" && !terlambat(k)) return false;
    if(filter.status === "__belum"){
      var s = statusEfektif(k);
      if(!(s==="Belum dibuat"||s==="Kurang dokumen"||s==="Bermasalah")) return false;
    }
    if(filter.status && filter.status.slice(0,2) !== "__" && statusEfektif(k) !== filter.status) return false;
    if(cari){
      var teks = [k.nama,k.subkegiatan,k.klaster,k.program,k.desa,k.lokasi,k.sumber,k.kodeRekening,k.pj,k.catatan,
        (k.petugas||[]).map(function(p){return p.nama;}).join(" ")].join(" ").toLowerCase().replace(/\s+/g," ");
      if(teks.indexOf(cari) < 0) return false;
    }
    return true;
  });
}
function ubahFilter(kunci, nilai){
  filter[kunci] = nilai;
  if(kunci === "klaster") filter.program = "";
  gambar();
  if(kunci === "cari"){
    var el = document.getElementById("fCari");
    if(el){ el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  }
}
function layarKegiatan(){
  var daftar = kegiatanTersaring();
  var programPilihan = (filter.klaster ? (KLASTER_PROGRAM[filter.klaster] || []) : semuaProgram()).slice();
  /* Program dari matrix dan desa gabungan dari schedule tidak ada di
     daftar baku; tanpa ini kegiatannya tidak bisa disaring sama sekali. */
  data.kegiatan.forEach(function(k){
    if(k.program && (!filter.klaster || k.klaster === filter.klaster) &&
       programPilihan.indexOf(k.program) < 0) programPilihan.push(k.program);
  });
  var h = '<div class="kepala"><div><h1>Kegiatan &amp; SPJ</h1>'+
    '<p class="sub">Satu baris untuk satu kegiatan. Klik barisnya untuk membuka checklist 20 dokumen dan dokumen cetaknya.</p></div>'+
    '<div class="baris-tombol no-print"><button class="btn" onclick="unduhCsv()">Unduh register SPJ (CSV)</button>'+
    '<button class="btn utama" onclick="kegiatanBaru()">'+ikon("tambah")+' Tambah kegiatan</button></div></div>';

  h += '<div class="filter no-print"><div class="kisi kisi-4">'+
    '<div class="lebar-2"><label for="fCari">Cari nama kegiatan, desa, petugas, PJ…</label>'+
    '<input id="fCari" type="search" value="'+esc(filter.cari)+'" oninput="ubahFilter(\'cari\',this.value)" placeholder="mis. TBC, Gunungtua, posyandu"></div>'+
    '<div><label>Bulan</label><input type="month" value="'+esc(filter.bulan)+'" onchange="ubahFilter(\'bulan\',this.value)"></div>'+
    '<div><label>Status SPJ</label><select onchange="ubahFilter(\'status\',this.value)">'+
      '<option value="">Semua status</option>'+
      '<option value="__terlambat"'+(filter.status==="__terlambat"?" selected":"")+'>Terlambat (&gt;5 hari kerja)</option>'+
      '<option value="__belum"'+(filter.status==="__belum"?" selected":"")+'>Belum lengkap</option>'+
      STATUS_SEMUA.map(function(s){ return '<option'+(filter.status===s?" selected":"")+">"+esc(s)+"</option>"; }).join("")+
      "</select></div>"+
    '<div><label>Klaster</label><select onchange="ubahFilter(\'klaster\',this.value)">'+pilihanHtml(KLASTER,filter.klaster,"Semua klaster")+"</select></div>"+
    '<div><label>Program</label><select onchange="ubahFilter(\'program\',this.value)">'+pilihanHtml(programPilihan,filter.program,"Semua program")+"</select></div>"+
    '<div><label>Desa</label><select onchange="ubahFilter(\'desa\',this.value)">'+pilihanHtml(daftarDesa(),filter.desa,"Semua desa")+"</select></div>"+
    '<div><label>Sumber dana</label><select onchange="ubahFilter(\'sumber\',this.value)">'+pilihanHtml(SUMBER,filter.sumber,"Semua sumber")+"</select></div>"+
    '</div><div class="baris-tombol" style="margin-top:.8rem"><span class="kecil">Menampilkan <strong>'+daftar.length+"</strong> dari "+data.kegiatan.length+" kegiatan · nilai "+rp(daftar.reduce(function(s,k){return s+nilaiKegiatan(k);},0))+"</span>"+
    '<button class="btn kecil-btn" onclick="saringDanKeKegiatan({})">Bersihkan filter</button></div></div>';

  if(!data.kegiatan.length){
    return h + kosongHtml("Belum ada kegiatan tercatat",
      "Catat kegiatan sejak KAK dibuat, bukan sesudah SPJ menumpuk. Dari satu isian ini aplikasi menyusun RAB, checklist, dan sepuluh dokumen cetak.",
      '<button class="btn utama" onclick="kegiatanBaru()">'+ikon("tambah")+' Tambah kegiatan pertama</button><button class="btn" onclick="muatContoh()">Muat contoh</button>');
  }
  if(!daftar.length){
    return h + '<div class="kartu kosong"><h2>Tidak ada yang cocok dengan filter ini</h2><p>Coba longgarkan bulannya atau bersihkan filter.</p><div class="baris-tombol"><button class="btn" onclick="saringDanKeKegiatan({})">Bersihkan filter</button></div></div>';
  }
  var bentrokId = {};
  daftarBentrok().forEach(function(b){ b.kegiatan.forEach(function(k){ bentrokId[k.id]=1; }); });

  h += '<div class="kartu" style="padding:.4rem .8rem"><table class="responsif"><thead><tr>'+
    "<th>Tanggal</th><th>Kegiatan</th><th>Desa</th><th>Sumber dana</th><th class=\"kanan\">Nilai</th><th>Dokumen</th><th>Status SPJ</th>"+
    "</tr></thead><tbody>"+
    daftar.map(function(k){
      var p = progresSpj(k);
      return '<tr class="klik" onclick="ke(\'detail\',\''+k.id+'\')">'+
        '<td data-l="Tanggal" style="white-space:nowrap">'+fmtTanggal(k.tanggal)+'<div class="kecil">'+(k.tanggal?esc(HARI[keTanggal(k.tanggal).getDay()]):"")+(k.jam?" · "+esc(k.jam):"")+"</div></td>"+
        '<td data-l="Kegiatan" class="tanpa-label"><strong>'+esc(k.nama||"(tanpa nama)")+"</strong>"+
          (k.contoh?' <span class="pil abu">contoh</span>':"")+(k.asal?' <span class="pil biru">schedule usulan</span>':"")+
          (bentrokId[k.id]?' <span class="pil kuning" title="Ada petugas yang juga tercatat di kegiatan lain pada tanggal ini">petugas dobel?</span>':"")+
          '<div class="kecil">'+esc(k.klaster)+" · "+esc(k.program)+(k.pj?" · PJ "+esc(k.pj):"")+"</div></td>"+
        '<td data-l="Desa">'+esc(k.desa)+"</td>"+
        '<td data-l="Sumber">'+esc(k.sumber||"—")+'<div class="kecil">'+esc(k.kodeRekening||"")+"</div></td>"+
        '<td data-l="Nilai" class="kanan" style="white-space:nowrap">'+rp(nilaiKegiatan(k))+"</td>"+
        '<td data-l="Dokumen" style="min-width:110px"><div class="batang"><i style="width:'+p.persen+'%"></i></div><div class="kecil">'+p.ada+"/"+p.perlu+" · "+p.persen+"%</div></td>"+
        '<td data-l="Status">'+pilStatus(k)+"</td></tr>";
    }).join("")+"</tbody></table></div>";
  return h;
}
/* ---------------- Formulir kegiatan ---------------- */
function kegiatanKosong(){
  return {id:"", nama:"", subkegiatan:"", anggaranId:"", klaster:KLASTER[3], program:"TBC",
    sumber:"BOK", kodeRekening:"", tanggal:hariIniISO(), jam:"08.00–13.00 WIB", desa:"Tanjungwangi",
    lokasi:"", sasaran:"", jumlahSasaran:"", tujuan:"", output:"", latarBelakang:"", caraPelaksanaan:"",
    pj:"", petugas:[{nama:"",nip:"",jabatan:"",peran:"",jumlah:"",pajak:""}],
    rab:[{uraian:"",volume:"",satuan:"",harga:"",dasar:""}], nilaiManual:"",
    statusManual:"", tanggalDiserahkan:"", catatan:"",
    nomorSuratTugas:"", tanggalSuratTugas:"", penerimaKuitansi:"", penyedia:"", dasarPesanan:"",
    lapPelaksanaan:"", lapHasil:"", lapMasalah:"", lapTindakLanjut:"",
    checklist:checklistKosong(), contoh:false};
}
function kegiatanBaru(){
  draf = kegiatanKosong();
  layar = {nama:"formulir", id:""};
  gambar(); window.scrollTo(0,0);
}
function kegiatanEdit(id){
  var k = kegiatanById(id);
  if(!k) return;
  draf = JSON.parse(JSON.stringify(k));
  if(!draf.petugas || !draf.petugas.length) draf.petugas = [{nama:"",nip:"",jabatan:"",peran:"",jumlah:"",pajak:""}];
  if(!draf.rab || !draf.rab.length) draf.rab = [{uraian:"",volume:"",satuan:"",harga:"",dasar:""}];
  layar = {nama:"formulir", id:id};
  gambar(); window.scrollTo(0,0);
}
function nilaiIsian(nama){
  var el = document.querySelector('[name="'+nama+'"]');
  return el ? el.value : "";
}
function ambilFormulir(){
  if(!draf) return;
  ["nama","subkegiatan","anggaranId","klaster","program","sumber","kodeRekening","tanggal","jam","desa",
   "lokasi","sasaran","jumlahSasaran","tujuan","output","latarBelakang","caraPelaksanaan","pj","nilaiManual",
   "statusManual","tanggalDiserahkan","catatan","nomorSuratTugas","tanggalSuratTugas","penerimaKuitansi",
   "penyedia","dasarPesanan","lapPelaksanaan","lapHasil","lapMasalah","lapTindakLanjut"].forEach(function(n){
    var el = document.querySelector('[name="'+n+'"]');
    if(el) draf[n] = el.value;
  });
  draf.petugas = Array.prototype.map.call(document.querySelectorAll("[data-petugas]"), function(baris){
    var o = {};
    ["nama","nip","jabatan","peran","jumlah","pajak"].forEach(function(n){
      var el = baris.querySelector('[data-f="'+n+'"]'); o[n] = el ? el.value : "";
    });
    return o;
  });
  draf.rab = Array.prototype.map.call(document.querySelectorAll("[data-rab]"), function(baris){
    var o = {};
    ["uraian","volume","satuan","harga","dasar"].forEach(function(n){
      var el = baris.querySelector('[data-f="'+n+'"]'); o[n] = el ? el.value : "";
    });
    return o;
  });
}
function gantiKlaster(nilai){
  ambilFormulir();
  draf.klaster = nilai;
  draf.program = (KLASTER_PROGRAM[nilai] || [])[0] || "";
  gambar();
}
function gantiAnggaran(id){
  ambilFormulir();
  draf.anggaranId = id;
  var a = anggaranById(id);
  if(a){ draf.subkegiatan = a.subkegiatan; draf.sumber = a.sumber; draf.kodeRekening = a.kodeRekening || draf.kodeRekening; }
  gambar();
}
function tambahBaris(jenis){
  ambilFormulir();
  if(jenis === "petugas") draf.petugas.push({nama:"",nip:"",jabatan:"",peran:"",jumlah:"",pajak:""});
  else draf.rab.push({uraian:"",volume:"",satuan:"",harga:"",dasar:""});
  gambar();
}
function hapusBaris(jenis, i){
  ambilFormulir();
  draf[jenis].splice(i,1);
  if(!draf[jenis].length)
    draf[jenis].push(jenis==="petugas" ? {nama:"",nip:"",jabatan:"",peran:"",jumlah:"",pajak:""}
                                       : {uraian:"",volume:"",satuan:"",harga:"",dasar:""});
  gambar();
}
function hitungRabLangsung(){
  ambilFormulir();
  document.querySelectorAll("[data-rab]").forEach(function(baris,i){
    var sel = baris.querySelector("[data-jumlah]");
    if(sel) sel.textContent = rp(angka(draf.rab[i].volume) * angka(draf.rab[i].harga));
  });
  var t = document.getElementById("totalRab");
  if(t) t.textContent = "Total RAB: " + rp(totalRab(draf));
  var sisa = document.getElementById("sisaPaguForm");
  if(sisa) sisa.innerHTML = sisaPaguHtml(draf);
}
function sisaPaguHtml(k){
  var a = anggaranById(k.anggaranId);
  if(!a) return '<span class="kecil">Belum ditautkan ke baris anggaran, jadi pagunya belum terkendali. Tautkan supaya sisa pagu terhitung sendiri.</span>';
  var lain = data.kegiatan.filter(function(x){ return x.anggaranId === a.id && x.id !== k.id; })
    .reduce(function(s,x){ return s+nilaiKegiatan(x); },0);
  var sisa = angka(a.pagu) - lain - nilaiKegiatan(k);
  return "Pagu "+esc(a.sumber)+" "+rp(a.pagu)+" · kegiatan lain "+rp(lain)+" · kegiatan ini "+rp(nilaiKegiatan(k))+
    " · sisa <strong class=\""+(sisa<0?"merah":"")+"\">"+rp(sisa)+"</strong>"+
    (sisa<0 ? ' <span class="merah">— melewati pagu. Kecilkan RAB-nya atau bicarakan revisi, jangan ditambal sumber lain.</span>' : "");
}
function simpanKegiatan(){
  ambilFormulir();
  if(!draf.nama.trim()){ toast("Nama kegiatan belum diisi."); document.querySelector('[name="nama"]').focus(); return; }
  if(!draf.tanggal){ toast("Tanggal kegiatan belum diisi."); document.querySelector('[name="tanggal"]').focus(); return; }
  if(!draf.desa){ toast("Desa belum dipilih."); document.querySelector('[name="desa"]').focus(); return; }
  if(!draf.sumber){ toast("Sumber dana belum dipilih — tentukan dari DPA/RBA, jangan ditebak."); document.querySelector('[name="sumber"]').focus(); return; }
  if(draf.rab.some(function(r){ return angka(r.volume) < 0 || angka(r.harga) < 0; }) ||
     angka(draf.nilaiManual) < 0 ||
     draf.petugas.some(function(p){ return angka(p.jumlah) < 0; })){
    toast("Ada angka negatif di RAB, nilai, atau transport. Periksa lagi — belanja tidak bisa minus."); return;
  }
  if(draf.petugas.some(function(p){
       return String(p.pajak).trim() !== "" && (angka(p.pajak) < 0 || angka(p.pajak) > 100); })){
    toast("Pajak harus antara 0 dan 100 persen, sesuai ketetapan bendahara."); return;
  }
  draf.petugas = draf.petugas.filter(function(p){ return p.nama.trim() || p.peran.trim() || p.jabatan.trim(); });
  draf.rab = draf.rab.filter(function(r){ return r.uraian.trim() || angka(r.harga) > 0; });
  if(!draf.checklist || draf.checklist.length !== 20) draf.checklist = checklistKosong();
  var id = draf.id;
  if(id){
    var i = data.kegiatan.findIndex(function(k){ return k.id === id; });
    if(i >= 0) data.kegiatan[i] = draf; else data.kegiatan.push(draf);
  }else{
    draf.id = uid(); id = draf.id;
    data.kegiatan.push(draf);
  }
  simpan();
  toast("Kegiatan tersimpan di laptop ini.");
  ke("detail", id);
}
function layarFormulir(){
  if(!draf) draf = kegiatanKosong();
  var k = draf;
  var h = '<div class="kepala"><div><h1>'+(k.id ? "Ubah kegiatan" : "Kegiatan baru")+"</h1>"+
    '<p class="sub">Isi sekali di sini. KAK, RAB, surat tugas, daftar hadir, laporan, kuitansi, dan checklist semuanya mengikuti isian ini.</p></div>'+
    '<div class="baris-tombol"><button class="btn" onclick="ke(\''+(k.id?"detail":"kegiatan")+'\',\''+k.id+'\')">Batal</button>'+
    '<button class="btn utama" onclick="simpanKegiatan()">Simpan kegiatan</button></div></div>';

  function bidang(label, isi, bantuan, kelas){
    return '<div class="'+(kelas||"")+'"><label>'+label+"</label>"+isi+
      (bantuan ? '<div class="bantuan">'+bantuan+"</div>" : "")+"</div>";
  }
  function teks(nama, contoh){ return '<input type="text" name="'+nama+'" value="'+esc(k[nama])+'" placeholder="'+esc(contoh||"")+'">'; }
  function area(nama, contoh, tinggi){ return '<textarea name="'+nama+'" placeholder="'+esc(contoh||"")+'"'+(tinggi?' style="min-height:'+tinggi+'px"':"")+">"+esc(k[nama])+"</textarea>"; }

  h += '<div class="kartu"><div class="bagian" style="margin:0"><h2><span class="nomor">1</span>Kegiatannya apa</h2>'+
    '<div class="kisi kisi-2">'+
    bidang('Nama kegiatan <span class="wajib">*</span>', teks("nama","mis. Penemuan kasus aktif TBC dan investigasi kontak"), "", "lebar-penuh")+
    bidang("Baris anggaran (pagu yang dipakai)",
      '<select name="anggaranId" onchange="gantiAnggaran(this.value)"><option value="">— belum ditautkan —</option>'+
      data.anggaran.map(function(a){
        return '<option value="'+a.id+'"'+(k.anggaranId===a.id?" selected":"")+">"+esc(a.sumber)+" · "+esc(a.subkegiatan)+(a.kodeRekening?" ("+esc(a.kodeRekening)+")":"")+"</option>";
      }).join("")+"</select>",
      data.anggaran.length ? "Memilih baris ini mengisi subkegiatan, sumber dana, dan kode rekening sendiri." :
        'Belum ada baris anggaran. <a href="#" onclick="ke(\'anggaran\');return false">Tambahkan dari DPA/RBA</a> supaya pagu terkendali.', "lebar-penuh")+
    bidang("Subkegiatan (sesuai DPA/RBA)", teks("subkegiatan","Salin persis dari DPA/RBA"), "", "lebar-penuh")+
    bidang("Klaster", '<select name="klaster" onchange="gantiKlaster(this.value)">'+pilihanHtml(KLASTER,k.klaster)+"</select>")+
    bidang("Program", '<select name="program">'+pilihanHtml(KLASTER_PROGRAM[k.klaster]||[],k.program)+"</select>",
      "Daftarnya mengikuti klaster yang dipilih (35 program).")+
    bidang("Sumber dana", '<select name="sumber">'+pilihanHtml(SUMBER,k.sumber,"— pilih sumber dana —")+"</select>",
      "Satu kegiatan, satu sumber dana.")+
    bidang("Kode rekening", teks("kodeRekening","Dari DPA/RBA"))+
    "</div></div></div>";

  h += '<div class="kartu"><div class="bagian" style="margin:0"><h2><span class="nomor">2</span>Kapan, di mana, untuk siapa</h2>'+
    '<div class="kisi kisi-3">'+
    bidang('Tanggal kegiatan <span class="wajib">*</span>', '<input type="date" name="tanggal" value="'+esc(k.tanggal)+'">')+
    bidang("Jam", teks("jam","08.00–13.00 WIB"))+
    bidang("Desa", '<select name="desa">'+pilihanHtml(DESA,k.desa,"— pilih desa —")+"</select>")+
    bidang("Lokasi", teks("lokasi","mis. Balai Desa dan rumah kontak pasien"), "", "lebar-2")+
    bidang("Jumlah sasaran", teks("jumlahSasaran","mis. 25 orang"))+
    bidang("Sasaran", teks("sasaran","mis. Kontak serumah pasien TBC dan warga dengan gejala batuk"), "", "lebar-penuh")+
    bidang("Penanggung jawab program", teks("pj","Nama PJ program"))+
    bidang("Nomor surat tugas", teks("nomorSuratTugas","Boleh menyusul"))+
    bidang("Tanggal surat tugas", '<input type="date" name="tanggalSuratTugas" value="'+esc(k.tanggalSuratTugas)+'">',
      "Harus sebelum kegiatan — dan tanggalnya jujur, jangan backdate.")+
    "</div></div></div>";

  h += '<div class="kartu"><div class="bagian" style="margin:0"><h2><span class="nomor">3</span>Isi KAK</h2>'+
    '<p class="kecil">Boleh diisi belakangan, tapi KAK yang baik ditulis sebelum kegiatan. Bagian yang kosong akan tercetak sebagai garis titik-titik.</p>'+
    '<div class="kisi kisi-2">'+
    bidang("Latar belakang", area("latarBelakang","Masalah nyata di wilayah ini dengan angka: capaian program, sasaran yang belum terjangkau, dan mengapa kegiatan ini harus dilakukan sekarang."), "", "lebar-penuh")+
    bidang("Tujuan", area("tujuan","mis. Menemukan kasus TBC lebih dini dan memeriksa kontak serumah."))+
    bidang("Output yang diharapkan", area("output","mis. Kontak terskrining, terduga diperiksa TCM, data masuk SITB."))+
    bidang("Cara pelaksanaan", area("caraPelaksanaan","Persiapan, pelaksanaan (siapa melakukan apa), lalu tindak lanjutnya."), "", "lebar-penuh")+
    "</div></div></div>";

  /* Petugas */
  h += '<div class="kartu"><div class="bagian" style="margin:0"><h2><span class="nomor">4</span>Petugas</h2>'+
    '<p class="kecil">Nama di sini yang muncul di surat tugas dan daftar transport/honor, jadi ketiganya tidak mungkin berbeda. Jumlah transport/honor dan pajak boleh dikosongkan untuk ditulis tangan — tarif pajak ditetapkan bendahara, bukan aplikasi ini.</p>'+
    k.petugas.map(function(p,i){
      function f(nama,label,contoh,tipe){
        return "<div><label>"+label+'</label><input type="'+(tipe||"text")+'" data-f="'+nama+'" value="'+esc(p[nama])+'" placeholder="'+esc(contoh||"")+'"></div>';
      }
      return '<div class="baris-dinamis" data-petugas><div class="kisi kisi-3">'+
        f("nama","Nama petugas "+(i+1),"Nama lengkap")+f("jabatan","Jabatan / asal","mis. Perawat, bidan desa, kader")+
        f("peran","Peran dalam kegiatan","mis. Pemegang program TBC")+
        f("nip","NIP (bila ada)","")+f("jumlah","Transport/honor kotor (Rp)","Kosongkan bila ditulis tangan","number")+
        f("pajak","Pajak % (dari bendahara)","Jangan ditebak","number")+
        '</div><div class="baris-tombol" style="margin-top:.5rem"><button class="btn kecil-btn bahaya" onclick="hapusBaris(\'petugas\','+i+')">Hapus petugas ini</button></div></div>';
    }).join("")+
    '<button class="btn" onclick="tambahBaris(\'petugas\')">'+ikon("tambah")+' Tambah petugas</button></div></div>';

  /* RAB */
  h += '<div class="kartu"><div class="bagian" style="margin:0"><h2><span class="nomor">5</span>RAB</h2>'+
    '<p class="kecil">Volume dikali harga satuan terhitung sendiri, dan total RAB menjadi nilai kegiatan. Harga satuan mengikuti standar harga yang berlaku; volume harus masuk akal terhadap jumlah peserta dan petugas di surat tugas.</p>'+
    k.rab.map(function(r,i){
      return '<div class="baris-dinamis" data-rab><div class="kisi kisi-4">'+
        '<div class="lebar-2"><label>Uraian belanja '+(i+1)+'</label><input type="text" data-f="uraian" value="'+esc(r.uraian)+'" placeholder="mis. Transport petugas"></div>'+
        '<div><label>Volume</label><input type="number" step="any" data-f="volume" value="'+esc(r.volume)+'" oninput="hitungRabLangsung()"></div>'+
        '<div><label>Satuan</label><input type="text" data-f="satuan" value="'+esc(r.satuan)+'" placeholder="orang, paket, lembar"></div>'+
        '<div><label>Harga satuan (Rp)</label><input type="number" data-f="harga" value="'+esc(r.harga)+'" oninput="hitungRabLangsung()"></div>'+
        '<div class="lebar-2"><label>Dasar harga / kode rekening</label><input type="text" data-f="dasar" value="'+esc(r.dasar)+'" placeholder="mis. Standar harga Kab. Subang"></div>'+
        '<div><label>Jumlah</label><div data-jumlah style="font-weight:750;padding:.6rem 0">'+rp(angka(r.volume)*angka(r.harga))+"</div></div>"+
        '</div><div class="baris-tombol"><button class="btn kecil-btn bahaya" onclick="hapusBaris(\'rab\','+i+')">Hapus baris ini</button></div></div>';
    }).join("")+
    '<div class="baris-tombol"><button class="btn" onclick="tambahBaris(\'rab\')">'+ikon("tambah")+' Tambah baris RAB</button>'+
    '<button class="btn" onclick="isiRabUmum()">Isi uraian yang biasa dipakai</button></div>'+
    '<div class="total-besar" id="totalRab">Total RAB: '+rp(totalRab(k))+"</div>"+
    '<p id="sisaPaguForm" style="text-align:right">'+sisaPaguHtml(k)+"</p>"+
    '<div class="kisi kisi-2" style="margin-top:1rem">'+
    bidang("Nilai kegiatan bila tanpa RAB (Rp)", '<input type="number" name="nilaiManual" value="'+esc(k.nilaiManual)+'" oninput="hitungRabLangsung()">',
      "Hanya dipakai kalau RAB di atas kosong, misalnya kegiatan tanpa biaya atau belanja satu baris.")+
    "</div></div></div>";

  /* Laporan + dokumen lain */
  h += '<div class="kartu"><div class="bagian" style="margin:0"><h2><span class="nomor">6</span>Laporan dan dokumen pembayaran</h2>'+
    '<p class="kecil">Diisi sesudah kegiatan. Tulis apa adanya, termasuk yang tidak berjalan sesuai rencana — laporan yang jujur jauh lebih aman daripada laporan yang mulus.</p>'+
    '<div class="kisi kisi-2">'+
    bidang("Pelaksanaan", area("lapPelaksanaan","Apa yang benar-benar dilakukan, jam mulai–selesai, petugas yang hadir, perubahan dari rencana."))+
    bidang("Hasil dan capaian output", area("lapHasil","Angka: sasaran datang, terskrining, ditemukan kasus, dirujuk, ditindaklanjuti. Bandingkan dengan target KAK."))+
    bidang("Masalah di lapangan", area("lapMasalah","Sasaran tidak datang, bahan kurang, cuaca, alat."))+
    bidang("Tindak lanjut", area("lapTindakLanjut","Siapa mengerjakan apa dan tanggalnya: rujukan, kunjungan ulang, hasil lab, input aplikasi."))+
    bidang("Yang menerima kuitansi", teks("penerimaKuitansi","Nama orang atau badan usaha"))+
    bidang("Penyedia barang/jasa (berita acara)", teks("penyedia","Kosongkan bila tidak ada barang"))+
    bidang("Dasar pesanan / SPK / kontrak", teks("dasarPesanan",""), "", "lebar-penuh")+
    "</div></div></div>";

  h += '<div class="kartu"><div class="bagian" style="margin:0"><h2><span class="nomor">7</span>Status SPJ</h2>'+
    '<div class="kisi kisi-3">'+
    bidang("Status akhir",
      '<select name="statusManual"><option value="">Ikuti checklist ('+esc(statusSaran(k))+")</option>"+
      STATUS_MANUAL.map(function(s){ return '<option'+(k.statusManual===s?" selected":"")+">"+esc(s)+"</option>"; }).join("")+"</select>",
      "Aplikasi menyarankan belum dibuat / kurang dokumen / lengkap dari checklist. Diserahkan, terbayar, dan bermasalah tetap keputusan manual.")+
    bidang("Tanggal diserahkan ke bendahara", '<input type="date" name="tanggalDiserahkan" value="'+esc(k.tanggalDiserahkan)+'">')+
    bidang("Catatan", teks("catatan","Kekurangan, siapa memegang berkasnya"))+
    '</div><div class="baris-tombol" style="margin-top:1.2rem">'+
    '<button class="btn utama" onclick="simpanKegiatan()">Simpan kegiatan</button>'+
    '<button class="btn" onclick="ke(\''+(k.id?"detail":"kegiatan")+'\',\''+k.id+'\')">Batal</button></div></div></div>';
  return h;
}
function isiRabUmum(){
  ambilFormulir();
  var ada = draf.rab.filter(function(r){ return r.uraian.trim(); });
  ["Transport petugas","Transport kader/peserta","Konsumsi","Penggandaan formulir/materi","Bahan habis pakai"]
    .forEach(function(u){
      if(!ada.some(function(r){ return r.uraian.trim().toLowerCase() === u.toLowerCase(); }))
        ada.push({uraian:u,volume:"",satuan:"",harga:"",dasar:""});
    });
  draf.rab = ada;
  gambar();
  toast("Uraian biasa ditambahkan. Hapus yang tidak dipakai, harga satuannya tetap dari standar harga.");
}
/* ---------------- Rincian kegiatan & checklist ---------------- */
function ubahChecklist(id, i, kunci, nilai){
  var k = kegiatanById(id);
  if(!k) return;
  if(!k.checklist || k.checklist.length !== 20) k.checklist = checklistKosong();
  k.checklist[i][kunci] = nilai;
  simpan();
  if(kunci === "status") gambar();
}
function ubahStatusManual(id, nilai){
  var k = kegiatanById(id);
  if(!k) return;
  k.statusManual = nilai;
  if((nilai === "Diserahkan" || nilai === "Terbayar") && !k.tanggalDiserahkan)
    k.tanggalDiserahkan = hariIniISO();
  simpan(); gambar();
  toast("Status SPJ diperbarui.");
}
function duplikatKegiatan(id){
  var k = kegiatanById(id);
  if(!k) return;
  var salinan = JSON.parse(JSON.stringify(k));
  salinan.id = uid();
  salinan.nama = k.nama + " (salinan)";
  salinan.checklist = checklistKosong();
  salinan.statusManual = ""; salinan.tanggalDiserahkan = "";
  salinan.nomorSuratTugas = ""; salinan.tanggalSuratTugas = "";
  salinan.contoh = false; delete salinan.asal;
  salinan.lapPelaksanaan = salinan.lapHasil = salinan.lapMasalah = salinan.lapTindakLanjut = "";
  data.kegiatan.push(salinan); simpan();
  toast("Disalin dengan checklist kosong. Ganti tanggal, desa, dan nomor surat tugasnya.");
  kegiatanEdit(salinan.id);
}
function hapusKegiatan(id){
  var k = kegiatanById(id);
  if(!k) return;
  konfirmasi("Hapus kegiatan ini?",
    "<strong>"+esc(k.nama)+"</strong> ("+fmtTanggal(k.tanggal)+", "+esc(k.desa)+") beserta RAB dan checklist-nya akan hilang dari laptop ini. Berkas kertasnya tentu tidak ikut hilang, tapi catatannya di sini tidak bisa dikembalikan kecuali dari backup JSON.",
    "Ya, hapus", function(){
      data.kegiatan = data.kegiatan.filter(function(x){ return x.id !== id; });
      simpan(); toast("Kegiatan dihapus."); ke("kegiatan");
    }, true);
}
function layarDetail(){
  var k = kegiatanById(layar.id);
  if(!k) return '<div class="kartu kosong"><h2>Kegiatannya tidak ditemukan</h2><p>Mungkin sudah dihapus.</p><div class="baris-tombol"><button class="btn utama" onclick="ke(\'kegiatan\')">Kembali ke daftar</button></div></div>';
  var p = progresSpj(k);
  var a = anggaranById(k.anggaranId);
  var bentrok = bentrokKegiatan(k.id);
  var h = '<div class="kepala"><div><p class="kecil" style="margin:0"><a href="#" onclick="ke(\'kegiatan\');return false">← Kegiatan &amp; SPJ</a></p>'+
    "<h1>"+esc(k.nama||"(tanpa nama)")+(k.contoh?' <span class="pil abu">contoh</span>':"")+"</h1>"+
    '<p class="sub">'+fmtTanggal(k.tanggal,true)+(k.jam?" · "+esc(k.jam):"")+" · "+esc(k.desa)+" · "+esc(k.program)+"</p></div>"+
    '<div class="baris-tombol no-print"><button class="btn utama" onclick="cetakKegiatan(\''+k.id+'\')">Cetak dokumen</button>'+
    '<button class="btn" onclick="kegiatanEdit(\''+k.id+'\')">Ubah data</button>'+
    '<button class="btn" onclick="duplikatKegiatan(\''+k.id+'\')">Duplikat</button>'+
    '<button class="btn bahaya" onclick="hapusKegiatan(\''+k.id+'\')">Hapus</button></div></div>';

  if(terlambat(k))
    h += '<div class="sorotan merah-kotak"><strong>SPJ ini sudah lewat '+hariKerjaLewat(k.tanggal)+' hari kerja</strong> dan berkasnya belum tercatat diserahkan. Kekurangannya: '+
      (p.belum.length ? p.belum.slice(0,5).map(function(i){ return esc(DOKUMEN_SPJ[i]); }).join("; ")+(p.belum.length>5?"; dan "+(p.belum.length-5)+" dokumen lagi":"") : "checklist sudah lengkap, tinggal diserahkan ke bendahara dan dicatat tanda terimanya")+".</div>";
  if(bentrok.length)
    h += '<div class="sorotan kuning-kotak"><strong>Periksa petugas yang dobel pada tanggal ini.</strong><ul>'+
      bentrok.map(function(b){
        return "<li><strong>"+esc(b.nama)+"</strong> juga tercatat di "+
          b.kegiatan.filter(function(x){ return x.id!==k.id; }).map(function(x){
            return '<a href="#" onclick="ke(\'detail\',\''+x.id+'\');return false">'+esc(x.nama)+"</a> ("+esc(x.desa)+")";
          }).join(", ")+". Pastikan transport/honornya tidak dibayar dua kali.</li>";
      }).join("")+"</ul></div>";

  h += '<div class="kisi kisi-3" style="margin-bottom:1.1rem">'+
    '<div class="kartu-angka"><span class="label">Dokumen SPJ</span><span class="angka" style="display:block">'+p.persen+'%</span>'+
      '<div class="batang"><i style="width:'+p.persen+'%"></i></div><span class="ket">'+p.ada+" dari "+p.perlu+" dokumen yang diperlukan"+(p.perlu<20?" ("+(20-p.perlu)+" ditandai tidak perlu)":"")+"</span></div>"+
    '<div class="kartu-angka"><span class="label">Nilai kegiatan</span><span class="angka" style="display:block;font-size:1.55rem">'+rp(nilaiKegiatan(k))+'</span>'+
      '<span class="ket">'+(totalRab(k)>0 ? (k.rab||[]).length+" baris RAB" : "Nilai manual, RAB masih kosong")+" · "+esc(k.sumber||"sumber belum diisi")+"</span></div>"+
    '<div class="kartu-angka"><span class="label">Status SPJ</span><div style="margin:.45rem 0">'+pilStatus(k)+"</div>"+
      '<select class="no-print" onchange="ubahStatusManual(\''+k.id+'\',this.value)" aria-label="Status akhir SPJ">'+
      '<option value="">Ikuti checklist ('+esc(statusSaran(k))+")</option>"+
      STATUS_MANUAL.map(function(s){ return '<option'+(k.statusManual===s?" selected":"")+">"+esc(s)+"</option>"; }).join("")+"</select></div></div>";

  function baris(label, nilai){ return nilai ? "<dt>"+label+"</dt><dd>"+nilai+"</dd>" : ""; }
  h += '<div class="kartu"><h2>Data kegiatan</h2><dl class="dl">'+
    baris("Subkegiatan", esc(k.subkegiatan))+
    baris("Klaster / program", esc(k.klaster)+" · "+esc(k.program))+
    baris("Sumber dana", esc(k.sumber)+(k.kodeRekening?" · kode rekening "+esc(k.kodeRekening):""))+
    baris("Baris anggaran", a ? esc(a.subkegiatan)+" — "+sisaPaguHtml(k) : '<span class="merah">Belum ditautkan, pagunya belum terkendali.</span>')+
    baris("Waktu", fmtTanggal(k.tanggal,true)+(k.jam?", "+esc(k.jam):""))+
    baris("Tempat", esc([k.lokasi,"Desa "+k.desa].filter(Boolean).join(", ")))+
    baris("Sasaran", esc(k.sasaran)+(k.jumlahSasaran?" ("+esc(k.jumlahSasaran)+")":""))+
    baris("Tujuan", esc(k.tujuan))+
    baris("Output", esc(k.output))+
    baris("Penanggung jawab", esc(k.pj))+
    baris("Surat tugas", (k.nomorSuratTugas?"Nomor "+esc(k.nomorSuratTugas):"")+(k.tanggalSuratTugas?(k.nomorSuratTugas?", ":"")+"tanggal "+fmtTanggal(k.tanggalSuratTugas):""))+
    baris("Diserahkan", k.tanggalDiserahkan ? fmtTanggal(k.tanggalDiserahkan,true) : "")+
    baris("Catatan", esc(k.catatan))+
    "</dl></div>";

  if((k.petugas||[]).length)
    h += '<div class="kartu"><h2>Petugas</h2><table class="responsif"><thead><tr><th>Nama</th><th>Jabatan / asal</th><th>Peran</th><th class="kanan">Transport/honor</th></tr></thead><tbody>'+
      k.petugas.map(function(p2){
        return '<tr><td data-l="Nama" class="tanpa-label"><strong>'+esc(p2.nama||"(nama belum diisi)")+"</strong>"+(p2.nip?'<div class="kecil">NIP '+esc(p2.nip)+"</div>":"")+"</td>"+
          '<td data-l="Jabatan">'+esc(p2.jabatan||"—")+'</td><td data-l="Peran">'+esc(p2.peran||"—")+"</td>"+
          '<td data-l="Transport" class="kanan">'+(angka(p2.jumlah)?rp(p2.jumlah)+(p2.pajak!==""&&p2.pajak!=null?' <span class="kecil">(pajak '+esc(p2.pajak)+"%)</span>":""):"—")+"</td></tr>";
      }).join("")+"</tbody></table></div>";

  if((k.rab||[]).length)
    h += '<div class="kartu"><h2>RAB</h2><table class="responsif"><thead><tr><th>Uraian</th><th>Volume</th><th class="kanan">Harga satuan</th><th class="kanan">Jumlah</th></tr></thead><tbody>'+
      k.rab.map(function(r){
        return '<tr><td data-l="Uraian" class="tanpa-label">'+esc(r.uraian)+(r.dasar?'<div class="kecil">'+esc(r.dasar)+"</div>":"")+"</td>"+
          '<td data-l="Volume">'+esc(r.volume)+" "+esc(r.satuan)+'</td><td data-l="Harga" class="kanan">'+rp(r.harga)+"</td>"+
          '<td data-l="Jumlah" class="kanan">'+rp(angka(r.volume)*angka(r.harga))+"</td></tr>";
      }).join("")+'</tbody><tfoot><tr><td colspan="3" class="kanan"><strong>Total</strong></td><td class="kanan"><strong>'+rp(totalRab(k))+"</strong></td></tr></tfoot></table></div>";

  /* Checklist */
  var c = (k.checklist && k.checklist.length === 20) ? k.checklist : checklistKosong();
  h += '<div class="kartu"><h2>Checklist SPJ — 20 dokumen</h2>'+
    '<p class="kecil">Tandai <strong>Tidak perlu</strong> untuk dokumen yang memang tidak berlaku, misalnya berita acara barang pada kegiatan tanpa barang, supaya persennya jujur. Urutan tanggal harus logis: KAK dan surat tugas sebelum kegiatan, laporan dan kuitansi sesudahnya. Jangan serahkan SPJ yang masih punya “Belum” pada dokumen wajib.</p>'+
    DOKUMEN_SPJ.map(function(dok,i){
      var st = c[i].status;
      return '<div class="cek-baris '+(st==="Ada"?"sudah":st==="Tidak perlu"?"tidak-perlu":"")+'">'+
        '<div class="no">'+(i+1)+'</div><div class="dok">'+esc(dok)+"</div>"+
        '<select class="'+(st==="Ada"?"st-ada":st==="Belum"?"st-belum":"")+'" onchange="ubahChecklist(\''+k.id+"',"+i+',\'status\',this.value)" aria-label="Status dokumen '+(i+1)+'">'+
        ["Belum","Ada","Tidak perlu"].map(function(s){ return '<option'+(st===s?" selected":"")+">"+s+"</option>"; }).join("")+"</select>"+
        '<input class="cek-catatan" type="text" value="'+esc(c[i].catatan)+'" placeholder="Catatan / siapa memegang" onchange="ubahChecklist(\''+k.id+"',"+i+',\'catatan\',this.value)">'+
        "</div>";
    }).join("")+
    '<div class="baris-tombol no-print" style="margin-top:1rem">'+
    '<button class="btn" onclick="tandaiSemua(\''+k.id+'\',\'Ada\')">Tandai semua yang belum jadi Ada</button>'+
    '<button class="btn" onclick="cetakKegiatan(\''+k.id+'\',\'checklist\')">Cetak checklist ini</button></div></div>';
  return h;
}
function tandaiSemua(id, status){
  konfirmasi("Tandai semua dokumen jadi “Ada”?",
    "Hanya lakukan ini kalau berkasnya memang sudah di tangan dan sudah diperiksa satu per satu. Checklist yang ditandai lengkap padahal berkasnya belum ada justru menghilangkan gunanya aplikasi ini.",
    "Sudah saya periksa, tandai", function(){
      var k = kegiatanById(id);
      if(!k) return;
      if(!k.checklist || k.checklist.length !== 20) k.checklist = checklistKosong();
      k.checklist.forEach(function(x){ if(x.status === "Belum") x.status = status; });
      simpan(); gambar();
    });
}


/* ---------------- Matrix Kegiatan & Schedule Usulan (template) ---------------- */
var filterMatrix = {cari:"",klaster:"",program:"",frekuensi:"",sumber:""};
var filterSchedule = {cari:"",klaster:"",program:"",desa:"",tanggal:"",jenis:"",mode:"klaster"};
var matrixTerbuka = 0;
function unikDari(daftar,kunci){ var s=[]; daftar.forEach(function(x){ if(x[kunci]&&s.indexOf(x[kunci])<0)s.push(x[kunci]); }); return s; }
function cocokCari(cari,kolom){ return !cari || kolom.join(" ").toLowerCase().replace(/\s+/g," ").indexOf(cari.trim().toLowerCase().replace(/\s+/g," "))>=0; }
function ubahFilterTemplate(jenis,kunci,nilai){
  var f = jenis==="matrix"?filterMatrix:filterSchedule; f[kunci]=nilai;
  if(kunci==="klaster") f.program="";
  gambar();
  if(kunci==="cari"){ var el=document.getElementById(jenis==="matrix"?"mCari":"sCari"); if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length);} }
}
function cetakLanskap(){
  var lama=document.getElementById("orientasiCetak"); if(lama) lama.remove();
  var st=document.createElement("style"); st.id="orientasiCetak";
  st.textContent="@media print{@page{size:A4 landscape;margin:10mm}}";
  document.head.appendChild(st); window.print();
  setTimeout(function(){ var x=document.getElementById("orientasiCetak"); if(x)x.remove(); },600);
}
function labelTemplate(){
  return '<div class="sorotan kuning-kotak"><strong>Template/usulan, bukan dokumen resmi.</strong> Ini bukan POA/DPA dan bukan jadwal resmi Puskesmas Tanjungwangi. Nama posyandu, hari buka, penanggung jawab, dan sumber dana wajib disesuaikan dengan data lapangan, POA, DPA/RBA, dan juknis tahun berjalan sebelum dipakai.</div>';
}
function matrixTersaring(){
  var f=filterMatrix;
  return MATRIX_KEGIATAN.filter(function(x){
    return (!f.klaster||x.klaster===f.klaster)&&(!f.program||x.program===f.program)&&
      (!f.frekuensi||x.frekuensi===f.frekuensi)&&(!f.sumber||x.sumber===f.sumber)&&
      cocokCari(f.cari,[x.klaster,x.program,x.kegiatan,x.sasaran,x.frekuensi,x.schedule,x.sumber,x.output,x.beban]);
  });
}
function bulanMatrix(x){
  var sing=["J","F","M","A","M","J","J","A","S","O","N","D"];
  return '<span class="bulan-tanda" title="Bulan berjalan menurut sheet Schedule Tahunan">'+
    x.bulan.map(function(b,i){ return b?"<b>"+sing[i]+"</b>":"·"; }).join(" ")+"</span>";
}
function layarMatrix(){
  var f=filterMatrix, daftar=matrixTersaring();
  var sumberData=f.klaster?MATRIX_KEGIATAN.filter(function(x){return x.klaster===f.klaster;}):MATRIX_KEGIATAN;
  var h='<div class="kepala"><div><h1>Matrix Kegiatan per Klaster</h1><p class="sub">108 kegiatan semua program puskesmas, persis file matrix yang sudah disusun. Buka detail untuk sasaran, output, dan bulan berjalannya, atau jadikan barisnya kegiatan nyata.</p></div>'+
    '<div class="baris-tombol no-print"><button class="btn" onclick="cetakLanskap()">'+ikon("cetak")+' Cetak hasil filter</button></div></div>'+labelTemplate();
  h+='<div class="filter no-print"><div class="kisi kisi-4">'+
    '<div class="lebar-2"><label for="mCari">Cari kegiatan, sasaran, output…</label><input id="mCari" type="search" value="'+esc(f.cari)+'" oninput="ubahFilterTemplate(\'matrix\',\'cari\',this.value)" placeholder="mis. TBC, stunting, posyandu"></div>'+
    '<div><label>Klaster</label><select onchange="ubahFilterTemplate(\'matrix\',\'klaster\',this.value)">'+pilihanHtml(KLASTER,f.klaster,"Semua klaster")+'</select></div>'+
    '<div><label>Program</label><select onchange="ubahFilterTemplate(\'matrix\',\'program\',this.value)">'+pilihanHtml(unikDari(sumberData,"program"),f.program,"Semua program")+'</select></div>'+
    '<div><label>Frekuensi</label><select onchange="ubahFilterTemplate(\'matrix\',\'frekuensi\',this.value)">'+pilihanHtml(unikDari(MATRIX_KEGIATAN,"frekuensi").sort(),f.frekuensi,"Semua frekuensi")+'</select></div>'+
    '<div><label>Sumber dana umum</label><select onchange="ubahFilterTemplate(\'matrix\',\'sumber\',this.value)">'+pilihanHtml(unikDari(MATRIX_KEGIATAN,"sumber").sort(),f.sumber,"Semua sumber")+'</select></div>'+
    '</div><div class="baris-tombol" style="margin-top:.8rem"><span class="kecil">Menampilkan <strong>'+daftar.length+'</strong> dari 108 kegiatan</span>'+
    '<button class="btn kecil-btn" onclick="filterMatrix={cari:\'\',klaster:\'\',program:\'\',frekuensi:\'\',sumber:\'\'};gambar()">Bersihkan filter</button></div></div>';
  if(!daftar.length) return h+'<div class="kartu kosong"><h2>Tidak ada yang cocok</h2><p>Longgarkan filternya.</p></div>';
  KLASTER.forEach(function(k){
    var isi=daftar.filter(function(x){return x.klaster===k;}); if(!isi.length)return;
    h+='<div class="grup-judul">'+esc(k)+' <span class="kecil" style="font-weight:400">· '+isi.length+' kegiatan</span></div>'+
      '<div class="kartu" style="padding:.4rem .8rem;overflow-x:auto"><table class="tabel-padat"><thead><tr><th>No</th><th>Program</th><th>Kegiatan</th><th>Frekuensi</th><th>Schedule usulan</th><th>Sumber dana umum</th><th>Beban PPTK</th><th>Bulan</th><th class="no-print"></th></tr></thead><tbody>';
    isi.forEach(function(x){
      h+='<tr><td>'+x.no+'</td><td>'+esc(x.program)+'</td><td><strong>'+esc(x.kegiatan)+'</strong></td><td>'+esc(x.frekuensi)+'</td><td>'+esc(x.schedule)+'</td><td>'+esc(x.sumber)+'</td><td>'+esc(x.beban)+'</td><td>'+bulanMatrix(x)+'</td>'+
        '<td class="no-print" style="white-space:nowrap"><button class="btn kecil-btn" onclick="matrixTerbuka=matrixTerbuka==='+x.no+'?0:'+x.no+';gambar()">'+(matrixTerbuka===x.no?"Tutup":"Detail")+'</button> '+
        '<button class="btn kecil-btn utama" onclick="matrixJadiKegiatan('+x.no+')">Jadikan Kegiatan</button></td></tr>';
      if(matrixTerbuka===x.no){
        var bulanNama=BULAN.filter(function(b,i){return x.bulan[i];});
        h+='<tr class="detail-baris"><td colspan="9"><div class="detail-kisi">'+
          '<div><strong>Sasaran / lokasi</strong><br>'+esc(x.sasaran||"—")+'</div>'+
          '<div><strong>Output / indikator</strong><br>'+esc(x.output||"—")+'</div>'+
          '<div><strong>Beban PPTK</strong><br>'+esc(x.beban||"—")+'<br><strong>Bulan berjalan</strong><br>'+esc(bulanNama.length===12?"Sepanjang tahun":bulanNama.join(", ")||"—")+'</div>'+
          '</div></td></tr>';
      }
    });
    h+='</tbody></table></div>';
  });
  return h;
}
function sumberPasti(s){
  return {"BOK":"BOK","APBD":"APBD","BLUD":"BLUD","Kapitasi":"Kapitasi JKN","Kapitasi JKN":"Kapitasi JKN","Non-kapitasi":"Non-kapitasi"}[String(s||"").trim()]||"";
}
function matrixJadiKegiatan(no){
  var x=MATRIX_KEGIATAN.find(function(m){return m.no===no;}); if(!x)return;
  draf=kegiatanKosong();
  draf.nama=x.kegiatan; draf.klaster=x.klaster; draf.program=x.program;
  draf.sasaran=x.sasaran; draf.output=x.output; draf.sumber=sumberPasti(x.sumber);
  draf.tanggal=""; draf.desa=""; draf.asal="Matrix kegiatan (template)";
  draf.catatan="Dari Matrix Kegiatan no. "+x.no+" (template, bukan POA/DPA). Frekuensi: "+x.frekuensi+". Schedule usulan: "+x.schedule+". Sumber dana umum di matrix: "+(x.sumber||"—")+" — yang menentukan DPA/RBA dan juknis. Beban PPTK: "+x.beban+".";
  layar={nama:"formulir",id:""}; gambar(); window.scrollTo(0,0);
  toast("Formulir terisi dari matrix. Tinggal pilih tanggal, desa, sumber dana pasti, dan RAB.");
}
function scheduleTersaring(){
  var f=filterSchedule;
  return SCHEDULE_USULAN.filter(function(x){
    return (!f.klaster||x.klaster===f.klaster)&&(!f.program||x.program===f.program)&&
      (!f.desa||x.desa===f.desa)&&(!f.tanggal||x.tanggal===f.tanggal)&&
      (!f.jenis||(f.jenis==="bertanggal"?!!x.tanggal:!x.tanggal))&&
      cocokCari(f.cari,[x.klaster,x.program,x.kegiatan,x.desa,x.lokasi,x.tim,x.dokumen,x.hari]);
  });
}
function kunciDuplikat(nama,tanggal,desa){ return normalNama(nama)+"|"+(tanggal||"")+"|"+normalNama(desa); }
function kegiatanDariSchedule(x){
  var k=kegiatanKosong();
  k.id=uid(); k.nama=x.kegiatan; k.klaster=x.klaster; k.program=x.program;
  k.tanggal=x.tanggal; k.jam=x.jam; k.desa=x.desa; k.lokasi=x.lokasi;
  k.sumber=""; k.rab=[]; k.petugas=[]; k.checklist=checklistKosong();
  k.statusManual=""; k.tanggalDiserahkan=""; k.contoh=false;
  k.asal="Schedule usulan Januari 2027";
  k.catatan="Diimpor dari Schedule Usulan Januari 2027 (bukan jadwal resmi/POA). Tim/PJ usulan: "+(x.tim||"—")+". Dokumen PPTK: "+(x.dokumen||"—")+". Sumber dana, PJ bernama, petugas, dan RAB belum diisi — lengkapi dari POA/DPA sebelum kegiatan.";
  return k;
}
function imporSchedule(daftar){
  var ada={}; data.kegiatan.forEach(function(k){ ada[kunciDuplikat(k.nama,k.tanggal,k.desa)]=1; });
  var masuk=0,lewat=0;
  daftar.filter(function(x){return !!x.tanggal;}).forEach(function(x){
    var kunci=kunciDuplikat(x.kegiatan,x.tanggal,x.desa);
    if(ada[kunci]){ lewat++; return; }
    ada[kunci]=1; data.kegiatan.push(kegiatanDariSchedule(x)); masuk++;
  });
  if(masuk) simpan();
  return {masuk:masuk,lewat:lewat};
}
function imporScheduleSatu(i){
  var x=SCHEDULE_USULAN[i]; if(!x||!x.tanggal)return;
  var r=imporSchedule([x]); gambar();
  toast(r.masuk?"Masuk ke Kegiatan & SPJ, status belum dibuat. Lengkapi sumber dana dan RAB-nya.":"Sudah ada kegiatan dengan nama, tanggal, dan desa yang sama — dilewati.");
}
function imporScheduleFilter(){
  var daftar=scheduleTersaring().filter(function(x){return !!x.tanggal;});
  if(!daftar.length){ toast("Hasil filter ini tidak punya baris bertanggal."); return; }
  konfirmasi("Masukkan "+daftar.length+" kegiatan?",
    "Semua baris <strong>bertanggal</strong> hasil filter ini masuk ke Kegiatan &amp; SPJ dengan status belum dibuat, RAB dan sumber dana kosong. Yang nama+tanggal+desanya sudah ada dilewati. Layanan tiap hari kerja tidak diimpor. Ini schedule usulan, jadi periksa dulu terhadap POA.",
    "Ya, masukkan", function(){
      var r=imporSchedule(daftar); gambar();
      toast(r.masuk+" kegiatan masuk, "+r.lewat+" dilewati karena sudah ada.");
    });
}
function barisScheduleHtml(x,tampilTanggal){
  return '<tr><td style="white-space:nowrap">'+(x.tanggal?fmtTanggal(x.tanggal)+'<div class="kecil">'+esc(x.hari)+' · '+esc(x.jam)+'</div>':'Tiap hari kerja<div class="kecil">'+esc(x.jam)+'</div>')+'</td>'+
    '<td>'+esc(x.program)+'<div class="kecil">'+esc(x.klaster)+'</div></td>'+
    '<td><strong>'+esc(x.kegiatan)+'</strong>'+(x.dokumen?'<div class="kecil">Dokumen: '+esc(x.dokumen)+'</div>':'')+'</td>'+
    '<td>'+esc(x.desa)+'<div class="kecil">'+esc(x.lokasi)+'</div></td><td>'+esc(x.tim)+'</td>'+
    '<td class="no-print">'+(x.tanggal?'<button class="btn kecil-btn utama" onclick="imporScheduleSatu('+x.i+')">Masukkan ke Kegiatan</button>':'<span class="kecil">layanan tetap</span>')+'</td></tr>';
}
function tabelSchedule(daftar){
  return '<div class="kartu" style="padding:.4rem .8rem;overflow-x:auto"><table class="tabel-padat"><thead><tr><th>Tanggal / jam</th><th>Program</th><th>Kegiatan</th><th>Desa / lokasi</th><th>Tim / PJ usulan</th><th class="no-print"></th></tr></thead><tbody>'+
    daftar.map(function(x){return barisScheduleHtml(x);}).join("")+'</tbody></table></div>';
}
function layarSchedule(){
  var f=filterSchedule, daftar=scheduleTersaring();
  var bertanggal=daftar.filter(function(x){return !!x.tanggal;});
  var tetap=daftar.filter(function(x){return !x.tanggal;});
  var semuaBertanggal=SCHEDULE_USULAN.filter(function(x){return !!x.tanggal;});
  var desaTertentu=semuaBertanggal.filter(function(x){return x.desa!=="Semua desa";});
  var sumberData=f.klaster?SCHEDULE_USULAN.filter(function(x){return x.klaster===f.klaster;}):SCHEDULE_USULAN;
  var h='<div class="kepala"><div><h1>Schedule Usulan — Januari 2027</h1><p class="sub">152 baris detail per klaster dan program: '+semuaBertanggal.length+' kegiatan bertanggal dan '+(SCHEDULE_USULAN.length-semuaBertanggal.length)+' layanan tiap hari kerja.</p></div>'+
    '<div class="baris-tombol no-print"><button class="btn" onclick="cetakLanskap()">'+ikon("cetak")+' Cetak hasil filter</button>'+
    '<button class="btn utama" onclick="imporScheduleFilter()">Masukkan hasil filter ke Kegiatan</button></div></div>'+labelTemplate();
  h+='<div class="kartu"><h2 style="margin-top:0">Beban Januari 2027 menurut schedule ini</h2><p style="margin:.2rem 0"><strong>'+desaTertentu.length+' kegiatan bertanggal di desa tertentu</strong> (indikasi kegiatan luar gedung; lokasi persisnya tetap dibaca per baris) dari '+semuaBertanggal.length+' kegiatan bertanggal. Tiap kegiatan yang dibiayai berpotensi melahirkan satu berkas SPJ.</p><p class="kecil" style="margin:0">'+
    KLASTER.map(function(k){ return esc(k)+": <strong>"+semuaBertanggal.filter(function(x){return x.klaster===k;}).length+"</strong> bertanggal ("+desaTertentu.filter(function(x){return x.klaster===k;}).length+" di desa tertentu)"; }).join(" · ")+'</p></div>';
  h+='<div class="filter no-print"><div class="kisi kisi-4">'+
    '<div class="lebar-2"><label for="sCari">Cari kegiatan, lokasi, tim…</label><input id="sCari" type="search" value="'+esc(f.cari)+'" oninput="ubahFilterTemplate(\'schedule\',\'cari\',this.value)" placeholder="mis. TBC, posyandu, Sukahurip"></div>'+
    '<div><label>Klaster</label><select onchange="ubahFilterTemplate(\'schedule\',\'klaster\',this.value)">'+pilihanHtml(KLASTER,f.klaster,"Semua klaster")+'</select></div>'+
    '<div><label>Program</label><select onchange="ubahFilterTemplate(\'schedule\',\'program\',this.value)">'+pilihanHtml(unikDari(sumberData,"program"),f.program,"Semua program")+'</select></div>'+
    '<div><label>Desa</label><select onchange="ubahFilterTemplate(\'schedule\',\'desa\',this.value)">'+pilihanHtml(unikDari(SCHEDULE_USULAN,"desa"),f.desa,"Semua pilihan desa")+'</select></div>'+
    '<div><label>Tanggal</label><input type="date" min="2027-01-01" max="2027-01-31" value="'+esc(f.tanggal)+'" onchange="ubahFilterTemplate(\'schedule\',\'tanggal\',this.value)"></div>'+
    '<div><label>Jenis</label><select onchange="ubahFilterTemplate(\'schedule\',\'jenis\',this.value)"><option value="">Bertanggal + layanan tetap</option><option value="bertanggal"'+(f.jenis==="bertanggal"?" selected":"")+'>Hanya bertanggal</option><option value="tetap"'+(f.jenis==="tetap"?" selected":"")+'>Hanya tiap hari kerja</option></select></div>'+
    '<div><label>Tampilan</label><select onchange="ubahFilterTemplate(\'schedule\',\'mode\',this.value)"><option value="klaster"'+(f.mode==="klaster"?" selected":"")+'>Per klaster &amp; program</option><option value="tanggal"'+(f.mode==="tanggal"?" selected":"")+'>Per tanggal</option></select></div>'+
    '</div><div class="baris-tombol" style="margin-top:.8rem"><span class="kecil">Menampilkan <strong>'+daftar.length+'</strong> dari 152 baris · '+bertanggal.length+' bertanggal · '+tetap.length+' layanan tetap</span>'+
    '<button class="btn kecil-btn" onclick="filterSchedule={cari:\'\',klaster:\'\',program:\'\',desa:\'\',tanggal:\'\',jenis:\'\',mode:filterSchedule.mode};gambar()">Bersihkan filter</button></div></div>';
  if(!daftar.length) return h+'<div class="kartu kosong"><h2>Tidak ada yang cocok</h2><p>Longgarkan filternya.</p></div>';
  if(f.mode==="tanggal"){
    unikDari(bertanggal.slice().sort(function(a,b){return a.tanggal<b.tanggal?-1:1;}),"tanggal").forEach(function(t){
      var isi=bertanggal.filter(function(x){return x.tanggal===t;});
      h+='<div class="grup-judul">'+fmtTanggal(t,true)+' <span class="kecil" style="font-weight:400">· '+isi.length+' kegiatan</span></div>'+tabelSchedule(isi);
    });
  }else{
    KLASTER.forEach(function(k){
      var isiK=bertanggal.filter(function(x){return x.klaster===k;}); if(!isiK.length)return;
      h+='<div class="grup-judul">'+esc(k)+' <span class="kecil" style="font-weight:400">· '+isiK.length+' kegiatan bertanggal</span></div>';
      unikDari(isiK,"program").forEach(function(p){
        var isi=isiK.filter(function(x){return x.program===p;}).sort(function(a,b){return a.tanggal<b.tanggal?-1:a.tanggal>b.tanggal?1:0;});
        h+='<h3 style="margin:.7rem 0 .25rem">'+esc(p)+' <span class="kecil" style="font-weight:400">· '+isi.length+'</span></h3>'+tabelSchedule(isi);
      });
    });
  }
  if(tetap.length)
    h+='<div class="grup-judul">Layanan tetap — tiap hari kerja <span class="kecil" style="font-weight:400">· '+tetap.length+' baris, tidak diimpor sebagai kegiatan bertanggal</span></div>'+tabelSchedule(tetap);
  return h;
}

/* ---------------- Jadwal bulanan ---------------- */
function layarJadwal(){
  var daftar = data.kegiatan.slice().sort(urutTanggal).filter(function(k){
    if(filterJadwal.bulan && (k.tanggal||"").slice(0,7) !== filterJadwal.bulan) return false;
    if(filterJadwal.klaster && k.klaster !== filterJadwal.klaster) return false;
    if(filterJadwal.desa && k.desa !== filterJadwal.desa) return false;
    return true;
  });
  var h = '<div class="kepala"><div><h1>Jadwal Saya — '+esc(namaBulan(filterJadwal.bulan)||"bulanan")+"</h1>"+
    '<p class="sub">Kegiatan yang tercatat di aplikasi ini, dikelompokkan per tanggal. Ini bukan jadwal resmi puskesmas — POA dan hari buka posyandu tetap pegangannya.</p></div>'+
    '<div class="baris-tombol no-print"><button class="btn" onclick="window.print()">Cetak jadwal ini</button>'+
    '<button class="btn utama" onclick="kegiatanBaru()">'+ikon("tambah")+' Tambah kegiatan</button></div></div>'+
    '<div class="filter no-print"><div class="kisi kisi-3">'+
    '<div><label>Bulan</label><input type="month" value="'+esc(filterJadwal.bulan)+'" onchange="filterJadwal.bulan=this.value;gambar()"></div>'+
    '<div><label>Klaster</label><select onchange="filterJadwal.klaster=this.value;gambar()">'+pilihanHtml(KLASTER,filterJadwal.klaster,"Semua klaster")+"</select></div>"+
    '<div><label>Desa</label><select onchange="filterJadwal.desa=this.value;gambar()">'+pilihanHtml(daftarDesa(),filterJadwal.desa,"Semua desa")+"</select></div>"+
    '</div><p class="kecil" style="margin:.7rem 0 0">'+daftar.length+" kegiatan · nilai "+rp(daftar.reduce(function(s,k){return s+nilaiKegiatan(k);},0))+
    " · "+daftar.filter(terlambat).length+" SPJ terlambat</p></div>";

  if(!daftar.length)
    return h + kosongHtml("Belum ada kegiatan pada bulan ini",
      "Tambahkan kegiatan dari POA bulan ini, atau pindah bulannya di filter di atas.",
      '<button class="btn utama" onclick="kegiatanBaru()">'+ikon("tambah")+' Tambah kegiatan</button>');

  var tanggalTerakhir = "";
  daftar.forEach(function(k){
    if(k.tanggal !== tanggalTerakhir){
      tanggalTerakhir = k.tanggal;
      var sehari = daftar.filter(function(x){ return x.tanggal === k.tanggal; });
      h += '<div class="tanggal-jadwal">'+fmtTanggal(k.tanggal,true)+
        ' <span class="kecil" style="font-weight:400">· '+sehari.length+" kegiatan · "+
        esc(Array.from(new Set(sehari.map(function(x){return x.desa;}))).join(", "))+"</span></div>";
    }
    var p = progresSpj(k);
    h += '<div class="jadwal-item" onclick="ke(\'detail\',\''+k.id+'\')">'+
      '<div class="jam">'+esc(k.jam||"—")+"</div>"+
      '<div style="flex:1;min-width:0"><strong>'+esc(k.nama)+"</strong>"+
      '<div class="kecil">'+esc(k.klaster)+" · "+esc(k.program)+" · "+esc(k.desa)+(k.lokasi?" · "+esc(k.lokasi):"")+"</div>"+
      '<div class="kecil">'+(k.petugas&&k.petugas.length ? "Petugas: "+esc(k.petugas.map(function(x){return x.nama||x.peran;}).filter(Boolean).join(", ")) : "Petugas belum diisi")+"</div></div>"+
      '<div style="text-align:right">'+pilStatus(k)+'<div class="kecil">dokumen '+p.persen+"% · "+rp(nilaiKegiatan(k))+"</div></div></div>";
  });
  var bentrok = daftarBentrok().filter(function(b){ return b.tanggal.slice(0,7) === filterJadwal.bulan; });
  if(bentrok.length)
    h += '<div class="sorotan kuning-kotak" style="margin-top:1.2rem"><h2 style="margin:0">Tabrakan petugas bulan ini</h2><ul>'+
      bentrok.map(function(b){
        return "<li><strong>"+esc(b.nama)+"</strong>, "+fmtTanggal(b.tanggal,true)+": "+
          b.kegiatan.map(function(k){ return esc(k.nama)+" ("+esc(k.desa)+")"; }).join(" · ")+"</li>";
      }).join("")+"</ul></div>";
  return h;
}
/* ---------------- Anggaran & kendali pagu ---------------- */
function anggaranBaru(){
  drafAnggaran = {id:"", subkegiatan:"", sumber:"BOK", kodeRekening:"", pagu:"", catatan:"", contoh:false};
  gambar();
  var el = document.querySelector('[name="aSubkegiatan"]'); if(el) el.focus();
}
function anggaranEdit(id){
  var a = anggaranById(id);
  if(!a) return;
  drafAnggaran = JSON.parse(JSON.stringify(a));
  gambar();
  window.scrollTo(0,0);
}
function simpanAnggaran(){
  var a = drafAnggaran;
  a.subkegiatan = nilaiIsian("aSubkegiatan").trim();
  a.sumber = nilaiIsian("aSumber");
  a.kodeRekening = nilaiIsian("aKode").trim();
  a.pagu = nilaiIsian("aPagu");
  a.catatan = nilaiIsian("aCatatan").trim();
  if(!a.subkegiatan){ toast("Nama subkegiatan belum diisi."); return; }
  if(angka(a.pagu) <= 0){ toast("Pagunya belum diisi. Salin angkanya dari DPA/RBA."); return; }
  if(a.id){
    var i = data.anggaran.findIndex(function(x){ return x.id === a.id; });
    if(i >= 0) data.anggaran[i] = a; else data.anggaran.push(a);
    /* Kegiatan yang tertaut mengikuti nama dan sumber yang baru. */
    data.kegiatan.forEach(function(k){
      if(k.anggaranId === a.id){ k.subkegiatan = a.subkegiatan; k.sumber = a.sumber; if(a.kodeRekening) k.kodeRekening = a.kodeRekening; }
    });
  }else{ a.id = uid(); data.anggaran.push(a); }
  drafAnggaran = null;
  simpan(); gambar();
  toast("Baris anggaran tersimpan.");
}
function hapusAnggaran(id){
  var a = anggaranById(id);
  if(!a) return;
  var terkait = data.kegiatan.filter(function(k){ return k.anggaranId === id; });
  konfirmasi("Hapus baris anggaran ini?",
    "<strong>"+esc(a.subkegiatan)+"</strong> ("+esc(a.sumber)+", pagu "+rp(a.pagu)+") akan dihapus."+
    (terkait.length ? " <strong>"+terkait.length+" kegiatan</strong> yang tertaut tidak ikut terhapus, tapi pagunya jadi tidak terkendali sampai ditautkan ke baris lain." : ""),
    "Ya, hapus", function(){
      data.kegiatan.forEach(function(k){ if(k.anggaranId === id) k.anggaranId = ""; });
      data.anggaran = data.anggaran.filter(function(x){ return x.id !== id; });
      drafAnggaran = null;
      simpan(); gambar(); toast("Baris anggaran dihapus.");
    }, true);
}
function layarAnggaran(){
  var h = '<div class="kepala"><div><h1>Anggaran &amp; kendali pagu</h1>'+
    '<p class="sub">Satu baris untuk satu subkegiatan dan satu sumber dana, disalin dari DPA/RBA. Realisasi dihitung dari kegiatan yang ditautkan ke baris ini, jadi tidak ada angka yang diketik dua kali.</p></div>'+
    '<div class="baris-tombol no-print"><button class="btn utama" onclick="anggaranBaru()">'+ikon("tambah")+' Tambah baris anggaran</button></div></div>';

  if(drafAnggaran){
    var a = drafAnggaran;
    h += '<div class="kartu no-print"><h2>'+(a.id?"Ubah baris anggaran":"Baris anggaran baru")+'</h2><div class="kisi kisi-3">'+
      '<div class="lebar-2"><label>Subkegiatan <span class="wajib">*</span></label><input type="text" name="aSubkegiatan" value="'+esc(a.subkegiatan)+'" placeholder="Salin persis dari DPA/RBA"></div>'+
      '<div><label>Sumber dana</label><select name="aSumber">'+pilihanHtml(SUMBER,a.sumber)+"</select></div>"+
      '<div><label>Kode rekening</label><input type="text" name="aKode" value="'+esc(a.kodeRekening)+'"></div>'+
      '<div><label>Pagu (Rp) <span class="wajib">*</span></label><input type="number" name="aPagu" value="'+esc(a.pagu)+'" placeholder="Angka saja, tanpa titik"><div class="bantuan">mis. 45000000 untuk Rp45.000.000</div></div>'+
      '<div><label>Catatan</label><input type="text" name="aCatatan" value="'+esc(a.catatan)+'" placeholder="mis. revisi ke-1, 12 Maret"></div>'+
      '</div><div class="baris-tombol" style="margin-top:1rem"><button class="btn utama" onclick="simpanAnggaran()">Simpan baris anggaran</button>'+
      '<button class="btn" onclick="drafAnggaran=null;gambar()">Batal</button></div></div>';
  }

  if(!data.anggaran.length){
    return h + kosongHtml("Belum ada baris anggaran",
      "Buka DPA atau RBA tahun ini, lalu masukkan tiap subkegiatan yang kamu pegang beserta sumber dana dan pagunya. Sesudah itu tiap kegiatan tinggal ditautkan, dan sisa pagu kelihatan sebelum kegiatan disetujui, bukan sesudah uangnya habis.",
      '<button class="btn utama" onclick="anggaranBaru()">'+ikon("tambah")+' Tambah baris pertama</button><button class="btn" onclick="muatContoh()">Muat contoh</button>');
  }

  /* Sumber dari berkas impor yang tidak ada di daftar baku tetap
     ditampilkan, kalau tidak barisnya hilang dari pandangan. */
  var sumberSemua = SUMBER.slice();
  data.anggaran.forEach(function(a){ if(sumberSemua.indexOf(a.sumber) < 0) sumberSemua.push(a.sumber); });
  sumberSemua.forEach(function(sumber){
    var baris = data.anggaran.filter(function(a){ return a.sumber === sumber; });
    if(!baris.length) return;
    var totPagu = 0, totNilai = 0;
    h += '<div class="kartu"><h2>'+esc(sumber || "Sumber dana belum diisi")+'</h2><table class="responsif"><thead><tr>'+
      '<th>Subkegiatan</th><th class="kanan">Pagu</th><th class="kanan">Terpakai</th><th class="kanan">Sisa</th><th>Serapan</th><th class="no-print"></th></tr></thead><tbody>'+
      baris.map(function(a){
        var r = realisasiAnggaran(a);
        totPagu += r.pagu; totNilai += r.nilai;
        return '<tr'+(r.sisa<0?' class="lewat-pagu"':"")+'>'+
          '<td data-l="Subkegiatan" class="tanpa-label"><strong>'+esc(a.subkegiatan)+"</strong>"+
            (a.contoh?' <span class="pil abu">contoh</span>':"")+
            '<div class="kecil">'+(a.kodeRekening?esc(a.kodeRekening)+" · ":"")+r.kegiatan.length+" kegiatan tertaut"+(a.catatan?" · "+esc(a.catatan):"")+"</div>"+
            (r.sisa<0?'<div class="merah">Melewati pagu '+rp(-r.sisa)+". Jangan ditambal sumber lain.</div>":"")+"</td>"+
          '<td data-l="Pagu" class="kanan" style="white-space:nowrap">'+rp(r.pagu)+"</td>"+
          '<td data-l="Terpakai" class="kanan" style="white-space:nowrap">'+rp(r.nilai)+"</td>"+
          '<td data-l="Sisa" class="kanan" style="white-space:nowrap"><strong class="'+(r.sisa<0?"merah":"")+'">'+rp(r.sisa)+"</strong></td>"+
          '<td data-l="Serapan" style="min-width:110px"><div class="batang"><i class="'+(r.persen>100?"lewat":r.persen>=90?"hampir":"")+'" style="width:'+Math.min(100,r.persen)+'%"></i></div>'+
            '<div class="kecil">'+(r.pagu?r.persen.toFixed(1).replace(".",",")+"%":"—")+"</div></td>"+
          '<td class="no-print" style="white-space:nowrap"><button class="btn kecil-btn" onclick="anggaranEdit(\''+a.id+'\')">Ubah</button> '+
            '<button class="btn kecil-btn bahaya" onclick="hapusAnggaran(\''+a.id+'\')">Hapus</button></td></tr>';
      }).join("")+
      '</tbody><tfoot><tr><td><strong>Jumlah '+esc(sumber || "tanpa sumber")+'</strong></td><td class="kanan"><strong>'+rp(totPagu)+'</strong></td>'+
      '<td class="kanan"><strong>'+rp(totNilai)+'</strong></td><td class="kanan"><strong class="'+(totPagu-totNilai<0?"merah":"")+'">'+rp(totPagu-totNilai)+"</strong></td><td></td><td></td></tr></tfoot></table></div>";
  });

  var belumTertaut = data.kegiatan.filter(function(k){ return !anggaranById(k.anggaranId) && nilaiKegiatan(k) > 0; });
  if(belumTertaut.length)
    h += '<div class="sorotan kuning-kotak"><h2 style="margin:0">'+belumTertaut.length+' kegiatan bernilai tapi belum tertaut ke pagu</h2>'+
      '<p class="kecil">Nilainya '+rp(belumTertaut.reduce(function(s,k){return s+nilaiKegiatan(k);},0))+' dan belum mengurangi pagu mana pun, jadi sisa pagu di atas terlihat lebih lega daripada kenyataannya.</p><ul>'+
      belumTertaut.slice(0,10).map(function(k){
        return '<li><a href="#" onclick="kegiatanEdit(\''+k.id+'\');return false">'+esc(k.nama)+"</a> — "+fmtTanggal(k.tanggal)+", "+esc(k.sumber||"sumber belum diisi")+", "+rp(nilaiKegiatan(k))+"</li>";
      }).join("")+"</ul></div>";

  h += '<div class="kartu"><h2>Cara membaca halaman ini</h2><p>“Terpakai” adalah jumlah nilai semua kegiatan yang tertaut, termasuk yang SPJ-nya belum diserahkan. Itu memang disengaja: uang yang sudah dijanjikan ke satu kegiatan tidak boleh dijanjikan lagi ke kegiatan lain. Angka ini alat kendali PPTK, bukan pengganti rekonsiliasi dengan bendahara — cocokkan tiap akhir bulan, karena pembayaran, pajak, dan pengembalian hanya bendahara yang memegang catatannya.</p></div>';
  return h;
}
/* ---------------- Dokumen cetak ---------------- */
var DOKUMEN_CETAK = [
  ["kak","KAK / TOR"],["rab","RAB"],["suratTugas","Surat Tugas"],["daftarHadir","Daftar Hadir"],
  ["laporan","Laporan Kegiatan"],["kuitansi","Kuitansi"],["transport","Transport / Honor"],
  ["beritaAcara","Berita Acara Serah Terima"],["checklist","Checklist SPJ"],["tandaTerima","Tanda Terima Berkas"]
];
function cetakKegiatan(id, dokumen){
  cetakPilihan.kegiatanId = id;
  if(dokumen) cetakPilihan.dokumen = dokumen;
  ke("cetak");
}
function layarCetak(){
  var daftar = data.kegiatan.slice().sort(urutTanggal);
  var h = '<div class="kepala no-print"><div><h1>Cetak dokumen</h1>'+
    '<p class="sub">Pilih kegiatan dan dokumennya. Yang tercetak hanya lembarnya, menu dan tombol tidak ikut. Pakai kertas A4.</p></div></div>';
  if(!daftar.length)
    return h + kosongHtml("Belum ada kegiatan untuk dicetak",
      "Dokumen di sini disusun dari data kegiatan, jadi kegiatannya harus dicatat dulu.",
      '<button class="btn utama" onclick="kegiatanBaru()">'+ikon("tambah")+' Tambah kegiatan</button><button class="btn" onclick="muatContoh()">Muat contoh</button>');
  if(!kegiatanById(cetakPilihan.kegiatanId)) cetakPilihan.kegiatanId = daftar[0].id;
  var k = kegiatanById(cetakPilihan.kegiatanId);

  h += '<div class="filter no-print"><div class="kisi kisi-2">'+
    '<div><label>Kegiatan</label><select onchange="cetakPilihan.kegiatanId=this.value;gambar()">'+
    daftar.map(function(x){
      return '<option value="'+x.id+'"'+(x.id===k.id?" selected":"")+">"+fmtTanggal(x.tanggal)+" · "+esc(x.nama)+" ("+esc(x.desa)+")</option>";
    }).join("")+"</select></div>"+
    '<div style="display:flex;align-items:flex-end;gap:.55rem;flex-wrap:wrap">'+
    '<button class="btn utama" onclick="window.print()">'+ikon("cetak")+' Cetak dokumen ini</button>'+
    '<button class="btn" onclick="kegiatanEdit(\''+k.id+'\')">Ubah datanya dulu</button></div></div>'+
    '<div class="dok-pilihan" style="margin-top:1rem">'+
    DOKUMEN_CETAK.map(function(d,i){
      return '<button type="button" class="'+(cetakPilihan.dokumen===d[0]?"aktif":"")+'" onclick="cetakPilihan.dokumen=\''+d[0]+'\';gambar()">'+
        '<span class="n">Dokumen '+(i+1)+"</span>"+esc(d[1])+"</button>";
    }).join("")+"</div>"+
    '<p class="kecil" style="margin:.9rem 0 0">Kerangka ini rapi dan lengkap, tapi belum tentu persis format Dinas Kesehatan Kabupaten Subang. Cocokkan kop surat, sebutan KPA, nomor surat, standar harga, serta syarat juknis BOK/kapitasi/BLUD dengan satu contoh SPJ yang sudah pernah lolos verifikasi. Tarif pajak dan materai sengaja tidak diisi aplikasi — bendahara yang menetapkan.</p></div>';

  h += '<div id="lembar">'+dokumenHtml(k, cetakPilihan.dokumen)+"</div>";
  return h;
}
function kopHtml(){
  var s = data.pengaturan;
  var kontak = [s.telepon ? "Telepon "+s.telepon : "", s.email].filter(Boolean).join(" · ");
  return '<div class="kop"><div class="a">PEMERINTAH KABUPATEN SUBANG</div>'+
    '<div class="b">DINAS KESEHATAN</div>'+
    '<div class="c">'+esc((s.namaPuskesmas||"UPTD Puskesmas Tanjungwangi").toUpperCase())+"</div>"+
    (s.alamat?'<div class="d">'+esc(s.alamat)+"</div>":"")+
    (kontak?'<div class="d">'+esc(kontak)+"</div>":"")+"</div>";
}
function infoHtml(pasangan){
  return '<table class="info">'+pasangan.filter(function(p){ return p[1] !== null; }).map(function(p){
    return "<tr><td>"+esc(p[0])+"</td><td>:</td><td>"+p[1]+"</td></tr>";
  }).join("")+"</table>";
}
function tempatTanggal(k, tanggal){
  return "Tanjungwangi, " + (tanggal ? fmtTanggal(tanggal) : titik(20));
}
function blokTtd(daftar, tanggal){
  return (tanggal !== null ? '<p style="text-align:right;margin-top:1.2rem">'+(tanggal||"")+"</p>" : "")+
    '<div class="ttd">'+daftar.map(function(t){
      return "<div>"+(t.atas?esc(t.atas)+"<br>":"")+"<strong>"+esc(t.jabatan)+"</strong>"+
        '<div class="ruang"></div>'+
        '<div class="nama">'+(t.nama?esc(t.nama):titik(26))+"</div>"+
        (t.nip?"<div>NIP. "+esc(t.nip)+"</div>":(t.tanpaNip?"":"<div>NIP. "+titik(18)+"</div>"))+
        (t.bawah?'<div style="font-size:10pt;font-style:italic">'+esc(t.bawah)+"</div>":"")+"</div>";
    }).join("")+"</div>";
}
function ttdPejabat(kunci, atas){
  var s = data.pengaturan;
  return {atas:atas||"", jabatan:s[kunci+"Jabatan"], nama:s[kunci+"Nama"], nip:s[kunci+"Nip"]};
}
function isiAtauGaris(teks, baris){
  teks = String(teks||"").trim();
  if(teks) return teks.split(/\n+/).map(function(p){ return "<p>"+esc(p)+"</p>"; }).join("");
  var h = "";
  for(var i=0;i<(baris||3);i++) h += '<div class="garis-isi"></div>';
  return h;
}
function waktuTempat(k){
  return fmtTanggal(k.tanggal,true)+(k.jam?", pukul "+esc(k.jam):"")+
    (k.lokasi?" di "+esc(k.lokasi):"")+", Desa "+esc(k.desa)+", Kecamatan Cijambe";
}
function infoKegiatan(k, tambahan){
  var dasar = [
    ["Kegiatan", "<strong>"+esc(k.nama)+"</strong>"],
    ["Subkegiatan", atauTitik(k.subkegiatan,44)],
    ["Klaster / program", esc(k.klaster)+" · "+esc(k.program)],
    ["Sumber dana", esc(k.sumber)+(k.kodeRekening?" · kode rekening "+esc(k.kodeRekening):"")+
      " · tahun anggaran "+esc(data.pengaturan.tahunAnggaran||"")],
    ["Waktu dan tempat", waktuTempat(k)]
  ];
  return infoHtml(dasar.concat(tambahan || []));
}
function tabelRabHtml(k){
  var baris = (k.rab||[]).filter(function(r){ return r.uraian || angka(r.harga) || angka(r.volume); });
  var isi = baris.length ? baris.map(function(r,i){
      return "<tr><td style=\"text-align:center\">"+(i+1)+"</td><td>"+esc(r.uraian)+"</td>"+
        '<td style="text-align:center">'+esc(r.volume||"")+'</td><td style="text-align:center">'+esc(r.satuan||"")+"</td>"+
        '<td style="text-align:right">'+(angka(r.harga)?rpTanpa(r.harga):"")+'</td>'+
        '<td style="text-align:right">'+(angka(r.volume)*angka(r.harga)?rpTanpa(angka(r.volume)*angka(r.harga)):"")+"</td>"+
        "<td>"+esc(r.dasar||"")+"</td></tr>";
    }).join("")
    : [1,2,3,4,5,6,7,8].map(function(i){
        return '<tr><td style="text-align:center">'+i+'</td><td style="height:1.5em"></td><td></td><td></td><td></td><td></td><td></td></tr>';
      }).join("");
  return '<table class="berbingkai"><thead><tr><th style="width:2.2rem">No</th><th>Uraian belanja</th><th>Volume</th><th>Satuan</th>'+
    '<th>Harga satuan (Rp)</th><th>Jumlah (Rp)</th><th>Dasar harga / kode rekening</th></tr></thead><tbody>'+isi+
    '</tbody><tfoot><tr><td colspan="5" style="text-align:right"><strong>TOTAL</strong></td>'+
    '<td style="text-align:right"><strong>'+(nilaiKegiatan(k)?rpTanpa(nilaiKegiatan(k)):"")+'</strong></td><td></td></tr></tfoot></table>';
}
function dokumenHtml(k, jenis){
  var s = data.pengaturan;
  if(jenis === "kak"){
    return kopHtml()+'<h2 class="judul-dok">Kerangka Acuan Kegiatan (KAK / TOR)</h2>'+
      infoKegiatan(k, [["Sasaran", atauTitik(k.sasaran,44)+(k.jumlahSasaran?" ("+esc(k.jumlahSasaran)+")":"")]])+
      '<div class="bab">A. Latar belakang</div>'+isiAtauGaris(k.latarBelakang,4)+
      '<div class="bab">B. Tujuan</div>'+isiAtauGaris(k.tujuan,3)+
      '<div class="bab">C. Output dan indikator</div>'+isiAtauGaris(k.output,3)+
      '<div class="bab">D. Cara pelaksanaan</div>'+isiAtauGaris(k.caraPelaksanaan,4)+
      '<div class="bab">E. Pelaksana</div>'+
      ((k.petugas||[]).length
        ? '<table class="berbingkai"><thead><tr><th style="width:2.2rem">No</th><th>Nama</th><th>Jabatan / asal</th><th>Peran dalam kegiatan</th></tr></thead><tbody>'+
          k.petugas.map(function(p,i){
            return '<tr><td style="text-align:center">'+(i+1)+"</td><td>"+atauTitik(p.nama,24)+"</td><td>"+esc(p.jabatan||"")+"</td><td>"+esc(p.peran||"")+"</td></tr>";
          }).join("")+"</tbody></table>"
        : isiAtauGaris("",3))+
      '<p class="catatan-kaki">Nama dan peran pelaksana harus sama dengan surat tugas.</p>'+
      '<div class="bab">F. Pembiayaan</div><p>Biaya kegiatan sebesar <strong>'+(nilaiKegiatan(k)?rp(nilaiKegiatan(k))+" ("+esc(terbilang(nilaiKegiatan(k)))+")":titik(30))+
      "</strong> dibebankan pada "+esc(k.sumber||"sumber dana kegiatan ini")+
      (k.kodeRekening?" kode rekening "+esc(k.kodeRekening):"")+" tahun anggaran "+esc(s.tahunAnggaran||"")+
      ", sesuai RAB terlampir. Harga satuan mengikuti standar harga yang berlaku, dan kegiatan yang sama tidak dibiayai sumber dana lain.</p>"+
      '<div class="bab">G. Penutup</div><p>Demikian kerangka acuan ini dibuat sebagai dasar pelaksanaan kegiatan.</p>'+
      blokTtd([ttdPejabat("pptk","Dibuat oleh,"), ttdPejabat("kapus","Menyetujui,")], tempatTanggal(k, k.tanggalSuratTugas || ""));
  }
  if(jenis === "rab"){
    var a = anggaranById(k.anggaranId);
    return kopHtml()+'<h2 class="judul-dok">Rencana Anggaran Biaya (RAB)</h2>'+
      infoKegiatan(k, a ? [["Pagu subkegiatan", rp(a.pagu)]] : [])+
      tabelRabHtml(k)+
      '<p style="margin-top:.6rem">Terbilang: <em>'+(nilaiKegiatan(k)?esc(terbilang(nilaiKegiatan(k))):titik(50))+"</em></p>"+
      '<p class="catatan-kaki">Volume harus masuk akal terhadap jumlah peserta dan petugas di surat tugas. Pajak tidak ditebak di RAB — bendahara menentukan jenis dan tarifnya saat pembayaran menurut jenis belanja dan status penerima.</p>'+
      blokTtd([ttdPejabat("pptk","Dibuat oleh,"), ttdPejabat("kapus","Menyetujui,")], tempatTanggal(k, k.tanggalSuratTugas || ""));
  }
  if(jenis === "suratTugas"){
    var petugas = (k.petugas||[]).length ? k.petugas : [1,2,3,4].map(function(){ return {}; });
    return kopHtml()+'<h2 class="judul-dok">Surat Tugas</h2>'+
      infoHtml([["Nomor", atauTitik(k.nomorSuratTugas,34)],
        ["Tanggal", k.tanggalSuratTugas ? fmtTanggal(k.tanggalSuratTugas) : titik(24)],
        ["Dasar", "KAK/TOR dan RAB kegiatan "+esc(k.nama)+", "+esc(k.sumber||"")+
          (k.subkegiatan?", subkegiatan "+esc(k.subkegiatan):"")+", tahun anggaran "+esc(s.tahunAnggaran||"")]])+
      "<p>Kepala "+esc(s.namaPuskesmas||"UPTD Puskesmas Tanjungwangi")+" menugaskan petugas berikut untuk melaksanakan kegiatan <strong>"+esc(k.nama)+"</strong> pada "+waktuTempat(k)+
      (k.sasaran?", dengan sasaran "+esc(k.sasaran)+(k.jumlahSasaran?" ("+esc(k.jumlahSasaran)+")":""):"")+".</p>"+
      '<table class="berbingkai" style="margin-top:.7rem"><thead><tr><th style="width:2.2rem">No</th><th>Nama</th><th>NIP</th><th>Jabatan</th><th>Peran dalam kegiatan</th><th>Keterangan</th></tr></thead><tbody>'+
      petugas.map(function(p,i){
        return '<tr><td style="text-align:center">'+(i+1)+'</td><td style="height:1.6em">'+esc(p.nama||"")+"</td><td>"+esc(p.nip||"")+"</td><td>"+esc(p.jabatan||"")+"</td><td>"+esc(p.peran||"")+"</td><td></td></tr>";
      }).join("")+"</tbody></table>"+
      '<p style="margin-top:.8rem">Petugas wajib melaksanakan kegiatan sesuai KAK, mencatat hasil dan sasaran yang benar-benar dilayani, serta menyerahkan laporan dan bukti kegiatan kepada PPTK paling lambat <strong>3 hari kerja</strong> sesudah kegiatan. Biaya dibebankan pada '+esc(k.sumber||"sumber dana kegiatan ini")+
      (k.kodeRekening?" kode rekening "+esc(k.kodeRekening):"")+" sesuai ketentuan yang berlaku. Satu orang tidak dibayar dua kali untuk hari yang sama.</p>"+
      blokTtd([ttdPejabat("kapus","Yang menugaskan,")], tempatTanggal(k, k.tanggalSuratTugas || ""));
  }
  if(jenis === "daftarHadir"){
    var baris = "";
    for(var i=1;i<=30;i++)
      baris += '<tr><td style="text-align:center">'+i+'</td><td style="height:1.75em;width:34%"></td><td style="width:20%"></td><td style="width:22%"></td>'+
        '<td style="width:24%">'+(i%2 ? i+". " : "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;"+i+". ")+"</td></tr>";
    return kopHtml()+'<h2 class="judul-dok">Daftar Hadir</h2>'+
      infoHtml([["Kegiatan","<strong>"+esc(k.nama)+"</strong>"],
        ["Klaster / program", esc(k.klaster)+" · "+esc(k.program)],
        ["Hari, tanggal", fmtTanggal(k.tanggal,true)+(k.jam?", pukul "+esc(k.jam):"")],
        ["Tempat", (k.lokasi?esc(k.lokasi)+", ":"")+"Desa "+esc(k.desa)+", Kecamatan Cijambe"]])+
      '<table class="berbingkai"><thead><tr><th style="width:2.2rem">No</th><th>Nama</th><th>Alamat / asal</th><th>Jabatan / keterangan</th><th>Tanda tangan</th></tr></thead><tbody>'+
      baris+"</tbody></table>"+
      '<p class="catatan-kaki">Daftar hadir asli, diisi dan ditandatangani sendiri oleh yang hadir pada hari kegiatan. Jangan menyalin daftar hadir kegiatan lain.</p>'+
      blokTtd([{atas:"Mengetahui,", jabatan:"Penanggung jawab program", nama:k.pj||"", nip:"", tanpaNip:!k.pj},
               ttdPejabat("pptk","")], tempatTanggal(k, k.tanggal));
  }
  if(jenis === "laporan"){
    return kopHtml()+'<h2 class="judul-dok">Laporan Hasil Kegiatan</h2>'+
      infoKegiatan(k, [["Sasaran direncanakan", atauTitik(k.sasaran,40)+(k.jumlahSasaran?" ("+esc(k.jumlahSasaran)+")":"")],
        ["Surat tugas", (k.nomorSuratTugas?"Nomor "+esc(k.nomorSuratTugas):titik(24))+(k.tanggalSuratTugas?", "+fmtTanggal(k.tanggalSuratTugas):"")],
        ["Petugas", (k.petugas||[]).map(function(p){ return esc(p.nama||p.peran||""); }).filter(Boolean).join(", ") || titik(40)]])+
      '<div class="bab">A. Pelaksanaan</div>'+isiAtauGaris(k.lapPelaksanaan,4)+
      '<div class="bab">B. Hasil dan capaian output</div>'+isiAtauGaris(k.lapHasil,4)+
      '<p class="catatan-kaki">Output yang dijanjikan di KAK: '+esc(k.output||"—")+'</p>'+
      '<div class="bab">C. Masalah di lapangan</div>'+isiAtauGaris(k.lapMasalah,3)+
      '<div class="bab">D. Tindak lanjut</div>'+isiAtauGaris(k.lapTindakLanjut,3)+
      '<div class="bab">E. Dokumentasi</div><p>Foto kegiatan dilampirkan pada halaman berikut. Foto berasal dari kegiatan ini, bukan kegiatan lama.</p>'+
      '<div style="border:1px dashed #888;min-height:7rem;margin:.6rem 0"></div>'+
      '<div class="bab">F. Penutup</div><p>Demikian laporan ini dibuat dengan sebenarnya sebagai bahan pertanggungjawaban kegiatan.</p>'+
      blokTtd([{atas:"Yang melaporkan,", jabatan:"Penanggung jawab program / PPTK", nama:k.pj||s.pptkNama, nip:k.pj?"":s.pptkNip},
               ttdPejabat("kapus","Mengetahui,")], tempatTanggal(k, ""));
  }
  if(jenis === "kuitansi"){
    function satuKuitansi(){
      return '<div style="border:1.5px solid #111;padding:1.1rem 1.3rem">'+
        '<h2 class="judul-dok" style="margin-top:0">Kuitansi</h2>'+
        infoHtml([
          ["Sudah terima dari", "Bendahara Pengeluaran "+esc(s.namaPuskesmas||"UPTD Puskesmas Tanjungwangi")],
          ["Uang sejumlah", "<strong>"+(nilaiKegiatan(k)?rp(nilaiKegiatan(k)):titik(24))+"</strong>"],
          ["Terbilang", "<em>"+(nilaiKegiatan(k)?esc(terbilang(nilaiKegiatan(k))):titik(52))+"</em>"],
          ["Untuk pembayaran", esc(k.nama)+", "+fmtTanggal(k.tanggal,true)+", Desa "+esc(k.desa)],
          ["Rincian", (k.rab||[]).map(function(r){ return esc(r.uraian); }).filter(Boolean).join("; ") || titik(52)],
          ["Sumber dana / rekening", esc(k.sumber||"")+(k.kodeRekening?" · "+esc(k.kodeRekening):"")+(k.subkegiatan?" · "+esc(k.subkegiatan):"")],
          ["Tahun anggaran", esc(s.tahunAnggaran||"")]
        ])+
        blokTtd([ttdPejabat("pptk","Mengetahui,"),
                 ttdPejabat("bendahara","Lunas dibayar,"),
                 {atas:"Tanjungwangi, "+titik(16), jabatan:"Yang menerima", nama:k.penerimaKuitansi||"", nip:"", tanpaNip:true,
                  bawah:"nama terang, tanda tangan, stempel bila badan usaha"}], null)+
        "</div>";
    }
    return kopHtml()+satuKuitansi()+
      '<div class="pisah-halaman"><p class="gunting">— lembar kedua —</p></div>'+kopHtml()+satuKuitansi()+
      '<p class="catatan-kaki">Kuitansi asli, tanggalnya sesudah barang atau jasa diterima, dan nilainya sama dengan nota serta RAB. Materai dan pajak mengikuti ketentuan yang berlaku — tanyakan bendahara, jangan ditebak.</p>';
  }
  if(jenis === "transport"){
    var daftar = (k.petugas||[]).length ? k.petugas : [];
    var totKotor = 0, totPotong = 0, totTerima = 0, adaAngka = false;
    var barisT = daftar.map(function(p,i){
      var kotor = angka(p.jumlah);
      var adaPajak = p.pajak !== "" && p.pajak != null && String(p.pajak).trim() !== "";
      var potong = adaPajak ? Math.round(kotor * angka(p.pajak) / 100) : 0;
      if(kotor){ adaAngka = true; totKotor += kotor; totPotong += potong; totTerima += kotor - potong; }
      return '<tr><td style="text-align:center">'+(i+1)+'</td><td style="height:1.8em">'+esc(p.nama||"")+"</td>"+
        "<td>"+esc([p.jabatan,p.peran].filter(Boolean).join(" · "))+"</td>"+
        '<td style="text-align:right">'+(kotor?rpTanpa(kotor):"")+"</td>"+
        '<td style="text-align:center">'+(adaPajak?esc(p.pajak)+" %":"")+"</td>"+
        '<td style="text-align:right">'+(kotor&&adaPajak?rpTanpa(potong):"")+"</td>"+
        '<td style="text-align:right">'+(kotor?rpTanpa(kotor-potong):"")+"</td>"+
        '<td>'+(i%2 ? (i+1)+". " : "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;"+(i+1)+". ")+"</td></tr>";
    }).join("");
    for(var j=daftar.length;j<Math.max(12,daftar.length);j++)
      barisT += '<tr><td style="text-align:center">'+(j+1)+'</td><td style="height:1.8em"></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>';
    return kopHtml()+'<h2 class="judul-dok">Daftar Penerimaan Transport / Honor / Uang Harian</h2>'+
      infoKegiatan(k)+
      '<table class="berbingkai"><thead><tr><th style="width:2.2rem">No</th><th>Nama</th><th>Jabatan / asal</th><th>Jumlah kotor (Rp)</th><th>Pajak</th><th>Potongan (Rp)</th><th>Diterima (Rp)</th><th>Tanda tangan / no. rekening</th></tr></thead><tbody>'+
      barisT+'</tbody><tfoot><tr><td colspan="3" style="text-align:right"><strong>TOTAL</strong></td>'+
      '<td style="text-align:right"><strong>'+(adaAngka?rpTanpa(totKotor):"")+'</strong></td><td></td>'+
      '<td style="text-align:right"><strong>'+(adaAngka&&totPotong?rpTanpa(totPotong):"")+'</strong></td>'+
      '<td style="text-align:right"><strong>'+(adaAngka?rpTanpa(totTerima):"")+'</strong></td><td></td></tr></tfoot></table>'+
      '<p class="catatan-kaki">Tarif pajak diisi bendahara menurut jenis belanja dan status penerima; kolom yang kosong memang untuk ditulis tangan. Nama di daftar ini harus ada di surat tugas atau daftar hadir, dan satu orang tidak dibayar dua kali untuk hari yang sama.</p>'+
      blokTtd([ttdPejabat("bendahara","Dibayar oleh,"), ttdPejabat("pptk","Mengetahui,")], tempatTanggal(k, ""));
  }
  if(jenis === "beritaAcara"){
    var barisB = "";
    for(var m=1;m<=10;m++)
      barisB += '<tr><td style="text-align:center">'+m+'</td><td style="height:1.8em"></td><td></td><td></td><td></td><td></td></tr>';
    return kopHtml()+'<h2 class="judul-dok">Berita Acara Pemeriksaan dan Serah Terima Barang/Jasa</h2>'+
      infoHtml([
        ["Kegiatan","<strong>"+esc(k.nama)+"</strong>"],
        ["Sumber dana", esc(k.sumber||"")+(k.kodeRekening?" · kode rekening "+esc(k.kodeRekening):"")+" · tahun anggaran "+esc(s.tahunAnggaran||"")],
        ["Pihak yang menyerahkan (penyedia)", atauTitik(k.penyedia,44)],
        ["Nama / jabatan", titik(44)],
        ["Pihak yang menerima", esc(s.pptkNama||"")+(s.pptkNama?", ":"")+esc(s.pptkJabatan||"PPTK")+", "+esc(s.namaPuskesmas||"")],
        ["Dasar pesanan / SPK / kontrak", atauTitik(k.dasarPesanan,44)],
        ["Hari, tanggal pemeriksaan", titik(34)]
      ])+
      '<table class="berbingkai"><thead><tr><th style="width:2.2rem">No</th><th>Nama barang/jasa</th><th>Spesifikasi</th><th>Jumlah</th><th>Kondisi</th><th>Keterangan</th></tr></thead><tbody>'+
      barisB+"</tbody></table>"+
      '<p style="margin-top:.8rem">Barang/jasa di atas telah diperiksa jumlah, spesifikasi, dan kondisinya. Yang tidak sesuai dicatat di kolom keterangan dan tidak dinyatakan diterima sebelum diperbaiki atau diganti. Barang persediaan dicatat pada kartu stok, aset dicatat pada pencatatan aset.</p>'+
      blokTtd([{jabatan:"Yang menyerahkan", nama:"", nip:"", tanpaNip:true, bawah:"penyedia"},
               {jabatan:"Yang memeriksa", nama:"", nip:""},
               ttdPejabat("pptk","Yang menerima,")], tempatTanggal(k, ""));
  }
  if(jenis === "checklist"){
    var c = (k.checklist && k.checklist.length === 20) ? k.checklist : checklistKosong();
    var p = progresSpj(k);
    return kopHtml()+'<h2 class="judul-dok">Checklist Kelengkapan SPJ</h2>'+
      infoKegiatan(k, [["Nilai kegiatan", rp(nilaiKegiatan(k))],
        ["Kelengkapan", p.ada+" dari "+p.perlu+" dokumen yang diperlukan ("+p.persen+"%) · status "+esc(statusEfektif(k))]])+
      '<table class="berbingkai"><thead><tr><th style="width:2.2rem">No</th><th>Dokumen</th><th style="width:8rem">Ada?</th><th>Catatan / siapa memegang</th></tr></thead><tbody>'+
      DOKUMEN_SPJ.map(function(dok,i){
        return '<tr><td style="text-align:center">'+(i+1)+"</td><td>"+esc(dok)+"</td>"+
          '<td style="text-align:center">'+(c[i].status==="Ada"?"✓ Ada":c[i].status==="Tidak perlu"?"Tidak perlu":"<strong>Belum</strong>")+"</td>"+
          "<td>"+esc(c[i].catatan||"")+"</td></tr>";
      }).join("")+"</tbody></table>"+
      '<p class="catatan-kaki">Jangan serahkan SPJ bila masih ada “Belum” pada dokumen wajib. Urutan tanggal harus logis: KAK dan surat tugas sebelum kegiatan, laporan dan kuitansi sesudahnya.</p>'+
      blokTtd([ttdPejabat("pptk","Diperiksa oleh,")], tempatTanggal(k, ""));
  }
  /* tandaTerima */
  var p2 = progresSpj(k);
  return kopHtml()+'<h2 class="judul-dok">Tanda Terima Penyerahan Berkas SPJ</h2>'+
    infoHtml([
      ["Kegiatan","<strong>"+esc(k.nama)+"</strong>"],
      ["Klaster / program", esc(k.klaster)+" · "+esc(k.program)],
      ["Tanggal / desa", fmtTanggal(k.tanggal,true)+", Desa "+esc(k.desa)],
      ["Sumber dana", esc(k.sumber||"")+(k.kodeRekening?" · kode rekening "+esc(k.kodeRekening):"")+" · tahun anggaran "+esc(s.tahunAnggaran||"")],
      ["Nilai SPJ", "<strong>"+rp(nilaiKegiatan(k))+"</strong> (<em>"+esc(terbilang(nilaiKegiatan(k)))+"</em>)"],
      ["Kelengkapan menurut checklist", p2.ada+" dari "+p2.perlu+" dokumen yang diperlukan ("+p2.persen+"%)"],
      ["Jumlah berkas", titik(14)+" lembar / 1 map"],
      ["Diserahkan oleh", (s.pptkNama?esc(s.pptkNama)+", ":"")+esc(s.pptkJabatan||"PPTK")],
      ["Diterima oleh", (s.bendaharaNama?esc(s.bendaharaNama)+", ":"")+esc(s.bendaharaJabatan||"Bendahara Pengeluaran")],
      ["Tanggal serah terima", k.tanggalDiserahkan ? fmtTanggal(k.tanggalDiserahkan,true) : titik(30)]
    ])+
    "<p>Berkas diterima untuk diverifikasi. Kekurangan yang ditemukan dicatat di bawah dan dikembalikan kepada PPTK, bukan dilengkapi sendiri oleh bendahara.</p>"+
    '<div class="bab">Catatan kekurangan</div>'+isiAtauGaris(p2.belum.length ? "Masih kurang menurut checklist: "+p2.belum.map(function(i){ return DOKUMEN_SPJ[i]; }).join("; ")+"." : "", 4)+
    blokTtd([ttdPejabat("pptk","Yang menyerahkan,"), ttdPejabat("bendahara","Yang menerima,")], tempatTanggal(k, k.tanggalDiserahkan || ""));
}
/* ---------------- Backup, CSV, contoh ---------------- */
function unduhBerkas(nama, isi, jenis){
  var blob = new Blob([isi], {type:jenis});
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url; a.download = nama;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(url); }, 1500);
}
function unduhBackup(tanpaGambarUlang){
  /* Tanggal lokal, bukan toISOString(): backup pukul 05.00 WIB
     jangan tercatat sebagai kemarin (UTC). */
  data.backupTerakhir = hariIniISO();
  simpan();
  unduhBerkas("backup-pptk-tanjungwangi-"+hariIniISO()+".json",
    JSON.stringify(data, null, 2), "application/json");
  if(tanpaGambarUlang) gambarNav(); else gambar();
  _simpanGagal = false; /* berkasnya tetap terunduh walau browser menolak menyimpan */
  toast("Backup JSON terunduh. Simpan salinannya di flashdisk atau Google Drive.");
}
function unduhCsv(){
  function sel(v){
    var s = String(v==null?"":v);
    /* Sel teks yang diawali = + - @ dibaca Excel sebagai rumus. */
    if(typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"'+s.replace(/"/g,'""')+'"';
  }
  var kepala = ["Tanggal kegiatan","Hari","Jam","Desa","Klaster","Program","Kegiatan","Subkegiatan",
    "Sumber dana","Kode rekening","Nilai (Rp)","Dokumen ada","Dokumen diperlukan","Kelengkapan (%)",
    "Status SPJ","Hari kerja lewat","Tanggal diserahkan","Penanggung jawab","Kekurangan / catatan"];
  var baris = data.kegiatan.slice().sort(urutTanggal).map(function(k){
    var p = progresSpj(k);
    var kurang = p.belum.map(function(i){ return DOKUMEN_SPJ[i]; }).join("; ");
    return [k.tanggal, k.tanggal?HARI[keTanggal(k.tanggal).getDay()]:"", k.jam, k.desa, k.klaster, k.program,
      k.nama, k.subkegiatan, k.sumber, k.kodeRekening, Math.round(nilaiKegiatan(k)), p.ada, p.perlu, p.persen,
      statusEfektif(k)+(terlambat(k)?" (terlambat)":""), hariKerjaLewat(k.tanggal), k.tanggalDiserahkan, k.pj,
      [k.catatan, kurang].filter(Boolean).join(" | ")].map(sel).join(";");
  });
  unduhBerkas("register-spj-tanjungwangi-"+hariIniISO()+".csv",
    "\ufeff"+[kepala.map(sel).join(";")].concat(baris).join("\r\n"), "text/csv;charset=utf-8");
  toast("Register SPJ terunduh. File CSV ini terbuka rapi di Excel.");
}
document.getElementById("berkasImpor").addEventListener("change", function(e){
  var berkas = e.target.files[0];
  e.target.value = "";
  if(!berkas) return;
  var pembaca = new FileReader();
  pembaca.onload = function(){
    var baru;
    try{ baru = JSON.parse(pembaca.result); }
    catch(err){ toast("File itu bukan backup JSON yang bisa dibaca."); return; }
    if(!baru || !Array.isArray(baru.kegiatan) || !Array.isArray(baru.anggaran)){
      toast("Isi file tidak dikenali sebagai backup aplikasi ini."); return;
    }
    konfirmasi("Ganti seluruh data dengan isi backup?",
      "Backup ini berisi <strong>"+baru.kegiatan.length+" kegiatan</strong> dan <strong>"+baru.anggaran.length+" baris anggaran</strong>. "+
      "Data yang sekarang ada di laptop ini ("+data.kegiatan.length+" kegiatan) akan <strong>diganti seluruhnya</strong>, bukan digabung. "+
      "Kalau ragu, unduh backup data sekarang dulu sebelum melanjutkan.",
      "Ya, ganti seluruhnya", function(){
        data = normalisasiData(baru);
        simpan(); ke("dashboard");
        toast("Backup dipulihkan: "+data.kegiatan.length+" kegiatan.");
      }, true);
  };
  pembaca.readAsText(berkas);
});
function layarBackup(){
  var h = '<div class="kepala"><div><h1>Backup &amp; data</h1>'+
    '<p class="sub">Bagian yang paling membosankan dan paling penting. Data aplikasi ini hanya ada di browser laptop ini.</p></div></div>';
  h += '<div class="sorotan '+(data.backupTerakhir?"hijau-kotak":"merah-kotak")+'">'+
    (data.backupTerakhir
      ? "<strong>Backup terakhir: "+fmtTanggal(data.backupTerakhir.slice(0,10),true)+".</strong> Ulangi tiap akhir bulan dan setiap selesai mengisi banyak kegiatan."
      : "<strong>Belum pernah dibackup.</strong> Kalau laptop ini rusak, diganti, atau riwayat browsernya dibersihkan, seluruh catatan SPJ ikut hilang dan tidak ada yang bisa mengembalikannya.")+
    "</div>";
  h += '<div class="kartu"><h2>Backup seluruh data (JSON)</h2>'+
    "<p>Satu file berisi semua kegiatan, RAB, checklist, baris anggaran, dan pengaturan. File yang sama juga cara memindahkan data ke laptop lain: unduh di sini, buka aplikasi ini di laptop tujuan, lalu impor.</p>"+
    '<p class="kecil">Saat ini: '+data.kegiatan.length+" kegiatan · "+data.anggaran.length+" baris anggaran · tahun anggaran "+esc(data.pengaturan.tahunAnggaran||"—")+"</p>"+
    '<div class="baris-tombol"><button class="btn utama" onclick="unduhBackup()">'+ikon("unduh")+' Unduh backup JSON</button>'+
    '<button class="btn" onclick="document.getElementById(\'berkasImpor\').click()">Impor backup JSON…</button></div>'+
    '<p class="kecil" style="margin-top:.8rem">Simpan backup di dua tempat yang berbeda, misalnya flashdisk dan Google Drive. Impor mengganti seluruh data, bukan menggabungkannya, dan aplikasi akan meminta konfirmasi dulu.</p></div>';
  h += '<div class="kartu"><h2>Register SPJ (CSV untuk Excel)</h2>'+
    "<p>Satu baris per kegiatan: tanggal, desa, klaster, program, sumber dana, nilai, kelengkapan dokumen, status, hari kerja yang sudah lewat, dan kekurangannya. Ini yang berguna dibawa ke lokakarya mini atau diminta dinas.</p>"+
    '<div class="baris-tombol"><button class="btn" onclick="unduhCsv()">'+ikon("unduh")+' Unduh register SPJ</button></div></div>';
  h += '<div class="kartu"><h2>Contoh dan penghapusan data</h2>'+
    "<p>Contohnya satu kegiatan TBC di Gunungtua dan satu baris anggaran BOK, keduanya ditandai “contoh” dan tanpa nama orang karangan. Angka di contoh itu angka peragaan — pagu, harga satuan, dan kode rekeningnya jangan dipakai sungguhan.</p>"+
    '<div class="baris-tombol"><button class="btn" onclick="muatContoh()">Muat contoh</button>'+
    '<button class="btn" onclick="hapusContoh()">Hapus contoh saja</button>'+
    '<button class="btn bahaya" onclick="hapusSemuaData()">Hapus seluruh data…</button></div></div>';
  h += '<div class="kartu"><h2>Yang perlu diketahui tentang penyimpanannya</h2><ul style="margin:.3rem 0 0;padding-left:1.2rem">'+
    "<li>Data tersimpan di <strong>localStorage browser ini</strong>, di laptop ini. Chrome dan Edge menyimpan datanya sendiri-sendiri, jadi pakai satu browser yang sama terus.</li>"+
    "<li>Mode samaran/incognito menghapus data saat jendelanya ditutup. Jangan pakai mode itu untuk aplikasi ini.</li>"+
    "<li>Membersihkan “data situs” atau riwayat browser bisa ikut menghapus catatan SPJ. Backup JSON satu-satunya pengaman.</li>"+
    "<li>Aplikasi ini tidak mengirim apa pun ke internet dan tidak butuh internet sama sekali. Nama pasien tetap sebaiknya tidak ditulis di sini — cukup jumlah dan sasarannya, datanya tetap di SITB/ASIK/SKDR.</li>"+
    "</ul></div>";
  return h;
}
function muatContoh(){
  if(data.kegiatan.some(function(k){ return k.contoh; })){
    toast("Contohnya sudah ada. Hapus contoh dulu kalau mau memuat ulang.");
    return;
  }
  var anggaran = {id:uid(), contoh:true, sumber:"BOK", kodeRekening:"",
    subkegiatan:"CONTOH — ganti dengan subkegiatan persis DPA/RBA (pengendalian penyakit menular)",
    pagu:"15000000", catatan:"Pagu peragaan, bukan angka DPA"};
  var k = kegiatanKosong();
  Object.assign(k, {
    id:uid(), contoh:true, anggaranId:anggaran.id,
    nama:"Penemuan kasus aktif TBC dan investigasi kontak",
    subkegiatan:anggaran.subkegiatan, klaster:"4. Penyakit Menular dan Kesling", program:"TBC",
    sumber:"BOK", tanggal:"2027-01-12", jam:"08.00–13.00 WIB", desa:"Gunungtua",
    lokasi:"Balai Desa dan rumah kontak pasien",
    sasaran:"Kontak serumah pasien TBC dan masyarakat dengan gejala batuk", jumlahSasaran:"25 orang",
    tujuan:"Menemukan kasus TBC lebih dini, memeriksa kontak serumah, dan memastikan pasien minum obat teratur.",
    output:"Kontak terskrining, terduga diperiksa TCM, pasien mangkir terlacak, data masuk SITB.",
    latarBelakang:"(Contoh — ganti dengan angka wilayah sendiri.) Capaian penemuan kasus TBC masih di bawah target dan kontak serumah pasien di Desa Gunungtua belum seluruhnya terskrining.",
    caraPelaksanaan:"Persiapan: data sasaran dari SITB, surat ke desa dan kader, bahan dan alat dahak. Pelaksanaan: skrining gejala, pengambilan dahak terduga, kunjungan rumah kontak dan pasien mangkir. Tindak lanjut: pemeriksaan TCM, pemberitahuan hasil, input SITB, dan pemeriksaan ulang hasilnya pada minggu berikutnya.",
    tanggalSuratTugas:"2027-01-08",
    petugas:[
      {nama:"",nip:"",jabatan:"",peran:"Pemegang program TBC",jumlah:"",pajak:""},
      {nama:"",nip:"",jabatan:"Bidan desa",peran:"Pendamping wilayah",jumlah:"",pajak:""},
      {nama:"",nip:"",jabatan:"Kader",peran:"Penggerak sasaran",jumlah:"",pajak:""}
    ],
    rab:[
      {uraian:"Transport petugas",volume:"3",satuan:"orang",harga:"75000",dasar:"CONTOH — sesuaikan standar harga Kab. Subang"},
      {uraian:"Konsumsi",volume:"25",satuan:"paket",harga:"20000",dasar:"CONTOH — sesuaikan standar harga"},
      {uraian:"Penggandaan formulir skrining",volume:"50",satuan:"lembar",harga:"500",dasar:"CONTOH"}
    ],
    catatan:"Kegiatan contoh untuk melihat cara kerja aplikasi. Nama petugas sengaja dikosongkan."
  });
  k.checklist[0] = {status:"Ada", catatan:""};
  k.checklist[1] = {status:"Ada", catatan:""};
  k.checklist[2] = {status:"Ada", catatan:""};
  k.checklist[3] = {status:"Ada", catatan:"8 Januari, sebelum kegiatan"};
  k.checklist[5] = {status:"Tidak perlu", catatan:"Tanpa narasumber"};
  k.checklist[6] = {status:"Tidak perlu", catatan:"Tanpa pengadaan barang"};
  k.checklist[7] = {status:"Tidak perlu", catatan:"Tanpa barang"};
  k.checklist[16] = {status:"Tidak perlu", catatan:"Bukan perjalanan dinas"};
  k.checklist[17] = {status:"Tidak perlu", catatan:"Tanpa barang"};
  data.anggaran.push(anggaran);
  data.kegiatan.push(k);
  simpan();
  toast("Contoh dimuat: satu kegiatan TBC Gunungtua dan satu baris anggaran BOK.");
  ke("detail", k.id);
}
function hapusContoh(){
  var n = data.kegiatan.filter(function(k){ return k.contoh; }).length +
          data.anggaran.filter(function(a){ return a.contoh; }).length;
  if(!n){ toast("Tidak ada contoh yang perlu dihapus."); return; }
  konfirmasi("Hapus contoh saja?",
    "Kegiatan dan baris anggaran yang ditandai “contoh” akan dihapus. Data sungguhan tidak disentuh.",
    "Ya, hapus contoh", function(){
      var idContoh = data.anggaran.filter(function(a){ return a.contoh; }).map(function(a){ return a.id; });
      data.kegiatan = data.kegiatan.filter(function(k){ return !k.contoh; });
      data.kegiatan.forEach(function(k){ if(idContoh.indexOf(k.anggaranId) >= 0) k.anggaranId = ""; });
      data.anggaran = data.anggaran.filter(function(a){ return !a.contoh; });
      simpan(); ke("dashboard"); toast("Contoh dihapus.");
    });
}
function hapusSemuaData(){
  konfirmasi("Hapus seluruh data?",
    "Semua <strong>"+data.kegiatan.length+" kegiatan</strong>, <strong>"+data.anggaran.length+" baris anggaran</strong>, dan pengaturan penandatangan akan hilang dari laptop ini. Tidak ada tombol undo. Kalau masih mungkin dibutuhkan, unduh backup JSON dulu.",
    "Saya yakin, hapus semuanya", function(){
      data = dataAwal();
      simpan(); ke("dashboard"); toast("Seluruh data dihapus. Aplikasi kembali kosong.");
    }, true);
}

/* ---------------- Pengaturan ---------------- */
function layarPengaturan(){
  var s = data.pengaturan;
  function f(nama,label,bantuan,kelas){
    return '<div class="'+(kelas||"")+'"><label>'+label+'</label><input type="text" name="s_'+nama+'" value="'+esc(s[nama])+'">'+
      (bantuan?'<div class="bantuan">'+bantuan+"</div>":"")+"</div>";
  }
  function orang(judul, kunci, keterangan){
    return '<div class="kartu"><h2>'+judul+'</h2><p class="kecil">'+keterangan+'</p><div class="kisi kisi-3">'+
      f(kunci+"Nama","Nama lengkap (dengan gelar bila dipakai)")+
      f(kunci+"Nip","NIP")+
      f(kunci+"Jabatan","Jabatan seperti tertulis di surat")+
      "</div></div>";
  }
  return '<div class="kepala"><div><h1>Pengaturan</h1>'+
    '<p class="sub">Isi sekali. Nama-nama ini yang muncul di kop surat dan blok tanda tangan semua dokumen cetak.</p></div>'+
    '<div class="baris-tombol"><button class="btn utama" onclick="simpanPengaturan()">Simpan pengaturan</button></div></div>'+
    '<div class="kartu"><h2>Puskesmas</h2><div class="kisi kisi-2">'+
    f("namaPuskesmas","Nama puskesmas","Seperti pada kop surat resmi.")+
    f("tahunAnggaran","Tahun anggaran")+
    f("alamat","Alamat","Periksa terhadap kop surat resmi — isian awalnya belum tentu persis.","lebar-penuh")+
    f("telepon","Telepon (boleh kosong)")+f("email","Email (boleh kosong)")+
    "</div></div>"+
    orang("Kepala Puskesmas / KPA","kapus","Sebutan jabatannya sesuaikan SK PA/KPA di Kabupaten Subang, karena kepala puskesmas bisa duduk di posisi yang berbeda-beda antar daerah.")+
    orang("PPTK","pptk","PPTK adalah pengendali teknis kegiatan dan penjaga dokumennya, bukan pemegang uang. Kewenangan pengadaan hanya ada kalau ditugaskan tertulis.")+
    orang("Bendahara","bendahara","Bendahara yang membayar dan yang menetapkan jenis serta tarif pajak dan materai. Aplikasi ini sengaja tidak menebaknya.")+
    '<div class="baris-tombol"><button class="btn utama" onclick="simpanPengaturan()">Simpan pengaturan</button></div>';
}
function simpanPengaturan(){
  Object.keys(data.pengaturan).forEach(function(nama){
    var el = document.querySelector('[name="s_'+nama+'"]');
    if(el) data.pengaturan[nama] = el.value.trim();
  });
  simpan(); gambar();
  toast("Pengaturan tersimpan. Dokumen cetak langsung mengikuti.");
}

/* ---------------- Panduan ---------------- */
function layarPanduan(){
  function langkah(n, judul, isi){
    return '<div class="bagian"><h2><span class="nomor">'+n+"</span>"+judul+"</h2>"+isi+"</div>";
  }
  return '<div class="kepala"><div><h1>Panduan singkat</h1>'+
    '<p class="sub">Urutan pakainya mengikuti urutan berkas SPJ yang sebenarnya, jadi tidak ada yang perlu dihafalkan.</p></div>'+
    '<div class="baris-tombol no-print"><button class="btn" onclick="window.print()">Cetak panduan</button></div></div>'+
    '<div class="kartu">'+
    langkah(1,"Sekali saja di awal","<p>Isi <strong>Pengaturan</strong> (nama puskesmas, alamat sesuai kop surat, tahun anggaran, nama dan NIP kepala puskesmas/KPA, PPTK, bendahara). Lalu buka <strong>Anggaran &amp; Pagu</strong> dan masukkan tiap subkegiatan dari DPA/RBA beserta sumber dana dan pagunya. Dua pekerjaan ini yang membuat sisanya terhitung sendiri.</p>")+
    langkah(2,"Sebelum kegiatan","<p>Buka <strong>Matrix Kegiatan</strong> (108 kegiatan per klaster) atau <strong>Schedule Usulan</strong> Januari 2027 bila butuh titik awal — keduanya template, bukan POA — lalu jadikan barisnya kegiatan, atau catat sendiri. Catat kegiatannya saat KAK dibuat, bukan sesudah SPJ menumpuk. Tautkan ke baris anggaran supaya sisa pagu langsung kelihatan, isi RAB, lalu cetak <strong>KAK, RAB, dan Surat Tugas</strong>. Tanggal surat tugas harus sebelum kegiatan, dan tanggalnya jujur.</p>")+
    langkah(3,"Hari kegiatan","<p>Cetak <strong>Daftar Hadir</strong> sebelum berangkat. Yang hadir mengisi dan menandatangani sendiri. Foto diambil di kegiatan itu juga.</p>")+
    langkah(4,"Sesudah kegiatan, jangan ditunda","<p>Petugas menyerahkan laporan ke PPTK paling lambat <strong>3 hari kerja</strong>. Isi bagian laporan di data kegiatan, cetak <strong>Laporan, Kuitansi, Transport/Honor</strong>, dan <strong>Berita Acara</strong> bila ada barang. Tandai <strong>checklist 20 dokumen</strong> sambil berkasnya benar-benar di tangan. Target aplikasi ini: berkas lengkap paling lambat <strong>5 hari kerja</strong> — lewat dari itu dashboard menandainya terlambat.</p>")+
    langkah(5,"Serahkan dan catat buktinya","<p>Cetak <strong>Tanda Terima Berkas</strong>, minta bendahara menandatangani, lalu ubah status kegiatan jadi <strong>Diserahkan</strong>. Tanda terima inilah yang membuktikan berkas sudah berpindah tangan kalau nanti ada yang bertanya.</p>")+
    langkah(6,"Akhir bulan","<p>Lihat dashboard dan jadwal bulan itu, cocokkan halaman pagu dengan catatan bendahara, unduh <strong>register SPJ</strong> untuk lokakarya mini, lalu <strong>unduh backup JSON</strong> dan simpan di dua tempat.</p>")+
    "</div>"+
    kotakBahayaHtml()+
    '<div class="kartu"><h2>Batas jujur aplikasi ini</h2><ul style="margin:.3rem 0 0;padding-left:1.2rem">'+
    "<li>Ini alat kendali PPTK, bukan sistem keuangan resmi. SIPD, aplikasi BOK, dan catatan bendahara tetap yang berlaku.</li>"+
    "<li>Format dokumennya kerangka yang rapi, belum tentu persis format Dinas Kesehatan Kabupaten Subang. Cocokkan dengan satu contoh SPJ yang sudah pernah lolos verifikasi.</li>"+
    "<li>Tarif pajak, materai, standar harga, dan syarat juknis tiap sumber dana tidak ditebak aplikasi. Bendahara dan juknis yang menentukan.</li>"+
    "<li>Hari kerja dihitung Senin–Jumat. Hari libur nasional dan cuti bersama belum dihitung khusus, jadi peringatan terlambat sesudah libur panjang perlu dibaca dengan akal sehat.</li>"+
    "<li>Deteksi petugas dobel hanya membaca nama yang sama pada tanggal yang sama. Ejaan nama yang berbeda tidak akan tertangkap, dan tabrakan yang tertangkap belum tentu kesalahan.</li>"+
    "<li>Data hanya ada di browser laptop ini. Tanpa backup JSON, tidak ada jalan memulihkannya.</li>"+
    "</ul></div>"+
    '<div class="kartu"><h2>Kalau bebannya memang terlalu berat</h2><p>Register di aplikasi ini bisa jadi buktinya, bukan sekadar keluhan: jumlah kegiatan luar gedung sebulan, berapa SPJ yang lewat lima hari kerja, dan berapa dokumen yang lahir tiap hari kegiatan. PP 12 Tahun 2019 dan Permendagri 77 Tahun 2020 memang mensyaratkan kompetensi, besar anggaran, beban kerja, lokasi, dan rentang kendali dipertimbangkan saat menunjuk PPTK, dan PPTK boleh lebih dari satu orang. Membagi PPTK per klaster itu perbaikan tata kelola, bukan penolakan tugas.</p></div>';
}

/* ---------------- Mulai ---------------- */
terapkanTema(temaSekarang());
document.addEventListener("keydown", function(e){
  if(e.key === "Escape"){ tutupSamping(); tutupModal(); }
});

/* ---------------- Login lokal ----------------
   Gembok tampilan di perangkat ini, bukan keamanan server.
   Yang disimpan di kode hanya hash SHA-256 bergaram, bukan kata sandi. */
var LOGIN_GARAM = "921a445da581c4dde766d58fb55ae6c9";
var LOGIN_HASH = "0a8814d72136ff8e448bd7c466cfbd9c18413f8806291f062c766c79d8822287";
var SESI_KUNCI = "pptkSesiLogin", BATAS_DIAM = 30*60*1000;
var _gagalLogin = 0, _diamSejak = Date.now(), _sudahDiperingatkan = false, _kunciSampai = 0;

/* SHA-256 mandiri (supaya jalan juga di file:// tanpa crypto.subtle) */
function sha256Hex(ascii){
  function rr(v,a){return (v>>>a)|(v<<(32-a));}
  var maxWord=Math.pow(2,32), result="";
  var words=[], asciiBitLength=ascii.length*8;
  var hash=sha256Hex.h=sha256Hex.h||[], k=sha256Hex.k=sha256Hex.k||[];
  var primeCounter=k.length, isComposite={};
  for(var candidate=2; primeCounter<64; candidate++){
    if(!isComposite[candidate]){
      for(var i=0;i<313;i+=candidate) isComposite[i]=candidate;
      hash[primeCounter]=(Math.pow(candidate,.5)*maxWord)|0;
      k[primeCounter++]=(Math.pow(candidate,1/3)*maxWord)|0;
    }
  }
  ascii+="\x80";
  while(ascii.length%64-56) ascii+="\x00";
  for(var i=0;i<ascii.length;i++){
    var j=ascii.charCodeAt(i); if(j>>8) return "";
    words[i>>2]|=j<<((3-i)%4)*8;
  }
  words[words.length]=(asciiBitLength/maxWord)|0;
  words[words.length]=asciiBitLength;
  for(var j=0;j<words.length;){
    var w=words.slice(j,j+=16), oldHash=hash;
    hash=hash.slice(0,8);
    for(var i=0;i<64;i++){
      var w15=w[i-15], w2=w[i-2];
      var a=hash[0], e=hash[4];
      var temp1=hash[7]
        +(rr(e,6)^rr(e,11)^rr(e,25))
        +((e&hash[5])^((~e)&hash[6]))
        +k[i]
        +(w[i]=(i<16)?w[i]:(w[i-16]
          +(rr(w15,7)^rr(w15,18)^(w15>>>3))
          +w[i-7]
          +(rr(w2,17)^rr(w2,19)^(w2>>>10)))|0);
      var temp2=(rr(a,2)^rr(a,13)^rr(a,22))+((a&hash[1])^(a&hash[2])^(hash[1]&hash[2]));
      hash=[(temp1+temp2)|0].concat(hash);
      hash[4]=(hash[4]+temp1)|0;
    }
    for(var i=0;i<8;i++) hash[i]=(hash[i]+oldHash[i])|0;
  }
  for(var i=0;i<8;i++){
    for(var j=3;j+1;j--){
      var b=(hash[i]>>(j*8))&255;
      result+=((b<16)?0:"")+b.toString(16);
    }
  }
  return result;
}
function keUtf8(s){ return unescape(encodeURIComponent(s)); }
function kredensialBenar(pengguna, sandi){
  var h = sha256Hex(keUtf8(LOGIN_GARAM+":"+String(pengguna||"").trim().toLowerCase()+":"+String(sandi||"")));
  var beda = h.length ^ LOGIN_HASH.length;
  for(var i=0;i<h.length && i<LOGIN_HASH.length;i++) beda |= h.charCodeAt(i) ^ LOGIN_HASH.charCodeAt(i);
  return beda === 0;
}
function sesiTerakhir(){
  try{
    var s = JSON.parse(sessionStorage.getItem(SESI_KUNCI)||"null");
    if(!s || !s.ok || typeof s.terakhir !== "number") return 0;
    var umur = Date.now() - s.terakhir;
    return (umur >= 0 && umur < BATAS_DIAM) ? s.terakhir : 0;
  }catch(e){ return 0; }
}
function sesiAktif(){ return !!sesiTerakhir(); }
function catatSesi(){ try{ sessionStorage.setItem(SESI_KUNCI, JSON.stringify({ok:true,terakhir:Date.now()})); }catch(e){} }
function keluarLogin(pesan){
  try{ sessionStorage.removeItem(SESI_KUNCI); }catch(e){}
  /* Bersihkan semuanya, bukan hanya isinya: modal yang sedang terbuka
     dan toast berada di atas layar login, dan nav memuat hitungan data. */
  ["isi","nav","sampingBawah","modal","toast"].forEach(function(id){
    var el=document.getElementById(id); if(el){ el.innerHTML=""; el.classList.remove("tampil"); }
  });
  var tirai=document.getElementById("tirai"); if(tirai) tirai.classList.remove("tampil");
  var cari=document.getElementById("cariCepatInput"); if(cari) cari.value="";
  aksiKonfirmasi=null; tutupSamping();
  tampilLogin(pesan||"");
}
function pasangTombolKeluar(){
  if(document.getElementById("btnKeluar")) return;
  var bar=document.querySelector(".topbar"); if(!bar) return;
  var b=document.createElement("button");
  b.type="button"; b.id="btnKeluar"; b.className="btn-ikon";
  b.setAttribute("aria-label","Keluar dan kunci aplikasi"); b.title="Keluar";
  b.innerHTML='<svg class="ikon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3M16 8l4 4-4 4M20 12H9"/></svg>';
  b.onclick=function(){ keluarLogin("Sudah keluar. Aplikasi terkunci."); };
  bar.appendChild(b);
}
function mulaiAplikasi(diamSejak){
  document.body.classList.remove("terkunci");
  var l=document.getElementById("layarLogin"); if(l) l.remove();
  /* Muat ulang tidak memperpanjang diam: hitungannya dari aktivitas
     terakhir sesi, bukan dari halaman dibuka lagi. */
  pasangTombolKeluar(); _diamSejak=diamSejak||Date.now(); _sudahDiperingatkan=false;
  gambar();
}
function tampilLogin(pesan){
  document.body.classList.add("terkunci");
  if(document.getElementById("layarLogin")) return;
  var ubin=document.querySelector(".merek .ubin");
  var logoHtml=ubin ? ubin.innerHTML.replace(/perisai/g,"perisaiLogin").replace(/kertas/g,"kertasLogin") : "";
  var d=document.createElement("div"); d.id="layarLogin"; d.className="layar-login";
  d.innerHTML='<div class="login-belah">'+
    '<section class="login-identitas" aria-hidden="true">'+
    '<div class="login-merek"><span class="ubin">'+logoHtml+'</span><div><strong>Tertib <em>PPTK</em></strong><span>Puskesmas Tanjungwangi</span></div></div>'+
    '<div><h2>Berkas tertib,<br>kepala tenang.</h2>'+
    '<p class="janji">Kegiatan, SPJ, dan pagu anggaran dalam satu tempat — bekerja offline, datanya hanya di perangkat ini.</p></div>'+
    '<div class="login-fitur">'+
    '<div><b>108</b><span>kegiatan dalam matrix lima klaster</span></div>'+
    '<div><b>152</b><span>baris schedule detail per program</span></div>'+
    '<div><b>20</b><span>dokumen checklist tiap SPJ</span></div>'+
    '<div><b>10</b><span>dokumen siap cetak dari KAK sampai tanda terima</span></div>'+
    '</div></section>'+
    '<div class="kartu-login" role="dialog" aria-modal="true" aria-labelledby="judulLogin">'+
    '<p class="sub-login">Selamat datang kembali</p>'+
    '<h1 id="judulLogin">Masuk</h1>'+
    '<p class="salam-login">Lanjutkan tertib administrasi hari ini.</p>'+
    (pesan?'<p class="pesan-login" role="status"></p>':"")+
    '<form id="formLogin" autocomplete="off">'+
    '<label for="loginPengguna">Nama pengguna</label>'+
    '<input id="loginPengguna" name="pengguna" type="text" autocomplete="username" required>'+
    '<label for="loginSandi">Kata sandi</label>'+
    '<div class="sandi-bungkus"><input id="loginSandi" name="sandi" type="password" autocomplete="current-password" required>'+
    '<button type="button" class="btn-ikon lihat-sandi" aria-label="Tampilkan kata sandi" title="Tampilkan kata sandi"><svg class="ikon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></div>'+
    '<p class="galat-login" id="galatLogin" role="alert" hidden></p>'+
    '<button class="btn utama tombol-login" id="btnLogin" type="submit">Masuk ke aplikasi</button></form>'+
    '<p class="catatan-login">Data tetap tersimpan hanya di browser perangkat ini.</p></div></div>';
  document.body.appendChild(d);
  if(pesan){ var p=d.querySelector(".pesan-login"); if(p) p.textContent=pesan; }
  var sandi=d.querySelector("#loginSandi"), lihat=d.querySelector(".lihat-sandi");
  lihat.onclick=function(){
    var buka=sandi.type==="password"; sandi.type=buka?"text":"password";
    lihat.setAttribute("aria-label", buka?"Sembunyikan kata sandi":"Tampilkan kata sandi");
    lihat.title=buka?"Sembunyikan kata sandi":"Tampilkan kata sandi";
    sandi.focus();
  };
  d.querySelector("#formLogin").addEventListener("submit", function(e){
    e.preventDefault();
    var galat=d.querySelector("#galatLogin"), btn=d.querySelector("#btnLogin");
    if(Date.now() < _kunciSampai) return; /* jeda berlaku juga untuk Enter */
    if(kredensialBenar(d.querySelector("#loginPengguna").value, sandi.value)){
      _gagalLogin=0; catatSesi(); mulaiAplikasi(); return;
    }
    _gagalLogin++; sandi.value="";
    galat.hidden=false;
    if(_gagalLogin>=3){
      var detik=Math.min(30*Math.pow(2,_gagalLogin-3),300);
      galat.textContent="Nama pengguna atau kata sandi belum tepat. Coba lagi dalam "+detik+" detik.";
      btn.disabled=true; _kunciSampai=Date.now()+detik*1000;
      setTimeout(function(){ btn.disabled=false; _kunciSampai=0; galat.textContent="Silakan coba lagi."; }, detik*1000);
    } else {
      galat.textContent="Nama pengguna atau kata sandi belum tepat.";
    }
    sandi.focus();
  });
  setTimeout(function(){ var u=d.querySelector("#loginPengguna"); if(u) u.focus(); },50);
}
["click","keydown","touchstart"].forEach(function(n){
  document.addEventListener(n, function(){
    if(document.body.classList.contains("terkunci")) return;
    _diamSejak=Date.now(); _sudahDiperingatkan=false; catatSesi();
  }, true);
});
setInterval(function(){
  if(document.body.classList.contains("terkunci")) return;
  var diam=Date.now()-_diamSejak;
  if(diam>=BATAS_DIAM) keluarLogin("Terkunci otomatis sesudah 30 menit tidak aktif.");
  else if(diam>=BATAS_DIAM-2*60*1000 && !_sudahDiperingatkan){
    _sudahDiperingatkan=true;
    if(typeof toast==="function") toast("Aplikasi akan terkunci dalam 2 menit bila tidak dipakai.");
  }
},15000);

var _terakhirSesi = sesiTerakhir();
if(_terakhirSesi) mulaiAplikasi(_terakhirSesi); else tampilLogin("");
