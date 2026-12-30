import type { Puzzle } from '../types';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`API ${init?.method ?? 'GET'} ${path} failed: ${res.status} ${text}`);
  }
  return (await res.json()) as T;
}

export function listPuzzles(): Promise<Puzzle[]> {
  return request<Puzzle[]>('/api/puzzles');
}

export function savePuzzle(puzzle: Puzzle): Promise<Puzzle> {
  return request<Puzzle>('/api/puzzles', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(puzzle),
  });
}

export function deletePuzzle(id: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/api/puzzles/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
