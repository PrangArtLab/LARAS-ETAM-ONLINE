import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  BentukGendhing,
  Irama,
  Laras,
  NotationMode,
  Pathet,
  Score,
  SistemNada,
} from '../model/types';
import { DEFAULT_ENGRAVING_RULES, getEffectiveSistemNada } from '../model/migration';
import { parseTimeSignatureString } from '../model/timeSignature';
import {
  findKeySignatureByDo,
  findKeySignatureBySpec,
  findTempoTermByBpm,
  formatKeySignatureLabel,
  getKepatihanTempoInfo,
  getTempoTermInfo,
  getValidPathetsForLarasList,
  KEPATIHAN_KEY_OPTIONS,
  KEPATIHAN_TEMPO_TERMS,
  KEY_SIGNATURES,
  TEMPO_TERMS,
} from '../notasi/teoriAngka';

interface ScoreHeaderModalProps {
  score: Score;
  implicitBentukKolotomik: boolean;
  onToggleImplicitBentuk: (val: boolean) => void;
  onSave: (patch: Partial<Score>) => void;
  onRequestChangeLaras: (next: Laras) => void;
  onClose: () => void;
}

const BENTUK_PRESETS: Record<string, BentukGendhing> = {
  Lancaran: { nama: 'Lancaran', gatraPerKenong: 1, gatraPerKempul: 1, gatraPerKethuk: 1 },
  Ketawang: { nama: 'Ketawang', gatraPerKenong: 2, gatraPerKempul: 2, gatraPerKethuk: 1 },
  Ladrang: { nama: 'Ladrang', gatraPerKenong: 2, gatraPerKempul: 2, gatraPerKethuk: 1 },
  Gendhing: { nama: 'Gendhing', gatraPerKenong: 4, gatraPerKempul: 0, gatraPerKethuk: 2 },
  Bubaran: { nama: 'Bubaran', gatraPerKenong: 1, gatraPerKempul: 1, gatraPerKethuk: 1 },
  Srepegan: { nama: 'Srepegan', gatraPerKenong: 1, gatraPerKempul: 1, gatraPerKethuk: 1 },
};

