import { ChevronLeft, ChevronRight, Plus, Sparkles, Star } from 'lucide-react';
import {
  CustomNotationPack,
  DynamicMarking,
  EditorPreferences,
  ExpressionMarking,
  InstrumentType,
  Irama,
  Laras,
  LayerNumber,
  NotationMode,
  Pathet,
  SistemNada,
} from '../model/types';
import { KEPATIHAN_PATHET_BY_LARAS, PATHET_LABELS } from '../model/notationContext';
import {
  getPlesedanFontChar,
  KENDHANG_STROKES,
  KOLOTOMIK_SYMBOLS,
  PENANDA_SYMBOLS,
  REBAB_SYMBOLS,
  VOKAL_SYMBOLS,
} from '../notasi/kridhamardawa';
import { KridhamardawaSvgGlyph, mapModifierToSvgGlyphKey } from '../notasi/KridhamardawaGlyph';
import { noteToKridhamardawaChar } from '../notasi/conversion';
import { getInstrumentsByGroup } from '../notasi/midiInstruments';
import { FULL_INSTRUMENT_CATALOG } from '../audio/instrumentCatalog';

export type KeypadLayoutId = 'nada' | 'kolotomik' | 'kendhang' | 'penanda' | 'kustom';

interface PaletteSidebarProps {
  collapsed: boolean;
  isDrawer?: boolean;
  isBlendScore?: boolean;
  onToggleCollapse: () => void;
  laras: Laras;
  sistemNada?: SistemNada;
  pathet: Pathet;
  irama: Irama;
  modeInput: NotationMode;
  useNativeFont?: boolean;
  activeLayer: LayerNumber;
  keypadLayout: KeypadLayoutId;
  onChangeKeypadLayout: (layout: KeypadLayoutId) => void;
  modeInputDurasi: EditorPreferences['modeInputDurasi'];
  onChangeModeInputDurasi: (mode: EditorPreferences['modeInputDurasi']) => void;
  lockedDuration: 'none' | 'J' | 'K' | 'L';
  onChangeLockedDuration: (dur: 'none' | 'J' | 'K' | 'L') => void;
  pendingSequence: '8' | '9' | null;
  pendingModifiers: string[];
  pendingPlesedan: 1 | 2 | 3 | 4 | 5 | 6 | 7 | null;
  favoriteSymbols: string[];
  customPacks?: CustomNotationPack[];
  onToggleFavoriteSymbol: (symId: string) => void;
  onChangeLayer: (layer: LayerNumber) => void;
  onInsertNote: (derajat: 1 | 2 | 3 | 4 | 5 | 6 | 7, oktaf: -2 | -1 | 0 | 1 | 2, oktafAlt7?: boolean) => void;
  onInsertSela: () => void;
  onInsertPerpanjangan: () => void;
  onToggleModifier: (mod: string) => void;
  onToggleKromatik?: (kind: 'naik' | 'turun' | 'pugar') => void;
  onToggleTitik?: () => void;
  onInsertCustomGlyph?: (pack: CustomNotationPack, glyphId: string, kode: string) => void;
  onOpenCustomStudio?: () => void;
  onOpenInstrumentSelector?: () => void;
  onSetPlesedan: (degree: 1 | 2 | 3 | 4 | 5 | 6 | 7) => void;
  onStartKempyung: () => void;
  onInsertPenanda: (kode: string) => void;
  onInsertKendhang: (kode: string) => void;
  onChangeLaras: (laras: Laras) => void;
  onChangeSistemNada?: (sistem: SistemNada) => void;
  onChangePathet: (pathet: Pathet) => void;
  onChangeIrama: (irama: Irama) => void;
  onAddInstrument: (jenis: InstrumentType) => void;
  onAddSection: (notasi?: 'kepatihan' | 'angka' | 'ganda') => void;
  hidePathet?: boolean;
  sibeliusNoteInput?: boolean;
  onToggleSibeliusNoteInput?: () => void;
  sibeliusDurationMode?: boolean;
  onToggleSibeliusDurationMode?: () => void;
  onSetSibeliusDuration?: (digit: 1 | 2 | 3 | 4 | 5 | 6 | 7) => void;
  onApplyNoteDynamic?: (dinamik?: DynamicMarking) => void;
  onApplyNoteExpression?: (ekspresi?: ExpressionMarking) => void;
  activeGatraTempo?: number;
  currentScoreTempo?: number;
  onSetActiveGatraTempo?: (bpm?: number) => void;
}

