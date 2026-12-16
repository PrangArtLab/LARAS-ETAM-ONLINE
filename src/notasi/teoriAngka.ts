import {
  Cell,
  DynamicMarking,
  ExpressionMarking,
  Gatra,
  LayerNumber,
  Score,
  SistemNada,
  Token,
} from '../model/types';
import { createDefaultEngravingRules, genId } from '../model/migration';
import { createDefaultMidiConfig } from './midiInstruments';
import { DEFAULT_TIME_SIGNATURE, parseTimeSignatureString } from '../model/timeSignature';

/**
 * Mesin Teori & Aturan Notasi Angka (Sistem Galin-Paris-Chevé / Not Angka Indonesia).
 * Dipisahkan sepenuhnya dari UI/DOM agar mudah diuji dan digunakan ulang di validator, audio, dan ekspor.
 */

export type KeySignatureAccidentalType = 'natural' | 'kres' | 'mol';

export interface KeySignatureSpec {
  id: string;
  jumlah: number; // 0..7
  jenis: KeySignatureAccidentalType;
  labelSimbol: string; // mis. "0", "1♯", "2♭"
  doMayor: string; // mis. "C", "G", "F♯", "B♭"
  laMinor: string; // relatif minor, mis. "A", "E", "D♯", "G"
  nadaDasar: string; // mis. "C4", "G3", "F#4", "Bb3"
  semitoneFromC: number;
}

export const KEY_SIGNATURES: KeySignatureSpec[] = [
  { id: '0n', jumlah: 0, jenis: 'natural', labelSimbol: '0 (Natural)', doMayor: 'C', laMinor: 'A', nadaDasar: 'C4', semitoneFromC: 0 },
  { id: '1k', jumlah: 1, jenis: 'kres', labelSimbol: '1♯', doMayor: 'G', laMinor: 'E', nadaDasar: 'G3', semitoneFromC: 7 },
  { id: '2k', jumlah: 2, jenis: 'kres', labelSimbol: '2♯', doMayor: 'D', laMinor: 'B', nadaDasar: 'D4', semitoneFromC: 2 },
  { id: '3k', jumlah: 3, jenis: 'kres', labelSimbol: '3♯', doMayor: 'A', laMinor: 'F♯', nadaDasar: 'A3', semitoneFromC: 9 },
  { id: '4k', jumlah: 4, jenis: 'kres', labelSimbol: '4♯', doMayor: 'E', laMinor: 'C♯', nadaDasar: 'E4', semitoneFromC: 4 },
  { id: '5k', jumlah: 5, jenis: 'kres', labelSimbol: '5♯', doMayor: 'B', laMinor: 'G♯', nadaDasar: 'B3', semitoneFromC: 11 },
  { id: '6k', jumlah: 6, jenis: 'kres', labelSimbol: '6♯', doMayor: 'F♯', laMinor: 'D♯', nadaDasar: 'F#4', semitoneFromC: 6 },
  { id: '7k', jumlah: 7, jenis: 'kres', labelSimbol: '7♯', doMayor: 'C♯', laMinor: 'A♯', nadaDasar: 'C#4', semitoneFromC: 1 },
  { id: '1m', jumlah: 1, jenis: 'mol', labelSimbol: '1♭', doMayor: 'F', laMinor: 'D', nadaDasar: 'F4', semitoneFromC: 5 },
  { id: '2m', jumlah: 2, jenis: 'mol', labelSimbol: '2♭', doMayor: 'B♭', laMinor: 'G', nadaDasar: 'Bb3', semitoneFromC: 10 },
  { id: '3m', jumlah: 3, jenis: 'mol', labelSimbol: '3♭', doMayor: 'E♭', laMinor: 'C', nadaDasar: 'Eb4', semitoneFromC: 3 },
  { id: '4m', jumlah: 4, jenis: 'mol', labelSimbol: '4♭', doMayor: 'A♭', laMinor: 'F', nadaDasar: 'Ab3', semitoneFromC: 8 },
  { id: '5m', jumlah: 5, jenis: 'mol', labelSimbol: '5♭', doMayor: 'D♭', laMinor: 'B♭', nadaDasar: 'Db4', semitoneFromC: 1 },
  { id: '6m', jumlah: 6, jenis: 'mol', labelSimbol: '6♭', doMayor: 'G♭', laMinor: 'E♭', nadaDasar: 'Gb4', semitoneFromC: 6 },
  { id: '7m', jumlah: 7, jenis: 'mol', labelSimbol: '7♭', doMayor: 'C♭', laMinor: 'A♭', nadaDasar: 'Cb4', semitoneFromC: 11 },
];

export interface TempoTermSpec {
  istilah: string;
  minBpm: number;
  maxBpm: number;
  defaultBpm: number;
  rentangLabel: string;
  keterangan: string;
}

