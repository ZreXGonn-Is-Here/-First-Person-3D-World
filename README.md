# Kamar 01 — 3D Room

Prototipe eksplorasi third-person dalam satu ruangan 3D menggunakan Three.js + Vite. Semua model ruangan dan karakter dibuat secara prosedural dari geometri Three.js, tanpa aset model eksternal.

## Fitur
- Dunia pulau 3D: rumput, garis pantai, pepohonan, batu, jalan, dan kabin.
- Karakter POV dengan tangan/lengan procedural yang dibuat dari geometri Three.js.
- Gerak WASD, sprint Shift, lompat Space, dan mouse-look di PC.
- Kontrol sentuh Android: joystick kiri, geser area kanan untuk melihat, tombol lompat.
- Seluruh aset dunia dan karakter dibuat lewat JavaScript; tidak memerlukan file model 3D eksternal.

## Menjalankan di Termux
```bash
pkg update -y
pkg install nodejs-lts git unzip -y
cd ~/First-Person-3D-World
npm install
npm run dev -- --host 0.0.0.0
```
Buka alamat lokal yang ditampilkan Vite di browser HP, biasanya `http://localhost:5173`.

## Build
```bash
npm run build
```
Hasil produksi berada di folder `dist/`.

## Catatan
Ini prototipe single-player. Multiplayer, sistem avatar lengkap, animasi tangan tingkat lanjut, dan editor map belum termasuk.