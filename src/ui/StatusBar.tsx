import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { LayerNumber, NotationMode, Score, ValidationIssue } from '../model/types';
import {
  formatScoreLarasPathetLabel,
  resolveNotationContext,
  resolveSectionNotation,
  SISTEM_NADA_ANGKA_LABELS,
} from '../model/notationContext';
import { formatTimeSignatureLabel, resolveEffectiveTimeSignature } from '../model/timeSignature';
import { formatKeySignatureLabel } from '../notasi/teoriAngka';

interface StatusBarProps {
  score: Score;
  activeSectionIdx?: number;
  activeInputMode: NotationMode;
  activeLayer: LayerNumber;
  sibeliusNoteInput?: boolean;
  lockedDuration?: 'none' | 'J' | 'K' | 'L' | 'U2';
  onToggleSibeliusMode?: () => void;
  saveStatusText: string;
  issues: ValidationIssue[];
  onClickIssues: () => void;
}

const LOCKED_DURATION_LABEL: Record<string, string> = {
  L: '1/8',
  K: '1/4',
  J: '1/2',
  U2: '1/4',
};

export function StatusBar({
  score,
  activeSectionIdx = 0,
  activeInputMode,
  activeLayer,
  sibeliusNoteInput = true,
  lockedDuration = 'none',
  onToggleSibeliusMode,
  saveStatusText,
  issues,
  onClickIssues,
}: StatusBarProps) {
  const ctx = resolveNotationContext(score, activeSectionIdx);
  const totalUnits = score.bagian.reduce(
    (sum, b) => sum + (b.instrumen[0]?.gatra.length ?? 0),
    0
  );
  const kepCount = score.bagian
    .filter((b) => resolveSectionNotation(score, b) !== 'angka')
    .reduce((sum, b) => sum + (b.instrumen[0]?.gatra.length ?? 0), 0);
  const angCount = score.bagian
    .filter((b) => resolveSectionNotation(score, b) === 'angka')
    .reduce((sum, b) => sum + (b.instrumen[0]?.gatra.length ?? 0), 0);
  const errorsCount = issues.filter((i) => i.tingkat === 'galat').length;

  const effTimeSig = formatTimeSignatureLabel(resolveEffectiveTimeSignature(score));
  const sistemAngkaLabel =
    (score.sistemNada && SISTEM_NADA_ANGKA_LABELS[score.sistemNada]) || 'Diatonik Mayor';

  return (
    <footer className="no-print h-7 bg-[#F5F7FA] dark:bg-[#091224] border-t border-[#E2E6EE] dark:border-[#1f355e] px-3 md:px-6 flex items-center justify-between gap-3 text-[11px] text-[#526075] dark:text-[#9eb0ce] shrink-0 overflow-x-auto">
      <div className="flex items-center gap-2 whitespace-nowrap">
        {ctx.scoreMode === 'kepatihan' && (
          <>
            <span className="font-semibold text-[#0F172A] dark:text-[#f1f5fb]">Kepatihan</span>
            <span aria-hidden="true">·</span>
            <span>{formatScoreLarasPathetLabel(score)}</span>
            {score.irama && (
              <>
                <span aria-hidden="true">·</span>
                <span>Irama {score.irama}</span>
              </>
            )}
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline font-mono-tabular">
              {score.tempoIstilah ? score.tempoIstilah : `${score.tempo} BPM`}
            </span>
            <span aria-hidden="true" className="hidden md:inline">·</span>
            <span className="hidden md:inline">Lapisan L{activeLayer}</span>
            <span aria-hidden="true" className="hidden lg:inline">·</span>
            <span className="hidden lg:inline font-mono-tabular">{totalUnits} Gatra</span>
          </>
        )}

        {ctx.scoreMode === 'angka' && (
          <>
            <span className="font-semibold text-[#0F172A] dark:text-[#f1f5fb]">Not Angka</span>
            <span aria-hidden="true">·</span>
            <span>{formatKeySignatureLabel(score)}</span>
            <span aria-hidden="true">·</span>
            <span>{sistemAngkaLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular font-medium text-[#0F172A] dark:text-[#f1f5fb]">
              {effTimeSig}
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline font-mono-tabular">{score.tempo} BPM</span>
            <span aria-hidden="true" className="hidden md:inline">·</span>
            <span className="hidden md:inline">Lapisan L{activeLayer}</span>
            <span aria-hidden="true" className="hidden lg:inline">·</span>
            <span className="hidden lg:inline font-mono-tabular">{totalUnits} Birama</span>
          </>
        )}

        {ctx.scoreMode === 'blend' && (
          <>
            <span className="font-semibold text-[#0F172A] dark:text-[#f1f5fb]">Blend</span>
            <span aria-hidden="true">·</span>
            <span>
              Bagian {activeSectionIdx + 1}:{' '}
              <span className="font-medium text-[#0F172A] dark:text-[#f1f5fb]">
                {ctx.isKepatihan ? 'Kepatihan' : 'Not Angka'}
              </span>
            </span>
            <span aria-hidden="true">·</span>
            {ctx.isKepatihan ? (
              <span>{formatScoreLarasPathetLabel(score)}</span>
            ) : (
              <span className="font-mono-tabular">
                {formatKeySignatureLabel(score)} · {effTimeSig}
              </span>
            )}
            <span aria-hidden="true" className="hidden md:inline">·</span>
            <span className="hidden md:inline">
              Input {activeInputMode === 'kepatihan' ? 'Kepatihan' : 'Angka'} (L{activeLayer})
            </span>
            <span aria-hidden="true" className="hidden lg:inline">·</span>
            <span className="hidden lg:inline font-mono-tabular">
              {kepCount}G / {angCount}B
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-3 whitespace-nowrap">
        {onToggleSibeliusMode && (
          <button
            type="button"
            onClick={onToggleSibeliusMode}
            title="Klik atau tekan N untuk beralih antara Input Nada dan Mode Seleksi/Durasi (Numpad selalu aktif sebagai Keypad Durasi)"
            className={`hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold transition-colors ${
              sibeliusNoteInput
                ? 'bg-[#b48612]/15 text-[#8f6505] dark:bg-[#d4af37]/20 dark:text-[#f3d06b]'
                : 'bg-[#e2e8f4] text-[#334155] dark:bg-[#17294d] dark:text-[#cbd5e6]'
            }`}
          >
            <span>{sibeliusNoteInput ? 'N: Input Nada' : 'N: Seleksi & Durasi'}</span>
            {lockedDuration !== 'none' && LOCKED_DURATION_LABEL[lockedDuration] && (
              <span className="font-mono-tabular opacity-85">
                · {LOCKED_DURATION_LABEL[lockedDuration]}
              </span>
            )}
          </button>
        )}
        <span>{saveStatusText}</span>
        <button
          type="button"
          onClick={onClickIssues}
          className={`inline-flex items-center gap-1 font-medium ${
            errorsCount > 0
              ? 'text-[#DC2626] dark:text-[#F08A80]'
              : issues.length > 0
              ? 'text-[#B45309] dark:text-[#F0C070]'
              : 'text-[#15803D] dark:text-[#7CC79A]'
          }`}
        >
          {issues.length > 0 ? (
            <>
              <AlertTriangle className="w-3 h-3" />
              <span className="font-mono-tabular">{issues.length} Isu Validasi</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3 h-3" />
              <span>Valid</span>
            </>
          )}
        </button>
      </div>
    </footer>
  );
}
