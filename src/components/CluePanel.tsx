import type { Puzzle } from '../types';
import { letterOf } from '../engine/board';

interface CluePanelProps {
  puzzle: Puzzle;
  selected: number | null;
  placed?: boolean[];
  onSelect?: (id: number) => void;
}

export function CluePanel({ puzzle, selected, placed, onSelect }: CluePanelProps) {
  const generals = puzzle.generalClues ?? [];
  return (
    <div className="clue-panel">
      {generals.length > 0 && (
        <>
          <h2 className="panel-title">General hints</h2>
          <ul className="clue-list general-list">
            {generals.map((g, i) => (
              <li key={i} className="clue general-clue">
                <span className="clue-text">{g}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <h2 className="panel-title">Clues</h2>
      <ul className="clue-list">
        {puzzle.suspects.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              className={`clue ${selected === s.id ? 'clue-selected' : ''} ${placed?.[s.id] ? 'clue-placed' : ''}`}
              aria-pressed={selected === s.id}
              onClick={() => onSelect?.(s.id)}
            >
              <span className="clue-letter" style={{ background: s.color }}>
                {letterOf(s.id)}
              </span>
              <span className="clue-body">
                <span className="clue-name">
                  {s.name}
                  <span className={`sex ${s.sex === 'F' ? 'sex-f' : 'sex-m'}`}>{s.sex === 'F' ? '♀' : '♂'}</span>
                </span>
                <span className="clue-text">{s.clue}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ZoneLegend({ puzzle }: { puzzle: Puzzle }) {
  return (
    <div className="zone-legend">
      <h2 className="panel-title">Locations</h2>
      <ul>
        {puzzle.zones.map((z) => (
          <li key={z.id}>
            <span className="zone-swatch" style={{ background: z.color }} />
            <span>{z.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
