import { InstrumentType, Score } from '../model/types';

/*
 * ============================================================================
 * PANDUAN INTEGRASI SAMPEL EKSTERNAL (WAV / OGG) — LARAS ETAM SAMPLE BANK
 * ============================================================================
 * Struktur folder yang diharapkan di direktori `public/samples/`:
 *
 *   public/samples/
 *     saron/
 *       pelan_rr1.wav,  pelan_rr2.wav,  pelan_rr3.wav
 *       sedang_rr1.wav, sedang_rr2.wav, sedang_rr3.wav
 *       keras_rr1.wav,  keras_rr2.wav,  keras_rr3.wav
 *     peking/     (pelan_rr1..3.wav, sedang_rr1..3.wav, keras_rr1..3.wav)
 *     slenthem/   (...)
 *     gender/     (...)
 *     gambang/    (...)
 *     bonang/     (...)
 *     kenong/     (...)
 *     kempul/     (...)
 *     gong/       (...)
 *     kendang/    (atau kendang_<dhah|thung|tak|ket|lung>_<velocity>_rr<1..3>.wav)
 *     suling/     (...)
 *     rebab/      (...)
 *     siter/      (...) [opsional untuk sitheran/celempung/kacapi]
 *     piano/      (...) [opsional untuk piano/musik umum]
 *     gitar/      (...) [opsional untuk gitar/petik]
 *     vokal/      (...) [opsional untuk sindhen/gerong/vokal]
 *
 * Format berkas sampel yang dibutuhkan:
 * - Format kontainer : WAV PCM (uncompressed) atau OGG/M4A yang didukung Web Audio decodeAudioData
 * - Sample Rate      : 44.1 kHz atau 48 kHz (disarankan 48 kHz)
 * - Bit Depth        : 16-bit atau 24-bit integer / 32-bit float
 * - Channel          : Mono atau Stereo
 * - Root Pitch (C4=261.63 Hz, dll.) sesuai `SAMPLE_INSTRUMENT_SPECS[key].rootFreqHz`:
 *     * saron, gender, gambang, bonang, kenong, suling, rebab, siter, piano, gitar, vokal : C4 (261.63 Hz)
 *     * peking   : C5 (523.25 Hz)
 *     * slenthem : C3 (130.81 Hz)
 *     * kempul   : C3 (130.81 Hz)
 *     * gong     : C2 (65.41 Hz)
 *     * kendang  : pukulan tunggal beresonansi dasar ~110 Hz (A2)
 * - Loop points (untuk instrumen sustain seperti suling, rebab, vokal):
 *     sisakan minimal 0.35 dtk sebelum titik loop stabil & hindari klik di loopStartSec..loopEndSec.
 * - Normalisasi level: pelan ≈ -14 dBFS, sedang ≈ -8 dBFS, keras ≈ -2 dBFS.
 *
 * Jika berkas eksternal di `/samples/...` belum tersedia atau gagal didekode,
 * loader otomatis merender dan meng-cache bank sampel studio berbasis AudioBuffer
 * multi-velocity + round-robin (tanpa oscillator live saat pemutaran) dan
 * melaporkan status/pesan pemuatan secara transparan ke UI.
 */

export const SAMPLE_INSTRUMENTS = [
  'saron',
  'peking',
  'slenthem',
  'gender',
  'gambang',
  'bonang',
  'kenong',
  'kempul',
  'gong',
  'kendang',
  'suling',
  'rebab',
] as const;

export type CoreSampleInstrumentKey = (typeof SAMPLE_INSTRUMENTS)[number];
export type SampleInstrumentKey = CoreSampleInstrumentKey | 'siter' | 'piano' | 'gitar' | 'vokal';

export const VELOCITY_LAYERS = ['pelan', 'sedang', 'keras'] as const;
export type VelocityLayer = (typeof VELOCITY_LAYERS)[number];

export const ROUND_ROBIN_COUNT = 3;

export interface SampleSpec {
  key: SampleInstrumentKey;
  label: string;
  rootFreqHz: number;
  durationSec: number;
  loopable: boolean;
  loopStartSec?: number;
  loopEndSec?: number;
}

