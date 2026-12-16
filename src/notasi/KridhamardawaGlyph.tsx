import React from 'react';
import { KridhamardawaSymbol } from './KridhamardawaSymbol';
import { OFFICIAL_GLYPH_CHAR } from './glyphMap';

export type BuiltinGlyphKey =
  | 'gong'
  | 'gong_suwukan_1'
  | 'gong_suwukan_2'
  | 'gong_suwukan_3'
  | 'kenong'
  | 'kempul'
  | 'kempul_kenong'
  | 'kethuk'
  | 'kempyang'
  | 'caping'
  | 'kosok_kiri'
  | 'kosok_kanan'
  | 'andhegan'
  | 'slur_mid'
  | 'napas'
  | 'suwuk'
  | 'wiwitan';

interface GlyphProps {
  glyph: BuiltinGlyphKey;
  size?: number;
  className?: string;
}

export function KridhamardawaSvgGlyph({ glyph, size = 16, className = '' }: GlyphProps) {
  const officialChar = OFFICIAL_GLYPH_CHAR[glyph];
  if (officialChar) {
    return <KridhamardawaSymbol char={officialChar} size={size} className={className} />;
  }
  const cls = `km-glyph shrink-0 ${className}`;
  switch (glyph) {
    case 'gong':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} className={cls} aria-hidden="true">
          <path
            d="M11 2 C5 6 4 10 4 14 C4 18 5 22 11 26 M17 2 C23 6 24 10 24 14 C24 18 23 22 17 26"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'gong_suwukan_1':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} className={cls} aria-hidden="true">
          <path d="M17 2 C23 6 24 10 24 14 C24 18 23 22 17 26" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="11" cy="14" r="1.4" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'gong_suwukan_2':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} className={cls} aria-hidden="true">
          <path d="M11 2 C5 6 4 10 4 14 C4 18 5 22 11 26" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="17" cy="14" r="1.4" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'gong_suwukan_3':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} className={cls} aria-hidden="true">
          <path d="M11 2 C5 6 4 10 4 14 C4 18 5 22 11 26 M17 2 C23 6 24 10 24 14 C24 18 23 22 17 26" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="8" y1="14" x2="20" y2="14" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case 'kenong':
      return (
        <svg
          viewBox="0 0 24 12"
          width={size}
          height={Math.round(size * 0.5)}
          className={cls}
          aria-hidden="true"
        >
          <path d="M3 10 C6 2, 18 2, 21 10" strokeWidth="2.1" />
          <circle cx="12" cy="5.2" r="1.4" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'kempul':
      return (
        <svg
          viewBox="0 0 24 12"
          width={size}
          height={Math.round(size * 0.5)}
          className={cls}
          aria-hidden="true"
        >
          <path d="M3 2 C6 10, 18 10, 21 2" strokeWidth="2.1" />
          <circle cx="12" cy="6.8" r="1.4" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'kempul_kenong':
      return (
        <svg
          viewBox="0 0 24 14"
          width={size}
          height={Math.round(size * 0.58)}
          className={cls}
          aria-hidden="true"
        >
          <path d="M3 11 C6 4, 18 4, 21 11" strokeWidth="1.8" />
          <path d="M3 3 C6 10, 18 10, 21 3" strokeWidth="1.8" />
        </svg>
      );
    case 'kethuk':
      return (
        <svg viewBox="0 0 18 18" width={size} height={size} className={cls} aria-hidden="true">
          <path d="M9 3 V15 M3 9 H15" strokeWidth="2.1" />
          <circle cx="9" cy="9" r="3" strokeWidth="1.4" />
        </svg>
      );
    case 'kempyang':
      return (
        <svg
          viewBox="0 0 22 10"
          width={size}
          height={Math.round(size * 0.45)}
          className={cls}
          aria-hidden="true"
        >
          <path d="M3 5 H19" strokeWidth="2.2" />
          <circle cx="11" cy="5" r="2.2" strokeWidth="1.3" />
        </svg>
      );
    case 'caping':
      return (
        <svg
          viewBox="0 0 24 12"
          width={size}
          height={Math.round(size * 0.5)}
          className={cls}
          aria-hidden="true"
        >
          <path d="M3 10 L12 2 L21 10" strokeWidth="2" />
        </svg>
      );
    case 'kosok_kiri':
      return (
        <svg
          viewBox="0 0 20 14"
          width={size}
          height={Math.round(size * 0.7)}
          className={cls}
          aria-hidden="true"
        >
          <path d="M16 3 L4 7 L16 11" strokeWidth="2" />
        </svg>
      );
    case 'kosok_kanan':
      return (
        <svg
          viewBox="0 0 20 14"
          width={size}
          height={Math.round(size * 0.7)}
          className={cls}
          aria-hidden="true"
        >
          <path d="M4 3 L16 7 L4 11" strokeWidth="2" />
        </svg>
      );
    case 'andhegan':
      return (
        <svg
          viewBox="0 0 24 14"
          width={size}
          height={Math.round(size * 0.58)}
          className={cls}
          aria-hidden="true"
        >
          <path d="M3 11 C5 3, 19 3, 21 11" strokeWidth="1.9" />
          <circle cx="12" cy="9.5" r="1.6" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'slur_mid':
      return (
        <svg
          viewBox="0 0 32 10"
          width={size}
          height={Math.round(size * 0.32)}
          className={cls}
          aria-hidden="true"
        >
          <path d="M2 8 C8 1, 24 1, 30 8" strokeWidth="1.7" />
        </svg>
      );
    case 'napas':
      return (
        <svg viewBox="0 0 14 16" width={size} height={size} className={cls} aria-hidden="true">
          <path d="M7 3 C9 7, 8 11, 5 13" strokeWidth="2" />
        </svg>
      );
    case 'suwuk':
      return (
        <svg
          viewBox="0 0 24 16"
          width={size}
          height={Math.round(size * 0.67)}
          className={cls}
          aria-hidden="true"
        >
          <path d="M4 12 C4 5, 20 5, 20 12" strokeWidth="1.9" />
          <line x1="7" y1="9" x2="17" y2="9" strokeWidth="1.6" />
        </svg>
      );
    case 'wiwitan':
      return (
        <svg
          viewBox="0 0 24 16"
          width={size}
          height={Math.round(size * 0.67)}
          className={cls}
          aria-hidden="true"
        >
          <polygon points="12,2 21,13 3,13" strokeWidth="1.8" />
          <circle cx="12" cy="9.5" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      );
  }
}

export function mapModifierToSvgGlyphKey(modCode: string): BuiltinGlyphKey | null {
  switch (modCode) {
    case 'G':
      return 'gong';
    case 'S0':
      return 'gong_suwukan_1';
    case 'S9':
      return 'gong_suwukan_2';
    case 'SG':
      return 'gong_suwukan_3';
    case 'N':
    case 'SJ':
      return 'kenong';
    case 'P':
      return 'kempul';
    case '=':
      return 'kethuk';
    case '-':
      return 'kempyang';
    case 'KM':
      return 'kosok_kanan';
    case 'KD':
      return 'kosok_kiri';
    case 'A':
      return 'andhegan';
    case 'F':
      return 'suwuk';
    case 'S':
      return 'wiwitan';
    case 'Z':
    case 'C':
      return 'slur_mid';
    case ',':
      return 'napas';
    default:
      return null;
  }
}
