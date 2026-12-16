import {
  Cell,
  CellAddress,
  CustomNotationPack,
  Gatra,
  InstrumentTrack,
  InstrumentType,
  Laras,
  LayerNumber,
  Pathet,
  Score,
  SistemNada,
  TimeSignatureSpec,
  Token,
} from '../model/types';
import {
  createEmptyCell,
  createEmptyGatra,
  createInstrumentTrack,
  genId,
  getDefaultInstrumentLabel,
  getEffectiveSistemNada,
  isTwoRowInstrument,
  resizeGatraCells,
} from '../model/migration';
import {
  formatTimeSignatureLabel,
  getCellCountForTimeSignature,
  resolveEffectiveTimeSignature,
} from '../model/timeSignature';
import {
  getDefaultInstrumentForNotation,
  resolveEffectiveSectionTimeSignature,
  resolveNotationContext,
  resolveSectionNotation,
} from '../model/notationContext';
import { stepNoteInLaras } from '../notasi/conversion';
import { createDefaultMidiConfig } from '../notasi/midiInstruments';
import {
  inferGmProgramForCatalog,
  isCatalogTwoHands,
  resolveCatalogInstrument,
} from '../audio/instrumentCatalog';

export interface HistoryEntry {
  label: string;
  score: Score;
}

export interface SelectionFilterState {
  nada: boolean;
  kolotomik: boolean;
  harga: boolean;
  vokal: boolean;
  rebab: boolean;
  kendhang: boolean;
  penanda: boolean;
  lirik: boolean;
}

export interface EditorState {
  score: Score;
  past: HistoryEntry[];
  future: HistoryEntry[];
  activeCell: CellAddress;
  activeLayer: LayerNumber;
  selectionAnchor: CellAddress | null;
  explicitSelection: CellAddress[];
  selectionFilter: SelectionFilterState;
  clipboard: Cell[];
  gatraClipboard: Gatra | null;
  pendingSequence: '8' | '9' | null;
  pendingModifiers: string[];
  pendingPlesedan: 1 | 2 | 3 | 4 | 5 | 6 | 7 | null;
  waitingKempyung: boolean;
  toast: { type: 'info' | 'warning' | 'error'; message: string } | null;
}

export type EditorAction =
  | { type: 'SET_TOAST'; toast: EditorState['toast'] }
  | { type: 'LOAD_SCORE'; score: Score }
  | { type: 'CANCEL_PENDING' }
  | { type: 'START_SEQUENCE'; key: '8' | '9' }
  | { type: 'PUSH_MODIFIER'; mod: string }
  | { type: 'TOGGLE_MODIFIER_ON_ACTIVE_OR_PENDING'; mod: string }
  | { type: 'SET_PLESEDAN'; degree: 1 | 2 | 3 | 4 | 5 | 6 | 7 }
  | { type: 'START_KEMPYUNG' }
  | {
      type: 'INSERT_NOTE';
      derajat: 1 | 2 | 3 | 4 | 5 | 6 | 7;
      oktaf: -2 | -1 | 0 | 1 | 2;
      oktafAlt7?: boolean;
    }
  | { type: 'INSERT_SELA' }
  | { type: 'INSERT_PERPANJANGAN' }
  | { type: 'INSERT_PENANDA'; kode: string }
  | { type: 'INSERT_KENDHANG'; kode: string }
  | {
      type: 'INSERT_CUSTOM_GLYPH';
      packId: string;
      glyphId: string;
      kode: string;
      pack?: CustomNotationPack;
    }
  | { type: 'TOGGLE_KROMATIK'; mode?: 'naik' | 'turun' | 'pugar' }
  | { type: 'TOGGLE_TITIK'; forceValue?: 0 | 1 | 2 }
  | {
      type: 'SET_GATRA_BARLINE';
      bagianIdx: number;
      instrumenIdx: number;
      gatraIdx: number;
      garisBirama: Gatra['garisBirama'];
    }
  | {
      type: 'TOGGLE_FULL_BAR_REST';
      bagianIdx: number;
      instrumenIdx: number;
      gatraIdx: number;
    }
  | { type: 'SET_CELL_AKOR'; address: CellAddress; akor: string }
  | {
      type: 'SET_TIME_SIGNATURE';
      spec: TimeSignatureSpec;
      scope: 'score' | 'section' | 'gatra';
      resizeCells?: boolean;
    }
  | { type: 'ADD_CELL_IN_GATRA'; bagianIdx: number; instrumenIdx: number; gatraIdx: number }
  | { type: 'REMOVE_CELL_IN_GATRA'; bagianIdx: number; instrumenIdx: number; gatraIdx: number }
  | { type: 'SHIFT_ACTIVE_OCTAVE'; delta: -1 | 1 }
  | { type: 'RE_PITCH_ACTIVE'; delta: -1 | 1 }
  | { type: 'TOGGLE_ACTIVE_UNDERLINE'; level: 1 | 2 }
  | {
      type: 'NAVIGATE';
      direction: 'left' | 'right' | 'up' | 'down';
      extendSelection?: boolean;
    }
  | { type: 'ADVANCE_CELL' }
  | { type: 'SET_ACTIVE_CELL'; address: CellAddress; extendSelection?: boolean }
  | { type: 'SET_ACTIVE_LAYER'; layer: LayerNumber }
  | { type: 'INSERT_GATRA_AFTER' }
  | { type: 'INSERT_GATRA_BEFORE' }
  | { type: 'DUPLICATE_GATRA' }
  | { type: 'REMOVE_GATRA'; bagianIdx: number; instrumenIdx: number; gatraIdx: number }
  | {
      type: 'TOGGLE_GATRA_BREAK';
      bagianIdx: number;
      instrumenIdx: number;
      gatraIdx: number;
      kind: 'system' | 'page';
    }
  | { type: 'ADD_SECTION'; label: string; notasi?: 'kepatihan' | 'angka' | 'ganda' }
  | { type: 'REMOVE_SECTION'; bagianIdx: number }
  | { type: 'MOVE_SECTION'; bagianIdx: number; delta: -1 | 1 }
  | {
      type: 'ADD_INSTRUMENT';
      bagianIdx: number;
      jenis: InstrumentType;
      catalogInstrumentId?: string;
    }
  | { type: 'REMOVE_INSTRUMENT'; bagianIdx: number; instrumenIdx: number }
  | { type: 'REORDER_INSTRUMENT'; bagianIdx: number; instrumenIdx: number; delta: -1 | 1 }
  | {
      type: 'CHANGE_INSTRUMENT_TYPE';
      bagianIdx: number;
      instrumenIdx: number;
      nextType: InstrumentType;
      catalogInstrumentId?: string;
      applyToAllSections?: boolean;
    }
  | { type: 'BACKSPACE' }
  | { type: 'DELETE_SELECTION' }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'JUMP_TO_HISTORY'; historyIndex: number }
  | { type: 'COPY_SELECTION' }
  | { type: 'CUT_SELECTION' }
  | { type: 'PASTE_AT_ACTIVE'; mode: 'overwrite' | 'insert' }
  | { type: 'COPY_GATRA' }
  | { type: 'PASTE_GATRA_AFTER' }
  | { type: 'SELECT_ALL_TRACK' }
  | { type: 'SET_SELECTION_FILTER'; patch: Partial<SelectionFilterState> }
  | { type: 'SELECT_SIMILAR'; mode: 'derajat' | 'kolotomik' }
  | {
      type: 'UPDATE_SCORE_DIRECT';
      label?: string;
      recordHistory?: boolean;
      updater: (score: Score) => Score;
    }
  | { type: 'SWAP_LAYERS_1_2' }
  | { type: 'TRANSFORM_SELECTION'; kind: 'retrograde' | 'invert' | 'augment' | 'diminish' }
  | { type: 'AUTOFILL_KOLOTOMIK' }
  | { type: 'RESPACE_RESET' }
  | { type: 'SET_CELL_LIRIK'; address: CellAddress; lirik: string }
  | { type: 'SET_CELL_JARI_REBAB'; address: CellAddress; jari: '' | 'a' | 'b' | 'c' | 'd' }
  | {
      type: 'SET_GATRA_NAMA_TABUHAN';
      bagianIdx: number;
      instrumenIdx: number;
      gatraIdx: number;
      nama: string;
    }
  | {
      type: 'SET_GATRA_KOMENTAR';
      bagianIdx: number;
      instrumenIdx: number;
      gatraIdx: number;
      komentar: string;
    }
  | { type: 'UPDATE_SELECTED_NOTE_PROPS'; patch: Partial<Token> }
  | { type: 'NUDGE_SELECTION'; dx: number; dy: number }
  | { type: 'REPLACE_MODIFIER'; fromMod: string; toMod: string; onlyActiveSection?: boolean }
  | { type: 'INSERT_PARSED_CELLS'; cells: Cell[] }
  | { type: 'INSERT_MOTIF_GATRA'; gatra: Gatra }
  | { type: 'INSERT_TEKS'; isi: string; jenis: 'staf' | 'sistem' }
  | {
      type: 'SELECT_GATRA';
      bagianIdx: number;
      instrumenIdx: number;
      gatraIdx: number;
      barisTangan?: 'kanan' | 'kiri';
    }
  | {
      type: 'SET_CELL_RANGE_SELECTION';
      anchor: CellAddress;
      focus: CellAddress;
    }
  | {
      type: 'SET_GATRA_OVERRIDES';
      bagianIdx: number;
      instrumenIdx: number;
      gatraIdx: number;
      tempoOverride?: number;
      tempoIstilahOverride?: string;
      larasOverride?: Laras;
      pathetOverride?: Pathet;
      sistemNadaOverride?: SistemNada;
    }
  | { type: 'SET_SIBELIUS_DURATION'; digit: 1 | 2 | 3 | 4 | 5 | 6 | 7 };

const MAX_UNDO = 200;

