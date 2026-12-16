import { InstrumentType, Laras, SistemNada } from '../model/types';

export interface KeyEventInput {
  code: string;
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
}

export interface KeymapContext {
  modeInput: 'angka' | 'kepatihan';
  laras: Laras;
  sistemNada?: SistemNada;
  instrumentType: InstrumentType;
  pendingSequence: '8' | '9' | null;
  pendingModifiers: string[];
  pendingPlesedan: 1 | 2 | 3 | 4 | 5 | 6 | 7 | null;
  waitingKempyungSecondNote: boolean;
  sibeliusMode?: boolean;
  sibeliusDurationMode?: boolean;
}

export type KeyAction =
  | { type: 'noop' }
  | { type: 'error'; message: string }
  | { type: 'start_sequence'; key: '8' | '9' }
  | { type: 'cancel_sequence' }
  | { type: 'push_modifier'; mod: string }
  | { type: 'set_plesedan'; degree: 1 | 2 | 3 | 4 | 5 | 6 | 7 }
  | { type: 'start_kempyung' }
  | { type: 'toggle_kromatik'; kind: 'naik' | 'turun' | 'pugar' }
  | { type: 'toggle_titik' }
  | {
      type: 'insert_note';
      derajat: 1 | 2 | 3 | 4 | 5 | 6 | 7;
      oktaf: -2 | -1 | 0 | 1 | 2;
      oktafAlt7?: boolean;
    }
  | { type: 'insert_sela' }
  | { type: 'insert_perpanjangan' }
  | { type: 'insert_penanda'; kode: string }
  | { type: 'insert_kendhang'; kode: string }
  | { type: 'shift_active_octave'; delta: -1 | 1 }
  | { type: 'repitch'; delta: -1 | 1 }
  | { type: 'toggle_active_underline'; level: 1 | 2 }
  | {
      type: 'navigate';
      direction: 'left' | 'right' | 'up' | 'down';
      extendSelection: boolean;
    }
  | { type: 'advance_cell' }
  | { type: 'new_line_gatra' }
  | { type: 'insert_gatra_after' }
  | { type: 'backspace' }
  | { type: 'delete_selection' }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'copy' }
  | { type: 'cut' }
  | { type: 'paste' }
  | { type: 'select_all' }
  | { type: 'print' }
  | { type: 'save' }
  | { type: 'open_help' }
  | { type: 'set_sibelius_duration'; digit: 1 | 2 | 3 | 4 | 5 | 6 | 7 };

const DIGIT_CODES: Record<string, 1 | 2 | 3 | 4 | 5 | 6 | 7> = {
  Digit1: 1,
  Digit2: 2,
  Digit3: 3,
  Digit4: 4,
  Digit5: 5,
  Digit6: 6,
  Digit7: 7,
  Numpad1: 1,
  Numpad2: 2,
  Numpad3: 3,
  Numpad4: 4,
  Numpad5: 5,
  Numpad6: 6,
  Numpad7: 7,
};

const LOWER_LETTER_DEGREES: Record<string, 1 | 2 | 3 | 4 | 5 | 6 | 7> = {
  KeyQ: 1,
  KeyW: 2,
  KeyE: 3,
  KeyR: 4,
  KeyT: 5,
  KeyY: 6,
  KeyU: 7,
};

const SHIFT_KENDHANG_MAP: Record<string, string> = {
  Digit8: 'hut',
  Minus: 'ndong',
  BracketLeft: 'ndak',
  BracketRight: 'teg',
  Quote: 'plak',
  Semicolon: 'tlong',
  KeyA: 'trang',
  KeyB: 'dhen',
  KeyC: 'dhah',
  KeyD: 'ndang',
  KeyH: 'hen',
  KeyI: 'tak',
  KeyJ: 'tlung',
  KeyK: 'ket',
  KeyL: 'lung',
  KeyM: 'kret',
  KeyN: 'dlong',
  KeyO: 'tong',
  KeyP: 'thung',
  KeyS: 'sut',
  KeyV: 'ndlok',
  KeyX: 'dhang',
  KeyZ: 'tok',
};

const PLAIN_KENDHANG_MAP: Record<string, string> = {
  Quote: 'dlang',
  Semicolon: 'lang',
  KeyB: 'tlok',
  KeyM: 'ndout',
  KeyV: 'dhet',
};

