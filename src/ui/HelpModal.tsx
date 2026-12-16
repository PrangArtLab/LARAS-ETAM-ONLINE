import { X } from 'lucide-react';
import { formatShortcutForOS } from '../notasi/platform';

export function HelpModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Panduan Penulisan Notasi Kepatihan"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] shadow-2xl text-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E6EE] dark:border-[#1f355e] flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">
            Panduan Ringkas Penulisan Notasi Kepatihan
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan"
            className="p-1 rounded hover:bg-[#EEF1F6] dark:hover:bg-[#0f1c36]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <section className="space-y-1.5">
            <h3 className="font-semibold text-sm text-[#18181B] dark:text-[#d4af37]">
              1. Pemetaan Nada Papan Ketik (Tata Letak US)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="rounded-lg bg-[#EEF1F6] dark:bg-[#0f1c36] p-3">
                <div className="font-semibold">Oktaf Agĕng (Titik Bawah)</div>
                <div className="font-mono-tabular mt-1">! @ # $ % ^ &amp; (Shift+1..7)</div>
                <div className="font-mono-tabular">8→1..7 (Alit bawah)</div>
              </div>
              <div className="rounded-lg bg-[#EEF1F6] dark:bg-[#0f1c36] p-3">
                <div className="font-semibold">Oktaf Sedheng (Tengah)</div>
                <div className="font-mono-tabular mt-1">1 2 3 4 5 6 7</div>
                <div className="text-[11px] opacity-80">4 &amp; 7 nonaktif pada Sléndro</div>
              </div>
              <div className="rounded-lg bg-[#EEF1F6] dark:bg-[#0f1c36] p-3">
                <div className="font-semibold">Oktaf Alit (Titik Atas)</div>
                <div className="font-mono-tabular mt-1">q w e r t y u (1..7)</div>
                <div className="font-mono-tabular">9→1..7 (Titik ganda atas)</div>
              </div>
            </div>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-semibold text-sm text-[#18181B] dark:text-[#d4af37]">
              2. Durasi, Kolotomik, Plèsèdan &amp; Kempyung
            </h3>
            <ul className="list-disc pl-5 space-y-1 text-[#526075] dark:text-[#9eb0ce]">
              <li>
                <strong>J / K / L</strong>: Garis durasi ½ (1 garis), ¼ (2 garis), ⅛ (3 garis).
              </li>
              <li>
                <strong>t / n / p / g / d</strong>: Simbol kolotomik Kethuk, Kenong, Kempul, Gong,
                Kempyang (selalu menempel pada nada berikutnya, bukan pada sela).
              </li>
              <li>
                <strong>Shift+Q..U</strong>: Menambahkan plèsèdan nada kecil di kanan atas nada aktif.
              </li>
              <li>
                <strong>/ (Garis miring)</strong>: Memasangkan nada kempyung bertumpuk (<code>2/5</code>).
              </li>
              <li>
                <strong>. (Titik) / - (Strip)</strong>: Sela diam (pin) atau perpanjangan nada.
              </li>
            </ul>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-semibold text-sm text-[#18181B] dark:text-[#d4af37]">
              3. Navigasi &amp; Pintasan Utama
            </h3>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <code>Panah Kiri/Kanan</code> — Pindah ketukan
              </div>
              <div>
                <code>Shift+Panah</code> — Seleksi blok rentang
              </div>
              <div>
                <code>Alt+Panah Atas/Bawah</code> — Repitch nada
              </div>
              <div>
                <code>{formatShortcutForOS('Ctrl+Z / Ctrl+Y')}</code> — Urung / Ulang
              </div>
              <div>
                <code>Shift+Spasi</code> — Putar / Jeda audio
              </div>
              <div>
                <code>F7 – F12</code> — Buka tab Papan Nada Mengambang
              </div>
            </div>
          </section>
        </div>

        <div className="px-5 py-3 border-t border-[#E2E6EE] dark:border-[#1f355e] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
          >
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}
