import { migrateScoreToCurrentVersion } from '../model/migration';
import type { Score } from '../model/types';
import { idbGetKv, idbPutKv } from '../editor/localDb';
import { inferFontWeightFromFilename, type StoredFontRecord } from '../notasi/fontLoader';

export const DRIVE_FOLDER_NAME = 'Laras Etam';
const DRIVE_FILES_ENDPOINT = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_ENDPOINT = 'https://www.googleapis.com/upload/drive/v3/files';
const DRIVE_SETUP_KEY_PREFIX = 'laras_etam_drive_setup_v1:';

export type DriveSyncMode = 'auto' | 'manual';

export interface DriveUserSetup {
  uid: string;
  configuredAt: string;
  folderName: string;
  folderId?: string;
  folderUrl?: string;
  syncMode: DriveSyncMode;
  deferredOffline?: boolean;
}

export function loadDriveUserSetup(uid: string): DriveUserSetup | null {
  if (!uid || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${DRIVE_SETUP_KEY_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DriveUserSetup>;
    if (parsed && parsed.uid === uid && (parsed.syncMode === 'auto' || parsed.syncMode === 'manual')) {
      return {
        uid,
        configuredAt: parsed.configuredAt || new Date().toISOString(),
        folderName: parsed.folderName || DRIVE_FOLDER_NAME,
        folderId: parsed.folderId,
        folderUrl: parsed.folderUrl,
        syncMode: parsed.syncMode,
        deferredOffline: Boolean(parsed.deferredOffline),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function hydrateDriveUserSetup(uid: string): Promise<DriveUserSetup | null> {
  if (!uid) return null;
  const sync = loadDriveUserSetup(uid);
  if (sync) return sync;
  try {
    const fromIdb = await idbGetKv<DriveUserSetup>(`${DRIVE_SETUP_KEY_PREFIX}${uid}`);
    if (fromIdb && fromIdb.uid === uid) {
      try {
        window.localStorage.setItem(`${DRIVE_SETUP_KEY_PREFIX}${uid}`, JSON.stringify(fromIdb));
      } catch {
        // Abaikan jika localStorage penuh
      }
      return fromIdb;
    }
  } catch {
    // Abaikan error IndexedDB
  }
  return null;
}

export function saveDriveUserSetup(uid: string, setup: DriveUserSetup): void {
  if (!uid || typeof window === 'undefined') return;
  const normalized: DriveUserSetup = {
    ...setup,
    uid,
    folderName: setup.folderName || DRIVE_FOLDER_NAME,
  };
  try {
    window.localStorage.setItem(`${DRIVE_SETUP_KEY_PREFIX}${uid}`, JSON.stringify(normalized));
  } catch {
    // Abaikan jika localStorage penuh
  }
  void idbPutKv(`${DRIVE_SETUP_KEY_PREFIX}${uid}`, normalized);
}

export function clearDriveUserSetup(uid: string): void {
  if (!uid || typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${DRIVE_SETUP_KEY_PREFIX}${uid}`);
  } catch {
    // Abaikan
  }
  void idbPutKv(`${DRIVE_SETUP_KEY_PREFIX}${uid}`, null);
}

export interface DriveScoreFileMeta {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
  webContentLink?: string;
  scoreId?: string;
}

export class DriveApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'DriveApiError';
    this.status = status;
  }
}

let cachedFolderState: { tokenPrefix: string; folderId: string; folderName?: string; webViewLink?: string } | null = null;

export function clearDriveFolderCache(): void {
  cachedFolderState = null;
}

export function parseGoogleDriveFolderInput(
  raw: string
): { folderId: string; folderUrl: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Cocokkan pola URL Google Drive folder atau ?id=...
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  const directIdMatch = /^[a-zA-Z0-9_-]{10,}$/.test(trimmed) ? [trimmed, trimmed] : null;
  const folderId = folderMatch?.[1] ?? idParamMatch?.[1] ?? directIdMatch?.[1] ?? null;

  if (!folderId) return null;
  return {
    folderId,
    folderUrl: `https://drive.google.com/drive/folders/${folderId}`,
  };
}

export async function verifyDriveFolderAccess(
  token: string,
  folderId: string
): Promise<{ folderId: string; folderName: string; webViewLink: string }> {
  const res = await fetch(
    `${DRIVE_FILES_ENDPOINT}/${encodeURIComponent(folderId)}?fields=id,name,mimeType,webViewLink,trashed&supportsAllDrives=true`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) {
    if (res.status === 404 || res.status === 403) {
      throw new DriveApiError(
        'Folder dari tautan tersebut tidak dapat diakses oleh izin aplikasi. Untuk folder baru, kosongkan kolom tautan agar Laras Etam membuat folder otomatis di Google Drive Anda.',
        res.status
      );
    }
    throw await parseDriveError(
      res,
      'Folder dari tautan Google Drive tersebut belum tersambung. Periksa kembali tautan folder Google Drive Anda atau gunakan folder bawaan.'
    );
  }
  const data = (await res.json()) as {
    id: string;
    name?: string;
    mimeType?: string;
    webViewLink?: string;
    trashed?: boolean;
  };
  if (data.trashed) {
    throw new DriveApiError(
      'Folder pada tautan Google Drive tersebut sedang berada di Sampah (Trash). Pulihkan folder atau tempelkan tautan folder lainnya.',
      400
    );
  }
  if (data.mimeType !== 'application/vnd.google-apps.folder') {
    throw new DriveApiError(
      'Tautan yang dimasukkan bukan folder Google Drive. Buka folder tujuan di Google Drive lalu salin tautannya dari bilah alamat.',
      400
    );
  }
  return {
    folderId: data.id,
    folderName: data.name || DRIVE_FOLDER_NAME,
    webViewLink: data.webViewLink || `https://drive.google.com/drive/folders/${data.id}`,
  };
}

function buildScoreFileName(score: Score): string {
  const safeBase = (score.judul || 'partitur-tanpa-judul')
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  const shortId = score.id.slice(0, 8);
  return `${safeBase || 'Partitur'} [${shortId}].laras.json`;
}

async function parseDriveError(res: Response, fallback: string): Promise<DriveApiError> {
  let msg = fallback;
  try {
    const data = await res.json();
    const apiMsg = typeof data?.error?.message === 'string' ? data.error.message : '';
    if (apiMsg) {
      if (res.status === 403 && /insufficient/i.test(apiMsg)) {
        msg =
          'Izin akses folder Google Drive belum diberikan saat masuk Google. Klik "Hubungkan Ulang Drive" dan pastikan izin Google Drive dicentang.';
      } else if (res.status === 403 && /has not been used|disabled/i.test(apiMsg)) {
        msg =
          'Google Drive API belum aktif pada proyek Google Cloud aplikasi ini. Aktifkan Google Drive API lalu coba lagi.';
      } else {
        msg = `${fallback} (${apiMsg})`;
      }
    }
  } catch {
    // ignore JSON error parse failure
  }
  return new DriveApiError(msg, res.status);
}

export async function ensureLarasEtamFolder(
  token: string,
  preferredFolderId?: string,
): Promise<{ folderId: string; folderName?: string; webViewLink?: string }> {
  const prefix = token.slice(0, 24);
  if (
    cachedFolderState &&
    cachedFolderState.tokenPrefix === prefix &&
    (!preferredFolderId || cachedFolderState.folderId === preferredFolderId)
  ) {
    return {
      folderId: cachedFolderState.folderId,
      folderName: cachedFolderState.folderName,
      webViewLink: cachedFolderState.webViewLink,
    };
  }

  if (preferredFolderId) {
    try {
      const verified = await verifyDriveFolderAccess(token, preferredFolderId);
      cachedFolderState = {
        tokenPrefix: prefix,
        folderId: verified.folderId,
        folderName: verified.folderName,
        webViewLink: verified.webViewLink,
      };
      return {
        folderId: verified.folderId,
        folderName: verified.folderName,
        webViewLink: verified.webViewLink,
      };
    } catch {
      // Lanjut cari/buat folder bawaan Laras Etam bila folder kustom belum dapat diakses
    }
  }

  const q = encodeURIComponent(
    `name = '${DRIVE_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
  );
  const findRes = await fetch(
    `${DRIVE_FILES_ENDPOINT}?q=${q}&fields=files(id,name,webViewLink)&spaces=drive`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  if (!findRes.ok) {
    throw await parseDriveError(
      findRes,
      'Google Drive belum terhubung di sesi ini. Klik "Hubungkan Ulang Drive" untuk menyinkronkan folder "Laras Etam".'
    );
  }
  const findData = (await findRes.json()) as {
    files?: Array<{ id: string; name?: string; webViewLink?: string }>;
  };
  if (findData.files && findData.files.length > 0) {
    const existing = findData.files[0];
    cachedFolderState = {
      tokenPrefix: prefix,
      folderId: existing.id,
      folderName: existing.name || DRIVE_FOLDER_NAME,
      webViewLink: existing.webViewLink || `https://drive.google.com/drive/folders/${existing.id}`,
    };
    return {
      folderId: cachedFolderState.folderId,
      folderName: cachedFolderState.folderName,
      webViewLink: cachedFolderState.webViewLink,
    };
  }

  const createRes = await fetch(`${DRIVE_FILES_ENDPOINT}?fields=id,name,webViewLink`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: DRIVE_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  if (!createRes.ok) {
    throw await parseDriveError(
      createRes,
      'Belum dapat membuat folder "Laras Etam" di Google Drive. Silakan klik "Hubungkan Ulang Drive" dan pastikan izin Drive dicentang.'
    );
  }
  const created = (await createRes.json()) as { id: string; name?: string; webViewLink?: string };
  cachedFolderState = {
    tokenPrefix: prefix,
    folderId: created.id,
    folderName: created.name || DRIVE_FOLDER_NAME,
    webViewLink: created.webViewLink || `https://drive.google.com/drive/folders/${created.id}`,
  };
  return {
    folderId: cachedFolderState.folderId,
    folderName: cachedFolderState.folderName,
    webViewLink: cachedFolderState.webViewLink,
  };
}

export async function listDriveScores(token: string, folderId: string): Promise<DriveScoreFileMeta[]> {
  const q = encodeURIComponent(
    `'${folderId}' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'`,
  );
  const res = await fetch(
    `${DRIVE_FILES_ENDPOINT}?q=${q}&fields=files(id,name,modifiedTime,webViewLink,appProperties)&pageSize=100&orderBy=modifiedTime desc`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  if (!res.ok) {
    throw await parseDriveError(res, 'Gagal membaca daftar file dari Google Drive');
  }
  const data = (await res.json()) as {
    files?: Array<{
      id: string;
      name: string;
      modifiedTime?: string;
      webViewLink?: string;
      appProperties?: Record<string, string>;
    }>;
  };
  return (data.files ?? [])
    .filter(
      (f) =>
        f.appProperties?.app !== 'laras-etam-font' &&
        !/\.(ttf|otf)$/i.test(f.name) &&
        (f.name.endsWith('.laras.json') || f.appProperties?.app === 'laras-etam')
    )
    .map((f) => ({
      id: f.id,
      name: f.name,
      modifiedTime: f.modifiedTime,
      webViewLink: f.webViewLink,
      scoreId: f.appProperties?.larasEtamId,
    }));
}

export interface DriveFontFileMeta {
  id: string;
  name: string;
  weight: '400' | '700';
  modifiedTime?: string;
}

export async function listDriveFontFiles(
  token: string,
  folderId: string
): Promise<DriveFontFileMeta[]> {
  const q = encodeURIComponent(
    `'${folderId}' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'`
  );
  const res = await fetch(
    `${DRIVE_FILES_ENDPOINT}?q=${q}&fields=files(id,name,modifiedTime,appProperties)&pageSize=100`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) {
    throw await parseDriveError(res, 'Gagal membaca daftar berkas font dari Google Drive');
  }
  const data = (await res.json()) as {
    files?: Array<{
      id: string;
      name: string;
      modifiedTime?: string;
      appProperties?: Record<string, string>;
    }>;
  };
  return (data.files ?? [])
    .filter(
      (f) =>
        f.appProperties?.app === 'laras-etam-font' ||
        (/\.(ttf|otf)$/i.test(f.name) && !f.name.startsWith('._'))
    )
    .map((f) => {
      const propWeight = f.appProperties?.larasEtamFontWeight;
      const weight: '400' | '700' =
        propWeight === '700' || propWeight === '400'
          ? propWeight
          : inferFontWeightFromFilename(f.name);
      return {
        id: f.id,
        name: f.name,
        weight,
        modifiedTime: f.modifiedTime,
      };
    });
}

export async function downloadDriveFontBuffer(token: string, fileId: string): Promise<ArrayBuffer> {
  const res = await fetch(`${DRIVE_FILES_ENDPOINT}/${encodeURIComponent(fileId)}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw await parseDriveError(res, 'Gagal mengunduh berkas font dari Google Drive');
  }
  return res.arrayBuffer();
}

export async function uploadDriveFontFile(
  token: string,
  folderId: string,
  font: StoredFontRecord
): Promise<DriveFontFileMeta> {
  const boundary = `laras_etam_font_boundary_${Date.now()}`;
  const metadata = {
    name: font.name,
    parents: [folderId],
    mimeType: font.name.toLowerCase().endsWith('.otf') ? 'font/otf' : 'font/ttf',
    appProperties: {
      app: 'laras-etam-font',
      larasEtamFontWeight: font.weight,
      larasEtamFontName: font.name,
    },
  };
  const bodyBlob = new Blob(
    [
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`,
      JSON.stringify(metadata),
      `\r\n--${boundary}\r\nContent-Type: application/octet-stream\r\n\r\n`,
      font.buffer.slice(0),
      `\r\n--${boundary}--`,
    ],
    { type: `multipart/related; boundary=${boundary}` }
  );

  const res = await fetch(
    `${DRIVE_UPLOAD_ENDPOINT}?uploadType=multipart&fields=id,name,modifiedTime,appProperties`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: bodyBlob,
    }
  );
  if (!res.ok) {
    throw await parseDriveError(res, 'Gagal mengunggah berkas font ke Google Drive');
  }
  const created = (await res.json()) as {
    id: string;
    name: string;
    modifiedTime?: string;
    appProperties?: Record<string, string>;
  };
  return {
    id: created.id,
    name: created.name,
    weight:
      created.appProperties?.larasEtamFontWeight === '700'
        ? '700'
        : inferFontWeightFromFilename(created.name),
    modifiedTime: created.modifiedTime,
  };
}

export async function downloadDriveScore(token: string, fileId: string): Promise<Score> {
  const res = await fetch(`${DRIVE_FILES_ENDPOINT}/${encodeURIComponent(fileId)}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw await parseDriveError(res, 'Gagal mengunduh partitur dari Google Drive');
  }
  const raw = (await res.json()) as Score;
  return migrateScoreToCurrentVersion(raw);
}

function buildMultipartBody(metadata: Record<string, unknown>, payloadJson: string, boundary: string): string {
  return [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    payloadJson,
    `--${boundary}--`,
  ].join('\r\n');
}

export async function createDriveScoreFile(
  token: string,
  folderId: string,
  score: Score,
): Promise<DriveScoreFileMeta> {
  const boundary = `laras_etam_boundary_${Date.now()}`;
  const metadata = {
    name: buildScoreFileName(score),
    parents: [folderId],
    mimeType: 'application/json',
    appProperties: {
      app: 'laras-etam',
      larasEtamId: score.id,
    },
  };
  const body = buildMultipartBody(metadata, JSON.stringify(score, null, 2), boundary);

  const res = await fetch(
    `${DRIVE_UPLOAD_ENDPOINT}?uploadType=multipart&fields=id,name,modifiedTime,webViewLink,appProperties`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    },
  );
  if (!res.ok) {
    throw await parseDriveError(res, 'Gagal mengunggah partitur baru ke Google Drive');
  }
  const created = (await res.json()) as {
    id: string;
    name: string;
    modifiedTime?: string;
    webViewLink?: string;
    appProperties?: Record<string, string>;
  };
  return {
    id: created.id,
    name: created.name,
    modifiedTime: created.modifiedTime,
    webViewLink: created.webViewLink,
    scoreId: created.appProperties?.larasEtamId || score.id,
  };
}

/**
 * Memperbarui file yang sudah ada di Google Drive.
 * Hanya dipanggil setelah pengguna menyetujui konfirmasi eksplisit di modal.
 */
export async function updateDriveScoreFile(
  token: string,
  fileId: string,
  score: Score,
): Promise<DriveScoreFileMeta> {
  const boundary = `laras_etam_patch_${Date.now()}`;
  const metadata = {
    name: buildScoreFileName(score),
    mimeType: 'application/json',
    appProperties: {
      app: 'laras-etam',
      larasEtamId: score.id,
    },
  };
  const body = buildMultipartBody(metadata, JSON.stringify(score, null, 2), boundary);

  const res = await fetch(
    `${DRIVE_UPLOAD_ENDPOINT}/${encodeURIComponent(fileId)}?uploadType=multipart&fields=id,name,modifiedTime,webViewLink,appProperties`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    },
  );
  if (!res.ok) {
    throw await parseDriveError(res, 'Gagal memperbarui file partitur di Google Drive');
  }
  const updated = (await res.json()) as {
    id: string;
    name: string;
    modifiedTime?: string;
    webViewLink?: string;
    appProperties?: Record<string, string>;
  };
  return {
    id: updated.id,
    name: updated.name,
    modifiedTime: updated.modifiedTime,
    webViewLink: updated.webViewLink,
    scoreId: updated.appProperties?.larasEtamId || score.id,
  };
}

/**
 * Menghapus file dari Google Drive.
 * Hanya dipanggil setelah pengguna menyetujui konfirmasi eksplisit di modal.
 */
export async function deleteDriveScoreFile(token: string, fileId: string): Promise<void> {
  const res = await fetch(`${DRIVE_FILES_ENDPOINT}/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok && res.status !== 404) {
    throw await parseDriveError(res, 'Gagal menghapus file partitur dari Google Drive');
  }
}
