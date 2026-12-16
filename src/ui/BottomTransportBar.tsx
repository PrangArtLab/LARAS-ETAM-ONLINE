import {
  AlertCircle,
  Clock,
  Keyboard,
  Loader2,
  PanelLeft,
  PanelRight,
  Pause,
  Play,
  Repeat,
  Sliders,
  Square,
  Volume2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CellAddress, Score } from '../model/types';
import {
  resolveEffectiveSectionTimeSignature,
  resolveNotationContext,
} from '../model/notationContext';
import { formatTimeSignatureLabel } from '../model/timeSignature';
import { LoopMode } from '../playback/scheduler';
import { SampleBankStatusSnapshot } from '../audio/sampleBank';

interface BottomTransportBarProps {
  score: Score;
  tempo: number;
  isPlaying: boolean;
  isPaused: boolean;
  loopMode: LoopMode;
  countIn: boolean;
  metronome: boolean;
  masterVolume: number;
  peakDb: number;
  isClipping: boolean;
  playingAddress: CellAddress | null;
  activeCell: CellAddress;
  showVirtualKeyboard?: boolean;
  zoomPercent?: number;
  onChangeZoom?: (pct: number) => void;
  onFitWidth?: () => void;
  onChangeTempo: (bpm: number) => void;
  onTogglePlay: () => void;
  onStop: () => void;
  onChangeLoopMode: (mode: LoopMode) => void;
  onToggleCountIn: () => void;
  onToggleMetronome: () => void;
  onChangeMasterVolume: (vol: number) => void;
  onOpenMixer: () => void;
  onOpenBirama?: () => void;
  onOpenMobilePalette?: () => void;
  onOpenMobileInspector?: () => void;
  onToggleVirtualKeyboard?: () => void;
  sampleBankStatus?: SampleBankStatusSnapshot;
}

