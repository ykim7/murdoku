export interface Suspect {
  id: number;
  name: string;
  sex: 'M' | 'F';
  color: string;
  clue: string;
  isVictim: boolean;
  isMurderer: boolean;
}

export interface Zone {
  id: number;
  name: string;
  color: string;
}

export interface Puzzle {
  id: string;
  title: string;
  size: number;
  suspects: Suspect[];
  zones: Zone[];
  /** zoneGrid[row][col] -> zone id */
  zoneGrid: number[][];
  /** objectGrid[row][col] -> object id (0 = empty) */
  objectGrid: number[][];
  /** solution[row][col] -> suspect id, or -1 for empty */
  solution: number[][];
  murdererId: number;
  /** General (non-suspect) hints, e.g. "only 1 person on a carpet". */
  generalClues?: string[];
}

export type Mode = 'notes' | 'place' | 'x';