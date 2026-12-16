import type { PlaybackEvent } from '../playback/scheduler';

export interface KridhamardawaNoteMapping {
  symbol: string;
  label: string;
  kind: 'kendang' | 'colotomic' | 'octave' | 'articulation' | 'marker';
  /** Kode pukulan kendang jika kind === 'kendang' (sesuai audioEngine.ts) */
  kendhangKode?: string;
  /** Nama berkas sampel audio asli (.wav) */
  audioFile?: string;
  /** Kode pukulan fallback jika sampel utama belum tersedia */
  fallbackKendhangKode?: string;
  /** Offset oktaf relatif (-1 rendah, 0 tengah, +1 tinggi) */
  octaveOffset?: number;
  /** Flag kolotomik */
  colotomic?: 'gong' | 'kenong' | 'kempul' | 'kethuk';
  /** Penanda musikal */
  marker?: 'suwuk' | 'andhegan' | 'lambat' | 'cepat' | 'gregel';
}

/**
 * Daftar 16 sampel audio kendang utama (.wav) yang telah dipetakan ke kode kendhangKode.
 */
export const KENDHANG_AUDIO_SAMPLES: Record<string, string> = {
  teg: 'Kendang - 0003 - Audio - Teg.wav',
  tong: 'Kendang - 0005 - Audio - Tong.wav',
  tak: 'Kendang - 0007 - Audio - Tak.wav',
  thung: 'Kendang - 0009 - Audio - Thung.wav',
  lung: 'Kendang - 0011 - Audio - Lung.wav',
  ket: 'Kendang - 0013 - Audio - Ket.wav',
  dhen: 'Kendang - 0015 - Audio - Dhen.wav',
  dhet: 'Kendang - 0017 - Audio - Dhet.wav',
  hen: 'Kendang - 0019 - Audio - Hen.wav',
  hut: 'Kendang - 0021 - Audio - Hut.wav',
  kret: 'Kendang - 0023 - Audio - Kret.wav',
  tlong: 'Kendang - 0025 - Audio - Tlong.wav',
  tlung: 'Kendang - 0027 - Audio - Tlung.wav',
  dlang: 'Kendang - 0029 - Audio - Dlang.wav',
  dlong: 'Kendang - 0031 - Audio - Dlong.wav',
  dhah: 'Kendang - 0033 - Audio - Dhah.wav',
};

/**
 * Pemetaan fallback untuk 12 simbol kendang tambahan pada Petunjuk Teknis Kridhamardawa
 * agar tetap berbunyi menggunakan 16 sampel audio utama di atas.
 */
export const KENDHANG_SAMPLE_FALLBACKS: Record<string, string> = {
  dhang: 'dhah',
  lang: 'lung',
  tok: 'tak',
  trang: 'tlong',
  tlang: 'tlong',
  tlok: 'tak',
  sut: 'ket',
  ndak: 'tak',
  ndong: 'dlong',
  ndang: 'dlang',
  ndout: 'hut',
  ndot: 'hut',
  ndlok: 'dlong',
  dlok: 'dlong',
  plak: 'tak',
};

export function resolveKendhangAudioFile(kendhangKode?: string): string | undefined {
  if (!kendhangKode) return undefined;
  const normalized = kendhangKode.toLowerCase();
  if (KENDHANG_AUDIO_SAMPLES[normalized]) {
    return KENDHANG_AUDIO_SAMPLES[normalized];
  }
  const fallbackKey = KENDHANG_SAMPLE_FALLBACKS[normalized];
  return fallbackKey ? KENDHANG_AUDIO_SAMPLES[fallbackKey] : undefined;
}