function checkScaleAllowed(
  deg: 1 | 2 | 3 | 4 | 5 | 6 | 7,
  laras: Laras,
  sistemNada?: SistemNada
): KeyAction | null {
  const effectiveSistem = sistemNada ?? laras;
  if (effectiveSistem === 'slendro' && (deg === 4 || deg === 7)) {
    return {
      type: 'error',
      message: `Nada ${deg} tidak ada di laras sléndro.`,
    };
  }
  if (
    (effectiveSistem === 'pentatonik_mayor' || effectiveSistem === 'pentatonik_minor') &&
    (deg === 4 || deg === 7)
  ) {
    return {
      type: 'error',
      message: `Nada ${deg} bukan nada tangga nada pentatonik.`,
    };
  }
  return null;
}

export function mapKeyEventToAction(
  ev: KeyEventInput,
  ctx: KeymapContext
): KeyAction {
  const { code, shiftKey, ctrlKey, metaKey, altKey } = ev;
  const cmdOrCtrl = ctrlKey || metaKey;

  if (code === 'F1') {
    return { type: 'open_help' };
  }

  // Pintasan editor standar Ctrl / Cmd
  if (cmdOrCtrl && !altKey) {
    if (code === 'KeyZ') return shiftKey ? { type: 'redo' } : { type: 'undo' };
    if (code === 'KeyY' && !shiftKey) return { type: 'redo' };
    if (code === 'KeyC' && !shiftKey) return { type: 'copy' };
    if (code === 'KeyX' && !shiftKey) return { type: 'cut' };
    if (code === 'KeyV' && !shiftKey) return { type: 'paste' };
    if (code === 'KeyA' && !shiftKey) return { type: 'select_all' };
    if (code === 'KeyP' && !shiftKey) return { type: 'print' };
    if (code === 'KeyS' && !shiftKey) return { type: 'save' };
    if (code === 'ArrowUp') return { type: 'navigate', direction: 'up', extendSelection: shiftKey };
    if (code === 'ArrowDown') return { type: 'navigate', direction: 'down', extendSelection: shiftKey };
    return { type: 'noop' };
  }

  // Handle sequence 8 -> 7 or 9 -> 7
  if (ctx.pendingSequence) {
    if ((code === 'Digit7' || code === 'Numpad7') && !shiftKey && !altKey) {
      const slendroErr = checkScaleAllowed(7, ctx.laras, ctx.sistemNada);
      if (slendroErr) return slendroErr;
      return {
        type: 'insert_note',
        derajat: 7,
        oktaf: ctx.pendingSequence === '8' ? -1 : 1,
        oktafAlt7: true,
      };
    }
    if (code === 'Escape') {
      return { type: 'cancel_sequence' };
    }
    // Jika tidak cocok, biarkan key diproses (UI/reducer membatalkan awalan)
  }

  // Navigasi & pengeditan struktural
  if (code === 'Escape') {
    return { type: 'cancel_sequence' };
  }
  if (code === 'Backspace') {
    return { type: 'backspace' };
  }
  if (code === 'Delete') {
    return { type: 'delete_selection' };
  }
  if (code === 'Enter' || code === 'NumpadEnter') {
    return shiftKey ? { type: 'insert_gatra_after' } : { type: 'new_line_gatra' };
  }
  if (code === 'Tab') {
    return { type: 'advance_cell' };
  }
  if (code === 'Space' && !shiftKey && !altKey) {
    return { type: 'advance_cell' };
  }

  if (code === 'ArrowLeft') {
    return { type: 'navigate', direction: 'left', extendSelection: shiftKey };
  }
  if (code === 'ArrowRight') {
    return { type: 'navigate', direction: 'right', extendSelection: shiftKey };
  }
  if (code === 'ArrowUp') {
    if (altKey) return { type: 'shift_active_octave', delta: 1 };
    if (shiftKey) return { type: 'navigate', direction: 'up', extendSelection: true };
    return { type: 'repitch', delta: 1 };
  }
  if (code === 'ArrowDown') {
    if (altKey) return { type: 'shift_active_octave', delta: -1 };
    if (shiftKey) return { type: 'navigate', direction: 'down', extendSelection: true };
    return { type: 'repitch', delta: -1 };
  }

  // Pintasan Sibelius:
  // - Numeric Keypad (Numpad1..7, Numpad0, NumpadDecimal, NumpadAdd, NumpadSubtract) selalu bertindak sebagai Keypad Durasi/Tanda Diam ala Avid Sibelius
  // - KeyR = tanda diam (rest)
  // - Digit1..7 (baris atas) = durasi saat sibeliusDurationMode aktif, atau nada saat mode Input Nada aktif
  if (ctx.sibeliusMode && !altKey && !shiftKey) {
    if (code === 'KeyR' || code === 'Numpad0') {
      return { type: 'insert_sela' };
    }
    if (code === 'NumpadDecimal') {
      return { type: 'set_sibelius_duration', digit: 5 };
    }
    if (code === 'NumpadAdd') {
      return { type: 'toggle_kromatik', kind: 'naik' };
    }
    if (code === 'NumpadSubtract') {
      return { type: 'toggle_kromatik', kind: 'turun' };
    }
    if (code.startsWith('Numpad')) {
      const numpadDigit = DIGIT_CODES[code];
      if (numpadDigit !== undefined) {
        return { type: 'set_sibelius_duration', digit: numpadDigit };
      }
    }
    if (ctx.sibeliusDurationMode) {
      const sibDigit = DIGIT_CODES[code];
      if (sibDigit !== undefined) {
        return { type: 'set_sibelius_duration', digit: sibDigit };
      }
    }
  }

  // MODE INPUT: NOT ANGKA (12-TET & Diatonis / Kepatihan Angka)
  if (ctx.modeInput === 'angka') {
    if (altKey && shiftKey && code === 'Minus') {
      return { type: 'toggle_active_underline', level: 2 };
    }
    if (shiftKey && code === 'Minus' && !altKey) {
      return { type: 'toggle_active_underline', level: 1 };
    }
    if (!shiftKey && !altKey && code === 'Minus') {
      return { type: 'insert_perpanjangan' };
    }
    if (!shiftKey && !altKey && (code === 'Digit0' || code === 'Numpad0')) {
      return { type: 'insert_sela' };
    }
    if (!shiftKey && !altKey && code === 'Quote') {
      return { type: 'shift_active_octave', delta: 1 };
    }
    if (!shiftKey && !altKey && code === 'Comma') {
      return { type: 'shift_active_octave', delta: -1 };
    }
    if (!shiftKey && !altKey && code === 'Period') {
      return { type: 'toggle_titik' };
    }
    if (!shiftKey && !altKey && code === 'Slash') {
      return { type: 'toggle_kromatik', kind: 'naik' };
    }
    if (!shiftKey && !altKey && (code === 'Backslash' || code === 'KeyB')) {
      return { type: 'toggle_kromatik', kind: 'turun' };
    }
    if (!shiftKey && !altKey && code === 'KeyN') {
      return { type: 'toggle_kromatik', kind: 'pugar' };
    }

    const digit = DIGIT_CODES[code];
    if (digit !== undefined && !altKey) {
      const err = checkScaleAllowed(digit, ctx.laras, ctx.sistemNada);
      if (err) return err;
      return {
        type: 'insert_note',
        derajat: digit,
        oktaf: shiftKey ? 1 : 0,
      };
    }

    return { type: 'noop' };
  }

  // MODE INPUT: KEPATIHAN (Petunjuk Teknis Font Kridhamardawa hlm. 2–14)
  if (altKey) return { type: 'noop' };

  // Angka 1–7 (tengah atau Shift = tinggi)
  const digit = DIGIT_CODES[code];
  if (digit !== undefined) {
    const err = checkScaleAllowed(digit, ctx.laras, ctx.sistemNada);
    if (err) return err;
    return {
      type: 'insert_note',
      derajat: digit,
      oktaf: shiftKey ? 1 : 0,
    };
  }

  // Digit 8, 9, 0
  if (code === 'Digit8' || code === 'Numpad8') {
    if (shiftKey) return { type: 'insert_kendhang', kode: 'hut' };
    return { type: 'start_sequence', key: '8' };
  }
  if (code === 'Digit9' || code === 'Numpad9') {
    if (shiftKey) return { type: 'push_modifier', mod: 'S9' };
    return { type: 'start_sequence', key: '9' };
  }
  if (code === 'Digit0' || code === 'Numpad0') {
    if (shiftKey) return { type: 'push_modifier', mod: 'S0' };
    return { type: 'noop' };
  }

  // q w e r t y u = nada 1..7 oktaf rendah (plain), Shift+Q..U = plèsèdan 1..7
  const lowerLetterDeg = LOWER_LETTER_DEGREES[code];
  if (lowerLetterDeg !== undefined) {
    if (shiftKey) {
      return { type: 'set_plesedan', degree: lowerLetterDeg };
    }
    const err = checkScaleAllowed(lowerLetterDeg, ctx.laras, ctx.sistemNada);
    if (err) return err;
    return {
      type: 'insert_note',
      derajat: lowerLetterDeg,
      oktaf: -1,
    };
  }

  // Titik = Sela; Shift+. = Menuju ke alternatif (⇘)
  if (code === 'Period') {
    return shiftKey
      ? { type: 'insert_penanda', kode: 'ALT' }
      : { type: 'insert_sela' };
  }

  // Koma = jeda vokal; Shift+, = Menuju ke (⇒)
  if (code === 'Comma') {
    return shiftKey
      ? { type: 'insert_penanda', kode: 'MENUJU' }
      : { type: 'push_modifier', mod: ',' };
  }

  // - = Kĕmpyang (plain), Ndòng (Shift)
  if (code === 'Minus') {
    return shiftKey
      ? { type: 'insert_kendhang', kode: 'ndong' }
      : { type: 'push_modifier', mod: '-' };
  }

  // = = Kĕthùk (plain), Kĕnòng Japan (Shift+=)
  if (code === 'Equal') {
    return shiftKey
      ? { type: 'push_modifier', mod: 'SJ' }
      : { type: 'push_modifier', mod: '=' };
  }

  // / = Kempyung separator (plain), Kòsòk maju (Shift+/)
  if (code === 'Slash') {
    return shiftKey
      ? { type: 'push_modifier', mod: 'KM' }
      : { type: 'start_kempyung' };
  }

  // \ = Kòsòk mundùr (Shift+\)
  if (code === 'Backslash') {
    return shiftKey ? { type: 'push_modifier', mod: 'KD' } : { type: 'noop' };
  }

  // [ and ]
  if (code === 'BracketLeft') {
    return shiftKey
      ? { type: 'insert_kendhang', kode: 'ndak' }
      : { type: 'insert_penanda', kode: 'ULANG-BUKA' };
  }
  if (code === 'BracketRight') {
    return shiftKey
      ? { type: 'insert_kendhang', kode: 'teg' }
      : { type: 'insert_penanda', kode: 'ULANG-TUTUP' };
  }

  // ` / ~
  if (code === 'Backquote') {
    return shiftKey
      ? { type: 'insert_penanda', kode: 'GETER' }
      : { type: 'push_modifier', mod: '`' };
  }

  // Shift + huruf atau tanda kendhang
  if (shiftKey) {
    if (code === 'KeyG') return { type: 'push_modifier', mod: 'SG' };
    if (code === 'KeyF') return { type: 'noop' };
    const kh = SHIFT_KENDHANG_MAP[code];
    if (kh) return { type: 'insert_kendhang', kode: kh };
    return { type: 'noop' };
  }

  // Plain huruf & simbol
  switch (code) {
    case 'KeyN':
      return { type: 'push_modifier', mod: 'N' };
    case 'KeyP':
      return { type: 'push_modifier', mod: 'P' };
    case 'KeyG':
      return { type: 'push_modifier', mod: 'G' };
    case 'KeyJ':
      return { type: 'push_modifier', mod: 'J' };
    case 'KeyK':
      return { type: 'push_modifier', mod: 'K' };
    case 'KeyL':
      return { type: 'push_modifier', mod: 'L' };
    case 'KeyZ':
      return { type: 'push_modifier', mod: 'Z' };
    case 'KeyC':
      return { type: 'push_modifier', mod: 'C' };
    case 'KeyX':
      return { type: 'push_modifier', mod: 'X' };
    case 'KeyF':
      return { type: 'insert_penanda', kode: 'F' };
    case 'KeyS':
      return { type: 'insert_penanda', kode: 'S' };
    case 'KeyA':
      return { type: 'insert_penanda', kode: 'A' };
    case 'KeyO':
      return { type: 'insert_penanda', kode: 'O' };
    case 'KeyD':
      return { type: 'insert_penanda', kode: 'D' };
    case 'KeyH':
      return { type: 'insert_penanda', kode: 'H' };
    case 'KeyI':
      return { type: 'insert_penanda', kode: 'I' };
    default: {
      const plainKh = PLAIN_KENDHANG_MAP[code];
      if (plainKh) return { type: 'insert_kendhang', kode: plainKh };
      return { type: 'noop' };
    }
  }
}
