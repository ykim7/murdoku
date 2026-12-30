import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { busStop } from './data/busStop';
import demoPuzzle from './data/puzzles/puzzle-demo.json';
import type { Grid, Notes } from './engine/board';
import type { Mode, Puzzle } from './types';
import {
  clearCellNotes,
  clearNotesBlocked,
  computeBlocked,
  createGrid,
  createNotes,
  eraseCell,
  findSuspectOf,
  getConflicts,
  idFromLetter,
  isSolved,
  placeSuspect,
  placedSuspects,
  removeNotesOf,
  toggleCandidate,
} from './engine/board';
import { Board } from './components/Board';
import { CluePanel, ZoneLegend } from './components/CluePanel';
import { Editor } from './components/Editor';
import { computeObjectLayout } from './engine/layout';
import { objectIdsMentioned } from './data/objects';
import { listPuzzles, savePuzzle as savePuzzleApi } from './api/puzzles';

const SIZE = 7;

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
  const [puzzle, setPuzzle] = useState<Puzzle>(busStop);
  const [state, dispatch] = useReducer(reducer, undefined, () => ({
    past: [],
    present: createBoardState(),
  }));

  const { grid, notes, manualX } = state.present;

  const [selected, setSelected] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>('notes');
  const [activeCell, setActiveCell] = useState<[number, number] | null>(null);
  const [holding, setHolding] = useState<[number, number] | null>(null);
  const [wrong, setWrong] = useState<boolean[]>(() => Array<boolean>(SIZE).fill(false));
  const [checked, setChecked] = useState(false);
  const [view, setView] = useState<'play' | 'edit'>('play');
  const [serverPuzzles, setServerPuzzles] = useState<Puzzle[]>([]);
  const holdTimer = useRef<number | null>(null);
  const holdFired = useRef(false);

  const conflicts = useMemo(() => getConflicts(grid), [grid]);
  const solved = useMemo(() => isSolved(grid, puzzle.solution), [grid, puzzle]);
  const placedCount = useMemo(() => placedSuspects(grid), [grid]);
  const placed = useMemo(() => {
    const arr = Array<boolean>(SIZE).fill(false);
    for (let id = 0; id < SIZE; id++) arr[id] = findSuspectOf(grid, id) !== null;
    return arr;
  }, [grid]);
  const blocked = useMemo(() => computeBlocked(grid, manualX), [grid, manualX]);
  const objectLayout = useMemo(() => computeObjectLayout(puzzle.objectGrid), [puzzle]);
  const clueHighlights = useMemo(
    () => puzzle.suspects.map((s) => new Set(objectIdsMentioned(s.clue))),
    [puzzle],
  );
  const highlightSet = selected !== null ? clueHighlights[selected] : null;
  const canUndo = state.past.length > 0;
  const wrongCount = useMemo(() => wrong.filter(Boolean).length, [wrong]);

  const puzzleOptions = useMemo(() => {
    const list = [busStop, ...serverPuzzles];
    if (!list.some((p) => p.id === demoPuzzle.id)) list.splice(1, 0, demoPuzzle as Puzzle);
    if (list.every((p) => p.id !== puzzle.id)) list.push(puzzle);
    return list;
  }, [serverPuzzles, puzzle]);

  // Load saved puzzles from the local server once on mount.
  useEffect(() => {
    let active = true;
    listPuzzles()
      .then((list) => {
        if (active) setServerPuzzles(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Clear the check result whenever the board changes.
  useEffect(() => {
    setWrong(Array<boolean>(SIZE).fill(false));
    setChecked(false);
  }, [state.present]);

  // Reset the board whenever the puzzle changes.
  useEffect(() => {
    dispatch({ type: 'reset' });
    setSelected(null);
    setActiveCell(null);
    setMode('notes');
  }, [puzzle]);

  const handleCellClick = useCallback(
    (r: number, c: number) => {
      if (holdFired.current) {
        holdFired.current = false;
        return;
      }
      setActiveCell([r, c]);

      if (objectLayout.solid[r][c]) return;

      if (mode === 'notes') {
        if (selected === null) return;
        if (grid[r][c] >= 0 || blocked[r][c]) return;
        dispatch({ type: 'toggleNote', suspect: selected, r, c });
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

  const savePuzzle = useCallback(async (p: Puzzle) => {
    await savePuzzleApi(p);
    const list = await listPuzzles();
    setServerPuzzles(list);
  }, []);

  const toggleMode = useCallback((m: Mode) => setMode(m), []);

  const undo = useCallback(() => dispatch({ type: 'undo' }), []);

  const placeAt = useCallback(
    (r: number, c: number) => {
      if (selected === null) return;
      if (objectLayout.solid[r][c]) return;
      if (grid[r][c] >= 0 || blocked[r][c]) return;
      dispatch({ type: 'place', suspect: selected, r, c });
    },
    [selected, objectLayout, grid, blocked],
  );

  const pressCancel = useCallback(() => {
    if (holdTimer.current != null) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
    setHolding(null);
  }, []);

  const pressStart = useCallback(
    (r: number, c: number) => {
      setActiveCell([r, c]);
      setHolding([r, c]);
      holdFired.current = false;
      holdTimer.current = window.setTimeout(() => {
        holdTimer.current = null;
        holdFired.current = true;
        setHolding(null);
        placeAt(r, c);
      }, 450);
    },
    [placeAt],
  );

  useEffect(() => {
    const up = () => pressCancel();
    window.addEventListener('pointerup', up);
    return () => window.removeEventListener('pointerup', up);
  }, [pressCancel]);

  const check = useCallback(() => {
    const next = Array<boolean>(SIZE).fill(false);
    for (let id = 0; id < SIZE; id++) {
      const p = findSuspectOf(grid, id);
      if (p && puzzle.solution[p[0]][p[1]] !== id) next[id] = true;
    }
    setWrong(next);
    setChecked(true);
  }, [grid, puzzle]);

  const reset = useCallback(() => {
    dispatch({ type: 'reset' });
    setSelected(null);
    setActiveCell(null);
    setMode('notes');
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
      if (/^[a-fA-FvV]$/.test(k)) {
        const id = idFromLetter(k);
        if (id !== null) setSelected(id);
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
      if (k.toLowerCase() === 'x') {
        toggleMode('x');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeCell, undo, toggleMode]);

  const murderer = puzzle.suspects[puzzle.murdererId];

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <svg className="brand-mark" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="1.6" />
            <path d="M3 9h18M3 15h18M9 3v18M15 3v18" stroke="currentColor" strokeWidth="1.25" />
            <circle cx="12" cy="12" r="1.55" fill="currentColor" />
          </svg>
          <div>
            <span className="brand-caption">Deduction puzzles</span>
            <h1>Murdoku Maker</h1>
          </div>
        </div>
        <nav className="tabs" aria-label="Game views">
          <button className={`tab ${view === 'play' ? 'tab-active' : ''}`} aria-pressed={view === 'play'} onClick={() => setView('play')}>
            Play
          </button>
          <button className={`tab ${view === 'edit' ? 'tab-active' : ''}`} aria-pressed={view === 'edit'} onClick={() => setView('edit')}>
            Edit
          </button>
        </nav>
      </header>

      {view === 'play' && (
        <div className="puzzle-meta">
          <label className="case-field">
            <span className="panel-title">Case file</span>
            <select
              className="puzzle-select"
              value={puzzle.id}
              onChange={(e) => {
                const next = puzzleOptions.find((p) => p.id === e.target.value);
                if (next) setPuzzle(next);
              }}
            >
              {puzzleOptions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
          <div className="case-status">
            <span className="board-size">{SIZE} × {SIZE}</span>
            <div className="case-progress">
              <span><strong>{placedCount}/{SIZE}</strong> placed</span>
              <progress value={placedCount} max={SIZE} aria-label="Suspects placed" />
            </div>
            <div className="case-actions">
              <button className="btn btn-check" onClick={check}>
                Check
              </button>
              <button className="btn" onClick={reset}>
                Reset
              </button>
            </div>
          </div>
          <div className="case-tools">
            {checked && (
              <span className="check-result" role="status">
                {wrongCount === 0 ? 'All placed suspects are correct' : `${wrongCount} incorrect`}
              </span>
            )}
            <div className="toolbar" role="group" aria-label="Puzzle tools">
              <button
                className={`btn ${mode === 'notes' ? 'btn-on' : ''}`}
                aria-pressed={mode === 'notes'}
                aria-keyshortcuts="N"
                title="Notes (N)"
                onClick={() => toggleMode('notes')}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m14 6 4 4M4 20l4-.8L20 7l-4-4L4.8 15z" />
                </svg>
                Notes
              </button>
              <button
                className={`btn ${mode === 'x' ? 'btn-x' : ''}`}
                aria-pressed={mode === 'x'}
                aria-keyshortcuts="X"
                title="Mark X (X)"
                onClick={() => toggleMode('x')}
              >
                X
              </button>
              <button className="btn" title="Undo (Ctrl/⌘+Z)" onClick={undo} disabled={!canUndo}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 7 4 12l5 5M4 12h10a5 5 0 0 1 5 5" />
                </svg>
                Undo
              </button>
            </div>
          </div>
        </div>
      )}

      {view === 'edit' ? (
        <Editor
          puzzles={puzzleOptions}
          onPlay={(p) => {
            setPuzzle(p);
            setView('play');
          }}
          onSave={savePuzzle}
        />
      ) : (
        <>
          <div className="layout">
            <div className="board-wrap">
              {solved && (
                <div className="banner">
                  Solved! The murderer is <strong>{murderer.name}</strong>.
                </div>
              )}
              <Board
                puzzle={puzzle}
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
                holding={holding}
                onCellClick={handleCellClick}
                onCellPress={pressStart}
                onCellPressCancel={pressCancel}
                onCellContextMenu={(r, c) => dispatch({ type: 'erase', r, c })}
              />
            </div>

            <aside className="side">
              <ZoneLegend puzzle={puzzle} />
              <CluePanel puzzle={puzzle} selected={selected} placed={placed} onSelect={handleSelect} />
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
