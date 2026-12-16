import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { FirebaseErrorBoundary } from './ui/FirebaseErrorBoundary.tsx';
import './index.css';

declare global {
  interface Window {
    __LARAS_ETAM_MOUNTED__?: boolean;
    __larasEtamShowBootFallback?: (reason?: string) => void;
    __larasEtamRecoverCaches?: () => Promise<void>;
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    try {
      const key = 'laras_etam_preload_retry';
      if (window.sessionStorage.getItem(key) !== '1') {
        window.sessionStorage.setItem(key, '1');
        if (typeof window.__larasEtamRecoverCaches === 'function') {
          void window.__larasEtamRecoverCaches();
          return;
        }
        window.location.reload();
        return;
      }
    } catch {
      // Abaikan jika sessionStorage dibatasi
    }
    window.__larasEtamShowBootFallback?.(
      'Berkas pembaruan aplikasi gagal dimuat. Klik Muat Ulang & Bersihkan Cache.'
    );
  });
}

if (
  typeof window !== 'undefined' &&
  window.location.protocol !== 'file:' &&
  'serviceWorker' in navigator
) {
  if (import.meta.env.DEV) {
    void navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.all(regs.map((r) => r.unregister())))
      .catch(() => {});
    if ('caches' in window) {
      void caches
        .keys()
        .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
        .catch(() => {});
    }
  } else {
    registerSW({
      immediate: true,
      onRegisterError() {
        // Abaikan secara senyap pada lingkungan tanpa service worker (mis. sandbox tertentu)
      },
    });
  }
}

const rootEl =
  document.getElementById('root') ??
  (() => {
    const el = document.createElement('div');
    el.id = 'root';
    document.body.appendChild(el);
    return el;
  })();

try {
  createRoot(rootEl).render(
    <StrictMode>
      <FirebaseErrorBoundary>
        <App />
      </FirebaseErrorBoundary>
    </StrictMode>
  );
  window.__LARAS_ETAM_MOUNTED__ = true;
  try {
    window.sessionStorage.removeItem('laras_etam_boot_retry');
    window.sessionStorage.removeItem('laras_etam_preload_retry');
  } catch {
    // Abaikan jika sessionStorage dibatasi
  }
} catch (err) {
  const msg = err instanceof Error ? err.message : String(err ?? 'Gagal memuat antarmuka utama.');
  if (typeof window.__larasEtamShowBootFallback === 'function') {
    window.__larasEtamShowBootFallback(msg);
  } else {
    rootEl.textContent = `Aplikasi gagal dimuat: ${msg}`;
  }
}