export const SAMPLE_INSTRUMENT_SPECS: Record<SampleInstrumentKey, SampleSpec> = {
  saron: { key: 'saron', label: 'Saron', rootFreqHz: 261.63, durationSec: 2.1, loopable: false },
  peking: { key: 'peking', label: 'Peking', rootFreqHz: 523.25, durationSec: 1.5, loopable: false },
  slenthem: { key: 'slenthem', label: 'Slenthem', rootFreqHz: 130.81, durationSec: 3.1, loopable: false },
  gender: { key: 'gender', label: 'Gender', rootFreqHz: 261.63, durationSec: 2.8, loopable: false },
  gambang: { key: 'gambang', label: 'Gambang', rootFreqHz: 261.63, durationSec: 1.15, loopable: false },
  bonang: { key: 'bonang', label: 'Bonang', rootFreqHz: 261.63, durationSec: 2.2, loopable: false },
  kenong: { key: 'kenong', label: 'Kenong', rootFreqHz: 261.63, durationSec: 2.9, loopable: false },
  kempul: { key: 'kempul', label: 'Kempul', rootFreqHz: 130.81, durationSec: 3.4, loopable: false },
  gong: { key: 'gong', label: 'Gong', rootFreqHz: 65.41, durationSec: 5.2, loopable: false },
  kendang: { key: 'kendang', label: 'Kendang', rootFreqHz: 110.0, durationSec: 0.75, loopable: false },
  suling: {
    key: 'suling',
    label: 'Suling',
    rootFreqHz: 261.63,
    durationSec: 2.6,
    loopable: true,
    loopStartSec: 0.45,
    loopEndSec: 2.15,
  },
  rebab: {
    key: 'rebab',
    label: 'Rebab',
    rootFreqHz: 261.63,
    durationSec: 2.8,
    loopable: true,
    loopStartSec: 0.52,
    loopEndSec: 2.28,
  },
  siter: { key: 'siter', label: 'Siter / Kacapi', rootFreqHz: 261.63, durationSec: 1.8, loopable: false },
  piano: { key: 'piano', label: 'Piano', rootFreqHz: 261.63, durationSec: 2.4, loopable: false },
  gitar: { key: 'gitar', label: 'Gitar / Petik', rootFreqHz: 261.63, durationSec: 2.0, loopable: false },
  vokal: {
    key: 'vokal',
    label: 'Vokal / Sindhen',
    rootFreqHz: 261.63,
    durationSec: 2.6,
    loopable: true,
    loopStartSec: 0.48,
    loopEndSec: 2.12,
  },
};

export interface SampleEntry {
  buffer: AudioBuffer;
  rootFreqHz: number;
  loopable: boolean;
  loopStartSec?: number;
  loopEndSec?: number;
  source: 'external' | 'studio_rendered';
}

export type SampleLoadState = 'idle' | 'loading' | 'ready' | 'fallback' | 'error';

export interface SampleBankStatusSnapshot {
  state: SampleLoadState;
  loadingCount: number;
  totalTracked: number;
  loadedInstruments: SampleInstrumentKey[];
  externalLoadedCount: number;
  fallbackInstruments: SampleInstrumentKey[];
  failedInstruments: Array<{ key: SampleInstrumentKey; reason: string }>;
  message: string | null;
}

export interface HumanizeOffsets {
  timingJitterSec: number;
  velocityScale: number;
}

export function computeHumanizeOffsets(randA = Math.random(), randB = Math.random()): HumanizeOffsets {
  // Timing ±4 ms (dalam rentang ±3–5 ms) dan velocity ±5%
  const timingJitterSec = (randA * 2 - 1) * 0.004;
  const velocityScale = 1 + (randB * 2 - 1) * 0.05;
  return { timingJitterSec, velocityScale };
}

export function selectVelocityLayer(velocity01: number): VelocityLayer {
  if (velocity01 < 0.42) return 'pelan';
  if (velocity01 < 0.78) return 'sedang';
  return 'keras';
}

export function mapInstrumentToSampleKey(
  instrument: InstrumentType | string,
  catalogInstrumentId?: string,
  timbreFamily?: string
): SampleInstrumentKey {
  const raw = `${catalogInstrumentId ?? ''} ${instrument}`.toLowerCase();

  if (raw.includes('peking') || raw.includes('kantilan')) return 'peking';
  if (raw.includes('slenthem') || raw.includes('jegogan') || raw.includes('jengglong')) return 'slenthem';
  if (raw.includes('gender') || raw.includes('gendher')) return 'gender';
  if (raw.includes('gambang')) return 'gambang';
  if (raw.includes('bonang') || raw.includes('reyong') || raw.includes('trompong') || raw.includes('kromong') || raw.includes('kelentangan')) {
    return 'bonang';
  }
  if (raw.includes('kenong')) return 'kenong';
  if (raw.includes('kempul') || raw.includes('kempur')) return 'kempul';
  if (raw.includes('gong') || raw.includes('goong')) return 'gong';
  if (
    raw.includes('kendhang') ||
    raw.includes('kendang') ||
    raw.includes('ketipung') ||
    raw.includes('bedug') ||
    raw.includes('babon') ||
    raw.includes('gimar') ||
    raw.includes('keprak') ||
    raw.includes('ceng') ||
    raw.includes('kethuk') ||
    raw.includes('kajar')
  ) {
    return 'kendang';
  }
  if (raw.includes('suling') || raw.includes('bangsing') || raw.includes('terompet') || timbreFamily === 'wind_flute') {
    return 'suling';
  }
  if (
    raw.includes('rebab') ||
    raw.includes('tarawangsa') ||
    raw.includes('tehyan') ||
    raw.includes('kongahyan') ||
    raw.includes('sukong') ||
    raw.includes('piul') ||
    raw.includes('biola') ||
    timbreFamily === 'bowed_string'
  ) {
    return 'rebab';
  }
  if (raw.includes('sither') || raw.includes('celempung') || raw.includes('kacapi') || raw.includes('sampeq')) {
    return 'siter';
  }
  if (raw.includes('sindhen') || raw.includes('gerong') || raw.includes('kawih') || raw.includes('vokal')) {
    return 'vokal';
  }
  if (raw.includes('gitar') || raw.includes('bass')) return 'gitar';
  if (raw.includes('piano')) return 'piano';
  if (raw.includes('saron') || raw.includes('balungan') || raw.includes('ugal') || raw.includes('pemade') || raw.includes('cempres')) {
    return 'saron';
  }

  switch (timbreFamily) {
    case 'bronze_pencon':
      return 'bonang';
    case 'wood_mallet':
      return 'gambang';
    case 'wind_flute':
    case 'wind_reed':
      return 'suling';
    case 'bowed_string':
      return 'rebab';
    case 'vocal_choir':
      return 'vokal';
    case 'keyboard_piano':
      return 'piano';
    case 'plucked_string':
    case 'plucked_oud':
    case 'plucked_sampeq':
      return 'gitar';
    default:
      return 'saron';
  }
}

