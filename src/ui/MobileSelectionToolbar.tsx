import React from 'react';
import {
  Copy,
  Scissors,
  Clipboard,
  Trash2,
  Columns3,
  BoxSelect,
  CheckSquare,
  PanelLeft,
  X,
} from 'lucide-react';

interface MobileSelectionToolbarProps {
  visible: boolean;
  selectionCount?: number;
  unitLabel?: string;
  onCopy: () => void;
  onCut: () => void;
  onPaste: () => void;
  onDelete: () => void;
  onRemoveGatra: () => void;
  onSelectAll: () => void;
  onSelectGatra: () => void;
  onSelectBlock: () => void;
  onCopyGatra?: () => void;
  onPasteGatra?: () => void;
  onOpenPalette: () => void;
  onClose: () => void;
}

export function MobileSelectionToolbar({
  visible,
  selectionCount = 1,
  unitLabel = 'Gatra',
  onCopy,
  onCut,
  onPaste,
  onDelete,
  onRemoveGatra,
  onSelectAll,
  onSelectGatra,
  onSelectBlock,
  onCopyGatra,
  onPasteGatra,
  onOpenPalette,
  onClose,
}: MobileSelectionToolbarProps) {
  if (!visible) return null;

  return (
    <div
      role="toolbar"
      aria-label="Bar Alat Aksi Cepat Notasi"
      className="no-print fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] sm:bottom-20 landscape:bottom-14 left-1/2 -translate-x-1/2 z-40 flex flex-col sm:flex-row landscape:flex-row items-center gap-1 sm:gap-1.5 bg-[#091224]/95 text-[#f1f5fb] p-1.5 sm:px-3 sm:py-2 rounded-2xl shadow-2xl border border-[#d4af37]/45 text-xs backdrop-blur-md max-w-[calc(100vw-12px)] overflow-x-auto select-none pointer-events-auto"
    >
      {/* Baris 1 / Kelompok 1: Salin, Potong, Tempel, Hapus Nada & Hapus Gatra/Birama */}
      <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
        <button
          type="button"
          onClick={onCopy}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl hover:bg-[#17294d] active:bg-[#1f355e] transition-all font-medium text-[11px] sm:text-xs text-[#f1f5fb] active:scale-95 whitespace-nowrap"
          title="Salin nada terpilih"
          aria-label="Salin"
        >
          <Copy className="w-3.5 h-3.5 text-[#d4af37]" />
          <span>Salin</span>
        </button>

        <button
          type="button"
          onClick={onCut}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl hover:bg-[#17294d] active:bg-[#1f355e] transition-all font-medium text-[11px] sm:text-xs text-[#f1f5fb] active:scale-95 whitespace-nowrap"
          title="Potong nada terpilih"
          aria-label="Potong"
        >
          <Scissors className="w-3.5 h-3.5 text-[#d4af37]" />
          <span>Potong</span>
        </button>

        <button
          type="button"
          onClick={onPaste}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl hover:bg-[#17294d] active:bg-[#1f355e] transition-all font-medium text-[11px] sm:text-xs text-[#f1f5fb] active:scale-95 whitespace-nowrap"
          title="Tempel nada dari papan klip"
          aria-label="Tempel"
        >
          <Clipboard className="w-3.5 h-3.5 text-[#d4af37]" />
          <span>Tempel</span>
        </button>

        <button
          type="button"
          onClick={onDelete}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl hover:bg-red-500/20 active:bg-red-500/30 text-red-300 transition-all font-medium text-[11px] sm:text-xs active:scale-95 whitespace-nowrap"
          title="Hapus nada pada sel terpilih"
          aria-label="Hapus Nada"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Hapus</span>
        </button>

        <button
          type="button"
          onClick={onRemoveGatra}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 active:bg-red-500/35 text-red-200 border border-red-400/30 transition-all font-medium text-[11px] sm:text-xs active:scale-95 whitespace-nowrap"
          title={`Hapus seluruh ${unitLabel.toLowerCase()} aktif`}
          aria-label={`Hapus ${unitLabel}`}
        >
          <Trash2 className="w-3.5 h-3.5 text-red-300" />
          <span>Hapus {unitLabel}</span>
        </button>

        {onCopyGatra && (
          <button
            type="button"
            onClick={onCopyGatra}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl hover:bg-[#17294d] active:bg-[#1f355e] transition-all font-medium text-[11px] sm:text-xs text-[#f1f5fb] active:scale-95 whitespace-nowrap"
            title={`Salin seluruh ${unitLabel.toLowerCase()} aktif`}
            aria-label={`Salin ${unitLabel}`}
          >
            <Copy className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>Salin {unitLabel}</span>
          </button>
        )}

        {onPasteGatra && (
          <button
            type="button"
            onClick={onPasteGatra}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl hover:bg-[#17294d] active:bg-[#1f355e] transition-all font-medium text-[11px] sm:text-xs text-[#f1f5fb] active:scale-95 whitespace-nowrap"
            title={`Tempel ${unitLabel.toLowerCase()} dari papan klip`}
            aria-label={`Tempel ${unitLabel}`}
          >
            <Clipboard className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>Tempel {unitLabel}</span>
          </button>
        )}

        {/* Tombol Tutup pada potret layar ponsel */}
        <button
          type="button"
          onClick={onClose}
          className="sm:hidden landscape:hidden p-1.5 rounded-xl hover:bg-[#17294d] text-[#9eb0ce] hover:text-white transition-all ml-0.5 active:scale-95"
          title="Tutup bilah alat apung"
          aria-label="Tutup"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Pembatas untuk tablet atau orientasi lanskap */}
      <div className="hidden sm:block landscape:block h-4 w-px bg-[#1f355e] mx-0.5 shrink-0" />

      {/* Pembatas baris tipis pada potret layar ponsel */}
      <div className="sm:hidden landscape:hidden w-full h-px bg-[#1f355e] my-0.5 shrink-0" />

      {/* Baris 2 / Kelompok 2: Pilih Gatra/Birama, Pilih Blok, Pilih Semua, Palet */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onSelectGatra}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#0f1c36] hover:bg-[#17294d] active:bg-[#1f355e] border border-[#1f355e] transition-all text-[11px] sm:text-xs font-medium active:scale-95 whitespace-nowrap"
          title={`Pilih seluruh ${unitLabel.toLowerCase()} aktif`}
          aria-label={`Pilih ${unitLabel}`}
        >
          <Columns3 className="w-3.5 h-3.5 text-[#d4af37]" />
          <span>Pilih {unitLabel}</span>
        </button>

        <button
          type="button"
          onClick={onSelectBlock}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#0f1c36] hover:bg-[#17294d] active:bg-[#1f355e] border border-[#1f355e] transition-all text-[11px] sm:text-xs font-medium active:scale-95 whitespace-nowrap"
          title="Pilih satu blok nada (2 gatra/birama)"
          aria-label="Pilih Blok"
        >
          <BoxSelect className="w-3.5 h-3.5 text-[#d4af37]" />
          <span>Pilih Blok</span>
        </button>

        <button
          type="button"
          onClick={onSelectAll}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#0f1c36] hover:bg-[#17294d] active:bg-[#1f355e] border border-[#1f355e] transition-all text-[11px] sm:text-xs font-medium active:scale-95 whitespace-nowrap"
          title="Pilih semua nada di trek instrumen"
          aria-label="Pilih Semua"
        >
          <CheckSquare className="w-3.5 h-3.5 text-[#d4af37]" />
          <span>Semua</span>
        </button>

        <button
          type="button"
          onClick={onOpenPalette}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#d4af37]/20 hover:bg-[#d4af37]/30 border border-[#d4af37]/50 text-[#f3d06b] transition-all text-[11px] sm:text-xs font-semibold active:scale-95 whitespace-nowrap"
          title="Buka palet nada & simbol"
          aria-label="Palet"
        >
          <PanelLeft className="w-3.5 h-3.5" />
          <span>Palet</span>
        </button>

        {selectionCount > 1 && (
          <span className="hidden sm:inline-flex landscape:inline-flex text-[10px] text-[#f3d06b] bg-[#d4af37]/15 border border-[#d4af37]/35 px-2 py-0.5 rounded-full font-mono-tabular font-medium ml-0.5 whitespace-nowrap">
            {selectionCount} sel
          </span>
        )}

        {/* Tombol Tutup pada tablet / lanskap / desktop */}
        <button
          type="button"
          onClick={onClose}
          className="hidden sm:flex landscape:flex p-1.5 rounded-xl hover:bg-[#17294d] text-[#9eb0ce] hover:text-white transition-all ml-0.5 active:scale-95"
          title="Tutup bilah alat apung"
          aria-label="Tutup"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
