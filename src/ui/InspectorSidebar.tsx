import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Camera,
  CheckCircle2,
  History,
  Layers,
  MessageSquare,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  CellAddress,
  CustomNotationPack,
  DynamicMarking,
  ExpressionMarking,
  Gatra,
  InstrumentTrack,
  InstrumentType,
  Laras,
  LayerNumber,
  Pathet,
  Score,
  ScoreSection,
  ScoreVersionSnapshot,
  SistemNada,
  Token,
  ValidationIssue,
} from '../model/types';
import {
  DEFAULT_ENGRAVING_RULES,
  getCellToken,
  getEffectiveSistemNada,
} from '../model/migration';
import {
  KEPATIHAN_PATHET_BY_LARAS,
  PATHET_LABELS,
  resolveEffectiveSectionTimeSignature,
  resolveNotationContext,
  resolveSectionNotation,
} from '../model/notationContext';
import { formatTimeSignatureLabel } from '../model/timeSignature';
import { HistoryEntry, SelectionFilterState } from '../editor/reducer';
import { createDefaultMidiConfig, getInstrumentsByGroup } from '../notasi/midiInstruments';
import { CATALOG_BY_ID } from '../audio/instrumentCatalog';
import { resolveCustomGlyph } from '../notasi/customNotation';

export type InspectorTab =
  | 'elemen'
  | 'partitur'
  | 'struktur'
  | 'penjelajah'
  | 'riwayat'
  | 'validasi'
  | 'tinjau';

interface InspectorSidebarProps {
  score: Score;
  activeCell: CellAddress;
  activeLayer: LayerNumber;
  selectionCount: number;
  selectionFilter: SelectionFilterState;
  past: HistoryEntry[];
  future: HistoryEntry[];
  issues: ValidationIssue[];
  snapshots: ScoreVersionSnapshot[];
  customPacks?: CustomNotationPack[];
  isOpen: boolean;
  isDrawer?: boolean;
  initialTab: InspectorTab;
  onClose: () => void;
  onUpdateScore: (patch: Partial<Score>, label?: string) => void;
  onRequestChangeLaras: (next: Laras) => void;
  onUpdateSelectedNoteProps: (patch: Partial<Token>) => void;
  onUpdateCellAkor?: (address: CellAddress, akor: string) => void;
  onOpenBiramaModal?: (scope: 'score' | 'section' | 'gatra', bagianIdx?: number) => void;
  onNudgeSelection: (dx: number, dy: number) => void;
  onTransformSelection: (kind: 'retrograde' | 'invert' | 'augment' | 'diminish') => void;
  onSwapLayers12: () => void;
  onRespaceReset: () => void;
  onSetGatraComment: (bagianIdx: number, instrumenIdx: number, gatraIdx: number, komentar: string) => void;
  onSaveSnapshot: (nama: string) => void;
  onRestoreSnapshot: (snap: ScoreVersionSnapshot) => void;
  onDeleteSnapshot: (snapId: string) => void;
  onSetSelectionFilter: (patch: Partial<SelectionFilterState>) => void;
  onSelectSimilar: (mode: 'derajat' | 'kolotomik') => void;
  onSelectAddress: (addr: CellAddress) => void;
  onJumpToHistory: (historyIndex: number) => void;
  onReorderInstrument: (bagianIdx: number, instrumenIdx: number, delta: -1 | 1) => void;
  onChangeInstrumentType: (
    bagianIdx: number,
    instrumenIdx: number,
    nextType: InstrumentType,
    catalogInstrumentId?: string
  ) => void;
  onOpenInstrumentPickerForTrack?: (bagianIdx: number, instrumenIdx: number) => void;
  onSetInstrumentNotation: (
    bagianIdx: number,
    instrumenIdx: number,
    mode?: InstrumentTrack['notasiTampil']
  ) => void;
  onUpdateInstrumentMidiConfig?: (
    bagianIdx: number,
    instrumenIdx: number,
    patch: Partial<NonNullable<InstrumentTrack['midiConfig']>>
  ) => void;
  onRemoveInstrument: (bagianIdx: number, instrumenIdx: number) => void;
  onUpdateSectionMeta: (bagianIdx: number, patch: Partial<ScoreSection>) => void;
  onMoveSection: (bagianIdx: number, delta: -1 | 1) => void;
  onUpdateInstrumentLabel: (bagianIdx: number, instrumenIdx: number, label: string) => void;
  onAddSection: (notasi?: 'kepatihan' | 'angka' | 'ganda') => void;
  onAutofillKolotomik: () => void;
  onRelocateSelaKolotomik: () => void;
  onSetGatraBarline?: (
    bagianIdx: number,
    instrumenIdx: number,
    gatraIdx: number,
    garisBarline: NonNullable<Gatra['garisBirama']>
  ) => void;
  onToggleFullBarRest?: (bagianIdx: number, instrumenIdx: number, gatraIdx: number) => void;
  onSetGatraTempo?: (
    bagianIdx: number,
    instrumenIdx: number,
    gatraIdx: number,
    tempoOverride?: number
  ) => void;
  onSetGatraOverrides?: (
    bagianIdx: number,
    instrumenIdx: number,
    gatraIdx: number,
    patch: {
      tempoOverride?: number;
      tempoIstilahOverride?: string;
      larasOverride?: Laras;
      pathetOverride?: Pathet;
      sistemNadaOverride?: SistemNada;
    }
  ) => void;
}

