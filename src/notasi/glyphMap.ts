/**
 * Pemetaan glyph ke karakter resmi Kridhamardawa. Modul ini murni (tanpa React
 * dan tanpa import.meta.glob) agar dapat dites langsung dengan tsx.
 *
 * Glyph yang memiliki padanan langsung pada font resmi memakai SVG resmi.
 * Key yang belum memiliki padanan tunggal (kempul_kenong, kosok, caping,
 * slur_mid) tetap memakai gambar lama di KridhamardawaGlyph.tsx.
 */
export const OFFICIAL_GLYPH_CHAR: Partial<Record<string, string>> = {
  gong: 'g',
  gong_suwukan_1: ')',
  gong_suwukan_2: '(',
  gong_suwukan_3: 'G',
  kenong: 'n',
  kempul: 'p',
  kethuk: '=',
  kempyang: '-',
  andhegan: 'a',
  suwuk: 'f',
  wiwitan: 's',
  napas: ',',
};
