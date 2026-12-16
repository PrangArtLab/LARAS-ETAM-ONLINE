/**
 * Sintesis Fisik Kendhang Jawa & Perkusi Nusantara (Web Audio API).
 * Menghasilkan karakter membran kulit (Bessel inharmonic modes), resonansi tabung kayu nangka,
 * transien tamparan telapak/jari (filtered noise burst), serta artikulasi khas seperti
 * flam (kret/dlang/tlung/trang) dan pitch-bend tekanan telapak (ndout).
 * Kompatibel untuk AudioContext (live & preview) maupun OfflineAudioContext (ekspor WAV).
 */

export interface KendhangSynthOptions {
  kode?: string;
  instrumentId?: string;
  timbreFamily?: string;
  startTime: number;
  velocity?: number; // 0.0 - 1.0
  isMetallic?: boolean;
}

interface StrokeSpec {
  attackFreq: number;
  bodyFreq: number;
  pitchDropSec: number;
  decaySec: number;
  mode2Ratio: number;
  mode2Gain: number;
  mode3Ratio: number;
  mode3Gain: number;
  woodResFreq: number;
  woodResGain: number;
  slapFreq: number;
  slapQ: number;
  slapGain: number;
  slapDurSec: number;
  bodyGain: number;
  flamOffsetSec?: number;
  pitchScoop?: {
    startRatio: number;
    peakRatio: number;
    peakAtSec: number;
    endRatio: number;
  };
}

const noiseBufferCache = new WeakMap<BaseAudioContext, AudioBuffer>();
let cachedSoftClipCurve: Float32Array<ArrayBuffer> | null = null;

function getNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const existing = noiseBufferCache.get(ctx);
  if (existing) return existing;
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.3));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBufferCache.set(ctx, buffer);
  return buffer;
}

function getSoftClipCurve(): Float32Array<ArrayBuffer> {
  if (cachedSoftClipCurve) return cachedSoftClipCurve;
  const samples = 256;
  const ab = new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT);
  const curve = new Float32Array(ab);
  for (let i = 0; i < samples; i += 1) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = Math.tanh(x * 1.45);
  }
  cachedSoftClipCurve = curve;
  return curve;
}

function resolveInstrumentScale(instrumentId?: string, timbreFamily?: string): {
  pitchScale: number;
  decayScale: number;
} {
  const id = (instrumentId ?? '').toLowerCase();
  if (
    id.includes('ageng') ||
    id.includes('bedug') ||
    id.includes('taiko') ||
    id.includes('babon') ||
    timbreFamily === 'percussion_membrane_low'
  ) {
    return { pitchScale: 0.74, decayScale: 1.35 };
  }
  if (
    id.includes('ketipung') ||
    id.includes('tar') ||
    id.includes('rebana') ||
    id.includes('darbuka') ||
    id.includes('bongo')
  ) {
    return { pitchScale: 1.46, decayScale: 0.68 };
  }
  if (id.includes('tong') || id.includes('sabet') || id.includes('kensang')) {
    return { pitchScale: 1.08, decayScale: 0.94 };
  }
  return { pitchScale: 1.0, decayScale: 1.0 };
}