// Deterministic pseudo-random helper untuk tekstur organik sampel AudioBuffer
function seededNoise(seed: number): () => number {
  let s = seed | 0 || 1337;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) / 4294967296) * 2 - 1;
  };
}

export function getKendangVariantMultiplier(kode?: string): {
  pitchScale: number;
  dampScale: number;
  slapWeight: number;
} {
  const k = (kode ?? 'dhah').trim().toLowerCase();
  switch (k) {
    // Pukulan tinggi tajam & kering (ketipung / sabet / tamparan)
    case 'tak':
    case 't':
      return { pitchScale: 1.85, dampScale: 0.42, slapWeight: 1.4 };
    case 'teg':
      return { pitchScale: 1.65, dampScale: 0.38, slapWeight: 1.3 };
    case 'ket':
    case 'k':
      return { pitchScale: 1.48, dampScale: 0.35, slapWeight: 1.2 };
    case 'kret':
      return { pitchScale: 1.56, dampScale: 0.44, slapWeight: 1.32 };
    case 'trang':
      return { pitchScale: 1.62, dampScale: 0.56, slapWeight: 1.28 };
    case 'plak':
      return { pitchScale: 1.38, dampScale: 0.5, slapWeight: 1.36 };
    case 'sut':
      return { pitchScale: 1.44, dampScale: 0.48, slapWeight: 1.24 };
    case 'tlok':
    case 'tok':
      return { pitchScale: 1.34, dampScale: 0.52, slapWeight: 1.1 };

    // Pukulan sedang / terbuka kanan-kiri
    case 'dlang':
      return { pitchScale: 1.25, dampScale: 0.72, slapWeight: 0.95 };
    case 'tlong':
      return { pitchScale: 1.22, dampScale: 0.84, slapWeight: 0.85 };
    case 'tlung':
      return { pitchScale: 1.28, dampScale: 0.8, slapWeight: 0.82 };
    case 'thung':
    case 'p':
      return { pitchScale: 1.18, dampScale: 0.9, slapWeight: 0.65 };
    case 'tong':
      return { pitchScale: 1.14, dampScale: 0.82, slapWeight: 0.72 };
    case 'ndang':
      return { pitchScale: 1.12, dampScale: 0.88, slapWeight: 0.78 };
    case 'ndak':
      return { pitchScale: 1.32, dampScale: 0.58, slapWeight: 1.05 };
    case 'hen':
      return { pitchScale: 1.06, dampScale: 0.55, slapWeight: 0.82 };
    case 'hut':
      return { pitchScale: 0.98, dampScale: 0.52, slapWeight: 0.88 };

    // Pukulan tengah & kempyang/lung
    case 'lang':
      return { pitchScale: 1.04, dampScale: 0.98, slapWeight: 0.62 };
    case 'lung':
    case 'l':
      return { pitchScale: 0.92, dampScale: 1.15, slapWeight: 0.45 };
    case 'ndong':
      return { pitchScale: 0.96, dampScale: 1.05, slapWeight: 0.52 };
    case 'dlong':
    case 'dlok':
    case 'ndlok':
      return { pitchScale: 0.88, dampScale: 1.12, slapWeight: 0.6 };
    case 'dhang':
      return { pitchScale: 0.86, dampScale: 1.16, slapWeight: 0.58 };
    case 'dhen':
      return { pitchScale: 0.85, dampScale: 0.95, slapWeight: 0.54 };
    case 'dhet':
      return { pitchScale: 0.9, dampScale: 0.6, slapWeight: 0.76 };
    case 'ndout':
      return { pitchScale: 0.94, dampScale: 1.02, slapWeight: 0.48 };

    // Pukulan bêm / dhah / besar terbuka (default)
    case 'dhah':
    case 'b':
    case 'd':
    default:
      return { pitchScale: 0.82, dampScale: 1.25, slapWeight: 0.5 };
  }
}

/**
 * Merender satu AudioBuffer akustik beresolusi penuh (modal partials, transient mallet/bow/breath,
 * inharmonicity, micro-detune round-robin) ke memori AudioBuffer.
 * Digunakan sebagai bank sampel studio bawaan apabila file WAV eksternal belum dipasang.
 */
