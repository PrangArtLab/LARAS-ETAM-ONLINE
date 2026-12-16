import test from 'node:test';
import assert from 'node:assert/strict';
import { mapKeyEventToAction, KeymapContext } from '../src/notasi/keyboard';
import {
  convertPelogToSlendro,
  parseClipboardNotasi,
  tokenToAngkaText,
  tokenToKridhamardawaRaw,
  transposeChordSymbol,
  transposeScoreByStep,
} from '../src/notasi/conversion';
import { getNoteFrequency } from '../src/notasi/tuning';
import {
  KENDHANG_STROKES,
  KRIDHAMARDAWA_SYMBOLS,
  getKridhamardawaSymbolsByCategory,
  findKridhamardawaSymbol,
} from '../src/notasi/kridhamardawa';
import { createEmptyCell, createEmptyGatra, genId, migrateScoreToCurrentVersion } from '../src/model/migration';
import { BUILTIN_PRESETS, createBlankScore } from '../src/model/presets';
import {
  calcFitPageZoom,
  calcFitWidthZoom,
  getPaperPixels,
  getPrintPageCssRule,
} from '../src/model/paper';
import {
  formatScoreSummaryMeta,
  resolveEffectiveSectionTimeSignature,
  resolveNotationContext,
  resolveScoreMode,
  resolveSectionNotation,
} from '../src/model/notationContext';
import { relocateKolotomikFromSela, validateScore } from '../src/model/validation';
import {
  getBeatGroupRanges,
  getDefaultBeatGrouping,
  getMetronomeAccentPattern,
  parseTimeSignatureString,
} from '../src/model/timeSignature';
import {
  createDefaultMidiConfig,
  getInstrumentCatalogEntry,
  INSTRUMENT_CATALOG,
} from '../src/notasi/midiInstruments';
import { BUILTIN_CUSTOM_PACKS, parseNpackJson } from '../src/notasi/customNotation';
import { createBackupArchive, parseBackupArchive } from '../src/editor/backupArchive';
import { buildMidiFileBytes } from '../src/export/exportMidi';
import { createInitialEditorState, editorReducer } from '../src/editor/reducer';
import { buildPlaybackPlan } from '../src/playback/scheduler';
import { encodeWavPcm16 } from '../src/export/exportWav';
import { importScoreFromJsonString } from '../src/export/exportJson';
import { saveProjectLocally } from '../src/editor/storage';
import {
  CATALOG_BY_ID,
  FULL_INSTRUMENT_CATALOG,
  resolveCatalogInstrument,
  resolveLegacyInstrumentType,
  TimbreProfile,
} from '../src/audio/instrumentCatalog';
import { DYNAMIC_VELOCITY_MAP } from '../src/audio/AudioEngine';
import {
  calculateTokenBeats,
  dedupeScoresById,
  evaluateNotAngkaTextBar,
  formatTempoDisplay,
  getKepatihanTempoInfo,
  getScaledPitchName,
  getValidPathetsForLarasList,
  KEPATIHAN_KEY_OPTIONS,
  KEPATIHAN_TEMPO_TERMS,
  KEY_SIGNATURES,
  neutralAngkaJsonToScore,
  resolveBarAccidentals,
  scoreToNeutralAngkaJson,
  TEMPO_TERMS,
} from '../src/notasi/teoriAngka';
import {
  clearDriveUserSetup,
  DRIVE_FOLDER_NAME,
  loadDriveUserSetup,
  parseGoogleDriveFolderInput,
  saveDriveUserSetup,
} from '../src/account/googleDriveStore';
import {
  computeHumanizeOffsets,
  getKendangVariantMultiplier,
  mapInstrumentToSampleKey,
  SAMPLE_INSTRUMENTS,
  selectVelocityLayer,
  VELOCITY_LAYERS,
} from '../src/audio/sampleBank';
import {
  KENDHANG_AUDIO_SAMPLES,
  KRIDHAMARDAWA_SYMBOL_MAPPINGS,
  resolveKendhangAudioFile,
} from '../src/notasi/kridhamardawaPlaybackBridge';
import { generateGenericUnicodeTxt, generateKridhamardawaTxt } from '../src/export/exportTxt';
import { generateMusicXml } from '../src/export/exportMusicXml';
import { formatShortcutForOS } from '../src/notasi/platform';
import { subscribeAuthState } from '../src/account/authService';
import fs from 'node:fs';
import path from 'node:path';

function makeKeyCtx(overrides: Partial<KeymapContext> = {}): KeymapContext {
  return {
    modeInput: 'kepatihan',
    laras: 'pelog',
    instrumentType: 'balungan',
    pendingSequence: null,
    pendingModifiers: [],
    pendingPlesedan: null,
    waitingKempyungSecondNote: false,
    ...overrides,
  };
}

function makeKepatihanTestScore() {
  const s = createBlankScore({
    judul: 'Uji Kepatihan',
    notasi: 'kepatihan',
    laras: 'pelog',
    pathet: 'nem',
    tempo: 60,
    gatraCount: 4,
  });
  const notes: Array<1 | 2 | 3 | 5 | 6> = [3, 5, 6, 5];
  s.bagian[0].instrumen[0].gatra.forEach((g) => {
    g.sel.forEach((cell, idx) => {
      cell.lapisan[1] = { tipe: 'nada', derajat: notes[idx % notes.length], oktaf: 0 };
    });
  });
  return s;
}

function makeAngkaTestScore() {
  const s = createBlankScore({
    judul: 'Uji Not Angka',
    notasi: 'angka',
    birama: '4/4',
    tempo: 100,
    gatraCount: 12,
  });
  const pattern: Array<1 | 2 | 3 | 5 | 6> = [1, 1, 5, 5];
  s.bagian[0].instrumen[0].gatra.forEach((g) => {
    g.sel.forEach((cell, idx) => {
      cell.lapisan[1] = { tipe: 'nada', derajat: pattern[idx % pattern.length], oktaf: 0 };
    });
  });
  return s;
}

test('Kepatihan US keyboard mapping: sedheng, alit, ageng, and sequence 8/9', () => {
  const act3 = mapKeyEventToAction(
    { code: 'Digit3', shiftKey: false, ctrlKey: false, metaKey: false, altKey: false },
    makeKeyCtx()
  );
  assert.deepEqual(act3, { type: 'insert_note', derajat: 3, oktaf: 0 });

  const actAgeng = mapKeyEventToAction(
    { code: 'KeyE', shiftKey: false, ctrlKey: false, metaKey: false, altKey: false },
    makeKeyCtx()
  );
  assert.deepEqual(actAgeng, { type: 'insert_note', derajat: 3, oktaf: -1 });

  const actAlit = mapKeyEventToAction(
    { code: 'Digit5', shiftKey: true, ctrlKey: false, metaKey: false, altKey: false },
    makeKeyCtx()
  );
  assert.deepEqual(actAlit, { type: 'insert_note', derajat: 5, oktaf: 1 });

  const seq8 = mapKeyEventToAction(
    { code: 'Digit8', shiftKey: false, ctrlKey: false, metaKey: false, altKey: false },
    makeKeyCtx()
  );
  assert.deepEqual(seq8, { type: 'start_sequence', key: '8' });

  const seq8Then7 = mapKeyEventToAction(
    { code: 'Digit7', shiftKey: false, ctrlKey: false, metaKey: false, altKey: false },
    makeKeyCtx({ pendingSequence: '8' })
  );
  assert.equal(seq8Then7.type, 'insert_note');
  if (seq8Then7.type === 'insert_note') {
    assert.equal(seq8Then7.derajat, 7);
    assert.equal(seq8Then7.oktaf, -1);
  }
});

test('Slendro rejects degree 4 and 7 with exact Indonesian message', () => {
  const act4 = mapKeyEventToAction(
    { code: 'Digit4', shiftKey: false, ctrlKey: false, metaKey: false, altKey: false },
    makeKeyCtx({ laras: 'slendro' })
  );
  assert.deepEqual(act4, { type: 'error', message: 'Nada 4 tidak ada di laras sléndro.' });

  const act7 = mapKeyEventToAction(
    { code: 'KeyU', shiftKey: false, ctrlKey: false, metaKey: false, altKey: false },
    makeKeyCtx({ laras: 'slendro' })
  );
  assert.deepEqual(act7, { type: 'error', message: 'Nada 7 tidak ada di laras sléndro.' });
});

test('Kridhamardawa raw string serialization for kolotomik, duration, and kempyung', () => {
  assert.equal(
    tokenToKridhamardawaRaw({ tipe: 'nada', derajat: 6, oktaf: 0, mod: ['N'] }),
    'n6'
  );
  assert.equal(
    tokenToKridhamardawaRaw({ tipe: 'nada', derajat: 3, oktaf: 0, mod: ['G'] }),
    'g3'
  );
  assert.equal(
    tokenToKridhamardawaRaw({
      tipe: 'nada',
      derajat: 2,
      oktaf: 0,
      kempyungPasangan: { derajat: 5, oktaf: 0 },
    }),
    '2/5'
  );
  assert.equal(
    tokenToAngkaText({ tipe: 'nada', derajat: 1, oktaf: 1 }),
    '1\u0307'
  );
});

test('Pelog to Slendro conversion & scale transposition', () => {
  const score = makeKepatihanTestScore();
  score.laras = 'pelog';
  score.bagian[0].instrumen[0].gatra[0].sel[0].lapisan[1] = {
    tipe: 'nada',
    derajat: 4,
    oktaf: 0,
  };
  score.bagian[0].instrumen[0].gatra[0].sel[1].lapisan[1] = {
    tipe: 'nada',
    derajat: 7,
    oktaf: 0,
  };

  const replaced = convertPelogToSlendro(score, 'replace');
  assert.equal(replaced.laras, 'slendro');
  const firstTok = replaced.bagian[0].instrumen[0].gatra[0].sel[0].lapisan[1];
  const secondTok = replaced.bagian[0].instrumen[0].gatra[0].sel[1].lapisan[1];
  assert.equal(firstTok?.derajat, 3);
  assert.equal(secondTok?.derajat, 6);

  const kept = convertPelogToSlendro(score, 'keep');
  assert.equal(kept.bagian[0].instrumen[0].gatra[0].sel[0].lapisan[1]?.ditandaiMerah, true);

  const transposed = transposeScoreByStep(replaced, 1);
  assert.equal(transposed.rejectedCount, 0);
});

test('Clipboard parser & kolotomik relocation from sela', () => {
  const parsed = parseClipboardNotasi('3 5 6 5 | n2 . g1 -', 'pelog');
  assert.equal(parsed.cells.length, 8);
  assert.equal(parsed.unrecognizedTokens.length, 0);

  const g = createEmptyGatra(1);
  g.sel[0].lapisan[1] = { tipe: 'sela', mod: ['N'] };
  g.sel[1].lapisan[1] = { tipe: 'nada', derajat: 6, oktaf: 0 };
  const reloc = relocateKolotomikFromSela([g]);
  assert.equal(reloc.relocatedCount, 1);
  assert.equal(reloc.gatra[0].sel[0].lapisan[1]?.mod?.includes('N') ?? false, false);
  assert.equal(reloc.gatra[0].sel[1].lapisan[1]?.mod?.includes('N'), true);
});