function getStrokeSpec(rawKode: string): StrokeSpec {
  const kode = rawKode.trim().toLowerCase();

  // 1. Pukulan Bêm / Kulit Besar Terbuka (hangat, dalam, resonan)
  if (kode.includes('dhah')) {
    return {
      attackFreq: 136,
      bodyFreq: 68,
      pitchDropSec: 0.085,
      decaySec: 0.52,
      mode2Ratio: 1.58,
      mode2Gain: 0.28,
      mode3Ratio: 2.14,
      mode3Gain: 0.1,
      woodResFreq: 158,
      woodResGain: 0.24,
      slapFreq: 620,
      slapQ: 1.3,
      slapGain: 0.34,
      slapDurSec: 0.032,
      bodyGain: 0.92,
    };
  }
  if (kode.includes('dhang')) {
    return {
      attackFreq: 154,
      bodyFreq: 78,
      pitchDropSec: 0.075,
      decaySec: 0.45,
      mode2Ratio: 1.59,
      mode2Gain: 0.28,
      mode3Ratio: 2.16,
      mode3Gain: 0.11,
      woodResFreq: 175,
      woodResGain: 0.22,
      slapFreq: 720,
      slapQ: 1.4,
      slapGain: 0.36,
      slapDurSec: 0.028,
      bodyGain: 0.88,
    };
  }
  if (kode.includes('dhen')) {
    return {
      attackFreq: 142,
      bodyFreq: 76,
      pitchDropSec: 0.06,
      decaySec: 0.28,
      mode2Ratio: 1.58,
      mode2Gain: 0.22,
      mode3Ratio: 2.12,
      mode3Gain: 0.08,
      woodResFreq: 168,
      woodResGain: 0.2,
      slapFreq: 680,
      slapQ: 1.5,
      slapGain: 0.32,
      slapDurSec: 0.024,
      bodyGain: 0.85,
    };
  }
  if (kode.includes('dlong') || kode.includes('ndlok')) {
    return {
      attackFreq: 168,
      bodyFreq: 88,
      pitchDropSec: 0.07,
      decaySec: 0.42,
      mode2Ratio: 1.59,
      mode2Gain: 0.3,
      mode3Ratio: 2.18,
      mode3Gain: 0.12,
      woodResFreq: 192,
      woodResGain: 0.26,
      slapFreq: 860,
      slapQ: 1.4,
      slapGain: 0.34,
      slapDurSec: 0.026,
      bodyGain: 0.86,
      flamOffsetSec: 0.018,
    };
  }
  if (kode.includes('dlang')) {
    return {
      attackFreq: 198,
      bodyFreq: 108,
      pitchDropSec: 0.058,
      decaySec: 0.36,
      mode2Ratio: 1.61,
      mode2Gain: 0.32,
      mode3Ratio: 2.22,
      mode3Gain: 0.14,
      woodResFreq: 215,
      woodResGain: 0.24,
      slapFreq: 1320,
      slapQ: 1.5,
      slapGain: 0.42,
      slapDurSec: 0.024,
      bodyGain: 0.82,
      flamOffsetSec: 0.016,
    };
  }
  if (kode.includes('ndout')) {
    return {
      attackFreq: 108,
      bodyFreq: 118,
      pitchDropSec: 0.09,
      decaySec: 0.34,
      mode2Ratio: 1.59,
      mode2Gain: 0.26,
      mode3Ratio: 2.15,
      mode3Gain: 0.09,
      woodResFreq: 205,
      woodResGain: 0.22,
      slapFreq: 760,
      slapQ: 1.3,
      slapGain: 0.26,
      slapDurSec: 0.024,
      bodyGain: 0.86,
      pitchScoop: {
        startRatio: 0.88,
        peakRatio: 1.24,
        peakAtSec: 0.075,
        endRatio: 0.96,
      },
    };
  }
  if (kode.includes('thung')) {
    return {
      attackFreq: 190,
      bodyFreq: 114,
      pitchDropSec: 0.055,
      decaySec: 0.4,
      mode2Ratio: 1.59,
      mode2Gain: 0.31,
      mode3Ratio: 2.16,
      mode3Gain: 0.11,
      woodResFreq: 235,
      woodResGain: 0.25,
      slapFreq: 960,
      slapQ: 1.4,
      slapGain: 0.28,
      slapDurSec: 0.022,
      bodyGain: 0.86,
    };
  }
  if (kode.includes('ndong') || kode === 'tong') {
    return {
      attackFreq: 222,
      bodyFreq: 136,
      pitchDropSec: 0.048,
      decaySec: 0.32,
      mode2Ratio: 1.6,
      mode2Gain: 0.28,
      mode3Ratio: 2.2,
      mode3Gain: 0.12,
      woodResFreq: 255,
      woodResGain: 0.24,
      slapFreq: 1080,
      slapQ: 1.5,
      slapGain: 0.3,
      slapDurSec: 0.02,
      bodyGain: 0.8,
    };
  }
  if (kode.includes('tlong') || kode.includes('tlung') || kode === 'lung' || kode === 'lang') {
    const base = kode === 'lang' ? 124 : kode.includes('tlong') ? 132 : kode.includes('tlung') ? 156 : 168;
    return {
      attackFreq: base * 1.72,
      bodyFreq: base,
      pitchDropSec: 0.048,
      decaySec: 0.31,
      mode2Ratio: 1.6,
      mode2Gain: 0.3,
      mode3Ratio: 2.2,
      mode3Gain: 0.12,
      woodResFreq: base * 1.85,
      woodResGain: 0.22,
      slapFreq: 1420,
      slapQ: 1.5,
      slapGain: 0.36,
      slapDurSec: 0.022,
      bodyGain: 0.8,
      flamOffsetSec: kode.startsWith('tl') ? 0.015 : undefined,
    };
  }
  if (kode.includes('ndang')) {
    return {
      attackFreq: 178,
      bodyFreq: 102,
      pitchDropSec: 0.052,
      decaySec: 0.34,
      mode2Ratio: 1.59,
      mode2Gain: 0.26,
      mode3Ratio: 2.15,
      mode3Gain: 0.1,
      woodResFreq: 195,
      woodResGain: 0.22,
      slapFreq: 980,
      slapQ: 1.4,
      slapGain: 0.32,
      slapDurSec: 0.022,
      bodyGain: 0.84,
      flamOffsetSec: 0.015,
    };
  }

  // 2. Pukulan Kulit Kecil / Ketipung / Pited / Tamparan Tajam
  if (kode === 'tak') {
    return {
      attackFreq: 480,
      bodyFreq: 235,
      pitchDropSec: 0.018,
      decaySec: 0.08,
      mode2Ratio: 1.72,
      mode2Gain: 0.34,
      mode3Ratio: 2.38,
      mode3Gain: 0.2,
      woodResFreq: 520,
      woodResGain: 0.18,
      slapFreq: 2650,
      slapQ: 1.4,
      slapGain: 0.68,
      slapDurSec: 0.028,
      bodyGain: 0.58,
    };
  }
  if (kode === 'ket' || kode === 'kret') {
    return {
      attackFreq: 420,
      bodyFreq: 255,
      pitchDropSec: 0.015,
      decaySec: 0.065,
      mode2Ratio: 1.76,
      mode2Gain: 0.3,
      mode3Ratio: 2.42,
      mode3Gain: 0.18,
      woodResFreq: 490,
      woodResGain: 0.16,
      slapFreq: 2250,
      slapQ: 1.6,
      slapGain: 0.56,
      slapDurSec: 0.022,
      bodyGain: 0.52,
      flamOffsetSec: kode === 'kret' ? 0.022 : undefined,
    };
  }
  if (kode === 'plak') {
    return {
      attackFreq: 310,
      bodyFreq: 155,
      pitchDropSec: 0.026,
      decaySec: 0.15,
      mode2Ratio: 1.68,
      mode2Gain: 0.34,
      mode3Ratio: 2.32,
      mode3Gain: 0.18,
      woodResFreq: 380,
      woodResGain: 0.22,
      slapFreq: 1650,
      slapQ: 1.0,
      slapGain: 0.72,
      slapDurSec: 0.04,
      bodyGain: 0.66,
    };
  }
  if (kode === 'trang') {
    return {
      attackFreq: 360,
      bodyFreq: 205,
      pitchDropSec: 0.025,
      decaySec: 0.17,
      mode2Ratio: 1.74,
      mode2Gain: 0.36,
      mode3Ratio: 2.4,
      mode3Gain: 0.2,
      woodResFreq: 440,
      woodResGain: 0.22,
      slapFreq: 2450,
      slapQ: 1.2,
      slapGain: 0.64,
      slapDurSec: 0.034,
      bodyGain: 0.65,
      flamOffsetSec: 0.016,
    };
  }
  if (kode === 'tlok' || kode === 'tok' || kode === 'teg') {
    const base = kode === 'teg' ? 235 : kode === 'tok' ? 205 : 185;
    return {
      attackFreq: base * 1.6,
      bodyFreq: base,
      pitchDropSec: 0.02,
      decaySec: kode === 'teg' ? 0.075 : 0.11,
      mode2Ratio: 1.68,
      mode2Gain: 0.28,
      mode3Ratio: 2.28,
      mode3Gain: 0.14,
      woodResFreq: base * 1.9,
      woodResGain: 0.2,
      slapFreq: 1850,
      slapQ: 1.5,
      slapGain: 0.5,
      slapDurSec: 0.024,
      bodyGain: 0.62,
      flamOffsetSec: kode === 'tlok' ? 0.015 : undefined,
    };
  }
  if (kode === 'sut') {
    return {
      attackFreq: 280,
      bodyFreq: 175,
      pitchDropSec: 0.022,
      decaySec: 0.12,
      mode2Ratio: 1.7,
      mode2Gain: 0.25,
      mode3Ratio: 2.3,
      mode3Gain: 0.14,
      woodResFreq: 360,
      woodResGain: 0.16,
      slapFreq: 2100,
      slapQ: 0.9,
      slapGain: 0.68,
      slapDurSec: 0.045,
      bodyGain: 0.48,
    };
  }
  if (kode === 'dhet' || kode === 'ndak' || kode === 'hen' || kode === 'hut') {
    const base = kode === 'hut' ? 115 : kode === 'dhet' ? 126 : 155;
    return {
      attackFreq: base * 1.65,
      bodyFreq: base,
      pitchDropSec: 0.028,
      decaySec: 0.12,
      mode2Ratio: 1.64,
      mode2Gain: 0.24,
      mode3Ratio: 2.2,
      mode3Gain: 0.1,
      woodResFreq: base * 1.7,
      woodResGain: 0.18,
      slapFreq: 1250,
      slapQ: 1.4,
      slapGain: 0.38,
      slapDurSec: 0.024,
      bodyGain: 0.72,
    };
  }

  // Default pukulan kendhang seimbang
  return {
    attackFreq: 175,
    bodyFreq: 96,
    pitchDropSec: 0.055,
    decaySec: 0.3,
    mode2Ratio: 1.59,
    mode2Gain: 0.26,
    mode3Ratio: 2.16,
    mode3Gain: 0.11,
    woodResFreq: 200,
    woodResGain: 0.2,
    slapFreq: 950,
    slapQ: 1.4,
    slapGain: 0.34,
    slapDurSec: 0.025,
    bodyGain: 0.8,
  };
}