export function renderAcousticSampleBuffer(
  ctx: BaseAudioContext,
  key: SampleInstrumentKey,
  velocity: VelocityLayer,
  rrIndex: number,
  kendangVariantKode?: string
): AudioBuffer {
  const spec = SAMPLE_INSTRUMENT_SPECS[key];
  const sr = ctx.sampleRate || 44100;
  const length = Math.max(1024, Math.floor(spec.durationSec * sr));
  const buffer = ctx.createBuffer(2, length, sr);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  const velScale = velocity === 'pelan' ? 0.58 : velocity === 'sedang' ? 0.82 : 1.0;
  const brightness = velocity === 'pelan' ? 0.62 : velocity === 'sedang' ? 0.92 : 1.26;
  const rrCents = rrIndex === 0 ? 0 : rrIndex === 1 ? -2.2 : 2.1;
  const freq = spec.rootFreqHz * Math.pow(2, rrCents / 1200);
  const rand = seededNoise(key.length * 997 + rrIndex * 313 + (velocity === 'pelan' ? 11 : velocity === 'sedang' ? 23 : 47));

  let prevNoiseL = 0;
  let prevNoiseR = 0;

  if (key === 'kendang') {
    const kv = getKendangVariantMultiplier(kendangVariantKode);
    const baseF = freq * kv.pitchScale;
    const attackDropMs = 0.048;
    const decayTime = 0.28 * kv.dampScale;
    let phase1 = 0;
    let phase2 = 0;
    let phase3 = 0;

    for (let i = 0; i < length; i += 1) {
      const t = i / sr;
      const pitchEnv = 1 + 0.92 * Math.exp(-t / attackDropMs);
      const instFreq = baseF * pitchEnv;
      phase1 += (2 * Math.PI * instFreq) / sr;
      phase2 += (2 * Math.PI * instFreq * 1.59) / sr;
      phase3 += (2 * Math.PI * instFreq * 2.14) / sr;

      const bodyEnv = Math.exp(-t / decayTime) * (1 - Math.exp(-t / 0.002));
      const overEnv = Math.exp(-t / (decayTime * 0.45));
      const slapEnv = Math.exp(-t / 0.014) * kv.slapWeight * brightness;

      const nL = rand();
      const nR = rand();
      prevNoiseL = prevNoiseL * 0.55 + nL * 0.45;
      prevNoiseR = prevNoiseR * 0.55 + nR * 0.45;

      const body =
        Math.sin(phase1) * bodyEnv * 0.72 +
        Math.sin(phase2) * overEnv * 0.24 * brightness +
        Math.sin(phase3) * overEnv * 0.11 * brightness;
      const slapL = prevNoiseL * slapEnv * 0.5;
      const slapR = prevNoiseR * slapEnv * 0.5;

      const sampleL = (body + slapL) * velScale * 0.9;
      const sampleR = (body + slapR) * velScale * 0.9;
      left[i] = Math.tanh(sampleL);
      right[i] = Math.tanh(sampleR);
    }
    return buffer;
  }

  // Tabel mode parsial akustik tiap keluarga instrumen
  interface ModalPartial {
    ratio: number;
    amp: number;
    decaySec: number;
  }

  let partials: ModalPartial[] = [];
  let strikeDurSec = 0.009;
  let strikeAmp = 0.18;
  let ombakHz = 0;

  switch (key) {
    case 'saron':
    case 'peking':
      strikeDurSec = key === 'peking' ? 0.005 : 0.008;
      strikeAmp = key === 'peking' ? 0.26 : 0.2;
      ombakHz = key === 'saron' ? 2.4 : 3.1;
      partials = [
        { ratio: 1.0, amp: 0.78, decaySec: key === 'peking' ? 0.78 : 1.15 },
        { ratio: 2.003, amp: 0.28 * brightness, decaySec: 0.55 },
        { ratio: 2.756, amp: 0.32 * brightness, decaySec: 0.36 },
        { ratio: 4.18, amp: 0.14 * brightness, decaySec: 0.18 },
        { ratio: 5.404, amp: 0.09 * brightness, decaySec: 0.1 },
      ];
      break;
    case 'slenthem':
      strikeDurSec = 0.015;
      strikeAmp = 0.12;
      ombakHz = 1.9;
      partials = [
        { ratio: 1.0, amp: 0.88, decaySec: 2.05 },
        { ratio: 2.001, amp: 0.24 * brightness, decaySec: 1.05 },
        { ratio: 2.76, amp: 0.15 * brightness, decaySec: 0.52 },
        { ratio: 4.02, amp: 0.06 * brightness, decaySec: 0.25 },
      ];
      break;
    case 'gender':
      strikeDurSec = 0.011;
      strikeAmp = 0.13;
      ombakHz = 3.6;
      partials = [
        { ratio: 1.0, amp: 0.82, decaySec: 1.75 },
        { ratio: 2.002, amp: 0.3 * brightness, decaySec: 0.92 },
        { ratio: 2.758, amp: 0.22 * brightness, decaySec: 0.45 },
        { ratio: 4.12, amp: 0.08 * brightness, decaySec: 0.22 },
      ];
      break;
    case 'gambang':
      strikeDurSec = 0.006;
      strikeAmp = 0.28;
      partials = [
        { ratio: 1.0, amp: 0.85, decaySec: 0.38 },
        { ratio: 2.04, amp: 0.22 * brightness, decaySec: 0.19 },
        { ratio: 3.98, amp: 0.26 * brightness, decaySec: 0.11 },
        { ratio: 6.45, amp: 0.09 * brightness, decaySec: 0.06 },
      ];
      break;
    case 'bonang':
    case 'kenong':
    case 'kempul':
      strikeDurSec = key === 'bonang' ? 0.008 : 0.014;
      strikeAmp = key === 'bonang' ? 0.2 : 0.14;
      ombakHz = key === 'bonang' ? 2.6 : 2.1;
      partials = [
        { ratio: 1.0, amp: 0.84, decaySec: key === 'bonang' ? 1.15 : key === 'kenong' ? 1.75 : 2.1 },
        { ratio: 1.504, amp: 0.26 * brightness, decaySec: 0.72 },
        { ratio: 2.002, amp: 0.31 * brightness, decaySec: 0.65 },
        { ratio: 2.98, amp: 0.16 * brightness, decaySec: 0.32 },
        { ratio: 4.15, amp: 0.07 * brightness, decaySec: 0.16 },
      ];
      break;
    case 'gong':
      strikeDurSec = 0.032;
      strikeAmp = 0.15;
      ombakHz = 2.8;
      partials = [
        { ratio: 1.0, amp: 0.92, decaySec: 3.6 },
        { ratio: 1.414, amp: 0.34 * brightness, decaySec: 2.3 },
        { ratio: 2.0, amp: 0.28 * brightness, decaySec: 1.7 },
        { ratio: 2.48, amp: 0.18 * brightness, decaySec: 1.1 },
        { ratio: 3.31, amp: 0.1 * brightness, decaySec: 0.65 },
      ];
      break;
    case 'siter':
    case 'gitar':
      strikeDurSec = 0.004;
      strikeAmp = 0.22;
      partials = [
        { ratio: 1.0, amp: 0.76, decaySec: 1.1 },
        { ratio: 2.0, amp: 0.44 * brightness, decaySec: 0.78 },
        { ratio: 3.004, amp: 0.28 * brightness, decaySec: 0.52 },
        { ratio: 4.01, amp: 0.16 * brightness, decaySec: 0.35 },
        { ratio: 5.02, amp: 0.09 * brightness, decaySec: 0.22 },
      ];
      break;
    case 'piano':
      strikeDurSec = 0.006;
      strikeAmp = 0.16;
      partials = [
        { ratio: 1.0, amp: 0.75, decaySec: 1.6 },
        { ratio: 2.001, amp: 0.42 * brightness, decaySec: 1.15 },
        { ratio: 3.005, amp: 0.24 * brightness, decaySec: 0.8 },
        { ratio: 4.012, amp: 0.14 * brightness, decaySec: 0.5 },
        { ratio: 5.025, amp: 0.08 * brightness, decaySec: 0.3 },
        { ratio: 6.04, amp: 0.04 * brightness, decaySec: 0.18 },
      ];
      break;
    default:
      // Sustained instruments (suling, rebab, vokal) ditangani di blok di bawah
      break;
  }

  if (spec.loopable) {
    // Suling, Rebab, Vokal — dengan formant hangat, breath/bow noise, vibrato alami, & loop-ready tail
    const attackSec = key === 'suling' ? 0.065 : key === 'rebab' ? 0.095 : 0.11;
    const vibratoRate = key === 'suling' ? 4.8 : key === 'rebab' ? 5.4 : 5.1;
    const vibratoDepth = key === 'suling' ? 0.004 : key === 'rebab' ? 0.0075 : 0.0065;
    let phase = 0;

    for (let i = 0; i < length; i += 1) {
      const t = i / sr;
      const vibFade = Math.min(1, Math.max(0, (t - 0.18) / 0.35));
      const vib = 1 + Math.sin(2 * Math.PI * vibratoRate * t) * vibratoDepth * vibFade;
      phase += (2 * Math.PI * freq * vib) / sr;

      const attEnv = Math.min(1, t / attackSec);
      const relEnv = t > spec.durationSec - 0.15 ? Math.max(0, (spec.durationSec - t) / 0.15) : 1;
      const env = attEnv * relEnv;

      const nL = rand();
      const nR = rand();
      prevNoiseL = prevNoiseL * 0.76 + nL * 0.24;
      prevNoiseR = prevNoiseR * 0.76 + nR * 0.24;

      let tone = 0;
      let air = 0;
      if (key === 'suling') {
        tone =
          Math.sin(phase) * 0.78 +
          Math.sin(phase * 2) * 0.21 * brightness +
          Math.sin(phase * 3) * 0.06 * brightness;
        const puffEnv = Math.exp(-t / 0.07) * 0.22 + 0.04;
        air = prevNoiseL * puffEnv;
      } else if (key === 'rebab') {
        tone =
          Math.sin(phase) * 0.56 +
          Math.sin(phase * 2) * 0.33 * brightness +
          Math.sin(phase * 3) * 0.22 * brightness +
          Math.sin(phase * 4) * 0.12 * brightness +
          Math.sin(phase * 5) * 0.06 * brightness;
        const rosinEnv = Math.exp(-t / 0.05) * 0.14 + 0.025;
        air = prevNoiseL * rosinEnv;
      } else {
        // Vokal / Sindhen hangat dengan formant nasal lembut
        tone =
          Math.sin(phase) * 0.65 +
          Math.sin(phase * 2) * 0.32 * brightness +
          Math.sin(phase * 3) * 0.16 * brightness +
          Math.sin(phase * 4) * 0.07 * brightness;
        air = prevNoiseL * 0.03;
      }

      const outL = (tone + air) * env * velScale * 0.78;
      const outR = (tone + (air * 0.7 + prevNoiseR * 0.02)) * env * velScale * 0.78;
      left[i] = Math.tanh(outL);
      right[i] = Math.tanh(outR);
    }

    // Cross-fade kecil di batas loop untuk menghilangkan klik saat looping nada panjang/tie
    if (spec.loopStartSec !== undefined && spec.loopEndSec !== undefined) {
      const ls = Math.floor(spec.loopStartSec * sr);
      const le = Math.floor(spec.loopEndSec * sr);
      const xfade = Math.min(2048, Math.floor(0.04 * sr));
      if (ls > xfade && le + xfade < length) {
        for (let k = 0; k < xfade; k += 1) {
          const w = k / xfade;
          const idxEnd = le - xfade + k;
          const idxStart = ls - xfade + k;
          left[idxEnd] = left[idxEnd] * (1 - w) + left[idxStart] * w;
          right[idxEnd] = right[idxEnd] * (1 - w) + right[idxStart] * w;
        }
      }
    }
    return buffer;
  }

  // Instrumen ber-strike / petik / mallet
  const phases = partials.map(() => 0);
  const stereoOffset = rrIndex === 1 ? -0.04 : rrIndex === 2 ? 0.04 : 0;

  for (let i = 0; i < length; i += 1) {
    const t = i / sr;
    const attackFade = 1 - Math.exp(-t / 0.0025);
    const tailFade = t > spec.durationSec - 0.12 ? Math.max(0, (spec.durationSec - t) / 0.12) : 1;

    let bodySum = 0;
    for (let p = 0; p < partials.length; p += 1) {
      const part = partials[p];
      phases[p] += (2 * Math.PI * freq * part.ratio) / sr;
      const env = Math.exp(-t / part.decaySec);
      bodySum += Math.sin(phases[p]) * part.amp * env;
    }

    if (ombakHz > 0) {
      const ombakMod = 0.86 + 0.14 * Math.sin(2 * Math.PI * ombakHz * t);
      bodySum *= ombakMod;
    }

    const nL = rand();
    const nR = rand();
    prevNoiseL = prevNoiseL * 0.6 + nL * 0.4;
    prevNoiseR = prevNoiseR * 0.6 + nR * 0.4;
    const strikeEnv = Math.exp(-t / strikeDurSec) * strikeAmp * brightness;

    const rawL = (bodySum * attackFade + prevNoiseL * strikeEnv) * tailFade * velScale * 0.82;
    const rawR = (bodySum * attackFade + prevNoiseR * strikeEnv) * tailFade * velScale * 0.82;

    left[i] = Math.tanh(rawL * (1 - stereoOffset));
    right[i] = Math.tanh(rawR * (1 + stereoOffset));
  }

  return buffer;
}