export const TEMPO_TERMS: TempoTermSpec[] = [
  { istilah: 'Larghissimo', minBpm: 10, maxBpm: 19, defaultBpm: 16, rentangLabel: '≤ 19 BPM', keterangan: 'Sangat amat lambat' },
  { istilah: 'Grave', minBpm: 20, maxBpm: 40, defaultBpm: 32, rentangLabel: '20–40 BPM', keterangan: 'Berat dan khidmat' },
  { istilah: 'Lento', minBpm: 40, maxBpm: 45, defaultBpm: 42, rentangLabel: '40–45 BPM', keterangan: 'Lambat tenang' },
  { istilah: 'Largo', minBpm: 45, maxBpm: 50, defaultBpm: 48, rentangLabel: '45–50 BPM', keterangan: 'Lebar dan lambat' },
  { istilah: 'Larghetto', minBpm: 50, maxBpm: 55, defaultBpm: 52, rentangLabel: '50–55 BPM', keterangan: 'Agak lebih cepat dari Largo' },
  { istilah: 'Adagio', minBpm: 55, maxBpm: 65, defaultBpm: 60, rentangLabel: '55–65 BPM', keterangan: 'Lambat penuh ekspresi' },
  { istilah: 'Adagietto', minBpm: 65, maxBpm: 69, defaultBpm: 67, rentangLabel: '65–69 BPM', keterangan: 'Sedikit lebih ringan dari Adagio' },
  { istilah: 'Andante', minBpm: 73, maxBpm: 77, defaultBpm: 75, rentangLabel: '73–77 BPM', keterangan: 'Langkah santai berjalan' },
  { istilah: 'Andantino', minBpm: 78, maxBpm: 83, defaultBpm: 80, rentangLabel: '78–83 BPM', keterangan: 'Sedikit lebih hidup dari Andante' },
  { istilah: 'Moderato', minBpm: 86, maxBpm: 97, defaultBpm: 92, rentangLabel: '86–97 BPM', keterangan: 'Kecepatan sedang' },
  { istilah: 'Allegretto', minBpm: 98, maxBpm: 109, defaultBpm: 104, rentangLabel: '98–109 BPM', keterangan: 'Agak cepat dan ringan' },
  { istilah: 'Allegro', minBpm: 109, maxBpm: 132, defaultBpm: 120, rentangLabel: '109–132 BPM', keterangan: 'Cepat, riang, dan bertenaga' },
  { istilah: 'Vivace', minBpm: 132, maxBpm: 140, defaultBpm: 136, rentangLabel: '132–140 BPM', keterangan: 'Lincah dan bersemangat' },
  { istilah: 'Presto', minBpm: 168, maxBpm: 177, defaultBpm: 172, rentangLabel: '168–177 BPM', keterangan: 'Sangat cepat' },
  { istilah: 'Prestissimo', minBpm: 178, maxBpm: 240, defaultBpm: 188, rentangLabel: '≥ 178 BPM', keterangan: 'Secepat mungkin' },
];

export type TanggaNadaAngka =
  | 'diatonik_mayor'
  | 'diatonik_minor'
  | 'pentatonik_mayor'
  | 'pentatonik_minor';

export const TANGGA_NADA_INFO: Record<
  TanggaNadaAngka,
  { label: string; langkah: string; derajatDiizinkan: Array<1 | 2 | 3 | 4 | 5 | 6 | 7> }
> = {
  diatonik_mayor: {
    label: 'Diatonik Mayor',
    langkah: '1 – 1 – ½ – 1 – 1 – 1 – ½',
    derajatDiizinkan: [1, 2, 3, 4, 5, 6, 7],
  },
  diatonik_minor: {
    label: 'Diatonik Minor Asli',
    langkah: '1 – ½ – 1 – 1 – ½ – 1 – 1',
    derajatDiizinkan: [1, 2, 3, 4, 5, 6, 7],
  },
  pentatonik_mayor: {
    label: 'Pentatonik Mayor',
    langkah: '1 – 1 – 1½ – 1 – 1½',
    derajatDiizinkan: [1, 2, 3, 5, 6],
  },
  pentatonik_minor: {
    label: 'Pentatonik Minor',
    langkah: '1½ – 1 – 1 – 1½ – 1',
    derajatDiizinkan: [1, 2, 3, 5, 6], // Pada kunci minor relatif 6 = La -> nada 6, 1, 2, 3, 5
  },
};

export const SOLMISASI_BY_DEGREE: Record<number, string> = {
  0: '—',
  1: 'Do',
  2: 'Re',
  3: 'Mi',
  4: 'Fa',
  5: 'Sol',
  6: 'La',
  7: 'Si',
};

const PITCH_LETTER_NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
const NATURAL_PC: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

export function normalizeNadaDasarName(nadaDasar: string): string {
  return nadaDasar
    .replace(/^\s*1\s*=\s*/i, '')
    .replace(/^\s*6\s*=\s*/i, '')
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
    .replace(/[0-9]+$/g, '')
    .trim() || 'C';
}

export function findKeySignatureByDo(nadaDasar: string): KeySignatureSpec {
  const clean = normalizeNadaDasarName(nadaDasar).toLowerCase();
  const matched = KEY_SIGNATURES.find(
    (k) => normalizeNadaDasarName(k.doMayor).toLowerCase() === clean
  );
  return matched ?? KEY_SIGNATURES[0];
}

