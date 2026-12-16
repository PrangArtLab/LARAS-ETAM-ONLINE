import { useState } from 'react';
import { GraduationCap, X } from 'lucide-react';
import { Laras, Score } from '../model/types';
import {
  createDefaultEngravingRules,
  createEmptyGatra,
  createInstrumentTrack,
  genId,
} from '../model/migration';

interface WorksheetModalProps {
  defaultLaras: Laras;
  onCreateWorksheet: (score: Score) => void;
  onClose: () => void;
}

export function WorksheetModal({
  defaultLaras,
  onCreateWorksheet,
  onClose,
}: WorksheetModalProps) {
  const [judul, setJudul] = useState('Lembar Latihan Karawitan');
  const [laras, setLaras] = useState<Laras>(defaultLaras);
  const [gatraCount, setGatraCount] = useState(8);
  const [includeVokal, setIncludeVokal] = useState(true);

  const handleGenerate = () => {
    const now = new Date().toISOString();
    const balungan = createInstrumentTrack('balungan', gatraCount);
    balungan.gatra = Array.from({ length: gatraCount }, (_, i) => {
      const g = createEmptyGatra(i + 1, false);
      // Isi sel ke-4 dengan sela titik sebagai panduan latihan
      if (g.sel[3]) {
        g.sel[3].lapisan[1] = { tipe: 'sela' };
      }
      return g;
    });

    const tracks = [balungan];
    if (includeVokal) {
      const vokal = createInstrumentTrack('vokal', gatraCount);
      tracks.push(vokal);
    }

    const wsScore: Score = {
      id: genId('score'),
      versi: 3,
      judul: judul.trim() || 'Lembar Latihan Karawitan',
      pengarang: 'Lembar Kerja Siswa',
      notasi: 'kepatihan',
      inputAktif: 'kepatihan',
      laras,
      pathet: 'nem',
      irama: 'I',
      nadaDasar: 'C4',
      tempo: 60,
      birama: '4/4',
      gatraPerBaris: 4,
      kertas: 'A4',
      orientasi: 'portrait',
      marginMm: 15,
      tampilkanHeaderCetak: true,
      tampilkanNomorHalaman: true,
      bentukGendhing: {
        nama: 'Ladrang',
        gatraPerKenong: 2,
        gatraPerKempul: 2,
        gatraPerKethuk: 1,
      },
      aturanUkiran: createDefaultEngravingRules(),
      bagian: [{ id: genId('bagian'), label: 'Latihan 1', instrumen: tracks }],
      dibuat: now,
      diperbarui: now,
    };

    onCreateWorksheet(wsScore);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pembuat Lembar Latihan Karawitan"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 shadow-2xl space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-[#18181B] dark:text-[#d4af37]" />
            <span>Buat Lembar Latihan (Worksheet)</span>
          </h2>
          <button type="button" onClick={onClose} aria-label="Tutup pembuat lembar latihan">
            <X className="w-4 h-4" />
          </button>
        </div>

        <label className="block space-y-1">
          <span>Judul Lembar Latihan</span>
          <input
            type="text"
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span>Laras</span>
            <select
              value={laras}
              onChange={(e) => {
                if (!e.target.value) return;
                setLaras(e.target.value as Laras);
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            >
              <option value="">Tidak memilih</option>
              <option value="slendro">Sléndro</option>
              <option value="pelog">Pélog</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span>Jumlah Birama Kosong</span>
            <input
              type="number"
              min={4}
              max={32}
              step={4}
              value={gatraCount}
              onChange={(e) => setGatraCount(Number(e.target.value) || 8)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
          </label>
        </div>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={includeVokal}
            onChange={(e) => setIncludeVokal(e.target.checked)}
          />
          <span>Sertakan baris Vokal / Cakepan di bawah balungan</span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleGenerate}
            className="px-4 py-2 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
          >
            Buat Lembar Latihan
          </button>
        </div>
      </div>
    </div>
  );
}
