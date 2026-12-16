import {
  CustomNotationPack,
  MixerStateMap,
  PlaybackDictionary,
  Score,
  TuningMap,
} from '../model/types';
import { buildPlaybackPlan } from '../playback/scheduler';
import { DEFAULT_MIXER_STATE, sharedAudioEngine } from '../playback/audioEngine';
import { triggerBlobDownload } from './downloadHelper';

export interface WavExportOptions {
  sampleRate: 44100 | 48000;
  mixer?: MixerStateMap;
  implicitBentukKolotomik?: boolean;
  dictionary?: PlaybackDictionary;
  customPacks?: CustomNotationPack[];
}

export function encodeWavPcm16(
  buffer: AudioBuffer,
  sampleRate: number
): { blob: Blob; peakDb: number } {
  const numChannels = 2;
  const length = buffer.length;
  const ch0 = buffer.getChannelData(0);
  const ch1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : ch0;

  let maxAbs = 0;
  for (let i = 0; i < length; i += 1) {
    const a0 = Math.abs(ch0[i]);
    const a1 = Math.abs(ch1[i]);
    if (a0 > maxAbs) maxAbs = a0;
    if (a1 > maxAbs) maxAbs = a1;
  }

  // Pastikan puncak tidak melebihi -1 dBFS (0.89125 linear)
  const targetCeiling = Math.pow(10, -1 / 20);
  const gainScale = maxAbs > targetCeiling ? targetCeiling / maxAbs : 1.0;
  const effectivePeak = Math.min(maxAbs * gainScale, targetCeiling);
  const peakDb = effectivePeak > 0.0001 ? 20 * Math.log10(effectivePeak) : -60;

  const dataBytes = length * numChannels * 2;
  const wav = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(wav);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true); // 16-bit
  writeAscii(36, 'data');
  view.setUint32(40, dataBytes, true);

  let ptr = 44;
  for (let i = 0; i < length; i += 1) {
    const sL = Math.max(-1, Math.min(1, ch0[i] * gainScale));
    const sR = Math.max(-1, Math.min(1, ch1[i] * gainScale));
    view.setInt16(ptr, sL < 0 ? sL * 0x8000 : sL * 0x7fff, true);
    view.setInt16(ptr + 2, sR < 0 ? sR * 0x8000 : sR * 0x7fff, true);
    ptr += 4;
  }

  return {
    blob: new Blob([wav], { type: 'audio/wav' }),
    peakDb,
  };
}

export async function downloadScoreWav(
  score: Score,
  tuning: TuningMap,
  opts: WavExportOptions
): Promise<{ durationSec: number; peakDb: number }> {
  const plan = buildPlaybackPlan(score, {
    tuning,
    implicitBentukKolotomik: opts.implicitBentukKolotomik,
    iramaMultiplier: true,
    dictionary: opts.dictionary,
    customPacks: opts.customPacks,
  });

  if (plan.events.length === 0) {
    throw new Error('Tidak ada nada untuk dirender ke berkas WAV.');
  }

  const audioBuffer = await sharedAudioEngine.renderPlanOffline(
    plan,
    opts.sampleRate,
    opts.mixer ?? DEFAULT_MIXER_STATE
  );
  const { blob, peakDb } = encodeWavPcm16(audioBuffer, opts.sampleRate);

  const slug =
    (score.judul || 'partitur').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'partitur';
  triggerBlobDownload(blob, `${slug}-${opts.sampleRate / 1000}kHz.wav`);

  return {
    durationSec: audioBuffer.duration,
    peakDb,
  };
}
