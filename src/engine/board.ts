export type Grid = number[][];
export type Notes = number[][][];

export function createGrid(size: number): Grid {
  return Array.from({ length: size }, () => Array<number>(size).fill(-1));
}

export function createNotes(size: number): Notes {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => [] as number[]),
  );
}

export function findSuspectOf(grid: Grid, suspectId: number): [number, number] | null {
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] === suspectId) return [r, c];
    }
  }
  return null;
}

export function placeSuspect(grid: Grid, suspectId: number, r: number, c: number): Grid {
  const next = grid.map((row) => row.slice());
  const prev = findSuspectOf(next, suspectId);
  if (prev) next[prev[0]][prev[1]] = -1;
  next[r][c] = suspectId;
  return next;
}

export function eraseCell(grid: Grid, r: number, c: number): Grid {
  const next = grid.map((row) => row.slice());
  next[r][c] = -1;
  return next;
}

export function clearCellNotes(notes: Notes, r: number, c: number): Notes {
  const next = notes.map((row) => row.map((cell) => cell.slice()));
  next[r][c] = [];
  return next;
}

export function toggleCandidate(notes: Notes, r: number, c: number, suspectId: number): Notes {
  const next = notes.map((row) => row.map((cell) => cell.slice()));
  const cell = next[r][c];
  const idx = cell.indexOf(suspectId);
  if (idx >= 0) cell.splice(idx, 1);
  else cell.push(suspectId);
  next[r][c] = cell;
  return next;
}

export function removeNotesOf(notes: Notes, suspectId: number): Notes {
  return notes.map((row) => row.map((cell) => cell.filter((id) => id !== suspectId)));
}

export function computeBlocked(grid: Grid, manualX: boolean[][]): boolean[][] {
  const n = grid.length;
  const b = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (manualX[r][c]) b[r][c] = true;
    }
  }
  for (let id = 0; id < n; id++) {
    const p = findSuspectOf(grid, id);
    if (!p) continue;
    const [pr, pc] = p;
    for (let x = 0; x < n; x++) {
      b[pr][x] = true;
      b[x][pc] = true;
    }
    b[pr][pc] = false;
  }
  return b;
}

export function clearNotesBlocked(notes: Notes, blocked: boolean[][]): Notes {
  let changed = false;
  const next = notes.map((row, r) =>
    row.map((cell, c) => {
      if (blocked[r][c] && cell.length > 0) {
        changed = true;
        return [];
      }
      return cell;
    }),
  );
  return changed ? next : notes;
}

/** A cell is in conflict when another suspect shares its row or column. */
export function getConflicts(grid: Grid): boolean[][] {
  const n = grid.length;
  const out = grid.map((row) => Array<boolean>(row.length).fill(false));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c] < 0) continue;
      for (let c2 = 0; c2 < n; c2++) {
        if (c2 !== c && grid[r][c2] >= 0) out[r][c] = true;
      }
      for (let r2 = 0; r2 < n; r2++) {
        if (r2 !== r && grid[r2][c] >= 0) out[r][c] = true;
      }
    }
  }
  return out;
}

export function isSolved(grid: Grid, solution: Grid): boolean {
  const n = grid.length;
  for (let id = 0; id < n; id++) {
    const pos = findSuspectOf(grid, id);
    if (!pos) return false;
    if (solution[pos[0]][pos[1]] !== id) return false;
  }
  return true;
}

export function placedSuspects(grid: Grid): number {
  let count = 0;
  for (const row of grid) for (const v of row) if (v >= 0) count++;
  return count;
}

export function letterOf(id: number): string {
  return id === 6 ? 'V' : String.fromCharCode(65 + id);
}

export function idFromLetter(ch: string): number | null {
  const c = ch.toUpperCase();
  if (c === 'V') return 6;
  if (c >= 'A' && c <= 'F') return c.charCodeAt(0) - 65;
  return null;
}

export function inferSexFromClue(text: string): 'M' | 'F' | null {
  if (/\bshe\b/i.test(text)) return 'F';
  if (/\bhe\b/i.test(text)) return 'M';
  return null;
}