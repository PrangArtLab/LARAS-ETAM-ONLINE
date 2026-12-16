import { Gatra, Laras, Token } from '../model/types';
import { createEmptyGatra } from '../model/migration';

// OPSIONAL F16.2: Pemetaan MIDI note ke derajat sléndro/pélog
const PELOG_SEMITONES: Array<{ derajat: 1 | 2 | 3 | 4 | 5 | 6 | 7; semi: number }> = [
  { derajat: 1, semi: 0 },
  { derajat: 2, semi: 1 },
  { derajat: 3, semi: 3 },
  { derajat: 4, semi: 5 },
  { derajat: 5, semi: 7 },
  { derajat: 6, semi: 8 },
  { derajat: 7, semi: 10 },
];

const SLENDRO_SEMITONES: Array<{ derajat: 1 | 2 | 3 | 5 | 6; semi: number }> = [
  { derajat: 1, semi: 0 },
  { derajat: 2, semi: 2 },
  { derajat: 3, semi: 5 },
  { derajat: 5, semi: 7 },
  { derajat: 6, semi: 10 },
];

export function mapMidiNoteToLaras(
  midiNote: number,
  laras: Laras,
  baseMidi = 60
): {
  derajat: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  oktaf: -1 | 0 | 1;
  outOfLaras: boolean;
} {
  const diff = midiNote - baseMidi;
  const rawOct = Math.floor(diff / 12);
  const oct = Math.max(-1, Math.min(1, rawOct)) as -1 | 0 | 1;
  const semi = ((diff % 12) + 12) % 12;

  const table = laras === 'slendro' ? SLENDRO_SEMITONES : PELOG_SEMITONES;
  let bestDeg = table[0].derajat as 1 | 2 | 3 | 4 | 5 | 6 | 7;
  let bestDist = 99;
  for (const row of table) {
    const d = Math.min(Math.abs(row.semi - semi), 12 - Math.abs(row.semi - semi));
    if (d < bestDist) {
      bestDist = d;
      bestDeg = row.derajat;
    }
  }

  return {
    derajat: bestDeg,
    oktaf: oct,
    outOfLaras: bestDist > 1,
  };
}

function readVarLen(bytes: Uint8Array, offset: number): { value: number; next: number } {
  let value = 0;
  let pos = offset;
  while (pos < bytes.length) {
    const b = bytes[pos++];
    value = (value << 7) | (b & 0x7f);
    if ((b & 0x80) === 0) break;
  }
  return { value, next: pos };
}

export function parseMidiBufferToGatras(
  buffer: ArrayBuffer,
  laras: Laras
): { gatra: Gatra[]; noteCount: number } {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 14) {
    throw new Error('Berkas MIDI tidak valid atau terlalu pendek.');
  }
  const header = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (header !== 'MThd') {
    throw new Error('Header MThd tidak ditemukan pada berkas MIDI.');
  }

  const headerLen =
    (bytes[4] << 24) | (bytes[5] << 16) | (bytes[6] << 8) | bytes[7];
  const division = (bytes[12] << 8) | bytes[13];
  const ticksPerBeat = division > 0 ? division : 480;

  let pos = 8 + headerLen;
  const events: Array<{ tick: number; note: number }> = [];

  while (pos + 8 <= bytes.length) {
    const tag = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
    const trackLen =
      (bytes[pos + 4] << 24) |
      (bytes[pos + 5] << 16) |
      (bytes[pos + 6] << 8) |
      bytes[pos + 7];
    pos += 8;
    const trackEnd = Math.min(bytes.length, pos + trackLen);

    if (tag === 'MTrk') {
      let tick = 0;
      let runningStatus = 0;
      while (pos < trackEnd) {
        const vl = readVarLen(bytes, pos);
        tick += vl.value;
        pos = vl.next;
        if (pos >= trackEnd) break;

        let status = bytes[pos];
        if (status < 0x80) {
          status = runningStatus;
        } else {
          pos += 1;
          if (status < 0xf0) runningStatus = status;
        }

        const cmd = status & 0xf0;
        if (status === 0xff) {
          pos += 1; // meta type
          const metaLen = readVarLen(bytes, pos);
          pos = metaLen.next + metaLen.value;
        } else if (status === 0xf0 || status === 0xf7) {
          const sysLen = readVarLen(bytes, pos);
          pos = sysLen.next + sysLen.value;
        } else if (cmd === 0xc0 || cmd === 0xd0) {
          pos += 1;
        } else if (cmd === 0x90) {
          const note = bytes[pos] ?? 60;
          const vel = bytes[pos + 1] ?? 0;
          pos += 2;
          if (vel > 0) events.push({ tick, note });
        } else {
          pos += 2;
        }
      }
    }
    pos = trackEnd;
  }

  if (events.length === 0) {
    return { gatra: [createEmptyGatra(1)], noteCount: 0 };
  }

  events.sort((a, b) => a.tick - b.tick);
  const maxStep = Math.min(
    256,
    Math.max(4, Math.ceil((events[events.length - 1].tick + ticksPerBeat) / ticksPerBeat))
  );

  const gatraCount = Math.max(1, Math.ceil(maxStep / 4));
  const gatras: Gatra[] = [];
  for (let gi = 0; gi < gatraCount; gi += 1) {
    const g = createEmptyGatra(gi + 1);
    for (let s = 0; s < 4; s += 1) {
      g.sel[s].lapisan[1] = { tipe: 'sela' };
    }
    gatras.push(g);
  }

  for (const ev of events) {
    const beatIdx = Math.round(ev.tick / ticksPerBeat);
    const gi = Math.floor(beatIdx / 4);
    const si = beatIdx % 4;
    if (gi >= gatras.length) continue;

    const mapped = mapMidiNoteToLaras(ev.note, laras);
    const tok: Token = {
      tipe: 'nada',
      derajat: mapped.derajat,
      oktaf: mapped.oktaf,
      ...(mapped.outOfLaras ? { ditandaiMerah: true } : {}),
    };
    gatras[gi].sel[si].lapisan[1] = tok;
  }

  return { gatra: gatras, noteCount: events.length };
}

export async function connectWebMidiInput(
  laras: Laras,
  onNote: (derajat: 1 | 2 | 3 | 4 | 5 | 6 | 7, oktaf: -1 | 0 | 1) => void
): Promise<{ deviceCount: number; disconnect: () => void }> {
  const nav = navigator as Navigator & {
    requestMIDIAccess?: () => Promise<MIDIAccess>;
  };
  if (!nav.requestMIDIAccess) {
    throw new Error('Peramban tidak mendukung Web MIDI API.');
  }
  const access = await nav.requestMIDIAccess();
  const listeners: Array<{ input: MIDIInput; fn: (e: MIDIMessageEvent) => void }> = [];

  access.inputs.forEach((input) => {
    const fn = (e: MIDIMessageEvent) => {
      const data = e.data;
      if (!data || data.length < 3) return;
      const cmd = data[0] & 0xf0;
      const note = data[1];
      const vel = data[2];
      if (cmd === 0x90 && vel > 0) {
        const mapped = mapMidiNoteToLaras(note, laras);
        onNote(mapped.derajat, mapped.oktaf);
      }
    };
    input.addEventListener('midimessage', fn);
    listeners.push({ input, fn });
  });

  return {
    deviceCount: access.inputs.size,
    disconnect: () => {
      listeners.forEach(({ input, fn }) => {
        input.removeEventListener('midimessage', fn);
      });
    },
  };
}
