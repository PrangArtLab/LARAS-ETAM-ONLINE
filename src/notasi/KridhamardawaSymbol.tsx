import React from 'react';
import { getKridhamardawaGlyphSvg } from './glyphAssets';

/**
 * Render satu simbol Kridhamardawa dari SVG resmi hasil ekspor TTF.
 *
 * SVG dipakai sebagai CSS mask sehingga warnanya mengikuti `color` dari induknya
 * (currentColor). Dengan begitu simbol terlihat baik di tema terang maupun gelap.
 * Bila glyph tidak tersedia, karakter ditampilkan langsung memakai font Kridhamardawa.
 */
export function glyphMaskUrl(svg: string): string {
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
}

interface Props {
  char: string;
  weight?: 'regular' | 'bold';
  size?: number;
  className?: string;
}

export function KridhamardawaSymbol({ char, weight = 'regular', size = 28, className = '' }: Props) {
  const svg = getKridhamardawaGlyphSvg(char, weight);

  if (!svg) {
    return (
      <span
        role="img"
        aria-label={char}
        className={`km-glyph-fallback ${className}`}
        style={{
          fontFamily: '"Kridhamardawa", serif',
          fontSize: size,
          lineHeight: 1,
          display: 'inline-block',
          verticalAlign: 'middle',
          color: 'inherit',
        }}
      >
        {char}
      </span>
    );
  }

  const mask = glyphMaskUrl(svg);
  const maskStyle: React.CSSProperties = {
    display: 'inline-block',
    width: size,
    height: size,
    verticalAlign: 'middle',
    backgroundColor: 'currentColor',
    WebkitMaskImage: mask,
    maskImage: mask,
    WebkitMaskRepeat: 'no-repeat',
    maskRepeat: 'no-repeat',
    WebkitMaskPosition: 'center',
    maskPosition: 'center',
    WebkitMaskSize: 'contain',
    maskSize: 'contain',
  };

  return (
    <span role="img" aria-label={char} className={`km-glyph shrink-0 ${className}`} style={maskStyle} />
  );
}
