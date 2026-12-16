import { Cell, Laras, LayerNumber, Score, Token } from '../model/types';
import { createEmptyCell, genId } from '../model/migration';
import { getKendhangFontChar, getPlesedanFontChar, mapModToKridhamardawaChar } from './kridhamardawa';
import { DEFAULT_TUNING } from './tuning';

const LOW_LETTERS: Record<number, string> = {
  1: 'q',
  2: 'w',
  3: 'e',
  4: 'r',
  5: 't',
  6: 'y',
  7: 'u',
};

const HIGH_CHARS: Record<number, string> = {
  1: '!',
  2: '@',
  3: '#',
  4: '$',
  5: '%',
  6: '^',
  7: '&',
};

const SLENDRO_DEGREES: Array<1 | 2 | 3 | 5 | 6> = [1, 2, 3, 5, 6];
const PELOG_DEGREES: Array<1 | 2 | 3 | 4 | 5 | 6 | 7> = [1, 2, 3, 4, 5, 6, 7];

const CHROMATIC_SCALE = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const ENHARMONIC_INDEX: Record<string, number> = {
  C: 0,
  'B#': 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  Fb: 4,
  F: 5,
  'E#': 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
  Cb: 11,
};

export function transposeChordSymbol(chord: string, semitones: number): string {
  const trimmed = chord.trim();
  if (!trimmed || semitones === 0) return trimmed;
  return trimmed.replace(/([A-G][#b]?)/g, (match) => {
    const idx = ENHARMONIC_INDEX[match];
    if (idx === undefined) return match;
    const next = ((idx + semitones) % 12 + 12) % 12;
    return CHROMATIC_SCALE[next];
  });
}

export function noteToKridhamardawaChar(
  derajat: 1 | 2 | 3 | 4 | 5 | 6 | 7,
  oktaf: -2 | -1 | 0 | 1 | 2,
  oktafAlt7 = false
): string {
  if (derajat === 7 && oktafAlt7) {
    return oktaf <= -1 ? '87' : '97';
  }
  if (oktaf <= -1) {
    return LOW_LETTERS[derajat] ?? String(derajat);
  }
  if (oktaf >= 1) {
    return HIGH_CHARS[derajat] ?? String(derajat);
  }
  return String(derajat);
}

export function tokenToKridhamardawaRaw(token: Token | null | undefined): string {
  if (!token) return '';
  if (token.tipe === 'sela') {
    const prefix = (token.mod ?? []).map(mapModToKridhamardawaChar).join('');
    return `${prefix}.`;
  }
  if (token.tipe === 'perpanjangan') {
    return '.';
  }
  if (token.tipe === 'penanda') {
    return mapModToKridhamardawaChar(token.kode ?? '');
  }
  if (token.tipe === 'kendhang') {
    return getKendhangFontChar(token.kode ?? '');
  }
  if (token.tipe === 'kustom') {
    return token.kode ?? '*';
  }
  if (token.tipe === 'teks' || token.tipe === 'lirik') {
    return token.teks ?? '';
  }

  const deg = token.derajat ?? 1;
  const oct = token.oktaf ?? 0;
  const mainChar = noteToKridhamardawaChar(deg, oct, Boolean(token.oktafAlt7));

  let noteStr = mainChar;
  if (token.kempyungPasangan) {
    const pairChar = noteToKridhamardawaChar(
      token.kempyungPasangan.derajat,
      token.kempyungPasangan.oktaf,
      false
    );
    noteStr = `${mainChar}/${pairChar}`;
  }

  const rawMods = token.mod ?? [];
  const kolotomikCodes = new Set(['G', 'S0', 'S9', 'SG', 'N', 'P', '=', '-', 'SJ', 'KM', 'KD']);
  const kolPrefix = rawMods
    .filter((m) => kolotomikCodes.has(m))
    .map(mapModToKridhamardawaChar)
    .join('');
  const durVokalPrefix = rawMods
    .filter((m) => !kolotomikCodes.has(m))
    .map(mapModToKridhamardawaChar)
    .join('');
  const plesedanChar = getPlesedanFontChar(token.plesedan);
  return `${kolPrefix}${plesedanChar}${durVokalPrefix}${noteStr}`;
}

export function tokenToAngkaText(token: Token | null | undefined): string {
  if (!token) return '';
  if (token.tipe === 'sela') return '0';
  if (token.tipe === 'perpanjangan') return '-';
  if (token.tipe === 'penanda') {
    const kode = token.kode ?? '';
    if (kode === 'ULANG-BUKA') return '[';
    if (kode === 'ULANG-TUTUP') return ']';
    if (kode === 'MENUJU') return '⇒';
    if (kode === 'ALT') return '⇘';
    if (kode === 'F') return 'swk';
    return kode;
  }
  if (token.tipe === 'kendhang') {
    return token.kode ?? '•';
  }
  if (token.tipe === 'kustom') {
    return token.kode ?? '◆';
  }
  if (token.tipe === 'teks' || token.tipe === 'lirik') {
    return token.teks ?? '';
  }

  const formatNote = (deg: number, oct: number): string => {
    const base = String(deg);
    if (oct === 1) return `${base}\u0307`;
    if (oct >= 2) return `${base}\u0307\u0307`;
    if (oct === -1) return `${base}\u0323`;
    if (oct <= -2) return `${base}\u0323\u0323`;
    return base;
  };

  const main = formatNote(token.derajat ?? 1, token.oktaf ?? 0);
  const dotSuffix = token.titik === 2 ? '..' : token.titik === 1 ? '.' : '';
  const chromSuffix =
    token.kromatik === 'naik' ? '/' : token.kromatik === 'turun' ? '\\' : token.kromatik === 'pugar' ? 'n' : '';
  if (token.kempyungPasangan) {
    const pair = formatNote(token.kempyungPasangan.derajat, token.kempyungPasangan.oktaf);
    return `${main}${chromSuffix}${dotSuffix}/${pair}`;
  }
  return `${main}${chromSuffix}${dotSuffix}`;
}

function nearestSlendroDegree(pelogDeg: 4 | 7): 1 | 2 | 3 | 5 | 6 {
  const targetCent = DEFAULT_TUNING.pelog[pelogDeg];
  let bestDeg: 1 | 2 | 3 | 5 | 6 = pelogDeg === 4 ? 3 : 6;
  let bestDiff = Infinity;
  for (const sDeg of SLENDRO_DEGREES) {
    const diff = Math.abs(DEFAULT_TUNING.slendro[sDeg] - targetCent);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestDeg = sDeg;
    }
  }
  return bestDeg;
}