test('Score validation catches slendro 4/7 and editorReducer supports 120+ undo/redo steps', () => {
  const score = createBlankScore({ notasi: 'kepatihan', laras: 'slendro' });
  score.id = genId('test');
  score.laras = 'slendro';
  const badCell = createEmptyCell(0);
  badCell.lapisan[1] = { tipe: 'nada', derajat: 4, oktaf: 0 };
  score.bagian[0].instrumen[0].gatra[0].sel[0] = badCell;

  const issues = validateScore(score);
  assert.ok(issues.some((i) => i.tingkat === 'galat' && i.kode === 'NADA_LUAR_LARAS'));

  let state = createInitialEditorState(makeKepatihanTestScore());
  for (let i = 0; i < 120; i += 1) {
    const deg = ([1, 2, 3, 5, 6] as const)[i % 5];
    state = editorReducer(state, { type: 'INSERT_NOTE', derajat: deg, oktaf: 0 });
  }
  assert.equal(state.past.length, 120);
  for (let i = 0; i < 120; i += 1) {
    state = editorReducer(state, { type: 'UNDO' });
  }
  assert.equal(state.past.length, 0);
  assert.equal(state.future.length, 120);
});

test('section names can be customized and instrument order changes preserve track content', () => {
  let state = createInitialEditorState(createBlankScore({ notasi: 'kepatihan' }));
  const firstTrack = state.score.bagian[0].instrumen[0];
  firstTrack.gatra[0].sel[0].lapisan[1] = { tipe: 'nada', derajat: 5, oktaf: 0 };
  state = editorReducer(state, {
    type: 'UPDATE_SCORE_DIRECT',
    label: 'Ubah nama bagian',
    updater: (score) => ({
      ...score,
      bagian: score.bagian.map((section, index) =>
        index === 0 ? { ...section, label: 'Intro Bebas' } : section
      ),
    }),
  });
  state = editorReducer(state, {
    type: 'ADD_INSTRUMENT',
    bagianIdx: 0,
    jenis: 'saron_demung',
  });
  const secondTrack = state.score.bagian[0].instrumen[1];
  const activeAddress = { ...state.activeCell };
  state = {
    ...state,
    selectionAnchor: activeAddress,
    explicitSelection: [activeAddress],
  };

  state = editorReducer(state, {
    type: 'REORDER_INSTRUMENT',
    bagianIdx: 0,
    instrumenIdx: 1,
    delta: -1,
  });

  assert.equal(state.score.bagian[0].label, 'Intro Bebas');
  assert.equal(state.score.bagian[0].instrumen[0].id, secondTrack.id);
  assert.equal(state.score.bagian[0].instrumen[1].id, firstTrack.id);
  assert.equal(state.activeCell.instrumenIdx, 1);
  assert.equal(state.selectionAnchor?.instrumenIdx, 1);
  assert.equal(state.explicitSelection[0].instrumenIdx, 1);
  assert.equal(
    state.score.bagian[0].instrumen[1].gatra[0].sel[0].lapisan[1]?.derajat,
    5
  );
  state = editorReducer(state, { type: 'UNDO' });
  assert.equal(state.score.bagian[0].instrumen[0].id, firstTrack.id);
  assert.equal(state.activeCell.instrumenIdx, 0);
  assert.equal(state.selectionAnchor?.instrumenIdx, 0);
  assert.equal(state.explicitSelection[0].instrumenIdx, 0);
  state = editorReducer(state, { type: 'REDO' });
  assert.equal(state.activeCell.instrumenIdx, 1);
  state = editorReducer(state, { type: 'UNDO' });

  state = editorReducer(state, {
    type: 'UPDATE_SCORE_DIRECT',
    label: 'Ubah nama instrumen',
    updater: (score) => ({
      ...score,
      bagian: score.bagian.map((section, index) =>
        index === 0
          ? {
              ...section,
              instrumen: section.instrumen.map((track) =>
                track.id === firstTrack.id ? { ...track, label: 'Saron Utama' } : track
              ),
            }
          : section
      ),
    }),
  });
  assert.equal(state.score.bagian[0].instrumen[0].label, 'Saron Utama');
  state = editorReducer(state, { type: 'UNDO' });
  assert.equal(state.score.bagian[0].instrumen[0].label, firstTrack.label);

  state = editorReducer(state, {
    type: 'ADD_INSTRUMENT',
    bagianIdx: 0,
    jenis: 'kenong',
  });
  const addedTrackCount = state.score.bagian[0].instrumen.length;
  state = editorReducer(state, {
    type: 'REMOVE_INSTRUMENT',
    bagianIdx: 0,
    instrumenIdx: addedTrackCount - 1,
  });
  assert.equal(state.score.bagian[0].instrumen.length, addedTrackCount - 1);
});

test('Tuning frequencies, playback plan, and WAV PCM16 peak <= -1 dBFS', () => {
  const f1 = getNoteFrequency(1, 0, 'pelog', 'nem', 'C4');
  const f1Oct = getNoteFrequency(1, 1, 'pelog', 'nem', 'C4');
  assert.ok(Math.abs(f1Oct / f1 - 2) < 0.001);

  const score = makeKepatihanTestScore();
  const plan = buildPlaybackPlan(score, { countInBeats: 4 });
  assert.ok(plan.events.length > 4);
  assert.ok(plan.totalDurationSec > 2);

  // Mock minimal AudioBuffer object for encodeWavPcm16
  const sampleRate = 44100;
  const ch0 = new Float32Array(sampleRate);
  const ch1 = new Float32Array(sampleRate);
  for (let i = 0; i < ch0.length; i += 1) {
    // Hot signal amplitude 1.4 to ensure -1 dBFS limiting works
    const v = Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 1.4;
    ch0[i] = v;
    ch1[i] = v;
  }
  const fakeBuffer = {
    length: ch0.length,
    numberOfChannels: 2,
    sampleRate,
    duration: 1,
    getChannelData: (idx: number) => (idx === 0 ? ch0 : ch1),
  } as unknown as AudioBuffer;

  const { blob, peakDb } = encodeWavPcm16(fakeBuffer, sampleRate);
  assert.equal(blob.type, 'audio/wav');
  assert.ok(blob.size === 44 + sampleRate * 4);
  assert.ok(peakDb <= -0.99, `Expected peak <= -0.99 dBFS, got ${peakDb}`);
});

test('Manual polymetric Time Signature engine: parsing, groupings, accents, and ranges', () => {
  const spec78 = parseTimeSignatureString('7/8');
  assert.equal(spec78.mode, 'kombinasi');
  assert.equal(spec78.pembilang, 7);
  assert.equal(spec78.penyebut, 8);
  assert.deepEqual(spec78.pengelompokanKetuk, [3, 2, 2]);
  assert.deepEqual(getDefaultBeatGrouping(7, 8), [3, 2, 2]);

  const accents78 = getMetronomeAccentPattern(spec78);
  assert.deepEqual(accents78, ['strong', 'soft', 'soft', 'medium', 'soft', 'medium', 'soft']);

  const ranges78 = getBeatGroupRanges(spec78, 7);
  assert.deepEqual(ranges78, [
    { start: 0, end: 2 },
    { start: 3, end: 4 },
    { start: 5, end: 6 },
  ]);

  const specBebas = parseTimeSignatureString('Bebas');
  assert.equal(specBebas.mode, 'bebas');
  assert.equal(specBebas.tampilkanSimbol, 'tersembunyi');
});

test('Validation adapts to 3/4, 7/8, bebas mode, and diatonis_umum (allows 4 & 7)', () => {
  // 1. 3/4 with 3 beats passes KETUKAN_TIDAK_SESUAI
  const score34 = makeAngkaTestScore();
  score34.birama = '3/4';
  score34.biramaSpec = parseTimeSignatureString('3/4');
  const g34 = createEmptyGatra(1, false, 3);
  g34.sel.forEach((cell, i) => {
    cell.lapisan[1] = { tipe: 'nada', derajat: ([1, 2, 3] as const)[i], oktaf: 0 };
  });
  score34.bagian = [
    {
      ...score34.bagian[0],
      instrumen: [{ ...score34.bagian[0].instrumen[0], gatra: [g34] }],
    },
  ];
  const issues34 = validateScore(score34);
  assert.equal(
    issues34.some((i) => i.kode === 'KETUKAN_TIDAK_SESUAI'),
    false
  );

  // 2. 7/8 with mismatched beat count flags KETUKAN_TIDAK_SESUAI
  const score78 = makeAngkaTestScore();
  score78.birama = '7/8';
  score78.biramaSpec = parseTimeSignatureString('7/8');
  const gBad = createEmptyGatra(1, false, 4);
  gBad.sel[0].lapisan[1] = { tipe: 'nada', derajat: 1, oktaf: 0 };
  score78.bagian[0].instrumen[0].gatra = [gBad];
  const issues78 = validateScore(score78);
  assert.ok(issues78.some((i) => i.kode === 'KETUKAN_TIDAK_SESUAI'));

  // 3. Mode 'bebas' bypasses KETUKAN_TIDAK_SESUAI even on arbitrary beat count
  score78.biramaSpec = parseTimeSignatureString('Bebas');
  const issuesBebas = validateScore(score78);
  assert.equal(
    issuesBebas.some((i) => i.kode === 'KETUKAN_TIDAK_SESUAI'),
    false
  );

  // 4. sistemNada === 'diatonis_umum' allows degrees 4 and 7 without NADA_LUAR_LARAS
  const scoreDiatonis = makeAngkaTestScore();
  scoreDiatonis.laras = 'slendro';
  scoreDiatonis.sistemNada = 'diatonis_umum';
  scoreDiatonis.bagian[0].sistemNada = 'diatonis_umum';
  scoreDiatonis.bagian[0].instrumen[0].gatra[0].sel[0].lapisan[1] = {
    tipe: 'nada',
    derajat: 4,
    oktaf: 0,
  };
  scoreDiatonis.bagian[0].instrumen[0].gatra[0].sel[1].lapisan[1] = {
    tipe: 'nada',
    derajat: 7,
    oktaf: 0,
  };
  const issuesDiatonis = validateScore(scoreDiatonis);
  assert.equal(
    issuesDiatonis.some((i) => i.kode === 'NADA_LUAR_LARAS'),
    false
  );
});

test('Chord symbol transposition and score-level chord transposition', () => {
  assert.equal(transposeChordSymbol('Cmaj7', 2), 'Dmaj7');
  assert.equal(transposeChordSymbol('F#m/C#', -1), 'Fm/C');
  assert.equal(transposeChordSymbol('Am7', 5), 'Dm7');

  const score = makeKepatihanTestScore();
  score.sistemNada = 'diatonis_umum';
  score.bagian[0].sistemNada = 'diatonis_umum';
  score.bagian[0].instrumen[0].gatra[0].sel[0].simbolAkor = 'C';
  score.bagian[0].instrumen[0].gatra[0].sel[0].lapisan[1] = {
    tipe: 'nada',
    derajat: 1,
    oktaf: 0,
    simbolAkor: 'G7/B',
  };
  const { score: moved } = transposeScoreByStep(score, 2);
  const movedCell = moved.bagian[0].instrumen[0].gatra[0].sel[0];
  assert.equal(movedCell.simbolAkor, 'D');
  assert.equal(movedCell.lapisan[1]?.simbolAkor, 'A7/C#');
});

