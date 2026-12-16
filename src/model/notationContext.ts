import {
  InstrumentType,
  Laras,
  NotationMode,
  Pathet,
  Score,
  ScoreSection,
  Gatra,
  SistemNada,
  TimeSignatureSpec,
} from './types';
import {
  DEFAULT_TIME_SIGNATURE,
  formatTimeSignatureLabel,
  resolveEffectiveTimeSignature,
} from './timeSignature';
import { formatKeySignatureLabel } from '../notasi/teoriAngka';

export type EffectiveNotation = 'kepatihan' | 'angka';
export type ResolvedSectionNotation = 'kepatihan' | 'angka' | 'ganda';
export type ScoreNotationClass = 'kepatihan' | 'angka' | 'blend';

export interface NotationTerms {
  unitSingular: string;
  unitPluralLower: string;
  unitShort: string;
  unitNavPrefix: string;
  beatLabel: string;
  beatPluralLower: string;
  vocalText: string;
  vocalPlaceholder: string;
  titleLabel: string;
  composerLabel: string;
  lyricistLabel: string;
  scaleLabel: string;
  tempoLabel: string;
  addUnitLabel: string;
  barlineLabel: string;
}

export interface NotationFeatureFlags {
  showBiramaBarat: boolean;
  showTandaKunciBarat: boolean;
  showTandaKunciKepatihan: boolean;
  showLarasPathet: boolean;
  showBentukIrama: boolean;
  showKolotomik: boolean;
  showKendhang: boolean;
  showPlesedanKempyung: boolean;
  showAksidental: boolean;
  showTitikDanAkor: boolean;
  showBothInputPads: boolean;
  showChordLane: boolean;
  showGarisBiramaBarat: boolean;
}

export interface NotationContext {
  scoreMode: ScoreNotationClass;
  isBlendScore: boolean;
  sectionNotasi: ResolvedSectionNotation;
  effectiveNotation: EffectiveNotation;
  isKepatihan: boolean;
  isAngka: boolean;
  terms: NotationTerms;
  features: NotationFeatureFlags;
}

export const KEPATIHAN_PATHET_BY_LARAS: Record<Laras, Pathet[]> = {
  pelog: ['lima', 'nem', 'barang', 'bem'],
  slendro: ['nem', 'sanga', 'manyura'],
};

export const PATHET_LABELS: Record<Exclude<Pathet, ''>, string> = {
  nem: 'Nĕm',
  sanga: 'Sanga',
  manyura: 'Manyura',
  lima: 'Lima',
  barang: 'Barang',
  bem: 'Bĕm',
};

export const LARAS_LABELS: Record<Laras, string> = {
  pelog: 'Pélog',
  slendro: 'Sléndro',
};

export const SISTEM_NADA_ANGKA_LABELS: Partial<Record<SistemNada, string>> = {
  diatonis_umum: 'Diatonik Mayor',
  diatonis_minor: 'Diatonik Minor',
  pentatonik_mayor: 'Pentatonik Mayor',
  pentatonik_minor: 'Pentatonik Minor',
  kustom: 'Bebas / Kustom',
};

export function isBlendNotation(notasi: NotationMode | undefined): boolean {
  return notasi === 'gabungan' || notasi === 'ganda' || notasi === 'umum';
}

export function resolveScoreMode(score: Pick<Score, 'notasi'>): ScoreNotationClass {
  if (score.notasi === 'kepatihan') return 'kepatihan';
  if (score.notasi === 'angka') return 'angka';
  return 'blend';
}

