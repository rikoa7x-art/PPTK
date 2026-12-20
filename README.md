<div align="center">

<img src="assets/img/logo.svg" alt="Logo Tertib PPTK" width="112" height="112">

# Tertib PPTK

**Alat kendali Pejabat Pelaksana Teknis Kegiatan (PPTK) untuk Puskesmas Tanjungwangi**

Kegiatan, RAB, checklist SPJ, kendali pagu, jadwal, dan dokumen cetak —
dalam satu halaman web yang bekerja offline, tanpa server, tanpa akun,
dan tanpa satu pun data yang meninggalkan browser pemakainya.

`v2.0` · `Bahasa Indonesia` · `Offline / PWA` · `Tanpa build` · `MIT`

</div>

<!-- Pemilik repo: kalau mau, tambahkan tangkapan layar dashboard di sini.
     Pakai data contoh saja, jangan data kegiatan sungguhan.
     <img src="docs/screenshot-dashboard.png" alt="Dashboard Tertib PPTK"> -->

---

## Untuk siapa ini

Untuk PPTK puskesmas yang berkasnya lebih banyak daripada waktunya: memegang
program sendiri, sekaligus mengendalikan dokumen kegiatan semua klaster —
KAK, RAB, surat tugas, daftar hadir, laporan, kuitansi, sampai tanda terima
bendahara — dari lima desa (Tanjungwangi, Gunungtua, Cijambe, Bantarsari,
Sukahurip) dan beberapa sumber dana yang tidak boleh saling menambal.

Aplikasi ini menjawab empat pertanyaan yang biasanya baru ketahuan saat
verifikasi:

1. **SPJ mana yang sudah lewat lima hari kerja**, dan dokumen apa persisnya
   yang masih kurang?
2. **Pagu mana yang hampir habis atau sudah terlampaui**, per sumber dana?
3. **Siapa yang tercatat di dua kegiatan pada hari yang sama**, sehingga
   transport/honornya berisiko dibayar dua kali?
4. **Berkas apa yang harus dicetak hari ini**, dengan kop dan penandatangan
   yang sudah terisi?

## Fitur

| Bagian | Isi |
|---|---|
| **Dashboard** | Salam dan ringkasan hari ini, 4 angka kunci yang bisa diklik, panel *Perlu perhatian* (SPJ terlambat, pagu terlampaui, petugas dobel, backup yang sudah lama), grafik SPJ per status, kegiatan per klaster, nilai per sumber dana terhadap pagu, kegiatan terdekat, dan ritme bulan terpilih |
| **Kegiatan & SPJ** | Satu baris per kegiatan; saring menurut bulan, klaster, program, desa, sumber dana, status, atau kata kunci; pencarian cepat dari bilah atas |
| **Formulir kegiatan** | Terkelompok mengikuti urutan berkas sebenarnya: identitas kegiatan, tautan baris anggaran, petugas, RAB yang terhitung langsung beserta sisa pagunya, laporan hasil, status akhir |
| **Checklist SPJ** | 20 dokumen per kegiatan (*Belum / Ada / Tidak perlu* + catatan siapa memegang), status SPJ disarankan otomatis, peringatan terlambat lebih dari 5 hari kerja |
| **Jadwal Saya** | Kegiatan sebulan per tanggal, siap dicetak untuk ditempel atau dibawa lokakarya mini |
| **Matrix Kegiatan** | Template **108 kegiatan** per klaster dan program, bisa disaring dan dijadikan kegiatan sungguhan dengan satu klik |
| **Schedule Usulan** | Template jadwal Januari 2027: **152 baris** (131 bertanggal + 21 layanan tiap hari kerja), impor satu-satu atau per hasil saringan, duplikat otomatis dilewati |
| **Anggaran & Pagu** | Baris DPA/RBA per sumber dana (BOK, Kapitasi JKN, Non-kapitasi, BLUD, APBD), pagu–terpakai–sisa, peringatan melewati pagu, daftar kegiatan yang belum tertaut |
| **Cetak Dokumen** | **10 dokumen A4 berkop**: KAK/TOR, RAB, Surat Tugas, Daftar Hadir, Laporan Kegiatan, Kuitansi, Transport/Honor, Berita Acara Serah Terima, Checklist SPJ, Tanda Terima Berkas — lengkap dengan terbilang dan blok tanda tangan |
| **Backup & Data** | Backup/pulih JSON seluruh data, register SPJ CSV untuk Excel, contoh kegiatan TBC yang bisa dihapus lagi |
| **Pengaturan** | Nama puskesmas, alamat kop, tahun anggaran, penandatangan (kepala puskesmas/KPA, PPTK, bendahara) — diisi sekali, dipakai semua dokumen |
| **Panduan Singkat** | Urutan pakai enam langkah, tanda bahaya yang tidak boleh ditandatangani, dan batas jujur aplikasinya |