test('79-instrument Nusantara & Conventional catalog lookup and MIDI config', () => {
  assert.equal(INSTRUMENT_CATALOG.length, 79);

  const piano = getInstrumentCatalogEntry('piano');
  assert.equal(piano.gmProgram, 0);
  assert.equal(piano.twoHands, true);
  assert.equal(piano.group, 'Instrumen Umum / Konvensional');

  const sampeq = getInstrumentCatalogEntry('sampeq');
  assert.equal(sampeq.group, 'Tradisi Kutai & Kaltim');
  assert.equal(sampeq.isPercussion, false);

  const midiCfg = createDefaultMidiConfig('rebaban');
  assert.equal(midiCfg.gmProgram, 40);
  assert.equal(midiCfg.timbreFamily, 'bowed_string');
});

test('.npack custom notation pack & .laras-backup.json workspace archive roundtrip', () => {
  const rawNpack = JSON.stringify(BUILTIN_CUSTOM_PACKS[0]);
  const parsedPack = parseNpackJson(rawNpack);
  assert.equal(parsedPack.id, BUILTIN_CUSTOM_PACKS[0].id);
  assert.equal(parsedPack.glyphs.length, BUILTIN_CUSTOM_PACKS[0].glyphs.length);
  assert.throws(() => parseNpackJson('{"invalid":true}'), /glyphs tidak ditemukan/i);

  const score = makeKepatihanTestScore();
  const archive = createBackupArchive({
    scores: [score],
    customPacks: BUILTIN_CUSTOM_PACKS,
    perangkat: [],
    motifs: [],
  });
  const roundtrip = parseBackupArchive(JSON.stringify(archive));
  assert.equal(roundtrip.format, 'laras-etam-studio-backup');
  assert.equal(roundtrip.scores.length, 1);
  assert.equal(roundtrip.scores[0].judul, score.judul);
  assert.equal(roundtrip.customPacks.length, 1);
});

test('SMF MIDI export embeds MThd, Time Signature FF 58 04, and GM Program Change', () => {
  const score = makeAngkaTestScore();
  score.birama = '5/8';
  score.biramaSpec = parseTimeSignatureString('5/8');
  const bytes = buildMidiFileBytes(score);

  // Header "MThd"
  assert.equal(String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]), 'MThd');

  // Cari Meta Event Time Signature: FF 58 04 05 03 (5/8, 2^3 = 8)
  let foundTs = false;
  for (let i = 0; i < bytes.length - 5; i += 1) {
    if (
      bytes[i] === 0xff &&
      bytes[i + 1] === 0x58 &&
      bytes[i + 2] === 0x04 &&
      bytes[i + 3] === 5 &&
      bytes[i + 4] === 3
    ) {
      foundTs = true;
      break;
    }
  }
  assert.equal(foundTs, true, 'Expected Time Signature Meta Event FF 58 04 05 03 in MIDI bytes');

  // Pastikan minimal ada 1 Program Change (0xC0..0xCF)
  let foundProgramChange = false;
  for (let i = 14; i < bytes.length - 1; i += 1) {
    if ((bytes[i] & 0xf0) === 0xc0) {
      foundProgramChange = true;
      break;
    }
  }
  assert.equal(foundProgramChange, true, 'Expected GM Program Change event in MIDI bytes');
});

test('Notasi Angka Kriteria Uji: 15 key signatures, 15 tempo terms, pitch names & bar evaluation', () => {
  assert.equal(KEY_SIGNATURES.length, 15);
  assert.equal(TEMPO_TERMS.length, 15);
  assert.equal(getScaledPitchName(1, 'C', 'naik'), 'Cis');
  assert.equal(getScaledPitchName(7, 'C', 'turun'), 'Bes');
  assert.equal(getScaledPitchName(1, 'G'), 'G');
  assert.equal(formatTempoDisplay(100, 'Allegretto'), 'Allegretto (♩ = 100)');

  // 1. 4/4 valid
  const bar1 = evaluateNotAngkaTextBar('1 2 3 4 |', { birama: '4/4' });
  assert.equal(bar1.valid, true);
  assert.equal(bar1.totalKetuk, 4);

  // 2. Titik + setengah ketuk = 4
  const bar2 = evaluateNotAngkaTextBar('1. 2_ 3 4 |', { birama: '4/4' });
  assert.equal(bar2.valid, true);
  assert.equal(bar2.totalKetuk, 4);

  // 3. Kelebihan / kekurangan ketuk (1. 2 3 = 3.5 ketuk)
  const bar3 = evaluateNotAngkaTextBar('1. 2 3 |', { birama: '4/4' });
  assert.equal(bar3.valid, false);
  assert.equal(bar3.totalKetuk, 3.5);
  assert.ok(bar3.errors.some((e) => e.includes('3.5 ketuk')));

  // 4. Perpanjangan 4 ketuk
  const bar4 = evaluateNotAngkaTextBar('1 - - - |', { birama: '4/4' });
  assert.equal(bar4.valid, true);
  assert.equal(bar4.totalKetuk, 4);

  // 5. Pola 1 - . 2 = 4 ketuk
  const bar5 = evaluateNotAngkaTextBar('1 - . 2 |', { birama: '4/4' });
  assert.equal(bar5.valid, true);
  assert.equal(bar5.totalKetuk, 4);

  // 6. Titik standalone di antara dua angka ditolak
  const bar6 = evaluateNotAngkaTextBar('1 . 2 3 |', { birama: '4/4' });
  assert.equal(bar6.valid, false);
  assert.ok(bar6.errors.some((e) => /di antara dua angka/i.test(e)));

  // 7. Full-bar rest )0(
  const bar7 = evaluateNotAngkaTextBar(')0( |', { birama: '4/4' });
  assert.equal(bar7.valid, true);
  assert.equal(bar7.totalKetuk, 4);

  // 8. Aksidental dalam 1 birama + pembatal pugar 'n'
  const bar8 = evaluateNotAngkaTextBar('1/ 1 1n 1 |', { birama: '4/4', nadaDasar: 'C' });
  assert.equal(bar8.valid, true);
  assert.deepEqual(bar8.noteNames, ['Cis', 'Cis', 'C', 'C']);

  // 9. Pentatonik mayor menolak derajat 4 & 7
  const bar9 = evaluateNotAngkaTextBar('1 2 4 5 |', {
    birama: '4/4',
    nadaDasar: 'C',
    tanggaNada: 'pentatonik_mayor',
  });
  assert.equal(bar9.valid, false);
  assert.ok(bar9.errors.some((e) => e.includes('4 bukan nada pentatonik C')));

  // 10. Tanda diam (0) tidak boleh diberi lirik
  const bar10 = evaluateNotAngkaTextBar('1 0 3 5 |', {
    birama: '4/4',
    lirikList: ['Ku', 'su', 'ka', 'mu'],
  });
  assert.equal(bar10.valid, false);
  assert.ok(bar10.errors.some((e) => /tidak boleh diberi lirik/i.test(e)));
});

test('Notasi Angka keyboard mapping, reducer actions, and validateScore rules', () => {
  // Titik (.) -> toggle_titik, n -> pugar, Pentatonik blocks 4/7
  assert.deepEqual(
    mapKeyEventToAction(
      { code: 'Period', shiftKey: false, ctrlKey: false, metaKey: false, altKey: false },
      makeKeyCtx({ modeInput: 'angka', sistemNada: 'diatonis_umum' })
    ),
    { type: 'toggle_titik' }
  );
  assert.deepEqual(
    mapKeyEventToAction(
      { code: 'KeyN', shiftKey: false, ctrlKey: false, metaKey: false, altKey: false },
      makeKeyCtx({ modeInput: 'angka', sistemNada: 'diatonis_umum' })
    ),
    { type: 'toggle_kromatik', kind: 'pugar' }
  );
  const pentaErr = mapKeyEventToAction(
    { code: 'Digit4', shiftKey: false, ctrlKey: false, metaKey: false, altKey: false },
    makeKeyCtx({ modeInput: 'angka', sistemNada: 'pentatonik_mayor' })
  );
  assert.equal(pentaErr.type, 'error');

  // Reducer: TOGGLE_TITIK lookback & TOGGLE_KROMATIK pugar & SET_GATRA_BARLINE & TOGGLE_FULL_BAR_REST
  const kosong = createBlankScore({ notasi: 'angka' });
  let state = createInitialEditorState(kosong);
  state = editorReducer(state, { type: 'INSERT_NOTE', derajat: 1, oktaf: 0 });
  state = editorReducer(state, { type: 'TOGGLE_TITIK' });
  const dottedTok = state.score.bagian[0].instrumen[0].gatra[0].sel[0].lapisan[1];
  assert.equal(dottedTok?.titik, 1);
  assert.equal(calculateTokenBeats(dottedTok), 1.5);

  state = editorReducer(state, { type: 'TOGGLE_KROMATIK', mode: 'pugar' });
  assert.equal(state.score.bagian[0].instrumen[0].gatra[0].sel[0].lapisan[1]?.kromatik, 'pugar');

  state = editorReducer(state, {
    type: 'SET_GATRA_BARLINE',
    bagianIdx: 0,
    instrumenIdx: 0,
    gatraIdx: 0,
    garisBirama: 'ulang_buka',
  });
  assert.equal(state.score.bagian[0].instrumen[0].gatra[0].garisBirama, 'ulang_buka');

  state = editorReducer(state, {
    type: 'TOGGLE_FULL_BAR_REST',
    bagianIdx: 0,
    instrumenIdx: 0,
    gatraIdx: 1,
  });
  assert.equal(state.score.bagian[0].instrumen[0].gatra[1].istirahatPenuh, true);

  // validateScore checks: LIRIK_PADA_TANDA_DIAM, TITIK_TANPA_NADA, NADA_BUKAN_PENTATONIK
  const badScore = makeAngkaTestScore();
  badScore.sistemNada = 'pentatonik_mayor';
  badScore.bagian[0].sistemNada = 'pentatonik_mayor';
  badScore.bagian[0].instrumen[0].gatra[0].sel[0].lapisan[1] = { tipe: 'sela' };
  badScore.bagian[0].instrumen[0].gatra[0].sel[0].lirik = 'Salah';
  badScore.bagian[0].instrumen[0].gatra[0].sel[1].lapisan[1] = { tipe: 'sela', isStandaloneDot: true };
  badScore.bagian[0].instrumen[0].gatra[0].sel[2].lapisan[1] = { tipe: 'nada', derajat: 4, oktaf: 0 };

  const issues = validateScore(badScore);
  assert.ok(issues.some((i) => i.kode === 'LIRIK_PADA_TANDA_DIAM'));
  assert.ok(issues.some((i) => i.kode === 'TITIK_TANPA_NADA'));
  assert.ok(issues.some((i) => i.kode === 'NADA_BUKAN_PENTATONIK'));
});