export function ScoreHeaderModal({
  score,
  implicitBentukKolotomik,
  onToggleImplicitBentuk,
  onSave,
  onRequestChangeLaras,
  onClose,
}: ScoreHeaderModalProps) {
  const initialKeySpec = score.tandaKunci
    ? findKeySignatureBySpec(score.tandaKunci.jumlah, score.tandaKunci.jenis)
    : score.nadaDasar
    ? findKeySignatureByDo(score.nadaDasar)
    : undefined;

  const [judul, setJudul] = useState(score.judul);
  const [subjudul, setSubjudul] = useState(score.subjudul ?? '');
  const [pengarang, setPengarang] = useState(score.pengarang ?? '');
  const [penulisLirik, setPenulisLirik] = useState(score.penulisLirik ?? '');
  const [arranger, setArranger] = useState(score.arranger ?? '');
  const [hakCipta, setHakCipta] = useState(score.hakCipta ?? '');
  const [sumber, setSumber] = useState(score.sumber ?? '');
  const [notasi, setNotasi] = useState<NotationMode>(score.notasi);
  const [sistemNada, setSistemNada] = useState<SistemNada>(getEffectiveSistemNada(score));
  const [larasCampuran, setLarasCampuran] = useState<Laras[]>(
    score.larasCampuran && score.larasCampuran.length > 0 ? score.larasCampuran : [score.laras]
  );
  const [pathet, setPathet] = useState<Pathet>(score.pathet);
  const [pathetCampuran, setPathetCampuran] = useState<Pathet[]>(
    score.pathetCampuran && score.pathetCampuran.length > 0
      ? score.pathetCampuran
      : score.pathet
      ? [score.pathet]
      : []
  );
  const [irama, setIrama] = useState<Irama>(score.irama);
  const [keySigId, setKeySigId] = useState(score.tandaKunci ? initialKeySpec?.id ?? '0n' : '');
  const [kepatihanKey, setKepatihanKey] = useState(score.tandaKunciKepatihan ?? '');
  const [modeTonic, setModeTonic] = useState<'mayor' | 'minor'>(score.modeTonic ?? 'mayor');
  const [nadaDasar, setNadaDasar] = useState(score.nadaDasar || 'C4');
  const [tempo, setTempo] = useState(score.tempo);
  const [tempoIstilah, setTempoIstilah] = useState(score.tempoIstilah ?? '');
  const [birama, setBirama] = useState(score.birama);
  const [bentukNama, setBentukNama] = useState(score.bentukGendhing.nama ?? '');
  const [tampilkanHeaderPathet, setTampilkanHeaderPathet] = useState(
    score.aturanUkiran?.tampilkanHeaderPathet ?? true
  );
  const [tampilkanKreditFont, setTampilkanKreditFont] = useState(
    score.aturanUkiran?.tampilkanKreditFont ?? true
  );

  const selectedKeySpec = KEY_SIGNATURES.find((k) => k.id === keySigId);
  const selectedTempoInfo =
    (tempoIstilah ? getTempoTermInfo(tempoIstilah) : undefined) ?? findTempoTermByBpm(tempo);
  const showPathet = notasi !== 'angka';
  const validPathets = getValidPathetsForLarasList(larasCampuran);

  const toggleLarasCampuran = (lr: Laras) => {
    setLarasCampuran((prev) => {
      const next = prev.includes(lr) ? prev.filter((x) => x !== lr) : [...prev, lr];
      const allowed = new Set<string>(getValidPathetsForLarasList(next).map((p) => p.id));
      if (pathet && !allowed.has(pathet)) {
        setPathet('');
      }
      if (next[0] && next[0] !== score.laras) {
        onRequestChangeLaras(next[0]);
      }
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clampedTempo = Math.max(10, Math.min(240, tempo || 68));
    const isKep = notasi === 'kepatihan';
    const nextBirama = isKep ? '4/4' : birama.trim() || '4/4';
    const nextBiramaSpec = isKep
      ? { ...parseTimeSignatureString('4/4'), tampilkanSimbol: 'tersembunyi' as const }
      : parseTimeSignatureString(nextBirama);
    onSave({
      judul: judul.trim() || 'Partitur Tanpa Judul',
      subjudul: subjudul.trim() || undefined,
      pengarang: pengarang.trim(),
      penulisLirik: penulisLirik.trim() || undefined,
      arranger: arranger.trim() || undefined,
      hakCipta: hakCipta.trim() || undefined,
      sumber: sumber.trim(),
      notasi,
      inputAktif: notasi === 'angka' ? 'angka' : notasi === 'kepatihan' ? 'kepatihan' : score.inputAktif,
      larasCampuran,
      sistemNada,
      pathet: notasi === 'angka' ? '' : pathet || pathetCampuran[0] || '',
      pathetCampuran: notasi === 'angka' ? [] : pathetCampuran,
      irama: notasi === 'angka' ? '' : irama,
      nadaDasar,
      tandaKunci:
        notasi === 'kepatihan'
          ? undefined
          : selectedKeySpec
          ? { jumlah: selectedKeySpec.jumlah, jenis: selectedKeySpec.jenis }
          : undefined,
      tandaKunciKepatihan: notasi === 'angka' ? undefined : kepatihanKey || undefined,
      modeTonic,
      tempo: clampedTempo,
      tempoIstilah: tempoIstilah || undefined,
      birama: nextBirama,
      biramaSpec: nextBiramaSpec,
      bentukGendhing:
        notasi === 'angka'
          ? { ...score.bentukGendhing, nama: '' }
          : BENTUK_PRESETS[bentukNama] ?? {
              ...score.bentukGendhing,
              nama: bentukNama || undefined,
            },
      aturanUkiran: {
        ...DEFAULT_ENGRAVING_RULES,
        ...(score.aturanUkiran ?? {}),
        tampilkanHeaderPathet: notasi === 'angka' ? false : tampilkanHeaderPathet,
        tampilkanKreditFont: notasi === 'angka' ? false : tampilkanKreditFont,
      },
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Metadata dan Kepala Partitur"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 shadow-2xl space-y-4 text-xs"
      >
        <div className="flex items-center justify-between border-b border-[#E2E6EE] dark:border-[#1f355e] pb-3">
          <h2 className="font-display text-lg font-bold">Kepala Partitur &amp; Info Karya</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal metadata"
            className="p-1 rounded hover:bg-[#EEF1F6] dark:hover:bg-[#0f1c36]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="sm:col-span-2 space-y-1 block">
            <span className="font-medium">
              {notasi === 'kepatihan'
                ? 'Judul Gending (Tengah Atas)'
                : notasi === 'angka'
                ? 'Judul Lagu / Partitur (Tengah Atas)'
                : 'Judul Partitur (Tengah Atas)'}
            </span>
            <input
              type="text"
              required
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
          </label>

          <label className="sm:col-span-2 space-y-1 block">
            <span className="font-medium">
              {notasi === 'kepatihan'
                ? 'Keterangan / Jenis Gending'
                : 'Subjudul / Keterangan Daerah'}
            </span>
            <input
              type="text"
              value={subjudul}
              onChange={(e) => setSubjudul(e.target.value)}
              placeholder={
                notasi === 'kepatihan'
                  ? 'Contoh: Gendhing Karawitan Jawa • Gaya Surakarta / Yogyakarta'
                  : 'Contoh: Lagu Nasional • Paduan Suara • Aransemen Baru'
              }
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
          </label>

          <label className="space-y-1 block">
            <span className="font-medium">
              {notasi === 'kepatihan'
                ? 'Penulis Cakepan (Kiri Atas)'
                : 'Penulis Lirik (Kiri Atas)'}
            </span>
            <input
              type="text"
              value={penulisLirik}
              onChange={(e) => setPenulisLirik(e.target.value)}
              placeholder={notasi === 'kepatihan' ? 'Pangripta Cakepan' : 'Lyricist / Penulis Lirik'}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
          </label>

          <label className="space-y-1 block">
            <span className="font-medium">
              {notasi === 'kepatihan'
                ? 'Pangripta / Penata Gending (Kanan Atas)'
                : 'Komposer / Pencipta (Kanan Atas)'}
            </span>
            <input
              type="text"
              value={pengarang}
              onChange={(e) => setPengarang(e.target.value)}
              placeholder={notasi === 'kepatihan' ? 'Pangripta / Tradisi' : 'Composer / Pencipta'}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
          </label>

          <label className="space-y-1 block">
            <span className="font-medium">Arranger / Penata Musik</span>
            <input
              type="text"
              value={arranger}
              onChange={(e) => setArranger(e.target.value)}
              placeholder="Tampil sebagai Arr. [Nama]"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
          </label>

          <label className="space-y-1 block">
            <span className="font-medium">Hak Cipta (Kaki Halaman)</span>
            <input
              type="text"
              value={hakCipta}
              onChange={(e) => setHakCipta(e.target.value)}
              placeholder="© 2026 ..."
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
          </label>

          <label className="sm:col-span-2 space-y-1 block">
            <span className="font-medium">Sumber / Naskah</span>
            <input
              type="text"
              value={sumber}
              onChange={(e) => setSumber(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
          </label>

          <label className="space-y-1 block">
            <span className="font-medium">Sistem Notasi</span>
            <select
              value={notasi}
              onChange={(e) => {
                if (!e.target.value) return;
                const nextMode = e.target.value as NotationMode;
                setNotasi(nextMode);
                if (nextMode === 'angka' && (sistemNada === 'pelog' || sistemNada === 'slendro')) {
                  setSistemNada('diatonis_umum');
                } else if (nextMode === 'kepatihan' && sistemNada !== 'pelog' && sistemNada !== 'slendro') {
                  setSistemNada(larasCampuran[0] ?? score.laras);
                }
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            >
              <option value="">Tidak memilih</option>
              <option value="kepatihan">Kepatihan</option>
              <option value="angka">Not Angka</option>
              <option value="gabungan">Blend (Campuran Kepatihan &amp; Angka)</option>
              <option value="ganda">Ganda (Baris Sejajar)</option>
            </select>
          </label>

          <label className="space-y-1 block">
            <span className="font-medium">
              {notasi === 'kepatihan' ? 'Laras / Embat Utama' : 'Sistem & Tangga Nada'}
            </span>
            <select
              value={sistemNada}
              onChange={(e) => {
                if (!e.target.value) return;
                const next = e.target.value as SistemNada;
                setSistemNada(next);
                if (next === 'slendro' || next === 'pelog') {
                  onRequestChangeLaras(next);
                }
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            >
              <option value="">Tidak memilih</option>
              {notasi !== 'kepatihan' && (
                <>
                  <option value="diatonis_umum">Diatonik Mayor (12-TET)</option>
                  <option value="diatonis_minor">Diatonik Minor Asli (12-TET)</option>
                  <option value="pentatonik_mayor">Pentatonik Mayor (1-2-3-5-6)</option>
                  <option value="pentatonik_minor">Pentatonik Minor (6-1-2-3-5)</option>
                </>
              )}
              {notasi !== 'angka' && <option value="slendro">Laras Sléndro</option>}
              {notasi !== 'angka' && <option value="pelog">Laras Pélog</option>}
              <option value="kustom">Bebas / Embat Kustom</option>
            </select>
          </label>

          {notasi !== 'angka' && (
            <div className="space-y-1">
              <span className="font-medium block">Laras Kepatihan (Multi-pilih)</span>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(['pelog', 'slendro'] as Laras[]).map((lr) => {
                  const active = larasCampuran.includes(lr);
                  return (
                    <button
                      key={lr}
                      type="button"
                      onClick={() => toggleLarasCampuran(lr)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-medium ${
                        active
                          ? 'bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] border-[#18181B] dark:border-[#d4af37]'
                          : 'bg-[#F5F7FA] dark:bg-[#0f1c36] border-[#E2E6EE] dark:border-[#1f355e]'
                      }`}
                    >
                      {lr === 'pelog' ? 'Pélog' : 'Sléndro'}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {showPathet && (
            <div className="sm:col-span-2 space-y-2">
              <label className="space-y-1 block">
                <span className="font-medium">Pathet Utama</span>
                <select
                  value={pathet}
                  onChange={(e) => setPathet(e.target.value as Pathet)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                >
                  <option value="">Tidak memilih</option>
                  {validPathets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                  <option value="bem">Bĕm</option>
                </select>
              </label>
              <div className="space-y-1">
                <span className="font-medium block">Pathet Campuran (Multi-pilih)</span>
                <div className="flex flex-wrap gap-1.5">
                  {validPathets.map((p) => {
                    const active = pathetCampuran.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() =>
                          setPathetCampuran((prev) =>
                            prev.includes(p.id)
                              ? prev.filter((x) => x !== p.id)
                              : [...prev, p.id]
                          )
                        }
                        className={`px-2 py-0.5 rounded border text-[11px] font-medium ${
                          active
                            ? 'bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] border-[#18181B] dark:border-[#d4af37]'
                            : 'bg-[#F5F7FA] dark:bg-[#0f1c36] border-[#E2E6EE] dark:border-[#1f355e]'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {notasi !== 'angka' && (
            <>
              <label className="space-y-1 block">
                <span className="font-medium">Bĕntùk Gendhing</span>
                <select
                  value={bentukNama}
                  onChange={(e) => setBentukNama(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                >
                  <option value="">Tidak memilih</option>
                  {Object.keys(BENTUK_PRESETS).map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 block">
                <span className="font-medium">Irama</span>
                <select
                  value={irama}
                  onChange={(e) => setIrama(e.target.value as Irama)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                >
                  <option value="">Tidak memilih</option>
                  <option value="I">Irama I</option>
                  <option value="II">Irama II</option>
                  <option value="III">Irama III</option>
                  <option value="IV">Irama IV</option>
                </select>
              </label>
            </>
          )}

          {notasi !== 'angka' && (
            <label className="space-y-1 block">
              <span className="font-medium">Tanda Kunci Kepatihan</span>
              <select
                value={kepatihanKey}
                onChange={(e) => {
                  const val = e.target.value;
                  setKepatihanKey(val);
                  const found = KEPATIHAN_KEY_OPTIONS.find((k) => k.label === val);
                  if (found) setNadaDasar(found.nadaDasar);
                }}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
              >
                <option value="">Tidak memilih</option>
                {KEPATIHAN_KEY_OPTIONS.map((k) => (
                  <option key={k.id} value={k.label}>
                    {k.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {notasi !== 'kepatihan' && (
            <>
              <label className="space-y-1 block">
                <span className="font-medium">Tanda Kunci &amp; Nada Dasar</span>
                <select
                  value={keySigId}
                  onChange={(e) => {
                    const nextSpec = KEY_SIGNATURES.find((k) => k.id === e.target.value);
                    setKeySigId(e.target.value);
                    if (nextSpec) {
                      setNadaDasar(nextSpec.nadaDasar);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                >
                  <option value="">Tidak memilih</option>
                  {KEY_SIGNATURES.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.labelSimbol} — Do = {k.doMayor} / La = {k.laMinor}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 block">
                <span className="font-medium">
                  Pusat Tonika (
                  {formatKeySignatureLabel({
                    nadaDasar,
                    tandaKunci: selectedKeySpec
                      ? { jumlah: selectedKeySpec.jumlah, jenis: selectedKeySpec.jenis }
                      : undefined,
                    modeTonic,
                  })}
                  )
                </span>
                <select
                  value={modeTonic}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    setModeTonic(e.target.value as 'mayor' | 'minor');
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                >
                  <option value="">Tidak memilih</option>
                  <option value="mayor">Mayor (Do = ... / 1 = ...)</option>
                  <option value="minor">Minor Relatif (La = ... / 6 = ...)</option>
                </select>
              </label>
            </>
          )}

          <label className="space-y-1 block">
            <span className="font-medium">
              {notasi === 'kepatihan'
                ? 'Istilah Tempo Kepatihan'
                : `Istilah Tempo (${selectedTempoInfo.rentangLabel})`}
            </span>
            <select
              value={tempoIstilah}
              onChange={(e) => {
                const nextTerm = e.target.value;
                setTempoIstilah(nextTerm);
                const kepSpec = getKepatihanTempoInfo(nextTerm);
                if (kepSpec) {
                  setTempo(kepSpec.bpm);
                  return;
                }
                const spec = getTempoTermInfo(nextTerm);
                if (spec && (tempo < spec.minBpm || tempo > spec.maxBpm)) {
                  setTempo(spec.defaultBpm);
                }
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            >
              <option value="">Tidak memilih</option>
              {notasi !== 'angka' && (
                <optgroup label="Istilah Kepatihan">
                  {KEPATIHAN_TEMPO_TERMS.map((t) => (
                    <option key={t.istilah} value={t.istilah}>
                      {t.istilah} ({t.keterangan})
                    </option>
                  ))}
                </optgroup>
              )}
              {notasi !== 'kepatihan' && (
                <optgroup label="Istilah Tempo / BPM">
                  {TEMPO_TERMS.map((t) => (
                    <option key={t.istilah} value={t.istilah}>
                      {t.istilah} ({t.rentangLabel})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </label>

          <label className="space-y-1 block">
            <span className="font-medium">
              {notasi === 'kepatihan' ? 'Laju Pemutaran Audio (Sabetan/Menit)' : 'Tempo (BPM)'}
            </span>
            <input
              type="number"
              min={10}
              max={240}
              value={tempo}
              onChange={(e) => {
                const nextBpm = Number(e.target.value);
                setTempo(nextBpm);
                if (notasi === 'angka' && nextBpm >= 10) {
                  setTempoIstilah(`${nextBpm} BPM (${findTempoTermByBpm(nextBpm).istilah})`);
                }
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            />
          </label>

          {notasi !== 'kepatihan' && (
            <label className="space-y-1 block">
              <span className="font-medium">Birama</span>
              <input
                type="text"
                value={birama}
                onChange={(e) => setBirama(e.target.value)}
                placeholder="Contoh: 4/4, 3/4, 6/8, 5/4"
                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
              />
            </label>
          )}
        </div>

        {notasi !== 'angka' && (
          <div className="space-y-1.5 border-t border-[#E2E6EE] dark:border-[#1f355e] pt-3">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={tampilkanHeaderPathet}
                onChange={(e) => setTampilkanHeaderPathet(e.target.checked)}
              />
              <span>Tampilkan header Pathet, Bĕntùk, &amp; Irama di kanvas cetak</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={tampilkanKreditFont}
                onChange={(e) => setTampilkanKreditFont(e.target.checked)}
              />
              <span>Tampilkan kredit aksara Kridhamardawa di kaki halaman</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={implicitBentukKolotomik}
                onChange={(e) => onToggleImplicitBentuk(e.target.checked)}
              />
              <span>Terapkan struktur kolotomik implisit saat memutar audio sesuai Bĕntùk</span>
            </label>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E6EE] dark:border-[#1f355e]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e]"
          >
            Batal
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
          >
            Simpan Perubahan
          </button>
        </div>
      </form>
    </div>
  );
}
