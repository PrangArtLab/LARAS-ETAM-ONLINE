export interface MidiOutDeviceInfo {
  id: string;
  name: string;
  manufacturer?: string;
}

class WebMidiOutputManager {
  private access: MIDIAccess | null = null;
  private selectedPortId: string | null = null;
  private activePrograms = new Map<number, number>();

  public isSupported(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function';
  }

  public async listOutputs(): Promise<MidiOutDeviceInfo[]> {
    if (!this.isSupported()) return [];
    if (!this.access) {
      this.access = await navigator.requestMIDIAccess();
    }
    const list: MidiOutDeviceInfo[] = [];
    this.access.outputs.forEach((port) => {
      list.push({
        id: port.id,
        name: port.name || `MIDI Out (${port.id})`,
        manufacturer: port.manufacturer || undefined,
      });
    });
    return list;
  }

  public selectOutput(portId: string | null): void {
    this.selectedPortId = portId;
    this.activePrograms.clear();
  }

  public getSelectedOutputId(): string | null {
    return this.selectedPortId;
  }

  private getPort(): MIDIOutput | null {
    if (!this.access || !this.selectedPortId) return null;
    return this.access.outputs.get(this.selectedPortId) ?? null;
  }

  public sendEvent(opts: {
    channel: number;
    gmProgram: number;
    isPercussion: boolean;
    freqHz: number;
    durationSec: number;
    percussionNote?: number;
  }): void {
    const port = this.getPort();
    if (!port) return;

    const ch = Math.max(0, Math.min(15, opts.isPercussion ? 9 : opts.channel));
    if (!opts.isPercussion) {
      const prog = Math.max(0, Math.min(127, opts.gmProgram));
      if (this.activePrograms.get(ch) !== prog) {
        port.send([0xc0 | ch, prog]);
        this.activePrograms.set(ch, prog);
      }
    }

    let midiNote = opts.percussionNote ?? 60;
    let bendVal = 8192; // center pitch bend

    if (!opts.isPercussion) {
      const exactMidi = 69 + 12 * Math.log2(Math.max(20, opts.freqHz) / 440);
      midiNote = Math.max(21, Math.min(108, Math.round(exactMidi)));
      const semitoneDiff = exactMidi - midiNote; // -0.5 .. +0.5
      // Default MIDI pitch bend range = +-2 semitones (8192 units per 200 cents)
      bendVal = Math.max(0, Math.min(16383, Math.round(8192 + (semitoneDiff / 2) * 8192)));
      const lsb = bendVal & 0x7f;
      const msb = (bendVal >> 7) & 0x7f;
      port.send([0xe0 | ch, lsb, msb]);
    }

    port.send([0x90 | ch, midiNote, 96]);
    const durMs = Math.max(50, Math.min(8000, opts.durationSec * 1000));
    window.setTimeout(() => {
      try {
        port.send([0x80 | ch, midiNote, 0]);
      } catch {
        // Port mungkin terlepas
      }
    }, durMs);
  }
}

export const sharedWebMidiOutput = new WebMidiOutputManager();