type StatusListener = (snap: SampleBankStatusSnapshot) => void;

class InstrumentSampleBank {
  // Cache terpisah per AudioContext/OfflineAudioContext (WeakMap tidak menahan GC OfflineAudioContext!)
  private ctxCache = new WeakMap<BaseAudioContext, Map<string, SampleEntry>>();
  private externalDecodedCache = new Map<string, SampleEntry>();
  private loadingPromises = new Map<string, Promise<void>>();
  private statusByInst = new Map<SampleInstrumentKey, SampleLoadState>();
  private externalSuccessInsts = new Set<SampleInstrumentKey>();
  private failedReasons = new Map<SampleInstrumentKey, string>();
  private listeners = new Set<StatusListener>();
  private customBaseUrl = '';

  public setBaseUrl(url: string): void {
    this.customBaseUrl = url.replace(/\/+$/, '');
  }

  public getStatusSnapshot(): SampleBankStatusSnapshot {
    let loadingCount = 0;
    const loadedInstruments: SampleInstrumentKey[] = [];
    const fallbackInstruments: SampleInstrumentKey[] = [];
    const failedInstruments: Array<{ key: SampleInstrumentKey; reason: string }> = [];

    this.statusByInst.forEach((st, key) => {
      if (st === 'loading') loadingCount += 1;
      if (st === 'ready' || st === 'fallback') loadedInstruments.push(key);
      if (st === 'fallback') fallbackInstruments.push(key);
      if (st === 'error') {
        failedInstruments.push({
          key,
          reason: this.failedReasons.get(key) ?? 'Gagal memuat sampel.',
        });
      }
    });

    let state: SampleLoadState = 'idle';
    if (loadingCount > 0) state = 'loading';
    else if (failedInstruments.length > 0 && loadedInstruments.length === 0) state = 'error';
    else if (fallbackInstruments.length > 0) state = 'fallback';
    else if (loadedInstruments.length > 0) state = 'ready';

    let message: string | null = null;
    if (loadingCount > 0) {
      message = `Memuat sampel instrumen (${loadingCount} antrean)...`;
    } else if (failedInstruments.length > 0) {
      message = `Sebagian sampel gagal dimuat (${failedInstruments.map((f) => f.key).join(', ')}): ${failedInstruments[0].reason}`;
    } else if (fallbackInstruments.length > 0) {
      message = `Menggunakan bank sampel studio bawaan untuk ${fallbackInstruments.length} instrumen (sampel WAV eksternal belum ditemukan di ${this.customBaseUrl}/).`;
    } else if (loadedInstruments.length > 0) {
      message = `Bank sampel instrumen siap (${loadedInstruments.length} instrumen).`;
    }

    return {
      state,
      loadingCount,
      totalTracked: this.statusByInst.size,
      loadedInstruments,
      externalLoadedCount: this.externalSuccessInsts.size,
      fallbackInstruments,
      failedInstruments,
      message,
    };
  }

