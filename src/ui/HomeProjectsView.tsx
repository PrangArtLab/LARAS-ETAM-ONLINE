import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ClipboardPaste,
  Download,
  FilePlus2,
  FolderOpen,
  HardDrive,
  Music2,
  Plus,
  Search,
  Settings,
  Trash2,
} from 'lucide-react';
import { Laras, NotationMode, Score } from '../model/types';
import { formatScoreSummaryMeta, isBlendNotation } from '../model/notationContext';
import { KRIDHAMARDAWA_CREDIT } from '../notasi/kridhamardawa';
import { PWAInstallButton } from './PWAInstallAndOffline';

interface HomeProjectsViewProps {
  currentScoreId: string;
  projects: Score[];
  isOnline?: boolean;
  onOpenScore: (score: Score) => void;
  onDeleteProject: (id: string) => void;
  onOpenLocalFileSystem: () => void;
  onImportJsonFile: (file: File) => void;
  onImportMidiFile: (file: File) => void;
  onOpenClipboardImport: () => void;
  onGoToAccount: () => void;
  onOpenDownloadCenter: () => void;
  onOpenQuickStart: () => void;
}

export function HomeProjectsView({
  currentScoreId,
  projects,
  isOnline = true,
  onOpenScore,
  onDeleteProject,
  onOpenLocalFileSystem,
  onImportJsonFile,
  onImportMidiFile,
  onOpenClipboardImport,
  onGoToAccount,
  onOpenDownloadCenter,
  onOpenQuickStart,
}: HomeProjectsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterNotasi, setFilterNotasi] = useState<'semua' | NotationMode>('semua');
  const [filterLaras, setFilterLaras] = useState<'' | 'semua' | Laras>('semua');
  const [sortBy, setSortBy] = useState<'' | 'diperbarui' | 'judul'>('diperbarui');
  const [openMenuOpen, setOpenMenuOpen] = useState(false);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const midiInputRef = useRef<HTMLInputElement>(null);
  const openMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (openMenuRef.current && !openMenuRef.current.contains(e.target as Node)) {
        setOpenMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = projects.filter((score) => {
      if (filterNotasi !== 'semua') {
        if (filterNotasi === 'gabungan') {
          if (!isBlendNotation(score.notasi)) return false;
        } else if (score.notasi !== filterNotasi) {
          return false;
        }
      }
      if (filterLaras && filterLaras !== 'semua' && score.laras !== filterLaras) return false;
      if (!q) return true;
      return (
        score.judul.toLowerCase().includes(q) ||
        (score.pengarang ?? '').toLowerCase().includes(q) ||
        (score.bentukGendhing.nama ?? '').toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'judul') {
        return a.judul.localeCompare(b.judul, 'id');
      }
      return new Date(b.diperbarui).getTime() - new Date(a.diperbarui).getTime();
    });
  }, [projects, searchQuery, filterNotasi, filterLaras, sortBy]);

  return (
    <main className="flex-1 overflow-y-auto px-4 md:px-8 py-6 md:py-8 pb-24 md:pb-8 max-w-6xl w-full mx-auto space-y-8 px-safe">
      {/* Hero Ruang Kerja Studio */}
      <section className="rounded-2xl border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 sm:p-7 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-sm">
        <div className="space-y-4 max-w-2xl">
          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0f172a] dark:text-[#f3d06b] text-balance">
              Ruang Kreatif Notasi Musik Nusantara
            </h1>
            <p className="text-sm text-[#475569] dark:text-[#9eb0ce] leading-relaxed">
              Susun, dengarkan, dan ekspor partitur Kepatihan (Kridhamardawa v1.0), Not Angka,
              maupun Mode Campuran dari desktop, tablet, atau ponsel. Tersimpan luring otomatis di
              perangkat Anda dan disinkronkan ke Firebase saat masuk dengan akun terverifikasi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onOpenQuickStart}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#b58d22] hover:from-[#f3d06b] hover:to-[#d4af37] text-[#050a14] text-xs font-bold shadow-md transition-all whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Buat Partitur Baru</span>
            </button>

            <div className="relative" ref={openMenuRef}>
              <button
                type="button"
                onClick={() => setOpenMenuOpen((v) => !v)}
                aria-expanded={openMenuOpen}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] text-xs font-semibold text-[#0f172a] dark:text-[#f1f5fb] hover:border-[#d4af37] transition-colors whitespace-nowrap shrink-0"
              >
                <FolderOpen className="w-4 h-4 shrink-0 text-[#d4af37]" />
                <span>Buka / Impor</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>

              {openMenuOpen && (
                <div className="absolute left-0 mt-1.5 w-64 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224] shadow-2xl py-1.5 z-30 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuOpen(false);
                      onOpenLocalFileSystem();
                    }}
                    className="w-full min-h-[42px] px-3.5 py-2 text-left flex items-center gap-2.5 hover:bg-[#e2e8f4] dark:hover:bg-[#17294d]"
                  >
                    <FolderOpen className="w-4 h-4 text-[#d4af37]" />
                    <span>Buka File dari Perangkat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuOpen(false);
                      jsonInputRef.current?.click();
                    }}
                    className="w-full min-h-[42px] px-3.5 py-2 text-left flex items-center gap-2.5 hover:bg-[#e2e8f4] dark:hover:bg-[#17294d]"
                  >
                    <FilePlus2 className="w-4 h-4 text-[#d4af37]" />
                    <span>Impor Partitur JSON (.json)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuOpen(false);
                      midiInputRef.current?.click();
                    }}
                    className="w-full min-h-[42px] px-3.5 py-2 text-left flex items-center gap-2.5 hover:bg-[#e2e8f4] dark:hover:bg-[#17294d]"
                  >
                    <Music2 className="w-4 h-4 text-[#d4af37]" />
                    <span>Impor Berkas MIDI (.mid)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuOpen(false);
                      onOpenClipboardImport();
                    }}
                    className="w-full min-h-[42px] px-3.5 py-2 text-left flex items-center gap-2.5 hover:bg-[#e2e8f4] dark:hover:bg-[#17294d]"
                  >
                    <ClipboardPaste className="w-4 h-4 text-[#d4af37]" />
                    <span>Tempel Teks Notasi</span>
                  </button>
                  <div className="my-1 border-t border-[#cbd5e6] dark:border-[#1f355e]" />
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuOpen(false);
                      onOpenDownloadCenter();
                    }}
                    className="w-full min-h-[42px] px-3.5 py-2 text-left flex items-center gap-2.5 hover:bg-[#e2e8f4] dark:hover:bg-[#17294d]"
                  >
                    <Download className="w-4 h-4 text-[#d4af37]" />
                    <span>Arsip Cadangan &amp; Versi Offline</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <input
            ref={jsonInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportJsonFile(f);
              e.target.value = '';
            }}
          />
          <input
            ref={midiInputRef}
            type="file"
            accept=".mid,.midi"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportMidiFile(f);
              e.target.value = '';
            }}
          />
        </div>

        {/* Kolom Kanan: Logo + Status Penyimpanan */}
        <div className="shrink-0 flex flex-row lg:flex-col items-center justify-between lg:items-end gap-4 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-[#cbd5e6] dark:border-[#1f355e] lg:pl-7">
          <div className="flex items-center gap-3">
            <img
              src={`${import.meta.env.BASE_URL}images/laras-etam-logo.png`}
              alt="Logo Laras Etam"
              className="h-14 sm:h-18 w-auto object-contain drop-shadow-[0_4px_12px_rgba(5,10,20,0.25)]"
            />
            <PWAInstallButton />
          </div>

          <div className="flex flex-col items-end gap-2.5 text-right text-xs">
            <div className="flex items-center gap-1.5 font-medium text-[#0f172a] dark:text-[#f1f5fb]">
              {isOnline ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] dark:text-[#7CC79A] shrink-0" />
                  <span>Tersimpan Otomatis di Perangkat</span>
                </>
              ) : (
                <>
                  <HardDrive className="w-3.5 h-3.5 text-[#475569] dark:text-[#9eb0ce] shrink-0" />
                  <span>Mode Luring · Tersimpan di Perangkat</span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={onOpenDownloadCenter}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] text-xs font-medium hover:border-[#d4af37] whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#d4af37]" />
                <span>Arsip Cadangan</span>
              </button>

              <button
                type="button"
                onClick={onGoToAccount}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] text-xs font-medium text-[#475569] dark:text-[#9eb0ce] hover:text-[#0f172a] dark:hover:text-[#f1f5fb] hover:border-[#d4af37] whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Akun</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Daftar Proyek Tersimpan */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0f172a] dark:text-[#f3d06b] font-mono-tabular">
              Partitur Tersimpan ({projects.length})
            </h2>

            <div
              role="group"
              aria-label="Filter jenis notasi"
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#dde4f0] dark:bg-[#0f1c36] self-start sm:self-auto overflow-x-auto max-w-full border border-[#cbd5e6] dark:border-[#1f355e]"
            >
              {(
                [
                  ['semua', 'Semua'],
                  ['kepatihan', 'Kepatihan'],
                  ['angka', 'Not Angka'],
                  ['gabungan', 'Blend'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilterNotasi(id)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs whitespace-nowrap transition-colors ${
                    filterNotasi === id
                      ? 'bg-[#b48612] text-white dark:bg-[#d4af37] dark:text-[#050a14] font-bold shadow-sm'
                      : 'text-[#475569] dark:text-[#9eb0ce] hover:text-[#0f172a] dark:hover:text-[#f1f5fb] font-medium'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-xs">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#475569] dark:text-[#9eb0ce]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul partitur, pengarang, atau bentuk gendhing..."
                className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224] focus:outline-none focus:border-[#d4af37]"
              />
            </div>
            <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
              <select
                value={filterLaras}
                onChange={(e) => setFilterLaras(e.target.value as '' | 'semua' | Laras)}
                aria-label="Filter laras"
                className="min-h-[42px] px-3 py-2 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224]"
              >
                <option value="semua">Semua Laras</option>
                <option value="pelog">Pélog</option>
                <option value="slendro">Sléndro</option>
              </select>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as '' | 'diperbarui' | 'judul')}
                aria-label="Urutkan partitur"
                className="min-h-[42px] px-3 py-2 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224]"
              >
                <option value="diperbarui">Terbaru Diubah</option>
                <option value="judul">Urut Judul A–Z</option>
              </select>
            </div>
          </div>
        </div>

        {filteredProjects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#cbd5e6] dark:border-[#1f355e] bg-white/70 dark:bg-[#091224]/70 p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-[#0f172a] dark:text-[#f1f5fb]">
              {projects.length === 0
                ? 'Belum ada partitur tersimpan.'
                : 'Tidak ada partitur yang cocok dengan filter pencarian.'}
            </p>
            <p className="text-xs text-[#475569] dark:text-[#9eb0ce] max-w-md mx-auto">
              Tekan tombol &ldquo;Buat Partitur Baru&rdquo; untuk memulai dari lembaran kosong, atau buka berkas JSON/MIDI dari perangkat Anda.
            </p>
            {projects.length === 0 && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onOpenQuickStart}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#b58d22] text-[#050a14] text-xs font-bold hover:opacity-90"
                >
                  <Plus className="w-4 h-4" />
                  <span>Buat Partitur Baru</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProjects.map((score) => {
              const isCurrent = score.id === currentScoreId;
              return (
                <div
                  key={score.id}
                  className={`rounded-2xl border bg-white dark:bg-[#091224] p-5 flex flex-col justify-between gap-4 transition-colors ${
                    isCurrent
                      ? 'border-[#b48612] dark:border-[#d4af37] shadow-sm'
                      : 'border-[#cbd5e6] dark:border-[#1f355e] hover:border-[#d4af37]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <h3 className="font-display font-bold text-lg leading-snug truncate text-[#0f172a] dark:text-[#f1f5fb]">
                      {score.judul || 'Partitur Tanpa Judul'}
                    </h3>
                    <div className="text-xs text-[#475569] dark:text-[#9eb0ce] font-mono-tabular truncate">
                      {formatScoreSummaryMeta(score)}
                    </div>
                    <div className="text-[11px] text-[#475569] dark:text-[#9eb0ce] flex items-center gap-1.5 pt-0.5">
                      <span>Tersimpan di perangkat</span>
                      {score.pengarang && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{score.pengarang}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#cbd5e6]/70 dark:border-[#1f355e]/70">
                    <span className="text-[11px] font-mono-tabular text-[#475569] dark:text-[#9eb0ce]">
                      {new Date(score.diperbarui).toLocaleDateString('id-ID')}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onDeleteProject(score.id)}
                        aria-label={`Hapus ${score.judul}`}
                        title="Hapus partitur"
                        className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] text-[#DC2626] dark:text-[#F08A80] hover:bg-[#DC2626]/10 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenScore(score)}
                        className="min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#b58d22] hover:from-[#f3d06b] hover:to-[#d4af37] text-[#050a14] text-xs font-bold transition-all whitespace-nowrap"
                      >
                        {isCurrent ? 'Lanjutkan' : 'Buka'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Footer Kredit */}
      <footer className="pt-6 border-t border-[#cbd5e6] dark:border-[#1f355e] flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <img
            src={`${import.meta.env.BASE_URL}images/prangart-lab-logo.png`}
            alt="Logo PrangArt Lab"
            className="h-9 w-auto object-contain opacity-90"
          />
          <img
            src={`${import.meta.env.BASE_URL}images/tajau-logo.png`}
            alt="Logo Tajau Cultural Archives"
            className="h-9 w-auto object-contain opacity-90"
          />
        </div>
        <div className="space-y-1 text-center sm:text-right max-w-xl">
          <div className="text-xs font-semibold text-[#8f6505] dark:text-[#f3d06b]">
            Dikembangkan oleh PrangArt Lab + Tajau Cultural Archives
          </div>
          <p className="text-xs text-[#475569] dark:text-[#9eb0ce] leading-relaxed">
            {KRIDHAMARDAWA_CREDIT}
          </p>
        </div>
      </footer>
    </main>
  );
}
