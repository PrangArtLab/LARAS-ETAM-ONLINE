import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Copy,
  CornerDownLeft,
  FilePlus2,
  Minus,
  Plus,
  Scissors,
  Trash2,
} from 'lucide-react';
import {
  Cell,
  CellAddress,
  CustomAnchorRole,
  CustomNotationPack,
  DeskTexture,
  Gatra,
  InstrumentTrack,
  InstrumentType,
  LayerNumber,
  Score,
  TimeSignatureSpec,
  Token,
} from '../model/types';
import { getEffectiveSistemNada, isTwoRowInstrument } from '../model/migration';
import { getPaperPixels, MM_TO_PX_96 } from '../model/paper';
import {
  formatScoreLarasPathetLabel,
  LARAS_LABELS,
  PATHET_LABELS,
  resolveEffectiveSectionTimeSignature,
  resolveNotationContext,
  resolveSectionNotation,
  SISTEM_NADA_ANGKA_LABELS,
} from '../model/notationContext';
import {
  formatTimeSignatureLabel,
  getBeatGroupRanges,
  getExpectedCellCount,
} from '../model/timeSignature';
import { countGatraBeats } from '../model/validation';
import { resolveCustomGlyph } from '../notasi/customNotation';
import { tokenToAngkaText, tokenToKridhamardawaRaw } from '../notasi/conversion';
import { KRIDHAMARDAWA_CREDIT } from '../notasi/kridhamardawa';
import { INSTRUMENT_CATALOG, isRebabInstrument, isVocalInstrument } from '../notasi/midiInstruments';
import { CATALOG_BY_ID, isCatalogTwoHands } from '../audio/instrumentCatalog';
import {
  formatKeySignatureLabel,
  formatTempoDisplay,
  getScaledPitchName,
  SOLMISASI_BY_DEGREE,
  TANGGA_NADA_INFO,
} from '../notasi/teoriAngka';

export type CanvasViewMode = 'page' | 'continuous' | 'panorama' | 'parts';

export const INSTRUMENT_LABELS: Record<InstrumentType, string> = Object.fromEntries(
  INSTRUMENT_CATALOG.map((entry) => [entry.id, entry.label])
) as Record<InstrumentType, string>;

interface ScoreCanvasProps {
  score: Score;
  customPacks?: CustomNotationPack[];
  activeCell: CellAddress;
  activeLayer: LayerNumber;
  layerFilter: 'all' | LayerNumber;
  hideEmptyTracks: boolean;
  customPartOrder: InstrumentType[];
  pengingatLarasBaris: boolean;
  selectionAnchor: CellAddress | null;
  explicitSelection: CellAddress[];
  playingAddress: CellAddress | null;
  zoomPercent: number;
  viewMode: CanvasViewMode;
  extractInstrumentFilter: InstrumentType | 'all';
  useNativeFont: boolean;
  enableSs01: boolean;
  istirahatPanjangOtomatis: boolean;
  deskTexture: DeskTexture;
  posisiGarisDurasi?: 'bawah' | 'atas';
  gayaOktaf?: 'titik' | 'garis';
  ukuranHurufNotasi?: 'kecil' | 'sedang' | 'besar';
  showHandles: boolean;
  creamPaper?: boolean;
  showGrid?: boolean;
  showRuler?: boolean;
  readOnly: boolean;
  onSelectCell: (addr: CellAddress, extend?: boolean) => void;
  onLongPressCell?: (addr: CellAddress) => void;
  onSelectGatra?: (bagianIdx: number, instrumenIdx: number, gatraIdx: number) => void;
  onSelectRange?: (anchor: CellAddress, focus: CellAddress) => void;
  onChangeZoom?: (pct: number) => void;
  onUpdateLirik: (addr: CellAddress, lirik: string) => void;
  onUpdateCellAkor?: (addr: CellAddress, akor: string) => void;
  onUpdateJariRebab: (addr: CellAddress, jari: '' | 'a' | 'b' | 'c' | 'd') => void;
  onUpdateNamaTabuhan: (
    bagianIdx: number,
    instrumenIdx: number,
    gatraIdx: number,
    nama: string
  ) => void;
  onToggleBreak: (
    bagianIdx: number,
    instrumenIdx: number,
    gatraIdx: number,
    kind: 'system' | 'page'
  ) => void;
  onAddGatra: (bagianIdx: number, instrumenIdx: number) => void;
  onDuplicateGatra: (bagianIdx: number, instrumenIdx: number, gatraIdx: number) => void;
  onRemoveGatra: (bagianIdx: number, instrumenIdx: number, gatraIdx: number) => void;
  onAddCellInGatra?: (bagianIdx: number, instrumenIdx: number, gatraIdx: number) => void;
  onRemoveCellInGatra?: (bagianIdx: number, instrumenIdx: number, gatraIdx: number) => void;
  onRemoveInstrument: (bagianIdx: number, instrumenIdx: number) => void;
  onReorderInstrument?: (bagianIdx: number, instrumenIdx: number, delta: -1 | 1) => void;
  onOpenInstrumentPickerForTrack?: (bagianIdx: number, instrumenIdx: number) => void;
  onRemoveSection: (bagianIdx: number) => void;
  onAddSection: (notasi?: 'kepatihan' | 'angka' | 'ganda', label?: string) => void;
  onUpdateSectionLabel: (bagianIdx: number, label: string) => void;
  onUpdateInstrumentLabel: (bagianIdx: number, instrumenIdx: number, label: string) => void;
  onOpenHeaderModal: () => void;
  onOpenBiramaModal?: (
    scope?: 'score' | 'section' | 'gatra',
    bagianIdx?: number,
    gatraIdx?: number
  ) => void;
  onViewportMeasure?: (size: { width: number; height: number }) => void;
}

const KOLOTOMIK_BADGES: Record<string, string> = {
  N: '⌒',
  P: '▽',
  G: '◯',
  '=': '≍',
  '-': 'ˉ',
  S0: ')',
  S9: '(',
  SG: '◎',
  SJ: '+',
};

function isGatraEmptyOrRest(g: Gatra): boolean {
  return g.sel.every((c) => {
    const t = c.lapisan?.[1];
    return !t || (t.tipe === 'sela' && (!t.mod || t.mod.length === 0));
  });
}

function isTrackCompletelyEmpty(ins: InstrumentTrack): boolean {
  return ins.gatra.every((g) =>
    g.sel.every((c) => !c.lapisan?.[1] && !c.lapisan?.[2] && !c.lirik && !c.simbolAkor)
  );
}

function getSubdivisionBeamLevel(token: Token | null | undefined): 0 | 1 | 2 | 3 {
  if (!token) return 0;
  if (token.tipe !== 'nada' && token.tipe !== 'sela' && token.tipe !== 'perpanjangan') return 0;
  const mods = token.mod ?? [];
  if (mods.includes('L')) return 3;
  if (mods.includes('K') || mods.includes('U2')) return 2;
  if (mods.includes('J') || mods.includes('X')) return 1;
  return 0;
}

function getAnchorPositionClass(anchor: CustomAnchorRole): string {
  switch (anchor) {
    case 'top_center':
      return '-top-2.5 left-1/2 -translate-x-1/2';
    case 'top_left':
      return '-top-2 -left-2';
    case 'top_right':
      return '-top-2 -right-2';
    case 'bottom_center':
      return '-bottom-2.5 left-1/2 -translate-x-1/2';
    case 'bottom_left':
      return '-bottom-2 -left-2';
    case 'bottom_right':
      return '-bottom-2 -right-2';
    case 'extender':
      return '-bottom-1.5 inset-x-0 mx-auto';
    case 'overlay':
    case 'notehead':
    default:
      return 'inset-0 m-auto';
  }
}