  public subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.getStatusSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.getStatusSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  private getCtxMap(ctx: BaseAudioContext): Map<string, SampleEntry> {
    let m = this.ctxCache.get(ctx);
    if (!m) {
      m = new Map<string, SampleEntry>();
      this.ctxCache.set(ctx, m);
    }
    return m;
  }

  private makeCacheKey(
    key: SampleInstrumentKey,
    velocity: VelocityLayer,
    rrIndex: number,
    kendangVariantKode?: string
  ): string {
    const kSuffix =
      key === 'kendang' && kendangVariantKode
        ? `:${kendangVariantKode.toLowerCase().slice(0, 6)}`
        : '';
    return `${key}:${velocity}:rr${(rrIndex % ROUND_ROBIN_COUNT) + 1}${kSuffix}`;
  }

  private async tryFetchExternalSample(
    ctx: BaseAudioContext,
    key: SampleInstrumentKey,
    velocity: VelocityLayer,
    rrIndex: number
  ): Promise<AudioBuffer | null> {
    if (!this.customBaseUrl || typeof window === 'undefined' || typeof fetch !== 'function') return null;
    const url = `${this.customBaseUrl}/${key}/${velocity}_rr${rrIndex + 1}.wav`;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const tid = controller ? window.setTimeout(() => controller.abort(), 1400) : null;
    try {
      const res = await fetch(url, { signal: controller?.signal });
      if (!res.ok) return null;
      const contentType = res.headers.get('content-type') ?? '';
      if (contentType.includes('text/html')) {
        // Vite dev/SPA fallback mengirim index.html untuk URL statis yang belum ada
        return null;
      }
      const arr = await res.arrayBuffer();
      if (arr.byteLength < 64) return null;
      const decoded = await ctx.decodeAudioData(arr);
      return decoded;
    } catch {
      return null;
    } finally {
      if (tid !== null) window.clearTimeout(tid);
    }
  }

