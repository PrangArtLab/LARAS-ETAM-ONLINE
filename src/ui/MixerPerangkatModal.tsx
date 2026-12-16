import { useEffect, useMemo, useRef, useState } from 'react';
import { Cloud, Music, Plus, RefreshCw, RotateCcw, Upload, Volume2, X } from 'lucide-react';
import {
  InstrumentType,
  MixerChannelState,
  MixerStateMap,
  PerangkatProfile,
  PlaybackDictionary,
  Score,
  TuningMap,
} from '../model/types';
import { genId } from '../model/migration';
import { DEFAULT_TUNING, DIATONIS_CENTS } from '../notasi/tuning';
import { getInstrumentsByGroup, INSTRUMENT_CATALOG } from '../notasi/midiInstruments';
import { INSTRUMENT_LABELS } from '../render/ScoreCanvas';
import {
  DEFAULT_MIXER_STATE,
  getMixerChannelState,
  sharedAudioEngine,
} from '../playback/audioEngine';
import { MidiOutDeviceInfo, sharedWebMidiOutput } from '../playback/webMidiOutput';

interface MixerPerangkatModalProps {
  initialTab: 'mixer' | 'perangkat' | 'kamus';
  score?: Score;
  mixer: MixerStateMap;
  tuning: TuningMap;
  dictionary: PlaybackDictionary;
  perangkatList: PerangkatProfile[];
  activePerangkatId: string;
  nadaDasar: string;
  webMidiOutEnabled?: boolean;
  onToggleWebMidiOut?: (enabled: boolean) => void;
  onChangeMixerChannel: (inst: InstrumentType, patch: Partial<MixerChannelState>) => void;
  onResetMixer: () => void;
  onSaveTuning: (tuning: TuningMap, activeProfile?: PerangkatProfile) => void;
  onUpdateDictionary: (dict: PlaybackDictionary) => void;
  onSavePerangkatCloud?: (profile: PerangkatProfile) => Promise<void>;
  onClose: () => void;
}

