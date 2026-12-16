"""
Ekspor SEMUA glyph Kridhamardawa dari TTF resmi menjadi SVG.
Pemakaian:
  pip install fonttools --break-system-packages
  python scripts/export_glyph_svg.py public/fonts/kridhamardawa-regular.ttf public/fonts/kridhamardawa-bold.ttf src/notasi/glyphs
Hasil: src/notasi/glyphs/regular/U+0071.svg dan src/notasi/glyphs/bold/U+0071.svg (diimpor langsung ke bundel).
"""
import os, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

# Semua karakter yang dipakai aplikasi (ASCII 0x21-0x7E)
CHARS = [chr(c) for c in range(0x21, 0x7F)]

def export(ttf_path, out_dir):
    from fontTools.pens.boundsPen import BoundsPen
    font = TTFont(ttf_path)
    gs = font.getGlyphSet()
    cmap = font.getBestCmap()
    os.makedirs(out_dir, exist_ok=True)
    ok, missing = 0, []
    for ch in CHARS:
        gname = cmap.get(ord(ch))
        if gname is None or gname not in gs:
            missing.append(ch)
            continue
        # Bounding box glyph (bukan lebar advance: kenong, kempul, dll. punya advance 0)
        bp = BoundsPen(gs)
        gs[gname].draw(bp)
        if bp.bounds is None:
            missing.append(ch)  # glyph kosong (mis. spasi)
            continue
        x0, y0, x1, y1 = bp.bounds
        pad = 20
        # Balik sumbu Y: SVG y ke bawah, font y ke atas
        pen = SVGPathPen(gs)
        gs[gname].draw(TransformPen(pen, (1, 0, 0, -1, 0, 0)))
        vb_x, vb_y = x0 - pad, -y1 - pad
        vb_w, vb_h = (x1 - x0) + 2 * pad, (y1 - y0) + 2 * pad
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb_x} {vb_y} {vb_w} {vb_h}">'
               f'<path fill="currentColor" d="{pen.getCommands()}"/></svg>')
        with open(os.path.join(out_dir, f"U+{ord(ch):04X}.svg"), "w", encoding="utf-8") as f:
            f.write(svg)
        ok += 1
    print(f"{ttf_path}: {ok} glyph diekspor, tanpa glyph: {''.join(missing) or '-'}")

if __name__ == "__main__":
    reg, bold, base = sys.argv[1], sys.argv[2], sys.argv[3]
    export(reg, os.path.join(base, "regular"))
    export(bold, os.path.join(base, "bold"))