test('Blank Angka score & Neutral Notasi Angka JSON schema roundtrip + Playback', () => {
  const twinkle = makeAngkaTestScore();
  assert.equal(twinkle.notasi, 'angka');
  assert.equal(twinkle.bagian[0].instrumen[0].gatra.length, 12);

  // Neutral JSON roundtrip & importScoreFromJsonString
  const neutral = scoreToNeutralAngkaJson(twinkle);
  assert.equal(neutral.judul, twinkle.judul);
  assert.equal(neutral.tanda_birama.ketuk, 4);
  assert.equal(neutral.tangga_nada, 'diatonik_mayor');
  assert.equal(neutral.birama.length, 12);

  const restored = neutralAngkaJsonToScore(neutral);
  assert.equal(restored.judul, twinkle.judul);
  assert.equal(restored.notasi, 'angka');

  const imported = importScoreFromJsonString(JSON.stringify(neutral));
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.score.bagian[0].instrumen[0].gatra.length, 12);
  }

  // Bar accidental inheritance + stacked chord + fermata in playback scheduler
  const customBar = createEmptyGatra(1, false, 4);
  customBar.sel[0].lapisan[1] = {
    tipe: 'nada',
    derajat: 1,
    oktaf: 0,
    kromatik: 'naik',
    nadaTumpuk: [{ derajat: 3, oktaf: 0 }],
    ekspresi: 'fermata',
  };
  customBar.sel[1].lapisan[1] = { tipe: 'nada', derajat: 1, oktaf: 0 };
  customBar.sel[2].lapisan[1] = { tipe: 'nada', derajat: 1, oktaf: 0, kromatik: 'pugar' };
  customBar.sel[3].lapisan[1] = { tipe: 'nada', derajat: 1, oktaf: 0 };

  const accResolved = resolveBarAccidentals(customBar.sel, 1);
  assert.deepEqual(accResolved, ['naik', 'naik', undefined, undefined]);

  twinkle.bagian[0].instrumen[0].gatra = [customBar];
  const plan = buildPlaybackPlan(twinkle, { countInBeats: 0 });
  const cell0Notes = plan.events.filter((e) => e.address?.selIdx === 0 && !e.isMetronome);
  // 1 base note + 1 stacked note = 2 note events at selIdx 0
  assert.equal(cell0Notes.length, 2);
  // Fermata multiplier (~1.75 * 0.6s = ~1.05s at 100 BPM)
  assert.ok(cell0Notes[0].durationSec > 0.9);
});

test('QuickStart spec: Kepatihan pathet filter, tempo terms, ID dedup & Blend metadata/tempoOverride', () => {
  // 1. Pelog -> Lima, Nem, Barang; Slendro -> Nem, Sanga, Manyura; Both -> all 5
  assert.deepEqual(
    getValidPathetsForLarasList(['pelog']).map((p) => p.id),
    ['lima', 'nem', 'barang']
  );
  assert.deepEqual(
    getValidPathetsForLarasList(['slendro']).map((p) => p.id),
    ['nem', 'sanga', 'manyura']
  );
  assert.deepEqual(
    getValidPathetsForLarasList(['pelog', 'slendro']).map((p) => p.id),
    ['lima', 'nem', 'barang', 'sanga', 'manyura']
  );

  // 2. Kepatihan key & tempo terms
  assert.ok(KEPATIHAN_TEMPO_TERMS.length >= 8);
  assert.ok(KEPATIHAN_KEY_OPTIONS.length >= 6);
  assert.equal(getKepatihanTempoInfo('Lancar')?.bpm, 92);

  // 3. Dedupe recent scores by ID (not title) so "(Salinan Lokal)" with unique ID stays visible
  const orig = makeKepatihanTestScore();
  orig.id = 'score_orig';
  orig.judul = 'Ladrang Raja Manggala';
  const copy = makeKepatihanTestScore();
  copy.id = 'score_copy';
  copy.judul = 'Ladrang Raja Manggala (Salinan Lokal)';
  const dupOrig = makeKepatihanTestScore();
  dupOrig.id = 'score_orig';

  const deduped = dedupeScoresById([orig, copy, dupOrig]);
  assert.equal(deduped.length, 2);
  assert.deepEqual(
    deduped.map((s) => s.id),
    ['score_orig', 'score_copy']
  );

  // 4. Migration preserves Score Info, Blend per-section notasi, larasCampuran, & per-gatra tempoOverride
  orig.notasi = 'gabungan';
  orig.penulisLirik = 'Ki Narto Sabdo';
  orig.arranger = 'PrangArt Lab';
  orig.hakCipta = '© 2026 Tajau Cultural Archives';
  orig.larasCampuran = ['pelog', 'slendro'];
  orig.bagian[0].notasi = 'kepatihan';
  orig.bagian[0].instrumen[0].gatra[0].tempoOverride = 120;

  const migrated = migrateScoreToCurrentVersion(JSON.parse(JSON.stringify(orig)));
  assert.equal(migrated.penulisLirik, 'Ki Narto Sabdo');
  assert.equal(migrated.arranger, 'PrangArt Lab');
  assert.equal(migrated.hakCipta, '© 2026 Tajau Cultural Archives');
  assert.deepEqual(migrated.larasCampuran, ['pelog', 'slendro']);
  assert.equal(migrated.bagian[0].notasi, 'kepatihan');
  assert.equal(migrated.bagian[0].instrumen[0].gatra[0].tempoOverride, 120);

  // 5. Playback scheduler applies per-gatra tempoOverride (120 BPM = 0.5s per beat)
  migrated.tempo = 60;
  migrated.bagian[0].instrumen[0].gatra = [migrated.bagian[0].instrumen[0].gatra[0]];
  migrated.bagian[0].instrumen[0].gatra[0].sel[0].lapisan[1] = { tipe: 'nada', derajat: 1, oktaf: 0 };
  const plan = buildPlaybackPlan(migrated, { countInBeats: 0 });
  const firstNote = plan.events.find((e) => e.address?.selIdx === 0 && !e.isMetronome);
  assert.ok(firstNote && firstNote.durationSec < 0.7);
});

test('NotationContext separation: Kepatihan vs Angka vs Blend terms, features, and time signature', () => {
  const kepScore = makeKepatihanTestScore();
  kepScore.notasi = 'kepatihan';
  kepScore.laras = 'slendro';
  kepScore.pathet = 'manyura';
  kepScore.birama = '3/4';
  kepScore.biramaSpec = parseTimeSignatureString('3/4');

  assert.equal(resolveScoreMode(kepScore), 'kepatihan');
  const kepCtx = resolveNotationContext(kepScore, 0, 0);
  assert.equal(kepCtx.terms.unitSingular, 'Gatra');
  assert.equal(kepCtx.terms.beatLabel, 'Sabetan');
  assert.equal(kepCtx.terms.vocalText, 'Cakepan');
  assert.equal(kepCtx.features.showBiramaBarat, false);
  assert.equal(kepCtx.features.showKolotomik, true);
  assert.equal(kepCtx.features.showAksidental, false);
  // Kepatihan section ignores Western 3/4 and uses 4-sabetan Gatra
  assert.equal(resolveEffectiveSectionTimeSignature(kepScore, kepScore.bagian[0]).pembilang, 4);
  assert.match(formatScoreSummaryMeta(kepScore), /^Kepatihan .* Gatra$/);
  assert.doesNotMatch(formatScoreSummaryMeta(kepScore), /Birama|BPM/);

  const angScore = makeAngkaTestScore();
  assert.equal(resolveScoreMode(angScore), 'angka');
  const angCtx = resolveNotationContext(angScore, 0, 0);
  assert.equal(angCtx.terms.unitSingular, 'Birama');
  assert.equal(angCtx.terms.beatLabel, 'Ketukan');
  assert.equal(angCtx.terms.vocalText, 'Lirik');
  assert.equal(angCtx.features.showBiramaBarat, true);
  assert.equal(angCtx.features.showKolotomik, false);
  assert.equal(angCtx.features.showLarasPathet, false);
  assert.equal(angCtx.features.showAksidental, true);
  assert.match(formatScoreSummaryMeta(angScore), /^Not Angka .* Birama$/);
  assert.doesNotMatch(formatScoreSummaryMeta(angScore), /Gatra|Sléndro|Pélog/);
});

test('Blend Score: independent validation, playback irama/kolotomik isolation, and reducer section sync', () => {
  const base = makeKepatihanTestScore();
  base.notasi = 'gabungan';
  base.inputAktif = 'kepatihan';
  base.laras = 'slendro';
  base.pathet = 'sanga';
  base.irama = 'II';
  base.birama = '3/4';
  base.biramaSpec = parseTimeSignatureString('3/4');

  // Section 0: Kepatihan (Slendro, 4 sabetan, Irama II)
  base.bagian[0].notasi = 'kepatihan';
  base.bagian[0].laras = 'slendro';
  base.bagian[0].sistemNada = 'slendro';
  base.bagian[0].irama = 'II';
  const gKep = createEmptyGatra(1, false, 4);
  gKep.sel[0].lapisan[1] = { tipe: 'nada', derajat: 2, oktaf: 0 };
  gKep.sel[1].lapisan[1] = { tipe: 'nada', derajat: 3, oktaf: 0 };
  gKep.sel[2].lapisan[1] = { tipe: 'nada', derajat: 5, oktaf: 0 };
  gKep.sel[3].lapisan[1] = { tipe: 'nada', derajat: 6, oktaf: 0 };
  base.bagian[0].instrumen[0].gatra = [gKep];

  let state = createInitialEditorState(base);

  // Add an Angka section via reducer
  state = editorReducer(state, {
    type: 'ADD_SECTION',
    label: 'Bagian Angka',
    notasi: 'angka',
  });
  assert.equal(state.score.bagian.length, 2);
  assert.equal(resolveSectionNotation(state.score, state.score.bagian[1]), 'angka');
  assert.equal(state.score.bagian[1].instrumen[0].jenis, 'vokal');
  assert.equal(state.score.inputAktif, 'angka');
  assert.equal(state.activeCell.bagianIdx, 1);

  // Populate Angka section with 3/4 beats including degrees 4 and 7 (valid in Diatonik Mayor)
  const gAng = createEmptyGatra(1, false, 3);
  gAng.sel[0].lapisan[1] = { tipe: 'nada', derajat: 4, oktaf: 0 };
  gAng.sel[1].lapisan[1] = { tipe: 'nada', derajat: 7, oktaf: 0 };
  gAng.sel[2].lapisan[1] = { tipe: 'nada', derajat: 1, oktaf: 1 };
  state.score.bagian[1].instrumen[0].gatra = [gAng];

  const blendIssues = validateScore(state.score);
  assert.equal(
    blendIssues.some((i) => i.kode === 'NADA_LUAR_LARAS'),
    false
  );
  assert.equal(
    blendIssues.some((i) => i.kode === 'KETUKAN_TIDAK_SESUAI'),
    false
  );

  // Moving cursor back to section 0 auto-syncs inputAktif back to 'kepatihan'
  state = editorReducer(state, {
    type: 'SET_ACTIVE_CELL',
    address: { bagianIdx: 0, instrumenIdx: 0, gatraIdx: 0, selIdx: 0, barisTangan: 'kanan' },
  });
  assert.equal(state.score.inputAktif, 'kepatihan');

  // Playback plan: Irama II multiplier applies ONLY to Kepatihan section, not Angka section
  const plan = buildPlaybackPlan(state.score, {
    countInBeats: 0,
    implicitBentukKolotomik: true,
  });
  const kepFirst = plan.events.find(
    (e) => e.address?.bagianIdx === 0 && e.address?.selIdx === 0 && !e.isMetronome
  );
  const angFirst = plan.events.find(
    (e) => e.address?.bagianIdx === 1 && e.address?.selIdx === 0 && !e.isMetronome
  );
  assert.ok(kepFirst && angFirst);
  // Irama II doubles duration in Kepatihan relative to Angka section at same base tempo
  assert.ok(kepFirst.durationSec > angFirst.durationSec * 1.5);
  // Implicit kolotomik only scheduled on Kepatihan section, not on Angka section
  const angKolotomik = plan.events.filter(
    (e) => e.address?.bagianIdx === 1 && (e.isGong || e.isKenong || e.isKempul)
  );
  assert.equal(angKolotomik.length, 0);
});

