import { Gatra, LayerNumber, Score, TimeSignatureSpec, Token, ValidationIssue } from './types';
import { genId, getEffectiveSistemNada } from './migration';
import { getCellCountForTimeSignature } from './timeSignature';
import {
  resolveEffectiveSectionTimeSignature,
  resolveSectionNotation,
} from './notationContext';
import { isVocalInstrument } from '../notasi/midiInstruments';
import {
  calculateTokenBeats,
  getAllowedDegreesForSistem,
  isPentatonikSistem,
  normalizeNadaDasarName,
} from '../notasi/teoriAngka';

const KOLOTOMIK_MODS = new Set(['N', 'P', '=', '-', 'G', 'S0', 'S9', 'SG', 'SJ']);

export function getTokenBeatWeight(token: Token | null | undefined): number {
  return calculateTokenBeats(token);
}

export function countGatraBeats(
  gatra: Gatra,
  layer: LayerNumber = 1,
  timeSpec?: TimeSignatureSpec
): number {
  const expected = timeSpec ? getCellCountForTimeSignature(timeSpec) : gatra.sel.length || 4;
  if (gatra.istirahatPenuh) return expected;
  let total = 0;
  let filled = 0;
  for (const cell of gatra.sel) {
    const tok = cell.lapisan?.[layer];
    if (tok) {
      filled += 1;
      total += getTokenBeatWeight(tok);
    }
  }
  if (filled === 0) return expected; // Gatra kosong tidak memicu peringatan prematur
  return Math.round(total * 1000) / 1000;
}

export function findDisallowedSlendroNotes(score: Score): Array<{ derajat: 4 | 7 }> {
  const found = new Set<4 | 7>();
  for (const bag of score.bagian) {
    for (const ins of bag.instrumen) {
      for (const gtr of ins.gatra) {
        const lists = [gtr.sel, gtr.selKiri ?? []];
        for (const list of lists) {
          for (const cell of list) {
            for (const layerKey of [1, 2, 3, 4] as LayerNumber[]) {
              const tok = cell.lapisan?.[layerKey];
              if (!tok || tok.tipe !== 'nada') continue;
              if (tok.derajat === 4 || tok.derajat === 7) {
                found.add(tok.derajat);
              }
              if (
                tok.kempyungPasangan &&
                (tok.kempyungPasangan.derajat === 4 || tok.kempyungPasangan.derajat === 7)
              ) {
                found.add(tok.kempyungPasangan.derajat);
              }
            }
          }
        }
      }
    }
  }
  return Array.from(found).map((derajat) => ({ derajat }));
}

export function relocateKolotomikFromSela(
  gatraList: Gatra[]
): { gatra: Gatra[]; relocatedCount: number } {
  const cloned = JSON.parse(JSON.stringify(gatraList)) as Gatra[];
  let relocatedCount = 0;

  const linearCells: Array<{ gIdx: number; sIdx: number }> = [];
  cloned.forEach((g, gi) => {
    g.sel.forEach((_s, si) => linearCells.push({ gIdx: gi, sIdx: si }));
  });

  for (let i = 0; i < linearCells.length; i += 1) {
    const { gIdx, sIdx } = linearCells[i];
    const cell = cloned[gIdx].sel[sIdx];
    const tok = cell.lapisan?.[1];
    if (!tok || tok.tipe !== 'sela' || !tok.mod || tok.mod.length === 0) continue;

    const kolMods = tok.mod.filter((m) => KOLOTOMIK_MODS.has(m));
    if (kolMods.length === 0) continue;

    let targetIdx = -1;
    for (let j = i + 1; j < linearCells.length; j += 1) {
      const cand = cloned[linearCells[j].gIdx].sel[linearCells[j].sIdx].lapisan?.[1];
      if (cand && cand.tipe === 'nada') {
        targetIdx = j;
        break;
      }
    }
    if (targetIdx >= 0) {
      const targetCell = cloned[linearCells[targetIdx].gIdx].sel[linearCells[targetIdx].sIdx];
      const targetTok = targetCell.lapisan[1]!;
      const existingMods = new Set(targetTok.mod ?? []);
      kolMods.forEach((m) => existingMods.add(m));
      targetTok.mod = Array.from(existingMods);
      if (tok.plesedan && !targetTok.plesedan) {
        targetTok.plesedan = tok.plesedan;
      }
      tok.mod = tok.mod.filter((m) => !KOLOTOMIK_MODS.has(m));
      tok.plesedan = '';
      relocatedCount += kolMods.length;
    }
  }

  return { gatra: cloned, relocatedCount };
}

