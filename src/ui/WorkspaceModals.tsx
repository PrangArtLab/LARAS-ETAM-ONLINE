import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Cloud,
  Copy,
  FileText,
  Keyboard,
  Play,
  Printer,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  Cell,
  CellAddress,
  EditorShortcutMap,
  MotifItem,
  Score,
} from '../model/types';
import { SavedMacro } from '../editor/macros';
import { resolveNotationContext } from '../model/notationContext';
import { PAPER_OPTIONS } from '../model/paper';
import { createDefaultEngravingRules } from '../model/migration';
import { parseClipboardNotasi } from '../notasi/conversion';
import { formatShortcutForOS } from '../notasi/platform';

export interface CommandItem {
  id: string;
  label: string;
  kategori: string;
  shortcut?: string;
  run: () => void;
}

/* 1. CommandSearchModal */
export function CommandSearchModal({
  commands,
  onClose,
}: {
  commands: CommandItem[];
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) || c.kategori.toLowerCase().includes(q)
    );
  }, [commands, query]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian Perintah Cepat"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-start justify-center pt-20 p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] shadow-2xl overflow-hidden text-xs">
        <div className="px-4 py-3 border-b border-[#E2E6EE] dark:border-[#1f355e] flex items-center gap-2">
          <Search className="w-4 h-4 text-[#526075]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ketik perintah, fitur, atau pintasan..."
            className="flex-1 bg-transparent focus:outline-none text-sm"
          />
          <button type="button" onClick={onClose} aria-label="Tutup pencarian perintah">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-80 overflow-y-auto divide-y divide-[#E2E6EE]/40 dark:divide-[#1f355e]/40">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-[#526075] dark:text-[#9eb0ce]">
              Tidak ada perintah yang cocok.
            </div>
          ) : (
            filtered.map((cmd) => (
              <button
                key={cmd.id}
                type="button"
                onClick={() => {
                  onClose();
                  cmd.run();
                }}
                className="w-full px-4 py-2.5 text-left hover:bg-[#EEF1F6] dark:hover:bg-[#0f1c36] flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-semibold">{cmd.label}</div>
                  <div className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                    {cmd.kategori}
                  </div>
                </div>
                {cmd.shortcut && (
                  <kbd className="px-2 py-0.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] font-mono-tabular text-[10px]">
                    {formatShortcutForOS(cmd.shortcut)}
                  </kbd>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* 2. FindReplaceModal */
export function FindReplaceModal({
  score,
  onJumpToCell,
  onReplaceModifier,
  onClose,
}: {
  score: Score;
  onJumpToCell: (addr: CellAddress) => void;
  onReplaceModifier: (fromMod: string, toMod: string, onlyActive: boolean) => void;
  onClose: () => void;
}) {
  const [pattern, setPattern] = useState('');
  const [fromMod, setFromMod] = useState('J');
  const [toMod, setToMod] = useState('K');
  const [onlyActive, setOnlyActive] = useState(false);

  const matches = useMemo(() => {
    const tokens = pattern
      .trim()
      .split(/\s+/)
      .filter((x) => /^[1-7]$/.test(x))
      .map(Number);
    if (tokens.length === 0) return [];
    const found: Array<{ label: string; address: CellAddress }> = [];

    score.bagian.forEach((sec, bi) => {
      sec.instrumen.forEach((ins, ii) => {
        const flat: Array<{ deg: number | null; addr: CellAddress }> = [];
        ins.gatra.forEach((g, gi) => {
          g.sel.forEach((c, si) => {
            const t = c.lapisan?.[1];
            flat.push({
              deg: t?.tipe === 'nada' ? (t.derajat ?? null) : null,
              addr: { bagianIdx: bi, instrumenIdx: ii, gatraIdx: gi, selIdx: si, barisTangan: 'kanan' },
            });
          });
        });
        for (let i = 0; i <= flat.length - tokens.length; i += 1) {
          let ok = true;
          for (let j = 0; j < tokens.length; j += 1) {
            if (flat[i + j].deg !== tokens[j]) {
              ok = false;
              break;
            }
          }
          if (ok) {
            found.push({
              label: `${sec.label} • ${ins.label} • Gatra ${flat[i].addr.gatraIdx + 1} K${flat[i].addr.selIdx + 1}`,
              address: flat[i].addr,
            });
          }
        }
      });
    });
    return found.slice(0, 40);
  }, [score, pattern]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cari Pola Nada dan Ganti Simbol"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 shadow-2xl space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-[#E2E6EE] dark:border-[#1f355e] pb-3">
          <h2 className="font-display text-lg font-bold">Cari Pola Nada &amp; Ganti Modifikator</h2>
          <button type="button" onClick={onClose} aria-label="Tutup cari dan ganti">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <label className="block space-y-1">
            <span className="font-semibold">Cari Deret Angka Nada (pisahkan spasi)</span>
            <input
              type="text"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              placeholder="Contoh: 3 5 6 5"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
          </label>
          {matches.length > 0 && (
            <div className="max-h-36 overflow-y-auto rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] divide-y divide-[#E2E6EE]/40 dark:divide-[#1f355e]/40">
              {matches.map((m, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onJumpToCell(m.address)}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#EEF1F6] dark:hover:bg-[#0f1c36] flex items-center justify-between"
                >
                  <span>{m.label}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-[#E2E6EE] dark:border-[#1f355e] space-y-2.5">
          <span className="font-semibold block">Ganti Modifikator Massal</span>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 block">
              <span>Dari Modifikator</span>
              <input
                type="text"
                value={fromMod}
                onChange={(e) => setFromMod(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
              />
            </label>
            <label className="space-y-1 block">
              <span>Menjadi</span>
              <input
                type="text"
                value={toMod}
                onChange={(e) => setToMod(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
              />
            </label>
          </div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={onlyActive}
              onChange={(e) => setOnlyActive(e.target.checked)}
            />
            <span>Hanya pada bagian aktif</span>
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                onReplaceModifier(fromMod.trim(), toMod.trim(), onlyActive);
                onClose();
              }}
              className="px-4 py-2 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
            >
              Ganti Semua
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* 3. GotoGatraModal */
export function GotoGatraModal({
  score,
  initialBagianIdx,
  onGo,
  onClose,
}: {
  score: Score;
  initialBagianIdx: number;
  onGo: (bagianIdx: number, gatraIdx: number) => void;
  onClose: () => void;
}) {
  const [bagianIdx, setBagianIdx] = useState(initialBagianIdx);
  const [gatraNum, setGatraNum] = useState(1);
  const maxGatra = score.bagian[bagianIdx]?.instrumen[0]?.gatra.length ?? 1;
  const unitLabel = resolveNotationContext(score, bagianIdx).terms.unitSingular;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pergi ke ${unitLabel}`}
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onGo(bagianIdx, Math.max(0, Math.min(maxGatra - 1, gatraNum - 1)));
          onClose();
        }}
        className="w-full max-w-sm rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 shadow-2xl space-y-3 text-xs"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Pergi ke {unitLabel}</h2>
          <button type="button" onClick={onClose} aria-label={`Tutup pergi ke ${unitLabel.toLowerCase()}`}>
            <X className="w-4 h-4" />
          </button>
        </div>
        <label className="block space-y-1">
          <span>Bagian</span>
          <select
            value={bagianIdx}
            onChange={(e) => {
              if (e.target.value === '') return;
              setBagianIdx(Number(e.target.value));
            }}
            className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
          >
            <option value="">Tidak memilih</option>
            {score.bagian.map((b, i) => (
              <option key={b.id} value={i}>
                {b.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span>Nomor {unitLabel} (1 – {maxGatra})</span>
          <input
            type="number"
            min={1}
            max={maxGatra}
            value={gatraNum}
            autoFocus
            onChange={(e) => setGatraNum(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
          />
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e]"
          >
            Batal
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
          >
            Lompat
          </button>
        </div>
      </form>
    </div>
  );
}

/* 4. ClipboardImportModal */
export function ClipboardImportModal({
  score,
  onInsertCells,
  onClose,
}: {
  score: Score;
  onInsertCells: (cells: Cell[]) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState('3 5 6 5 | 2 3 5 6 | n2 p3 . g1');
  const parsed = useMemo(() => parseClipboardNotasi(text, score.laras), [text, score.laras]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tempel Teks Notasi"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 shadow-2xl space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Tempel Teks Notasi Kepatihan / Angka</h2>
          <button type="button" onClick={onClose} aria-label="Tutup tempel teks">
            <X className="w-4 h-4" />
          </button>
        </div>
        <textarea
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Contoh: 3 5 6 5 | n2 1 6 5 | . 3 2 g1"
          className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] font-mono-tabular"
        />
        <div className="text-[11px] text-[#526075] dark:text-[#9eb0ce]">
          Terdeteksi <strong>{parsed.cells.length}</strong> sel nada/sela.
          {parsed.unrecognizedTokens.length > 0 && (
            <span className="text-[#B45309] dark:text-[#F0C070]">
              {' '}
              Token tidak dikenal: {parsed.unrecognizedTokens.join(', ')}
            </span>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e]"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={parsed.cells.length === 0}
            onClick={() => {
              onInsertCells(parsed.cells);
              onClose();
            }}
            className="px-4 py-1.5 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold disabled:opacity-40"
          >
            Sisipkan ke Partitur
          </button>
        </div>
      </div>
    </div>
  );
}

/* 5. MotifLibraryModal */
export function MotifLibraryModal({
  motifs,
  onSaveCurrentGatraAsMotif,
  onInsertMotif,
  onDeleteMotif,
  onClose,
}: {
  motifs: MotifItem[];
  onSaveCurrentGatraAsMotif: (nama: string) => void;
  onInsertMotif: (motif: MotifItem) => void;
  onDeleteMotif: (id: string) => void;
  onClose: () => void;
}) {
  const [nama, setNama] = useState('');
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pustaka Motif Cengkok dan Sekaran"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 shadow-2xl space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#18181B] dark:text-[#d4af37]" />
            <span>Pustaka Motif &amp; Cèngkok</span>
          </h2>
          <button type="button" onClick={onClose} aria-label="Tutup pustaka motif">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Nama cèngkok dari gatra aktif..."
            className="flex-1 px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
          />
          <button
            type="button"
            onClick={() => {
              onSaveCurrentGatraAsMotif(nama.trim() || 'Cèngkok Baru');
              setNama('');
            }}
            className="px-3.5 py-2 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
          >
            Simpan Gatra Aktif
          </button>
        </div>

        <div className="max-h-64 overflow-y-auto space-y-2">
          {motifs.length === 0 ? (
            <p className="text-center py-6 text-[#526075] dark:text-[#9eb0ce]">
              Belum ada motif tersimpan.
            </p>
          ) : (
            motifs.map((m) => (
              <div
                key={m.id}
                className="rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] p-3 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-semibold">{m.nama}</div>
                  <div className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                    Laras {m.laras}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onInsertMotif(m);
                      onClose();
                    }}
                    className="px-2.5 py-1 rounded bg-[#18181B] text-white font-semibold"
                  >
                    Sisipkan
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMotif(m.id)}
                    className="p-1 text-[#DC2626]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* 6. ShortcutsModal */
export function ShortcutsModal({
  shortcuts,
  onUpdateShortcuts,
  onClose,
}: {
  shortcuts: EditorShortcutMap;
  onUpdateShortcuts: (next: EditorShortcutMap) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<EditorShortcutMap>(shortcuts);
  const labels: Array<[keyof EditorShortcutMap, string]> = [
    ['save', 'Simpan Partitur'],
    ['print', 'Pratinjau / Pencarian Perintah'],
    ['findReplace', 'Cari & Ganti'],
    ['gotoGatra', 'Pergi ke Gatra'],
    ['focusMode', 'Mode Fokus'],
    ['playPause', 'Putar / Jeda'],
    ['stop', 'Hentikan Putar'],
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kustomisasi Pintasan Papan Ketik"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 shadow-2xl space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[#18181B] dark:text-[#d4af37]" />
            <span>Pintasan Papan Ketik</span>
          </h2>
          <button type="button" onClick={onClose} aria-label="Tutup pintasan">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          {labels.map(([key, lbl]) => (
            <label key={key} className="flex items-center justify-between gap-2">
              <span>{lbl}</span>
              <input
                type="text"
                value={draft[key]}
                onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                className="w-36 px-2.5 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] font-mono-tabular text-right"
              />
            </label>
          ))}
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateShortcuts(draft);
              onClose();
            }}
            className="px-4 py-1.5 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
          >
            Simpan Pintasan
          </button>
        </div>
      </div>
    </div>
  );
}

/* 7. PrintPreviewModal */
export function PrintPreviewModal({
  score,
  onUpdatePaper,
  onPrintNow,
  onClose,
}: {
  score: Score;
  onUpdatePaper: (patch: Partial<Score>) => void;
  onPrintNow: () => void;
  onClose: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau Cetak dan Pengaturan Kertas"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 shadow-2xl space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold flex items-center gap-2">
            <Printer className="w-4 h-4 text-[#18181B] dark:text-[#d4af37]" />
            <span>Tata Letak Cetak &amp; PDF</span>
          </h2>
          <button type="button" onClick={onClose} aria-label="Tutup pratinjau cetak">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 block">
            <span>Ukuran Kertas</span>
              <select
              value={score.kertas}
              onChange={(e) => {
                if (!e.target.value) return;
                onUpdatePaper({ kertas: e.target.value as Score['kertas'] });
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            >
              <option value="">Tidak memilih</option>
              {PAPER_OPTIONS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 block">
            <span>Orientasi</span>
            <select
              value={score.orientasi ?? 'portrait'}
              onChange={(e) => {
                if (!e.target.value) return;
                onUpdatePaper({ orientasi: e.target.value as 'portrait' | 'landscape' });
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            >
              <option value="">Tidak memilih</option>
              <option value="portrait">Potret</option>
              <option value="landscape">Lanskap</option>
            </select>
          </label>
          <label className="space-y-1 block">
            <span>Margin Cetak (mm)</span>
            <input
              type="number"
              min={8}
              max={30}
              value={score.marginMm ?? 15}
              onChange={(e) => onUpdatePaper({ marginMm: Number(e.target.value) || 15 })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
          </label>
          <label className="space-y-1 block">
            <span>Gatra per Baris</span>
            <input
              type="number"
              min={2}
              max={8}
              value={score.gatraPerBaris}
              onChange={(e) =>
                onUpdatePaper({
                  gatraPerBaris: Math.max(2, Math.min(8, Number(e.target.value) || 4)),
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-2 pt-2 border-t border-[#E2E6EE] dark:border-[#1f355e]">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={score.aturanUkiran?.tampilkanTandaBirama !== false}
              onChange={(e) =>
                onUpdatePaper({
                  aturanUkiran: {
                    ...(score.aturanUkiran ?? createDefaultEngravingRules()),
                    tampilkanTandaBirama: e.target.checked,
                  },
                })
              }
            />
            <span>Tampilkan Tanda Birama di Lembar / Cetak</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={score.aturanUkiran?.tampilkanTempoPadaSheet !== false}
              onChange={(e) =>
                onUpdatePaper({
                  aturanUkiran: {
                    ...(score.aturanUkiran ?? createDefaultEngravingRules()),
                    tampilkanTempoPadaSheet: e.target.checked,
                  },
                })
              }
            />
            <span>Tampilkan Kecepatan / Tempo di Lembar / Cetak</span>
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e]"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onPrintNow();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak / Simpan PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* 8. MacroModal */
export function MacroModal({
  macros,
  onPlayMacro,
  onDeleteMacro,
  onClose,
}: {
  macros: SavedMacro[];
  onPlayMacro: (m: SavedMacro) => void;
  onDeleteMacro: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Daftar Makro"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 shadow-2xl space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#18181B] dark:text-[#d4af37]" />
            <span>Daftar Makro Tersimpan</span>
          </h2>
          <button type="button" onClick={onClose} aria-label="Tutup daftar makro">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-64 overflow-y-auto space-y-2">
          {macros.length === 0 ? (
            <p className="text-center py-6 text-[#526075] dark:text-[#9eb0ce]">
              Belum ada makro terekam. Gunakan tombol &ldquo;Rekam Makro&rdquo; pada tab Alat.
            </p>
          ) : (
            macros.map((m) => (
              <div
                key={m.id}
                className="rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] p-3 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-semibold">{m.nama}</div>
                  <div className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                    {m.steps.length} langkah
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onPlayMacro(m);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#18181B] text-white font-semibold"
                  >
                    <Play className="w-3 h-3" />
                    <span>Jalankan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMacro(m.id)}
                    className="p-1 text-[#DC2626]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* 9. InsertTextModal */
export function InsertTextModal({
  jenis,
  onSave,
  onClose,
}: {
  jenis: 'staf' | 'sistem';
  onSave: (isi: string) => void;
  onClose: () => void;
}) {
  const [isi, setIsi] = useState('');
  const quickTexts =
    jenis === 'sistem'
      ? ['Andhĕgan', 'Suwuk', 'Sĕsĕg', 'Tamban', 'Irama II', 'Umpak', 'Ngelik']
      : ['Alus', 'Cèngkok', 'Pin', 'Gembyang', 'Kempyung'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sisipkan Teks Partitur"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(isi.trim());
          onClose();
        }}
        className="w-full max-w-md rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 shadow-2xl space-y-3 text-xs"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">
            {jenis === 'sistem'
              ? 'Sisipkan Teks Sistem / Tanda Tempo'
              : 'Sisipkan Teks Instrumen / Ekspresi'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Tutup sisip teks">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {quickTexts.map((qt) => (
            <button
              key={qt}
              type="button"
              onClick={() => setIsi(qt)}
              className="px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]"
            >
              {qt}
            </button>
          ))}
        </div>
        <input
          type="text"
          autoFocus
          value={isi}
          onChange={(e) => setIsi(e.target.value)}
          placeholder="Tulis teks penanda di sel aktif..."
          className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e]"
          >
            Batal
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
          >
            Terapkan
          </button>
        </div>
      </form>
    </div>
  );
}

/* 10. ConflictModal */
export function ConflictModal({
  cloudTitle,
  onLoadCloudVersion,
  onSaveLocalAsCopy,
}: {
  cloudTitle: string;
  onLoadCloudVersion: () => void;
  onSaveLocalAsCopy: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Konflik Sinkronisasi Cloud"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 shadow-2xl space-y-4 text-xs">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="w-5 h-5 text-[#B45309] dark:text-[#F0C070] shrink-0" />
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold">Pembaruan Cloud Terdeteksi</h2>
            <p className="text-[#526075] dark:text-[#9eb0ce]">
              Partitur <strong>{cloudTitle}</strong> diperbarui di perangkat lain saat Anda sedang
              menyunting. Pilih versi yang ingin digunakan:
            </p>
          </div>
        </div>
        <div className="space-y-2">
          <button
            type="button"
            onClick={onLoadCloudVersion}
            className="w-full py-2.5 px-3 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold flex items-center justify-center gap-1.5"
          >
            <Cloud className="w-4 h-4" />
            <span>Muat Versi Cloud Terbaru</span>
          </button>
          <button
            type="button"
            onClick={onSaveLocalAsCopy}
            className="w-full py-2.5 px-3 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] font-semibold flex items-center justify-center gap-1.5"
          >
            <Copy className="w-4 h-4" />
            <span>Simpan Suntingan Lokal sebagai Salinan Baru</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* 11. GuestImportModal */
export function GuestImportModal({
  guestCount,
  onImportAll,
  onSkip,
}: {
  guestCount: number;
  onImportAll: () => void;
  onSkip: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Impor Proyek Tamu ke Akun Cloud"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 shadow-2xl space-y-4 text-xs">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold">
            Simpan {guestCount} Proyek Tamu ke Cloud?
          </h2>
          <p className="text-[#526075] dark:text-[#9eb0ce]">
            Ditemukan proyek lokal yang dibuat sebelum Anda masuk. Impor ke akun cloud agar dapat
            diakses lintas perangkat.
          </p>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onSkip}
            className="px-3.5 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e]"
          >
            Nanti Saja
          </button>
          <button
            type="button"
            onClick={onImportAll}
            className="px-4 py-2 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
          >
            Impor Semua ke Cloud
          </button>
        </div>
      </div>
    </div>
  );
}

/* 12. TourOverlay */
const TOUR_STEPS = [
  {
    judul: 'Selamat Datang di Laras Etam',
    isi: 'Gunakan bilah Pita Alat di atas untuk memilih mode Notasi Kepatihan atau Not Angka, mengatur tata letak kertas, dan menyunting gatra.',
  },
  {
    judul: 'Input Cepat Papan Ketik & Palet Kiri',
    isi: 'Tekan tombol 1–7 untuk oktaf tengah, q–u untuk oktaf tinggi (Alit), atau !–& untuk oktaf rendah (Agĕng). Gunakan t/n/p/g untuk kolotomik.',
  },
  {
    judul: 'Putar Audio & Kalibrasi Embat',
    isi: 'Tekan Shift+Spasi untuk mendengarkan gending langsung dengan laras Sléndro/Pélog terkalibrasi, serta buka Mixer untuk mengatur volume 8 instrumen.',
  },
];

export function TourOverlay({
  step,
  onNext,
  onClose,
}: {
  step: number;
  onNext: () => void;
  onClose: () => void;
}) {
  const cur = TOUR_STEPS[step] ?? TOUR_STEPS[TOUR_STEPS.length - 1];
  const isLast = step >= TOUR_STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tur Pengenalan Singkat"
      className="no-print fixed bottom-20 right-6 z-50 w-80 rounded-2xl border border-[#18181B] dark:border-[#d4af37] bg-white dark:bg-[#091224] p-4 shadow-2xl space-y-3 text-xs"
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#18181B] dark:text-[#d4af37]">
          Tur Singkat ({Math.min(step + 1, TOUR_STEPS.length)}/{TOUR_STEPS.length})
        </span>
        <button type="button" onClick={onClose} aria-label="Lewati tur">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <h3 className="font-display text-base font-bold">{cur.judul}</h3>
      <p className="text-[#526075] dark:text-[#9eb0ce] leading-relaxed">{cur.isi}</p>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e]"
        >
          Selesai
        </button>
        {!isLast && (
          <button
            type="button"
            onClick={onNext}
            className="px-3.5 py-1.5 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
          >
            Lanjut
          </button>
        )}
      </div>
    </div>
  );
}

/* Jaga unused import React/FileText bersih */
void React;
void FileText;
void useRef;