test('No sample presets remain and proportional paper dimensions, zoom fit, and print CSS work accurately', () => {
  assert.equal(BUILTIN_PRESETS.length, 0);

  const blankKep = createBlankScore({ notasi: 'kepatihan', laras: 'pelog', kertas: 'F4', orientasi: 'landscape' });
  assert.equal(blankKep.judul, 'Partitur Baru');
  assert.equal(blankKep.kertas, 'F4');
  assert.equal(blankKep.orientasi, 'landscape');
  assert.equal(blankKep.tampilkanGarisMargin, true);

  const a4 = getPaperPixels('A4', 'portrait', 96);
  assert.equal(a4.widthMm, 210);
  assert.equal(a4.heightMm, 297);
  assert.equal(a4.widthPx, 794);
  assert.equal(a4.heightPx, 1123);

  const f4Land = getPaperPixels('F4', 'landscape', 96);
  assert.equal(f4Land.widthMm, 330);
  assert.equal(f4Land.heightMm, 215);

  const fitW = calcFitWidthZoom(1000, a4.widthPx);
  assert.ok(fitW > 100 && fitW <= 200);
  const fitP = calcFitPageZoom(900, 700, a4.widthPx, a4.heightPx);
  assert.ok(fitP >= 50 && fitP < 100);

  assert.equal(getPrintPageCssRule({ kertas: 'F4', orientasi: 'portrait', marginMm: 18 }), '@page { size: 215mm 330mm; margin: 18mm; }');
  assert.equal(getPrintPageCssRule({ kertas: 'B5', orientasi: 'landscape', marginMm: 12 }), '@page { size: 250mm 176mm; margin: 12mm; }');
  assert.equal(getPrintPageCssRule({ kertas: 'A4', orientasi: 'portrait', marginMm: 15 }), '@page { size: A4 portrait; margin: 15mm; }');
});

test('Tone.js Full Instrument Catalog, 20 TimbreProfiles, Dynamics ppp-fff, and Playback Articulation Scheduling', () => {
  // 1. Verify FULL_INSTRUMENT_CATALOG covers all 4 sections and all 20 TimbreProfiles
  assert.ok(FULL_INSTRUMENT_CATALOG.length >= 160);
  const sections = new Set(FULL_INSTRUMENT_CATALOG.map((i) => i.section));
  assert.equal(sections.size, 4);

  const expectedProfiles: TimbreProfile[] = [
    'piano_grand',
    'piano_electric',
    'harpsichord',
    'organ_pipe',
    'bowed_string',
    'bowed_folk',
    'plucked_guitar',
    'plucked_lute',
    'woodwind_flute',
    'woodwind_reed',
    'mouth_organ',
    'brass_horn',
    'gamelan_bronze',
    'gamelan_gong',
    'wood_percussion',
    'membrane_drum',
    'metal_percussion',
    'jews_harp',
    'vocal_choir',
    'synth_lead',
  ];
  const presentProfiles = new Set(FULL_INSTRUMENT_CATALOG.map((i) => i.timbreProfile));
  for (const profile of expectedProfiles) {
    assert.ok(presentProfiles.has(profile), `Missing TimbreProfile in catalog: ${profile}`);
  }

  // 2. Verify Salamander Grand Piano mapping & Kaltim instruments
  const grandPiano = CATALOG_BY_ID['grand_piano'];
  assert.ok(grandPiano);
  assert.ok(grandPiano.sampleFolder?.includes('salamander'));
  assert.ok(grandPiano.sampleMap?.C4 === 'C4.mp3');

  const sampeqCat = CATALOG_BY_ID['sampeq'];
  assert.equal(sampeqCat?.section, 'C. Musik Tradisional Kaltim');
  assert.equal(sampeqCat?.timbreProfile, 'plucked_lute');

  // Every legacy 79-instrument ID resolves to a valid CatalogInstrument
  for (const legacy of INSTRUMENT_CATALOG) {
    const resolved = resolveCatalogInstrument(legacy.id);
    assert.ok(resolved, `Legacy instrument ${legacy.id} failed to resolve to catalog`);
  }
  assert.equal(resolveLegacyInstrumentType('french_horn'), 'suling');
  assert.equal(resolveLegacyInstrumentType('grand_piano'), 'piano');

  // 3. Verify DYNAMIC_VELOCITY_MAP monotonicity
  assert.ok(DYNAMIC_VELOCITY_MAP.ppp < DYNAMIC_VELOCITY_MAP.pp);
  assert.ok(DYNAMIC_VELOCITY_MAP.pp < DYNAMIC_VELOCITY_MAP.p);
  assert.ok(DYNAMIC_VELOCITY_MAP.p < DYNAMIC_VELOCITY_MAP.mp);
  assert.ok(DYNAMIC_VELOCITY_MAP.mp < DYNAMIC_VELOCITY_MAP.mf);
  assert.ok(DYNAMIC_VELOCITY_MAP.mf < DYNAMIC_VELOCITY_MAP.f);
  assert.ok(DYNAMIC_VELOCITY_MAP.f < DYNAMIC_VELOCITY_MAP.ff);
  assert.ok(DYNAMIC_VELOCITY_MAP.ff < DYNAMIC_VELOCITY_MAP.fff);
  assert.equal(DYNAMIC_VELOCITY_MAP.fff, 1.0);

  // 4. Verify scheduler propagates catalogInstrumentId, expanded dynamics, articulations, glissando, and trillSemitones
  const score = makeAngkaTestScore();
  let state = createInitialEditorState(score);
  state = editorReducer(state, {
    type: 'ADD_INSTRUMENT',
    bagianIdx: 0,
    jenis: 'biola_umum',
    catalogInstrumentId: 'violin_1',
  });
  const violinTrack = state.score.bagian[0].instrumen[1];
  assert.equal(violinTrack.catalogInstrumentId, 'violin_1');
  assert.equal(violinTrack.label, 'Violin I');

  const g0 = violinTrack.gatra[0];
  g0.sel[0].lapisan[1] = {
    tipe: 'nada',
    derajat: 1,
    oktaf: 0,
    dinamik: 'ppp',
    ekspresi: 'staccatissimo',
  };
  g0.sel[1].lapisan[1] = {
    tipe: 'nada',
    derajat: 3,
    oktaf: 0,
    dinamik: 'cresc',
    ekspresi: 'trill',
    trillSemitones: 1,
  };
  g0.sel[2].lapisan[1] = {
    tipe: 'nada',
    derajat: 5,
    oktaf: 0,
    dinamik: 'fff',
    ekspresi: 'sforzando',
    glissando: true,
  };

  // Preserve through JSON migration
  const migrated = migrateScoreToCurrentVersion(JSON.parse(JSON.stringify(state.score)));
  assert.equal(migrated.bagian[0].instrumen[1].catalogInstrumentId, 'violin_1');
  assert.equal(migrated.bagian[0].instrumen[1].gatra[0].sel[2].lapisan[1]?.glissando, true);

  const plan = buildPlaybackPlan(migrated, { countInBeats: 0 });
  const violinEvents = plan.events.filter(
    (e) => e.catalogInstrumentId === 'violin_1' && !e.isMetronome
  );
  assert.equal(violinEvents.length, 3);
  assert.equal(violinEvents[0].dynamic, 'ppp');
  assert.equal(violinEvents[0].articulation, 'staccatissimo');
  assert.equal(violinEvents[1].articulation, 'trill');
  assert.equal(violinEvents[1].trillIntervalSemitones, 1);
  assert.ok(violinEvents[1].crescendoToVelocity !== undefined);
  assert.equal(violinEvents[2].dynamic, 'fff');
  assert.equal(violinEvents[2].articulation, 'sforzando');
  assert.ok(violinEvents[2].slideFromFreqHz !== undefined);
});

test('Cleaned Kalimantan & Kendang Sabet instrument names and complete removal of kendang_wayangan', () => {
  // Check exact cleaned labels in FULL_INSTRUMENT_CATALOG
  assert.equal(CATALOG_BY_ID['gambus_kutai']?.name, 'Gambus Kutai');
  assert.equal(resolveCatalogInstrument('gaus_kutai')?.name, 'Gambus Kutai');
  assert.equal(CATALOG_BY_ID['sampeq']?.name, 'Sampeq');
  assert.equal(CATALOG_BY_ID['gimar']?.name, 'Gimar');
  assert.equal(CATALOG_BY_ID['kelentangan']?.name, 'Kelentangan');
  assert.equal(CATALOG_BY_ID['babon']?.name, 'Babon Kutai');
  assert.equal(resolveCatalogInstrument('babon_kutai')?.name, 'Babon Kutai');
  assert.equal(CATALOG_BY_ID['piul']?.name, 'Piul');
  assert.equal(CATALOG_BY_ID['kendang_kensang_sabet']?.name, 'Kendang Sabet');
  assert.equal(resolveCatalogInstrument('kendang_sabet')?.name, 'Kendang Sabet');

  // Ensure kendang_wayangan and deprecated wording are completely gone
  assert.equal(CATALOG_BY_ID['kendang_wayangan'], undefined);
  assert.equal(
    FULL_INSTRUMENT_CATALOG.some((item) => item.id === 'kendang_wayangan'),
    false
  );
  assert.equal(
    INSTRUMENT_CATALOG.some((item) => (item.id as string) === 'kendang_wayangan'),
    false
  );

  // Check midiInstruments cleaned labels
  assert.equal(getInstrumentCatalogEntry('gaus_kutai').label, 'Gambus Kutai');
  assert.equal(getInstrumentCatalogEntry('sampeq').label, 'Sampeq');
  assert.equal(getInstrumentCatalogEntry('gimar').label, 'Gimar');
  assert.equal(getInstrumentCatalogEntry('kelentangan').label, 'Kelentangan');
  assert.equal(getInstrumentCatalogEntry('babon_kutai').label, 'Babon Kutai');
  assert.equal(getInstrumentCatalogEntry('piul').label, 'Piul');
});

test('CHANGE_INSTRUMENT_TYPE replaces track instrument while preserving notes and supports all sections + two hands', () => {
  const base = createBlankScore({ notasi: 'angka', laras: 'pelog' });
  base.bagian.push({
    ...JSON.parse(JSON.stringify(base.bagian[0])),
    id: genId('bagian'),
    label: 'Reff',
  });
  // Write a note on track 0 in both sections
  base.bagian[0].instrumen[0].gatra[0].sel[0].lapisan[1] = {
    tipe: 'nada',
    derajat: 3,
    oktaf: 0,
  };
  base.bagian[1].instrumen[0].gatra[0].sel[0].lapisan[1] = {
    tipe: 'nada',
    derajat: 5,
    oktaf: 0,
  };

  let state = createInitialEditorState(base);
  // First: replace track 0 across all matching sections -> Sampeq
  state = editorReducer(state, {
    type: 'CHANGE_INSTRUMENT_TYPE',
    bagianIdx: 0,
    instrumenIdx: 0,
    nextType: 'sampeq',
    catalogInstrumentId: 'sampeq',
    applyToAllSections: true,
  });

  assert.equal(state.score.bagian[0].instrumen[0].jenis, 'sampeq');
  assert.equal(state.score.bagian[0].instrumen[0].catalogInstrumentId, 'sampeq');
  assert.equal(state.score.bagian[0].instrumen[0].label, 'Sampeq');
  assert.equal(state.score.bagian[0].instrumen[0].gatra[0].sel[0].lapisan[1]?.derajat, 3);
  assert.equal(state.score.bagian[1].instrumen[0].jenis, 'sampeq');
  assert.equal(state.score.bagian[1].instrumen[0].catalogInstrumentId, 'sampeq');
  assert.equal(state.score.bagian[1].instrumen[0].gatra[0].sel[0].lapisan[1]?.derajat, 5);

  // Next: replace track 0 on section 0 only -> Grand Piano (adds selKiri, preserves section 1 as Sampeq)
  state = editorReducer(state, {
    type: 'CHANGE_INSTRUMENT_TYPE',
    bagianIdx: 0,
    instrumenIdx: 0,
    nextType: 'piano',
    catalogInstrumentId: 'grand_piano',
    applyToAllSections: false,
  });

  const sec0Track = state.score.bagian[0].instrumen[0];
  const sec1Track = state.score.bagian[1].instrumen[0];
  assert.equal(sec0Track.jenis, 'piano');
  assert.equal(sec0Track.catalogInstrumentId, 'grand_piano');
  assert.equal(sec0Track.label, 'Grand Piano');
  assert.equal(sec0Track.gatra[0].sel[0].lapisan[1]?.tipe, 'nada');
  assert.equal(sec0Track.gatra[0].sel[0].lapisan[1]?.derajat, 3);
  assert.ok(Array.isArray(sec0Track.gatra[0].selKiri) && sec0Track.gatra[0].selKiri.length === 4);
  assert.equal(sec1Track.jenis, 'sampeq');
  assert.equal(sec1Track.catalogInstrumentId, 'sampeq');
});