export function findKeySignatureBySpec(
  jumlah: number,
  jenis: KeySignatureAccidentalType
): KeySignatureSpec {
  if (jenis === 'natural' || jumlah === 0) return KEY_SIGNATURES[0];
  return (
    KEY_SIGNATURES.find((k) => k.jumlah === jumlah && k.jenis === jenis) ?? KEY_SIGNATURES[0]
  );
}

export function findTempoTermByBpm(bpm: number): TempoTermSpec {
  const exact = TEMPO_TERMS.find((t) => bpm >= t.minBpm && bpm <= t.maxBpm);
  if (exact) return exact;
  let nearest = TEMPO_TERMS[11]; // Allegro fallback
  let minDiff = Infinity;
  for (const t of TEMPO_TERMS) {
    const mid = (t.minBpm + t.maxBpm) / 2;
    const diff = Math.abs(bpm - mid);
    if (diff < minDiff) {
      minDiff = diff;
      nearest = t;
    }
  }
  return nearest;
}

export function getTempoTermInfo(istilah: string | undefined): TempoTermSpec | undefined {
  if (!istilah) return undefined;
  return TEMPO_TERMS.find((t) => t.istilah.toLowerCase() === istilah.trim().toLowerCase());
}

export function formatTempoDisplay(bpm: number, istilah?: string): string {
  const term = getTempoTermInfo(istilah)?.istilah ?? findTempoTermByBpm(bpm).istilah;
  return `${term} (♩ = ${bpm})`;
}

export function formatKeySignatureLabel(score: Pick<Score, 'nadaDasar' | 'tandaKunci' | 'modeTonic'>): string {
  const spec = score.tandaKunci
    ? findKeySignatureBySpec(score.tandaKunci.jumlah, score.tandaKunci.jenis)
    : findKeySignatureByDo(score.nadaDasar || 'C');
  const doPart = `1 = ${spec.doMayor}`;
  if (score.modeTonic === 'minor') {
    return `${doPart} / 6 = ${spec.laMinor}`;
  }
  return doPart;
}

/**
 * Mengembalikan nama nada konvensional & pelafalan not angka Indonesia (-is untuk kres, -es/-as untuk mol).
 * Contoh: (1, 'C', 'naik') -> 'Cis'; (7, 'C', 'turun') -> 'Bes'; (1, 'G', null) -> 'G'.
 */
export function getScaledPitchName(
  derajat: 1 | 2 | 3 | 4 | 5 | 6 | 7,
  nadaDasar = 'C',
  aksidental?: 'naik' | 'turun' | 'pugar'
): string {
  const cleanDo = normalizeNadaDasarName(nadaDasar);
  const rootLetter = cleanDo[0]?.toUpperCase() || 'C';
  let rootAlter = 0;
  if (cleanDo.slice(1).includes('#')) rootAlter += 1;
  if (cleanDo.slice(1).includes('b')) rootAlter -= 1;

  const rootNaturalPc = NATURAL_PC[rootLetter] ?? 0;
  const rootPc = ((rootNaturalPc + rootAlter) % 12 + 12) % 12;

  const MAJOR_SEMITONES = [0, 2, 4, 5, 7, 9, 11];
  const rootIdx = PITCH_LETTER_NAMES.indexOf(rootLetter as (typeof PITCH_LETTER_NAMES)[number]);
  const targetLetter = PITCH_LETTER_NAMES[(rootIdx + (derajat - 1)) % 7];
  const targetNaturalPc = NATURAL_PC[targetLetter];

  const desiredScalePc = (rootPc + MAJOR_SEMITONES[derajat - 1]) % 12;
  let diff = ((desiredScalePc - targetNaturalPc) + 12) % 12;
  if (diff > 6) diff -= 12;

  if (aksidental === 'naik') diff += 1;
  if (aksidental === 'turun') diff -= 1;

  if (diff === 0) return targetLetter;
  if (diff > 0) {
    // Akhiran -is (C -> Cis)
    return `${targetLetter}is${diff > 1 ? 'is' : ''}`;
  }
  // Akhiran -es / -as (E -> Es, A -> As, B -> Bes)
  if (targetLetter === 'E' || targetLetter === 'A') {
    return `${targetLetter}s${diff < -1 ? 'es' : ''}`;
  }
  return `${targetLetter}es${diff < -1 ? 'es' : ''}`;
}

export function isPentatonikSistem(sistem: SistemNada | undefined): boolean {
  return sistem === 'pentatonik_mayor' || sistem === 'pentatonik_minor';
}

export function isDiatonikMinorSistem(sistem: SistemNada | undefined): boolean {
  return sistem === 'diatonis_minor';
}

export function getAllowedDegreesForSistem(sistem: SistemNada | undefined): Array<1 | 2 | 3 | 4 | 5 | 6 | 7> {
  if (sistem === 'pentatonik_mayor') return [1, 2, 3, 5, 6];
  if (sistem === 'pentatonik_minor') return [1, 2, 3, 5, 6];
  if (sistem === 'slendro') return [1, 2, 3, 5, 6];
  return [1, 2, 3, 4, 5, 6, 7];
}

/**
 * Menghitung berat ketukan suatu token not angka dengan memperhitungkan:
 * - Garis durasi (J = ½, K = ¼, L/U2 = ⅛)
 * - Tuplet (3 = ÷3, 6 = ÷6, 5 = ÷5)
 * - Titik pemanjang (titik: 1 -> ×1.5, titik: 2 -> ×1.75; serta '-' bertitik = 2 ketuk)
 */
