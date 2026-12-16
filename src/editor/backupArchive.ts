import {
  CustomNotationPack,
  EditorPreferences,
  MotifItem,
  PerangkatProfile,
  Score,
  TuningMap,
} from '../model/types';
import { migrateScoreToCurrentVersion } from '../model/migration';
import { triggerBlobDownload } from '../export/downloadHelper';

export interface LarasEtamBackupArchive {
  format: 'laras-etam-studio-backup';
  versi: number;
  dieksportPada: string;
  scores: Score[];
  customPacks: CustomNotationPack[];
  perangkat: PerangkatProfile[];
  motifs: MotifItem[];
  tuning?: TuningMap;
  preferences?: EditorPreferences;
}

export function createBackupArchive(data: {
  scores: Score[];
  customPacks: CustomNotationPack[];
  perangkat: PerangkatProfile[];
  motifs: MotifItem[];
  tuning?: TuningMap;
  preferences?: EditorPreferences;
}): LarasEtamBackupArchive {
  return {
    format: 'laras-etam-studio-backup',
    versi: 1,
    dieksportPada: new Date().toISOString(),
    scores: data.scores,
    customPacks: data.customPacks,
    perangkat: data.perangkat,
    motifs: data.motifs,
    tuning: data.tuning,
    preferences: data.preferences,
  };
}

export function downloadBackupArchive(archive: LarasEtamBackupArchive): void {
  const json = JSON.stringify(archive, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const dateStr = new Date().toISOString().slice(0, 10);
  triggerBlobDownload(blob, `laras-etam-cadangan-lengkap-${dateStr}.laras-backup.json`);
}

export function parseBackupArchive(raw: string): LarasEtamBackupArchive {
  const parsed = JSON.parse(raw) as Partial<LarasEtamBackupArchive>;
  if (!parsed || parsed.format !== 'laras-etam-studio-backup') {
    throw new Error('Berkas cadangan tidak valid (format bukan cadangan Laras Etam Studio).');
  }
  return {
    format: 'laras-etam-studio-backup',
    versi: typeof parsed.versi === 'number' ? parsed.versi : 1,
    dieksportPada: parsed.dieksportPada ?? new Date().toISOString(),
    scores: Array.isArray(parsed.scores)
      ? parsed.scores.map((s) => migrateScoreToCurrentVersion(s))
      : [],
    customPacks: Array.isArray(parsed.customPacks) ? parsed.customPacks : [],
    perangkat: Array.isArray(parsed.perangkat) ? parsed.perangkat : [],
    motifs: Array.isArray(parsed.motifs) ? parsed.motifs : [],
    tuning: parsed.tuning,
    preferences: parsed.preferences,
  };
}