test('DriveUserSetup persistence stores and clears per-UID sync preferences cleanly', () => {
  const prevWindow = (globalThis as Record<string, unknown>).window;
  const store = new Map<string, string>();
  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  try {
    assert.equal(loadDriveUserSetup('uid-alpha'), null);
    saveDriveUserSetup('uid-alpha', {
      uid: 'uid-alpha',
      configuredAt: '2026-12-11T00:00:00.000Z',
      folderName: DRIVE_FOLDER_NAME,
      syncMode: 'manual',
    });
    const loadedA = loadDriveUserSetup('uid-alpha');
    assert.ok(loadedA);
    assert.equal(loadedA?.syncMode, 'manual');
    assert.equal(loadedA?.folderName, DRIVE_FOLDER_NAME);
    assert.equal(loadDriveUserSetup('uid-beta'), null);

    clearDriveUserSetup('uid-alpha');
    assert.equal(loadDriveUserSetup('uid-alpha'), null);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = prevWindow;
    }
  }
});

test('parseGoogleDriveFolderInput extracts folderId and canonical URL from various Drive links', () => {
  const fromStandard = parseGoogleDriveFolderInput(
    'https://drive.google.com/drive/folders/1AbCDefGhIjKlMnOpQrStUvWxYz?usp=sharing'
  );
  assert.equal(fromStandard?.folderId, '1AbCDefGhIjKlMnOpQrStUvWxYz');
  assert.equal(
    fromStandard?.folderUrl,
    'https://drive.google.com/drive/folders/1AbCDefGhIjKlMnOpQrStUvWxYz'
  );

  const fromMultiAccount = parseGoogleDriveFolderInput(
    'https://drive.google.com/drive/u/0/folders/Folder_ID_123456'
  );
  assert.equal(fromMultiAccount?.folderId, 'Folder_ID_123456');

  const fromQueryId = parseGoogleDriveFolderInput('https://drive.google.com/open?id=QueryId_987654321');
  assert.equal(fromQueryId?.folderId, 'QueryId_987654321');

  const fromRawId = parseGoogleDriveFolderInput('RawFolderId_12345678');
  assert.equal(fromRawId?.folderId, 'RawFolderId_12345678');

  assert.equal(parseGoogleDriveFolderInput('   '), null);
  assert.equal(parseGoogleDriveFolderInput('https://example.com/not-drive'), null);
});

test('sampleBank defines 12 core instruments, velocity layers, humanize bounds, and catalog mapping', () => {
  assert.equal(SAMPLE_INSTRUMENTS.length, 12);
  for (const key of [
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
  ] as const) {
    assert.ok(SAMPLE_INSTRUMENTS.includes(key));
  }
  assert.deepEqual([...VELOCITY_LAYERS], ['pelan', 'sedang', 'keras']);

  assert.equal(selectVelocityLayer(0.2), 'pelan');
  assert.equal(selectVelocityLayer(0.55), 'sedang');
  assert.equal(selectVelocityLayer(0.9), 'keras');

  const low = computeHumanizeOffsets(0, 0);
  const high = computeHumanizeOffsets(1, 1);
  assert.ok(Math.abs(low.timingJitterSec - -0.004) < 1e-6);
  assert.ok(Math.abs(high.timingJitterSec - 0.004) < 1e-6);
  assert.ok(Math.abs(low.velocityScale - 0.95) < 1e-6);
  assert.ok(Math.abs(high.velocityScale - 1.05) < 1e-6);

  assert.equal(mapInstrumentToSampleKey('peking'), 'peking');
  assert.equal(mapInstrumentToSampleKey('balungan', 'saron_barung'), 'saron');
  assert.equal(mapInstrumentToSampleKey('slenthem'), 'slenthem');
  assert.equal(mapInstrumentToSampleKey('gender_barung'), 'gender');
  assert.equal(mapInstrumentToSampleKey('gambang'), 'gambang');
  assert.equal(mapInstrumentToSampleKey('bonang_barung'), 'bonang');
  assert.equal(mapInstrumentToSampleKey('kenong'), 'kenong');
  assert.equal(mapInstrumentToSampleKey('kempul'), 'kempul');
  assert.equal(mapInstrumentToSampleKey('gong'), 'gong');
  assert.equal(mapInstrumentToSampleKey('kendhangan'), 'kendang');
  assert.equal(mapInstrumentToSampleKey('suling'), 'suling');
  assert.equal(mapInstrumentToSampleKey('rebab'), 'rebab');
  assert.equal(mapInstrumentToSampleKey('petik', 'sampeq_kaltim'), 'siter');
});

test('buildPlaybackPlan honors mid-score tempoOverride, larasOverride, pathetOverride, and cross-bar ties', () => {
  const score = makeKepatihanTestScore();
  score.tempo = 60;
  score.laras = 'pelog';
  score.pathet = 'nem';

  score.bagian[0].instrumen[0].gatra.forEach((g) => {
    g.sel.forEach((cell) => {
      cell.lapisan[1] = null;
    });
  });

  const gatra1 = score.bagian[0].instrumen[0].gatra[0];
  const gatra2 = score.bagian[0].instrumen[0].gatra[1];

  // Bar 1: pelog 2, then last cell has tie into bar 2 first cell
  gatra1.sel[0].lapisan[1] = { tipe: 'nada', derajat: 2, oktaf: 0 };
  gatra1.sel[3].lapisan[1] = { tipe: 'nada', derajat: 5, oktaf: 0, tie: true };

  // Bar 2: switch mid-score to tempo 120, slendro sanga; cell 0 receives tie from bar 1
  gatra2.tempoOverride = 120;
  gatra2.larasOverride = 'slendro';
  gatra2.pathetOverride = 'sanga';
  gatra2.sel[0].lapisan[1] = { tipe: 'nada', derajat: 5, oktaf: 0 };
  gatra2.sel[1].lapisan[1] = { tipe: 'nada', derajat: 2, oktaf: 0 };

  const plan = buildPlaybackPlan(score);
  const noteEvents = plan.events.filter((ev) => !ev.isMetronome);
  // 2 notes in gatra1 + 1 untied note in gatra2 (gatra2.sel[0] is tied from gatra1.sel[3])
  assert.equal(noteEvents.length, 3);

  const tiedEvent = noteEvents[1];
  const g2SecondNote = noteEvents[2];

  // Gatra 1 note 1 at 60 BPM (1s/beat); tied note absorbs gatra2.sel[0] at 120 BPM (0.5s/beat) -> >= 1.4s
  assert.ok(tiedEvent.durationSec > 1.35, `Expected tied duration > 1.35s, got ${tiedEvent.durationSec}`);

  // Gatra 2 note uses Slendro tuning rather than Pelog tuning
  const slendroFreq = getNoteFrequency(2, 0, 'slendro', 'sanga');
  const pelogFreq = getNoteFrequency(2, 0, 'pelog', 'nem');
  assert.ok(Math.abs(g2SecondNote.frequencyHz - slendroFreq) < 0.5);
  assert.ok(Math.abs(g2SecondNote.frequencyHz - pelogFreq) > 1);
  // Gatra 2 beats are at 120 BPM -> ~0.5s
  assert.ok(g2SecondNote.durationSec < 0.65);
});

test('generateMusicXml outputs valid MusicXML 4.0 structure with tempo, microtonal alter, and ties', () => {
  const score = makeKepatihanTestScore();
  score.judul = 'Lancaran Uji XML';
  score.bagian[0].instrumen[0].gatra[0].sel[0].lapisan[1] = {
    tipe: 'nada',
    derajat: 3,
    oktaf: 0,
    tie: true,
  };
  score.bagian[0].instrumen[0].gatra[0].sel[1].lapisan[1] = {
    tipe: 'nada',
    derajat: 3,
    oktaf: 0,
  };
  score.bagian[0].instrumen[0].gatra[1].tempoOverride = 96;

  const xml = generateMusicXml(score);
  assert.ok(xml.includes('<score-partwise version="4.0">'));
  assert.ok(xml.includes('<work-title>Lancaran Uji XML</work-title>'));
  assert.ok(xml.includes('<part-list>'));
  assert.ok(xml.includes('<measure number="1">'));
  assert.ok(xml.includes('<measure number="2">'));
  assert.ok(xml.includes('<sound tempo="60"/>'));
  assert.ok(xml.includes('<sound tempo="96"/>'));
  assert.ok(xml.includes('<pitch>'));
  assert.ok(xml.includes('<alter>'));
  assert.ok(xml.includes('<tie type="start"/>'));
  assert.ok(xml.includes('<tie type="stop"/>'));
});

test('Sibelius keyboard shortcuts map R to rest and 1-7 to duration when duration mode is active', () => {
  const restAction = mapKeyEventToAction(
    { code: 'KeyR', shiftKey: false, ctrlKey: false, metaKey: false, altKey: false },
    makeKeyCtx({ sibeliusMode: true, sibeliusDurationMode: false })
  );
  assert.deepEqual(restAction, { type: 'insert_sela' });

  for (const digit of [1, 2, 3, 4, 5, 6, 7] as const) {
    const durAction = mapKeyEventToAction(
      { code: `Digit${digit}`, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false },
      makeKeyCtx({ sibeliusMode: true, sibeliusDurationMode: true })
    );
    assert.deepEqual(durAction, { type: 'set_sibelius_duration', digit });
  }

  // Without sibeliusDurationMode, Digit1 still inserts note 1 as before
  const noteAction = mapKeyEventToAction(
    { code: 'Digit1', shiftKey: false, ctrlKey: false, metaKey: false, altKey: false },
    makeKeyCtx({ sibeliusMode: true, sibeliusDurationMode: false })
  );
  assert.equal(noteAction.type, 'insert_note');
});

