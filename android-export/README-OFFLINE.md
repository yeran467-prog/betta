# BETTA FIGHT ARENA — Panduan Lengkap Menjalankan Offline di Android

Paket ini sudah lengkap dan **100% offline** (tidak memerlukan internet maupun CDN karena Three.js sudah dibundel di `assets/three.bundle.js`).

## Struktur File
```
BETTA-FIGHT-ARENA/
├── BETTA-FIGHT-ARENA-SingleFile.html # VERSI 1 FILE UTUH (CSS + Three.js + Game tertanam) — paling anti-error di Android!
├── index.html                        # Versi multi-file (struktur utama game + fallback CSS dasar)
├── style.css                         # Desain tampilan portrait 9:16 & responsif
├── script.js                         # Logika lengkap game, 15 ikan 3D, kamera TPS Free Fire, skill, AI, RPG, LocalStorage
├── manifest.json                     # Konfigurasi PWA fullscreen portrait Android
├── sw.js                             # Service Worker cache offline penuh
├── README-OFFLINE.md                 # Panduan ini
└── assets/
    ├── three.bundle.js               # Engine 3D Three.js r188 + RoomEnvironment (offline)
    ├── images/icon.jpg               # Ikon aplikasi Android
    ├── models/                       # Catatan model 3D prosedural
    ├── textures/                     # Catatan tekstur prosedural Canvas
    └── audio/                        # Catatan sintesis audio Web Audio API
```

## Cara 1: Buka 1 File Utuh (PALING MUDAH & ANTI-ERROR CSS / PATH)
1. **Ekstrak dulu** `BETTA-FIGHT-ARENA-Android.zip` ke penyimpanan HP (mis. `Download/BETTA-FIGHT-ARENA`).
2. Ketuk **`BETTA-FIGHT-ARENA-SingleFile.html`** lalu buka dengan **Google Chrome Android**.
3. Karena CSS, Three.js, dan seluruh kode game sudah tertanam di dalam satu file tersebut, tampilan dan arena 3D tetap muncul meski dibuka langsung dari penyimpanan HP.

## Cara 2: Versi Multi-File (`index.html` + `style.css` + `script.js` + `assets/`)
1. Pastikan **seluruh isi ZIP sudah diekstrak** dalam satu folder yang sama (jangan membuka `index.html` langsung dari dalam ZIP).
2. Pasang aplikasi **Acode** atau **TrebEdit** atau **Spck Editor** (server lokal bawaan), buka folder `BETTA-FIGHT-ARENA`, pilih `index.html`, lalu tekan **Play / Live Preview**.
3. Mainkan dalam posisi **Portrait (9:16)** — kamera TPS Free Fire, joystick, HP/stamina, dan tombol skill otomatis menyesuaikan layar HP Android Anda.

> Jika muncul pesan *Kendala Memuat Game / WebGL*:
> - Pastikan Anda memakai **Google Chrome Android** versi terbaru.
> - Tutup tab berat lainnya agar memori GPU WebGL lega.
> - Jika membuka versi multi-file muncul pesan *File Three.js Gagal Dimuat*, berarti folder belum diekstrak penuh atau dibuka lewat previewer `content://` — gunakan **`BETTA-FIGHT-ARENA-SingleFile.html`** atau server lokal.

## Cara 3: Pasang ke Layar Utama Android (Offline Penuh via HTTP Server Lokal)
1. Ekstrak ZIP ke folder misalnya `/sdcard/Download/BETTA-FIGHT-ARENA`.
2. Gunakan aplikasi **Simple HTTP Server** / **ksweb** / **Termux**:
   ```bash
   pkg install python -y
   cd /sdcard/Download/BETTA-FIGHT-ARENA
   python -m http.server 8080
   ```
3. Buka Google Chrome di Android dan akses: `http://localhost:8080`
4. Ketuk menu titik tiga (⋮) di Chrome → pilih **Tambahkan ke Layar Utama / Install App**.
5. Setelah terbuka sekali, Service Worker (`sw.js`) menyimpan seluruh file ke cache HP sehingga game dapat dimainkan **tanpa internet** kapan saja.

## Cara 4: Ubah Menjadi File APK Android
- **Capacitor / Android Studio**: Salin isi folder ini ke folder `www/`, aktifkan WebGL hardware acceleration & kunci orientasi ke `portrait` di `AndroidManifest.xml`, lalu build APK.
- **Website 2 APK Builder** (Windows): Pilih mode **Local HTML Website**, arahkan ke folder `BETTA-FIGHT-ARENA`, atur Orientation ke **Portrait**, pilih `assets/images/icon.jpg` sebagai ikon, lalu klik **Generate APK**.

## Kontrol Game (Android & Desktop)
- **Joystick Virtual (Kiri Bawah)** / **WASD**: Berenang maju, mundur, kiri, kanan (relatif terhadap arah kamera TPS).
- **Geser Layar (Area Kanan/Tengah)** / **Drag Mouse**: Putar kamera Free Fire 360° kiri, kanan, atas, bawah.
- **Cubitan 2 Jari (Pinch)** / **Tombol Zoom + / -** / **Scroll Mouse**: Zoom in & zoom out kamera.
- **Tombol LOCK ON / FREE CAM** (`F` / `Tab`): Kunci musuh di tengah layar atau kamera bebas.
- **Tombol Kanan Bawah**:
  - **ATTACK** (`Space`): Serangan dasar cepat
  - **SKILL 1** (`1`): Skill aktif slot 1
  - **SKILL 2** (`2`): Skill aktif slot 2
  - **DEFEND** (`E`): Perisai tahan serangan
  - **DODGE** (`Q`): Menghindar cepat
  - **ULTIMATE** (`U`): Jurus pamungkas saat gauge penuh (100%)
- **Esc**: Jeda pertarungan.

## Tips Performa Android
Jika terasa berat di HP spesifikasi rendah:
1. Buka menu **SETTINGS**.
2. Pilih grafis **LOW** atau **MEDIUM**.
3. Atur Target FPS ke **30 FPS**.
4. Matikan **Partikel & Gelembung Air** (mode HEMAT).
