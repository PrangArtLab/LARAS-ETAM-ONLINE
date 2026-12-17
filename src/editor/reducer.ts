// Patch blok SET_TIME_SIGNATURE di src/editor/reducer.ts
// Pastikan `nextScore`, `state.activeCell`, `isTwoRowInstrument`, dan `resizeGatraCells` tersedia di scope reducer.

export function applyTimeSignaturePatch(
  nextScore: any,
  state: any,
  action: {
    scope?: 'score' | 'section' | 'gatra';
    spec: any;
    targetCells: number;
    resizeCells?: boolean;
  }
) {
  const scope = action.scope ?? 'score';

  if (scope === 'score') {
    if (nextScore.biramaDefault) {
      nextScore.biramaDefault = action.spec;
    }
    if (action.resizeCells !== false) {
      for (const bag of nextScore.bagian ?? []) {
        if (bag.biramaOverride) continue;
        for (const ins of bag.instrumen ?? []) {
          const twoRow = isTwoRowInstrument(ins.jenis);
          ins.gatra = (ins.gatra ?? []).map((g: any) =>
            g.biramaOverride ? g : resizeGatraCells(g, action.targetCells, twoRow)
          );
        }
      }
    }
    return state;
  }

  if (scope === 'section') {
    const bag = nextScore.bagian?.[state.activeCell.bagianIdx];
    if (!bag) return state;
    bag.biramaOverride = action.spec;
    if (action.resizeCells !== false) {
      for (const ins of bag.instrumen ?? []) {
        const twoRow = isTwoRowInstrument(ins.jenis);
        ins.gatra = (ins.gatra ?? []).map((g: any) =>
          g.biramaOverride ? g : resizeGatraCells(g, action.targetCells, twoRow)
        );
      }
    }
    return state;
  }

  // scope === 'gatra': ubah hanya instrumen yang sedang aktif di activeCell
  const bag = nextScore.bagian?.[state.activeCell.bagianIdx];
  const ins = bag?.instrumen?.[state.activeCell.instrumenIdx];
  const g = ins?.gatra?.[state.activeCell.gatraIdx];
  if (!ins || !g) return state;

  const twoRow = isTwoRowInstrument(ins.jenis);
  const updated =
    action.resizeCells !== false
      ? resizeGatraCells(g, action.targetCells, twoRow)
      : { ...g };
  updated.biramaOverride = action.spec;
  ins.gatra[state.activeCell.gatraIdx] = updated;
  return state;
}

function isTwoRowInstrument(_jenis: unknown): boolean {
  return false;
}

function resizeGatraCells(g: any, targetCells: number, _twoRow: boolean): any {
  const cells = Array.isArray(g?.cells) ? [...g.cells] : [];
  if (cells.length === targetCells) {
    return { ...g, cells };
  }
  if (cells.length > targetCells) {
    return { ...g, cells: cells.slice(0, Math.max(0, targetCells)) };
  }
  const padCount = Math.max(0, targetCells - cells.length);
  return { ...g, cells: [...cells, ...Array(padCount).fill(null)] };
}
