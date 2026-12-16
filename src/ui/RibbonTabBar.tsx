import { useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUpDown,
  Award,
  BookOpen,
  CheckSquare,
  ClipboardPaste,
  Columns,
  Compass,
  Copy,
  Eye,
  FileAudio,
  FileCode,
  FilePlus2,
  FlipHorizontal2,
  FolderOpen,
  Grid,
  HelpCircle,
  History,
  Image,
  Keyboard,
  Layers,
  Maximize2,
  Mic2,
  MinusSquare,
  Music,
  PanelRight,
  Play,
  Plus,
  PlusSquare,
  Printer,
  Redo2,
  RotateCw,
  Ruler,
  Save,
  Scissors,
  Search,
  Sliders,
  Sparkles,
  Square,
  SunMedium,
  Trash2,
  Type,
  Undo2,
  Wand2,
} from 'lucide-react';
import {
  DeskTexture,
  LayerNumber,
  NotationMode,
  Score,
} from '../model/types';
import { resolveNotationContext } from '../model/notationContext';
import { PAPER_OPTIONS } from '../model/paper';
import { formatShortcutForOS } from '../notasi/platform';
import { KridhamardawaSvgGlyph } from '../notasi/KridhamardawaGlyph';
import { CanvasViewMode } from '../render/ScoreCanvas';

type RibbonTabId =
  | 'berkas'
  | 'beranda'
  | 'masukan_notasi'
  | 'tanda_simbol'
  | 'teks_keterangan'
  | 'pemutaran_musik'
  | 'tata_letak'
  | 'tinjauan_revisi'
  | 'tampilan_kerja';

interface RibbonTabBarProps {
  score: Score;
  activeSectionIdx?: number;
  activeInputMode: NotationMode;
  activeLayer: LayerNumber;
  sibeliusNoteInput?: boolean;
  lockedDuration?: 'none' | 'J' | 'K' | 'L' | 'U2';
  onToggleSibeliusMode?: () => void;
  onSetSibeliusDuration?: (digit: 1 | 2 | 3 | 4 | 5 | 6 | 7) => void;
  canUndo: boolean;
  canRedo: boolean;
  pasteMode: 'overwrite' | 'insert';
  viewMode: CanvasViewMode;
  zoomPercent: number;
  focusMode: boolean;
  inspectorOpen: boolean;
  isPlaying: boolean;
  midiConnected: boolean;
  macroRecording: boolean;
  hasMacros: boolean;
  layerFilter: 'all' | LayerNumber;
  hideEmptyTracks: boolean;
  showVirtualKeyboard: boolean;
  navigatorOpen: boolean;
  showHandles: boolean;
  deskTexture: DeskTexture;
  pinnedActions: string[];
  onTogglePinAction: (id: string) => void;
  onOpenQuickStart: () => void;
  onOpenEngraving: () => void;
  onToggleNavigator: () => void;
  onToggleShowHandles: () => void;
  onChangeDeskTexture: (d: DeskTexture) => void;
  onOpenWorksheet: () => void;
  onChangeNotasi: (mode: NotationMode) => void;
  onChangeInputAktif: (inp: 'angka' | 'kepatihan') => void;
  onChangeLayer: (layer: LayerNumber) => void;
  onChangeLayerFilter: (filter: 'all' | LayerNumber) => void;
  onToggleHideEmptyTracks: () => void;
  onToggleVirtualKeyboard: () => void;
  onSwapLayers12: () => void;
  onTransformSelection: (kind: 'retrograde' | 'invert' | 'augment' | 'diminish') => void;
  onUndo: () => void;
  onRedo: () => void;
  onCopy: () => void;
  onCut: () => void;
  onPaste: () => void;
  onTogglePasteMode: () => void;
  onShiftOctave: (delta: -1 | 1) => void;
  onTranspose: (step: number) => void;
  onToggleWebMidi: () => void;
  onInsertGatraAfter: () => void;
  onInsertGatraBefore: () => void;
  onRemoveGatra?: () => void;
  onDeleteSelection?: () => void;
  onSelectAll?: () => void;
  onSelectGatra?: () => void;
  onCopyGatra?: () => void;
  onPasteGatra?: () => void;
  onDuplicateGatra: () => void;
  onToggleBreak: (kind: 'system' | 'page') => void;
  onAddSection: (notasi?: 'kepatihan' | 'angka' | 'ganda') => void;
  onAutofillKolotomik: () => void;
  onRelocateSelaKolotomik: () => void;
  onOpenInsertText: (jenis: 'staf' | 'sistem') => void;
  onUpdateScore: (patch: Partial<Score>, label?: string) => void;
  onChangeViewMode: (mode: CanvasViewMode) => void;
  onChangeZoom: (pct: number) => void;
  onFitWidth?: () => void;
  onFitPage?: () => void;
  onToggleFocusMode: () => void;
  onToggleInspector: () => void;
  onOpenGotoGatra: () => void;
  onPlayFromStart: () => void;
  onPlayFromActiveGatra: () => void;
  onPlaySelection: () => void;
  onStop: () => void;
  onOpenMixer: () => void;
  onOpenPerangkat: () => void;
  onOpenPlaybackDictionary: () => void;
  onOpenFindReplace: () => void;
  onOpenCommandSearch: () => void;
  onOpenMotifLibrary: () => void;
  onOpenClipboardImport: () => void;
  onImportMidiFile: (file: File) => void;
  onToggleMacroRecord: () => void;
  onOpenMacros: () => void;
  onOpenShortcuts: () => void;
  onOpenHelp: () => void;
  onStartTour: () => void;
  onOpenBirama?: () => void;
  onOpenInstrumentSelector?: () => void;
  onOpenCustomStudio?: () => void;
  onExportNeutralAngkaJson?: () => void;
  onOpenLocalFile?: () => void;
  onSaveLocalFile?: () => void;
  onSaveLocalFileAs?: () => void;
  onOpenHeaderModal?: () => void;
  onPrintPdf?: () => void;
  onExportPng?: () => void;
  onExportMusicXml?: () => void;
  onExportWav?: (sampleRate: 44100 | 48000) => void;
  onExportMidi?: () => void;
  onOpenAbout?: () => void;
  onChangeLaras?: (laras: 'pelog' | 'slendro') => void;
  onInsertNote?: (deg: 1 | 2 | 3 | 4 | 5 | 6 | 7, oct?: -2 | -1 | 0 | 1 | 2) => void;
  onInsertSela?: () => void;
  onInsertPerpanjangan?: () => void;
  onToggleModifier?: (mod: string) => void;
  onToggleKromatik?: (kind: 'naik' | 'turun') => void;
  onTogglePenanda?: (kode: string) => void;
  onCycleBarline?: () => void;
  onSaveSnapshot?: () => void;
  onOpenSnapshots?: () => void;
  creamPaper?: boolean;
  onToggleCreamPaper?: () => void;
  showGrid?: boolean;
  onToggleShowGrid?: () => void;
  showRuler?: boolean;
  onToggleShowRuler?: () => void;
}

