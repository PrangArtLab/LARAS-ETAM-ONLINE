import React, { Suspense, lazy, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Home,
  Info,
  Music2,
  Settings,
  X,
} from 'lucide-react';
import {
  CellAddress,
  CustomNotationPack,
  EditorPreferences,
  EditorShortcutMap,
  InstrumentType,
  Irama,
  Laras,
  LayerNumber,
  MixerStateMap,
  MotifItem,
  NotationMode,
  Pathet,
  PerangkatProfile,
  Score,
  ScoreVersionSnapshot,
  SistemNada,
  TuningMap,
} from './model/types';
import { createEmptyGatra, DEFAULT_ENGRAVING_RULES, genId, getEffectiveSistemNada } from './model/migration';
import { isBlendNotation, resolveNotationContext } from './model/notationContext';
import { createBlankScore } from './model/presets';
import {
  calcFitPageZoom,
  calcFitWidthZoom,
  getPaperPixels,
  getPrintPageCssRule,
} from './model/paper';
import {
  DEFAULT_TIME_SIGNATURE,
  parseTimeSignatureString,
  resolveEffectiveTimeSignature,
} from './model/timeSignature';
import { findDisallowedSlendroNotes, relocateKolotomikFromSela, validateScore } from './model/validation';
import {
  convertPelogToSlendro,
  tokenToKridhamardawaRaw,
  transposeScoreByStep,
} from './notasi/conversion';
import { loadCustomNotationPacks, saveCustomNotationPacks } from './notasi/customNotation';
import { mapKeyEventToAction } from './notasi/keyboard';
import { KRIDHAMARDAWA_CREDIT } from './notasi/kridhamardawa';
import {
  detectSystemKridhamardawaFont,
  loadBundledFontsFromPublic,
  loadSavedFontsFromDb,
  registerFontBufferInBrowser,
  StoredFontRecord,
} from './notasi/fontLoader';
import { connectWebMidiInput, parseMidiBufferToGatras } from './notasi/midiImport';
import { getNoteFrequency } from './notasi/tuning';
import { dedupeScoresById } from './notasi/teoriAngka';
import {
  createInitialEditorState,
  EditorAction,
  editorReducer,
  getAllSelectedAddresses,
} from './editor/reducer';
import { filterSafeMacroStep, replayMacroOnSelection, SavedMacro } from './editor/macros';
import {
  clearGuestProjects,
  deleteSavedProject,
  deleteScoreSnapshot,
  FloatingPadState,
  getLastActivePage,
  getLastActiveProjectId,
  hasCompletedTour,
  hydrateWorkspaceFromIdb,
  loadDirtyProjectIds,
  loadFloatingPadState,
  loadPerangkatProfiles,
  loadSavedMotifs,
  loadSavedPreferences,
  loadSavedProjects,
  loadSavedTuning,
  loadScoreSnapshots,
  loadSymbolFavorites,
  markProjectDirty,
  markTourCompleted,
  clearProjectDirty,
  saveFloatingPadState,
  saveLastActivePage,
  saveMotifs,
  savePerangkatProfiles,
  savePreferences,
  saveProjectLocally,
  saveScoreSnapshot,
  saveSymbolFavorites,
  saveTuning,
} from './editor/storage';
import {
  FilePickerHandle,
  openLocalScoreFile,
  saveScoreToLocalFile,
} from './editor/localFileBridge';
import {
  CachedVerifiedSession,
  hydrateVerifiedSessionCache,
  loadVerifiedSessionCache,
  logoutUser,
  subscribeAuthState,
} from './account/authService';
import {
  deleteScoreFromFirestore,
  deleteUserScoresFromFirestore,
  invalidateFirestoreScoresCache,
  listScoresFromFirestore,
  saveScoreToFirestore,
} from './account/firestoreScoreStore';
import { buildPlaybackPlan, LoopMode } from './playback/scheduler';
import {
  DEFAULT_MIXER_STATE,
  getMixerChannelState,
  sharedAudioEngine,
} from './playback/audioEngine';
import {
  downloadTextFile,
  generateGenericUnicodeTxt,
  generateKridhamardawaTxt,
} from './export/exportTxt';
import {
  downloadNeutralAngkaJson,
  downloadScoreJson,
  importScoreFromJsonString,
} from './export/exportJson';
import { downloadScoreMidi } from './export/exportMidi';
import { downloadScoreMusicXml } from './export/exportMusicXml';
import { downloadScorePngPages } from './export/exportPng';
import { downloadScoreWav } from './export/exportWav';
import { SampleBankStatusSnapshot } from './audio/sampleBank';
import { CanvasViewMode, INSTRUMENT_LABELS, ScoreCanvas } from './render/ScoreCanvas';
import { AppPage, TopBar } from './ui/TopBar';
import { RibbonTabBar } from './ui/RibbonTabBar';
import { KeypadLayoutId, PaletteSidebar } from './ui/PaletteSidebar';
import { InspectorSidebar, InspectorTab } from './ui/InspectorSidebar';
import { BottomTransportBar } from './ui/BottomTransportBar';
import { StatusBar } from './ui/StatusBar';
import { FloatingLockedDuration, FloatingPapanNada } from './ui/FloatingPapanNada';
import { OfflineIndicator } from './ui/PWAInstallAndOffline';
import { MobileSelectionToolbar } from './ui/MobileSelectionToolbar';
import { formatShortcutForOS } from './notasi/platform';
import type { InstrumentPanelMode } from './ui/InstrumentSelectorModal';
import type { CommandItem } from './ui/WorkspaceModals';

const DownloadCenterModal = lazy(() =>
  import('./ui/DownloadCenterModal').then((m) => ({ default: m.DownloadCenterModal }))
);
const QuickStartModal = lazy(() =>
  import('./ui/QuickStartModal').then((m) => ({ default: m.QuickStartModal }))
);
const FloatingNavigatorPanel = lazy(() =>
  import('./ui/FloatingNavigatorPanel').then((m) => ({ default: m.FloatingNavigatorPanel }))
);
const EngravingHouseStyleModal = lazy(() =>
  import('./ui/EngravingHouseStyleModal').then((m) => ({ default: m.EngravingHouseStyleModal }))
);
const WorksheetModal = lazy(() =>
  import('./ui/WorksheetModal').then((m) => ({ default: m.WorksheetModal }))
);
const HomeProjectsView = lazy(() =>
  import('./ui/HomeProjectsView').then((m) => ({ default: m.HomeProjectsView }))
);
const MixerPerangkatModal = lazy(() =>
  import('./ui/MixerPerangkatModal').then((m) => ({ default: m.MixerPerangkatModal }))
);
const AccountView = lazy(() =>
  import('./ui/AccountView').then((m) => ({ default: m.AccountView }))
);
const SettingsView = lazy(() =>
  import('./ui/SettingsView').then((m) => ({ default: m.SettingsView }))
);
const AboutPrivacyView = lazy(() =>
  import('./ui/AboutPrivacyView').then((m) => ({ default: m.AboutPrivacyView }))
);
const AuthGateView = lazy(() =>
  import('./ui/AuthGateView').then((m) => ({ default: m.AuthGateView }))
);
const FontTestView = lazy(() =>
  import('./ui/FontTestView').then((m) => ({ default: m.FontTestView }))
);
const ScoreHeaderModal = lazy(() =>
  import('./ui/ScoreHeaderModal').then((m) => ({ default: m.ScoreHeaderModal }))
);
const LarasSwitchModal = lazy(() =>
  import('./ui/LarasSwitchModal').then((m) => ({ default: m.LarasSwitchModal }))
);
const HelpModal = lazy(() =>
  import('./ui/HelpModal').then((m) => ({ default: m.HelpModal }))
);
const ManualBiramaPopover = lazy(() =>
  import('./ui/ManualBiramaPopover').then((m) => ({ default: m.ManualBiramaPopover }))
);
const CustomNotationModal = lazy(() =>
  import('./ui/CustomNotationModal').then((m) => ({ default: m.CustomNotationModal }))
);
const InstrumentSelectorModal = lazy(() =>
  import('./ui/InstrumentSelectorModal').then((m) => ({ default: m.InstrumentSelectorModal }))
);
const ClipboardImportModal = lazy(() =>
  import('./ui/WorkspaceModals').then((m) => ({ default: m.ClipboardImportModal }))
);
const CommandSearchModal = lazy(() =>
  import('./ui/WorkspaceModals').then((m) => ({ default: m.CommandSearchModal }))
);
const FindReplaceModal = lazy(() =>
  import('./ui/WorkspaceModals').then((m) => ({ default: m.FindReplaceModal }))
);
const GotoGatraModal = lazy(() =>
  import('./ui/WorkspaceModals').then((m) => ({ default: m.GotoGatraModal }))
);
const InsertTextModal = lazy(() =>
  import('./ui/WorkspaceModals').then((m) => ({ default: m.InsertTextModal }))
);
const MacroModal = lazy(() =>
  import('./ui/WorkspaceModals').then((m) => ({ default: m.MacroModal }))
);
const MotifLibraryModal = lazy(() =>
  import('./ui/WorkspaceModals').then((m) => ({ default: m.MotifLibraryModal }))
);
const PrintPreviewModal = lazy(() =>
  import('./ui/WorkspaceModals').then((m) => ({ default: m.PrintPreviewModal }))
);
const ShortcutsModal = lazy(() =>
  import('./ui/WorkspaceModals').then((m) => ({ default: m.ShortcutsModal }))
);
const TourOverlay = lazy(() =>
  import('./ui/WorkspaceModals').then((m) => ({ default: m.TourOverlay }))
);

const MACROS_STORAGE_KEY = 'tamu:laras_etam_macros_v3';
const PINNED_STORAGE_KEY = 'tamu:laras_etam_pinned_v3';
const DEFAULT_PART_ORDER: InstrumentType[] = [
  'balungan',
  'bonangan',
  'gambangan',
  'gendheran',
  'sitheran',
  'rebaban',
  'kendhangan',
  'vokal',
];

function getInitialScore(initialPrefs?: EditorPreferences): Score {
  const mode = initialPrefs?.saatMulai ?? 'partiturTerakhir';
  if (mode === 'partiturKosong') {
    return createBlankScore({
      notasi: initialPrefs?.notasiDefault,
      laras: initialPrefs?.larasDefault,
      pathet: initialPrefs?.pathetDefault,
      tempo: initialPrefs?.tempoDefault,
      kertas: initialPrefs?.kertasDefault,
    });
  }
  const saved = loadSavedProjects();
  const lastId = getLastActiveProjectId();
  if (saved.length > 0) {
    const found = lastId ? saved.find((s) => s.id === lastId) : saved[0];
    if (found) return found;
    return saved[0];
  }
  return createBlankScore({
    notasi: initialPrefs?.notasiDefault,
    laras: initialPrefs?.larasDefault,
    pathet: initialPrefs?.pathetDefault,
    tempo: initialPrefs?.tempoDefault,
    kertas: initialPrefs?.kertasDefault,
  });
}

function loadSavedMacros(): SavedMacro[] {
  try {
    const raw = window.localStorage.getItem(MACROS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedMacro[]) : [];
  } catch {
    return [];
  }
}

function loadPinnedActions(): string[] {
  try {
    const raw = window.localStorage.getItem(PINNED_STORAGE_KEY);
    if (!raw) return ['undo', 'redo', 'gatra', 'section', 'mixer'];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      if (!parsed.includes('section')) parsed.push('section');
      return parsed as string[];
    }
    return ['undo', 'redo', 'gatra', 'section', 'mixer'];
  } catch {
    return ['undo', 'redo', 'gatra', 'section', 'mixer'];
  }
}

function matchShortcutCombo(e: KeyboardEvent, combo: string): boolean {
  const parts = combo
    .toLowerCase()
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return false;

  const needCtrl = parts.includes('ctrl') || parts.includes('cmd');
  const needShift = parts.includes('shift');
  const needAlt = parts.includes('alt');
  const keyPart = parts.find((p) => !['ctrl', 'cmd', 'shift', 'alt'].includes(p));
  if (!keyPart) return false;

  const hasCtrl = e.ctrlKey || e.metaKey;
  if (needCtrl !== hasCtrl) return false;
  if (needShift !== e.shiftKey) return false;
  if (needAlt !== e.altKey) return false;

  const evCode = e.code.toLowerCase();
  const evKey = e.key.toLowerCase();
  if (keyPart === 'space') return evCode === 'space';
  if (keyPart === 'escape' || keyPart === 'esc') return evCode === 'escape';
  if (/^f\d{1,2}$/.test(keyPart)) return evCode === keyPart;
  if (keyPart.length === 1) {
    return evKey === keyPart || evCode === `key${keyPart}` || evCode === `digit${keyPart}`;
  }
  return evKey === keyPart || evCode === keyPart;
}

