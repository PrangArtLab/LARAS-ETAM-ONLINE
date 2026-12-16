import * as Tone from 'tone';
import {
  CATALOG_BY_ID,
  CatalogInstrument,
  resolveCatalogInstrument,
  TimbreProfile,
} from './instrumentCatalog';
import { synthesizeKendhangStroke } from './kendangSynth';

export type ArticulationType =
  | 'normal'
  | 'staccato'
  | 'staccatissimo'
  | 'tenuto'
  | 'legato'
  | 'accent'
  | 'marcato'
  | 'pizzicato'
  | 'tremolo'
  | 'trill'
  | 'muted_pitet'
  | 'sforzando';

export type DynamicMarking =
  | 'ppp'
  | 'pp'
  | 'p'
  | 'mp'
  | 'mf'
  | 'f'
  | 'ff'
  | 'fff';

export const DYNAMIC_VELOCITY_MAP: Record<DynamicMarking, number> = {
  ppp: 0.15,
  pp: 0.28,
  p: 0.42,
  mp: 0.56,
  mf: 0.7,
  f: 0.84,
  ff: 0.94,
  fff: 1.0,
};

export interface ScoreNoteEvent {
  instrumentId: string;
  pitch: string; // Contoh: "C4", "F#4", "G2"
  frequencyHz?: number; // Opsional: override frekuensi mikrotonal langsung dalam Hz
  duration: string | number; // Contoh: "4n", "8n", "2n" atau angka detik
  time: number; // Waktu mulai dalam detik
  velocity?: number; // 0.0 - 1.0 (opsional jika dynamic diisi)
  dynamic?: DynamicMarking; // Penanda dinamika partitur (ppp, pp, mf, ff, fff, dll.)
  detuneCents?: number; // Override mikrotonal (untuk laras Pelog/Slendro/Sampeq)
  articulation?: ArticulationType;
  slideFromPitch?: string; // Nada awal untuk glissando / portamento
  slideFromFreqHz?: number; // Opsional: frekuensi awal glissando langsung dalam Hz
  slideDuration?: number; // Durasi luncuran dalam detik (default: 0.08)
  crescendoToVelocity?: number; // Target velocity akhir untuk hairpin crescendo/decrescendo
  trillIntervalSemitones?: number; // Interval trill (default: 2 semitone / whole step)
}

export interface DirectScheduleParams {
  instrumentId: string;
  frequencyHz: number;
  durationSec: number;
  startTimeCtx: number;
  velocity?: number;
  dynamic?: DynamicMarking;
  articulation?: ArticulationType;
  slideFromFreqHz?: number;
  slideDurationSec?: number;
  crescendoToVelocity?: number;
  trillIntervalSemitones?: number;
  pan?: number;
  reverbSend?: number;
  isPercussion?: boolean;
  percussionLow?: boolean;
  percussionMetallic?: boolean;
  isGong?: boolean;
  isKenong?: boolean;
  isKempul?: boolean;
  isKethuk?: boolean;
  gregelDepthCents?: number;
  gregelRateHz?: number;
}

interface ResolvedExpression {
  effectiveDurationSec: number;
  effectiveVelocity: number;
  effectiveProfile: TimbreProfile;
  useSampler: boolean;
}

export class UniversalScoreAudioEngine {
  private samplers: Map<string, Tone.Sampler> = new Map();
  private samplerReady: Map<string, boolean> = new Map();
  private profileSynths: Map<TimbreProfile, Tone.PolySynth> = new Map();
  private monoGlideSynths: Map<TimbreProfile, Tone.MonoSynth> = new Map();
  private customDetunes: Map<string, number> = new Map();

  private masterLimiter: Tone.Limiter | null = null;
  private roomReverb: Tone.Reverb | null = null;
  private dryBus: Tone.Gain | null = null;
  private drumBus: AudioNode | null = null;
  private masterOutNode: AudioNode | null = null;
  private isStarted = false;

  // Setel ke URL CDN repo GitHub CC0 Anda (contoh: 'https://cdn.jsdelivr.net/gh/user/repo@main/samples/')
  public globalSampleBaseUrl = '';

