import {
  CellAddress,
  CustomNotationPack,
  InstrumentType,
  LayerNumber,
  PlaybackDictionary,
  Score,
  TuningMap,
} from '../model/types';
import { getEffectiveSistemNada } from '../model/migration';
import {
  getMetronomeAccentPattern,
  MetronomeAccentLevel,
} from '../model/timeSignature';
import {
  resolveEffectiveSectionTimeSignature,
  resolveSectionNotation,
} from '../model/notationContext';
import { getTokenBeatWeight } from '../model/validation';
import { getNoteFrequency, DEFAULT_TUNING } from '../notasi/tuning';
import { getInstrumentCatalogEntry } from '../notasi/midiInstruments';
import { resolveCustomGlyph } from '../notasi/customNotation';
import {
  KRIDHAMARDAWA_SYMBOL_MAPPINGS,
  resolveKendhangAudioFile,
} from '../notasi/kridhamardawaPlaybackBridge';
import { getDynamicGainMultiplier, resolveBarAccidentals } from '../notasi/teoriAngka';
import { resolveCatalogInstrument } from '../audio/instrumentCatalog';
import type {
  ArticulationType,
  DynamicMarking as EngineDynamicMarking,
} from '../audio/AudioEngine';
import type { ExpressionMarking, DynamicMarking } from '../model/types';

export type LoopMode = 'none' | 'score' | 'section' | 'gongan' | 'selection';

export interface PlaybackEvent {
  startTimeSec: number;
  durationSec: number;
  frequencyHz: number;
  kempyungFreqHz?: number;
  gainMultiplier?: number;
  instrument: InstrumentType;
  catalogInstrumentId?: string;
  timbreFamily?: string;
  gmProgram?: number;
  midiChannel?: number;
  isPercussion?: boolean;
  percussionMidiNote?: number;
  isGong?: boolean;
  isKenong?: boolean;
  isKempul?: boolean;
  isKethuk?: boolean;
  isSuwuk?: boolean;
  isMetronome?: boolean;
  metronomeAccent?: MetronomeAccentLevel;
  kendhangKode?: string;
  audioFile?: string;
  gregelDepthCents?: number;
  gregelRateHz?: number;
  customWavDataUrl?: string;
  dynamic?: EngineDynamicMarking;
  articulation?: ArticulationType;
  slideFromFreqHz?: number;
  slideDurationSec?: number;
  crescendoToVelocity?: number;
  trillIntervalSemitones?: number;
  address?: CellAddress;
}

function mapExpressionToArticulation(
  ekspresi?: ExpressionMarking,
  legato?: boolean
): ArticulationType {
  switch (ekspresi) {
    case 'staccato':
    case 'staccatissimo':
    case 'tenuto':
    case 'legato':
    case 'accent':
    case 'marcato':
    case 'pizzicato':
    case 'tremolo':
    case 'trill':
    case 'muted_pitet':
    case 'sforzando':
      return ekspresi;
    default:
      return legato ? 'legato' : 'normal';
  }
}

function mapDynamicToEngine(dinamik?: DynamicMarking): EngineDynamicMarking | undefined {
  if (!dinamik || dinamik === 'cresc' || dinamik === 'decresc') return undefined;
  return dinamik;
}

export interface TimeSigMarker {
  timeSec: number;
  pembilang: number;
  penyebut: number;
}

export interface PlaybackPlan {
  events: PlaybackEvent[];
  totalDurationSec: number;
  timeSignatureChanges: TimeSigMarker[];
}

export interface BuildPlanOptions {
  startSectionIdx?: number;
  startGatraIdx?: number;
  onlySectionIdx?: number;
  onlyGonganAt?: {
    bagianIdx: number;
    instrumenIdx: number;
    startGatraIdx: number;
    endGatraIdx: number;
  };
  onlySelectedCells?: CellAddress[];
  implicitBentukKolotomik?: boolean;
  iramaMultiplier?: boolean;
  countInBeats?: number;
  includeMetronome?: boolean;
  tuning?: TuningMap;
  dictionary?: PlaybackDictionary;
  customPacks?: CustomNotationPack[];
}