export function createInitialEditorState(score: Score): EditorState {
  return {
    score,
    past: [],
    future: [],
    activeCell: {
      bagianIdx: 0,
      instrumenIdx: 0,
      gatraIdx: 0,
      selIdx: 0,
      barisTangan: 'kanan',
    },
    activeLayer: 1,
    selectionAnchor: null,
    explicitSelection: [],
    selectionFilter: {
      nada: true,
      kolotomik: true,
      harga: true,
      vokal: true,
      rebab: true,
      kendhang: true,
      penanda: true,
      lirik: true,
    },
    clipboard: [],
    gatraClipboard: null,
    pendingSequence: null,
    pendingModifiers: [],
    pendingPlesedan: null,
    waitingKempyung: false,
    toast: null,
  };
}

function cloneScore(score: Score): Score {
  return JSON.parse(JSON.stringify(score)) as Score;
}

function pushHistory(state: EditorState, label: string, nextScore: Score): EditorState {
  nextScore.diperbarui = new Date().toISOString();
  const nextPast = [...state.past, { label, score: state.score }].slice(-MAX_UNDO);
  return {
    ...state,
    score: nextScore,
    past: nextPast,
    future: [],
  };
}

function remapAddressInstrument(
  address: CellAddress,
  fromScore: Score,
  toScore: Score
): CellAddress {
  const trackId =
    fromScore.bagian[address.bagianIdx]?.instrumen[address.instrumenIdx]?.id;
  if (!trackId) return address;

  const nextIndex = toScore.bagian[address.bagianIdx]?.instrumen.findIndex(
    (track) => track.id === trackId
  );
  return nextIndex !== undefined && nextIndex >= 0
    ? { ...address, instrumenIdx: nextIndex }
    : address;
}

function remapSelectionInstruments(
  state: EditorState,
  fromScore: Score,
  toScore: Score
): Pick<EditorState, 'activeCell' | 'selectionAnchor' | 'explicitSelection'> {
  return {
    activeCell: remapAddressInstrument(state.activeCell, fromScore, toScore),
    selectionAnchor: state.selectionAnchor
      ? remapAddressInstrument(state.selectionAnchor, fromScore, toScore)
      : null,
    explicitSelection: state.explicitSelection.map((address) =>
      remapAddressInstrument(address, fromScore, toScore)
    ),
  };
}

function renumberGatras(score: Score): void {
  score.bagian.forEach((bag) => {
    bag.instrumen.forEach((ins) => {
      let n = 1;
      ins.gatra.forEach((g) => {
        g.nomor = n++;
      });
    });
  });
}

function getCellAt(score: Score, addr: CellAddress): Cell | null {
  const gtr = score.bagian[addr.bagianIdx]?.instrumen[addr.instrumenIdx]?.gatra[addr.gatraIdx];
  if (!gtr) return null;
  const list = addr.barisTangan === 'kiri' && gtr.selKiri ? gtr.selKiri : gtr.sel;
  return list[addr.selIdx] ?? null;
}

function syncInputAktifForCell(score: Score, addr: CellAddress): Score {
  if (score.notasi === 'kepatihan' || score.notasi === 'angka') return score;
  const targetBag = score.bagian[addr.bagianIdx];
  if (!targetBag) return score;
  const secNotasi = resolveSectionNotation(score, targetBag);
  if ((secNotasi === 'kepatihan' || secNotasi === 'angka') && score.inputAktif !== secNotasi) {
    return {
      ...score,
      inputAktif: secNotasi,
    };
  }
  return score;
}

function stepForwardAddress(score: Score, addr: CellAddress): CellAddress {
  const ins = score.bagian[addr.bagianIdx]?.instrumen[addr.instrumenIdx];
  if (!ins) return addr;
  const gtr = ins.gatra[addr.gatraIdx];
  if (!gtr) return addr;
  const listLen = (addr.barisTangan === 'kiri' && gtr.selKiri ? gtr.selKiri : gtr.sel).length;
  if (addr.selIdx + 1 < listLen) {
    return { ...addr, selIdx: addr.selIdx + 1 };
  }
  if (addr.gatraIdx + 1 < ins.gatra.length) {
    return { ...addr, gatraIdx: addr.gatraIdx + 1, selIdx: 0 };
  }
  return addr;
}

function stepBackwardAddress(score: Score, addr: CellAddress): CellAddress {
  const ins = score.bagian[addr.bagianIdx]?.instrumen[addr.instrumenIdx];
  if (!ins) return addr;
  if (addr.selIdx > 0) {
    return { ...addr, selIdx: addr.selIdx - 1 };
  }
  if (addr.gatraIdx > 0) {
    const prevG = ins.gatra[addr.gatraIdx - 1];
    const len = (addr.barisTangan === 'kiri' && prevG?.selKiri ? prevG.selKiri : prevG?.sel)?.length ?? 4;
    return { ...addr, gatraIdx: addr.gatraIdx - 1, selIdx: Math.max(0, len - 1) };
  }
  return addr;
}

function addressLinearOffset(gatraList: Gatra[], addr: CellAddress, hand: 'kanan' | 'kiri'): number {
  let offset = 0;
  for (let i = 0; i < addr.gatraIdx && i < gatraList.length; i += 1) {
    const g = gatraList[i];
    offset += (hand === 'kiri' && g.selKiri ? g.selKiri : g.sel).length;
  }
  return offset + addr.selIdx;
}

