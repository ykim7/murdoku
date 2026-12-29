import { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORY_LABELS, CATEGORY_ORDER, OBJECT_LIST, objectSpan, type ObjectCategory } from '../data/objects';
import { inferSexFromClue, letterOf } from '../engine/board';
import { computeObjectLayout } from '../engine/layout';
import type { Puzzle } from '../types';

const SIZE = 7;

const ROOM_PALETTE = ['#a1d775', '#a3d7ce', '#b08fbc', '#bebeda', '#e8b4b8', '#f4d03f', '#7fd1ae', '#d9a7c7'];
const SUSPECT_COLORS = ['#81df94', '#c4a38d', '#aff8e9', '#5b9e9f', '#b08fbc', '#9491ac', '#699abf'];

interface RoomDraft {
  id: number;
  name: string;
  color: string;
}

interface SuspectDraft {
  name: string;
  sex: 'M' | 'F';
  color: string;
  clue: string;
}

type Tool = 'room' | 'object' | 'solution' | 'erase';

function emptyGrid(value: number): number[][] {
  return Array.from({ length: SIZE }, () => Array<number>(SIZE).fill(value));
}

function buildPuzzle(state: {
  title: string;
  rooms: RoomDraft[];
  zoneGrid: number[][];
  objectGrid: number[][];
  suspects: SuspectDraft[];
  solution: number[][];
  murdererId: number;
  generalClues: string[];
}): Puzzle {
  const { title, rooms, zoneGrid, objectGrid, suspects, solution, murdererId, generalClues } = state;
  return {
    id: 'custom-' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'untitled',
    title,
    size: 7,
    suspects: suspects.map((s, id) => ({
      id,
      name: s.name,
      sex: s.sex,
      color: s.color,
      clue: s.clue,
      isVictim: id === 6,
      isMurderer: id === murdererId,
    })),
    zones: rooms.map((z) => ({ id: z.id, name: z.name, color: z.color })),
    zoneGrid,
    objectGrid,
    solution,
    murdererId,
    generalClues,
  };
}

function initFromPuzzle(p?: Puzzle) {
  const suspects: SuspectDraft[] = Array.from({ length: SIZE }, (_, i) => {
    const s = p?.suspects?.[i];
    return {
      name: s?.name ?? (i === 6 ? 'Victim' : `Suspect ${letterOf(i)}`),
      sex: s?.sex ?? (i % 2 === 0 ? ('M' as const) : ('F' as const)),
      color: s?.color ?? SUSPECT_COLORS[i],
      clue: s?.clue ?? '',
    };
  });
  return {
    title: p?.title ?? 'My Puzzle',
    rooms: p?.zones?.length
      ? p.zones.map((z) => ({ id: z.id, name: z.name, color: z.color }))
      : [{ id: 0, name: 'Room 1', color: '#a1d775' }],
    zoneGrid: p ? p.zoneGrid.map((row) => row.slice()) : emptyGrid(0),
    objectGrid: p ? p.objectGrid.map((row) => row.slice()) : emptyGrid(0),
    solution: p ? p.solution.map((row) => row.slice()) : emptyGrid(-1),
    murdererId: p?.murdererId ?? 0,
    generalClues: p?.generalClues?.slice() ?? [],
    suspects,
  };
}