export function calculateTokenBeats(token: Token | null | undefined): number {
  if (!token) return 0;
  if (token.tipe === 'penanda') return 0;
  if (token.isStandaloneDot) return 0;

  if (token.tipe === 'perpanjangan') {
    if (token.titik === 1) return 2;
    if (token.titik === 2) return 2.5;
    return 1;
  }

  const mods = token.mod ?? [];
  let base = 1;
  if (mods.includes('L') || mods.includes('U2')) base = 0.125;
  else if (mods.includes('K')) base = 0.25;
  else if (mods.includes('J')) base = 0.5;

  if (token.tuplet === 3) base = base / 3;
  else if (token.tuplet === 5) base = base / 5;
  else if (token.tuplet === 6) base = base / 6;

  if (token.titik === 1) base = base * 1.5;
  else if (token.titik === 2) base = base * 1.75;

  return Math.round(base * 10000) / 10000;
}

/**
 * Menyelesaikan pewarisan aksidental dalam satu birama berdasarkan derajat angka (1..7).
 * - '/' atau '#' -> 'naik' aktif hingga akhir birama atau dibatalkan 'n' ('pugar')
 * - '\' atau 'b' -> 'turun' aktif hingga akhir birama atau dibatalkan 'n' ('pugar')
 * - 'n' -> membatalkan aksidental derajat tsb menjadi normal pada birama tsb
 */
export function resolveBarAccidentals(
  cells: Cell[],
  layer: LayerNumber = 1
): Array<'naik' | 'turun' | undefined> {
  const activeByDegree = new Map<number, 'naik' | 'turun' | undefined>();
  return cells.map((cell) => {
    const tok = cell.lapisan?.[layer];
    if (!tok || tok.tipe !== 'nada' || !tok.derajat) return undefined;
    if (tok.kromatik === 'naik' || tok.kromatik === 'turun') {
      activeByDegree.set(tok.derajat, tok.kromatik);
      return tok.kromatik;
    }
    if (tok.kromatik === 'pugar') {
      activeByDegree.set(tok.derajat, undefined);
      return undefined;
    }
    return activeByDegree.get(tok.derajat);
  });
}

export function getDynamicGainMultiplier(dinamik?: DynamicMarking): number {
  switch (dinamik) {
    case 'ppp':
      return 0.22;
    case 'pp':
      return 0.42;
    case 'p':
      return 0.6;
    case 'mp':
      return 0.78;
    case 'mf':
      return 0.96;
    case 'f':
      return 1.18;
    case 'ff':
      return 1.38;
    case 'fff':
      return 1.54;
    case 'cresc':
      return 1.12;
    case 'decresc':
      return 0.72;
    default:
      return 1.0;
  }
}

/**
 * Skema JSON Netral Notasi Angka sesuai Bagian 3 Instruksi Spesifikasi.
 */
export interface NeutralNotAngkaNote {
  angka: number; // 0..7
  oktaf: number; // -2..2
  aksidental: '/' | '\\' | 'n' | null;
  durasi: number; // ketuk sebelum titik
  titik: 0 | 1 | 2;
  tuplet: 'triol' | 'sekstol' | 'kuintol' | null;
  legato: boolean;
  tie: boolean;
  lirik: string | null;
  dinamik?: DynamicMarking | null;
  ekspresi?: ExpressionMarking | null;
}

export interface NeutralNotAngkaBar {
  nomor: number;
  akor: string | null;
  istirahat_penuh?: boolean;
  garis_birama?: 'tunggal' | 'ganda' | 'ulang_buka' | 'ulang_tutup';
  nada: NeutralNotAngkaNote[];
}

export interface NeutralNotAngkaJson {
  judul: string;
  subjudul?: string;
  pengarang?: string;
  nada_dasar: string;
  mode_tonika?: 'mayor' | 'minor';
  tanda_kunci: { jumlah: number; jenis: KeySignatureAccidentalType };
  tanda_birama: { ketuk: number; nilai_ketuk: number };
  tempo: { istilah: string; bpm: number };
  tangga_nada: TanggaNadaAngka;
  birama: NeutralNotAngkaBar[];
}

export function isNeutralNotAngkaJson(obj: unknown): obj is NeutralNotAngkaJson {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  const rec = obj as Record<string, unknown>;
  return (
    Array.isArray(rec.birama) &&
    Boolean(rec.tanda_birama && typeof rec.tanda_birama === 'object') &&
    typeof rec.judul === 'string'
  );
}