export function convertPelogToSlendro(
  score: Score,
  strategy: 'replace' | 'keep'
): Score {
  const cloned = JSON.parse(JSON.stringify(score)) as Score;
  cloned.laras = 'slendro';
  cloned.sistemNada = 'slendro';
  cloned.pathet = ['nem', 'sanga', 'manyura'].includes(cloned.pathet)
    ? cloned.pathet
    : 'nem';
  cloned.diperbarui = new Date().toISOString();

  for (const bag of cloned.bagian) {
    if (bag.laras === 'pelog') {
      bag.laras = 'slendro';
    }
    if (bag.sistemNada === 'pelog') {
      bag.sistemNada = 'slendro';
    }
    for (const ins of bag.instrumen) {
      for (const gtr of ins.gatra) {
        const cellLists = [gtr.sel, gtr.selKiri ?? []];
        for (const list of cellLists) {
          for (const cell of list) {
            for (const ly of [1, 2, 3, 4] as LayerNumber[]) {
              const tok = cell.lapisan?.[ly];
              if (!tok || tok.tipe !== 'nada') continue;

              if (tok.derajat === 4 || tok.derajat === 7) {
                if (strategy === 'replace') {
                  tok.derajat = nearestSlendroDegree(tok.derajat);
                  tok.oktafAlt7 = false;
                  tok.ditandaiMerah = false;
                } else {
                  tok.ditandaiMerah = true;
                }
              }

              if (
                tok.kempyungPasangan &&
                (tok.kempyungPasangan.derajat === 4 || tok.kempyungPasangan.derajat === 7)
              ) {
                if (strategy === 'replace') {
                  tok.kempyungPasangan.derajat = nearestSlendroDegree(
                    tok.kempyungPasangan.derajat
                  );
                } else {
                  tok.ditandaiMerah = true;
                }
              }
            }
          }
        }
      }
    }
  }

  return cloned;
}

export function stepNoteInLaras(
  derajat: 1 | 2 | 3 | 4 | 5 | 6 | 7,
  oktaf: -2 | -1 | 0 | 1 | 2,
  step: number,
  laras: Laras,
  minOct = -1,
  maxOct = 1
): { derajat: 1 | 2 | 3 | 4 | 5 | 6 | 7; oktaf: -2 | -1 | 0 | 1 | 2; rejected: boolean } {
  const scale = laras === 'slendro' ? SLENDRO_DEGREES : PELOG_DEGREES;
  let idx = scale.indexOf(derajat as never);
  if (idx < 0) {
    idx = derajat === 4 ? 2 : scale.length - 1;
  }

  let curOct = oktaf;
  let nextIdx = idx + step;

  while (nextIdx >= scale.length) {
    nextIdx -= scale.length;
    curOct += 1;
  }
  while (nextIdx < 0) {
    nextIdx += scale.length;
    curOct -= 1;
  }

  if (curOct < minOct || curOct > maxOct) {
    return { derajat, oktaf, rejected: true };
  }

  return {
    derajat: scale[nextIdx],
    oktaf: curOct as -2 | -1 | 0 | 1 | 2,
    rejected: false,
  };
}