Lainnya: mode gelap yang tersimpan, menu laci di HP, dapat dipasang sebagai
aplikasi (PWA) dan dibuka offline sesudah kunjungan pertama, tabel panjang
berkepala lengket, dan lembar cetak yang selalu putih resmi di tema apa pun.

Yang **sengaja tidak ada**: backend, login, analitik, CDN, Google Fonts,
dan tarif pajak/materai hasil tebakan. Tarif pajak, materai, standar harga,
dan syarat juknis ditentukan bendahara dan juknis yang berlaku — aplikasi
menyediakan tempatnya, bukan angkanya.

## Privasi — baca ini sebelum mengunggah ke mana pun

- **Data kegiatan hanya tersimpan di `localStorage` browser pemakainya**,
  di perangkat itu sendiri. Tidak ada server, tidak ada kiriman ke internet,
  tidak ada pelacakan. Menghosting aplikasi ini di GitHub Pages hanya
  menyajikan berkas aplikasinya; data yang diisi pengunjung tidak pernah
  sampai ke GitHub.
- **Repo ini hanya berisi aplikasi dan template umum**: nama klaster, desa,
  matrix kegiatan, dan schedule usulan. Tidak ada nama orang, NIP, pagu
  sungguhan, atau data pasien. Karena itu repo publik aman.
- Sebaliknya, **jangan pernah mengunggah file backup JSON atau register CSV
  ke repo**. Itu data sungguhan. Berkas `.gitignore` di repo ini sudah
  menolak pola namanya, tetapi kehati-hatian pemakai tetap pengaman utama.
- Data terikat pada **satu browser di satu perangkat, pada satu alamat**.
  Data yang diisi dari file lokal (`file://`) tidak otomatis muncul di alamat
  GitHub Pages, Chrome dan Edge menyimpan datanya sendiri-sendiri, dan mode
  samaran/incognito menghapusnya. Pindahkan data antar perangkat lewat
  **Backup & Data → Unduh backup JSON**, lalu impor di tujuan.
- Nama pasien sebaiknya memang tidak ditulis di sini — cukup jumlah dan
  sasarannya. Data pasien tetap di SITB/ASIK/SKDR dan rekam medis.

## Menerbitkan ke GitHub Pages (langkah demi langkah)

Tidak perlu memasang apa pun dan tidak ada proses build. Seluruhnya bisa
dikerjakan dari browser.