export function scoreToNeutralAngkaJson(score: Score): NeutralNotAngkaJson {
  const keySpec = score.tandaKunci
    ? findKeySignatureBySpec(score.tandaKunci.jumlah, score.tandaKunci.jenis)
    : findKeySignatureByDo(score.nadaDasar || 'C4');
  const timeSpec = score.biramaSpec ?? parseTimeSignatureString(score.birama || '4/4');
  const tempoTerm = score.tempoIstilah || findTempoTermByBpm(score.tempo).istilah;

  let tanggaNada: TanggaNadaAngka = 'diatonik_mayor';
  if (score.sistemNada === 'diatonis_minor') tanggaNada = 'diatonik_minor';
  else if (score.sistemNada === 'pentatonik_mayor') tanggaNada = 'pentatonik_mayor';
  else if (score.sistemNada === 'pentatonik_minor') tanggaNada = 'pentatonik_minor';

  const firstInst = score.bagian[0]?.instrumen[0];
  const bars: NeutralNotAngkaBar[] = (firstInst?.gatra ?? []).map((gtr) => {
    const nada: NeutralNotAngkaNote[] = [];
    for (const cell of gtr.sel) {
      const tok = cell.lapisan?.[1];
      if (!tok) continue;
      if (tok.tipe === 'perpanjangan') {
        // Tambah durasi ke nada sebelumnya bila ada
        const prev = nada[nada.length - 1];
        if (prev) {
          prev.durasi += 1;
          if (tok.titik === 1) prev.durasi += 1;
          continue;
        }
      }
      const mods = tok.mod ?? [];
      let baseDur = 1;
      if (mods.includes('L') || mods.includes('U2')) baseDur = 0.125;
      else if (mods.includes('K')) baseDur = 0.25;
      else if (mods.includes('J')) baseDur = 0.5;

      const aksidental: '/' | '\\' | 'n' | null =
        tok.kromatik === 'naik'
          ? '/'
          : tok.kromatik === 'turun'
          ? '\\'
          : tok.kromatik === 'pugar'
          ? 'n'
          : null;

      nada.push({
        angka: tok.tipe === 'sela' ? 0 : tok.derajat ?? 0,
        oktaf: tok.oktaf ?? 0,
        aksidental,
        durasi: baseDur,
        titik: tok.titik ?? 0,
        tuplet:
          tok.tuplet === 3
            ? 'triol'
            : tok.tuplet === 6
            ? 'sekstol'
            : tok.tuplet === 5
            ? 'kuintol'
            : null,
        legato: Boolean(tok.legato),
        tie: Boolean(tok.tie),
        lirik: cell.lirik?.trim() ? cell.lirik.trim() : null,
        ...(tok.dinamik ? { dinamik: tok.dinamik } : {}),
        ...(tok.ekspresi ? { ekspresi: tok.ekspresi } : {}),
      });
    }

    const firstChord = gtr.sel.find((s) => s.simbolAkor?.trim())?.simbolAkor?.trim() ?? null;
    return {
      nomor: gtr.nomor,
      akor: firstChord,
      ...(gtr.istirahatPenuh ? { istirahat_penuh: true } : {}),
      ...(gtr.garisBirama ? { garis_birama: gtr.garisBirama } : {}),
      nada,
    };
  });

  return {
    judul: score.judul,
    ...(score.subjudul ? { subjudul: score.subjudul } : {}),
    ...(score.pengarang ? { pengarang: score.pengarang } : {}),
    nada_dasar: keySpec.doMayor,
    mode_tonika: score.modeTonic ?? 'mayor',
    tanda_kunci: { jumlah: keySpec.jumlah, jenis: keySpec.jenis },
    tanda_birama: { ketuk: timeSpec.pembilang, nilai_ketuk: timeSpec.penyebut },
    tempo: { istilah: tempoTerm, bpm: score.tempo },
    tangga_nada: tanggaNada,
    birama: bars,
  };
}