  public async ensureInstrumentSamples(
    key: SampleInstrumentKey,
    ctx: BaseAudioContext
  ): Promise<void> {
    const existingState = this.statusByInst.get(key);
    const cacheMap = this.getCtxMap(ctx);
    const probeKey = this.makeCacheKey(key, 'sedang', 0);
    if ((existingState === 'ready' || existingState === 'fallback') && cacheMap.has(probeKey)) {
      return;
    }

    const inflightKey = key;
    const inflight = this.loadingPromises.get(inflightKey);
    if (inflight) {
      await inflight;
      return;
    }

    const job = (async () => {
      this.statusByInst.set(key, 'loading');
      this.failedReasons.delete(key);
      this.emit();

      try {
        const spec = SAMPLE_INSTRUMENT_SPECS[key];
        let anyExternal = false;

        // Cek file eksternal utama terlebih dulu agar tidak membanjiri network 9x404 bila belum dihosting
        const probeExt = await this.tryFetchExternalSample(ctx, key, 'sedang', 0);
        if (probeExt) {
          anyExternal = true;
          this.externalSuccessInsts.add(key);
          const firstEntry: SampleEntry = {
            buffer: probeExt,
            rootFreqHz: spec.rootFreqHz,
            loopable: spec.loopable,
            loopStartSec: spec.loopStartSec,
            loopEndSec: spec.loopEndSec,
            source: 'external',
          };
          const firstCacheKey = this.makeCacheKey(key, 'sedang', 0);
          this.externalDecodedCache.set(firstCacheKey, firstEntry);
          cacheMap.set(firstCacheKey, firstEntry);
        }

        const tasks: Array<Promise<void>> = [];
        for (const vel of VELOCITY_LAYERS) {
          for (let rr = 0; rr < ROUND_ROBIN_COUNT; rr += 1) {
            const cKey = this.makeCacheKey(key, vel, rr);
            if (cacheMap.has(cKey)) continue;

            tasks.push(
              (async () => {
                if (anyExternal) {
                  const extBuf = await this.tryFetchExternalSample(ctx, key, vel, rr);
                  if (extBuf) {
                    const entry: SampleEntry = {
                      buffer: extBuf,
                      rootFreqHz: spec.rootFreqHz,
                      loopable: spec.loopable,
                      loopStartSec: spec.loopStartSec,
                      loopEndSec: spec.loopEndSec,
                      source: 'external',
                    };
                    this.externalDecodedCache.set(cKey, entry);
                    cacheMap.set(cKey, entry);
                    return;
                  }
                }
                const rendered = renderAcousticSampleBuffer(ctx, key, vel, rr);
                cacheMap.set(cKey, {
                  buffer: rendered,
                  rootFreqHz: spec.rootFreqHz,
                  loopable: spec.loopable,
                  loopStartSec: spec.loopStartSec,
                  loopEndSec: spec.loopEndSec,
                  source: 'studio_rendered',
                });
              })()
            );
          }
        }
        await Promise.all(tasks);
        this.statusByInst.set(key, anyExternal ? 'ready' : 'fallback');
      } catch (err) {
        this.failedReasons.set(
          key,
          err instanceof Error ? err.message : 'Gagal mendekode berkas sampel.'
        );
        this.statusByInst.set(key, 'error');
      } finally {
        this.loadingPromises.delete(inflightKey);
        this.emit();
      }
    })();

    this.loadingPromises.set(inflightKey, job);
    await job;
  }

