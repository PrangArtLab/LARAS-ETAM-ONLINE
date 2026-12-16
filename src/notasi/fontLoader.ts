export interface StoredFontRecord {
  id: string;
  name: string;
  weight: '400' | '700';
  sizeBytes: number;
  uploadedAt: string;
  buffer: ArrayBuffer;
}

const DB_NAME = 'laras_etam_fonts_db';
const DB_VERSION = 1;
const STORE_NAME = 'fonts';

function openFontsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia pada lingkungan ini.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Gagal membuka IndexedDB font.'));
  });
}

export function validateFontArrayBuffer(
  fileName: string,
  buffer: ArrayBuffer
): { ok: true } | { ok: false; error: string } {
  const base = fileName.split('/').pop() ?? fileName;
  if (base.startsWith('._')) {
    return {
      ok: false,
      error: 'Berkas metadata macOS (._*) bukan berkas font asli. Pilih file .otf atau .ttf asli.',
    };
  }
  if (buffer.byteLength < 1024) {
    return { ok: false, error: 'Ukuran berkas font terlalu kecil atau rusak.' };
  }
  const bytes = new Uint8Array(buffer.slice(0, 4));
  const tag = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  const isValidFont =
    (bytes[0] === 0x00 && bytes[1] === 0x01 && bytes[2] === 0x00 && bytes[3] === 0x00) ||
    tag === 'true' ||
    tag === 'OTTO' ||
    tag === 'wOFF' ||
    tag === 'wOF2';

  if (!isValidFont) {
    return {
      ok: false,
      error: 'Format header OTF/TTF tidak dikenali. Pastikan Anda mengunggah Kridhamardawa .otf atau .ttf resmi.',
    };
  }
  return { ok: true };
}

export function detectSystemKridhamardawaFont(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const probe = 'npg=jklqwert!@#$%12345';
      ctx.font = '24px monospace';
      const wMono = ctx.measureText(probe).width;
      ctx.font = '24px serif';
      const wSerif = ctx.measureText(probe).width;
      ctx.font = '24px sans-serif';
      const wSans = ctx.measureText(probe).width;
      ctx.font = '24px "Kridhamardawa", monospace';
      const wKridhaMono = ctx.measureText(probe).width;
      ctx.font = '24px "Kridhamardawa", serif';
      const wKridhaSerif = ctx.measureText(probe).width;
      ctx.font = '24px "Kridhamardawa", sans-serif';
      const wKridhaSans = ctx.measureText(probe).width;
      if (
        Math.abs(wKridhaMono - wMono) > 0.5 &&
        Math.abs(wKridhaSerif - wSerif) > 0.5 &&
        Math.abs(wKridhaSans - wSans) > 0.5
      ) {
        return true;
      }
    }
    if (document.fonts && typeof document.fonts.check === 'function') {
      return document.fonts.check('24px "Kridhamardawa"');
    }
    return false;
  } catch {
    return false;
  }
}

export async function registerFontBufferInBrowser(
  buffer: ArrayBuffer,
  weight: '400' | '700'
): Promise<void> {
  if (typeof FontFace === 'undefined' || typeof document === 'undefined') return;
  const face = new FontFace('Kridhamardawa', buffer, {
    weight,
    style: 'normal',
    display: 'block',
  });
  await face.load();
  document.fonts.add(face);
  await document.fonts.load(`${weight === '700' ? 'bold ' : ''}24px "Kridhamardawa"`);
}

export async function loadSavedFontsFromDb(): Promise<StoredFontRecord[]> {
  try {
    const db = await openFontsDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as StoredFontRecord[]) ?? []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function saveFontToDb(record: StoredFontRecord): Promise<void> {
  const db = await openFontsDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('Gagal menyimpan font ke IndexedDB.'));
  });
}

export async function deleteFontFromDb(id: string): Promise<void> {
  const db = await openFontsDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('Gagal menghapus font dari IndexedDB.'));
  });
}