  private initGraph(destinationNode?: AudioNode): void {
    if (typeof window === 'undefined') return;
    if (this.masterLimiter && this.roomReverb && this.dryBus) return;

    this.masterLimiter = new Tone.Limiter(-1.5);
    if (destinationNode) {
      this.masterOutNode = destinationNode;
      this.masterLimiter.connect(destinationNode);
    } else {
      this.masterLimiter.toDestination();
    }

    this.dryBus = new Tone.Gain(1).connect(this.masterLimiter);
    this.roomReverb = new Tone.Reverb({
      decay: 2.0,
      wet: 0.22,
    }).connect(this.masterLimiter);
  }

  private getOrCreateDrumBus(): AudioNode | null {
    if (typeof window === 'undefined') return null;
    if (this.drumBus) return this.drumBus;
    try {
      const toneCtx = Tone.getContext();
      const bus = toneCtx.createGain();
      bus.gain.value = 0.88;
      Tone.connect(bus, this.roomReverb ?? Tone.getDestination());
      this.drumBus = bus as unknown as AudioNode;
      return this.drumBus;
    } catch {
      return null;
    }
  }

  private triggerMembraneStrokeSafe(
    inst: CatalogInstrument,
    atToneTime: number,
    velocity: number
  ): void {
    const bus = this.getOrCreateDrumBus();
    const rawCtx = Tone.getContext().rawContext as BaseAudioContext;
    if (bus && rawCtx) {
      try {
        const safeTime = Math.max(rawCtx.currentTime, atToneTime);
        synthesizeKendhangStroke(rawCtx, bus, {
          kode: inst.timbreProfile === 'metal_percussion' ? inst.id : 'dhah',
          instrumentId: inst.id,
          timbreFamily: inst.timbreProfile,
          startTime: safeTime,
          velocity,
          isMetallic: inst.timbreProfile === 'metal_percussion',
        });
        return;
      } catch {
        // Jatuhkan ke PolySynth Tone.MembraneSynth di bawah
      }
    }
    const synth = this.profileSynths.get(inst.timbreProfile);
    synth?.triggerAttackRelease('C2', 0.25, atToneTime, velocity);
  }

  public attachHostAudio(ctx: AudioContext, destinationNode: AudioNode): void {
    if (typeof window === 'undefined') return;
    if (!this.masterLimiter) {
      Tone.setContext(ctx);
      this.initGraph(destinationNode);
      this.isStarted = true;
    } else if (this.masterOutNode !== destinationNode) {
      try {
        this.masterLimiter.disconnect();
      } catch {
        // Abaikan jika belum terhubung
      }
      this.masterOutNode = destinationNode;
      this.masterLimiter.connect(destinationNode);
    }
  }