  public async prepareScoreSamples(score: Score, ctx: BaseAudioContext): Promise<void> {
    const keys = new Set<SampleInstrumentKey>();
    for (const bag of score.bagian) {
      for (const ins of bag.instrumen) {
        keys.add(
          mapInstrumentToSampleKey(
            ins.jenis,
            ins.catalogInstrumentId,
            ins.midiConfig?.timbreFamily
          )
        );
      }
    }
    if (keys.size === 0) keys.add('saron');
    await Promise.all(Array.from(keys).map((k) => this.ensureInstrumentSamples(k, ctx)));
  }

  /**
   * Mengambil SampleEntry secara sinkron (untuk penjadwalan real-time & OfflineAudioContext WAV).
   * Jika file eksternal sudah berhasil dimuat sebelumnya, gunakan itu; jika belum ada di cache konteks ini,
   * render ke AudioBuffer secara sinkron dan simpan di cache agar 100% bebas oscillator.
   */
  public getOrCreateSampleEntry(
    ctx: BaseAudioContext,
    key: SampleInstrumentKey,
    velocity01: number,
    rrIndex: number,
    kendangVariantKode?: string
  ): SampleEntry {
    const velLayer = selectVelocityLayer(velocity01);
    const cacheMap = this.getCtxMap(ctx);
    const cKey = this.makeCacheKey(key, velLayer, rrIndex, kendangVariantKode);

    const hit = cacheMap.get(cKey);
    if (hit) return hit;

    // Gunakan sampel eksternal yang sudah didekode jika sampleRate cocok
    const ext = this.externalDecodedCache.get(cKey);
    if (ext && ext.buffer.sampleRate === ctx.sampleRate) {
      cacheMap.set(cKey, ext);
      return ext;
    }

    const spec = SAMPLE_INSTRUMENT_SPECS[key];
    const rendered = renderAcousticSampleBuffer(ctx, key, velLayer, rrIndex, kendangVariantKode);
    const entry: SampleEntry = {
      buffer: rendered,
      rootFreqHz: spec.rootFreqHz,
      loopable: spec.loopable,
      loopStartSec: spec.loopStartSec,
      loopEndSec: spec.loopEndSec,
      source: 'studio_rendered',
    };
    cacheMap.set(cKey, entry);

    if (!this.statusByInst.has(key)) {
      this.statusByInst.set(key, 'fallback');
      this.emit();
    }
    return entry;
  }

  /**
   * Membuat AudioBuffer klik metronom pendek (tanpa oscillator).
   */
  public getMetronomeClickBuffer(ctx: BaseAudioContext, accent: 'strong' | 'medium' | 'soft'): AudioBuffer {
    const cacheMap = this.getCtxMap(ctx);
    const cKey = `__metronome:${accent}`;
    const hit = cacheMap.get(cKey);
    if (hit) return hit.buffer;

    const sr = ctx.sampleRate || 44100;
    const dur = 0.055;
    const len = Math.max(256, Math.floor(sr * dur));
    const buf = ctx.createBuffer(2, len, sr);
    const left = buf.getChannelData(0);
    const right = buf.getChannelData(1);
    const freq = accent === 'strong' ? 1180 : accent === 'medium' ? 880 : 660;
    const amp = accent === 'strong' ? 0.55 : accent === 'medium' ? 0.42 : 0.3;
    const rand = seededNoise(freq);

    for (let i = 0; i < len; i += 1) {
      const t = i / sr;
      const env = Math.exp(-t / 0.012) * (1 - Math.exp(-t / 0.001));
      const woodClick = Math.sin(2 * Math.PI * freq * t) * 0.72 + rand() * Math.exp(-t / 0.003) * 0.28;
      const s = woodClick * env * amp;
      left[i] = s;
      right[i] = s;
    }
    cacheMap.set(cKey, { buffer: buf, rootFreqHz: freq, loopable: false, source: 'studio_rendered' });
    return buf;
  }
}

export const sharedSampleBank = new InstrumentSampleBank();