export function neutralAngkaJsonToScore(raw: NeutralNotAngkaJson): Score {
  const now = new Date().toISOString();
  const keySpec = raw.tanda_kunci
    ? findKeySignatureBySpec(raw.tanda_kunci.jumlah, raw.tanda_kunci.jenis)
    : findKeySignatureByDo(raw.nada_dasar || 'C');

  const ketuk = Math.max(1, Math.min(16, Number(raw.tanda_birama?.ketuk) || 4));
  const nilaiKetukRaw = Number(raw.tanda_birama?.nilai_ketuk) || 4;
  const penyebut = ([1, 2, 4, 8, 16].includes(nilaiKetukRaw) ? nilaiKetukRaw : 4) as
    | 1
    | 2
    | 4
    | 8
    | 16;

  const sistemNada: SistemNada =
    raw.tangga_nada === 'diatonik_minor'
      ? 'diatonis_minor'
      : raw.tangga_nada === 'pentatonik_mayor'
      ? 'pentatonik_mayor'
      : raw.tangga_nada === 'pentatonik_minor'
      ? 'pentatonik_minor'
      : 'diatonis_umum';

  const gatraList: Gatra[] = (raw.birama ?? []).map((bar, barIdx) => {
    const cells: Cell[] = [];
    (bar.nada ?? []).forEach((n, idx) => {
      const mods: string[] = [];
      if (n.durasi <= 0.126) mods.push('L');
      else if (n.durasi <= 0.26) mods.push('K');
      else if (n.durasi <= 0.51) mods.push('J');

      const kromatik: Token['kromatik'] =
        n.aksidental === '/'
          ? 'naik'
          : n.aksidental === '\\'
          ? 'turun'
          : n.aksidental === 'n'
          ? 'pugar'
          : undefined;

      const tuplet: Token['tuplet'] =
        n.tuplet === 'triol'
          ? 3
          : n.tuplet === 'sekstol'
          ? 6
          : n.tuplet === 'kuintol'
          ? 5
          : undefined;

      const isRest = Number(n.angka) === 0;
      const deg = Math.max(1, Math.min(7, Math.round(n.angka))) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
      const oct = Math.max(-2, Math.min(2, Math.round(n.oktaf ?? 0))) as -2 | -1 | 0 | 1 | 2;

      const tok: Token = isRest
        ? {
            tipe: 'sela',
            ...(mods.length ? { mod: mods } : {}),
            ...(n.titik ? { titik: n.titik } : {}),
            ...(tuplet ? { tuplet } : {}),
          }
        : {
            tipe: 'nada',
            derajat: deg,
            oktaf: oct,
            ...(kromatik ? { kromatik } : {}),
            ...(mods.length ? { mod: mods } : {}),
            ...(n.titik ? { titik: n.titik } : {}),
            ...(tuplet ? { tuplet } : {}),
            ...(n.legato ? { legato: true } : {}),
            ...(n.tie ? { tie: true } : {}),
            ...(n.dinamik ? { dinamik: n.dinamik } : {}),
            ...(n.ekspresi ? { ekspresi: n.ekspresi } : {}),
          };

      cells.push({
        id: genId('sel'),
        posisi: cells.length,
        lapisan: { 1: tok },
        ...(n.lirik ? { lirik: n.lirik } : {}),
        ...(idx === 0 && bar.akor ? { simbolAkor: bar.akor } : {}),
      });

      // Ekspansi perpanjangan '-' jika durasi bulat >= 2 (mis. 2, 3, 4 ketuk)
      if (n.durasi >= 2) {
        const extraBeats = Math.floor(n.durasi) - 1;
        for (let b = 0; b < extraBeats; b += 1) {
          cells.push({
            id: genId('sel'),
            posisi: cells.length,
            lapisan: { 1: { tipe: 'perpanjangan' } },
          });
        }
      }
    });

    while (cells.length === 0) {
      cells.push({ id: genId('sel'), posisi: 0, lapisan: { 1: { tipe: 'sela' } } });
    }

    return {
      id: genId('gatra'),
      nomor: typeof bar.nomor === 'number' ? bar.nomor : barIdx + 1,
      sel: cells,
      ...(bar.istirahat_penuh ? { istirahatPenuh: true } : {}),
      ...(bar.garis_birama ? { garisBirama: bar.garis_birama } : {}),
    };
  });

  const biramaStr = `${ketuk}/${penyebut}`;
  const timeSpec = parseTimeSignatureString(biramaStr);

  return {
    id: genId('score'),
    versi: 3,
    judul: raw.judul || 'Lagu Not Angka',
    ...(raw.subjudul ? { subjudul: raw.subjudul } : {}),
    ...(raw.pengarang ? { pengarang: raw.pengarang } : {}),
    notasi: 'angka',
    inputAktif: 'angka',
    laras: 'pelog',
    sistemNada,
    pathet: 'nem',
    irama: '',
    nadaDasar: keySpec.nadaDasar,
    tandaKunci: { jumlah: keySpec.jumlah, jenis: keySpec.jenis },
    modeTonic: raw.mode_tonika ?? 'mayor',
    tempo: typeof raw.tempo?.bpm === 'number' ? raw.tempo.bpm : 100,
    tempoIstilah: raw.tempo?.istilah || findTempoTermByBpm(raw.tempo?.bpm || 100).istilah,
    birama: biramaStr,
    biramaSpec: { ...DEFAULT_TIME_SIGNATURE, ...timeSpec },
    gatraPerBaris: 4,
    kertas: 'A4',
    orientasi: 'portrait',
    marginMm: 15,
    tampilkanHeaderCetak: true,
    tampilkanNomorHalaman: true,
    bentukGendhing: {
      nama: 'Not Angka',
      gatraPerKenong: 4,
      gatraPerKempul: 2,
      gatraPerKethuk: 1,
    },
    aturanUkiran: createDefaultEngravingRules(),
    bagian: [
      {
        id: genId('bagian'),
        label: 'Lagu',
        sistemNada,
        instrumen: [
          {
            id: genId('inst'),
            jenis: 'vokal',
            label: 'Melodi / Vokal',
            notasiTampil: 'angka',
            lapisanAktif: 1,
            midiConfig: createDefaultMidiConfig('vokal'),
            gatra: gatraList,
          },
        ],
      },
    ],
    dibuat: now,
    diperbarui: now,
  };
}

export interface EvaluatedBarResult {
  valid: boolean;
  totalKetuk: number;
  expectedKetuk: number;
  errors: string[];
  tokens: Token[];
  noteNames: string[];
}

/**
 * Mengevaluasi ekspresi teks satu birama Notasi Angka (sesuai Bagian 8 Kriteria Uji)
 * tanpa memerlukan DOM atau komponen UI.
 */
