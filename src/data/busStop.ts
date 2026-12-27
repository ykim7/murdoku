import type { Puzzle } from '../types';

const suspects = [
  { id: 0, name: 'Adonis', sex: 'M' as const, color: '#81df94', clue: 'He was exactly one column east of someone inside a car.' },
  { id: 1, name: 'Briar', sex: 'F' as const, color: '#c4a38d', clue: 'She was in the bus.' },
  { id: 2, name: 'Colby', sex: 'M' as const, color: '#aff8e9', clue: 'He was in the Yard. He was not beside a tree.' },
  { id: 3, name: 'Don', sex: 'M' as const, color: '#5b9e9f', clue: 'He was with Colby.' },
  { id: 4, name: 'Elliot', sex: 'M' as const, color: '#b08fbc', clue: 'He was sitting in the chair.' },
  { id: 5, name: 'Giovanna', sex: 'F' as const, color: '#9491ac', clue: 'She was not with Adonis.' },
  { id: 6, name: 'Vala', sex: 'F' as const, color: '#699abf', clue: 'The Victim. She was alone with the murderer.' },
];

const zones = [
  { id: 0, name: 'Street', color: '#9491ac' },
  { id: 1, name: 'Convenience Store', color: '#a3d7ce' },
  { id: 2, name: 'Yard', color: '#a1d775' },
  { id: 3, name: 'Bus Stop', color: '#b08fbc' },
  { id: 4, name: 'Sidewalk', color: '#bebeda' },
];

const zoneGrid = [
  [2, 2, 2, 2, 1, 1, 4],
  [2, 2, 2, 1, 1, 1, 4],
  [2, 2, 2, 1, 1, 1, 4],
  [3, 3, 2, 1, 1, 1, 4],
  [3, 3, 4, 4, 4, 4, 4],
  [0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0],
];

const objectGrid = [
  [0, 0, 10, 0, 0, 4, 0],
  [0, 0, 0, 13, 0, 0, 0],
  [10, 0, 10, 0, 0, 13, 0],
  [2, 0, 0, 0, 0, 13, 0],
  [0, 0, 0, 0, 0, 0, 0],
  [56, 0, 0, 0, 0, 21, 0],
  [0, 0, 0, 21, 0, 0, 0],
];

// solution[row][col] -> suspect id (-1 empty). Parsed from the published puzzle.
const solution = [
  [-1, -1, -1, 3, -1, -1, -1],
  [-1, 2, -1, -1, -1, -1, -1],
  [-1, -1, -1, -1, -1, -1, 6],
  [4, -1, -1, -1, -1, -1, -1],
  [-1, -1, -1, -1, -1, 0, -1],
  [-1, -1, 1, -1, -1, -1, -1],
  [-1, -1, -1, -1, 5, -1, -1],
];

export const busStop: Puzzle = {
  id: 'puzzle-the-bus-stop-easy',
  title: 'The Bus Stop',
  size: 7,
  suspects: suspects.map((s) => ({
    ...s,
    isVictim: s.id === 6,
    isMurderer: s.id === 0,
  })),
  zones,
  zoneGrid,
  objectGrid,
  solution,
  murdererId: 0,
};