1. **Buat akun dan repo.** Masuk ke [github.com](https://github.com), klik
   tombol **+** di kanan atas → **New repository**. Beri nama, misalnya
   `pptk-tanjungwangi`. Pilih **Public** (GitHub Pages pada akun gratis
   umumnya mensyaratkan repo publik — aman, karena isinya hanya aplikasi
   dan template, lihat bagian Privasi). Jangan centang "Add a README",
   repo ini sudah punya. Klik **Create repository**.
2. **Unggah isi folder ini.** Di halaman repo yang masih kosong, klik
   **uploading an existing file** (atau **Add file → Upload files**).
   Seret **isi** folder ini — `index.html`, folder `assets`, `docs`,
   `manifest.webmanifest`, `sw.js`, `README.md`, `LICENSE` — bukan folder
   pembungkusnya. Kalau memakai file ZIP, ekstrak dulu; isi ZIP itu sudah
   berupa isi repo di tingkat teratas, jadi tinggal diseret semuanya.
   Lalu klik **Commit changes**.
   > Berkas tersembunyi `.nojekyll` dan `.gitignore` kadang tidak ikut
   > terseret tergantung sistem operasinya. Itu tidak fatal: situs ini
   > tetap jalan tanpanya. Kalau mau rapi, buat belakangan lewat
   > **Add file → Create new file** dengan nama persis `.nojekyll`.
3. **Nyalakan Pages.** Di repo, buka **Settings → Pages** (menu kiri,
   bagian *Code and automation*). Pada *Build and deployment*, pilih
   **Source: Deploy from a branch**, lalu **Branch: `main`** dan folder
   **`/ (root)`**. Klik **Save**.
4. **Tunggu sebentar.** Biasanya satu sampai tiga menit. Muat ulang halaman
   Settings → Pages; di atas akan muncul alamat situsnya, bentuknya:

   ```
   https://NAMA-PENGGUNA.github.io/pptk-tanjungwangi/
   ```

5. **Buka dan pasang.** Buka alamat itu di browser yang akan dipakai
   sehari-hari. Di Chrome HP, menu **⋮ → Tambahkan ke layar utama /
   Instal aplikasi**; di Chrome/Edge komputer, ikon instal di ujung kanan
   bilah alamat. Sesudah kunjungan pertama, aplikasi terbuka juga tanpa
   sinyal.
6. **Pindahkan data lama bila ada.** Kalau sebelumnya memakai file tunggal
   di laptop, buka file itu, **Backup & Data → Unduh backup JSON**, lalu di
   alamat Pages buka menu yang sama dan **Impor backup JSON**. Data lama
   terbaca apa adanya karena kunci penyimpanannya tidak berubah.

Memperbarui aplikasi sesudahnya cukup dengan mengunggah berkas yang berubah
(**Add file → Upload files**, timpa yang lama). Kalau tampilan lama masih
muncul karena cache offline, muat ulang sekali-dua kali; service worker
berversi di `sw.js` membersihkan cache lamanya sendiri.

## Cara lain menjalankan

- **Tanpa internet sama sekali:** unduh folder ini, klik ganda `index.html`.
  Semua fungsi jalan dari `file://`; yang tidak aktif hanya pemasangan PWA,
  dan itu memang disengaja.
- **File tunggal:** versi satu berkas HTML (CSS, logo, dan skrip di dalam)
  cocok dikirim lewat flashdisk atau WhatsApp dan dibuka di laptop mana pun.
  Fungsi dan kunci datanya sama persis.
- **Server lokal untuk pengembangan:**

  ```bash
  python3 -m http.server 8000
  # lalu buka http://localhost:8000
  ```

## Cara pakai ringkas

1. **Sekali di awal** — isi Pengaturan (kop dan penandatangan), lalu masukkan
   baris anggaran dari DPA/RBA beserta pagunya.
2. **Sebelum kegiatan** — catat kegiatan saat KAK dibuat (atau ambil titik
   awal dari Matrix/Schedule Usulan), tautkan ke baris anggaran, isi RAB,
   cetak KAK, RAB, dan Surat Tugas. Tanggalnya jujur, sebelum kegiatan.
3. **Hari kegiatan** — cetak Daftar Hadir sebelum berangkat; yang hadir
   mengisi dan menandatangani sendiri.
4. **Sesudah kegiatan** — laporan petugas masuk ke PPTK paling lambat
   3 hari kerja; tandai checklist 20 dokumen sambil berkasnya benar-benar
   di tangan. Target aplikasi: lengkap paling lambat 5 hari kerja.
5. **Serahkan** — cetak Tanda Terima Berkas, minta bendahara menandatangani,
   ubah status menjadi *Diserahkan*.
6. **Akhir bulan** — cocokkan halaman pagu dengan catatan bendahara, unduh
   register SPJ untuk lokakarya mini, lalu **unduh backup JSON** dan simpan
   di dua tempat yang berbeda.

Panduan untuk pemakai puskesmas ada di [docs/PANDUAN.md](docs/PANDUAN.md)
dan di menu *Panduan Singkat* di dalam aplikasi.

## Backup adalah satu-satunya pengaman

Karena tidak ada server, tidak ada pula yang bisa memulihkan data dari jauh.
Laptop rusak, browser diganti, atau "data situs" dibersihkan bisa menghapus
seluruh catatan SPJ. Kebiasaan yang disarankan aplikasi ini — dan diingatkan
di dashboard bila sudah lebih dari 30 hari — sederhana: **backup JSON tiap
akhir bulan dan setiap selesai mengisi banyak kegiatan, simpan di dua tempat**
(misalnya flashdisk dan penyimpanan awan pribadi). Impor mengganti seluruh
data, bukan menggabungkannya, dan selalu meminta konfirmasi dulu.

## Struktur folder

```
.
├── index.html                  Kerangka halaman (sidebar, bilah atas)
├── manifest.webmanifest        Identitas PWA (nama, ikon, warna)
├── sw.js                       Service worker: aset offline, cache berversi
├── assets/
│   ├── css/app.css             Seluruh gaya, mode gelap, cetak A4
│   ├── js/
│   │   ├── data-template.js    Konstanta + matrix 108 + schedule 152 (dimuat pertama)
│   │   ├── app.js              Logika aplikasi
│   │   └── pwa.js              Pendaftaran service worker (https/localhost saja)
│   └── img/                    Logo, favicon, dan ikon PWA (SVG)
├── docs/PANDUAN.md             Panduan singkat pemakai puskesmas
├── .nojekyll                   GitHub Pages menyajikan berkas apa adanya
├── .gitignore                  Termasuk penolakan berkas data sungguhan
└── LICENSE                     MIT
```

Skripnya skrip klasik, bukan ES module, dan urutan muatnya dinyatakan terang
di `index.html`. Itu pilihan sadar: tanpa build, tanpa dependensi, dan tetap
jalan dari `file://` di laptop puskesmas yang internetnya pas-pasan.

## Keterbatasan yang jujur

- Ini **alat kendali PPTK, bukan sistem keuangan resmi**. SIPD, aplikasi BOK,
  dan catatan bendahara tetap yang berlaku.
- **Matrix dan schedule adalah template/usulan**, bukan POA dan bukan jadwal
  resmi. Tanggal, tim, dan sumber dana wajib diperiksa terhadap POA/DPA
  sebelum kegiatan.
- Format 10 dokumen cetak adalah kerangka yang rapi dan lengkap, **belum
  tentu persis format Dinas Kesehatan Kabupaten Subang**. Cocokkan kop surat,
  sebutan KPA, nomor surat, standar harga, serta syarat juknis BOK/kapitasi/
  BLUD dengan satu contoh SPJ yang sudah pernah lolos verifikasi, lalu
  sesuaikan.
- Tarif pajak, materai, dan standar harga **tidak ditebak aplikasi**.
- Hari kerja dihitung Senin–Jumat; hari libur nasional dan cuti bersama belum
  dihitung khusus, jadi peringatan terlambat sesudah libur panjang perlu
  dibaca dengan akal sehat.
- Deteksi petugas dobel hanya membaca **nama yang sama persis** pada tanggal
  yang sama. Ejaan berbeda tidak tertangkap, dan tabrakan yang tertangkap
  belum tentu kesalahan.
- Tidak ada sinkronisasi antar perangkat dan tidak ada pemakai bersamaan.
  Satu browser menjadi buku induknya; perangkat lain menerima salinan lewat
  backup JSON.

## Sanggahan

Tertib PPTK adalah alat bantu kerja yang dibuat secara mandiri. **Bukan
aplikasi resmi Dinas Kesehatan Kabupaten Subang, Kementerian Kesehatan, atau
instansi mana pun**, dan logo perisai-clipboard-nya adalah gambar buatan
sendiri, bukan lambang resmi pemerintah. Ketentuan yang mengikat tetap
peraturan perundang-undangan, juknis tiap sumber dana, DPA/RBA, dan arahan
tertulis atasan serta bendahara. Periksa kembali setiap dokumen sebelum
ditandatangani — tanda tangan di berkas itu tanggung jawab penandatangannya,
bukan aplikasi ini.

Satu hal yang memang dikatakan peraturan dan layak diingat pemakainya:
PP 12 Tahun 2019 dan Permendagri 77 Tahun 2020 mensyaratkan kompetensi, besar
anggaran, beban kerja, lokasi, dan rentang kendali dipertimbangkan saat
menunjuk PPTK, dan PPTK boleh lebih dari satu orang. Register di aplikasi ini
bisa menjadi bukti bebannya, bukan sekadar keluhan.

## Lisensi

[MIT](LICENSE) © 2026 Kontributor PPTK Tanjungwangi. Silakan dipakai,
diubah, dan disesuaikan untuk puskesmas lain — ganti nama desa, klaster, dan
template-nya di `assets/js/data-template.js`, dan sesuaikan format dokumennya
dengan juknis setempat.

## Layar login

Aplikasi dibuka dengan layar login lokal, sesi berakhir saat tab ditutup, dan aplikasi terkunci otomatis sesudah 30 menit tidak aktif. Jujur saja: login ini **gembok tampilan di perangkat**, bukan keamanan server — aplikasi ini tidak punya server, dan kodenya dapat dibaca siapa pun. Perlindungan sungguhannya tetap kunci laptop/HP pemakai. Data kegiatan tetap hanya di localStorage browser perangkat itu dan tidak pernah dikirim ke GitHub.
