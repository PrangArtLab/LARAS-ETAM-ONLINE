import { Gatra, Score, ScoreSection, TimeSignatureSpec } from './types';

export const DEFAULT_TIME_SIGNATURE: TimeSignatureSpec = {
  mode: 'terukur',
  pembilang: 4,
  penyebut: 4,
  pengelompokanKetuk: [1, 1, 1, 1],
  tampilkanSimbol: 'angka',
};

export function getDefaultBeatGrouping(
  pembilang: number,
  penyebut: 1 | 2 | 4 | 8 | 16
): number[] {
  const num = Math.max(1, Math.min(32, Math.round(pembilang)));
  if (penyebut === 8) {
    if (num === 6) return [3, 3];
    if (num === 9) return [3, 3, 3];
    if (num === 12) return [3, 3, 3, 3];
    if (num === 7) return [3, 2, 2];
    if (num === 5) return [3, 2];
    if (num === 8) return [3, 3, 2];
  }
  if (num === 5 && penyebut === 4) return [3, 2];
  if (num === 7 && penyebut === 4) return [3, 2, 2];
  return Array.from({ length: num }, () => 1);
}

export function parseTimeSignatureString(raw?: string): TimeSignatureSpec {
  if (!raw || typeof raw !== 'string') {
    return { ...DEFAULT_TIME_SIGNATURE };
  }
  const trimmed = raw.trim().toLowerCase();
  if (trimmed === 'bebas' || trimmed === 'rubato' || trimmed === 'free') {
    return {
      mode: 'bebas',
      pembilang: 4,
      penyebut: 4,
      pengelompokanKetuk: [],
      tampilkanSimbol: 'tersembunyi',
    };
  }
  if (trimmed === 'c') {
    return {
      mode: 'terukur',
      pembilang: 4,
      penyebut: 4,
      pengelompokanKetuk: [1, 1, 1, 1],
      tampilkanSimbol: 'common_C',
    };
  }
  if (trimmed === 'c/' || trimmed === 'cut') {
    return {
      mode: 'terukur',
      pembilang: 2,
      penyebut: 2,
      pengelompokanKetuk: [1, 1],
      tampilkanSimbol: 'cut_C',
    };
  }

  const m = trimmed.match(/^(\d{1,2})\s*\/\s*(1|2|4|8|16)$/);
  if (!m) {
    return { ...DEFAULT_TIME_SIGNATURE };
  }
  const pembilang = Math.max(1, Math.min(32, Number(m[1]) || 4));
  const penyebut = Number(m[2]) as 1 | 2 | 4 | 8 | 16;
  const grouping = getDefaultBeatGrouping(pembilang, penyebut);
  const mode =
    pembilang === 5 || pembilang === 7 || (penyebut === 8 && pembilang !== 6 && pembilang !== 9 && pembilang !== 12)
      ? 'kombinasi'
      : 'terukur';

  return {
    mode,
    pembilang,
    penyebut,
    pengelompokanKetuk: grouping,
    tampilkanSimbol: 'angka',
  };
}

export function formatTimeSignatureLabel(spec?: TimeSignatureSpec): string {
  if (!spec) return '4/4';
  if (spec.mode === 'bebas') return 'Bebas';
  if (spec.tampilkanSimbol === 'common_C') return 'C (4/4)';
  if (spec.tampilkanSimbol === 'cut_C') return '₵ (2/2)';
  return `${spec.pembilang}/${spec.penyebut}`;
}

export function resolveEffectiveTimeSignature(
  score: Score,
  section?: ScoreSection,
  gatra?: Gatra
): TimeSignatureSpec {
  if (gatra?.biramaOverride) return gatra.biramaOverride;
  if (section?.biramaOverride) return section.biramaOverride;
  if (score.biramaSpec) return score.biramaSpec;
  return parseTimeSignatureString(score.birama);
}

/**
 * Jumlah sel utama per gatra/birama berdasarkan TimeSignatureSpec.
 * Tetap 4 sel untuk 4/4 & mode bebas awal agar kompatibel penuh dengan Kepatihan.
 */
export function getCellCountForTimeSignature(spec: TimeSignatureSpec): number {
  if (spec.mode === 'bebas') return 4;
  return Math.max(1, Math.min(16, spec.pembilang));
}

/**
 * Total bobot ketukan yang diharapkan pada 1 birama/gatra.
 * Untuk penyebut 4, 1 sel bernilai 1 ketuk; untuk penyebut 8, setiap sub-ketuk bisa
 * diisi 1 sel bernilai 1 (selCount = pembilang) atau ½ ketuk.
 */
export function getExpectedCellCount(spec: TimeSignatureSpec): number {
  if (spec.mode === 'bebas') return 0; // 0 = bebas jumlah ketukan
  return getCellCountForTimeSignature(spec);
}

export type MetronomeAccentLevel = 'strong' | 'medium' | 'soft';

export function getMetronomeAccentPattern(spec: TimeSignatureSpec): MetronomeAccentLevel[] {
  const total = getCellCountForTimeSignature(spec);
  if (spec.mode === 'bebas') {
    return Array.from({ length: total }, () => 'soft');
  }
  const groups =
    spec.pengelompokanKetuk && spec.pengelompokanKetuk.length > 0
      ? spec.pengelompokanKetuk
      : getDefaultBeatGrouping(spec.pembilang, spec.penyebut);

  const out: MetronomeAccentLevel[] = [];
  let cursor = 0;
  groups.forEach((groupLen, gi) => {
    const safeLen = Math.max(1, Math.round(groupLen));
    for (let k = 0; k < safeLen && cursor < total; k += 1) {
      if (gi === 0 && k === 0) out.push('strong');
      else if (k === 0) out.push('medium');
      else out.push('soft');
      cursor += 1;
    }
  });

  while (out.length < total) {
    out.push(out.length === 0 ? 'strong' : 'soft');
  }
  return out;
}

/**
 * Hitung indeks sel awal & akhir setiap kelompok ketukan untuk auto-beaming not angka.
 */
export function getBeatGroupRanges(
  spec: TimeSignatureSpec,
  cellCount: number
): Array<{ start: number; end: number }> {
  if (spec.mode === 'bebas') {
    return [{ start: 0, end: Math.max(0, cellCount - 1) }];
  }
  const groups =
    spec.pengelompokanKetuk && spec.pengelompokanKetuk.length > 0
      ? spec.pengelompokanKetuk
      : getDefaultBeatGrouping(spec.pembilang, spec.penyebut);

  const ranges: Array<{ start: number; end: number }> = [];
  let cursor = 0;
  for (const g of groups) {
    if (cursor >= cellCount) break;
    const len = Math.max(1, Math.round(g));
    const end = Math.min(cellCount - 1, cursor + len - 1);
    ranges.push({ start: cursor, end });
    cursor = end + 1;
  }
  while (cursor < cellCount) {
    ranges.push({ start: cursor, end: cursor });
    cursor += 1;
  }
  return ranges;
}
