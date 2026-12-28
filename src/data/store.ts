import type { Puzzle } from '../types';

const KEY = 'murdoku.savedPuzzles';

export function loadSavedPuzzles(): Puzzle[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? (arr as Puzzle[]) : [];
  } catch {
    return [];
  }
}

export function persistSavedPuzzles(list: Puzzle[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}