export function transposeScoreByStep(
  score: Score,
  step: number
): { score: Score; rejectedCount: number } {
  const cloned = JSON.parse(JSON.stringify(score)) as Score;
  let rejectedCount = 0;

  for (const bag of cloned.bagian) {
    const sistem = bag.sistemNada ?? cloned.sistemNada ?? (cloned.laras === 'slendro' ? 'slendro' : 'pelog');
    const activeLaras: Laras =
      sistem === 'diatonis_umum' ||
      sistem === 'diatonis_minor' ||
      sistem === 'pentatonik_mayor' ||
      sistem === 'pentatonik_minor' ||
      sistem === 'kustom'
        ? 'pelog'
        : bag.laras ?? cloned.laras;
    const isAngka = cloned.notasi === 'angka';
    const minOct = isAngka ? -2 : -1;
    const maxOct = isAngka ? 2 : 1;

    for (const ins of bag.instrumen) {
      for (const gtr of ins.gatra) {
        const lists = [gtr.sel, gtr.selKiri ?? []];
        for (const list of lists) {
          for (const cell of list) {
            if (cell.simbolAkor) {
              cell.simbolAkor = transposeChordSymbol(cell.simbolAkor, step);
            }
            for (const ly of [1, 2, 3, 4] as LayerNumber[]) {
              const tok = cell.lapisan?.[ly];
              if (!tok) continue;
              if (tok.simbolAkor) {
                tok.simbolAkor = transposeChordSymbol(tok.simbolAkor, step);
              }
              if (tok.tipe !== 'nada' || !tok.derajat) continue;

              const res = stepNoteInLaras(
                tok.derajat,
                tok.oktaf ?? 0,
                step,
                activeLaras,
                minOct,
                maxOct
              );
              if (res.rejected) {
                rejectedCount += 1;
              } else {
                tok.derajat = res.derajat;
                tok.oktaf = res.oktaf;
                tok.oktafAlt7 = false;
              }
            }
          }
        }
      }
    }
  }

  cloned.diperbarui = new Date().toISOString();
  return { score: cloned, rejectedCount };
}

