# Kamar 01 — 3D Room

Prototipe game eksplorasi third-person dalam satu ruangan 3D menggunakan Three.js + Vite. Karakter, ruangan, dan furnitur dibuat secara prosedural dari geometri Three.js; tidak memakai model 3D eksternal.

## Isi prototipe
- Satu kamar 3D bergaya low-poly dengan jendela, tirai, karpet, kasur, nakas, meja komputer, monitor, kursi, lemari, rak buku, tanaman, dekorasi dinding, dan pencahayaan.
- Satu karakter 3D utuh dengan rambut, wajah, pakaian, ransel, tangan, kaki, serta animasi jalan.
- Kamera third-person yang mengikuti karakter dan dapat diputar.
- Tabrakan sederhana agar karakter tidak menembus furnitur utama.
- Interaksi teks saat mendekati kasur, meja, atau lemari.

## Kontrol PC
- WASD atau tombol panah: bergerak.
- Tahan dan geser mouse di area 3D: putar kamera.
- Space: lompat.
- Shift: lari.
- E: interaksi.

## Kontrol Android
- Joystick kiri: bergerak.
- Geser area kanan: putar kamera.
- Tombol LOMPAT: melompat.
- Tombol INTERAKSI: memeriksa benda terdekat.

## Menjalankan lokal di Termux
Jika repo belum ada di perangkat:
```bash
pkg update -y
pkg install nodejs-lts git -y
git clone https://github.com/ZreXGonn-Is-Here/-First-Person-3D-World.git
cd ./-First-Person-3D-World
npm install
npm run dev -- --host 0.0.0.0
```
Buka alamat lokal yang ditampilkan Vite, biasanya `http://localhost:5173`.

## Build produksi
```bash
npm run build
npm run preview -- --host 0.0.0.0
```
Hasil build berada di folder `dist/`.

## GitHub Pages
Workflow `.github/workflows/deploy.yml` membangun proyek dengan Vite lalu menerbitkan folder `dist/`. Pada **Settings → Pages → Build and deployment**, pilih **GitHub Actions** sebagai Source.

## Batas prototipe
Ini masih single-player. Interaksi furnitur saat ini berupa pesan teks, bukan animasi penggunaan benda. Belum ada penyimpanan progres, pilihan karakter, suara, multiplayer, atau model karakter eksternal.
