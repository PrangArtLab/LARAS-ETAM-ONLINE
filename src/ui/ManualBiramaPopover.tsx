import React, { useState } from 'react';
import { Clock, RotateCcw, X } from 'lucide-react';
import { TimeSignatureMode, TimeSignatureSpec } from '../model/types';
import {
  DEFAULT_TIME_SIGNATURE,
  formatTimeSignatureLabel,
  getDefaultBeatGrouping,
  getExpectedCellCount,
  getMetronomeAccentPattern,
} from '../model/timeSignature';

interface ManualBiramaPopoverProps {
  scope: 'score' | 'section' | 'gatra';
  initialSpec: TimeSignatureSpec;
  hasOverride?: boolean;
  onApply: (spec: TimeSignatureSpec, resizeGatra: boolean) => void;
  onClearOverride?: () => void;
  onClose: () => void;
}

const QUICK_BIRAMA_PRESETS: Array<{ label: string; spec: TimeSignatureSpec }> = [
  {
    label: '4/4 (Kepatihan 4 Ketuk)',
    spec: {
      mode: 'terukur',
      pembilang: 4,
      penyebut: 4,
      pengelompokanKetuk: [4],
      tampilkanSimbol: 'angka',
    },
  },
  {
    label: '2/4 (Lancaran / Mars)',
    spec: {
      mode: 'terukur',
      pembilang: 2,
      penyebut: 4,
      pengelompokanKetuk: [2],
      tampilkanSimbol: 'angka',
    },
  },
  {
    label: '3/4 (Waltz / Lagu)',
    spec: {
      mode: 'terukur',
      pembilang: 3,
      penyebut: 4,
      pengelompokanKetuk: [3],
      tampilkanSimbol: 'angka',
    },
  },
  {
    label: '6/8 (3+3)',
    spec: {
      mode: 'terukur',
      pembilang: 6,
      penyebut: 8,
      pengelompokanKetuk: [3, 3],
      tampilkanSimbol: 'angka',
    },
  },
  {
    label: '5/8 (3+2)',
    spec: {
      mode: 'kombinasi',
      pembilang: 5,
      penyebut: 8,
      pengelompokanKetuk: [3, 2],
      tampilkanSimbol: 'angka',
    },
  },
  {
    label: '7/8 (2+2+3)',
    spec: {
      mode: 'kombinasi',
      pembilang: 7,
      penyebut: 8,
      pengelompokanKetuk: [2, 2, 3],
      tampilkanSimbol: 'angka',
    },
  },
  {
    label: '9/8 (2+2+2+3)',
    spec: {
      mode: 'kombinasi',
      pembilang: 9,
      penyebut: 8,
      pengelompokanKetuk: [2, 2, 2, 3],
      tampilkanSimbol: 'angka',
    },
  },
  {
    label: 'Bebas (Senandung / Recitatif)',
    spec: {
      mode: 'bebas',
      pembilang: 4,
      penyebut: 4,
      pengelompokanKetuk: [4],
      tampilkanSimbol: 'angka',
    },
  },
];