function triggerMetallicPercussion(
  ctx: BaseAudioContext,
  dest: AudioNode,
  startTime: number,
  vel: number
): void {
  const ratios = [1.0, 1.48, 2.13, 2.89, 3.65, 4.41];
  const baseFreq = 580;
  const dur = 0.22;

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(1400, startTime);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, startTime);
  env.gain.linearRampToValueAtTime(0.28 * vel, startTime + 0.003);
  env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

  hp.connect(env);
  env.connect(dest);

  ratios.forEach((r) => {
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(baseFreq * r, startTime);
    const g = ctx.createGain();
    g.gain.value = 1 / ratios.length;
    osc.connect(g);
    g.connect(hp);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  });

  // Shimmer noise transient
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = getNoiseBuffer(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(5200, startTime);
  bp.Q.value = 1.2;
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.22 * vel, startTime);
  nGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.09);
  noiseSrc.connect(bp);
  bp.connect(nGain);
  nGain.connect(dest);
  noiseSrc.start(startTime);
  noiseSrc.stop(startTime + 0.1);
}

function triggerSingleMembraneHit(
  ctx: BaseAudioContext,
  dest: AudioNode,
  spec: StrokeSpec,
  pitchScale: number,
  decayScale: number,
  startTime: number,
  vel: number
): void {
  const dur = Math.max(0.055, spec.decaySec * decayScale);
  const atkFreq = Math.max(35, spec.attackFreq * pitchScale);
  const bodyFreq = Math.max(32, spec.bodyFreq * pitchScale);

  // Soft-saturation stage untuk karakter hangat kulit & kayu
  const shaper = ctx.createWaveShaper();
  shaper.curve = getSoftClipCurve();
  shaper.oversample = '2x';
  shaper.connect(dest);

  // 1. Membran utama (mode fundamental 1.0)
  const oscMain = ctx.createOscillator();
  oscMain.type = 'sine';
  if (spec.pitchScoop) {
    const s = spec.pitchScoop;
    oscMain.frequency.setValueAtTime(bodyFreq * s.startRatio, startTime);
    oscMain.frequency.exponentialRampToValueAtTime(
      bodyFreq * s.peakRatio,
      startTime + s.peakAtSec
    );
    oscMain.frequency.exponentialRampToValueAtTime(bodyFreq * s.endRatio, startTime + dur * 0.85);
  } else {
    oscMain.frequency.setValueAtTime(atkFreq, startTime);
    oscMain.frequency.exponentialRampToValueAtTime(bodyFreq, startTime + spec.pitchDropSec);
  }

  const mainEnv = ctx.createGain();
  mainEnv.gain.setValueAtTime(0.0001, startTime);
  mainEnv.gain.linearRampToValueAtTime(spec.bodyGain * vel, startTime + 0.004);
  mainEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
  oscMain.connect(mainEnv);
  mainEnv.connect(shaper);
  oscMain.start(startTime);
  oscMain.stop(startTime + dur + 0.03);

  // 2. Mode membran sirkular ke-2 (~1.59x) & ke-3 (~2.14x) - memberi timbre gendang kulit nyata
  const oscMode2 = ctx.createOscillator();
  oscMode2.type = 'triangle';
  oscMode2.frequency.setValueAtTime(atkFreq * spec.mode2Ratio, startTime);
  oscMode2.frequency.exponentialRampToValueAtTime(
    bodyFreq * spec.mode2Ratio,
    startTime + spec.pitchDropSec * 0.9
  );
  const mode2Env = ctx.createGain();
  const mode2Dur = dur * 0.58;
  mode2Env.gain.setValueAtTime(0.0001, startTime);
  mode2Env.gain.linearRampToValueAtTime(spec.mode2Gain * vel, startTime + 0.003);
  mode2Env.gain.exponentialRampToValueAtTime(0.0001, startTime + mode2Dur);
  oscMode2.connect(mode2Env);
  mode2Env.connect(shaper);
  oscMode2.start(startTime);
  oscMode2.stop(startTime + mode2Dur + 0.02);

  const oscMode3 = ctx.createOscillator();
  oscMode3.type = 'sine';
  oscMode3.frequency.setValueAtTime(atkFreq * spec.mode3Ratio, startTime);
  oscMode3.frequency.exponentialRampToValueAtTime(
    bodyFreq * spec.mode3Ratio,
    startTime + spec.pitchDropSec * 0.65
  );
  const mode3Env = ctx.createGain();
  const mode3Dur = Math.min(0.11, dur * 0.35);
  mode3Env.gain.setValueAtTime(0.0001, startTime);
  mode3Env.gain.linearRampToValueAtTime(spec.mode3Gain * vel, startTime + 0.002);
  mode3Env.gain.exponentialRampToValueAtTime(0.0001, startTime + mode3Dur);
  oscMode3.connect(mode3Env);
  mode3Env.connect(shaper);
  oscMode3.start(startTime);
  oscMode3.stop(startTime + mode3Dur + 0.02);

  // 3. Resonansi tabung kayu (hollow jackfruit wood cavity)
  const woodOsc = ctx.createOscillator();
  woodOsc.type = 'triangle';
  woodOsc.frequency.setValueAtTime(spec.woodResFreq * pitchScale, startTime);
  const woodBp = ctx.createBiquadFilter();
  woodBp.type = 'bandpass';
  woodBp.frequency.setValueAtTime(spec.woodResFreq * pitchScale, startTime);
  woodBp.Q.value = 2.6;
  const woodEnv = ctx.createGain();
  const woodDur = Math.min(0.24, dur * 0.65);
  woodEnv.gain.setValueAtTime(0.0001, startTime);
  woodEnv.gain.linearRampToValueAtTime(spec.woodResGain * vel, startTime + 0.005);
  woodEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + woodDur);
  woodOsc.connect(woodBp);
  woodBp.connect(woodEnv);
  woodEnv.connect(shaper);
  woodOsc.start(startTime);
  woodOsc.stop(startTime + woodDur + 0.02);

  // 4. Transien tamparan kulit (filtered noise burst untuk sentuhan telapak/jari)
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = getNoiseBuffer(ctx);
  const slapFilter = ctx.createBiquadFilter();
  slapFilter.type = 'bandpass';
  // Pukulan lebih keras menghasilkan transien kulit sedikit lebih cerah
  slapFilter.frequency.setValueAtTime(
    spec.slapFreq * (0.88 + 0.24 * vel) * Math.pow(pitchScale, 0.45),
    startTime
  );
  slapFilter.Q.value = spec.slapQ;

  const slapEnv = ctx.createGain();
  slapEnv.gain.setValueAtTime(0.0001, startTime);
  slapEnv.gain.linearRampToValueAtTime(spec.slapGain * vel, startTime + 0.0018);
  slapEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + spec.slapDurSec);

  noiseSrc.connect(slapFilter);
  slapFilter.connect(slapEnv);
  slapEnv.connect(shaper);
  noiseSrc.start(startTime);
  noiseSrc.stop(startTime + spec.slapDurSec + 0.02);
}

