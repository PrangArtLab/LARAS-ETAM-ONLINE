import { EditorAction } from './reducer';

// OPSIONAL F20.1: Makro sederhana dalam batas partitur (tanpa akses jaringan/penyimpanan eksternal)
export interface SavedMacro {
  id: string;
  nama: string;
  steps: EditorAction[];
  dibuatPada: string;
}

const ALLOWED_MACRO_TYPES = new Set<EditorAction['type']>([
  'PUSH_MODIFIER',
  'TOGGLE_MODIFIER_ON_ACTIVE_OR_PENDING',
  'SET_PLESEDAN',
  'START_KEMPYUNG',
  'INSERT_NOTE',
  'INSERT_SELA',
  'INSERT_PERPANJANGAN',
  'INSERT_PENANDA',
  'INSERT_KENDHANG',
  'SHIFT_ACTIVE_OCTAVE',
  'RE_PITCH_ACTIVE',
  'TOGGLE_ACTIVE_UNDERLINE',
  'ADVANCE_CELL',
  'SWAP_LAYERS_1_2',
  'TRANSFORM_SELECTION',
]);

export function filterSafeMacroStep(action: EditorAction): EditorAction | null {
  if (!ALLOWED_MACRO_TYPES.has(action.type)) return null;
  return JSON.parse(JSON.stringify(action)) as EditorAction;
}

export function replayMacroOnSelection(
  macro: SavedMacro,
  dispatch: (action: EditorAction) => void
): number {
  let executed = 0;
  for (const step of macro.steps) {
    const safe = filterSafeMacroStep(step);
    if (safe) {
      dispatch(safe);
      executed += 1;
    }
  }
  return executed;
}