export default function App() {
  const [initialPrefs] = useState<EditorPreferences>(() => loadSavedPreferences());
  const [state, rawDispatch] = useReducer(
    editorReducer,
    undefined,
    () => createInitialEditorState(getInitialScore(initialPrefs))
  );
  const stateRef = useRef(state);
  stateRef.current = state;

  // Navigasi & Preferensi — pertahankan halaman aktif saat direfresh agar tidak beralih ke Beranda
  const [currentPage, setCurrentPage] = useState<AppPage>(() => {
    if (typeof window === 'undefined') return 'editor';
    const params = new URLSearchParams(window.location.search);
    if (params.get('shared')) return 'editor';
    const hash = window.location.hash.replace('#', '').trim().toLowerCase();
    if (['editor', 'home', 'account', 'settings', 'about', 'fonttest'].includes(hash)) {
      return hash as AppPage;
    }
    const saved = getLastActivePage();
    if (saved) return saved;
    if (initialPrefs.saatMulai === 'beranda') {
      return 'home';
    }
    return 'editor';
  });
  const lastUploadedScoreFingerprintRef = useRef<string>('');
  const [prefs, setPrefs] = useState<EditorPreferences>(initialPrefs);
  const [tuning, setTuning] = useState<TuningMap>(() => loadSavedTuning());
  const [perangkatList, setPerangkatList] = useState<PerangkatProfile[]>(() =>
    loadPerangkatProfiles()
  );
  const [activePerangkatId, setActivePerangkatId] = useState<string>(
    () => loadPerangkatProfiles()[0]?.id ?? 'ratan'
  );
  const [motifs, setMotifs] = useState<MotifItem[]>(() => loadSavedMotifs());
  const [favoriteSymbols, setFavoriteSymbols] = useState<string[]>(() => loadSymbolFavorites());
  const [pinnedActions, setPinnedActions] = useState<string[]>(() => loadPinnedActions());

  // Workspace UI
  const [paletteCollapsed, setPaletteCollapsed] = useState(false);
  const [keypadLayout, setKeypadLayout] = useState<KeypadLayoutId>('nada');
  const [lockedDuration, setLockedDuration] = useState<FloatingLockedDuration>('none');
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('elemen');
  const [mobileDrawer, setMobileDrawer] = useState<'none' | 'palette' | 'inspector'>('none');
  const [mobileToolbarVisible, setMobileToolbarVisible] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [viewMode, setViewMode] = useState<CanvasViewMode>('page');
  const [creamPaper, setCreamPaper] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [showRuler, setShowRuler] = useState(false);
  const [layerFilter, setLayerFilter] = useState<'all' | LayerNumber>('all');
  const [hideEmptyTracks, setHideEmptyTracks] = useState(false);
  const [customPartOrder, setCustomPartOrder] = useState<InstrumentType[]>(DEFAULT_PART_ORDER);
  const [floatingPadState, setFloatingPadState] = useState<FloatingPadState>(() =>
    loadFloatingPadState()
  );
  const showVirtualKeyboard = floatingPadState.isOpen;
  const localFileHandleRef = useRef<FilePickerHandle | null>(null);
  const [localFileName, setLocalFileName] = useState<string | null>(null);
  const [extractInstrument, setExtractInstrument] = useState<InstrumentType | 'all'>('all');
  const [zoomPercent, setZoomPercent] = useState<number>(() => initialPrefs.zoomDefault || 100);
  const [pasteMode, setPasteMode] = useState<'overwrite' | 'insert'>('overwrite');
  const [saveStatusText, setSaveStatusText] = useState<string>('Tersimpan Lokal');
  const [cloudSyncStatus, setCloudSyncStatus] = useState('Belum tersambung ke Firebase');
  const [cloudSyncUid, setCloudSyncUid] = useState<string | null>(null);
  const cloudSyncEditBaselineRef = useRef(0);
  const [snapshots, setSnapshots] = useState<ScoreVersionSnapshot[]>(() =>
    loadScoreSnapshots(state.score.id)
  );

  const updateFloatingPadState = useCallback((patch: Partial<FloatingPadState>) => {
    setFloatingPadState((prev) => {
      const next = { ...prev, ...patch };
      saveFloatingPadState(next);
      return next;
    });
  }, []);

  // Font Kridhamardawa lokal (sistem perangkat atau IndexedDB)
  const [installedFonts, setInstalledFonts] = useState<StoredFontRecord[]>([]);
  const [systemFontDetected, setSystemFontDetected] = useState<boolean>(() =>
    detectSystemKridhamardawaFont()
  );
  const [useNativeFont, setUseNativeFont] = useState<boolean>(() =>
    detectSystemKridhamardawaFont()
  );

  // Audio & Mixer
  const [mixer, setMixer] = useState<MixerStateMap>(() =>
    JSON.parse(JSON.stringify(DEFAULT_MIXER_STATE)) as MixerStateMap
  );
  const [masterVolume, setMasterVolume] = useState<number>(0.85);
  const [loopMode, setLoopMode] = useState<LoopMode>('none');
  const [countIn, setCountIn] = useState<boolean>(false);
  const [metronome, setMetronome] = useState<boolean>(false);
  const [implicitBentukKolotomik, setImplicitBentukKolotomik] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [playingAddress, setPlayingAddress] = useState<CellAddress | null>(null);
  const [peakDb, setPeakDb] = useState<number>(-60);
  const [isClipping, setIsClipping] = useState<boolean>(false);
  const [sibeliusNoteInput, setSibeliusNoteInput] = useState<boolean>(true);
  const [sibeliusDurationMode, setSibeliusDurationMode] = useState<boolean>(false);
  const [sampleBankStatus, setSampleBankStatus] = useState<SampleBankStatusSnapshot>(() =>
    sharedAudioEngine.getSampleBankStatus()
  );

  // MIDI & Makro (Opsional)
  const [midiConnected, setMidiConnected] = useState(false);
  const midiDisconnectRef = useRef<(() => void) | null>(null);
  const [macros, setMacros] = useState<SavedMacro[]>(() => loadSavedMacros());
  const [macroRecording, setMacroRecording] = useState(false);
  const macroStepsRef = useRef<EditorAction[]>([]);

  // Akun, Offline-First Session, Cloud Firestore & Google Drive
  const [authInitialized, setAuthInitialized] = useState(false);
  const [unauthView, setUnauthView] = useState<'login' | 'about' | 'fonttest'>('login');
  const wasSignedInRef = useRef(false);
  const [user, setUser] = useState<User | null>(null);
  const [cachedSession, setCachedSession] = useState<CachedVerifiedSession | null>(() =>
    loadVerifiedSessionCache()
  );
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [guestProjects, setGuestProjects] = useState<Score[]>(() => loadSavedProjects());
  const skipNextAutoSaveRef = useRef<boolean>(false);
  const lastLocalEditMsRef = useRef<number>(0);
  const localEditVersionRef = useRef(0);

  // Pengukuran viewport untuk zoom Pas Lebar / Pas Halaman & adaptasi layar sempit
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const userAdjustedZoomRef = useRef(false);

  // Mode baca-saja dari ?shared=...
  const [readOnlyShare, setReadOnlyShare] = useState(false);

  // Custom Notation Studio (.npack) & Modals
  const [customPacks, setCustomPacks] = useState<CustomNotationPack[]>(() =>
    loadCustomNotationPacks()
  );
  const [webMidiOutEnabled, setWebMidiOutEnabled] = useState(false);
  const [showHeaderModal, setShowHeaderModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [mixerModalTab, setMixerModalTab] = useState<'mixer' | 'perangkat' | 'kamus' | null>(null);
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [showCommandSearch, setShowCommandSearch] = useState(false);
  const [showGotoGatra, setShowGotoGatra] = useState(false);
  const [showClipboardImport, setShowClipboardImport] = useState(false);
  const [showMotifModal, setShowMotifModal] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [showMacroModal, setShowMacroModal] = useState(false);
  const [showDownloadCenter, setShowDownloadCenter] = useState(false);
  const [showQuickStart, setShowQuickStart] = useState(false);
  const [showNavigator, setShowNavigator] = useState(false);
  const [showEngravingModal, setShowEngravingModal] = useState(false);
  const [showWorksheetModal, setShowWorksheetModal] = useState(false);
  const [biramaModalTarget, setBiramaModalTarget] = useState<{
    scope: 'score' | 'section' | 'gatra';
    bagianIdx?: number;
    gatraIdx?: number;
  } | null>(null);
  const [showCustomStudio, setShowCustomStudio] = useState(false);
  const [instrumentPickerState, setInstrumentPickerState] = useState<{
    isOpen: boolean;
    mode: InstrumentPanelMode;
    bagianIdx: number;
    instrumenIdx: number;
  } | null>(null);
  const showInstrumentModal = Boolean(instrumentPickerState?.isOpen);
  const [openTabs, setOpenTabs] = useState<Score[]>(() => [state.score]);
  const [insertTextKind, setInsertTextKind] = useState<'staf' | 'sistem' | null>(null);
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [larasSwitchConflicts, setLarasSwitchConflicts] = useState<
    Array<{ derajat: 4 | 7 }> | null
  >(null);

  const dispatch = useCallback(
    (action: EditorAction) => {
      if (macroRecording) {
        const safe = filterSafeMacroStep(action);
        if (safe) {
          macroStepsRef.current.push(safe);
        }
      }
      if (
        action.type !== 'SET_ACTIVE_CELL' &&
        action.type !== 'SET_TOAST' &&
        action.type !== 'CANCEL_PENDING'
      ) {
        lastLocalEditMsRef.current = Date.now();
        localEditVersionRef.current += 1;
      }
      rawDispatch(action);
    },
    [macroRecording]
  );

  const handleToggleSibeliusMode = useCallback(() => {
    setSibeliusNoteInput((prev) => {
      const next = !prev;
      rawDispatch({
        type: 'SET_TOAST',
        toast: {
          type: 'info',
          message: next
            ? 'Mode Input Nada (N): Aktif — ketik 1–7 untuk menulis nada, Numpad 1–7 untuk durasi.'
            : 'Mode Seleksi & Durasi Sibelius (N) — ketik 1–7 untuk durasi.',
        },
      });
      return next;
    });
  }, []);

  const handleSibeliusDuration = useCallback(
    (digit: 1 | 2 | 3 | 4 | 5 | 6 | 7) => {
      dispatch({ type: 'SET_SIBELIUS_DURATION', digit });
      const durMap: Record<number, FloatingLockedDuration> = {
        1: 'L',
        2: 'K',
        3: 'J',
        4: 'none',
      };
      if (durMap[digit] !== undefined) {
        setLockedDuration(durMap[digit]);
      }
    },
    [dispatch]
  );

  const {
    score,
    activeCell,
    activeLayer,
    pendingSequence,
    pendingModifiers,
    pendingPlesedan,
    waitingKempyung,
    toast,
  } = state;

  const isAuthVerified = Boolean(user && user.emailVerified);
  const isGisVerified = Boolean(
    !user && cachedSession?.emailVerified && cachedSession?.authMethod === 'google_gis'
  );
  const isOfflineVerified = Boolean(!user && !isOnline && cachedSession?.emailVerified);
  const isSessionAuthorized = Boolean(isAuthVerified || isGisVerified || isOfflineVerified);
  const projectsForHome = useMemo(() => dedupeScoresById(guestProjects), [guestProjects]);

  const activeSectionNotasi = score.bagian[activeCell.bagianIdx]?.notasi;
  const activeInputMode: 'angka' | 'kepatihan' =
    score.notasi === 'ganda' || activeSectionNotasi === 'ganda'
      ? score.inputAktif ?? 'kepatihan'
      : score.notasi === 'gabungan' || score.notasi === 'umum'
      ? activeSectionNotasi === 'angka'
        ? 'angka'
        : activeSectionNotasi === 'kepatihan'
        ? 'kepatihan'
        : score.inputAktif ?? 'kepatihan'
      : score.notasi;

  const activeTrack =
    score.bagian[activeCell.bagianIdx]?.instrumen[activeCell.instrumenIdx];
  const activeInstrument = activeTrack?.jenis ?? 'balungan';
  const activeCatalogInstrumentId = activeTrack?.catalogInstrumentId;

  const handleChangeNotasi = useCallback(
    (mode: NotationMode) => {
      dispatch({
        type: 'UPDATE_SCORE_DIRECT',
        label: `Ubah notasi ke ${
          mode === 'kepatihan' ? 'Kepatihan' : mode === 'angka' ? 'Not Angka' : 'Blend'
        }`,
        updater: (s) => {
          const nextInputAktif: 'angka' | 'kepatihan' =
            mode === 'angka'
              ? 'angka'
              : mode === 'kepatihan'
              ? 'kepatihan'
              : s.inputAktif ?? 'kepatihan';
          const isAngkaSystem =
            s.sistemNada === 'diatonis_umum' ||
            s.sistemNada === 'diatonis_minor' ||
            s.sistemNada === 'pentatonik_mayor' ||
            s.sistemNada === 'pentatonik_minor';
          const isKepSystem = s.sistemNada === 'pelog' || s.sistemNada === 'slendro';
          const nextSistem: SistemNada | undefined =
            mode === 'kepatihan'
              ? isKepSystem
                ? s.sistemNada
                : s.laras
              : mode === 'angka'
              ? isAngkaSystem
                ? s.sistemNada
                : 'diatonis_umum'
              : s.sistemNada;
          return {
            ...s,
            notasi: mode,
            inputAktif: nextInputAktif,
            sistemNada: nextSistem,
            aturanUkiran: {
              ...(s.aturanUkiran ?? DEFAULT_ENGRAVING_RULES),
              tampilkanHeaderPathet: mode !== 'angka',
            },
          };
        },
      });
    },
    [dispatch]
  );

  const handleAddSection = useCallback(
    (notasi?: 'kepatihan' | 'angka' | 'ganda', customLabel?: string) => {
      const resolvedNotasi =
        notasi ?? (isBlendNotation(score.notasi) ? activeInputMode : undefined);
      dispatch({
        type: 'ADD_SECTION',
        label: customLabel !== undefined ? customLabel : `Bagian ${score.bagian.length + 1}`,
        notasi: resolvedNotasi,
      });
    },
    [dispatch, score.notasi, score.bagian.length, activeInputMode]
  );

  useEffect(() => {
    if (activeInputMode === 'angka') {
      if (keypadLayout === 'kolotomik' || keypadLayout === 'kendhang') {
        setKeypadLayout('nada');
      }
      if (
        floatingPadState.tab === 'kolotomik' ||
        floatingPadState.tab === 'kendhang' ||
        floatingPadState.tab === 'vokal'
      ) {
        updateFloatingPadState({ tab: 'nada' });
      }
    }
  }, [activeInputMode, keypadLayout, floatingPadState.tab, updateFloatingPadState]);

  const validationIssues = useMemo(() => validateScore(score), [score]);
  const hasValidationErrors = useMemo(
    () => validationIssues.some((i) => i.tingkat === 'galat'),
    [validationIssues]
  );

  // Auto-dismiss toast & muat snapshot per partitur & sinkron tab dokumen
  useEffect(() => {
    setSnapshots(loadScoreSnapshots(score.id));
  }, [score.id]);

  useEffect(() => {
    setOpenTabs((prev) => {
      const idx = prev.findIndex((t) => t.id === score.id);
      if (idx >= 0) {
        return prev.map((t, i) => (i === idx ? score : t));
      }
      return [...prev, score].slice(-8);
    });
  }, [score]);

  useEffect(() => {
    if (!toast) return;
    const tid = window.setTimeout(() => {
      rawDispatch({ type: 'SET_TOAST', toast: null });
    }, 4500);
    return () => window.clearTimeout(tid);
  }, [toast]);

  // Sinkronisasi Dark Mode pada <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', prefs.tema === 'dark');
    savePreferences(prefs);
  }, [prefs]);

  // Sinkronisasi AudioEngine
  useEffect(() => {
    sharedAudioEngine.setVolume(masterVolume);
  }, [masterVolume]);

  useEffect(() => {
    sharedAudioEngine.setTuning(tuning);
  }, [tuning]);

  useEffect(() => {
    sharedAudioEngine.setMixerState(mixer);
  }, [mixer]);

  useEffect(() => {
    sharedAudioEngine.setWebMidiOutEnabled(webMidiOutEnabled);
  }, [webMidiOutEnabled]);

  useEffect(() => {
    saveCustomNotationPacks(customPacks);
  }, [customPacks]);

  const scoreInstrumentSignature = useMemo(
    () =>
      score.bagian
        .flatMap((b) =>
          b.instrumen.map(
            (ins) =>
              `${ins.jenis}:${ins.catalogInstrumentId ?? ''}:${ins.midiConfig?.timbreFamily ?? ''}`
          )
        )
        .join('|'),
    [score.bagian]
  );

  useEffect(() => {
    const unsub = sharedAudioEngine.subscribeSampleBankStatus((snap) => {
      setSampleBankStatus(snap);
      if (snap.failedInstruments.length > 0 && snap.message) {
        rawDispatch({
          type: 'SET_TOAST',
          toast: { type: 'warning', message: snap.message },
        });
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (currentPage !== 'editor') return;
    void sharedAudioEngine.prepareSamplesForScore(score).catch(() => {
      // Penanganan error sudah dikirim via subscribeSampleBankStatus
    });
  }, [currentPage, score.id, scoreInstrumentSignature]);

  useEffect(() => {
    saveLastActivePage(currentPage);
  }, [currentPage]);

  // Muat font Kridhamardawa, sesi offline terverifikasi & hidrasi workspace dari IndexedDB saat startup
  useEffect(() => {
    void hydrateVerifiedSessionCache().then((sess) => {
      if (sess) setCachedSession(sess);
    });

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onSessionCleared = () => {
      setCachedSession(null);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('laras-etam-session-cleared', onSessionCleared);

    void hydrateWorkspaceFromIdb().then((data) => {
      if (data.projects.length > 0) {
        setGuestProjects(data.projects);
        const params = new URLSearchParams(window.location.search);
        if (
          !params.get('shared') &&
          lastLocalEditMsRef.current === 0 &&
          (initialPrefs.saatMulai === 'partiturTerakhir' || Boolean(data.activeId))
        ) {
          const target = data.activeId
            ? data.projects.find((p) => p.id === data.activeId) ?? data.projects[0]
            : data.projects[0];
          if (target && target.id !== state.score.id) {
            skipNextAutoSaveRef.current = true;
            rawDispatch({ type: 'LOAD_SCORE', score: target });
          }
        }
      }
      if (data.prefs) setPrefs(data.prefs);
      if (data.tuning) setTuning(data.tuning);
      if (data.motifs) setMotifs(data.motifs);
      if (data.favorites) setFavoriteSymbols(data.favorites);
      if (data.perangkat) setPerangkatList(data.perangkat);
      if (data.floatingPad) setFloatingPadState(data.floatingPad);
    });

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (detectSystemKridhamardawaFont()) {
          setSystemFontDetected(true);
          setUseNativeFont(true);
        }
      });
    }

    void loadBundledFontsFromPublic().then((res) => {
      if (res.loaded) {
        setSystemFontDetected(true);
        setUseNativeFont(true);
      }
    });

    void loadSavedFontsFromDb().then(async (records) => {
      if (records.length === 0) return;
      for (const rec of records) {
        try {
          await registerFontBufferInBrowser(rec.buffer.slice(0), rec.weight);
        } catch {
          // Abaikan bila gagal registrasi
        }
      }
      setInstalledFonts(records);
      setUseNativeFont(true);
    });

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('laras-etam-session-cleared', onSessionCleared);
    };
  }, []);

  // Tautan berbagi lama tidak lagi membuka partitur, tetapi penyimpanan biasa tetap berjalan.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('shared')) {
      window.history.replaceState({}, '', window.location.pathname);
      rawDispatch({
        type: 'SET_TOAST',
        toast: {
          type: 'info',
          message:
            'Tautan berbagi ini tidak aktif. Partitur tetap dapat disimpan lokal dan disinkronkan ke Firebase saat masuk.',
        },
      });
    }
  }, []);

  // Firebase Auth menentukan akun yang digunakan untuk sinkronisasi Firestore.
  useEffect(() => {
    const unsub = subscribeAuthState((u) => {
      setUser(u);
      setAuthInitialized(true);
      if (u?.emailVerified) {
        setCachedSession({
          uid: u.uid,
          email: u.email,
          displayName: u.displayName,
          photoURL: u.photoURL,
          emailVerified: true,
          authMethod: 'firebase',
          cachedAt: new Date().toISOString(),
        });
      }
      if (u && !wasSignedInRef.current) {
        wasSignedInRef.current = true;
        setCurrentPage('home');
        setUnauthView('login');
      } else if (!u) {
        wasSignedInRef.current = false;
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authInitialized) return;
    if (!user?.emailVerified) {
      setCloudSyncUid(null);
      setCloudSyncStatus('Masuk dengan akun Firebase terverifikasi untuk sinkronisasi.');
      return;
    }
    if (!isOnline) {
      setCloudSyncUid(null);
      setCloudSyncStatus('Luring · perubahan tersimpan lokal dan menunggu koneksi.');
      return;
    }

    let active = true;
    const uid = user.uid;
    const editStartedVersion = localEditVersionRef.current;
    setCloudSyncUid(null);
    setCloudSyncStatus('Menghubungkan ke Firebase...');

    void listScoresFromFirestore(uid)
      .then(async (cloudScores) => {
        if (!active) return;
        const localScores = loadSavedProjects();
        const localById = new Map(localScores.map((item) => [item.id, item]));
        const cloudById = new Map(cloudScores.map((item) => [item.id, item]));
        const dirtyIds = new Set(loadDirtyProjectIds(uid));
        const mergedById = new Map<string, Score>();
        const localScoresToUpload: Score[] = [];
        const currentScore = stateRef.current.score;
        const latestLocalScore =
          localById.has(currentScore.id) &&
          new Date(currentScore.diperbarui).getTime() >
            new Date(localById.get(currentScore.id)!.diperbarui).getTime()
            ? currentScore
            : localById.get(currentScore.id);
        if (latestLocalScore) localById.set(currentScore.id, latestLocalScore);
        const editedDuringSync = localEditVersionRef.current !== editStartedVersion;

        for (const cloudScore of cloudScores) {
          const localScore = localById.get(cloudScore.id);
          const localNeedsUpload =
            localScore &&
            (dirtyIds.has(localScore.id) ||
              (editedDuringSync && localScore.id === currentScore.id));
          if (
            localScore &&
            localNeedsUpload &&
            (dirtyIds.has(localScore.id) ||
              new Date(localScore.diperbarui).getTime() >
                new Date(cloudScore.diperbarui).getTime())
          ) {
            mergedById.set(localScore.id, localScore);
            localScoresToUpload.push(localScore);
          } else {
            mergedById.set(cloudScore.id, cloudScore);
            await saveProjectLocally(cloudScore);
          }
        }
        for (const localScore of localById.values()) {
          if (!cloudById.has(localScore.id)) {
            mergedById.set(localScore.id, localScore);
            if (
              dirtyIds.has(localScore.id) ||
              (editedDuringSync && localScore.id === currentScore.id)
            ) {
              localScoresToUpload.push(localScore);
            }
          }
        }

        const currentCloudScore = cloudById.get(currentScore.id);
        const currentLocalScore = localById.get(currentScore.id);
        if (
          currentCloudScore &&
          currentLocalScore &&
          mergedById.get(currentScore.id) === currentCloudScore &&
          localEditVersionRef.current === editStartedVersion
        ) {
          skipNextAutoSaveRef.current = true;
          rawDispatch({ type: 'LOAD_SCORE', score: currentCloudScore });
        }

        setGuestProjects(
          [...mergedById.values()].sort(
            (a, b) =>
              new Date(b.diperbarui).getTime() - new Date(a.diperbarui).getTime()
          )
        );
        setCloudSyncStatus('Menyelaraskan perubahan lokal dengan Cloud Firestore...');

        for (const localScore of localScoresToUpload) {
          await saveScoreToFirestore(uid, localScore);
          clearProjectDirty(localScore.id, uid);
          if (!active) return;
        }
        cloudSyncEditBaselineRef.current = editStartedVersion;
        setCloudSyncUid(uid);
        setCloudSyncStatus(`Terhubung · ${cloudScores.length} partitur di Cloud Firestore`);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message =
          error instanceof Error ? error.message : 'Gagal memuat partitur dari Firebase.';
        setCloudSyncUid(null);
        setCloudSyncStatus(`Sinkronisasi gagal: ${message}`);
      });

    return () => {
      active = false;
    };
  }, [authInitialized, user?.uid, user?.emailVerified, isOnline]);

  // Auto-save LOKAL debounce 800 ms (IndexedDB + localStorage) — sepenuhnya luring tanpa kuota server
  useEffect(() => {
    if (readOnlyShare) {
      setSaveStatusText('Mode Baca-Saja');
      return;
    }
    if (skipNextAutoSaveRef.current) {
      skipNextAutoSaveRef.current = false;
      setSaveStatusText(isOnline ? 'Tersimpan Otomatis' : 'Tersimpan Lokal (Offline)');
      return;
    }

    setSaveStatusText('Menyimpan...');
    const timer = window.setTimeout(() => {
      void saveProjectLocally(score)
        .then((res) => {
          setGuestProjects(res.data);
          if (user?.emailVerified) markProjectDirty(score.id, user.uid);
          setSaveStatusText(isOnline ? 'Tersimpan Otomatis' : 'Tersimpan Lokal (Offline)');
        })
        .catch((error: unknown) => {
          const message =
            error instanceof Error ? error.message : 'Gagal menyimpan partitur di perangkat.';
          setSaveStatusText(`Gagal menyimpan lokal: ${message}`);
          rawDispatch({ type: 'SET_TOAST', toast: { type: 'error', message } });
        });
    }, 800);
    const cloudTimer =
      user?.emailVerified &&
      cloudSyncUid === user.uid &&
      isOnline &&
      localEditVersionRef.current !== cloudSyncEditBaselineRef.current
        ? window.setTimeout(() => {
            const fingerprint = `${score.id}:${score.diperbarui}:${score.bagian.length}:${score.judul}`;
            if (lastUploadedScoreFingerprintRef.current === fingerprint) {
              clearProjectDirty(score.id, user.uid);
              setSaveStatusText('Tersimpan di Firebase');
              return;
            }
            setSaveStatusText('Menyimpan ke Firebase...');
            void saveScoreToFirestore(user.uid, score)
              .then(() => {
                lastUploadedScoreFingerprintRef.current = fingerprint;
                clearProjectDirty(score.id, user.uid);
                setSaveStatusText('Tersimpan di Firebase');
              })
              .catch((error: unknown) => {
                const message =
                  error instanceof Error
                    ? error.message
                    : 'Gagal menyimpan partitur ke Firebase.';
                setSaveStatusText(`Gagal sinkron Firebase: ${message}`);
                setCloudSyncStatus(`Sinkronisasi gagal: ${message}`);
              });
          }, 3500)
        : undefined;

    return () => {
      window.clearTimeout(timer);
      if (cloudTimer !== undefined) window.clearTimeout(cloudTimer);
    };
  }, [score, isOnline, readOnlyShare, user, cloudSyncUid]);

  // Timeout sekuens 8->7 / 9->7
  useEffect(() => {
    if (!pendingSequence) return;
    const tid = window.setTimeout(() => {
      rawDispatch({ type: 'CANCEL_PENDING' });
    }, 800);
    return () => window.clearTimeout(tid);
  }, [pendingSequence]);

  // Playback Controls
  const stopPlayback = useCallback(() => {
    sharedAudioEngine.stop();
    setIsPlaying(false);
    setIsPaused(false);
    setPlayingAddress(null);
    setPeakDb(-60);
    setIsClipping(false);
  }, []);

  const startPlaybackWithOptions = useCallback(
    (opts: {
      startSectionIdx?: number;
      startGatraIdx?: number;
      onlySelection?: boolean;
      resume?: boolean;
    } = {}) => {
      if (opts.resume) {
        const pausedState = sharedAudioEngine.getPausedState();
        if (pausedState.isPaused) {
          const plan = buildPlaybackPlan(score, {
            tuning,
            implicitBentukKolotomik,
            iramaMultiplier: true,
            countInBeats: countIn ? 4 : 0,
            includeMetronome: metronome,
            dictionary: prefs.kamusPemutaran,
            customPacks,
          });
          setIsPlaying(true);
          setIsPaused(false);
          sharedAudioEngine.start(plan, {
            loop: loopMode !== 'none',
            tuning,
            resumeFromOffsetSec: pausedState.offsetSec,
            callbacks: {
              onActiveEvent: (addr) => setPlayingAddress(addr),
              onProgress: (_cur, _tot, pk, clip) => {
                setPeakDb(pk);
                setIsClipping(clip);
              },
              onEnded: () => {
                setIsPlaying(false);
                setIsPaused(false);
                setPlayingAddress(null);
              },
            },
          });
          return;
        }
      }

      const gonganLen = Math.max(1, score.bentukGendhing.gatraPerKenong || 4);
      const gonganStart = Math.floor(activeCell.gatraIdx / gonganLen) * gonganLen;

      const plan = buildPlaybackPlan(score, {
        tuning,
        startSectionIdx: opts.startSectionIdx,
        startGatraIdx: opts.startGatraIdx,
        onlySectionIdx: loopMode === 'section' ? activeCell.bagianIdx : undefined,
        onlyGonganAt:
          loopMode === 'gongan'
            ? {
                bagianIdx: activeCell.bagianIdx,
                instrumenIdx: activeCell.instrumenIdx,
                startGatraIdx: gonganStart,
                endGatraIdx: gonganStart + gonganLen - 1,
              }
            : undefined,
        onlySelectedCells:
          opts.onlySelection || loopMode === 'selection'
            ? getAllSelectedAddresses(state)
            : undefined,
        implicitBentukKolotomik,
        iramaMultiplier: true,
        countInBeats: countIn ? 4 : 0,
        includeMetronome: metronome,
        dictionary: prefs.kamusPemutaran,
        customPacks,
      });

      if (plan.events.length === 0) {
        rawDispatch({
          type: 'SET_TOAST',
          toast: { type: 'info', message: 'Tidak ada nada untuk diputar.' },
        });
        return;
      }

      setIsPlaying(true);
      setIsPaused(false);
      sharedAudioEngine.start(plan, {
        loop: loopMode !== 'none',
        tuning,
        callbacks: {
          onActiveEvent: (addr) => setPlayingAddress(addr),
          onProgress: (_cur, _tot, pk, clip) => {
            setPeakDb(pk);
            setIsClipping(clip);
          },
          onEnded: () => {
            setIsPlaying(false);
            setIsPaused(false);
            setPlayingAddress(null);
          },
        },
      });
    },
    [
      score,
      activeCell,
      loopMode,
      state,
      implicitBentukKolotomik,
      countIn,
      metronome,
      tuning,
      prefs.kamusPemutaran,
      customPacks,
    ]
  );

  const togglePlayPause = useCallback(() => {
    if (isPlaying) {
      sharedAudioEngine.pause();
      setIsPlaying(false);
      setIsPaused(true);
      return;
    }
    if (isPaused) {
      startPlaybackWithOptions({ resume: true });
      return;
    }
    startPlaybackWithOptions();
  }, [isPlaying, isPaused, startPlaybackWithOptions]);

  useEffect(() => {
    return () => {
      sharedAudioEngine.stop();
      midiDisconnectRef.current?.();
    };
  }, []);

  const previewInsertedNote = useCallback(
    (derajat: 1 | 2 | 3 | 4 | 5 | 6 | 7, oktaf: -2 | -1 | 0 | 1 | 2) => {
      try {
        const freq = getNoteFrequency(
          derajat,
          oktaf,
          score.laras,
          score.pathet,
          score.nadaDasar,
          tuning,
          { sistemNada: getEffectiveSistemNada(score, activeCell.bagianIdx) }
        );
        sharedAudioEngine.previewSingleNote(
          freq,
          pendingModifiers,
          activeInstrument,
          activeCatalogInstrumentId
        );
      } catch {
        // Abaikan jika laras tidak cocok
      }
    },
    [
      score,
      activeCell.bagianIdx,
      tuning,
      pendingModifiers,
      activeInstrument,
      activeCatalogInstrumentId,
    ]
  );

  const previewInsertedKendhang = useCallback(
    (kode: string) => {
      try {
        const isKendangTrack =
          activeInstrument.includes('kendhang') || activeInstrument === 'kendhangan';
        const previewInst = isKendangTrack ? activeInstrument : 'kendhangan';
        void sharedAudioEngine.previewSingleNote(
          110,
          [],
          previewInst,
          isKendangTrack ? activeCatalogInstrumentId : undefined,
          'normal',
          kode
        );
      } catch {
        // Abaikan jika audio belum siap
      }
    },
    [activeInstrument, activeCatalogInstrumentId]
  );

  const handleOpenFromComputer = useCallback(async () => {
    try {
      const opened = await openLocalScoreFile();
      if (!opened) return;
      stopPlayback();
      setReadOnlyShare(false);
      localFileHandleRef.current = opened.handle;
      setLocalFileName(opened.fileName);
      const res = await saveProjectLocally(opened.score);
      setGuestProjects(res.data);
      skipNextAutoSaveRef.current = true;
      rawDispatch({ type: 'LOAD_SCORE', score: opened.score });
      setCurrentPage('editor');
      rawDispatch({
        type: 'SET_TOAST',
        toast: {
          type: 'info',
          message: `File "${opened.fileName}" dibuka dan disalin ke IndexedDB lokal.`,
        },
      });
    } catch (err) {
      rawDispatch({
        type: 'SET_TOAST',
        toast: {
          type: 'error',
          message: err instanceof Error ? err.message : 'Gagal membuka file partitur lokal.',
        },
      });
    }
  }, [stopPlayback]);

  const handleSaveToComputer = useCallback(
    async (forcePromptNewFile = false) => {
      if (readOnlyShare) return;
      try {
        const result = await saveScoreToLocalFile(
          score,
          localFileHandleRef.current,
          forcePromptNewFile
        );
        if (result.cancelled) return;
        localFileHandleRef.current = result.handle;
        setLocalFileName(result.fileName);
        const res = await saveProjectLocally(score);
        setGuestProjects(res.data);
        setSaveStatusText('Tersimpan Lokal');
        rawDispatch({
          type: 'SET_TOAST',
          toast: {
            type: 'info',
            message:
              result.method === 'fs-handle'
                ? `Partitur disimpan langsung ke file "${result.fileName}".`
                : `File "${result.fileName}" diunduh ke folder Unduhan Anda.`,
          },
        });
      } catch (err) {
        rawDispatch({
          type: 'SET_TOAST',
          toast: {
            type: 'error',
            message: err instanceof Error ? err.message : 'Gagal menyimpan file ke komputer.',
          },
        });
      }
    },
    [readOnlyShare, score]
  );

  const handleSaveExplicit = useCallback(async () => {
    if (readOnlyShare) return;
    try {
      const localRes = await saveProjectLocally(score);
      setGuestProjects(localRes.data);

      let savedDiskFileName: string | null = null;
      if (localFileHandleRef.current) {
        const diskRes = await saveScoreToLocalFile(score, localFileHandleRef.current, false);
        if (!diskRes.cancelled) {
          localFileHandleRef.current = diskRes.handle;
          savedDiskFileName = diskRes.fileName;
          setLocalFileName(diskRes.fileName);
        }
      }

      setSaveStatusText(isOnline ? 'Tersimpan Otomatis' : 'Tersimpan Lokal (Offline)');
      rawDispatch({
        type: 'SET_TOAST',
        toast: {
          type: 'info',
          message: savedDiskFileName
            ? `Tersimpan lokal ke perangkat & file "${savedDiskFileName}".`
            : 'Partitur tersimpan aman di perangkat.',
        },
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gagal menyimpan partitur di perangkat.';
      setSaveStatusText(`Gagal menyimpan lokal: ${message}`);
      rawDispatch({ type: 'SET_TOAST', toast: { type: 'error', message } });
    }
  }, [readOnlyShare, score, isOnline]);

  // Handler Keyboard Global (Windows Ctrl & macOS Cmd + Editor)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.code === 'KeyO') {
        e.preventDefault();
        void handleOpenFromComputer();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.code === 'KeyN') {
        e.preventDefault();
        setShowQuickStart(true);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && e.code === 'KeyS') {
        if (currentPage === 'editor' && !readOnlyShare) {
          e.preventDefault();
          void handleSaveToComputer(true);
          return;
        }
      }

      if (currentPage !== 'editor') return;

      if ((e.ctrlKey || e.metaKey) && e.code === 'Slash') {
        e.preventDefault();
        setShowCommandSearch((v) => !v);
        return;
      }

      if (
        (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === 'KeyK') ||
        ((e.ctrlKey || e.metaKey) && e.altKey && !e.shiftKey && e.code === 'KeyK')
      ) {
        if (!readOnlyShare) {
          e.preventDefault();
          updateFloatingPadState({ isOpen: !floatingPadState.isOpen });
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.altKey && !e.shiftKey && e.code === 'KeyN') {
        e.preventDefault();
        setShowNavigator((v) => !v);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && e.code === 'KeyI') {
        e.preventDefault();
        setInspectorOpen((v) => !v);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && e.code === 'KeyE') {
        e.preventDefault();
        setShowEngravingModal(true);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && e.code === 'KeyH') {
        e.preventDefault();
        const nextVal = !prefs.tampilkanPenandaTersembunyi;
        const nextPrefs = { ...prefs, tampilkanPenandaTersembunyi: nextVal };
        setPrefs(nextPrefs);
        savePreferences(nextPrefs);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && e.code === 'KeyN') {
        if (!readOnlyShare) {
          e.preventDefault();
          dispatch({ type: 'RESPACE_RESET' });
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.code === 'Digit0') {
        e.preventDefault();
        setZoomPercent(100);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.code === 'KeyB') {
        if (!readOnlyShare) {
          e.preventDefault();
          if (e.shiftKey) {
            dispatch({ type: 'INSERT_GATRA_AFTER' });
          } else {
            const len =
              score.bagian[activeCell.bagianIdx]?.instrumen[activeCell.instrumenIdx]?.gatra.length ?? 1;
            dispatch({
              type: 'SET_ACTIVE_CELL',
              address: {
                bagianIdx: activeCell.bagianIdx,
                instrumenIdx: activeCell.instrumenIdx,
                gatraIdx: Math.max(0, len - 1),
                selIdx: 0,
                barisTangan: activeCell.barisTangan ?? 'kanan',
              },
            });
            dispatch({ type: 'INSERT_GATRA_AFTER' });
          }
        }
        return;
      }

      const anyModalOpen =
        showHeaderModal ||
        showHelpModal ||
        mixerModalTab !== null ||
        showFindReplace ||
        showCommandSearch ||
        showGotoGatra ||
        showClipboardImport ||
        showMotifModal ||
        showShortcutsModal ||
        showPrintPreview ||
        showMacroModal ||
        showQuickStart ||
        showEngravingModal ||
        showWorksheetModal ||
        biramaModalTarget !== null ||
        showCustomStudio ||
        showInstrumentModal ||
        insertTextKind !== null ||
        tourStep !== null ||
        larasSwitchConflicts !== null;

      if (anyModalOpen) {
        if (e.code === 'Escape') {
          setShowHeaderModal(false);
          setShowHelpModal(false);
          setMixerModalTab(null);
          setShowFindReplace(false);
          setShowCommandSearch(false);
          setShowGotoGatra(false);
          setShowClipboardImport(false);
          setShowMotifModal(false);
          setShowShortcutsModal(false);
          setShowPrintPreview(false);
          setShowMacroModal(false);
          setShowQuickStart(false);
          setShowEngravingModal(false);
          setShowWorksheetModal(false);
          setBiramaModalTarget(null);
          setShowCustomStudio(false);
          setInstrumentPickerState(null);
          setInsertTextKind(null);
          setTourStep(null);
          setLarasSwitchConflicts(null);
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      const isEditingInput = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable)
      );
      if (isEditingInput) {
        return;
      }

      // Tata letak keypad F7–F12 & Panorama Shift+P & tukar lapisan Shift+V
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.code === 'F7') {
          e.preventDefault();
          setKeypadLayout('nada');
          if (floatingPadState.isOpen) updateFloatingPadState({ tab: 'nada' });
          return;
        }
        if (e.code === 'F8' && activeInputMode !== 'angka') {
          e.preventDefault();
          setKeypadLayout('kolotomik');
          if (floatingPadState.isOpen) updateFloatingPadState({ tab: 'kolotomik' });
          return;
        }
        if (e.code === 'F9' && activeInputMode !== 'angka') {
          e.preventDefault();
          setKeypadLayout('kendhang');
          if (floatingPadState.isOpen) updateFloatingPadState({ tab: 'kendhang' });
          return;
        }
        if (e.code === 'F10') {
          e.preventDefault();
          setKeypadLayout('penanda');
          if (floatingPadState.isOpen) updateFloatingPadState({ tab: 'penanda' });
          return;
        }
        if (e.code === 'F11' && floatingPadState.isOpen && activeInputMode !== 'angka') {
          e.preventDefault();
          updateFloatingPadState({ tab: 'vokal' });
          return;
        }
        if (e.code === 'F12' && floatingPadState.isOpen) {
          e.preventDefault();
          updateFloatingPadState({ tab: 'transformasi' });
          return;
        }
        if (e.shiftKey && e.code === 'KeyP') {
          e.preventDefault();
          setViewMode((v) => (v === 'panorama' ? 'page' : 'panorama'));
          return;
        }
        if (e.shiftKey && e.code === 'KeyV' && activeInstrument !== 'kendhangan' && !readOnlyShare) {
          e.preventDefault();
          dispatch({ type: 'SWAP_LAYERS_1_2' });
          return;
        }
      }

      // Pintasan kustom F19
      const sc = prefs.pintasan;
      if (matchShortcutCombo(e, sc.save)) {
        e.preventDefault();
        void handleSaveExplicit();
        return;
      }
      if (matchShortcutCombo(e, sc.print)) {
        e.preventDefault();
        if (!hasValidationErrors) window.print();
        return;
      }
      if (matchShortcutCombo(e, sc.findReplace)) {
        e.preventDefault();
        setShowFindReplace(true);
        return;
      }
      if (matchShortcutCombo(e, sc.gotoGatra)) {
        e.preventDefault();
        setShowGotoGatra(true);
        return;
      }
      if (matchShortcutCombo(e, sc.focusMode)) {
        e.preventDefault();
        setFocusMode((v) => !v);
        return;
      }
      if (matchShortcutCombo(e, sc.playPause)) {
        e.preventDefault();
        togglePlayPause();
        return;
      }
      if (matchShortcutCombo(e, sc.stop) && isPlaying) {
        e.preventDefault();
        stopPlayback();
        return;
      }

      if (readOnlyShare) return;

      // Pintasan Simbol Notasi Kustom (.npack)
      const allCustomPacks = [...(score.embeddedCustomPacks ?? []), ...customPacks];
      for (const pack of allCustomPacks) {
        for (const glyph of pack.glyphs) {
          if (glyph.shortcutKey && matchShortcutCombo(e, glyph.shortcutKey)) {
            e.preventDefault();
            dispatch({
              type: 'INSERT_CUSTOM_GLYPH',
              packId: pack.id,
              glyphId: glyph.id,
              kode: glyph.kode,
              pack,
            });
            return;
          }
        }
      }

      if (
        !readOnlyShare &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !e.shiftKey &&
        e.code === 'KeyN'
      ) {
        e.preventDefault();
        handleToggleSibeliusMode();
        return;
      }

      const action = mapKeyEventToAction(
        {
          code: e.code,
          shiftKey: e.shiftKey,
          ctrlKey: e.ctrlKey,
          metaKey: e.metaKey,
          altKey: e.altKey,
        },
        {
          modeInput: activeInputMode,
          laras: score.laras,
          sistemNada: getEffectiveSistemNada(score, activeCell.bagianIdx),
          instrumentType: activeInstrument,
          pendingSequence,
          pendingModifiers,
          pendingPlesedan,
          waitingKempyungSecondNote: waitingKempyung,
          sibeliusMode: true,
          sibeliusDurationMode: !sibeliusNoteInput || sibeliusDurationMode,
        }
      );

      if (action.type === 'noop') return;
      e.preventDefault();

      switch (action.type) {
        case 'error':
          rawDispatch({ type: 'SET_TOAST', toast: { type: 'error', message: action.message } });
          break;
        case 'start_sequence':
          dispatch({ type: 'START_SEQUENCE', key: action.key });
          break;
        case 'cancel_sequence':
          if (
            !pendingSequence &&
            pendingModifiers.length === 0 &&
            pendingPlesedan === null &&
            !waitingKempyung &&
            sibeliusNoteInput
          ) {
            setSibeliusNoteInput(false);
          } else {
            dispatch({ type: 'CANCEL_PENDING' });
          }
          break;
        case 'push_modifier':
          if (
            prefs.modeInputDurasi === 'nadaSebelumDurasi' &&
            (action.mod === 'J' || action.mod === 'K' || action.mod === 'L')
          ) {
            dispatch({ type: 'TOGGLE_MODIFIER_ON_ACTIVE_OR_PENDING', mod: action.mod });
          } else {
            dispatch({ type: 'PUSH_MODIFIER', mod: action.mod });
          }
          break;
        case 'set_plesedan':
          dispatch({ type: 'SET_PLESEDAN', degree: action.degree });
          break;
        case 'start_kempyung':
          dispatch({ type: 'START_KEMPYUNG' });
          break;
        case 'toggle_kromatik':
          dispatch({ type: 'TOGGLE_KROMATIK', mode: action.kind });
          break;
        case 'toggle_titik':
          dispatch({ type: 'TOGGLE_TITIK' });
          break;
        case 'insert_note':
          if (
            lockedDuration !== 'none' &&
            !pendingModifiers.some((m) => m === 'J' || m === 'K' || m === 'L' || m === 'U2')
          ) {
            dispatch({ type: 'PUSH_MODIFIER', mod: lockedDuration });
          }
          previewInsertedNote(action.derajat, action.oktaf);
          dispatch({
            type: 'INSERT_NOTE',
            derajat: action.derajat,
            oktaf: action.oktaf,
            oktafAlt7: action.oktafAlt7,
          });
          break;
        case 'insert_sela':
          dispatch({ type: 'INSERT_SELA' });
          break;
        case 'insert_perpanjangan':
          dispatch({ type: 'INSERT_PERPANJANGAN' });
          break;
        case 'insert_penanda':
          dispatch({ type: 'INSERT_PENANDA', kode: action.kode });
          break;
        case 'insert_kendhang':
          previewInsertedKendhang(action.kode);
          dispatch({ type: 'INSERT_KENDHANG', kode: action.kode });
          break;
        case 'shift_active_octave':
          dispatch({ type: 'SHIFT_ACTIVE_OCTAVE', delta: action.delta });
          break;
        case 'repitch':
          dispatch({ type: 'RE_PITCH_ACTIVE', delta: action.delta });
          break;
        case 'toggle_active_underline':
          dispatch({ type: 'TOGGLE_ACTIVE_UNDERLINE', level: action.level });
          break;
        case 'navigate':
          dispatch({
            type: 'NAVIGATE',
            direction: action.direction,
            extendSelection: action.extendSelection,
          });
          break;
        case 'advance_cell':
          dispatch({ type: 'ADVANCE_CELL' });
          break;
        case 'new_line_gatra':
        case 'insert_gatra_after':
          dispatch({ type: 'INSERT_GATRA_AFTER' });
          break;
        case 'backspace':
          dispatch({ type: 'BACKSPACE' });
          break;
        case 'delete_selection':
          dispatch({ type: 'DELETE_SELECTION' });
          break;
        case 'undo':
          dispatch({ type: 'UNDO' });
          break;
        case 'redo':
          dispatch({ type: 'REDO' });
          break;
        case 'copy':
          dispatch({ type: 'COPY_SELECTION' });
          break;
        case 'cut':
          dispatch({ type: 'CUT_SELECTION' });
          break;
        case 'paste':
          dispatch({ type: 'PASTE_AT_ACTIVE', mode: pasteMode });
          break;
        case 'select_all':
          dispatch({ type: 'SELECT_ALL_TRACK' });
          break;
        case 'print':
          if (!hasValidationErrors) window.print();
          break;
        case 'save':
          void handleSaveExplicit();
          break;
        case 'open_help':
          setShowHelpModal(true);
          break;
        case 'set_sibelius_duration':
          handleSibeliusDuration(action.digit);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    currentPage,
    prefs.pintasan,
    prefs.modeInputDurasi,
    lockedDuration,
    hasValidationErrors,
    readOnlyShare,
    activeInputMode,
    score,
    customPacks,
    activeInstrument,
    pendingSequence,
    pendingModifiers,
    pendingPlesedan,
    waitingKempyung,
    sibeliusNoteInput,
    sibeliusDurationMode,
    pasteMode,
    isPlaying,
    floatingPadState.isOpen,
    showHeaderModal,
    showHelpModal,
    mixerModalTab,
    showFindReplace,
    showCommandSearch,
    showGotoGatra,
    showClipboardImport,
    showMotifModal,
    showShortcutsModal,
    showPrintPreview,
    showMacroModal,
    showQuickStart,
    showEngravingModal,
    showWorksheetModal,
    biramaModalTarget,
    showCustomStudio,
    showInstrumentModal,
    insertTextKind,
    tourStep,
    larasSwitchConflicts,
    prefs,
    activeCell,
    previewInsertedNote,
    handleOpenFromComputer,
    handleSaveToComputer,
    handleSaveExplicit,
    handleToggleSibeliusMode,
    handleSibeliusDuration,
    updateFloatingPadState,
    togglePlayPause,
    stopPlayback,
    dispatch,
  ]);

  // Handlers
  const handleRequestLarasChange = (nextLaras: Laras) => {
    if (nextLaras === score.laras) return;
    if (nextLaras === 'slendro') {
      const conflicts = findDisallowedSlendroNotes(score);
      if (conflicts.length > 0) {
        setLarasSwitchConflicts(conflicts);
        return;
      }
    }
    dispatch({
      type: 'UPDATE_SCORE_DIRECT',
      label: `Ubah laras ke ${nextLaras}`,
      updater: (s) => ({
        ...s,
        laras: nextLaras,
        pathet:
          nextLaras === 'slendro'
            ? (['nem', 'sanga', 'manyura'].includes(s.pathet) ? s.pathet : 'nem')
            : (['lima', 'nem', 'barang', 'bem'].includes(s.pathet) ? s.pathet : 'nem'),
      }),
    });
  };

  const handleUpdatePrefs = (patch: Partial<EditorPreferences>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    savePreferences(next);
  };

  const handleUpdateShortcuts = (nextMap: EditorShortcutMap) => {
    const nextPrefs = { ...prefs, pintasan: nextMap };
    setPrefs(nextPrefs);
    savePreferences(nextPrefs);
  };

  const handleImportJsonFile = async (file: File) => {
    try {
      const text = await file.text();
      const res = importScoreFromJsonString(text);
      if (!res.ok) {
        rawDispatch({ type: 'SET_TOAST', toast: { type: 'error', message: res.error } });
        return;
      }
      stopPlayback();
      setReadOnlyShare(false);
      rawDispatch({ type: 'LOAD_SCORE', score: res.score });
      setCurrentPage('editor');
      rawDispatch({
        type: 'SET_TOAST',
        toast: { type: 'info', message: `Partitur "${res.score.judul}" dimuat.` },
      });
    } catch {
      rawDispatch({
        type: 'SET_TOAST',
        toast: { type: 'error', message: 'Gagal membaca berkas JSON.' },
      });
    }
  };

  const handleImportMidiFile = async (file: File) => {
    try {
      const buffer = await file.arrayBuffer();
      const { gatra, noteCount } = parseMidiBufferToGatras(buffer, score.laras);
      const baseName = file.name.replace(/\.(mid|midi)$/i, '');
      const importedScore = createBlankScore({
        judul: baseName || 'Impor MIDI',
        notasi: 'kepatihan',
        laras: score.laras,
        pathet: score.pathet,
        kertas: score.kertas,
      });
      importedScore.bagian[0].instrumen[0].gatra = gatra;
      stopPlayback();
      setReadOnlyShare(false);
      rawDispatch({ type: 'LOAD_SCORE', score: importedScore });
      setCurrentPage('editor');
      rawDispatch({
        type: 'SET_TOAST',
        toast: {
          type: 'info',
          message: `Impor MIDI berhasil (${noteCount} not ke ${gatra.length} gatra).`,
        },
      });
    } catch (err) {
      rawDispatch({
        type: 'SET_TOAST',
        toast: {
          type: 'error',
          message: err instanceof Error ? err.message : 'Gagal mengimpor file MIDI.',
        },
      });
    }
  };

  const handleToggleWebMidi = async () => {
    if (midiConnected) {
      midiDisconnectRef.current?.();
      midiDisconnectRef.current = null;
      setMidiConnected(false);
      rawDispatch({
        type: 'SET_TOAST',
        toast: { type: 'info', message: 'Input MIDI diputus.' },
      });
      return;
    }
    try {
      const conn = await connectWebMidiInput(score.laras, (deg, oct) => {
        previewInsertedNote(deg, oct);
        dispatch({ type: 'INSERT_NOTE', derajat: deg, oktaf: oct });
      });
      midiDisconnectRef.current = conn.disconnect;
      setMidiConnected(true);
      rawDispatch({
        type: 'SET_TOAST',
        toast: {
          type: 'info',
          message: `Web MIDI terhubung (${conn.deviceCount} perangkat terdeteksi).`,
        },
      });
    } catch (err) {
      rawDispatch({
        type: 'SET_TOAST',
        toast: {
          type: 'warning',
          message: err instanceof Error ? err.message : 'Web MIDI tidak tersedia.',
        },
      });
    }
  };

  const handleExportWav = async (sampleRate: 44100 | 48000) => {
    rawDispatch({
      type: 'SET_TOAST',
      toast: { type: 'info', message: `Merender audio WAV ${sampleRate / 1000} kHz...` },
    });
    try {
      const res = await downloadScoreWav(score, tuning, {
        sampleRate,
        mixer,
        implicitBentukKolotomik,
        dictionary: prefs.kamusPemutaran,
        customPacks,
      });
      rawDispatch({
        type: 'SET_TOAST',
        toast: {
          type: 'info',
          message: `Ekspor WAV selesai (${res.durationSec.toFixed(1)} dtk, puncak ${res.peakDb.toFixed(1)} dBFS).`,
        },
      });
    } catch (err) {
      rawDispatch({
        type: 'SET_TOAST',
        toast: {
          type: 'error',
          message: err instanceof Error ? err.message : 'Gagal mengekspor audio WAV.',
        },
      });
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (user?.emailVerified) {
      if (!isOnline || cloudSyncUid !== user.uid) {
        rawDispatch({
          type: 'SET_TOAST',
          toast: {
            type: 'error',
            message: 'Hubungkan Firebase sebelum menghapus partitur dari akun.',
          },
        });
        return;
      }
      try {
        await deleteScoreFromFirestore(user.uid, id);
      } catch (error) {
        rawDispatch({
          type: 'SET_TOAST',
          toast: {
            type: 'error',
            message:
              error instanceof Error ? error.message : 'Gagal menghapus partitur dari Firebase.',
          },
        });
        return;
      }
    }

    const remaining = deleteSavedProject(id);
    setGuestProjects(remaining);
    if (user?.emailVerified) clearProjectDirty(id, user.uid);

    rawDispatch({
      type: 'SET_TOAST',
      toast: {
        type: 'info',
        message: user?.emailVerified
          ? 'Partitur dihapus dari Firebase dan perangkat.'
          : 'Partitur dihapus dari penyimpanan perangkat.',
      },
    });
  };

  const handleSaveCurrentGatraAsMotif = (nama: string) => {
    const gtr = score.bagian[activeCell.bagianIdx]?.instrumen[activeCell.instrumenIdx]?.gatra[
      activeCell.gatraIdx
    ];
    if (!gtr) return;
    const item: MotifItem = {
      id: genId('motif'),
      nama,
      laras: score.laras,
      gatra: JSON.parse(JSON.stringify(gtr)),
      dibuatPada: new Date().toISOString(),
    };
    const next = [item, ...motifs];
    setMotifs(next);
    saveMotifs(next);
  };

  const handleDeleteMotif = (id: string) => {
    const next = motifs.filter((m) => m.id !== id);
    setMotifs(next);
    saveMotifs(next);
  };

  const handleToggleMacroRecord = () => {
    if (macroRecording) {
      const steps = [...macroStepsRef.current];
      setMacroRecording(false);
      macroStepsRef.current = [];
      if (steps.length > 0) {
        const nextMacro: SavedMacro = {
          id: genId('macro'),
          nama: `Makro #${macros.length + 1}`,
          steps,
          dibuatPada: new Date().toISOString(),
        };
        const updated = [nextMacro, ...macros];
        setMacros(updated);
        try {
          window.localStorage.setItem(MACROS_STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // Abaikan
        }
        rawDispatch({
          type: 'SET_TOAST',
          toast: { type: 'info', message: `Makro disimpan (${steps.length} langkah).` },
        });
      }
    } else {
      macroStepsRef.current = [];
      setMacroRecording(true);
      rawDispatch({
        type: 'SET_TOAST',
        toast: { type: 'info', message: 'Merekam makro ketukan... klik hentikan jika selesai.' },
      });
    }
  };

  const slug = (score.judul || 'partitur').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'partitur';
  const selectionCount = useMemo(() => getAllSelectedAddresses(state).length, [state]);
  const printPageCssRule = useMemo(
    () => getPrintPageCssRule({ kertas: score.kertas, orientasi: score.orientasi, marginMm: score.marginMm }),
    [score.kertas, score.orientasi, score.marginMm]
  );

  const handleChangeZoomManual = useCallback((pct: number) => {
    userAdjustedZoomRef.current = true;
    setZoomPercent(Math.max(35, Math.min(200, pct)));
  }, []);

  const handleFitWidth = useCallback(() => {
    userAdjustedZoomRef.current = true;
    const paperPx = getPaperPixels(score.kertas, score.orientasi, 96);
    const pad = viewportSize.width < 640 ? 16 : 48;
    setZoomPercent(calcFitWidthZoom(viewportSize.width, paperPx.widthPx, pad));
  }, [score.kertas, score.orientasi, viewportSize.width]);

  const handleFitPage = useCallback(() => {
    userAdjustedZoomRef.current = true;
    const paperPx = getPaperPixels(score.kertas, score.orientasi, 96);
    const pad = viewportSize.width < 640 ? 16 : 48;
    setZoomPercent(
      calcFitPageZoom(viewportSize.width, viewportSize.height, paperPx.widthPx, paperPx.heightPx, pad)
    );
  }, [score.kertas, score.orientasi, viewportSize.width, viewportSize.height]);

  useEffect(() => {
    if (currentPage !== 'editor' || viewportSize.width <= 0 || userAdjustedZoomRef.current) return;
    if (viewportSize.width < 900) {
      const paperPx = getPaperPixels(score.kertas, score.orientasi, 96);
      const pad = viewportSize.width < 640 ? 16 : 32;
      setZoomPercent(calcFitWidthZoom(viewportSize.width, paperPx.widthPx, pad));
    } else {
      setZoomPercent(prefs.zoomDefault || 100);
    }
  }, [currentPage, viewportSize.width, score.kertas, score.orientasi, prefs.zoomDefault]);

  const handleSaveSnapshot = useCallback(
    (nama: string) => {
      const snap: ScoreVersionSnapshot = {
        id: genId('snap'),
        scoreId: score.id,
        nama,
        dibuatPada: new Date().toISOString(),
        score: JSON.parse(JSON.stringify(score)) as Score,
      };
      setSnapshots(saveScoreSnapshot(snap));
      rawDispatch({
        type: 'SET_TOAST',
        toast: { type: 'info', message: `Snapshot versi "${nama}" disimpan.` },
      });
    },
    [score]
  );

  const handleRestoreSnapshot = useCallback((snap: ScoreVersionSnapshot) => {
    stopPlayback();
    rawDispatch({
      type: 'LOAD_SCORE',
      score: JSON.parse(JSON.stringify(snap.score)) as Score,
    });
    rawDispatch({
      type: 'SET_TOAST',
      toast: { type: 'info', message: `Dipulihkan ke snapshot "${snap.nama}".` },
    });
  }, [stopPlayback]);

  const handleDeleteSnapshot = useCallback(
    (snapId: string) => {
      setSnapshots(deleteScoreSnapshot(snapId, score.id));
    },
    [score.id]
  );

  const commandPaletteItems = useMemo<CommandItem[]>(
    () => [
      {
        id: 'cmd-save',
        label: 'Simpan Partitur',
        kategori: 'Berkas & Sinkronisasi',
        shortcut: prefs.pintasan.save,
        run: () => void handleSaveExplicit(),
      },
      {
        id: 'cmd-print',
        label: 'Pratinjau Cetak / PDF',
        kategori: 'Ekspor & Cetak',
        shortcut: prefs.pintasan.print,
        run: () => setShowPrintPreview(true),
      },
      {
        id: 'cmd-wav',
        label: 'Ekspor Audio WAV (48 kHz)',
        kategori: 'Ekspor & Cetak',
        run: () => void handleExportWav(48000),
      },
      {
        id: 'cmd-txt',
        label: 'Ekspor Teks Kridhamardawa (.txt)',
        kategori: 'Ekspor & Cetak',
        run: () => downloadTextFile(generateKridhamardawaTxt(score), `${slug}-kridhamardawa.txt`),
      },
      {
        id: 'cmd-musicxml',
        label: 'Ekspor Notasi MusicXML (.musicxml)',
        kategori: 'Ekspor & Cetak',
        run: () => {
          downloadScoreMusicXml(score, tuning);
          rawDispatch({
            type: 'SET_TOAST',
            toast: { type: 'info', message: 'Berkas MusicXML (.musicxml) berhasil diunduh.' },
          });
        },
      },
      {
        id: 'cmd-play',
        label: isPlaying ? 'Jeda Pemutaran' : 'Putar / Jeda Partitur',
        kategori: 'Pemutaran',
        shortcut: prefs.pintasan.playPause,
        run: () => togglePlayPause(),
      },
      {
        id: 'cmd-mixer',
        label: 'Buka Mixer Audio 8-Kanal',
        kategori: 'Pemutaran',
        shortcut: 'F13',
        run: () => setMixerModalTab('mixer'),
      },
      {
        id: 'cmd-perangkat',
        label: 'Buka Perangkat & Embat Cent',
        kategori: 'Pemutaran',
        shortcut: 'F14',
        run: () => setMixerModalTab('perangkat'),
      },
      {
        id: 'cmd-kamus',
        label: 'Buka Kamus Pemutaran (Andhĕgan & Irama)',
        kategori: 'Pemutaran',
        run: () => setMixerModalTab('kamus'),
      },
      {
        id: 'cmd-view-page',
        label: 'Tampilan Halaman Cetak',
        kategori: 'Tampilan',
        run: () => setViewMode('page'),
      },
      {
        id: 'cmd-view-cont',
        label: 'Tampilan Kontinu Vertikal',
        kategori: 'Tampilan',
        run: () => setViewMode('continuous'),
      },
      {
        id: 'cmd-view-pan',
        label: 'Tampilan Panorama Mendatar',
        kategori: 'Tampilan',
        run: () => setViewMode('panorama'),
      },
      {
        id: 'cmd-view-parts',
        label: 'Tampilan Ekstrak Per Instrumen',
        kategori: 'Tampilan',
        run: () => setViewMode('parts'),
      },
      {
        id: 'cmd-hide-empty',
        label: hideEmptyTracks ? 'Tampilkan Semua Baris Instrumen' : 'Sembunyikan Baris Kosong',
        kategori: 'Tampilan',
        run: () => setHideEmptyTracks((v) => !v),
      },
      {
        id: 'cmd-open-file',
        label: 'Buka File Partitur dari Komputer (.json)',
        kategori: 'Berkas & Sinkronisasi',
        shortcut: 'Ctrl+O',
        run: () => void handleOpenFromComputer(),
      },
      {
        id: 'cmd-save-file',
        label: 'Simpan Langsung ke File Komputer (.json)',
        kategori: 'Berkas & Sinkronisasi',
        shortcut: 'Ctrl+Shift+S',
        run: () => void handleSaveToComputer(true),
      },
      {
        id: 'cmd-download-center',
        label: 'Pusat Unduhan Aplikasi & Cadangan Lengkap (.html / .json)',
        kategori: 'Berkas & Sinkronisasi',
        run: () => setShowDownloadCenter(true),
      },
      {
        id: 'cmd-vkey',
        label: showVirtualKeyboard ? 'Tutup Papan Nada Floating' : 'Buka Papan Nada Floating',
        kategori: 'Input Notasi',
        shortcut: 'Alt+K',
        run: () => updateFloatingPadState({ isOpen: !floatingPadState.isOpen }),
      },
      {
        id: 'cmd-swap-l12',
        label: 'Tukar Lapisan 1 ↔ Lapisan 2',
        kategori: 'Input Notasi',
        shortcut: 'Shift+V',
        run: () => dispatch({ type: 'SWAP_LAYERS_1_2' }),
      },
      {
        id: 'cmd-retro',
        label: 'Transformasi: Balik Urutan (Retrograde)',
        kategori: 'Transformasi Notasi',
        run: () => dispatch({ type: 'TRANSFORM_SELECTION', kind: 'retrograde' }),
      },
      {
        id: 'cmd-invert',
        label: 'Transformasi: Inversi Kontur Melodi',
        kategori: 'Transformasi Notasi',
        run: () => dispatch({ type: 'TRANSFORM_SELECTION', kind: 'invert' }),
      },
      {
        id: 'cmd-autofill',
        label: 'Isi Otomatis Kolotomik Sesuai Bĕntùk',
        kategori: 'Kolotomik',
        run: () => dispatch({ type: 'AUTOFILL_KOLOTOMIK' }),
      },
      {
        id: 'cmd-find',
        label: 'Cari Pola Nada & Ganti Simbol',
        kategori: 'Navigasi & Alat',
        shortcut: prefs.pintasan.findReplace,
        run: () => setShowFindReplace(true),
      },
      {
        id: 'cmd-goto',
        label: 'Pergi ke Gatra Tertentu',
        kategori: 'Navigasi & Alat',
        shortcut: prefs.pintasan.gotoGatra,
        run: () => setShowGotoGatra(true),
      },
      {
        id: 'cmd-snap',
        label: 'Simpan Snapshot Versi Sekarang (Tinjau)',
        kategori: 'Tinjauan & Versi',
        run: () => {
          setInspectorTab('tinjau');
          setInspectorOpen(true);
          handleSaveSnapshot(`Revisi ${new Date().toLocaleTimeString('id-ID')}`);
        },
      },
      {
        id: 'cmd-quickstart',
        label: 'Mulai Cepat / Partitur Baru (Quick Start)',
        kategori: 'Berkas & Sinkronisasi',
        shortcut: 'Ctrl+N',
        run: () => setShowQuickStart(true),
      },
      {
        id: 'cmd-navigator',
        label: showNavigator ? 'Tutup Peta Navigator' : 'Buka Peta Navigator Mengambang',
        kategori: 'Navigasi & Alat',
        shortcut: 'Ctrl+Alt+N',
        run: () => setShowNavigator((v) => !v),
      },
      {
        id: 'cmd-engraving',
        label: 'Aturan Ukiran (Engraving Rules) & House Style',
        kategori: 'Tata Letak & Cetak',
        shortcut: 'Ctrl+Shift+E',
        run: () => setShowEngravingModal(true),
      },
      {
        id: 'cmd-worksheet',
        label: 'Buat Lembar Latihan Karawitan (Worksheet)',
        kategori: 'Navigasi & Alat',
        run: () => setShowWorksheetModal(true),
      },
      {
        id: 'cmd-birama-manual',
        label: 'Atur Birama Manual & Polimetrik',
        kategori: 'Tata Letak & Cetak',
        run: () => setBiramaModalTarget({ scope: 'score' }),
      },
      {
        id: 'cmd-custom-studio',
        label: 'Buka Studio Notasi Kustom (.npack)',
        kategori: 'Input Notasi',
        run: () => setShowCustomStudio(true),
      },
      {
        id: 'cmd-instrument-catalog',
        label: 'Buka Panel Instrumen (Ganti / Tambah Instrumen)',
        kategori: 'Input Notasi',
        run: () =>
          setInstrumentPickerState({
            isOpen: true,
            mode: 'replace',
            bagianIdx: activeCell.bagianIdx,
            instrumenIdx: activeCell.instrumenIdx,
          }),
      },
      {
        id: 'cmd-settings',
        label: 'Buka Pengaturan Studio',
        kategori: 'Navigasi & Alat',
        run: () => setCurrentPage('settings'),
      },
    ],
    [
      prefs.pintasan,
      score,
      tuning,
      slug,
      isPlaying,
      hideEmptyTracks,
      showVirtualKeyboard,
      showNavigator,
      floatingPadState.isOpen,
      handleOpenFromComputer,
      handleSaveToComputer,
      handleSaveExplicit,
      updateFloatingPadState,
      togglePlayPause,
      dispatch,
      handleSaveSnapshot,
    ]
  );

  if (!authInitialized) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-3 bg-[#e6ebf4] dark:bg-[#050a14] text-[#0f172a] dark:text-[#f1f5fb] px-4">
        <img
          src={`${import.meta.env.BASE_URL}images/laras-etam-logo.png`}
          alt="Laras Etam"
          className="h-16 w-auto object-contain animate-pulse drop-shadow-[0_4px_10px_rgba(5,10,20,0.25)]"
        />
        <p className="text-xs font-medium text-[#475569] dark:text-[#9eb0ce]">
          Memuat sesi studio Laras Etam...
        </p>
      </div>
    );
  }

  if (!isSessionAuthorized && !user) {
    if (unauthView === 'about' || unauthView === 'fonttest') {
      return (
        <div className="min-h-[100dvh] flex flex-col bg-[#e6ebf4] dark:bg-[#050a14] text-[#0f172a] dark:text-[#f1f5fb] pt-safe pb-safe px-safe">
          <header className="h-14 px-4 sm:px-6 border-b border-[#cbd5e6] dark:border-[#1f355e] batik-header-strip backdrop-blur flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5">
              <img
                src={`${import.meta.env.BASE_URL}images/laras-etam-logo.png`}
                alt="Laras Etam"
                className="h-8 w-auto object-contain drop-shadow-[0_1px_4px_rgba(5,10,20,0.25)]"
              />
              <span className="font-display font-bold text-base text-[#8f6505] dark:text-[#f3d06b]">
                Laras Etam — Tentang &amp; Kredit
              </span>
            </div>
            <button
              type="button"
              onClick={() => setUnauthView('login')}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#d4af37] to-[#b58d22] text-[#050a14] text-xs font-bold"
            >
              Kembali ke Masuk
            </button>
          </header>
          <Suspense fallback={<div className="flex-1 flex items-center justify-center p-8 text-xs text-[#475569] dark:text-[#9eb0ce]">Memuat halaman...</div>}>
            {unauthView === 'about' ? (
              <AboutPrivacyView onOpenFontTest={() => setUnauthView('fonttest')} />
            ) : (
              <FontTestView
                nativeFontLoaded={installedFonts.length > 0 || systemFontDetected}
                useNativeFont={useNativeFont}
                enableSs01={prefs.aktifkanSs01}
                onToggleSs01={(val) => handleUpdatePrefs({ aktifkanSs01: val })}
                onBack={() => setUnauthView('about')}
              />
            )}
          </Suspense>
          <footer className="border-t border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224] px-4 py-2.5 text-[11px] text-[#475569] dark:text-[#9eb0ce] text-center shrink-0">
            {KRIDHAMARDAWA_CREDIT} · Dikembangkan oleh PrangArt Lab + Tajau Cultural Archives
          </footer>
        </div>
      );
    }

    return (
      <Suspense fallback={<div className="min-h-[100dvh] flex items-center justify-center bg-[#e6ebf4] dark:bg-[#050a14] text-xs text-[#475569] dark:text-[#9eb0ce]">Menyiapkan ruang masuk...</div>}>
        <AuthGateView
          darkMode={prefs.tema === 'dark'}
          onToggleDarkMode={() =>
            handleUpdatePrefs({ tema: prefs.tema === 'dark' ? 'light' : 'dark' })
          }
          onAuthenticated={async ({ user: nextUser, session }) => {
            if (nextUser) setUser(nextUser);
            if (session) setCachedSession(session);
            setCurrentPage('home');
          }}
          onOpenAbout={() => setUnauthView('about')}
        />
      </Suspense>
    );
  }

  const paletteSharedProps: Omit<
    React.ComponentProps<typeof PaletteSidebar>,
    'collapsed' | 'onToggleCollapse' | 'isDrawer'
  > = {
    laras: score.laras,
    sistemNada: getEffectiveSistemNada(score, activeCell.bagianIdx),
    pathet: score.pathet,
    irama: score.irama,
    modeInput: activeInputMode,
    useNativeFont,
    isBlendScore: isBlendNotation(score.notasi),
    activeLayer,
    keypadLayout,
    onChangeKeypadLayout: setKeypadLayout,
    modeInputDurasi: prefs.modeInputDurasi,
    onChangeModeInputDurasi: (mode) => handleUpdatePrefs({ modeInputDurasi: mode }),
    lockedDuration: lockedDuration === 'U2' ? 'none' : lockedDuration,
    onChangeLockedDuration: setLockedDuration,
    pendingSequence,
    pendingModifiers,
    pendingPlesedan,
    favoriteSymbols,
    customPacks,
    onToggleFavoriteSymbol: (symId) => {
      const next = favoriteSymbols.includes(symId)
        ? favoriteSymbols.filter((x) => x !== symId)
        : [...favoriteSymbols, symId];
      setFavoriteSymbols(next);
      saveSymbolFavorites(next);
    },
    onChangeLayer: (ly) => dispatch({ type: 'SET_ACTIVE_LAYER', layer: ly }),
    onInsertNote: (deg, oct, alt7) => {
      if (
        lockedDuration !== 'none' &&
        !pendingModifiers.some((m) => m === 'J' || m === 'K' || m === 'L' || m === 'U2')
      ) {
        dispatch({ type: 'PUSH_MODIFIER', mod: lockedDuration });
      }
      previewInsertedNote(deg, oct);
      dispatch({
        type: 'INSERT_NOTE',
        derajat: deg,
        oktaf: oct,
        oktafAlt7: alt7,
      });
    },
    onInsertSela: () => dispatch({ type: 'INSERT_SELA' }),
    onInsertPerpanjangan: () => dispatch({ type: 'INSERT_PERPANJANGAN' }),
    onToggleModifier: (mod) => {
      if (
        prefs.modeInputDurasi === 'durasiSebelumNada' &&
        (mod === 'J' || mod === 'K' || mod === 'L')
      ) {
        dispatch({ type: 'PUSH_MODIFIER', mod });
      } else {
        dispatch({ type: 'TOGGLE_MODIFIER_ON_ACTIVE_OR_PENDING', mod });
      }
    },
    onToggleKromatik: (kind) => dispatch({ type: 'TOGGLE_KROMATIK', mode: kind }),
    onToggleTitik: () => dispatch({ type: 'TOGGLE_TITIK' }),
    onInsertCustomGlyph: (pack, glyphId, kode) =>
      dispatch({
        type: 'INSERT_CUSTOM_GLYPH',
        packId: pack.id,
        glyphId,
        kode,
        pack,
      }),
    onOpenCustomStudio: () => {
      setMobileDrawer('none');
      setShowCustomStudio(true);
    },
    onOpenInstrumentSelector: () => {
      setMobileDrawer('none');
      setInstrumentPickerState({
        isOpen: true,
        mode: 'add',
        bagianIdx: activeCell.bagianIdx,
        instrumenIdx: activeCell.instrumenIdx,
      });
    },
    onSetPlesedan: (deg) => dispatch({ type: 'SET_PLESEDAN', degree: deg }),
    onStartKempyung: () => dispatch({ type: 'START_KEMPYUNG' }),
    onInsertPenanda: (kode) => dispatch({ type: 'INSERT_PENANDA', kode }),
    onInsertKendhang: (kode) => {
      previewInsertedKendhang(kode);
      dispatch({ type: 'INSERT_KENDHANG', kode });
    },
    onChangeLaras: handleRequestLarasChange,
    onChangeSistemNada: (next: SistemNada) => {
      dispatch({
        type: 'UPDATE_SCORE_DIRECT',
        label: `Ubah sistem nada ke ${next}`,
        updater: (s) => ({ ...s, sistemNada: next }),
      });
      if (next === 'slendro' || next === 'pelog') {
        handleRequestLarasChange(next);
      }
    },
    onChangePathet: (next: Pathet) =>
      dispatch({
        type: 'UPDATE_SCORE_DIRECT',
        label: `Ubah pathet ke ${next}`,
        updater: (s) => ({ ...s, pathet: next }),
      }),
    onChangeIrama: (next: Irama) =>
      dispatch({
        type: 'UPDATE_SCORE_DIRECT',
        label: `Ubah irama ke ${next || 'kosong'}`,
        updater: (s) => ({ ...s, irama: next }),
      }),
    onAddInstrument: (jenis) =>
      dispatch({
        type: 'ADD_INSTRUMENT',
        bagianIdx: activeCell.bagianIdx,
        jenis,
      }),
    onAddSection: (notasi) => handleAddSection(notasi),
    hidePathet: score.notasi === 'angka',
    sibeliusNoteInput,
    onToggleSibeliusNoteInput: () => setSibeliusNoteInput((v) => !v),
    sibeliusDurationMode,
    onToggleSibeliusDurationMode: () => setSibeliusDurationMode((v) => !v),
    onSetSibeliusDuration: (digit) => dispatch({ type: 'SET_SIBELIUS_DURATION', digit }),
    onApplyNoteDynamic: (dinamik) =>
      dispatch({ type: 'UPDATE_SELECTED_NOTE_PROPS', patch: { dinamik } }),
    onApplyNoteExpression: (ekspresi) =>
      dispatch({ type: 'UPDATE_SELECTED_NOTE_PROPS', patch: { ekspresi } }),
    activeGatraTempo:
      score.bagian[activeCell.bagianIdx]?.instrumen[activeCell.instrumenIdx]?.gatra[
        activeCell.gatraIdx
      ]?.tempoOverride,
    currentScoreTempo: score.tempo,
    onSetActiveGatraTempo: (tempoOverride) =>
      dispatch({
        type: 'SET_GATRA_OVERRIDES',
        bagianIdx: activeCell.bagianIdx,
        instrumenIdx: activeCell.instrumenIdx,
        gatraIdx: activeCell.gatraIdx,
        tempoOverride,
      }),
  };

  const inspectorSharedProps: Omit<
    React.ComponentProps<typeof InspectorSidebar>,
    'isOpen' | 'onClose' | 'isDrawer'
  > = {
    score,
    activeCell,
    activeLayer,
    selectionCount,
    selectionFilter: state.selectionFilter,
    past: state.past,
    future: state.future,
    issues: validationIssues,
    snapshots,
    customPacks,
    initialTab: inspectorTab,
    onUpdateScore: (patch, label) =>
      dispatch({
        type: 'UPDATE_SCORE_DIRECT',
        label: label ?? 'Ubah properti partitur',
        updater: (s) => ({ ...s, ...patch }),
      }),
    onRequestChangeLaras: handleRequestLarasChange,
    onUpdateSelectedNoteProps: (patch) =>
      dispatch({ type: 'UPDATE_SELECTED_NOTE_PROPS', patch }),
    onUpdateCellAkor: (addr, akor) =>
      dispatch({ type: 'SET_CELL_AKOR', address: addr, akor }),
    onOpenBiramaModal: (scope, bagianIdx) => {
      setMobileDrawer('none');
      setBiramaModalTarget({ scope, bagianIdx });
    },
    onNudgeSelection: (dx, dy) => dispatch({ type: 'NUDGE_SELECTION', dx, dy }),
    onTransformSelection: (kind) => dispatch({ type: 'TRANSFORM_SELECTION', kind }),
    onSwapLayers12: () => dispatch({ type: 'SWAP_LAYERS_1_2' }),
    onRespaceReset: () => dispatch({ type: 'RESPACE_RESET' }),
    onSetGatraComment: (bagianIdx, instrumenIdx, gatraIdx, komentar) =>
      dispatch({
        type: 'SET_GATRA_KOMENTAR',
        bagianIdx,
        instrumenIdx,
        gatraIdx,
        komentar,
      }),
    onSaveSnapshot: handleSaveSnapshot,
    onRestoreSnapshot: handleRestoreSnapshot,
    onDeleteSnapshot: handleDeleteSnapshot,
    onSetSelectionFilter: (patch) =>
      dispatch({ type: 'SET_SELECTION_FILTER', patch }),
    onSelectSimilar: (mode) => dispatch({ type: 'SELECT_SIMILAR', mode }),
    onSelectAddress: (addr) => dispatch({ type: 'SET_ACTIVE_CELL', address: addr }),
    onJumpToHistory: (historyIndex) =>
      dispatch({ type: 'JUMP_TO_HISTORY', historyIndex }),
    onReorderInstrument: (bagianIdx, instrumenIdx, delta) =>
      dispatch({
        type: 'REORDER_INSTRUMENT',
        bagianIdx,
        instrumenIdx,
        delta,
      }),
    onChangeInstrumentType: (bagianIdx, instrumenIdx, nextType, catalogInstrumentId) =>
      dispatch({
        type: 'CHANGE_INSTRUMENT_TYPE',
        bagianIdx,
        instrumenIdx,
        nextType,
        catalogInstrumentId,
      }),
    onOpenInstrumentPickerForTrack: (bagianIdx, instrumenIdx) => {
      setMobileDrawer('none');
      setInstrumentPickerState({
        isOpen: true,
        mode: 'replace',
        bagianIdx,
        instrumenIdx,
      });
    },
    onSetInstrumentNotation: (bagianIdx, instrumenIdx, mode) =>
      dispatch({
        type: 'UPDATE_SCORE_DIRECT',
        label: 'Ubah notasi instrumen',
        updater: (s) => ({
          ...s,
          bagian: s.bagian.map((b, bi) =>
            bi === bagianIdx
              ? {
                  ...b,
                  instrumen: b.instrumen.map((ins, ii) =>
                    ii === instrumenIdx ? { ...ins, notasiTampil: mode } : ins
                  ),
                }
              : b
          ),
        }),
      }),
    onUpdateInstrumentMidiConfig: (bagianIdx, instrumenIdx, patch) =>
      dispatch({
        type: 'UPDATE_SCORE_DIRECT',
        label: 'Ubah konfigurasi MIDI instrumen',
        updater: (s) => ({
          ...s,
          bagian: s.bagian.map((b, bi) =>
            bi === bagianIdx
              ? {
                  ...b,
                  instrumen: b.instrumen.map((ins, ii) =>
                    ii === instrumenIdx
                      ? {
                          ...ins,
                          midiConfig: {
                            gmProgram: ins.midiConfig?.gmProgram ?? 11,
                            isPercussion: ins.midiConfig?.isPercussion ?? false,
                            timbreFamily: ins.midiConfig?.timbreFamily ?? 'bronze_bilah',
                            octaveTranspose: ins.midiConfig?.octaveTranspose ?? 0,
                            ...(ins.midiConfig ?? {}),
                            ...patch,
                          },
                        }
                      : ins
                  ),
                }
              : b
          ),
        }),
      }),
    onRemoveInstrument: (bagianIdx, instrumenIdx) =>
      dispatch({ type: 'REMOVE_INSTRUMENT', bagianIdx, instrumenIdx }),
    onUpdateSectionMeta: (bagianIdx, patch) =>
      dispatch({
        type: 'UPDATE_SCORE_DIRECT',
        label: 'Ubah metadata bagian',
        updater: (s) => ({
          ...s,
          bagian: s.bagian.map((b, bi) =>
            bi === bagianIdx ? { ...b, ...patch } : b
          ),
        }),
      }),
    onMoveSection: (bagianIdx, delta) =>
      dispatch({ type: 'MOVE_SECTION', bagianIdx, delta }),
    onUpdateInstrumentLabel: (bagianIdx, instrumenIdx, label) =>
      dispatch({
        type: 'UPDATE_SCORE_DIRECT',
        label: 'Ubah nama instrumen',
        updater: (s) => ({
          ...s,
          bagian: s.bagian.map((b, bi) =>
            bi === bagianIdx
              ? {
                  ...b,
                  instrumen: b.instrumen.map((ins, ii) =>
                    ii === instrumenIdx ? { ...ins, label } : ins
                  ),
                }
              : b
          ),
        }),
      }),
    onAddSection: (notasi) => handleAddSection(notasi),
    onAutofillKolotomik: () => dispatch({ type: 'AUTOFILL_KOLOTOMIK' }),
    onRelocateSelaKolotomik: () => {
      let movedTotal = 0;
      dispatch({
        type: 'UPDATE_SCORE_DIRECT',
        label: 'Pindahkan kolotomik dari sela',
        updater: (s) => ({
          ...s,
          bagian: s.bagian.map((b) => ({
            ...b,
            instrumen: b.instrumen.map((ins) => {
              const reloc = relocateKolotomikFromSela(ins.gatra);
              movedTotal += reloc.relocatedCount;
              return { ...ins, gatra: reloc.gatra };
            }),
          })),
        }),
      });
      rawDispatch({
        type: 'SET_TOAST',
        toast: {
          type: 'info',
          message:
            movedTotal > 0
              ? `${movedTotal} simbol kolotomik dipindahkan dari sela ke nada berikutnya.`
              : 'Tidak ada simbol kolotomik pada sela.',
        },
      });
    },
    onSetGatraBarline: (bagianIdx, instrumenIdx, gatraIdx, garisBirama) =>
      dispatch({
        type: 'SET_GATRA_BARLINE',
        bagianIdx,
        instrumenIdx,
        gatraIdx,
        garisBirama,
      }),
    onToggleFullBarRest: (bagianIdx, instrumenIdx, gatraIdx) =>
      dispatch({
        type: 'TOGGLE_FULL_BAR_REST',
        bagianIdx,
        instrumenIdx,
        gatraIdx,
      }),
    onSetGatraTempo: (bagianIdx, instrumenIdx, gatraIdx, tempoOverride) =>
      dispatch({
        type: 'UPDATE_SCORE_DIRECT',
        label: 'Ubah tempo birama',
        updater: (s) => ({
          ...s,
          bagian: s.bagian.map((b, bi) =>
            bi === bagianIdx
              ? {
                  ...b,
                  instrumen: b.instrumen.map((ins, ii) =>
                    ii === instrumenIdx
                      ? {
                          ...ins,
                          gatra: ins.gatra.map((g, gi) =>
                            gi === gatraIdx ? { ...g, tempoOverride } : g
                          ),
                        }
                      : ins
                  ),
                }
              : b
          ),
        }),
      }),
    onSetGatraOverrides: (bagianIdx, instrumenIdx, gatraIdx, patch) =>
      dispatch({
        type: 'SET_GATRA_OVERRIDES',
        bagianIdx,
        instrumenIdx,
        gatraIdx,
        ...patch,
      }),
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#e6ebf4] dark:bg-[#050a14] text-[#0f172a] dark:text-[#f1f5fb]">
      {/* Aturan @page dinamis untuk Cetak / PDF */}
      <style media="print">{printPageCssRule}</style>

      {/* TopBar (tersembunyi pada mode fokus layar penuh) */}
      {(!focusMode || currentPage !== 'editor') && (
        <TopBar
          currentPage={currentPage}
          scoreTitle={score.judul}
          saveStatusText={saveStatusText}
          localFileName={localFileName}
          darkMode={prefs.tema === 'dark'}
          userDisplayName={
            user?.displayName || user?.email || cachedSession?.displayName || cachedSession?.email || null
          }
          userVerified={Boolean(user?.emailVerified || isGisVerified || isOfflineVerified)}
          hasValidationErrors={hasValidationErrors}
          instrumentPanelOpen={showInstrumentModal}
          activeTrackLabel={
            score.bagian[activeCell.bagianIdx]?.instrumen[activeCell.instrumenIdx]?.label
          }
          onToggleInstrumentPanel={() =>
            setInstrumentPickerState((prev) =>
              prev?.isOpen
                ? null
                : {
                    isOpen: true,
                    mode: 'replace',
                    bagianIdx: activeCell.bagianIdx,
                    instrumenIdx: activeCell.instrumenIdx,
                  }
            )
          }
          isOnline={isOnline}
          onNavigatePage={(p) => {
            setFocusMode(false);
            setMobileDrawer('none');
            setCurrentPage(p);
          }}
          onChangeTitle={(next) =>
            dispatch({
              type: 'UPDATE_SCORE_DIRECT',
              label: 'Ubah judul partitur',
              updater: (s) => ({ ...s, judul: next }),
            })
          }
          onToggleDarkMode={() =>
            handleUpdatePrefs({ tema: prefs.tema === 'dark' ? 'light' : 'dark' })
          }
          onOpenLocalFile={() => void handleOpenFromComputer()}
          onSaveLocalFile={() => void handleSaveToComputer(false)}
          onSaveLocalFileAs={() => void handleSaveToComputer(true)}
          onPrintPdf={() => {
            if (!hasValidationErrors) window.print();
          }}
          onExportPng={() => {
            const cnt = downloadScorePngPages(score);
            rawDispatch({
              type: 'SET_TOAST',
              toast: { type: 'info', message: `${cnt} berkas PNG halaman diunduh.` },
            });
          }}
          onExportTxtKridhamardawa={() => {
            downloadTextFile(generateKridhamardawaTxt(score), `${slug}-kridhamardawa.txt`);
          }}
          onExportTxtUnicode={() => {
            downloadTextFile(generateGenericUnicodeTxt(score), `${slug}-unicode.txt`);
          }}
          onExportJson={() => downloadScoreJson(score)}
          onExportNeutralAngkaJson={() => downloadNeutralAngkaJson(score)}
          onExportMusicXml={() => {
            downloadScoreMusicXml(score, tuning);
            rawDispatch({
              type: 'SET_TOAST',
              toast: { type: 'info', message: 'Berkas MusicXML (.musicxml) berhasil diunduh.' },
            });
          }}
          onExportWav={(sr) => void handleExportWav(sr)}
          onExportMidi={() => downloadScoreMidi(score, tuning)}
          onOpenPrintPreview={() => setShowPrintPreview(true)}
          onOpenDownloadCenter={() => setShowDownloadCenter(true)}
          onLogout={() => {
            stopPlayback();
            setCachedSession(null);
            void logoutUser();
          }}
        />
      )}

      {/* Toast Global (Aksesibel) */}
      {toast && (
        <div
          role="alert"
          aria-live="polite"
          className={`no-print fixed top-16 right-4 z-50 max-w-sm rounded-lg border px-4 py-3 shadow-lg flex items-start gap-2.5 text-xs ${
            toast.type === 'error'
              ? 'bg-white dark:bg-[#0f1c36] border-[#DC2626] text-[#DC2626] dark:text-[#F08A80]'
              : toast.type === 'warning'
              ? 'bg-white dark:bg-[#0f1c36] border-[#d4af37] text-[#b48612] dark:text-[#f3d06b]'
              : 'bg-white dark:bg-[#0f1c36] border-[#d4af37]/50 text-[#0f172a] dark:text-[#f1f5fb]'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          ) : toast.type === 'warning' ? (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#15803D]" />
          )}
          <span className="flex-1 leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => rawDispatch({ type: 'SET_TOAST', toast: null })}
            aria-label="Tutup notifikasi"
            className="p-0.5 opacity-70 hover:opacity-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* HALAMAN BERANDA, AKUN, PENGATURAN, TENTANG & UJI FONT (Lazy-Loaded) */}
      {(currentPage === 'home' ||
        currentPage === 'account' ||
        currentPage === 'settings' ||
        currentPage === 'about' ||
        currentPage === 'fonttest') && (
        <Suspense fallback={<div className="flex-1 flex items-center justify-center p-10 text-xs text-[#475569] dark:text-[#9eb0ce]">Memuat halaman...</div>}>
          {currentPage === 'home' && (
            <HomeProjectsView
              currentScoreId={score.id}
              projects={projectsForHome}
              isOnline={isOnline}
              onOpenScore={(proj) => {
                stopPlayback();
                setReadOnlyShare(false);
                localFileHandleRef.current = null;
                setLocalFileName(null);
                skipNextAutoSaveRef.current = true;
                rawDispatch({ type: 'LOAD_SCORE', score: proj });
                setCurrentPage('editor');
              }}
              onDeleteProject={(id) => void handleDeleteProject(id)}
              onOpenLocalFileSystem={() => void handleOpenFromComputer()}
              onImportJsonFile={(f) => void handleImportJsonFile(f)}
              onImportMidiFile={(f) => void handleImportMidiFile(f)}
              onOpenClipboardImport={() => setShowClipboardImport(true)}
              onGoToAccount={() => setCurrentPage('account')}
              onOpenDownloadCenter={() => setShowDownloadCenter(true)}
              onOpenQuickStart={() => setShowQuickStart(true)}
            />
          )}

          {currentPage === 'account' && (
            <AccountView
              user={user}
              offlineSessionName={cachedSession?.displayName ?? null}
              offlineSessionEmail={cachedSession?.email ?? null}
              localProjectCount={projectsForHome.length}
              isOnline={isOnline}
              cloudSyncStatus={cloudSyncStatus}
              onRefreshUser={async (refreshed) => {
                invalidateFirestoreScoresCache();
                setUser(refreshed);
              }}
              onBeforeAccountDelete={async (uid) => {
                setCloudSyncUid(null);
                await deleteUserScoresFromFirestore(uid);
              }}
              onAccountDeleted={() => {
                clearGuestProjects();
                setGuestProjects([]);
                setCachedSession(null);
              }}
            />
          )}

          {currentPage === 'settings' && (
            <SettingsView
              prefs={prefs}
              score={score}
              onUpdatePrefs={handleUpdatePrefs}
              onUpdateScoreLayout={(patch) =>
                dispatch({
                  type: 'UPDATE_SCORE_DIRECT',
                  label: 'Ubah tata letak partitur',
                  updater: (s) => ({ ...s, ...patch }),
                })
              }
              onOpenAbout={() => setCurrentPage('about')}
            />
          )}

          {currentPage === 'about' && (
            <AboutPrivacyView onOpenFontTest={() => setCurrentPage('fonttest')} />
          )}

          {currentPage === 'fonttest' && (
            <FontTestView
              nativeFontLoaded={installedFonts.length > 0 || systemFontDetected}
              useNativeFont={useNativeFont}
              enableSs01={prefs.aktifkanSs01}
              onToggleSs01={(val) => handleUpdatePrefs({ aktifkanSs01: val })}
              onBack={() => setCurrentPage('about')}
            />
          )}
        </Suspense>
      )}



      {/* HALAMAN EDITOR UTAMA */}
      {currentPage === 'editor' && (
        <>
          {/* Multi-Document Tabs Bar (gaya workstation desktop) */}
          {!focusMode && !readOnlyShare && (
            <div className="no-print bg-[#dde4f0] dark:bg-[#091224] border-b border-[#cbd5e6] dark:border-[#1f355e] px-3 md:px-5 flex items-center gap-1 overflow-x-auto h-8 shrink-0 text-[11px]">
              {openTabs.map((tabScore) => {
                const active = tabScore.id === score.id;
                return (
                  <div
                    key={tabScore.id}
                    className={`inline-flex items-center gap-1.5 px-2.5 h-6 rounded-t border-t border-x shrink-0 transition-colors ${
                      active
                        ? 'bg-white dark:bg-[#0f1c36] border-[#cbd5e6] dark:border-[#1f355e] font-semibold text-[#8f6505] dark:text-[#f3d06b]'
                        : 'border-transparent text-[#475569] dark:text-[#9eb0ce] hover:bg-white/60 dark:hover:bg-[#17294d]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (tabScore.id === score.id) return;
                        stopPlayback();
                        skipNextAutoSaveRef.current = true;
                        rawDispatch({ type: 'LOAD_SCORE', score: tabScore });
                      }}
                      className="max-w-[160px] truncate"
                      title={tabScore.judul || 'Tanpa Judul'}
                    >
                      {tabScore.judul || 'Tanpa Judul'}
                    </button>
                    {openTabs.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Tutup tab ${tabScore.judul}`}
                        onClick={() => {
                          const remaining = openTabs.filter((t) => t.id !== tabScore.id);
                          setOpenTabs(remaining);
                          if (tabScore.id === score.id && remaining[0]) {
                            stopPlayback();
                            skipNextAutoSaveRef.current = true;
                            rawDispatch({ type: 'LOAD_SCORE', score: remaining[0] });
                          }
                        }}
                        className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                );
              })}
              <button
                type="button"
                onClick={() => setShowQuickStart(true)}
                title={`Buat partitur baru (${formatShortcutForOS('Ctrl+N')})`}
                className="px-2 h-6 inline-flex items-center gap-1 rounded hover:bg-white/60 dark:hover:bg-[#17294d] text-[#475569] dark:text-[#9eb0ce] shrink-0"
              >
                <span>+ Baru</span>
              </button>
            </div>
          )}

          {!focusMode && !readOnlyShare && (
            <RibbonTabBar
              score={score}
              activeSectionIdx={activeCell.bagianIdx}
              activeInputMode={activeInputMode}
              activeLayer={activeLayer}
              sibeliusNoteInput={sibeliusNoteInput}
              lockedDuration={lockedDuration}
              onToggleSibeliusMode={handleToggleSibeliusMode}
              onSetSibeliusDuration={handleSibeliusDuration}
              canUndo={state.past.length > 0}
              canRedo={state.future.length > 0}
              pasteMode={pasteMode}
              viewMode={viewMode}
              zoomPercent={zoomPercent}
              focusMode={focusMode}
              inspectorOpen={inspectorOpen}
              isPlaying={isPlaying}
              midiConnected={midiConnected}
              macroRecording={macroRecording}
              hasMacros={macros.length > 0}
              layerFilter={layerFilter}
              hideEmptyTracks={hideEmptyTracks}
              showVirtualKeyboard={showVirtualKeyboard}
              navigatorOpen={showNavigator}
              showHandles={Boolean(prefs.tampilkanPenandaTersembunyi)}
              deskTexture={prefs.deskTexture ?? 'klasik'}
              pinnedActions={pinnedActions}
              onTogglePinAction={(id) => {
                const next = pinnedActions.includes(id)
                  ? pinnedActions.filter((x) => x !== id)
                  : [...pinnedActions, id];
                setPinnedActions(next);
                try {
                  window.localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(next));
                } catch {
                  // Abaikan
                }
              }}
              onOpenQuickStart={() => setShowQuickStart(true)}
              onOpenEngraving={() => setShowEngravingModal(true)}
              onToggleNavigator={() => setShowNavigator((v) => !v)}
              onToggleShowHandles={() =>
                handleUpdatePrefs({
                  tampilkanPenandaTersembunyi: !prefs.tampilkanPenandaTersembunyi,
                })
              }
              onChangeDeskTexture={(d) => handleUpdatePrefs({ deskTexture: d })}
              onOpenWorksheet={() => setShowWorksheetModal(true)}
              onChangeNotasi={handleChangeNotasi}
              onChangeInputAktif={(inp) =>
                dispatch({
                  type: 'UPDATE_SCORE_DIRECT',
                  recordHistory: false,
                  updater: (s) => ({ ...s, inputAktif: inp }),
                })
              }
              onChangeLayer={(ly: LayerNumber) =>
                dispatch({ type: 'SET_ACTIVE_LAYER', layer: ly })
              }
              onChangeLayerFilter={setLayerFilter}
              onToggleHideEmptyTracks={() => setHideEmptyTracks((v) => !v)}
              onToggleVirtualKeyboard={() =>
                updateFloatingPadState({ isOpen: !floatingPadState.isOpen })
              }
              onSwapLayers12={() => dispatch({ type: 'SWAP_LAYERS_1_2' })}
              onTransformSelection={(kind) =>
                dispatch({ type: 'TRANSFORM_SELECTION', kind })
              }
              onUndo={() => dispatch({ type: 'UNDO' })}
              onRedo={() => dispatch({ type: 'REDO' })}
              onCopy={() => dispatch({ type: 'COPY_SELECTION' })}
              onCut={() => dispatch({ type: 'CUT_SELECTION' })}
              onPaste={() => dispatch({ type: 'PASTE_AT_ACTIVE', mode: pasteMode })}
              onTogglePasteMode={() =>
                setPasteMode((m) => (m === 'overwrite' ? 'insert' : 'overwrite'))
              }
              onShiftOctave={(d) => dispatch({ type: 'SHIFT_ACTIVE_OCTAVE', delta: d })}
              onTranspose={(step) => {
                const res = transposeScoreByStep(score, step);
                dispatch({
                  type: 'UPDATE_SCORE_DIRECT',
                  label: `Transposisi ${step > 0 ? '+1' : '-1'}`,
                  updater: () => res.score,
                });
                if (res.rejectedCount > 0) {
                  rawDispatch({
                    type: 'SET_TOAST',
                    toast: { type: 'warning', message: 'Beberapa nada mencapai batas oktaf.' },
                  });
                }
              }}
              onToggleWebMidi={() => void handleToggleWebMidi()}
              onInsertGatraAfter={() => dispatch({ type: 'INSERT_GATRA_AFTER' })}
              onInsertGatraBefore={() => dispatch({ type: 'INSERT_GATRA_BEFORE' })}
              onRemoveGatra={() =>
                dispatch({
                  type: 'REMOVE_GATRA',
                  bagianIdx: activeCell.bagianIdx,
                  instrumenIdx: activeCell.instrumenIdx,
                  gatraIdx: activeCell.gatraIdx,
                })
              }
              onDeleteSelection={() => dispatch({ type: 'DELETE_SELECTION' })}
              onSelectAll={() => dispatch({ type: 'SELECT_ALL_TRACK' })}
              onSelectGatra={() =>
                dispatch({
                  type: 'SELECT_GATRA',
                  bagianIdx: activeCell.bagianIdx,
                  instrumenIdx: activeCell.instrumenIdx,
                  gatraIdx: activeCell.gatraIdx,
                  barisTangan: activeCell.barisTangan,
                })
              }
              onCopyGatra={() => dispatch({ type: 'COPY_GATRA' })}
              onPasteGatra={() => dispatch({ type: 'PASTE_GATRA_AFTER' })}
              onDuplicateGatra={() => dispatch({ type: 'DUPLICATE_GATRA' })}
              onToggleBreak={(kind) =>
                dispatch({
                  type: 'TOGGLE_GATRA_BREAK',
                  bagianIdx: activeCell.bagianIdx,
                  instrumenIdx: activeCell.instrumenIdx,
                  gatraIdx: activeCell.gatraIdx,
                  kind,
                })
              }
              onAddSection={(notasi) => handleAddSection(notasi)}
              onAutofillKolotomik={() => dispatch({ type: 'AUTOFILL_KOLOTOMIK' })}
              onRelocateSelaKolotomik={() => {
                let movedTotal = 0;
                dispatch({
                  type: 'UPDATE_SCORE_DIRECT',
                  label: 'Pindahkan kolotomik dari sela',
                  updater: (s) => {
                    const nextBag = s.bagian.map((b) => ({
                      ...b,
                      instrumen: b.instrumen.map((ins) => {
                        const reloc = relocateKolotomikFromSela(ins.gatra);
                        movedTotal += reloc.relocatedCount;
                        return { ...ins, gatra: reloc.gatra };
                      }),
                    }));
                    return { ...s, bagian: nextBag };
                  },
                });
                rawDispatch({
                  type: 'SET_TOAST',
                  toast: {
                    type: 'info',
                    message:
                      movedTotal > 0
                        ? `${movedTotal} simbol kolotomik dipindahkan dari sela ke nada berikutnya.`
                        : 'Tidak ada simbol kolotomik pada sela.',
                  },
                });
                setInspectorTab('validasi');
                setInspectorOpen(true);
              }}
              onOpenInsertText={(jenis) => setInsertTextKind(jenis)}
              onUpdateScore={(patch, label) =>
                dispatch({
                  type: 'UPDATE_SCORE_DIRECT',
                  label: label ?? 'Perbarui properti partitur',
                  updater: (s) => ({ ...s, ...patch }),
                })
              }
              onChangeViewMode={setViewMode}
              onChangeZoom={handleChangeZoomManual}
              onFitWidth={handleFitWidth}
              onFitPage={handleFitPage}
              onToggleFocusMode={() => {
                setMobileDrawer('none');
                setFocusMode((v) => !v);
              }}
              onToggleInspector={() => {
                if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                  setMobileDrawer((prev) => (prev === 'inspector' ? 'none' : 'inspector'));
                } else {
                  setInspectorOpen((v) => !v);
                }
              }}
              onOpenGotoGatra={() => setShowGotoGatra(true)}
              onPlayFromStart={() => togglePlayPause()}
              onPlayFromActiveGatra={() =>
                startPlaybackWithOptions({
                  startSectionIdx: activeCell.bagianIdx,
                  startGatraIdx: activeCell.gatraIdx,
                })
              }
              onPlaySelection={() => startPlaybackWithOptions({ onlySelection: true })}
              onStop={stopPlayback}
              onOpenMixer={() => setMixerModalTab('mixer')}
              onOpenPerangkat={() => setMixerModalTab('perangkat')}
              onOpenPlaybackDictionary={() => setMixerModalTab('kamus')}
              onOpenFindReplace={() => setShowFindReplace(true)}
              onOpenCommandSearch={() => setShowCommandSearch(true)}
              onOpenMotifLibrary={() => setShowMotifModal(true)}
              onOpenClipboardImport={() => setShowClipboardImport(true)}
              onImportMidiFile={(f) => void handleImportMidiFile(f)}
              onToggleMacroRecord={handleToggleMacroRecord}
              onOpenMacros={() => setShowMacroModal(true)}
              onOpenShortcuts={() => setShowShortcutsModal(true)}
              onOpenHelp={() => setShowHelpModal(true)}
              onStartTour={() => setTourStep(0)}
              onOpenBirama={() => setBiramaModalTarget({ scope: 'score' })}
              onOpenCustomStudio={() => setShowCustomStudio(true)}
              onOpenInstrumentSelector={() =>
                setInstrumentPickerState({
                  isOpen: true,
                  mode: 'add',
                  bagianIdx: activeCell.bagianIdx,
                  instrumenIdx: activeCell.instrumenIdx,
                })
              }
              onExportNeutralAngkaJson={() => downloadNeutralAngkaJson(score)}
              onOpenLocalFile={() => void handleOpenFromComputer()}
              onSaveLocalFile={() => void handleSaveToComputer(false)}
              onSaveLocalFileAs={() => void handleSaveToComputer(true)}
              onOpenHeaderModal={() => setShowHeaderModal(true)}
              onPrintPdf={() => {
                if (!hasValidationErrors) window.print();
              }}
              onExportPng={() => {
                const cnt = downloadScorePngPages(score);
                rawDispatch({
                  type: 'SET_TOAST',
                  toast: { type: 'info', message: `${cnt} berkas PNG halaman diunduh.` },
                });
              }}
              onExportMusicXml={() => {
                downloadScoreMusicXml(score, tuning);
                rawDispatch({
                  type: 'SET_TOAST',
                  toast: { type: 'info', message: 'Berkas MusicXML (.musicxml) berhasil diunduh.' },
                });
              }}
              onExportWav={(sr) => void handleExportWav(sr)}
              onExportMidi={() => downloadScoreMidi(score, tuning)}
              onOpenAbout={() => setCurrentPage('about')}
              onChangeLaras={(laras) => handleRequestLarasChange(laras)}
              onInsertNote={(deg: 1 | 2 | 3 | 4 | 5 | 6 | 7, oct: -2 | -1 | 0 | 1 | 2 = 0) => {
                if (
                  lockedDuration !== 'none' &&
                  !pendingModifiers.some((m) => m === 'J' || m === 'K' || m === 'L' || m === 'U2')
                ) {
                  dispatch({ type: 'PUSH_MODIFIER', mod: lockedDuration });
                }
                previewInsertedNote(deg, oct);
                dispatch({ type: 'INSERT_NOTE', derajat: deg, oktaf: oct });
              }}
              onInsertSela={() => dispatch({ type: 'INSERT_SELA' })}
              onInsertPerpanjangan={() => dispatch({ type: 'INSERT_PERPANJANGAN' })}
              onToggleModifier={(mod: string) =>
                dispatch({ type: 'TOGGLE_MODIFIER_ON_ACTIVE_OR_PENDING', mod })
              }
              onToggleKromatik={(kind: 'naik' | 'turun') =>
                dispatch({ type: 'TOGGLE_KROMATIK', mode: kind })
              }
              onTogglePenanda={(kode) => dispatch({ type: 'INSERT_PENANDA', kode })}
              onCycleBarline={() => {
                const gtr =
                  score.bagian[activeCell.bagianIdx]?.instrumen[activeCell.instrumenIdx]?.gatra[
                    activeCell.gatraIdx
                  ];
                const order = ['tunggal', 'ganda', 'ulang_buka', 'ulang_tutup'] as const;
                const curIdx = order.indexOf((gtr?.garisBirama ?? 'tunggal') as (typeof order)[number]);
                const next = order[(curIdx + 1) % order.length];
                dispatch({
                  type: 'SET_GATRA_BARLINE',
                  bagianIdx: activeCell.bagianIdx,
                  instrumenIdx: activeCell.instrumenIdx,
                  gatraIdx: activeCell.gatraIdx,
                  garisBirama: next,
                });
              }}
              onSaveSnapshot={() =>
                handleSaveSnapshot(`Versi ${new Date().toLocaleTimeString('id-ID')}`)
              }
              onOpenSnapshots={() => {
                setInspectorTab('tinjau');
                if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                  setMobileDrawer('inspector');
                } else {
                  setInspectorOpen(true);
                }
              }}
              creamPaper={creamPaper}
              onToggleCreamPaper={() => setCreamPaper((v) => !v)}
              showGrid={showGrid}
              onToggleShowGrid={() => setShowGrid((v) => !v)}
              showRuler={showRuler}
              onToggleShowRuler={() => setShowRuler((v) => !v)}
            />
          )}

          {/* Banner Mode Baca-Saja Tautan Bersama */}
          {readOnlyShare && (
            <div className="no-print px-4 py-2 bg-[#d4af37]/15 border-b border-[#cbd5e6] dark:border-[#1f355e] flex items-center justify-between gap-3 text-xs">
              <span>
                Anda membuka tautan partitur <strong>baca-saja</strong>. Putar audio tersedia atau
                salin ke proyek Anda untuk menyunting.
              </span>
              <button
                type="button"
                onClick={() => {
                  const cloned: Score = {
                    ...(JSON.parse(JSON.stringify(score)) as Score),
                    id: genId('score'),
                    judul: `${score.judul} (Salinan)`,
                    diperbarui: new Date().toISOString(),
                  };
                  window.history.replaceState({}, '', window.location.pathname);
                  setReadOnlyShare(false);
                  rawDispatch({ type: 'LOAD_SCORE', score: cloned });
                }}
                className="px-3 py-1 rounded bg-[#d4af37] text-[#050a14] font-bold shrink-0"
              >
                Salin ke Proyek Saya
              </button>
            </div>
          )}

          {/* Banner Keluar Mode Fokus */}
          {focusMode && (
            <div className="no-print px-4 py-1.5 bg-[#091224] text-[#f1f5fb] flex items-center justify-between text-xs border-b border-[#1f355e]">
              <span>Mode Fokus Layar Penuh (tekan F11 untuk keluar)</span>
              <button
                type="button"
                onClick={() => setFocusMode(false)}
                className="px-2.5 py-0.5 rounded bg-[#d4af37] text-[#050a14] font-bold"
              >
                Keluar Fokus
              </button>
            </div>
          )}

          {/* Filter Instrumen & Dynamic Parts Tabs saat Mode Per Instrumen */}
          {viewMode === 'parts' && (() => {
            const presentInstruments = Array.from(
              new Set(score.bagian.flatMap((b) => b.instrumen.map((i) => i.jenis)))
            );
            return (
              <div className="no-print px-4 py-1.5 bg-white dark:bg-[#091224] border-b border-[#cbd5e6] dark:border-[#1f355e] flex items-center justify-between flex-wrap gap-2 text-xs">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  <span className="font-semibold shrink-0 mr-1">Dynamic Parts:</span>
                  <button
                    type="button"
                    onClick={() => setExtractInstrument('all')}
                    className={`px-2 py-0.5 rounded border whitespace-nowrap ${
                      extractInstrument === 'all'
                        ? 'bg-[#b48612] text-white border-[#b48612] dark:bg-[#d4af37] dark:text-[#050a14] dark:border-[#d4af37]'
                        : 'border-[#cbd5e6] dark:border-[#1f355e] hover:border-[#d4af37]'
                    }`}
                  >
                    Semua Instrumen
                  </button>
                  {presentInstruments.map((ins) => (
                    <button
                      key={ins}
                      type="button"
                      onClick={() => setExtractInstrument(ins)}
                      className={`px-2 py-0.5 rounded border whitespace-nowrap ${
                        extractInstrument === ins
                          ? 'bg-[#b48612] text-white border-[#b48612] dark:bg-[#d4af37] dark:text-[#050a14] dark:border-[#d4af37]'
                          : 'border-[#cbd5e6] dark:border-[#1f355e] hover:border-[#d4af37]'
                      }`}
                    >
                      {INSTRUMENT_LABELS[ins]}
                    </button>
                  ))}
                </div>
                {extractInstrument === 'all' && (
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    <span className="text-[11px] text-[#475569] dark:text-[#9eb0ce]">Urutan Tampil:</span>
                    {customPartOrder.map((ins, idx) => (
                      <button
                        key={ins}
                        type="button"
                        title="Klik untuk memajukan urutan tampil instrumen ini"
                        onClick={() => {
                          if (idx === 0) return;
                          setCustomPartOrder((prev) => {
                            const next = [...prev];
                            const tmp = next[idx - 1];
                            next[idx - 1] = next[idx];
                            next[idx] = tmp;
                            return next;
                          });
                        }}
                        className="px-2 py-0.5 rounded border border-[#cbd5e6] dark:border-[#1f355e] text-[11px] hover:border-[#d4af37] whitespace-nowrap"
                      >
                        {idx > 0 ? '← ' : ''}
                        {INSTRUMENT_LABELS[ins]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Ruang Kerja Utama: Palet Kiri + Kanvas Tengah + Inspektor Kanan */}
          <div className="flex-1 flex min-h-0 overflow-hidden">
            {!focusMode && !readOnlyShare && (
              <div className="hidden lg:flex">
                <PaletteSidebar
                  {...paletteSharedProps}
                  collapsed={paletteCollapsed}
                  onToggleCollapse={() => setPaletteCollapsed((v) => !v)}
                />
              </div>
            )}

            <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
              {validationIssues.length > 0 && !focusMode && (
                <div className="no-print bg-[#d4af37]/10 border-b border-[#cbd5e6] dark:border-[#1f355e] px-4 py-1.5 flex items-center gap-3 overflow-x-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setInspectorTab('validasi');
                      setInspectorOpen(true);
                      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                        setMobileDrawer('inspector');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8f6505] dark:text-[#f3d06b] shrink-0"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Validasi ({validationIssues.length}):</span>
                  </button>
                  <div className="flex items-center gap-2 overflow-x-auto">
                    {validationIssues.slice(0, 3).map((issue) => (
                      <button
                        key={issue.id}
                        type="button"
                        onClick={() =>
                          dispatch({ type: 'SET_ACTIVE_CELL', address: issue.lokasi })
                        }
                        className={`text-xs px-2 py-0.5 rounded border whitespace-nowrap shrink-0 ${
                          issue.tingkat === 'galat'
                            ? 'border-[#DC2626]/50 bg-[#DC2626]/10 text-[#DC2626] dark:text-[#F08A80]'
                            : 'border-[#d4af37]/40 bg-white/80 dark:bg-[#0f1c36] text-[#8f6505] dark:text-[#f3d06b]'
                        }`}
                      >
                        {issue.pesan}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <ScoreCanvas
                score={score}
                activeCell={activeCell}
                activeLayer={activeLayer}
                layerFilter={layerFilter}
                hideEmptyTracks={hideEmptyTracks}
                customPartOrder={customPartOrder}
                pengingatLarasBaris={prefs.pengingatLarasBaris}
                selectionAnchor={state.selectionAnchor}
                explicitSelection={state.explicitSelection}
                playingAddress={playingAddress}
                zoomPercent={zoomPercent}
                viewMode={viewMode}
                creamPaper={creamPaper}
                showGrid={showGrid}
                showRuler={showRuler}
                extractInstrumentFilter={extractInstrument}
                useNativeFont={useNativeFont}
                enableSs01={prefs.aktifkanSs01}
                istirahatPanjangOtomatis={prefs.istirahatPanjangOtomatis}
                deskTexture={prefs.deskTexture ?? 'klasik'}
                posisiGarisDurasi={prefs.posisiGarisDurasi ?? 'bawah'}
                gayaOktaf={prefs.gayaOktaf ?? 'titik'}
                ukuranHurufNotasi={prefs.ukuranHurufNotasi ?? 'sedang'}
                showHandles={Boolean(prefs.tampilkanPenandaTersembunyi)}
                readOnly={readOnlyShare}
                customPacks={customPacks}
                onViewportMeasure={setViewportSize}
                onSelectCell={(addr, extend) => {
                  if (!extend && mobileToolbarVisible) {
                    setMobileToolbarVisible(false);
                  }
                  dispatch({
                    type: 'SET_ACTIVE_CELL',
                    address: addr,
                    extendSelection: extend,
                  });
                  const section = score.bagian[addr.bagianIdx];
                  const track = section?.instrumen[addr.instrumenIdx];
                  const gatra = track?.gatra[addr.gatraIdx];
                  const cell = gatra?.sel[addr.selIdx];
                  const token = cell?.lapisan?.[1] || cell?.lapisan?.[activeLayer];
                  if (token) {
                    if (token.tipe === 'nada' && token.derajat) {
                      previewInsertedNote(token.derajat, token.oktaf ?? 0);
                    } else if (token.tipe === 'kendhang' && token.kode) {
                      previewInsertedKendhang(token.kode);
                    }
                  }
                }}
                onLongPressCell={(addr) => {
                  dispatch({
                    type: 'SET_ACTIVE_CELL',
                    address: addr,
                  });
                  setMobileToolbarVisible(true);
                }}
                onSelectGatra={(bagianIdx, instrumenIdx, gatraIdx) =>
                  dispatch({ type: 'SELECT_GATRA', bagianIdx, instrumenIdx, gatraIdx })
                }
                onSelectRange={(anchor, focus) =>
                  dispatch({ type: 'SET_CELL_RANGE_SELECTION', anchor, focus })
                }
                onChangeZoom={handleChangeZoomManual}
                onUpdateLirik={(addr, lirik) =>
                  dispatch({ type: 'SET_CELL_LIRIK', address: addr, lirik })
                }
                onUpdateCellAkor={(addr, akor) =>
                  dispatch({ type: 'SET_CELL_AKOR', address: addr, akor })
                }
                onOpenBiramaModal={(scope = 'score', bagianIdx, gatraIdx) =>
                  setBiramaModalTarget({ scope, bagianIdx, gatraIdx })
                }
                onAddCellInGatra={(bagianIdx, instrumenIdx, gatraIdx) =>
                  dispatch({
                    type: 'ADD_CELL_IN_GATRA',
                    bagianIdx,
                    instrumenIdx,
                    gatraIdx,
                  })
                }
                onRemoveCellInGatra={(bagianIdx, instrumenIdx, gatraIdx) =>
                  dispatch({
                    type: 'REMOVE_CELL_IN_GATRA',
                    bagianIdx,
                    instrumenIdx,
                    gatraIdx,
                  })
                }
                onUpdateJariRebab={(addr, jari) =>
                  dispatch({ type: 'SET_CELL_JARI_REBAB', address: addr, jari })
                }
                onUpdateNamaTabuhan={(bagianIdx, instrumenIdx, gatraIdx, nama) =>
                  dispatch({
                    type: 'SET_GATRA_NAMA_TABUHAN',
                    bagianIdx,
                    instrumenIdx,
                    gatraIdx,
                    nama,
                  })
                }
                onToggleBreak={(bagianIdx, instrumenIdx, gatraIdx, kind) =>
                  dispatch({
                    type: 'TOGGLE_GATRA_BREAK',
                    bagianIdx,
                    instrumenIdx,
                    gatraIdx,
                    kind,
                  })
                }
                onAddGatra={(bagianIdx, instrumenIdx) => {
                  const len =
                    score.bagian[bagianIdx]?.instrumen[instrumenIdx]?.gatra.length ?? 1;
                  dispatch({
                    type: 'SET_ACTIVE_CELL',
                    address: {
                      bagianIdx,
                      instrumenIdx,
                      gatraIdx: Math.max(0, len - 1),
                      selIdx: 0,
                      barisTangan: 'kanan',
                    },
                  });
                  dispatch({ type: 'INSERT_GATRA_AFTER' });
                }}
                onDuplicateGatra={(bagianIdx, instrumenIdx, gatraIdx) => {
                  dispatch({
                    type: 'SET_ACTIVE_CELL',
                    address: {
                      bagianIdx,
                      instrumenIdx,
                      gatraIdx,
                      selIdx: 0,
                      barisTangan: 'kanan',
                    },
                  });
                  dispatch({ type: 'DUPLICATE_GATRA' });
                }}
                onRemoveGatra={(bagianIdx, instrumenIdx, gatraIdx) =>
                  dispatch({ type: 'REMOVE_GATRA', bagianIdx, instrumenIdx, gatraIdx })
                }
                onRemoveInstrument={(bagianIdx, instrumenIdx) =>
                  dispatch({ type: 'REMOVE_INSTRUMENT', bagianIdx, instrumenIdx })
                }
                onReorderInstrument={(bagianIdx, instrumenIdx, delta) =>
                  dispatch({
                    type: 'REORDER_INSTRUMENT',
                    bagianIdx,
                    instrumenIdx,
                    delta,
                  })
                }
                onRemoveSection={(bagianIdx) =>
                  dispatch({ type: 'REMOVE_SECTION', bagianIdx })
                }
                onAddSection={(notasi, label) => handleAddSection(notasi, label)}
                onUpdateSectionLabel={(bagianIdx, label) =>
                  dispatch({
                    type: 'UPDATE_SCORE_DIRECT',
                    label: 'Ubah nama bagian',
                    updater: (s) => ({
                      ...s,
                      bagian: s.bagian.map((b, bi) => (bi === bagianIdx ? { ...b, label } : b)),
                    }),
                  })
                }
                onUpdateInstrumentLabel={(bagianIdx, instrumenIdx, label) =>
                  dispatch({
                    type: 'UPDATE_SCORE_DIRECT',
                    label: 'Ubah nama instrumen',
                    updater: (s) => ({
                      ...s,
                      bagian: s.bagian.map((b, bi) =>
                        bi === bagianIdx
                          ? {
                              ...b,
                              instrumen: b.instrumen.map((ins, ii) =>
                                ii === instrumenIdx ? { ...ins, label } : ins
                              ),
                            }
                          : b
                      ),
                    }),
                  })
                }
                onOpenInstrumentPickerForTrack={(bagianIdx, instrumenIdx) =>
                  setInstrumentPickerState({
                    isOpen: true,
                    mode: 'replace',
                    bagianIdx,
                    instrumenIdx,
                  })
                }
                onOpenHeaderModal={() => setShowHeaderModal(true)}
              />
            </main>

            {!focusMode && !readOnlyShare && (
              <div className="hidden lg:flex">
                <InspectorSidebar
                  {...inspectorSharedProps}
                  isOpen={inspectorOpen}
                  onClose={() => setInspectorOpen(false)}
                />
              </div>
            )}
          </div>

          {/* Laci Panel Geser Mobile & Tablet (< 1024px) */}
          {!focusMode && !readOnlyShare && mobileDrawer !== 'none' && (
            <div
              className={`no-print lg:hidden fixed inset-0 z-50 flex ${
                mobileDrawer === 'inspector' ? 'justify-end' : 'justify-start'
              }`}
              role="dialog"
              aria-modal="true"
              aria-label={mobileDrawer === 'palette' ? 'Palet Nada & Simbol' : 'Inspektor Partitur'}
            >
              <button
                type="button"
                aria-label="Tutup panel"
                onClick={() => setMobileDrawer('none')}
                className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
              />
              <div className="relative z-10 w-[min(90vw,360px)] h-full bg-white dark:bg-[#091224] shadow-2xl pt-safe pb-safe flex flex-col">
                {mobileDrawer === 'palette' ? (
                  <PaletteSidebar
                    {...paletteSharedProps}
                    isDrawer
                    collapsed={false}
                    onToggleCollapse={() => setMobileDrawer('none')}
                  />
                ) : (
                  <InspectorSidebar
                    {...inspectorSharedProps}
                    isDrawer
                    isOpen={true}
                    onClose={() => setMobileDrawer('none')}
                  />
                )}
              </div>
            </div>
          )}

          {!focusMode && !readOnlyShare && (
            <FloatingPapanNada
              isOpen={showVirtualKeyboard}
              onOpen={() => updateFloatingPadState({ isOpen: true })}
              onOpenFullPalette={() =>
                setMobileDrawer((prev) => (prev === 'palette' ? 'none' : 'palette'))
              }
              laras={score.laras}
              sistemNada={getEffectiveSistemNada(score, activeCell.bagianIdx)}
              modeInput={activeInputMode}
              useNativeFont={useNativeFont}
              padState={floatingPadState}
              onUpdatePadState={updateFloatingPadState}
              modeInputDurasi={prefs.modeInputDurasi}
              onChangeModeInputDurasi={(mode) =>
                handleUpdatePrefs({ modeInputDurasi: mode })
              }
              lockedDuration={lockedDuration}
              onChangeLockedDuration={setLockedDuration}
              sibeliusNoteInput={sibeliusNoteInput}
              onToggleSibeliusMode={handleToggleSibeliusMode}
              onSetSibeliusDuration={handleSibeliusDuration}
              pendingModifiers={pendingModifiers}
              pendingPlesedan={pendingPlesedan}
              waitingKempyung={waitingKempyung}
              onInsertNote={(deg, oct, alt7) => {
                if (
                  lockedDuration !== 'none' &&
                  !pendingModifiers.some(
                    (m) => m === 'J' || m === 'K' || m === 'L' || m === 'U2'
                  )
                ) {
                  dispatch({ type: 'PUSH_MODIFIER', mod: lockedDuration });
                }
                previewInsertedNote(deg, oct);
                dispatch({
                  type: 'INSERT_NOTE',
                  derajat: deg,
                  oktaf: oct,
                  oktafAlt7: alt7,
                });
              }}
              onInsertSela={() => dispatch({ type: 'INSERT_SELA' })}
              onInsertPerpanjangan={() => dispatch({ type: 'INSERT_PERPANJANGAN' })}
              onToggleModifier={(mod) => {
                if (
                  prefs.modeInputDurasi === 'durasiSebelumNada' &&
                  (mod === 'J' || mod === 'K' || mod === 'L' || mod === 'U2')
                ) {
                  dispatch({ type: 'PUSH_MODIFIER', mod });
                } else {
                  dispatch({ type: 'TOGGLE_MODIFIER_ON_ACTIVE_OR_PENDING', mod });
                }
              }}
              onToggleKromatik={(kind) => dispatch({ type: 'TOGGLE_KROMATIK', mode: kind })}
              onToggleTitik={() => dispatch({ type: 'TOGGLE_TITIK' })}
              onSetPlesedan={(deg) => dispatch({ type: 'SET_PLESEDAN', degree: deg })}
              onStartKempyung={() => dispatch({ type: 'START_KEMPYUNG' })}
              onInsertKendhang={(kode) => {
                previewInsertedKendhang(kode);
                dispatch({ type: 'INSERT_KENDHANG', kode });
              }}
              onInsertPenanda={(kode) => dispatch({ type: 'INSERT_PENANDA', kode })}
              onShiftActiveOctave={(delta) =>
                dispatch({ type: 'SHIFT_ACTIVE_OCTAVE', delta })
              }
              onTransformSelection={(kind) =>
                dispatch({ type: 'TRANSFORM_SELECTION', kind })
              }
              onSwapLayers12={() => dispatch({ type: 'SWAP_LAYERS_1_2' })}
              onRespaceReset={() => dispatch({ type: 'RESPACE_RESET' })}
              onBackspace={() => dispatch({ type: 'BACKSPACE' })}
              onCancelPending={() => dispatch({ type: 'CANCEL_PENDING' })}
              onClose={() => updateFloatingPadState({ isOpen: false })}
            />
          )}

          {showNavigator && !focusMode && (
            <Suspense fallback={null}>
              <FloatingNavigatorPanel
                score={score}
                activeCell={activeCell}
                playingAddress={playingAddress}
                zoomPercent={zoomPercent}
                onChangeZoom={handleChangeZoomManual}
                onSelectAddress={(addr) =>
                  dispatch({ type: 'SET_ACTIVE_CELL', address: addr })
                }
                onClose={() => setShowNavigator(false)}
              />
            </Suspense>
          )}

          <BottomTransportBar
            score={score}
            tempo={score.tempo}
            isPlaying={isPlaying}
            isPaused={isPaused}
            loopMode={loopMode}
            countIn={countIn}
            metronome={metronome}
            masterVolume={masterVolume}
            peakDb={peakDb}
            isClipping={isClipping}
            playingAddress={playingAddress}
            activeCell={activeCell}
            showVirtualKeyboard={showVirtualKeyboard}
            zoomPercent={zoomPercent}
            onChangeZoom={handleChangeZoomManual}
            onFitWidth={handleFitWidth}
            onChangeTempo={(bpm) =>
              dispatch({
                type: 'UPDATE_SCORE_DIRECT',
                recordHistory: false,
                updater: (s) => ({ ...s, tempo: bpm }),
              })
            }
            onTogglePlay={togglePlayPause}
            onStop={stopPlayback}
            onChangeLoopMode={setLoopMode}
            onToggleCountIn={() => setCountIn((v) => !v)}
            onToggleMetronome={() => setMetronome((v) => !v)}
            onChangeMasterVolume={setMasterVolume}
            onOpenMixer={() => setMixerModalTab('mixer')}
            onOpenBirama={() => setBiramaModalTarget({ scope: 'score' })}
            onOpenMobilePalette={() =>
              setMobileDrawer((prev) => (prev === 'palette' ? 'none' : 'palette'))
            }
            onOpenMobileInspector={() =>
              setMobileDrawer((prev) => (prev === 'inspector' ? 'none' : 'inspector'))
            }
            onToggleVirtualKeyboard={() =>
              updateFloatingPadState({ isOpen: !floatingPadState.isOpen })
            }
            sampleBankStatus={sampleBankStatus}
          />

          {!focusMode && prefs.tampilkanStatusBar && (
            <StatusBar
              score={score}
              activeSectionIdx={activeCell.bagianIdx}
              activeInputMode={activeInputMode}
              activeLayer={activeLayer}
              sibeliusNoteInput={sibeliusNoteInput}
              lockedDuration={lockedDuration}
              onToggleSibeliusMode={handleToggleSibeliusMode}
              saveStatusText={saveStatusText}
              issues={validationIssues}
              onClickIssues={() => {
                setInspectorTab('validasi');
                setInspectorOpen(true);
                if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                  setMobileDrawer('inspector');
                }
              }}
            />
          )}
        </>
      )}

      {/* Footer credit Kridhamardawa & PrangArt Lab + Tajau Cultural Archives pada desktop non-editor */}
      {currentPage !== 'editor' && (
        <footer className="no-print hidden md:block border-t border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224] px-4 py-3 text-[11px] text-[#475569] dark:text-[#9eb0ce] text-center shrink-0">
          {KRIDHAMARDAWA_CREDIT} · Dikembangkan oleh PrangArt Lab + Tajau Cultural Archives
        </footer>
      )}

      {/* Bilah Navigasi Bawah Ramah Ibu Jari (Ponsel < md pada halaman non-editor) */}
      {currentPage !== 'editor' && (
        <nav
          aria-label="Navigasi Cepat Ponsel"
          className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe bg-white/95 dark:bg-[#091224]/95 backdrop-blur-md border-t border-[#cbd5e6] dark:border-[#1f355e]"
        >
          <div className="grid grid-cols-3 h-14">
            {(
              [
                ['home', 'Beranda', Home],
                ['editor', 'Editor', Music2],
                ['settings', 'Pengaturan', Settings],
              ] as const
            ).map(([page, label, Icon]) => {
              const active =
                currentPage === page ||
                (page === 'settings' &&
                  (currentPage === 'about' || currentPage === 'fonttest' || currentPage === 'account'));
              return (
                <button
                  key={page}
                  type="button"
                  onClick={() => {
                    setFocusMode(false);
                    setMobileDrawer('none');
                    setCurrentPage(page);
                  }}
                  className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-[10px] transition-colors ${
                    active
                      ? 'text-[#8f6505] dark:text-[#f3d06b] font-semibold'
                      : 'text-[#475569] dark:text-[#9eb0ce] font-medium'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* MODALS (Lazy-Loaded) */}
      <Suspense fallback={null}>
      {showHeaderModal && (
        <ScoreHeaderModal
          score={score}
          implicitBentukKolotomik={implicitBentukKolotomik}
          onToggleImplicitBentuk={setImplicitBentukKolotomik}
          onSave={(patch) =>
            dispatch({
              type: 'UPDATE_SCORE_DIRECT',
              label: 'Ubah metadata partitur',
              updater: (s) => ({ ...s, ...patch }),
            })
          }
          onRequestChangeLaras={handleRequestLarasChange}
          onClose={() => setShowHeaderModal(false)}
        />
      )}

      {mixerModalTab && (
        <MixerPerangkatModal
          initialTab={mixerModalTab}
          score={score}
          mixer={mixer}
          tuning={tuning}
          dictionary={prefs.kamusPemutaran}
          perangkatList={perangkatList}
          activePerangkatId={activePerangkatId}
          nadaDasar={score.nadaDasar}
          webMidiOutEnabled={webMidiOutEnabled}
          onToggleWebMidiOut={setWebMidiOutEnabled}
          onChangeMixerChannel={(inst, patch) => {
            setMixer((prev) => ({
              ...prev,
              [inst]: { ...getMixerChannelState(prev, inst), ...patch },
            }));
          }}
          onResetMixer={() =>
            setMixer(JSON.parse(JSON.stringify(DEFAULT_MIXER_STATE)) as MixerStateMap)
          }
          onSaveTuning={(nextTuning, activeProfile) => {
            setTuning(nextTuning);
            saveTuning(nextTuning);
            if (activeProfile) {
              setActivePerangkatId(activeProfile.id);
              setPerangkatList((prev) => {
                const exists = prev.some((p) => p.id === activeProfile.id);
                const nextList = exists
                  ? prev.map((p) => (p.id === activeProfile.id ? activeProfile : p))
                  : [activeProfile, ...prev];
                savePerangkatProfiles(nextList);
                return nextList;
              });
            }
          }}
          onUpdateDictionary={(nextDict) =>
            handleUpdatePrefs({ kamusPemutaran: nextDict })
          }
          onClose={() => setMixerModalTab(null)}
        />
      )}

      {showCommandSearch && (
        <CommandSearchModal
          commands={commandPaletteItems}
          onClose={() => setShowCommandSearch(false)}
        />
      )}

      {showHelpModal && <HelpModal onClose={() => setShowHelpModal(false)} />}

      {larasSwitchConflicts && (
        <LarasSwitchModal
          disallowedNotes={larasSwitchConflicts}
          onReplaceNearest={() => {
            dispatch({
              type: 'UPDATE_SCORE_DIRECT',
              label: 'Ganti laras ke Sléndro (ganti nada terdekat)',
              updater: (s) => convertPelogToSlendro(s, 'replace'),
            });
            setLarasSwitchConflicts(null);
          }}
          onKeepMarkedRed={() => {
            dispatch({
              type: 'UPDATE_SCORE_DIRECT',
              label: 'Ganti laras ke Sléndro (tandai merah)',
              updater: (s) => convertPelogToSlendro(s, 'keep'),
            });
            setLarasSwitchConflicts(null);
          }}
          onCancel={() => setLarasSwitchConflicts(null)}
        />
      )}

      {showFindReplace && (
        <FindReplaceModal
          score={score}
          onJumpToCell={(addr) => dispatch({ type: 'SET_ACTIVE_CELL', address: addr })}
          onReplaceModifier={(fromMod, toMod, onlyActive) =>
            dispatch({
              type: 'REPLACE_MODIFIER',
              fromMod,
              toMod,
              onlyActiveSection: onlyActive,
            })
          }
          onClose={() => setShowFindReplace(false)}
        />
      )}

      {showGotoGatra && (
        <GotoGatraModal
          score={score}
          initialBagianIdx={activeCell.bagianIdx}
          onGo={(bagianIdx, gatraIdx) =>
            dispatch({
              type: 'SET_ACTIVE_CELL',
              address: {
                bagianIdx,
                instrumenIdx: activeCell.instrumenIdx,
                gatraIdx,
                selIdx: 0,
                barisTangan: 'kanan',
              },
            })
          }
          onClose={() => setShowGotoGatra(false)}
        />
      )}

      {showClipboardImport && (
        <ClipboardImportModal
          score={score}
          onInsertCells={(cells) => {
            if (currentPage !== 'editor') {
              const newScore = createBlankScore({
                judul: 'Tempel Teks Not',
                notasi: 'kepatihan',
                laras: score.laras,
                pathet: score.pathet,
                kertas: score.kertas,
              });
              const gatras = [];
              for (let i = 0; i < cells.length; i += 4) {
                const g = createEmptyGatra();
                for (let s = 0; s < 4; s += 1) {
                  if (cells[i + s]) g.sel[s] = cells[i + s];
                }
                gatras.push(g);
              }
              newScore.bagian[0].instrumen[0].gatra = gatras.length > 0 ? gatras : [createEmptyGatra()];
              rawDispatch({ type: 'LOAD_SCORE', score: newScore });
              setCurrentPage('editor');
            } else {
              dispatch({ type: 'INSERT_PARSED_CELLS', cells });
            }
          }}
          onClose={() => setShowClipboardImport(false)}
        />
      )}

      {showMotifModal && (
        <MotifLibraryModal
          motifs={motifs}
          onSaveCurrentGatraAsMotif={handleSaveCurrentGatraAsMotif}
          onInsertMotif={(m) => dispatch({ type: 'INSERT_MOTIF_GATRA', gatra: m.gatra })}
          onDeleteMotif={handleDeleteMotif}
          onClose={() => setShowMotifModal(false)}
        />
      )}

      {showShortcutsModal && (
        <ShortcutsModal
          shortcuts={prefs.pintasan}
          onUpdateShortcuts={handleUpdateShortcuts}
          onClose={() => setShowShortcutsModal(false)}
        />
      )}

      {showPrintPreview && (
        <PrintPreviewModal
          score={score}
          onUpdatePaper={(patch) =>
            dispatch({
              type: 'UPDATE_SCORE_DIRECT',
              label: 'Atur tata letak cetak',
              updater: (s) => ({ ...s, ...patch }),
            })
          }
          onPrintNow={() => {
            if (!hasValidationErrors) window.print();
          }}
          onClose={() => setShowPrintPreview(false)}
        />
      )}

      {showMacroModal && (
        <MacroModal
          macros={macros}
          onPlayMacro={(m) => {
            const count = replayMacroOnSelection(m, dispatch);
            rawDispatch({
              type: 'SET_TOAST',
              toast: { type: 'info', message: `Makro "${m.nama}" dijalankan (${count} langkah).` },
            });
          }}
          onDeleteMacro={(id) => {
            const next = macros.filter((m) => m.id !== id);
            setMacros(next);
            try {
              window.localStorage.setItem(MACROS_STORAGE_KEY, JSON.stringify(next));
            } catch {
              // Abaikan
            }
          }}
          onClose={() => setShowMacroModal(false)}
        />
      )}

      {insertTextKind && (
        <InsertTextModal
          jenis={insertTextKind}
          onSave={(isi) => dispatch({ type: 'INSERT_TEKS', isi, jenis: insertTextKind })}
          onClose={() => setInsertTextKind(null)}
        />
      )}

      {tourStep !== null && (
        <TourOverlay
          step={tourStep}
          onNext={() => setTourStep((s) => (s === null ? 0 : s + 1))}
          onClose={() => {
            markTourCompleted(true);
            setTourStep(null);
          }}
        />
      )}

      <DownloadCenterModal
        isOpen={showDownloadCenter}
        onClose={() => setShowDownloadCenter(false)}
        projectsCount={projectsForHome.length}
        motifsCount={motifs.length}
        snapshotsCount={loadScoreSnapshots().length}
        perangkatCount={perangkatList.length}
        studioState={{
          scores: projectsForHome,
          customPacks,
          perangkat: perangkatList,
          motifs,
          tuning,
          preferences: prefs,
        }}
        onRestoreStudioArchive={async (archive) => {
          if (archive.customPacks.length > 0) {
            setCustomPacks(archive.customPacks);
          }
          if (archive.perangkat.length > 0) {
            setPerangkatList(archive.perangkat);
            savePerangkatProfiles(archive.perangkat);
          }
          if (archive.motifs.length > 0) {
            setMotifs(archive.motifs);
            saveMotifs(archive.motifs);
          }
          if (archive.tuning) {
            setTuning(archive.tuning);
            saveTuning(archive.tuning);
          }
          if (archive.preferences) {
            handleUpdatePrefs(archive.preferences);
          }
          if (archive.scores.length > 0) {
            let savedProjects: Score[] = [];
            for (const archiveScore of archive.scores) {
              const result = await saveProjectLocally(archiveScore);
              savedProjects = result.data;
            }
            setGuestProjects(savedProjects);
            stopPlayback();
            skipNextAutoSaveRef.current = true;
            rawDispatch({ type: 'LOAD_SCORE', score: archive.scores[0] });
          }
        }}
        onNotify={(type, message) =>
          rawDispatch({ type: 'SET_TOAST', toast: { type, message } })
        }
        onAfterRestore={(res, mode, summary) => {
          setGuestProjects(res.projects);
          setPrefs(res.preferences);
          setTuning(res.tuning);
          setPerangkatList(res.perangkat);
          if (res.perangkat[0]) setActivePerangkatId(res.perangkat[0].id);
          setMotifs(res.motifs);
          setFavoriteSymbols(res.favorites);
          setFloatingPadState(res.floatingPad);
          setMacros(res.macros);
          setPinnedActions(res.pinnedActions);
          setInstalledFonts(res.fonts);
          if (res.fonts.length > 0) setUseNativeFont(true);
          if (res.activeScore) {
            stopPlayback();
            localFileHandleRef.current = null;
            setLocalFileName(null);
            skipNextAutoSaveRef.current = true;
            rawDispatch({ type: 'LOAD_SCORE', score: res.activeScore });
            setSnapshots(res.snapshots.filter((s) => s.scoreId === res.activeScore!.id));
          } else {
            setSnapshots([]);
          }
          rawDispatch({
            type: 'SET_TOAST',
            toast: {
              type: 'info',
              message: `Cadangan berhasil dipulihkan (${
                mode === 'merge' ? 'Digabungkan' : 'Diganti penuh'
              }): ${summary.projectCount} partitur, ${summary.fontCount} font.`,
            },
          });
        }}
      />

      {showQuickStart && (
        <QuickStartModal
          recentScores={projectsForHome}
          defaultNotasi={prefs.notasiDefault}
          defaultLaras={prefs.larasDefault}
          defaultPathet={prefs.pathetDefault}
          defaultTempo={prefs.tempoDefault}
          defaultPaper={prefs.kertasDefault}
          onCreateScore={(newScore) => {
            stopPlayback();
            setReadOnlyShare(false);
            localFileHandleRef.current = null;
            setLocalFileName(null);
            rawDispatch({ type: 'LOAD_SCORE', score: newScore });
            setCurrentPage('editor');
          }}
          onOpenScore={(proj) => {
            stopPlayback();
            setReadOnlyShare(false);
            localFileHandleRef.current = null;
            setLocalFileName(null);
            skipNextAutoSaveRef.current = true;
            rawDispatch({ type: 'LOAD_SCORE', score: proj });
            setCurrentPage('editor');
          }}
          onOpenLocalFile={() => void handleOpenFromComputer()}
          onImportJsonFile={(f) => void handleImportJsonFile(f)}
          onImportMidiFile={(f) => void handleImportMidiFile(f)}
          onOpenClipboardImport={() => setShowClipboardImport(true)}
          onOpenDownloadCenter={() => setShowDownloadCenter(true)}
          onOpenWorksheetCreator={() => setShowWorksheetModal(true)}
          onClose={() => setShowQuickStart(false)}
        />
      )}

      {showEngravingModal && (
        <EngravingHouseStyleModal
          score={score}
          prefs={prefs}
          onUpdateScore={(patch, label) =>
            dispatch({
              type: 'UPDATE_SCORE_DIRECT',
              label: label ?? 'Ubah aturan tata letak',
              updater: (s) => ({ ...s, ...patch }),
            })
          }
          onUpdatePrefs={handleUpdatePrefs}
          onNotify={(type, message) =>
            rawDispatch({ type: 'SET_TOAST', toast: { type, message } })
          }
          onClose={() => setShowEngravingModal(false)}
        />
      )}

      {showWorksheetModal && (
        <WorksheetModal
          defaultLaras={prefs.larasDefault}
          onCreateWorksheet={(wsScore) => {
            stopPlayback();
            setReadOnlyShare(false);
            localFileHandleRef.current = null;
            setLocalFileName(null);
            rawDispatch({ type: 'LOAD_SCORE', score: wsScore });
            setCurrentPage('editor');
          }}
          onClose={() => setShowWorksheetModal(false)}
        />
      )}

      {biramaModalTarget && (
        <ManualBiramaPopover
          scope={biramaModalTarget.scope}
          initialSpec={(() => {
            if (biramaModalTarget.scope === 'section') {
              const sec = score.bagian[biramaModalTarget.bagianIdx ?? activeCell.bagianIdx];
              return sec?.biramaOverride ?? resolveEffectiveTimeSignature(score);
            }
            if (biramaModalTarget.scope === 'gatra') {
              const bIdx = biramaModalTarget.bagianIdx ?? activeCell.bagianIdx;
              const gIdx = biramaModalTarget.gatraIdx ?? activeCell.gatraIdx;
              const sec = score.bagian[bIdx];
              const gtr = sec?.instrumen[activeCell.instrumenIdx]?.gatra[gIdx];
              return resolveEffectiveTimeSignature(score, sec, gtr);
            }
            return score.biramaSpec ?? parseTimeSignatureString(score.birama ?? DEFAULT_TIME_SIGNATURE.pembilang + '/' + DEFAULT_TIME_SIGNATURE.penyebut);
          })()}
          hasOverride={
            biramaModalTarget.scope === 'section'
              ? Boolean(
                  score.bagian[biramaModalTarget.bagianIdx ?? activeCell.bagianIdx]?.biramaOverride
                )
              : biramaModalTarget.scope === 'gatra'
              ? Boolean(
                  score.bagian[biramaModalTarget.bagianIdx ?? activeCell.bagianIdx]?.instrumen[
                    activeCell.instrumenIdx
                  ]?.gatra[biramaModalTarget.gatraIdx ?? activeCell.gatraIdx]?.biramaOverride
                )
              : false
          }
          onClearOverride={() => {
            if (biramaModalTarget.scope === 'section') {
              const bIdx = biramaModalTarget.bagianIdx ?? activeCell.bagianIdx;
              dispatch({
                type: 'UPDATE_SCORE_DIRECT',
                label: 'Hapus birama khusus bagian',
                updater: (s) => ({
                  ...s,
                  bagian: s.bagian.map((b, bi) =>
                    bi === bIdx ? { ...b, biramaOverride: undefined } : b
                  ),
                }),
              });
            } else if (biramaModalTarget.scope === 'gatra') {
              const bIdx = biramaModalTarget.bagianIdx ?? activeCell.bagianIdx;
              const gIdx = biramaModalTarget.gatraIdx ?? activeCell.gatraIdx;
              dispatch({
                type: 'UPDATE_SCORE_DIRECT',
                label: 'Hapus birama khusus gatra',
                updater: (s) => ({
                  ...s,
                  bagian: s.bagian.map((b, bi) =>
                    bi === bIdx
                      ? {
                          ...b,
                          instrumen: b.instrumen.map((ins) => ({
                            ...ins,
                            gatra: ins.gatra.map((g, gi) =>
                              gi === gIdx ? { ...g, biramaOverride: undefined } : g
                            ),
                          })),
                        }
                      : b
                  ),
                }),
              });
            }
          }}
          onApply={(spec, resizeCells) => {
            if (
              biramaModalTarget.scope === 'section' &&
              biramaModalTarget.bagianIdx !== undefined &&
              biramaModalTarget.bagianIdx !== activeCell.bagianIdx
            ) {
              dispatch({
                type: 'SET_ACTIVE_CELL',
                address: {
                  ...activeCell,
                  bagianIdx: biramaModalTarget.bagianIdx,
                  gatraIdx: 0,
                  selIdx: 0,
                },
              });
            } else if (
              biramaModalTarget.scope === 'gatra' &&
              (biramaModalTarget.bagianIdx !== undefined || biramaModalTarget.gatraIdx !== undefined)
            ) {
              dispatch({
                type: 'SET_ACTIVE_CELL',
                address: {
                  ...activeCell,
                  bagianIdx: biramaModalTarget.bagianIdx ?? activeCell.bagianIdx,
                  gatraIdx: biramaModalTarget.gatraIdx ?? activeCell.gatraIdx,
                  selIdx: 0,
                },
              });
            }
            dispatch({
              type: 'SET_TIME_SIGNATURE',
              spec,
              scope: biramaModalTarget.scope,
              resizeCells,
            });
          }}
          onClose={() => setBiramaModalTarget(null)}
        />
      )}

      {showCustomStudio && (
        <CustomNotationModal
          packs={customPacks}
          onSavePacks={setCustomPacks}
          onInsertGlyph={(glyphId, attachToActiveNote) => {
            const pack = customPacks.find((p) => p.glyphs.some((g) => g.id === glyphId));
            const glyph = pack?.glyphs.find((g) => g.id === glyphId);
            if (!pack || !glyph) return;
            if (attachToActiveNote) {
              dispatch({
                type: 'UPDATE_SELECTED_NOTE_PROPS',
                patch: { customGlyph: { packId: pack.id, glyphId: glyph.id } },
              });
            } else {
              dispatch({
                type: 'INSERT_CUSTOM_GLYPH',
                packId: pack.id,
                glyphId: glyph.id,
                kode: glyph.kode,
                pack,
              });
            }
          }}
          onEmbedPackInScore={(pack) =>
            dispatch({
              type: 'UPDATE_SCORE_DIRECT',
              label: `Sematkan paket simbol "${pack.nama}"`,
              updater: (s) => {
                const existing = s.embeddedCustomPacks ?? [];
                const idx = existing.findIndex((p) => p.id === pack.id);
                const next =
                  idx >= 0
                    ? existing.map((p, i) => (i === idx ? pack : p))
                    : [...existing, pack];
                return { ...s, embeddedCustomPacks: next };
              },
            })
          }
          onNotify={(type, msg) =>
            rawDispatch({ type: 'SET_TOAST', toast: { type, message: msg } })
          }
          onClose={() => setShowCustomStudio(false)}
        />
      )}

      {instrumentPickerState?.isOpen && (() => {
        const pickerSection =
          score.bagian[instrumentPickerState.bagianIdx] ?? score.bagian[0];
        return (
          <InstrumentSelectorModal
            mode={instrumentPickerState.mode}
            tracks={pickerSection?.instrumen ?? []}
            targetTrackIdx={instrumentPickerState.instrumenIdx}
            activeSectionLabel={pickerSection?.label}
            hasMultipleSections={score.bagian.length > 1}
            onChangeMode={(mode) =>
              setInstrumentPickerState((prev) => (prev ? { ...prev, mode } : null))
            }
            onChangeTargetTrackIdx={(idx) =>
              setInstrumentPickerState((prev) =>
                prev ? { ...prev, instrumenIdx: idx } : null
              )
            }
            onRemoveTrack={(idx) =>
              dispatch({
                type: 'REMOVE_INSTRUMENT',
                bagianIdx: instrumentPickerState.bagianIdx,
                instrumenIdx: idx,
              })
            }
            onSelectInstrument={(jenis, catalogInstrumentId, applyToAllSections) => {
              if (instrumentPickerState.mode === 'replace') {
                dispatch({
                  type: 'CHANGE_INSTRUMENT_TYPE',
                  bagianIdx: instrumentPickerState.bagianIdx,
                  instrumenIdx: instrumentPickerState.instrumenIdx,
                  nextType: jenis,
                  catalogInstrumentId,
                  applyToAllSections,
                });
                rawDispatch({
                  type: 'SET_TOAST',
                  toast: { type: 'info', message: 'Instrumen track berhasil diganti.' },
                });
              } else {
                dispatch({
                  type: 'ADD_INSTRUMENT',
                  bagianIdx: instrumentPickerState.bagianIdx,
                  jenis,
                  catalogInstrumentId,
                });
              }
            }}
            onClose={() => setInstrumentPickerState(null)}
          />
        );
      })()}
      </Suspense>

      <OfflineIndicator />

      {currentPage === 'editor' && (
        <MobileSelectionToolbar
          visible={mobileToolbarVisible}
          selectionCount={selectionCount}
          unitLabel={resolveNotationContext(score, activeCell.bagianIdx).terms.unitSingular}
          onCopy={() => {
            dispatch({ type: 'COPY_SELECTION' });
            dispatch({
              type: 'SET_TOAST',
              toast: { type: 'info', message: 'Nada tersalin ke papan klip' },
            });
          }}
          onCut={() => {
            dispatch({ type: 'CUT_SELECTION' });
            dispatch({
              type: 'SET_TOAST',
              toast: { type: 'info', message: 'Nada dipotong ke papan klip' },
            });
          }}
          onPaste={() => {
            dispatch({ type: 'PASTE_AT_ACTIVE', mode: pasteMode });
            dispatch({
              type: 'SET_TOAST',
              toast: { type: 'info', message: 'Nada ditempel dari papan klip' },
            });
          }}
          onDelete={() => {
            dispatch({ type: 'DELETE_SELECTION' });
            dispatch({
              type: 'SET_TOAST',
              toast: { type: 'info', message: 'Isi sel terpilih dihapus' },
            });
          }}
          onRemoveGatra={() => {
            dispatch({
              type: 'REMOVE_GATRA',
              bagianIdx: activeCell.bagianIdx,
              instrumenIdx: activeCell.instrumenIdx,
              gatraIdx: activeCell.gatraIdx,
            });
            setMobileToolbarVisible(false);
          }}
          onCopyGatra={() => dispatch({ type: 'COPY_GATRA' })}
          onPasteGatra={() => dispatch({ type: 'PASTE_GATRA_AFTER' })}
          onSelectAll={() => {
            dispatch({ type: 'SELECT_ALL_TRACK' });
            setMobileToolbarVisible(true);
          }}
          onSelectGatra={() => {
            dispatch({
              type: 'SELECT_GATRA',
              bagianIdx: activeCell.bagianIdx,
              instrumenIdx: activeCell.instrumenIdx,
              gatraIdx: activeCell.gatraIdx,
              barisTangan: activeCell.barisTangan,
            });
            setMobileToolbarVisible(true);
          }}
          onSelectBlock={() => {
            const ins = score.bagian[activeCell.bagianIdx]?.instrumen[activeCell.instrumenIdx];
            if (!ins) return;
            const startG =
              activeCell.gatraIdx % 2 === 0
                ? activeCell.gatraIdx
                : Math.max(0, activeCell.gatraIdx - 1);
            const endG = Math.min(ins.gatra.length - 1, startG + 1);
            dispatch({
              type: 'SET_CELL_RANGE_SELECTION',
              anchor: { ...activeCell, gatraIdx: startG, selIdx: 0 },
              focus: {
                ...activeCell,
                gatraIdx: endG,
                selIdx: (ins.gatra[endG]?.sel.length ?? 4) - 1,
              },
            });
            setMobileToolbarVisible(true);
          }}
          onOpenPalette={() => {
            setMobileToolbarVisible(false);
            if (typeof window !== 'undefined' && window.innerWidth < 1024) {
              setMobileDrawer('palette');
            } else {
              setPaletteCollapsed(false);
            }
          }}
          onClose={() => setMobileToolbarVisible(false)}
        />
      )}

      {/* Teks verifikasi tersinkronisasi tidak mengganggu layout — referensi ikon untuk tree-shake */}
      <span className="sr-only">
        {tokenToKridhamardawaRaw({ tipe: 'sela' })}
        {hasCompletedTour() ? '1' : '0'}
        <CheckCircle2 />
      </span>
    </div>
  );
}
