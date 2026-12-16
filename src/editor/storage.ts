import {
  AppPage,
  EditorPreferences,
  MotifItem,
  PerangkatProfile,
  Score,
  ScoreVersionSnapshot,
  TuningMap,
} from '../model/types';
import { migrateScoreToCurrentVersion } from '../model/migration';
import { DEFAULT_TUNING } from '../notasi/tuning';
import {
  deleteFontFromDb,
  loadSavedFontsFromDb,
  registerFontBufferInBrowser,
  saveFontToDb,
  StoredFontRecord,
} from '../notasi/fontLoader';
import { SavedMacro } from './macros';
import { idbClearProjects, idbDeleteProject, idbGetAllProjects, idbGetKv, idbPutKv, idbPutProject } from './localDb';

const KEYS = {
  projects: 'tamu:laras_etam_projects_v3',
  activeId: 'tamu:laras_etam_active_id_v3',
  activePage: 'tamu:laras_etam_active_page_v1',
  prefs: 'tamu:laras_etam_prefs_v3',
  tuning: 'tamu:laras_etam_tuning_v3',
  perangkat: 'tamu:laras_etam_perangkat_v3',
  motifs: 'tamu:laras_etam_motifs_v3',
  favorites: 'tamu:laras_etam_favs_v3',
  floatingPad: 'tamu:laras_etam_floating_pad_v3',
  snapshots: 'tamu:laras_etam_snapshots_v3',
  tourDone: 'tamu:laras_etam_tour_done_v3',
  macros: 'tamu:laras_etam_macros_v3',
  pinned: 'tamu:laras_etam_pinned_v3',
  dirtyProjects: 'tamu:laras_etam_dirty_projects_v1',
  dirtySettings: 'tamu:laras_etam_dirty_settings_v1',
};

export interface FloatingPadState {
  isOpen: boolean;
  x: number;
  y: number;
  tab: 'nada' | 'kolotomik' | 'kendhang' | 'penanda' | 'vokal' | 'transformasi';
}

export function getDefaultPreferences(): EditorPreferences {
  return {
    tema: 'dark',
    saatMulai: 'beranda',
    notasiDefault: 'kepatihan',
    larasDefault: 'pelog',
    pathetDefault: 'nem',
    tempoDefault: 60,
    kertasDefault: 'A4',
    zoomDefault: 100,
    layoutKeyboard: 'US',
    kualitasAudio: 'standar',
    modeInputDurasi: 'durasiSebelumNada',
    aktifkanSs01: false,
    pengingatLarasBaris: false,
    istirahatPanjangOtomatis: true,
    tampilkanStatusBar: true,
    tampilkanPenandaTersembunyi: false,
    deskTexture: 'klasik',
    posisiGarisDurasi: 'bawah',
    gayaOktaf: 'titik',
    ukuranHurufNotasi: 'sedang',
    pintasan: {
      save: 'Ctrl+S',
      print: 'Ctrl+P',
      findReplace: 'Ctrl+F',
      gotoGatra: 'Ctrl+G',
      focusMode: 'F11',
      playPause: 'Shift+Space',
      stop: 'Escape',
    },
    kamusPemutaran: {
      andheganPauseSec: 1.5,
      iramaMultipliers: {
        I: 1,
        II: 2,
        III: 4,
        IV: 8,
      },
      lambatFactor: 0.78,
      cepatFactor: 1.25,
    },
  };
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadSavedPreferences(): EditorPreferences {
  const def = getDefaultPreferences();
  const saved = readJson<Partial<EditorPreferences>>(KEYS.prefs, {});
  return {
    ...def,
    ...saved,
    pintasan: { ...def.pintasan, ...(saved.pintasan ?? {}) },
    kamusPemutaran: { ...def.kamusPemutaran, ...(saved.kamusPemutaran ?? {}) },
  };
}

export function savePreferences(prefs: EditorPreferences): void {
  writeJson(KEYS.prefs, prefs);
  void idbPutKv(KEYS.prefs, prefs);
}

export function loadSavedProjects(): Score[] {
  const raw = readJson<unknown[]>(KEYS.projects, []);
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => migrateScoreToCurrentVersion(item));
}

export function getLastActiveProjectId(): string | null {
  try {
    return window.localStorage.getItem(KEYS.activeId);
  } catch {
    return null;
  }
}