export function MixerPerangkatModal({
  initialTab,
  score,
  mixer,
  tuning,
  dictionary,
  perangkatList,
  activePerangkatId,
  nadaDasar,
  webMidiOutEnabled = false,
  onToggleWebMidiOut,
  onChangeMixerChannel,
  onResetMixer,
  onSaveTuning,
  onUpdateDictionary,
  onSavePerangkatCloud,
  onClose,
}: MixerPerangkatModalProps) {
  const [tab, setTab] = useState<'mixer' | 'perangkat' | 'kamus'>(initialTab);
  const [showAllChannels, setShowAllChannels] = useState(false);
  const [draftTuning, setDraftTuning] = useState<TuningMap>(() => ({
    ...DEFAULT_TUNING,
    ...(JSON.parse(JSON.stringify(tuning)) as TuningMap),
    kustom: {
      ...DEFAULT_TUNING.kustom!,
      ...(tuning.kustom ?? {}),
    },
  }));
  const [newProfileName, setNewProfileName] = useState('');
  const [sampleInst, setSampleInst] = useState<InstrumentType>('balungan');
  const [sampleMsg, setSampleMsg] = useState<string | null>(null);
  const [midiOutPorts, setMidiOutPorts] = useState<MidiOutDeviceInfo[]>([]);
  const [selectedPortId, setSelectedPortId] = useState<string>(
    sharedWebMidiOutput.getSelectedOutputId() ?? ''
  );
  const sampleInputRef = useRef<HTMLInputElement>(null);

  const groupedInstruments = getInstrumentsByGroup();

  const displayedChannels = useMemo<InstrumentType[]>(() => {
    if (showAllChannels) {
      return INSTRUMENT_CATALOG.map((e) => e.id);
    }
    const set = new Set<InstrumentType>(Object.keys(DEFAULT_MIXER_STATE) as InstrumentType[]);
    if (score) {
      score.bagian.forEach((b) =>
        b.instrumen.forEach((ins) => {
          set.add(ins.jenis);
        })
      );
    }
    return Array.from(set);
  }, [score, showAllChannels]);

  const refreshMidiOutputs = async () => {
    const ports = await sharedWebMidiOutput.listOutputs();
    setMidiOutPorts(ports);
    if (ports.length > 0 && !selectedPortId) {
      sharedWebMidiOutput.selectOutput(ports[0].id);
      setSelectedPortId(ports[0].id);
    }
  };

  useEffect(() => {
    if (webMidiOutEnabled && sharedWebMidiOutput.isSupported()) {
      void refreshMidiOutputs();
    }
  }, [webMidiOutEnabled]);

  const handleLoadCustomSample = async (file: File) => {
    try {
      await sharedAudioEngine.uploadCustomSample(sampleInst, file);
      setSampleMsg(
        `Sampel "${file.name}" berhasil dimuat untuk ${INSTRUMENT_LABELS[sampleInst]}.`
      );
    } catch (err) {
      setSampleMsg(
        err instanceof Error ? err.message : 'Gagal mendekode berkas audio sampel.'
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mixer Audio, Perangkat Embat, dan Kamus Pemutaran"
      className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] shadow-2xl text-xs overflow-hidden">
        {/* Header & Tabs */}
        <div className="px-5 py-3.5 border-b border-[#E2E6EE] dark:border-[#1f355e] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {(
              [
                ['mixer', 'Mixer Audio & MIDI'],
                ['perangkat', 'Perangkat & Embat Cent'],
                ['kamus', 'Kamus Pemutaran'],
              ] as const
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3 py-1.5 rounded-lg font-semibold ${
                  tab === id
                    ? 'bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14]'
                    : 'hover:bg-[#EEF1F6] dark:hover:bg-[#0f1c36]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup mixer"
            className="p-1 rounded hover:bg-[#EEF1F6] dark:hover:bg-[#0f1c36]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'mixer' && (
            <>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-[#526075] dark:text-[#9eb0ce]">
                  Atur volume, pan stereo, mute/solo, reverb pendopo, dan keluaran MIDI setiap
                  instrumen.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAllChannels((prev) => !prev)}
                    className="px-2.5 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]"
                  >
                    {showAllChannels
                      ? 'Hanya Instrumen Partitur'
                      : `Semua Katalog (${INSTRUMENT_CATALOG.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={onResetMixer}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Mixer</span>
                  </button>
                </div>
              </div>

              {/* Web MIDI Live Output Panel */}
              {onToggleWebMidiOut && (
                <div className="rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] p-3 flex flex-wrap items-center justify-between gap-3">
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={webMidiOutEnabled}
                      onChange={(e) => onToggleWebMidiOut(e.target.checked)}
                    />
                    <Music className="w-4 h-4 text-[#18181B] dark:text-[#d4af37]" />
                    <span>Kirim Keluaran Live Web MIDI (+ Pitch Bend Mikrotonal)</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {sharedWebMidiOutput.isSupported() ? (
                      <>
                        <select
                          value={selectedPortId}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSelectedPortId(val);
                            sharedWebMidiOutput.selectOutput(val || null);
                          }}
                          className="px-2.5 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224] min-w-[180px]"
                        >
                          <option value="">Tidak memilih</option>
                          {midiOutPorts.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => void refreshMidiOutputs()}
                          className="p-1.5 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-white dark:bg-[#091224]"
                          title="Segarkan daftar port MIDI"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <span className="text-[11px] text-[#526075] dark:text-[#9eb0ce]">
                        Peramban ini tidak mendukung Web MIDI API.
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {displayedChannels.map((inst) => {
                  const ch = getMixerChannelState(mixer, inst);
                  return (
                    <div
                      key={inst}
                      className="rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold truncate">{INSTRUMENT_LABELS[inst]}</span>
                        <div className="flex gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onChangeMixerChannel(inst, { mute: !ch.mute })}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                              ch.mute
                                ? 'bg-[#DC2626] text-white border-[#DC2626]'
                                : 'border-[#E2E6EE] dark:border-[#1f355e]'
                            }`}
                          >
                            M
                          </button>
                          <button
                            type="button"
                            onClick={() => onChangeMixerChannel(inst, { solo: !ch.solo })}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                              ch.solo
                                ? 'bg-[#B45309] text-white border-[#B45309]'
                                : 'border-[#E2E6EE] dark:border-[#1f355e]'
                            }`}
                          >
                            S
                          </button>
                        </div>
                      </div>

                      <label className="space-y-0.5 block">
                        <div className="flex justify-between text-[10px]">
                          <span>Volume</span>
                          <span className="font-mono-tabular">{Math.round(ch.volume * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.02}
                          value={ch.volume}
                          onChange={(e) =>
                            onChangeMixerChannel(inst, { volume: Number(e.target.value) })
                          }
                          className="w-full accent-[#18181B]"
                        />
                      </label>

                      <label className="space-y-0.5 block">
                        <div className="flex justify-between text-[10px]">
                          <span>Pan Stereo</span>
                          <span className="font-mono-tabular">{ch.pan.toFixed(2)}</span>
                        </div>
                        <input
                          type="range"
                          min={-1}
                          max={1}
                          step={0.05}
                          value={ch.pan}
                          onChange={(e) =>
                            onChangeMixerChannel(inst, { pan: Number(e.target.value) })
                          }
                          className="w-full accent-[#18181B]"
                        />
                      </label>

                      <label className="space-y-0.5 block">
                        <div className="flex justify-between text-[10px]">
                          <span>Reverb Pendopo</span>
                          <span className="font-mono-tabular">
                            {Math.round(ch.reverbSend * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.02}
                          value={ch.reverbSend}
                          onChange={(e) =>
                            onChangeMixerChannel(inst, { reverbSend: Number(e.target.value) })
                          }
                          className="w-full accent-[#18181B]"
                        />
                      </label>
                    </div>
                  );
                })}
              </div>

              {/* Muat Sampel Audio Kustom (.wav / .mp3 / .ogg) */}
              <div className="rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <Volume2 className="w-4 h-4 text-[#18181B] dark:text-[#d4af37]" />
                  <span>Unggah Sampel Audio Pribadi:</span>
                  <select
                    value={sampleInst}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      setSampleInst(e.target.value as InstrumentType);
                    }}
                    className="px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                  >
                    <option value="">Tidak memilih</option>
                    {groupedInstruments.map((grp) => (
                      <optgroup key={grp.group} label={grp.group}>
                        {grp.items.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => sampleInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] hover:border-[#18181B] font-semibold"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Pilih Berkas Audio...</span>
                </button>
                <input
                  ref={sampleInputRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleLoadCustomSample(f);
                    e.target.value = '';
                  }}
                />
                {sampleMsg && (
                  <p className="w-full text-[11px] text-[#15803D] dark:text-[#7CC79A]">
                    {sampleMsg}
                  </p>
                )}
              </div>
            </>
          )}

          {tab === 'perangkat' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-sm">Kalibrasi Embat (Cent per Nada)</div>
                  <p className="text-[#526075] dark:text-[#9eb0ce]">
                    Nada Dasar Aktif: <strong>{nadaDasar}</strong>. Sesuaikan nilai cent untuk
                    mencocokkan gamelan sanggar atau sistem nada kustom Anda.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDraftTuning(JSON.parse(JSON.stringify(DEFAULT_TUNING)) as TuningMap)
                  }
                  className="px-2.5 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e]"
                >
                  Kembalikan Bawaan
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] p-3.5 space-y-2">
                  <div className="font-bold">Laras Sléndro (Cent)</div>
                  {([1, 2, 3, 5, 6] as const).map((deg) => (
                    <label key={deg} className="flex items-center justify-between gap-2">
                      <span>Nada {deg}</span>
                      <input
                        type="number"
                        value={draftTuning.slendro[deg]}
                        onChange={(e) =>
                          setDraftTuning((prev) => ({
                            ...prev,
                            slendro: { ...prev.slendro, [deg]: Number(e.target.value) },
                          }))
                        }
                        className="w-24 px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] font-mono-tabular text-right"
                      />
                    </label>
                  ))}
                </div>

                <div className="rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] p-3.5 space-y-2">
                  <div className="font-bold">Laras Pélog (Cent)</div>
                  {([1, 2, 3, 4, 5, 6, 7] as const).map((deg) => (
                    <label key={deg} className="flex items-center justify-between gap-2">
                      <span>Nada {deg}</span>
                      <input
                        type="number"
                        value={draftTuning.pelog[deg]}
                        onChange={(e) =>
                          setDraftTuning((prev) => ({
                            ...prev,
                            pelog: { ...prev.pelog, [deg]: Number(e.target.value) },
                          }))
                        }
                        className="w-24 px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] font-mono-tabular text-right"
                      />
                    </label>
                  ))}
                </div>

                <div className="rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] p-3.5 space-y-2">
                  <div className="font-bold">Embat Kustom (Cent)</div>
                  {([1, 2, 3, 4, 5, 6, 7] as const).map((deg) => (
                    <label key={deg} className="flex items-center justify-between gap-2">
                      <span>
                        Nada {deg}{' '}
                        <span className="text-[10px] text-[#526075] dark:text-[#9eb0ce]">
                          (12-TET: {DIATONIS_CENTS[deg]})
                        </span>
                      </span>
                      <input
                        type="number"
                        value={draftTuning.kustom?.[deg] ?? DIATONIS_CENTS[deg]}
                        onChange={(e) =>
                          setDraftTuning((prev) => ({
                            ...prev,
                            kustom: {
                              ...(prev.kustom ?? DEFAULT_TUNING.kustom!),
                              [deg]: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-20 px-2 py-1 rounded border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36] font-mono-tabular text-right"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="rounded-lg bg-[#EEF1F6] dark:bg-[#0f1c36] p-3 text-[11px] text-[#526075] dark:text-[#9eb0ce]">
                <strong>Referensi Diatonis Umum (12-TET):</strong> 1=0¢ • 2=200¢ • 3=400¢ • 4=500¢
                • 5=700¢ • 6=900¢ • 7=1100¢ (plus kromatik / = +100¢, \ = -100¢).
              </div>

              {/* Profil Perangkat Tersimpan */}
              <div className="rounded-xl border border-[#E2E6EE] dark:border-[#1f355e] p-3.5 space-y-2.5">
                <div className="font-semibold">Simpan sebagai Profil Perangkat Gamelan</div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newProfileName}
                    onChange={(e) => setNewProfileName(e.target.value)}
                    placeholder="Contoh: Kyai Riris Pelog Nem"
                    className="flex-1 px-3 py-1.5 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const prof: PerangkatProfile = {
                        id: genId('perangkat'),
                        nama: newProfileName.trim() || 'Perangkat Kustom',
                        tuning: draftTuning,
                        diperbarui: new Date().toISOString(),
                      };
                      onSaveTuning(draftTuning, prof);
                      if (onSavePerangkatCloud) {
                        void onSavePerangkatCloud(prof);
                      }
                      setNewProfileName('');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Simpan Profil</span>
                  </button>
                </div>

                {perangkatList.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {perangkatList.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setDraftTuning(JSON.parse(JSON.stringify(p.tuning)) as TuningMap);
                          onSaveTuning(p.tuning, p);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border ${
                          p.id === activePerangkatId
                            ? 'bg-[#18181B] text-white border-[#18181B]'
                            : 'border-[#E2E6EE] dark:border-[#1f355e]'
                        }`}
                      >
                        {onSavePerangkatCloud && <Cloud className="w-3 h-3 opacity-80" />}
                        <span>{p.nama}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onSaveTuning(draftTuning)}
                  className="px-4 py-2 rounded-lg bg-[#18181B] dark:bg-[#d4af37] text-white dark:text-[#050a14] font-semibold"
                >
                  Terapkan Embat Sekarang
                </button>
              </div>
            </div>
          )}

          {tab === 'kamus' && (
            <div className="space-y-4">
              <p className="text-[#526075] dark:text-[#9eb0ce]">
                Sesuaikan perilaku pemutaran otomatis untuk jeda <em>andhĕgan</em>, penggandaan
                ketukan tiap irama, serta faktor perubahan tempo teks sistem.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1 block">
                  <span className="font-medium">Durasi Jeda Andhĕgan (detik)</span>
                  <input
                    type="number"
                    min={0.2}
                    max={8}
                    step={0.1}
                    value={dictionary.andheganPauseSec}
                    onChange={(e) =>
                      onUpdateDictionary({
                        ...dictionary,
                        andheganPauseSec: Number(e.target.value) || 1.5,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="font-medium">Faktor Tempo Teks &ldquo;Lambat / Sĕsĕg&rdquo;</span>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step={0.05}
                      min={0.3}
                      max={1.5}
                      value={dictionary.lambatFactor}
                      onChange={(e) =>
                        onUpdateDictionary({
                          ...dictionary,
                          lambatFactor: Number(e.target.value) || 0.78,
                        })
                      }
                      className="px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                    />
                    <input
                      type="number"
                      step={0.05}
                      min={0.8}
                      max={2.5}
                      value={dictionary.cepatFactor}
                      onChange={(e) =>
                        onUpdateDictionary({
                          ...dictionary,
                          cepatFactor: Number(e.target.value) || 1.25,
                        })
                      }
                      className="px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                    />
                  </div>
                </label>

                {(['I', 'II', 'III', 'IV'] as const).map((irKey) => (
                  <label key={irKey} className="space-y-1 block">
                    <span className="font-medium">Pengali Durasi Irama {irKey}</span>
                    <input
                      type="number"
                      min={0.5}
                      max={16}
                      step={0.5}
                      value={dictionary.iramaMultipliers[irKey] ?? 1}
                      onChange={(e) =>
                        onUpdateDictionary({
                          ...dictionary,
                          iramaMultipliers: {
                            ...dictionary.iramaMultipliers,
                            [irKey]: Number(e.target.value) || 1,
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E2E6EE] dark:border-[#1f355e] bg-[#F5F7FA] dark:bg-[#0f1c36]"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
