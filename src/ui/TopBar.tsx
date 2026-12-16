import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  Download,
  FileAudio,
  FileCode,
  FileText,
  FolderOpen,
  Home,
  Info,
  LogOut,
  Menu,
  Moon,
  Music2,
  Printer,
  Save,
  Settings,
  SlidersHorizontal,
  Sun,
  UserCircle2,
} from 'lucide-react';

export type AppPage = 'home' | 'editor' | 'account' | 'settings' | 'about' | 'fonttest';

interface TopBarProps {
  currentPage: AppPage;
  scoreTitle: string;
  saveStatusText: string;
  localFileName: string | null;
  darkMode: boolean;
  userDisplayName: string | null;
  userVerified: boolean;
  hasValidationErrors: boolean;
  instrumentPanelOpen?: boolean;
  activeTrackLabel?: string;
  onToggleInstrumentPanel?: () => void;
  onNavigatePage: (page: AppPage) => void;
  onChangeTitle: (nextTitle: string) => void;
  onToggleDarkMode: () => void;
  onOpenLocalFile: () => void;
  onSaveLocalFile: () => void;
  onSaveLocalFileAs: () => void;
  onPrintPdf: () => void;
  onExportPng: () => void;
  onExportTxtKridhamardawa: () => void;
  onExportTxtUnicode: () => void;
  onExportJson: () => void;
  onExportNeutralAngkaJson?: () => void;
  onExportMusicXml?: () => void;
  onExportWav: (sampleRate: 44100 | 48000) => void;
  onExportMidi: () => void;
  onOpenPrintPreview: () => void;
  onOpenDownloadCenter: () => void;
  onLogout: () => void;
  isOnline?: boolean;
}

