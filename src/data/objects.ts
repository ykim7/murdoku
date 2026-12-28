export interface ObjectInfo {
  name: string;
  occupiable: boolean;
  /** width in cells (default 1) */
  w?: number;
  /** height in cells (default 1) */
  h?: number;
}

// Registry parsed from Murdoku's object definitions. `occupiable` marks objects
// a suspect can stand/sit on (Chair, Car, Bus, Horse, Bed, ...). Solid obstacles
// (Tree, Shelf, Table, Statue, ...) and void/doors are not occupiable.
const INFO: Record<number, ObjectInfo> = {
  1: { name: 'plant', occupiable: false },
  2: { name: 'chair', occupiable: true },
  3: { name: 'tv', occupiable: false },
  4: { name: 'table', occupiable: false },
  5: { name: 'carpet', occupiable: true },
  6: { name: 'bed', occupiable: true, w: 2 },
  7: { name: 'bed top', occupiable: true, w: 1, h: 2 },
  8: { name: 'void', occupiable: false },
  9: { name: 'crate', occupiable: false },
  10: { name: 'tree', occupiable: false },
  11: { name: 'tree', occupiable: false },
  12: { name: 'fire', occupiable: false },
  13: { name: 'shelf', occupiable: false },
  14: { name: 'trashcan', occupiable: false },
  15: { name: 'horse', occupiable: true },
  16: { name: 'cactus', occupiable: false },
  17: { name: 'cow', occupiable: false },
  18: { name: 'door', occupiable: false },
  19: { name: 'painting', occupiable: true },
  20: { name: 'statue', occupiable: false },
  21: { name: 'car', occupiable: true, w: 2 },
  22: { name: 'car', occupiable: true, w: 2 },
  23: { name: 'rubble', occupiable: false },
  24: { name: 'sand', occupiable: true },
  25: { name: 'rowboat', occupiable: true, w: 2 },
  26: { name: 'shark', occupiable: false },
  27: { name: 'house', occupiable: true },
  28: { name: 'register', occupiable: false },
  29: { name: 'present', occupiable: false },
  30: { name: 'present', occupiable: false },
  31: { name: 'present', occupiable: false },
  32: { name: 'barrel', occupiable: false },
  33: { name: 'void', occupiable: false },
  34: { name: 'puddle', occupiable: true },
  35: { name: 'boar', occupiable: false },
  36: { name: 'weapons', occupiable: false },
  37: { name: 'shrub', occupiable: false },
  38: { name: 'jar', occupiable: false },
  39: { name: 'catapult', occupiable: false },
  40: { name: 'camel', occupiable: true },
  41: { name: 'pumpkin', occupiable: false },
  42: { name: 'box', occupiable: false },
  43: { name: 'boulder', occupiable: false },
  44: { name: 'bonsai', occupiable: false },
  45: { name: 'locker', occupiable: false },
  46: { name: 'punching bag', occupiable: false },
  47: { name: 'lion', occupiable: false },
  48: { name: 'pig', occupiable: false },
  49: { name: 'gas pump', occupiable: false },
  50: { name: 'cat', occupiable: true },
  51: { name: 'grain', occupiable: false },
  52: { name: 'crocodile', occupiable: false },
  53: { name: 'bear', occupiable: false },
  54: { name: 'elephant', occupiable: false },
  55: { name: 'penguin', occupiable: false },
  56: { name: 'bus', occupiable: true, w: 3 },
  57: { name: 'cone', occupiable: false },
  58: { name: 'flag', occupiable: true },
  59: { name: 'mammoth', occupiable: true },
  60: { name: 'basket', occupiable: false },
  61: { name: 'bow', occupiable: true },
  62: { name: 'fish', occupiable: true },
  63: { name: 'berries', occupiable: true },
  64: { name: 'wolf', occupiable: true },
  65: { name: 'tool', occupiable: true },
  66: { name: 'stump', occupiable: false },
  67: { name: 'bones', occupiable: false },
  68: { name: 'sabertooth', occupiable: false },
  69: { name: 'tree', occupiable: false },
  70: { name: 'shell', occupiable: false },
  71: { name: 'golf cart', occupiable: true },
  72: { name: 'water', occupiable: false },
  73: { name: 'sloop', occupiable: true },
  74: { name: 'frigate', occupiable: true },
  75: { name: 'boulder', occupiable: false },
  76: { name: 'boat', occupiable: true },
  77: { name: 'sloop', occupiable: true },
  78: { name: 'tee', occupiable: true },
  79: { name: 'lily pad', occupiable: false },
};

