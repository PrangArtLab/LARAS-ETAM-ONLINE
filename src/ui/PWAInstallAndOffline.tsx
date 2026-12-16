import { useEffect, useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    nav.standalone === true
  );
}

function isIosBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function PWAInstallButton({
  className = '',
  label = 'Pasang Aplikasi (PWA)',
}: {
  className?: string;
  label?: string;
}) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(() => isStandaloneMode());
  const [showIosGuide, setShowIosGuide] = useState(false);
  const isIos = isIosBrowser();

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      setShowIosGuide(false);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-[#15803D] dark:text-[#7CC79A] font-medium">
        Aplikasi sudah terpasang di perangkat ini
      </span>
    );
  }

  if (!deferredPrompt && !isIos) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (deferredPrompt) {
            void (async () => {
              await deferredPrompt.prompt();
              const res = await deferredPrompt.userChoice;
              if (res.outcome === 'accepted') {
                setDeferredPrompt(null);
              }
            })();
            return;
          }
          setShowIosGuide(true);
        }}
        className={
          className ||
          'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] text-xs font-semibold hover:opacity-90 whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-3.5 h-3.5" />
        <span>{label}</span>
      </button>

      {showIosGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-pwa-title"
        >
          <div className="bg-white dark:bg-[#091224] border border-[#E2E6EE] dark:border-[#1f355e] rounded-2xl max-w-sm w-full p-5 shadow-xl space-y-3 text-left">
            <div className="flex items-center justify-between gap-2">
              <h3 id="ios-pwa-title" className="text-sm font-bold text-[#0F172A] dark:text-[#f1f5fb]">
                Pasang Laras Etam di iOS / Safari
              </h3>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                aria-label="Tutup panduan pasang"
                className="p-1 rounded-lg hover:bg-[#EEF1F6] dark:hover:bg-[#2B251F]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="text-xs text-[#526075] dark:text-[#9eb0ce] space-y-2 list-decimal pl-4">
              <li>
                Ketuk ikon <span className="inline-flex items-center gap-0.5 font-semibold text-[#0F172A] dark:text-[#f1f5fb]"><Share className="w-3 h-3" /> Bagikan (Share)</span> pada bilah peramban Safari.
              </li>
              <li>
                Gulir ke bawah lalu pilih <strong className="text-[#0F172A] dark:text-[#f1f5fb]">Tambah ke Layar Utama (Add to Home Screen)</strong>.
              </li>
              <li>
                Ketuk <strong className="text-[#0F172A] dark:text-[#f1f5fb]">Tambah</strong> agar Laras Etam dapat dibuka penuh secara luring.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="w-full py-2 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] text-xs font-semibold"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const [offline, setOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-lg border border-[#B45309]/50 bg-white dark:bg-[#091224] px-3 py-1.5 text-[11px] text-[#B45309] dark:text-[#F0C070] shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Mode luring aktif — partitur tersimpan aman di perangkat.</span>
    </div>
  );
}
