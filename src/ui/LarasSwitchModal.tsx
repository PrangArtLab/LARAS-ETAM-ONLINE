import { AlertTriangle } from 'lucide-react';

interface LarasSwitchModalProps {
  disallowedNotes: Array<{ derajat: 4 | 7 }>;
  onReplaceNearest: () => void;
  onKeepMarkedRed: () => void;
  onCancel: () => void;
}

export function LarasSwitchModal({
  disallowedNotes,
  onReplaceNearest,
  onKeepMarkedRed,
  onCancel,
}: LarasSwitchModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Konfirmasi Pengubahan Laras ke Sléndro"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] p-5 shadow-2xl space-y-4 text-xs">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#B45309] dark:text-[#F0C070] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold">
              Ditemukan Nada 4 atau 7 Saat Beralih ke Sléndro
            </h2>
            <p className="text-[#526075] dark:text-[#9eb0ce] leading-relaxed">
              Laras Sléndro hanya mengenal nada <strong>1, 2, 3, 5, 6</strong>. Ditemukan{' '}
              <strong>{disallowedNotes.length}</strong> sel bernada 4 atau 7 pada partitur ini.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={onReplaceNearest}
            className="w-full py-2.5 px-3 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold text-left"
          >
            <div>Ganti Otomatis ke Nada Sléndro Terdekat</div>
            <div className="text-[10px] opacity-85 font-normal">
              Nada 4 → 3, Nada 7 → 1 (oktaf menyesuaikan)
            </div>
          </button>

          <button
            type="button"
            onClick={onKeepMarkedRed}
            className="w-full py-2.5 px-3 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] text-left font-medium"
          >
            <div>Pertahankan &amp; Tandai Merah</div>
            <div className="text-[10px] text-[#526075] dark:text-[#9eb0ce] font-normal">
              Nada 4 dan 7 tetap ada dan ditandai merah agar dapat Anda sunting manual
            </div>
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="w-full py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] text-center"
          >
            Batalkan Pengubahan Laras
          </button>
        </div>
      </div>
    </div>
  );
}
