import React, { useEffect, useRef, useState } from 'react';
import { Delete, GripHorizontal, Keyboard, PanelLeft, RotateCcw, X } from 'lucide-react';
import { EditorPreferences, Laras, NotationMode, SistemNada } from '../model/types';
import { FloatingPadState } from '../editor/storage';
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

export type FloatingLockedDuration = 'none' | 'J' | 'K' | 'L' | 'U2';

interface FloatingPapanNadaProps {
  isOpen?: boolean;
  laras: Laras;
  sistemNada?: SistemNada;
  modeInput: NotationMode;
  useNativeFont?: boolean;
  padState: FloatingPadState;
  onUpdatePadState: (patch: Partial<FloatingPadState>) => void;
  modeInputDurasi: EditorPreferences['modeInputDurasi'];
  onChangeModeInputDurasi: (mode: EditorPreferences['modeInputDurasi']) => void;
  lockedDuration: FloatingLockedDuration;
  onChangeLockedDuration: (dur: FloatingLockedDuration) => void;
  sibeliusNoteInput?: boolean;
  onToggleSibeliusMode?: () => void;
  onSetSibeliusDuration?: (digit: 1 | 2 | 3 | 4 | 5 | 6 | 7) => void;
  pendingModifiers: string[];
  pendingPlesedan: 1 | 2 | 3 | 4 | 5 | 6 | 7 | null;
  waitingKempyung: boolean;
  onInsertNote: (derajat: 1 | 2 | 3 | 4 | 5 | 6 | 7, oktaf: -2 | -1 | 0 | 1 | 2, oktafAlt7?: boolean) => void;
  onInsertSela: () => void;
  onInsertPerpanjangan: () => void;
  onToggleModifier: (mod: string) => void;
  onToggleKromatik?: (kind: 'naik' | 'turun' | 'pugar') => void;
  onToggleTitik?: () => void;
  onSetPlesedan: (deg: 1 | 2 | 3 | 4 | 5 | 6 | 7) => void;
  onStartKempyung: () => void;
  onInsertKendhang: (kode: string) => void;
  onInsertPenanda: (kode: string) => void;
  onShiftActiveOctave: (delta: -1 | 1) => void;
  onTransformSelection: (kind: 'retrograde' | 'invert' | 'augment' | 'diminish') => void;
  onSwapLayers12: () => void;
  onRespaceReset: () => void;
  onBackspace: () => void;
  onCancelPending: () => void;
  onOpenFullPalette?: () => void;
  onOpen?: () => void;
  onClose: () => void;
}

const TABS: Array<{ id: FloatingPadState['tab']; label: string; fKey: string }> = [
  { id: 'nada', label: 'Keypad & Nada', fKey: 'F7' },
  { id: 'kolotomik', label: 'Kolotomik', fKey: 'F8' },
  { id: 'vokal', label: 'Artikulasi', fKey: 'F9' },
  { id: 'penanda', label: 'Penanda', fKey: 'F10' },
  { id: 'kendhang', label: 'Kendhang', fKey: 'F11' },
  { id: 'transformasi', label: 'Ubah', fKey: 'F12' },
];