export function resolveSectionNotation(
  score: Pick<Score, 'notasi' | 'inputAktif'>,
  bag?: Pick<ScoreSection, 'notasi' | 'sistemNada' | 'laras'>
): ResolvedSectionNotation {
  if (score.notasi === 'kepatihan') return 'kepatihan';
  if (score.notasi === 'angka') return 'angka';

  if (bag?.notasi === 'kepatihan' || bag?.notasi === 'angka' || bag?.notasi === 'ganda') {
    return bag.notasi;
  }

  if (score.notasi === 'ganda') {
    if (
      bag?.sistemNada === 'diatonis_umum' ||
      bag?.sistemNada === 'diatonis_minor' ||
      bag?.sistemNada === 'pentatonik_mayor' ||
      bag?.sistemNada === 'pentatonik_minor'
    ) {
      return 'angka';
    }
    return 'ganda';
  }

  if (
    bag?.sistemNada === 'diatonis_umum' ||
    bag?.sistemNada === 'diatonis_minor' ||
    bag?.sistemNada === 'pentatonik_mayor' ||
    bag?.sistemNada === 'pentatonik_minor'
  ) {
    return 'angka';
  }

  if (bag?.sistemNada === 'pelog' || bag?.sistemNada === 'slendro' || bag?.laras) {
    return 'kepatihan';
  }

  return score.inputAktif === 'angka' ? 'angka' : 'kepatihan';
}

export function resolveEffectiveSectionTimeSignature(
  score: Score,
  bag?: ScoreSection,
  gtr?: Gatra
): TimeSignatureSpec {
  const secNotasi = resolveSectionNotation(score, bag);
  if (secNotasi === 'kepatihan') {
    if (gtr?.biramaOverride) return gtr.biramaOverride;
    if (bag?.biramaOverride) return bag.biramaOverride;
    return { ...DEFAULT_TIME_SIGNATURE, tampilkanSimbol: 'tersembunyi' };
  }
  return resolveEffectiveTimeSignature(score, bag, gtr);
}

export function resolveNotationContext(
  score: Score,
  bagianIdx = 0,
  instrumenIdx = 0
): NotationContext {
  const scoreMode = resolveScoreMode(score);
  const isBlendScore = scoreMode === 'blend';
  const bag = score.bagian[bagianIdx];
  const ins = bag?.instrumen[instrumenIdx];
  const sectionNotasi = resolveSectionNotation(score, bag);

  let effectiveNotation: EffectiveNotation;
  if (scoreMode === 'kepatihan') {
    effectiveNotation = 'kepatihan';
  } else if (scoreMode === 'angka') {
    effectiveNotation = 'angka';
  } else if (sectionNotasi === 'kepatihan' || sectionNotasi === 'angka') {
    effectiveNotation = sectionNotasi;
  } else if (ins?.notasiTampil === 'angka' || ins?.notasiTampil === 'kepatihan') {
    effectiveNotation = ins.notasiTampil;
  } else {
    effectiveNotation = score.inputAktif === 'angka' ? 'angka' : 'kepatihan';
  }

  const isKepatihan = effectiveNotation === 'kepatihan';
  const isAngka = effectiveNotation === 'angka';

  const terms: NotationTerms = isKepatihan
    ? {
        unitSingular: 'Gatra',
        unitPluralLower: 'gatra',
        unitShort: 'g',
        unitNavPrefix: 'G',
        beatLabel: 'Sabetan',
        beatPluralLower: 'sabetan',
        vocalText: 'Cakepan',
        vocalPlaceholder: 'Cakepan...',
        titleLabel: 'Judul Gending',
        composerLabel: 'Pangripta / Penulis Cakepan',
        lyricistLabel: 'Penulis Cakepan',
        scaleLabel: 'Laras & Pathet',
        tempoLabel: 'Tempo & Irama',
        addUnitLabel: '+ Gatra',
        barlineLabel: 'Pembatas Gatra',
      }
    : {
        unitSingular: 'Birama',
        unitPluralLower: 'birama',
        unitShort: 'b',
        unitNavPrefix: 'B',
        beatLabel: 'Ketukan',
        beatPluralLower: 'ketuk',
        vocalText: 'Lirik',
        vocalPlaceholder: 'Lirik...',
        titleLabel: 'Judul Lagu / Partitur',
        composerLabel: 'Komposer / Pencipta',
        lyricistLabel: 'Penulis Lirik',
        scaleLabel: 'Tangga Nada & Tanda Kunci',
        tempoLabel: 'Tempo (BPM)',
        addUnitLabel: '+ Birama',
        barlineLabel: 'Garis Birama',
      };

  const features: NotationFeatureFlags = {
    showBiramaBarat: isAngka || (isBlendScore && sectionNotasi !== 'kepatihan'),
    showTandaKunciBarat: isAngka || isBlendScore,
    showTandaKunciKepatihan: isKepatihan || isBlendScore,
    showLarasPathet: isKepatihan || (isBlendScore && sectionNotasi !== 'angka'),
    showBentukIrama: isKepatihan || (isBlendScore && sectionNotasi !== 'angka'),
    showKolotomik: isKepatihan,
    showKendhang: isKepatihan,
    showPlesedanKempyung: isKepatihan,
    showAksidental: isAngka,
    showTitikDanAkor: isAngka,
    showBothInputPads: isBlendScore,
    showChordLane: isAngka || isBlendScore,
    showGarisBiramaBarat: isAngka || (isBlendScore && sectionNotasi !== 'kepatihan'),
  };

  return {
    scoreMode,
    isBlendScore,
    sectionNotasi,
    effectiveNotation,
    isKepatihan,
    isAngka,
    terms,
    features,
  };
}

