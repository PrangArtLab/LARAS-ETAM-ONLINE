import { useState } from 'react';
import { RotateCcw, Sliders, X } from 'lucide-react';
import { EditorPreferences, EngravingRules, Score } from '../model/types';
import { createDefaultEngravingRules } from '../model/migration';
import { resolveNotationContext } from '../model/notationContext';

interface EngravingHouseStyleModalProps {
  score: Score;
  prefs: EditorPreferences;
  onUpdateScore: (patch: Partial<Score>, label?: string) => void;
  onUpdatePrefs: (patch: Partial<EditorPreferences>) => void;
  onNotify: (type: 'info' | 'warning' | 'error', message: string) => void;
  onClose: () => void;
}

export function EngravingHouseStyleModal({
  score,
  prefs,
  onUpdateScore,
  onUpdatePrefs,
  onNotify,
  onClose,
}: EngravingHouseStyleModalProps) {
  const ctx = resolveNotationContext(score);
  const showAngkaTypography = score.notasi !== 'kepatihan';
  const showKepatihanTypography = score.notasi !== 'angka';
  const unitLabel = ctx.isBlendScore ? 'Gatra / Birama' : ctx.terms.unitSingular;

  const [rules, setRules] = useState<EngravingRules>(() => ({
    ...createDefaultEngravingRules(),
    ...(score.aturanUkiran ?? {}),
  }));
  const [gatraPerBaris, setGatraPerBaris] = useState(score.gatraPerBaris);

  const handleSave = () => {
    onUpdateScore(
      {
        aturanUkiran: rules,
        gatraPerBaris: Math.max(2, Math.min(8, gatraPerBaris || 4)),
      },
      'Perbarui aturan ukiran & house style'
    );
    onNotify('info', 'Aturan ukiran dan gaya cetak partitur berhasil diterapkan.');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Aturan Ukiran dan House Style"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-xl rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 shadow-2xl space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-[#E2E6EE] dark:border-[#1f355e] pb-3">
          <h2 className="font-display text-lg font-bold flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#18181B] dark:text-[#d4af37]" />
            <span>Aturan Ukiran (Engraving Rules) &amp; Gaya Rumah</span>
          </h2>
          <button type="button" onClick={onClose} aria-label="Tutup aturan ukiran">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1 block">
            <span>{unitLabel} per Baris</span>
            <input
              type="number"
              min={2}
              max={8}
              value={gatraPerBaris}
              onChange={(e) => setGatraPerBaris(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
          </label>

          <label className="space-y-1 block">
            <span>Tinggi Garis {ctx.terms.vocalText} / Teks</span>
            <select
              value={rules.lineHeightMode}
              onChange={(e) => {
                if (!e.target.value) return;
                setRules({ ...rules, lineHeightMode: e.target.value as EngravingRules['lineHeightMode'] });
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            >
              <option value="">Tidak memilih</option>
              <option value="otomatis">Otomatis</option>
              <option value="0.7">Rapat (0.7)</option>
              <option value="0.8">Sedang (0.8)</option>
              <option value="1.0">Lega (1.0)</option>
            </select>
          </label>

          <label className="space-y-1 block">
            <span>Jarak Antar Baris (px)</span>
            <input
              type="number"
              min={6}
              max={40}
              value={rules.jarakAntarBarisPx}
              onChange={(e) =>
                setRules({ ...rules, jarakAntarBarisPx: Number(e.target.value) || 14 })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
          </label>

          <label className="space-y-1 block">
            <span>Jarak Antar Sistem (px)</span>
            <input
              type="number"
              min={10}
              max={60}
              value={rules.jarakAntarSistemPx}
              onChange={(e) =>
                setRules({ ...rules, jarakAntarSistemPx: Number(e.target.value) || 22 })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
          </label>

          <label className="space-y-1 block">
            <span>Jenis Huruf Judul Cetak</span>
            <select
              value={rules.fontJudul}
              onChange={(e) => {
                if (!e.target.value) return;
                setRules({ ...rules, fontJudul: e.target.value as 'serif' | 'sans' });
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            >
              <option value="">Tidak memilih</option>
              <option value="serif">Klasik Serif (Cormorant Garamond)</option>
              <option value="sans">Modern Sans (Plus Jakarta Sans)</option>
            </select>
          </label>

          <label className="space-y-1 block">
            <span>Jarak Minimum Simbol (px)</span>
            <input
              type="number"
              min={2}
              max={20}
              value={rules.jarakMinSimbolPx}
              onChange={(e) =>
                setRules({ ...rules, jarakMinSimbolPx: Number(e.target.value) || 6 })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
          </label>

          {showAngkaTypography && (
            <>
              <label className="space-y-1 block">
                <span>Posisi Garis Durasi (Not Angka)</span>
                <select
                  value={prefs.posisiGarisDurasi ?? 'bawah'}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    onUpdatePrefs({ posisiGarisDurasi: e.target.value as 'bawah' | 'atas' });
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                >
                  <option value="">Tidak memilih</option>
                  <option value="bawah">Di Bawah Nada (Standar)</option>
                  <option value="atas">Di Atas Nada</option>
                </select>
              </label>

              <label className="space-y-1 block">
                <span>Gaya Oktaf (Not Angka)</span>
                <select
                  value={prefs.gayaOktaf ?? 'titik'}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    onUpdatePrefs({ gayaOktaf: e.target.value as 'titik' | 'garis' });
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                >
                  <option value="">Tidak memilih</option>
                  <option value="titik">Titik (•)</option>
                  <option value="garis">Garis Horizontal (ˉ / ˍ)</option>
                </select>
              </label>

              <label className="space-y-1 block sm:col-span-2">
                <span>Ukuran Huruf Notasi (Not Angka)</span>
                <select
                  value={prefs.ukuranHurufNotasi ?? 'sedang'}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    onUpdatePrefs({
                      ukuranHurufNotasi: e.target.value as 'kecil' | 'sedang' | 'besar',
                    });
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                >
                  <option value="">Tidak memilih</option>
                  <option value="kecil">Kecil</option>
                  <option value="sedang">Sedang (Standar)</option>
                  <option value="besar">Besar</option>
                </select>
              </label>
            </>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#E2E6EE] dark:border-[#1f355e]">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={rules.tampilkanTandaBirama !== false}
              onChange={(e) => setRules({ ...rules, tampilkanTandaBirama: e.target.checked })}
            />
            <span>Tampilkan Tanda Birama di Lembar</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={rules.tampilkanTempoPadaSheet !== false}
              onChange={(e) => setRules({ ...rules, tampilkanTempoPadaSheet: e.target.checked })}
            />
            <span>Tampilkan Kecepatan / Tempo di Lembar</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={rules.tampilkanNomorGatra}
              onChange={(e) => setRules({ ...rules, tampilkanNomorGatra: e.target.checked })}
            />
            <span>Tampilkan Nomor {unitLabel}</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={rules.resetNomorGatraPerBagian}
              onChange={(e) => setRules({ ...rules, resetNomorGatraPerBagian: e.target.checked })}
            />
            <span>Ulang Nomor {unitLabel} Tiap Bagian</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={rules.cetakHitamPutih}
              onChange={(e) => setRules({ ...rules, cetakHitamPutih: e.target.checked })}
            />
            <span>Cetak Hitam-Putih Tajam</span>
          </label>
          {showKepatihanTypography && (
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={prefs.aktifkanSs01}
                onChange={(e) => onUpdatePrefs({ aktifkanSs01: e.target.checked })}
              />
              <span>Kolotomik ss01 (Tanpa Angka)</span>
            </label>
          )}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[#E2E6EE] dark:border-[#1f355e]">
          <button
            type="button"
            onClick={() => setRules(createDefaultEngravingRules())}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Bawaan</span>
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-1.5 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
            >
              Terapkan Gaya
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
