import { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Check, Copy, ExternalLink, Info, Moon, RefreshCw, ShieldCheck, Sun } from 'lucide-react';
import {
  CachedVerifiedSession,
  completeGoogleRedirectSignIn,
  formatFirebaseAuthError,
  getCurrentHostname,
  getFirebaseAuthorizedDomainsUrl,
  getFirebaseProjectId,
  isPopupBlockedError,
  isUnauthorizedDomainError,
  signInWithGoogle,
  signInWithGoogleRedirect,
} from '../account/authService';
import { KRIDHAMARDAWA_CREDIT } from '../notasi/kridhamardawa';
import { PWAInstallButton } from './PWAInstallAndOffline';

interface AuthGateViewProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onAuthenticated: (result: {
    user: User | null;
    session: CachedVerifiedSession | null;
  }) => Promise<void>;
  onOpenAbout: () => void;
}

export function AuthGateView({
  darkMode,
  onToggleDarkMode,
  onAuthenticated,
  onOpenAbout,
}: AuthGateViewProps) {
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [popupBlocked, setPopupBlocked] = useState(false);
  const [unauthorizedHost, setUnauthorizedHost] = useState<string | null>(null);
  const [copiedHost, setCopiedHost] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void completeGoogleRedirectSignIn()
      .then(async (u) => {
        if (!cancelled && u) {
          await onAuthenticated({ user: u, session: null });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        const isDomainErr = isUnauthorizedDomainError(err);
        setUnauthorizedHost(isDomainErr ? getCurrentHostname() : null);
        setPopupBlocked(isPopupBlockedError(err));
        setStatusMsg({
          type: 'err',
          text: formatFirebaseAuthError(err, 'Gagal masuk dengan Google.'),
        });
      });
    return () => {
      cancelled = true;
    };
  }, [onAuthenticated]);

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setStatusMsg(null);
    setPopupBlocked(false);
    setUnauthorizedHost(null);
    try {
      const outcome = await signInWithGoogle();
      await onAuthenticated(outcome);
    } catch (err) {
      const isDomainErr = isUnauthorizedDomainError(err);
      setUnauthorizedHost(isDomainErr ? getCurrentHostname() : null);
      setPopupBlocked(isPopupBlockedError(err));
      setStatusMsg({
        type: 'err',
        text: formatFirebaseAuthError(err, 'Gagal masuk dengan Google. Silakan coba lagi.'),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleRedirectSignIn = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      await signInWithGoogleRedirect();
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: formatFirebaseAuthError(err, 'Gagal mengarahkan ke halaman masuk Google.'),
      });
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#e6ebf4] dark:bg-[#050a14] text-[#0f172a] dark:text-[#f1f5fb] pt-safe pb-safe px-safe">
      {/* Header Atas Minimal */}
      <header className="h-14 px-4 sm:px-6 border-b border-[#cbd5e6] dark:border-[#1f355e] batik-header-strip backdrop-blur flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={`${import.meta.env.BASE_URL}images/laras-etam-logo.png`}
            alt="Logo Laras Etam"
            className="h-9 w-auto object-contain shrink-0 drop-shadow-[0_1px_4px_rgba(5,10,20,0.25)]"
          />
          <div className="flex flex-col leading-none">
            <span className="font-display font-bold text-base tracking-wide text-[#8f6505] dark:text-[#f3d06b] whitespace-nowrap">
              Laras Etam
            </span>
            <span className="text-[11px] text-[#475569] dark:text-[#9eb0ce] whitespace-nowrap">
              Ruang Kreatif Notasi Musik Nusantara
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAbout}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#0f1c36] hover:border-[#d4af37] text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Info className="w-4 h-4 text-[#d4af37]" />
            <span>Tentang</span>
          </button>
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            title={darkMode ? 'Mode Terang' : 'Mode Gelap'}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#0f1c36] hover:border-[#d4af37] transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4 text-[#d4af37]" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Konten Gerbang Masuk 1-Klik */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Kolom Kiri: Identitas Studio & PrangArt Lab */}
          <div className="lg:col-span-6 space-y-5 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#8f6505] dark:text-[#f3d06b] tracking-wide">
              <ShieldCheck className="w-4 h-4 shrink-0 text-[#d4af37]" />
              <span>Simpan Otomatis Luring &amp; Arsip Portabel</span>
            </div>

            <div className="flex justify-center lg:justify-start">
              <img
                src={`${import.meta.env.BASE_URL}images/laras-etam-logo.png`}
                alt="Logo Laras Etam"
                className="h-24 sm:h-28 w-auto object-contain drop-shadow-[0_6px_18px_rgba(5,10,20,0.35)]"
              />
            </div>

            <div className="space-y-2.5">
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0f172a] dark:text-[#f1f5fb] text-balance">
                Laras Etam — Ruang Kreatif Notasi Musik Nusantara
              </h1>
              <p className="text-sm text-[#475569] dark:text-[#9eb0ce] leading-relaxed max-w-xl mx-auto lg:mx-0">
                Susun, dengarkan, dan ekspor partitur Kepatihan (Kridhamardawa v1.0) maupun Not
                Angka dari Windows, Mac, tablet, hingga ponsel Anda.
              </p>
            </div>

            <div className="pt-2 flex flex-col items-center lg:items-start gap-2.5">
              <div className="flex items-center gap-3 shrink-0">
                <img
                  src={`${import.meta.env.BASE_URL}images/prangart-lab-logo.png`}
                  alt="Logo PrangArt Lab"
                  className="h-12 sm:h-14 w-auto object-contain dark:invert drop-shadow-[0_2px_8px_rgba(5,10,20,0.3)]"
                />
                <img
                  src={`${import.meta.env.BASE_URL}images/tajau-logo.png`}
                  alt="Logo Tajau Cultural Archives"
                  className="h-12 sm:h-14 w-auto object-contain drop-shadow-[0_2px_8px_rgba(5,10,20,0.3)]"
                />
              </div>
              <div className="text-xs text-[#475569] dark:text-[#9eb0ce] leading-snug text-center lg:text-left">
                <div className="font-semibold text-[#0f172a] dark:text-[#f1f5fb]">
                  Dikembangkan oleh PrangArt Lab + Tajau Cultural Archives
                </div>
                <div>Ruang kreasi, pemutaran audio, dan pengarsipan partitur digital</div>
              </div>
            </div>
          </div>

          {/* Kolom Kanan: Kartu Masuk 1-Klik dengan Google */}
          <div className="lg:col-span-6 w-full max-w-md mx-auto">
            <div className="rounded-2xl border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224] shadow-xl p-6 sm:p-8 space-y-6">
              <div className="space-y-2">
                <h2 className="font-display text-2xl font-bold text-[#0f172a] dark:text-[#f3d06b]">
                  Masuk ke Studio
                </h2>
                <p className="text-xs sm:text-sm text-[#475569] dark:text-[#9eb0ce] leading-relaxed">
                  Cukup satu klik menggunakan akun Google Anda. Seluruh partitur tersimpan otomatis dan aman di perangkat Anda tanpa perlu pengaturan tambahan.
                </p>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleGoogleSignIn()}
                  className="w-full min-h-[48px] py-3 px-5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-white hover:bg-[#f3f6fb] text-[#0f172a] dark:bg-[#0f1c36] dark:hover:bg-[#17294d] dark:text-[#f1f5fb] font-semibold text-sm flex items-center justify-center gap-3 shadow-sm transition-colors disabled:opacity-55 whitespace-nowrap"
                >
                  {busy ? (
                    <RefreshCw className="w-5 h-5 animate-spin shrink-0 text-[#d4af37]" />
                  ) : (
                    <svg viewBox="0 0 48 48" className="w-5 h-5 shrink-0" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                  )}
                  <span>{busy ? 'Menghubungkan ke Google...' : 'Masuk dengan Google'}</span>
                </button>

                {statusMsg && (
                  <div
                    role="status"
                    className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed border space-y-2 ${
                      statusMsg.type === 'err'
                        ? 'bg-[#DC2626]/10 border-[#DC2626]/30 text-[#DC2626] dark:text-[#F08A80]'
                        : 'bg-[#15803D]/10 border-[#15803D]/30 text-[#15803D] dark:text-[#7CC79A]'
                    }`}
                  >
                    <p>{statusMsg.text}</p>
                    {popupBlocked && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleGoogleRedirectSignIn()}
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#d4af37] text-[#050a14] font-bold text-xs hover:bg-[#f3d06b] transition-colors disabled:opacity-50"
                      >
                        Lanjutkan Masuk Tanpa Popup
                      </button>
                    )}
                    {unauthorizedHost && (
                      <div className="pt-1 space-y-2 border-t border-[#DC2626]/20">
                        <div className="flex items-center gap-1.5">
                          <code className="flex-1 px-2 py-1 rounded bg-white/80 dark:bg-[#050a14] text-[#0f172a] dark:text-[#f1f5fb] font-mono-tabular text-[11px] truncate border border-[#cbd5e6] dark:border-[#1f355e]">
                            {unauthorizedHost}
                          </code>
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard?.writeText(unauthorizedHost).then(() => {
                                setCopiedHost(true);
                                setTimeout(() => setCopiedHost(false), 2000);
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#d4af37] text-[#050a14] font-bold text-[11px] shrink-0"
                          >
                            {copiedHost ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedHost ? 'Tersalin' : 'Salin'}</span>
                          </button>
                        </div>
                        <a
                          href={getFirebaseAuthorizedDomainsUrl()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 w-full min-h-[36px] px-3 py-1.5 rounded-lg border border-[#DC2626]/35 bg-white dark:bg-[#091224] text-[#0f172a] dark:text-[#f1f5fb] font-semibold text-[11px]"
                        >
                          <span>Tambah ke Authorized Domains ({getFirebaseProjectId()})</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-1.5 text-[11px] text-[#475569] dark:text-[#9eb0ce] leading-relaxed border-t border-[#cbd5e6] dark:border-[#1f355e] pt-4">
                <p>
                  • Partitur tersimpan otomatis di perangkat Anda dan dapat dicadangkan kapan saja ke file JSON.
                </p>
                <p>
                  • Font Kridhamardawa v1.0, Not Angka, &amp; Mode Campuran langsung siap pakai tanpa pemasangan manual.
                </p>
              </div>

              <div className="pt-1 flex items-center justify-center">
                <PWAInstallButton />
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Kredit Sistem */}
      <footer className="border-t border-[#cbd5e6] dark:border-[#1f355e] bg-white/80 dark:bg-[#091224]/90 px-4 py-3 text-[11px] text-[#475569] dark:text-[#9eb0ce] text-center">
        {KRIDHAMARDAWA_CREDIT} · Dikembangkan oleh PrangArt Lab + Tajau Cultural Archives
      </footer>
    </div>
  );
}
