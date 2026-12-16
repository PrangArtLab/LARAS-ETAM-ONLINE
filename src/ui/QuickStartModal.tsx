import { useMemo, useRef, useState } from 'react';
import {
  ClipboardPaste,
  Download,
  FilePlus2,
  FolderOpen,
  GraduationCap,
  Music2,
  X,
} from 'lucide-react';
import { Irama, Laras, NotationMode, PaperSize, Pathet, Score, SistemNada } from '../model/types';
import {
  createDefaultEngravingRules,
  createEmptyGatra,
  createInstrumentTrack,
  genId,
} from '../model/migration';
import { normalizePaperSize, PAPER_OPTIONS } from '../model/paper';
import { parseTimeSignatureString } from '../model/timeSignature';
import { formatScoreSummaryMeta } from '../model/notationContext';
import {
  dedupeScoresById,
  findTempoTermByBpm,
  getKepatihanTempoInfo,
  getValidPathetsForLarasList,
  KEPATIHAN_KEY_OPTIONS,
  KEPATIHAN_TEMPO_TERMS,
  KEY_SIGNATURES,
  TEMPO_TERMS,
} from '../notasi/teoriAngka';

interface QuickStartModalProps {
  recentScores: Score[];
  defaultNotasi: NotationMode;
  defaultLaras: Laras;
  defaultPathet: Pathet;
  defaultTempo: number;
  defaultPaper: Score['kertas'];
  onCreateScore: (score: Score) => void;
  onOpenScore: (score: Score) => void;
  onOpenLocalFile: () => void;
  onImportJsonFile: (file: File) => void;
  onImportMidiFile: (file: File) => void;
  onOpenClipboardImport: () => void;
  onOpenDownloadCenter: () => void;
  onOpenWorksheetCreator: () => void;
  onClose: () => void;
}

const DEFAULT_BIRAMA_OPTIONS = ['2/4', '3/4', '4/4', '6/8'] as const;

