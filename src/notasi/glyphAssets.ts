/**
 * Aset SVG glyph resmi Kridhamardawa (hasil ekspor dari TTF resmi dengan
 * scripts/export_glyph_svg.py). Berkas SVG dimuat sebagai string dan disematkan
 * langsung ke dalam bundel aplikasi.
 *
 * Alasan: simbol tidak lagi bergantung pada URL absolut atau relatif. Dengan
 * begitu simbol tetap tampil di sub-path GitHub Pages (/nama-repo/), di PWA
 * luring, maupun di berkas HTML tunggal (file://).
 */
const regularModules = import.meta.glob<string>('./glyphs/regular/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const boldModules = import.meta.glob<string>('./glyphs/bold/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function indexByCodepoint(modules: Record<string, string>): Map<string, string> {
  const index = new Map<string, string>();
  for (const [modulePath, svg] of Object.entries(modules)) {
    const match = /U\+([0-9A-Fa-f]{4})\.svg$/.exec(modulePath);
    if (match) index.set(match[1].toUpperCase(), svg);
  }
  return index;
}

const REGULAR_GLYPHS = indexByCodepoint(regularModules);
const BOLD_GLYPHS = indexByCodepoint(boldModules);

/** Mengembalikan markup SVG untuk satu karakter Kridhamardawa, atau null bila tidak ada. */
export function getKridhamardawaGlyphSvg(
  char: string,
  weight: 'regular' | 'bold' = 'regular'
): string | null {
  const codePoint = char.codePointAt(0);
  if (codePoint === undefined) return null;
  const hex = codePoint.toString(16).toUpperCase().padStart(4, '0');
  const index = weight === 'bold' ? BOLD_GLYPHS : REGULAR_GLYPHS;
  return index.get(hex) ?? null;
}
