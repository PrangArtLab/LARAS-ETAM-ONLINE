import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  GripHorizontal,
  Music2,
  Plus,
  Search,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { InstrumentTrack, InstrumentType } from '../model/types';
import {
  ALL_INSTRUMENT_GROUPS,
  GM_PROGRAM_NAMES,
  INSTRUMENT_CATALOG,
} from '../notasi/midiInstruments';
import {
  ALL_CATALOG_SECTIONS,
  CatalogInstrument,
  CatalogSection,
  FULL_INSTRUMENT_CATALOG,
  inferGmProgramForCatalog,
  isCatalogTwoHands,
  resolveCatalogInstrument,
  resolveLegacyInstrumentType,
} from '../audio/instrumentCatalog';
import { universalAudioEngine } from '../audio/AudioEngine';
import { sharedAudioEngine } from '../playback/audioEngine';

export type InstrumentPanelMode = 'replace' | 'add';

interface InstrumentSelectorModalProps {
  mode?: InstrumentPanelMode;
  tracks?: InstrumentTrack[];
  targetTrackIdx?: number;
  activeSectionLabel?: string;
  hasMultipleSections?: boolean;
  onChangeMode?: (mode: InstrumentPanelMode) => void;
  onChangeTargetTrackIdx?: (idx: number) => void;
  onRemoveTrack?: (idx: number) => void;
  onSelectInstrument: (
    jenis: InstrumentType,
    catalogInstrumentId?: string,
    applyToAllSections?: boolean
  ) => void;
  onClose: () => void;
}

type SectionTab = 'Semua' | CatalogSection | 'Nusantara79';

const TIMBRE_LABELS: Record<string, string> = {
  piano_grand: 'Grand Piano',
  piano_electric: 'Electric Piano',
  harpsichord: 'Harpsichord',
  organ_pipe: 'Pipe Organ',
  bowed_string: 'Bowed Strings',
  bowed_folk: 'Bowed Folk',
  plucked_guitar: 'Plucked Guitar',
  plucked_lute: 'Plucked Lute',
  woodwind_flute: 'Woodwind Flute',
  woodwind_reed: 'Woodwind Reed',
  mouth_organ: 'Mouth Organ',
  brass_horn: 'Brass',
  gamelan_bronze: 'Gamelan Bronze',
  gamelan_gong: 'Gamelan Gong',
  wood_percussion: 'Wood Percussion',
  membrane_drum: 'Membrane Drum',
  metal_percussion: 'Metal Percussion',
  jews_harp: 'Jew’s Harp',
  vocal_choir: 'Vocal / Choir',
  synth_lead: 'Synth',
};

