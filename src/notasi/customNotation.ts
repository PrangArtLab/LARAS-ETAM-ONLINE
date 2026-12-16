import {
  CustomAnchorRole,
  CustomGlyphDef,
  CustomNotationPack,
  Score,
} from '../model/types';
import { triggerBlobDownload } from '../export/downloadHelper';

const CUSTOM_PACKS_STORAGE_KEY = 'tamu:laras_etam_npack_v1';

export const CUSTOM_ANCHOR_LABELS: Record<CustomAnchorRole, string> = {
  notehead: 'Kepala Nada (Notehead)',
  top_left: 'Atas Kiri',
  top_center: 'Atas Tengah',
  top_right: 'Atas Kanan',
  bottom_left: 'Bawah Kiri',
  bottom_center: 'Bawah Tengah',
  bottom_right: 'Bawah Kanan',
  overlay: 'Tumpang Tindih (Overlay)',
  extender: 'Garis Sambung (Extender)',
};

export const SVG_SHAPE_TEMPLATES: Array<{
  id: string;
  label: string;
  path: string;
  filled: boolean;
}> = [
  {
    id: 'diamond',
    label: 'Belah Ketupat (Harmonik)',
    path: 'M 500 140 L 820 500 L 500 860 L 180 500 Z',
    filled: false,
  },
  {
    id: 'mordent',
    label: 'Gelombang Gregel / Trill',
    path: 'M 140 540 C 240 340, 340 740, 440 500 C 540 260, 640 700, 760 440 L 860 500',
    filled: false,
  },
  {
    id: 'accent',
    label: 'Aksen Tajam (Marcato)',
    path: 'M 220 260 L 780 500 L 220 740',
    filled: false,
  },
  {
    id: 'circle_dot',
    label: 'Lingkar Gong / Pencon',
    path: 'M 500 160 A 340 340 0 1 0 500 840 A 340 340 0 1 0 500 160 Z M 500 410 A 90 90 0 1 1 500 590 A 90 90 0 1 1 500 410 Z',
    filled: false,
  },
  {
    id: 'kutai_pluck',
    label: 'Petikan Gaus / Sampeq (V)',
    path: 'M 220 280 L 500 760 L 780 280 M 500 180 L 500 440',
    filled: false,
  },
];

export const BUILTIN_CUSTOM_PACKS: CustomNotationPack[] = [
  {
    id: 'pack_nusantara_ekspresi',
    nama: 'Ornamen Nusantara & Studio',
    pembuat: 'Laras Etam Studio',
    tradisi: 'Nusantara / Umum',
    versi: '1.0.0',
    deskripsi: 'Simbol vektor bawaan untuk gregel halus, petikan Gambus/Sampeq, dan aksen gong.',
    diperbarui: '2026-12-08T00:00:00.000Z',
    glyphs: [
      {
        id: 'glyph_gregel_ombak',
        nama: 'Gregel Ombak Halus',
        kode: 'GRG',
        anchor: 'top_center',
        svgPath: 'M 140 540 C 240 340, 340 740, 440 500 C 540 260, 640 700, 760 440 L 860 500',
        strokeWidth: 72,
        filled: false,
        shortcutKey: 'F1',
        audioAction: {
          type: 'gregel',
          gregelDepthCents: 28,
          gregelRateHz: 6.5,
        },
      },
      {
        id: 'glyph_miring_pelog',
        nama: 'Tarik Mikrotonal (+25 sen)',
        kode: 'MI+',
        anchor: 'top_right',
        svgPath: 'M 260 720 L 760 240 M 520 240 L 760 240 L 760 480',
        strokeWidth: 70,
        filled: false,
        shortcutKey: 'F2',
        audioAction: {
          type: 'cent_shift',
          centShift: 25,
        },
      },
      {
        id: 'glyph_petik_gaus',
        nama: 'Petikan Gambus / Sampeq',
        kode: 'PTK',
        anchor: 'bottom_center',
        svgPath: 'M 220 280 L 500 760 L 780 280',
        strokeWidth: 72,
        filled: false,
        shortcutKey: 'F3',
        audioAction: {
          type: 'none',
        },
      },
    ],
  },
];

export function loadCustomNotationPacks(): CustomNotationPack[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY);
    if (!raw) return BUILTIN_CUSTOM_PACKS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return BUILTIN_CUSTOM_PACKS;
    }
    return parsed as CustomNotationPack[];
  } catch {
    return BUILTIN_CUSTOM_PACKS;
  }
}

export function saveCustomNotationPacks(packs: CustomNotationPack[]): void {
  try {
    window.localStorage.setItem(CUSTOM_PACKS_STORAGE_KEY, JSON.stringify(packs));
  } catch {
    // Abaikan kuota storage
  }
}

export function resolveCustomGlyph(
  ref: { packId: string; glyphId: string } | undefined,
  packs: CustomNotationPack[],
  score?: Score
): CustomGlyphDef | null {
  if (!ref) return null;
  const embedded = score?.embeddedCustomPacks ?? [];
  const allPacks = [...embedded, ...packs];
  for (const p of allPacks) {
    if (p.id === ref.packId) {
      const found = p.glyphs.find((g) => g.id === ref.glyphId);
      if (found) return found;
    }
  }
  for (const p of allPacks) {
    const fallback = p.glyphs.find((g) => g.id === ref.glyphId);
    if (fallback) return fallback;
  }
  return null;
}

export function exportNpackJson(pack: CustomNotationPack): void {
  const payload = JSON.stringify(pack, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const slug = (pack.nama || 'custom-pack').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  triggerBlobDownload(blob, `${slug}.npack.json`);
}

export function parseNpackJson(raw: string): CustomNotationPack {
  const parsed = JSON.parse(raw) as Partial<CustomNotationPack>;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.glyphs)) {
    throw new Error('Format berkas .npack tidak valid (properti glyphs tidak ditemukan).');
  }
  return {
    id: parsed.id && typeof parsed.id === 'string' ? parsed.id : `pack_${Date.now().toString(36)}`,
    nama: parsed.nama && typeof parsed.nama === 'string' ? parsed.nama : 'Paket Simbol Kustom',
    pembuat: typeof parsed.pembuat === 'string' ? parsed.pembuat : 'Pengguna',
    tradisi: typeof parsed.tradisi === 'string' ? parsed.tradisi : 'Kustom',
    versi: typeof parsed.versi === 'string' ? parsed.versi : '1.0.0',
    deskripsi: typeof parsed.deskripsi === 'string' ? parsed.deskripsi : '',
    glyphs: parsed.glyphs,
    diperbarui: new Date().toISOString(),
  };
}