export function InspectorSidebar({
  score,
  activeCell,
  activeLayer,
  selectionCount,
  selectionFilter,
  past,
  issues,
  snapshots,
  customPacks = [],
  isOpen,
  isDrawer = false,
  initialTab,
  onClose,
  onUpdateScore,
  onRequestChangeLaras,
  onUpdateSelectedNoteProps,
  onUpdateCellAkor,
  onOpenBiramaModal,
  onNudgeSelection,
  onTransformSelection,
  onSwapLayers12,
  onRespaceReset,
  onSetGatraComment,
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  onSetSelectionFilter,
  onSelectSimilar,
  onSelectAddress,
  onJumpToHistory,
  onReorderInstrument,
  onChangeInstrumentType,
  onOpenInstrumentPickerForTrack,
  onSetInstrumentNotation,
  onUpdateInstrumentMidiConfig,
  onRemoveInstrument,
  onUpdateSectionMeta,
  onMoveSection,
  onUpdateInstrumentLabel,
  onAddSection,
  onAutofillKolotomik,
  onRelocateSelaKolotomik,
  onSetGatraBarline,
  onToggleFullBarRest,
  onSetGatraTempo,
  onSetGatraOverrides,
}: InspectorSidebarProps) {
  const [tab, setTab] = useState<InspectorTab>(initialTab);
  const [snapName, setSnapName] = useState('');
  const [explorerQuery, setExplorerQuery] = useState('');
  const [stackDeg, setStackDeg] = useState<1 | 2 | 3 | 4 | 5 | 6 | 7>(3);
  const [stackOct, setStackOct] = useState<-2 | -1 | 0 | 1 | 2>(0);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  if (!isOpen) return null;

  const currentSec = score.bagian[activeCell.bagianIdx];
  const currentInst = currentSec?.instrumen[activeCell.instrumenIdx];
  const currentGatra = currentInst?.gatra[activeCell.gatraIdx];
  const currentCell =
    activeCell.barisTangan === 'kiri' && currentGatra?.selKiri
      ? currentGatra.selKiri[activeCell.selIdx]
      : currentGatra?.sel[activeCell.selIdx];
  const currentToken = currentCell ? getCellToken(currentCell, activeLayer) : undefined;
  const ctx = resolveNotationContext(score, activeCell.bagianIdx, activeCell.instrumenIdx);
  const groupedInstruments = getInstrumentsByGroup();
  const activeCustomGlyph = currentToken?.customGlyph
    ? resolveCustomGlyph(currentToken.customGlyph, customPacks, score)
    : null;

  const primaryTabs: Array<{
    id: 'elemen' | 'struktur' | 'partitur' | 'validasi';
    label: string;
    active: boolean;
  }> = [
    { id: 'elemen', label: 'Seleksi', active: tab === 'elemen' },
    { id: 'struktur', label: 'Struktur', active: tab === 'struktur' || tab === 'penjelajah' },
    { id: 'partitur', label: 'Partitur', active: tab === 'partitur' },
    {
      id: 'validasi',
      label: issues.length > 0 ? `Cek (${issues.length})` : 'Cek & Riwayat',
      active: tab === 'validasi' || tab === 'riwayat' || tab === 'tinjau',
    },
  ];

  return (
    <aside
      className={`no-print ${
        isDrawer ? 'w-full h-full' : 'w-72 border-l border-[#E2E6EE] dark:border-[#1f355e]'
      } bg-white dark:bg-[#091224] flex flex-col overflow-hidden shrink-0 text-xs`}
    >
      <div className="px-3.5 py-2.5 border-b border-[#E2E6EE] dark:border-[#1f355e] flex items-center justify-between">
        <span className="font-semibold text-xs text-[#0F172A] dark:text-[#f1f5fb]">
          Inspektor
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup inspektor"
          className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg hover:bg-[#EEF1F6] dark:hover:bg-[#0f1c36]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 4 Tab Utama Inspektor */}
      <div className="px-3 py-2 border-b border-[#E2E6EE] dark:border-[#1f355e] shrink-0">
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#EEF1F6] dark:bg-[#0f1c36]">
          {primaryTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[32px] px-1.5 py-1 rounded-lg text-[11px] whitespace-nowrap truncate transition-colors ${
                t.active
                  ? 'bg-white dark:bg-[#091224] text-[#0F172A] dark:text-[#d4af37] font-semibold shadow-sm'
                  : 'text-[#526075] dark:text-[#9eb0ce] hover:text-[#0F172A] dark:hover:text-[#f1f5fb] font-medium'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {tab === 'elemen' && (
          <>
            <div className="rounded-lg bg-[#EEF1F6] dark:bg-[#0f1c36] p-2.5 space-y-1">
              <div className="font-semibold text-[11px]">
                Sel Aktif: Bagian {activeCell.bagianIdx + 1} • {ctx.terms.unitSingular}{' '}
                {activeCell.gatraIdx + 1} • {ctx.terms.beatLabel} {activeCell.selIdx + 1}
              </div>
              <div className="text-[11px] text-[#526075] dark:text-[#9eb0ce]">
                Lapisan L{activeLayer} • Seleksi: {selectionCount} sel ({ctx.isKepatihan ? 'Kepatihan' : 'Not Angka'})
              </div>
            </div>

            {onUpdateCellAkor && currentCell && (ctx.isAngka || Boolean(currentCell.simbolAkor)) && (
              <div className="space-y-1 border-b border-[#E2E6EE] dark:border-[#1f355e] pb-3">
                <label className="space-y-1 block">
                  <span className="text-[10px] font-semibold text-[#526075] dark:text-[#9eb0ce]">
                    Simbol Akor Sel (C, Am7, F/G)
                  </span>
                  <input
                    type="text"
                    value={currentCell.simbolAkor ?? ''}
                    onChange={(e) => onUpdateCellAkor(activeCell, e.target.value)}
                    placeholder="Contoh: C, Dm7, G7..."
                    className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] font-semibold"
                  />
                </label>
              </div>
            )}

            {currentToken && (
              <div className="space-y-2 border-b border-[#E2E6EE] dark:border-[#1f355e] pb-3">
                <span className="font-semibold text-[11px] block">Properti Token</span>

                {ctx.features.showTitikDanAkor &&
                  (currentToken.tipe === 'nada' ||
                    currentToken.tipe === 'sela' ||
                    currentToken.tipe === 'perpanjangan') && (
                    <label className="space-y-1 block">
                      <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                        Titik Pemanjang (Not Angka)
                      </span>
                      <select
                        value={String(currentToken.titik ?? 0)}
                        onChange={(e) => {
                          if (!e.target.value) {
                            onUpdateSelectedNoteProps({ titik: 0 });
                            return;
                          }
                          onUpdateSelectedNoteProps({
                            titik: Number(e.target.value) as 0 | 1 | 2,
                          });
                        }}
                        className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                      >
                        <option value="">Tidak memilih</option>
                        <option value="0">Tanpa titik (0)</option>
                        <option value="1">Satu titik (.) — 1½× durasi</option>
                        <option value="2">Dua titik (..) — 1¾× durasi</option>
                      </select>
                    </label>
                  )}

                {currentToken.tipe === 'nada' && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      {ctx.features.showAksidental && (
                        <>
                          <label className="space-y-1 block">
                            <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                              Kromatik
                            </span>
                            <select
                              value={currentToken.kromatik ?? ''}
                              onChange={(e) =>
                                onUpdateSelectedNoteProps({
                                  kromatik:
                                    !e.target.value || e.target.value === 'none'
                                      ? undefined
                                      : (e.target.value as 'naik' | 'turun' | 'pugar'),
                                })
                              }
                              className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                            >
                              <option value="">Tidak memilih</option>
                              <option value="none">Normal</option>
                              <option value="naik">/ Naik (+½)</option>
                              <option value="turun">\ Turun (-½)</option>
                              <option value="pugar">♮ Pugar (n)</option>
                            </select>
                          </label>
                          <label className="space-y-1 block">
                            <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                              Tuplet
                            </span>
                            <select
                              value={currentToken.tuplet ? String(currentToken.tuplet) : ''}
                              onChange={(e) =>
                                onUpdateSelectedNoteProps({
                                  tuplet:
                                    !e.target.value || e.target.value === 'none'
                                      ? undefined
                                      : (Number(e.target.value) as 3 | 5 | 6),
                                })
                              }
                              className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                            >
                              <option value="">Tidak memilih</option>
                              <option value="none">Baku</option>
                              <option value="3">Triplet (3)</option>
                              <option value="5">Quintuplet (5)</option>
                              <option value="6">Sextuplet (6)</option>
                            </select>
                          </label>
                        </>
                      )}
                      <label className="space-y-1 block">
                        <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                          Dinamik
                        </span>
                        <select
                          value={currentToken.dinamik ?? ''}
                          onChange={(e) =>
                            onUpdateSelectedNoteProps({
                              dinamik: (e.target.value || undefined) as DynamicMarking | undefined,
                            })
                          }
                          className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                        >
                          <option value="">Tidak memilih</option>
                          <option value="ppp">ppp (Sangat Amat Lembut)</option>
                          <option value="pp">pp (Sangat Lembut)</option>
                          <option value="p">p (Lembut)</option>
                          <option value="mp">mp (Agak Lembut)</option>
                          <option value="mf">mf (Agak Kuat)</option>
                          <option value="f">f (Kuat)</option>
                          <option value="ff">ff (Sangat Kuat)</option>
                          <option value="fff">fff (Sangat Amat Kuat)</option>
                          <option value="cresc">cresc.</option>
                          <option value="decresc">decresc.</option>
                        </select>
                      </label>
                      <label className="space-y-1 block">
                        <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                          Ekspresi / Artikulasi
                        </span>
                        <select
                          value={currentToken.ekspresi ?? ''}
                          onChange={(e) =>
                            onUpdateSelectedNoteProps({
                              ekspresi: (e.target.value || undefined) as
                                | ExpressionMarking
                                | undefined,
                            })
                          }
                          className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                        >
                          <option value="">Tidak memilih</option>
                          <option value="staccato">Staccato (•)</option>
                          <option value="staccatissimo">Staccatissimo (▾)</option>
                          <option value="tenuto">Tenuto (—)</option>
                          <option value="legato">Legato (⌒)</option>
                          <option value="accent">Accent (&gt;)</option>
                          <option value="marcato">Marcato (^)</option>
                          <option value="sforzando">Sforzando (sfz)</option>
                          <option value="pizzicato">Pizzicato (pizz.)</option>
                          <option value="tremolo">Tremolo (///)</option>
                          <option value="trill">Trill (tr)</option>
                          <option value="muted_pitet">Pitet / Redam (+)</option>
                          <option value="fermata">Fermata (𝄐)</option>
                          <option value="arpeggio">Arpeggio (〰)</option>
                        </select>
                      </label>
                    </div>

                    {currentToken.ekspresi === 'trill' && (
                      <label className="space-y-1 block">
                        <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                          Interval Trill
                        </span>
                        <select
                          value={String(currentToken.trillSemitones ?? 2)}
                          onChange={(e) => {
                            if (!e.target.value) return;
                            onUpdateSelectedNoteProps({
                              trillSemitones: Number(e.target.value) === 1 ? 1 : 2,
                            });
                          }}
                          className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                        >
                          <option value="">Tidak memilih</option>
                          <option value="2">Whole Step (2 semitone)</option>
                          <option value="1">Half Step (1 semitone)</option>
                        </select>
                      </label>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={Boolean(currentToken.legato)}
                          onChange={(e) =>
                            onUpdateSelectedNoteProps({ legato: e.target.checked })
                          }
                        />
                        <span>Legato (⌒)</span>
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={Boolean(currentToken.tie)}
                          onChange={(e) => onUpdateSelectedNoteProps({ tie: e.target.checked })}
                        />
                        <span>Tie / Sambung</span>
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={Boolean(currentToken.glissando)}
                          onChange={(e) =>
                            onUpdateSelectedNoteProps({ glissando: e.target.checked })
                          }
                        />
                        <span>Glissando / Portamento (⁄)</span>
                      </label>
                    </div>

                    {ctx.features.showTitikDanAkor && (
                      <div className="rounded border border-[#E2E6EE] dark:border-[#1f355e] p-2 space-y-1.5 bg-[#F5F7FA] dark:bg-[#0f1c36]">
                        <span className="text-[10px] font-semibold block">
                          Nada Bertumpuk / Akor Vertikal
                        </span>
                        {(currentToken.nadaTumpuk ?? []).map((st, sIdx) => (
                          <div
                            key={`${st.derajat}-${st.oktaf}-${sIdx}`}
                            className="flex items-center justify-between text-[11px] bg-white dark:bg-[#091224] px-2 py-0.5 rounded border border-[#E2E6EE] dark:border-[#1f355e]"
                          >
                            <span>
                              Nada {st.derajat} (Oktaf {st.oktaf >= 0 ? `+${st.oktaf}` : st.oktaf})
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateSelectedNoteProps({
                                  nadaTumpuk: (currentToken.nadaTumpuk ?? []).filter(
                                    (_, idx) => idx !== sIdx
                                  ),
                                })
                              }
                              className="text-[#DC2626] text-[10px] underline"
                            >
                              Hapus
                            </button>
                          </div>
                        ))}
                        <div className="instrument-track-header flex items-center gap-1 flex-wrap">
                          <select
                            value={stackDeg}
                            onChange={(e) => {
                              if (!e.target.value) return;
                              setStackDeg(Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6 | 7);
                            }}
                            className="px-1.5 py-0.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] text-[11px]"
                          >
                            <option value="">Tidak memilih</option>
                            {([1, 2, 3, 4, 5, 6, 7] as const).map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                          <select
                            value={stackOct}
                            onChange={(e) => {
                              if (e.target.value === '') return;
                              setStackOct(Number(e.target.value) as -2 | -1 | 0 | 1 | 2);
                            }}
                            className="px-1.5 py-0.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] text-[11px]"
                          >
                            <option value="">Tidak memilih</option>
                            <option value="-1">Oktaf -1</option>
                            <option value="0">Oktaf 0</option>
                            <option value="1">Oktaf +1</option>
                            <option value="2">Oktaf +2</option>
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSelectedNoteProps({
                                nadaTumpuk: [
                                  ...(currentToken.nadaTumpuk ?? []),
                                  { derajat: stackDeg, oktaf: stackOct },
                                ],
                              })
                            }
                            className="flex-1 px-2 py-0.5 rounded bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold text-[10px]"
                          >
                            + Tumpuk
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {currentToken.customGlyph && (
                  <div className="rounded border border-[#E2E6EE] dark:border-[#1f355e] p-2 flex items-center justify-between gap-2 bg-[#F5F7FA] dark:bg-[#0f1c36]">
                    <span className="text-[11px] truncate">
                      Ornamen: {activeCustomGlyph?.nama ?? currentToken.customGlyph.glyphId}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateSelectedNoteProps({ customGlyph: undefined })}
                      className="text-[10px] text-[#DC2626] underline shrink-0"
                    >
                      Lepas
                    </button>
                  </div>
                )}

                {ctx.features.showKolotomik && (
                  <label className="space-y-1 block">
                    <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                      Posisi Kolotomik
                    </span>
                    <select
                      value={currentToken.kolotomikPosisi ?? ''}
                      onChange={(e) =>
                        onUpdateSelectedNoteProps({
                          kolotomikPosisi: (e.target.value || undefined) as Token['kolotomikPosisi'],
                        })
                      }
                      className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                    >
                      <option value="">Tidak memilih</option>
                      <option value="atas">Di Atas Nada</option>
                      <option value="bawah">Di Bawah Nada</option>
                      <option value="lane">Lajur Kolotomik Khusus</option>
                    </select>
                  </label>
                )}

                <label className="space-y-1 block">
                  <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                    Catatan Elemen
                  </span>
                  <input
                    type="text"
                    value={currentToken.catatan ?? ''}
                    onChange={(e) =>
                      onUpdateSelectedNoteProps({ catatan: e.target.value || undefined })
                    }
                    placeholder="Catatan singkat..."
                    className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                  />
                </label>

                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(currentToken.ditandaiMerah)}
                    onChange={(e) =>
                      onUpdateSelectedNoteProps({ ditandaiMerah: e.target.checked })
                    }
                  />
                  <span>Tandai Merah (Sorotan Koreksi)</span>
                </label>
              </div>
            )}

            {currentGatra && (
              <div className="space-y-2 border-b border-[#E2E6EE] dark:border-[#1f355e] pb-3">
                <span className="font-semibold text-[11px] block">
                  {ctx.terms.unitSingular} #{activeCell.gatraIdx + 1}
                </span>
                {ctx.features.showGarisBiramaBarat && onSetGatraBarline && (
                  <label className="space-y-1 block">
                    <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                      Garis Birama
                    </span>
                    <select
                      value={currentGatra.garisBirama ?? 'tunggal'}
                      onChange={(e) => {
                        if (!e.target.value) return;
                        onSetGatraBarline(
                          activeCell.bagianIdx,
                          activeCell.instrumenIdx,
                          activeCell.gatraIdx,
                          e.target.value as NonNullable<Gatra['garisBirama']>
                        );
                      }}
                      className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                    >
                      <option value="">Tidak memilih</option>
                      <option value="tunggal">Tunggal ( | )</option>
                      <option value="ganda">Ganda Akhir ( || )</option>
                      <option value="ulang_buka">Ulang Buka ( |: )</option>
                      <option value="ulang_tutup">Ulang Tutup ( :| )</option>
                    </select>
                  </label>
                )}
                {ctx.features.showGarisBiramaBarat && onToggleFullBarRest && (
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={Boolean(currentGatra.istirahatPenuh)}
                      onChange={() =>
                        onToggleFullBarRest(
                          activeCell.bagianIdx,
                          activeCell.instrumenIdx,
                          activeCell.gatraIdx
                        )
                      }
                    />
                    <span>Istirahat Penuh ) 0 (</span>
                  </label>
                )}
                {(onSetGatraOverrides || onSetGatraTempo) && (
                  <label className="space-y-1 block">
                    <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                      Tempo Tengah Partitur (BPM)
                    </span>
                    <input
                      type="number"
                      min={10}
                      max={240}
                      value={currentGatra.tempoOverride ?? ''}
                      placeholder={`Ikut bagian/induk (${currentSec?.tempo ?? score.tempo})`}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const nextTempo = raw
                          ? Math.max(10, Math.min(240, Number(raw)))
                          : undefined;
                        if (onSetGatraOverrides) {
                          onSetGatraOverrides(
                            activeCell.bagianIdx,
                            activeCell.instrumenIdx,
                            activeCell.gatraIdx,
                            { tempoOverride: nextTempo }
                          );
                        } else {
                          onSetGatraTempo?.(
                            activeCell.bagianIdx,
                            activeCell.instrumenIdx,
                            activeCell.gatraIdx,
                            nextTempo
                          );
                        }
                      }}
                      className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] font-mono-tabular"
                    />
                  </label>
                )}
                {onSetGatraOverrides && score.notasi !== 'angka' && !ctx.isAngka && (
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1 block">
                      <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                        Laras Birama Ini
                      </span>
                      <select
                        value={currentGatra.larasOverride ?? ''}
                        onChange={(e) => {
                          const val = (e.target.value || undefined) as Laras | undefined;
                          onSetGatraOverrides(
                            activeCell.bagianIdx,
                            activeCell.instrumenIdx,
                            activeCell.gatraIdx,
                            {
                              larasOverride: val,
                              ...(val ? { sistemNadaOverride: val } : {}),
                            }
                          );
                        }}
                        className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                      >
                        <option value="">Tidak memilih</option>
                        <option value="pelog">Pélog</option>
                        <option value="slendro">Sléndro</option>
                      </select>
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                        Pathet Birama Ini
                      </span>
                      <select
                        value={currentGatra.pathetOverride ?? ''}
                        onChange={(e) =>
                          onSetGatraOverrides(
                            activeCell.bagianIdx,
                            activeCell.instrumenIdx,
                            activeCell.gatraIdx,
                            { pathetOverride: (e.target.value || undefined) as Pathet | undefined }
                          )
                        }
                        className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                      >
                        <option value="">Tidak memilih</option>
                        {KEPATIHAN_PATHET_BY_LARAS[
                          currentGatra.larasOverride ?? currentSec?.laras ?? score.laras
                        ].map((p) =>
                          p ? (
                            <option key={p} value={p}>
                              {PATHET_LABELS[p] ?? p}
                            </option>
                          ) : null
                        )}
                      </select>
                    </label>
                  </div>
                )}
              </div>
            )}

            {/* Geser Posisi Halus (Nudge) & Transformasi */}
            <div className="space-y-2 border-b border-[#E2E6EE] dark:border-[#1f355e] pb-3">
              <span className="font-semibold text-[11px] block">Posisi &amp; Transformasi Seleksi</span>
              <div className="grid grid-cols-4 gap-1">
                <button
                  type="button"
                  onClick={() => onNudgeSelection(-2, 0)}
                  className="py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]"
                >
                  ← 2px
                </button>
                <button
                  type="button"
                  onClick={() => onNudgeSelection(2, 0)}
                  className="py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]"
                >
                  2px →
                </button>
                <button
                  type="button"
                  onClick={() => onNudgeSelection(0, -2)}
                  className="py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]"
                >
                  ↑ 2px
                </button>
                <button
                  type="button"
                  onClick={() => onNudgeSelection(0, 2)}
                  className="py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]"
                >
                  ↓ 2px
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onTransformSelection('retrograde')}
                  className="py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]"
                >
                  Retrograde
                </button>
                <button
                  type="button"
                  onClick={() => onTransformSelection('invert')}
                  className="py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]"
                >
                  Inversi
                </button>
                <button
                  type="button"
                  onClick={onSwapLayers12}
                  className="py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]"
                >
                  <Layers className="w-3 h-3 inline mr-1" />
                  Tukar L1↔L2
                </button>
                <button
                  type="button"
                  onClick={onRespaceReset}
                  className="py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]"
                >
                  Reset Posisi
                </button>
              </div>
            </div>

            {/* Filter Seleksi & Seleksi Serupa */}
            <div className="space-y-2">
              <span className="font-semibold text-[11px] block">Seleksi Serupa &amp; Filter</span>
              <div className={ctx.isKepatihan ? 'grid grid-cols-2 gap-1.5' : 'grid grid-cols-1'}>
                <button
                  type="button"
                  onClick={() => onSelectSimilar('derajat')}
                  className="py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]"
                >
                  Nada Sama
                </button>
                {ctx.isKepatihan && (
                  <button
                    type="button"
                    onClick={() => onSelectSimilar('kolotomik')}
                    className="py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]"
                  >
                    Kolotomik Sama
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1 text-[11px]">
                {(Object.keys(selectionFilter) as Array<keyof SelectionFilterState>)
                  .filter((k) => (ctx.isAngka ? !['kolotomik', 'kendhang', 'rebab'].includes(k) : true))
                  .map((k) => (
                    <label key={k} className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={selectionFilter[k]}
                        onChange={(e) => onSetSelectionFilter({ [k]: e.target.checked })}
                      />
                      <span className="capitalize">
                        {ctx.isAngka && k === 'vokal' ? 'ekspresi' : k}
                      </span>
                    </label>
                  ))}
              </div>
            </div>
          </>
        )}

        {tab === 'partitur' && (
          <div className="space-y-2.5">
            <label className="space-y-1 block">
              <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                {score.notasi === 'kepatihan' ? 'Judul Gending' : 'Judul Lagu / Partitur'}
              </span>
              <input
                type="text"
                value={score.judul}
                onChange={(e) => onUpdateScore({ judul: e.target.value }, 'Ubah judul')}
                className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">Subjudul</span>
              <input
                type="text"
                value={score.subjudul ?? ''}
                onChange={(e) =>
                  onUpdateScore({ subjudul: e.target.value || undefined }, 'Ubah subjudul')
                }
                placeholder="Keterangan singkat..."
                className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">Sumber / Naskah</span>
              <input
                type="text"
                value={score.sumber ?? ''}
                onChange={(e) => onUpdateScore({ sumber: e.target.value }, 'Ubah sumber')}
                className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                {score.notasi === 'angka' ? 'Tangga Nada' : 'Sistem Nada'}
              </span>
              <select
                value={getEffectiveSistemNada(score)}
                onChange={(e) => {
                  if (!e.target.value) return;
                  const next = e.target.value as SistemNada;
                  onUpdateScore({ sistemNada: next }, 'Ubah sistem nada');
                  if (next === 'slendro' || next === 'pelog') {
                    onRequestChangeLaras(next);
                  }
                }}
                className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
              >
                <option value="">Tidak memilih</option>
                {score.notasi !== 'kepatihan' && (
                  <>
                    <option value="diatonis_umum">Diatonik Mayor (12-TET)</option>
                    <option value="diatonis_minor">Diatonik Minor Asli</option>
                    <option value="pentatonik_mayor">Pentatonik Mayor</option>
                    <option value="pentatonik_minor">Pentatonik Minor</option>
                  </>
                )}
                {score.notasi !== 'angka' && (
                  <>
                    <option value="slendro">Laras Sléndro</option>
                    <option value="pelog">Laras Pélog</option>
                  </>
                )}
                <option value="kustom">
                  {score.notasi === 'angka' ? 'Bebas / Embat Kustom' : 'Embat Kustom'}
                </option>
              </select>
            </label>
            {score.notasi !== 'angka' && (
              <>
                <label className="space-y-1 block">
                  <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">Bĕntùk Gending</span>
                  <select
                    value={score.bentukGendhing.nama ?? ''}
                    onChange={(e) => {
                      const nama = e.target.value;
                      if (!nama) {
                        onUpdateScore(
                          { bentukGendhing: { ...score.bentukGendhing, nama: undefined } },
                          'Kosongkan bentuk gendhing'
                        );
                        return;
                      }
                      const presetMap: Record<
                        string,
                        { gatraPerKenong: number; gatraPerKempul: number; gatraPerKethuk: number }
                      > = {
                        Lancaran: { gatraPerKenong: 1, gatraPerKempul: 1, gatraPerKethuk: 1 },
                        Ketawang: { gatraPerKenong: 2, gatraPerKempul: 2, gatraPerKethuk: 1 },
                        Ladrang: { gatraPerKenong: 2, gatraPerKempul: 2, gatraPerKethuk: 1 },
                        Gendhing: { gatraPerKenong: 4, gatraPerKempul: 0, gatraPerKethuk: 2 },
                        Bubaran: { gatraPerKenong: 1, gatraPerKempul: 1, gatraPerKethuk: 1 },
                        Srepegan: { gatraPerKenong: 1, gatraPerKempul: 1, gatraPerKethuk: 1 },
                      };
                      const cfg = presetMap[nama] ?? score.bentukGendhing;
                      onUpdateScore({ bentukGendhing: { nama, ...cfg } }, 'Ubah bentuk gendhing');
                    }}
                    className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                  >
                    <option value="">Tidak memilih</option>
                    <option value="Lancaran">Lancaran</option>
                    <option value="Ketawang">Kĕtawang</option>
                    <option value="Ladrang">Ladrang</option>
                    <option value="Gendhing">Gĕndhing</option>
                    <option value="Bubaran">Bubaran</option>
                    <option value="Srepegan">Srĕpĕgan</option>
                  </select>
                </label>
                <label className="space-y-1 block">
                  <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">Laras Induk</span>
                  <select
                    value={score.laras}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      onRequestChangeLaras(e.target.value as Laras);
                    }}
                    className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                  >
                    <option value="">Tidak memilih</option>
                    <option value="slendro">Sléndro</option>
                    <option value="pelog">Pélog</option>
                  </select>
                </label>
                <div className="space-y-1">
                  <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce] block">
                    Pathet Campuran Partitur
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {(['lima', 'nem', 'barang', 'sanga', 'manyura', 'bem'] as const).map((p) => {
                      const currentList =
                        score.pathetCampuran && score.pathetCampuran.length > 0
                          ? score.pathetCampuran
                          : score.pathet
                          ? [score.pathet]
                          : [];
                      const active = currentList.includes(p);
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => {
                            const next = active
                              ? currentList.filter((x) => x !== p)
                              : [...currentList, p];
                            onUpdateScore(
                              { pathetCampuran: next, pathet: next[0] ?? '' },
                              'Ubah pathet campuran'
                            );
                          }}
                          className={`px-2 py-0.5 rounded border text-[10px] font-medium ${
                            active
                              ? 'bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] border-[#18181B] dark:border-[#d4af37]'
                              : 'border-[#E2E6EE] dark:border-[#1f355e]'
                          }`}
                        >
                          {PATHET_LABELS[p]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
            <label className="space-y-1 block">
              <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                {score.notasi === 'kepatihan' ? 'Pangripta / Komposer' : 'Komposer / Pengarang'}
              </span>
              <input
                type="text"
                value={score.pengarang ?? ''}
                onChange={(e) => onUpdateScore({ pengarang: e.target.value }, 'Ubah pengarang')}
                className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                {score.notasi === 'kepatihan' ? 'Penulis Cakepan' : 'Penulis Lirik'}
              </span>
              <input
                type="text"
                value={score.penulisLirik ?? ''}
                onChange={(e) => onUpdateScore({ penulisLirik: e.target.value || undefined }, 'Ubah penulis lirik')}
                className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">Arranger (Penata Musik)</span>
              <input
                type="text"
                value={score.arranger ?? ''}
                onChange={(e) => onUpdateScore({ arranger: e.target.value || undefined }, 'Ubah arranger')}
                className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">Hak Cipta (Copyright)</span>
              <input
                type="text"
                value={score.hakCipta ?? ''}
                onChange={(e) => onUpdateScore({ hakCipta: e.target.value || undefined }, 'Ubah hak cipta')}
                className="w-full px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
              />
            </label>

            {onOpenBiramaModal && score.notasi !== 'kepatihan' && (
              <button
                type="button"
                onClick={() => onOpenBiramaModal('score')}
                className="w-full py-1.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] font-semibold"
              >
                Birama Manual ({formatTimeSignatureLabel(resolveEffectiveSectionTimeSignature(score))})
              </button>
            )}

            {score.notasi !== 'angka' && (
              <>
                <div className="space-y-1.5 pt-1 text-[11px]">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={score.aturanUkiran?.tampilkanHeaderPathet ?? true}
                      onChange={(e) =>
                        onUpdateScore(
                          {
                            aturanUkiran: {
                              ...DEFAULT_ENGRAVING_RULES,
                              ...(score.aturanUkiran ?? {}),
                              tampilkanHeaderPathet: e.target.checked,
                            },
                          },
                          'Ubah tampilan header pathet'
                        )
                      }
                    />
                    <span>Tampilkan Header Pathet &amp; Irama</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={score.aturanUkiran?.tampilkanKreditFont ?? true}
                      onChange={(e) =>
                        onUpdateScore(
                          {
                            aturanUkiran: {
                              ...DEFAULT_ENGRAVING_RULES,
                              ...(score.aturanUkiran ?? {}),
                              tampilkanKreditFont: e.target.checked,
                            },
                          },
                          'Ubah tampilan kredit font'
                        )
                      }
                    />
                    <span>Tampilkan Kredit Font Kridhamardawa</span>
                  </label>
                </div>

                <div className="pt-2 border-t border-[#E2E6EE] dark:border-[#1f355e] space-y-1.5">
                  <button
                    type="button"
                    onClick={onAutofillKolotomik}
                    className="w-full py-1.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] font-medium"
                  >
                    Isi Kolotomik Sesuai Bĕntùk
                  </button>
                  <button
                    type="button"
                    onClick={onRelocateSelaKolotomik}
                    className="w-full py-1.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] font-medium"
                  >
                    Pindahkan Kolotomik dari Sela
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {(tab === 'struktur' || tab === 'penjelajah') && (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#EEF1F6] dark:bg-[#0f1c36] mb-2">
            <button
              type="button"
              onClick={() => setTab('struktur')}
              className={`min-h-[30px] rounded-md text-[11px] transition-colors ${
                tab === 'struktur'
                  ? 'bg-white dark:bg-[#091224] text-[#0F172A] dark:text-[#d4af37] font-semibold shadow-sm'
                  : 'text-[#526075] dark:text-[#9eb0ce]'
              }`}
            >
              Kelola Track
            </button>
            <button
              type="button"
              onClick={() => setTab('penjelajah')}
              className={`min-h-[30px] rounded-md text-[11px] transition-colors ${
                tab === 'penjelajah'
                  ? 'bg-white dark:bg-[#091224] text-[#0F172A] dark:text-[#d4af37] font-semibold shadow-sm'
                  : 'text-[#526075] dark:text-[#9eb0ce]'
              }`}
            >
              Pohon Navigasi
            </button>
          </div>
        )}

        {tab === 'struktur' && (
          <div className="space-y-3">
            {ctx.isBlendScore ? (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onAddSection('kepatihan')}
                  className="py-1.5 px-2 rounded bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold inline-flex items-center justify-center gap-1 text-[11px]"
                >
                  <Plus className="w-3 h-3" />
                  <span>Bag. Kepatihan</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAddSection('angka')}
                  className="py-1.5 px-2 rounded border border-[#18181B] dark:border-[#d4af37] text-[#18181B] dark:text-[#d4af37] font-semibold inline-flex items-center justify-center gap-1 text-[11px]"
                >
                  <Plus className="w-3 h-3" />
                  <span>Bag. Angka</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onAddSection()}
                className="w-full py-1.5 rounded bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold inline-flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Bagian Baru</span>
              </button>
            )}
            {score.bagian.map((sec, bi) => {
              const secNotasi = resolveSectionNotation(score, sec);
              return (
              <div
                key={sec.id}
                className="rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] p-2.5 space-y-2"
              >
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={sec.label}
                    onChange={(e) => onUpdateSectionMeta(bi, { label: e.target.value })}
                    aria-label={`Nama bagian ${bi + 1}`}
                    title="Tulis nama bagian secara bebas, misalnya Buka atau Intro"
                    className="flex-1 px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] font-semibold"
                  />
                  <button
                    type="button"
                    disabled={bi === 0}
                    onClick={() => onMoveSection(bi, -1)}
                    className="p-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] disabled:opacity-30"
                    title="Naikkan bagian"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={bi === score.bagian.length - 1}
                    onClick={() => onMoveSection(bi, 1)}
                    className="p-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] disabled:opacity-30"
                    title="Turunkan bagian"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1 text-[10px]">
                  {ctx.isBlendScore && (
                    <select
                      value={sec.notasi ?? ''}
                      onChange={(e) =>
                        onUpdateSectionMeta(bi, {
                          notasi: (e.target.value || undefined) as ScoreSection['notasi'],
                        })
                      }
                      className="px-1.5 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                      title="Notasi khusus bagian ini"
                    >
                      <option value="">Tidak memilih</option>
                      <option value="kepatihan">Kepatihan</option>
                      <option value="angka">Not Angka</option>
                      <option value="ganda">Ganda</option>
                    </select>
                  )}
                  <select
                    value={sec.sistemNada ?? ''}
                    onChange={(e) =>
                      onUpdateSectionMeta(bi, {
                        sistemNada: (e.target.value || undefined) as SistemNada | undefined,
                      })
                    }
                    className="px-1.5 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                  >
                    <option value="">Tidak memilih</option>
                    {(secNotasi !== 'kepatihan' || ctx.isBlendScore) && (
                      <>
                        <option value="diatonis_umum">Diatonik Mayor</option>
                        <option value="diatonis_minor">Diatonik Minor</option>
                        <option value="pentatonik_mayor">Pentatonik Mayor</option>
                        <option value="pentatonik_minor">Pentatonik Minor</option>
                      </>
                    )}
                    {(secNotasi !== 'angka' || ctx.isBlendScore) && (
                      <>
                        <option value="slendro">Sléndro</option>
                        <option value="pelog">Pélog</option>
                      </>
                    )}
                    <option value="kustom">Embat Kustom</option>
                  </select>
                  <input
                    type="number"
                    min={10}
                    max={240}
                    value={sec.tempo ?? ''}
                    placeholder={secNotasi === 'kepatihan' ? `Laju (${score.tempo})` : `Tempo (${score.tempo} BPM)`}
                    onChange={(e) =>
                      onUpdateSectionMeta(bi, {
                        tempo: e.target.value ? Math.max(10, Math.min(240, Number(e.target.value))) : undefined,
                      })
                    }
                    className="px-1.5 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] font-mono-tabular"
                    title={secNotasi === 'kepatihan' ? 'Laju khusus bagian' : 'Tempo khusus bagian (BPM)'}
                  />
                  {onOpenBiramaModal && secNotasi !== 'kepatihan' && (
                    <button
                      type="button"
                      onClick={() => onOpenBiramaModal('section', bi)}
                      className="px-1.5 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] truncate"
                    >
                      Birama:{' '}
                      {sec.biramaOverride
                        ? formatTimeSignatureLabel(sec.biramaOverride)
                        : 'Ikut Induk'}
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  {sec.instrumen.map((ins, ii) => {
                    const mc = ins.midiConfig ?? createDefaultMidiConfig(ins.jenis);
                    return (
                      <div
                        key={ins.id}
                        className="rounded bg-[#F5F7FA] dark:bg-[#0f1c36] p-2 space-y-1.5"
                      >
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={ins.label}
                            onChange={(e) => onUpdateInstrumentLabel(bi, ii, e.target.value)}
                            aria-label={`Nama instrumen ${ins.label}`}
                            title="Tulis nama instrumen secara bebas"
                            className="instrument-name-input flex-1 min-w-[150px] min-h-[44px] px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] text-[11px]"
                          />
                          <button
                            type="button"
                            disabled={ii === 0}
                            onClick={() => onReorderInstrument(bi, ii, -1)}
                            aria-label={`Naikkan instrumen ${ins.label}`}
                            title="Naikkan posisi instrumen"
                            className="instrument-action-button min-h-[44px] min-w-[44px] p-1 inline-flex items-center justify-center border border-[#E2E6EE] dark:border-[#1f355e] rounded disabled:opacity-30"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={ii === sec.instrumen.length - 1}
                            onClick={() => onReorderInstrument(bi, ii, 1)}
                            aria-label={`Turunkan instrumen ${ins.label}`}
                            title="Turunkan posisi instrumen"
                            className="instrument-action-button min-h-[44px] min-w-[44px] p-1 inline-flex items-center justify-center border border-[#E2E6EE] dark:border-[#1f355e] rounded disabled:opacity-30"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          {sec.instrumen.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onRemoveInstrument(bi, ii)}
                              className="instrument-action-button min-h-[44px] min-w-[44px] p-1 inline-flex items-center justify-center text-[#DC2626]"
                              title="Hapus instrumen"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <select
                            value={ins.jenis}
                            onChange={(e) => {
                              if (!e.target.value) return;
                              onChangeInstrumentType(bi, ii, e.target.value as InstrumentType);
                            }}
                            className="flex-1 px-1.5 py-0.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] text-[10px]"
                          >
                            <option value="">Tidak memilih</option>
                            {groupedInstruments.map((grp) => (
                              <optgroup key={grp.group} label={grp.group}>
                                {grp.items.map((item) => (
                                  <option key={item.id} value={item.id}>
                                    {item.label}
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                          </select>
                          {onOpenInstrumentPickerForTrack && (
                            <button
                              type="button"
                              onClick={() => onOpenInstrumentPickerForTrack(bi, ii)}
                              title="Buka pemilih instrumen lengkap untuk track ini"
                              className="px-1.5 py-0.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] hover:border-[#18181B] dark:hover:border-[#d4af37] text-[10px] font-medium shrink-0"
                            >
                              Katalog
                            </button>
                          )}
                          <select
                            value={ins.notasiTampil ?? ''}
                            onChange={(e) =>
                              onSetInstrumentNotation(
                                bi,
                                ii,
                                (e.target.value || undefined) as InstrumentTrack['notasiTampil']
                              )
                            }
                            className="px-1.5 py-0.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] text-[10px]"
                          >
                            <option value="">Tidak memilih</option>
                            <option value="kepatihan">Kepatihan</option>
                            <option value="angka">Angka</option>
                            <option value="ganda">Ganda</option>
                          </select>
                        </div>
                        {ins.catalogInstrumentId && CATALOG_BY_ID[ins.catalogInstrumentId] && (
                          <div className="text-[9px] text-[#526075] dark:text-[#9eb0ce] flex items-center justify-between gap-1 px-0.5">
                            <span className="truncate">
                              Katalog Audio: {CATALOG_BY_ID[ins.catalogInstrumentId].name}
                            </span>
                            <span className="font-mono-tabular shrink-0">
                              {CATALOG_BY_ID[ins.catalogInstrumentId].timbreProfile}
                            </span>
                          </div>
                        )}
                        {onUpdateInstrumentMidiConfig && (
                          <div className="grid grid-cols-3 gap-1 text-[9px] text-[#526075] dark:text-[#9eb0ce]">
                            <label className="space-y-0.5">
                              <span>GM Prog</span>
                              <input
                                type="number"
                                min={0}
                                max={127}
                                value={mc.gmProgram}
                                onChange={(e) =>
                                  onUpdateInstrumentMidiConfig(bi, ii, {
                                    gmProgram: Math.max(0, Math.min(127, Number(e.target.value) || 0)),
                                  })
                                }
                                className="w-full px-1 py-0.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] font-mono-tabular"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <span>MIDI Ch</span>
                              <input
                                type="number"
                                min={1}
                                max={16}
                                value={(mc.midiChannel ?? 0) + 1}
                                onChange={(e) =>
                                  onUpdateInstrumentMidiConfig(bi, ii, {
                                    midiChannel: Math.max(
                                      0,
                                      Math.min(15, (Number(e.target.value) || 1) - 1)
                                    ),
                                  })
                                }
                                className="w-full px-1 py-0.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] font-mono-tabular"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <span>Oktaf</span>
                              <input
                                type="number"
                                min={-2}
                                max={2}
                                value={mc.octaveTranspose}
                                onChange={(e) =>
                                  onUpdateInstrumentMidiConfig(bi, ii, {
                                    octaveTranspose: Math.max(
                                      -2,
                                      Math.min(2, Number(e.target.value) || 0)
                                    ),
                                  })
                                }
                                className="w-full px-1 py-0.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] font-mono-tabular"
                              />
                            </label>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              );
            })}
          </div>
        )}

        {tab === 'penjelajah' && (
          <div className="space-y-2">
            <input
              type="text"
              value={explorerQuery}
              onChange={(e) => setExplorerQuery(e.target.value)}
              placeholder="Saring bagian / instrumen..."
              className="w-full px-2 py-1.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
            {score.bagian.map((sec, bi) => {
              if (
                explorerQuery.trim() &&
                !sec.label.toLowerCase().includes(explorerQuery.trim().toLowerCase()) &&
                !sec.instrumen.some((i) =>
                  i.label.toLowerCase().includes(explorerQuery.trim().toLowerCase())
                )
              ) {
                return null;
              }
              const secNotasi = resolveSectionNotation(score, sec);
              const unitWord = secNotasi === 'angka' ? 'birama' : 'gatra';
              const unitShort = secNotasi === 'angka' ? 'b' : 'g';
              return (
                <div key={sec.id} className="space-y-1">
                  <button
                    type="button"
                    onClick={() =>
                      onSelectAddress({
                        bagianIdx: bi,
                        instrumenIdx: 0,
                        gatraIdx: 0,
                        selIdx: 0,
                        barisTangan: 'kanan',
                      })
                    }
                    className="w-full text-left font-semibold px-2 py-1 rounded bg-[#EEF1F6] dark:bg-[#0f1c36]"
                  >
                    {sec.label} ({sec.instrumen[0]?.gatra.length ?? 0} {unitWord})
                  </button>
                  <div className="pl-3 space-y-1">
                    {sec.instrumen.map((ins, ii) => (
                      <button
                        key={ins.id}
                        type="button"
                        onClick={() =>
                          onSelectAddress({
                            bagianIdx: bi,
                            instrumenIdx: ii,
                            gatraIdx: 0,
                            selIdx: 0,
                            barisTangan: 'kanan',
                          })
                        }
                        className="w-full text-left px-2 py-1 rounded hover:bg-[#EEF1F6] dark:hover:bg-[#0f1c36] flex items-center justify-between"
                      >
                        <span>{ins.label}</span>
                        <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                          {ins.gatra.length}
                          {unitShort}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {(tab === 'riwayat' || tab === 'validasi' || tab === 'tinjau') && (
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#EEF1F6] dark:bg-[#0f1c36] mb-2">
            <button
              type="button"
              onClick={() => setTab('validasi')}
              className={`min-h-[30px] rounded-md text-[11px] transition-colors ${
                tab === 'validasi'
                  ? 'bg-white dark:bg-[#091224] text-[#0F172A] dark:text-[#d4af37] font-semibold shadow-sm'
                  : 'text-[#526075] dark:text-[#9eb0ce]'
              }`}
            >
              Validasi ({issues.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('riwayat')}
              className={`min-h-[30px] rounded-md text-[11px] transition-colors ${
                tab === 'riwayat'
                  ? 'bg-white dark:bg-[#091224] text-[#0F172A] dark:text-[#d4af37] font-semibold shadow-sm'
                  : 'text-[#526075] dark:text-[#9eb0ce]'
              }`}
            >
              Riwayat ({past.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('tinjau')}
              className={`min-h-[30px] rounded-md text-[11px] transition-colors ${
                tab === 'tinjau'
                  ? 'bg-white dark:bg-[#091224] text-[#0F172A] dark:text-[#d4af37] font-semibold shadow-sm'
                  : 'text-[#526075] dark:text-[#9eb0ce]'
              }`}
            >
              Tinjau
            </button>
          </div>
        )}

        {tab === 'riwayat' && (
          <div className="space-y-1.5">
            {past.length === 0 ? (
              <p className="text-[#526075] dark:text-[#9eb0ce]">
                Belum ada riwayat perubahan pada sesi ini.
              </p>
            ) : (
              [...past].reverse().map((entry, revIdx) => {
                const realIdx = past.length - 1 - revIdx;
                return (
                  <button
                    key={`${realIdx}-${entry.label}`}
                    type="button"
                    onClick={() => onJumpToHistory(realIdx)}
                    className="w-full text-left px-2.5 py-1.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] flex items-center gap-2"
                  >
                    <History className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    <span className="truncate flex-1">{entry.label}</span>
                  </button>
                );
              })
            )}
          </div>
        )}

        {tab === 'validasi' && (
          <div className="space-y-2">
            {issues.length === 0 ? (
              <div className="rounded-lg border border-[#15803D]/40 bg-[#15803D]/10 p-3 flex items-center gap-2 text-[#15803D] dark:text-[#7CC79A]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Partitur rapi — tidak ada galat atau peringatan.</span>
              </div>
            ) : (
              issues.map((iss) => (
                <button
                  key={iss.id}
                  type="button"
                  onClick={() => onSelectAddress(iss.lokasi)}
                  className={`w-full text-left rounded-lg border p-2.5 space-y-1 ${
                    iss.tingkat === 'galat'
                      ? 'border-[#DC2626]/50 bg-[#DC2626]/10 text-[#DC2626] dark:text-[#F08A80]'
                      : 'border-[#B45309]/40 bg-[#B45309]/10 text-[#B45309] dark:text-[#F0C070]'
                  }`}
                >
                  <div className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{iss.tingkat === 'galat' ? 'Galat' : 'Peringatan'}</span>
                  </div>
                  <p className="text-[11px] leading-snug">{iss.pesan}</p>
                </button>
              ))
            )}
          </div>
        )}

        {tab === 'tinjau' && (
          <div className="space-y-3">
            {/* Komentar Gatra / Birama Aktif */}
            <div className="space-y-1.5 border-b border-[#E2E6EE] dark:border-[#1f355e] pb-3">
              <span className="font-semibold text-[11px] flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5" />
                <span>
                  Catatan {ctx.terms.unitSingular} #{activeCell.gatraIdx + 1}
                </span>
              </span>
              <textarea
                rows={2}
                value={currentGatra?.komentar ?? ''}
                onChange={(e) =>
                  onSetGatraComment(
                    activeCell.bagianIdx,
                    activeCell.instrumenIdx,
                    activeCell.gatraIdx,
                    e.target.value
                  )
                }
                placeholder={`Tambahkan catatan latihan untuk ${ctx.terms.unitPluralLower} ini...`}
                className="w-full px-2 py-1.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
              />
            </div>

            {/* Snapshot Versi */}
            <div className="space-y-2">
              <span className="font-semibold text-[11px] flex items-center gap-1">
                <Camera className="w-3.5 h-3.5" />
                <span>Snapshot Versi Partitur</span>
              </span>
              <div className="flex gap-1">
                <input
                  type="text"
                  value={snapName}
                  onChange={(e) => setSnapName(e.target.value)}
                  placeholder="Nama versi..."
                  className="flex-1 px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                />
                <button
                  type="button"
                  onClick={() => {
                    onSaveSnapshot(
                      snapName.trim() || `Snapshot ${new Date().toLocaleTimeString('id-ID')}`
                    );
                    setSnapName('');
                  }}
                  className="px-2.5 py-1 rounded bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
                >
                  Simpan
                </button>
              </div>
              {snapshots.length === 0 ? (
                <p className="text-[11px] text-[#526075] dark:text-[#9eb0ce]">
                  Belum ada snapshot untuk partitur ini.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {snapshots.map((sn) => (
                    <div
                      key={sn.id}
                      className="rounded border border-[#E2E6EE] dark:border-[#1f355e] p-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-medium truncate">{sn.nama}</div>
                        <div className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                          {new Date(sn.dibuatPada).toLocaleString('id-ID')}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onRestoreSnapshot(sn)}
                          title="Pulihkan snapshot ini"
                          className="p-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]"
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSnapshot(sn.id)}
                          title="Hapus snapshot"
                          className="p-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] text-[#DC2626]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
