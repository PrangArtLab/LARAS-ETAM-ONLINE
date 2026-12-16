import { useRef, useState } from 'react';
import { Archive, Download, HardDriveDownload, Laptop, Upload, X } from 'lucide-react';
import {
  exportFullWorkspaceBackup,
  restoreFullWorkspaceBackup,
} from '../editor/storage';
import {
  createBackupArchive,
  downloadBackupArchive,
  LarasEtamBackupArchive,
  parseBackupArchive,
} from '../editor/backupArchive';
import { triggerBlobDownload } from '../export/downloadHelper';
import {
  CustomNotationPack,
  EditorPreferences,
  MotifItem,
  PerangkatProfile,
  Score,
  TuningMap,
} from '../model/types';
import { PWAInstallButton } from './PWAInstallAndOffline';

interface DownloadCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectsCount: number;
  motifsCount: number;
  snapshotsCount: number;
  perangkatCount: number;
  studioState?: {
    scores: Score[];
    customPacks: CustomNotationPack[];
    perangkat: PerangkatProfile[];
    motifs: MotifItem[];
    tuning?: TuningMap;
    preferences?: EditorPreferences;
  };
  onRestoreStudioArchive?: (archive: LarasEtamBackupArchive) => void | Promise<void>;
  onNotify: (type: 'info' | 'warning' | 'error', message: string) => void;
  onAfterRestore: (
    restored: Awaited<ReturnType<typeof restoreFullWorkspaceBackup>>['restored'],
    mode: 'replace' | 'merge',
    summary: { projectCount: number; fontCount: number }
  ) => void;
}

export function DownloadCenterModal({
  isOpen,
  onClose,
  projectsCount,
  motifsCount,
  snapshotsCount,
  perangkatCount,
  studioState,
  onRestoreStudioArchive,
  onNotify,
  onAfterRestore,
}: DownloadCenterModalProps) {
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const archiveFileRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleExportWorkspace = async () => {
    setBusy(true);
    try {
      const backup = await exportFullWorkspaceBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      triggerBlobDownload(blob, `laras-etam-cadangan-penuh-${new Date().toISOString().slice(0, 10)}.json`);
      onNotify('info', 'Cadangan penuh ruang kerja (.json) berhasil diunduh.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Gagal membuat cadangan lengkap.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreFile = async (file: File) => {
    setBusy(true);
    try {
      const raw = await file.text();
      const result = await restoreFullWorkspaceBackup(raw, restoreMode);
      onAfterRestore(result.restored, restoreMode, result.summary);
      onClose();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Berkas cadangan tidak valid.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleExportStudioArchive = () => {
    if (!studioState) return;
    const archive = createBackupArchive(studioState);
    downloadBackupArchive(archive);
    onNotify('info', 'Arsip Studio (.laras-backup.json) berhasil diekspor.');
  };

  const handleImportStudioArchive = async (file: File) => {
    try {
      const raw = await file.text();
      const parsed = parseBackupArchive(raw);
      await onRestoreStudioArchive?.(parsed);
      onNotify(
        'info',
        `Arsip Studio dipulihkan (${parsed.scores.length} partitur, ${parsed.customPacks.length} paket simbol).`
      );
      onClose();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Gagal membaca berkas .laras-backup.json.'
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pusat Unduhan Aplikasi Offline dan Cadangan Lengkap"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] shadow-2xl text-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E6EE] dark:border-[#1f355e] flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">
            Pusat Unduhan Luring &amp; Cadangan Lengkap
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pusat unduhan"
            className="p-1 rounded hover:bg-[#EEF1F6] dark:hover:bg-[#0f1c36]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Aplikasi Offline & PWA */}
          <section className="rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] p-4 space-y-3">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <Laptop className="w-4 h-4 text-[#18181B] dark:text-[#d4af37]" />
              <span>Jalankan Offline di Windows, macOS, atau Linux</span>
            </div>
            <p className="text-[#526075] dark:text-[#9eb0ce] leading-relaxed">
              Unduh berkas tunggal HTML mandiri agar seluruh editor notasi &amp; pemutaran Web Audio
              dapat dibuka langsung lewat klik ganda (tanpa internet), atau pasang sebagai Aplikasi
              Desktop PWA.
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href="./laras-etam-offline.html"
                download="laras-etam-offline.html"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold hover:opacity-90"
              >
                <Download className="w-4 h-4" />
                <span>Unduh Aplikasi HTML Luring (.html)</span>
              </a>
              <PWAInstallButton />
            </div>
          </section>

          {/* Arsip Cadangan Studio (.laras-backup.json) */}
          {studioState && (
            <section className="rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] p-4 space-y-3">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Archive className="w-4 h-4 text-[#18181B] dark:text-[#d4af37]" />
                <span>Arsip Cadangan Studio (.laras-backup.json)</span>
              </div>
              <p className="text-[#526075] dark:text-[#9eb0ce] leading-relaxed">
                Paket portabel berisi seluruh partitur, paket simbol kustom (.npack), profil embat,
                dan pustaka motif dalam satu berkas standar Studio.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportStudioArchive}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
                >
                  <Download className="w-4 h-4" />
                  <span>Ekspor Arsip Studio (.laras-backup.json)</span>
                </button>
                {onRestoreStudioArchive && (
                  <>
                    <button
                      type="button"
                      onClick={() => archiveFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] font-semibold"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Impor Arsip Studio...</span>
                    </button>
                    <input
                      ref={archiveFileRef}
                      type="file"
                      accept=".json,.laras-backup.json,application/json"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleImportStudioArchive(f);
                        e.target.value = '';
                      }}
                    />
                  </>
                )}
              </div>
            </section>
          )}

          {/* Cadangan Terpadu Workspace */}
          <section className="rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] p-4 space-y-3">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <HardDriveDownload className="w-4 h-4 text-[#18181B] dark:text-[#d4af37]" />
              <span>Cadangan Terpadu Ruang Kerja (.json)</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              {[
                ['Partitur', projectsCount],
                ['Motif', motifsCount],
                ['Snapshot', snapshotsCount],
                ['Embat', perangkatCount],
              ].map(([lbl, cnt]) => (
                <div
                  key={String(lbl)}
                  className="rounded-lg bg-[#EEF1F6] dark:bg-[#0f1c36] p-2"
                >
                  <div className="font-mono-tabular font-bold text-sm">{cnt}</div>
                  <div className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">{lbl}</div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleExportWorkspace()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>Ekspor Cadangan Lengkap</span>
              </button>

              <div className="flex items-center gap-1.5 ml-auto">
                <select
                  value={restoreMode}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    setRestoreMode(e.target.value as 'merge' | 'replace');
                  }}
                  className="px-2.5 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                >
                  <option value="">Tidak memilih</option>
                  <option value="merge">Gabung ke Data Saat Ini</option>
                  <option value="replace">Ganti Penuh Semua Data</option>
                </select>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] font-semibold"
                >
                  <Upload className="w-4 h-4" />
                  <span>Pulihkan Cadangan...</span>
                </button>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleRestoreFile(f);
                  e.target.value = '';
                }}
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
