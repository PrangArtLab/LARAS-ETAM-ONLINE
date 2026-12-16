import { Score } from '../model/types';
import { migrateScoreToCurrentVersion } from '../model/migration';
import {
  isNeutralNotAngkaJson,
  neutralAngkaJsonToScore,
  scoreToNeutralAngkaJson,
} from '../notasi/teoriAngka';
import { triggerBlobDownload } from './downloadHelper';

export function downloadScoreJson(score: Score): void {
  const json = JSON.stringify(score, null, 2);
  const slug =
    (score.judul || 'partitur').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'partitur';
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  triggerBlobDownload(blob, `${slug}.laras.json`);
}

export function downloadNeutralAngkaJson(score: Score): void {
  const neutral = scoreToNeutralAngkaJson(score);
  const json = JSON.stringify(neutral, null, 2);
  const slug =
    (score.judul || 'lagu-not-angka').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'lagu-not-angka';
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  triggerBlobDownload(blob, `${slug}.notangka.json`);
}

export function importScoreFromJsonString(
  rawText: string
): { ok: true; score: Score } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Struktur berkas JSON tidak berupa objek partitur.' };
    }
    if (isNeutralNotAngkaJson(parsed)) {
      const converted = neutralAngkaJsonToScore(parsed);
      return { ok: true, score: converted };
    }
    if (!Array.isArray(parsed.bagian) && typeof parsed.judul !== 'string') {
      return { ok: false, error: 'Berkas JSON tidak mengenali format partitur Laras Etam atau Not Angka.' };
    }
    const migrated = migrateScoreToCurrentVersion(parsed);
    return { ok: true, score: migrated };
  } catch {
    return { ok: false, error: 'Berkas JSON rusak atau gagal diparsing.' };
  }
}