export function TopBar({
  currentPage,
  scoreTitle,
  saveStatusText,
  localFileName,
  darkMode,
  userDisplayName,
  userVerified,
  hasValidationErrors,
  instrumentPanelOpen = false,
  activeTrackLabel,
  onToggleInstrumentPanel,
  onNavigatePage,
  onChangeTitle,
  onToggleDarkMode,
  onOpenLocalFile,
  onSaveLocalFile,
  onSaveLocalFileAs,
  onPrintPdf,
  onExportPng,
  onExportTxtKridhamardawa,
  onExportTxtUnicode,
  onExportJson,
  onExportNeutralAngkaJson,
  onExportMusicXml,
  onExportWav,
  onExportMidi,
  onOpenPrintPreview,
  onOpenDownloadCenter,
  onLogout,
  isOnline = true,
}: TopBarProps) {
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [hubMenuOpen, setHubMenuOpen] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(scoreTitle);
  const menuWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftTitle(scoreTitle);
  }, [scoreTitle]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
        setHubMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const navLink = (page: AppPage, label: string, Icon: typeof Home) => {
    const active =
      currentPage === page ||
      (page === 'settings' && (currentPage === 'about' || currentPage === 'fonttest'));
    return (
      <button
        type="button"
        onClick={() => {
          setExportMenuOpen(false);
          setHubMenuOpen(false);
          onNavigatePage(page);
        }}
        className={`inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1.5 text-xs whitespace-nowrap shrink-0 transition-colors border-b-2 ${
          active
            ? 'border-[#b48612] dark:border-[#d4af37] text-[#8f6505] dark:text-[#f3d06b] font-semibold'
            : 'border-transparent text-[#475569] dark:text-[#9eb0ce] hover:text-[#0f172a] dark:hover:text-[#f1f5fb] font-medium'
        }`}
      >
        <Icon className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </button>
    );
  };

  const dropdownItemCls =
    'w-full min-h-[40px] px-3 py-1.5 rounded-lg text-left flex items-center gap-2.5 hover:bg-[#e2e8f4] dark:hover:bg-[#17294d] text-[#0f172a] dark:text-[#f1f5fb] disabled:opacity-45 transition-colors';

  return (
    <header
      ref={menuWrapRef}
      className="no-print sticky top-0 z-40 pt-safe px-safe batik-header-strip backdrop-blur-md border-b border-[#cbd5e6] dark:border-[#1f355e] shrink-0"
    >
      <div className="min-h-[50px] md:h-13 px-3 md:px-5 flex items-center justify-between gap-3 sm:gap-6">
        {/* Zona 1: Wordmark + 4 Tautan Navigasi */}
        <div className="flex items-center gap-5 min-w-0">
          <button
            type="button"
            onClick={() => {
              setExportMenuOpen(false);
              setHubMenuOpen(false);
              onNavigatePage('home');
            }}
            className="flex items-center gap-2 shrink-0 min-h-[36px] focus:outline-none whitespace-nowrap"
            title="Beranda Laras Etam"
          >
            <img
              src={`${import.meta.env.BASE_URL}images/laras-etam-logo.png`}
              alt="Logo Laras Etam"
              className="h-7 w-auto object-contain drop-shadow-[0_1px_4px_rgba(5,10,20,0.25)]"
            />
            <span className="font-display font-bold text-sm sm:text-base tracking-wide text-[#8f6505] dark:text-[#f3d06b] whitespace-nowrap">
              LARAS ETAM
            </span>
          </button>

          <nav aria-label="Navigasi Utama" className="hidden md:flex items-center gap-1.5">
            {navLink('home', 'Beranda', Home)}
            {navLink('editor', 'Editor', Music2)}
            {navLink('settings', 'Pengaturan', Settings)}
          </nav>
        </div>

        {/* Zona 2: Judul Partitur & Status Simpan */}
        {currentPage === 'editor' ? (
          <div className="flex items-center gap-2 min-w-0 max-w-[160px] sm:max-w-xs lg:max-w-md">
            {editingTitle ? (
              <input
                type="text"
                value={draftTitle}
                autoFocus
                aria-label="Judul partitur"
                onChange={(e) => setDraftTitle(e.target.value)}
                onBlur={() => {
                  setEditingTitle(false);
                  if (draftTitle.trim() && draftTitle !== scoreTitle) {
                    onChangeTitle(draftTitle.trim());
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setEditingTitle(false);
                    if (draftTitle.trim() && draftTitle !== scoreTitle) {
                      onChangeTitle(draftTitle.trim());
                    }
                  } else if (e.key === 'Escape') {
                    setDraftTitle(scoreTitle);
                    setEditingTitle(false);
                  }
                }}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-[#d4af37] bg-[#f3f6fb] dark:bg-[#0f1c36] text-[#0f172a] dark:text-[#f1f5fb] focus:outline-none w-36 sm:w-52"
              />
            ) : (
              <button
                type="button"
                onClick={() => setEditingTitle(true)}
                title="Klik untuk mengganti judul partitur"
                className="text-xs font-semibold truncate px-2 py-1 rounded-lg hover:bg-[#e2e8f4] dark:hover:bg-[#17294d] text-[#0f172a] dark:text-[#f1f5fb]"
              >
                {scoreTitle || 'Partitur Tanpa Judul'}
              </button>
            )}
            <span className="hidden lg:inline text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 whitespace-nowrap truncate max-w-[140px]">
              {saveStatusText}
              {localFileName ? ` · ${localFileName}` : ''}
            </span>
          </div>
        ) : (
          <div className="hidden md:block" />
        )}

        {/* Zona 3: Ekspor + Tema + Menu Studio */}
        <div className="flex items-center gap-1.5 shrink-0">
          {currentPage === 'editor' && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setExportMenuOpen((v) => !v);
                  setHubMenuOpen(false);
                }}
                aria-label="Menu Ekspor dan Cetak"
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#d4af37] to-[#b58d22] hover:from-[#f3d06b] hover:to-[#d4af37] text-[#050a14] text-xs font-bold shadow-sm whitespace-nowrap shrink-0 transition-all"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden xs:inline">Ekspor</span>
                <ChevronDown className="w-3 h-3 opacity-80" />
              </button>
              {exportMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-64 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224] shadow-2xl p-1.5 z-50 text-xs max-h-[75dvh] overflow-y-auto space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      onOpenPrintPreview();
                    }}
                    className={dropdownItemCls}
                  >
                    <Printer className="w-3.5 h-3.5 text-[#d4af37]" />
                    <span>Pratinjau Cetak / PDF</span>
                  </button>
                  <button
                    type="button"
                    disabled={hasValidationErrors}
                    onClick={() => {
                      setExportMenuOpen(false);
                      onPrintPdf();
                    }}
                    className={`${dropdownItemCls} justify-between`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Printer className="w-3.5 h-3.5 text-[#d4af37]" />
                      <span>Cetak Langsung / PDF</span>
                    </span>
                    {hasValidationErrors && (
                      <span className="text-[10px] text-[#DC2626] dark:text-[#F08A80]">Galat</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      onExportPng();
                    }}
                    className={dropdownItemCls}
                  >
                    <FileText className="w-3.5 h-3.5 text-[#d4af37]" />
                    <span>Gambar Halaman (.png)</span>
                  </button>
                  <div className="my-1 border-t border-[#cbd5e6] dark:border-[#1f355e]" />
                  <button
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      onExportTxtKridhamardawa();
                    }}
                    className={dropdownItemCls}
                  >
                    <FileText className="w-3.5 h-3.5 text-[#d4af37]" />
                    <span>Teks Kridhamardawa (.txt)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      onExportTxtUnicode();
                    }}
                    className={dropdownItemCls}
                  >
                    <FileText className="w-3.5 h-3.5 text-[#d4af37]" />
                    <span>Teks Unicode Umum (.txt)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      onExportJson();
                    }}
                    className={dropdownItemCls}
                  >
                    <FileCode className="w-3.5 h-3.5 text-[#d4af37]" />
                    <span>Partitur JSON (.laras.json)</span>
                  </button>
                  {onExportNeutralAngkaJson && (
                    <button
                      type="button"
                      onClick={() => {
                        setExportMenuOpen(false);
                        onExportNeutralAngkaJson();
                      }}
                      className={dropdownItemCls}
                    >
                      <FileCode className="w-3.5 h-3.5 text-[#d4af37]" />
                      <span>JSON Not Angka (.notangka.json)</span>
                    </button>
                  )}
                  {onExportMusicXml && (
                    <button
                      type="button"
                      onClick={() => {
                        setExportMenuOpen(false);
                        onExportMusicXml();
                      }}
                      className={dropdownItemCls}
                    >
                      <FileCode className="w-3.5 h-3.5 text-[#d4af37]" />
                      <span>MusicXML (.musicxml)</span>
                    </button>
                  )}
                  <div className="my-1 border-t border-[#cbd5e6] dark:border-[#1f355e]" />
                  <button
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      onExportWav(48000);
                    }}
                    className={dropdownItemCls}
                  >
                    <FileAudio className="w-3.5 h-3.5 text-[#d4af37]" />
                    <span>Audio WAV 48 kHz</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      onExportWav(44100);
                    }}
                    className={dropdownItemCls}
                  >
                    <FileAudio className="w-3.5 h-3.5 text-[#d4af37]" />
                    <span>Audio WAV 44.1 kHz</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      onExportMidi();
                    }}
                    className={dropdownItemCls}
                  >
                    <Music2 className="w-3.5 h-3.5 text-[#d4af37]" />
                    <span>Berkas MIDI (.mid)</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            title={darkMode ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap (Biru Tua)'}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:bg-[#e2e8f4] dark:hover:bg-[#17294d] transition-colors shrink-0"
          >
            {darkMode ? (
              <Sun className="w-4 h-4 text-[#d4af37]" />
            ) : (
              <Moon className="w-4 h-4 text-[#475569]" />
            )}
          </button>

          {/* Menu Studio Terpadu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setHubMenuOpen((v) => !v);
                setExportMenuOpen(false);
              }}
              aria-expanded={hubMenuOpen}
              aria-label="Menu Studio, Berkas, dan Akun"
              className={`inline-flex items-center gap-1.5 min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                hubMenuOpen || currentPage === 'account'
                  ? 'border-[#d4af37] bg-[#e2e8f4] dark:bg-[#17294d] text-[#8f6505] dark:text-[#f3d06b]'
                  : 'border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:bg-[#e2e8f4] dark:hover:bg-[#17294d]'
              }`}
            >
              {currentPage === 'editor' ? (
                <>
                  <Menu className="w-4 h-4 shrink-0 text-[#d4af37]" />
                  <span className="hidden sm:inline">Menu</span>
                </>
              ) : (
                <>
                  <UserCircle2 className="w-4 h-4 shrink-0 text-[#d4af37]" />
                  <span className="hidden sm:inline max-w-[110px] truncate">
                    {userDisplayName ? userDisplayName.split('@')[0] : 'Akun'}
                  </span>
                </>
              )}
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>

            {hubMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-72 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224] shadow-2xl p-2 z-50 text-xs space-y-1.5 max-h-[80dvh] overflow-y-auto">
                <div className="px-2.5 py-2 border-b border-[#cbd5e6] dark:border-[#1f355e]">
                  <div className="font-semibold truncate text-[#0f172a] dark:text-[#f1f5fb]">
                    {userDisplayName || 'Pengguna Laras Etam'}
                  </div>
                  <div className="text-[11px] text-[#475569] dark:text-[#9eb0ce]">
                    {!isOnline
                      ? 'Mode Luring · Tersimpan di Perangkat'
                      : userVerified
                      ? 'Penyimpanan Lokal Otomatis Aktif'
                      : 'Menunggu Verifikasi Email'}
                  </div>
                </div>

                {currentPage === 'editor' && (
                  <div className="space-y-0.5 pb-1.5 border-b border-[#cbd5e6] dark:border-[#1f355e]">
                    {onToggleInstrumentPanel && (
                      <button
                        type="button"
                        onClick={() => {
                          setHubMenuOpen(false);
                          onToggleInstrumentPanel();
                        }}
                        className={`${dropdownItemCls} justify-between`}
                      >
                        <span className="flex items-center gap-2.5">
                          <SlidersHorizontal className="w-4 h-4 text-[#d4af37]" />
                          <span>{instrumentPanelOpen ? 'Tutup Panel Instrumen' : 'Panel Instrumen'}</span>
                        </span>
                        {activeTrackLabel && (
                          <span className="text-[10px] text-[#475569] dark:text-[#9eb0ce] truncate max-w-[90px]">
                            {activeTrackLabel}
                          </span>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setHubMenuOpen(false);
                        onOpenLocalFile();
                      }}
                      className={dropdownItemCls}
                    >
                      <FolderOpen className="w-4 h-4 text-[#d4af37]" />
                      <span>Buka File Perangkat (.json)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setHubMenuOpen(false);
                        onSaveLocalFile();
                      }}
                      className={dropdownItemCls}
                    >
                      <Save className="w-4 h-4 text-[#d4af37]" />
                      <span>Simpan ke Perangkat</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setHubMenuOpen(false);
                        onSaveLocalFileAs();
                      }}
                      className={dropdownItemCls}
                    >
                      <Save className="w-4 h-4 opacity-70" />
                      <span>Simpan Sebagai (.json)...</span>
                    </button>
                  </div>
                )}

                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setHubMenuOpen(false);
                      onNavigatePage('account');
                    }}
                    className={dropdownItemCls}
                  >
                    <UserCircle2 className="w-4 h-4 text-[#d4af37]" />
                    <span>Akun &amp; Arsip Data</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setHubMenuOpen(false);
                      onNavigatePage('settings');
                    }}
                    className={dropdownItemCls}
                  >
                    <Settings className="w-4 h-4 text-[#d4af37]" />
                    <span>Pengaturan Studio</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setHubMenuOpen(false);
                      onOpenDownloadCenter();
                    }}
                    className={dropdownItemCls}
                  >
                    <Download className="w-4 h-4 text-[#d4af37]" />
                    <span>Arsip Cadangan &amp; Versi Offline</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setHubMenuOpen(false);
                      onNavigatePage('about');
                    }}
                    className={dropdownItemCls}
                  >
                    <Info className="w-4 h-4 text-[#d4af37]" />
                    <span>Tentang &amp; Kredit</span>
                  </button>
                </div>

                <div className="pt-1 border-t border-[#cbd5e6] dark:border-[#1f355e]">
                  <button
                    type="button"
                    onClick={() => {
                      setHubMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg text-left flex items-center gap-2.5 text-[#DC2626] dark:text-[#F08A80] font-semibold hover:bg-[#DC2626]/10"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar dari Akun</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