export function synthesizeKendhangStroke(
  ctx: BaseAudioContext,
  dest: AudioNode,
  opts: KendhangSynthOptions
): void {
  const vel = Math.max(0.08, Math.min(1.15, opts.velocity ?? 0.85));
  const kode = (opts.kode ?? 'dhah').toLowerCase();
  const isMetallic =
    Boolean(opts.isMetallic) ||
    opts.timbreFamily === 'percussion_metallic' ||
    kode.includes('kecrek') ||
    kode.includes('ceng');

  if (isMetallic) {
    triggerMetallicPercussion(ctx, dest, opts.startTime, vel);
    return;
  }

  const spec = getStrokeSpec(kode);
  const { pitchScale, decayScale } = resolveInstrumentScale(
    opts.instrumentId,
    opts.timbreFamily
  );

  // Jika pukulan memiliki grace note/flam (kret, dlang, tlong, tlung, tlok, trang, dlong, ndang)
  if (spec.flamOffsetSec && spec.flamOffsetSec > 0) {
    const graceSpec: StrokeSpec = {
      ...spec,
      decaySec: spec.decaySec * 0.42,
      bodyGain: spec.bodyGain * 0.45,
      slapGain: spec.slapGain * 0.55,
      flamOffsetSec: undefined,
    };
    triggerSingleMembraneHit(
      ctx,
      dest,
      graceSpec,
      pitchScale * 1.12,
      decayScale * 0.7,
      opts.startTime,
      vel * 0.52
    );
    triggerSingleMembraneHit(
      ctx,
      dest,
      spec,
      pitchScale,
      decayScale,
      opts.startTime + spec.flamOffsetSec,
      vel
    );
    return;
  }

  triggerSingleMembraneHit(
    ctx,
    dest,
    spec,
    pitchScale,
    decayScale,
    opts.startTime,
    vel
  );
}
