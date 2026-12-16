import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  KeyRound,
  LogOut,
  Mail,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  changeUserPassword,
  clearVerifiedSessionCache,
  formatFirebaseAuthError,
  logoutUser,
  reauthenticateCurrentUser,
  refreshAuthUser,
  resendVerificationEmail,
} from '../account/authService';
import { clearDriveUserSetup } from '../account/googleDriveStore';
import {
  clearGuestProjects,
  exportFullWorkspaceBackup,
} from '../editor/storage';
import { triggerBlobDownload } from '../export/downloadHelper';

interface AccountViewProps {
  user: User | null;
  offlineSessionName?: string | null;
  offlineSessionEmail?: string | null;
  localProjectCount: number;
  isOnline?: boolean;
  cloudSyncStatus: string;
  onRefreshUser?: (u: User) => Promise<void> | void;
  onBeforeAccountDelete?: (uid: string) => Promise<void>;
  onAccountDeleted: () => void;
}

export function AccountView({
  user,
  offlineSessionName = null,
  offlineSessionEmail = null,
  localProjectCount,
  isOnline = true,
  cloudSyncStatus,
  onRefreshUser,
  onBeforeAccountDelete,
  onAccountDeleted,
}: AccountViewProps) {
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [deleteWord, setDeleteWord] = useState('');
  const [deletePass, setDeletePass] = useState('');

  const usesPassword = Boolean(user?.providerData.some((p) => p.providerId === 'password'));

  const handleExportLocalArchive = async () => {
    try {
      const dump = await exportFullWorkspaceBackup();
      const blob = new Blob([JSON.stringify(dump, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      triggerBlobDownload(blob, `laras-etam-arsip-${new Date().toISOString().slice(0, 10)}.json`);
      setStatusMsg({ type: 'ok', text: 'Arsip seluruh partitur dan pengaturan berhasil diunduh.' });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mengekspor arsip data.',
      });
    }
  };

  if (!user && offlineSessionEmail && !isOnline) {
    return (
      <main className="flex-1 overflow-y-auto px-4 md:px-8 py-6 pb-24 md:pb-8 max-w-3xl w-full mx-auto space-y-5 text-xs px-safe">
        <div className="rounded-2xl border border-[#B45309]/40 bg-white dark:bg-[#091224] p-6 space-y-3">
          <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#f1f5fb]">
            Sesi Luring Aktif
          </h1>
          <p className="text-[#526075] dark:text-[#9eb0ce]">
            Masuk sebagai <strong>{offlineSessionName || offlineSessionEmail}</strong> ({offlineSessionEmail}).
          </p>
          <p className="text-[11px] text-[#526075] dark:text-[#9eb0ce]">
            Perangkat sedang luring. {localProjectCount} partitur tersimpan aman di penyimpanan lokal perangkat dan siap diekspor sebagai arsip JSON kapan saja.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleExportLocalArchive()}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] font-semibold"
            >
              <Download className="w-4 h-4" />
              <span>Unduh Arsip Lokal (.json)</span>
            </button>
            <button
              type="button"
              onClick={() => void logoutUser()}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl border border-[#DC2626]/40 text-[#DC2626] dark:text-[#F08A80] font-semibold"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar dari Sesi Lokal</span>
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!user && !offlineSessionEmail) {
    return (
      <main className="flex-1 overflow-y-auto px-4 md:px-8 py-6 pb-24 md:pb-8 max-w-3xl w-full mx-auto text-xs px-safe">
        <div className="rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-6 space-y-2">
          <h1 className="font-display text-xl font-bold">Profil &amp; Arsip Akun</h1>
          <p className="text-[#526075] dark:text-[#9eb0ce]">
            Silakan masuk terlebih dahulu untuk melihat informasi akun dan mengunduh arsip data Anda.
          </p>
        </div>
      </main>
    );
  }

  const effectiveDisplayName = user?.displayName || offlineSessionName || 'Pengguna Laras Etam';
  const effectiveEmail = user?.email || offlineSessionEmail || '';
  const effectiveEmailVerified = Boolean(user ? user.emailVerified : offlineSessionEmail);

  return (
    <main className="flex-1 overflow-y-auto px-4 md:px-8 py-6 pb-24 md:pb-8 max-w-3xl w-full mx-auto space-y-6 text-xs px-safe">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#f1f5fb]">
            Profil &amp; Arsip Akun
          </h1>
          <p className="text-[#526075] dark:text-[#9eb0ce]">
            {effectiveDisplayName} · {effectiveEmail}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void logoutUser()}
          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#DC2626] text-[#DC2626] dark:text-[#F08A80] font-semibold"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar</span>
        </button>
      </div>

      {/* Status Akun Autentikasi */}
      {!effectiveEmailVerified && user ? (
        <div className="rounded-xl border border-[#B45309]/50 bg-[#B45309]/10 p-4 space-y-2.5">
          <div className="flex items-center gap-2 font-semibold text-[#B45309] dark:text-[#F0C070]">
            <Mail className="w-4 h-4" />
            <span>Email Belum Diverifikasi</span>
          </div>
          <p className="text-[11px] leading-relaxed">
            Verifikasi alamat email Anda melalui tautan yang kami kirim agar sesi luring offline dapat diaktifkan penuh.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                void (async () => {
                  await resendVerificationEmail(user);
                  setStatusMsg({ type: 'ok', text: 'Email verifikasi dikirim ulang.' });
                })();
              }}
              className="px-3 py-1.5 rounded-lg bg-[#B45309] text-white font-semibold"
            >
              Kirim Ulang Verifikasi
            </button>
            <button
              type="button"
              onClick={() => {
                void (async () => {
                  const refreshed = await refreshAuthUser(user);
                  if (refreshed.emailVerified) {
                    await onRefreshUser?.(refreshed);
                    setStatusMsg({ type: 'ok', text: 'Email terverifikasi!' });
                  } else {
                    setStatusMsg({ type: 'err', text: 'Status email masih belum terverifikasi.' });
                  }
                })();
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#B45309] font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Muat Ulang Status</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#15803D]/40 bg-[#15803D]/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[#15803D] dark:text-[#7CC79A] font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Akun Terverifikasi · {localProjectCount} partitur tersedia</span>
          </div>
          <span className="text-[11px] text-[#526075] dark:text-[#9eb0ce]">
            Cache lokal aktif
          </span>
        </div>
      )}

      {user?.emailVerified && (
        <div
          role="status"
          className="rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] px-4 py-3 text-xs text-[#526075] dark:text-[#9eb0ce]"
        >
          <strong className="text-[#0F172A] dark:text-[#f1f5fb]">Status Cloud Firestore:</strong>{' '}
          {cloudSyncStatus}
        </div>
      )}

      {statusMsg && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-xs space-y-1.5 ${
            statusMsg.type === 'err'
              ? 'border-[#B45309]/40 bg-[#FFFBEB] dark:bg-[#251E14] text-[#92400E] dark:text-[#F0C070]'
              : 'border-[#15803D]/35 bg-[#15803D]/10 text-[#15803D] dark:text-[#7CC79A]'
          }`}
        >
          <div className="font-semibold">
            {statusMsg.type === 'err' ? 'Informasi' : 'Status Tersimpan'}
          </div>
          <p className="leading-relaxed">{statusMsg.text}</p>
        </div>
      )}

      {/* Portabilitas Data UU PDP */}
      <section className="rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 space-y-3">
        <h2 className="font-semibold text-sm">Ekspor Seluruh Data Lokal (UU PDP)</h2>
        <p className="text-[#526075] dark:text-[#9eb0ce]">
          Unduh salinan JSON seluruh partitur, pengaturan, dan profil perangkat embat yang tersimpan di perangkat Anda.
        </p>
        <button
          type="button"
          onClick={() => void handleExportLocalArchive()}
          className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] hover:border-[#18181B] dark:hover:border-[#d4af37] font-semibold"
        >
          <Download className="w-4 h-4" />
          <span>Unduh Arsip Lengkap (.json)</span>
        </button>
      </section>

      {/* Ubah Kata Sandi (khusus akun email/password) */}
      {user && usesPassword && (
        <section className="rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 space-y-3">
          <h2 className="font-semibold text-sm flex items-center gap-1.5">
            <KeyRound className="w-4 h-4" />
            <span>Ubah Kata Sandi</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="password"
              value={currPass}
              onChange={(e) => setCurrPass(e.target.value)}
              placeholder="Kata sandi saat ini"
              className="min-h-[42px] px-3 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
            <input
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="Kata sandi baru (min. 8 karakter)"
              className="min-h-[42px] px-3 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              void (async () => {
                try {
                  await changeUserPassword(user, currPass, newPass);
                  setCurrPass('');
                  setNewPass('');
                  setStatusMsg({ type: 'ok', text: 'Kata sandi berhasil diperbarui.' });
                } catch (err) {
                  setStatusMsg({
                    type: 'err',
                    text: err instanceof Error ? err.message : 'Gagal mengubah kata sandi.',
                  });
                }
              })();
            }}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
          >
            Simpan Kata Sandi Baru
          </button>
        </section>
      )}

      {/* Hapus Akun Permanen */}
      <section className="rounded-2xl border border-[#DC2626]/40 bg-white dark:bg-[#091224] p-5 space-y-3">
        <div className="flex items-center gap-2 font-semibold text-sm text-[#DC2626] dark:text-[#F08A80]">
          <AlertTriangle className="w-4 h-4" />
          <span>Hapus Akun &amp; Bersihkan Data Lokal</span>
        </div>
        <p className="text-[#526075] dark:text-[#9eb0ce]">
          Tindakan ini menghapus akun autentikasi Anda dan membersihkan data lokal di peramban ini (pastikan Anda sudah mengunduh arsip JSON jika masih memerlukan salinan partitur Anda). Ketik{' '}
          <strong>HAPUS</strong> untuk mengonfirmasi.
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={deleteWord}
            onChange={(e) => setDeleteWord(e.target.value)}
            placeholder='Ketik "HAPUS"'
            className="min-h-[42px] px-3 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
          />
          {usesPassword && (
            <input
              type="password"
              value={deletePass}
              onChange={(e) => setDeletePass(e.target.value)}
              placeholder="Kata sandi akun"
              className="min-h-[42px] px-3 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
          )}
          <button
            type="button"
            disabled={deleteWord.trim() !== 'HAPUS' || busy}
            onClick={() => {
              void (async () => {
                setBusy(true);
                try {
                  if (user) {
                    await reauthenticateCurrentUser(user, deletePass || undefined);
                    await onBeforeAccountDelete?.(user.uid);
                    clearDriveUserSetup(user.uid);
                    await user.delete();
                  } else {
                    await logoutUser();
                  }
                  clearGuestProjects();
                  clearVerifiedSessionCache();
                  onAccountDeleted();
                } catch (err) {
                  setStatusMsg({
                    type: 'err',
                    text: formatFirebaseAuthError(err, 'Gagal menghapus akun.'),
                  });
                } finally {
                  setBusy(false);
                }
              })();
            }}
            className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#DC2626] text-white font-semibold disabled:opacity-40"
          >
            <Trash2 className="w-4 h-4" />
            <span>Hapus Akun</span>
          </button>
        </div>
      </section>
    </main>
  );
}
