import { Compass, X } from 'lucide-react';
import { CellAddress, Score } from '../model/types';
import { resolveSectionNotation } from '../model/notationContext';

interface FloatingNavigatorPanelProps {
  score: Score;
  activeCell: CellAddress;
  playingAddress: CellAddress | null;
  zoomPercent: number;
  onChangeZoom: (pct: number) => void;
  onSelectAddress: (addr: CellAddress) => void;
  onClose: () => void;
}

export function FloatingNavigatorPanel({
  score,
  activeCell,
  playingAddress,
  zoomPercent,
  onChangeZoom,
  onSelectAddress,
  onClose,
}: FloatingNavigatorPanelProps) {
  return (
    <div className="no-print fixed bottom-20 sm:bottom-24 inset-x-3 sm:inset-x-auto sm:right-5 z-30 w-auto sm:w-64 max-w-sm mx-auto sm:mx-0 rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] shadow-xl text-xs overflow-hidden">
      <div className="px-3 py-2 bg-[#EEF1F6] dark:bg-[#0f1c36] border-b border-[#E2E6EE] dark:border-[#1f355e] flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-semibold text-[#18181B] dark:text-[#d4af37]">
          <Compass className="w-3.5 h-3.5" />
          <span>Peta Navigator</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup peta navigator"
          className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="p-3 space-y-2.5 max-h-60 overflow-y-auto">
        {score.bagian.map((sec, bi) => {
          const gCount = sec.instrumen[0]?.gatra.length ?? 0;
          const secNotasi = resolveSectionNotation(score, sec);
          return (
            <div key={sec.id} className="space-y-1">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold truncate">{sec.label}</span>
                <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce] shrink-0">
                  {secNotasi === 'angka' ? 'Birama' : 'Gatra'}
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {Array.from({ length: gCount }, (_, gi) => {
                  const isCurrent =
                    activeCell.bagianIdx === bi && activeCell.gatraIdx === gi;
                  const isPlay =
                    playingAddress?.bagianIdx === bi && playingAddress?.gatraIdx === gi;
                  return (
                    <button
                      key={gi}
                      type="button"
                      onClick={() =>
                        onSelectAddress({
                          bagianIdx: bi,
                          instrumenIdx: activeCell.instrumenIdx,
                          gatraIdx: gi,
                          selIdx: 0,
                          barisTangan: 'kanan',
                        })
                      }
                      className={`min-w-[30px] h-7 sm:min-w-0 sm:w-6 sm:h-5 rounded text-[11px] sm:text-[10px] font-mono-tabular border ${
                        isPlay
                          ? 'bg-[#15803D] text-white border-[#15803D]'
                          : isCurrent
                          ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#d4af37] dark:text-[#050a14]'
                          : 'border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]'
                      }`}
                    >
                      {gi + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="px-3 py-2 border-t border-[#E2E6EE] dark:border-[#1f355e] flex items-center gap-2">
        <span className="text-[11px] text-[#526075] dark:text-[#9eb0ce]">Zoom</span>
        <input
          type="range"
          min={35}
          max={200}
          step={5}
          value={zoomPercent}
          onChange={(e) => onChangeZoom(Number(e.target.value))}
          className="flex-1 accent-[#18181B]"
        />
        <span className="font-mono-tabular text-[11px] w-9 text-right">{zoomPercent}%</span>
      </div>
    </div>
  );
}
