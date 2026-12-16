import type { PaperSize, Score } from './types';

export const MM_TO_PX_96 = 96 / 25.4;

export interface PaperDimensionMm {
  id: PaperSize;
  label: string;
  widthMm: number;
  heightMm: number;
  cssPageSize?: string;
}

export const PAPER_SIZES: Record<PaperSize, PaperDimensionMm> = {
  A4: { id: 'A4', label: 'A4 (210 × 297 mm)', widthMm: 210, heightMm: 297, cssPageSize: 'A4' },
  A5: { id: 'A5', label: 'A5 (148 × 210 mm)', widthMm: 148, heightMm: 210, cssPageSize: 'A5' },
  A3: { id: 'A3', label: 'A3 (297 × 420 mm)', widthMm: 297, heightMm: 420, cssPageSize: 'A3' },
  B5: { id: 'B5', label: 'B5 (176 × 250 mm)', widthMm: 176, heightMm: 250 },
  Letter: { id: 'Letter', label: 'Letter (215.9 × 279.4 mm)', widthMm: 215.9, heightMm: 279.4, cssPageSize: 'letter' },
  Legal: { id: 'Legal', label: 'Legal (215.9 × 355.6 mm)', widthMm: 215.9, heightMm: 355.6, cssPageSize: 'legal' },
  F4: { id: 'F4', label: 'F4 / Folio (215 × 330 mm)', widthMm: 215, heightMm: 330 },
};

export const PAPER_OPTIONS: PaperDimensionMm[] = [
  PAPER_SIZES.A4,
  PAPER_SIZES.F4,
  PAPER_SIZES.Letter,
  PAPER_SIZES.Legal,
  PAPER_SIZES.A5,
  PAPER_SIZES.A3,
  PAPER_SIZES.B5,
];

export function normalizePaperSize(value: unknown): PaperSize {
  if (
    value === 'A4' ||
    value === 'A5' ||
    value === 'A3' ||
    value === 'B5' ||
    value === 'Letter' ||
    value === 'Legal' ||
    value === 'F4'
  ) {
    return value;
  }
  return 'A4';
}

export function getPaperDimensionsMm(
  kertas: PaperSize = 'A4',
  orientasi: 'portrait' | 'landscape' = 'portrait',
): { widthMm: number; heightMm: number } {
  const spec = PAPER_SIZES[normalizePaperSize(kertas)];
  if (orientasi === 'landscape') {
    return { widthMm: spec.heightMm, heightMm: spec.widthMm };
  }
  return { widthMm: spec.widthMm, heightMm: spec.heightMm };
}

export function getPaperPixels(
  kertas: PaperSize = 'A4',
  orientasi: 'portrait' | 'landscape' = 'portrait',
  dpi = 96,
): { widthPx: number; heightPx: number; widthMm: number; heightMm: number } {
  const { widthMm, heightMm } = getPaperDimensionsMm(kertas, orientasi);
  const factor = dpi / 25.4;
  return {
    widthMm,
    heightMm,
    widthPx: Math.round(widthMm * factor),
    heightPx: Math.round(heightMm * factor),
  };
}

export function calcFitWidthZoom(viewportWidthPx: number, paperWidthPx: number, horizontalPaddingPx = 48): number {
  if (!viewportWidthPx || !paperWidthPx) return 100;
  const available = Math.max(240, viewportWidthPx - horizontalPaddingPx);
  const pct = Math.round((available / paperWidthPx) * 100);
  return Math.max(35, Math.min(200, pct));
}

export function calcFitPageZoom(
  viewportWidthPx: number,
  viewportHeightPx: number,
  paperWidthPx: number,
  paperHeightPx: number,
  paddingPx = 48,
): number {
  if (!viewportWidthPx || !viewportHeightPx || !paperWidthPx || !paperHeightPx) return 100;
  const availW = Math.max(240, viewportWidthPx - paddingPx);
  const availH = Math.max(240, viewportHeightPx - paddingPx);
  const scale = Math.min(availW / paperWidthPx, availH / paperHeightPx);
  const pct = Math.round(scale * 100);
  return Math.max(35, Math.min(200, pct));
}

export function getPrintPageCssRule(score: Pick<Score, 'kertas' | 'orientasi' | 'marginMm'>): string {
  const kertas = normalizePaperSize(score.kertas);
  const orientasi = score.orientasi === 'landscape' ? 'landscape' : 'portrait';
  const spec = PAPER_SIZES[kertas];
  const marginMm = Math.max(5, Math.min(40, Number(score.marginMm) || 15));
  const sizeExpr = spec.cssPageSize
    ? `${spec.cssPageSize} ${orientasi}`
    : orientasi === 'landscape'
      ? `${spec.heightMm}mm ${spec.widthMm}mm`
      : `${spec.widthMm}mm ${spec.heightMm}mm`;

  return `@page { size: ${sizeExpr}; margin: ${marginMm}mm; }`;
}
