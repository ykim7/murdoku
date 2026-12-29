import type { Grid, Notes } from '../engine/board';
import type { Mode, Puzzle } from '../types';
import { letterOf } from '../engine/board';
import { objectNameOf } from '../data/objects';
import type { ObjectInstance } from '../engine/layout';

interface BoardProps {
  puzzle: Puzzle;
  grid: Grid;
  notes: Notes;
  blocked: boolean[][];
  conflicts: boolean[][];
  cover: number[][];
  solid: boolean[][];
  instances: ObjectInstance[];
  wrong: boolean[];
  highlightSet: Set<number> | null;
  holding: [number, number] | null;
  selected: number | null;
  mode: Mode | null;
  activeCell: [number, number] | null;
  onCellClick: (r: number, c: number) => void;
  onCellPress: (r: number, c: number) => void;
  onCellPressCancel: () => void;
  onCellContextMenu: (r: number, c: number) => void;
}

interface CellProps {
  puzzle: Puzzle;
  r: number;
  c: number;
  value: number;
  notes: number[];
  blocked: boolean;
  conflict: boolean;
  coverId: number;
  solid: boolean;
  wrong: boolean;
  highlight: boolean;
  selected: boolean;
  active: boolean;
  holding: boolean;
  onCellClick: (r: number, c: number) => void;
  onCellPress: (r: number, c: number) => void;
  onCellPressCancel: () => void;
  onCellContextMenu: (r: number, c: number) => void;
}

function Cell({
  puzzle,
  r,
  c,
  value,
  notes,
  blocked,
  conflict,
  coverId,
  solid,
  wrong,
  highlight,
  selected,
  active,
  holding,
  onCellClick,
  onCellPress,
  onCellPressCancel,
  onCellContextMenu,
}: CellProps) {
  const n = puzzle.size;
  const zoneId = puzzle.zoneGrid[r][c];
  const zone = puzzle.zones.find((z) => z.id === zoneId)!;
  const suspect = value >= 0 ? puzzle.suspects[value] : null;
  const isAnchor = puzzle.objectGrid[r][c] !== 0;
  const label = objectNameOf(coverId);

  const top = r === 0 || puzzle.zoneGrid[r - 1][c] !== zoneId;
  const bottom = r === n - 1 || puzzle.zoneGrid[r + 1][c] !== zoneId;
  const left = c === 0 || puzzle.zoneGrid[r][c - 1] !== zoneId;
  const right = c === n - 1 || puzzle.zoneGrid[r][c + 1] !== zoneId;

  const zoneShadows: string[] = [];
  if (top) zoneShadows.push('inset 0 5px 0 0 #000');
  if (bottom) zoneShadows.push('inset 0 -5px 0 0 #000');
  if (left) zoneShadows.push('inset 5px 0 0 0 #000');
  if (right) zoneShadows.push('inset -5px 0 0 0 #000');

  let ring: string | null = null;
  if (conflict) ring = 'inset 0 0 0 3px #ff5b5b';
  else if (wrong) ring = 'inset 0 0 0 3px rgba(255, 59, 48, 0.85)';
  else if (highlight) ring = 'inset 0 0 0 3px #ffc300';
  else if (selected) ring = 'inset 0 0 0 3px #ffd166';
  else if (active) ring = 'inset 0 0 0 3px #ffffff';

  const boxShadow = [ring, ...zoneShadows].filter(Boolean).join(', ');

  const cls = ['cell', blocked && 'cell-blocked', solid && 'cell-solid', wrong && 'cell-wrong', highlight && 'cell-clue', holding && 'cell-holding']
    .filter(Boolean)
    .join(' ');

  const background = highlight
    ? `linear-gradient(rgba(255, 200, 0, 0.4), rgba(255, 200, 0, 0.4)), ${zone.color}`
    : zone.color;

  return (
    <div
      className={cls}
      style={{ background, boxShadow }}
      onClick={() => onCellClick(r, c)}
      onPointerDown={() => onCellPress(r, c)}
      onPointerLeave={() => onCellPressCancel()}
      onContextMenu={(e) => {
        e.preventDefault();
        onCellContextMenu(r, c);
      }}
    >
      {suspect ? (
        <span
          className="suspect-badge"
          style={{
            background: wrong ? '#ff3b30' : suspect.color,
            color: wrong ? '#ffffff' : 'rgba(0, 0, 0, 0.7)',
          }}
        >
          {letterOf(suspect.id)}
        </span>
      ) : solid ? null : blocked ? (
        <span className="block-mark">&times;</span>
      ) : notes.length > 0 ? (
        <span className="notes">
          {notes
            .slice()
            .sort((a, b) => a - b)
            .map((id) => (
              <span key={id} className="note" style={{ background: puzzle.suspects[id].color }}>
                {letterOf(id)}
              </span>
            ))}
        </span>
      ) : null}
      {isAnchor && label ? <span className="object-label">{label}</span> : null}
    </div>
  );
}

