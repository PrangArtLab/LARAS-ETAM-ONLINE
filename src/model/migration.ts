import {
  Cell,
  CustomNotationPack,
  EngravingRules,
  Gatra,
  InstrumentTrack,
  InstrumentType,
  LayerNumber,
  Score,
  ScoreSection,
  SistemNada,
  TimeSignatureSpec,
  Token,
} from './types';
import {
  getCellCountForTimeSignature,
  parseTimeSignatureString,
} from './timeSignature';
import {
  createDefaultMidiConfig,
  getInstrumentCatalogEntry,
} from '../notasi/midiInstruments';
import {
  inferGmProgramForCatalog,
  isCatalogTwoHands,
  resolveCatalogInstrument,
} from '../audio/instrumentCatalog';
import { normalizePaperSize } from './paper';

export const CURRENT_SCORE_VERSION = 3;

let idCounter = 0;

export function genId(prefix = 'id'): string {
  idCounter = (idCounter + 1) % 100000;
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}_${rand}`;
}

export function createEmptyCell(posisi = 0): Cell {
  return {
    id: genId('sel'),
    posisi,
    lapisan: { 1: null },
  };
}

export function createEmptyGatra(
  nomor = 1,
  withLeftHand = false,
  cellCount = 4
): Gatra {
  const count = Math.max(1, Math.min(16, cellCount));
  const sel = Array.from({ length: count }, (_, idx) => createEmptyCell(idx));
  return {
    id: genId('gatra'),
    nomor,
    sel,
    ...(withLeftHand
      ? {
          selKiri: Array.from({ length: count }, (_, idx) => createEmptyCell(idx)),
        }
      : {}),
  };
}

export function isTwoRowInstrument(jenis: InstrumentType): boolean {
  return getInstrumentCatalogEntry(jenis).twoHands;
}

export function getDefaultInstrumentLabel(jenis: InstrumentType): string {
  return getInstrumentCatalogEntry(jenis).label;
}

export function createDefaultEngravingRules(): EngravingRules {
  return {
    jarakMinSimbolPx: 6,
    hindariTabrakanLirik: true,
    kolotomikDalamKotak: true,
    tampilkanNomorGatra: true,
    resetNomorGatraPerBagian: false,
    jarakAntarBarisPx: 14,
    jarakAntarSistemPx: 22,
    lineHeightMode: 'otomatis',
    cetakHitamPutih: true,
    gayaStafPreset: 'Balungan',
    fontJudul: 'serif',
    tampilkanHeaderPathet: true,
    tampilkanKreditFont: true,
    tampilkanTandaBirama: true,
    tampilkanTempoPadaSheet: true,
  };
}

export const DEFAULT_ENGRAVING_RULES: EngravingRules = createDefaultEngravingRules();

export function getCellToken(cell: Cell | undefined, layer: LayerNumber = 1): Token | null {
  if (!cell) return null;
  return cell.lapisan?.[layer] ?? null;
}

export function createInstrumentTrack(
  jenis: InstrumentType,
  gatraCount = 4,
  cellCount = 4,
  catalogInstrumentId?: string
): InstrumentTrack {
  const catInst = catalogInstrumentId ? resolveCatalogInstrument(catalogInstrumentId) : undefined;
  const twoRow = catInst ? isCatalogTwoHands(catInst) : isTwoRowInstrument(jenis);
  const gatra: Gatra[] = [];
  for (let i = 0; i < Math.max(1, gatraCount); i += 1) {
    gatra.push(createEmptyGatra(i + 1, twoRow, cellCount));
  }
  const baseMidi = createDefaultMidiConfig(jenis);
  const inferred = catInst ? inferGmProgramForCatalog(catInst) : null;
  const midiConfig = catInst && inferred
    ? {
        ...baseMidi,
        gmProgram: inferred.gmProgram,
        isPercussion: inferred.isPercussion,
        timbreFamily: catInst.timbreProfile,
        octaveTranspose: catInst.transposeSemitones
          ? Math.round(catInst.transposeSemitones / 12)
          : baseMidi.octaveTranspose,
      }
    : baseMidi;

  return {
    id: genId('inst'),
    jenis,
    ...(catInst ? { catalogInstrumentId: catInst.id } : {}),
    label: catInst ? catInst.name : getDefaultInstrumentLabel(jenis),
    lapisanAktif: 1,
    midiConfig,
    gatra,
  };
}

export function resizeGatraCells(gatra: Gatra, targetCount: number, withLeftHand: boolean): Gatra {
  const count = Math.max(1, Math.min(16, targetCount));
  const nextSel = [...gatra.sel];
  while (nextSel.length < count) {
    nextSel.push(createEmptyCell(nextSel.length));
  }
  if (nextSel.length > count) {
    nextSel.length = count;
  }
  let nextKiri = gatra.selKiri ? [...gatra.selKiri] : undefined;
  if (withLeftHand) {
    if (!nextKiri) nextKiri = [];
    while (nextKiri.length < count) {
      nextKiri.push(createEmptyCell(nextKiri.length));
    }
    if (nextKiri.length > count) {
      nextKiri.length = count;
    }
  }
  return {
    ...gatra,
    sel: nextSel.map((c, idx) => ({ ...c, posisi: idx })),
    ...(nextKiri ? { selKiri: nextKiri.map((c, idx) => ({ ...c, posisi: idx })) } : {}),
  };
}

export function getEffectiveSistemNada(
  score: Score,
  bagOrIdx: number | ScoreSection = 0
): SistemNada {
  const sec = typeof bagOrIdx === 'number' ? score.bagian[bagOrIdx] : bagOrIdx;
  if (sec?.sistemNada) return sec.sistemNada;
  if (sec?.laras) return sec.laras === 'slendro' ? 'slendro' : 'pelog';
  if (
    score.sistemNada === 'diatonis_umum' ||
    score.sistemNada === 'diatonis_minor' ||
    score.sistemNada === 'pentatonik_mayor' ||
    score.sistemNada === 'pentatonik_minor' ||
    score.sistemNada === 'kustom'
  ) {
    return score.sistemNada;
  }
  return score.laras === 'slendro' ? 'slendro' : 'pelog';
}

// Migrasi skema versi lama (v1 / v2) ke v3 saat ini + dukungan Studio
export function migrateScoreToCurrentVersion(raw: unknown): Score {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Partial<Score> & Record<string, unknown>;
  const now = new Date().toISOString();

  const laras = obj.laras === 'slendro' || obj.laras === 'pelog' ? obj.laras : 'pelog';
  const sistemNada: SistemNada =
    obj.sistemNada === 'diatonis_umum' ||
    obj.sistemNada === 'diatonis_minor' ||
    obj.sistemNada === 'pentatonik_mayor' ||
    obj.sistemNada === 'pentatonik_minor' ||
    obj.sistemNada === 'slendro' ||
    obj.sistemNada === 'pelog' ||
    obj.sistemNada === 'kustom'
      ? obj.sistemNada
      : laras === 'slendro'
      ? 'slendro'
      : 'pelog';

  const defaultPathet = '';
  const validPathets = ['nem', 'sanga', 'manyura', 'lima', 'barang', 'bem', ''];
  const pathet =
    typeof obj.pathet === 'string' && validPathets.includes(obj.pathet)
      ? (obj.pathet as Score['pathet'])
      : defaultPathet;

  const validNotasi = ['angka', 'kepatihan', 'ganda', 'gabungan', 'umum'];
  const notasi =
    typeof obj.notasi === 'string' && validNotasi.includes(obj.notasi)
      ? (obj.notasi as Score['notasi'])
      : 'kepatihan';

  const biramaStr = typeof obj.birama === 'string' && obj.birama ? obj.birama : '4/4';
  const biramaSpec: TimeSignatureSpec =
    obj.biramaSpec && typeof obj.biramaSpec === 'object'
      ? (obj.biramaSpec as TimeSignatureSpec)
      : parseTimeSignatureString(biramaStr);

  const defaultCellsCount = getCellCountForTimeSignature(biramaSpec);

  const rawBagian = Array.isArray(obj.bagian) ? obj.bagian : [];
  const bagian: Score['bagian'] = rawBagian.map((b, bi) => {
    const bObj = (b && typeof b === 'object' ? b : {}) as Record<string, unknown>;
    const secBirama =
      bObj.biramaOverride && typeof bObj.biramaOverride === 'object'
        ? (bObj.biramaOverride as TimeSignatureSpec)
        : biramaSpec;
    const rawInst = Array.isArray(bObj.instrumen) ? bObj.instrumen : [];
    const instrumen: InstrumentTrack[] = rawInst.map((ins) => {
      const insObj = (ins && typeof ins === 'object' ? ins : {}) as Record<string, unknown>;
      const jenis = (insObj.jenis as InstrumentType) || 'balungan';
      const twoRow = isTwoRowInstrument(jenis);
      const rawGatra = Array.isArray(insObj.gatra) ? insObj.gatra : [];
      const gatra: Gatra[] = rawGatra.map((g, gi) => {
        const gObj = (g && typeof g === 'object' ? g : {}) as Record<string, unknown>;
        const gBirama =
          gObj.biramaOverride && typeof gObj.biramaOverride === 'object'
            ? (gObj.biramaOverride as TimeSignatureSpec)
            : secBirama;
        const targetCellCount = getCellCountForTimeSignature(gBirama);
        const rawSel = Array.isArray(gObj.sel) ? gObj.sel : [];
        const sel: Cell[] = rawSel.map((c, ci) => {
          const cObj = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
          const legacyToken = cObj.token as Token | null | undefined;
          const lapisan =
            cObj.lapisan && typeof cObj.lapisan === 'object'
              ? (cObj.lapisan as Cell['lapisan'])
              : { 1: legacyToken ?? null };
          return {
            id: typeof cObj.id === 'string' ? cObj.id : genId('sel'),
            posisi: typeof cObj.posisi === 'number' ? cObj.posisi : ci,
            lapisan,
            lirik: typeof cObj.lirik === 'string' ? cObj.lirik : undefined,
            simbolAkor: typeof cObj.simbolAkor === 'string' ? cObj.simbolAkor : undefined,
            jariRebab:
              cObj.jariRebab === 'a' ||
              cObj.jariRebab === 'b' ||
              cObj.jariRebab === 'c' ||
              cObj.jariRebab === 'd'
                ? cObj.jariRebab
                : undefined,
            teksStaf: typeof cObj.teksStaf === 'string' ? cObj.teksStaf : undefined,
            teksSistem: typeof cObj.teksSistem === 'string' ? cObj.teksSistem : undefined,
            gayaTeks:
              cObj.gayaTeks && typeof cObj.gayaTeks === 'object'
                ? (cObj.gayaTeks as Cell['gayaTeks'])
                : undefined,
          };
        });
        while (sel.length < Math.max(1, targetCellCount)) sel.push(createEmptyCell(sel.length));
        const rawKiri = Array.isArray(gObj.selKiri) ? (gObj.selKiri as Cell[]) : undefined;
        const selKiri =
          rawKiri ??
          (twoRow ? Array.from({ length: sel.length }, (_, p) => createEmptyCell(p)) : undefined);
        return {
          id: typeof gObj.id === 'string' ? gObj.id : genId('gatra'),
          nomor: typeof gObj.nomor === 'number' ? gObj.nomor : gi + 1,
          sel,
          ...(selKiri ? { selKiri } : {}),
          ...(gObj.biramaOverride ? { biramaOverride: gObj.biramaOverride as TimeSignatureSpec } : {}),
          ...(gObj.garisBirama === 'tunggal' ||
          gObj.garisBirama === 'ganda' ||
          gObj.garisBirama === 'ulang_buka' ||
          gObj.garisBirama === 'ulang_tutup'
            ? { garisBirama: gObj.garisBirama }
            : {}),
          ...(gObj.istirahatPenuh ? { istirahatPenuh: true } : {}),
          ...(typeof gObj.tempoOverride === 'number' ? { tempoOverride: gObj.tempoOverride } : {}),
          ...(typeof gObj.tempoIstilahOverride === 'string'
            ? { tempoIstilahOverride: gObj.tempoIstilahOverride }
            : {}),
          ...(gObj.larasOverride === 'slendro' || gObj.larasOverride === 'pelog'
            ? { larasOverride: gObj.larasOverride }
            : {}),
          ...(typeof gObj.pathetOverride === 'string'
            ? { pathetOverride: gObj.pathetOverride as Gatra['pathetOverride'] }
            : {}),
          ...(typeof gObj.sistemNadaOverride === 'string'
            ? { sistemNadaOverride: gObj.sistemNadaOverride as SistemNada }
            : {}),
          namaTabuhan: typeof gObj.namaTabuhan === 'string' ? gObj.namaTabuhan : undefined,
          komentar: typeof gObj.komentar === 'string' ? gObj.komentar : undefined,
          systemBreak: Boolean(gObj.systemBreak),
          pageBreak: Boolean(gObj.pageBreak),
        };
      });
      if (gatra.length === 0) gatra.push(createEmptyGatra(1, twoRow, defaultCellsCount));

      const rawMidi =
        insObj.midiConfig && typeof insObj.midiConfig === 'object'
          ? (insObj.midiConfig as InstrumentTrack['midiConfig'])
          : createDefaultMidiConfig(jenis);

      const rawCatalogId =
        typeof insObj.catalogInstrumentId === 'string' ? insObj.catalogInstrumentId : undefined;
      return {
        id: typeof insObj.id === 'string' ? insObj.id : genId('inst'),
        jenis,
        ...(rawCatalogId ? { catalogInstrumentId: rawCatalogId } : {}),
        label:
          typeof insObj.label === 'string'
            ? insObj.label
            : typeof insObj.namaTampil === 'string'
            ? insObj.namaTampil
            : getDefaultInstrumentLabel(jenis),
        notasiTampil:
          insObj.notasiTampil === 'angka' ||
          insObj.notasiTampil === 'kepatihan' ||
          insObj.notasiTampil === 'ganda'
            ? insObj.notasiTampil
            : undefined,
        lapisanAktif:
          insObj.lapisanAktif === 1 ||
          insObj.lapisanAktif === 2 ||
          insObj.lapisanAktif === 3 ||
          insObj.lapisanAktif === 4
            ? insObj.lapisanAktif
            : 1,
        midiConfig: rawMidi,
        gatra,
      };
    });

    if (instrumen.length === 0) {
      instrumen.push(createInstrumentTrack('balungan', 4, defaultCellsCount));
    }

    return {
      id: typeof bObj.id === 'string' ? bObj.id : genId('bagian'),
      label: typeof bObj.label === 'string' ? bObj.label : `Bagian ${bi + 1}`,
      ...(bObj.notasi === 'kepatihan' || bObj.notasi === 'angka' || bObj.notasi === 'ganda'
        ? { notasi: bObj.notasi }
        : {}),
      ...(typeof bObj.irama === 'string' ? { irama: bObj.irama as Score['irama'] } : {}),
      ...(bObj.laras === 'slendro' || bObj.laras === 'pelog' ? { laras: bObj.laras } : {}),
      ...(Array.isArray(bObj.larasCampuran)
        ? { larasCampuran: bObj.larasCampuran as Score['larasCampuran'] }
        : {}),
      ...(bObj.sistemNada ? { sistemNada: bObj.sistemNada as SistemNada } : {}),
      ...(typeof bObj.pathet === 'string' ? { pathet: bObj.pathet as Score['pathet'] } : {}),
      ...(Array.isArray(bObj.pathetCampuran)
        ? { pathetCampuran: bObj.pathetCampuran as Score['pathetCampuran'] }
        : {}),
      ...(typeof bObj.tempo === 'number' ? { tempo: bObj.tempo } : {}),
      ...(typeof bObj.tempoIstilah === 'string' ? { tempoIstilah: bObj.tempoIstilah } : {}),
      ...(bObj.biramaOverride
        ? { biramaOverride: bObj.biramaOverride as TimeSignatureSpec }
        : {}),
      instrumen,
    };
  });

  if (bagian.length === 0) {
    bagian.push({
      id: genId('bagian'),
      label: 'Umpak',
      instrumen: [createInstrumentTrack('balungan', 4, defaultCellsCount)],
    });
  }

  const rawBentuk = (obj.bentukGendhing && typeof obj.bentukGendhing === 'object'
    ? obj.bentukGendhing
    : {}) as Record<string, unknown>;

  const aturanUkiran: EngravingRules = {
    ...createDefaultEngravingRules(),
    ...((obj.aturanUkiran && typeof obj.aturanUkiran === 'object'
      ? obj.aturanUkiran
      : {}) as Partial<EngravingRules>),
  };

  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : genId('score'),
    versi: CURRENT_SCORE_VERSION,
    judul: typeof obj.judul === 'string' && obj.judul.trim() ? obj.judul : 'Partitur Tanpa Judul',
    ...(typeof obj.subjudul === 'string' ? { subjudul: obj.subjudul } : {}),
    pengarang: typeof obj.pengarang === 'string' ? obj.pengarang : '',
    ...(typeof obj.penulisLirik === 'string' ? { penulisLirik: obj.penulisLirik } : {}),
    ...(typeof obj.arranger === 'string' ? { arranger: obj.arranger } : {}),
    ...(typeof obj.hakCipta === 'string' ? { hakCipta: obj.hakCipta } : {}),
    sumber: typeof obj.sumber === 'string' ? obj.sumber : '',
    notasi,
    inputAktif: obj.inputAktif === 'angka' || obj.inputAktif === 'kepatihan' ? obj.inputAktif : 'kepatihan',
    laras,
    ...(Array.isArray(obj.larasCampuran) ? { larasCampuran: obj.larasCampuran as Score['larasCampuran'] } : {}),
    sistemNada,
    pathet,
    ...(Array.isArray(obj.pathetCampuran) ? { pathetCampuran: obj.pathetCampuran as Score['pathetCampuran'] } : {}),
    irama: typeof obj.irama === 'string' ? (obj.irama as Score['irama']) : 'I',
    nadaDasar: typeof obj.nadaDasar === 'string' && obj.nadaDasar ? obj.nadaDasar : 'C4',
    ...(obj.tandaKunci && typeof obj.tandaKunci === 'object'
      ? { tandaKunci: obj.tandaKunci as Score['tandaKunci'] }
      : {}),
    ...(typeof obj.tandaKunciKepatihan === 'string' ? { tandaKunciKepatihan: obj.tandaKunciKepatihan } : {}),
    ...(obj.modeTonic === 'mayor' || obj.modeTonic === 'minor' ? { modeTonic: obj.modeTonic } : {}),
    tempo: typeof obj.tempo === 'number' && obj.tempo >= 10 && obj.tempo <= 260 ? obj.tempo : 60,
    ...(typeof obj.tempoIstilah === 'string' ? { tempoIstilah: obj.tempoIstilah } : {}),
    birama: biramaStr,
    biramaSpec,
    gatraPerBaris:
      typeof obj.gatraPerBaris === 'number' && obj.gatraPerBaris >= 1 && obj.gatraPerBaris <= 12
        ? obj.gatraPerBaris
        : 4,
    kertas: normalizePaperSize(obj.kertas),
    orientasi: obj.orientasi === 'landscape' ? 'landscape' : 'portrait',
    marginMm: typeof obj.marginMm === 'number' ? obj.marginMm : 15,
    tampilkanGarisMargin: obj.tampilkanGarisMargin !== false,
    tampilkanHeaderCetak: obj.tampilkanHeaderCetak !== false,
    tampilkanNomorHalaman: obj.tampilkanNomorHalaman !== false,
    bentukGendhing: {
      nama: typeof rawBentuk.nama === 'string' ? rawBentuk.nama : 'Ladrang',
      gatraPerKenong:
        typeof rawBentuk.gatraPerKenong === 'number' && rawBentuk.gatraPerKenong > 0
          ? rawBentuk.gatraPerKenong
          : 4,
      gatraPerKempul:
        typeof rawBentuk.gatraPerKempul === 'number' && rawBentuk.gatraPerKempul > 0
          ? rawBentuk.gatraPerKempul
          : 2,
      gatraPerKethuk:
        typeof rawBentuk.gatraPerKethuk === 'number' && rawBentuk.gatraPerKethuk > 0
          ? rawBentuk.gatraPerKethuk
          : 1,
    },
    aturanUkiran,
    bagian,
    ...(Array.isArray(obj.embeddedCustomPacks)
      ? { embeddedCustomPacks: obj.embeddedCustomPacks as CustomNotationPack[] }
      : {}),
    dibuat: typeof obj.dibuat === 'string' ? obj.dibuat : now,
    diperbarui: typeof obj.diperbarui === 'string' ? obj.diperbarui : now,
  };
}
