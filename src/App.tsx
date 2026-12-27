import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { busStop } from './data/busStop';
import type { Grid, Notes } from './engine/board';
import type { Mode } from './types';
import {
  clearCellNotes,
  clearNotesBlocked,
  computeBlocked,
  createGrid,
  createNotes,
  eraseCell,
  findSuspectOf,
  getConflicts,
  isSolved,
  placeSuspect,
  placedSuspects,
  removeNotesOf,
  toggleCandidate,
} from './engine/board';
import { Board } from './components/Board';
import { SuspectPalette } from './components/SuspectPalette';
import { CluePanel, ZoneLegend } from './components/CluePanel';
import { computeObjectLayout } from './engine/layout';
import { objectIdsMentioned } from './data/objects';

const PUZZLE = busStop;
const SIZE = PUZZLE.size;

function createBool(): boolean[][] {
  return Array.from({ length: SIZE }, () => Array<boolean>(SIZE).fill(false));
}

interface BoardState {
  grid: Grid;
  notes: Notes;
  manualX: boolean[][];
}

interface HistoryState {
  past: BoardState[];
  present: BoardState;
}

function createBoardState(): BoardState {
  return { grid: createGrid(SIZE), notes: createNotes(SIZE), manualX: createBool() };
}

function sanitize(s: BoardState): BoardState {
  const blocked = computeBlocked(s.grid, s.manualX);
  return { ...s, notes: clearNotesBlocked(s.notes, blocked) };
}

type Action =
  | { type: 'place'; suspect: number; r: number; c: number }
  | { type: 'toggleNote'; suspect: number; r: number; c: number }
  | { type: 'toggleX'; r: number; c: number }
  | { type: 'erase'; r: number; c: number }
  | { type: 'undo' }
  | { type: 'reset' };