export function parseClipboardNotasi(
  rawText: string,
  laras: Laras
): { cells: Cell[]; unrecognizedTokens: string[] } {
  const cleaned = rawText
    .replace(/\|/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    return { cells: [], unrecognizedTokens: [] };
  }

  const parts = cleaned.split(' ');
  const cells: Cell[] = [];
  const unrecognizedTokens: string[] = [];
  const lowMap: Record<string, 1 | 2 | 3 | 4 | 5 | 6 | 7> = {
    q: 1,
    w: 2,
    e: 3,
    r: 4,
    t: 5,
    y: 6,
    u: 7,
  };
  const highMap: Record<string, 1 | 2 | 3 | 4 | 5 | 6 | 7> = {
    '!': 1,
    '@': 2,
    '#': 3,
    $: 4,
    '%': 5,
    '^': 6,
    '&': 7,
  };

  for (const part of parts) {
    const cell = createEmptyCell(cells.length % 4);
    cell.id = genId('sel');

    if (part === '.') {
      const prev = cells[cells.length - 1];
      if (prev?.lapisan[1]?.tipe === 'perpanjangan') {
        prev.lapisan[1].titik = 1;
        continue;
      }
      cell.lapisan[1] = { tipe: 'sela' };
      cells.push(cell);
      continue;
    }

    if (part === '0') {
      cell.lapisan[1] = { tipe: 'sela' };
      cells.push(cell);
      continue;
    }

    if (part === '-') {
      cell.lapisan[1] = { tipe: 'perpanjangan' };
      cells.push(cell);
      continue;
    }

    // Cek not angka dengan durasi, titik, aksidental, dan oktaf (mis. 0_, 1., 1.., 1/_, 7\, 4n, 1')
    const angkaRichMatch = part.match(/^([0-7])([/\\#bn]*)(_*)(\.{0,2})('*|,*)$/);
    if (
      angkaRichMatch &&
      (angkaRichMatch[2] || angkaRichMatch[3] || angkaRichMatch[4] || angkaRichMatch[1] === '0')
    ) {
      const digit = Number(angkaRichMatch[1]);
      const accRaw = angkaRichMatch[2];
      const unders = angkaRichMatch[3];
      const dots = Math.min(2, angkaRichMatch[4].length) as 0 | 1 | 2;
      const suffix = angkaRichMatch[5];
      let oct: -2 | -1 | 0 | 1 | 2 = 0;
      if (suffix.includes("'")) oct = Math.min(2, suffix.length) as 1 | 2;
      if (suffix.includes(',')) oct = Math.max(-2, -suffix.length) as -1 | -2;

      const mods: string[] = [];
      if (unders.length >= 3) mods.push('L');
      else if (unders.length === 2) mods.push('K');
      else if (unders.length === 1) mods.push('J');

      if (digit === 0) {
        cell.lapisan[1] = {
          tipe: 'sela',
          ...(mods.length ? { mod: mods } : {}),
          ...(dots ? { titik: dots } : {}),
        };
        cells.push(cell);
        continue;
      }

      const deg = digit as 1 | 2 | 3 | 4 | 5 | 6 | 7;
      let kromatik: Token['kromatik'];
      if (accRaw.includes('/') || accRaw.includes('#')) kromatik = 'naik';
      else if (accRaw.includes('\\') || accRaw.includes('b')) kromatik = 'turun';
      else if (accRaw.includes('n')) kromatik = 'pugar';

      cell.lapisan[1] = {
        tipe: 'nada',
        derajat: deg,
        oktaf: oct,
        ...(kromatik ? { kromatik } : {}),
        ...(mods.length ? { mod: mods } : {}),
        ...(dots ? { titik: dots } : {}),
      };
      cells.push(cell);
      continue;
    }

    // Cek kempyung sederhana mis. 2/5
    const kempyungMatch = part.match(/^([1-7qwertuy!@#$%^&])\/([1-7qwertuy!@#$%^&])$/);
    if (kempyungMatch) {
      const parseSingle = (ch: string): { deg: 1 | 2 | 3 | 4 | 5 | 6 | 7; oct: -1 | 0 | 1 } | null => {
        if (lowMap[ch]) return { deg: lowMap[ch], oct: -1 };
        if (highMap[ch]) return { deg: highMap[ch], oct: 1 };
        if (/^[1-7]$/.test(ch)) return { deg: Number(ch) as 1 | 2 | 3 | 4 | 5 | 6 | 7, oct: 0 };
        return null;
      };
      const a = parseSingle(kempyungMatch[1]);
      const b = parseSingle(kempyungMatch[2]);
      if (a && b) {
        const invalidSlendro =
          laras === 'slendro' && (a.deg === 4 || a.deg === 7 || b.deg === 4 || b.deg === 7);
        cell.lapisan[1] = {
          tipe: 'nada',
          derajat: a.deg,
          oktaf: a.oct,
          kempyungPasangan: { derajat: b.deg, oktaf: b.oct },
          ...(invalidSlendro ? { ditandaiMerah: true } : {}),
        };
        cells.push(cell);
        continue;
      }
    }

    // Prefix modifier opsional (mis. n6, 03, j5, p2) + nada
    const prefixMatch = part.match(/^([npgjkl=\-)(G]*)([1-7qwertuy!@#$%^&.])('*|,*)$/);
    if (prefixMatch) {
      const rawPrefix = prefixMatch[1];
      const core = prefixMatch[2];
      const octSuffix = prefixMatch[3];

      const mods: string[] = [];
      for (const ch of rawPrefix) {
        if (ch === 'n') mods.push('N');
        else if (ch === 'p') mods.push('P');
        else if (ch === 'g') mods.push('G');
        else if (ch === 'j') mods.push('J');
        else if (ch === 'k') mods.push('K');
        else if (ch === 'l') mods.push('L');
        else if (ch === '=') mods.push('=');
        else if (ch === '-') mods.push('-');
        else if (ch === ')') mods.push('S0');
        else if (ch === '(') mods.push('S9');
        else if (ch === 'G') mods.push('SG');
      }

      if (core === '.') {
        cell.lapisan[1] = { tipe: 'sela', ...(mods.length > 0 ? { mod: mods } : {}) };
        cells.push(cell);
        continue;
      }

      let deg: 1 | 2 | 3 | 4 | 5 | 6 | 7 = 1;
      let oct: -2 | -1 | 0 | 1 | 2 = 0;

      if (lowMap[core]) {
        deg = lowMap[core];
        oct = -1;
      } else if (highMap[core]) {
        deg = highMap[core];
        oct = 1;
      } else {
        deg = Number(core) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
      }

      if (octSuffix.includes("'")) {
        oct = Math.min(2, oct + octSuffix.length) as -2 | -1 | 0 | 1 | 2;
      } else if (octSuffix.includes(',')) {
        oct = Math.max(-2, oct - octSuffix.length) as -2 | -1 | 0 | 1 | 2;
      }

      const invalidSlendro = laras === 'slendro' && (deg === 4 || deg === 7);
      cell.lapisan[1] = {
        tipe: 'nada',
        derajat: deg,
        oktaf: oct,
        ...(mods.length > 0 ? { mod: mods } : {}),
        ...(invalidSlendro ? { ditandaiMerah: true } : {}),
      };
      cells.push(cell);
      continue;
    }

    unrecognizedTokens.push(part);
  }

  return { cells, unrecognizedTokens };
}