export function buildPlaybackPlan(score: Score, opts: BuildPlanOptions = {}): PlaybackPlan {
  const tuning = opts.tuning ?? DEFAULT_TUNING;
  const customPacks = opts.customPacks ?? score.embeddedCustomPacks ?? [];
  const dict: PlaybackDictionary = opts.dictionary ?? {
    andheganPauseSec: 1.5,
    iramaMultipliers: { I: 1, II: 2, III: 4, IV: 8 },
    lambatFactor: 0.78,
    cepatFactor: 1.25,
  };

  const selectedSet = opts.onlySelectedCells
    ? new Set(
        opts.onlySelectedCells.map(
          (a) => `${a.bagianIdx}:${a.instrumenIdx}:${a.gatraIdx}:${a.selIdx}`
        )
      )
    : null;

  const events: PlaybackEvent[] = [];
  const timeSignatureChanges: TimeSigMarker[] = [];
  let lastSigKey = '';
  let cursorSec = 0;

  const baseBpm = Math.max(20, Math.min(260, score.tempo || 60));
  const countInBeats = opts.countInBeats ?? 0;
  if (countInBeats > 0) {
    const beatSec = 60 / baseBpm;
    for (let c = 0; c < countInBeats; c += 1) {
      events.push({
        startTimeSec: cursorSec,
        durationSec: 0.12,
        frequencyHz: c === 0 ? 1100 : 820,
        instrument: 'balungan',
        isMetronome: true,
        metronomeAccent: c === 0 ? 'strong' : 'soft',
      });
      cursorSec += beatSec;
    }
  }

  score.bagian.forEach((bag, bi) => {
    if (opts.onlySectionIdx !== undefined && bi !== opts.onlySectionIdx) return;
    if (opts.startSectionIdx !== undefined && bi < opts.startSectionIdx) return;
    if (opts.onlyGonganAt && opts.onlyGonganAt.bagianIdx !== bi) return;

    const secNotasi = resolveSectionNotation(score, bag);
    const isAngkaSec = secNotasi === 'angka';
    const applyImplicitKolotomik = Boolean(opts.implicitBentukKolotomik) && !isAngkaSec;

    let currentLaras = bag.laras ?? score.laras;
    let currentSistem = getEffectiveSistemNada(score, bi);
    let currentPathet = bag.pathet ?? score.pathet;
    const activeIrama = bag.irama ?? score.irama ?? 'I';
    const iramaFactor =
      opts.iramaMultiplier === false || isAngkaSec
        ? 1
        : dict.iramaMultipliers[activeIrama] ?? 1;

    let currentBpm = bag.tempo ?? baseBpm;
    const maxGatras = Math.max(1, ...bag.instrumen.map((ins) => ins.gatra.length));

    const primaryTrack = bag.instrumen[0];
    const startGatra =
      bi === (opts.startSectionIdx ?? 0) && opts.startGatraIdx ? opts.startGatraIdx : 0;

    const gatraVisitOrder: number[] = [];
    let repeatStart = -1;
    const repeatDone = new Set<number>();
    let gi = startGatra;
    let safety = 0;

    while (gi < maxGatras && safety < 1000) {
      safety += 1;
      if (
        opts.onlyGonganAt &&
        (gi < opts.onlyGonganAt.startGatraIdx || gi > opts.onlyGonganAt.endGatraIdx)
      ) {
        gi += 1;
        continue;
      }

      gatraVisitOrder.push(gi);

      const gtr = primaryTrack?.gatra[gi];
      let hasOpen = gtr?.garisBirama === 'ulang_buka';
      let hasClose = gtr?.garisBirama === 'ulang_tutup';
      let hasBackToS = false;
      gtr?.sel.forEach((cell) => {
        const tok = cell.lapisan?.[1];
        if (!tok) return;
        if (tok.mod?.includes('ULANG-BUKA') || tok.kode === 'ULANG-BUKA') hasOpen = true;
        if (tok.mod?.includes('ULANG-TUTUP') || tok.kode === 'ULANG-TUTUP') hasClose = true;
        if (tok.kode === 'O' || tok.mod?.includes('O')) hasBackToS = true;
      });

      if (hasOpen && repeatStart < 0) {
        repeatStart = gi;
      }
      if (hasClose && repeatStart >= 0 && !repeatDone.has(gi)) {
        repeatDone.add(gi);
        gi = repeatStart;
        continue;
      }
      if (hasBackToS && !repeatDone.has(10000 + gi)) {
        repeatDone.add(10000 + gi);
        gi = 0;
        continue;
      }

      gi += 1;
    }

    // Alokasi channel MIDI dinamis per instrumen (lewati Channel 9 = 10 1-based untuk perkusi)
    let nextMelodicCh = 0;
    const trackChannels = bag.instrumen.map((ins) => {
      const cat = getInstrumentCatalogEntry(ins.jenis);
      const isPerc = ins.midiConfig?.isPercussion ?? cat.isPercussion;
      if (isPerc) return 9;
      if (ins.midiConfig?.midiChannel !== undefined) return ins.midiConfig.midiChannel;
      const assigned = nextMelodicCh;
      nextMelodicCh = nextMelodicCh === 8 ? 10 : Math.min(15, nextMelodicCh + 1);
      return assigned;
    });

    const lastTrackFreqByInst = new Map<string, number>();
    const trackDynamicLevel = new Map<string, number>();
    const lastNoteEventByTrackKey = new Map<
      string,
      { event: PlaybackEvent; derajat: number; oktaf: number }
    >();
    const lastPendingTieByTrackKey = new Map<string, boolean>();

    for (const gIdx of gatraVisitOrder) {
      const refGatra = primaryTrack?.gatra[gIdx];
      const tempoGatra =
        bag.instrumen.map((ins) => ins.gatra[gIdx]).find((g) => g?.tempoOverride && g.tempoOverride >= 10) ??
        refGatra;
      if (tempoGatra?.tempoOverride && tempoGatra.tempoOverride >= 10) {
        currentBpm = Math.max(10, Math.min(240, tempoGatra.tempoOverride));
      }
      const scaleGatra =
        bag.instrumen
          .map((ins) => ins.gatra[gIdx])
          .find((g) => g && (g.larasOverride || g.pathetOverride !== undefined || g.sistemNadaOverride)) ??
        refGatra;
      if (scaleGatra?.larasOverride) {
        currentLaras = scaleGatra.larasOverride;
        if (!scaleGatra.sistemNadaOverride) {
          currentSistem = scaleGatra.larasOverride === 'slendro' ? 'slendro' : 'pelog';
        }
      }
      if (scaleGatra?.sistemNadaOverride) {
        currentSistem = scaleGatra.sistemNadaOverride;
      }
      if (scaleGatra?.pathetOverride !== undefined && !isAngkaSec) {
        currentPathet = scaleGatra.pathetOverride;
      }
      const effSpec = resolveEffectiveSectionTimeSignature(score, bag, refGatra);
      const sigKey = `${effSpec.pembilang}/${effSpec.penyebut}`;
      if (sigKey !== lastSigKey) {
        lastSigKey = sigKey;
        timeSignatureChanges.push({
          timeSec: cursorSec,
          pembilang: effSpec.pembilang,
          penyebut: effSpec.penyebut,
        });
      }

      const accentPattern = getMetronomeAccentPattern(effSpec);
      const maxCells = Math.max(
        1,
        ...bag.instrumen.map((ins) => ins.gatra[gIdx]?.sel.length ?? 4)
      );

      for (let si = 0; si < maxCells; si += 1) {
        let cellWeight = 1;
        let pauseHereSec = 0;
        let suwukHere = false;
        let fermataScale = 1;

        for (const ins of bag.instrumen) {
          const tok = ins.gatra[gIdx]?.sel[si]?.lapisan?.[1];
          if (!tok) continue;
          if (tok.tipe === 'nada' || tok.tipe === 'sela') {
            cellWeight = getTokenBeatWeight(tok) || 1;
          }
          if (tok.ekspresi === 'fermata') {
            fermataScale = 1.75;
          }
          if (tok.kode === 'D' || tok.mod?.includes('D')) {
            currentBpm = Math.max(24, currentBpm * dict.lambatFactor);
          }
          if (tok.kode === 'H' || tok.mod?.includes('H')) {
            currentBpm = Math.min(240, currentBpm * dict.cepatFactor);
          }
          if (tok.kode === 'A' || tok.mod?.includes('A')) {
            pauseHereSec = dict.andheganPauseSec;
          }
          if (tok.kode === 'F' || tok.mod?.includes('F')) {
            suwukHere = true;
          }
          break;
        }

        // Pada birama berpenyebut 8 tanpa J/K, tiap sel mewakili 1/8 ketukan (0.5 quarter note)
        const baseDenomScale = effSpec.penyebut === 8 ? 0.5 : effSpec.penyebut === 2 ? 2 : 1;
        const beatDurationSec =
          (60 / currentBpm) * iramaFactor * cellWeight * baseDenomScale * fermataScale;

        if (opts.includeMetronome) {
          const accent = accentPattern[si] ?? 'soft';
          events.push({
            startTimeSec: cursorSec,
            durationSec: 0.08,
            frequencyHz: accent === 'strong' ? 1120 : accent === 'medium' ? 920 : 680,
            instrument: 'balungan',
            isMetronome: true,
            metronomeAccent: accent,
          });
        }

        bag.instrumen.forEach((ins, ii) => {
          const cellKey = `${bi}:${ii}:${gIdx}:${si}`;
          if (selectedSet && !selectedSet.has(cellKey)) return;

          const gtr = ins.gatra[gIdx];
          if (!gtr || gtr.istirahatPenuh) {
            lastPendingTieByTrackKey.set(`${ins.id}:0:1`, false);
            lastPendingTieByTrackKey.set(`${ins.id}:1:1`, false);
            return;
          }
          const cat = getInstrumentCatalogEntry(ins.jenis);
          const midiCfg = ins.midiConfig;
          const timbreFamily = midiCfg?.timbreFamily ?? cat.timbreFamily;
          const isPerc = midiCfg?.isPercussion ?? cat.isPercussion;
          const gmProgram = midiCfg?.gmProgram ?? cat.gmProgram;
          const midiChannel = trackChannels[ii];
          const octShift = midiCfg?.octaveTranspose ?? cat.octaveTranspose;

          const barAccidentals = resolveBarAccidentals(gtr.sel, 1);
          const cellList = [gtr.sel[si], gtr.selKiri?.[si]];

          cellList.forEach((cell, handIdx) => {
            if (!cell) return;
            ([1, 2, 3, 4] as LayerNumber[]).forEach((ly) => {
              const tok = cell.lapisan?.[ly];
              if (!tok) return;

              const glyph = resolveCustomGlyph(tok.customGlyph, customPacks, score);
              const extraCents =
                glyph?.audioAction.type === 'cent_shift' ? glyph.audioAction.centShift ?? 0 : 0;
              const dynGain = getDynamicGainMultiplier(tok.dinamik);
              const catalogInstrumentId =
                ins.catalogInstrumentId ?? resolveCatalogInstrument(ins.jenis)?.id;
              const articulation = mapExpressionToArticulation(tok.ekspresi, tok.legato);
              const engineDynamic = mapDynamicToEngine(tok.dinamik);

              const trackKey = `${ins.id}:${handIdx}:${ly}`;
              let hairpinEndVel: number | undefined;
              if (tok.dinamik === 'cresc') {
                const prevLevel = trackDynamicLevel.get(trackKey) ?? 0.65;
                hairpinEndVel = Math.min(1.0, prevLevel + 0.25);
                trackDynamicLevel.set(trackKey, hairpinEndVel);
              } else if (tok.dinamik === 'decresc') {
                const prevLevel = trackDynamicLevel.get(trackKey) ?? 0.85;
                hairpinEndVel = Math.max(0.2, prevLevel - 0.25);
                trackDynamicLevel.set(trackKey, hairpinEndVel);
              } else if (tok.dinamik) {
                trackDynamicLevel.set(trackKey, Math.min(1.0, dynGain * 0.72));
              }

              if (tok.tipe === 'kendhang' || isPerc) {
                const rawKode = tok.kode ?? (tok.derajat ? String(tok.derajat) : 'dhah');
                const symSpec = KRIDHAMARDAWA_SYMBOL_MAPPINGS[rawKode];
                const resolvedKode = symSpec?.kendhangKode ?? rawKode.toLowerCase();
                const resolvedAudioFile = symSpec?.audioFile ?? resolveKendhangAudioFile(resolvedKode);
                events.push({
                  startTimeSec: cursorSec,
                  durationSec: 0.25,
                  frequencyHz: 110,
                  gainMultiplier: dynGain,
                  instrument: ins.jenis,
                  catalogInstrumentId,
                  timbreFamily,
                  gmProgram,
                  midiChannel: 9,
                  isPercussion: true,
                  percussionMidiNote: cat.percussionMidiNote ?? 60,
                  kendhangKode: resolvedKode,
                  ...(resolvedAudioFile ? { audioFile: resolvedAudioFile } : {}),
                  dynamic: engineDynamic,
                  articulation,
                  address: {
                    bagianIdx: bi,
                    instrumenIdx: ii,
                    gatraIdx: gIdx,
                    selIdx: si,
                    barisTangan: handIdx === 1 ? 'kiri' : 'kanan',
                  },
                });
                return;
              }

              if (tok.tipe === 'kustom' && glyph?.audioAction.type === 'custom_wav' && glyph.audioAction.wavDataUrl) {
                events.push({
                  startTimeSec: cursorSec,
                  durationSec: Math.max(0.25, beatDurationSec),
                  frequencyHz: 261.63,
                  gainMultiplier: dynGain,
                  instrument: ins.jenis,
                  catalogInstrumentId,
                  timbreFamily,
                  gmProgram,
                  midiChannel,
                  customWavDataUrl: glyph.audioAction.wavDataUrl,
                  dynamic: engineDynamic,
                  articulation,
                  address: {
                    bagianIdx: bi,
                    instrumenIdx: ii,
                    gatraIdx: gIdx,
                    selIdx: si,
                    barisTangan: handIdx === 1 ? 'kiri' : 'kanan',
                  },
                });
                return;
              }

              if (tok.tipe === 'sela') {
                lastPendingTieByTrackKey.set(trackKey, false);
                return;
              }

              if (tok.tipe === 'nada' && tok.derajat) {
                // Jika terikat (tie) dari nada sebelumnya (termasuk lintas birama/gatra), perpanjang durasi event terakhir
                const hadPendingTie = lastPendingTieByTrackKey.get(trackKey) ?? false;
                const prevNoteInfo = lastNoteEventByTrackKey.get(trackKey);
                if (
                  hadPendingTie &&
                  prevNoteInfo &&
                  prevNoteInfo.derajat === tok.derajat &&
                  prevNoteInfo.oktaf === (tok.oktaf ?? 0)
                ) {
                  prevNoteInfo.event.durationSec += beatDurationSec;
                  lastPendingTieByTrackKey.set(trackKey, Boolean(tok.tie));
                  return;
                }

                const effAccidental =
                  ly === 1 && handIdx === 0 ? barAccidentals[si] ?? tok.kromatik : tok.kromatik;
                const freq = getNoteFrequency(
                  tok.derajat,
                  tok.oktaf ?? 0,
                  currentLaras,
                  currentPathet,
                  score.nadaDasar,
                  tuning,
                  {
                    sistemNada: currentSistem,
                    kromatik: effAccidental,
                    extraCents,
                    octaveTranspose: octShift,
                  }
                );
                const kempyungFreq = tok.kempyungPasangan
                  ? getNoteFrequency(
                      tok.kempyungPasangan.derajat,
                      tok.kempyungPasangan.oktaf,
                      currentLaras,
                      currentPathet,
                      score.nadaDasar,
                      tuning,
                      {
                        sistemNada: currentSistem,
                        octaveTranspose: octShift,
                      }
                    )
                  : undefined;

                let slideFromFreqHz: number | undefined;
                if (tok.plesedan) {
                  slideFromFreqHz = getNoteFrequency(
                    tok.plesedan,
                    tok.oktaf ?? 0,
                    currentLaras,
                    currentPathet,
                    score.nadaDasar,
                    tuning,
                    {
                      sistemNada: currentSistem,
                      octaveTranspose: octShift,
                    }
                  );
                } else if (tok.glissando) {
                  slideFromFreqHz = lastTrackFreqByInst.get(trackKey);
                }
                lastTrackFreqByInst.set(trackKey, freq);

                const mods = tok.mod ?? [];
                const lastCellIdx = Math.max(0, gtr.sel.length - 1);
                const isGong =
                  mods.includes('G') ||
                  mods.includes('S0') ||
                  mods.includes('S9') ||
                  mods.includes('SG') ||
                  (applyImplicitKolotomik &&
                    ii === 0 &&
                    gIdx === maxGatras - 1 &&
                    si === lastCellIdx);

                const isKenong =
                  mods.includes('N') ||
                  mods.includes('SJ') ||
                  (applyImplicitKolotomik &&
                    ii === 0 &&
                    si === lastCellIdx &&
                    score.bentukGendhing.gatraPerKenong > 0 &&
                    (gIdx + 1) % score.bentukGendhing.gatraPerKenong === 0);

                const isKempul =
                  mods.includes('P') ||
                  (applyImplicitKolotomik &&
                    ii === 0 &&
                    si === lastCellIdx &&
                    score.bentukGendhing.gatraPerKempul > 0 &&
                    (gIdx + 1) % score.bentukGendhing.gatraPerKempul === 0 &&
                    !isKenong);

                const isKethuk = mods.includes('=');
                const noteDuration =
                  articulation === 'staccato'
                    ? Math.max(0.08, beatDurationSec * 0.42)
                    : articulation === 'staccatissimo'
                    ? Math.max(0.05, beatDurationSec * 0.22)
                    : articulation === 'muted_pitet'
                    ? Math.min(0.18, beatDurationSec * 0.35)
                    : articulation === 'legato'
                    ? Math.max(0.2, beatDurationSec * 1.06)
                    : Math.max(0.18, beatDurationSec);

                const pushedEv: PlaybackEvent = {
                  startTimeSec: cursorSec,
                  durationSec: noteDuration,
                  frequencyHz: freq,
                  ...(kempyungFreq ? { kempyungFreqHz: kempyungFreq } : {}),
                  gainMultiplier: dynGain,
                  instrument: ins.jenis,
                  catalogInstrumentId,
                  timbreFamily,
                  gmProgram,
                  midiChannel,
                  isPercussion: false,
                  isGong,
                  isKenong,
                  isKempul,
                  isKethuk,
                  isSuwuk: suwukHere,
                  dynamic: engineDynamic,
                  articulation,
                  ...(slideFromFreqHz ? { slideFromFreqHz, slideDurationSec: Math.min(0.12, beatDurationSec * 0.35) } : {}),
                  ...(hairpinEndVel !== undefined ? { crescendoToVelocity: hairpinEndVel } : {}),
                  ...(tok.trillSemitones ? { trillIntervalSemitones: tok.trillSemitones } : {}),
                  ...(glyph?.audioAction.type === 'gregel'
                    ? {
                        gregelDepthCents: glyph.audioAction.gregelDepthCents ?? 25,
                        gregelRateHz: glyph.audioAction.gregelRateHz ?? 6.5,
                      }
                    : {}),
                  ...(glyph?.audioAction.type === 'custom_wav' && glyph.audioAction.wavDataUrl
                    ? { customWavDataUrl: glyph.audioAction.wavDataUrl }
                    : {}),
                  address: {
                    bagianIdx: bi,
                    instrumenIdx: ii,
                    gatraIdx: gIdx,
                    selIdx: si,
                    barisTangan: handIdx === 1 ? 'kiri' : 'kanan',
                  },
                };
                events.push(pushedEv);
                lastNoteEventByTrackKey.set(trackKey, {
                  event: pushedEv,
                  derajat: tok.derajat,
                  oktaf: tok.oktaf ?? 0,
                });
                lastPendingTieByTrackKey.set(trackKey, Boolean(tok.tie));

                // Akor bertumpuk (nadaTumpuk) dengan arpeggio opsional
                if (tok.nadaTumpuk && tok.nadaTumpuk.length > 0) {
                  tok.nadaTumpuk.forEach((st, stIdx) => {
                    const stFreq = getNoteFrequency(
                      st.derajat,
                      st.oktaf,
                      currentLaras,
                      currentPathet,
                      score.nadaDasar,
                      tuning,
                      {
                        sistemNada: currentSistem,
                        kromatik: st.kromatik,
                        octaveTranspose: octShift,
                      }
                    );
                    events.push({
                      startTimeSec:
                        cursorSec + (tok.ekspresi === 'arpeggio' ? (stIdx + 1) * 0.032 : 0),
                      durationSec: noteDuration,
                      frequencyHz: stFreq,
                      gainMultiplier: dynGain * 0.78,
                      instrument: ins.jenis,
                      catalogInstrumentId,
                      timbreFamily,
                      gmProgram,
                      midiChannel,
                      isPercussion: false,
                      dynamic: engineDynamic,
                      articulation,
                      address: {
                        bagianIdx: bi,
                        instrumenIdx: ii,
                        gatraIdx: gIdx,
                        selIdx: si,
                        barisTangan: handIdx === 1 ? 'kiri' : 'kanan',
                      },
                    });
                  });
                }
              }
            });
          });
        });

        cursorSec += beatDurationSec + pauseHereSec;
      }
    }
  });

  const totalDurationSec = events.length > 0 ? cursorSec + 1.2 : 0;
  return { events, totalDurationSec, timeSignatureChanges };
}