function reducer(state: HistoryState, action: Action): HistoryState {
  const { past, present } = state;
  const push = (next: BoardState): HistoryState => ({
    past: [...past, present],
    present: sanitize(next),
  });

  switch (action.type) {
    case 'place': {
      const { suspect, r, c } = action;
      return push({
        grid: placeSuspect(present.grid, suspect, r, c),
        notes: removeNotesOf(clearCellNotes(present.notes, r, c), suspect),
        manualX: present.manualX,
      });
    }
    case 'toggleNote': {
      const { suspect, r, c } = action;
      return push({
        grid: present.grid,
        notes: toggleCandidate(present.notes, r, c, suspect),
        manualX: present.manualX,
      });
    }
    case 'toggleX': {
      const { r, c } = action;
      const manualX = present.manualX.map((row) => row.slice());
      manualX[r][c] = !manualX[r][c];
      return push({ grid: present.grid, notes: present.notes, manualX });
    }
    case 'erase': {
      const { r, c } = action;
      return push({
        grid: eraseCell(present.grid, r, c),
        notes: clearCellNotes(present.notes, r, c),
        manualX: present.manualX,
      });
    }
    case 'undo': {
      if (past.length === 0) return state;
      return { past: past.slice(0, -1), present: past[past.length - 1] };
    }
    case 'reset':
      return { past: [], present: createBoardState() };
    default:
      return state;
  }
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, () => ({
    past: [],
    present: createBoardState(),
  }));

  const { grid, notes, manualX } = state.present;

  const [selected, setSelected] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);
  const [activeCell, setActiveCell] = useState<[number, number] | null>(null);
  const [wrong, setWrong] = useState<boolean[]>(() => Array<boolean>(SIZE).fill(false));
  const [checked, setChecked] = useState(false);

  const conflicts = useMemo(() => getConflicts(grid), [grid]);
  const solved = useMemo(() => isSolved(grid, PUZZLE.solution), [grid]);
  const placedCount = useMemo(() => placedSuspects(grid), [grid]);
  const placed = useMemo(() => {
    const arr = Array<boolean>(SIZE).fill(false);
    for (let id = 0; id < SIZE; id++) arr[id] = findSuspectOf(grid, id) !== null;
    return arr;
  }, [grid]);
  const blocked = useMemo(() => computeBlocked(grid, manualX), [grid, manualX]);
  const objectLayout = useMemo(() => computeObjectLayout(PUZZLE.objectGrid), []);
  const clueHighlights = useMemo(
    () => PUZZLE.suspects.map((s) => new Set(objectIdsMentioned(s.clue))),
    [],
  );
  const highlightSet = selected !== null ? clueHighlights[selected] : null;
  const canUndo = state.past.length > 0;
  const wrongCount = useMemo(() => wrong.filter(Boolean).length, [wrong]);

  // Clear the check result whenever the board changes.
  useEffect(() => {
    setWrong(Array<boolean>(SIZE).fill(false));
    setChecked(false);
  }, [state.present]);

  const handleCellClick = useCallback(
    (r: number, c: number) => {
      setActiveCell([r, c]);

      if (objectLayout.solid[r][c]) return;

      if (mode === 'notes') {
        if (selected === null) return;
        if (grid[r][c] >= 0 || blocked[r][c]) return;
        dispatch({ type: 'toggleNote', suspect: selected, r, c });
        return;
      }

      if (mode === 'place') {
        if (selected === null) return;
        if (grid[r][c] >= 0 || blocked[r][c]) return;
        dispatch({ type: 'place', suspect: selected, r, c });
        return;
      }

      if (mode === 'x') {
        if (grid[r][c] >= 0) return;
        dispatch({ type: 'toggleX', r, c });
        return;
      }

      if (grid[r][c] >= 0) setSelected(grid[r][c]);
    },
    [mode, selected, grid, blocked, objectLayout],
  );

  const handleSelect = useCallback((id: number) => {
    setSelected((cur) => (cur === id ? null : id));
  }, []);

  const toggleMode = useCallback((m: Mode) => {
    setMode((cur) => (cur === m ? null : m));
  }, []);

  const undo = useCallback(() => dispatch({ type: 'undo' }), []);

  const check = useCallback(() => {
    const next = Array<boolean>(SIZE).fill(false);
    for (let id = 0; id < SIZE; id++) {
      const p = findSuspectOf(grid, id);
      if (p && PUZZLE.solution[p[0]][p[1]] !== id) next[id] = true;
    }
    setWrong(next);
    setChecked(true);
  }, [grid]);

  const reset = useCallback(() => {
    dispatch({ type: 'reset' });
    setSelected(null);
    setActiveCell(null);
    setMode(null);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      if (k >= '1' && k <= '7') {
        setSelected(Number(k) - 1);
        return;
      }
      if (/^[a-gA-G]$/.test(k)) {
        setSelected(k.toUpperCase().charCodeAt(0) - 65);
        return;
      }
      if (k === '0') {
        setSelected(null);
        return;
      }
      if (k === 'Backspace' || k === 'Delete') {
        if (activeCell) dispatch({ type: 'erase', r: activeCell[0], c: activeCell[1] });
        return;
      }
      if (k.toLowerCase() === 'n') {
        toggleMode('notes');
        return;
      }
      if (k.toLowerCase() === 'p') {
        toggleMode('place');
        return;
      }
      if (k.toLowerCase() === 'x') {
        toggleMode('x');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeCell, undo, toggleMode]);

  const murderer = PUZZLE.suspects[PUZZLE.murdererId];

  return (
    <div className="app">
      <header className="header">
        <h1>{PUZZLE.title}</h1>
        <div className="header-meta">
          <span>Murdoku · {SIZE}x{SIZE}</span>
          <span className="muted">
            {placedCount}/{SIZE} placed
          </span>
        </div>
      </header>

      <div className="layout">
        <div className="board-wrap">
          {solved && (
            <div className="banner">
              Solved! The murderer is <strong>{murderer.name}</strong>.
            </div>
          )}
          <Board
            puzzle={PUZZLE}
            grid={grid}
            notes={notes}
            blocked={blocked}
            conflicts={conflicts}
            selected={selected}
            mode={mode}
            activeCell={activeCell}
            cover={objectLayout.cover}
            solid={objectLayout.solid}
            instances={objectLayout.instances}
            wrong={wrong}
            highlightSet={highlightSet}
            onCellClick={handleCellClick}
            onCellContextMenu={(r, c) => dispatch({ type: 'erase', r, c })}
          />
        </div>

        <aside className="side">
          <ZoneLegend puzzle={PUZZLE} />
          <h2 className="panel-title">Suspects</h2>
          <SuspectPalette puzzle={PUZZLE} placed={placed} wrong={wrong} selected={selected} onSelect={handleSelect} />
          <CluePanel puzzle={PUZZLE} selected={selected} onSelect={handleSelect} />
        </aside>
      </div>

      <footer className="toolbar">
        <button className={`btn ${mode === 'notes' ? 'btn-on' : ''}`} onClick={() => toggleMode('notes')}>
          Notes (N)
        </button>
        <button className={`btn ${mode === 'place' ? 'btn-place' : ''}`} onClick={() => toggleMode('place')}>
          Place (P)
        </button>
        <button className={`btn ${mode === 'x' ? 'btn-x' : ''}`} onClick={() => toggleMode('x')}>
          X (X)
        </button>
        <button className="btn" onClick={check}>
          Check
        </button>
        <button className="btn" onClick={undo} disabled={!canUndo}>
          Undo (Ctrl+Z)
        </button>
        <button className="btn" onClick={reset}>
          Reset
        </button>
        {checked && (
          <span className="muted">
            {wrongCount === 0 ? 'All placed suspects are correct' : `${wrongCount} incorrect`}
          </span>
        )}
        <span className="muted hint">
          Place: select a suspect, then click a cell · X: mark a cell by hand
        </span>
      </footer>
    </div>
  );
}