export const KRIDHAMARDAWA_SYMBOL_MAPPINGS: Record<string, KridhamardawaNoteMapping> = {
  // Simbol Kěndhang (Petunjuk Teknis hal. 12–13)
  "'": {
    symbol: "'",
    label: 'Dlang / Blang',
    kind: 'kendang',
    kendhangKode: 'dlang',
    audioFile: KENDHANG_AUDIO_SAMPLES.dlang,
  },
  B: {
    symbol: 'B',
    label: 'Dhěn',
    kind: 'kendang',
    kendhangKode: 'dhen',
    audioFile: KENDHANG_AUDIO_SAMPLES.dhen,
  },
  C: {
    symbol: 'C',
    label: 'Dhah (Kěndhang Agěng)',
    kind: 'kendang',
    kendhangKode: 'dhah',
    audioFile: KENDHANG_AUDIO_SAMPLES.dhah,
  },
  X: {
    symbol: 'X',
    label: 'Dhang / Dhah (Kěndhang Kalìh)',
    kind: 'kendang',
    kendhangKode: 'dhang',
    fallbackKendhangKode: 'dhah',
    audioFile: KENDHANG_AUDIO_SAMPLES.dhah,
  },
  v: {
    symbol: 'v',
    label: 'Dhět',
    kind: 'kendang',
    kendhangKode: 'dhet',
    audioFile: KENDHANG_AUDIO_SAMPLES.dhet,
  },
  N: {
    symbol: 'N',
    label: 'Dlòng',
    kind: 'kendang',
    kendhangKode: 'dlong',
    audioFile: KENDHANG_AUDIO_SAMPLES.dlong,
  },
  K: {
    symbol: 'K',
    label: 'Kět',
    kind: 'kendang',
    kendhangKode: 'ket',
    audioFile: KENDHANG_AUDIO_SAMPLES.ket,
  },
  M: {
    symbol: 'M',
    label: 'Krět',
    kind: 'kendang',
    kendhangKode: 'kret',
    audioFile: KENDHANG_AUDIO_SAMPLES.kret,
  },
  ';': {
    symbol: ';',
    label: 'Lang',
    kind: 'kendang',
    kendhangKode: 'lang',
    fallbackKendhangKode: 'lung',
    audioFile: KENDHANG_AUDIO_SAMPLES.lung,
  },
  L: {
    symbol: 'L',
    label: 'Lung',
    kind: 'kendang',
    kendhangKode: 'lung',
    audioFile: KENDHANG_AUDIO_SAMPLES.lung,
  },
  I: {
    symbol: 'I',
    label: 'Tak',
    kind: 'kendang',
    kendhangKode: 'tak',
    audioFile: KENDHANG_AUDIO_SAMPLES.tak,
  },
  O: {
    symbol: 'O',
    label: 'Tòng',
    kind: 'kendang',
    kendhangKode: 'tong',
    audioFile: KENDHANG_AUDIO_SAMPLES.tong,
  },
  Z: {
    symbol: 'Z',
    label: 'Tòk',
    kind: 'kendang',
    kendhangKode: 'tok',
    fallbackKendhangKode: 'tak',
    audioFile: KENDHANG_AUDIO_SAMPLES.tak,
  },
  '}': {
    symbol: '}',
    label: 'Těg',
    kind: 'kendang',
    kendhangKode: 'teg',
    audioFile: KENDHANG_AUDIO_SAMPLES.teg,
  },
  P: {
    symbol: 'P',
    label: 'Thung',
    kind: 'kendang',
    kendhangKode: 'thung',
    audioFile: KENDHANG_AUDIO_SAMPLES.thung,
  },
  J: {
    symbol: 'J',
    label: 'Tlung / Trung',
    kind: 'kendang',
    kendhangKode: 'tlung',
    audioFile: KENDHANG_AUDIO_SAMPLES.tlung,
  },
  A: {
    symbol: 'A',
    label: 'Trang / Tlang',
    kind: 'kendang',
    kendhangKode: 'trang',
    fallbackKendhangKode: 'tlong',
    audioFile: KENDHANG_AUDIO_SAMPLES.tlong,
  },
  ':': {
    symbol: ':',
    label: 'Tlòng / Tròng',
    kind: 'kendang',
    kendhangKode: 'tlong',
    audioFile: KENDHANG_AUDIO_SAMPLES.tlong,
  },
  b: {
    symbol: 'b',
    label: 'Tlòk',
    kind: 'kendang',
    kendhangKode: 'tlok',
    fallbackKendhangKode: 'tak',
    audioFile: KENDHANG_AUDIO_SAMPLES.tak,
  },
  S: {
    symbol: 'S',
    label: 'Sut',
    kind: 'kendang',
    kendhangKode: 'sut',
    fallbackKendhangKode: 'ket',
    audioFile: KENDHANG_AUDIO_SAMPLES.ket,
  },
  '*': {
    symbol: '*',
    label: 'Hut',
    kind: 'kendang',
    kendhangKode: 'hut',
    audioFile: KENDHANG_AUDIO_SAMPLES.hut,
  },
  H: {
    symbol: 'H',
    label: 'Hěn',
    kind: 'kendang',
    kendhangKode: 'hen',
    audioFile: KENDHANG_AUDIO_SAMPLES.hen,
  },
  '{': {
    symbol: '{',
    label: 'Ndak / Ndag',
    kind: 'kendang',
    kendhangKode: 'ndak',
    fallbackKendhangKode: 'tak',
    audioFile: KENDHANG_AUDIO_SAMPLES.tak,
  },
  _: {
    symbol: '_',
    label: 'Ndòng',
    kind: 'kendang',
    kendhangKode: 'ndong',
    fallbackKendhangKode: 'dlong',
    audioFile: KENDHANG_AUDIO_SAMPLES.dlong,
  },
  D: {
    symbol: 'D',
    label: 'Ndang',
    kind: 'kendang',
    kendhangKode: 'ndang',
    fallbackKendhangKode: 'dlang',
    audioFile: KENDHANG_AUDIO_SAMPLES.dlang,
  },
  m: {
    symbol: 'm',
    label: 'Ndòut / Ndòt',
    kind: 'kendang',
    kendhangKode: 'ndout',
    fallbackKendhangKode: 'hut',
    audioFile: KENDHANG_AUDIO_SAMPLES.hut,
  },
  V: {
    symbol: 'V',
    label: 'Dlòk / Ndlòk',
    kind: 'kendang',
    kendhangKode: 'ndlok',
    fallbackKendhangKode: 'dlong',
    audioFile: KENDHANG_AUDIO_SAMPLES.dlong,
  },
  '"': {
    symbol: '"',
    label: 'Plak',
    kind: 'kendang',
    kendhangKode: 'plak',
    fallbackKendhangKode: 'tak',
    audioFile: KENDHANG_AUDIO_SAMPLES.tak,
  },
  '“': {
    symbol: '“',
    label: 'Plak (Curly Quote)',
    kind: 'kendang',
    kendhangKode: 'plak',
    fallbackKendhangKode: 'tak',
    audioFile: KENDHANG_AUDIO_SAMPLES.tak,
  },

  // Kolotomik & Tanda Musikal (Petunjuk Teknis hal. 4 & 13–14)
  n: { symbol: 'n', label: 'Kěnòng', kind: 'colotomic', colotomic: 'kenong' },
  p: { symbol: 'p', label: 'Kěmpùl', kind: 'colotomic', colotomic: 'kempul' },
  '=': { symbol: '=', label: 'Kěthùk', kind: 'colotomic', colotomic: 'kethuk' },
  g: { symbol: 'g', label: 'Gòng Hagěng', kind: 'colotomic', colotomic: 'gong' },
  f: { symbol: 'f', label: 'Suwùk', kind: 'marker', marker: 'suwuk' },
  a: { symbol: 'a', label: 'Andhěgan', kind: 'marker', marker: 'andhegan' },
  d: { symbol: 'd', label: 'Diperlambat', kind: 'marker', marker: 'lambat' },
  h: { symbol: 'h', label: 'Dipercepat', kind: 'marker', marker: 'cepat' },
  '~': { symbol: '~', label: 'Gětěr / Nitìr', kind: 'marker', marker: 'gregel' },
};

export function applySymbolMappingToEvent(
  event: PlaybackEvent,
  symbol?: string
): PlaybackEvent {
  if (!symbol) return event;
  const spec = KRIDHAMARDAWA_SYMBOL_MAPPINGS[symbol];
  if (!spec) return event;

  return {
    ...event,
    ...(spec.kendhangKode
      ? {
          kendhangKode: spec.kendhangKode,
          audioFile: spec.audioFile ?? resolveKendhangAudioFile(spec.kendhangKode),
          isPercussion: true,
          midiChannel: 9,
        }
      : {}),
    ...(spec.colotomic === 'gong' ? { isGong: true } : {}),
    ...(spec.colotomic === 'kenong' ? { isKenong: true } : {}),
    ...(spec.colotomic === 'kempul' ? { isKempul: true } : {}),
    ...(spec.colotomic === 'kethuk' ? { isKethuk: true } : {}),
    ...(spec.marker === 'suwuk' ? { isSuwuk: true } : {}),
    ...(spec.marker === 'gregel'
      ? {
          gregelDepthCents: event.gregelDepthCents ?? 25,
          gregelRateHz: event.gregelRateHz ?? 6.5,
        }
      : {}),
  };
}