export function QuickStartModal({
  recentScores,
  defaultNotasi,
  defaultLaras,
  defaultPathet,
  defaultTempo,
  defaultPaper,
  onCreateScore,
  onOpenScore,
  onOpenLocalFile,
  onImportJsonFile,
  onImportMidiFile,
  onOpenClipboardImport,
  onOpenDownloadCenter,
  onOpenWorksheetCreator,
  onClose,
}: QuickStartModalProps) {
  const initialNotasi: '' | 'kepatihan' | 'angka' | 'gabungan' =
    defaultNotasi === 'angka'
      ? 'angka'
      : defaultNotasi === 'gabungan' || defaultNotasi === 'ganda'
      ? 'gabungan'
      : 'kepatihan';

  const [judul, setJudul] = useState('Partitur Baru');
  const [notasi, setNotasi] = useState<'' | 'kepatihan' | 'angka' | 'gabungan'>(initialNotasi);

  // Kepatihan: Pelog dan Slendro boleh dipilih bersamaan (multi-select)
  const [selectedLaras, setSelectedLaras] = useState<Laras[]>([defaultLaras]);

  // Notasi Angka: Diatonik Mayor, Minor, Pentatonik, Bebas
  const [angkaSistem, setAngkaSistem] = useState<'' | SistemNada>(
    initialNotasi === 'angka' ? 'diatonis_umum' : ''
  );

  // Pathet Kepatihan (campuran, otomatis terfilter mengikuti laras terpilih)
  const [selectedPathets, setSelectedPathets] = useState<Pathet[]>(
    defaultPathet ? [defaultPathet] : []
  );

  // Tanda kunci terpisah per sistem agar tidak me-reset pilihan valid saat berganti notasi
  const [kepatihanKeyId, setKepatihanKeyId] = useState<string>('');
  const [angkaKeyId, setAngkaKeyId] = useState<string>('0n');

  // Tempo Kepatihan (istilah) & Angka (BPM numerik)
  const [kepatihanTempoTerm, setKepatihanTempoTerm] = useState<string>('Sedeng');
  const [kepatihanBentuk, setKepatihanBentuk] = useState<string>('Ladrang');
  const [kepatihanIrama, setKepatihanIrama] = useState<Irama>('I');
  const [angkaTempoBpm, setAngkaTempoBpm] = useState<string>(
    String(Math.max(20, Math.min(240, defaultTempo || 100)))
  );
  const [isCustomBpm, setIsCustomBpm] = useState<boolean>(false);

  // Daftar Birama (hanya untuk Notasi Angka & Blend): Tidak dipilih, 2/4, 3/4, 4/4, 6/8, dan input custom
  const [biramaChoice, setBiramaChoice] = useState<string>('4/4');
  const [customBirama, setCustomBirama] = useState<string>('5/4');

  // Jumlah Birama (untuk semua mode notasi)
  const [barCount, setBarCount] = useState<number>(8);
  const [kertasChoice, setKertasChoice] = useState<'' | PaperSize>(() => normalizePaperSize(defaultPaper));
  const [orientasiChoice, setOrientasiChoice] = useState<'' | 'portrait' | 'landscape'>('portrait');

  const jsonRef = useRef<HTMLInputElement>(null);
  const midiRef = useRef<HTMLInputElement>(null);

  const showKepatihanFields = notasi === 'kepatihan' || notasi === 'gabungan' || notasi === '';
  const showAngkaFields = notasi === 'angka' || notasi === 'gabungan' || notasi === '';
  const showPathetFields = notasi !== 'angka';

  const validPathets = useMemo(
    () => getValidPathetsForLarasList(selectedLaras),
    [selectedLaras]
  );

  // Entri Terakhir Dibuka difilter/dedup berdasarkan ID partitur, bukan judul
  const uniqueRecentScores = useMemo(
    () => dedupeScoresById(recentScores).slice(0, 6),
    [recentScores]
  );

  const handleToggleLaras = (target: Laras) => {
    setSelectedLaras((prev) => {
      const next = prev.includes(target)
        ? prev.filter((item) => item !== target)
        : [...prev, target];
      // Hapus otomatis pathet yang tidak valid untuk laras baru
      const allowedSet = new Set<string>(
        getValidPathetsForLarasList(next).map((p) => p.id)
      );
      setSelectedPathets((curr) => curr.filter((p) => allowedSet.has(p)));
      return next;
    });
  };

  const handleTogglePathet = (pat: Pathet) => {
    if (!pat) return;
    setSelectedPathets((prev) =>
      prev.includes(pat) ? prev.filter((p) => p !== pat) : [...prev, pat]
    );
  };

  const handleChangeNotasi = (nextVal: '' | 'kepatihan' | 'angka' | 'gabungan') => {
    setNotasi(nextVal);
    // Saat notasi berganti, nilai yang sudah dipilih tidak di-reset kecuali tidak valid
    if (nextVal === 'angka') {
      if (angkaSistem === 'pelog' || angkaSistem === 'slendro') {
        setAngkaSistem('');
      }
    } else if (nextVal === 'kepatihan') {
      const allowedSet = new Set<string>(
        getValidPathetsForLarasList(selectedLaras).map((p) => p.id)
      );
      setSelectedPathets((curr) => curr.filter((p) => allowedSet.has(p)));
    }
  };

  const resolvedBiramaStr =
    biramaChoice === 'custom'
      ? customBirama.trim() || '4/4'
      : biramaChoice || '4/4';

  const handleCreateCustom = () => {
    const effectiveNotasi: NotationMode = notasi || 'gabungan';
    const primaryLaras: Laras = selectedLaras[0] ?? defaultLaras;

    // Tentukan Sistem Nada
    let finalSistem: SistemNada;
    if (effectiveNotasi === 'angka') {
      finalSistem =
        angkaSistem && angkaSistem !== 'pelog' && angkaSistem !== 'slendro'
          ? angkaSistem
          : 'diatonis_umum';
    } else if (effectiveNotasi === 'kepatihan') {
      finalSistem = primaryLaras;
    } else {
      // Blend: boleh gabung atau pakai angkaSistem jika dipilih
      finalSistem = angkaSistem || primaryLaras;
    }

    // Tentukan Pathet (hanya berlaku untuk Kepatihan / Blend; tidak untuk Angka)
    const validIds = new Set(validPathets.map((p) => p.id));
    const cleanedPathets =
      effectiveNotasi === 'angka'
        ? []
        : selectedPathets.filter((p) => p && validIds.has(p as 'lima' | 'nem' | 'barang' | 'manyura' | 'sanga'));
    const primaryPathet: Pathet =
      effectiveNotasi === 'angka' ? '' : cleanedPathets[0] ?? '';

    // Tentukan Tanda Kunci & Nada Dasar
    const kepKey = KEPATIHAN_KEY_OPTIONS.find((k) => k.id === kepatihanKeyId);
    const angKey = KEY_SIGNATURES.find((k) => k.id === angkaKeyId);
    const effectiveKeySpec = angKey ?? KEY_SIGNATURES[0];
    const resolvedNadaDasar =
      effectiveNotasi === 'kepatihan'
        ? kepKey?.nadaDasar ?? 'G3'
        : effectiveNotasi === 'angka'
        ? angKey?.nadaDasar ?? 'C4'
        : angKey?.nadaDasar ?? kepKey?.nadaDasar ?? 'C4';

    // Tentukan Tempo Awal
    const kepTempoSpec = getKepatihanTempoInfo(kepatihanTempoTerm);
    const parsedNumericBpm = Number(angkaTempoBpm);
    const numericBpmValid = Number.isFinite(parsedNumericBpm) && parsedNumericBpm >= 10;

    let finalBpm = defaultTempo || 68;
    let finalTempoIstilah: string | undefined;

    if (effectiveNotasi === 'kepatihan') {
      finalBpm = kepTempoSpec?.bpm ?? (numericBpmValid ? parsedNumericBpm : 72);
      finalTempoIstilah = kepTempoSpec?.istilah;
    } else if (effectiveNotasi === 'angka') {
      finalBpm = numericBpmValid ? Math.max(10, Math.min(240, parsedNumericBpm)) : 100;
      finalTempoIstilah = `${finalBpm} BPM (${findTempoTermByBpm(finalBpm).istilah})`;
    } else {
      // Blend
      if (kepTempoSpec) {
        finalBpm = kepTempoSpec.bpm;
        finalTempoIstilah = kepTempoSpec.istilah;
      } else if (numericBpmValid) {
        finalBpm = Math.max(10, Math.min(240, parsedNumericBpm));
        finalTempoIstilah = `${finalBpm} BPM`;
      }
    }

    const biramaSpec =
      effectiveNotasi === 'kepatihan'
        ? { ...parseTimeSignatureString('4/4'), tampilkanSimbol: 'tersembunyi' as const }
        : parseTimeSignatureString(resolvedBiramaStr);
    const cellsPerAngkaBar = Math.max(
      1,
      Math.min(
        16,
        biramaSpec.mode === 'kombinasi'
          ? biramaSpec.pengelompokanKetuk.reduce((a, b) => a + b, 0)
          : biramaSpec.pembilang
      )
    );
    const count = Math.max(1, Math.min(64, barCount || 8));

    const makeTrack = (instType: 'balungan' | 'vokal', cellsPerUnit: number) => {
      const trk = createInstrumentTrack(instType, count, cellsPerUnit);
      trk.gatra = Array.from({ length: count }, (_, idx) =>
        createEmptyGatra(idx + 1, false, cellsPerUnit)
      );
      return trk;
    };

    const now = new Date().toISOString();

    const sections =
      effectiveNotasi === 'gabungan'
        ? [
            {
              id: genId('bagian'),
              label: 'Bagian I (Kepatihan)',
              notasi: 'kepatihan' as const,
              laras: primaryLaras,
              ...(selectedLaras.length > 0 ? { larasCampuran: selectedLaras } : {}),
              sistemNada: primaryLaras as SistemNada,
              ...(kepatihanIrama ? { irama: kepatihanIrama } : {}),
              ...(primaryPathet ? { pathet: primaryPathet } : {}),
              ...(cleanedPathets.length > 0 ? { pathetCampuran: cleanedPathets } : {}),
              instrumen: [makeTrack('balungan', 4)],
            },
            {
              id: genId('bagian'),
              label: 'Bagian II (Not Angka)',
              notasi: 'angka' as const,
              sistemNada: (angkaSistem && angkaSistem !== 'pelog' && angkaSistem !== 'slendro'
                ? angkaSistem
                : 'diatonis_umum') as SistemNada,
              biramaOverride: biramaSpec,
              tempo: numericBpmValid ? Math.max(10, Math.min(240, parsedNumericBpm)) : 100,
              instrumen: [makeTrack('vokal', cellsPerAngkaBar)],
            },
          ]
        : [
            {
              id: genId('bagian'),
              label: effectiveNotasi === 'angka' ? 'Bagian I' : 'Bagian I (Umpak)',
              notasi: effectiveNotasi === 'angka' ? ('angka' as const) : ('kepatihan' as const),
              sistemNada: finalSistem,
              ...(effectiveNotasi === 'kepatihan' && kepatihanIrama ? { irama: kepatihanIrama } : {}),
              ...(effectiveNotasi !== 'angka' && primaryPathet ? { pathet: primaryPathet } : {}),
              instrumen: [
                makeTrack(
                  effectiveNotasi === 'angka' ? 'vokal' : 'balungan',
                  effectiveNotasi === 'kepatihan' ? 4 : cellsPerAngkaBar
                ),
              ],
            },
          ];

    const bentukMap: Record<string, { gatraPerKenong: number; gatraPerKempul: number; gatraPerKethuk: number }> = {
      Lancaran: { gatraPerKenong: 1, gatraPerKempul: 1, gatraPerKethuk: 1 },
      Ketawang: { gatraPerKenong: 2, gatraPerKempul: 2, gatraPerKethuk: 1 },
      Ladrang: { gatraPerKenong: 2, gatraPerKempul: 2, gatraPerKethuk: 1 },
      Gendhing: { gatraPerKenong: 4, gatraPerKempul: 0, gatraPerKethuk: 2 },
      Bubaran: { gatraPerKenong: 1, gatraPerKempul: 1, gatraPerKethuk: 1 },
      Srepegan: { gatraPerKenong: 1, gatraPerKempul: 1, gatraPerKethuk: 1 },
    };
    const chosenBentuk = kepatihanBentuk ? bentukMap[kepatihanBentuk] : undefined;

    const score: Score = {
      id: genId('score'),
      versi: 3,
      judul:
        judul.trim() ||
        (effectiveNotasi === 'angka'
          ? 'Lagu Not Angka Baru'
          : effectiveNotasi === 'kepatihan'
          ? 'Gending Baru'
          : 'Partitur Campuran Baru'),
      notasi: effectiveNotasi,
      inputAktif: effectiveNotasi === 'angka' ? 'angka' : 'kepatihan',
      laras: primaryLaras,
      ...(selectedLaras.length > 0 ? { larasCampuran: selectedLaras } : {}),
      sistemNada: finalSistem,
      pathet: primaryPathet,
      ...(cleanedPathets.length > 0 ? { pathetCampuran: cleanedPathets } : {}),
      irama: effectiveNotasi === 'angka' ? '' : kepatihanIrama,
      nadaDasar: resolvedNadaDasar,
      ...(effectiveNotasi !== 'kepatihan' && angkaKeyId
        ? { tandaKunci: { jumlah: effectiveKeySpec.jumlah, jenis: effectiveKeySpec.jenis } }
        : {}),
      ...(effectiveNotasi !== 'angka' && kepKey ? { tandaKunciKepatihan: kepKey.label } : {}),
      modeTonic:
        finalSistem === 'diatonis_minor' || finalSistem === 'pentatonik_minor' ? 'minor' : 'mayor',
      tempo: finalBpm,
      ...(finalTempoIstilah ? { tempoIstilah: finalTempoIstilah } : {}),
      birama: effectiveNotasi === 'kepatihan' ? '4/4' : biramaChoice ? resolvedBiramaStr : '4/4',
      biramaSpec,
      gatraPerBaris: 4,
      kertas: kertasChoice ? normalizePaperSize(kertasChoice) : normalizePaperSize(defaultPaper),
      orientasi: orientasiChoice || 'portrait',
      marginMm: 15,
      tampilkanGarisMargin: true,
      tampilkanHeaderCetak: true,
      tampilkanNomorHalaman: true,
      bentukGendhing: {
        nama: effectiveNotasi === 'angka' ? '' : kepatihanBentuk || undefined,
        gatraPerKenong: chosenBentuk?.gatraPerKenong ?? 2,
        gatraPerKempul: chosenBentuk?.gatraPerKempul ?? 2,
        gatraPerKethuk: chosenBentuk?.gatraPerKethuk ?? 1,
      },
      aturanUkiran: {
        ...createDefaultEngravingRules(),
        tampilkanHeaderPathet: effectiveNotasi !== 'angka',
      },
      bagian: sections,
      dibuat: now,
      diperbarui: now,
    };
    onCreateScore(score);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mulai Cepat Partitur Baru"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] shadow-2xl text-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E6EE] dark:border-[#1f355e] flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Mulai Cepat — Buat atau Buka Partitur</h2>
          <button type="button" onClick={onClose} aria-label="Tutup mulai cepat">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Kolom Kiri: Buat Kustom + Impor */}
          <div className="space-y-4">
            <div className="rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] p-4 space-y-3">
              <h3 className="font-semibold text-sm">Partitur Kustom Baru</h3>
              <label className="block space-y-1">
                <span>{notasi === 'kepatihan' ? 'Judul Gending' : 'Judul Lagu / Partitur'}</span>
                <input
                  type="text"
                  value={judul}
                  onChange={(e) => setJudul(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                {/* Notasi: Tidak dipilih, Kepatihan, Angka, Blend */}
                <label className="block space-y-1">
                  <span>Notasi</span>
                  <select
                    value={notasi}
                    onChange={(e) =>
                      handleChangeNotasi(
                        e.target.value as '' | 'kepatihan' | 'angka' | 'gabungan'
                      )
                    }
                    className="w-full px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                  >
                    <option value="">Tidak memilih</option>
                    <option value="kepatihan">Kepatihan</option>
                    <option value="angka">Not Angka</option>
                    <option value="gabungan">Blend (Campuran)</option>
                  </select>
                </label>

                {/* Jumlah Birama */}
                <label className="block space-y-1">
                  <span>
                    {notasi === 'kepatihan'
                      ? 'Jumlah Birama (4 sabetan)'
                      : 'Jumlah Birama'}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={64}
                    value={barCount}
                    onChange={(e) => setBarCount(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                  />
                </label>

                {/* Sistem / Tangga Nada untuk Kepatihan (Multi-select Pelog & Slendro) */}
                {showKepatihanFields && (
                  <div className={showAngkaFields ? 'space-y-1' : 'col-span-2 space-y-1'}>
                    <span className="block">Laras Kepatihan (Multi-pilih)</span>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {(['pelog', 'slendro'] as Laras[]).map((lr) => {
                        const active = selectedLaras.includes(lr);
                        return (
                          <button
                            key={lr}
                            type="button"
                            onClick={() => handleToggleLaras(lr)}
                            className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                              active
                                ? 'bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] border-[#18181B] dark:border-[#d4af37]'
                                : 'bg-[#F5F7FA] dark:bg-[#0f1c36] border-[#E2E6EE] dark:border-[#1f355e]'
                            }`}
                          >
                            {lr === 'pelog' ? 'Pélog' : 'Sléndro'}
                          </button>
                        );
                      })}
                      {selectedLaras.length === 0 && (
                        <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce] self-center">
                          (Tidak dipilih)
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Sistem / Tangga Nada untuk Notasi Angka (Diatonik/Pentatonik/Fleksibel) */}
                {showAngkaFields && (
                  <label className={showKepatihanFields ? 'block space-y-1' : 'col-span-2 block space-y-1'}>
                    <span>Tangga Nada (Angka)</span>
                    <select
                      value={angkaSistem}
                      onChange={(e) => setAngkaSistem(e.target.value as '' | SistemNada)}
                      className="w-full px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                    >
                      <option value="">Tidak memilih</option>
                      <option value="diatonis_umum">Diatonik Mayor</option>
                      <option value="diatonis_minor">Diatonik Minor</option>
                      <option value="pentatonik_mayor">Pentatonik Mayor</option>
                      <option value="pentatonik_minor">Pentatonik Minor</option>
                      <option value="kustom">Bebas / Fleksibel</option>
                    </select>
                  </label>
                )}

                {/* Pathet: Tersembunyi sepenuhnya untuk Not Angka */}
                {showPathetFields && (
                  <div className="col-span-2 space-y-1">
                    <span className="block">
                      Pathet {selectedLaras.length > 0 ? `(${selectedLaras.map((l) => (l === 'pelog' ? 'Pélog' : 'Sléndro')).join(' + ')})` : '(Campuran)'}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {validPathets.map((p) => {
                        const active = selectedPathets.includes(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleTogglePathet(p.id)}
                            className={`px-2 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                              active
                                ? 'bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] border-[#18181B] dark:border-[#d4af37]'
                                : 'bg-[#F5F7FA] dark:bg-[#0f1c36] border-[#E2E6EE] dark:border-[#1f355e]'
                            }`}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                      {selectedPathets.length === 0 && (
                        <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce] self-center">
                          (Tidak dipilih)
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Tanda Kunci */}
                {notasi === 'kepatihan' && (
                  <label className="block space-y-1">
                    <span>Tanda Kunci Kepatihan</span>
                    <select
                      value={kepatihanKeyId}
                      onChange={(e) => setKepatihanKeyId(e.target.value)}
                      className="w-full px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                    >
                      <option value="">Tidak memilih</option>
                      {KEPATIHAN_KEY_OPTIONS.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.label}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {notasi === 'angka' && (
                  <label className="block space-y-1">
                    <span>Tanda Kunci</span>
                    <select
                      value={angkaKeyId}
                      onChange={(e) => setAngkaKeyId(e.target.value)}
                      className="w-full px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                    >
                      <option value="">Tidak memilih</option>
                      {KEY_SIGNATURES.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.labelSimbol} = 1={k.doMayor}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {(notasi === 'gabungan' || notasi === '') && (
                  <label className="block space-y-1">
                    <span>Tanda Kunci (Gabungan)</span>
                    <select
                      value={angkaKeyId ? `ang:${angkaKeyId}` : kepatihanKeyId ? `kep:${kepatihanKeyId}` : ''}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (!v) {
                          setAngkaKeyId('');
                          setKepatihanKeyId('');
                        } else if (v.startsWith('ang:')) {
                          setAngkaKeyId(v.slice(4));
                        } else if (v.startsWith('kep:')) {
                          setKepatihanKeyId(v.slice(4));
                        }
                      }}
                      className="w-full px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                    >
                      <option value="">Tidak memilih</option>
                      <optgroup label="Notasi Angka (Standar)">
                        {KEY_SIGNATURES.map((k) => (
                          <option key={k.id} value={`ang:${k.id}`}>
                            {k.labelSimbol} (1={k.doMayor})
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Penamaan Kepatihan">
                        {KEPATIHAN_KEY_OPTIONS.map((k) => (
                          <option key={k.id} value={`kep:${k.id}`}>
                            {k.label}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </label>
                )}

                {/* Tempo */}
                {notasi === 'kepatihan' && (
                  <label className="block space-y-1">
                    <span>Tempo Awal Kepatihan</span>
                    <select
                      value={kepatihanTempoTerm}
                      onChange={(e) => setKepatihanTempoTerm(e.target.value)}
                      className="w-full px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                    >
                      <option value="">Tidak memilih</option>
                      {KEPATIHAN_TEMPO_TERMS.map((t) => (
                        <option key={t.istilah} value={t.istilah}>
                          {t.istilah} — {t.keterangan}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {notasi === 'angka' && (
                  <div className="space-y-1">
                    <span className="block">Tempo (BPM)</span>
                    <select
                      value={isCustomBpm ? 'custom' : angkaTempoBpm}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v === 'custom') {
                          setIsCustomBpm(true);
                        } else {
                          setIsCustomBpm(false);
                          setAngkaTempoBpm(v);
                        }
                      }}
                      className="w-full px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                    >
                      <option value="">Tidak memilih</option>
                      {TEMPO_TERMS.map((t) => (
                        <option key={t.istilah} value={String(t.defaultBpm)}>
                          {t.defaultBpm} BPM ({t.istilah})
                        </option>
                      ))}
                      <option value="custom">Kustom BPM...</option>
                    </select>
                    {isCustomBpm && (
                      <input
                        type="number"
                        min={10}
                        max={240}
                        value={angkaTempoBpm}
                        onChange={(e) => setAngkaTempoBpm(e.target.value)}
                        placeholder="BPM (10-240)"
                        className="w-full mt-1 px-2 py-1 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] font-mono-tabular"
                      />
                    )}
                  </div>
                )}

                {(notasi === 'gabungan' || notasi === '') && (
                  <label className="block space-y-1">
                    <span>Tempo Awal (Gabungan)</span>
                    <select
                      value={
                        kepatihanTempoTerm
                          ? `kep:${kepatihanTempoTerm}`
                          : angkaTempoBpm
                          ? `bpm:${angkaTempoBpm}`
                          : ''
                      }
                      onChange={(e) => {
                        const v = e.target.value;
                        if (!v) {
                          setKepatihanTempoTerm('');
                          setAngkaTempoBpm('');
                        } else if (v.startsWith('kep:')) {
                          setKepatihanTempoTerm(v.slice(4));
                        } else if (v.startsWith('bpm:')) {
                          setKepatihanTempoTerm('');
                          setAngkaTempoBpm(v.slice(4));
                        }
                      }}
                      className="w-full px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                    >
                      <option value="">Tidak memilih</option>
                      <optgroup label="Istilah Kepatihan">
                        {KEPATIHAN_TEMPO_TERMS.map((t) => (
                          <option key={t.istilah} value={`kep:${t.istilah}`}>
                            {t.istilah} (~{t.bpm} BPM)
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="BPM Numerik (Not Angka)">
                        {TEMPO_TERMS.map((t) => (
                          <option key={t.istilah} value={`bpm:${t.defaultBpm}`}>
                            {t.defaultBpm} BPM ({t.istilah})
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </label>
                )}

                {/* Bentuk & Irama Awal khusus Kepatihan / Blend */}
                {showKepatihanFields && (
                  <>
                    <label className="block space-y-1">
                      <span>Bĕntùk Gendhing</span>
                      <select
                        value={kepatihanBentuk}
                        onChange={(e) => setKepatihanBentuk(e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                      >
                        <option value="">Tidak memilih</option>
                        <option value="Lancaran">Lancaran</option>
                        <option value="Ketawang">Ketawang</option>
                        <option value="Ladrang">Ladrang</option>
                        <option value="Gendhing">Gendhing</option>
                        <option value="Bubaran">Bubaran</option>
                        <option value="Srepegan">Srepegan</option>
                      </select>
                    </label>
                    <label className="block space-y-1">
                      <span>Irama Awal</span>
                      <select
                        value={kepatihanIrama}
                        onChange={(e) => setKepatihanIrama(e.target.value as Irama)}
                        className="w-full px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                      >
                        <option value="">Tidak memilih</option>
                        <option value="I">Irama I (Tanggung / Lancar)</option>
                        <option value="II">Irama II (Dados)</option>
                        <option value="III">Irama III (Wiled)</option>
                        <option value="IV">Irama IV (Rangkep)</option>
                      </select>
                    </label>
                  </>
                )}

                {/* Birama: Hanya untuk Not Angka dan Mode Blend (disembunyikan penuh pada Kepatihan Murni) */}
                {showAngkaFields && (
                  <div className="col-span-2 space-y-1">
                    <span className="block">
                      {notasi === 'gabungan' ? 'Birama (untuk Bagian Not Angka)' : 'Birama'}
                    </span>
                    <div className="flex gap-2">
                      <select
                        value={biramaChoice}
                        onChange={(e) => setBiramaChoice(e.target.value)}
                        className="flex-1 px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                      >
                        <option value="">Tidak memilih</option>
                        {DEFAULT_BIRAMA_OPTIONS.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                        <option value="custom">Kustom (mis. 5/4 atau 7/8)...</option>
                      </select>
                      {biramaChoice === 'custom' && (
                        <input
                          type="text"
                          value={customBirama}
                          onChange={(e) => setCustomBirama(e.target.value)}
                          placeholder="mis. 5/4 atau 7/8"
                          aria-label="Birama kustom"
                          className="w-32 px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] font-mono-tabular"
                        />
                      )}
                    </div>
                  </div>
                )}

                <label className="block space-y-1">
                  <span>Ukuran Kertas</span>
                  <select
                    value={kertasChoice}
                    onChange={(e) => setKertasChoice(e.target.value as '' | PaperSize)}
                    className="w-full px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                  >
                    <option value="">Tidak memilih</option>
                    {PAPER_OPTIONS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span>Orientasi Halaman</span>
                  <select
                    value={orientasiChoice}
                    onChange={(e) => setOrientasiChoice(e.target.value as '' | 'portrait' | 'landscape')}
                    className="w-full px-2 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                  >
                    <option value="">Tidak memilih</option>
                    <option value="portrait">Potret (Tegak)</option>
                    <option value="landscape">Lanskap (Mendatar)</option>
                  </select>
                </label>
              </div>

              {notasi === 'gabungan' && (
                <p className="text-[11px] text-[#526075] dark:text-[#9eb0ce] bg-[#F5F7FA] dark:bg-[#0f1c36] rounded-lg px-2.5 py-1.5">
                  Mode Blend: setiap bagian menentukan notasinya masing-masing (Kepatihan / Angka) dan aturan tampilan pathet mengikuti notasi bagian tersebut.
                </p>
              )}

              <button
                type="button"
                onClick={handleCreateCustom}
                className="w-full py-2 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
              >
                Buat &amp; Mulai Menulis
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLocalFile();
                }}
                className="p-2.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] flex items-center gap-1.5"
              >
                <FolderOpen className="w-4 h-4" />
                <span>Buka Komputer</span>
              </button>
              <button
                type="button"
                onClick={() => jsonRef.current?.click()}
                className="p-2.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] flex items-center gap-1.5"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>Impor JSON</span>
              </button>
              <button
                type="button"
                onClick={() => midiRef.current?.click()}
                className="p-2.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] flex items-center gap-1.5"
              >
                <Music2 className="w-4 h-4" />
                <span>Impor MIDI</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenClipboardImport();
                }}
                className="p-2.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] flex items-center gap-1.5"
              >
                <ClipboardPaste className="w-4 h-4" />
                <span>Tempel Teks</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWorksheetCreator();
                }}
                className="p-2.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] flex items-center gap-1.5"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Lembar Latihan</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDownloadCenter();
                }}
                className="p-2.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Unduh Offline</span>
              </button>
            </div>
            <input
              ref={jsonRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  onImportJsonFile(f);
                  onClose();
                }
                e.target.value = '';
              }}
            />
            <input
              ref={midiRef}
              type="file"
              accept=".mid,.midi"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  onImportMidiFile(f);
                  onClose();
                }
                e.target.value = '';
              }}
            />
          </div>

          {/* Kolom Kanan: Proyek Terakhir Dibuka */}
          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="font-semibold text-sm">Terakhir Dibuka</h3>
              {uniqueRecentScores.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E2E6EE] dark:border-[#1f355e] p-5 text-center text-[#526075] dark:text-[#9eb0ce] space-y-1.5">
                  <p className="font-medium text-[#0F172A] dark:text-[#f1f5fb]">
                    Belum ada riwayat partitur
                  </p>
                  <p className="text-[11px] leading-relaxed">
                    Partitur baru dimulai langsung dari lembaran kosong. Isi kolom di sebelah kiri lalu tekan &ldquo;Buat &amp; Mulai Menulis&rdquo;.
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5 max-h-96 overflow-y-auto">
                  {uniqueRecentScores.map((score) => (
                    <button
                      key={score.id}
                      type="button"
                      onClick={() => {
                        onOpenScore(score);
                        onClose();
                      }}
                      className="w-full text-left rounded-lg bg-[#EEF1F6] dark:bg-[#0f1c36] hover:ring-1 hover:ring-[#18181B] px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-medium truncate">{score.judul}</div>
                        <div className="text-[10px] text-[#526075] dark:text-[#9eb0ce] truncate">
                          {formatScoreSummaryMeta(score)}
                        </div>
                        <div className="text-[10px] text-[#526075] dark:text-[#9eb0ce] font-mono-tabular">
                          ID: {score.id.slice(-6)} · {new Date(score.diperbarui).toLocaleDateString('id-ID')}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
