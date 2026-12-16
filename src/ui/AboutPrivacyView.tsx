import { FileType2, ShieldCheck } from 'lucide-react';
import { KRIDHAMARDAWA_CREDIT } from '../notasi/kridhamardawa';

export function AboutPrivacyView({ onOpenFontTest }: { onOpenFontTest: () => void }) {
  return (
    <main className="flex-1 overflow-y-auto px-4 md:px-8 py-6 pb-24 md:pb-8 max-w-4xl w-full mx-auto space-y-6 text-xs px-safe">
      <section className="rounded-2xl border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <img
          src={`${import.meta.env.BASE_URL}images/laras-etam-logo.png`}
          alt="Logo Laras Etam"
          className="h-20 sm:h-24 w-auto object-contain shrink-0 drop-shadow-[0_4px_12px_rgba(5,10,20,0.3)]"
        />
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0f172a] dark:text-[#f3d06b]">
            Laras Etam — Ruang Kreatif Notasi Musik Nusantara
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#9eb0ce] leading-relaxed">
            Ruang kreatif penulisan, penyuntingan, pemutaran audio, dan penerbitan partitur notasi
            musik Nusantara maupun not angka modern untuk Windows, Mac, tablet, iPhone, dan Android.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 sm:p-6 flex flex-col items-center sm:items-start gap-4">
        <div className="flex items-center gap-3.5 shrink-0">
          <img
            src={`${import.meta.env.BASE_URL}images/prangart-lab-logo.png`}
            alt="Logo PrangArt Lab"
            className="h-16 sm:h-20 w-auto object-contain dark:invert drop-shadow-[0_2px_8px_rgba(5,10,20,0.28)]"
          />
          <img
            src={`${import.meta.env.BASE_URL}images/tajau-logo.png`}
            alt="Logo Tajau Cultural Archives"
            className="h-16 sm:h-20 w-auto object-contain drop-shadow-[0_2px_8px_rgba(5,10,20,0.28)]"
          />
        </div>
        <div className="space-y-1.5 text-center sm:text-left">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8f6505] dark:text-[#f3d06b]">
            Pengembang &amp; Penyelenggara Studio
          </div>
          <h2 className="font-display text-xl font-bold text-[#0f172a] dark:text-[#f1f5fb]">
            Dikembangkan oleh PrangArt Lab + Tajau Cultural Archives
          </h2>
          <p className="text-xs text-[#475569] dark:text-[#9eb0ce] leading-relaxed">
            Laras Etam dikembangkan oleh <strong>PrangArt Lab + Tajau Cultural Archives</strong>{' '}
            sebagai ruang kreasi dan pengarsipan digital partitur musik Nusantara serta modern
            dengan penyimpanan luring penuh di perangkat dan ekspor arsip JSON portabel.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-[#d4af37]/40 bg-white dark:bg-[#091224] p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#0f172a] dark:text-[#f3d06b]">
            Kredit Sistem &amp; Pengujian Font Kridhamardawa v1.0
          </h2>
          <button
            type="button"
            onClick={onOpenFontTest}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#b58d22] text-[#050a14] font-bold hover:opacity-90 transition-opacity"
          >
            <FileType2 className="w-4 h-4" />
            <span>Buka Halaman Uji Karakter Font</span>
          </button>
        </div>
        <p className="font-semibold text-[#0f172a] dark:text-[#f1f5fb] leading-relaxed">
          {KRIDHAMARDAWA_CREDIT}
        </p>
        <p className="text-[#475569] dark:text-[#9eb0ce] leading-relaxed">
          Laras Etam menyertakan berkas font resmi <code>Kridhamardawa.otf</code> dan mesin vektor
          bawaan aplikasi sehingga dapat langsung digunakan di semua perangkat tanpa instalasi manual.
        </p>
        <div className="pt-2 border-t border-[#cbd5e6] dark:border-[#1f355e] space-y-1">
          <h3 className="font-semibold text-[#0f172a] dark:text-[#f1f5fb]">
            Kredit Mesin Audio &amp; Sampel Instrumen
          </h3>
          <p className="text-[#475569] dark:text-[#9eb0ce] leading-relaxed">
            Pemutaran audio partitur ekspresif ditenagai oleh mesin sintesis{' '}
            <strong>Tone.js (Web Audio API)</strong> dengan dukungan 20 profil timbre instrumen
            dunia dan Nusantara, serta sampel{' '}
            <strong>Salamander Grand Piano</strong> oleh Alexander Holm yang dilisensikan di
            bawah <strong>Creative Commons Attribution 3.0 (CC-BY 3.0)</strong>.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2 font-display text-lg sm:text-xl font-bold text-[#0f172a] dark:text-[#f1f5fb]">
          <ShieldCheck className="w-5 h-5 text-[#15803D] dark:text-[#7CC79A] shrink-0" />
          <span>Kebijakan Privasi &amp; Pelindungan Data Pribadi (UU No. 27 Tahun 2022)</span>
        </div>
        <ul className="list-disc pl-5 space-y-2 text-[#475569] dark:text-[#9eb0ce] leading-relaxed">
          <li>
            <strong>Autentikasi Masuk Saja:</strong> Akun digunakan hanya untuk verifikasi identitas
            masuk. Aplikasi tidak membaca atau menulis kuota basis data server untuk data musik Anda.
          </li>
          <li>
            <strong>Penyimpanan Luring Otomatis:</strong> Seluruh partitur disimpan langsung dan
            otomatis di penyimpanan perangkat Anda (IndexedDB) sehingga aman digunakan tanpa kendala
            kuota atau konfigurasi eksternal.
          </li>
          <li>
            <strong>Hak Portabilitas &amp; Penghapusan:</strong> Di halaman <strong>Profil &amp; Arsip Akun</strong>,
            Anda dapat mengunduh arsip JSON seluruh data lokal Anda atau menghapus akun serta
            membersihkan data lokal kapan saja.
          </li>
        </ul>
      </section>

      <section className="rounded-2xl border border-[#cbd5e6] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 sm:p-6 space-y-1.5">
        <h2 className="font-semibold text-sm text-[#0f172a] dark:text-[#f1f5fb]">
          Lisensi Kode Sumber
        </h2>
        <p className="text-[#475569] dark:text-[#9eb0ce] leading-relaxed">
          Kode sumber aplikasi Laras Etam dilisensikan di bawah lisensi MIT dan dikembangkan oleh
          PrangArt Lab + Tajau Cultural Archives. Kredit sistem notasi dan ketentuan penggunaan
          Font Kridhamardawa tetap tunduk pada ketentuan resmi Karaton Ngayogyakarta Hadiningrat.
        </p>
      </section>
    </main>
  );
}