export function InstrumentSelectorModal({
  mode = 'add',
  tracks = [],
  targetTrackIdx = 0,
  activeSectionLabel,
  hasMultipleSections = false,
  onChangeMode,
  onChangeTargetTrackIdx,
  onRemoveTrack,
  onSelectInstrument,
  onClose,
}: InstrumentSelectorModalProps) {
  const [internalMode, setInternalMode] = useState<InstrumentPanelMode>(mode);
  const [internalTrackIdx, setInternalTrackIdx] = useState(targetTrackIdx);
  const [applyToAllSections, setApplyToAllSections] = useState(false);
  const [query, setQuery] = useState('');
  const [sectionTab, setSectionTab] = useState<SectionTab>('Semua');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [nusantaraGroup, setNusantaraGroup] = useState<string>('Semua');
  const [previewingId, setPreviewingId] = useState<string | null>(null);

  // Dragging offset untuk tampilan floating workstation desktop/tablet (Avid-style)
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setInternalMode(mode);
  }, [mode]);

  useEffect(() => {
    setInternalTrackIdx(targetTrackIdx);
  }, [targetTrackIdx]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const effectiveMode = onChangeMode ? mode : internalMode;
  const safeTrackIdx =
    tracks.length > 0 ? Math.max(0, Math.min(tracks.length - 1, onChangeTargetTrackIdx ? targetTrackIdx : internalTrackIdx)) : 0;
  const targetTrack = tracks[safeTrackIdx];

  const handleModeSwitch = (next: InstrumentPanelMode) => {
    if (onChangeMode) onChangeMode(next);
    else setInternalMode(next);
  };

  const handleTrackSwitch = (idx: number) => {
    if (onChangeTargetTrackIdx) onChangeTargetTrackIdx(idx);
    else setInternalTrackIdx(idx);
  };

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Abaikan jika klik pada tombol di dalam header
    if ((e.target as HTMLElement).closest('button')) return;
    if (typeof window !== 'undefined' && window.innerWidth < 640) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: dragOffset.x,
      origY: dragOffset.y,
    };
  };

  const handleHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const maxX = typeof window !== 'undefined' ? window.innerWidth * 0.45 : 420;
    const maxY = typeof window !== 'undefined' ? window.innerHeight * 0.55 : 420;
    setDragOffset({
      x: Math.max(-maxX, Math.min(80, dragRef.current.origX + dx)),
      y: Math.max(-24, Math.min(maxY, dragRef.current.origY + dy)),
    });
  };

  const handleHeaderPointerUp = () => {
    dragRef.current = null;
  };

  const sectionCategories = useMemo(() => {
    if (sectionTab === 'Semua' || sectionTab === 'Nusantara79') return [];
    const cats = new Set<string>();
    for (const entry of FULL_INSTRUMENT_CATALOG) {
      if (entry.section === sectionTab) cats.add(entry.category);
    }
    return Array.from(cats);
  }, [sectionTab]);

  const filteredCatalog = useMemo<CatalogInstrument[]>(() => {
    if (sectionTab === 'Nusantara79') return [];
    const q = query.trim().toLowerCase();
    return FULL_INSTRUMENT_CATALOG.filter((entry) => {
      if (sectionTab !== 'Semua' && entry.section !== sectionTab) return false;
      if (selectedCategory !== 'Semua' && entry.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.section.toLowerCase().includes(q) ||
        entry.timbreProfile.toLowerCase().includes(q) ||
        (TIMBRE_LABELS[entry.timbreProfile] ?? '').toLowerCase().includes(q) ||
        entry.id.toLowerCase().includes(q)
      );
    });
  }, [query, sectionTab, selectedCategory]);

  const filteredNusantara = useMemo(() => {
    if (sectionTab !== 'Nusantara79') return [];
    const q = query.trim().toLowerCase();
    return INSTRUMENT_CATALOG.filter((entry) => {
      if (nusantaraGroup !== 'Semua' && entry.group !== nusantaraGroup) return false;
      if (!q) return true;
      return (
        entry.label.toLowerCase().includes(q) ||
        entry.group.toLowerCase().includes(q) ||
        entry.timbreFamily.toLowerCase().includes(q) ||
        entry.gmName.toLowerCase().includes(q) ||
        (GM_PROGRAM_NAMES[entry.gmProgram] ?? '').toLowerCase().includes(q)
      );
    });
  }, [query, sectionTab, nusantaraGroup]);

  const handleSelectSection = (next: SectionTab) => {
    setSectionTab(next);
    setSelectedCategory('Semua');
    setNusantaraGroup('Semua');
  };

  const handlePreviewCatalog = async (entry: CatalogInstrument) => {
    setPreviewingId(entry.id);
    try {
      const testPitch =
        entry.timbreProfile === 'gamelan_gong'
          ? 'G2'
          : entry.transposeSemitones && entry.transposeSemitones <= -12
          ? 'C3'
          : 'C4';
      await universalAudioEngine.playSingleNote(entry.id, testPitch, '4n', 0.8);
    } finally {
      window.setTimeout(() => {
        setPreviewingId((prev) => (prev === entry.id ? null : prev));
      }, 320);
    }
  };

  const handlePreviewNusantara = async (id: InstrumentType) => {
    setPreviewingId(id);
    try {
      const entry = INSTRUMENT_CATALOG.find((item) => item.id === id);
      const cat = resolveCatalogInstrument(id);
      const isPerc = Boolean(entry?.isPercussion);
      await sharedAudioEngine.previewSingleNote(
        261.63,
        [],
        id,
        cat?.id,
        'normal',
        isPerc ? 'dhah' : undefined
      );
    } finally {
      window.setTimeout(() => {
        setPreviewingId((prev) => (prev === id ? null : prev));
      }, 320);
    }
  };

  const handlePickCatalog = (entry: CatalogInstrument) => {
    const legacyJenis = resolveLegacyInstrumentType(entry.id);
    onSelectInstrument(legacyJenis, entry.id, effectiveMode === 'replace' ? applyToAllSections : false);
    if (effectiveMode === 'add') {
      onClose();
    }
  };

  const handlePickNusantara = (jenis: InstrumentType) => {
    const mapped = resolveCatalogInstrument(jenis);
    onSelectInstrument(jenis, mapped?.id, effectiveMode === 'replace' ? applyToAllSections : false);
    if (effectiveMode === 'add') {
      onClose();
    }
  };

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="false"
      aria-label="Panel Instrumen Mengambang"
      style={{
        transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0)`,
      }}
      className="no-print fixed top-[56px] sm:top-[62px] right-2 sm:right-5 z-40 w-[calc(100vw-1rem)] sm:w-[680px] max-w-[740px] max-h-[calc(100dvh-5rem)] flex flex-col rounded-2xl border border-[#D4DAE4] dark:border-[#1f355e] bg-white/98 dark:bg-[#091224]/98 backdrop-blur-md shadow-[0_24px_60px_rgba(15,23,42,0.22)] text-xs overflow-hidden"
    >
      {/* Header Floating (Dapat digeser di desktop) */}
      <div
        onPointerDown={handleHeaderPointerDown}
        onPointerMove={handleHeaderPointerMove}
        onPointerUp={handleHeaderPointerUp}
        className="px-4 py-2.5 bg-[#F5F7FA] dark:bg-[#25211C] border-b border-[#E2E6EE] dark:border-[#1f355e] flex items-center justify-between gap-2 sm:cursor-grab active:sm:cursor-grabbing select-none"
      >
        <div className="flex items-center gap-2 min-w-0">
          <GripHorizontal className="hidden sm:block w-4 h-4 text-[#526075] dark:text-[#9eb0ce] shrink-0" />
          <Music2 className="w-4 h-4 text-[#18181B] dark:text-[#d4af37] shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-sm font-bold truncate">
                Kelola &amp; Pilih Instrumen
              </h2>
              {activeSectionLabel && (
                <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-[#EEF1F6] dark:bg-[#091224] border border-[#E2E6EE] dark:border-[#1f355e] text-[10px] text-[#526075] dark:text-[#9eb0ce] truncate max-w-[140px]">
                  {activeSectionLabel}
                </span>
              )}
            </div>
            <p className="text-[10px] text-[#526075] dark:text-[#9eb0ce] truncate">
              {effectiveMode === 'replace'
                ? 'Klik instrumen di bawah untuk mengganti track yang dipilih tanpa menghapus not.'
                : 'Klik instrumen di bawah untuk menambahkan track baru ke partitur.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panel instrumen"
          className="p-1.5 rounded-lg hover:bg-[#E2E6EE] dark:hover:bg-[#1f355e] shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Switch Mode Avid-style: Ganti Track vs Tambah Instrumen + Pilihan Track Target */}
      <div className="px-4 py-2.5 bg-[#FAFBFD] dark:bg-[#1A1714] border-b border-[#E2E6EE] dark:border-[#1f355e] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#EEF1F6] dark:bg-[#0f1c36] p-0.5">
            {tracks.length > 0 && (
              <button
                type="button"
                onClick={() => handleModeSwitch('replace')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  effectiveMode === 'replace'
                    ? 'bg-[#18181B] text-white dark:bg-[#d4af37] dark:text-[#050a14]'
                    : 'text-[#526075] dark:text-[#9eb0ce] hover:text-[#0F172A] dark:hover:text-[#f1f5fb]'
                }`}
              >
                <ArrowLeftRight className="w-3 h-3" />
                <span>Ganti Instrumen Track</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleModeSwitch('add')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                effectiveMode === 'add'
                  ? 'bg-[#18181B] text-white dark:bg-[#d4af37] dark:text-[#050a14]'
                  : 'text-[#526075] dark:text-[#9eb0ce] hover:text-[#0F172A] dark:hover:text-[#f1f5fb]'
              }`}
            >
              <Plus className="w-3 h-3" />
              <span>Tambah Instrumen Baru</span>
            </button>
          </div>

          {effectiveMode === 'replace' && hasMultipleSections && (
            <label className="inline-flex items-center gap-1.5 text-[11px] text-[#526075] dark:text-[#9eb0ce] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={applyToAllSections}
                onChange={(e) => setApplyToAllSections(e.target.checked)}
                className="accent-[#18181B] dark:accent-[#d4af37]"
              />
              <span>Terapkan ke semua bagian (index sama)</span>
            </label>
          )}
        </div>

        {/* Strip daftar track di bagian aktif saat mode Ganti */}
        {effectiveMode === 'replace' && tracks.length > 0 && (
          <div className="space-y-1">
            <div className="text-[10px] font-medium text-[#526075] dark:text-[#9eb0ce]">
              Pilih track partitur yang ingin diganti:
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {tracks.map((tr, idx) => {
                const isSelected = idx === safeTrackIdx;
                return (
                  <div
                    key={tr.id}
                    className={`inline-flex items-center rounded-lg border text-[11px] shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#d4af37] dark:text-[#050a14] dark:border-[#d4af37] font-semibold'
                        : 'bg-white dark:bg-[#091224] border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleTrackSwitch(idx)}
                      className="px-2.5 py-1 text-left flex items-center gap-1.5"
                    >
                      <span className="opacity-65 font-mono-tabular">#{idx + 1}</span>
                      <span className="truncate max-w-[140px]">{tr.label}</span>
                    </button>
                    {onRemoveTrack && tracks.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveTrack(idx)}
                        title={`Hapus track ${tr.label}`}
                        aria-label={`Hapus track ${tr.label}`}
                        className={`pr-2 pl-1 py-1 opacity-70 hover:opacity-100 ${
                          isSelected ? 'hover:text-red-300 dark:hover:text-red-700' : 'hover:text-[#DC2626]'
                        }`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Pencarian & Filter Kategori */}
      <div className="px-4 py-2.5 border-b border-[#E2E6EE] dark:border-[#1f355e] space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#526075]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari instrumen (Gambus Kutai, Sampeq, Kendang Sabet, Piano, Biola...)..."
            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] focus:outline-none focus:border-[#18181B] dark:focus:border-[#d4af37]"
          />
        </div>

        {/* Filter Bagian Utama */}
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => handleSelectSection('Semua')}
            className={`px-2 py-1 rounded-md text-[10px] font-medium border ${
              sectionTab === 'Semua'
                ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#d4af37] dark:text-[#050a14]'
                : 'border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]'
            }`}
          >
            Semua ({FULL_INSTRUMENT_CATALOG.length})
          </button>
          {ALL_CATALOG_SECTIONS.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => handleSelectSection(sec)}
              className={`px-2 py-1 rounded-md text-[10px] font-medium border ${
                sectionTab === sec
                  ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#d4af37] dark:text-[#050a14]'
                  : 'border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]'
              }`}
            >
              {sec.replace(/^[A-D]\.\s*/, '')}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleSelectSection('Nusantara79')}
            className={`px-2 py-1 rounded-md text-[10px] font-medium border ${
              sectionTab === 'Nusantara79'
                ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#d4af37] dark:text-[#050a14]'
                : 'border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]'
            }`}
          >
            Tradisi Nusantara ({INSTRUMENT_CATALOG.length})
          </button>
        </div>

        {/* Filter Sub-kategori per Bagian */}
        {sectionCategories.length > 1 && (
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('Semua')}
              className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
                selectedCategory === 'Semua'
                  ? 'bg-[#18181B]/10 dark:bg-[#d4af37]/20 border-[#18181B] dark:border-[#d4af37] text-[#0F172A] dark:text-[#f1f5fb]'
                  : 'border-[#E2E6EE] dark:border-[#1f355e] text-[#526075] dark:text-[#9eb0ce]'
              }`}
            >
              Semua Kategori
            </button>
            {sectionCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
                  selectedCategory === cat
                    ? 'bg-[#18181B]/10 dark:bg-[#d4af37]/20 border-[#18181B] dark:border-[#d4af37] text-[#0F172A] dark:text-[#f1f5fb]'
                    : 'border-[#E2E6EE] dark:border-[#1f355e] text-[#526075] dark:text-[#9eb0ce]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {sectionTab === 'Nusantara79' && (
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setNusantaraGroup('Semua')}
              className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
                nusantaraGroup === 'Semua'
                  ? 'bg-[#18181B]/10 dark:bg-[#d4af37]/20 border-[#18181B] dark:border-[#d4af37]'
                  : 'border-[#E2E6EE] dark:border-[#1f355e] text-[#526075] dark:text-[#9eb0ce]'
              }`}
            >
              Semua Daerah
            </button>
            {ALL_INSTRUMENT_GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setNusantaraGroup(g)}
                className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
                  nusantaraGroup === g
                    ? 'bg-[#18181B]/10 dark:bg-[#d4af37]/20 border-[#18181B] dark:border-[#d4af37]'
                    : 'border-[#E2E6EE] dark:border-[#1f355e] text-[#526075] dark:text-[#9eb0ce]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Daftar Kartu Instrumen */}
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-4">
        {sectionTab !== 'Nusantara79' ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredCatalog.map((entry) => {
                const twoHands = isCatalogTwoHands(entry);
                const gm = inferGmProgramForCatalog(entry);
                const isPreviewing = previewingId === entry.id;
                const isCurrentTarget =
                  effectiveMode === 'replace' &&
                  targetTrack &&
                  (targetTrack.catalogInstrumentId === entry.id ||
                    (!targetTrack.catalogInstrumentId &&
                      targetTrack.label.toLowerCase() === entry.name.toLowerCase()));
                return (
                  <div
                    key={entry.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handlePickCatalog(entry)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handlePickCatalog(entry);
                      }
                    }}
                    className={`cursor-pointer text-left rounded-xl border p-2.5 space-y-1 transition-colors ${
                      isCurrentTarget
                        ? 'border-[#18181B] dark:border-[#d4af37] bg-[#18181B]/5 dark:bg-[#d4af37]/10'
                        : 'border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA]/70 dark:bg-[#0f1c36]/70 hover:border-[#18181B] dark:hover:border-[#d4af37]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-semibold text-[#0F172A] dark:text-[#f1f5fb] flex items-center gap-1.5 truncate">
                          <span className="truncate">{entry.name}</span>
                          {isCurrentTarget && (
                            <Check className="w-3 h-3 text-[#15803D] dark:text-[#7CC79A] shrink-0" />
                          )}
                        </span>
                        <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce] block truncate">
                          {entry.category}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handlePreviewCatalog(entry);
                        }}
                        title="Dengar pratinjau suara instrumen"
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] shrink-0 transition-colors ${
                          isPreviewing
                            ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#d4af37] dark:text-[#050a14]'
                            : 'border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] hover:border-[#18181B]'
                        }`}
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>Dengar</span>
                      </button>
                    </div>

                    <div className="text-[10px] text-[#526075] dark:text-[#9eb0ce] flex items-center justify-between gap-2 flex-wrap">
                      <span>{TIMBRE_LABELS[entry.timbreProfile] ?? entry.timbreProfile}</span>
                      <span className="font-mono-tabular flex items-center gap-1.5">
                        {entry.sampleFolder && (
                          <span className="text-[9px] font-sans font-medium text-[#15803D] dark:text-[#7CC79A]">
                            Sample HD
                          </span>
                        )}
                        {twoHands && (
                          <span className="text-[#18181B] dark:text-[#d4af37]">2 baris</span>
                        )}
                        <span>{gm.isPercussion ? 'Perkusi' : `GM #${gm.gmProgram}`}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            {filteredCatalog.length === 0 && (
              <div className="py-8 text-center text-[#526075] dark:text-[#9eb0ce]">
                Tidak ada instrumen yang cocok dengan kata kunci &ldquo;{query}&rdquo;.
              </div>
            )}
          </>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredNusantara.map((entry) => {
                const isPreviewing = previewingId === entry.id;
                const isCurrentTarget =
                  effectiveMode === 'replace' &&
                  targetTrack &&
                  targetTrack.jenis === entry.id;
                return (
                  <div
                    key={entry.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handlePickNusantara(entry.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handlePickNusantara(entry.id);
                      }
                    }}
                    className={`cursor-pointer text-left rounded-xl border p-2.5 space-y-1 transition-colors ${
                      isCurrentTarget
                        ? 'border-[#18181B] dark:border-[#d4af37] bg-[#18181B]/5 dark:bg-[#d4af37]/10'
                        : 'border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA]/70 dark:bg-[#0f1c36]/70 hover:border-[#18181B] dark:hover:border-[#d4af37]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-[#0F172A] dark:text-[#f1f5fb] flex items-center gap-1.5">
                        <span>{entry.label}</span>
                        {isCurrentTarget && (
                          <Check className="w-3 h-3 text-[#15803D] dark:text-[#7CC79A]" />
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePreviewNusantara(entry.id);
                        }}
                        title="Dengar pratinjau suara instrumen"
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] shrink-0 transition-colors ${
                          isPreviewing
                            ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#d4af37] dark:text-[#050a14]'
                            : 'border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] hover:border-[#18181B]'
                        }`}
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>Dengar</span>
                      </button>
                    </div>
                    <div className="text-[10px] text-[#526075] dark:text-[#9eb0ce] flex items-center justify-between gap-2">
                      <span>{entry.group}</span>
                      <span className="font-mono-tabular">
                        {entry.twoHands ? '2 baris · ' : ''}
                        {entry.isPercussion
                          ? `Ch 10 · Note ${entry.percussionMidiNote ?? 36}`
                          : `GM #${entry.gmProgram}`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            {filteredNusantara.length === 0 && (
              <div className="py-8 text-center text-[#526075] dark:text-[#9eb0ce]">
                Tidak ada instrumen yang cocok dengan kata kunci &ldquo;{query}&rdquo;.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