export type ObjectCategory = 'vehicle' | 'furniture' | 'nature' | 'animal' | 'object';

export const CATEGORY_ORDER: ObjectCategory[] = ['vehicle', 'furniture', 'nature', 'animal', 'object'];

export const CATEGORY_LABELS: Record<ObjectCategory, string> = {
  vehicle: 'Vehicles',
  furniture: 'Furniture',
  nature: 'Nature',
  animal: 'Animals',
  object: 'Objects',
};

const CATEGORY_BY_ID: Record<number, ObjectCategory> = {
  21: 'vehicle',
  22: 'vehicle',
  25: 'vehicle',
  56: 'vehicle',
  71: 'vehicle',
  73: 'vehicle',
  74: 'vehicle',
  76: 'vehicle',
  77: 'vehicle',
  2: 'furniture',
  3: 'furniture',
  4: 'furniture',
  5: 'furniture',
  6: 'furniture',
  7: 'furniture',
  13: 'furniture',
  19: 'furniture',
  28: 'furniture',
  1: 'nature',
  10: 'nature',
  11: 'nature',
  16: 'nature',
  24: 'nature',
  34: 'nature',
  37: 'nature',
  41: 'nature',
  44: 'nature',
  51: 'nature',
  63: 'nature',
  66: 'nature',
  69: 'nature',
  70: 'nature',
  72: 'nature',
  79: 'nature',
  15: 'animal',
  17: 'animal',
  26: 'animal',
  35: 'animal',
  40: 'animal',
  47: 'animal',
  48: 'animal',
  50: 'animal',
  52: 'animal',
  53: 'animal',
  54: 'animal',
  55: 'animal',
  59: 'animal',
  62: 'animal',
  64: 'animal',
};

export function objectCategory(id: number): ObjectCategory {
  return CATEGORY_BY_ID[id] ?? 'object';
}

export function isObjectOccupiable(id: number): boolean {
  if (id === 0) return true; // empty floor
  return INFO[id]?.occupiable ?? false;
}

export function objectNameOf(id: number): string {
  if (id === 0) return '';
  return INFO[id]?.name ?? '';
}

export function isCellOccupiable(objectGrid: number[][], r: number, c: number): boolean {
  return isObjectOccupiable(objectGrid[r]?.[c] ?? 0);
}

export function objectSpan(id: number): { w: number; h: number } {
  if (id === 0) return { w: 1, h: 1 };
  const info = INFO[id];
  return { w: info?.w ?? 1, h: info?.h ?? 1 };
}

export interface ObjectEntry {
  id: number;
  name: string;
  occupiable: boolean;
  w: number;
  h: number;
  category: ObjectCategory;
}

export const OBJECT_LIST: ObjectEntry[] = Object.entries(INFO)
  .map(([id, info]) => ({
    id: Number(id),
    name: info.name,
    occupiable: info.occupiable,
    w: info.w ?? 1,
    h: info.h ?? 1,
    category: objectCategory(Number(id)),
  }))
  .filter((o) => o.name)
  .sort((a, b) => a.id - b.id);

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Returns the object ids whose names appear as whole words in the given text. */
export function objectIdsMentioned(text: string): number[] {
  const ids: number[] = [];
  for (const [key, info] of Object.entries(INFO)) {
    const name = info.name;
    if (!name) continue;
    const re = new RegExp(`\\b${escapeRegExp(name)}\\b`, 'i');
    if (re.test(text)) ids.push(Number(key));
  }
  return ids;
}