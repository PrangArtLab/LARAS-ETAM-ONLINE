import {
  CellAddress,
  InstrumentType,
  MixerChannelState,
  MixerStateMap,
  Score,
  TuningMap,
} from '../model/types';
import { getInstrumentCatalogEntry } from '../notasi/midiInstruments';
import { DEFAULT_TUNING } from '../notasi/tuning';
import { PlaybackEvent, PlaybackPlan } from './scheduler';
import { sharedWebMidiOutput } from './webMidiOutput';
import {
  KENDHANG_AUDIO_SAMPLES,
  KENDHANG_SAMPLE_FALLBACKS,
  resolveKendhangAudioFile,
} from '../notasi/kridhamardawaPlaybackBridge';
import { synthesizeKendhangStroke } from '../audio/kendangSynth';
import { ArticulationType, DYNAMIC_VELOCITY_MAP } from '../audio/AudioEngine';
import { resolveCatalogInstrument } from '../audio/instrumentCatalog';
import {
  computeHumanizeOffsets,
  mapInstrumentToSampleKey,
  ROUND_ROBIN_COUNT,
  SampleBankStatusSnapshot,
  SampleInstrumentKey,
  sharedSampleBank,
} from '../audio/sampleBank';

export const DEFAULT_CHANNEL_CONFIG: MixerChannelState = {
  volume: 0.82,
  pan: 0,
  mute: false,
  solo: false,
  reverbSend: 0.18,
  soundProfile: 'sampel',
};

export const DEFAULT_MIXER_STATE: MixerStateMap = {
  balungan: { volume: 0.88, pan: -0.15, mute: false, solo: false, reverbSend: 0.18, soundProfile: 'sampel' },
  bonangan: { volume: 0.8, pan: 0.2, mute: false, solo: false, reverbSend: 0.18, soundProfile: 'sampel' },
  gambangan: { volume: 0.72, pan: -0.35, mute: false, solo: false, reverbSend: 0.15, soundProfile: 'sampel' },
  gendheran: { volume: 0.78, pan: 0.3, mute: false, solo: false, reverbSend: 0.2, soundProfile: 'sampel' },
  sitheran: { volume: 0.7, pan: 0.4, mute: false, solo: false, reverbSend: 0.2, soundProfile: 'sampel' },
  rebaban: { volume: 0.76, pan: -0.25, mute: false, solo: false, reverbSend: 0.22, soundProfile: 'sampel' },
  kendhangan: { volume: 0.85, pan: 0, mute: false, solo: false, reverbSend: 0.12, soundProfile: 'sampel' },
  vokal: { volume: 0.68, pan: 0, mute: false, solo: false, reverbSend: 0.22, soundProfile: 'sampel' },
};

export function getMixerChannelState(
  mixer: MixerStateMap,
  inst: InstrumentType | string
): MixerChannelState {
  return mixer[inst] ?? DEFAULT_CHANNEL_CONFIG;
}

export interface PlaybackCallbacks {
  onActiveEvent?: (addr: CellAddress | null) => void;
  onProgress?: (currentSec: number, totalSec: number, peakDb: number, clipping: boolean) => void;
  onEnded?: () => void;
}

export interface StartPlaybackOptions {
  loop?: boolean;
  tuning?: TuningMap;
  resumeFromOffsetSec?: number;
  callbacks?: PlaybackCallbacks;
}

function createPendopoImpulseResponse(ctx: BaseAudioContext): AudioBuffer {
  const duration = 1.35;
  const length = Math.floor(ctx.sampleRate * duration);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch += 1) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i += 1) {
      const decay = Math.pow(1 - i / length, 2.7);
      const raw = (Math.random() * 2 - 1) * decay * 0.42;
      // Redam frekuensi tinggi seperti ruang pendopo kayu alami
      lp = lp * 0.45 + raw * 0.55;
      data[i] = lp;
    }
  }
  return impulse;
}