export function BottomTransportBar({
  score,
  tempo,
  isPlaying,
  isPaused,
  loopMode,
  countIn,
  metronome,
  masterVolume,
  peakDb,
  isClipping,
  playingAddress,
  activeCell,
  showVirtualKeyboard,
  zoomPercent,
  onChangeZoom,
  onFitWidth,
  onChangeTempo,
  onTogglePlay,
  onStop,
  onChangeLoopMode,
  onToggleCountIn,
  onToggleMetronome,
  onChangeMasterVolume,
  onOpenMixer,
  onOpenBirama,
  onOpenMobilePalette,
  onOpenMobileInspector,
  onToggleVirtualKeyboard,
  sampleBankStatus,
}: BottomTransportBarProps) {
  const posAddr = playingAddress ?? activeCell;
  const meterPct = Math.max(0, Math.min(100, ((peakDb + 60) / 60) * 100));
  const ctx = resolveNotationContext(score, posAddr.bagianIdx, posAddr.instrumenIdx);
  const effBirama = formatTimeSignatureLabel(
    resolveEffectiveSectionTimeSignature(score, score.bagian[posAddr.bagianIdx])
  );

  return (
    <div className="no-print pb-safe px-safe bg-white/95 dark:bg-[#091224]/95 backdrop-blur border-t border-[#cbd5e6] dark:border-[#1f355e] shrink-0">
      <div className="min-h-[54px] px-2.5 sm:px-4 md:px-6 py-1.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 text-xs">
        {/* Kontrol Putar Utama + Tombol Panel Sentuh (<1024px) selalu tampak di potret & lanskap */}
        <div className="flex items-center gap-1.5 shrink-0 flex-wrap sm:flex-nowrap">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Jeda pemutaran' : 'Putar partitur'}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#b48612] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold hover:opacity-90 whitespace-nowrap transition-opacity"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isPlaying ? 'Jeda' : isPaused ? 'Lanjut' : 'Putar'}</span>
          </button>

          <button
            type="button"
            onClick={onStop}
            aria-label="Hentikan pemutaran"
            title="Hentikan"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] transition-colors"
          >
            <Square className="w-3.5 h-3.5" />
          </button>

          {/* Akses cepat palet, keypad & inspektor (<1024px) agar tidak hilang di mode potret */}
          {onOpenMobilePalette && (
            <button
              type="button"
              onClick={onOpenMobilePalette}
              aria-label="Buka Palet Notasi"
              className="lg:hidden inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-xl border border-[#b48612]/40 dark:border-[#d4af37]/45 bg-[#f3f6fb] dark:bg-[#0f1c36] text-[#0f172a] dark:text-[#f3d06b] font-semibold whitespace-nowrap"
            >
              <PanelLeft className="w-3.5 h-3.5 text-[#b48612] dark:text-[#d4af37]" />
              <span>Palet</span>
            </button>
          )}

          {onToggleVirtualKeyboard && (
            <button
              type="button"
              onClick={onToggleVirtualKeyboard}
              aria-label="Buka Papan Nada Mengambang"
              className={`lg:hidden inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-xl border font-semibold whitespace-nowrap transition-colors ${
                showVirtualKeyboard
                  ? 'bg-[#b48612] dark:bg-[#d4af37] text-white dark:text-[#050a14] border-[#b48612] dark:border-[#d4af37]'
                  : 'border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36]'
              }`}
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>Keypad</span>
            </button>
          )}

          {onOpenMobileInspector && (
            <button
              type="button"
              onClick={onOpenMobileInspector}
              aria-label="Buka Inspektor"
              className="lg:hidden inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-xl border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] font-medium whitespace-nowrap"
            >
              <PanelRight className="w-3.5 h-3.5 text-[#b48612] dark:text-[#d4af37]" />
              <span className="hidden xs:inline sm:inline">Inspektor</span>
            </button>
          )}

          <div
            title={ctx.isKepatihan ? 'Bagian · Gatra · Sabetan' : 'Bagian · Birama · Ketukan'}
            className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#f3f6fb] dark:bg-[#0f1c36] text-[#475569] dark:text-[#9eb0ce] font-mono-tabular border border-[#cbd5e6]/60 dark:border-[#1f355e]"
          >
            <span>B{posAddr.bagianIdx + 1}</span>
            <span aria-hidden="true">·</span>
            <span>
              {ctx.terms.unitNavPrefix}
              {posAddr.gatraIdx + 1}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {ctx.isKepatihan ? 'S' : 'K'}
              {posAddr.selIdx + 1}
            </span>
          </div>
        </div>

        {/* Pengatur Tempo, Birama, Ulang, Hitung Awal, Metronom & Zoom */}
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto max-w-full shrink-0">
          {onOpenBirama && score.notasi !== 'kepatihan' && (ctx.features.showBiramaBarat || ctx.isBlendScore) && (
            <button
              type="button"
              onClick={onOpenBirama}
              title="Atur Tanda Birama Manual"
              className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] font-mono-tabular whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5 text-[#b48612] dark:text-[#d4af37]" />
              <span>{effBirama}</span>
            </button>
          )}

          <div className="inline-flex items-center gap-1">
            <span className="hidden sm:inline text-[11px] text-[#475569] dark:text-[#9eb0ce]">
              {ctx.isKepatihan ? 'Laju:' : 'Tempo:'}
            </span>
            {ctx.isKepatihan && score.tempoIstilah && (
              <span className="hidden md:inline text-[11px] font-medium text-[#8f6505] dark:text-[#f3d06b]">
                {score.tempoIstilah}
              </span>
            )}
            <button
              type="button"
              onClick={() => onChangeTempo(Math.max(25, tempo - 5))}
              title="Kurangi tempo 5"
              className="min-h-[36px] min-w-[28px] px-1 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] font-mono-tabular hover:border-[#b48612]"
            >
              -5
            </button>
            <input
              type="number"
              min={25}
              max={240}
              value={tempo}
              onChange={(e) =>
                onChangeTempo(Math.max(25, Math.min(240, Number(e.target.value) || 68)))
              }
              aria-label={ctx.isKepatihan ? 'Laju pemutaran' : 'Tempo BPM'}
              className="w-13 min-h-[36px] px-1.5 py-1 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] font-mono-tabular text-center"
            />
            <button
              type="button"
              onClick={() => onChangeTempo(Math.min(240, tempo + 5))}
              title="Tambah tempo 5"
              className="min-h-[36px] min-w-[28px] px-1 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] font-mono-tabular hover:border-[#b48612]"
            >
              +5
            </button>
            {!ctx.isKepatihan && (
              <span className="hidden sm:inline text-[11px] text-[#475569] dark:text-[#9eb0ce]">BPM</span>
            )}
          </div>

          <label className="hidden md:inline-flex items-center gap-1.5">
            <Repeat className="w-3.5 h-3.5 text-[#475569] dark:text-[#9eb0ce]" />
            <select
              value={loopMode}
              onChange={(e) => onChangeLoopMode((e.target.value || 'none') as LoopMode)}
              aria-label="Mode Pengulangan"
              className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] text-xs"
            >
              <option value="none">Sekali Jalan</option>
              <option value="score">Ulangi Partitur</option>
              <option value="section">Ulangi Bagian</option>
              <option value="gongan">Ulangi Gongan</option>
              <option value="selection">Ulangi Seleksi</option>
            </select>
          </label>

          <button
            type="button"
            onClick={onToggleCountIn}
            className={`hidden sm:inline-flex items-center min-h-[36px] px-2.5 py-1 rounded-lg border text-xs whitespace-nowrap transition-colors ${
              countIn
                ? 'bg-[#b48612] dark:bg-[#d4af37] text-white dark:text-[#050a14] border-[#b48612] dark:border-[#d4af37] font-semibold'
                : 'border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37]'
            }`}
          >
            Hitung Awal
          </button>

          <button
            type="button"
            onClick={onToggleMetronome}
            className={`inline-flex items-center min-h-[36px] px-2.5 py-1 rounded-lg border text-xs whitespace-nowrap transition-colors ${
              metronome
                ? 'bg-[#b48612] dark:bg-[#d4af37] text-white dark:text-[#050a14] border-[#b48612] dark:border-[#d4af37] font-semibold'
                : 'border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37]'
            }`}
          >
            Ketuk
          </button>

          <div className="hidden lg:flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5 text-[#475569] dark:text-[#9eb0ce]" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={masterVolume}
              onChange={(e) => onChangeMasterVolume(Number(e.target.value))}
              aria-label="Volume utama"
              className="w-20 accent-[#b48612] dark:accent-[#d4af37]"
            />
            <div
              title={`Peak level: ${peakDb.toFixed(1)} dBFS`}
              className="w-16 h-2 rounded-full bg-[#e6ebf4] dark:bg-[#0f1c36] overflow-hidden border border-[#cbd5e6] dark:border-[#1f355e]"
            >
              <div
                className={`h-full transition-all duration-75 ${
                  isClipping ? 'bg-[#dc2626]' : 'bg-[#15803d]'
                }`}
                style={{ width: `${meterPct}%` }}
              />
            </div>
            <span
              className={`font-mono-tabular text-[11px] w-11 text-right ${
                isClipping ? 'text-[#dc2626] font-bold' : 'text-[#475569] dark:text-[#9eb0ce]'
              }`}
            >
              {peakDb > -59 ? `${peakDb.toFixed(0)}dB` : '-∞'}
            </span>
          </div>

          {sampleBankStatus &&
            (sampleBankStatus.loadingCount > 0 || sampleBankStatus.failedInstruments.length > 0) && (
            <div
              title={
                sampleBankStatus.message ??
                (sampleBankStatus.loadingCount > 0
                  ? 'Memuat sampel audio instrumen...'
                  : 'Sebagian sampel gagal dimuat.')
              }
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium whitespace-nowrap shrink-0 ${
                sampleBankStatus.failedInstruments.length > 0
                  ? 'border-[#dc2626]/40 bg-[#dc2626]/10 text-[#dc2626] dark:text-[#f08a80]'
                  : 'border-[#b48612]/40 bg-[#b48612]/10 text-[#8f6505] dark:text-[#f3d06b]'
              }`}
            >
              {sampleBankStatus.loadingCount > 0 ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>Memuat sampel ({sampleBankStatus.loadingCount})...</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Sampel gagal ({sampleBankStatus.failedInstruments.length})</span>
                </>
              )}
            </div>
          )}

          {typeof zoomPercent === 'number' && onChangeZoom && (
            <div className="inline-flex items-center rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] overflow-hidden shrink-0">
              <button
                type="button"
                onClick={() => onChangeZoom(Math.max(35, zoomPercent - 10))}
                aria-label="Perkecil tampilan kertas"
                className="min-h-[34px] min-w-[30px] inline-flex items-center justify-center hover:bg-[#e2e8f4] dark:hover:bg-[#17294d]"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => (onFitWidth ? onFitWidth() : onChangeZoom(100))}
                title="Pas Lebar Layar"
                className="min-h-[34px] px-1.5 text-[11px] font-mono-tabular font-semibold border-x border-[#cbd5e6] dark:border-[#1f355e] hover:bg-[#e2e8f4] dark:hover:bg-[#17294d]"
              >
                {zoomPercent}%
              </button>
              <button
                type="button"
                onClick={() => onChangeZoom(Math.min(200, zoomPercent + 10))}
                aria-label="Perbesar tampilan kertas"
                className="min-h-[34px] min-w-[30px] inline-flex items-center justify-center hover:bg-[#e2e8f4] dark:hover:bg-[#17294d]"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenMixer}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 rounded-lg border border-[#cbd5e6] dark:border-[#1f355e] bg-[#f3f6fb] dark:bg-[#0f1c36] hover:border-[#b48612] dark:hover:border-[#d4af37] font-medium whitespace-nowrap transition-colors"
          >
            <Sliders className="w-3.5 h-3.5 text-[#b48612] dark:text-[#d4af37]" />
            <span>Mixer</span>
          </button>
        </div>
      </div>
    </div>
  );
}