export function ManualBiramaPopover({
  scope,
  initialSpec,
  hasOverride,
  onApply,
  onClearOverride,
  onClose,
}: ManualBiramaPopoverProps) {
  const [spec, setSpec] = useState<TimeSignatureSpec>(() => ({
    ...DEFAULT_TIME_SIGNATURE,
    ...initialSpec,
    pengelompokanKetuk: initialSpec.pengelompokanKetuk
      ? [...initialSpec.pengelompokanKetuk]
      : getDefaultBeatGrouping(initialSpec.pembilang, initialSpec.penyebut),
  }));
  const [groupText, setGroupText] = useState<string>(() =>
    (spec.pengelompokanKetuk ?? [spec.pembilang]).join('+')
  );
  const [resizeGatra, setResizeGatra] = useState(true);

  const scopeTitle =
    scope === 'gatra'
      ? 'Birama Gatra Aktif (Polimetrik)'
      : scope === 'section'
      ? 'Birama Bagian Aktif'
      : 'Birama Baku Partitur';

  const updatePembilangOrPenyebut = (nextNum: number, nextDen: 1 | 2 | 4 | 8 | 16) => {
    const clampedNum = Math.max(1, Math.min(32, nextNum || 1));
    const defaultGrp = getDefaultBeatGrouping(clampedNum, nextDen);
    setSpec((prev) => ({
      ...prev,
      pembilang: clampedNum,
      penyebut: nextDen,
      pengelompokanKetuk: defaultGrp,
    }));
    setGroupText(defaultGrp.join('+'));
  };

  const handleGroupTextChange = (val: string) => {
    setGroupText(val);
    const nums = val
      .split(/[\s+,]+/)
      .map((x) => Number(x.trim()))
      .filter((n) => Number.isFinite(n) && n > 0 && n <= 32);
    if (nums.length > 0) {
      setSpec((prev) => ({ ...prev, pengelompokanKetuk: nums }));
    }
  };

  const accents = getMetronomeAccentPattern(spec);
  const expectedCells = getExpectedCellCount(spec);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onApply(spec, resizeGatra);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pengaturan Birama Manual dan Polimetrik"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] shadow-2xl p-5 space-y-4 text-xs"
      >
        <div className="flex items-center justify-between border-b border-[#E2E6EE] dark:border-[#1f355e] pb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#18181B] dark:text-[#d4af37]" />
            <div>
              <h2 className="font-display text-base font-bold">{scopeTitle}</h2>
              <p className="text-[11px] text-[#526075] dark:text-[#9eb0ce]">
                Atur ketukan terukur, kombinasi ganjil, atau birama bebas beserta aksen metronom.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan birama"
            className="p-1 rounded hover:bg-[#EEF1F6] dark:hover:bg-[#0f1c36]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Preset Cepat */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-[#526075] dark:text-[#9eb0ce] block">
            Templat Birama Cepat
          </span>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_BIRAMA_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setSpec(p.spec);
                  setGroupText((p.spec.pengelompokanKetuk ?? [p.spec.pembilang]).join('+'));
                }}
                className="px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] bg-[#F5F7FA] dark:bg-[#0f1c36] text-[11px]"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mode & Nilai */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="space-y-1 block">
            <span className="font-medium">Mode Ketukan</span>
            <select
              value={spec.mode}
              onChange={(e) => {
                if (!e.target.value) return;
                setSpec((prev) => ({
                  ...prev,
                  mode: e.target.value as TimeSignatureMode,
                }));
              }}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            >
              <option value="">Tidak memilih</option>
              <option value="terukur">Terukur Baku</option>
              <option value="kombinasi">Kombinasi / Ganjil</option>
              <option value="bebas">Bebas (Free Meter)</option>
            </select>
          </label>

          <label className="space-y-1 block">
            <span className="font-medium">Pembilang (1–32)</span>
            <input
              type="number"
              min={1}
              max={32}
              disabled={spec.mode === 'bebas'}
              value={spec.pembilang}
              onChange={(e) => updatePembilangOrPenyebut(Number(e.target.value), spec.penyebut)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] font-mono-tabular disabled:opacity-45"
            />
          </label>

          <label className="space-y-1 block">
            <span className="font-medium">Penyebut (Nilai Ketuk)</span>
            <select
              disabled={spec.mode === 'bebas'}
              value={spec.penyebut}
              onChange={(e) => {
                if (!e.target.value) return;
                updatePembilangOrPenyebut(
                  spec.pembilang,
                  Number(e.target.value) as 1 | 2 | 4 | 8 | 16
                );
              }}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] font-mono-tabular disabled:opacity-45"
            >
              <option value="">Tidak memilih</option>
              <option value={1}>1 (Utuh)</option>
              <option value={2}>2 (Setengah)</option>
              <option value={4}>4 (Seperempat)</option>
              <option value={8}>8 (Seperdelapan)</option>
              <option value={16}>16 (Seperenambelas)</option>
            </select>
          </label>
        </div>

        {/* Pengelompokan Ketuk & Simbol Tampil */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1 block">
            <span className="font-medium">Pengelompokan Ketukan (Beaming &amp; Aksen)</span>
            <input
              type="text"
              disabled={spec.mode === 'bebas'}
              value={groupText}
              onChange={(e) => handleGroupTextChange(e.target.value)}
              placeholder="Contoh: 3+2+2"
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] font-mono-tabular disabled:opacity-45"
            />
          </label>

          <label className="space-y-1 block">
            <span className="font-medium">Tampilan Simbol</span>
            <select
              value={spec.tampilkanSimbol ?? 'angka'}
              onChange={(e) => {
                if (!e.target.value) return;
                setSpec((prev) => ({
                  ...prev,
                  tampilkanSimbol: e.target.value as TimeSignatureSpec['tampilkanSimbol'],
                }));
              }}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            >
              <option value="">Tidak memilih</option>
              <option value="angka">Angka ({spec.pembilang}/{spec.penyebut})</option>
              <option value="common_C">Common Time (C)</option>
              <option value="cut_C">Cut Time (₵)</option>
              <option value="tersembunyi">Tersembunyi di Kanvas</option>
            </select>
          </label>
        </div>

        {/* Pratinjau Pola Aksen & Jumlah Sel */}
        <div className="rounded-xl bg-[#F5F7FA] dark:bg-[#0f1c36] border border-[#E2E6EE] dark:border-[#1f355e] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold">
              Pratinjau: <span className="font-mono-tabular">{formatTimeSignatureLabel(spec)}</span>
            </span>
            <span className="text-[11px] font-mono-tabular text-[#526075] dark:text-[#9eb0ce]">
              {spec.mode === 'bebas'
                ? 'Ketukan per gatra fleksibel (+K/-K)'
                : `${expectedCells} sel per gatra`}
            </span>
          </div>
          {spec.mode !== 'bebas' && (
            <div className="flex flex-wrap gap-1">
              {accents.map((lvl, idx) => (
                <span
                  key={idx}
                  className={`w-6 h-6 rounded flex items-center justify-center font-mono-tabular text-[11px] font-bold ${
                    lvl === 'strong'
                      ? 'bg-[#18181B] text-white dark:bg-[#d4af37] dark:text-[#050a14]'
                      : lvl === 'medium'
                      ? 'bg-[#18181B]/25 text-[#18181B] dark:text-[#d4af37]'
                      : 'bg-white dark:bg-[#091224] border border-[#E2E6EE] dark:border-[#1f355e] text-[#526075]'
                  }`}
                  title={`Ketuk ${idx + 1}: aksen ${
                    lvl === 'strong' ? 'kuat' : lvl === 'medium' ? 'sedang' : 'lemah'
                  }`}
                >
                  {idx + 1}
                </span>
              ))}
            </div>
          )}
        </div>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={resizeGatra}
            onChange={(e) => setResizeGatra(e.target.checked)}
          />
          <span>Sesuaikan otomatis jumlah kolom ketukan pada gatra yang terpengaruh</span>
        </label>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E2E6EE] dark:border-[#1f355e]">
          <div>
            {scope !== 'score' && hasOverride && onClearOverride && (
              <button
                type="button"
                onClick={() => {
                  onClearOverride();
                  onClose();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] text-[#DC2626] hover:bg-[#DC2626]/10"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Ikut Induk</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
            >
              Terapkan Birama
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
