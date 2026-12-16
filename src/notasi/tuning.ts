import type { Laras, Pathet, SistemNada, TuningMap } from '../model/types';

export type LarasMode = 'slendro' | 'pelog' | 'barat';

export interface LarasPitchSpec {
  notasi: string;
  namaNada: string;
  frekuensiHz: number;
  pendekatanBarat: string;
  deviasiCents: number;
}

export const DIATONIS_CENTS: Record<1 | 2 | 3 | 4 | 5 | 6 | 7, number> = {
  1: 0,
  2: 200,
  3: 400,
  4: 500,
  5: 700,
  6: 900,
  7: 1100,
};

export const DEFAULT_TUNING: TuningMap = {
  // Referensi cent selaras interval Gamelan Tumbuk Nem
  slendro: {
    1: 0,
    2: 235,
    3: 472,
    5: 710,
    6: 946,
  },
  pelog: {
    1: 0,
    2: 130,
    3: 282,
    4: 561,
    5: 698,
    6: 858,
    7: 1032,
  },
  kustom: { ...DIATONIS_CENTS },
};

const SEMITONE_BASE: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

export function parseNadaDasarToHz(nadaDasar = 'C4'): number {
  const clean = (nadaDasar || 'C4').trim();
  const match = clean.match(/^([A-Ga-g])([#b♯♭]?)(-?\d+)?$/);
  if (!match) {
    return 261.6255653; // C4
  }
  const letter = match[1].toUpperCase();
  const acc = match[2] ?? '';
  const oct = match[3] !== undefined ? Number(match[3]) : 4;
  let semi = SEMITONE_BASE[letter] ?? 0;
  if (acc === '#' || acc === '♯') semi += 1;
  else if (acc === 'b' || acc === '♭') semi -= 1;
  const midi = (oct + 1) * 12 + semi;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export interface NoteFrequencyOptions {
  sistemNada?: SistemNada;
  kromatik?: 'naik' | 'turun' | 'pugar';
  extraCents?: number;
  octaveTranspose?: number;
}

export function getNoteFrequency(
  derajat: 1 | 2 | 3 | 4 | 5 | 6 | 7,
  oktaf = 0,
  laras: Laras = 'pelog',
  _pathet: Pathet = 'nem',
  nadaDasar = 'C4',
  tuning: TuningMap = DEFAULT_TUNING,
  options: NoteFrequencyOptions = {}
): number {
  const baseHz = parseNadaDasarToHz(nadaDasar);
  const sistem = options.sistemNada;

  let cents = 0;
  if (sistem === 'diatonis_umum') {
    cents = DIATONIS_CENTS[derajat] ?? 0;
  } else if (sistem === 'kustom') {
    cents = tuning.kustom?.[derajat] ?? DIATONIS_CENTS[derajat] ?? 0;
  } else if (sistem === 'slendro' || (!sistem && laras === 'slendro')) {
    const slendroDeg: 1 | 2 | 3 | 5 | 6 =
      derajat === 4 ? 3 : derajat === 7 ? 6 : derajat;
    cents = tuning.slendro[slendroDeg] ?? DEFAULT_TUNING.slendro[slendroDeg];
  } else {
    cents = tuning.pelog[derajat] ?? DEFAULT_TUNING.pelog[derajat];
  }

  const chromaticCents =
    options.kromatik === 'naik' ? 100 : options.kromatik === 'turun' ? -100 : 0;
  const effectiveOctave = oktaf + (options.octaveTranspose ?? 0);
  const totalCents =
    cents + effectiveOctave * 1200 + chromaticCents + (options.extraCents ?? 0);

  return Math.max(20, baseHz * Math.pow(2, totalCents / 1200));
}

/**
 * Referensi Frekuensi Gamelan Jawa (Acuan Tumbuk Nem / Oktaf Tengah)
 */
export const TUMBUK_NEM_SLENDRO: LarasPitchSpec[] = [
  { notasi: '1', namaNada: 'Panunggul (Ji)', frekuensiHz: 268, pendekatanBarat: 'C4', deviasiCents: 42 },
  { notasi: '2', namaNada: 'Gulu (Ro)', frekuensiHz: 307, pendekatanBarat: 'D4', deviasiCents: 77 },
  { notasi: '3', namaNada: 'Dhadha (Lu)', frekuensiHz: 352, pendekatanBarat: 'F4', deviasiCents: 14 },
  { notasi: '5', namaNada: 'Lima (Ma)', frekuensiHz: 404, pendekatanBarat: 'G4', deviasiCents: 52 },
  { notasi: '6', namaNada: 'Nem (Tumbuk)', frekuensiHz: 463, pendekatanBarat: 'Bb4', deviasiCents: -12 },
  { notasi: "1'", namaNada: 'Panunggul Tinggi', frekuensiHz: 536, pendekatanBarat: 'C5', deviasiCents: 42 },
];

export const TUMBUK_NEM_PELOG: LarasPitchSpec[] = [
  { notasi: '1', namaNada: 'Bem / Panunggul (Ji)', frekuensiHz: 282, pendekatanBarat: 'Db4', deviasiCents: 30 },
  { notasi: '2', namaNada: 'Gulu (Ro)', frekuensiHz: 304, pendekatanBarat: 'D4', deviasiCents: 60 },
  { notasi: '3', namaNada: 'Dhadha (Lu)', frekuensiHz: 332, pendekatanBarat: 'E4', deviasiCents: 13 },
  { notasi: '4', namaNada: 'Pelog (Pat)', frekuensiHz: 390, pendekatanBarat: 'G4', deviasiCents: -9 },
  { notasi: '5', namaNada: 'Lima (Ma)', frekuensiHz: 422, pendekatanBarat: 'Ab4', deviasiCents: 28 },
  { notasi: '6', namaNada: 'Nem (Tumbuk)', frekuensiHz: 463, pendekatanBarat: 'Bb4', deviasiCents: -12 },
  { notasi: '7', namaNada: 'Barang (Pi)', frekuensiHz: 512, pendekatanBarat: 'B4', deviasiCents: 62 },
  { notasi: "1'", namaNada: 'Bem Tinggi', frekuensiHz: 564, pendekatanBarat: 'Db5', deviasiCents: 30 },
];

export const PELOG_262_HZ: LarasPitchSpec[] = [
  { notasi: '1', namaNada: 'Penunggul / Bem', frekuensiHz: 262, pendekatanBarat: 'C4', deviasiCents: 0 },
  { notasi: '2', namaNada: 'Gulu', frekuensiHz: 282, pendekatanBarat: 'C#4', deviasiCents: 128 },
  { notasi: '3', namaNada: 'Dhadha', frekuensiHz: 303, pendekatanBarat: 'D#4', deviasiCents: 252 },
  { notasi: '4', namaNada: 'Pelog', frekuensiHz: 362, pendekatanBarat: 'F#4', deviasiCents: 561 },
  { notasi: '5', namaNada: 'Lima', frekuensiHz: 384, pendekatanBarat: 'G4', deviasiCents: 662 },
  { notasi: '6', namaNada: 'Nem', frekuensiHz: 409, pendekatanBarat: 'G#4', deviasiCents: 768 },
  { notasi: '7', namaNada: 'Barang', frekuensiHz: 451, pendekatanBarat: 'A#4', deviasiCents: 938 },
];

export function terapkanOktafGamelan(frekuensiDasarHz: number, selisihOktaf: number): number {
  if (selisihOktaf === 0) return frekuensiDasarHz;
  // Turun 1 oktaf (Demung/Slenthem): dibagi 2; Naik 1 oktaf (Peking): dikali 2
  return frekuensiDasarHz * Math.pow(2, selisihOktaf);
}

export function terapkanToleransiEmbat(
  frekuensiHz: number,
  embatHz = 0,
  batasToleransiHz = 30
): number {
  const clampedBatas = Math.min(30, Math.max(10, Math.abs(batasToleransiHz)));
  const offset = Math.max(-clampedBatas, Math.min(clampedBatas, embatHz));
  return Math.max(20, frekuensiHz + offset);
}

export function dapatkanFrekuensiTumbukNem(
  laras: LarasMode,
  notasi: string,
  selisihOktaf = 0,
  embatHz = 0
): number | null {
  if (laras === 'slendro') {
    const item = TUMBUK_NEM_SLENDRO.find((n) => n.notasi === notasi);
    if (!item) return null;
    return terapkanToleransiEmbat(
      terapkanOktafGamelan(item.frekuensiHz, selisihOktaf),
      embatHz,
      30
    );
  }

  if (laras === 'pelog') {
    const item = TUMBUK_NEM_PELOG.find((n) => n.notasi === notasi);
    if (!item) return null;
    return terapkanToleransiEmbat(
      terapkanOktafGamelan(item.frekuensiHz, selisihOktaf),
      embatHz,
      30
    );
  }

  return null;
}