export function getAllSelectedAddresses(state: EditorState): CellAddress[] {
  if (state.explicitSelection.length > 0) {
    return state.explicitSelection;
  }
  if (
    state.selectionAnchor &&
    state.selectionAnchor.bagianIdx === state.activeCell.bagianIdx &&
    state.selectionAnchor.instrumenIdx === state.activeCell.instrumenIdx &&
    (state.selectionAnchor.barisTangan ?? 'kanan') === (state.activeCell.barisTangan ?? 'kanan')
  ) {
    const ins =
      state.score.bagian[state.activeCell.bagianIdx]?.instrumen[state.activeCell.instrumenIdx];
    if (!ins) return [state.activeCell];
    const hand = state.activeCell.barisTangan ?? 'kanan';
    const startIdx = addressLinearOffset(ins.gatra, state.selectionAnchor, hand);
    const endIdx = addressLinearOffset(ins.gatra, state.activeCell, hand);
    const lo = Math.min(startIdx, endIdx);
    const hi = Math.max(startIdx, endIdx);

    const flat: CellAddress[] = [];
    ins.gatra.forEach((g, gi) => {
      const cells = hand === 'kiri' && g.selKiri ? g.selKiri : g.sel;
      cells.forEach((_c, si) => {
        flat.push({
          bagianIdx: state.activeCell.bagianIdx,
          instrumenIdx: state.activeCell.instrumenIdx,
          gatraIdx: gi,
          selIdx: si,
          barisTangan: hand,
        });
      });
    });

    const result = flat.slice(lo, hi + 1);
    return result.length > 0 ? result : [state.activeCell];
  }
  return [state.activeCell];
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'SET_TOAST':
      return { ...state, toast: action.toast };

    case 'LOAD_SCORE':
      return {
        ...createInitialEditorState(action.score),
        toast: state.toast,
      };

    case 'CANCEL_PENDING':
      return {
        ...state,
        pendingSequence: null,
        pendingModifiers: [],
        pendingPlesedan: null,
        waitingKempyung: false,
      };

    case 'START_SEQUENCE':
      return {
        ...state,
        pendingSequence: action.key,
      };

    case 'PUSH_MODIFIER': {
      const nextMods = state.pendingModifiers.includes(action.mod)
        ? state.pendingModifiers.filter((m) => m !== action.mod)
        : [...state.pendingModifiers, action.mod];
      return {
        ...state,
        pendingModifiers: nextMods,
      };
    }

    case 'TOGGLE_MODIFIER_ON_ACTIVE_OR_PENDING': {
      const cell = getCellAt(state.score, state.activeCell);
      const tok = cell?.lapisan?.[state.activeLayer];
      if (tok && (tok.tipe === 'nada' || tok.tipe === 'sela')) {
        const nextScore = cloneScore(state.score);
        const target = getCellAt(nextScore, state.activeCell);
        const targetTok = target?.lapisan?.[state.activeLayer];
        if (targetTok) {
          const cur = targetTok.mod ?? [];
          const has = cur.includes(action.mod);
          targetTok.mod = has ? cur.filter((m) => m !== action.mod) : [...cur, action.mod];
          return pushHistory(state, `Ubah modifier ${action.mod}`, nextScore);
        }
      }
      const nextMods = state.pendingModifiers.includes(action.mod)
        ? state.pendingModifiers.filter((m) => m !== action.mod)
        : [...state.pendingModifiers, action.mod];
      return { ...state, pendingModifiers: nextMods };
    }

    case 'SET_PLESEDAN': {
      const hasNpPending =
        state.pendingModifiers.includes('N') || state.pendingModifiers.includes('P');
      if (!hasNpPending) {
        const cell = getCellAt(state.score, state.activeCell);
        const tok = cell?.lapisan?.[state.activeLayer];
        if (tok && tok.mod && (tok.mod.includes('N') || tok.mod.includes('P'))) {
          const nextScore = cloneScore(state.score);
          const target = getCellAt(nextScore, state.activeCell);
          if (target?.lapisan?.[state.activeLayer]) {
            target.lapisan[state.activeLayer]!.plesedan = action.degree;
            return pushHistory(state, `Plèsèdan ${action.degree}`, nextScore);
          }
        }
      }
      return {
        ...state,
        pendingPlesedan: action.degree,
      };
    }

    case 'START_KEMPYUNG':
      return {
        ...state,
        waitingKempyung: true,
        toast: { type: 'info', message: 'Ketik nada kedua untuk kempyung (a/b)...' },
      };

    case 'INSERT_NOTE': {
      const nextScore = cloneScore(state.score);
      const targetCell = getCellAt(nextScore, state.activeCell);
      if (!targetCell) return state;

      if (state.waitingKempyung) {
        const prevAddr = stepBackwardAddress(nextScore, state.activeCell);
        const curTok = targetCell.lapisan?.[state.activeLayer];
        const prevCell = getCellAt(nextScore, prevAddr);
        const prevTok = prevCell?.lapisan?.[state.activeLayer];
        const kempyungTarget =
          curTok && curTok.tipe === 'nada'
            ? curTok
            : prevTok && prevTok.tipe === 'nada'
            ? prevTok
            : null;
        if (kempyungTarget) {
          kempyungTarget.kempyungPasangan = {
            derajat: action.derajat,
            oktaf: action.oktaf,
          };
          const pushed = pushHistory(state, `Kempyung /${action.derajat}`, nextScore);
          return {
            ...pushed,
            waitingKempyung: false,
            pendingSequence: null,
          };
        }
      }

      const mods = [...state.pendingModifiers];
      const hasColotomicNp = mods.includes('N') || mods.includes('P');
      const plesedanVal = hasColotomicNp && state.pendingPlesedan ? state.pendingPlesedan : '';

      targetCell.lapisan[state.activeLayer] = {
        tipe: 'nada',
        derajat: action.derajat,
        oktaf: action.oktaf,
        ...(action.oktafAlt7 ? { oktafAlt7: true } : {}),
        ...(mods.length > 0 ? { mod: mods } : {}),
        ...(plesedanVal ? { plesedan: plesedanVal } : {}),
      };

      const nextAddr = stepForwardAddress(nextScore, state.activeCell);
      const pushed = pushHistory(state, `Nada ${action.derajat}`, nextScore);
      return {
        ...pushed,
        activeCell: nextAddr,
        selectionAnchor: null,
        explicitSelection: [],
        pendingSequence: null,
        pendingModifiers: [],
        pendingPlesedan: null,
        waitingKempyung: false,
      };
    }

    case 'INSERT_SELA': {
      const nextScore = cloneScore(state.score);
      const cell = getCellAt(nextScore, state.activeCell);
      if (!cell) return state;
      const mods = [...state.pendingModifiers];
      cell.lapisan[state.activeLayer] = {
        tipe: 'sela',
        ...(mods.length > 0 ? { mod: mods } : {}),
      };
      const nextAddr = stepForwardAddress(nextScore, state.activeCell);
      const pushed = pushHistory(state, 'Sela (•)', nextScore);
      return {
        ...pushed,
        activeCell: nextAddr,
        selectionAnchor: null,
        explicitSelection: [],
        pendingSequence: null,
        pendingModifiers: [],
        pendingPlesedan: null,
        waitingKempyung: false,
      };
    }

    case 'INSERT_PERPANJANGAN': {
      const nextScore = cloneScore(state.score);
      const cell = getCellAt(nextScore, state.activeCell);
      if (!cell) return state;
      cell.lapisan[state.activeLayer] = { tipe: 'perpanjangan' };
      const nextAddr = stepForwardAddress(nextScore, state.activeCell);
      const pushed = pushHistory(state, 'Perpanjangan (-)', nextScore);
      return {
        ...pushed,
        activeCell: nextAddr,
        pendingSequence: null,
        pendingModifiers: [],
      };
    }

    case 'INSERT_PENANDA': {
      const nextScore = cloneScore(state.score);
      const cell = getCellAt(nextScore, state.activeCell);
      if (!cell) return state;
      const existingTok = cell.lapisan[state.activeLayer];
      if (existingTok && (existingTok.tipe === 'nada' || existingTok.tipe === 'sela')) {
        const curMods = existingTok.mod ?? [];
        const has = curMods.includes(action.kode);
        existingTok.mod = has
          ? curMods.filter((m) => m !== action.kode)
          : [...curMods, action.kode];
        return pushHistory(state, `Penanda ${action.kode}`, nextScore);
      }
      cell.lapisan[state.activeLayer] = { tipe: 'penanda', kode: action.kode };
      const nextAddr = stepForwardAddress(nextScore, state.activeCell);
      return {
        ...pushHistory(state, `Penanda ${action.kode}`, nextScore),
        activeCell: nextAddr,
      };
    }

    case 'INSERT_KENDHANG': {
      const nextScore = cloneScore(state.score);
      const cell = getCellAt(nextScore, state.activeCell);
      if (!cell) return state;
      cell.lapisan[state.activeLayer] = {
        tipe: 'kendhang',
        kode: action.kode,
      };
      const nextAddr = stepForwardAddress(nextScore, state.activeCell);
      return {
        ...pushHistory(state, `Kendhang ${action.kode}`, nextScore),
        activeCell: nextAddr,
        pendingSequence: null,
      };
    }

    case 'INSERT_CUSTOM_GLYPH': {
      const nextScore = cloneScore(state.score);
      if (action.pack) {
        const embedded = nextScore.embeddedCustomPacks ?? [];
        const idx = embedded.findIndex((p) => p.id === action.pack!.id);
        if (idx >= 0) {
          embedded[idx] = action.pack;
        } else {
          embedded.push(action.pack);
        }
        nextScore.embeddedCustomPacks = embedded;
      }

      const cell = getCellAt(nextScore, state.activeCell);
      if (!cell) return state;
      const existingTok = cell.lapisan[state.activeLayer];
      if (existingTok && existingTok.tipe === 'nada') {
        const toggleSame =
          existingTok.customGlyph?.packId === action.packId &&
          existingTok.customGlyph?.glyphId === action.glyphId;
        existingTok.customGlyph = toggleSame
          ? undefined
          : { packId: action.packId, glyphId: action.glyphId };
        return pushHistory(state, `Simbol kustom ${action.kode}`, nextScore);
      }
      cell.lapisan[state.activeLayer] = {
        tipe: 'kustom',
        kode: action.kode,
        customGlyph: { packId: action.packId, glyphId: action.glyphId },
      };
      const nextAddr = stepForwardAddress(nextScore, state.activeCell);
      return {
        ...pushHistory(state, `Simbol kustom ${action.kode}`, nextScore),
        activeCell: nextAddr,
      };
    }

    case 'TOGGLE_KROMATIK': {
      const addrs = getAllSelectedAddresses(state);
      const nextScore = cloneScore(state.score);
      let changed = false;
      for (const addr of addrs) {
        let tok = getCellAt(nextScore, addr)?.lapisan?.[state.activeLayer];
        if (!tok && addrs.length === 1) {
          const prev = stepBackwardAddress(nextScore, addr);
          tok = getCellAt(nextScore, prev)?.lapisan?.[state.activeLayer];
        }
        if (!tok || tok.tipe !== 'nada') continue;
        if (!action.mode) {
          tok.kromatik = undefined;
        } else {
          tok.kromatik = tok.kromatik === action.mode ? undefined : action.mode;
        }
        changed = true;
      }
      if (!changed) return state;
      return pushHistory(state, 'Ubah kromatik / pugar nada', nextScore);
    }

    case 'TOGGLE_TITIK': {
      const addrs = getAllSelectedAddresses(state);
      const nextScore = cloneScore(state.score);
      let changed = false;
      for (const addr of addrs) {
        let tok = getCellAt(nextScore, addr)?.lapisan?.[state.activeLayer];
        if (!tok && addrs.length === 1) {
          const prev = stepBackwardAddress(nextScore, addr);
          tok = getCellAt(nextScore, prev)?.lapisan?.[state.activeLayer];
        }
        if (
          !tok ||
          (tok.tipe !== 'nada' && tok.tipe !== 'sela' && tok.tipe !== 'perpanjangan')
        ) {
          continue;
        }
        if (action.forceValue !== undefined) {
          tok.titik = action.forceValue;
        } else {
          const cur = tok.titik ?? 0;
          tok.titik = (cur === 0 ? 1 : cur === 1 ? 2 : 0) as 0 | 1 | 2;
        }
        changed = true;
      }
      if (!changed) {
        return {
          ...state,
          toast: {
            type: 'warning',
            message: 'Titik pemanjang (.) harus menempel pada nada sebelumnya (gunakan 0 untuk tanda diam).',
          },
        };
      }
      return pushHistory(state, 'Ubah titik pemanjang', nextScore);
    }

    case 'SET_GATRA_BARLINE': {
      const nextScore = cloneScore(state.score);
      const gtr =
        nextScore.bagian[action.bagianIdx]?.instrumen[action.instrumenIdx]?.gatra[action.gatraIdx];
      if (!gtr) return state;
      gtr.garisBirama = action.garisBirama;
      return pushHistory(state, 'Ubah garis birama', nextScore);
    }

    case 'TOGGLE_FULL_BAR_REST': {
      const nextScore = cloneScore(state.score);
      const gtr =
        nextScore.bagian[action.bagianIdx]?.instrumen[action.instrumenIdx]?.gatra[action.gatraIdx];
      if (!gtr) return state;
      gtr.istirahatPenuh = !gtr.istirahatPenuh;
      if (gtr.istirahatPenuh) {
        gtr.sel = gtr.sel.map((c, idx) => ({
          ...c,
          lapisan: { ...(c.lapisan ?? {}), 1: idx === 0 ? { tipe: 'sela' } : null },
        }));
      }
      return pushHistory(state, gtr.istirahatPenuh ? 'Aktifkan )0( satu birama' : 'Nonaktifkan )0(', nextScore);
    }

    case 'SET_CELL_AKOR': {
      const nextScore = cloneScore(state.score);
      const cell = getCellAt(nextScore, action.address);
      if (!cell) return state;
      cell.simbolAkor = action.akor.trim() || undefined;
      return pushHistory(state, 'Ubah simbol akor', nextScore);
    }

    case 'SET_TIME_SIGNATURE': {
      const nextScore = cloneScore(state.score);
      const targetCells = getCellCountForTimeSignature(action.spec);
      const label = formatTimeSignatureLabel(action.spec);

      if (action.scope === 'score') {
        nextScore.birama = label;
        nextScore.biramaSpec = action.spec;
        if (action.resizeCells !== false) {
          nextScore.bagian.forEach((b) => {
            if (!b.biramaOverride) {
              b.instrumen.forEach((ins) => {
                const twoRow = isTwoRowInstrument(ins.jenis);
                ins.gatra = ins.gatra.map((g) =>
                  g.biramaOverride ? g : resizeGatraCells(g, targetCells, twoRow)
                );
              });
            }
          });
        }
      } else if (action.scope === 'section') {
        const bag = nextScore.bagian[state.activeCell.bagianIdx];
        if (!bag) return state;
        bag.biramaOverride = action.spec;
        if (action.resizeCells !== false) {
          bag.instrumen.forEach((ins) => {
            const twoRow = isTwoRowInstrument(ins.jenis);
            ins.gatra = ins.gatra.map((g) =>
              g.biramaOverride ? g : resizeGatraCells(g, targetCells, twoRow)
            );
          });
        }
      } else {
        const bag = nextScore.bagian[state.activeCell.bagianIdx];
        if (!bag) return state;
        bag.instrumen.forEach((ins) => {
          const g = ins.gatra[state.activeCell.gatraIdx];
          if (!g) return;
          const twoRow = isTwoRowInstrument(ins.jenis);
          const updated =
            action.resizeCells !== false ? resizeGatraCells(g, targetCells, twoRow) : { ...g };
          updated.biramaOverride = action.spec;
          ins.gatra[state.activeCell.gatraIdx] = updated;
        });
      }

      const maxIdx = Math.max(0, targetCells - 1);
      return {
        ...pushHistory(state, `Atur birama ${label}`, nextScore),
        activeCell: {
          ...state.activeCell,
          selIdx: Math.min(state.activeCell.selIdx, maxIdx),
        },
      };
    }

    case 'ADD_CELL_IN_GATRA': {
      const nextScore = cloneScore(state.score);
      const ins = nextScore.bagian[action.bagianIdx]?.instrumen[action.instrumenIdx];
      const gtr = ins?.gatra[action.gatraIdx];
      if (!gtr || gtr.sel.length >= 16) return state;
      gtr.sel.push(createEmptyCell(gtr.sel.length));
      if (gtr.selKiri) gtr.selKiri.push(createEmptyCell(gtr.selKiri.length));
      return pushHistory(state, 'Tambah ketukan sel', nextScore);
    }

    case 'REMOVE_CELL_IN_GATRA': {
      const nextScore = cloneScore(state.score);
      const ins = nextScore.bagian[action.bagianIdx]?.instrumen[action.instrumenIdx];
      const gtr = ins?.gatra[action.gatraIdx];
      if (!gtr || gtr.sel.length <= 1) return state;
      gtr.sel.pop();
      if (gtr.selKiri && gtr.selKiri.length > 1) gtr.selKiri.pop();
      return {
        ...pushHistory(state, 'Kurangi ketukan sel', nextScore),
        activeCell: {
          ...state.activeCell,
          selIdx: Math.min(state.activeCell.selIdx, gtr.sel.length - 1),
        },
      };
    }

    case 'SHIFT_ACTIVE_OCTAVE': {
      const addrs = getAllSelectedAddresses(state);
      const nextScore = cloneScore(state.score);
      let changed = false;

      for (const addr of addrs) {
        const secNotasi = resolveSectionNotation(nextScore, nextScore.bagian[addr.bagianIdx]);
        const minOct = secNotasi === 'angka' || secNotasi === 'ganda' ? -2 : -1;
        const maxOct = secNotasi === 'angka' || secNotasi === 'ganda' ? 2 : 1;
        const cell = getCellAt(nextScore, addr);
        let tok = cell?.lapisan?.[state.activeLayer];
        if (!tok && addrs.length === 1) {
          const prev = stepBackwardAddress(nextScore, addr);
          tok = getCellAt(nextScore, prev)?.lapisan?.[state.activeLayer];
        }
        if (!tok || tok.tipe !== 'nada') continue;
        const curOct = tok.oktaf ?? 0;
        const nextOct = Math.max(minOct, Math.min(maxOct, curOct + action.delta)) as
          | -2
          | -1
          | 0
          | 1
          | 2;
        if (nextOct !== curOct) {
          tok.oktaf = nextOct;
          tok.oktafAlt7 = false;
          changed = true;
        }
      }
      if (!changed) return state;
      return pushHistory(
        state,
        action.delta > 0 ? 'Naik oktaf' : 'Turun oktaf',
        nextScore
      );
    }

    case 'RE_PITCH_ACTIVE': {
      const addrs = getAllSelectedAddresses(state);
      const nextScore = cloneScore(state.score);
      let changed = false;

      for (const addr of addrs) {
        const secNotasi = resolveSectionNotation(nextScore, nextScore.bagian[addr.bagianIdx]);
        const minOct = secNotasi === 'angka' || secNotasi === 'ganda' ? -2 : -1;
        const maxOct = secNotasi === 'angka' || secNotasi === 'ganda' ? 2 : 1;
        const sistem = getEffectiveSistemNada(nextScore, addr.bagianIdx);
        const activeLaras =
          sistem === 'slendro' || sistem === 'pentatonik_mayor' || sistem === 'pentatonik_minor'
            ? 'slendro'
            : 'pelog';
        const cell = getCellAt(nextScore, addr);
        const tok = cell?.lapisan?.[state.activeLayer];
        if (!tok || tok.tipe !== 'nada' || !tok.derajat) continue;

        const res = stepNoteInLaras(
          tok.derajat,
          tok.oktaf ?? 0,
          action.delta,
          activeLaras,
          minOct,
          maxOct
        );
        if (!res.rejected) {
          tok.derajat = res.derajat;
          tok.oktaf = res.oktaf;
          tok.oktafAlt7 = false;
          changed = true;
        }
      }
      if (!changed) return state;
      return pushHistory(state, action.delta > 0 ? 'Naik nada' : 'Turun nada', nextScore);
    }

    case 'TOGGLE_ACTIVE_UNDERLINE': {
      const nextScore = cloneScore(state.score);
      const cell = getCellAt(nextScore, state.activeCell);
      const tok = cell?.lapisan?.[state.activeLayer];
      if (!tok) return state;
      const code = action.level === 2 ? 'U2' : 'J';
      const cur = tok.mod ?? [];
      tok.mod = cur.includes(code)
        ? cur.filter((m) => m !== code)
        : [...cur.filter((m) => m !== 'J' && m !== 'U2'), code];
      return pushHistory(state, `Garis bawah ${action.level}`, nextScore);
    }

    case 'ADVANCE_CELL': {
      const next = stepForwardAddress(state.score, state.activeCell);
      return {
        ...state,
        score: syncInputAktifForCell(state.score, next),
        activeCell: next,
        selectionAnchor: null,
        explicitSelection: [],
      };
    }

    case 'NAVIGATE': {
      const cur = state.activeCell;
      let next = { ...cur };
      if (action.direction === 'right') {
        next = stepForwardAddress(state.score, cur);
      } else if (action.direction === 'left') {
        next = stepBackwardAddress(state.score, cur);
      } else if (action.direction === 'up' || action.direction === 'down') {
        const bag = state.score.bagian[cur.bagianIdx];
        const delta = action.direction === 'down' ? 1 : -1;
        const ins = bag?.instrumen[cur.instrumenIdx];
        if (ins && isTwoRowInstrument(ins.jenis)) {
          if (action.direction === 'down' && cur.barisTangan !== 'kiri') {
            next.barisTangan = 'kiri';
          } else if (action.direction === 'up' && cur.barisTangan === 'kiri') {
            next.barisTangan = 'kanan';
          } else if (bag && bag.instrumen[cur.instrumenIdx + delta]) {
            next.instrumenIdx = cur.instrumenIdx + delta;
            next.barisTangan = 'kanan';
          }
        } else if (bag && bag.instrumen[cur.instrumenIdx + delta]) {
          next.instrumenIdx = cur.instrumenIdx + delta;
          next.barisTangan = 'kanan';
        }
      }

      const anchor = action.extendSelection
        ? state.selectionAnchor ?? state.activeCell
        : null;
      return {
        ...state,
        score: syncInputAktifForCell(state.score, next),
        activeCell: next,
        selectionAnchor: anchor,
        explicitSelection: [],
      };
    }

    case 'SET_ACTIVE_CELL': {
      const anchor = action.extendSelection
        ? state.selectionAnchor ?? state.activeCell
        : null;
      return {
        ...state,
        score: syncInputAktifForCell(state.score, action.address),
        activeCell: action.address,
        selectionAnchor: anchor,
        explicitSelection: [],
        pendingSequence: null,
      };
    }

    case 'SET_ACTIVE_LAYER': {
      const nextScore = cloneScore(state.score);
      const ins =
        nextScore.bagian[state.activeCell.bagianIdx]?.instrumen[state.activeCell.instrumenIdx];
      if (ins) ins.lapisanAktif = action.layer;
      return {
        ...state,
        score: nextScore,
        activeLayer: action.layer,
      };
    }

    case 'INSERT_GATRA_AFTER': {
      const nextScore = cloneScore(state.score);
      const bag = nextScore.bagian[state.activeCell.bagianIdx];
      const ins = bag?.instrumen[state.activeCell.instrumenIdx];
      if (!ins) return state;
      const spec = resolveEffectiveSectionTimeSignature(nextScore, bag);
      const count = getCellCountForTimeSignature(spec);
      const unitWord = resolveNotationContext(nextScore, state.activeCell.bagianIdx).terms.unitPluralLower;
      const newG = createEmptyGatra(ins.gatra.length + 1, isTwoRowInstrument(ins.jenis), count);
      ins.gatra.splice(state.activeCell.gatraIdx + 1, 0, newG);
      renumberGatras(nextScore);
      return {
        ...pushHistory(state, `Tambah ${unitWord}`, nextScore),
        activeCell: {
          ...state.activeCell,
          gatraIdx: state.activeCell.gatraIdx + 1,
          selIdx: 0,
        },
      };
    }

    case 'INSERT_GATRA_BEFORE': {
      const nextScore = cloneScore(state.score);
      const bag = nextScore.bagian[state.activeCell.bagianIdx];
      const ins = bag?.instrumen[state.activeCell.instrumenIdx];
      if (!ins) return state;
      const spec = resolveEffectiveSectionTimeSignature(nextScore, bag);
      const count = getCellCountForTimeSignature(spec);
      const unitWord = resolveNotationContext(nextScore, state.activeCell.bagianIdx).terms.unitPluralLower;
      const newG = createEmptyGatra(1, isTwoRowInstrument(ins.jenis), count);
      ins.gatra.splice(state.activeCell.gatraIdx, 0, newG);
      renumberGatras(nextScore);
      return pushHistory(state, `Sisip ${unitWord} sebelum`, nextScore);
    }

    case 'DUPLICATE_GATRA': {
      const nextScore = cloneScore(state.score);
      const ins =
        nextScore.bagian[state.activeCell.bagianIdx]?.instrumen[state.activeCell.instrumenIdx];
      const src = ins?.gatra[state.activeCell.gatraIdx];
      if (!ins || !src) return state;
      const copy = JSON.parse(JSON.stringify(src)) as Gatra;
      copy.id = genId('gatra');
      copy.sel.forEach((s) => (s.id = genId('sel')));
      copy.selKiri?.forEach((s) => (s.id = genId('sel')));
      ins.gatra.splice(state.activeCell.gatraIdx + 1, 0, copy);
      renumberGatras(nextScore);
      const unitWord = resolveNotationContext(nextScore, state.activeCell.bagianIdx).terms.unitPluralLower;
      return pushHistory(state, `Duplikat ${unitWord}`, nextScore);
    }

    case 'REMOVE_GATRA': {
      const nextScore = cloneScore(state.score);
      const ins = nextScore.bagian[action.bagianIdx]?.instrumen[action.instrumenIdx];
      if (!ins) return state;
      const ctx = resolveNotationContext(nextScore, action.bagianIdx);
      const unitWord = ctx.terms.unitPluralLower;
      const unitSingular = ctx.terms.unitSingular.toLowerCase();

      // Jika hanya tersisa 1 gatra/birama, kosongkan isinya agar minimal struktur tetap terjaga
      if (ins.gatra.length <= 1) {
        const g0 = ins.gatra[0];
        if (!g0) return state;
        g0.sel = g0.sel.map((_, idx) => createEmptyCell(idx));
        if (g0.selKiri) {
          g0.selKiri = g0.selKiri.map((_, idx) => createEmptyCell(idx));
        }
        g0.istirahatPenuh = false;
        g0.garisBirama = undefined;
        g0.systemBreak = false;
        g0.pageBreak = false;
        return {
          ...pushHistory(state, `Kosongkan ${unitSingular}`, nextScore),
          activeCell: {
            bagianIdx: action.bagianIdx,
            instrumenIdx: action.instrumenIdx,
            gatraIdx: 0,
            selIdx: 0,
            barisTangan: state.activeCell.barisTangan ?? 'kanan',
          },
          selectionAnchor: null,
          explicitSelection: [],
          toast: {
            type: 'info',
            message: `Isi ${unitSingular} tunggal dikosongkan (minimal harus tersisa 1 ${unitSingular}).`,
          },
        };
      }

      ins.gatra.splice(action.gatraIdx, 1);
      renumberGatras(nextScore);
      const nextGatraIdx = Math.min(
        Math.max(0, action.gatraIdx === state.activeCell.gatraIdx ? action.gatraIdx : state.activeCell.gatraIdx),
        ins.gatra.length - 1
      );
      return {
        ...pushHistory(state, `Hapus ${unitWord}`, nextScore),
        activeCell: {
          ...state.activeCell,
          bagianIdx: action.bagianIdx,
          instrumenIdx: action.instrumenIdx,
          gatraIdx: nextGatraIdx,
          selIdx: 0,
        },
        selectionAnchor: null,
        explicitSelection: [],
        toast: {
          type: 'info',
          message: `1 ${unitSingular} berhasil dihapus.`,
        },
      };
    }

    case 'TOGGLE_GATRA_BREAK': {
      const nextScore = cloneScore(state.score);
      const gtr =
        nextScore.bagian[action.bagianIdx]?.instrumen[action.instrumenIdx]?.gatra[action.gatraIdx];
      if (!gtr) return state;
      if (action.kind === 'system') gtr.systemBreak = !gtr.systemBreak;
      else gtr.pageBreak = !gtr.pageBreak;
      return pushHistory(
        state,
        action.kind === 'system' ? 'Pemisah baris' : 'Pemisah halaman',
        nextScore
      );
    }

    case 'ADD_SECTION': {
      const nextScore = cloneScore(state.score);
      const newBagId = genId('bagian');
      const secNotasi: 'kepatihan' | 'angka' | 'ganda' =
        action.notasi ??
        (nextScore.notasi === 'angka'
          ? 'angka'
          : nextScore.notasi === 'kepatihan'
          ? 'kepatihan'
          : nextScore.notasi === 'ganda'
          ? 'ganda'
          : nextScore.inputAktif === 'angka'
          ? 'angka'
          : 'kepatihan');
      const spec =
        secNotasi === 'kepatihan'
          ? resolveEffectiveSectionTimeSignature(nextScore, {
              id: newBagId,
              label: action.label,
              notasi: 'kepatihan',
              instrumen: [],
            })
          : resolveEffectiveTimeSignature(nextScore);
      const count = getCellCountForTimeSignature(spec);
      const defaultType = getDefaultInstrumentForNotation(
        secNotasi === 'angka' ? 'angka' : 'kepatihan'
      );
      const angkaSistem =
        nextScore.sistemNada &&
        nextScore.sistemNada !== 'pelog' &&
        nextScore.sistemNada !== 'slendro'
          ? nextScore.sistemNada
          : 'diatonis_umum';
      nextScore.bagian.push({
        id: newBagId,
        label: action.label,
        notasi: secNotasi,
        ...(secNotasi === 'kepatihan'
          ? {
              irama: nextScore.irama || 'I',
              laras: nextScore.laras,
              sistemNada: nextScore.laras,
              pathet: nextScore.pathet,
            }
          : secNotasi === 'angka'
          ? {
              sistemNada: angkaSistem,
              tempo: nextScore.tempo,
              biramaOverride: spec,
            }
          : {
              irama: nextScore.irama || 'I',
              sistemNada: nextScore.sistemNada,
            }),
        instrumen: [createInstrumentTrack(defaultType, 4, count)],
      });
      if (secNotasi === 'kepatihan' || secNotasi === 'angka') {
        nextScore.inputAktif = secNotasi;
      }
      return {
        ...pushHistory(state, `Tambah bagian "${action.label}"`, nextScore),
        activeCell: {
          bagianIdx: nextScore.bagian.length - 1,
          instrumenIdx: 0,
          gatraIdx: 0,
          selIdx: 0,
          barisTangan: 'kanan',
        },
      };
    }

    case 'REMOVE_SECTION': {
      if (state.score.bagian.length <= 1) return state;
      const nextScore = cloneScore(state.score);
      nextScore.bagian.splice(action.bagianIdx, 1);
      const nextBagIdx = Math.min(state.activeCell.bagianIdx, nextScore.bagian.length - 1);
      const nextAddr: CellAddress = {
        bagianIdx: nextBagIdx,
        instrumenIdx: 0,
        gatraIdx: 0,
        selIdx: 0,
        barisTangan: 'kanan',
      };
      return {
        ...pushHistory(state, 'Hapus bagian', syncInputAktifForCell(nextScore, nextAddr)),
        activeCell: nextAddr,
      };
    }

    case 'MOVE_SECTION': {
      const to = action.bagianIdx + action.delta;
      if (to < 0 || to >= state.score.bagian.length) return state;
      const nextScore = cloneScore(state.score);
      const [moved] = nextScore.bagian.splice(action.bagianIdx, 1);
      nextScore.bagian.splice(to, 0, moved);
      return pushHistory(state, 'Pindah urutan bagian', nextScore);
    }

    case 'ADD_INSTRUMENT': {
      const nextScore = cloneScore(state.score);
      const bag = nextScore.bagian[action.bagianIdx];
      if (!bag) return state;
      const refCount = bag.instrumen[0]?.gatra.length ?? 4;
      const count = getCellCountForTimeSignature(
        resolveEffectiveSectionTimeSignature(nextScore, bag)
      );
      const newTrack = createInstrumentTrack(
        action.jenis,
        refCount,
        count,
        action.catalogInstrumentId
      );
      bag.instrumen.push(newTrack);
      return pushHistory(
        state,
        `Tambah instrumen ${newTrack.label}`,
        nextScore
      );
    }

    case 'REMOVE_INSTRUMENT': {
      const nextScore = cloneScore(state.score);
      const bag = nextScore.bagian[action.bagianIdx];
      if (!bag || bag.instrumen.length <= 1) return state;
      bag.instrumen.splice(action.instrumenIdx, 1);
      const remappedSelection = remapSelectionInstruments(state, state.score, nextScore);
      return {
        ...pushHistory(state, 'Hapus instrumen', nextScore),
        ...remappedSelection,
        activeCell: {
          ...remappedSelection.activeCell,
          instrumenIdx:
            remappedSelection.activeCell.instrumenIdx < bag.instrumen.length
              ? remappedSelection.activeCell.instrumenIdx
              : bag.instrumen.length - 1,
          gatraIdx: 0,
          selIdx: 0,
        },
      };
    }

    case 'REORDER_INSTRUMENT': {
      const nextScore = cloneScore(state.score);
      const bag = nextScore.bagian[action.bagianIdx];
      const to = action.instrumenIdx + action.delta;
      if (!bag || to < 0 || to >= bag.instrumen.length) return state;
      const [moved] = bag.instrumen.splice(action.instrumenIdx, 1);
      bag.instrumen.splice(to, 0, moved);
      return {
        ...pushHistory(state, 'Ubah urutan instrumen', nextScore),
        ...remapSelectionInstruments(state, state.score, nextScore),
      };
    }

    case 'CHANGE_INSTRUMENT_TYPE': {
      const nextScore = cloneScore(state.score);
      const targetBag = nextScore.bagian[action.bagianIdx];
      const primaryIns = targetBag?.instrumen[action.instrumenIdx];
      if (!primaryIns) return state;
      const prevJenis = primaryIns.jenis;
      const prevCatalogId = primaryIns.catalogInstrumentId;
      const catInst = action.catalogInstrumentId
        ? resolveCatalogInstrument(action.catalogInstrumentId)
        : undefined;
      const twoRow = catInst ? isCatalogTwoHands(catInst) : isTwoRowInstrument(action.nextType);

      const applyToTrack = (ins: InstrumentTrack) => {
        ins.jenis = action.nextType;
        if (catInst) {
          ins.catalogInstrumentId = catInst.id;
          ins.label = catInst.name;
          const baseMidi = createDefaultMidiConfig(action.nextType);
          const inferred = inferGmProgramForCatalog(catInst);
          ins.midiConfig = {
            ...baseMidi,
            gmProgram: inferred.gmProgram,
            isPercussion: inferred.isPercussion,
            timbreFamily: catInst.timbreProfile,
            octaveTranspose: catInst.transposeSemitones
              ? Math.round(catInst.transposeSemitones / 12)
              : baseMidi.octaveTranspose,
          };
        } else {
          delete ins.catalogInstrumentId;
          ins.label = getDefaultInstrumentLabel(action.nextType);
          ins.midiConfig = createDefaultMidiConfig(action.nextType);
        }
        if (twoRow) {
          ins.gatra.forEach((g) => {
            if (!g.selKiri) {
              g.selKiri = g.sel.map((_, p) => createEmptyCell(p));
            }
          });
        }
      };

      applyToTrack(primaryIns);
      if (action.applyToAllSections) {
        nextScore.bagian.forEach((bag, bi) => {
          if (bi === action.bagianIdx) return;
          const match =
            bag.instrumen[action.instrumenIdx]?.jenis === prevJenis &&
            bag.instrumen[action.instrumenIdx]?.catalogInstrumentId === prevCatalogId
              ? bag.instrumen[action.instrumenIdx]
              : bag.instrumen.find(
                  (t) => t.jenis === prevJenis && t.catalogInstrumentId === prevCatalogId
                );
          if (match) applyToTrack(match);
        });
      }

      const needResetHand =
        !twoRow &&
        state.activeCell.barisTangan === 'kiri' &&
        (action.applyToAllSections ||
          (state.activeCell.bagianIdx === action.bagianIdx &&
            state.activeCell.instrumenIdx === action.instrumenIdx));

      const nextState = pushHistory(state, `Ganti instrumen ke ${primaryIns.label}`, nextScore);
      return needResetHand
        ? {
            ...nextState,
            activeCell: { ...nextState.activeCell, barisTangan: 'kanan' },
          }
        : nextState;
    }

    case 'BACKSPACE': {
      const nextScore = cloneScore(state.score);
      const curCell = getCellAt(nextScore, state.activeCell);
      if (curCell?.lapisan?.[state.activeLayer]) {
        curCell.lapisan[state.activeLayer] = null;
        return pushHistory(state, 'Hapus sel', nextScore);
      }
      const prevAddr = stepBackwardAddress(nextScore, state.activeCell);
      const prevCell = getCellAt(nextScore, prevAddr);
      if (prevCell) {
        prevCell.lapisan[state.activeLayer] = null;
      }
      return {
        ...pushHistory(state, 'Backspace', nextScore),
        activeCell: prevAddr,
      };
    }

    case 'DELETE_SELECTION': {
      const addrs = getAllSelectedAddresses(state);
      const nextScore = cloneScore(state.score);
      for (const addr of addrs) {
        const cell = getCellAt(nextScore, addr);
        if (!cell) continue;
        if (state.selectionFilter.lirik) cell.lirik = undefined;
        const tok = cell.lapisan?.[state.activeLayer];
        if (!tok) continue;
        if (
          (tok.tipe === 'nada' && state.selectionFilter.nada) ||
          (tok.tipe === 'kendhang' && state.selectionFilter.kendhang) ||
          (tok.tipe === 'penanda' && state.selectionFilter.penanda) ||
          (tok.tipe === 'kustom' && state.selectionFilter.penanda) ||
          ((tok.tipe === 'sela' || tok.tipe === 'perpanjangan') && state.selectionFilter.nada)
        ) {
          cell.lapisan[state.activeLayer] = null;
        }
      }
      return pushHistory(state, 'Hapus seleksi', nextScore);
    }

    case 'UNDO': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      return {
        ...state,
        score: previous.score,
        ...remapSelectionInstruments(state, state.score, previous.score),
        past: state.past.slice(0, -1),
        future: [{ label: previous.label, score: state.score }, ...state.future].slice(0, MAX_UNDO),
      };
    }

    case 'REDO': {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      return {
        ...state,
        score: next.score,
        ...remapSelectionInstruments(state, state.score, next.score),
        past: [...state.past, { label: next.label, score: state.score }].slice(-MAX_UNDO),
        future: state.future.slice(1),
      };
    }

    case 'JUMP_TO_HISTORY': {
      const target = state.past[action.historyIndex];
      if (!target) return state;
      const skipped = state.past.slice(action.historyIndex + 1);
      const nextFuture = [
        ...skipped.map((h) => ({ label: h.label, score: h.score })),
        { label: target.label, score: state.score },
        ...state.future,
      ].slice(0, MAX_UNDO);
      return {
        ...state,
        score: target.score,
        ...remapSelectionInstruments(state, state.score, target.score),
        past: state.past.slice(0, action.historyIndex),
        future: nextFuture,
      };
    }

    case 'COPY_SELECTION': {
      const addrs = getAllSelectedAddresses(state);
      const copied: Cell[] = [];
      for (const addr of addrs) {
        const c = getCellAt(state.score, addr);
        if (c) copied.push(JSON.parse(JSON.stringify(c)) as Cell);
      }
      return {
        ...state,
        clipboard: copied,
        toast: { type: 'info', message: `${copied.length} sel disalin.` },
      };
    }

    case 'CUT_SELECTION': {
      const addrs = getAllSelectedAddresses(state);
      const copied: Cell[] = [];
      const nextScore = cloneScore(state.score);
      for (const addr of addrs) {
        const c = getCellAt(nextScore, addr);
        if (c) {
          copied.push(JSON.parse(JSON.stringify(c)) as Cell);
          c.lapisan[state.activeLayer] = null;
        }
      }
      return {
        ...pushHistory(state, 'Potong seleksi', nextScore),
        clipboard: copied,
      };
    }

    case 'PASTE_AT_ACTIVE': {
      if (state.clipboard.length === 0) return state;
      const nextScore = cloneScore(state.score);
      const selected = getAllSelectedAddresses(state);
      let cursor = {
        ...(selected.length > 0 ? selected[0] : state.activeCell),
      };
      const bag = nextScore.bagian[cursor.bagianIdx];
      const ins = bag?.instrumen[cursor.instrumenIdx];
      if (!ins) return state;
      const count = getCellCountForTimeSignature(resolveEffectiveTimeSignature(nextScore, bag));

      for (const clipCell of state.clipboard) {
        while (cursor.gatraIdx >= ins.gatra.length) {
          ins.gatra.push(createEmptyGatra(ins.gatra.length + 1, isTwoRowInstrument(ins.jenis), count));
        }
        const dest = getCellAt(nextScore, cursor);
        if (dest) {
          dest.lapisan[state.activeLayer] = clipCell.lapisan?.[state.activeLayer]
            ? (JSON.parse(JSON.stringify(clipCell.lapisan[state.activeLayer])) as Token)
            : null;
          if (clipCell.lirik !== undefined) dest.lirik = clipCell.lirik;
          if (clipCell.simbolAkor !== undefined) dest.simbolAkor = clipCell.simbolAkor;
        }
        const nextPos = stepForwardAddress(nextScore, cursor);
        if (nextPos.gatraIdx === cursor.gatraIdx && nextPos.selIdx === cursor.selIdx) {
          ins.gatra.push(createEmptyGatra(ins.gatra.length + 1, isTwoRowInstrument(ins.jenis), count));
          cursor = { ...cursor, gatraIdx: cursor.gatraIdx + 1, selIdx: 0 };
        } else {
          cursor = nextPos;
        }
      }
      return pushHistory(state, `Tempel (${action.mode})`, nextScore);
    }

    case 'COPY_GATRA': {
      const gtr =
        state.score.bagian[state.activeCell.bagianIdx]?.instrumen[state.activeCell.instrumenIdx]
          ?.gatra[state.activeCell.gatraIdx];
      if (!gtr) return state;
      return {
        ...state,
        gatraClipboard: JSON.parse(JSON.stringify(gtr)) as Gatra,
        toast: { type: 'info', message: `1 ${resolveNotationContext(state.score, state.activeCell.bagianIdx).terms.unitSingular.toLowerCase()} disalin.` },
      };
    }

    case 'PASTE_GATRA_AFTER': {
      if (!state.gatraClipboard) return state;
      const nextScore = cloneScore(state.score);
      const ins =
        nextScore.bagian[state.activeCell.bagianIdx]?.instrumen[state.activeCell.instrumenIdx];
      if (!ins) return state;
      const copy = JSON.parse(JSON.stringify(state.gatraClipboard)) as Gatra;
      copy.id = genId('gatra');
      copy.sel.forEach((s) => (s.id = genId('sel')));
      copy.selKiri?.forEach((s) => (s.id = genId('sel')));
      ins.gatra.splice(state.activeCell.gatraIdx + 1, 0, copy);
      renumberGatras(nextScore);
      return pushHistory(state, 'Tempel gatra', nextScore);
    }

    case 'SELECT_ALL_TRACK': {
      const ins =
        state.score.bagian[state.activeCell.bagianIdx]?.instrumen[state.activeCell.instrumenIdx];
      if (!ins) return state;
      const all: CellAddress[] = [];
      const hand = state.activeCell.barisTangan ?? 'kanan';
      ins.gatra.forEach((g, gi) => {
        const cells = hand === 'kiri' && g.selKiri ? g.selKiri : g.sel;
        cells.forEach((_s, si) => {
          all.push({
            bagianIdx: state.activeCell.bagianIdx,
            instrumenIdx: state.activeCell.instrumenIdx,
            gatraIdx: gi,
            selIdx: si,
            barisTangan: hand,
          });
        });
      });
      return {
        ...state,
        explicitSelection: all,
      };
    }

    case 'SET_SELECTION_FILTER':
      return {
        ...state,
        selectionFilter: { ...state.selectionFilter, ...action.patch },
      };

    case 'SELECT_SIMILAR': {
      const refCell = getCellAt(state.score, state.activeCell);
      const refTok = refCell?.lapisan?.[state.activeLayer];
      if (!refTok) return state;

      const ins =
        state.score.bagian[state.activeCell.bagianIdx]?.instrumen[state.activeCell.instrumenIdx];
      if (!ins) return state;

      const matched: CellAddress[] = [];
      ins.gatra.forEach((g, gi) => {
        g.sel.forEach((c, si) => {
          const tok = c.lapisan?.[state.activeLayer];
          if (!tok) return;
          if (
            action.mode === 'derajat' &&
            refTok.tipe === 'nada' &&
            tok.tipe === 'nada' &&
            tok.derajat === refTok.derajat
          ) {
            matched.push({
              bagianIdx: state.activeCell.bagianIdx,
              instrumenIdx: state.activeCell.instrumenIdx,
              gatraIdx: gi,
              selIdx: si,
              barisTangan: 'kanan',
            });
          } else if (action.mode === 'kolotomik') {
            const refCols = (refTok.mod ?? []).filter((m) => ['N', 'P', 'G', '=', '-'].includes(m));
            const curCols = (tok.mod ?? []).filter((m) => ['N', 'P', 'G', '=', '-'].includes(m));
            if (refCols.length > 0 && refCols.some((m) => curCols.includes(m))) {
              matched.push({
                bagianIdx: state.activeCell.bagianIdx,
                instrumenIdx: state.activeCell.instrumenIdx,
                gatraIdx: gi,
                selIdx: si,
                barisTangan: 'kanan',
              });
            }
          }
        });
      });

      return {
        ...state,
        explicitSelection: matched,
        toast: { type: 'info', message: `${matched.length} sel serupa dipilih.` },
      };
    }

    case 'UPDATE_SCORE_DIRECT': {
      const nextScore = action.updater(cloneScore(state.score));
      if (action.recordHistory === false) {
        return {
          ...state,
          score: nextScore,
        };
      }
      return pushHistory(state, action.label ?? 'Perbarui partitur', nextScore);
    }

    case 'SWAP_LAYERS_1_2': {
      const addrs = getAllSelectedAddresses(state);
      const nextScore = cloneScore(state.score);
      for (const addr of addrs) {
        const cell = getCellAt(nextScore, addr);
        if (!cell) continue;
        const l1 = cell.lapisan[1] ?? null;
        const l2 = cell.lapisan[2] ?? null;
        cell.lapisan[1] = l2;
        cell.lapisan[2] = l1;
      }
      return pushHistory(state, 'Tukar Lapisan 1 ↔ 2', nextScore);
    }

    case 'TRANSFORM_SELECTION': {
      const addrs = getAllSelectedAddresses(state);
      if (addrs.length === 0) return state;
      const nextScore = cloneScore(state.score);

      if (action.kind === 'retrograde') {
        const tokens = addrs.map((a) => getCellAt(nextScore, a)?.lapisan?.[state.activeLayer] ?? null);
        tokens.reverse();
        addrs.forEach((a, i) => {
          const c = getCellAt(nextScore, a);
          if (c) c.lapisan[state.activeLayer] = tokens[i];
        });
      } else if (action.kind === 'invert') {
        const sistem = getEffectiveSistemNada(nextScore, addrs[0].bagianIdx);
        const scale = sistem === 'slendro' ? [1, 2, 3, 5, 6] : [1, 2, 3, 4, 5, 6, 7];
        let pivotIdx = -1;
        for (const a of addrs) {
          const tok = getCellAt(nextScore, a)?.lapisan?.[state.activeLayer];
          if (tok?.tipe === 'nada' && tok.derajat) {
            if (pivotIdx < 0) pivotIdx = scale.indexOf(tok.derajat);
            const curIdx = scale.indexOf(tok.derajat);
            if (pivotIdx >= 0 && curIdx >= 0) {
              const mirrored = Math.max(0, Math.min(scale.length - 1, 2 * pivotIdx - curIdx));
              tok.derajat = scale[mirrored] as 1 | 2 | 3 | 4 | 5 | 6 | 7;
            }
          }
        }
      } else if (action.kind === 'augment' || action.kind === 'diminish') {
        for (const a of addrs) {
          const tok = getCellAt(nextScore, a)?.lapisan?.[state.activeLayer];
          if (!tok) continue;
          const mods = new Set(tok.mod ?? []);
          if (action.kind === 'diminish') {
            if (mods.has('J')) {
              mods.delete('J');
              mods.add('K');
            } else if (!mods.has('K') && !mods.has('L')) {
              mods.add('J');
            }
          } else {
            if (mods.has('L')) {
              mods.delete('L');
              mods.add('K');
            } else if (mods.has('K')) {
              mods.delete('K');
              mods.add('J');
            } else {
              mods.delete('J');
            }
          }
          tok.mod = Array.from(mods);
        }
      }

      return pushHistory(state, `Transformasi ${action.kind}`, nextScore);
    }

    case 'AUTOFILL_KOLOTOMIK': {
      const nextScore = cloneScore(state.score);
      const { gatraPerKenong, gatraPerKempul, gatraPerKethuk } = nextScore.bentukGendhing;

      nextScore.bagian.forEach((bag) => {
        const balungan = bag.instrumen.find((i) => i.jenis === 'balungan') ?? bag.instrumen[0];
        if (!balungan) return;
        const total = balungan.gatra.length;

        balungan.gatra.forEach((g, gi) => {
          const num = gi + 1;
          if (gatraPerKethuk > 0 && num % gatraPerKethuk === 0 && g.sel[1]) {
            const c2 = g.sel[1]?.lapisan?.[1];
            if (c2 && c2.tipe === 'nada') {
              c2.mod = Array.from(new Set([...(c2.mod ?? []), '=']));
            }
          }
          const lastIdx = Math.max(0, g.sel.length - 1);
          const c4 = g.sel[lastIdx]?.lapisan?.[1];
          if (c4 && c4.tipe === 'nada') {
            const mods = new Set(c4.mod ?? []);
            if (gatraPerKempul > 0 && num % gatraPerKempul === 0 && num % gatraPerKenong !== 0) {
              mods.add('P');
            }
            if (gatraPerKenong > 0 && num % gatraPerKenong === 0) {
              mods.add('N');
            }
            if (num === total) {
              mods.add('G');
            }
            c4.mod = Array.from(mods);
          }
        });
      });

      return pushHistory(state, 'Isi otomatis kolotomik', nextScore);
    }

    case 'RESPACE_RESET': {
      const nextScore = cloneScore(state.score);
      nextScore.bagian.forEach((b) =>
        b.instrumen.forEach((ins) =>
          ins.gatra.forEach((g) => {
            [...g.sel, ...(g.selKiri ?? [])].forEach((c) => {
              [1, 2, 3, 4].forEach((ly) => {
                const tok = c.lapisan?.[ly as LayerNumber];
                if (tok) {
                  tok.offsetX = 0;
                  tok.offsetY = 0;
                }
              });
            });
          })
        )
      );
      return pushHistory(state, 'Reset posisi simbol', nextScore);
    }

    case 'SET_CELL_LIRIK': {
      const nextScore = cloneScore(state.score);
      const cell = getCellAt(nextScore, action.address);
      if (!cell) return state;
      cell.lirik = action.lirik;
      const vocalWord = resolveNotationContext(nextScore, action.address.bagianIdx).terms.vocalText.toLowerCase();
      return pushHistory(state, `Ubah ${vocalWord}`, nextScore);
    }

    case 'SET_CELL_JARI_REBAB': {
      const nextScore = cloneScore(state.score);
      const cell = getCellAt(nextScore, action.address);
      if (!cell) return state;
      cell.jariRebab = action.jari;
      return pushHistory(state, 'Ubah jari rebab', nextScore);
    }

    case 'SET_GATRA_NAMA_TABUHAN': {
      const nextScore = cloneScore(state.score);
      const gtr =
        nextScore.bagian[action.bagianIdx]?.instrumen[action.instrumenIdx]?.gatra[action.gatraIdx];
      if (!gtr) return state;
      gtr.namaTabuhan = action.nama;
      return pushHistory(state, 'Ubah nama tabuhan', nextScore);
    }

    case 'SET_GATRA_KOMENTAR': {
      const nextScore = cloneScore(state.score);
      const gtr =
        nextScore.bagian[action.bagianIdx]?.instrumen[action.instrumenIdx]?.gatra[action.gatraIdx];
      if (!gtr) return state;
      gtr.komentar = action.komentar;
      const unitWord = resolveNotationContext(nextScore, action.bagianIdx).terms.unitPluralLower;
      return pushHistory(state, `Ubah komentar ${unitWord}`, nextScore);
    }

    case 'UPDATE_SELECTED_NOTE_PROPS': {
      const addrs = getAllSelectedAddresses(state);
      const nextScore = cloneScore(state.score);
      for (const a of addrs) {
        const cell = getCellAt(nextScore, a);
        const tok = cell?.lapisan?.[state.activeLayer];
        if (!tok) continue;
        Object.assign(tok, action.patch);
      }
      return pushHistory(state, 'Ubah properti elemen', nextScore);
    }

    case 'NUDGE_SELECTION': {
      const addrs = getAllSelectedAddresses(state);
      const nextScore = cloneScore(state.score);
      for (const a of addrs) {
        const tok = getCellAt(nextScore, a)?.lapisan?.[state.activeLayer];
        if (!tok) continue;
        tok.offsetX = (tok.offsetX ?? 0) + action.dx;
        tok.offsetY = (tok.offsetY ?? 0) + action.dy;
      }
      return pushHistory(state, 'Geser posisi simbol', nextScore);
    }

    case 'REPLACE_MODIFIER': {
      const nextScore = cloneScore(state.score);
      let count = 0;
      nextScore.bagian.forEach((b, bi) => {
        if (action.onlyActiveSection && bi !== state.activeCell.bagianIdx) return;
        b.instrumen.forEach((ins) => {
          ins.gatra.forEach((g) => {
            g.sel.forEach((c) => {
              const tok = c.lapisan?.[state.activeLayer];
              if (!tok?.mod) return;
              if (tok.mod.includes(action.fromMod)) {
                tok.mod = tok.mod.map((m) => (m === action.fromMod ? action.toMod : m));
                count += 1;
              }
            });
          });
        });
      });
      return {
        ...pushHistory(state, `Ganti ${action.fromMod} → ${action.toMod}`, nextScore),
        toast: { type: 'info', message: `${count} simbol diganti.` },
      };
    }

    case 'INSERT_PARSED_CELLS': {
      if (action.cells.length === 0) return state;
      const nextScore = cloneScore(state.score);
      const bag = nextScore.bagian[state.activeCell.bagianIdx];
      const ins = bag?.instrumen[state.activeCell.instrumenIdx];
      if (!ins) return state;
      const count = getCellCountForTimeSignature(
        resolveEffectiveSectionTimeSignature(nextScore, bag)
      );
      let cursor = { ...state.activeCell };
      for (const parsed of action.cells) {
        while (cursor.gatraIdx >= ins.gatra.length) {
          ins.gatra.push(createEmptyGatra(ins.gatra.length + 1, isTwoRowInstrument(ins.jenis), count));
        }
        const dest = getCellAt(nextScore, cursor);
        if (dest) {
          dest.lapisan[state.activeLayer] = parsed.lapisan?.[1] ?? null;
        }
        const nextPos = stepForwardAddress(nextScore, cursor);
        if (nextPos.gatraIdx === cursor.gatraIdx && nextPos.selIdx === cursor.selIdx) {
          ins.gatra.push(createEmptyGatra(ins.gatra.length + 1, isTwoRowInstrument(ins.jenis), count));
          cursor = { ...cursor, gatraIdx: cursor.gatraIdx + 1, selIdx: 0 };
        } else {
          cursor = nextPos;
        }
      }
      return pushHistory(state, 'Sisip teks notasi', nextScore);
    }

    case 'INSERT_MOTIF_GATRA': {
      const nextScore = cloneScore(state.score);
      const ins =
        nextScore.bagian[state.activeCell.bagianIdx]?.instrumen[state.activeCell.instrumenIdx];
      if (!ins) return state;
      const copy = JSON.parse(JSON.stringify(action.gatra)) as Gatra;
      copy.id = genId('gatra');
      copy.sel.forEach((s) => (s.id = genId('sel')));
      ins.gatra.splice(state.activeCell.gatraIdx + 1, 0, copy);
      renumberGatras(nextScore);
      return pushHistory(state, 'Sisip motif gatra', nextScore);
    }

    case 'INSERT_TEKS': {
      const nextScore = cloneScore(state.score);
      const cell = getCellAt(nextScore, state.activeCell);
      if (!cell) return state;
      if (action.jenis === 'staf') cell.teksStaf = action.isi;
      else cell.teksSistem = action.isi;
      return pushHistory(state, `Tambah teks ${action.jenis}`, nextScore);
    }

    case 'SELECT_GATRA': {
      const gtr =
        state.score.bagian[action.bagianIdx]?.instrumen[action.instrumenIdx]?.gatra[
          action.gatraIdx
        ];
      if (!gtr) return state;
      const hand = action.barisTangan ?? 'kanan';
      const cells = hand === 'kiri' && gtr.selKiri ? gtr.selKiri : gtr.sel;
      const all: CellAddress[] = cells.map((_, selIdx) => ({
        bagianIdx: action.bagianIdx,
        instrumenIdx: action.instrumenIdx,
        gatraIdx: action.gatraIdx,
        selIdx,
        barisTangan: hand,
      }));
      const firstAddr = all[0] ?? {
        bagianIdx: action.bagianIdx,
        instrumenIdx: action.instrumenIdx,
        gatraIdx: action.gatraIdx,
        selIdx: 0,
        barisTangan: hand,
      };
      const syncedScore = syncInputAktifForCell(state.score, firstAddr);
      return {
        ...state,
        score: syncedScore,
        activeCell: firstAddr,
        selectionAnchor: firstAddr,
        explicitSelection: all,
        pendingSequence: null,
        pendingPlesedan: null,
        waitingKempyung: false,
      };
    }

    case 'SET_CELL_RANGE_SELECTION': {
      const syncedScore = syncInputAktifForCell(state.score, action.focus);
      return {
        ...state,
        score: syncedScore,
        selectionAnchor: action.anchor,
        activeCell: action.focus,
        explicitSelection: [],
        pendingSequence: null,
        pendingPlesedan: null,
        waitingKempyung: false,
      };
    }

    case 'SET_GATRA_OVERRIDES': {
      const nextScore = cloneScore(state.score);
      const gtr =
        nextScore.bagian[action.bagianIdx]?.instrumen[action.instrumenIdx]?.gatra[
          action.gatraIdx
        ];
      if (!gtr) return state;
      if ('tempoOverride' in action) {
        if (action.tempoOverride && action.tempoOverride >= 10) {
          gtr.tempoOverride = action.tempoOverride;
        } else {
          delete gtr.tempoOverride;
        }
      }
      if ('tempoIstilahOverride' in action) {
        if (action.tempoIstilahOverride) {
          gtr.tempoIstilahOverride = action.tempoIstilahOverride;
        } else {
          delete gtr.tempoIstilahOverride;
        }
      }
      if ('larasOverride' in action) {
        if (action.larasOverride) {
          gtr.larasOverride = action.larasOverride;
        } else {
          delete gtr.larasOverride;
        }
      }
      if ('pathetOverride' in action) {
        if (action.pathetOverride !== undefined && action.pathetOverride !== '') {
          gtr.pathetOverride = action.pathetOverride;
        } else {
          delete gtr.pathetOverride;
        }
      }
      if ('sistemNadaOverride' in action) {
        if (action.sistemNadaOverride) {
          gtr.sistemNadaOverride = action.sistemNadaOverride;
        } else {
          delete gtr.sistemNadaOverride;
        }
      }
      return pushHistory(state, 'Ubah tanda tengah partitur', nextScore);
    }

    case 'SET_SIBELIUS_DURATION': {
      const addrs = getAllSelectedAddresses(state);
      const nextScore = cloneScore(state.score);
      let modified = false;

      for (const a of addrs) {
        const cell = getCellAt(nextScore, a);
        const tok = cell?.lapisan?.[state.activeLayer];
        if (!tok) continue;
        modified = true;

        const filteredMods = (tok.mod ?? []).filter((m) => m !== 'J' && m !== 'K' && m !== 'L');
        if (action.digit === 1) {
          tok.mod = [...filteredMods, 'L'];
          tok.titik = 0;
        } else if (action.digit === 2) {
          tok.mod = [...filteredMods, 'K'];
          tok.titik = 0;
        } else if (action.digit === 3) {
          tok.mod = [...filteredMods, 'J'];
          tok.titik = 0;
        } else if (action.digit === 4) {
          tok.mod = filteredMods;
          tok.titik = 0;
        } else if (action.digit === 5) {
          tok.mod = filteredMods;
          tok.titik = tok.titik === 1 ? 0 : 1;
        } else if (action.digit === 6) {
          tok.mod = filteredMods;
          tok.titik = tok.titik === 2 ? 0 : 2;
        } else if (action.digit === 7) {
          tok.tie = !tok.tie;
        }
      }

      if (!modified) {
        const pendingMap: Record<number, string[]> = {
          1: ['L'],
          2: ['K'],
          3: ['J'],
          4: [],
        };
        const nextMod = pendingMap[action.digit];
        if (nextMod !== undefined) {
          return {
            ...state,
            pendingModifiers: [
              ...state.pendingModifiers.filter((m) => m !== 'J' && m !== 'K' && m !== 'L'),
              ...nextMod,
            ],
          };
        }
        return state;
      }

      const labels: Record<number, string> = {
        1: 'Durasi 1/8 ketuk (trippel)',
        2: 'Durasi 1/4 ketuk (seperempat)',
        3: 'Durasi 1/2 ketuk (setengah)',
        4: 'Durasi 1 ketuk normal',
        5: 'Titik perpanjangan (+1/2)',
        6: 'Titik ganda (+3/4)',
        7: 'Tie / sambung nada',
      };
      return pushHistory(state, labels[action.digit] ?? 'Ubah durasi Sibelius', nextScore);
    }

    default:
      return state;
  }
}
