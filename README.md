# Laras Etam — Ruang Kreatif Notasi Musik Nusantara

Aplikasi web komposisi, penyuntingan, pemutaran audio, dan penerbitan partitur **Notasi Kepatihan Jawa** dan **Not Angka** yang mengikuti **Petunjuk Teknis Font Kridhamardawa**.

## Fitur Utama

- **Input Notasi Kepatihan & Not Angka**: Input cepat berbasis posisi tombol fisik (`event.code`), sekuens `8→7` / `9→7`, simbol kolotomik (`N`, `P`, `=`, `-`, `G`, `S0`, `S9`, `SG`, `SJ`), plèsèdan, tanda harga (`J`, `K`, `L`), kempyung/gembyung (`/`), 28 simbol kendhang, lirik cakepan vokal, posisi jari rebab, dan 4 lapisan polifoni.
- **Tata Letak & Validasi Partitur**: Mode Halaman, Kontinu, Panorama, dan Ekstrak Per Instrumen, pemisah baris/halaman, riwayat perintah 200 langkah (`Undo`/`Redo`), serta validasi laras Sléndro/Pélog real-time.
- **Audio Gamelan & Mixer 8-Kanal**: Penjadwal Web Audio, peredam bilah, kompresor/limiter, reverb konvolusi pendopo, penyetelan `cent` per laras/pathet, dan unggah sampel audio kustom.
- **Ekspor Lengkap**: Cetak / PDF, PNG per halaman, TXT Kridhamardawa & Unicode, JSON partitur, MIDI (opsional), dan WAV 16-bit PCM.
- **Akun Firebase & Mode Tamu**: Masuk dengan Google atau Email/Kata Sandi (wajib verifikasi email). Partitur tersimpan lokal untuk akses luring dan disinkronkan ke Cloud Firestore saat akun terverifikasi daring.

## Struktur Proyek

```
.github/workflows/deploy.yml   Lint, tes, build, dan deploy ke GitHub Pages
public/                        Ikon PWA, logo, dan font Kridhamardawa (fonts/)
src/notasi/glyphs/             SVG glyph resmi hasil ekspor TTF (regular & bold), diimpor ke bundel
src/notasi/                    Logika notasi, font, dan komponen simbol
scripts/                       build-offline.mjs dan export_glyph_svg.py
tests/                         Tes unit notasi, aset glyph, dan aturan Firestore
firestore.rules                Aturan keamanan Cloud Firestore
docs/patches/                  Patch lama (arsip, tidak diterapkan otomatis)
```

## Menjalankan Secara Lokal

Butuh Node.js 24 (sesuai workflow).

```bash
npm ci
npm run dev
```

Buka peramban di `http://localhost:3000`.

Perintah lain:

| Perintah | Fungsi |
| --- | --- |
| `npm run lint` | Pemeriksaan tipe TypeScript |
| `npm run lint:rules` | Validasi `firestore.rules` |
| `npm test` | Seluruh tes unit |
| `npm run build` | Bundel produksi di `dist/` beserta versi luring `laras-etam-offline.html` |

## Deploy ke GitHub Pages

Alur ini memakai GitHub Actions (bukan branch `gh-pages`).

1. Unggah repositori ini ke GitHub, di branch `main`.
2. Buka **Settings → Pages → Build and deployment → Source**, lalu pilih **GitHub Actions**.
3. Setiap push ke `main` akan menjalankan `.github/workflows/deploy.yml`: `npm ci`, lint, tes, build, lalu publikasi. Jalankan manual lewat tab **Actions** bila perlu.
4. Situs tersedia di `https://<username>.github.io/<nama-repo>/`. Semua jalur aset bersifat relatif, sehingga aplikasi berjalan baik di root maupun di sub-path.

## Pengaturan Firebase

1. Konfigurasi klien ada di `firebase-applet-config.json` (konfigurasi klien Firebase bersifat publik; keamanan data dijaga oleh `firestore.rules`).
2. Di **Firebase Console → Authentication → Sign-in method**, aktifkan **Google** dan **Email/Password**.
3. Di **Firebase Console → Firestore**, deploy `firestore.rules` ke proyek yang sama. Aturan ini membatasi partitur hanya untuk pemilik akun yang emailnya sudah terverifikasi. Validasi dengan `npm run lint:rules`.
4. Di **Firebase Console → Authentication → Settings → Authorized domains**, tambahkan `<username>.github.io`. Tanpa ini, login Google di GitHub Pages akan gagal.

## Font Kridhamardawa

- Berkas `kridhamardawa-regular.ttf` dan `kridhamardawa-bold.ttf` disertakan di `public/fonts/` agar simbol langsung tampil setelah deploy.
- Glyph SVG untuk tombol palet dan ribbon dibuat dari font resmi yang sama dan disematkan ke bundel. Untuk membuat ulang:
  ```bash
  pip install fonttools --break-system-packages
  python scripts/export_glyph_svg.py public/fonts/kridhamardawa-regular.ttf public/fonts/kridhamardawa-bold.ttf src/notasi/glyphs
  ```
- Pengguna juga dapat mengunggah font lain lewat menu **Pengaturan**. Berkas disimpan di IndexedDB peramban.

> **Catatan lisensi:** Pastikan lisensi font Kridhamardawa mengizinkan redistribusi sebelum repositori dibuat publik. Jika tidak, hapus `public/fonts/*.ttf` dan `src/notasi/glyphs/`; aplikasi akan tetap berjalan dan pengguna dapat mengunggah font sendiri.

## Credit Wajib Font Kridhamardawa

> Simbol notasi kepatihan dalam aplikasi ini menggunakan font Kridhamardawa versi 1.0, © 2020 KHP Kridhamardawa Karaton Ngayogyakarta Hadiningrat. Tata letak tombol dan nama simbol mengacu pada Petunjuk Teknis Font Kridhamardawa.

## Lisensi

Kode dirilis di bawah lisensi MIT (lihat `LICENSE`). Font Kridhamardawa tunduk pada ketentuannya sendiri.