test('editorReducer supports SELECT_GATRA, SET_CELL_RANGE_SELECTION, SET_GATRA_OVERRIDES, and SET_SIBELIUS_DURATION', () => {
  const score = makeKepatihanTestScore();
  let state = createInitialEditorState(score);

  // Insert a note at cell 0
  state = editorReducer(state, { type: 'INSERT_NOTE', derajat: 5, oktaf: 0 });
  // Move back to cell 0 and toggle Sibelius durations
  state = editorReducer(state, {
    type: 'SET_ACTIVE_CELL',
    address: { bagianIdx: 0, instrumenIdx: 0, gatraIdx: 0, selIdx: 0, barisTangan: 'kanan' },
  });
  state = editorReducer(state, { type: 'SET_SIBELIUS_DURATION', digit: 3 }); // 1/2 ketuk ('J')
  assert.ok(state.score.bagian[0].instrumen[0].gatra[0].sel[0].lapisan[1]?.mod?.includes('J'));

  state = editorReducer(state, { type: 'SET_SIBELIUS_DURATION', digit: 5 }); // titik = 1
  assert.equal(state.score.bagian[0].instrumen[0].gatra[0].sel[0].lapisan[1]?.titik, 1);

  state = editorReducer(state, { type: 'SET_SIBELIUS_DURATION', digit: 7 }); // tie = true
  assert.equal(state.score.bagian[0].instrumen[0].gatra[0].sel[0].lapisan[1]?.tie, true);

  // Select whole gatra
  state = editorReducer(state, {
    type: 'SELECT_GATRA',
    bagianIdx: 0,
    instrumenIdx: 0,
    gatraIdx: 1,
  });
  assert.equal(state.explicitSelection.length, 4);
  assert.equal(state.activeCell.gatraIdx, 1);

  // Set range selection across cells
  state = editorReducer(state, {
    type: 'SET_CELL_RANGE_SELECTION',
    anchor: { bagianIdx: 0, instrumenIdx: 0, gatraIdx: 0, selIdx: 0, barisTangan: 'kanan' },
    focus: { bagianIdx: 0, instrumenIdx: 0, gatraIdx: 0, selIdx: 2, barisTangan: 'kanan' },
  });
  assert.equal(state.selectionAnchor?.selIdx, 0);
  assert.equal(state.activeCell.selIdx, 2);

  // Mid-score gatra overrides
  state = editorReducer(state, {
    type: 'SET_GATRA_OVERRIDES',
    bagianIdx: 0,
    instrumenIdx: 0,
    gatraIdx: 1,
    tempoOverride: 108,
    larasOverride: 'slendro',
    pathetOverride: 'manyura',
  });
  const g1 = state.score.bagian[0].instrumen[0].gatra[1];
  assert.equal(g1.tempoOverride, 108);
  assert.equal(g1.larasOverride, 'slendro');
  assert.equal(g1.pathetOverride, 'manyura');
});

test('COPY_GATRA and PASTE_GATRA_AFTER copy a complete gatra', () => {
  const score = makeKepatihanTestScore();
  let state = createInitialEditorState(score);
  state = editorReducer(state, { type: 'INSERT_NOTE', derajat: 5, oktaf: 0 });
  state = editorReducer(state, { type: 'COPY_GATRA' });

  assert.ok(state.gatraClipboard);
  assert.equal(state.gatraClipboard.sel.length, 4);

  const beforeCount = state.score.bagian[0].instrumen[0].gatra.length;
  state = editorReducer(state, { type: 'PASTE_GATRA_AFTER' });
  const gatra = state.score.bagian[0].instrumen[0].gatra;

  assert.equal(gatra.length, beforeCount + 1);
  assert.equal(gatra[1].nomor, 2);
  assert.equal(gatra[1].sel[0].lapisan[1]?.tipe, 'nada');
});

test('SELECT_ALL_TRACK follows the active hand and variable gatra lengths', () => {
  const score = makeKepatihanTestScore();
  const ins = score.bagian[0].instrumen[0];
  ins.gatra[0].selKiri = [createEmptyCell(0), createEmptyCell(1), createEmptyCell(2)];
  ins.gatra[1].selKiri = [createEmptyCell(0), createEmptyCell(1)];
  ins.gatra[2].selKiri = [createEmptyCell(0)];
  ins.gatra[3].selKiri = [createEmptyCell(0)];
  let state = createInitialEditorState(score);
  state = editorReducer(state, {
    type: 'SET_ACTIVE_CELL',
    address: { bagianIdx: 0, instrumenIdx: 0, gatraIdx: 0, selIdx: 0, barisTangan: 'kiri' },
  });

  state = editorReducer(state, { type: 'SELECT_ALL_TRACK' });

  assert.equal(state.explicitSelection.length, 7);
  assert.ok(state.explicitSelection.every((address) => address.barisTangan === 'kiri'));
  assert.deepEqual(
    state.explicitSelection.map((address) => [address.gatraIdx, address.selIdx]),
    [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 0],
      [1, 1],
      [2, 0],
      [3, 0],
    ],
  );
});

test('saveProjectLocally confirms the localStorage fallback when IndexedDB is unavailable', async () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
      },
    },
  });

  try {
    const score = createBlankScore({ notasi: 'kepatihan' });
    const result = await saveProjectLocally(score);
    const saved = [...values.entries()].find(([key]) => key.includes('projects'));
    assert.ok(saved);
    assert.equal(JSON.parse(saved[1])[0].id, score.id);
    assert.equal(result.data[0].id, score.id);
  } finally {
    if (originalWindow) {
      Object.defineProperty(globalThis, 'window', originalWindow);
    } else {
      Reflect.deleteProperty(globalThis, 'window');
    }
  }
});

test('saveProjectLocally reports failure when both local stores are unavailable', async () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      localStorage: {
        getItem: () => {
          throw new Error('Storage unavailable');
        },
        setItem: () => {
          throw new Error('Storage unavailable');
        },
      },
    },
  });

  try {
    await assert.rejects(
      saveProjectLocally(createBlankScore({ notasi: 'kepatihan' })),
      /Partitur tidak dapat disimpan di perangkat/,
    );
  } finally {
    if (originalWindow) {
      Object.defineProperty(globalThis, 'window', originalWindow);
    } else {
      Reflect.deleteProperty(globalThis, 'window');
    }
  }
});

test('COPY_SELECTION and PASTE_AT_ACTIVE copy a selected range', () => {
  const score = makeKepatihanTestScore();
  let state = createInitialEditorState(score);
  state = editorReducer(state, {
    type: 'UPDATE_SCORE_DIRECT',
    recordHistory: false,
    updater: (nextScore) => {
      const gatra = nextScore.bagian[0].instrumen[0].gatra[0];
      gatra.sel[0].lapisan[1] = { tipe: 'nada', derajat: 5, oktaf: 0 };
      gatra.sel[1].lapisan[1] = { tipe: 'nada', derajat: 6, oktaf: 0 };
      return nextScore;
    },
  });
  state = editorReducer(state, {
    type: 'SET_CELL_RANGE_SELECTION',
    anchor: { bagianIdx: 0, instrumenIdx: 0, gatraIdx: 0, selIdx: 0, barisTangan: 'kanan' },
    focus: { bagianIdx: 0, instrumenIdx: 0, gatraIdx: 0, selIdx: 1, barisTangan: 'kanan' },
  });
  state = editorReducer(state, { type: 'COPY_SELECTION' });
  assert.equal(state.clipboard.length, 2);

  state = editorReducer(state, {
    type: 'SET_ACTIVE_CELL',
    address: { bagianIdx: 0, instrumenIdx: 0, gatraIdx: 1, selIdx: 0, barisTangan: 'kanan' },
  });
  state = editorReducer(state, { type: 'PASTE_AT_ACTIVE', mode: 'overwrite' });
  const target = state.score.bagian[0].instrumen[0].gatra[1];
  assert.equal(target.sel[0].lapisan[1]?.tipe, 'nada');
  assert.equal(target.sel[1].lapisan[1]?.tipe, 'nada');
});

test('KRIDHAMARDAWA_SYMBOLS includes all 9 categories, 28 kendhang strokes, and expected characters', () => {
  const categories = new Set(KRIDHAMARDAWA_SYMBOLS.map((s) => s.category));
  assert.deepEqual(
    [...categories].sort(),
    [
      'kendhang',
      'kolotomik',
      'lain_lain',
      'nada_rendah',
      'nada_tengah',
      'nada_tinggi',
      'plesedan',
      'rebab',
      'vokal_harga',
    ].sort()
  );
  assert.equal(getKridhamardawaSymbolsByCategory('kendhang').length, 28);
  assert.equal(findKridhamardawaSymbol('nada_oktaf_rendah_1')?.char, 'q');
  assert.equal(findKridhamardawaSymbol('nada_oktaf_tengah_5')?.char, '5');
  assert.equal(findKridhamardawaSymbol('nada_oktaf_tinggi_7')?.char, '&');
  assert.equal(findKridhamardawaSymbol('kempul_kenong')?.char, 'np');
  assert.equal(findKridhamardawaSymbol('gong_hageng')?.char, 'g');
});

test('REMOVE_GATRA deletes gatra when > 1 remain and clears single remaining gatra with toast feedback', () => {
  const score = makeKepatihanTestScore();
  let state = createInitialEditorState(score);
  const initialCount = state.score.bagian[0].instrumen[0].gatra.length;
  assert.equal(initialCount, 4);

  // Select and populate notes first
  state = editorReducer(state, { type: 'INSERT_NOTE', derajat: 6, oktaf: 0 });
  state = editorReducer(state, {
    type: 'SELECT_GATRA',
    bagianIdx: 0,
    instrumenIdx: 0,
    gatraIdx: 1,
  });

  // Delete second gatra
  state = editorReducer(state, {
    type: 'REMOVE_GATRA',
    bagianIdx: 0,
    instrumenIdx: 0,
    gatraIdx: 1,
  });
  assert.equal(state.score.bagian[0].instrumen[0].gatra.length, initialCount - 1);
  assert.equal(state.score.bagian[0].instrumen[0].gatra[0].nomor, 1);
  assert.equal(state.explicitSelection.length, 0);
  assert.ok(state.toast?.message.includes('dihapus'));

  // Delete remaining extra gatras until only 1 remains
  while (state.score.bagian[0].instrumen[0].gatra.length > 1) {
    state = editorReducer(state, {
      type: 'REMOVE_GATRA',
      bagianIdx: 0,
      instrumenIdx: 0,
      gatraIdx: state.score.bagian[0].instrumen[0].gatra.length - 1,
    });
  }
  assert.equal(state.score.bagian[0].instrumen[0].gatra.length, 1);

  // Put a note in the remaining gatra and delete it -> should empty cells and notify user
  state = editorReducer(state, {
    type: 'SET_ACTIVE_CELL',
    address: { bagianIdx: 0, instrumenIdx: 0, gatraIdx: 0, selIdx: 0, barisTangan: 'kanan' },
  });
  state = editorReducer(state, { type: 'INSERT_NOTE', derajat: 3, oktaf: 0 });
  assert.equal(state.score.bagian[0].instrumen[0].gatra[0].sel[0].lapisan[1]?.tipe, 'nada');

  state = editorReducer(state, {
    type: 'REMOVE_GATRA',
    bagianIdx: 0,
    instrumenIdx: 0,
    gatraIdx: 0,
  });
  assert.equal(state.score.bagian[0].instrumen[0].gatra.length, 1);
  assert.equal(state.score.bagian[0].instrumen[0].gatra[0].sel[0].lapisan[1], null);
  assert.ok(state.toast?.message.includes('dikosongkan'));
});