export function getLastActivePage(): AppPage | null {
  try {
    const val = window.localStorage.getItem(KEYS.activePage);
    if (val && ['home', 'editor', 'account', 'settings', 'about', 'fonttest'].includes(val)) {
      return val as AppPage;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLastActivePage(page: AppPage): void {
  try {
    window.localStorage.setItem(KEYS.activePage, page);
  } catch {
    // Abaikan jika penyimpanan lokal tidak tersedia
  }
}

export async function saveProjectLocally(
  score: Score,
  enforceGuestCap = false
): Promise<{ data: Score[] }> {
  const [idbProjects, localProjects] = await Promise.all([
    idbGetAllProjects(),
    Promise.resolve(loadSavedProjects()),
  ]);
  const merged = new Map<string, Score>();
  idbProjects.forEach((project) => merged.set(project.id, project));
  localProjects.forEach((project) => merged.set(project.id, project));
  const projects = Array.from(merged.values());
  const idx = projects.findIndex((project) => project.id === score.id);
  const next = [...projects];
  if (idx >= 0) {
    next[idx] = score;
  } else {
    next.unshift(score);
    if (enforceGuestCap && next.length > 5) next.length = 5;
  }

  const localStorageSaved = writeJson(KEYS.projects, next);
  try {
    window.localStorage.setItem(KEYS.activeId, score.id);
  } catch {
    // IndexedDB remains the primary store if localStorage is unavailable.
  }

  let indexedDbSaved = false;
  let indexedDbError: unknown;
  try {
    await idbPutProject(score);
    indexedDbSaved = true;
  } catch (error) {
    indexedDbError = error;
  }
  if (!localStorageSaved && !indexedDbSaved) {
    const detail =
      indexedDbError instanceof Error ? ` ${indexedDbError.message}` : '';
    throw new Error(`Partitur tidak dapat disimpan di perangkat.${detail}`);
  }

  return { data: next };
}

export function deleteSavedProject(id: string): Score[] {
  const remaining = loadSavedProjects().filter((p) => p.id !== id);
  writeJson(KEYS.projects, remaining);
  void idbDeleteProject(id);
  return remaining;
}

export function clearGuestProjects(): void {
  try {
    window.localStorage.removeItem(KEYS.projects);
    window.localStorage.removeItem(KEYS.activeId);
    window.localStorage.removeItem(KEYS.dirtyProjects);
    window.localStorage.removeItem(KEYS.dirtySettings);
  } catch {
    // Abaikan
  }
  void idbClearProjects();
}

export type DirtySettingsKind = 'preferences' | 'motifs';

function loadDirtyProjectsByUser(): Record<string, string[]> {
  const raw = readJson<unknown>(KEYS.dirtyProjects, {});
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw).map(([uid, ids]) => [
      uid,
      Array.isArray(ids)
        ? ids.filter((id): id is string => typeof id === 'string' && id.length > 0)
        : [],
    ])
  );
}

export function loadDirtyProjectIds(uid: string): string[] {
  return loadDirtyProjectsByUser()[uid] ?? [];
}

export function markProjectDirty(id: string, uid: string): void {
  if (!id || !uid) return;
  const projectsByUser = loadDirtyProjectsByUser();
  const current = projectsByUser[uid] ?? [];
  projectsByUser[uid] = [id, ...current.filter((item) => item !== id)].slice(0, 100);
  writeJson(KEYS.dirtyProjects, projectsByUser);
}

export function clearProjectDirty(id: string, uid: string): void {
  if (!id || !uid) return;
  const projectsByUser = loadDirtyProjectsByUser();
  projectsByUser[uid] = (projectsByUser[uid] ?? []).filter((item) => item !== id);
  if (projectsByUser[uid].length === 0) delete projectsByUser[uid];
  writeJson(KEYS.dirtyProjects, projectsByUser);
}

export function loadDirtySettingsFlags(): Record<DirtySettingsKind, boolean> {
  const raw = readJson<Partial<Record<DirtySettingsKind, boolean>>>(KEYS.dirtySettings, {});
  return {
    preferences: Boolean(raw.preferences),
    motifs: Boolean(raw.motifs),
  };
}

export function setDirtySettingsFlag(kind: DirtySettingsKind, dirty: boolean): void {
  const current = loadDirtySettingsFlags();
  writeJson(KEYS.dirtySettings, { ...current, [kind]: dirty });
}

export function clearAllDirtyQueues(): void {
  writeJson(KEYS.dirtyProjects, []);
  writeJson(KEYS.dirtySettings, { preferences: false, motifs: false });
}

export function loadSavedTuning(): TuningMap {
  return readJson<TuningMap>(KEYS.tuning, DEFAULT_TUNING);
}

export function saveTuning(tuning: TuningMap): void {
  writeJson(KEYS.tuning, tuning);
  void idbPutKv(KEYS.tuning, tuning);
}

export function loadPerangkatProfiles(): PerangkatProfile[] {
  const def: PerangkatProfile[] = [
    {
      id: 'ratan',
      nama: 'Perangkat Bawaan (Kepatihan Standar)',
      keterangan: 'Penyelarasan awal laras Sléndro & Pélog standar digital.',
      tuning: DEFAULT_TUNING,
      diperbarui: new Date().toISOString(),
    },
  ];
  const saved = readJson<PerangkatProfile[]>(KEYS.perangkat, def);
  return saved.length > 0 ? saved : def;
}

export function savePerangkatProfiles(list: PerangkatProfile[]): void {
  writeJson(KEYS.perangkat, list);
  void idbPutKv(KEYS.perangkat, list);
}

export function loadSavedMotifs(): MotifItem[] {
  return readJson<MotifItem[]>(KEYS.motifs, []);
}

export function saveMotifs(list: MotifItem[]): void {
  writeJson(KEYS.motifs, list);
  void idbPutKv(KEYS.motifs, list);
}

export function loadSymbolFavorites(): string[] {
  return readJson<string[]>(KEYS.favorites, ['N', 'P', 'G', 'J', 'K']);
}

export function saveSymbolFavorites(favs: string[]): void {
  writeJson(KEYS.favorites, favs);
  void idbPutKv(KEYS.favorites, favs);
}

export function loadFloatingPadState(): FloatingPadState {
  return readJson<FloatingPadState>(KEYS.floatingPad, {
    isOpen: false,
    x: 40,
    y: 120,
    tab: 'nada',
  });
}

export function saveFloatingPadState(pad: FloatingPadState): void {
  writeJson(KEYS.floatingPad, pad);
  void idbPutKv(KEYS.floatingPad, pad);
}

export function loadScoreSnapshots(scoreId?: string): ScoreVersionSnapshot[] {
  const all = readJson<ScoreVersionSnapshot[]>(KEYS.snapshots, []);
  if (!scoreId) return all;
  return all.filter((s) => s.scoreId === scoreId);
}

export function saveScoreSnapshot(snap: ScoreVersionSnapshot): ScoreVersionSnapshot[] {
  const all = loadScoreSnapshots();
  const next = [snap, ...all].slice(0, 50);
  writeJson(KEYS.snapshots, next);
  return next.filter((s) => s.scoreId === snap.scoreId);
}

export function deleteScoreSnapshot(snapId: string, scoreId: string): ScoreVersionSnapshot[] {
  const next = loadScoreSnapshots().filter((s) => s.id !== snapId);
  writeJson(KEYS.snapshots, next);
  return next.filter((s) => s.scoreId === scoreId);
}

export function hasCompletedTour(): boolean {
  return readJson<boolean>(KEYS.tourDone, false);
}

export function markTourCompleted(done: boolean): void {
  writeJson(KEYS.tourDone, done);
}

export async function hydrateWorkspaceFromIdb(): Promise<{
  projects: Score[];
  activeId: string | null;
  prefs: EditorPreferences | null;
  tuning: TuningMap | null;
  perangkat: PerangkatProfile[] | null;
  motifs: MotifItem[] | null;
  favorites: string[] | null;
  floatingPad: FloatingPadState | null;
}> {
  const [projects, prefs, tuning, perangkat, motifs, favorites, floatingPad] = await Promise.all([
    idbGetAllProjects(),
    idbGetKv<EditorPreferences>(KEYS.prefs),
    idbGetKv<TuningMap>(KEYS.tuning),
    idbGetKv<PerangkatProfile[]>(KEYS.perangkat),
    idbGetKv<MotifItem[]>(KEYS.motifs),
    idbGetKv<string[]>(KEYS.favorites),
    idbGetKv<FloatingPadState>(KEYS.floatingPad),
  ]);
  return {
    projects,
    activeId: getLastActiveProjectId(),
    prefs,
    tuning,
    perangkat,
    motifs,
    favorites,
    floatingPad,
  };
}

export interface FullWorkspaceBackup {
  format: 'laras-etam-workspace-backup-v1';
  exportedAt: string;
  projects: Score[];
  activeScoreId: string | null;
  preferences: EditorPreferences;
  tuning: TuningMap;
  perangkat: PerangkatProfile[];
  motifs: MotifItem[];
  favorites: string[];
  floatingPad: FloatingPadState;
  snapshots: ScoreVersionSnapshot[];
  macros: SavedMacro[];
  pinnedActions: string[];
  fonts: Array<{
    id: string;
    name: string;
    weight: '400' | '700';
    sizeBytes: number;
    uploadedAt: string;
    base64: string;
  }>;
}

function bufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToBuffer(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function exportFullWorkspaceBackup(): Promise<FullWorkspaceBackup> {
  const idbProjects = await idbGetAllProjects();
  const lsProjects = loadSavedProjects();
  const map = new Map<string, Score>();
  lsProjects.forEach((p) => map.set(p.id, p));
  idbProjects.forEach((p) => map.set(p.id, p));

  const fonts = await loadSavedFontsFromDb();
  return {
    format: 'laras-etam-workspace-backup-v1',
    exportedAt: new Date().toISOString(),
    projects: Array.from(map.values()),
    activeScoreId: getLastActiveProjectId(),
    preferences: loadSavedPreferences(),
    tuning: loadSavedTuning(),
    perangkat: loadPerangkatProfiles(),
    motifs: loadSavedMotifs(),
    favorites: loadSymbolFavorites(),
    floatingPad: loadFloatingPadState(),
    snapshots: loadScoreSnapshots(),
    macros: readJson<SavedMacro[]>(KEYS.macros, []),
    pinnedActions: readJson<string[]>(KEYS.pinned, ['undo', 'redo', 'gatra', 'section', 'mixer']),
    fonts: fonts.map((f) => ({
      id: f.id,
      name: f.name,
      weight: f.weight,
      sizeBytes: f.sizeBytes,
      uploadedAt: f.uploadedAt,
      base64: bufferToBase64(f.buffer),
    })),
  };
}

export async function restoreFullWorkspaceBackup(
  rawText: string,
  mode: 'replace' | 'merge'
): Promise<{
  restored: {
    projects: Score[];
    activeScore: Score | null;
    preferences: EditorPreferences;
    tuning: TuningMap;
    perangkat: PerangkatProfile[];
    motifs: MotifItem[];
    favorites: string[];
    floatingPad: FloatingPadState;
    snapshots: ScoreVersionSnapshot[];
    macros: SavedMacro[];
    pinnedActions: string[];
    fonts: StoredFontRecord[];
  };
  summary: { projectCount: number; fontCount: number };
}> {
  const parsed = JSON.parse(rawText) as Partial<FullWorkspaceBackup>;
  if (parsed.format !== 'laras-etam-workspace-backup-v1' || !Array.isArray(parsed.projects)) {
    throw new Error('Berkas cadangan terpadu Laras Etam tidak valid.');
  }

  const incomingProjects = parsed.projects.map((p) => migrateScoreToCurrentVersion(p));
  let finalProjects: Score[];
  if (mode === 'replace') {
    await idbClearProjects();
    finalProjects = incomingProjects;
  } else {
    const existing = await idbGetAllProjects();
    const map = new Map<string, Score>();
    existing.forEach((p) => map.set(p.id, p));
    incomingProjects.forEach((p) => map.set(p.id, p));
    finalProjects = Array.from(map.values());
  }

  writeJson(KEYS.projects, finalProjects.slice(0, 50));
  for (const p of finalProjects) {
    await idbPutProject(p);
  }

  const preferences = { ...getDefaultPreferences(), ...(parsed.preferences ?? {}) };
  const tuning = parsed.tuning ?? loadSavedTuning();
  const perangkat = parsed.perangkat ?? loadPerangkatProfiles();
  const motifs = parsed.motifs ?? loadSavedMotifs();
  const favorites = parsed.favorites ?? loadSymbolFavorites();
  const floatingPad = parsed.floatingPad ?? loadFloatingPadState();
  const snapshots = parsed.snapshots ?? [];
  const macros = parsed.macros ?? [];
  const pinnedActions = parsed.pinnedActions ?? ['undo', 'redo', 'gatra', 'section', 'mixer'];

  savePreferences(preferences);
  saveTuning(tuning);
  savePerangkatProfiles(perangkat);
  saveMotifs(motifs);
  saveSymbolFavorites(favorites);
  saveFloatingPadState(floatingPad);
  writeJson(KEYS.snapshots, snapshots);
  writeJson(KEYS.macros, macros);
  writeJson(KEYS.pinned, pinnedActions);

  if (mode === 'replace') {
    const oldFonts = await loadSavedFontsFromDb();
    for (const f of oldFonts) await deleteFontFromDb(f.id);
  }
  const restoredFonts: StoredFontRecord[] = [];
  for (const f of parsed.fonts ?? []) {
    const buf = base64ToBuffer(f.base64);
    const rec: StoredFontRecord = {
      id: f.id,
      name: f.name,
      weight: f.weight,
      sizeBytes: f.sizeBytes,
      uploadedAt: f.uploadedAt,
      buffer: buf,
    };
    await saveFontToDb(rec);
    try {
      await registerFontBufferInBrowser(buf.slice(0), f.weight);
    } catch {
      // Abaikan
    }
    restoredFonts.push(rec);
  }

  const activeScore =
    finalProjects.find((p) => p.id === parsed.activeScoreId) ?? finalProjects[0] ?? null;

  return {
    restored: {
      projects: finalProjects,
      activeScore,
      preferences,
      tuning,
      perangkat,
      motifs,
      favorites,
      floatingPad,
      snapshots,
      macros,
      pinnedActions,
      fonts: restoredFonts,
    },
    summary: {
      projectCount: finalProjects.length,
      fontCount: restoredFonts.length,
    },
  };
}
