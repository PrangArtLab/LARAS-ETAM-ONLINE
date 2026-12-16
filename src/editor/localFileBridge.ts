import { Score } from '../model/types';
import { migrateScoreToCurrentVersion } from '../model/migration';
import { triggerBlobDownload } from '../export/downloadHelper';

export interface FilePickerHandle {
  name: string;
  createWritable?: () => Promise<{
    write: (data: string) => Promise<void>;
    close: () => Promise<void>;
  }>;
}

function isRunningInCrossOriginFrame(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function openLocalScoreFile(): Promise<{
  score: Score;
  handle: FilePickerHandle | null;
  fileName: string;
} | null> {
  const win = window as Window & {
    showOpenFilePicker?: (opts?: unknown) => Promise<
      Array<{
        name: string;
        getFile: () => Promise<File>;
        createWritable?: () => Promise<{
          write: (data: string) => Promise<void>;
          close: () => Promise<void>;
        }>;
      }>
    >;
  };

  if (typeof win.showOpenFilePicker === 'function' && !isRunningInCrossOriginFrame()) {
    try {
      const [handle] = await win.showOpenFilePicker({
        types: [
          {
            description: 'Partitur Laras Etam (.json)',
            accept: { 'application/json': ['.json'] },
          },
        ],
        multiple: false,
      });
      const file = await handle.getFile();
      const raw = await file.text();
      const parsed = JSON.parse(raw);
      return {
        score: migrateScoreToCurrentVersion(parsed),
        handle,
        fileName: file.name,
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return null;
      if (!(err instanceof DOMException && err.name === 'SecurityError')) {
        throw err;
      }
      // Jatuhkan ke <input type="file"> jika diblokir oleh sandbox/iframe
    }
  }

  return await new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.style.display = 'none';
    document.body.appendChild(input);

    let settled = false;
    const cleanup = () => {
      input.onchange = null;
      input.removeEventListener('cancel', onCancel);
      window.removeEventListener('focus', onWindowFocus);
      if (input.parentNode) {
        input.parentNode.removeChild(input);
      }
    };
    const onCancel = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(null);
    };
    const onWindowFocus = () => {
      window.setTimeout(() => {
        if (!settled && (!input.files || input.files.length === 0)) {
          settled = true;
          cleanup();
          resolve(null);
        }
      }, 350);
    };

    input.addEventListener('cancel', onCancel);
    window.addEventListener('focus', onWindowFocus, { once: true });

    input.onchange = async () => {
      if (settled) return;
      settled = true;
      const file = input.files?.[0];
      cleanup();
      if (!file) {
        resolve(null);
        return;
      }
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        resolve({
          score: migrateScoreToCurrentVersion(parsed),
          handle: null,
          fileName: file.name,
        });
      } catch (e) {
        reject(e);
      }
    };
    input.click();
  });
}

export async function saveScoreToLocalFile(
  score: Score,
  existingHandle: FilePickerHandle | null,
  forcePromptNewFile = false
): Promise<{
  cancelled: boolean;
  handle: FilePickerHandle | null;
  fileName: string | null;
  method: 'fs-handle' | 'download';
}> {
  const json = JSON.stringify(score, null, 2);
  const slug =
    (score.judul || 'partitur').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'partitur';
  const suggestedName = `${slug}.laras.json`;

  if (existingHandle && !forcePromptNewFile && typeof existingHandle.createWritable === 'function') {
    try {
      const writable = await existingHandle.createWritable();
      await writable.write(json);
      await writable.close();
      return {
        cancelled: false,
        handle: existingHandle,
        fileName: existingHandle.name,
        method: 'fs-handle',
      };
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'SecurityError')) {
        throw err;
      }
    }
  }

  const win = window as Window & {
    showSaveFilePicker?: (opts?: unknown) => Promise<{
      name: string;
      createWritable: () => Promise<{
        write: (data: string) => Promise<void>;
        close: () => Promise<void>;
      }>;
    }>;
  };

  if (typeof win.showSaveFilePicker === 'function' && !isRunningInCrossOriginFrame()) {
    try {
      const handle = await win.showSaveFilePicker({
        suggestedName,
        types: [
          {
            description: 'Partitur Laras Etam (.json)',
            accept: { 'application/json': ['.json'] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(json);
      await writable.close();
      return {
        cancelled: false,
        handle,
        fileName: handle.name,
        method: 'fs-handle',
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { cancelled: true, handle: existingHandle, fileName: null, method: 'fs-handle' };
      }
      if (!(err instanceof DOMException && err.name === 'SecurityError')) {
        throw err;
      }
      // Jatuhkan ke unduhan Blob standar jika diblokir oleh sandbox/iframe
    }
  }

  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  triggerBlobDownload(blob, suggestedName);
  return {
    cancelled: false,
    handle: null,
    fileName: suggestedName,
    method: 'download',
  };
}
