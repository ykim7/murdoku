import type { Puzzle } from '../types';
import { busStop } from './busStop';

// Load every puzzle JSON saved in src/data/puzzles/ (see the editor's
// "Save (.json)" button). These files are build-time data, not localStorage.
const files = import.meta.glob('./puzzles/*.json', { eager: true }) as Record<string, { default: Puzzle }>;

function isPuzzle(p: unknown): p is Puzzle {
  const q = p as Puzzle;
  return !!q && typeof q === 'object' && Array.isArray((q as Puzzle).suspects) && Array.isArray((q as Puzzle).zoneGrid);
}

export const builtInPuzzles: Puzzle[] = [busStop, ...Object.values(files).map((m) => m.default).filter(isPuzzle)];