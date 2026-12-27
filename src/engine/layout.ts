import { isObjectOccupiable, objectNameOf, objectSpan } from '../data/objects';

export interface ObjectInstance {
  id: number;
  name: string;
  occupiable: boolean;
  r0: number;
  c0: number;
  r1: number;
  c1: number;
}

export interface ObjectLayout {
  /** Object id covering each cell (0 = none). */
  cover: number[][];
  /** Multi-cell object instances (bounding box). */
  instances: ObjectInstance[];
  /** True when a cell is covered by a solid (non-occupiable) object. */
  solid: boolean[][];
}

/**
 * Expands single-cell object anchors into their full footprint. Objects are
 * anchored at their top-left cell and extend right/down by their span
 * (bus = 3 wide, car = 2 wide, ...).
 */
export function computeObjectLayout(objectGrid: number[][]): ObjectLayout {
  const n = objectGrid.length;
  const cover = Array.from({ length: n }, () => Array<number>(n).fill(0));
  const instances: ObjectInstance[] = [];

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const id = objectGrid[r][c];
      if (id === 0 || cover[r][c] !== 0) continue;

      const { w, h } = objectSpan(id);
      for (let dr = 0; dr < h; dr++) {
        for (let dc = 0; dc < w; dc++) {
          const rr = r + dr;
          const cc = c + dc;
          if (rr < n && cc < n) cover[rr][cc] = id;
        }
      }

      instances.push({
        id,
        name: objectNameOf(id),
        occupiable: isObjectOccupiable(id),
        r0: r,
        c0: c,
        r1: Math.min(n - 1, r + h - 1),
        c1: Math.min(n - 1, c + w - 1),
      });
    }
  }

  const solid = cover.map((row) =>
    row.map((id) => id !== 0 && !isObjectOccupiable(id)),
  );

  return { cover, instances, solid };
}