const RIBBON_TABS: Array<{ id: RibbonTabId; label: string }> = [
  { id: 'berkas', label: 'Berkas' },
  { id: 'beranda', label: 'Beranda' },
  { id: 'masukan_notasi', label: 'Input Notasi' },
  { id: 'tanda_simbol', label: 'Notasi' },
  { id: 'teks_keterangan', label: 'Teks' },
  { id: 'pemutaran_musik', label: 'Putar' },
  { id: 'tata_letak', label: 'Tata Letak' },
  { id: 'tinjauan_revisi', label: 'Tinjauan' },
  { id: 'tampilan_kerja', label: 'Tampilan' },
];

export function RibbonTabBar(props: RibbonTabBarProps) {
  const [activeTab, setActiveTab] = useState<RibbonTabId>('beranda');
  const midiFileRef = useRef<HTMLInputElement>(null);

  const ctx = resolveNotationContext(props.score, props.activeSectionIdx ?? 0);
  const isAngkaOnly = props.activeInputMode === 'angka' && !ctx.isBlendScore;
  const unitSing = ctx.terms.unitSingular;

  const sep = <div className="h-9 w-px bg-[#cbd5e6] dark:bg-[#1f355e] mx-1 shrink-0" />;

  return (
    <nav
      aria-label="Pita Alat Studio"
      className="no-print bg-[#f3f6fb] dark:bg-[#091224] border-b border-[#cbd5e6] dark:border-[#1f355e] shrink-0 z-20"
    >
      {/* Baris Tab 1..10 + Aksi Cepat */}
      <div className="flex items-center justify-between gap-2 px-2 sm:px-3 pt-1 h-[36px] border-b border-[#cbd5e6] dark:border-[#1f355e]">
        <div className="flex items-center gap-0.5 overflow-x-auto min-w-0">
          {RIBBON_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`ribbon-tab ${activeTab === t.id ? 'active' : ''}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Kontrol Cepat Selalu Tersedia (Mode N, Putar, Undo, Redo, Mode Notasi, Cari, Inspektor) */}
        <div className="flex items-center gap-1 shrink-0 pb-0.5">
          {props.onToggleSibeliusMode && (
            <button
              type="button"
              onClick={props.onToggleSibeliusMode}
              title="Tekan N untuk beralih antara Input Nada (1–7) dan Mode Seleksi/Durasi"
              className={`hidden md:inline-flex items-center gap-1 h-7 px-2 rounded border text-[11px] font-semibold transition-colors ${
                props.sibeliusNoteInput !== false
                  ? 'border-[#b48612] bg-[#b48612]/15 text-[#8f6505] dark:border-[#d4af37]/60 dark:bg-[#d4af37]/15 dark:text-[#f3d06b]'
                  : 'border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#0f1c36] text-[#475569] dark:text-[#9eb0ce]'
              }`}
            >
              <span>{props.sibeliusNoteInput !== false ? 'Input Nada [N]' : 'Seleksi [N]'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={props.isPlaying ? props.onStop : props.onPlayFromStart}
            title={`Putar / Hentikan (${formatShortcutForOS('Space')})`}
            aria-label={props.isPlaying ? 'Hentikan' : 'Putar'}
            className={`inline-flex items-center justify-center h-7 w-7 rounded border transition-colors ${
              props.isPlaying
                ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                : 'border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#0f1c36] text-emerald-600 dark:text-emerald-400 hover:border-[#d4af37]'
            }`}
          >
            {props.isPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={props.onUndo}
            disabled={!props.canUndo}
            title="Urung (Undo)"
            aria-label="Urung"
            className="inline-flex items-center justify-center h-7 w-7 rounded border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#0f1c36] hover:border-[#d4af37] disabled:opacity-35"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={props.onRedo}
            disabled={!props.canRedo}
            title="Ulang (Redo)"
            aria-label="Ulang"
            className="inline-flex items-center justify-center h-7 w-7 rounded border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#0f1c36] hover:border-[#d4af37] disabled:opacity-35"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <div
            role="group"
            aria-label="Sistem Notasi"
            className="hidden lg:inline-flex rounded border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#050a14] p-0.5 text-[11px]"
          >
            {(
              [
                ['kepatihan', 'Kepatihan'],
                ['angka', 'Angka'],
                ['gabungan', 'Blend'],
              ] as const
            ).map(([m, label]) => {
              const active = m === 'gabungan' ? ctx.isBlendScore : props.score.notasi === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => props.onChangeNotasi(m)}
                  className={`px-2 py-0.5 rounded transition-colors ${
                    active
                      ? 'bg-[#b48612] text-white dark:bg-[#d4af37] dark:text-[#050a14] font-bold'
                      : 'text-[#475569] dark:text-[#9eb0ce] hover:text-[#0f172a] dark:hover:text-[#f1f5fb]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={props.onOpenCommandSearch}
            title={`Cari Perintah (${formatShortcutForOS('Ctrl+P')})`}
            aria-label="Cari Perintah"
            className="hidden sm:inline-flex items-center gap-1 h-7 px-2 rounded border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#0f1c36] hover:border-[#d4af37] text-[11px]"
          >
            <Search className="w-3.5 h-3.5 text-[#d4af37]" />
            <span className="hidden xl:inline">Cari</span>
          </button>

          <button
            type="button"
            onClick={props.onToggleInspector}
            aria-expanded={props.inspectorOpen}
            className={`inline-flex items-center gap-1 h-7 px-2 rounded border text-[11px] font-semibold transition-colors ${
              props.inspectorOpen
                ? 'border-[#d4af37] bg-[#d4af37] text-[#050a14]'
                : 'border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#0f1c36] hover:border-[#d4af37]'
            }`}
          >
            <PanelRight className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Inspektor</span>
          </button>
        </div>
      </div>

      {/* Konten Tab Aktif */}
      <div className="px-2 sm:px-3 py-1.5 bg-white dark:bg-[#0f1c36] flex items-center gap-1.5 overflow-x-auto min-h-[62px]">
        {activeTab === 'berkas' && (
          <>
            <button type="button" onClick={props.onOpenQuickStart} className="tool-btn">
              <FilePlus2 className="w-4 h-4 text-[#d4af37]" />
              <span>Baru</span>
            </button>
            {props.onOpenLocalFile && (
              <button type="button" onClick={props.onOpenLocalFile} className="tool-btn">
                <FolderOpen className="w-4 h-4 text-[#d4af37]" />
                <span>Buka</span>
              </button>
            )}
            {props.onSaveLocalFile && (
              <button type="button" onClick={props.onSaveLocalFile} className="tool-btn">
                <Save className="w-4 h-4 text-emerald-500" />
                <span>Simpan</span>
              </button>
            )}
            {props.onSaveLocalFileAs && (
              <button type="button" onClick={props.onSaveLocalFileAs} className="tool-btn">
                <Save className="w-4 h-4 text-[#d4af37]" />
                <span>Simpan Ke</span>
              </button>
            )}
            {sep}
            {props.onOpenHeaderModal && (
              <button type="button" onClick={props.onOpenHeaderModal} className="tool-btn">
                <Type className="w-4 h-4 text-[#d4af37]" />
                <span>Info Karya</span>
              </button>
            )}
            {props.onPrintPdf && (
              <button type="button" onClick={props.onPrintPdf} className="tool-btn">
                <Printer className="w-4 h-4 text-[#d4af37]" />
                <span>Cetak / PDF</span>
              </button>
            )}
            {props.onExportPng && (
              <button type="button" onClick={props.onExportPng} className="tool-btn">
                <Image className="w-4 h-4 text-[#d4af37]" />
                <span>Ekspor PNG</span>
              </button>
            )}
            {props.onExportMusicXml && (
              <button type="button" onClick={props.onExportMusicXml} className="tool-btn">
                <FileCode className="w-4 h-4 text-[#d4af37]" />
                <span>MusicXML</span>
              </button>
            )}
            {props.onExportWav && (
              <button type="button" onClick={() => props.onExportWav?.(48000)} className="tool-btn">
                <FileAudio className="w-4 h-4 text-amber-400" />
                <span>Audio WAV</span>
              </button>
            )}
            {props.onExportMidi && (
              <button type="button" onClick={props.onExportMidi} className="tool-btn">
                <Music className="w-4 h-4 text-[#d4af37]" />
                <span>MIDI (.mid)</span>
              </button>
            )}
          </>
        )}

        {activeTab === 'beranda' && (
          <>
            <button type="button" onClick={props.onCopy} className="tool-btn">
              <Copy className="w-4 h-4 text-[#d4af37]" />
              <span>Salin</span>
            </button>
            <button type="button" onClick={props.onCut} className="tool-btn">
              <Scissors className="w-4 h-4 text-[#d4af37]" />
              <span>Potong</span>
            </button>
            <button type="button" onClick={props.onPaste} className="tool-btn">
              <ClipboardPaste className="w-4 h-4 text-[#d4af37]" />
              <span>Tempel</span>
            </button>
            {props.onDeleteSelection && (
              <button type="button" onClick={props.onDeleteSelection} className="tool-btn">
                <Trash2 className="w-4 h-4 text-rose-500" />
                <span>Hapus Sel</span>
              </button>
            )}
            {props.onSelectAll && (
              <button type="button" onClick={props.onSelectAll} className="tool-btn">
                <Layers className="w-4 h-4 text-[#d4af37]" />
                <span>Pilih Semua</span>
              </button>
            )}
            {props.onSelectGatra && (
              <button type="button" onClick={props.onSelectGatra} className="tool-btn">
                <Columns className="w-4 h-4 text-[#d4af37]" />
                <span>Pilih {unitSing}</span>
              </button>
            )}
            {sep}
            {props.onOpenInstrumentSelector && (
              <button type="button" onClick={props.onOpenInstrumentSelector} className="tool-btn">
                <Music className="w-4 h-4 text-[#d4af37]" />
                <span>Instrumen</span>
              </button>
            )}
            <button type="button" onClick={props.onInsertGatraAfter} className="tool-btn">
              <PlusSquare className="w-4 h-4 text-emerald-500" />
              <span>+ {unitSing}</span>
            </button>
            {props.onRemoveGatra && (
              <button type="button" onClick={props.onRemoveGatra} className="tool-btn">
                <MinusSquare className="w-4 h-4 text-rose-400" />
                <span>- {unitSing}</span>
              </button>
            )}
            <button type="button" onClick={props.onDuplicateGatra} className="tool-btn">
              <Copy className="w-4 h-4 text-[#d4af37]" />
              <span>Gandakan</span>
            </button>
            {props.onCopyGatra && (
              <button type="button" onClick={props.onCopyGatra} className="tool-btn">
                <Copy className="w-4 h-4 text-[#d4af37]" />
                <span>Salin {unitSing}</span>
              </button>
            )}
            {props.onPasteGatra && (
              <button type="button" onClick={props.onPasteGatra} className="tool-btn">
                <ClipboardPaste className="w-4 h-4 text-[#d4af37]" />
                <span>Tempel {unitSing}</span>
              </button>
            )}
            {sep}
            <button type="button" onClick={() => props.onTranspose(1)} className="tool-btn">
              <ArrowUpDown className="w-4 h-4 text-[#d4af37]" />
              <span>Naik +1</span>
            </button>
            <button type="button" onClick={() => props.onTranspose(-1)} className="tool-btn">
              <ArrowUpDown className="w-4 h-4 text-[#d4af37]" />
              <span>Turun -1</span>
            </button>
            <button
              type="button"
              onClick={props.onToggleVirtualKeyboard}
              className={`tool-btn ${props.showVirtualKeyboard ? 'active' : ''}`}
            >
              <Keyboard className="w-4 h-4 text-[#d4af37]" />
              <span>Keypad</span>
            </button>
            {props.onOpenAbout && (
              <button type="button" onClick={props.onOpenAbout} className="tool-btn">
                <Award className="w-4 h-4 text-[#d4af37]" />
                <span>Kredit Font</span>
              </button>
            )}
          </>
        )}

        {activeTab === 'masukan_notasi' && (
          <>
            {props.onToggleSibeliusMode && (
              <button
                type="button"
                onClick={props.onToggleSibeliusMode}
                className={`tool-btn ${props.sibeliusNoteInput !== false ? 'active' : ''}`}
                title="Tekan N untuk beralih antara Input Nada (1–7) dan Mode Seleksi/Durasi"
              >
                <Keyboard className="w-4 h-4 text-[#d4af37]" />
                <span>{props.sibeliusNoteInput !== false ? 'Input [N]' : 'Seleksi [N]'}</span>
              </button>
            )}
            {props.onSetSibeliusDuration && (
              <div className="flex items-center gap-1 bg-[#f3f6fb] dark:bg-[#050a14] px-1.5 py-1 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] shrink-0">
                {(
                  [
                    { digit: 1 as const, label: '1/8', mod: 'L' as const },
                    { digit: 2 as const, label: '1/4', mod: 'K' as const },
                    { digit: 3 as const, label: '1/2', mod: 'J' as const },
                    { digit: 4 as const, label: '1×', mod: 'none' as const },
                  ] as const
                ).map((d) => {
                  const active = props.lockedDuration === d.mod;
                  return (
                    <button
                      key={d.digit}
                      type="button"
                      onClick={() => props.onSetSibeliusDuration?.(d.digit)}
                      title={`Durasi ${d.label} (Keypad ${d.digit})`}
                      className={`h-8 px-2 rounded border text-xs font-mono-tabular font-bold transition-colors ${
                        active
                          ? 'bg-[#b48612] text-white border-[#b48612] dark:bg-[#d4af37] dark:text-[#050a14] dark:border-[#d4af37]'
                          : 'bg-white dark:bg-[#0f1c36] border-[#cbd5e6] dark:border-[#1f355e] hover:border-[#d4af37]'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => props.onSetSibeliusDuration?.(5)}
                  title="Titik perpanjangan (+1/2) (Keypad 5 / .)"
                  className="h-8 px-2 rounded border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#0f1c36] hover:border-[#d4af37] text-xs font-bold"
                >
                  ·
                </button>
                <button
                  type="button"
                  onClick={() => props.onSetSibeliusDuration?.(7)}
                  title="Tie / sambung nada (Keypad 7)"
                  className="h-8 px-2 rounded border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#0f1c36] hover:border-[#d4af37] text-xs font-bold"
                >
                  ⌒
                </button>
              </div>
            )}
            {props.onInsertNote && (
              <div className="flex items-center gap-1 bg-[#f3f6fb] dark:bg-[#050a14] px-2 py-1 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] shrink-0">
                {([1, 2, 3, 4, 5, 6, 7] as const).map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => props.onInsertNote?.(deg, 0)}
                    className="w-7 h-8 rounded bg-white dark:bg-[#0f1c36] border border-[#cbd5e6] dark:border-[#1f355e] hover:bg-[#d4af37] hover:text-[#050a14] font-serif-score font-bold text-sm transition-colors"
                  >
                    {deg}
                  </button>
                ))}
                {props.onInsertSela && (
                  <button
                    type="button"
                    onClick={props.onInsertSela}
                    title="Tanda Diam / Sela (R / Keypad 0)"
                    className="w-7 h-8 rounded bg-white dark:bg-[#0f1c36] border border-[#cbd5e6] dark:border-[#1f355e] hover:bg-[#d4af37] hover:text-[#050a14] font-bold text-sm transition-colors"
                  >
                    {isAngkaOnly ? '0' : '.'}
                  </button>
                )}
                {props.onInsertPerpanjangan && (
                  <button
                    type="button"
                    onClick={props.onInsertPerpanjangan}
                    title="Perpanjangan Nada"
                    className="w-7 h-8 rounded bg-white dark:bg-[#0f1c36] border border-[#cbd5e6] dark:border-[#1f355e] hover:bg-[#d4af37] hover:text-[#050a14] font-bold text-sm transition-colors"
                  >
                    -
                  </button>
                )}
              </div>
            )}
            {sep}
            <button type="button" onClick={() => props.onShiftOctave(1)} className="tool-btn">
              <span className="font-bold text-xs text-[#8f6505] dark:text-[#f3d06b]">Ȧ +1</span>
              <span>Oktaf +1</span>
            </button>
            <button type="button" onClick={() => props.onShiftOctave(-1)} className="tool-btn">
              <span className="font-bold text-xs text-[#8f6505] dark:text-[#f3d06b]">Ạ -1</span>
              <span>Oktaf -1</span>
            </button>
            {props.onToggleKromatik && (
              <>
                <button type="button" onClick={() => props.onToggleKromatik?.('naik')} className="tool-btn">
                  <span className="font-bold text-xs text-[#8f6505] dark:text-[#f3d06b]">♯ /</span>
                  <span>Naik ½</span>
                </button>
                <button type="button" onClick={() => props.onToggleKromatik?.('turun')} className="tool-btn">
                  <span className="font-bold text-xs text-[#8f6505] dark:text-[#f3d06b]">♭ \</span>
                  <span>Turun ½</span>
                </button>
              </>
            )}
            {sep}
            <div className="flex items-center gap-1 shrink-0">
              {([1, 2, 3, 4] as LayerNumber[]).map((ly) => (
                <button
                  key={ly}
                  type="button"
                  onClick={() => props.onChangeLayer(ly)}
                  className={`h-8 w-8 rounded border text-xs font-bold ${
                    props.activeLayer === ly
                      ? 'bg-[#d4af37] text-[#050a14] border-[#d4af37]'
                      : 'border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#050a14]'
                  }`}
                >
                  L{ly}
                </button>
              ))}
              <button type="button" onClick={props.onSwapLayers12} className="tool-btn">
                <ArrowLeftRight className="w-4 h-4 text-[#d4af37]" />
                <span>Tukar L1↔L2</span>
              </button>
            </div>
            {sep}
            {ctx.features.showBothInputPads && (
              <button
                type="button"
                onClick={() =>
                  props.onChangeInputAktif(
                    props.activeInputMode === 'kepatihan' ? 'angka' : 'kepatihan'
                  )
                }
                className="tool-btn"
              >
                <Keyboard className="w-4 h-4 text-[#d4af37]" />
                <span>Pad: {props.activeInputMode === 'kepatihan' ? 'Kep' : 'Angka'}</span>
              </button>
            )}
            <button type="button" onClick={props.onOpenMotifLibrary} className="tool-btn">
              <BookOpen className="w-4 h-4 text-[#d4af37]" />
              <span>Motif</span>
            </button>
            <button type="button" onClick={props.onOpenClipboardImport} className="tool-btn">
              <ClipboardPaste className="w-4 h-4 text-[#d4af37]" />
              <span>Tempel Teks</span>
            </button>
            <button
              type="button"
              onClick={() => midiFileRef.current?.click()}
              className="tool-btn"
            >
              <FolderOpen className="w-4 h-4 text-[#d4af37]" />
              <span>Impor MIDI</span>
            </button>
          </>
        )}

        {activeTab === 'tanda_simbol' && (
          <>
            {!isAngkaOnly && props.onToggleModifier && (
              <>
                <button type="button" onClick={() => props.onToggleModifier?.('g')} className="tool-btn">
                  <KridhamardawaSvgGlyph glyph="gong" size={18} className="text-[#8f6505] dark:text-[#f3d06b]" />
                  <span>Gong</span>
                </button>
                <button type="button" onClick={() => props.onToggleModifier?.('n')} className="tool-btn">
                  <KridhamardawaSvgGlyph glyph="kenong" size={18} className="text-[#8f6505] dark:text-[#f3d06b]" />
                  <span>Kenong</span>
                </button>
                <button type="button" onClick={() => props.onToggleModifier?.('p')} className="tool-btn">
                  <KridhamardawaSvgGlyph glyph="kempul" size={18} className="text-[#8f6505] dark:text-[#f3d06b]" />
                  <span>Kempul</span>
                </button>
                <button type="button" onClick={() => props.onToggleModifier?.('np')} className="tool-btn">
                  <KridhamardawaSvgGlyph glyph="kempul_kenong" size={18} className="text-[#8f6505] dark:text-[#f3d06b]" />
                  <span>Pul-Nong</span>
                </button>
                <button type="button" onClick={() => props.onToggleModifier?.('=')} className="tool-btn">
                  <KridhamardawaSvgGlyph glyph="kethuk" size={18} className="text-[#8f6505] dark:text-[#f3d06b]" />
                  <span>Kethuk</span>
                </button>
                <button type="button" onClick={() => props.onToggleModifier?.('-')} className="tool-btn">
                  <KridhamardawaSvgGlyph glyph="kempyang" size={18} className="text-[#8f6505] dark:text-[#f3d06b]" />
                  <span>Kempyang</span>
                </button>
                {sep}
                <button type="button" onClick={() => props.onToggleModifier?.('c')} className="tool-btn">
                  <KridhamardawaSvgGlyph glyph="caping" size={18} className="text-[#8f6505] dark:text-[#f3d06b]" />
                  <span>Caping</span>
                </button>
                <button type="button" onClick={() => props.onToggleModifier?.('?')} className="tool-btn">
                  <KridhamardawaSvgGlyph glyph="kosok_kiri" size={18} className="text-[#8f6505] dark:text-[#f3d06b]" />
                  <span>Kosok Kiri</span>
                </button>
                <button type="button" onClick={() => props.onToggleModifier?.('|')} className="tool-btn">
                  <KridhamardawaSvgGlyph glyph="kosok_kanan" size={18} className="text-[#8f6505] dark:text-[#f3d06b]" />
                  <span>Kosok Kanan</span>
                </button>
              </>
            )}
            {props.onTogglePenanda && (
              <>
                <button type="button" onClick={() => props.onTogglePenanda?.('f')} className="tool-btn">
                  <KridhamardawaSvgGlyph glyph="andhegan" size={18} className="text-[#8f6505] dark:text-[#f3d06b]" />
                  <span>Andhegan</span>
                </button>
                <button type="button" onClick={() => props.onTogglePenanda?.('s')} className="tool-btn">
                  <KridhamardawaSvgGlyph glyph="suwuk" size={18} className="text-[#8f6505] dark:text-[#f3d06b]" />
                  <span>Suwuk</span>
                </button>
                <button type="button" onClick={() => props.onTogglePenanda?.('o')} className="tool-btn">
                  <KridhamardawaSvgGlyph glyph="napas" size={18} className="text-[#8f6505] dark:text-[#f3d06b]" />
                  <span>Napas</span>
                </button>
              </>
            )}
            {props.onCycleBarline && (
              <button type="button" onClick={props.onCycleBarline} className="tool-btn">
                <span className="font-bold text-xs text-[#8f6505] dark:text-[#f3d06b]">| :||</span>
                <span>Garis Birama</span>
              </button>
            )}
            {props.onOpenBirama && (
              <button type="button" onClick={props.onOpenBirama} className="tool-btn">
                <span className="font-mono-tabular font-bold text-xs text-[#8f6505] dark:text-[#f3d06b]">{props.score.birama || '4/4'}</span>
                <span>Tanda Birama</span>
              </button>
            )}
            {!isAngkaOnly && (
              <>
                {sep}
                <button type="button" onClick={props.onAutofillKolotomik} className="tool-btn">
                  <Wand2 className="w-4 h-4 text-[#d4af37]" />
                  <span>Kolotomik Auto</span>
                </button>
                <button type="button" onClick={props.onRelocateSelaKolotomik} className="tool-btn">
                  <Sparkles className="w-4 h-4 text-[#d4af37]" />
                  <span>Rapikan Sela</span>
                </button>
              </>
            )}
            {props.onOpenCustomStudio && (
              <button type="button" onClick={props.onOpenCustomStudio} className="tool-btn">
                <Sparkles className="w-4 h-4 text-[#d4af37]" />
                <span>Simbol .npack</span>
              </button>
            )}
          </>
        )}

        {activeTab === 'teks_keterangan' && (
          <>
            <button type="button" onClick={() => props.onOpenInsertText('staf')} className="tool-btn">
              <Type className="w-4 h-4 text-[#d4af37]" />
              <span>Teks Instrumen</span>
            </button>
            <button type="button" onClick={() => props.onOpenInsertText('sistem')} className="tool-btn">
              <Mic2 className="w-4 h-4 text-[#d4af37]" />
              <span>Teks Sistem</span>
            </button>
            {props.onOpenHeaderModal && (
              <button type="button" onClick={props.onOpenHeaderModal} className="tool-btn">
                <Type className="w-4 h-4 text-[#d4af37]" />
                <span>Judul &amp; Syair</span>
              </button>
            )}
          </>
        )}

        {activeTab === 'pemutaran_musik' && (
          <>
            <button type="button" onClick={props.onPlayFromStart} className="tool-btn">
              <Play className="w-4 h-4 text-emerald-500" />
              <span>{props.isPlaying ? 'Jeda' : 'Putar Awal'}</span>
            </button>
            <button type="button" onClick={props.onStop} className="tool-btn">
              <Square className="w-4 h-4 text-rose-500" />
              <span>Hentikan</span>
            </button>
            <button type="button" onClick={props.onPlayFromActiveGatra} className="tool-btn">
              <Play className="w-4 h-4 text-[#d4af37]" />
              <span>Dari {unitSing}</span>
            </button>
            <button type="button" onClick={props.onPlaySelection} className="tool-btn">
              <Play className="w-4 h-4 text-[#d4af37]" />
              <span>Putar Seleksi</span>
            </button>
            {sep}
            {props.onChangeLaras && (
              <>
                <button
                  type="button"
                  onClick={() => props.onChangeLaras?.('slendro')}
                  className={`tool-btn ${props.score.laras === 'slendro' ? 'active' : ''}`}
                >
                  <span className="font-bold text-xs text-[#8f6505] dark:text-[#f3d06b]">SL</span>
                  <span>Sléndro</span>
                </button>
                <button
                  type="button"
                  onClick={() => props.onChangeLaras?.('pelog')}
                  className={`tool-btn ${props.score.laras === 'pelog' ? 'active' : ''}`}
                >
                  <span className="font-bold text-xs text-[#8f6505] dark:text-[#f3d06b]">PL</span>
                  <span>Pélog</span>
                </button>
              </>
            )}
            {sep}
            <button type="button" onClick={props.onOpenMixer} className="tool-btn">
              <Sliders className="w-4 h-4 text-[#d4af37]" />
              <span>Mixer 8-Ch</span>
            </button>
            <button type="button" onClick={props.onOpenPerangkat} className="tool-btn">
              <Music className="w-4 h-4 text-[#d4af37]" />
              <span>Perangkat</span>
            </button>
            <button type="button" onClick={props.onOpenPlaybackDictionary} className="tool-btn">
              <BookOpen className="w-4 h-4 text-[#d4af37]" />
              <span>Kamus Audio</span>
            </button>
            <button
              type="button"
              onClick={props.onToggleWebMidi}
              className={`tool-btn ${props.midiConnected ? 'active' : ''}`}
            >
              <Keyboard className="w-4 h-4 text-[#d4af37]" />
              <span>MIDI In</span>
            </button>
          </>
        )}

        {activeTab === 'tata_letak' && (
          <>
            <label className="flex flex-col gap-0.5 text-[10px] text-[#475569] dark:text-[#9eb0ce] shrink-0">
              <span>Kertas</span>
              <select
                value={props.score.kertas}
                onChange={(e) =>
                  props.onUpdateScore({ kertas: e.target.value as Score['kertas'] }, 'Ubah kertas')
                }
                className="h-7 px-2 rounded border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#050a14] text-xs text-[#0f172a] dark:text-[#f1f5fb]"
              >
                {PAPER_OPTIONS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() =>
                props.onUpdateScore(
                  { orientasi: props.score.orientasi === 'landscape' ? 'portrait' : 'landscape' },
                  'Ubah orientasi'
                )
              }
              className="tool-btn"
            >
              <RotateCw className="w-4 h-4 text-[#d4af37]" />
              <span>{props.score.orientasi === 'landscape' ? 'Lanskap' : 'Potret'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                props.onUpdateScore(
                  { gatraPerBaris: (props.score.gatraPerBaris % 6) + 1 === 1 ? 2 : (props.score.gatraPerBaris % 6) + 1 },
                  'Ubah satuan per baris'
                )
              }
              className="tool-btn"
            >
              <Columns className="w-4 h-4 text-[#d4af37]" />
              <span>{props.score.gatraPerBaris} / Baris</span>
            </button>
            {sep}
            <button type="button" onClick={props.onInsertGatraBefore} className="tool-btn">
              <Plus className="w-4 h-4 text-[#d4af37]" />
              <span>+ Sebelum</span>
            </button>
            <button type="button" onClick={() => props.onToggleBreak('system')} className="tool-btn">
              <FlipHorizontal2 className="w-4 h-4 text-[#d4af37]" />
              <span>Baris Baru</span>
            </button>
            <button type="button" onClick={() => props.onToggleBreak('page')} className="tool-btn">
              <Layers className="w-4 h-4 text-[#d4af37]" />
              <span>Hal. Baru</span>
            </button>
            <button type="button" onClick={() => props.onAddSection()} className="tool-btn">
              <PlusSquare className="w-4 h-4 text-[#d4af37]" />
              <span>+ Bagian</span>
            </button>
            {sep}
            <button
              type="button"
              onClick={() =>
                props.onUpdateScore(
                  { tampilkanGarisMargin: props.score.tampilkanGarisMargin === false },
                  'Ubah garis margin'
                )
              }
              className={`tool-btn ${props.score.tampilkanGarisMargin !== false ? 'active' : ''}`}
            >
              <Grid className="w-4 h-4 text-[#d4af37]" />
              <span>Garis Margin</span>
            </button>
            <button
              type="button"
              onClick={props.onToggleHideEmptyTracks}
              className={`tool-btn ${props.hideEmptyTracks ? 'active' : ''}`}
            >
              <Eye className="w-4 h-4 text-[#d4af37]" />
              <span>Tutup Kosong</span>
            </button>
            <button type="button" onClick={props.onOpenEngraving} className="tool-btn">
              <Sliders className="w-4 h-4 text-[#d4af37]" />
              <span>Ukiran</span>
            </button>
          </>
        )}

        {activeTab === 'tinjauan_revisi' && (
          <>
            {props.onSaveSnapshot && (
              <button type="button" onClick={props.onSaveSnapshot} className="tool-btn">
                <History className="w-4 h-4 text-[#d4af37]" />
                <span>Simpan Versi</span>
              </button>
            )}
            {props.onOpenSnapshots && (
              <button type="button" onClick={props.onOpenSnapshots} className="tool-btn">
                <CheckSquare className="w-4 h-4 text-emerald-500" />
                <span>Riwayat &amp; Catatan</span>
              </button>
            )}
            {sep}
            <button type="button" onClick={props.onOpenFindReplace} className="tool-btn">
              <Search className="w-4 h-4 text-[#d4af37]" />
              <span>Cari &amp; Ganti</span>
            </button>
            <button type="button" onClick={props.onOpenGotoGatra} className="tool-btn">
              <Compass className="w-4 h-4 text-[#d4af37]" />
              <span>Ke {unitSing}...</span>
            </button>
            <button type="button" onClick={props.onOpenWorksheet} className="tool-btn">
              <CheckSquare className="w-4 h-4 text-[#d4af37]" />
              <span>Latihan</span>
            </button>
            {sep}
            <button
              type="button"
              onClick={props.onToggleMacroRecord}
              className={`tool-btn ${props.macroRecording ? 'active' : ''}`}
            >
              <Sparkles className="w-4 h-4 text-[#d4af37]" />
              <span>{props.macroRecording ? 'Stop Makro' : 'Rekam Makro'}</span>
            </button>
            <button
              type="button"
              disabled={!props.hasMacros && !props.macroRecording}
              onClick={props.onOpenMacros}
              className="tool-btn disabled:opacity-40"
            >
              <Layers className="w-4 h-4 text-[#d4af37]" />
              <span>Makro</span>
            </button>
            <button type="button" onClick={props.onOpenShortcuts} className="tool-btn">
              <Keyboard className="w-4 h-4 text-[#d4af37]" />
              <span>Pintasan</span>
            </button>
            <button type="button" onClick={props.onOpenHelp} className="tool-btn">
              <HelpCircle className="w-4 h-4 text-[#d4af37]" />
              <span>Bantuan</span>
            </button>
          </>
        )}

        {activeTab === 'tampilan_kerja' && (
          <>
            {(
              [
                ['page', 'Halaman'],
                ['continuous', 'Kontinu'],
                ['panorama', 'Panorama'],
                ['parts', 'Per Instrumen'],
              ] as Array<[CanvasViewMode, string]>
            ).map(([m, lbl]) => (
              <button
                key={m}
                type="button"
                onClick={() => props.onChangeViewMode(m)}
                className={`tool-btn ${props.viewMode === m ? 'active' : ''}`}
              >
                <BookOpen className="w-4 h-4 text-[#d4af37]" />
                <span>{lbl}</span>
              </button>
            ))}
            {sep}
            {props.onToggleCreamPaper && (
              <button
                type="button"
                onClick={props.onToggleCreamPaper}
                className={`tool-btn ${props.creamPaper ? 'active' : ''}`}
              >
                <SunMedium className="w-4 h-4 text-amber-400" />
                <span>Kertas Krem</span>
              </button>
            )}
            {props.onToggleShowGrid && (
              <button
                type="button"
                onClick={props.onToggleShowGrid}
                className={`tool-btn ${props.showGrid ? 'active' : ''}`}
              >
                <Grid className="w-4 h-4 text-[#d4af37]" />
                <span>Garis Bantu</span>
              </button>
            )}
            {props.onToggleShowRuler && (
              <button
                type="button"
                onClick={props.onToggleShowRuler}
                className={`tool-btn ${props.showRuler ? 'active' : ''}`}
              >
                <Ruler className="w-4 h-4 text-[#d4af37]" />
                <span>Penggaris</span>
              </button>
            )}
            {sep}
            <div className="flex items-center gap-1 px-2 py-1 rounded border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#050a14] text-xs shrink-0">
              <button
                type="button"
                onClick={() => props.onChangeZoom(Math.max(35, props.zoomPercent - 10))}
                className="px-1.5 py-0.5 rounded hover:bg-[#e2e8f4] dark:hover:bg-[#17294d] font-bold"
              >
                -
              </button>
              <span className="font-mono-tabular w-10 text-center">{props.zoomPercent}%</span>
              <button
                type="button"
                onClick={() => props.onChangeZoom(Math.min(200, props.zoomPercent + 10))}
                className="px-1.5 py-0.5 rounded hover:bg-[#e2e8f4] dark:hover:bg-[#17294d] font-bold"
              >
                +
              </button>
              {props.onFitWidth && (
                <button
                  type="button"
                  onClick={props.onFitWidth}
                  className="ml-1 px-1.5 py-0.5 rounded border border-[#cbd5e6] dark:border-[#1f355e] text-[10px] hover:border-[#d4af37]"
                >
                  Pas Lebar
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={props.onToggleNavigator}
              className={`tool-btn ${props.navigatorOpen ? 'active' : ''}`}
            >
              <Compass className="w-4 h-4 text-[#d4af37]" />
              <span>Navigator</span>
            </button>
            <button
              type="button"
              onClick={props.onToggleFocusMode}
              className={`tool-btn ${props.focusMode ? 'active' : ''}`}
            >
              <Maximize2 className="w-4 h-4 text-[#d4af37]" />
              <span>Fokus</span>
            </button>
          </>
        )}
      </div>

      {/* Input tersembunyi untuk Impor MIDI */}
      <input
        ref={midiFileRef}
        type="file"
        accept=".mid,.midi"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) props.onImportMidiFile(f);
          e.target.value = '';
        }}
      />
    </nav>
  );
}
