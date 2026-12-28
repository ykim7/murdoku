import type { Puzzle } from '../types';
import { letterOf } from '../engine/board';

interface SuspectPaletteProps {
  puzzle: Puzzle;
  placed: boolean[];
  wrong?: boolean[];
  selected: number | null;
  onSelect: (id: number) => void;
}

export function SuspectPalette({ puzzle, placed, wrong, selected, onSelect }: SuspectPaletteProps) {
  return (
    <div className="palette">
      {puzzle.suspects.map((s) => (
        <button
          key={s.id}
          className={`token ${selected === s.id ? 'token-selected' : ''} ${placed[s.id] ? 'token-placed' : ''} ${
            wrong && wrong[s.id] ? 'token-wrong' : ''
          }`}
          onClick={() => onSelect(s.id)}
        >
          <span
            className="token-dot"
            style={{ background: s.color, color: 'rgba(0,0,0,0.65)' }}
          >
            {letterOf(s.id)}
          </span>
          <span className="token-name">
            {s.name}
            <span className={`sex ${s.sex === 'F' ? 'sex-f' : 'sex-m'}`}>{s.sex === 'F' ? '♀' : '♂'}</span>
          </span>
        </button>
      ))}
    </div>
  );
}