function CustomSvgGlyphView({
  svgPath,
  strokeWidth,
  sizeClass = 'w-4 h-4',
}: {
  svgPath: string;
  strokeWidth?: number;
  sizeClass?: string;
}) {
  return (
    <svg
      viewBox="0 0 1000 1000"
      className={`${sizeClass} pointer-events-none shrink-0`}
      aria-hidden="true"
    >
      <path
        d={svgPath}
        fill={strokeWidth && strokeWidth > 0 ? 'none' : 'currentColor'}
        stroke={strokeWidth && strokeWidth > 0 ? 'currentColor' : 'none'}
        strokeWidth={strokeWidth ?? 0}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function renderAngkaOctaveMarks(
  oktaf: number,
  gayaOktaf: 'titik' | 'garis',
  side: 'top' | 'bottom'
) {
  const count = side === 'top' ? Math.max(0, oktaf) : Math.max(0, -oktaf);
  if (count === 0) return null;
  const h = count * 5 + 2;
  return (
    <svg
      viewBox={`0 0 18 ${h}`}
      width="18"
      height={h}
      className="pointer-events-none shrink-0 text-current"
      aria-hidden="true"
    >
      {Array.from({ length: count }).map((_, idx) => {
        const cy = 2.5 + idx * 5;
        return gayaOktaf === 'garis' ? (
          <line
            key={idx}
            x1="3"
            y1={cy}
            x2="15"
            y2={cy}
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        ) : (
          <circle key={idx} cx="9" cy={cy} r="1.8" fill="currentColor" />
        );
      })}
    </svg>
  );
}

function renderSingleAngkaToneSvg({
  label,
  oktaf,
  kromatik,
  titik,
  gayaOktaf,
  fontSizeClass,
}: {
  label: string;
  oktaf: number;
  kromatik?: 'naik' | 'turun' | 'pugar';
  titik?: 0 | 1 | 2;
  gayaOktaf: 'titik' | 'garis';
  fontSizeClass: string;
}) {
  return (
    <span className="inline-flex flex-col items-center leading-none">
      {renderAngkaOctaveMarks(oktaf, gayaOktaf, 'top')}
      <span className="relative inline-flex items-center justify-center px-0.5">
        <span className={`font-serif font-semibold leading-none ${fontSizeClass}`}>
          {label}
        </span>
        {kromatik === 'naik' && (
          <svg
            viewBox="0 0 22 22"
            className="absolute inset-0 w-full h-full pointer-events-none text-current"
            aria-hidden="true"
          >
            <line x1="4" y1="18" x2="18" y2="4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        )}
        {kromatik === 'turun' && (
          <svg
            viewBox="0 0 22 22"
            className="absolute inset-0 w-full h-full pointer-events-none text-current"
            aria-hidden="true"
          >
            <line x1="4" y1="4" x2="18" y2="18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        )}
        {kromatik === 'pugar' && (
          <span
            className="ml-0.5 text-[10px] font-bold leading-none select-none"
            title="Tanda pugar (♮)"
          >
            ♮
          </span>
        )}
        {titik && titik > 0 ? (
          <svg
            viewBox={titik === 2 ? '0 0 12 10' : '0 0 7 10'}
            width={titik === 2 ? 12 : 7}
            height={10}
            className="ml-0.5 self-end mb-0.5 shrink-0 pointer-events-none text-current"
            aria-hidden="true"
          >
            <circle cx="3" cy="6.5" r="1.8" fill="currentColor" />
            {titik === 2 && <circle cx="8.5" cy="6.5" r="1.8" fill="currentColor" />}
          </svg>
        ) : null}
      </span>
      {renderAngkaOctaveMarks(oktaf, gayaOktaf, 'bottom')}
    </span>
  );
}

function TokenRender({
  token,
  mode,
  score,
  customPacks,
  useNativeFont,
  enableSs01,
  gayaOktaf = 'titik',
  ukuranHurufNotasi = 'sedang',
  supressIndividualUnderline = false,
}: {
  token: Token | null | undefined;
  mode: 'angka' | 'kepatihan';
  score: Score;
  customPacks: CustomNotationPack[];
  useNativeFont: boolean;
  enableSs01: boolean;
  gayaOktaf?: 'titik' | 'garis';
  ukuranHurufNotasi?: 'kecil' | 'sedang' | 'besar';
  supressIndividualUnderline?: boolean;
}) {
  if (!token) {
    return <span className="text-[#94A3B8] dark:text-[#6B6257] select-none">·</span>;
  }

  const resolvedCustomGlyph = token.customGlyph
    ? resolveCustomGlyph(token.customGlyph, customPacks, score)
    : null;

  // Token murni berjenis kustom (.npack)
  if (token.tipe === 'kustom') {
    return (
      <span
        className={`relative inline-flex items-center justify-center leading-none ${
          token.ditandaiMerah ? 'text-[#DC2626] dark:text-[#F08A80]' : ''
        }`}
        title={resolvedCustomGlyph?.nama ?? token.kode ?? 'Simbol Kustom'}
      >
        {resolvedCustomGlyph ? (
          <CustomSvgGlyphView
            svgPath={resolvedCustomGlyph.svgPath}
            strokeWidth={resolvedCustomGlyph.strokeWidth}
            sizeClass="w-5 h-5"
          />
        ) : (
          <span className="text-[16px] font-bold">{token.kode ?? '◆'}</span>
        )}
      </span>
    );
  }

  if (mode === 'angka') {
    const mods = token.mod ?? [];
    const hasUnder1 = !supressIndividualUnderline && (mods.includes('J') || mods.includes('X'));
    const hasUnder2 =
      !supressIndividualUnderline && (mods.includes('U2') || mods.includes('K') || mods.includes('L'));
    const kolLabels = mods
      .filter((m) => ['N', 'P', 'G', '=', '-', 'S0', 'S9', 'SG', 'SJ'].includes(m))
      .map((m) => (m === 'N' ? 'Kn' : m === 'P' ? 'Kp' : m === '=' ? 'Kt' : m === '-' ? 'Km' : 'G'));

    const fontSizeClass =
      ukuranHurufNotasi === 'kecil'
        ? 'text-[15px]'
        : ukuranHurufNotasi === 'besar'
        ? 'text-[23px]'
        : 'text-[19px]';

    const baseLabel =
      token.isStandaloneDot
        ? '•'
        : token.tipe === 'sela'
        ? '0'
        : token.tipe === 'perpanjangan'
        ? '-'
        : token.tipe === 'penanda'
        ? token.kode === 'ULANG-BUKA'
          ? '|:'
          : token.kode === 'ULANG-TUTUP'
          ? ':|'
          : token.kode ?? ''
        : String(token.derajat ?? 1);

    const pitchTitle =
      token.tipe === 'nada' && token.derajat
        ? `${SOLMISASI_BY_DEGREE[token.derajat]} (${getScaledPitchName(
            token.derajat,
            score.nadaDasar,
            token.kromatik
          )})`
        : token.tipe === 'sela'
        ? 'Tanda diam (0)'
        : undefined;

    const stackedUpper = token.nadaTumpuk ? [...token.nadaTumpuk].reverse() : [];
    const dynText =
      token.dinamik === 'cresc'
        ? 'cresc.'
        : token.dinamik === 'decresc'
        ? 'decresc.'
        : token.dinamik;

    return (
      <span
        title={pitchTitle}
        className={`relative inline-flex flex-col items-center leading-none ${
          token.ditandaiMerah || token.isStandaloneDot
            ? 'text-[#DC2626] dark:text-[#F08A80] font-bold'
            : ''
        }`}
      >
        {kolLabels.length > 0 && (
          <span className="text-[9px] font-mono-tabular text-[#18181B] dark:text-[#d4af37] -mb-0.5">
            {kolLabels.join('')}
          </span>
        )}

        {/* Ekspresi di atas nada: Fermata, Staccato, Staccatissimo, Tenuto, Accent, Marcato, Sforzando, Pizzicato, Tremolo, Trill, Pitet, Tuplet, Legato */}
        {token.ekspresi === 'fermata' && (
          <svg viewBox="0 0 24 12" width="20" height="10" className="-mt-1 mb-0.5 pointer-events-none text-current" aria-hidden="true">
            <path d="M 3 10 A 9 7 0 0 1 21 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="12" cy="8" r="1.8" fill="currentColor" />
          </svg>
        )}
        {token.ekspresi === 'staccato' && (
          <svg viewBox="0 0 10 10" width="8" height="8" className="-mt-1 mb-1 pointer-events-none text-current" aria-hidden="true">
            <circle cx="5" cy="4" r="2.6" fill="currentColor" />
          </svg>
        )}
        {token.ekspresi === 'staccatissimo' && (
          <svg viewBox="0 0 10 12" width="8" height="10" className="-mt-1 mb-0.5 pointer-events-none text-current" aria-hidden="true">
            <path d="M 2 1 L 8 1 L 5 10 Z" fill="currentColor" />
          </svg>
        )}
        {token.ekspresi === 'tenuto' && (
          <svg viewBox="0 0 16 6" width="14" height="5" className="-mt-0.5 mb-0.5 pointer-events-none text-current" aria-hidden="true">
            <line x1="1" y1="3" x2="15" y2="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        )}
        {token.ekspresi === 'accent' && (
          <svg viewBox="0 0 16 10" width="13" height="8" className="-mt-1 mb-0.5 pointer-events-none text-current" aria-hidden="true">
            <path d="M 2 1.5 L 14 5 L 2 8.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
        {token.ekspresi === 'marcato' && (
          <svg viewBox="0 0 14 10" width="11" height="8" className="-mt-1 mb-0.5 pointer-events-none text-current" aria-hidden="true">
            <path d="M 2 8.5 L 7 1.5 L 12 8.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
        {token.ekspresi === 'trill' && (
          <span className="-mt-1 mb-0.5 text-[9px] font-serif italic font-bold leading-none pointer-events-none">
            tr
          </span>
        )}
        {token.ekspresi === 'tremolo' && (
          <svg viewBox="0 0 16 10" width="14" height="8" className="-mt-1 mb-0.5 pointer-events-none text-current" aria-hidden="true">
            <line x1="2" y1="8" x2="6" y2="2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="6" y1="8" x2="10" y2="2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="10" y1="8" x2="14" y2="2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        )}
        {token.ekspresi === 'muted_pitet' && (
          <span className="-mt-1 mb-0.5 text-[10px] font-bold leading-none pointer-events-none" title="Pitet / Redam">
            +
          </span>
        )}
        {token.ekspresi === 'pizzicato' && (
          <span className="-mt-1 mb-0.5 text-[8px] font-serif italic leading-none pointer-events-none">
            pizz.
          </span>
        )}
        {token.ekspresi === 'sforzando' && (
          <span className="-mt-1 mb-0.5 text-[9px] font-serif italic font-bold leading-none pointer-events-none">
            sfz
          </span>
        )}
        {token.tuplet && (
          <svg viewBox="0 0 28 11" width="24" height="10" className="-mt-1 mb-0.5 pointer-events-none text-current" aria-hidden="true">
            <path d="M 2 9 Q 14 2 26 9" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <text x="14" y="7" textAnchor="middle" fontSize="8" fontWeight="bold" fill="currentColor">
              {token.tuplet}
            </text>
          </svg>
        )}
        {(token.legato || token.ekspresi === 'legato') && (
          <svg viewBox="0 0 32 8" width="28" height="7" className="-mt-0.5 mb-0.5 pointer-events-none text-current" aria-hidden="true">
            <path d="M 1 7 Q 16 0 31 7" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        )}

        {/* Akor bertumpuk vertikal (nada terendah di bawah) + Arpeggio / Glissando opsional */}
        <span className="relative inline-flex items-center">
          {token.glissando && (
            <svg viewBox="0 0 12 18" width="9" height="15" className="mr-0.5 pointer-events-none text-[#18181B] dark:text-[#d4af37]" aria-hidden="true">
              <line x1="2" y1="15" x2="10" y2="3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          )}
          {token.ekspresi === 'arpeggio' && (
            <svg viewBox="0 0 8 34" width="7" height="28" className="mr-0.5 pointer-events-none text-current" aria-hidden="true">
              <path
                d="M 4 1 Q 1 5 4 9 Q 7 13 4 17 Q 1 21 4 25 Q 7 29 4 33"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          )}
          <span className="inline-flex flex-col items-center">
            {stackedUpper.map((st, idx) => (
              <span key={idx} className="leading-none opacity-95 mb-0.5">
                {renderSingleAngkaToneSvg({
                  label: String(st.derajat),
                  oktaf: st.oktaf,
                  kromatik: st.kromatik,
                  gayaOktaf,
                  fontSizeClass: 'text-[14px]',
                })}
              </span>
            ))}
            <span
              className={`relative inline-flex items-center justify-center ${
                hasUnder2
                  ? 'border-b-[3px] border-double border-current pb-0.5'
                  : hasUnder1
                  ? 'border-b-[1.5px] border-current pb-0.5'
                  : ''
              }`}
            >
              {renderSingleAngkaToneSvg({
                label: baseLabel,
                oktaf: token.tipe === 'nada' ? token.oktaf ?? 0 : 0,
                kromatik: token.kromatik,
                titik: token.titik,
                gayaOktaf,
                fontSizeClass,
              })}
              {token.tie && (
                <svg
                  viewBox="0 0 22 8"
                  width="20"
                  height="7"
                  className="absolute -right-3 -bottom-1.5 pointer-events-none text-current"
                  aria-hidden="true"
                >
                  <path d="M 1 1 Q 11 8 21 1" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              )}
            </span>
          </span>
        </span>

        {dynText && (
          <span className="mt-0.5 text-[10px] italic font-serif font-bold text-[#18181B] dark:text-[#d4af37] leading-none">
            {dynText}
          </span>
        )}

        {resolvedCustomGlyph && (
          <span className={`absolute ${getAnchorPositionClass(resolvedCustomGlyph.anchor)}`}>
            <CustomSvgGlyphView
              svgPath={resolvedCustomGlyph.svgPath}
              strokeWidth={resolvedCustomGlyph.strokeWidth}
              sizeClass="w-3.5 h-3.5"
            />
          </span>
        )}
      </span>
    );
  }

  // Mode Kepatihan
  const raw = tokenToKridhamardawaRaw(token);
  const mods = token.mod ?? [];
  const hasHarga = mods.includes('J') || mods.includes('K') || mods.includes('L');
  const hasKempyung = Boolean(token.kempyungPasangan);
  const kepDynText =
    token.dinamik === 'cresc'
      ? 'cresc.'
      : token.dinamik === 'decresc'
      ? 'decresc.'
      : token.dinamik;
  const kepExprBadge =
    token.ekspresi === 'staccato'
      ? '•'
      : token.ekspresi === 'staccatissimo'
      ? '▾'
      : token.ekspresi === 'tenuto'
      ? '—'
      : token.ekspresi === 'accent'
      ? '>'
      : token.ekspresi === 'marcato'
      ? '^'
      : token.ekspresi === 'sforzando'
      ? 'sfz'
      : token.ekspresi === 'pizzicato'
      ? 'pizz.'
      : token.ekspresi === 'tremolo'
      ? '///'
      : token.ekspresi === 'trill'
      ? 'tr'
      : token.ekspresi === 'muted_pitet'
      ? '+'
      : token.ekspresi === 'fermata'
      ? '𝄐'
      : token.ekspresi === 'arpeggio'
      ? '〰'
      : undefined;

  const hasVokalLiga = mods.includes('Z') || mods.includes('X') || mods.includes('C');
  const kepFontSizeClass =
    ukuranHurufNotasi === 'kecil'
      ? 'text-[20px]'
      : ukuranHurufNotasi === 'besar'
      ? 'text-[29px]'
      : 'text-[24px]';

  if (useNativeFont) {
    const featureClasses = [
      'relative inline-block font-kridhamardawa',
      kepFontSizeClass,
      hasHarga || hasVokalLiga ? 'kridhamardawa-liga' : '',
      hasKempyung ? 'kridhamardawa-ss02' : '',
      enableSs01 ? 'kridhamardawa-ss01' : '',
      token.ditandaiMerah ? 'text-[#DC2626] dark:text-[#F08A80]' : '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <span
        className={featureClasses}
        style={{
          transform:
            token.offsetX || token.offsetY
              ? `translate(${token.offsetX ?? 0}px, ${token.offsetY ?? 0}px)`
              : undefined,
        }}
        data-raw-token={raw}
      >
        {kepExprBadge && (
          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 font-sans text-[9px] font-bold leading-none pointer-events-none">
            {kepExprBadge}
          </span>
        )}
        {token.glissando && (
          <span className="font-sans text-[12px] text-[#18181B] dark:text-[#d4af37] mr-0.5 pointer-events-none">
            ⁄
          </span>
        )}
        {raw}
        {kepDynText && (
          <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 font-serif italic text-[9px] font-bold text-[#18181B] dark:text-[#d4af37] leading-none pointer-events-none">
            {kepDynText}
          </span>
        )}
        {resolvedCustomGlyph && (
          <span className={`absolute ${getAnchorPositionClass(resolvedCustomGlyph.anchor)}`}>
            <CustomSvgGlyphView
              svgPath={resolvedCustomGlyph.svgPath}
              strokeWidth={resolvedCustomGlyph.strokeWidth}
              sizeClass="w-3.5 h-3.5"
            />
          </span>
        )}
      </span>
    );
  }

  // Fallback tipografi bersih sebelum berkas .ttf Kridhamardawa diunggah
  const kolMarks = mods.filter((m) => KOLOTOMIK_BADGES[m]);
  const hargaLine = mods.includes('L') ? 3 : mods.includes('K') ? 2 : mods.includes('J') ? 1 : 0;

  return (
    <span
      className={`relative inline-flex flex-col items-center justify-center leading-none ${
        token.ditandaiMerah ? 'text-[#DC2626] dark:text-[#F08A80] font-bold' : ''
      }`}
      data-raw-token={raw}
    >
      {kepExprBadge && (
        <span className="text-[9px] font-bold leading-none -mt-1 mb-0.5 pointer-events-none">
          {kepExprBadge}
        </span>
      )}
      {kolMarks.length > 0 && (
        <span className="text-[10px] font-semibold text-[#18181B] dark:text-[#d4af37] -mb-0.5">
          {kolMarks.map((m) => KOLOTOMIK_BADGES[m]).join('')}
          {token.plesedan ? (
            <span className="plesedan-sup">{token.plesedan}</span>
          ) : null}
        </span>
      )}
      {hargaLine > 0 && (
        <span className="w-full flex flex-col gap-[1.5px] mb-0.5">
          {Array.from({ length: hargaLine }).map((_, idx) => (
            <span
              key={idx}
              className="block h-[1.5px] w-full bg-current opacity-85"
            />
          ))}
        </span>
      )}
      <span className="relative inline-flex items-center text-[19px] font-semibold tracking-tight px-0.5">
        {token.glissando && (
          <span className="text-[12px] text-[#18181B] dark:text-[#d4af37] mr-0.5 pointer-events-none">
            ⁄
          </span>
        )}
        {token.tipe === 'sela'
          ? '•'
          : token.tipe === 'penanda'
          ? token.kode === 'F'
            ? 'swk'
            : token.kode === 'ULANG-BUKA'
            ? '['
            : token.kode === 'ULANG-TUTUP'
            ? ']'
            : token.kode === 'MENUJU'
            ? '⇒'
            : token.kode === 'ALT'
            ? '⇘'
            : token.kode
          : tokenToAngkaText(token)}
        {token.kromatik && (
          <svg
            viewBox="0 0 24 24"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            {token.kromatik === 'naik' ? (
              <line x1="4" y1="20" x2="20" y2="4" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
            ) : (
              <line x1="4" y1="4" x2="20" y2="20" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
            )}
          </svg>
        )}
      </span>
      {kepDynText && (
        <span className="mt-0.5 text-[9px] italic font-serif font-bold text-[#18181B] dark:text-[#d4af37] leading-none">
          {kepDynText}
        </span>
      )}
      {resolvedCustomGlyph && (
        <span className={`absolute ${getAnchorPositionClass(resolvedCustomGlyph.anchor)}`}>
          <CustomSvgGlyphView
            svgPath={resolvedCustomGlyph.svgPath}
            strokeWidth={resolvedCustomGlyph.strokeWidth}
            sizeClass="w-3.5 h-3.5"
          />
        </span>
      )}
    </span>
  );
}

/**
 * Menggambar garis bendera berkesinambungan (Continuous Beaming SVG) untuk Not Angka
 * mengikuti pengelompokan ketukan pada TimeSignatureSpec.
 */
function AngkaContinuousBeamBar({
  cells,
  timeSpec,
  layer = 1,
  position = 'bawah',
}: {
  cells: Cell[];
  timeSpec: TimeSignatureSpec;
  layer?: LayerNumber;
  position?: 'bawah' | 'atas';
}) {
  const levels = cells.map((c) => getSubdivisionBeamLevel(c.lapisan?.[layer]));
  const maxLevel = Math.max(0, ...levels);
  if (maxLevel === 0) return null;

  const groups = getBeatGroupRanges(timeSpec, cells.length);
  const cellW = 100;
  const totalW = Math.max(1, cells.length) * cellW;

  const lines: Array<{ key: string; x1: number; x2: number; y: number }> = [];

  groups.forEach(({ start: gStart, end: gEnd }, grpIdx) => {
    for (let lvl = 1; lvl <= 3; lvl += 1) {
      let runStart = -1;
      for (let i = gStart; i <= gEnd; i += 1) {
        const hasLvl = (levels[i] ?? 0) >= lvl;
        if (hasLvl && runStart === -1) {
          runStart = i;
        }
        const isEnd = !hasLvl || i === gEnd;
        if (runStart !== -1 && isEnd) {
          const runEnd = hasLvl && i === gEnd ? i : i - 1;
          const x1 = runStart * cellW + 16;
          const x2 = runEnd * cellW + cellW - 16;
          lines.push({
            key: `g${grpIdx}-l${lvl}-${runStart}-${runEnd}`,
            x1,
            x2: Math.max(x1 + 26, x2),
            y: 3 + (lvl - 1) * 3.5,
          });
          runStart = -1;
        }
      }
    }
  });

  if (lines.length === 0) return null;

  return (
    <svg
      viewBox={`0 0 ${totalW} 13`}
      preserveAspectRatio="none"
      className={`w-full h-[10px] ${
        position === 'atas' ? 'mb-0.5' : 'mt-0.5'
      } text-[#0F172A] dark:text-[#f1f5fb] pointer-events-none`}
      aria-hidden="true"
    >
      {lines.map((ln) => (
        <line
          key={ln.key}
          x1={ln.x1}
          y1={ln.y}
          x2={ln.x2}
          y2={ln.y}
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

export const ScoreCanvas: React.FC<ScoreCanvasProps> = ({
  score,
  customPacks = [],
  activeCell,
  activeLayer,
  layerFilter,
  hideEmptyTracks,
  customPartOrder,
  pengingatLarasBaris,
  selectionAnchor,
  explicitSelection,
  playingAddress,
  zoomPercent,
  viewMode,
  extractInstrumentFilter,
  useNativeFont,
  enableSs01,
  istirahatPanjangOtomatis,
  deskTexture,
  posisiGarisDurasi = 'bawah',
  gayaOktaf = 'titik',
  ukuranHurufNotasi = 'sedang',
  showHandles,
  creamPaper = false,
  showGrid = false,
  showRuler = false,
  readOnly,
  onSelectCell,
  onLongPressCell,
  onSelectGatra,
  onSelectRange,
  onChangeZoom,
  onUpdateLirik,
  onUpdateCellAkor,
  onUpdateJariRebab,
  onUpdateNamaTabuhan,
  onToggleBreak,
  onAddGatra,
  onDuplicateGatra,
  onRemoveGatra,
  onAddCellInGatra,
  onRemoveCellInGatra,
  onRemoveInstrument,
  onReorderInstrument,
  onOpenInstrumentPickerForTrack,
  onRemoveSection,
  onAddSection,
  onUpdateSectionLabel,
  onUpdateInstrumentLabel,
  onOpenHeaderModal,
  onOpenBiramaModal,
  onViewportMeasure,
}) => {
  const lyricInputRefs = useRef<Map<string, HTMLInputElement>>(new Map());
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const dragAnchorRef = useRef<CellAddress | null>(null);
  const isDraggingRangeRef = useRef<boolean>(false);
  const [measuredSheetHeight, setMeasuredSheetHeight] = useState<number>(0);

  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const longPressFiredRef = useRef<boolean>(false);

  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const endDrag = () => {
      isDraggingRangeRef.current = false;
      dragAnchorRef.current = null;
      clearLongPress();
    };
    window.addEventListener('mouseup', endDrag);
    return () => {
      window.removeEventListener('mouseup', endDrag);
      clearLongPress();
    };
  }, [clearLongPress]);

  const handleCellTouchStart = useCallback(
    (addr: CellAddress, e: React.TouchEvent) => {
      clearLongPress();
      longPressFiredRef.current = false;
      const touch = e.touches[0];
      if (!touch) return;
      touchStartPosRef.current = { x: touch.clientX, y: touch.clientY };

      longPressTimerRef.current = setTimeout(() => {
        longPressFiredRef.current = true;
        onSelectCell(addr);
        onLongPressCell?.(addr);
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(40);
          } catch {}
        }
      }, 450);
    },
    [clearLongPress, onSelectCell, onLongPressCell]
  );

  const handleCellTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (!longPressTimerRef.current || !touchStartPosRef.current) return;
      const touch = e.touches[0];
      if (!touch) return;
      const dx = Math.abs(touch.clientX - touchStartPosRef.current.x);
      const dy = Math.abs(touch.clientY - touchStartPosRef.current.y);
      if (dx > 10 || dy > 10) {
        clearLongPress();
      }
    },
    [clearLongPress]
  );

  const handleCellTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      clearLongPress();
      if (longPressFiredRef.current) {
        if (e.cancelable) {
          e.preventDefault();
        }
      }
    },
    [clearLongPress]
  );

  const handleCellContextMenu = useCallback(
    (addr: CellAddress, e: React.MouseEvent) => {
      e.preventDefault();
      onSelectCell(addr);
      onLongPressCell?.(addr);
    },
    [onSelectCell, onLongPressCell]
  );

  const paperPx = useMemo(
    () => getPaperPixels(score.kertas, score.orientasi ?? 'portrait', 96),
    [score.kertas, score.orientasi]
  );
  const marginPx = Math.max(18, Math.round((score.marginMm ?? 15) * MM_TO_PX_96));

  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp || !onViewportMeasure) return;
    const report = () => {
      onViewportMeasure({ width: vp.clientWidth, height: vp.clientHeight });
    };
    report();
    if (typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver(report);
    obs.observe(vp);
    return () => obs.disconnect();
  }, [onViewportMeasure]);

  useEffect(() => {
    const el = sheetRef.current;
    if (!el) return;
    const updateH = () => {
      setMeasuredSheetHeight(el.scrollHeight || el.offsetHeight || paperPx.heightPx);
    };
    updateH();
    if (typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver(updateH);
    obs.observe(el);
    return () => obs.disconnect();
  }, [paperPx.heightPx, score.bagian, viewMode]);

  useEffect(() => {
    if (!playingAddress || !viewportRef.current) return;
    const activeEl = viewportRef.current.querySelector<HTMLElement>('[data-playing-cell="true"]');
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }, [playingAddress]);

  const deskBgClass =
    deskTexture === 'kayu'
      ? 'dayak-pattern-bg'
      : deskTexture === 'kertas'
      ? 'bg-[#e6ebf4] dark:bg-[#050a14]'
      : deskTexture === 'gelap'
      ? 'bg-[#030712] dark:bg-[#02050c]'
      : 'dayak-pattern-bg';

  const explicitSet = useMemo(
    () =>
      new Set(
        explicitSelection.map(
          (a) => `${a.bagianIdx}:${a.instrumenIdx}:${a.gatraIdx}:${a.selIdx}:${a.barisTangan ?? 'kanan'}`
        )
      ),
    [explicitSelection]
  );

  // Offset sel kumulatif per gatra untuk seleksi lintas gatra berketukan variabel
  const getLinearCellIndex = (ins: InstrumentTrack, gatraIdx: number, selIdx: number): number => {
    let offset = 0;
    for (let i = 0; i < gatraIdx && i < ins.gatra.length; i += 1) {
      offset += ins.gatra[i]?.sel.length ?? 4;
    }
    return offset + selIdx;
  };

  const isCellSelected = (ins: InstrumentTrack, addr: CellAddress): boolean => {
    const key = `${addr.bagianIdx}:${addr.instrumenIdx}:${addr.gatraIdx}:${addr.selIdx}:${addr.barisTangan ?? 'kanan'}`;
    if (explicitSet.has(key)) return true;
    if (
      selectionAnchor &&
      selectionAnchor.bagianIdx === addr.bagianIdx &&
      selectionAnchor.instrumenIdx === addr.instrumenIdx &&
      (selectionAnchor.barisTangan ?? 'kanan') === (addr.barisTangan ?? 'kanan')
    ) {
      const aLin = getLinearCellIndex(ins, selectionAnchor.gatraIdx, selectionAnchor.selIdx);
      const bLin = getLinearCellIndex(ins, activeCell.gatraIdx, activeCell.selIdx);
      const curLin = getLinearCellIndex(ins, addr.gatraIdx, addr.selIdx);
      const lo = Math.min(aLin, bLin);
      const hi = Math.max(aLin, bLin);
      return curLin >= lo && curLin <= hi;
    }
    return false;
  };

  const isCellActive = (addr: CellAddress): boolean =>
    addr.bagianIdx === activeCell.bagianIdx &&
    addr.instrumenIdx === activeCell.instrumenIdx &&
    addr.gatraIdx === activeCell.gatraIdx &&
    addr.selIdx === activeCell.selIdx &&
    (addr.barisTangan ?? 'kanan') === (activeCell.barisTangan ?? 'kanan');

  const isCellPlaying = (addr: CellAddress): boolean =>
    Boolean(
      playingAddress &&
        addr.bagianIdx === playingAddress.bagianIdx &&
        addr.instrumenIdx === playingAddress.instrumenIdx &&
        addr.gatraIdx === playingAddress.gatraIdx &&
        addr.selIdx === playingAddress.selIdx
    );

  const perBaris = Math.max(1, score.gatraPerBaris || 4);
  const layersToDisplay: LayerNumber[] =
    layerFilter === 'all' ? [1, 2, 3, 4] : [layerFilter];

  const sheetWidthClass =
    viewMode === 'panorama'
      ? 'min-w-max max-w-none'
      : score.orientasi === 'landscape'
      ? 'max-w-[1120px] w-full'
      : 'max-w-[840px] w-full';

  const scoreCtx = resolveNotationContext(score, 0);
  const scoreTimeSig = resolveEffectiveSectionTimeSignature(score);
  const scoreSistem = getEffectiveSistemNada(score);
  const sistemAngkaLabel =
    (score.sistemNada && SISTEM_NADA_ANGKA_LABELS[score.sistemNada]) || 'Diatonik Mayor';
  const showPathetHeader = score.aturanUkiran?.tampilkanHeaderPathet !== false;
  const showFontCredit = score.aturanUkiran?.tampilkanKreditFont !== false;

  const focusNextLyricCell = (bi: number, ii: number, gi: number, si: number, ins: InstrumentTrack) => {
    let nextGi = gi;
    let nextSi = si + 1;
    const curCells = ins.gatra[gi]?.sel.length ?? 4;
    if (nextSi >= curCells) {
      nextGi += 1;
      nextSi = 0;
    }
    if (nextGi >= ins.gatra.length) return;
    const nextKey = `${bi}:${ii}:${nextGi}:${nextSi}`;
    const el = lyricInputRefs.current.get(nextKey);
    if (el) {
      el.focus();
      el.select();
    }
    onSelectCell({
      bagianIdx: bi,
      instrumenIdx: ii,
      gatraIdx: nextGi,
      selIdx: nextSi,
      barisTangan: 'kanan',
    });
  };

  const scaleFactor = Math.max(0.35, Math.min(2, zoomPercent / 100));
  const isContinuous = viewMode === 'continuous';
  const isPanorama = viewMode === 'panorama';
  const effectiveSheetHeight = Math.max(paperPx.heightPx, measuredSheetHeight || paperPx.heightPx);
  const estimatedPageCount = isPanorama || isContinuous
    ? 1
    : Math.max(1, Math.ceil(effectiveSheetHeight / Math.max(1, paperPx.heightPx)));

  return (
    <div
      ref={viewportRef}
      onWheel={(e) => {
        if ((e.ctrlKey || e.metaKey) && onChangeZoom) {
          e.preventDefault();
          const step = e.deltaY < 0 ? 10 : -10;
          onChangeZoom(Math.max(35, Math.min(200, zoomPercent + step)));
        }
      }}
      className={`print-desk flex-1 overflow-auto scroll-smooth p-2 sm:p-5 md:p-8 ${deskBgClass} print:bg-white print:p-0`}
    >
      {showRuler && (
        <div
          aria-hidden="true"
          className="no-print sticky top-0 z-10 mb-3 mx-auto max-w-[900px] h-5 rounded border border-[#cbd5e6] dark:border-[#1f355e] bg-white/90 dark:bg-[#091224]/90 backdrop-blur px-3 flex items-center justify-between text-[9px] font-mono-tabular text-[#475569] dark:text-[#9eb0ce] select-none"
        >
          {Array.from({ length: 11 }).map((_, idx) => (
            <span key={idx}>{idx * 2} cm</span>
          ))}
        </div>
      )}
      <div
        className={isPanorama ? 'mx-auto w-max' : 'mx-auto'}
        style={
          isPanorama
            ? undefined
            : {
                width: `${Math.round(paperPx.widthPx * scaleFactor)}px`,
                minHeight: `${Math.round(effectiveSheetHeight * scaleFactor)}px`,
              }
        }
      >
        <div
          ref={sheetRef}
          className={`relative border border-[#cbd5e6] dark:border-[#1f355e] shadow-xl rounded-sm print-sheet transition-transform duration-150 ease-out ${
            creamPaper
              ? 'score-sheet-cream text-[#0f172a]'
              : 'bg-white dark:bg-[#091224] text-[#0f172a] dark:text-[#f1f5fb]'
          } ${showGrid ? 'score-sheet-grid' : ''} ${
            score.aturanUkiran?.cetakHitamPutih !== false ? 'print-bw' : ''
          }`}
          style={{
            width: isPanorama ? 'max-content' : `${paperPx.widthPx}px`,
            minWidth: isPanorama ? `${paperPx.widthPx}px` : undefined,
            minHeight: isContinuous || isPanorama ? 'auto' : `${paperPx.heightPx}px`,
            padding: `${marginPx}px`,
            transform: scaleFactor !== 1 ? `scale(${scaleFactor})` : undefined,
            transformOrigin: 'top left',
          }}
        >
          {/* Penanda ukuran kertas & halaman (layar saja) */}
          <div className="no-print absolute top-2 right-3 text-[10px] font-mono-tabular text-[#94A3B8] dark:text-[#6B6257] select-none pointer-events-none">
            {score.kertas} {score.orientasi === 'landscape' ? 'Lanskap' : 'Potret'} · {estimatedPageCount} hal
          </div>

          {/* Garis Panduan Margin (opsional, tidak tercetak) */}
          {!isPanorama && score.tampilkanGarisMargin !== false && (
            <div
              aria-hidden="true"
              className="no-print pointer-events-none absolute border border-dashed border-[#94A3B8]/35 dark:border-[#6B6257]/35"
              style={{
                top: `${marginPx}px`,
                right: `${marginPx}px`,
                bottom: `${marginPx}px`,
                left: `${marginPx}px`,
              }}
            />
          )}

          {/* Indikator Visual Batas Halaman */}
          {!isPanorama &&
            !isContinuous &&
            estimatedPageCount > 1 &&
            Array.from({ length: estimatedPageCount - 1 }).map((_, pageIdx) => {
              const yPos = (pageIdx + 1) * paperPx.heightPx;
              return (
                <div
                  key={`page_break_${pageIdx}`}
                  aria-hidden="true"
                  className="no-print pointer-events-none absolute left-0 right-0 flex items-center justify-center"
                  style={{ top: `${yPos}px` }}
                >
                  <div className="w-full border-t border-dashed border-[#B45309]/45 dark:border-[#d4af37]/40" />
                  <span className="absolute px-2 py-0.5 rounded bg-white/95 dark:bg-[#091224]/95 border border-[#E2E6EE] dark:border-[#1f355e] text-[9px] font-mono-tabular text-[#526075] dark:text-[#9eb0ce]">
                    Batas Halaman {pageIdx + 1} → {pageIdx + 2}
                  </span>
                </div>
              );
            })}
        {/* Header Partitur (Tata Letak Bersih ala Sibelius: Judul Tengah, Lirik/Tempo/Nada Dasar Kiri, Komposer/Arranger Kanan) */}
        {score.tampilkanHeaderCetak !== false && (
          <header className="border-b border-[#E2E6EE] dark:border-[#1f355e] pb-4 mb-6 space-y-3">
            {/* Baris 1: Penulis Lirik (Kiri), Judul (Tengah), Komposer & Arranger (Kanan) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 items-start gap-2">
              <div className="text-xs text-[#526075] dark:text-[#9eb0ce] min-w-0">
                {score.penulisLirik && (
                  <div className="font-medium text-[#0F172A] dark:text-[#f1f5fb]">
                    {scoreCtx.terms.lyricistLabel === 'Penulis Cakepan' ? 'Cakepan' : 'Lirik'}:{' '}
                    {score.penulisLirik}
                  </div>
                )}
                {score.sumber && <div className="text-[11px]">Sumber: {score.sumber}</div>}
              </div>

              <div className="text-center min-w-0">
                <button
                  type="button"
                  onClick={onOpenHeaderModal}
                  disabled={readOnly}
                  className="group focus:outline-none text-center"
                  title="Klik untuk menyunting judul & info karya"
                >
                  <h1
                    className={`${
                      score.aturanUkiran?.fontJudul === 'sans'
                        ? 'font-sans'
                        : 'font-display'
                    } text-2xl md:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#f1f5fb] group-hover:text-[#18181B] dark:group-hover:text-[#d4af37] transition-colors`}
                  >
                    {score.judul ||
                      (score.notasi === 'kepatihan'
                        ? 'Gending Tanpa Judul'
                        : 'Partitur Tanpa Judul')}
                  </h1>
                </button>
                {score.subjudul && (
                  <p className="text-sm text-[#526075] dark:text-[#9eb0ce] mt-0.5">
                    {score.subjudul}
                  </p>
                )}
              </div>

              <div className="text-right text-xs text-[#526075] dark:text-[#9eb0ce] min-w-0">
                {score.pengarang && (
                  <div className="font-medium text-[#0F172A] dark:text-[#f1f5fb]">
                    {score.pengarang}
                  </div>
                )}
                {score.arranger && <div className="italic">Arr. {score.arranger}</div>}
              </div>
            </div>

            {/* Baris 2: Metadata Notasi & Kontrol Cepat Sesuai Mode (Kepatihan / Angka / Blend) */}
            <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenHeaderModal}
                disabled={readOnly}
                className="text-left group focus:outline-none"
                title="Klik untuk menyunting tempo, nada dasar, dan metadata"
              >
                {score.aturanUkiran?.tampilkanTempoPadaSheet !== false && (
                  <div className="font-mono-tabular text-xs font-semibold text-[#0F172A] dark:text-[#f1f5fb]">
                    {scoreCtx.scoreMode === 'angka'
                      ? `♩ = ${score.tempo} BPM`
                      : formatTempoDisplay(score.tempo, score.tempoIstilah)}
                  </div>
                )}
                <div className="font-mono-tabular text-xs text-[#526075] dark:text-[#9eb0ce] mt-0.5">
                  {scoreCtx.scoreMode === 'kepatihan' ? (
                    <>
                      <span>{score.tandaKunciKepatihan || 'Notasi Kepatihan'}</span>
                      {showPathetHeader && (score.pathet || score.larasCampuran?.length || score.laras) && (
                        <span> · {formatScoreLarasPathetLabel(score)}</span>
                      )}
                    </>
                  ) : scoreCtx.scoreMode === 'angka' ? (
                    <span>
                      {formatKeySignatureLabel(score)} {score.aturanUkiran?.tampilkanTandaBirama !== false ? `| ${formatTimeSignatureLabel(scoreTimeSig)}` : ''} ·{' '}
                      {sistemAngkaLabel}
                    </span>
                  ) : (
                    <>
                      <span className="font-semibold text-[#0F172A] dark:text-[#f1f5fb]">
                        Mode Campuran (Blend)
                      </span>
                      {' · '}
                      {score.tandaKunciKepatihan ? `${score.tandaKunciKepatihan} · ` : ''}
                      {formatKeySignatureLabel(score)} {score.aturanUkiran?.tampilkanTandaBirama !== false ? `| ${formatTimeSignatureLabel(scoreTimeSig)}` : ''}
                      {showPathetHeader && (score.pathet || score.larasCampuran?.length || score.laras) && (
                        <span> · {formatScoreLarasPathetLabel(score)}</span>
                      )}
                    </>
                  )}
                </div>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                {scoreCtx.scoreMode !== 'angka' &&
                  scoreSistem !== 'diatonis_umum' &&
                  score.bentukGendhing?.nama && (
                    <span className="text-[11px] text-[#526075] dark:text-[#9eb0ce]">
                      {score.bentukGendhing.nama}
                      {score.irama ? ` · Irama ${score.irama}` : ''}
                    </span>
                  )}
                {score.aturanUkiran?.tampilkanTandaBirama !== false && scoreCtx.scoreMode !== 'kepatihan' && onOpenBiramaModal && !readOnly && (
                  <button
                    type="button"
                    onClick={() => onOpenBiramaModal('score')}
                    title="Atur tanda birama & pengelompokan ketukan"
                    className="no-print px-2.5 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] text-center transition-colors"
                  >
                    <span className="font-mono-tabular font-bold text-xs text-[#0F172A] dark:text-[#f1f5fb]">
                      Birama {formatTimeSignatureLabel(scoreTimeSig)}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </header>
        )}

        {/* Daftar Bagian */}
        <div
          className="flex flex-col"
          style={{
            rowGap: `${score.aturanUkiran?.jarakAntarSistemPx ?? 22}px`,
          }}
        >
          {score.bagian.map((bag, bi) => {
            const bagTimeSig = resolveEffectiveSectionTimeSignature(score, bag);
            const bagSistem = getEffectiveSistemNada(score, bag);
            const bagNotasi = resolveSectionNotation(score, bag);
            const bagCtx = resolveNotationContext(score, bi);
            const bagShowPathet = showPathetHeader && bagNotasi !== 'angka';

            const orderedEntries = bag.instrumen
              .map((ins, ii) => ({ ins, ii }))
              .filter(({ ins }) => {
                if (
                  viewMode === 'parts' &&
                  extractInstrumentFilter !== 'all' &&
                  ins.jenis !== extractInstrumentFilter
                ) {
                  return false;
                }
                if (hideEmptyTracks && isTrackCompletelyEmpty(ins)) {
                  return false;
                }
                return true;
              });

            if (viewMode === 'parts' && extractInstrumentFilter === 'all') {
              orderedEntries.sort((a, b) => {
                const ia = customPartOrder.indexOf(a.ins.jenis);
                const ib = customPartOrder.indexOf(b.ins.jenis);
                return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
              });
            }

            return (
              <section
                key={bag.id}
                className={`avoid-break ${
                  viewMode === 'parts' && bi > 0 ? 'print-page-break' : ''
                }`}
              >
                {/* Header Bagian (Rehearsal Mark) */}
                <div className="flex items-center justify-between gap-2 mb-3 pb-1 border-b border-[#EEF1F6] dark:border-[#0f1c36]">
                  <div className="flex items-center gap-2 flex-wrap">
                    {readOnly ? (
                      <span className="px-2 py-0.5 rounded bg-[#EEF1F6] dark:bg-[#0f1c36] text-xs font-bold uppercase tracking-wider text-[#18181B] dark:text-[#d4af37]">
                        {bag.label}
                      </span>
                    ) : (
                      <input
                        type="text"
                        value={bag.label}
                        onChange={(e) => onUpdateSectionLabel(bi, e.target.value)}
                        aria-label={`Nama bagian ${bi + 1}`}
                        title="Tulis nama bagian secara bebas, misalnya Buka atau Intro"
                        className="px-2 py-0.5 rounded bg-[#EEF1F6] dark:bg-[#0f1c36] text-xs font-bold uppercase tracking-wider text-[#18181B] dark:text-[#d4af37] border border-transparent focus:border-[#18181B] focus:outline-none w-36"
                      />
                    )}
                    {scoreCtx.isBlendScore && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#18181B]/10 dark:bg-[#d4af37]/15 text-[#18181B] dark:text-[#d4af37]">
                        {bagNotasi === 'kepatihan'
                          ? 'Kepatihan'
                          : bagNotasi === 'angka'
                          ? 'Not Angka'
                          : 'Ganda'}
                      </span>
                    )}
                    {bag.biramaOverride && bagNotasi !== 'kepatihan' && (
                      <button
                        type="button"
                        onClick={() => !readOnly && onOpenBiramaModal?.('section', bi)}
                        className="px-1.5 py-0.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] text-[11px] font-mono-tabular font-semibold text-[#18181B] dark:text-[#d4af37]"
                        title="Override birama bagian"
                      >
                        Birama {formatTimeSignatureLabel(bagTimeSig)}
                      </button>
                    )}
                    {bag.tempo && (
                      <span className="text-[11px] font-mono-tabular text-[#526075] dark:text-[#9eb0ce]">
                        ♩ = {bag.tempo}
                      </span>
                    )}
                    {bag.irama && bagNotasi !== 'angka' && (
                      <span className="text-[11px] font-mono-tabular text-[#526075] dark:text-[#9eb0ce]">
                        Irama {bag.irama}
                      </span>
                    )}
                    {bagNotasi === 'angka' && scoreCtx.isBlendScore && (
                      <span className="text-[11px] text-[#526075] dark:text-[#9eb0ce]">
                        ({(bag.sistemNada && SISTEM_NADA_ANGKA_LABELS[bag.sistemNada]) || 'Diatonik Mayor'})
                      </span>
                    )}
                    {bagShowPathet && (bag.laras || bag.pathet || bag.sistemNada) && (
                      <span className="text-[11px] text-[#526075] dark:text-[#9eb0ce]">
                        ({bagSistem === 'diatonis_umum' ? 'Diatonis' : `${bag.laras ?? score.laras} ${bag.pathet ?? score.pathet}`})
                      </span>
                    )}
                  </div>
                  <div className="no-print flex items-center gap-1">
                    {!readOnly && onOpenBiramaModal && bagNotasi !== 'kepatihan' && (
                      <button
                        type="button"
                        onClick={() => onOpenBiramaModal('section', bi)}
                        className="px-1.5 py-0.5 rounded text-[10px] text-[#526075] dark:text-[#9eb0ce] hover:text-[#18181B] hover:bg-[#EEF1F6] dark:hover:bg-[#0f1c36]"
                        title="Atur birama khusus untuk bagian ini"
                      >
                        Birama Bagian
                      </button>
                    )}
                    {!readOnly && score.bagian.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveSection(bi)}
                        aria-label={`Hapus bagian ${bag.label}`}
                        className="p-1 rounded text-[#526075] hover:text-[#DC2626] hover:bg-[#DC2626]/10"
                        title="Hapus bagian ini"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Baris Instrumen */}
                <div className="space-y-5">
                  {orderedEntries.map(({ ins, ii }) => {
                    const effectiveNotasi = ins.notasiTampil ?? bagNotasi;
                    const catEntry = ins.catalogInstrumentId
                      ? CATALOG_BY_ID[ins.catalogInstrumentId]
                      : undefined;
                    const twoRow = catEntry
                      ? isCatalogTwoHands(catEntry)
                      : isTwoRowInstrument(ins.jenis);
                    const trackVocal = isVocalInstrument(ins.jenis);
                    const trackRebab = isRebabInstrument(ins.jenis);

                    // Kelompokkan gatra menjadi baris (atau 1 baris panjang di panorama)
                    const rows: Array<Array<{ gtr: Gatra; gi: number }>> = [];
                    if (viewMode === 'panorama') {
                      rows.push(ins.gatra.map((gtr, gi) => ({ gtr, gi })));
                    } else {
                      let currentRow: Array<{ gtr: Gatra; gi: number }> = [];
                      ins.gatra.forEach((gtr, gi) => {
                        currentRow.push({ gtr, gi });
                        const reachCount = currentRow.length >= perBaris;
                        if (reachCount || gtr.systemBreak || gtr.pageBreak) {
                          rows.push(currentRow);
                          currentRow = [];
                        }
                      });
                      if (currentRow.length > 0) rows.push(currentRow);
                    }

                    return (
                      <div
                        key={ins.id}
                        className={`${
                          viewMode === 'parts' && ii > 0 ? 'print-page-break pt-4' : ''
                        }`}
                      >
                        <div className="instrument-track-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-1.5">
                          <div className="instrument-track-name-row flex items-center flex-wrap gap-2 w-full sm:w-auto">
                            {readOnly ? (
                              <span className="text-xs font-semibold text-[#526075] dark:text-[#9eb0ce]">
                                {ins.label}
                              </span>
                            ) : (
                              <input
                                type="text"
                                value={ins.label}
                                onFocus={(e) => e.currentTarget.select()}
                                onPointerDown={(e) => e.stopPropagation()}
                                onChange={(e) =>
                                  onUpdateInstrumentLabel(bi, ii, e.target.value)
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') e.currentTarget.blur();
                                }}
                                aria-label={`Label instrumen ${ins.label}`}
                                className="instrument-name-input text-xs font-semibold text-[#526075] dark:text-[#9eb0ce] bg-white/80 dark:bg-[#091224] border border-transparent hover:border-[#C5CCD8] focus:border-[#18181B] focus:outline-none w-full sm:w-44 min-h-[44px] sm:min-h-[32px] px-2 py-1 rounded"
                              />
                            )}
                            {pengingatLarasBaris && (bagShowPathet || bagNotasi === 'angka') && (
                              <span className="text-[10px] text-[#B45309] dark:text-[#f3d06b]">
                                [
                                {bagNotasi === 'angka' || bagSistem === 'diatonis_umum'
                                  ? `1=${score.nadaDasar}`
                                  : `${bag.laras ?? score.laras} ${bag.pathet ?? score.pathet}`}
                                ]
                              </span>
                            )}
                          </div>
                          {!readOnly && (
                            <div className="instrument-track-actions no-print flex items-center justify-end gap-1 w-full sm:w-auto flex-wrap">
                              {onReorderInstrument && (
                                <>
                                  <button
                                    type="button"
                                    disabled={ii === 0}
                                    onClick={() => onReorderInstrument(bi, ii, -1)}
                                    aria-label={`Naikkan instrumen ${ins.label}`}
                                    title="Naikkan posisi instrumen"
                                    className="instrument-action-button min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] p-1 inline-flex items-center justify-center rounded border border-[#E2E6EE] dark:border-[#1f355e] disabled:opacity-30"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={ii === bag.instrumen.length - 1}
                                    onClick={() => onReorderInstrument(bi, ii, 1)}
                                    aria-label={`Turunkan instrumen ${ins.label}`}
                                    title="Turunkan posisi instrumen"
                                    className="instrument-action-button min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] p-1 inline-flex items-center justify-center rounded border border-[#E2E6EE] dark:border-[#1f355e] disabled:opacity-30"
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                </>
                              )}
                              {onOpenInstrumentPickerForTrack && (
                                <button
                                  type="button"
                                  onClick={() => onOpenInstrumentPickerForTrack(bi, ii)}
                                  title="Ganti instrumen track ini"
                                  className="instrument-action-button min-h-[44px] sm:min-h-[32px] px-2 py-1 text-[11px] rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] dark:hover:border-[#d4af37] inline-flex items-center justify-center gap-1 text-[#526075] dark:text-[#9eb0ce] hover:text-[#0F172A] dark:hover:text-[#f1f5fb]"
                                >
                                  <ArrowLeftRight className="w-3 h-3" />
                                  <span>Ganti</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onAddGatra(bi, ii)}
                                className="instrument-action-button min-h-[44px] sm:min-h-[32px] px-2 py-1 text-[11px] rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] inline-flex items-center justify-center gap-1"
                              >
                                <Plus className="w-3 h-3" />
                                <span>{bagCtx.terms.unitSingular}</span>
                              </button>
                              {bag.instrumen.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => onRemoveInstrument(bi, ii)}
                                  aria-label={`Hapus instrumen ${ins.label}`}
                                  className="instrument-action-button min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] p-1 inline-flex items-center justify-center rounded text-[#526075] hover:text-[#DC2626]"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Baris-baris gatra */}
                        <div className="space-y-3">
                          {rows.map((rowItems, rowIdx) => {
                            // Hitung kompresi istirahat panjang (Multi-bar rest F07.5)
                            const renderUnits: Array<
                              | { kind: 'gatra'; gtr: Gatra; gi: number }
                              | { kind: 'multirest'; count: number; startGi: number }
                            > = [];
                            if (istirahatPanjangOtomatis && rowItems.length >= 2) {
                              let idx = 0;
                              while (idx < rowItems.length) {
                                const cur = rowItems[idx];
                                const curSelected = cur.gtr.sel.some((_, si) =>
                                  isCellActive({
                                    bagianIdx: bi,
                                    instrumenIdx: ii,
                                    gatraIdx: cur.gi,
                                    selIdx: si,
                                    barisTangan: 'kanan',
                                  })
                                );
                                if (!curSelected && isGatraEmptyOrRest(cur.gtr)) {
                                  let run = 1;
                                  while (
                                    idx + run < rowItems.length &&
                                    isGatraEmptyOrRest(rowItems[idx + run].gtr) &&
                                    !rowItems[idx + run].gtr.sel.some((_, si) =>
                                      isCellActive({
                                        bagianIdx: bi,
                                        instrumenIdx: ii,
                                        gatraIdx: rowItems[idx + run].gi,
                                        selIdx: si,
                                        barisTangan: 'kanan',
                                      })
                                    )
                                  ) {
                                    run += 1;
                                  }
                                  if (run >= 2) {
                                    renderUnits.push({
                                      kind: 'multirest',
                                      count: run,
                                      startGi: cur.gi,
                                    });
                                    idx += run;
                                    continue;
                                  }
                                }
                                renderUnits.push({ kind: 'gatra', gtr: cur.gtr, gi: cur.gi });
                                idx += 1;
                              }
                            } else {
                              rowItems.forEach((it) =>
                                renderUnits.push({ kind: 'gatra', gtr: it.gtr, gi: it.gi })
                              );
                            }

                            const firstNum = rowItems[0]?.gtr.nomor ?? 1;
                            const lastHasPageBreak = rowItems[rowItems.length - 1]?.gtr.pageBreak;

                            return (
                              <div
                                key={rowIdx}
                                className={`flex items-stretch gap-2 ${
                                  lastHasPageBreak ? 'print-page-break' : ''
                                }`}
                                style={{
                                  marginTop:
                                    rowIdx > 0
                                      ? `${score.aturanUkiran?.jarakAntarBarisPx ?? 14}px`
                                      : undefined,
                                }}
                              >
                                {score.aturanUkiran?.tampilkanNomorGatra !== false && (
                                  <div className="w-6 shrink-0 pt-2 text-[10px] font-mono-tabular text-[#526075] dark:text-[#9eb0ce] text-right select-none">
                                    {firstNum}
                                  </div>
                                )}

                                <div
                                  className="flex-1 flex flex-nowrap items-stretch min-w-0"
                                  style={{
                                    gap: `${score.aturanUkiran?.jarakMinSimbolPx ?? 6}px`,
                                  }}
                                >
                                  {renderUnits.map((unit, uIdx) => {
                                    if (unit.kind === 'multirest') {
                                      return (
                                        <button
                                          key={`mr_${uIdx}`}
                                          type="button"
                                          onClick={() =>
                                            onSelectCell({
                                              bagianIdx: bi,
                                              instrumenIdx: ii,
                                              gatraIdx: unit.startGi,
                                              selIdx: 0,
                                              barisTangan: 'kanan',
                                            })
                                          }
                                          className="min-w-[140px] px-4 py-2 rounded border border-dashed border-[#E2E6EE] dark:border-[#1f355e] flex items-center justify-center gap-2 text-xs text-[#526075] dark:text-[#9eb0ce] hover:border-[#18181B]"
                                          title="Istirahat panjang terkompresi — klik untuk menyunting"
                                        >
                                          <span className="h-[3px] w-8 bg-current rounded-full" />
                                          <span className="font-mono-tabular font-semibold">
                                            {unit.count} {bagCtx.terms.unitPluralLower}
                                          </span>
                                          <span className="h-[3px] w-8 bg-current rounded-full" />
                                        </button>
                                      );
                                    }

                                    const { gtr, gi } = unit;
                                    const effTimeSig = resolveEffectiveSectionTimeSignature(score, bag, gtr);
                                    const expectedBeats = getExpectedCellCount(effTimeSig);
                                    const beats = countGatraBeats(gtr, 1, effTimeSig);
                                    const badBeat =
                                      effTimeSig.mode !== 'bebas' &&
                                      gtr.sel.some((c) => Boolean(c.lapisan?.[1])) &&
                                      Math.abs(beats - expectedBeats) > 0.01;

                                    const showBeamOverlay =
                                      effectiveNotasi === 'angka' || effectiveNotasi === 'ganda';
                                    const showChordLane =
                                      effectiveNotasi !== 'kepatihan' ||
                                      gtr.sel.some((c) => Boolean(c.simbolAkor));

                                    const renderCellRow = (
                                      cells: Cell[],
                                      barisTangan: 'kanan' | 'kiri'
                                    ) => (
                                      <div className="space-y-0.5">
                                        {showBeamOverlay &&
                                          posisiGarisDurasi === 'atas' &&
                                          barisTangan === 'kanan' && (
                                            <AngkaContinuousBeamBar
                                              cells={cells}
                                              timeSpec={effTimeSig}
                                              layer={1}
                                              position="atas"
                                            />
                                          )}
                                        <div
                                          className="grid gap-1"
                                          style={{
                                            gridTemplateColumns: `repeat(${Math.max(1, cells.length)}, minmax(0, 1fr))`,
                                          }}
                                        >
                                          {cells.map((cell, si) => {
                                            const addr: CellAddress = {
                                              bagianIdx: bi,
                                              instrumenIdx: ii,
                                              gatraIdx: gi,
                                              selIdx: si,
                                              barisTangan,
                                            };
                                            const active = isCellActive(addr);
                                            const selected = isCellSelected(ins, addr);
                                            const playing = isCellPlaying(addr);
                                            const lyricKey = `${bi}:${ii}:${gi}:${si}`;

                                            return (
                                              <div key={cell.id} className="flex flex-col items-center">
                                                {/* Baris Akor inline (C, Dm7, G7...) */}
                                                {showChordLane &&
                                                  barisTangan === 'kanan' &&
                                                  onUpdateCellAkor &&
                                                  (!readOnly || cell.simbolAkor) && (
                                                    <input
                                                      type="text"
                                                      value={cell.simbolAkor ?? ''}
                                                      disabled={readOnly}
                                                      placeholder={active ? 'Akor' : ''}
                                                      onChange={(e) =>
                                                        onUpdateCellAkor(addr, e.target.value)
                                                      }
                                                      aria-label={`Simbol akor ${bagCtx.terms.unitPluralLower} ${gtr.nomor} ${bagCtx.terms.beatPluralLower} ${si + 1}`}
                                                      className="w-10 text-center text-[10px] font-bold tracking-tight text-[#18181B] dark:text-[#d4af37] bg-transparent border-b border-transparent hover:border-[#E2E6EE] focus:border-[#18181B] focus:outline-none placeholder:text-[#94A3B8]/60"
                                                    />
                                                  )}

                                                {/* Teks sistem / staf di atas */}
                                                {(cell.teksSistem || cell.teksStaf) && (
                                                  <div className="text-[10px] font-semibold text-[#18181B] dark:text-[#d4af37] mb-0.5 truncate max-w-[64px]">
                                                    {cell.teksSistem || cell.teksStaf}
                                                  </div>
                                                )}

                                                <button
                                                  type="button"
                                                  data-playing-cell={playing ? 'true' : undefined}
                                                  onTouchStart={(e) => handleCellTouchStart(addr, e)}
                                                  onTouchMove={handleCellTouchMove}
                                                  onTouchEnd={handleCellTouchEnd}
                                                  onTouchCancel={clearLongPress}
                                                  onContextMenu={(e) => handleCellContextMenu(addr, e)}
                                                  onMouseDown={(e) => {
                                                    if (e.button !== 0 || e.shiftKey) return;
                                                    dragAnchorRef.current = addr;
                                                    isDraggingRangeRef.current = true;
                                                  }}
                                                  onMouseEnter={() => {
                                                    if (
                                                      isDraggingRangeRef.current &&
                                                      dragAnchorRef.current &&
                                                      onSelectRange &&
                                                      dragAnchorRef.current.bagianIdx === addr.bagianIdx &&
                                                      dragAnchorRef.current.instrumenIdx === addr.instrumenIdx
                                                    ) {
                                                      onSelectRange(dragAnchorRef.current, addr);
                                                    }
                                                  }}
                                                  onClick={(e) => {
                                                    if (longPressFiredRef.current) {
                                                      longPressFiredRef.current = false;
                                                      return;
                                                    }
                                                    onSelectCell(addr, e.shiftKey);
                                                  }}
                                                  className={`relative min-w-[42px] sm:w-10 min-h-[44px] sm:min-h-[38px] rounded flex flex-col items-center justify-center transition-colors focus:outline-none ${
                                                    playing
                                                      ? 'bg-[#B45309]/25 ring-2 ring-[#B45309]'
                                                      : active
                                                      ? 'bg-[#18181B]/15 ring-2 ring-[#18181B] dark:ring-[#d4af37]'
                                                      : selected
                                                      ? 'bg-[#18181B]/10 ring-1 ring-[#18181B]/50'
                                                      : 'hover:bg-[#EEF1F6] dark:hover:bg-[#0f1c36]'
                                                  }`}
                                                  aria-label={`${ins.label} ${bagCtx.terms.unitSingular} ${gtr.nomor} ${bagCtx.terms.beatLabel} ${si + 1}`}
                                                >
                                                  {effectiveNotasi === 'ganda' ? (
                                                    <div className="flex flex-col items-center gap-0.5">
                                                      <TokenRender
                                                        token={cell.lapisan?.[1]}
                                                        mode="angka"
                                                        score={score}
                                                        customPacks={customPacks}
                                                        useNativeFont={useNativeFont}
                                                        enableSs01={enableSs01}
                                                        gayaOktaf={gayaOktaf}
                                                        ukuranHurufNotasi={ukuranHurufNotasi}
                                                        supressIndividualUnderline
                                                      />
                                                      <TokenRender
                                                        token={cell.lapisan?.[1]}
                                                        mode="kepatihan"
                                                        score={score}
                                                        customPacks={customPacks}
                                                        useNativeFont={useNativeFont}
                                                        enableSs01={enableSs01}
                                                        gayaOktaf={gayaOktaf}
                                                        ukuranHurufNotasi={ukuranHurufNotasi}
                                                      />
                                                    </div>
                                                  ) : (
                                                    layersToDisplay.map((ly) => {
                                                      const tok = cell.lapisan?.[ly];
                                                      if (!tok && ly > 1) return null;
                                                      const isActiveLayer = ly === activeLayer;
                                                      return (
                                                        <div
                                                          key={ly}
                                                          className={
                                                            ly > 1
                                                              ? `text-xs opacity-75 ${
                                                                  isActiveLayer ? 'font-bold' : ''
                                                                }`
                                                              : ''
                                                          }
                                                        >
                                                          <TokenRender
                                                            token={tok}
                                                            mode={effectiveNotasi}
                                                            score={score}
                                                            customPacks={customPacks}
                                                            useNativeFont={useNativeFont}
                                                            enableSs01={enableSs01}
                                                            gayaOktaf={gayaOktaf}
                                                            ukuranHurufNotasi={ukuranHurufNotasi}
                                                            supressIndividualUnderline={
                                                              showBeamOverlay && ly === 1
                                                            }
                                                          />
                                                        </div>
                                                      );
                                                    })
                                                  )}
                                                </button>

                                                {/* Baris Cakepan / Lirik Vokal Cerdas (- lompat, Spasi extender _) */}
                                                {trackVocal && barisTangan === 'kanan' && (
                                                  <input
                                                    ref={(el) => {
                                                      if (el) lyricInputRefs.current.set(lyricKey, el);
                                                      else lyricInputRefs.current.delete(lyricKey);
                                                    }}
                                                    type="text"
                                                    value={cell.lirik ?? ''}
                                                    disabled={readOnly}
                                                    placeholder="—"
                                                    onChange={(e) => onUpdateLirik(addr, e.target.value)}
                                                    onKeyDown={(e) => {
                                                      if (readOnly) return;
                                                      if (e.key === '-') {
                                                        e.preventDefault();
                                                        const curVal = (cell.lirik ?? '').trimEnd();
                                                        onUpdateLirik(
                                                          addr,
                                                          curVal.endsWith('-') ? curVal : curVal ? `${curVal}-` : '-'
                                                        );
                                                        focusNextLyricCell(bi, ii, gi, si, ins);
                                                      } else if (e.key === ' ') {
                                                        e.preventDefault();
                                                        if (!(cell.lirik ?? '').trim()) {
                                                          onUpdateLirik(addr, '_');
                                                        }
                                                        focusNextLyricCell(bi, ii, gi, si, ins);
                                                      }
                                                    }}
                                                    aria-label={`${bagCtx.terms.vocalText} ${bagCtx.terms.unitPluralLower} ${gtr.nomor} ${bagCtx.terms.beatPluralLower} ${si + 1}`}
                                                    className="mt-0.5 w-11 text-center text-[11px] text-[#0F172A] dark:text-[#f1f5fb] bg-transparent border-b border-transparent focus:border-[#18181B] focus:outline-none"
                                                  />
                                                )}

                                                {/* Baris Jari Rebab (a/b/c/d) */}
                                                {trackRebab && effectiveNotasi !== 'angka' && barisTangan === 'kanan' && (
                                                  <select
                                                    value={cell.jariRebab ?? ''}
                                                    disabled={readOnly}
                                                    onChange={(e) =>
                                                      onUpdateJariRebab(
                                                        addr,
                                                        e.target.value as '' | 'a' | 'b' | 'c' | 'd'
                                                      )
                                                    }
                                                    aria-label={`Posisi jari rebab ${bagCtx.terms.unitPluralLower} ${gtr.nomor} ${bagCtx.terms.beatPluralLower} ${si + 1}`}
                                                    className="no-print mt-0.5 text-[10px] bg-transparent text-[#526075] dark:text-[#9eb0ce] focus:outline-none"
                                                  >
                                                    <option value="">Tidak memilih</option>
                                                    <option value="a">a</option>
                                                    <option value="b">b</option>
                                                    <option value="c">c</option>
                                                    <option value="d">d</option>
                                                  </select>
                                                )}
                                              </div>
                                            );
                                          })}
                                        </div>
                                        {showBeamOverlay &&
                                          posisiGarisDurasi === 'bawah' &&
                                          barisTangan === 'kanan' && (
                                            <AngkaContinuousBeamBar
                                              cells={cells}
                                              timeSpec={effTimeSig}
                                              layer={1}
                                              position="bawah"
                                            />
                                          )}
                                      </div>
                                    );

                                    const barlineCls =
                                      gtr.garisBirama === 'ganda'
                                        ? 'border-r-[4px] border-r-[#0F172A] dark:border-r-[#f1f5fb] border-double'
                                        : gtr.garisBirama === 'ulang_buka'
                                        ? 'border-l-[3px] border-l-[#0F172A] dark:border-l-[#f1f5fb]'
                                        : gtr.garisBirama === 'ulang_tutup'
                                        ? 'border-r-[3px] border-r-[#0F172A] dark:border-r-[#f1f5fb]'
                                        : effectiveNotasi === 'angka'
                                        ? 'border-r-[1.5px] border-r-[#0F172A]/45 dark:border-r-[#f1f5fb]/40'
                                        : '';

                                    return (
                                      <div
                                        key={gtr.id}
                                        className={`gatra-card group relative rounded px-2 py-1.5 border ${
                                          badBeat
                                            ? 'border-[#B45309]/60 bg-[#B45309]/5'
                                            : 'border-[#EEF1F6] dark:border-[#1f355e]'
                                        } ${barlineCls}`}
                                        style={
                                          isPanorama
                                            ? { flex: '0 0 auto' }
                                            : { flex: '1 1 0', minWidth: 0 }
                                        }
                                      >
                                        {gtr.garisBirama === 'ulang_buka' && (
                                          <span className="absolute -left-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#0F172A] dark:text-[#f1f5fb] bg-white dark:bg-[#091224] px-0.5 select-none">
                                            |:
                                          </span>
                                        )}
                                        {gtr.garisBirama === 'ulang_tutup' && (
                                          <span className="absolute -right-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#0F172A] dark:text-[#f1f5fb] bg-white dark:bg-[#091224] px-0.5 select-none">
                                            :|
                                          </span>
                                        )}
                                        {(!readOnly ||
                                          showHandles ||
                                          gtr.biramaOverride ||
                                          gtr.tempoOverride ||
                                          gtr.larasOverride ||
                                          (bagShowPathet && gtr.pathetOverride) ||
                                          effTimeSig.mode === 'bebas') && (
                                          <div className="no-print flex items-center justify-between gap-1 text-[9px] font-mono-tabular text-[#526075] dark:text-[#9eb0ce] mb-1">
                                            <div className="flex items-center gap-1 flex-wrap">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  onSelectGatra
                                                    ? onSelectGatra(bi, ii, gi)
                                                    : onSelectCell({
                                                        bagianIdx: bi,
                                                        instrumenIdx: ii,
                                                        gatraIdx: gi,
                                                        selIdx: 0,
                                                        barisTangan: 'kanan',
                                                      })
                                                }
                                                title={`Klik untuk menyeleksi 1 ${bagCtx.terms.unitPluralLower} penuh`}
                                                className="px-1 rounded hover:bg-[#EEF1F6] dark:hover:bg-[#0f1c36] font-semibold"
                                              >
                                                #{gtr.nomor}
                                              </button>
                                              {gtr.tempoOverride && (
                                                <span className="px-1 rounded bg-[#B45309]/15 text-[#B45309] dark:text-[#f3d06b] font-bold">
                                                  ♩={gtr.tempoOverride}
                                                </span>
                                              )}
                                              {gtr.larasOverride && bagNotasi !== 'angka' && (
                                                <span className="px-1 rounded bg-[#18181B]/10 dark:bg-[#d4af37]/15 text-[#18181B] dark:text-[#d4af37] font-semibold">
                                                  {LARAS_LABELS[gtr.larasOverride] ?? gtr.larasOverride}
                                                </span>
                                              )}
                                              {bagShowPathet && gtr.pathetOverride && (
                                                <span className="px-1 rounded bg-[#18181B]/10 dark:bg-[#d4af37]/15 text-[#18181B] dark:text-[#d4af37] font-semibold">
                                                  {PATHET_LABELS[gtr.pathetOverride] ?? gtr.pathetOverride}
                                                </span>
                                              )}
                                              {gtr.biramaOverride && bagNotasi !== 'kepatihan' && (
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    !readOnly && onOpenBiramaModal?.('gatra', bi, gi)
                                                  }
                                                  className="px-1 rounded bg-[#18181B]/15 text-[#18181B] dark:text-[#d4af37] font-bold"
                                                  title={`Override birama ${bagCtx.terms.unitPluralLower} ini`}
                                                >
                                                  {formatTimeSignatureLabel(effTimeSig)}
                                                </button>
                                              )}
                                            </div>
                                            {!readOnly && (
                                              <div
                                                className={`flex items-center gap-1 transition-opacity ${
                                                  showHandles ||
                                                  (bi === activeCell.bagianIdx &&
                                                    ii === activeCell.instrumenIdx &&
                                                    gi === activeCell.gatraIdx)
                                                    ? 'opacity-100'
                                                    : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
                                                }`}
                                              >
                                                {(effTimeSig.mode === 'bebas' || showHandles) &&
                                                  onAddCellInGatra &&
                                                  onRemoveCellInGatra && (
                                                    <>
                                                      <button
                                                        type="button"
                                                        onClick={() => onRemoveCellInGatra(bi, ii, gi)}
                                                        disabled={gtr.sel.length <= 1}
                                                        title={`Kurangi 1 ${bagCtx.terms.beatPluralLower} pada ${bagCtx.terms.unitPluralLower}`}
                                                        className="px-1 rounded hover:bg-[#e2e8f4] dark:hover:bg-[#17294d] disabled:opacity-30"
                                                      >
                                                        <Minus className="w-2.5 h-2.5" />
                                                      </button>
                                                      <button
                                                        type="button"
                                                        onClick={() => onAddCellInGatra(bi, ii, gi)}
                                                        disabled={gtr.sel.length >= 16}
                                                        title={`Tambah 1 ${bagCtx.terms.beatPluralLower} pada ${bagCtx.terms.unitPluralLower}`}
                                                        className="px-1 rounded hover:bg-[#e2e8f4] dark:hover:bg-[#17294d] disabled:opacity-30"
                                                      >
                                                        <Plus className="w-2.5 h-2.5" />
                                                      </button>
                                                    </>
                                                  )}
                                                {showHandles && (
                                                  <>
                                                    <button
                                                      type="button"
                                                      onClick={() => onToggleBreak(bi, ii, gi, 'system')}
                                                      title="Pemisah baris"
                                                      className={`px-1 rounded ${
                                                        gtr.systemBreak
                                                          ? 'bg-[#b48612] dark:bg-[#d4af37] text-white dark:text-[#050a14]'
                                                          : 'hover:bg-[#e2e8f4] dark:hover:bg-[#17294d]'
                                                      }`}
                                                    >
                                                      <CornerDownLeft className="w-2.5 h-2.5" />
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={() => onToggleBreak(bi, ii, gi, 'page')}
                                                      title="Pemisah halaman"
                                                      className={`px-1 rounded ${
                                                        gtr.pageBreak
                                                          ? 'bg-[#b48612] dark:bg-[#d4af37] text-white dark:text-[#050a14]'
                                                          : 'hover:bg-[#e2e8f4] dark:hover:bg-[#17294d]'
                                                      }`}
                                                    >
                                                      <Scissors className="w-2.5 h-2.5" />
                                                    </button>
                                                  </>
                                                )}
                                                <button
                                                  type="button"
                                                  onClick={() => onDuplicateGatra(bi, ii, gi)}
                                                  title={`Duplikat ${bagCtx.terms.unitPluralLower}`}
                                                  className="p-0.5 rounded hover:bg-[#e2e8f4] dark:hover:bg-[#17294d]"
                                                >
                                                  <Copy className="w-2.5 h-2.5" />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => onRemoveGatra(bi, ii, gi)}
                                                  title={
                                                    ins.gatra.length > 1
                                                      ? `Hapus ${bagCtx.terms.unitSingular.toLowerCase()}`
                                                      : `Kosongkan ${bagCtx.terms.unitSingular.toLowerCase()}`
                                                  }
                                                  aria-label={`Hapus ${bagCtx.terms.unitSingular.toLowerCase()} ${gtr.nomor}`}
                                                  className="p-0.5 rounded hover:text-[#DC2626] hover:bg-red-500/10"
                                                >
                                                  <Trash2 className="w-2.5 h-2.5" />
                                                </button>
                                              </div>
                                            )}
                                          </div>
                                        )}

                                        {gtr.istirahatPenuh ? (
                                          (() => {
                                            const restAddr: CellAddress = {
                                              bagianIdx: bi,
                                              instrumenIdx: ii,
                                              gatraIdx: gi,
                                              selIdx: 0,
                                              barisTangan: 'kanan',
                                            };
                                            return (
                                              <button
                                                type="button"
                                                onTouchStart={(e) => handleCellTouchStart(restAddr, e)}
                                                onTouchMove={handleCellTouchMove}
                                                onTouchEnd={handleCellTouchEnd}
                                                onTouchCancel={clearLongPress}
                                                onContextMenu={(e) => handleCellContextMenu(restAddr, e)}
                                                onClick={() => {
                                                  if (longPressFiredRef.current) {
                                                    longPressFiredRef.current = false;
                                                    return;
                                                  }
                                                  onSelectCell(restAddr);
                                                }}
                                                className="w-full min-h-[42px] flex items-center justify-center font-serif text-xl font-bold tracking-widest text-[#0F172A] dark:text-[#f1f5fb] hover:bg-[#EEF1F6] dark:hover:bg-[#0f1c36] rounded"
                                                title={`Istirahat satu ${bagCtx.terms.unitPluralLower} penuh — klik untuk menyunting`}
                                              >
                                                ) 0 (
                                              </button>
                                            );
                                          })()
                                        ) : (
                                          renderCellRow(gtr.sel, 'kanan')
                                        )}

                                        {twoRow && gtr.selKiri && (
                                          <>
                                            <div className="my-1 border-t border-[#18181B]/40 dark:border-[#d4af37]/40" />
                                            {renderCellRow(gtr.selKiri, 'kiri')}
                                            {!readOnly && (
                                              <input
                                                type="text"
                                                value={gtr.namaTabuhan ?? ''}
                                                placeholder="nama tabuhan..."
                                                onChange={(e) =>
                                                  onUpdateNamaTabuhan(bi, ii, gi, e.target.value)
                                                }
                                                className="mt-1 w-full text-[10px] italic text-[#526075] dark:text-[#9eb0ce] bg-transparent focus:outline-none border-t border-transparent focus:border-[#18181B]"
                                              />
                                            )}
                                          </>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* Tombol Tambah Bagian di bawah lembar */}
        {!readOnly && (
          <div className="no-print mt-8 pt-4 border-t border-dashed border-[#E2E6EE] dark:border-[#1f355e] flex flex-wrap items-center justify-center gap-2">
            {scoreCtx.isBlendScore ? (
              <>
                <button
                  type="button"
                  onClick={() => onAddSection('kepatihan')}
                  className="px-3 py-1.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] text-xs font-medium hover:border-[#18181B] inline-flex items-center gap-1.5"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  <span>+ Bagian Kepatihan</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAddSection('angka')}
                  className="px-3 py-1.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] text-xs font-medium hover:border-[#18181B] inline-flex items-center gap-1.5"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  <span>+ Bagian Not Angka</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onAddSection()}
                className="px-3 py-1.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] text-xs font-medium hover:border-[#18181B] inline-flex items-center gap-1.5"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>Tambah Bagian Baru</span>
              </button>
            )}
          </div>
        )}

        {/* Hak Cipta di bawah halaman */}
        {score.hakCipta && (
          <div className="mt-6 pt-3 border-t border-[#EEF1F6] dark:border-[#0f1c36] text-center text-[11px] text-[#526075] dark:text-[#9eb0ce]">
            {score.hakCipta}
          </div>
        )}

        {/* Footer Cetak PDF (8pt, tampil saat @media print) */}
        <footer className="print-footer hidden justify-between items-center gap-4">
          <span>
            {score.hakCipta || (showFontCredit ? KRIDHAMARDAWA_CREDIT : 'Disusun di Laras Etam Studio')}
          </span>
          {score.tampilkanNomorHalaman !== false && (
            <span className="shrink-0 font-mono-tabular">Laras Etam</span>
          )}
        </footer>
        </div>
      </div>
    </div>
  );
};