  public async ensureAudioStarted(): Promise<void> {
    if (typeof window === 'undefined') return;
    try {
      await Tone.start();
      const ctx = Tone.getContext();
      if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
        await ctx.resume();
      }
    } catch {
      // Abaikan jika context belum bisa dibuka
    }
    this.initGraph();
    if (this.roomReverb) {
      await this.roomReverb.ready;
    }
    this.isStarted = true;
  }

  public setInstrumentTuning(instrumentId: string, detuneCents: number): void {
    this.customDetunes.set(instrumentId, detuneCents);
  }

  private resolveInst(instrumentId: string): CatalogInstrument | undefined {
    return CATALOG_BY_ID[instrumentId] ?? resolveCatalogInstrument(instrumentId);
  }

  private computeFinalFrequency(
    inst: CatalogInstrument,
    pitch: string,
    overrideDetuneCents?: number
  ): number {
    const transpose = inst.transposeSemitones ?? 0;
    const detune =
      overrideDetuneCents ??
      this.customDetunes.get(inst.id) ??
      inst.defaultDetuneCents ??
      0;

    return Tone.Frequency(pitch)
      .transpose(transpose + detune / 100)
      .toFrequency();
  }

  public async prepareInstrument(instrumentId: string): Promise<void> {
    if (typeof window === 'undefined') return;
    this.initGraph();
    const inst = this.resolveInst(instrumentId);
    if (!inst) return;

    // Jika sedang offline, jangan tunggu fetch sampler CDN — langsung gunakan sintesis fisik
    const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;

    if (inst.sampleFolder && inst.sampleMap && isOnline) {
      if (!this.samplers.has(inst.id)) {
        const baseUrl = inst.sampleFolder.startsWith('http')
          ? inst.sampleFolder
          : `${this.globalSampleBaseUrl}${inst.sampleFolder}`;

        await new Promise<void>((resolve) => {
          let settled = false;
          const finish = () => {
            if (!settled) {
              settled = true;
              resolve();
            }
          };
          const timeoutId = window.setTimeout(() => {
            if (!this.samplerReady.get(inst.id)) {
              this.samplerReady.set(inst.id, false);
            }
            finish();
          }, 2500);

          const sampler = new Tone.Sampler({
            urls: inst.sampleMap!,
            baseUrl,
            release: 1.2,
            onload: () => {
              window.clearTimeout(timeoutId);
              this.samplerReady.set(inst.id, true);
              finish();
            },
            onerror: () => {
              window.clearTimeout(timeoutId);
              this.samplerReady.set(inst.id, false);
              finish();
            },
          }).connect(this.roomReverb ?? Tone.getDestination());

          this.samplers.set(inst.id, sampler);
        });
      }
    }

    // Siapkan synth utama untuk profile instrumen
    if (!this.profileSynths.has(inst.timbreProfile)) {
      this.profileSynths.set(inst.timbreProfile, this.buildTimbreSynth(inst.timbreProfile));
    }

    // Siapkan juga profil cadangan untuk pizzicato, muted_pitet, dan kolotomik
    if (!this.profileSynths.has('plucked_guitar')) {
      this.profileSynths.set('plucked_guitar', this.buildTimbreSynth('plucked_guitar'));
    }
    if (!this.profileSynths.has('wood_percussion')) {
      this.profileSynths.set('wood_percussion', this.buildTimbreSynth('wood_percussion'));
    }
  }

  public prepareInstrumentSync(instrumentId: string): void {
    if (typeof window === 'undefined') return;
    this.initGraph();
    const inst = this.resolveInst(instrumentId);
    if (!inst) return;
    if (!this.profileSynths.has(inst.timbreProfile)) {
      this.profileSynths.set(inst.timbreProfile, this.buildTimbreSynth(inst.timbreProfile));
    }
    if (!this.profileSynths.has('plucked_guitar')) {
      this.profileSynths.set('plucked_guitar', this.buildTimbreSynth('plucked_guitar'));
    }
    if (!this.profileSynths.has('wood_percussion')) {
      this.profileSynths.set('wood_percussion', this.buildTimbreSynth('wood_percussion'));
    }
    if (inst.sampleFolder && inst.sampleMap && !this.samplers.has(inst.id)) {
      void this.prepareInstrument(inst.id);
    }
  }

  private getOrCreateGlideSynth(profile: TimbreProfile): Tone.MonoSynth {
    const targetOut = this.roomReverb ?? Tone.getDestination();
    if (!this.monoGlideSynths.has(profile)) {
      const mono = new Tone.MonoSynth({
        oscillator: { type: profile.includes('flute') ? 'sine' : 'sawtooth' },
        envelope: { attack: 0.06, decay: 0.2, sustain: 0.8, release: 0.35 },
        filterEnvelope: {
          attack: 0.05,
          decay: 0.2,
          sustain: 0.7,
          release: 0.3,
          baseFrequency: 400,
          octaves: 3,
        },
      }).connect(targetOut);
      this.monoGlideSynths.set(profile, mono);
    }
    return this.monoGlideSynths.get(profile)!;
  }

  /**
   * Memproses parameter ekspresi dan artikulasi menjadi durasi, dinamika, dan timbre efektif
   */
  public resolveExpression(ev: ScoreNoteEvent, inst: CatalogInstrument): ResolvedExpression {
    const baseDurSec =
      typeof ev.duration === 'number'
        ? Math.max(0.03, ev.duration)
        : Tone.Time(ev.duration).toSeconds();
    const baseVel =
      ev.velocity ?? (ev.dynamic ? DYNAMIC_VELOCITY_MAP[ev.dynamic] : 0.75);

    let effectiveDurationSec = baseDurSec;
    let effectiveVelocity = Math.max(0.05, Math.min(1.0, baseVel));
    let effectiveProfile = inst.timbreProfile;
    let useSampler = Boolean(this.samplerReady.get(inst.id) && this.samplers.has(inst.id));

    switch (ev.articulation) {
      case 'staccato':
        effectiveDurationSec = Math.max(0.05, baseDurSec * 0.4);
        break;

      case 'staccatissimo':
        effectiveDurationSec = Math.max(0.03, baseDurSec * 0.2);
        break;

      case 'tenuto':
        effectiveDurationSec = baseDurSec * 0.98;
        effectiveVelocity = Math.min(1.0, effectiveVelocity * 1.08);
        break;

      case 'legato':
        // Overlap 6% agar transisi nada menyambung tanpa celah hening
        effectiveDurationSec = baseDurSec * 1.06;
        break;

      case 'accent':
        effectiveVelocity = Math.min(1.0, effectiveVelocity * 1.3);
        break;

      case 'marcato':
        effectiveVelocity = Math.min(1.0, effectiveVelocity * 1.4);
        effectiveDurationSec = baseDurSec * 0.65;
        break;

      case 'pizzicato':
        if (effectiveProfile === 'bowed_string' || effectiveProfile === 'bowed_folk') {
          effectiveProfile = 'plucked_guitar';
          useSampler = false; // Gunakan timbre petik agar karakter pizzicato terdengar jelas
        }
        effectiveDurationSec = Math.min(baseDurSec, 0.35);
        break;

      case 'muted_pitet':
        // Simulasi teknik pitet (redam bilah gamelan) atau con sordino
        effectiveDurationSec = Math.min(baseDurSec * 0.35, 0.16);
        if (effectiveProfile === 'gamelan_bronze' || effectiveProfile === 'gamelan_gong') {
          effectiveProfile = 'wood_percussion';
          useSampler = false;
        }
        break;

      case 'sforzando':
        effectiveVelocity = 1.0;
        effectiveDurationSec = Math.max(0.08, baseDurSec * 0.75);
        break;

      case 'normal':
      default:
        break;
    }

    return {
      effectiveDurationSec,
      effectiveVelocity,
      effectiveProfile,
      useSampler,
    };
  }

  private buildTimbreSynth(profile: TimbreProfile): Tone.PolySynth {
    const connectTo = this.roomReverb ?? Tone.getDestination();

    switch (profile) {
      case 'piano_grand':
        return new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.008, decay: 1.4, sustain: 0.15, release: 1.2 },
        }).connect(connectTo);

      case 'piano_electric':
        return new Tone.PolySynth(Tone.FMSynth, {
          harmonicity: 2,
          modulationIndex: 1.5,
          envelope: { attack: 0.01, decay: 1.2, sustain: 0.2, release: 0.8 },
        }).connect(connectTo);

      case 'harpsichord':
        return new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'sawtooth' },
          envelope: { attack: 0.004, decay: 0.65, sustain: 0.05, release: 0.3 },
        }).connect(connectTo);

      case 'organ_pipe':
        return new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'sine' },
          envelope: { attack: 0.06, decay: 0.2, sustain: 0.9, release: 0.4 },
        }).connect(connectTo);

      case 'bowed_string':
        return new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'sawtooth' },
          envelope: { attack: 0.14, decay: 0.3, sustain: 0.75, release: 0.6 },
        }).connect(connectTo);

      case 'bowed_folk':
        return new Tone.PolySynth(Tone.FMSynth, {
          harmonicity: 1.5,
          modulationIndex: 2.2,
          oscillator: { type: 'sawtooth' },
          envelope: { attack: 0.12, decay: 0.25, sustain: 0.75, release: 0.45 },
        }).connect(connectTo);

      case 'plucked_guitar':
        return new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.006, decay: 0.9, sustain: 0.08, release: 0.6 },
        }).connect(connectTo);

      case 'plucked_lute':
        return new Tone.PolySynth(Tone.FMSynth, {
          harmonicity: 3.01,
          modulationIndex: 2.4,
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.005, decay: 1.35, sustain: 0.04, release: 1.1 },
          modulationEnvelope: { attack: 0.002, decay: 0.25, sustain: 0, release: 0.2 },
        }).connect(connectTo);

      case 'woodwind_flute':
        return new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'sine' },
          envelope: { attack: 0.08, decay: 0.2, sustain: 0.8, release: 0.35 },
        }).connect(connectTo);

      case 'woodwind_reed':
        return new Tone.PolySynth(Tone.FMSynth, {
          harmonicity: 2,
          modulationIndex: 3.2,
          oscillator: { type: 'square' },
          envelope: { attack: 0.06, decay: 0.2, sustain: 0.8, release: 0.3 },
        }).connect(connectTo);

      case 'mouth_organ':
        return new Tone.PolySynth(Tone.FMSynth, {
          harmonicity: 1.003,
          modulationIndex: 1.8,
          oscillator: { type: 'sawtooth' },
          envelope: { attack: 0.09, decay: 0.2, sustain: 0.85, release: 0.4 },
        }).connect(connectTo);

      case 'brass_horn':
        return new Tone.PolySynth(Tone.FMSynth, {
          harmonicity: 1,
          modulationIndex: 4.0,
          oscillator: { type: 'sawtooth' },
          envelope: { attack: 0.07, decay: 0.25, sustain: 0.75, release: 0.35 },
        }).connect(connectTo);

      case 'gamelan_bronze':
        return new Tone.PolySynth(Tone.FMSynth, {
          harmonicity: 2.756,
          modulationIndex: 5.2,
          oscillator: { type: 'sine' },
          envelope: { attack: 0.003, decay: 2.6, sustain: 0.06, release: 2.1 },
          modulationEnvelope: { attack: 0.004, decay: 0.7, sustain: 0, release: 0.6 },
        }).connect(connectTo);

      case 'gamelan_gong':
        return new Tone.PolySynth(Tone.FMSynth, {
          harmonicity: 1.414,
          modulationIndex: 4.5,
          oscillator: { type: 'sine' },
          envelope: { attack: 0.015, decay: 6.0, sustain: 0.12, release: 5.0 },
          modulationEnvelope: { attack: 0.04, decay: 2.2, sustain: 0.08, release: 2.0 },
        }).connect(connectTo);

      case 'wood_percussion':
        return new Tone.PolySynth(Tone.FMSynth, {
          harmonicity: 4.0,
          modulationIndex: 1.6,
          oscillator: { type: 'sine' },
          envelope: { attack: 0.003, decay: 0.55, sustain: 0.01, release: 0.4 },
        }).connect(connectTo);

      case 'membrane_drum':
        return new Tone.PolySynth(Tone.MembraneSynth, {
          pitchDecay: 0.045,
          octaves: 3.2,
          envelope: { attack: 0.002, decay: 0.38, sustain: 0, release: 0.25 },
        }).connect(connectTo);

      case 'metal_percussion':
        return new Tone.PolySynth(Tone.FMSynth, {
          harmonicity: 5.13,
          modulationIndex: 8.5,
          oscillator: { type: 'square' },
          envelope: { attack: 0.002, decay: 0.45, sustain: 0, release: 0.35 },
        }).connect(connectTo);

      case 'jews_harp':
        return new Tone.PolySynth(Tone.FMSynth, {
          harmonicity: 5.0,
          modulationIndex: 6.5,
          oscillator: { type: 'sawtooth' },
          envelope: { attack: 0.008, decay: 0.65, sustain: 0.1, release: 0.3 },
        }).connect(connectTo);

      case 'vocal_choir':
        return new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'sine' },
          envelope: { attack: 0.18, decay: 0.3, sustain: 0.85, release: 0.7 },
        }).connect(connectTo);

      case 'synth_lead':
      default:
        return new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'sawtooth' },
          envelope: { attack: 0.02, decay: 0.2, sustain: 0.6, release: 0.4 },
        }).connect(connectTo);
    }
  }

  /**
   * Memainkan satu nada (preview saat menulis/mengklik not di partitur atau modal katalog)
   */
  public async playSingleNote(
    instrumentId: string,
    pitch: string,
    duration: string = '4n',
    velocity: number = 0.8,
    articulation: ArticulationType = 'normal',
    overrideDetuneCents?: number
  ): Promise<void> {
    await this.ensureAudioStarted();
    const inst = this.resolveInst(instrumentId);
    if (!inst) return;

    await this.prepareInstrument(inst.id);
    const freq = this.computeFinalFrequency(inst, pitch, overrideDetuneCents);
    const expr = this.resolveExpression(
      { instrumentId: inst.id, pitch, duration, time: 0, velocity, articulation },
      inst
    );

    const now = Tone.now();
    if (expr.useSampler) {
      this.samplers
        .get(inst.id)!
        .triggerAttackRelease(freq, expr.effectiveDurationSec, now, expr.effectiveVelocity);
    } else if (
      expr.effectiveProfile === 'membrane_drum' ||
      expr.effectiveProfile === 'metal_percussion'
    ) {
      this.triggerMembraneStrokeSafe(inst, now + 0.005, expr.effectiveVelocity);
    } else {
      const synth = this.profileSynths.get(expr.effectiveProfile);
      synth?.triggerAttackRelease(
        freq,
        expr.effectiveDurationSec,
        now,
        expr.effectiveVelocity
      );
    }
  }

  /**
   * Memicu satu event terjadwal langsung ke waktu AudioContext host (untuk sinkronisasi mixer,
   * tuning mikrotonal Pelog/Slendro, play/pause/loop, serta seluruh artikulasi & kolotomik).
   */
  public triggerAtContextTime(params: DirectScheduleParams): void {
    if (typeof window === 'undefined') return;
    const inst = this.resolveInst(params.instrumentId) ?? CATALOG_BY_ID['saron_barung'];
    if (!inst) return;
    this.prepareInstrumentSync(inst.id);

    const startSec = Math.max(Tone.now(), params.startTimeCtx);
    const durSec = Math.max(0.04, params.durationSec);
    const targetFreq = Math.max(28, Math.min(8000, params.frequencyHz));

    const expr = this.resolveExpression(
      {
        instrumentId: inst.id,
        pitch: 'C4',
        frequencyHz: targetFreq,
        duration: durSec,
        time: 0,
        velocity: params.velocity ?? 0.78,
        dynamic: params.dynamic,
        articulation: params.articulation ?? 'normal',
        slideFromFreqHz: params.slideFromFreqHz,
        slideDuration: params.slideDurationSec,
        crescendoToVelocity: params.crescendoToVelocity,
        trillIntervalSemitones: params.trillIntervalSemitones,
      },
      inst
    );

    const triggerVoice = (
      profile: TimbreProfile,
      useSampler: boolean,
      freq: number,
      dur: number,
      at: number,
      vel: number
    ) => {
      if (useSampler && this.samplers.has(inst.id)) {
        this.samplers.get(inst.id)!.triggerAttackRelease(freq, dur, at, vel);
      } else if (profile === 'membrane_drum' || profile === 'metal_percussion') {
        this.triggerMembraneStrokeSafe(inst, at, vel);
      } else {
        const synth = this.profileSynths.get(profile);
        synth?.triggerAttackRelease(freq, dur, at, vel);
        // Efek ombak (acoustic beating) khas Gamelan Jawa untuk instrumen perunggu
        if (profile === 'gamelan_bronze' && !useSampler) {
          const ombakFreq = freq * Math.pow(2, 3.8 / 1200);
          synth?.triggerAttackRelease(ombakFreq, dur * 0.95, at, vel * 0.82);
        }
      }
    };

    // 1. TREMOLO
    if (params.articulation === 'tremolo') {
      const stepSec = Math.max(0.045, Math.min(0.09, durSec / 4));
      const steps = Math.max(2, Math.floor(durSec / stepSec));
      const startVel = expr.effectiveVelocity;
      const endVel = params.crescendoToVelocity ?? startVel;

      for (let i = 0; i < steps; i += 1) {
        const stepTime = startSec + i * stepSec;
        const progress = steps > 1 ? i / (steps - 1) : 0;
        const stepVel = Math.max(
          0.08,
          Math.min(1.0, (startVel + (endVel - startVel) * progress) * (i % 2 === 0 ? 1.0 : 0.86))
        );
        triggerVoice(
          expr.effectiveProfile,
          expr.useSampler,
          targetFreq,
          stepSec * 0.9,
          stepTime,
          stepVel
        );
      }
      return;
    }

    // 2. TRILL
    if (params.articulation === 'trill') {
      const stepSec = Math.max(0.055, Math.min(0.09, durSec / 4));
      const steps = Math.max(2, Math.floor(durSec / stepSec));
      const interval = params.trillIntervalSemitones ?? 2;
      const upperFreq = targetFreq * Math.pow(2, interval / 12);

      for (let i = 0; i < steps; i += 1) {
        const stepTime = startSec + i * stepSec;
        const freqToPlay = i % 2 === 0 ? targetFreq : upperFreq;
        triggerVoice(
          expr.effectiveProfile,
          expr.useSampler,
          freqToPlay,
          stepSec * 0.95,
          stepTime,
          expr.effectiveVelocity
        );
      }
      return;
    }

    // 3. GLISSANDO / PORTAMENTO
    if (params.slideFromFreqHz && params.slideFromFreqHz > 20) {
      const glideSec = params.slideDurationSec ?? Math.min(0.12, durSec * 0.35);
      const glideSynth = this.getOrCreateGlideSynth(inst.timbreProfile);
      glideSynth.triggerAttack(params.slideFromFreqHz, startSec, expr.effectiveVelocity);
      glideSynth.frequency.rampTo(targetFreq, glideSec, startSec);
      glideSynth.triggerRelease(startSec + expr.effectiveDurationSec);
      return;
    }

    // 4. NOT STANDAR & ARTIKULASI LAINNYA
    triggerVoice(
      expr.effectiveProfile,
      expr.useSampler,
      targetFreq,
      expr.effectiveDurationSec,
      startSec,
      expr.effectiveVelocity
    );

    // 5. AKSEN KOLOTOMIK GAMELAN (Gong, Kenong, Kempul, Kethuk)
    if (params.isGong) {
      this.prepareInstrumentSync('gong_ageng');
      const gongSynth = this.profileSynths.get('gamelan_gong');
      gongSynth?.triggerAttackRelease(Math.max(32, targetFreq / 4), 4.0, startSec, 0.72);
    }
    if (params.isKenong) {
      this.prepareInstrumentSync('kenong');
      this.profileSynths.get('gamelan_gong')?.triggerAttackRelease(targetFreq, 2.4, startSec, 0.54);
    }
    if (params.isKempul) {
      this.prepareInstrumentSync('kempul');
      this.profileSynths
        .get('gamelan_gong')
        ?.triggerAttackRelease(Math.max(40, targetFreq / 2), 2.1, startSec, 0.54);
    }
    if (params.isKethuk) {
      this.prepareInstrumentSync('kethuk');
      this.profileSynths
        .get('gamelan_bronze')
        ?.triggerAttackRelease(targetFreq * 1.12, 0.22, startSec, 0.42);
    }
  }

  /**
   * Menjadwalkan satu event not (termasuk tremolo, trill, glissando, dan crescendo)
   */
  private scheduleSingleEvent(
    ev: ScoreNoteEvent,
    inst: CatalogInstrument,
    onNoteTrigger?: (event: ScoreNoteEvent) => void
  ): number {
    const targetFreq = ev.frequencyHz ?? this.computeFinalFrequency(inst, ev.pitch, ev.detuneCents);
    const expr = this.resolveExpression(ev, inst);
    const totalSec =
      typeof ev.duration === 'number'
        ? Math.max(0.03, ev.duration)
        : Tone.Time(ev.duration).toSeconds();

    // 1. TREMOLO: Memecah durasi menjadi pukulan cepat 32n dengan opsi crescendo/decrescendo
    if (ev.articulation === 'tremolo') {
      const stepSec = Tone.Time('32n').toSeconds();
      const steps = Math.max(1, Math.floor(totalSec / stepSec));
      const startVel = expr.effectiveVelocity;
      const endVel = ev.crescendoToVelocity ?? startVel;

      for (let i = 0; i < steps; i++) {
        const stepTime = ev.time + i * stepSec;
        const progress = steps > 1 ? i / (steps - 1) : 0;
        const stepVel =
          (startVel + (endVel - startVel) * progress) * (i % 2 === 0 ? 1.0 : 0.86);

        Tone.getTransport().schedule((time) => {
          if (expr.useSampler) {
            this.samplers.get(inst.id)!.triggerAttackRelease(targetFreq, stepSec * 0.9, time, stepVel);
          } else {
            this.profileSynths
              .get(expr.effectiveProfile)
              ?.triggerAttackRelease(targetFreq, stepSec * 0.9, time, stepVel);
          }
          if (i === 0 && onNoteTrigger) {
            Tone.getDraw().schedule(() => onNoteTrigger(ev), time);
          }
        }, stepTime);
      }
      return ev.time + totalSec;
    }

    // 2. TRILL: Pergantian cepat antara nada utama dan nada atas (+1 atau +2 semitone)
    if (ev.articulation === 'trill') {
      const stepSec = Tone.Time('32n').toSeconds();
      const steps = Math.max(2, Math.floor(totalSec / stepSec));
      const interval = ev.trillIntervalSemitones ?? 2;
      const upperFreq = Tone.Frequency(targetFreq).transpose(interval).toFrequency();

      for (let i = 0; i < steps; i++) {
        const stepTime = ev.time + i * stepSec;
        const freqToPlay = i % 2 === 0 ? targetFreq : upperFreq;

        Tone.getTransport().schedule((time) => {
          if (expr.useSampler) {
            this.samplers
              .get(inst.id)!
              .triggerAttackRelease(freqToPlay, stepSec * 0.95, time, expr.effectiveVelocity);
          } else {
            this.profileSynths
              .get(expr.effectiveProfile)
              ?.triggerAttackRelease(freqToPlay, stepSec * 0.95, time, expr.effectiveVelocity);
          }
          if (i === 0 && onNoteTrigger) {
            Tone.getDraw().schedule(() => onNoteTrigger(ev), time);
          }
        }, stepTime);
      }
      return ev.time + totalSec;
    }

    // 3. GLISSANDO / PORTAMENTO: Meluncurkan nada dari slideFromPitch ke pitch utama
    if (ev.slideFromPitch || ev.slideFromFreqHz) {
      const startFreq =
        ev.slideFromFreqHz ??
        this.computeFinalFrequency(inst, ev.slideFromPitch!, ev.detuneCents);
      const glideSec = ev.slideDuration ?? Math.min(0.12, totalSec * 0.35);

      Tone.getTransport().schedule((time) => {
        const glideSynth = this.getOrCreateGlideSynth(inst.timbreProfile);
        glideSynth.triggerAttack(startFreq, time, expr.effectiveVelocity);
        glideSynth.frequency.rampTo(targetFreq, glideSec, time);
        glideSynth.triggerRelease(time + expr.effectiveDurationSec);

        if (onNoteTrigger) {
          Tone.getDraw().schedule(() => onNoteTrigger(ev), time);
        }
      }, ev.time);

      return ev.time + expr.effectiveDurationSec;
    }

    // 4. NOT STANDAR / STACCATO / LEGATO / ACCENT / PIZZICATO / PITET / CRESCENDO
    Tone.getTransport().schedule((time) => {
      if (expr.useSampler) {
        this.samplers
          .get(inst.id)!
          .triggerAttackRelease(
            targetFreq,
            expr.effectiveDurationSec,
            time,
            expr.effectiveVelocity
          );
      } else {
        const synth = this.profileSynths.get(expr.effectiveProfile);
        synth?.triggerAttackRelease(
          targetFreq,
          expr.effectiveDurationSec,
          time,
          expr.effectiveVelocity
        );
      }

      if (onNoteTrigger) {
        Tone.getDraw().schedule(() => onNoteTrigger(ev), time);
      }
    }, ev.time);

    return ev.time + expr.effectiveDurationSec;
  }

  /**
   * Memutar partitur lengkap multi-trek secara sinkron
   */
  public async playScore(
    events: ScoreNoteEvent[],
    bpm: number = 100,
    onNoteTrigger?: (event: ScoreNoteEvent) => void,
    onFinished?: () => void
  ): Promise<void> {
    await this.ensureAudioStarted();
    this.stop();

    const uniqueIds = Array.from(new Set(events.map((e) => e.instrumentId)));
    await Promise.all(uniqueIds.map((id) => this.prepareInstrument(id)));

    Tone.getTransport().bpm.value = bpm;
    let maxEndTime = 0;

    events.forEach((ev) => {
      const inst = this.resolveInst(ev.instrumentId);
      if (!inst) return;

      const end = this.scheduleSingleEvent(ev, inst, onNoteTrigger);
      if (end > maxEndTime) maxEndTime = end;
    });

    if (onFinished) {
      Tone.getTransport().schedule(() => {
        Tone.getDraw().schedule(() => onFinished(), Tone.now());
      }, maxEndTime + 0.4);
    }

    Tone.getTransport().start();
  }

  public releaseAllActive(): void {
    if (typeof window === 'undefined') return;
    this.samplers.forEach((s) => s.releaseAll());
    this.profileSynths.forEach((s) => s.releaseAll());
    this.monoGlideSynths.forEach((s) => s.triggerRelease());
  }

  public stop(): void {
    if (typeof window === 'undefined') return;
    try {
      Tone.getTransport().stop();
      Tone.getTransport().cancel();
    } catch {
      // Abaikan bila transport belum aktif
    }
    this.releaseAllActive();
  }
}

export const universalAudioEngine = new UniversalScoreAudioEngine();