export class GamelanAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private wetBus: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private mixer: MixerStateMap = JSON.parse(JSON.stringify(DEFAULT_MIXER_STATE)) as MixerStateMap;
  private masterVolume = 0.85;
  private tuning: TuningMap = DEFAULT_TUNING;
  private customSamples = new Map<string, AudioBuffer>();
  private kendhangWavBuffers = new Map<string, AudioBuffer>();
  private kendhangWavLoading = new Map<string, Promise<AudioBuffer | null>>();
  private kendhangSampleBaseUrl = 'samples/kendang/';
  private webMidiOutEnabled = false;
  private rrCounters = new Map<string, number>();

  private activeVoices = new Map<
    string,
    { stopAt: (time: number, fadeSec: number) => void }
  >();
  private gongStoppers: Array<(time: number, fadeSec: number) => void> = [];

  private schedulerTimer: number | null = null;
  private pendingUiTimers = new Set<number>();
  private plan: PlaybackPlan | null = null;
  private nextEventIdx = 0;
  private startCtxTime = 0;
  private pausedOffsetSec = 0;
  private isPausedFlag = false;
  private isRunning = false;
  private loopFlag = false;
  private playSessionToken = 0;
  private gestureUnlockBound = false;
  private callbacks: PlaybackCallbacks = {};
  private timeData = new Float32Array(256);

  private bindGestureUnlocker(): void {
    if (this.gestureUnlockBound || typeof window === 'undefined') return;
    this.gestureUnlockBound = true;
    const unlock = () => {
      if (this.ctx && (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted')) {
        void this.ctx.resume().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  private ensureContext(): AudioContext {
    this.bindGestureUnlocker();
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;

      // Kompresor halus di master untuk merekatkan dinamika ansambel
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 3;
      comp.knee.value = 6;
      comp.attack.value = 0.01;
      comp.release.value = 0.25;

      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -1.1;
      limiter.ratio.value = 20;
      limiter.knee.value = 0;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.1;

      const dryGain = this.ctx.createGain();
      dryGain.gain.value = 1;
      this.wetBus = this.ctx.createGain();
      this.wetBus.gain.value = 1;
      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.85;
      const convolver = this.ctx.createConvolver();
      convolver.buffer = createPendopoImpulseResponse(this.ctx);

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;

      this.masterGain.connect(comp);
      comp.connect(limiter);
      limiter.connect(dryGain);
      dryGain.connect(this.analyser);

      this.wetBus.connect(convolver);
      convolver.connect(wetGain);
      wetGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private async ensureContextReady(): Promise<AudioContext> {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
      try {
        await ctx.resume();
      } catch {
        // Browser belum mengizinkan resume; lanjutkan agar fallback tetap jalan
      }
    }
    return ctx;
  }

  public getSampleBankStatus(): SampleBankStatusSnapshot {
    return sharedSampleBank.getStatusSnapshot();
  }

  public subscribeSampleBankStatus(
    listener: (snap: SampleBankStatusSnapshot) => void
  ): () => void {
    return sharedSampleBank.subscribe(listener);
  }


  public setKendhangSampleBaseUrl(baseUrl: string): void {
    this.kendhangSampleBaseUrl = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  }

  public registerKendhangWavBuffer(kendhangKode: string, buffer: AudioBuffer): void {
    this.kendhangWavBuffers.set(kendhangKode.toLowerCase(), buffer);
  }

  private resolvePrimaryKendhangKey(kendhangKode?: string): string {
    const raw = (kendhangKode ?? 'dhah').toLowerCase();
    if (KENDHANG_AUDIO_SAMPLES[raw]) return raw;
    return KENDHANG_SAMPLE_FALLBACKS[raw] ?? 'dhah';
  }

  public async ensureKendhangWavSamples(
    ctx: BaseAudioContext,
    kodes?: Iterable<string>
  ): Promise<void> {
    if (typeof fetch !== 'function') return;
    const targets = kodes ? Array.from(kodes) : Object.keys(KENDHANG_AUDIO_SAMPLES);
    const primaryKeys = new Set<string>(targets.map((k) => this.resolvePrimaryKendhangKey(k)));

    const baseEnv =
      (typeof import.meta !== 'undefined' &&
        (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL) ||
      './';
    const normalizedRoot = baseEnv.endsWith('/') ? baseEnv : `${baseEnv}/`;

    await Promise.all(
      Array.from(primaryKeys).map(async (primaryKey) => {
        if (this.kendhangWavBuffers.has(primaryKey)) return;
        const existingPromise = this.kendhangWavLoading.get(primaryKey);
        if (existingPromise) {
          await existingPromise;
          return;
        }
        const fileName = resolveKendhangAudioFile(primaryKey);
        if (!fileName) return;

        const url = `${normalizedRoot}${this.kendhangSampleBaseUrl}${encodeURIComponent(fileName)}`;
        const promise = (async (): Promise<AudioBuffer | null> => {
          const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
          const timeoutId =
            typeof window !== 'undefined' && controller
              ? window.setTimeout(() => controller.abort(), 2500)
              : null;
          try {
            const res = await fetch(url, controller ? { signal: controller.signal } : undefined);
            if (!res.ok) return null;
            const contentType = res.headers.get('content-type') ?? '';
            if (contentType.includes('text/html')) return null;
            const arr = await res.arrayBuffer();
            const decoded = await ctx.decodeAudioData(arr);
            this.kendhangWavBuffers.set(primaryKey, decoded);
            return decoded;
          } catch {
            return null;
          } finally {
            if (timeoutId !== null) window.clearTimeout(timeoutId);
            this.kendhangWavLoading.delete(primaryKey);
          }
        })();

        this.kendhangWavLoading.set(primaryKey, promise);
        await promise;
      })
    );
  }

  public async prepareSamplesForScore(score: Score): Promise<void> {
    if (typeof window === 'undefined') return;
    const ctx = this.ensureContext();
    await Promise.all([
      sharedSampleBank.prepareScoreSamples(score, ctx),
      this.ensureKendhangWavSamples(ctx),
    ]);
  }

  public setVolume(vol: number): void {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.02);
    }
  }

  public setMixerState(mixer: MixerStateMap): void {
    this.mixer = mixer;
  }

  public setTuning(tuning: TuningMap): void {
    this.tuning = tuning;
  }

  public setWebMidiOutEnabled(enabled: boolean): void {
    this.webMidiOutEnabled = enabled;
  }

  public getPausedState(): { isPaused: boolean; offsetSec: number } {
    return { isPaused: this.isPausedFlag, offsetSec: this.pausedOffsetSec };
  }

  public async uploadCustomSample(inst: InstrumentType | string, file: File): Promise<void> {
    const ctx = this.ensureContext();
    const buf = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(buf);
    this.customSamples.set(inst, decoded);
  }

  public removeCustomSample(inst: InstrumentType | string): void {
    this.customSamples.delete(inst);
  }

  public hasCustomSample(inst: InstrumentType | string): boolean {
    return this.customSamples.has(inst);
  }

  private nextRoundRobin(key: string): number {
    const prev = this.rrCounters.get(key) ?? 0;
    const next = (prev + 1) % ROUND_ROBIN_COUNT;
    this.rrCounters.set(key, next);
    return prev;
  }

  public async previewSingleNote(
    freqHz: number,
    mods: string[] = [],
    instrument: InstrumentType = 'balungan',
    catalogInstrumentId?: string,
    articulation: ArticulationType = 'normal',
    kendhangKode?: string
  ): Promise<void> {
    const ctx = await this.ensureContextReady();
    if (!this.masterGain) return;
    const cat = getInstrumentCatalogEntry(instrument);
    const resolvedCatId = catalogInstrumentId ?? resolveCatalogInstrument(instrument)?.id;
    const sampleKey = mapInstrumentToSampleKey(instrument, resolvedCatId, cat.timbreFamily);

    const loads: Promise<unknown>[] = [sharedSampleBank.ensureInstrumentSamples(sampleKey, ctx)];
    if (sampleKey === 'kendang' || kendhangKode || cat.isPercussion) {
      loads.push(this.ensureKendhangWavSamples(ctx, kendhangKode ? [kendhangKode] : ['dhah']));
    }
    await Promise.all(loads);

    const now = ctx.currentTime + 0.015;
    const ev: PlaybackEvent = {
      startTimeSec: 0,
      durationSec: 0.72,
      frequencyHz: freqHz,
      instrument,
      catalogInstrumentId: resolvedCatId,
      timbreFamily: cat.timbreFamily,
      gmProgram: cat.gmProgram,
      isPercussion: cat.isPercussion || Boolean(kendhangKode),
      percussionMidiNote: cat.percussionMidiNote,
      kendhangKode,
      isGong: mods.includes('G') || mods.includes('S0') || mods.includes('S9') || mods.includes('SG'),
      isKenong: mods.includes('N') || mods.includes('SJ'),
      isKempul: mods.includes('P'),
      isKethuk: mods.includes('='),
      articulation,
    };
    this.triggerEvent(ctx, this.masterGain, ev, now, this.wetBus ?? undefined);
    if (this.webMidiOutEnabled) {
      sharedWebMidiOutput.sendEvent({
        channel: cat.midiChannel ?? 0,
        gmProgram: cat.gmProgram,
        isPercussion: cat.isPercussion,
        freqHz,
        durationSec: 0.5,
        percussionNote: cat.percussionMidiNote,
      });
    }
  }

  public async start(plan: PlaybackPlan, opts: StartPlaybackOptions = {}): Promise<void> {
    const token = ++this.playSessionToken;
    this.clearTimerOnly();
    this.plan = plan;
    this.loopFlag = Boolean(opts.loop);
    if (opts.tuning) this.tuning = opts.tuning;
    this.callbacks = opts.callbacks ?? {};
    const offset = opts.resumeFromOffsetSec ?? 0;
    this.isPausedFlag = false;

    const ctx = await this.ensureContextReady();
    if (token !== this.playSessionToken) return;

    // Muat seluruh sampel instrumen & kendhang WAV yang dipakai sebelum menjadwalkan tick
    const sampleKeys = new Set<SampleInstrumentKey>();
    for (const ev of plan.events) {
      if (ev.isMetronome) continue;
      sampleKeys.add(mapInstrumentToSampleKey(ev.instrument, ev.catalogInstrumentId, ev.timbreFamily));
      if (ev.isGong) sampleKeys.add('gong');
      if (ev.isKenong) sampleKeys.add('kenong');
      if (ev.isKempul) sampleKeys.add('kempul');
      if (ev.isKethuk) sampleKeys.add('kendang');
    }

    const preloadTasks: Promise<unknown>[] = Array.from(sampleKeys).map((k) =>
      sharedSampleBank.ensureInstrumentSamples(k, ctx)
    );
    if (sampleKeys.has('kendang')) {
      const usedKodes = plan.events
        .map((e) => e.kendhangKode)
        .filter((k): k is string => Boolean(k));
      preloadTasks.push(
        this.ensureKendhangWavSamples(ctx, usedKodes.length > 0 ? usedKodes : undefined)
      );
    }
    await Promise.all(preloadTasks);
    if (token !== this.playSessionToken) return;

    this.isRunning = true;
    this.nextEventIdx = plan.events.findIndex((e) => e.startTimeSec >= offset);
    if (this.nextEventIdx < 0) this.nextEventIdx = 0;
    this.startCtxTime = ctx.currentTime - offset;

    this.schedulerTimer = window.setInterval(() => this.tick(), 25);
  }

  public pause(): void {
    this.playSessionToken += 1;
    if (!this.isRunning || !this.ctx) return;
    this.pausedOffsetSec = Math.max(0, this.ctx.currentTime - this.startCtxTime);
    this.isPausedFlag = true;
    this.isRunning = false;
    this.clearTimerOnly();
    this.fadeAllActive(0.05);
  }

  public stop(): void {
    this.playSessionToken += 1;
    this.isRunning = false;
    this.isPausedFlag = false;
    this.pausedOffsetSec = 0;
    this.clearTimerOnly();
    this.fadeAllActive(0.2);
    this.callbacks.onActiveEvent?.(null);
  }

  private clearTimerOnly(): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.pendingUiTimers.forEach((id) => window.clearTimeout(id));
    this.pendingUiTimers.clear();
  }

  private fadeAllActive(fadeSec: number): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.activeVoices.forEach((v) => v.stopAt(now, fadeSec));
    this.activeVoices.clear();
    this.gongStoppers.forEach((fn) => fn(now, fadeSec));
    this.gongStoppers = [];
  }

  private tick(): void {
    if (!this.isRunning || !this.ctx || !this.masterGain || !this.plan) return;
    const now = this.ctx.currentTime;
    const elapsed = now - this.startCtxTime;
    const lookaheadEnd = elapsed + 0.1;

    while (
      this.nextEventIdx < this.plan.events.length &&
      this.plan.events[this.nextEventIdx].startTimeSec <= lookaheadEnd
    ) {
      const ev = this.plan.events[this.nextEventIdx];
      const scheduledTime = this.startCtxTime + ev.startTimeSec;
      this.triggerEvent(
        this.ctx,
        this.masterGain,
        ev,
        Math.max(now, scheduledTime),
        this.wetBus ?? undefined
      );

      if (this.webMidiOutEnabled && !ev.isMetronome) {
        const delayMs = Math.max(0, (scheduledTime - now) * 1000);
        const timerId = window.setTimeout(() => {
          this.pendingUiTimers.delete(timerId);
          if (this.isRunning) {
            sharedWebMidiOutput.sendEvent({
              channel: ev.midiChannel ?? 0,
              gmProgram: ev.gmProgram ?? 11,
              isPercussion: Boolean(ev.isPercussion),
              freqHz: ev.frequencyHz,
              durationSec: ev.durationSec,
              percussionNote: ev.percussionMidiNote,
            });
          }
        }, delayMs);
        this.pendingUiTimers.add(timerId);
      }

      if (ev.address) {
        const delayMs = Math.max(0, (scheduledTime - now) * 1000);
        const addr = ev.address;
        const timerId = window.setTimeout(() => {
          this.pendingUiTimers.delete(timerId);
          if (this.isRunning) this.callbacks.onActiveEvent?.(addr);
        }, delayMs);
        this.pendingUiTimers.add(timerId);
      }

      this.nextEventIdx += 1;
    }

    let peak = 0;
    if (this.analyser) {
      this.analyser.getFloatTimeDomainData(this.timeData);
      for (let i = 0; i < this.timeData.length; i += 1) {
        const a = Math.abs(this.timeData[i]);
        if (a > peak) peak = a;
      }
    }
    const peakDb = peak > 0.0001 ? 20 * Math.log10(peak) : -60;
    this.callbacks.onProgress?.(
      Math.min(elapsed, this.plan.totalDurationSec),
      this.plan.totalDurationSec,
      peakDb,
      peakDb > -1.0
    );

    if (elapsed >= this.plan.totalDurationSec) {
      if (this.loopFlag) {
        this.nextEventIdx = 0;
        this.startCtxTime = now;
      } else {
        this.stop();
        this.callbacks.onEnded?.();
      }
    }
  }

  private playBufferVoice(
    ctx: BaseAudioContext,
    dest: AudioNode,
    sampleKey: SampleInstrumentKey,
    freqHz: number,
    startTime: number,
    durationSec: number,
    velocity01: number,
    articulation: ArticulationType = 'normal',
    opts?: {
      rrIndex?: number;
      kendangKode?: string;
      slideFromFreqHz?: number;
      slideDurationSec?: number;
      customBuffer?: AudioBuffer;
      isNaturalDecayInstrument?: boolean;
      playbackRateScale?: number;
    }
  ): (t: number, fade: number) => void {
    const rrIdx = opts?.rrIndex ?? this.nextRoundRobin(sampleKey);
    const entry = opts?.customBuffer
      ? {
          buffer: opts.customBuffer,
          rootFreqHz: 261.63,
          loopable: false,
          source: 'external' as const,
        }
      : sharedSampleBank.getOrCreateSampleEntry(
          ctx,
          sampleKey,
          velocity01,
          rrIdx,
          opts?.kendangKode
        );

    const src = ctx.createBufferSource();
    src.buffer = entry.buffer;

    const safeFreq = Math.max(24, Math.min(8000, freqHz));
    const targetRate =
      sampleKey === 'kendang'
        ? Math.max(0.55, Math.min(1.65, opts?.playbackRateScale ?? 1.0))
        : Math.max(0.2, Math.min(4.5, safeFreq / entry.rootFreqHz));

    if (opts?.slideFromFreqHz && opts.slideFromFreqHz > 20 && sampleKey !== 'kendang') {
      const startRate = Math.max(0.2, Math.min(4.5, opts.slideFromFreqHz / entry.rootFreqHz));
      const glideDur = Math.max(0.03, opts.slideDurationSec ?? Math.min(0.14, durationSec * 0.35));
      src.playbackRate.setValueAtTime(startRate, startTime);
      src.playbackRate.exponentialRampToValueAtTime(targetRate, startTime + glideDur);
    } else {
      src.playbackRate.setValueAtTime(targetRate, startTime);
    }

    const env = ctx.createGain();
    let outNode: AudioNode = env;

    // Filter lembut untuk teknik redam (muted_pitet) atau pizzicato
    if (articulation === 'muted_pitet' || articulation === 'pizzicato') {
      const damper = ctx.createBiquadFilter();
      damper.type = 'lowpass';
      damper.frequency.setValueAtTime(articulation === 'muted_pitet' ? 1350 : 2100, startTime);
      src.connect(damper);
      damper.connect(env);
    } else {
      src.connect(env);
    }
    outNode.connect(dest);

    let effectiveDur = Math.max(0.05, durationSec);
    let attackSec = 0.005;
    let releaseFadeSec = 0.14;
    let ampGain = Math.max(0.06, Math.min(1.25, velocity01));

    if (articulation === 'staccato') {
      effectiveDur = Math.max(0.06, durationSec * 0.42);
      releaseFadeSec = 0.045;
    } else if (articulation === 'staccatissimo') {
      effectiveDur = Math.max(0.04, durationSec * 0.24);
      releaseFadeSec = 0.03;
    } else if (articulation === 'legato') {
      attackSec = 0.022;
      effectiveDur = durationSec * 1.08;
      releaseFadeSec = 0.12;
    } else if (articulation === 'muted_pitet') {
      effectiveDur = Math.min(0.16, durationSec * 0.35);
      releaseFadeSec = 0.04;
    } else if (articulation === 'pizzicato') {
      effectiveDur = Math.min(durationSec, 0.32);
      releaseFadeSec = 0.08;
    } else if (articulation === 'accent') {
      ampGain = Math.min(1.3, ampGain * 1.24);
    } else if (articulation === 'marcato') {
      ampGain = Math.min(1.35, ampGain * 1.32);
      effectiveDur = Math.max(0.1, durationSec * 0.72);
    } else if (articulation === 'sforzando') {
      ampGain = Math.min(1.35, ampGain * 1.35);
    }

    // Instrumen pukul alami (gamelan, piano, gitar, kendang) biarkan beresonansi natural kecuali distaccato/redam
    const letNaturalRing =
      (opts?.isNaturalDecayInstrument ?? !entry.loopable) &&
      articulation !== 'staccato' &&
      articulation !== 'staccatissimo' &&
      articulation !== 'muted_pitet' &&
      articulation !== 'pizzicato';

    const scaledBufDur = entry.buffer.duration / targetRate;
    const playLen = letNaturalRing
      ? Math.max(effectiveDur + releaseFadeSec, scaledBufDur)
      : effectiveDur + releaseFadeSec;

    if (
      entry.loopable &&
      entry.loopStartSec !== undefined &&
      entry.loopEndSec !== undefined &&
      playLen > scaledBufDur - 0.15
    ) {
      src.loop = true;
      src.loopStart = entry.loopStartSec;
      src.loopEnd = entry.loopEndSec;
    }

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(ampGain, startTime + attackSec);

    if (!letNaturalRing) {
      const holdUntil = Math.max(startTime + attackSec + 0.01, startTime + effectiveDur);
      env.gain.setValueAtTime(ampGain, holdUntil);
      env.gain.exponentialRampToValueAtTime(0.0001, holdUntil + releaseFadeSec);
      src.start(startTime);
      src.stop(holdUntil + releaseFadeSec + 0.03);
    } else {
      const endStop = startTime + playLen;
      env.gain.setValueAtTime(ampGain, Math.max(startTime + attackSec + 0.02, endStop - 0.12));
      env.gain.exponentialRampToValueAtTime(0.0001, endStop);
      src.start(startTime);
      src.stop(endStop + 0.03);
    }

    return (t: number, fade: number) => {
      try {
        const stopAtTime = Math.max(startTime + 0.005, t);
        env.gain.cancelScheduledValues(stopAtTime);
        env.gain.setValueAtTime(Math.max(0.0001, ampGain * 0.75), stopAtTime);
        env.gain.exponentialRampToValueAtTime(0.0001, stopAtTime + fade);
        src.stop(stopAtTime + fade + 0.02);
      } catch {
        // Abaikan jika suara sudah selesai
      }
    };
  }

  private triggerEvent(
    ctx: BaseAudioContext,
    destination: AudioNode,
    ev: PlaybackEvent,
    startTime: number,
    wetDestination?: AudioNode,
    offlineTrackMap?: Map<string, { stopAt: (t: number, f: number) => void }>,
    offlineGongs?: Array<(t: number, f: number) => void>
  ): void {
    const anySolo = Object.values(this.mixer).some((ch) => ch?.solo);
    const ch = getMixerChannelState(this.mixer, ev.instrument);
    if (!ev.isMetronome && (ch.mute || (anySolo && !ch.solo))) {
      return;
    }

    const isLiveSession = !offlineTrackMap;
    // Humanize ringan pada live playback (±4 ms timing, ±5% velocity)
    const humanize = isLiveSession && !ev.isMetronome ? computeHumanizeOffsets() : { timingJitterSec: 0, velocityScale: 1 };
    const effectiveStart = Math.max(ctx.currentTime, startTime + humanize.timingJitterSec);

    const trackGain = ctx.createGain();
    trackGain.gain.value = ev.isMetronome
      ? ev.metronomeAccent === 'strong'
        ? 0.45
        : ev.metronomeAccent === 'medium'
        ? 0.34
        : 0.22
      : Math.max(0.05, Math.min(1.5, ch.volume * (ev.gainMultiplier ?? 1) * humanize.velocityScale));

    let outRoute: AudioNode = trackGain;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = ev.isMetronome ? 0 : ch.pan;
      trackGain.connect(panner);
      outRoute = panner;
    }
    outRoute.connect(destination);

    if (!ev.isMetronome && wetDestination && (ch.reverbSend ?? 0) > 0.005) {
      const sendGain = ctx.createGain();
      sendGain.gain.value = Math.max(0, Math.min(1, ch.reverbSend * this.masterVolume));
      outRoute.connect(sendGain);
      sendGain.connect(wetDestination);
    }

    // Metronom berbasis AudioBuffer klik kayu (zero oscillator)
    if (ev.isMetronome) {
      const clickBuf = sharedSampleBank.getMetronomeClickBuffer(ctx, ev.metronomeAccent ?? 'soft');
      const src = ctx.createBufferSource();
      src.buffer = clickBuf;
      src.connect(trackGain);
      src.start(Math.max(ctx.currentTime, startTime));
      return;
    }

    const family = ev.timbreFamily ?? getInstrumentCatalogEntry(ev.instrument).timbreFamily;
    const sampleKey = mapInstrumentToSampleKey(ev.instrument, ev.catalogInstrumentId, family);
    const needsChoke =
      sampleKey === 'saron' ||
      sampleKey === 'peking' ||
      sampleKey === 'slenthem' ||
      sampleKey === 'bonang' ||
      sampleKey === 'gambang';

    const voiceMap = offlineTrackMap ?? this.activeVoices;
    const gongList = offlineGongs ?? this.gongStoppers;

    if (needsChoke && voiceMap.has(ev.instrument)) {
      voiceMap.get(ev.instrument)!.stopAt(effectiveStart, 0.042);
    }

    if (ev.isSuwuk) {
      gongList.forEach((fn) => fn(effectiveStart, 0.22));
      gongList.length = 0;
    }

    const baseDynVel = ev.dynamic ? DYNAMIC_VELOCITY_MAP[ev.dynamic] : 0.78;
    const noteVel = Math.max(
      0.12,
      Math.min(1.0, baseDynVel * (ev.gainMultiplier ?? 1) * humanize.velocityScale)
    );
    const articulation = ev.articulation ?? 'normal';

    // 1. Sampel kustom unggahan pengguna (jika ada)
    const customBuf = this.customSamples.get(ev.instrument);
    if (customBuf) {
      const stopper = this.playBufferVoice(
        ctx,
        trackGain,
        sampleKey,
        ev.frequencyHz,
        effectiveStart,
        ev.durationSec,
        noteVel,
        articulation,
        { customBuffer: customBuf }
      );
      if (needsChoke) voiceMap.set(ev.instrument, { stopAt: stopper });
      return;
    }

    // 2. Perkusi / Kendhang berbasis 16 sampel WAV Kridhamardawa (fallback ke sintesis/sampleBank)
    if (
      ev.isPercussion ||
      family.startsWith('percussion_') ||
      ev.instrument === 'kendhangan' ||
      sampleKey === 'kendang'
    ) {
      const instDescriptor = `${ev.catalogInstrumentId ?? ''} ${ev.instrument}`.toLowerCase();
      if (family === 'percussion_metallic' && !resolveKendhangAudioFile(ev.kendhangKode)) {
        synthesizeKendhangStroke(ctx, trackGain, {
          kode: instDescriptor,
          instrumentId: ev.catalogInstrumentId ?? ev.instrument,
          timbreFamily: family,
          startTime: effectiveStart,
          velocity: noteVel,
          isMetallic: true,
        });
        return;
      }

      const kode = (ev.kendhangKode ?? 'dhah').toLowerCase();
      const primaryKey = this.resolvePrimaryKendhangKey(kode);
      const wavBuf = this.kendhangWavBuffers.get(primaryKey);
      const kendangSizeRate =
        instDescriptor.includes('ketipung') ||
        instDescriptor.includes('rebana') ||
        instDescriptor.includes('darbuka') ||
        instDescriptor.includes('bongo')
          ? 1.28
          : instDescriptor.includes('ageng') ||
            instDescriptor.includes('bedug') ||
            instDescriptor.includes('babon') ||
            instDescriptor.includes('taiko')
          ? 0.8
          : 1.0;

      const stopper = this.playBufferVoice(
        ctx,
        trackGain,
        'kendang',
        110,
        effectiveStart,
        ev.durationSec,
        noteVel,
        articulation,
        {
          kendangKode: wavBuf ? primaryKey : kode,
          customBuffer: wavBuf,
          isNaturalDecayInstrument: true,
          playbackRateScale: kendangSizeRate,
        }
      );
      if (needsChoke) voiceMap.set(ev.instrument, { stopAt: stopper });
      return;
    }

    // 3. Tremolo & Trill menggunakan round-robin sampel berurutan
    if (articulation === 'tremolo' || articulation === 'trill') {
      const stepSec = Math.max(0.05, Math.min(0.09, ev.durationSec / 4));
      const steps = Math.max(2, Math.floor(ev.durationSec / stepSec));
      const interval = ev.trillIntervalSemitones ?? 2;
      const upperFreq = ev.frequencyHz * Math.pow(2, interval / 12);
      const startVel = noteVel;
      const endVel = ev.crescendoToVelocity ?? startVel;

      for (let i = 0; i < steps; i += 1) {
        const at = effectiveStart + i * stepSec;
        const progress = steps > 1 ? i / (steps - 1) : 0;
        const stepVel = Math.max(
          0.12,
          Math.min(1.0, (startVel + (endVel - startVel) * progress) * (i % 2 === 0 ? 1.0 : 0.88))
        );
        const f = articulation === 'trill' && i % 2 === 1 ? upperFreq : ev.frequencyHz;
        this.playBufferVoice(ctx, trackGain, sampleKey, f, at, stepSec * 0.95, stepVel, 'normal');
      }
      return;
    }

    // 4. Instrumen Melodik & Harmoni berbasis Sampel Pelog/Slendro/Diatonis
    const freqs = ev.kempyungFreqHz ? [ev.frequencyHz, ev.kempyungFreqHz] : [ev.frequencyHz];
    const stoppers: Array<(t: number, fade: number) => void> = [];
    freqs.forEach((f, idx) => {
      const st = this.playBufferVoice(
        ctx,
        trackGain,
        sampleKey,
        f,
        effectiveStart,
        ev.durationSec,
        idx === 0 ? noteVel : noteVel * 0.78,
        articulation,
        {
          slideFromFreqHz: idx === 0 ? ev.slideFromFreqHz : undefined,
          slideDurationSec: ev.slideDurationSec,
        }
      );
      stoppers.push(st);
    });

    if (needsChoke) {
      voiceMap.set(ev.instrument, {
        stopAt: (t, fade) => stoppers.forEach((fn) => fn(t, fade)),
      });
    }

    // 5. Kolotomik Gamelan (Gong, Kenong, Kempul, Kethuk) menggunakan sampel instrumen asli
    if (ev.isGong) {
      const gSt = this.playBufferVoice(
        ctx,
        trackGain,
        'gong',
        Math.max(32, ev.frequencyHz / 4),
        effectiveStart,
        4.6,
        Math.max(0.65, noteVel),
        'normal',
        { isNaturalDecayInstrument: true }
      );
      gongList.push(gSt);
    }
    if (ev.isKenong) {
      this.playBufferVoice(
        ctx,
        trackGain,
        'kenong',
        ev.frequencyHz,
        effectiveStart,
        2.6,
        noteVel * 0.78,
        'normal',
        { isNaturalDecayInstrument: true }
      );
    }
    if (ev.isKempul) {
      this.playBufferVoice(
        ctx,
        trackGain,
        'kempul',
        Math.max(40, ev.frequencyHz / 2),
        effectiveStart,
        2.4,
        noteVel * 0.76,
        'normal',
        { isNaturalDecayInstrument: true }
      );
    }
    if (ev.isKethuk) {
      const ketWav = this.kendhangWavBuffers.get('ket');
      this.playBufferVoice(
        ctx,
        trackGain,
        'kendang',
        110,
        effectiveStart,
        0.24,
        noteVel * 0.6,
        'muted_pitet',
        { kendangKode: 'ket', customBuffer: ketWav, isNaturalDecayInstrument: true }
      );
    }
  }

  public async renderPlanOffline(
    plan: PlaybackPlan,
    sampleRate: 44100 | 48000,
    mixerOverride?: MixerStateMap
  ): Promise<AudioBuffer> {
    const prevMixer = this.mixer;
    if (mixerOverride) this.mixer = mixerOverride;

    const totalDur = Math.max(0.5, plan.totalDurationSec);
    const frameCount = Math.ceil(totalDur * sampleRate);
    const offline = new OfflineAudioContext(2, frameCount, sampleRate);

    // Siapkan seluruh sampel di OfflineAudioContext sebelum penjadwalan
    const sampleKeys = new Set<SampleInstrumentKey>();
    for (const ev of plan.events) {
      if (ev.isMetronome) continue;
      sampleKeys.add(mapInstrumentToSampleKey(ev.instrument, ev.catalogInstrumentId, ev.timbreFamily));
      if (ev.isGong) sampleKeys.add('gong');
      if (ev.isKenong) sampleKeys.add('kenong');
      if (ev.isKempul) sampleKeys.add('kempul');
      if (ev.isKethuk) sampleKeys.add('kendang');
    }
    await Promise.all([
      ...Array.from(sampleKeys).map((k) => sharedSampleBank.ensureInstrumentSamples(k, offline)),
      ...(sampleKeys.has('kendang') ? [this.ensureKendhangWavSamples(offline)] : []),
    ]);

    const master = offline.createGain();
    master.gain.value = 0.85;

    const comp = offline.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    comp.knee.value = 6;
    comp.attack.value = 0.01;
    comp.release.value = 0.25;

    const limiter = offline.createDynamicsCompressor();
    limiter.threshold.value = -1.2;
    limiter.ratio.value = 20;
    limiter.knee.value = 0;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.1;

    master.connect(comp);
    comp.connect(limiter);
    limiter.connect(offline.destination);

    const offlineWetBus = offline.createGain();
    offlineWetBus.gain.value = 1;
    const offlineConvolver = offline.createConvolver();
    offlineConvolver.buffer = createPendopoImpulseResponse(offline);
    const offlineWetGain = offline.createGain();
    offlineWetGain.gain.value = 0.85;
    offlineWetBus.connect(offlineConvolver);
    offlineConvolver.connect(offlineWetGain);
    offlineWetGain.connect(offline.destination);

    const trackMap = new Map<string, { stopAt: (t: number, f: number) => void }>();
    const gongList: Array<(t: number, f: number) => void> = [];

    for (const ev of plan.events) {
      this.triggerEvent(offline, master, ev, ev.startTimeSec, offlineWetBus, trackMap, gongList);
    }

    const rendered = await offline.startRendering();
    this.mixer = prevMixer;
    return rendered;
  }
}

export const sharedAudioEngine = new GamelanAudioEngine();