test('All 28 kendang strokes have distinct acoustic multipliers, valid WAV sample mapping, and WAV files exist on disk', () => {
  const kendangSymbols = getKridhamardawaSymbolsByCategory('kendhang');
  assert.equal(kendangSymbols.length, 28);
  assert.equal(KENDHANG_STROKES.length, 28);

  // Every primary WAV filename referenced in KENDHANG_AUDIO_SAMPLES must exist in public/samples/kendang
  const sampleDir = path.resolve(process.cwd(), 'public', 'samples', 'kendang');
  Object.entries(KENDHANG_AUDIO_SAMPLES).forEach(([kode, fileName]) => {
    const filePath = path.join(sampleDir, fileName);
    assert.ok(fs.existsSync(filePath), `Missing kendang WAV sample for ${kode}: ${filePath}`);
    assert.ok(fs.statSync(filePath).size > 1000, `Empty kendang WAV sample: ${fileName}`);
  });

  // Every one of the 28 kendang stroke codes & font glyph chars resolves a real WAV file on disk
  for (const stroke of KENDHANG_STROKES) {
    const resolvedWav = resolveKendhangAudioFile(stroke.kode);
    assert.ok(resolvedWav, `No WAV fallback mapped for kendang stroke "${stroke.kode}"`);
    assert.ok(
      fs.existsSync(path.join(sampleDir, resolvedWav)),
      `Mapped WAV file missing for "${stroke.kode}": ${resolvedWav}`
    );
  }
  for (const sym of kendangSymbols) {
    const mapped = KRIDHAMARDAWA_SYMBOL_MAPPINGS[sym.char];
    assert.ok(mapped?.kendhangKode, `Missing KRIDHAMARDAWA_SYMBOL_MAPPINGS for char "${sym.char}"`);
    const resolvedWav = resolveKendhangAudioFile(mapped.kendhangKode);
    assert.ok(
      resolvedWav && fs.existsSync(path.join(sampleDir, resolvedWav)),
      `Missing WAV for char "${sym.char}" -> "${mapped.kendhangKode}"`
    );
  }

  // No substring collisions in getKendangVariantMultiplier
  assert.notDeepEqual(getKendangVariantMultiplier('kret'), getKendangVariantMultiplier('ket'));
  assert.notDeepEqual(getKendangVariantMultiplier('tlong'), getKendangVariantMultiplier('lung'));
  assert.notDeepEqual(getKendangVariantMultiplier('tlung'), getKendangVariantMultiplier('lung'));
  assert.notDeepEqual(getKendangVariantMultiplier('dlong'), getKendangVariantMultiplier('lung'));
  assert.notDeepEqual(getKendangVariantMultiplier('teg'), getKendangVariantMultiplier('dhah'));
  assert.notDeepEqual(getKendangVariantMultiplier('tong'), getKendangVariantMultiplier('dhah'));
  assert.notDeepEqual(getKendangVariantMultiplier('dhen'), getKendangVariantMultiplier('dhah'));
  assert.notDeepEqual(getKendangVariantMultiplier('dhet'), getKendangVariantMultiplier('dhah'));
  assert.notDeepEqual(getKendangVariantMultiplier('hen'), getKendangVariantMultiplier('dhah'));
  assert.notDeepEqual(getKendangVariantMultiplier('hut'), getKendangVariantMultiplier('dhah'));
  assert.notDeepEqual(getKendangVariantMultiplier('ndak'), getKendangVariantMultiplier('ket'));
});

test('Kendang and metallic percussion tracks build valid playback events and export to TXT/MIDI/MusicXML', () => {
  const score = createBlankScore({
    judul: 'Uji Kendhang Lintas Platform',
    notasi: 'kepatihan',
    laras: 'pelog',
    pathet: 'nem',
    tempo: 72,
    gatraCount: 1,
  });

  // Add a kendhangan track and a kecrek metallic percussion track
  const kendangTrack = {
    id: genId('inst'),
    jenis: 'kendhangan' as const,
    catalogInstrumentId: 'kendhang_ciblon',
    label: 'Kendhang Ciblon',
    lapisanAktif: 1 as const,
    gatra: [
      {
        ...createEmptyGatra(1, false, 4),
        sel: [
          { ...createEmptyCell(), lapisan: { 1: { tipe: 'kendhang' as const, kode: 'dhah' } } },
          { ...createEmptyCell(), lapisan: { 1: { tipe: 'kendhang' as const, kode: 'kret' } } },
          { ...createEmptyCell(), lapisan: { 1: { tipe: 'kendhang' as const, kode: 'tlung' } } },
          { ...createEmptyCell(), lapisan: { 1: { tipe: 'kendhang' as const, kode: 'tak' } } },
        ],
      },
    ],
  };

  const kecrekTrack = {
    id: genId('inst'),
    jenis: 'keprak_kecrek' as const,
    label: 'Keprak / Kecrek',
    lapisanAktif: 1 as const,
    gatra: [
      {
        ...createEmptyGatra(1, false, 4),
        sel: [
          { ...createEmptyCell(), lapisan: { 1: { tipe: 'nada' as const, derajat: 1 as const, oktaf: 0 as const } } },
          createEmptyCell(),
          createEmptyCell(),
          createEmptyCell(),
        ],
      },
    ],
  };

  score.bagian[0].instrumen.push(kendangTrack, kecrekTrack);

  const plan = buildPlaybackPlan(score);
  const kendangEvents = plan.events.filter((e) => e.instrument === 'kendhangan');
  assert.deepEqual(
    kendangEvents.map((e) => e.kendhangKode),
    ['dhah', 'kret', 'tlung', 'tak']
  );
  assert.ok(kendangEvents.every((e) => e.isPercussion === true));

  const kecrekEvents = plan.events.filter((e) => e.instrument === 'keprak_kecrek');
  assert.equal(kecrekEvents.length, 1);
  assert.equal(kecrekEvents[0].timbreFamily, 'percussion_metallic');

  const kridhaTxt = generateKridhamardawaTxt(score);
  assert.ok(kridhaTxt.includes('Uji Kendhang Lintas Platform'));
  assert.ok(kridhaTxt.includes('Kendhang Ciblon'));

  const unicodeTxt = generateGenericUnicodeTxt(score);
  assert.ok(unicodeTxt.includes('Uji Kendhang Lintas Platform'));

  const midiBytes = buildMidiFileBytes(score);
  assert.equal(String.fromCharCode(...midiBytes.slice(0, 4)), 'MThd');

  const xml = generateMusicXml(score);
  assert.ok(xml.includes('<score-partwise'));
  assert.ok(xml.includes('Kendhang Ciblon'));
});

test('formatShortcutForOS adapts shortcuts safely across non-Apple and Apple platforms', () => {
  const prevNav = (globalThis as Record<string, unknown>).navigator;
  try {
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { platform: 'Win32', userAgent: 'Windows NT 10.0' },
    });
    assert.equal(formatShortcutForOS('Ctrl+Shift+S'), 'Ctrl+Shift+S');

    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { platform: 'MacIntel', userAgent: 'Macintosh' },
    });
    assert.equal(formatShortcutForOS('Ctrl+Shift+S'), '⌘⇧S');
  } finally {
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: prevNav,
    });
  }
});

test('GitHub Pages deployment workflow, postbuild verification, and asset paths are properly configured', () => {
  const root = process.cwd();
  const workflowPath = path.join(root, '.github', 'workflows', 'deploy.yml');
  assert.ok(fs.existsSync(workflowPath), 'Missing .github/workflows/deploy.yml');
  const workflow = fs.readFileSync(workflowPath, 'utf8');
  assert.ok(workflow.includes('actions/configure-pages@v5'));
  assert.ok(workflow.includes('actions/upload-pages-artifact@v3'));
  assert.ok(workflow.includes('actions/deploy-pages@v4'));
  assert.ok(workflow.includes('npm run build'));

  const postbuildPath = path.join(root, 'scripts', 'postbuild-pages.mjs');
  assert.ok(fs.existsSync(postbuildPath), 'Missing scripts/postbuild-pages.mjs');

  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as {
    scripts?: Record<string, string>;
  };
  assert.ok(pkg.scripts?.build?.includes('scripts/postbuild-pages.mjs'));

  const css = fs.readFileSync(path.join(root, 'src', 'index.css'), 'utf8');
  assert.ok(css.includes('url("../fonts/kridhamardawa-regular.otf")'));
  assert.ok(css.includes('url("../fonts/kridhamardawa-bold.otf")'));
  assert.equal(css.includes('url("./fonts/'), false);
});

test('Anti-blankpage safeguards: pre-mount watchdog, vite:preloadError, and lazy Firebase init', async () => {
  const root = process.cwd();
  const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('__LARAS_ETAM_MOUNTED__'));
  assert.ok(indexHtml.includes('__larasEtamShowBootFallback'));
  assert.ok(indexHtml.includes('__larasEtamRecoverCaches'));
  assert.ok(indexHtml.includes('isCriticalAppAsset'));
  assert.ok(indexHtml.includes('<noscript>'));

  const mainTsx = fs.readFileSync(path.join(root, 'src', 'main.tsx'), 'utf8');
  assert.ok(mainTsx.includes('vite:preloadError'));
  assert.ok(mainTsx.includes('window.__LARAS_ETAM_MOUNTED__ = true'));
  assert.ok(mainTsx.includes('FirebaseErrorBoundary'));

  const firestoreStore = fs.readFileSync(path.join(root, 'src', 'account', 'firestoreScoreStore.ts'), 'utf8');
  assert.equal(firestoreStore.includes('const firestore = getFirestore('), false);

  // subscribeAuthState tidak melempar error di lingkungan tanpa DOM/browser
  let receivedUser: unknown = 'unset';
  const unsub = subscribeAuthState((u) => {
    receivedUser = u;
  });
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(typeof unsub, 'function');
  unsub();
  assert.ok(receivedUser === null || typeof receivedUser === 'object');
});

test('Sibelius Numpad acts as dedicated Keypad (duration, dot, rest, chromatic) even during Note Input mode', () => {
  const noteCtx = makeKeyCtx({ sibeliusMode: true, sibeliusDurationMode: false });

  for (const digit of [1, 2, 3, 4, 5, 6, 7] as const) {
    const numpadAction = mapKeyEventToAction(
      { code: `Numpad${digit}`, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false },
      noteCtx
    );
    assert.deepEqual(numpadAction, { type: 'set_sibelius_duration', digit });
  }

  assert.deepEqual(
    mapKeyEventToAction(
      { code: 'Numpad0', shiftKey: false, ctrlKey: false, metaKey: false, altKey: false },
      noteCtx
    ),
    { type: 'insert_sela' }
  );

  assert.deepEqual(
    mapKeyEventToAction(
      { code: 'NumpadDecimal', shiftKey: false, ctrlKey: false, metaKey: false, altKey: false },
      noteCtx
    ),
    { type: 'set_sibelius_duration', digit: 5 }
  );

  assert.deepEqual(
    mapKeyEventToAction(
      { code: 'NumpadAdd', shiftKey: false, ctrlKey: false, metaKey: false, altKey: false },
      noteCtx
    ),
    { type: 'toggle_kromatik', kind: 'naik' }
  );

  assert.deepEqual(
    mapKeyEventToAction(
      { code: 'NumpadSubtract', shiftKey: false, ctrlKey: false, metaKey: false, altKey: false },
      noteCtx
    ),
    { type: 'toggle_kromatik', kind: 'turun' }
  );

  // Top-row Digit1 still inserts pitch while sibeliusDurationMode is false
  const topRowPitch = mapKeyEventToAction(
    { code: 'Digit1', shiftKey: false, ctrlKey: false, metaKey: false, altKey: false },
    noteCtx
  );
  assert.equal(topRowPitch.type, 'insert_note');
});