function ObjectOverlay({ instance, size }: { instance: ObjectInstance; size: number }) {
  const n = size;
  const left = (instance.c0 / n) * 100;
  const top = (instance.r0 / n) * 100;
  const width = ((instance.c1 - instance.c0 + 1) / n) * 100;
  const height = ((instance.r1 - instance.r0 + 1) / n) * 100;

  return (
    <div
      className="object-overlay"
      style={{
        left: `${left}%`,
        top: `${top}%`,
        width: `${width}%`,
        height: `${height}%`,
      }}
    />
  );
}

export function Board(props: BoardProps) {
  const {
    puzzle,
    grid,
    notes,
    blocked,
    conflicts,
    cover,
    solid,
    instances,
    wrong,
    highlightSet,
    holding,
    selected,
    mode,
    activeCell,
    onCellClick,
    onCellPress,
    onCellPressCancel,
    onCellContextMenu,
  } = props;
  const n = puzzle.size;

  return (
    <div className={`board ${mode ? `${mode}-mode` : ''}`}>
      {Array.from({ length: n }, (_, r) => (
        <div className="board-row" key={r}>
          {Array.from({ length: n }, (_, c) => (
            <Cell
              key={c}
              puzzle={puzzle}
              r={r}
              c={c}
              value={grid[r][c]}
              notes={notes[r][c]}
              blocked={blocked[r][c]}
              conflict={conflicts[r][c]}
              coverId={cover[r][c]}
              solid={solid[r][c]}
              wrong={wrong[grid[r][c]] === true}
              highlight={highlightSet ? highlightSet.has(cover[r][c]) : false}
              selected={selected !== null && grid[r][c] === selected}
              active={activeCell !== null && activeCell[0] === r && activeCell[1] === c}
              holding={holding !== null && holding[0] === r && holding[1] === c}
              onCellClick={onCellClick}
              onCellPress={onCellPress}
              onCellPressCancel={onCellPressCancel}
              onCellContextMenu={onCellContextMenu}
            />
          ))}
        </div>
      ))}
      {instances
        .filter((inst) => inst.r1 - inst.r0 > 0 || inst.c1 - inst.c0 > 0)
        .map((inst) => (
          <ObjectOverlay key={`${inst.id}-${inst.r0}-${inst.c0}`} instance={inst} size={n} />
        ))}
      {puzzle.zones.map(({ id, name }) => {
        const row = puzzle.zoneGrid.findIndex((cells) => cells.includes(id));
        if (row === -1 || !name.trim()) return null;

        const col = puzzle.zoneGrid[row].indexOf(id);
        const span = puzzle.zoneGrid[row][col + 1] === id ? 2 : 1;

        return (
          <span
            key={id}
            className="board-zone-label"
            style={{
              top: `calc(${(row / n) * 100}% + 7px)`,
              left: `calc(${(col / n) * 100}% + 7px)`,
              maxWidth: `calc(${(span / n) * 100}% - 14px)`,
            }}
          >
            {name}
          </span>
        );
      })}
    </div>
  );
}