export function Editor({
  onPlay,
  puzzles,
}: {
  onPlay: (puzzle: Puzzle) => void;
  puzzles: Puzzle[];
}) {
  const init = initFromPuzzle();
  const [title, setTitle] = useState(init.title);
  const [rooms, setRooms] = useState<RoomDraft[]>(init.rooms);
  const [zoneGrid, setZoneGrid] = useState<number[][]>(init.zoneGrid);
  const [objectGrid, setObjectGrid] = useState<number[][]>(init.objectGrid);
  const [solution, setSolution] = useState<number[][]>(init.solution);
  const [suspects, setSuspects] = useState<SuspectDraft[]>(init.suspects);
  const [murdererId, setMurdererId] = useState(init.murdererId);
  const [generalClues, setGeneralClues] = useState<string[]>(init.generalClues);
  const [draftHint, setDraftHint] = useState('');
  const [loadId, setLoadId] = useState('');

  const [tool, setTool] = useState<Tool>('room');
  const [activeRoom, setActiveRoom] = useState<number>(0);
  const [activeObject, setActiveObject] = useState<number | null>(null);
  const [activeSuspect, setActiveSuspect] = useState<number | null>(null);
  const [objectCat, setObjectCat] = useState<ObjectCategory>('vehicle');

  const [savedMsg, setSavedMsg] = useState(false);
  const paintingRef = useRef(false);

  useEffect(() => {
    const up = () => {
      paintingRef.current = false;
    };
    window.addEventListener('mouseup', up);
    return () => window.removeEventListener('mouseup', up);
  }, []);

  const solutionBySuspect = useMemo(() => {
    const arr = Array<number>(SIZE).fill(-1);
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (solution[r][c] >= 0) arr[solution[r][c]] = r * SIZE + c;
    return arr;
  }, [solution]);

  const objectLayout = useMemo(() => computeObjectLayout(objectGrid), [objectGrid]);

  const apply = (r: number, c: number) => {
    if (tool === 'room') {
      setZoneGrid((g) => {
        const next = g.map((row) => row.slice());
        next[r][c] = activeRoom;
        return next;
      });
    } else if (tool === 'object') {
      if (activeObject == null) return;
      const oid = activeObject;
      if (objectGrid[r][c] === oid) {
        setObjectGrid((g) => {
          const next = g.map((row) => row.slice());
          next[r][c] = 0;
          return next;
        });
        return;
      }
      const { w, h } = objectSpan(oid);
      setObjectGrid((g) => {
        const next = g.map((row) => row.slice());
        for (let dr = 0; dr < h; dr++) {
          for (let dc = 0; dc < w; dc++) {
            const rr = r + dr;
            const cc = c + dc;
            if (rr < SIZE && cc < SIZE && !(rr === r && cc === c)) next[rr][cc] = 0;
          }
        }
        next[r][c] = oid;
        return next;
      });
    } else if (tool === 'solution') {
      if (activeSuspect == null) return;
      if (solution[r][c] === activeSuspect) {
        setSolution((s) => {
          const next = s.map((row) => row.slice());
          next[r][c] = -1;
          return next;
        });
        return;
      }
      setSolution((s) => {
        const next = s.map((row) => row.slice());
        for (let rr = 0; rr < SIZE; rr++) for (let cc = 0; cc < SIZE; cc++) if (next[rr][cc] === activeSuspect) next[rr][cc] = -1;
        next[r][c] = activeSuspect;
        return next;
      });
    } else if (tool === 'erase') {
      setObjectGrid((g) => {
        const next = g.map((row) => row.slice());
        next[r][c] = 0;
        return next;
      });
      setSolution((s) => {
        const next = s.map((row) => row.slice());
        next[r][c] = -1;
        return next;
      });
    }
  };

  const handleMouseDown = (r: number, c: number) => {
    paintingRef.current = true;
    apply(r, c);
  };

  const addRoom = () => {
    const id = rooms.reduce((m, r) => Math.max(m, r.id), -1) + 1;
    setRooms((rs) => [...rs, { id, name: `Room ${id + 1}`, color: ROOM_PALETTE[id % ROOM_PALETTE.length] }]);
    setActiveRoom(id);
  };

  const removeRoom = (id: number) => {
    const remaining = rooms.filter((z) => z.id !== id);
    const target = remaining[0]?.id ?? 0;
    setRooms(remaining);
    setZoneGrid((g) => g.map((row) => row.map((v) => (v === id ? target : v))));
  };

  const updateRoom = (id: number, patch: Partial<RoomDraft>) => {
    setRooms((rs) => rs.map((z) => (z.id === id ? { ...z, ...patch } : z)));
  };

  const updateSuspect = (i: number, patch: Partial<SuspectDraft>) => {
    setSuspects((ss) =>
      ss.map((s, idx) => {
        if (idx !== i) return s;
        const next = { ...s, ...patch };
        if (patch.clue !== undefined) {
          const inferred = inferSexFromClue(patch.clue);
          if (inferred) next.sex = inferred;
        }
        return next;
      }),
    );
  };

  const randomizeSolution = () => {
    const perm = Array.from({ length: SIZE }, (_, i) => i);
    for (let i = perm.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [perm[i], perm[j]] = [perm[j], perm[i]];
    }
    setSolution(() => {
      const next = emptyGrid(-1);
      for (let c = 0; c < SIZE; c++) next[perm[c]][c] = c;
      return next;
    });
  };

  const clearSolution = () => setSolution(emptyGrid(-1));

  const loadPuzzle = (p: Puzzle | null) => {
    const i = initFromPuzzle(p ?? undefined);
    setTitle(i.title);
    setRooms(i.rooms);
    setZoneGrid(i.zoneGrid);
    setObjectGrid(i.objectGrid);
    setSolution(i.solution);
    setSuspects(i.suspects);
    setMurdererId(i.murdererId);
    setGeneralClues(i.generalClues);
    setActiveRoom(i.rooms[0]?.id ?? 0);
    setActiveObject(null);
    setActiveSuspect(null);
    setTool('room');
  };

  const addGeneralClue = () => {
    const text = draftHint.trim();
    if (!text) return;
    setGeneralClues((g) => [...g, text]);
    setDraftHint('');
  };

  const updateGeneralClue = (i: number, text: string) => {
    setGeneralClues((g) => g.map((t, idx) => (idx === i ? text : t)));
  };

  const removeGeneralClue = (i: number) => {
    setGeneralClues((g) => g.filter((_, idx) => idx !== i));
  };

  const downloadPuzzle = () => {
    const p = buildPuzzle({ title, rooms, zoneGrid, objectGrid, suspects, solution, murdererId, generalClues });
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'puzzle';
    const blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 1500);
  };

  return (
    <div className="editor">
      <div className="editor-top">
        <select
          className="load-select"
          value={loadId}
          onChange={(e) => {
            const id = e.target.value;
            setLoadId(id);
            const p = puzzles.find((x) => x.id === id);
            loadPuzzle(p ?? null);
          }}
        >
          <option value="">New puzzle</option>
          {puzzles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
        <input
          className="title-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Puzzle title"
        />
        <div className="tool-tabs">
          {(['room', 'object', 'solution', 'erase'] as Tool[]).map((t) => (
            <button key={t} className={`tool-tab ${tool === t ? 'tool-tab-active' : ''}`} onClick={() => setTool(t)}>
              {t === 'room' ? 'Room' : t === 'object' ? 'Object' : t === 'solution' ? 'Solution' : 'Erase'}
            </button>
          ))}
        </div>
      </div>

      <div className="editor-layout">
        <div
          className="editor-board"
          onMouseLeave={() => {
            paintingRef.current = false;
          }}
        >
          {Array.from({ length: SIZE }, (_, r) => (
            <div className="board-row" key={r}>
              {Array.from({ length: SIZE }, (_, c) => {
                const room = rooms.find((z) => z.id === zoneGrid[r][c]);
                const oid = objectGrid[r][c];
                const sol = solution[r][c];
                return (
                  <div
                    key={c}
                    className="ecell"
                    style={{ background: room ? room.color : '#666' }}
                    onMouseDown={() => handleMouseDown(r, c)}
                    onMouseEnter={() => {
                      if (paintingRef.current) apply(r, c);
                    }}
                  >
                    {sol >= 0 && (
                      <span className="solution-letter" style={{ background: suspects[sol].color }}>
                        {letterOf(sol)}
                      </span>
                    )}
                    {oid !== 0 && <span className="object-label">{OBJECT_LIST.find((o) => o.id === oid)?.name ?? ''}</span>}
                  </div>
                );
              })}
            </div>
          ))}

          {objectLayout.instances
            .filter((i) => i.r1 - i.r0 > 0 || i.c1 - i.c0 > 0)
            .map((inst) => (
              <div
                key={`${inst.id}-${inst.r0}-${inst.c0}`}
                className="object-overlay"
                style={{
                  left: `${(inst.c0 / SIZE) * 100}%`,
                  top: `${(inst.r0 / SIZE) * 100}%`,
                  width: `${((inst.c1 - inst.c0 + 1) / SIZE) * 100}%`,
                  height: `${((inst.r1 - inst.r0 + 1) / SIZE) * 100}%`,
                }}
              />
            ))}
        </div>

        <aside className="editor-side">
          {tool === 'room' && (
            <div className="panel">
              <h2 className="panel-title">Rooms</h2>
              {rooms.map((z) => (
                <div key={z.id} className={`room-row ${activeRoom === z.id ? 'room-active' : ''}`} onClick={() => setActiveRoom(z.id)}>
                  <input
                    type="color"
                    value={z.color}
                    onChange={(e) => updateRoom(z.id, { color: e.target.value })}
                  />
                  <input
                    className="room-name"
                    value={z.name}
                    onChange={(e) => updateRoom(z.id, { name: e.target.value })}
                  />
                  <button className="mini-btn" onClick={() => removeRoom(z.id)} disabled={rooms.length <= 1}>
                    x
                  </button>
                </div>
              ))}
              <button className="mini-btn" onClick={addRoom}>
                + Add room
              </button>
            </div>
          )}

          {tool === 'object' && (
            <div className="panel">
              <h2 className="panel-title">Objects</h2>
              <div className="cat-tabs">
                {CATEGORY_ORDER.map((cat) => (
                  <button
                    key={cat}
                    className={`cat-tab ${objectCat === cat ? 'cat-tab-active' : ''}`}
                    onClick={() => setObjectCat(cat)}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
              <div className="obj-grid">
                {OBJECT_LIST.filter((o) => o.category === objectCat).map((o) => (
                  <button
                    key={o.id}
                    className={`obj-chip ${activeObject === o.id ? 'obj-active' : ''} ${
                      o.w > 1 || o.h > 1 ? 'obj-multi' : ''
                    }`}
                    title={`${o.name} · ${o.occupiable ? 'standable' : 'solid'}`}
                    onClick={() => setActiveObject(o.id)}
                  >
                    <span className={`obj-dot ${o.occupiable ? 'dot-ok' : 'dot-no'}`} />
                    {o.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {tool === 'solution' && (
            <div className="panel">
              <h2 className="panel-title">Suspects & Solution</h2>
              <div className="btn-row">
                <button className="btn" onClick={randomizeSolution}>
                  Random placement
                </button>
                <button className="btn" onClick={clearSolution}>
                  Clear
                </button>
              </div>
              <div className="suspect-list">
                {suspects.map((s, i) => (
                  <div key={i} className={`suspect-card ${activeSuspect === i ? 'suspect-active' : ''}`}>
                    <button className="pick-btn" style={{ color: s.color }} onClick={() => setActiveSuspect(i)}>
                      {letterOf(i)}
                    </button>
                    <input className="s-name" value={s.name} onChange={(e) => updateSuspect(i, { name: e.target.value })} />
                    <select className="s-sex" value={s.sex} onChange={(e) => updateSuspect(i, { sex: e.target.value as 'M' | 'F' })}>
                      <option value="M">M</option>
                      <option value="F">F</option>
                    </select>
                    <input type="color" className="s-color" value={s.color} onChange={(e) => updateSuspect(i, { color: e.target.value })} />
                    <input
                      className={`s-clue ${solutionBySuspect[i] >= 0 ? 's-placed' : ''}`}
                      value={s.clue}
                      onChange={(e) => updateSuspect(i, { clue: e.target.value })}
                      placeholder="Clue…"
                    />
                  </div>
                ))}
              </div>
              <div className="murderer-row">
                <span>Murderer:</span>
                <select value={murdererId} onChange={(e) => setMurdererId(Number(e.target.value))}>
                  {suspects.map((s, i) =>
                    i === 6 ? null : (
                      <option key={i} value={i}>
                        {s.name || letterOf(i)}
                      </option>
                    ),
                  )}
                </select>
              </div>

              <div className="general-section">
                <h3 className="panel-title">General hints</h3>
                {generalClues.map((g, i) => (
                  <div key={i} className="general-row">
                    <input className="g-clue" value={g} onChange={(e) => updateGeneralClue(i, e.target.value)} />
                    <button className="mini-btn" onClick={() => removeGeneralClue(i)}>
                      x
                    </button>
                  </div>
                ))}
                <div className="general-add">
                  <input
                    className="g-clue"
                    value={draftHint}
                    onChange={(e) => setDraftHint(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') addGeneralClue();
                    }}
                    placeholder="e.g. only 1 person is on the carpet"
                  />
                  <button className="mini-btn" onClick={addGeneralClue}>
                    Add
                  </button>
                </div>
              </div>
            </div>
          )}

          {tool === 'erase' && (
            <div className="panel">
              <h2 className="panel-title">Erase</h2>
              <p className="muted">Click the board to remove objects and solution marks.</p>
            </div>
          )}

          <div className="panel editor-actions">
            <button
              className="btn btn-export"
              onClick={() => onPlay(buildPuzzle({ title, rooms, zoneGrid, objectGrid, suspects, solution, murdererId, generalClues }))}
            >
              Play this puzzle
            </button>
            <button
              className="btn btn-export"
              onClick={downloadPuzzle}
            >
              Save (.json)
            </button>
            {savedMsg && <span className="muted">Downloaded</span>}
          </div>
        </aside>
      </div>
    </div>
  );
}