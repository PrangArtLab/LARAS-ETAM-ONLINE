import {
  DeskTexture,
  EditorPreferences,
  Laras,
  NotationMode,
  Pathet,
  Score,
} from '../model/types';
import { PAPER_OPTIONS } from '../model/paper';

interface SettingsViewProps {
  prefs: EditorPreferences;
  score: Score;
  onUpdatePrefs: (patch: Partial<EditorPreferences>) => void;
  onUpdateScoreLayout: (patch: Partial<Score>) => void;
  onOpenAbout?: () => void;
}

export function SettingsView({
  prefs,
  score,
  onUpdatePrefs,
  onUpdateScoreLayout,
  onOpenAbout,
}: SettingsViewProps) {
  return (
    <main className="flex-1 overflow-y-auto px-4 md:px-8 py-6 pb-24 md:pb-8 max-w-4xl w-full mx-auto space-y-6 text-xs px-safe">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#f1f5fb]">
          Pengaturan Studio
        </h1>
        <p className="text-[#526075] dark:text-[#9eb0ce]">
          Sesuaikan tampilan editor, perilaku bawaan partitur baru, serta ukuran kertas dan tata letak ukiran.
        </p>
      </div>

      {/* Preferensi Umum & Editor */}
      <section className="rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="space-y-1.5 block">
          <span className="font-medium">Tema Tampilan</span>
          <select
            value={prefs.tema}
            onChange={(e) => {
              if (!e.target.value) return;
              onUpdatePrefs({ tema: e.target.value as 'light' | 'dark' });
            }}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
          >
            <option value="">Tidak memilih</option>
            <option value="light">Terang (Studio Modern Netral)</option>
            <option value="dark">Gelap (Studio Malam)</option>
          </select>
        </label>

        <label className="space-y-1.5 block">
          <span className="font-medium">Perilaku Saat Mulai</span>
          <select
            value={prefs.saatMulai}
            onChange={(e) => {
              if (!e.target.value) return;
              onUpdatePrefs({
                saatMulai: e.target.value as EditorPreferences['saatMulai'],
              });
            }}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
          >
            <option value="">Tidak memilih</option>
            <option value="beranda">Selalu Tampilkan Beranda</option>
            <option value="partiturTerakhir">Buka Partitur Terakhir</option>
            <option value="partiturKosong">Buat Partitur Kosong Baru</option>
          </select>
        </label>

        <label className="space-y-1.5 block">
          <span className="font-medium">Notasi Bawaan</span>
          <select
            value={prefs.notasiDefault}
            onChange={(e) => {
              if (!e.target.value) return;
              onUpdatePrefs({ notasiDefault: e.target.value as NotationMode });
            }}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
          >
            <option value="">Tidak memilih</option>
            <option value="kepatihan">Notasi Kepatihan</option>
            <option value="angka">Not Angka</option>
            <option value="gabungan">Blend (Kepatihan &amp; Angka)</option>
          </select>
        </label>

        <label className="space-y-1.5 block">
          <span className="font-medium">
            {prefs.notasiDefault === 'angka' ? 'Laras / Tangga Nada Bawaan' : 'Laras & Pathet Bawaan'}
          </span>
          <div className={`grid gap-2 ${prefs.notasiDefault === 'angka' ? 'grid-cols-1' : 'grid-cols-2'}`}>
            <select
              value={prefs.larasDefault}
              onChange={(e) => {
                if (!e.target.value) return;
                onUpdatePrefs({ larasDefault: e.target.value as Laras });
              }}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
            >
              <option value="">Tidak memilih</option>
              <option value="pelog">Pélog</option>
              <option value="slendro">Sléndro</option>
            </select>
            {prefs.notasiDefault !== 'angka' && (
              <select
                value={prefs.pathetDefault}
                onChange={(e) => {
                  if (!e.target.value) return;
                  onUpdatePrefs({ pathetDefault: e.target.value as Pathet });
                }}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
              >
                <option value="">Tidak memilih</option>
                <option value="nem">Nĕm</option>
                <option value="sanga">Sångå</option>
                <option value="manyura">Manyurå</option>
                <option value="lima">Limå</option>
                <option value="barang">Barang</option>
              </select>
            )}
          </div>
        </label>

        <label className="space-y-1.5 block">
          <span className="font-medium">Mode Input Durasi</span>
          <select
            value={prefs.modeInputDurasi}
            onChange={(e) => {
              if (!e.target.value) return;
              onUpdatePrefs({
                modeInputDurasi: e.target.value as EditorPreferences['modeInputDurasi'],
              });
            }}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
          >
            <option value="">Tidak memilih</option>
            <option value="durasiSebelumNada">Durasi sebelum nada (J/K/L lalu nada)</option>
            <option value="nadaSebelumDurasi">Nada sebelum durasi</option>
          </select>
        </label>

        <label className="space-y-1.5 block">
          <span className="font-medium">Tekstur Meja Kanvas</span>
          <select
            value={prefs.deskTexture ?? 'klasik'}
            onChange={(e) => {
              if (!e.target.value) return;
              onUpdatePrefs({ deskTexture: e.target.value as DeskTexture });
            }}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
          >
            <option value="">Tidak memilih</option>
            <option value="klasik">Klasik</option>
            <option value="kertas">Kertas Hangat</option>
            <option value="kayu">Kayu Jati</option>
            <option value="gelap">Gelap</option>
          </select>
        </label>

        <label className="space-y-1.5 block">
          <span className="font-medium">Kertas Partitur Aktif ({score.kertas})</span>
          <select
            value={score.kertas}
            onChange={(e) => {
              if (!e.target.value) return;
              onUpdateScoreLayout({ kertas: e.target.value as Score['kertas'] });
            }}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
          >
            <option value="">Tidak memilih</option>
            {PAPER_OPTIONS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1.5 block">
          <span className="font-medium">Kertas Bawaan Partitur Baru</span>
          <select
            value={prefs.kertasDefault}
            onChange={(e) => {
              if (!e.target.value) return;
              onUpdatePrefs({ kertasDefault: e.target.value as Score['kertas'] });
            }}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
          >
            <option value="">Tidak memilih</option>
            {PAPER_OPTIONS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1.5 block">
          <span className="font-medium">Kualitas Audio</span>
          <select
            value={prefs.kualitasAudio}
            onChange={(e) => {
              if (!e.target.value) return;
              onUpdatePrefs({ kualitasAudio: e.target.value as EditorPreferences['kualitasAudio'] });
            }}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
          >
            <option value="">Tidak memilih</option>
            <option value="standar">Standar</option>
            <option value="tinggi">Tinggi (48 kHz + Reverb)</option>
          </select>
        </label>

        <label className="space-y-1.5 block">
          <span className="font-medium">Posisi Garis Durasi (Not Angka)</span>
          <select
            value={prefs.posisiGarisDurasi ?? 'bawah'}
            onChange={(e) => {
              if (!e.target.value) return;
              onUpdatePrefs({
                posisiGarisDurasi: e.target.value as 'bawah' | 'atas',
              });
            }}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
          >
            <option value="">Tidak memilih</option>
            <option value="bawah">Di Bawah Angka (Indonesia Standar)</option>
            <option value="atas">Di Atas Angka</option>
          </select>
        </label>

        <label className="space-y-1.5 block">
          <span className="font-medium">Gaya Penanda Oktaf (Not Angka)</span>
          <select
            value={prefs.gayaOktaf ?? 'titik'}
            onChange={(e) => {
              if (!e.target.value) return;
              onUpdatePrefs({
                gayaOktaf: e.target.value as 'titik' | 'garis',
              });
            }}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
          >
            <option value="">Tidak memilih</option>
            <option value="titik">Titik di Atas / Bawah (•)</option>
            <option value="garis">Garis Horizontal di Atas / Bawah (ˉ / ˍ)</option>
          </select>
        </label>

        <label className="space-y-1.5 block">
          <span className="font-medium">Ukuran Huruf Notasi (Not Angka)</span>
          <select
            value={prefs.ukuranHurufNotasi ?? 'sedang'}
            onChange={(e) => {
              if (!e.target.value) return;
              onUpdatePrefs({
                ukuranHurufNotasi: e.target.value as 'kecil' | 'sedang' | 'besar',
              });
            }}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
          >
            <option value="">Tidak memilih</option>
            <option value="kecil">Kecil (Padat)</option>
            <option value="sedang">Sedang (Standar)</option>
            <option value="besar">Besar (Mudah Dibaca)</option>
          </select>
        </label>

        <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#E2E6EE] dark:border-[#1f355e]">
          <label className="flex items-center gap-2.5 min-h-[38px]">
            <input
              type="checkbox"
              checked={prefs.aktifkanSs01}
              onChange={(e) => onUpdatePrefs({ aktifkanSs01: e.target.checked })}
            />
            <span>Aktifkan ss01 (simbol kolotomik tanpa angka nada)</span>
          </label>
          <label className="flex items-center gap-2.5 min-h-[38px]">
            <input
              type="checkbox"
              checked={prefs.pengingatLarasBaris}
              onChange={(e) => onUpdatePrefs({ pengingatLarasBaris: e.target.checked })}
            />
            <span>Pengingat laras di setiap baris cetak</span>
          </label>
          <label className="flex items-center gap-2.5 min-h-[38px]">
            <input
              type="checkbox"
              checked={prefs.istirahatPanjangOtomatis}
              onChange={(e) => onUpdatePrefs({ istirahatPanjangOtomatis: e.target.checked })}
            />
            <span>Istirahat panjang otomatis (Multi-Bar Rest)</span>
          </label>
          <label className="flex items-center gap-2.5 min-h-[38px]">
            <input
              type="checkbox"
              checked={prefs.tampilkanStatusBar}
              onChange={(e) => onUpdatePrefs({ tampilkanStatusBar: e.target.checked })}
            />
            <span>Tampilkan Bilah Status bawah</span>
          </label>
        </div>
      </section>

      {onOpenAbout && (
        <section className="rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#f1f5fb]">
              Tentang Aplikasi &amp; Privasi
            </h2>
            <p className="text-[#526075] dark:text-[#9eb0ce]">
              Lihat informasi privasi, penyimpanan luring otomatis di perangkat, dan kredit Laras Etam.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenAbout}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold hover:opacity-90 whitespace-nowrap"
            >
              Tentang &amp; Privasi
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