export function evaluateNotAngkaTextBar(
  input: string,
  options: {
    birama?: string;
    nadaDasar?: string;
    tanggaNada?: TanggaNadaAngka;
    lirikList?: string[];
  } = {}
): EvaluatedBarResult {
  const biramaStr = options.birama ?? '4/4';
  const nadaDasar = options.nadaDasar ?? 'C';
  const tanggaNada = options.tanggaNada ?? 'diatonik_mayor';
  const timeSpec = parseTimeSignatureString(biramaStr);
  const expectedKetuk = timeSpec.pembilang;

  const rawParts = input
    .replace(/\|/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const tokens: Token[] = [];
  const errors: string[] = [];

  if (input.includes(')0(')) {
    return {
      valid: true,
      totalKetuk: expectedKetuk,
      expectedKetuk,
      errors: [],
      tokens: [{ tipe: 'sela' }],
      noteNames: ['—'],
    };
  }

  for (let i = 0; i < rawParts.length; i += 1) {
    const part = rawParts[i];

    // Titik standalone di antara dua angka tidak diperbolehkan (aturan 4.9)
    if (part === '.' || part === '..') {
      const prevTok = tokens[tokens.length - 1];
      const nextRaw = rawParts[i + 1];
      if (prevTok?.tipe === 'perpanjangan') {
        // Pola "1 - ." -> titik memperpanjang durasi nada terikat (3 ketuk total)
        prevTok.titik = part === '..' ? 2 : 1;
        continue;
      }
      if (nextRaw && /^[0-7]/.test(nextRaw)) {
        errors.push('Titik pemanjang tidak boleh berdiri di antara dua angka tanpa menempel pada nada sebelumnya.');
        tokens.push({ tipe: 'sela', isStandaloneDot: true });
        continue;
      }
      errors.push('Titik pemanjang harus menempel langsung pada angka nada sebelumnya.');
      tokens.push({ tipe: 'sela', isStandaloneDot: true });
      continue;
    }

    if (part === '-') {
      tokens.push({ tipe: 'perpanjangan' });
      continue;
    }

    const match = part.match(/^([0-9])([/\\#bn]*)(_*)(\.{0,2})('*|,*)$/) ||
      part.match(/^([0-9])('*|,*)([/\\#bn]*)(_*)(\.{0,2})$/);

    if (!match) {
      errors.push(`Simbol "${part}" tidak dikenali.`);
      continue;
    }

    // Normalisasi grup baik pola standard maupun oktaf-sebelum-durasi
    const digit = Number(match[1]);
    if (digit < 0 || digit > 7) {
      errors.push(`Angka ${digit} di luar rentang 0–7.`);
      continue;
    }

    const rest = part.slice(1);
    const underlineCount = (rest.match(/_/g) ?? []).length;
    const dotCount = Math.min(2, (rest.match(/\./g) ?? []).length) as 0 | 1 | 2;
    const upOct = (rest.match(/'/g) ?? []).length;
    const downOct = (rest.match(/,/g) ?? []).length;
    const oktaf = Math.max(-2, Math.min(2, upOct - downOct)) as -2 | -1 | 0 | 1 | 2;

    let kromatik: Token['kromatik'];
    if (rest.includes('/') || rest.includes('#')) kromatik = 'naik';
    else if (rest.includes('\\') || rest.includes('b')) kromatik = 'turun';
    else if (rest.includes('n')) kromatik = 'pugar';

    const mods: string[] = [];
    if (underlineCount >= 3) mods.push('L');
    else if (underlineCount === 2) mods.push('K');
    else if (underlineCount === 1) mods.push('J');

    if (digit === 0) {
      tokens.push({
        tipe: 'sela',
        ...(mods.length ? { mod: mods } : {}),
        ...(dotCount ? { titik: dotCount } : {}),
      });
    } else {
      const deg = digit as 1 | 2 | 3 | 4 | 5 | 6 | 7;
      const allowed = TANGGA_NADA_INFO[tanggaNada].derajatDiizinkan;
      if (!allowed.includes(deg)) {
        errors.push(`${deg} bukan nada pentatonik ${normalizeNadaDasarName(nadaDasar)}`);
      }
      tokens.push({
        tipe: 'nada',
        derajat: deg,
        oktaf,
        ...(kromatik ? { kromatik } : {}),
        ...(mods.length ? { mod: mods } : {}),
        ...(dotCount ? { titik: dotCount } : {}),
      });
    }
  }

  let totalKetuk = 0;
  for (const tok of tokens) {
    totalKetuk += calculateTokenBeats(tok);
  }
  totalKetuk = Math.round(totalKetuk * 1000) / 1000;

  if (Math.abs(totalKetuk - expectedKetuk) > 0.01) {
    errors.push(`Birama 1 berisi ${totalKetuk} ketuk, seharusnya ${expectedKetuk} ketuk.`);
  }

  // Validasi lirik vs tanda diam & jumlah suku kata (§4.6 & §4.7)
  if (options.lirikList) {
    let lyricCount = 0;
    let noteCount = 0;
    tokens.forEach((tok, idx) => {
      const lirik = options.lirikList?.[idx]?.trim();
      if (tok.tipe === 'sela' && lirik) {
        errors.push('Tanda diam tidak boleh diberi lirik.');
      }
      if (tok.tipe === 'nada') noteCount += 1;
      if (lirik && lirik !== '_') lyricCount += 1;
    });
    if (lyricCount > 0 && lyricCount !== noteCount) {
      const hasMelisma = options.lirikList.some((l) => l.trim() === '_');
      if (!hasMelisma) {
        errors.push(`Jumlah suku kata (${lyricCount}) tidak sama dengan jumlah nada (${noteCount}).`);
      }
    }
  }

  const fakeCells: Cell[] = tokens.map((tok, i) => ({
    id: `ev_${i}`,
    posisi: i,
    lapisan: { 1: tok },
  }));
  const barAcc = resolveBarAccidentals(fakeCells, 1);
  const noteNames = tokens.map((tok, i) => {
    if (tok.tipe === 'sela') return '0';
    if (tok.tipe === 'perpanjangan') return '-';
    return getScaledPitchName(tok.derajat ?? 1, nadaDasar, barAcc[i]);
  });

  return {
    valid: errors.length === 0,
    totalKetuk,
    expectedKetuk,
    errors,
    tokens,
    noteNames,
  };
}

export interface KepatihanTempoTermSpec {
  istilah: string;
  bpm: number;
  keterangan: string;
}

export const KEPATIHAN_TEMPO_TERMS: KepatihanTempoTermSpec[] = [
  { istilah: 'Tamban', bpm: 52, keterangan: 'Sangat lambat / luruh' },
  { istilah: 'Anteng', bpm: 58, keterangan: 'Tenang dan khidmat' },
  { istilah: 'Ketawang', bpm: 62, keterangan: 'Sedang tenang (Ketawang)' },
  { istilah: 'Ladrang', bpm: 66, keterangan: 'Baku Ladrang' },
  { istilah: 'Sedeng', bpm: 74, keterangan: 'Kecepatan sedang' },
  { istilah: 'Kembang Tiba', bpm: 80, keterangan: 'Agak mengalir' },
  { istilah: 'Lancar', bpm: 92, keterangan: 'Mengalir mantap (Lancaran)' },
  { istilah: 'Srepegan', bpm: 116, keterangan: 'Sigap / dramatik' },
  { istilah: 'Seseg', bpm: 124, keterangan: 'Mempercepat / klimaks' },
  { istilah: 'Gobyog', bpm: 132, keterangan: 'Cepat dan meriah' },
];

export function getKepatihanTempoInfo(istilah?: string): KepatihanTempoTermSpec | undefined {
  if (!istilah) return undefined;
  return KEPATIHAN_TEMPO_TERMS.find((t) => t.istilah.toLowerCase() === istilah.toLowerCase());
}

export interface KepatihanKeyOption {
  id: string;
  label: string;
  nadaDasar: string;
}

export const KEPATIHAN_KEY_OPTIONS: KepatihanKeyOption[] = [
  { id: 'kep_tumbuk_nem', label: 'Tumbuk Nĕm (6)', nadaDasar: 'G3' },
  { id: 'kep_tumbuk_lima', label: 'Tumbuk Limå (5)', nadaDasar: 'F3' },
  { id: 'kep_tumbuk_barang', label: 'Tumbuk Barang (7)', nadaDasar: 'A3' },
  { id: 'kep_barang', label: 'Barang (7)', nadaDasar: 'A3' },
  { id: 'kep_bem', label: 'Bĕm / Pĕnĕngah (1)', nadaDasar: 'C4' },
  { id: 'kep_nem', label: 'Nĕm (6)', nadaDasar: 'G3' },
  { id: 'kep_sanga', label: 'Sångå (5)', nadaDasar: 'F3' },
  { id: 'kep_manyura', label: 'Manyurå (6)', nadaDasar: 'A3' },
  { id: 'kep_lima', label: 'Limå (5)', nadaDasar: 'F3' },
];

export const PATHET_LABELS_ID: Record<string, string> = {
  lima: 'Limå',
  nem: 'Nĕm',
  barang: 'Barang',
  manyura: 'Manyurå',
  sanga: 'Sångå',
  bem: 'Bĕm',
};

export function getValidPathetsForLarasList(
  larasList: Array<'pelog' | 'slendro'>
): Array<{ id: 'lima' | 'nem' | 'barang' | 'manyura' | 'sanga'; label: string }> {
  const valid = new Set<'lima' | 'nem' | 'barang' | 'manyura' | 'sanga'>();
  const effective = larasList.length > 0 ? larasList : (['pelog', 'slendro'] as const);
  for (const l of effective) {
    if (l === 'pelog') {
      valid.add('lima');
      valid.add('nem');
      valid.add('barang');
    } else if (l === 'slendro') {
      valid.add('manyura');
      valid.add('sanga');
      valid.add('nem');
    }
  }
  const order: Array<'lima' | 'nem' | 'barang' | 'sanga' | 'manyura'> = [
    'lima',
    'nem',
    'barang',
    'sanga',
    'manyura',
  ];
  return order
    .filter((id) => valid.has(id))
    .map((id) => ({ id, label: PATHET_LABELS_ID[id] ?? id }));
}

export function dedupeScoresById(scores: Score[]): Score[] {
  const seen = new Set<string>();
  const out: Score[] = [];
  for (const s of scores) {
    if (!s?.id || seen.has(s.id)) continue;
    seen.add(s.id);
    out.push(s);
  }
  return out;
}