const PITCH_DEGREES: Array<1 | 2 | 3 | 4 | 5 | 6 | 7> = [1, 2, 3, 4, 5, 6, 7];

/** Ikon garis sambung (tie/legato) — SVG agar tidak bergantung pada dukungan font. */
const TieIcon = () => (
  <svg viewBox="0 0 16 10" width="14" height="9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d="M2 8 Q8 0 14 8" />
  </svg>
);

/** Ikon fermata — busur dengan titik, SVG agar tidak bergantung pada font musik. */
const FermataIcon = () => (
  <svg viewBox="0 0 16 12" width="14" height="11" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
    <path d="M2 5 Q8 -2 14 5" />
    <circle cx="8" cy="9" r="1.4" fill="currentColor" stroke="none" />
  </svg>
);

export function PaletteSidebar({
  collapsed,
  isDrawer = false,
  isBlendScore = false,
  onToggleCollapse,
  laras,
  sistemNada,
  pathet,
  irama,
  modeInput,
  useNativeFont = false,
  activeLayer,
  keypadLayout,
  onChangeKeypadLayout,
  modeInputDurasi,
  onChangeModeInputDurasi,
  lockedDuration,
  onChangeLockedDuration,
  pendingSequence,
  pendingModifiers,
  pendingPlesedan,
  favoriteSymbols,
  customPacks = [],
  onToggleFavoriteSymbol,
  onChangeLayer,
  onInsertNote,
  onInsertSela,
  onInsertPerpanjangan,
  onToggleModifier,
  onToggleKromatik,
  onToggleTitik,
  onInsertCustomGlyph,
  onOpenCustomStudio,
  onOpenInstrumentSelector,
  onSetPlesedan,
  onStartKempyung,
  onInsertPenanda,
  onInsertKendhang,
  onChangeLaras,
  onChangeSistemNada,
  onChangePathet,
  onChangeIrama,
  onAddInstrument,
  onAddSection,
  hidePathet = false,
  sibeliusNoteInput = true,
  onToggleSibeliusNoteInput,
  sibeliusDurationMode = false,
  onToggleSibeliusDurationMode,
  onSetSibeliusDuration,
  onApplyNoteDynamic,
  onApplyNoteExpression,
  activeGatraTempo,
  currentScoreTempo,
  onSetActiveGatraTempo,
}: PaletteSidebarProps) {
  const isAngkaMode = modeInput === 'angka';
  const showPathetControl = !isAngkaMode && !hidePathet;
  const effectiveSistem: SistemNada = sistemNada ?? (isAngkaMode ? 'diatonis_umum' : laras);
  const disable4And7 =
    effectiveSistem === 'slendro' ||
    effectiveSistem === 'pentatonik_mayor' ||
    effectiveSistem === 'pentatonik_minor';
  const groupedInstruments = getInstrumentsByGroup();

  // Kelompokkan menjadi 3 tab bersih: Nada, Simbol (Kolotomik + Kendhang + Penanda), Kustom
  const uiTab: 'nada' | 'simbol' | 'kustom' =
    keypadLayout === 'kustom'
      ? 'kustom'
      : keypadLayout === 'kolotomik' || keypadLayout === 'kendhang' || keypadLayout === 'penanda'
      ? 'simbol'
      : 'nada';

  const validPathets = KEPATIHAN_PATHET_BY_LARAS[laras];
  const pathetOptions = validPathets.includes(pathet) || !pathet
    ? validPathets
    : [...validPathets, pathet];

  if (collapsed && !isDrawer) {
    return (
      <aside className="no-print w-14 border-r border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224] flex flex-col items-center py-3 gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Perluas palet nada"
          title="Perluas Palet Nada"
          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] hover:border-[#b48612] dark:hover:border-[#d4af37]"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <div className="flex flex-col gap-1.5">
          {([1, 2, 3, 4, 5, 6, 7] as const).map((deg) => {
            const disabled = disable4And7 && (deg === 4 || deg === 7);
            return (
              <button
                key={deg}
                type="button"
                disabled={disabled}
                onClick={() => onInsertNote(deg, 0)}
                className="w-9 h-9 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] text-xs font-bold disabled:opacity-30 hover:border-[#b48612] dark:hover:border-[#d4af37]"
              >
                {deg}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onInsertSela}
            title={isAngkaMode ? 'Diam (0)' : 'Sela (.)'}
            className="w-9 h-9 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] text-xs font-bold hover:border-[#b48612] dark:hover:border-[#d4af37]"
          >
            {isAngkaMode ? '0' : '.'}
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside
      className={`no-print ${
        isDrawer ? 'w-full h-full' : 'w-64 border-r border-[#cbd5e6] dark:border-[#1f355e]'
      } bg-white dark:bg-[#091224] flex flex-col overflow-y-auto shrink-0 text-xs`}
    >
      <div className="sticky top-0 z-10 px-3.5 py-2.5 border-b border-[#cbd5e6] dark:border-[#1f355e] bg-white/95 dark:bg-[#091224]/95 backdrop-blur flex items-center justify-between">
        <span className="font-semibold text-xs text-[#0f172a] dark:text-[#f3d06b]">
          {isAngkaMode ? 'Palet Not Angka' : 'Palet Kepatihan'}
        </span>
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={isDrawer ? 'Tutup palet' : 'Ciutkan palet'}
          className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg hover:bg-[#e2e8f4] dark:hover:bg-[#17294d]"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Sistem Nada / Laras / Pathet / Irama */}
      <div className="p-3 border-b border-[#E2E6EE] dark:border-[#1f355e] space-y-2">
        {onChangeSistemNada && (
          <label className="space-y-1 block">
            <span className="text-[11px] text-[#526075] dark:text-[#9eb0ce] block">
              {isAngkaMode ? 'Tangga Nada' : 'Sistem Nada'}
            </span>
            <select
              value={effectiveSistem}
              onChange={(e) => {
                if (!e.target.value) return;
                onChangeSistemNada(e.target.value as SistemNada);
              }}
              className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] text-xs"
            >
              <option value="">Tidak memilih</option>
              {(isAngkaMode || isBlendScore) && (
                <>
                  <option value="diatonis_umum">Diatonik Mayor (12-TET)</option>
                  <option value="diatonis_minor">Diatonik Minor Asli</option>
                  <option value="pentatonik_mayor">Pentatonik Mayor</option>
                  <option value="pentatonik_minor">Pentatonik Minor</option>
                </>
              )}
              {(!isAngkaMode || isBlendScore) && (
                <>
                  <option value="slendro">Laras Sléndro</option>
                  <option value="pelog">Laras Pélog</option>
                </>
              )}
              <option value="kustom">{isAngkaMode ? 'Bebas / Embat Kustom' : 'Embat Kustom'}</option>
            </select>
          </label>
        )}

        {!isAngkaMode && (
          <>
            <div className={showPathetControl ? 'grid grid-cols-2 gap-2' : 'grid grid-cols-1 gap-2'}>
              <label className="space-y-1">
                <span className="text-[11px] text-[#526075] dark:text-[#9eb0ce] block">Laras</span>
                <select
                  value={laras}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    onChangeLaras(e.target.value as Laras);
                  }}
                  className="w-full min-h-[34px] px-2 py-1 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] text-xs"
                >
                  <option value="">Tidak memilih</option>
                  <option value="slendro">Sléndro</option>
                  <option value="pelog">Pélog</option>
                </select>
              </label>
              {showPathetControl && (
                <label className="space-y-1">
                  <span className="text-[11px] text-[#526075] dark:text-[#9eb0ce] block">Pathet</span>
                  <select
                    value={pathet}
                    onChange={(e) => onChangePathet(e.target.value as Pathet)}
                    className="w-full min-h-[34px] px-2 py-1 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] text-xs"
                  >
                    <option value="">Tidak memilih</option>
                    {pathetOptions.map((p) =>
                      p ? (
                        <option key={p} value={p}>
                          {PATHET_LABELS[p] ?? p}
                        </option>
                      ) : null
                    )}
                  </select>
                </label>
              )}
            </div>
            <label className="space-y-1 block">
              <span className="text-[11px] text-[#526075] dark:text-[#9eb0ce] block">Irama</span>
              <select
                value={irama}
                onChange={(e) => onChangeIrama(e.target.value as Irama)}
                className="w-full min-h-[34px] px-2 py-1 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] text-xs"
              >
                <option value="">Tidak memilih</option>
                <option value="I">Irama I (Lancar/Tanggung)</option>
                <option value="II">Irama II (Dadi)</option>
                <option value="III">Irama III (Wilĕd)</option>
                <option value="IV">Irama IV (Rangkĕp)</option>
              </select>
            </label>
          </>
        )}
      </div>

      {/* 3 Tab Segmented Rapi: Nada | Simbol | Kustom */}
      <div className="px-3 pt-2.5 pb-1 shrink-0">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EEF1F6] dark:bg-[#0f1c36]">
          {(
            [
              ['nada', 'Nada', 'nada'],
              ['simbol', 'Simbol', isAngkaMode ? 'penanda' : 'kolotomik'],
              ['kustom', 'Kustom', 'kustom'],
            ] as const
          ).map(([id, lbl, targetLayout]) => (
            <button
              key={id}
              type="button"
              onClick={() => onChangeKeypadLayout(targetLayout)}
              className={`min-h-[32px] px-2 py-1 rounded-lg text-xs transition-colors whitespace-nowrap ${
                uiTab === id
                  ? 'bg-white dark:bg-[#091224] text-[#0F172A] dark:text-[#f3d06b] font-semibold shadow-sm'
                  : 'text-[#526075] dark:text-[#9eb0ce] hover:text-[#0F172A] dark:hover:text-[#f1f5fb] font-medium'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div className="p-3 space-y-3.5 flex-1">
        {(pendingSequence || pendingModifiers.length > 0 || (!isAngkaMode && pendingPlesedan)) && (
          <div className="rounded-lg bg-[#18181B]/8 dark:bg-[#d4af37]/15 border border-[#18181B]/25 dark:border-[#d4af37]/35 px-2.5 py-1.5 text-[11px] font-medium text-[#0F172A] dark:text-[#f3d06b]">
            Antrian: {pendingSequence ? `Seq ${pendingSequence}→` : ''}
            {!isAngkaMode && pendingPlesedan ? `Plèsèdan ${pendingPlesedan} ` : ''}
            {pendingModifiers.join('+')}
          </div>
        )}

        {uiTab === 'nada' && (
          <>
            {/* Mode Sibelius (N = Input Nada, R = Diam/Sela, 1-7 = Keypad Durasi) */}
            {(onToggleSibeliusNoteInput || onToggleSibeliusDurationMode || onSetSibeliusDuration) && (
              <div className="rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA]/80 dark:bg-[#0f1c36]/80 p-2 space-y-1.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold text-[#0F172A] dark:text-[#f3d06b]">
                    Kontrol Sibelius
                  </span>
                  <div className="flex items-center gap-1">
                    {onToggleSibeliusNoteInput && (
                      <button
                        type="button"
                        onClick={onToggleSibeliusNoteInput}
                        title="Pintasan N: beralih antara Input Nada dan Mode Seleksi/Durasi"
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors ${
                          sibeliusNoteInput
                            ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#d4af37] dark:text-[#050a14] dark:border-[#d4af37]'
                            : 'border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224]'
                        }`}
                      >
                        N: {sibeliusNoteInput ? 'Input' : 'Seleksi'}
                      </button>
                    )}
                    {onToggleSibeliusDurationMode && (
                      <button
                        type="button"
                        onClick={onToggleSibeliusDurationMode}
                        title="Gunakan tombol angka 1–7 untuk durasi ala keypad Sibelius"
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors ${
                          sibeliusDurationMode || !sibeliusNoteInput
                            ? 'bg-[#B45309] text-white border-[#B45309] dark:bg-[#d4af37] dark:text-[#050a14] dark:border-[#d4af37]'
                            : 'border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224]'
                        }`}
                      >
                        1–7 Durasi
                      </button>
                    )}
                  </div>
                </div>
                {onSetSibeliusDuration && (
                  <div className="grid grid-cols-7 gap-1">
                    {(
                      [
                        [1, '⅛', '1: ⅛ ketuk (L)'],
                        [2, '¼', '2: ¼ ketuk (K)'],
                        [3, '½', '3: ½ ketuk (J)'],
                        [4, '1×', '4: 1 ketuk normal'],
                        [5, '·', '5: 1 titik pemanjang'],
                        [6, '··', '6: 2 titik pemanjang'],
                        [7, 'tie', '7: Tie / sambung'],
                      ] as const
                    ).map(([digit, sym, tip]) => (
                      <button
                        key={digit}
                        type="button"
                        onClick={() => onSetSibeliusDuration(digit)}
                        title={tip}
                        className="h-7 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] hover:border-[#18181B] dark:hover:border-[#d4af37] text-[10px] font-semibold flex flex-col items-center justify-center leading-none"
                      >
                        <span>{sym === 'tie' ? <TieIcon /> : sym}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Mode durasi & Kunci Durasi */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[#526075] dark:text-[#9eb0ce]">
                <span>Durasi</span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeModeInputDurasi(
                      modeInputDurasi === 'durasiSebelumNada'
                        ? 'nadaSebelumDurasi'
                        : 'durasiSebelumNada'
                    )
                  }
                  className="font-medium text-[#0F172A] dark:text-[#f3d06b] hover:underline"
                >
                  {modeInputDurasi === 'durasiSebelumNada' ? 'Durasi → Nada' : 'Nada → Durasi'}
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    ['none', '1x'],
                    ['J', '½ (J)'],
                    ['K', '¼ (K)'],
                    ['L', '⅛ (L)'],
                  ] as const
                ).map(([code, lbl]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onChangeLockedDuration(code)}
                    className={`min-h-[34px] rounded-lg border text-[11px] font-medium transition-colors ${
                      lockedDuration === code
                        ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#d4af37] dark:text-[#050a14] dark:border-[#d4af37] font-semibold'
                        : 'border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] dark:hover:border-[#d4af37]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* Lapisan Suara */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-[#526075] dark:text-[#9eb0ce] mr-1">Lapisan:</span>
              {([1, 2, 3, 4] as LayerNumber[]).map((ly) => (
                <button
                  key={ly}
                  type="button"
                  onClick={() => onChangeLayer(ly)}
                  className={`flex-1 min-h-[32px] rounded-lg border text-[11px] font-semibold transition-colors ${
                    activeLayer === ly
                      ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#d4af37] dark:text-[#050a14] dark:border-[#d4af37]'
                      : 'border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] dark:hover:border-[#d4af37]'
                  }`}
                >
                  L{ly}
                </button>
              ))}
            </div>

            {/* Papan 3 Oktaf: Tinggi, Tengah, Rendah */}
            {(
              [
                [isAngkaMode ? 'Oktaf Tinggi (+1)' : 'Oktaf Alit (+1)', 1],
                [isAngkaMode ? 'Oktaf Tengah (0)' : 'Oktaf Sedheng (0)', 0],
                [isAngkaMode ? 'Oktaf Rendah (-1)' : 'Oktaf Agĕng (-1)', -1],
              ] as Array<[string, -1 | 0 | 1]>
            ).map(([label, oct]) => (
              <div key={oct} className="space-y-1">
                <span className="text-[11px] text-[#526075] dark:text-[#9eb0ce] block">
                  {label}
                </span>
                <div className="grid grid-cols-7 gap-1">
                  {PITCH_DEGREES.map((deg) => {
                    const disabled = disable4And7 && (deg === 4 || deg === 7);
                    const kridhaChar = noteToKridhamardawaChar(deg, oct);
                    return (
                      <button
                        key={deg}
                        type="button"
                        disabled={disabled}
                        onClick={() => onInsertNote(deg, oct)}
                        title={
                          disabled
                            ? `Nada ${deg} tidak tersedia pada sistem nada aktif`
                            : `Nada ${deg} (oktaf ${oct})`
                        }
                        className={`${
                          isDrawer ? 'h-10' : 'h-9'
                        } rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA]/60 dark:bg-[#0f1c36]/70 font-bold hover:border-[#18181B] dark:hover:border-[#d4af37] disabled:opacity-30 flex items-center justify-center transition-colors`}
                      >
                        {!isAngkaMode && useNativeFont ? (
                          <span className="font-kridhamardawa text-lg leading-none">
                            {kridhaChar}
                          </span>
                        ) : (
                          deg
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Sela/Diam, Perpanjangan, Kempyung (Kepatihan) / Titik (Angka) */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={onInsertSela}
                className="min-h-[36px] rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] dark:hover:border-[#d4af37] font-semibold"
              >
                {isAngkaMode ? '0 Diam' : '. Sela'}
              </button>
              <button
                type="button"
                onClick={onInsertPerpanjangan}
                className="min-h-[36px] rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] dark:hover:border-[#d4af37] font-semibold"
              >
                - Tarik
              </button>
              {isAngkaMode ? (
                onToggleTitik ? (
                  <button
                    type="button"
                    onClick={onToggleTitik}
                    className="min-h-[36px] rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] dark:hover:border-[#d4af37] font-semibold"
                  >
                    . Titik
                  </button>
                ) : (
                  <div />
                )
              ) : (
                <button
                  type="button"
                  onClick={onStartKempyung}
                  className="min-h-[36px] rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] dark:hover:border-[#d4af37] font-semibold"
                >
                  / Kmpy
                </button>
              )}
            </div>

            {isAngkaMode && onToggleKromatik && (
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => onToggleKromatik('naik')}
                  className="min-h-[34px] rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] dark:hover:border-[#d4af37] text-[11px] font-semibold"
                >
                  / Naik
                </button>
                <button
                  type="button"
                  onClick={() => onToggleKromatik('turun')}
                  className="min-h-[34px] rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] dark:hover:border-[#d4af37] text-[11px] font-semibold"
                >
                  \ Turun
                </button>
                <button
                  type="button"
                  onClick={() => onToggleKromatik('pugar')}
                  className="min-h-[34px] rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] dark:hover:border-[#d4af37] text-[11px] font-semibold"
                >
                  ♮ Pugar
                </button>
              </div>
            )}

            <div className="grid grid-cols-4 gap-1">
              {(['J', 'K', 'L', 'U2'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onToggleModifier(m)}
                  className="min-h-[34px] rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] dark:hover:border-[#d4af37] text-[11px] font-medium"
                >
                  {m === 'U2' ? 'Ulang×2' : m}
                </button>
              ))}
            </div>

            {/* Plèsèdan 1-7 hanya di Kepatihan */}
            {!isAngkaMode && (
              <div className="space-y-1">
                <span className="text-[11px] text-[#526075] dark:text-[#9eb0ce] block">
                  Plèsèdan (Shift+Q..U)
                </span>
                <div className="grid grid-cols-7 gap-1">
                  {PITCH_DEGREES.map((deg) => {
                    const disabled = disable4And7 && (deg === 4 || deg === 7);
                    const plesedanGlyph = getPlesedanFontChar(deg);
                    return (
                      <button
                        key={deg}
                        type="button"
                        disabled={disabled}
                        onClick={() => onSetPlesedan(deg)}
                        className="h-8 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] text-[11px] disabled:opacity-30 hover:border-[#18181B] dark:hover:border-[#d4af37] flex items-center justify-center"
                      >
                        {useNativeFont && plesedanGlyph ? (
                          <span className="font-kridhamardawa text-base leading-none">
                            {plesedanGlyph}
                          </span>
                        ) : (
                          `^${deg}`
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Palet Dinamik, Artikulasi & Tempo Tengah Partitur */}
            {(onApplyNoteDynamic || onApplyNoteExpression || onSetActiveGatraTempo) && (
              <div className="space-y-2 pt-2 border-t border-[#E2E6EE] dark:border-[#1f355e]">
                {onApplyNoteDynamic && (
                  <div className="space-y-1">
                    <span className="text-[11px] text-[#526075] dark:text-[#9eb0ce] block">
                      Dinamika Cepat
                    </span>
                    <div className="grid grid-cols-5 gap-1">
                      {(['pp', 'p', 'mp', 'mf', 'f', 'ff', 'cresc', 'decresc'] as const).map(
                        (dyn) => (
                          <button
                            key={dyn}
                            type="button"
                            onClick={() => onApplyNoteDynamic(dyn)}
                            className="h-7 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] dark:hover:border-[#d4af37] text-[10px] font-serif italic font-bold"
                          >
                            {dyn === 'cresc' ? 'cr.' : dyn === 'decresc' ? 'decr.' : dyn}
                          </button>
                        )
                      )}
                      <button
                        type="button"
                        onClick={() => onApplyNoteDynamic(undefined)}
                        title="Hapus dinamika nada aktif"
                        className="col-span-2 h-7 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#DC2626] text-[10px]"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                )}

                {onApplyNoteExpression && (
                  <div className="space-y-1">
                    <span className="text-[11px] text-[#526075] dark:text-[#9eb0ce] block">
                      Artikulasi
                    </span>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          ['staccato', '• Stac'],
                          ['legato', 'Leg'],
                          ['tenuto', '— Ten'],
                          ['accent', '> Aks'],
                          ['fermata', 'Ferm'],
                          ['muted_pitet', '+ Pitet'],
                        ] as const
                      ).map(([expr, lbl]) => (
                        <button
                          key={expr}
                          type="button"
                          onClick={() => onApplyNoteExpression(expr)}
                          className="h-7 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] dark:hover:border-[#d4af37] text-[10px] font-medium"
                        >
                          <span className="inline-flex items-center gap-1">
                            {expr === 'legato' ? <TieIcon /> : expr === 'fermata' ? <FermataIcon /> : null}
                            {lbl}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {onSetActiveGatraTempo && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce] whitespace-nowrap">
                      Tempo Birama:
                    </span>
                    <input
                      type="number"
                      min={10}
                      max={240}
                      value={activeGatraTempo ?? ''}
                      placeholder={String(currentScoreTempo ?? 72)}
                      onChange={(e) => {
                        const raw = e.target.value;
                        onSetActiveGatraTempo(
                          raw ? Math.max(10, Math.min(240, Number(raw))) : undefined
                        );
                      }}
                      className="w-16 px-1.5 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] text-[11px] font-mono-tabular"
                    />
                    {activeGatraTempo !== undefined && (
                      <button
                        type="button"
                        onClick={() => onSetActiveGatraTempo(undefined)}
                        className="text-[10px] text-[#DC2626] underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {uiTab === 'simbol' && (
          <div className="space-y-4">
            {!isAngkaMode && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[#8f6505] dark:text-[#f3d06b]">
                  Kolotomik
                </div>
                {KOLOTOMIK_SYMBOLS.map((sym) => {
                  const fav = favoriteSymbols.includes(sym.kode);
                  const svgKey = mapModifierToSvgGlyphKey(sym.kode);
                  return (
                    <div key={sym.kode} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onToggleModifier(sym.kode)}
                        className="flex-1 min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb]/70 dark:bg-[#0f1c36]/80 hover:border-[#b48612] dark:hover:border-[#d4af37] flex items-center justify-between gap-2"
                      >
                        <span className="font-medium truncate">{sym.label}</span>
                        <span className="flex items-center gap-1.5 shrink-0 text-[#8f6505] dark:text-[#f3d06b]">
                          {useNativeFont ? (
                            <span className="font-kridhamardawa text-base leading-none">
                              {sym.karakterFont}
                            </span>
                          ) : svgKey ? (
                            <KridhamardawaSvgGlyph glyph={svgKey} size={14} />
                          ) : (
                            <span className="font-mono-tabular text-[11px]">{sym.karakterFont}</span>
                          )}
                          <span className="font-mono-tabular text-[11px] text-[#475569] dark:text-[#9eb0ce]">
                            {sym.tombol}
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavoriteSymbol(sym.kode)}
                        aria-label={`Favoritkan ${sym.label}`}
                        className={`min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] ${
                          fav ? 'text-[#b48612] dark:text-[#f3d06b]' : 'text-[#475569]/50'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {!isAngkaMode && (
              <div className="space-y-1.5 pt-2 border-t border-[#cbd5e6] dark:border-[#1f355e]">
                <div className="text-[11px] font-semibold text-[#8f6505] dark:text-[#f3d06b]">
                  Vokal &amp; Rebab
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {[...VOKAL_SYMBOLS, ...REBAB_SYMBOLS].map((sym) => {
                    const svgKey = mapModifierToSvgGlyphKey(sym.kode);
                    return (
                      <button
                        key={sym.kode}
                        type="button"
                        onClick={() => onToggleModifier(sym.kode)}
                        title={sym.label}
                        className="min-h-[36px] px-2 py-1.5 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb]/70 dark:bg-[#0f1c36]/80 hover:border-[#b48612] dark:hover:border-[#d4af37] flex items-center justify-between gap-1 text-left"
                      >
                        <span className="truncate text-[11px] font-medium">{sym.label}</span>
                        <span className="text-[#8f6505] dark:text-[#f3d06b] shrink-0">
                          {useNativeFont ? (
                            <span className="font-kridhamardawa text-base leading-none">
                              {sym.karakterFont}
                            </span>
                          ) : svgKey ? (
                            <KridhamardawaSvgGlyph glyph={svgKey} size={14} />
                          ) : (
                            <span className="font-mono-tabular text-[11px]">{sym.karakterFont}</span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {!isAngkaMode && (
              <div className="space-y-1.5 pt-2 border-t border-[#cbd5e6] dark:border-[#1f355e]">
                <div className="text-[11px] font-semibold text-[#8f6505] dark:text-[#f3d06b]">
                  Kendhang (28 Pukulan)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {KENDHANG_STROKES.map((k) => (
                    <button
                      key={k.kode}
                      type="button"
                      onClick={() => onInsertKendhang(k.kode)}
                      title={`${k.label} (${k.tombol})`}
                      className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb]/70 dark:bg-[#0f1c36]/80 hover:border-[#b48612] dark:hover:border-[#d4af37] text-left flex items-center justify-between gap-1"
                    >
                      <span className="font-semibold text-[11px] truncate">{k.kode}</span>
                      {useNativeFont ? (
                        <span className="font-kridhamardawa text-base leading-none text-[#8f6505] dark:text-[#f3d06b] shrink-0">
                          {k.karakterFont}
                        </span>
                      ) : (
                        <span className="text-[10px] text-[#475569] dark:text-[#9eb0ce] truncate max-w-[60px]">
                          {k.label}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className={`space-y-1.5 ${!isAngkaMode ? 'pt-2 border-t border-[#cbd5e6] dark:border-[#1f355e]' : ''}`}>
              <div className="text-[11px] font-semibold text-[#8f6505] dark:text-[#f3d06b]">
                Penanda &amp; Tanda Ulang
              </div>
              {PENANDA_SYMBOLS.map((p) => {
                const svgKey = mapModifierToSvgGlyphKey(p.kode);
                return (
                  <button
                    key={p.kode}
                    type="button"
                    onClick={() => onInsertPenanda(p.kode)}
                    className="w-full min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb]/70 dark:bg-[#0f1c36]/80 hover:border-[#b48612] dark:hover:border-[#d4af37] flex items-center justify-between text-left"
                  >
                    <span className="font-medium truncate">{p.label}</span>
                    <span className="text-[#8f6505] dark:text-[#f3d06b] shrink-0">
                      {!isAngkaMode && useNativeFont ? (
                        <span className="font-kridhamardawa text-base leading-none">
                          {p.karakterFont}
                        </span>
                      ) : svgKey ? (
                        <KridhamardawaSvgGlyph glyph={svgKey} size={14} />
                      ) : (
                        <span className="font-mono-tabular text-xs">{p.karakterFont}</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {uiTab === 'kustom' && (
          <div className="space-y-2.5">
            {onOpenCustomStudio && (
              <button
                type="button"
                onClick={onOpenCustomStudio}
                className="w-full min-h-[40px] py-2 px-3 rounded-xl bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Studio Notasi (.npack)</span>
              </button>
            )}
            {customPacks.length === 0 && (
              <p className="text-[11px] text-[#526075] dark:text-[#9eb0ce] leading-relaxed">
                Belum ada paket simbol kustom. Gunakan tombol di atas untuk membuat atau mengimpor simbol sendiri.
              </p>
            )}
            {customPacks.map((pack) => (
              <div key={pack.id} className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[#526075] dark:text-[#9eb0ce] truncate">
                  {pack.nama}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {pack.glyphs.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      disabled={!onInsertCustomGlyph}
                      onClick={() => onInsertCustomGlyph?.(pack, g.id, g.kode)}
                      title={`${g.nama}${g.shortcutKey ? ` (${g.shortcutKey})` : ''}`}
                      className="min-h-[36px] px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] dark:hover:border-[#d4af37] flex items-center gap-1.5 text-left"
                    >
                      <svg
                        viewBox="0 0 1000 1000"
                        className="w-4 h-4 shrink-0 text-[#18181B] dark:text-[#d4af37]"
                      >
                        <path
                          d={g.svgPath}
                          fill={g.filled ? 'currentColor' : 'none'}
                          stroke={g.filled ? 'none' : 'currentColor'}
                          strokeWidth={g.strokeWidth ?? 70}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span className="truncate font-medium text-[11px]">{g.kode || g.nama}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tambah Instrumen / Bagian */}
      <div className="p-3 border-t border-[#E2E6EE] dark:border-[#1f355e] space-y-2">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-semibold text-[#0F172A] dark:text-[#f1f5fb]">
            Instrumen &amp; Bagian
          </span>
          {isBlendScore ? (
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => onAddSection('kepatihan')}
                className="text-[11px] font-medium text-[#18181B] dark:text-[#d4af37] hover:underline"
              >
                +Kep
              </button>
              <button
                type="button"
                onClick={() => onAddSection('angka')}
                className="text-[11px] font-medium text-[#18181B] dark:text-[#d4af37] hover:underline"
              >
                +Angka
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAddSection()}
              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#18181B] dark:text-[#d4af37] hover:underline"
            >
              <Plus className="w-3 h-3" />
              <span>Bagian</span>
            </button>
          )}
        </div>
        <label className="space-y-1 block">
          <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce] block">
            Tambah Baris Instrumen
          </span>
          <select
            defaultValue=""
            onChange={(e) => {
              if (!e.target.value) return;
              onAddInstrument(e.target.value as InstrumentType);
              e.target.value = '';
            }}
            className="w-full min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] text-xs"
          >
            <option value="">Tidak memilih</option>
            {groupedInstruments.map((grp) => (
              <optgroup key={grp.group} label={grp.group}>
                {grp.items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                    {item.twoHands ? ' (2 baris)' : ''}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        {onOpenInstrumentSelector && (
          <button
            type="button"
            onClick={onOpenInstrumentSelector}
            className="w-full min-h-[36px] py-1.5 px-2.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] dark:hover:border-[#d4af37] text-[11px] font-medium"
          >
            Katalog Lengkap ({FULL_INSTRUMENT_CATALOG.length}+ Instrumen)...
          </button>
        )}
      </div>
    </aside>
  );
}
