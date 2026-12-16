# Perubahan

## Perbaikan
- **Workflow deploy diperbaiki.** `deploy.yml` sebelumnya berisi teks markdown yang ikut tersalin sehingga tidak valid sebagai YAML dan tidak akan berjalan. Sekarang memakai alur resmi GitHub Pages (`upload-pages-artifact` lalu `deploy-pages`), dengan `npm ci` dan Node.js 24.
- **Simbol glyph tidak lagi bergantung pada path absolut.** Sebelumnya `/glyphs/...` menghasilkan 404 saat situs berada di sub-path GitHub Pages (`/nama-repo/`). SVG resmi sekarang disematkan ke bundel.
- **Simbol palet, panel melayang, dan ribbon memakai glyph resmi** untuk gong, kenong, kempul, kethuk, kempyang, andhegan, suwuk, wiwitan, dan napas. Glyph yang belum memiliki padanan tunggal (kempul_kenong, kosok, caping, slur) tetap memakai gambar lama.
- Komponen `KridhamardawaSymbol` kini memakai mask CSS sehingga warnanya mengikuti tema terang dan gelap.

## Pembersihan
- Dihapus: `index.react.html` (duplikat), `LEEME.txt` (perbaikannya sudah diterapkan), `ui/KridhamardawaSymbol.tsx` dan `model/RibbonTabBar.tsx` (tidak dipakai), `scripts/glyphs/` dan `public/glyphs/` (digantikan `src/notasi/glyphs/`), serta `public/laras-etam-offline.html` (artefak build).
- Dihapus dependensi yang tidak dipakai: `express`, `dotenv`, `@google/genai`, `@types/express`.
- `ribbon-kode-kridhamardawa.patch` dipindahkan ke `docs/patches/` karena belum diterapkan.
- `package-lock.json` ditambahkan agar instalasi reproducible (`npm ci`).

## Tes
- Ditambahkan `tests/glyph-assets.test.ts`: memastikan setiap glyph yang dipetakan memiliki karakter di tabel simbol dan aset SVG untuk regular dan bold.