export function getScoreKindLabel(score: Pick<Score, 'notasi'>): string {
  if (score.notasi === 'kepatihan') return 'Kepatihan';
  if (score.notasi === 'angka') return 'Not Angka';
  return 'Blend (Kepatihan + Angka)';
}

export function formatScoreLarasPathetLabel(score: Pick<Score, 'laras' | 'larasCampuran' | 'pathet' | 'pathetCampuran'>): string {
  const larasList =
    score.larasCampuran && score.larasCampuran.length > 0
      ? score.larasCampuran
      : [score.laras];
  const larasText = larasList.map((l) => LARAS_LABELS[l] ?? l).join(' + ');

  const pathetList =
    score.pathetCampuran && score.pathetCampuran.length > 0
      ? score.pathetCampuran.filter((p): p is Exclude<Pathet, ''> => Boolean(p))
      : score.pathet
      ? [score.pathet as Exclude<Pathet, ''>]
      : [];
  const pathetText = pathetList.map((p) => PATHET_LABELS[p] ?? p).join(' / ');

  return pathetText ? `${larasText} ${pathetText}` : larasText;
}

export function formatScoreSummaryMeta(score: Score): string {
  const totalUnits = score.bagian.reduce(
    (sum, bag) => sum + (bag.instrumen[0]?.gatra.length ?? 0),
    0
  );

  if (score.notasi === 'kepatihan') {
    const larasPathet = formatScoreLarasPathetLabel(score);
    const irama = score.irama ? ` · Irama ${score.irama}` : '';
    return `Kepatihan · ${larasPathet}${irama} · ${totalUnits} Gatra`;
  }

  if (score.notasi === 'angka') {
    const keyLabel = formatKeySignatureLabel(score);
    const timeLabel = formatTimeSignatureLabel(resolveEffectiveTimeSignature(score));
    const sistemLabel =
      (score.sistemNada && SISTEM_NADA_ANGKA_LABELS[score.sistemNada]) || 'Diatonik Mayor';
    return `Not Angka · ${keyLabel} · ${sistemLabel} · ${timeLabel} · ${score.tempo} BPM · ${totalUnits} Birama`;
  }

  const kepUnits = score.bagian
    .filter((b) => resolveSectionNotation(score, b) !== 'angka')
    .reduce((sum, b) => sum + (b.instrumen[0]?.gatra.length ?? 0), 0);
  const angUnits = score.bagian
    .filter((b) => resolveSectionNotation(score, b) === 'angka')
    .reduce((sum, b) => sum + (b.instrumen[0]?.gatra.length ?? 0), 0);
  const breakdown =
    kepUnits > 0 && angUnits > 0
      ? `${kepUnits} Gatra / ${angUnits} Birama`
      : `${totalUnits} Satuan`;
  return `Blend · ${score.bagian.length} Bagian · ${breakdown}`;
}

export function getDefaultInstrumentForNotation(notasi: EffectiveNotation): InstrumentType {
  return notasi === 'angka' ? 'vokal' : 'balungan';
}
