import type { Laras, NotationMode, PaperSize, Pathet, Score, SistemNada } from './types';
import { createDefaultEngravingRules, createEmptyGatra, genId } from './migration';
import { DEFAULT_TIME_SIGNATURE, getCellCountForTimeSignature, parseTimeSignatureString } from './timeSignature';
import { createDefaultMidiConfig } from '../notasi/midiInstruments';
import { normalizePaperSize } from './paper';

export interface ScorePreset {
  id: string;
  nama: string;
  deskripsi: string;
  laras: Laras;
  bentuk: string;
  create: () => Score;
}

export interface CreateBlankScoreOptions {
  judul?: string;
  notasi?: NotationMode;
  laras?: Laras;
  sistemNada?: SistemNada;
  pathet?: Pathet;
  tempo?: number;
  birama?: string;
  kertas?: PaperSize;
  orientasi?: 'portrait' | 'landscape';
  marginMm?: number;
  gatraCount?: number;
}

export function createBlankScore(opts: CreateBlankScoreOptions = {}): Score {
  const now = new Date().toISOString();
  const notasi: NotationMode = opts.notasi ?? 'kepatihan';
  const laras: Laras = opts.laras ?? 'pelog';
  const isAngka = notasi === 'angka';
  const sistemNada: SistemNada =
    opts.sistemNada ??
    (isAngka ? 'diatonis_umum' : laras === 'slendro' ? 'slendro' : 'pelog');
  const pathet: Pathet = isAngka
    ? ''
    : opts.pathet !== undefined
      ? opts.pathet
      : laras === 'slendro'
        ? 'sanga'
        : 'nem';
  const birama = opts.birama || '4/4';
  const biramaSpec = opts.birama ? parseTimeSignatureString(opts.birama) : { ...DEFAULT_TIME_SIGNATURE };
  const cellCount = getCellCountForTimeSignature(biramaSpec);
  const gatraCount = Math.max(1, Math.min(32, opts.gatraCount ?? 4));
  const instType = isAngka ? 'vokal' : 'balungan';
  const instLabel = isAngka ? 'Melodi' : 'Balungan';

  return {
    id: genId('score'),
    versi: 3,
    judul: opts.judul?.trim() || 'Partitur Baru',
    pengarang: '',
    sumber: '',
    notasi,
    inputAktif: isAngka ? 'angka' : 'kepatihan',
    laras,
    sistemNada,
    pathet,
    irama: isAngka ? '' : 'I',
    nadaDasar: 'C4',
    ...(isAngka ? { tandaKunci: { jumlah: 0, jenis: 'natural' as const }, modeTonic: 'mayor' as const } : {}),
    tempo: typeof opts.tempo === 'number' && opts.tempo >= 10 && opts.tempo <= 260 ? opts.tempo : 60,
    birama,
    biramaSpec,
    gatraPerBaris: 4,
    kertas: normalizePaperSize(opts.kertas),
    orientasi: opts.orientasi === 'landscape' ? 'landscape' : 'portrait',
    marginMm: typeof opts.marginMm === 'number' ? opts.marginMm : 15,
    tampilkanGarisMargin: true,
    tampilkanHeaderCetak: true,
    tampilkanNomorHalaman: true,
    bentukGendhing: {
      nama: isAngka ? 'Bebas' : 'Ladrang',
      gatraPerKenong: 4,
      gatraPerKempul: 2,
      gatraPerKethuk: 1,
    },
    aturanUkiran: createDefaultEngravingRules(),
    bagian: [
      {
        id: genId('bagian'),
        label: isAngka ? 'Bagian 1' : 'Bukå',
        ...(isAngka ? { notasi: 'angka' as const, sistemNada } : { irama: 'I' as const }),
        instrumen: [
          {
            id: genId('inst'),
            jenis: instType,
            label: instLabel,
            ...(isAngka ? { notasiTampil: 'angka' as const } : {}),
            lapisanAktif: 1,
            midiConfig: createDefaultMidiConfig(instType),
            gatra: Array.from({ length: gatraCount }, (_, idx) =>
              createEmptyGatra(idx + 1, false, cellCount),
            ),
          },
        ],
      },
    ],
    dibuat: now,
    diperbarui: now,
  };
}

// Semua rekomendasi templat contoh (Buah Bolo, Lancaran, Ladrang, Paduan Suara, dll.) dihapus.
export const BUILTIN_PRESETS: ScorePreset[] = [];