export function inferFontWeightFromFilename(fileName: string): '400' | '700' {
  const lower = fileName.toLowerCase();
  if (/(^|[-_.\s])(bold|bd|700)([-_.\s]|$)/.test(lower) || lower.includes('bold')) {
    return '700';
  }
  return '400';
}

export interface FontUploadResult {
  fonts: StoredFontRecord[];
  newlyInstalledRecords: StoredFontRecord[];
  installedNames: string[];
  errors: string[];
}

export async function uploadFontFilesToDb(
  files: FileList | File[],
  weightMode: 'auto' | '400' | '700' = 'auto'
): Promise<FontUploadResult> {
  const list = Array.from(files);
  const existing = await loadSavedFontsFromDb();
  const newlyInstalledRecords: StoredFontRecord[] = [];
  const installedNames: string[] = [];
  const errors: string[] = [];

  for (const file of list) {
    try {
      const buffer = await file.arrayBuffer();
      const valid = validateFontArrayBuffer(file.name, buffer);
      if (!valid.ok) {
        errors.push(`${file.name}: ${valid.error}`);
        continue;
      }
      const weight: '400' | '700' =
        weightMode === 'auto' ? inferFontWeightFromFilename(file.name) : weightMode;

      await registerFontBufferInBrowser(buffer.slice(0), weight);

      for (const prev of existing) {
        if (prev.name === file.name && prev.weight === weight) {
          await deleteFontFromDb(prev.id);
        }
      }

      const id = `font_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const record: StoredFontRecord = {
        id,
        name: file.name,
        weight,
        sizeBytes: buffer.byteLength,
        uploadedAt: new Date().toISOString(),
        buffer,
      };
      await saveFontToDb(record);
      newlyInstalledRecords.push(record);
      installedNames.push(`${file.name} (${weight === '700' ? 'Bold' : 'Regular'})`);
    } catch (err) {
      errors.push(
        `${file.name}: ${err instanceof Error ? err.message : 'Gagal memuat font Kridhamardawa.'}`
      );
    }
  }

  const fonts = await loadSavedFontsFromDb();
  return { fonts, newlyInstalledRecords, installedNames, errors };
}

const BUNDLED_FONT_CANDIDATES: Array<{ path: string; name: string; weight: '400' | '700' }> = [
  { path: 'fonts/kridhamardawa-regular.otf', name: 'kridhamardawa-regular.otf', weight: '400' },
  { path: 'fonts/kridhamardawa-bold.otf', name: 'kridhamardawa-bold.otf', weight: '700' },
  { path: 'fonts/kridhamardawa-regular.ttf', name: 'kridhamardawa-regular.ttf', weight: '400' },
  { path: 'fonts/kridhamardawa-bold.ttf', name: 'kridhamardawa-bold.ttf', weight: '700' },
];

export async function loadBundledFontsFromPublic(): Promise<{ loaded: boolean; names: string[] }> {
  if (typeof fetch !== 'function' || typeof FontFace === 'undefined') {
    return { loaded: false, names: [] };
  }
  const baseUrl =
    (typeof import.meta !== 'undefined' && (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL) ||
    './';
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const loadedNames: string[] = [];
  const loadedWeights = new Set<'400' | '700'>();

  for (const candidate of BUNDLED_FONT_CANDIDATES) {
    if (loadedWeights.has(candidate.weight)) continue;
    try {
      const res = await fetch(`${normalizedBase}${candidate.path}`);
      if (!res.ok) continue;
      const contentType = res.headers.get('content-type') ?? '';
      if (contentType.includes('text/html')) continue;
      const buffer = await res.arrayBuffer();
      const check = validateFontArrayBuffer(candidate.name, buffer);
      if (!check.ok) continue;
      await registerFontBufferInBrowser(buffer, candidate.weight);
      loadedWeights.add(candidate.weight);
      loadedNames.push(candidate.name);
    } catch {
      // Abaikan kandidat yang tidak tersedia
    }
  }

  return { loaded: loadedNames.length > 0, names: loadedNames };
}