export function validateScore(score: Score): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const rootName = normalizeNadaDasarName(score.nadaDasar || 'C');

  // Header wajib berbeda untuk Kepatihan Murni, Notasi Angka, dan Blend
  if (score.notasi === 'kepatihan') {
    if (!score.laras || (!score.tempo && !score.tempoIstilah)) {
      issues.push({
        id: genId('val'),
        tingkat: 'peringatan',
        kode: 'HEADER_TIDAK_LENGKAP',
        pesan: 'Laras (Pélog/Sléndro) dan tempo/irama awal wajib diisi di awal partitur Kepatihan.',
        lokasi: { bagianIdx: 0, instrumenIdx: 0, gatraIdx: 0, selIdx: 0, barisTangan: 'kanan' },
      });
    }
  } else if (score.notasi === 'angka') {
    if (!score.nadaDasar?.trim() || !score.birama?.trim() || !score.tempo) {
      issues.push({
        id: genId('val'),
        tingkat: 'peringatan',
        kode: 'HEADER_TIDAK_LENGKAP',
        pesan: 'Nada dasar (1 = X), tanda birama, dan tempo wajib diisi di awal partitur.',
        lokasi: { bagianIdx: 0, instrumenIdx: 0, gatraIdx: 0, selIdx: 0, barisTangan: 'kanan' },
      });
    }
  } else {
    if ((!score.laras && !score.nadaDasar?.trim()) || !score.tempo) {
      issues.push({
        id: genId('val'),
        tingkat: 'peringatan',
        kode: 'HEADER_TIDAK_LENGKAP',
        pesan: 'Identitas nada awal dan tempo partitur campuran wajib diisi.',
        lokasi: { bagianIdx: 0, instrumenIdx: 0, gatraIdx: 0, selIdx: 0, barisTangan: 'kanan' },
      });
    }
  }

  score.bagian.forEach((bag, bi) => {
    const secNotasi = resolveSectionNotation(score, bag);
    const isKepSec = secNotasi === 'kepatihan';
    const isAngkaSec = secNotasi === 'angka';
    const unitLabel = isAngkaSec ? 'Birama' : 'Gatra';
    const lyricWord = isAngkaSec ? 'lirik' : 'cakepan';

    const activeSistem = getEffectiveSistemNada(score, bi);
    const isSlendroStrict = !isAngkaSec && activeSistem === 'slendro';
    const isPentatonikStrict = !isKepSec && isPentatonikSistem(activeSistem);
    const allowedPentatonik = getAllowedDegreesForSistem(activeSistem);

    if (!bag.label.trim()) {
      issues.push({
        id: genId('val'),
        tingkat: 'peringatan',
        kode: 'LABEL_KOSONG',
        pesan: `Bagian #${bi + 1} belum memiliki label bagian (${isAngkaSec ? 'mis. Bait, Reff, Intro' : 'mis. Buka, Umpak, Ngelik'}).`,
        lokasi: { bagianIdx: bi, instrumenIdx: 0, gatraIdx: 0, selIdx: 0, barisTangan: 'kanan' },
      });
    }

    bag.instrumen.forEach((ins, ii) => {
      let openRepeatCount = 0;

      ins.gatra.forEach((gtr, gi) => {
        const effTimeSig = resolveEffectiveSectionTimeSignature(score, bag, gtr);
        const expectedBeats = getCellCountForTimeSignature(effTimeSig);
        const beats = countGatraBeats(gtr, 1, effTimeSig);
        const hasAnyToken = gtr.sel.some((s) => Boolean(s.lapisan?.[1]));

        // 1. Cek kelengkapan ketukan/sabetan
        if (
          effTimeSig.mode !== 'bebas' &&
          hasAnyToken &&
          Math.abs(beats - expectedBeats) > 0.01
        ) {
          const msg = isKepSec
            ? `${ins.label} Gatra ${gtr.nomor} berisi ${beats} sabetan, seharusnya ${expectedBeats} sabetan.`
            : `${ins.label} Birama ${gtr.nomor} berisi ${beats} ketuk, seharusnya ${expectedBeats} ketuk (${effTimeSig.pembilang}/${effTimeSig.penyebut}).`;
          issues.push({
            id: genId('val'),
            tingkat: 'peringatan',
            kode: 'KETUKAN_TIDAK_SESUAI',
            pesan: msg,
            lokasi: { bagianIdx: bi, instrumenIdx: ii, gatraIdx: gi, selIdx: 0, barisTangan: 'kanan' },
          });
        }

        if (!isKepSec) {
          if (gtr.garisBirama === 'ulang_buka') {
            openRepeatCount += 1;
          } else if (gtr.garisBirama === 'ulang_tutup') {
            if (openRepeatCount <= 0) {
              issues.push({
                id: genId('val'),
                tingkat: 'peringatan',
                kode: 'ULANG_TIDAK_BERPASANGAN',
                pesan: `${ins.label} ${unitLabel} ${gtr.nomor}: Garis ulang tutup (:|) tanpa tanda buka (|:).`,
                lokasi: { bagianIdx: bi, instrumenIdx: ii, gatraIdx: gi, selIdx: 0, barisTangan: 'kanan' },
              });
            } else {
              openRepeatCount -= 1;
            }
          }
        }

        let barNoteCount = 0;
        let barLyricCount = 0;
        let hasMelisma = false;

        gtr.sel.forEach((cell, si) => {
          const tok = cell.lapisan?.[1];
          const lirikVal = cell.lirik?.trim() ?? '';
          if (lirikVal === '_') hasMelisma = true;
          else if (lirikVal) barLyricCount += 1;

          if (!tok) return;

          if (tok.tipe === 'nada') {
            barNoteCount += 1;
          }

          // Aturan 4.9: Titik berdiri sendiri
          if (tok.isStandaloneDot) {
            issues.push({
              id: genId('val'),
              tingkat: 'galat',
              kode: 'TITIK_TANPA_NADA',
              pesan: `${ins.label} ${unitLabel} ${gtr.nomor} ${isAngkaSec ? 'ketukan' : 'sabetan'} ${si + 1}: Titik pemanjang tidak boleh berdiri di antara dua angka tanpa menempel pada nada sebelumnya.`,
              lokasi: { bagianIdx: bi, instrumenIdx: ii, gatraIdx: gi, selIdx: si, barisTangan: 'kanan' },
            });
          }

          // 2. Cek laras Sléndro (Kepatihan/Ganda) & Tangga Nada Pentatonik (Not Angka)
          if (isSlendroStrict && tok.tipe === 'nada') {
            if (tok.derajat === 4 || tok.derajat === 7) {
              issues.push({
                id: genId('val'),
                tingkat: 'galat',
                kode: 'NADA_LUAR_LARAS',
                pesan: `${ins.label} Gatra ${gtr.nomor} sabetan ${si + 1}: Nada ${tok.derajat} tidak ada di laras sléndro.`,
                lokasi: { bagianIdx: bi, instrumenIdx: ii, gatraIdx: gi, selIdx: si, barisTangan: 'kanan' },
              });
            }
            if (
              tok.kempyungPasangan &&
              (tok.kempyungPasangan.derajat === 4 || tok.kempyungPasangan.derajat === 7)
            ) {
              issues.push({
                id: genId('val'),
                tingkat: 'galat',
                kode: 'NADA_LUAR_LARAS',
                pesan: `${ins.label} Gatra ${gtr.nomor}: Kempyung mengandung nada ${tok.kempyungPasangan.derajat} di luar laras sléndro.`,
                lokasi: { bagianIdx: bi, instrumenIdx: ii, gatraIdx: gi, selIdx: si, barisTangan: 'kanan' },
              });
            }
          } else if (isPentatonikStrict && tok.tipe === 'nada' && tok.derajat) {
            if (!allowedPentatonik.includes(tok.derajat)) {
              issues.push({
                id: genId('val'),
                tingkat: 'galat',
                kode: 'NADA_BUKAN_PENTATONIK',
                pesan: `${ins.label} Birama ${gtr.nomor} ketukan ${si + 1}: Nada ${tok.derajat} bukan nada pentatonik ${rootName}.`,
                lokasi: { bagianIdx: bi, instrumenIdx: ii, gatraIdx: gi, selIdx: si, barisTangan: 'kanan' },
              });
            }
          }

          // 3. Cek kolotomik pada sela (khusus bagian Kepatihan/Ganda)
          if (
            !isAngkaSec &&
            tok.tipe === 'sela' &&
            tok.mod &&
            tok.mod.some((m) => KOLOTOMIK_MODS.has(m))
          ) {
            issues.push({
              id: genId('val'),
              tingkat: 'peringatan',
              kode: 'KOLOTOMIK_PADA_SELA',
              pesan: `${ins.label} Gatra ${gtr.nomor} sabetan ${si + 1}: Simbol kolotomik menempel pada sela (•).`,
              lokasi: { bagianIdx: bi, instrumenIdx: ii, gatraIdx: gi, selIdx: si, barisTangan: 'kanan' },
            });
          }

          // 4. Cek pengulangan [ dan ]
          if (tok.mod?.includes('ULANG-BUKA') || tok.kode === 'ULANG-BUKA') {
            openRepeatCount += 1;
          }
          if (tok.mod?.includes('ULANG-TUTUP') || tok.kode === 'ULANG-TUTUP') {
            if (openRepeatCount <= 0) {
              issues.push({
                id: genId('val'),
                tingkat: 'peringatan',
                kode: 'ULANG_TIDAK_BERPASANGAN',
                pesan: `${ins.label} ${unitLabel} ${gtr.nomor}: Tanda pengulangan tutup (]) tanpa tanda buka ([).`,
                lokasi: { bagianIdx: bi, instrumenIdx: ii, gatraIdx: gi, selIdx: si, barisTangan: 'kanan' },
              });
            } else {
              openRepeatCount -= 1;
            }
          }

          // 5. Aturan 4.6: Lirik / cakepan tidak boleh berada di bawah tanda diam / sela
          if (lirikVal && tok.tipe === 'sela') {
            issues.push({
              id: genId('val'),
              tingkat: 'galat',
              kode: 'LIRIK_PADA_TANDA_DIAM',
              pesan: `${ins.label} ${unitLabel} ${gtr.nomor} ${isAngkaSec ? 'ketukan' : 'sabetan'} ${si + 1}: Tanda ${isAngkaSec ? 'diam (0)' : 'sela (•)'} tidak boleh diberi ${lyricWord} "${lirikVal}".`,
              lokasi: { bagianIdx: bi, instrumenIdx: ii, gatraIdx: gi, selIdx: si, barisTangan: 'kanan' },
            });
          } else if (isVocalInstrument(ins.jenis) && lirikVal && tok.tipe === 'perpanjangan') {
            issues.push({
              id: genId('val'),
              tingkat: 'peringatan',
              kode: 'LIRIK_TIDAK_SELARAS',
              pesan: `${ins.label} ${unitLabel} ${gtr.nomor} ${isAngkaSec ? 'ketukan' : 'sabetan'} ${si + 1}: Gunakan melisma (_) di bawah tanda perpanjangan (-).`,
              lokasi: { bagianIdx: bi, instrumenIdx: ii, gatraIdx: gi, selIdx: si, barisTangan: 'kanan' },
            });
          }
        });

        // Aturan 4.7: Jumlah suku kata harus sama dengan jumlah nada (kecuali ada melisma)
        if (barLyricCount > 0 && !hasMelisma && barLyricCount !== barNoteCount) {
          issues.push({
            id: genId('val'),
            tingkat: 'peringatan',
            kode: 'JUMLAH_SUKU_KATA',
            pesan: `${ins.label} ${unitLabel} ${gtr.nomor}: Jumlah suku kata (${barLyricCount}) belum sama dengan jumlah nada (${barNoteCount}).`,
            lokasi: { bagianIdx: bi, instrumenIdx: ii, gatraIdx: gi, selIdx: 0, barisTangan: 'kanan' },
          });
        }
      });

      if (openRepeatCount > 0) {
        issues.push({
          id: genId('val'),
          tingkat: 'peringatan',
          kode: 'ULANG_TIDAK_BERPASANGAN',
          pesan: `${ins.label}: Ada tanda pengulangan buka yang belum ditutup.`,
          lokasi: { bagianIdx: bi, instrumenIdx: ii, gatraIdx: 0, selIdx: 0, barisTangan: 'kanan' },
        });
      }
    });
  });

  return issues;
}