export function FloatingPapanNada({
  isOpen = true,
  laras,
  sistemNada,
  modeInput,
  useNativeFont = false,
  padState,
  onUpdatePadState,
  modeInputDurasi,
  onChangeModeInputDurasi,
  lockedDuration,
  onChangeLockedDuration,
  sibeliusNoteInput = true,
  onToggleSibeliusMode,
  onSetSibeliusDuration,
  pendingModifiers,
  pendingPlesedan,
  waitingKempyung,
  onInsertNote,
  onInsertSela,
  onInsertPerpanjangan,
  onToggleModifier,
  onToggleKromatik,
  onToggleTitik,
  onSetPlesedan,
  onStartKempyung,
  onInsertKendhang,
  onInsertPenanda,
  onShiftActiveOctave,
  onTransformSelection,
  onSwapLayers12,
  onRespaceReset,
  onBackspace,
  onCancelPending,
  onOpenFullPalette,
  onOpen,
  onClose,
}: FloatingPapanNadaProps) {
  const isAngkaMode = modeInput === 'angka';
  const effectiveSistem = sistemNada ?? (isAngkaMode ? 'diatonis_umum' : laras);
  const disable4And7 =
    effectiveSistem === 'slendro' ||
    effectiveSistem === 'pentatonik_mayor' ||
    effectiveSistem === 'pentatonik_minor';
  const visibleTabs = isAngkaMode
    ? TABS.filter((t) => t.id === 'nada' || t.id === 'penanda' || t.id === 'transformasi')
    : TABS;
  const effectiveTab = visibleTabs.some((t) => t.id === padState.tab) ? padState.tab : 'nada';
  const dragOriginRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1024,
    h: typeof window !== 'undefined' ? window.innerHeight : 768,
  }));

  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  // Ketika diminimalkan, tampilkan FAB cepat (khususnya agar selalu mudah diakses di potret & lanskap)
  if (!isOpen) {
    return (
      <div
        id="collapsedKeypadFab"
        className="no-print fixed right-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] sm:bottom-20 z-30 flex items-center gap-1.5"
      >
        {onOpenFullPalette && (
          <button
            type="button"
            onClick={onOpenFullPalette}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#091224]/95 text-[#f3d06b] border border-[#d4af37]/50 shadow-lg text-xs font-semibold backdrop-blur-md active:scale-95"
            title="Buka Palet Lengkap"
          >
            <PanelLeft className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>Palet</span>
          </button>
        )}
        {onOpen && (
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#091224]/95 text-[#f1f5fb] border border-[#d4af37]/50 shadow-lg text-xs font-semibold backdrop-blur-md hover:border-[#f3d06b] active:scale-95"
            title="Buka Keypad Notasi Mengambang (F7-F12)"
          >
            <Keyboard className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>Keypad</span>
          </button>
        )}
      </div>
    );
  }

  const isPortraitCompact = viewport.w < 768 || (viewport.w < 1024 && viewport.h > viewport.w);
  const clampedX = Math.max(8, Math.min(Math.max(8, viewport.w - 364), padState.x));
  const clampedY = Math.max(56, Math.min(Math.max(56, viewport.h - 300), padState.y));

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPortraitCompact) return;
    dragOriginRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: clampedX,
      origY: clampedY,
    };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragOriginRef.current || isPortraitCompact) return;
    const dx = e.clientX - dragOriginRef.current.startX;
    const dy = e.clientY - dragOriginRef.current.startY;
    onUpdatePadState({
      x: Math.max(8, Math.min(window.innerWidth - 364, dragOriginRef.current.origX + dx)),
      y: Math.max(56, Math.min(window.innerHeight - 300, dragOriginRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragOriginRef.current = null;
    setDragging(false);
  };

  return (
    <div
      id="floatingKeypad"
      style={isPortraitCompact ? undefined : { left: clampedX, top: clampedY }}
      className={`no-print fixed z-40 rounded-2xl border border-[#cbd5e6] dark:border-[#1f355e] bg-white/95 dark:bg-[#091224]/95 backdrop-blur-md shadow-2xl text-xs ${
        isPortraitCompact
          ? 'inset-x-2 bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] max-w-lg mx-auto'
          : 'w-[356px]'
      } ${dragging ? 'select-none' : ''}`}
    >
      {/* Header Seret / Dock Sentuh */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className={`px-3 py-2 bg-[#f3f6fb] dark:bg-[#050a14] rounded-t-2xl border-b border-[#cbd5e6] dark:border-[#1f355e] flex items-center justify-between gap-2 ${
          isPortraitCompact ? '' : 'cursor-move touch-none'
        }`}
      >
        <div className="flex items-center gap-1.5 font-semibold text-[#8f6505] dark:text-[#f3d06b] truncate">
          <GripHorizontal className="w-4 h-4 shrink-0 text-[#b48612] dark:text-[#d4af37]" />
          <span className="truncate">
            Papan Nada ({isAngkaMode ? 'Not Angka' : 'Kepatihan'})
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {onOpenFullPalette && (
            <button
              type="button"
              onClick={onOpenFullPalette}
              className="lg:hidden px-2 py-1 rounded-lg bg-[#e2e8f4] dark:bg-[#0f1c36] border border-[#cbd5e6] dark:border-[#1f355e] text-[10px] font-semibold text-[#0f172a] dark:text-[#f3d06b]"
            >
              Palet
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup papan nada mengambang"
            className="min-h-[30px] min-w-[30px] inline-flex items-center justify-center rounded-lg hover:bg-black/10 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tab F7 - F12 */}
      <div className="px-2 pt-1.5 flex items-center gap-1 overflow-x-auto border-b border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb]/60 dark:bg-[#050a14]/50">
        {visibleTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onUpdatePadState({ tab: t.id })}
            className={`px-2.5 py-1.5 rounded-t text-[11px] border-b-2 whitespace-nowrap shrink-0 transition-colors ${
              effectiveTab === t.id
                ? 'border-[#b48612] dark:border-[#d4af37] font-semibold text-[#8f6505] dark:text-[#f3d06b] bg-white dark:bg-[#0f1c36]'
                : 'border-transparent text-[#475569] dark:text-[#9eb0ce] hover:text-[#0f172a] dark:hover:text-[#f1f5fb]'
            }`}
          >
            {t.label} <span className="hidden sm:inline opacity-65 text-[9px]">{t.fKey}</span>
          </button>
        ))}
      </div>

      <div className="p-2.5 sm:p-3 space-y-2.5 max-h-[42dvh] sm:max-h-[360px] overflow-y-auto">
        {(pendingModifiers.length > 0 || (!isAngkaMode && (pendingPlesedan || waitingKempyung))) && (
          <div className="flex items-center justify-between rounded-xl bg-[#b48612]/10 dark:bg-[#d4af37]/15 border border-[#b48612]/30 dark:border-[#d4af37]/35 px-2.5 py-1.5 text-[11px] text-[#8f6505] dark:text-[#f3d06b]">
            <span>
              {!isAngkaMode && waitingKempyung ? 'Pilih nada kempyung... ' : ''}
              {!isAngkaMode && pendingPlesedan ? `Plèsèdan ${pendingPlesedan} ` : ''}
              {pendingModifiers.join('+')}
            </span>
            <button type="button" onClick={onCancelPending} className="underline font-semibold">
              Batal
            </button>
          </div>
        )}

        {effectiveTab === 'nada' && (
          <>
            <div className="flex items-center justify-between gap-1.5 text-[10px]">
              {onToggleSibeliusMode ? (
                <button
                  type="button"
                  onClick={onToggleSibeliusMode}
                  title="Pintasan N: beralih antara Input Nada dan Mode Seleksi/Durasi"
                  className={`px-2 py-1 rounded-lg border font-semibold transition-colors ${
                    sibeliusNoteInput
                      ? 'bg-[#b48612] dark:bg-[#d4af37] text-white dark:text-[#050a14] border-[#b48612] dark:border-[#d4af37]'
                      : 'border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] text-[#0f172a] dark:text-[#f1f5fb]'
                  }`}
                >
                  {sibeliusNoteInput ? 'N: Input Nada' : 'N: Seleksi (1–7 Durasi)'}
                </button>
              ) : (
                <span className="font-semibold text-[#475569] dark:text-[#9eb0ce]">Keypad Durasi</span>
              )}
              <button
                type="button"
                onClick={() =>
                  onChangeModeInputDurasi(
                    modeInputDurasi === 'durasiSebelumNada'
                      ? 'nadaSebelumDurasi'
                      : 'durasiSebelumNada'
                  )
                }
                className="underline text-[#8f6505] dark:text-[#f3d06b] font-medium"
              >
                {modeInputDurasi === 'durasiSebelumNada' ? 'Durasi→Nada' : 'Nada→Durasi'}
              </button>
            </div>

            {/* Keypad Durasi & Modifier ala Avid Sibelius (Numpad 1–7, 0) */}
            <div className="grid grid-cols-4 gap-1 bg-[#f3f6fb] dark:bg-[#050a14] p-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e]">
              {(
                [
                  { digit: 1 as const, label: '1/8', mod: 'L' as const, keyHint: '1' },
                  { digit: 2 as const, label: '1/4', mod: 'K' as const, keyHint: '2' },
                  { digit: 3 as const, label: '1/2', mod: 'J' as const, keyHint: '3' },
                  { digit: 4 as const, label: '1×', mod: 'none' as const, keyHint: '4' },
                ] as const
              ).map((item) => {
                const isActive = lockedDuration === item.mod;
                return (
                  <button
                    key={item.digit}
                    type="button"
                    onClick={() => {
                      if (onSetSibeliusDuration) {
                        onSetSibeliusDuration(item.digit);
                      } else {
                        onChangeLockedDuration(item.mod);
                      }
                    }}
                    title={`Durasi ${item.label} (Keypad ${item.keyHint})`}
                    className={`min-h-[32px] px-1.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center justify-between transition-colors ${
                      isActive
                        ? 'bg-[#b48612] dark:bg-[#d4af37] text-white dark:text-[#050a14] border-[#b48612] dark:border-[#d4af37]'
                        : 'border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37]'
                    }`}
                  >
                    <span className="text-[9px] opacity-65 font-mono-tabular">{item.keyHint}</span>
                    <span className="font-mono-tabular">{item.label}</span>
                  </button>
                );
              })}
              {(
                [
                  { digit: 5 as const, label: '· Titik', keyHint: '5' },
                  { digit: 6 as const, label: '·· Ganda', keyHint: '6' },
                  { digit: 7 as const, label: '⌒ Tie', keyHint: '7' },
                ] as const
              ).map((item) => (
                <button
                  key={item.digit}
                  type="button"
                  onClick={() => onSetSibeliusDuration?.(item.digit)}
                  title={`${item.label} (Keypad ${item.keyHint})`}
                  className="min-h-[30px] px-1.5 py-1 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] text-[10px] font-semibold flex items-center justify-between"
                >
                  <span className="text-[9px] opacity-65 font-mono-tabular">{item.keyHint}</span>
                  <span>{item.label}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={onInsertSela}
                title="Tanda Diam / Sela (R atau Keypad 0)"
                className="min-h-[30px] px-1.5 py-1 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] text-[10px] font-semibold flex items-center justify-between"
              >
                <span className="text-[9px] opacity-65 font-mono-tabular">0</span>
                <span>Diam</span>
              </button>
            </div>

            {([1, 0, -1] as const).map((oct) => (
              <div key={oct} className="grid grid-cols-7 gap-1.5">
                {([1, 2, 3, 4, 5, 6, 7] as const).map((deg) => {
                  const disabled = disable4And7 && (deg === 4 || deg === 7);
                  const kridhaChar = noteToKridhamardawaChar(deg, oct);
                  return (
                    <button
                      key={deg}
                      type="button"
                      disabled={disabled}
                      onClick={() => onInsertNote(deg, oct)}
                      className="vkey min-h-[40px] sm:h-9 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] active:scale-95 font-bold disabled:opacity-30 flex flex-col items-center justify-center leading-none transition-transform"
                    >
                      {!isAngkaMode && useNativeFont ? (
                        <span className="font-kridhamardawa text-xl leading-none">
                          {kridhaChar}
                        </span>
                      ) : (
                        <>
                          {oct === 1 && <span className="text-[8px]">•</span>}
                          <span className="text-sm sm:text-xs">{deg}</span>
                          {oct === -1 && <span className="text-[8px]">•</span>}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}

            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={onInsertSela}
                className="min-h-[38px] py-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] font-semibold"
              >
                {isAngkaMode ? '0 Diam' : '. Sela'}
              </button>
              <button
                type="button"
                onClick={onInsertPerpanjangan}
                className="min-h-[38px] py-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] font-semibold"
              >
                - Tarik
              </button>
              {isAngkaMode ? (
                onToggleTitik ? (
                  <button
                    type="button"
                    onClick={onToggleTitik}
                    className="min-h-[38px] py-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] font-semibold"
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
                  className="min-h-[38px] py-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] font-semibold"
                >
                  / Kmpy
                </button>
              )}
              <button
                type="button"
                onClick={onBackspace}
                className="min-h-[38px] py-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-red-500 inline-flex items-center justify-center"
                title="Hapus"
              >
                <Delete className="w-4 h-4" />
              </button>
            </div>

            {isAngkaMode && onToggleKromatik && (
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => onToggleKromatik('naik')}
                  className="min-h-[36px] py-1 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] font-semibold"
                >
                  / Naik (+½)
                </button>
                <button
                  type="button"
                  onClick={() => onToggleKromatik('turun')}
                  className="min-h-[36px] py-1 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] font-semibold"
                >
                  \ Turun (-½)
                </button>
                <button
                  type="button"
                  onClick={() => onToggleKromatik('pugar')}
                  className="min-h-[36px] py-1 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] font-semibold"
                >
                  ♮ Pugar (n)
                </button>
              </div>
            )}

            {!isAngkaMode && (
              <div className="grid grid-cols-7 gap-1">
                {([1, 2, 3, 4, 5, 6, 7] as const).map((deg) => {
                  const plesedanGlyph = getPlesedanFontChar(deg);
                  return (
                    <button
                      key={deg}
                      type="button"
                      disabled={disable4And7 && (deg === 4 || deg === 7)}
                      onClick={() => onSetPlesedan(deg)}
                      className="min-h-[32px] py-1 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] text-[10px] disabled:opacity-30 flex items-center justify-center"
                    >
                      {useNativeFont && plesedanGlyph ? (
                        <span className="font-kridhamardawa text-sm leading-none">
                          {plesedanGlyph}
                        </span>
                      ) : (
                        `^${deg}`
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}

        {effectiveTab === 'kolotomik' && !isAngkaMode && (
          <div className="grid grid-cols-2 gap-1.5">
            {KOLOTOMIK_SYMBOLS.map((s) => {
              const svgKey = mapModifierToSvgGlyphKey(s.kode);
              return (
                <button
                  key={s.kode}
                  type="button"
                  onClick={() => onToggleModifier(s.kode)}
                  className="min-h-[40px] px-2.5 py-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] flex items-center justify-between gap-1.5"
                >
                  <span className="truncate font-medium">{s.label}</span>
                  <span className="inline-flex items-center gap-1 shrink-0 text-[#8f6505] dark:text-[#f3d06b]">
                    {useNativeFont ? (
                      <span className="font-kridhamardawa text-lg leading-none">
                        {s.karakterFont}
                      </span>
                    ) : svgKey ? (
                      <KridhamardawaSvgGlyph glyph={svgKey} size={15} />
                    ) : (
                      <span className="font-mono-tabular opacity-70">{s.karakterFont}</span>
                    )}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                onToggleModifier('N');
                onToggleModifier('P');
              }}
              className="min-h-[40px] px-2.5 py-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] flex items-center justify-between gap-1.5"
            >
              <span className="truncate font-medium">Kempul Kenong</span>
              <span className="text-[#8f6505] dark:text-[#f3d06b]">
                {useNativeFont ? (
                  <span className="font-kridhamardawa text-lg leading-none">np</span>
                ) : (
                  <KridhamardawaSvgGlyph glyph="kempul_kenong" size={15} />
                )}
              </span>
            </button>
          </div>
        )}

        {effectiveTab === 'vokal' && !isAngkaMode && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              {VOKAL_SYMBOLS.map((v) => {
                const svgKey = mapModifierToSvgGlyphKey(v.kode);
                return (
                  <button
                    key={v.kode}
                    type="button"
                    onClick={() => onToggleModifier(v.kode)}
                    className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] flex items-center justify-between gap-1"
                  >
                    <span className="truncate">{v.label}</span>
                    <span className="text-[#8f6505] dark:text-[#f3d06b] shrink-0">
                      {useNativeFont ? (
                        <span className="font-kridhamardawa text-lg leading-none">
                          {v.karakterFont}
                        </span>
                      ) : svgKey ? (
                        <KridhamardawaSvgGlyph glyph={svgKey} size={15} />
                      ) : (
                        <span className="font-mono-tabular opacity-75">{v.karakterFont}</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="text-[10px] font-semibold text-[#475569] dark:text-[#9eb0ce] pt-1 border-t border-[#cbd5e6] dark:border-[#1f355e]">
              Rebab (Kòsòk)
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {REBAB_SYMBOLS.map((r) => {
                const svgKey = mapModifierToSvgGlyphKey(r.kode);
                return (
                  <button
                    key={r.kode}
                    type="button"
                    onClick={() => onToggleModifier(r.kode)}
                    className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] flex items-center justify-between gap-1"
                  >
                    <span className="truncate">{r.label}</span>
                    <span className="text-[#8f6505] dark:text-[#f3d06b] shrink-0">
                      {useNativeFont ? (
                        <span className="font-kridhamardawa text-lg leading-none">
                          {r.karakterFont}
                        </span>
                      ) : svgKey ? (
                        <KridhamardawaSvgGlyph glyph={svgKey} size={15} />
                      ) : (
                        <span className="font-mono-tabular opacity-75">{r.karakterFont}</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {effectiveTab === 'penanda' && (
          <div className="grid grid-cols-2 gap-1.5">
            {PENANDA_SYMBOLS.map((p) => {
              const svgKey = mapModifierToSvgGlyphKey(p.kode);
              return (
                <button
                  key={p.kode}
                  type="button"
                  onClick={() => onInsertPenanda(p.kode)}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] flex items-center justify-between gap-1"
                >
                  <span className="truncate">{p.label}</span>
                  <span className="text-[#8f6505] dark:text-[#f3d06b] shrink-0">
                    {!isAngkaMode && useNativeFont ? (
                      <span className="font-kridhamardawa text-lg leading-none">
                        {p.karakterFont}
                      </span>
                    ) : svgKey ? (
                      <KridhamardawaSvgGlyph glyph={svgKey} size={15} />
                    ) : (
                      <span className="font-mono-tabular">{p.karakterFont}</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {effectiveTab === 'kendhang' && !isAngkaMode && (
          <div className="grid grid-cols-3 gap-1.5">
            {KENDHANG_STROKES.map((k) => (
              <button
                key={k.kode}
                type="button"
                onClick={() => onInsertKendhang(k.kode)}
                title={`${k.label} (${k.tombol})`}
                className="min-h-[38px] px-2 py-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] font-semibold flex items-center justify-between gap-1"
              >
                <span className="truncate text-[11px]">{k.kode}</span>
                {useNativeFont && (
                  <span className="font-kridhamardawa text-lg leading-none text-[#8f6505] dark:text-[#f3d06b] shrink-0">
                    {k.karakterFont}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {effectiveTab === 'transformasi' && (
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onShiftActiveOctave(1)}
              className="min-h-[38px] py-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37]"
            >
              Oktaf +1
            </button>
            <button
              type="button"
              onClick={() => onShiftActiveOctave(-1)}
              className="min-h-[38px] py-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37]"
            >
              Oktaf -1
            </button>
            <button
              type="button"
              onClick={() => onTransformSelection('retrograde')}
              className="min-h-[38px] py-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37]"
            >
              Retrograde
            </button>
            <button
              type="button"
              onClick={() => onTransformSelection('invert')}
              className="min-h-[38px] py-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37]"
            >
              Inversi
            </button>
            <button
              type="button"
              onClick={onSwapLayers12}
              className="min-h-[38px] py-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37]"
            >
              Tukar L1↔L2
            </button>
            <button
              type="button"
              onClick={onRespaceReset}
              className="min-h-[38px] py-1.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] inline-flex items-center justify-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Posisi</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
