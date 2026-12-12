// Maze generation and route-finding for AURELIA — The Gilded Labyrinth.
// A sector is a grid of cells: 1 is obsidian wall, 0 is open floor.
// The generator carves a perfect maze with an iterative backtracker,
// braids a few loops into it so wrong turns can be recovered, then
// places the entrance, the golden exit portal, the seal key, star
// gems and patrolling sentinels on reachable floor, far apart.

import { makeRng, rngInt, shuffle } from "./rng.js";

export const SECTORS = [
  { name: "I · The Threshold", size: 15, gems: 6, sentinels: 0, sealed: false, par: 45 },
  { name: "II · Hall of Veins", size: 19, gems: 8, sentinels: 1, sealed: true, par: 75 },
  { name: "III · The Drowned Court", size: 23, gems: 10, sentinels: 2, sealed: true, par: 110 },
  { name: "IV · Gallery of Echoes", size: 27, gems: 12, sentinels: 3, sealed: true, par: 150 },
  { name: "V · Heart of Aurelia", size: 31, gems: 14, sentinels: 4, sealed: true, par: 200 },
];

const DIRS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

export function generateSector(sectorIndex, seed) {
  const spec = SECTORS[sectorIndex];
  const size = spec.size;
  const rng = makeRng(seed * 7919 + sectorIndex * 104729 + 13);
  const grid = [];
  for (let y = 0; y < size; y++) grid.push(new Array(size).fill(1));

  // Iterative recursive-backtracker over the odd-coordinate lattice.
  const stack = [{ x: 1, y: 1 }];
  grid[1][1] = 0;
  while (stack.length > 0) {
    const cell = stack[stack.length - 1];
    const options = [];
    for (const d of DIRS) {
      const nx = cell.x + d.x * 2;
      const ny = cell.y + d.y * 2;
      if (nx > 0 && ny > 0 && nx < size - 1 && ny < size - 1 && grid[ny][nx] === 1) {
        options.push({ nx, ny, wx: cell.x + d.x, wy: cell.y + d.y });
      }
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const pick = options[rngInt(rng, options.length)];
    grid[pick.wy][pick.wx] = 0;
    grid[pick.ny][pick.nx] = 0;
    stack.push({ x: pick.nx, y: pick.ny });
  }

  // Braid: knock through some dead-end walls so the labyrinth has
  // loops — a wrong turn costs time, never the whole run.
  const braidTries = size * 2;
  for (let i = 0; i < braidTries; i++) {
    const x = 1 + rngInt(rng, size - 2);
    const y = 1 + rngInt(rng, size - 2);
    if (grid[y][x] !== 1) continue;
    const horizontal = grid[y][x - 1] === 0 && grid[y][x + 1] === 0 && grid[y - 1][x] === 1 && grid[y + 1][x] === 1;
    const vertical = grid[y - 1][x] === 0 && grid[y + 1][x] === 0 && grid[y][x - 1] === 1 && grid[y][x + 1] === 1;
    if (horizontal || vertical) grid[y][x] = 0;
  }

  const start = { x: 1, y: 1 };
  const dist = distanceField(grid, size, start);
  const exit = farthestCell(dist, size, start);

  const floors = [];
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      if (grid[y][x] === 0 && dist[y][x] > 2) floors.push({ x, y, d: dist[y][x] });
    }
  }
  const shuffled = shuffle(rng, floors);
  const taken = new Set([start.x + "," + start.y, exit.x + "," + exit.y]);
  const claim = (minDist, minGap) => {
    for (const c of shuffled) {
      const key = c.x + "," + c.y;
      if (taken.has(key) || c.d < minDist) continue;
      let clear = true;
      for (const t of taken) {
        const [tx, ty] = t.split(",").map(Number);
        if (Math.abs(tx - c.x) + Math.abs(ty - c.y) < minGap) { clear = false; break; }
      }
      if (!clear) continue;
      taken.add(key);
      return { x: c.x, y: c.y };
    }
    return null;
  };

  const sealKey = spec.sealed ? claim(Math.floor(size * 0.7), 5) : null;
  const gems = [];
  for (let i = 0; i < spec.gems; i++) {
    const gem = claim(4, 3);
    if (gem) gems.push(gem);
  }
  const sentinels = [];
  for (let i = 0; i < spec.sentinels; i++) {
    const home = claim(Math.floor(size * 0.55), 6);
    if (home) sentinels.push(home);
  }

  return {
    index: sectorIndex,
    spec,
    size,
    grid,
    start,
    exit,
    sealKey,
    gems,
    sentinelHomes: sentinels,
    solutionLength: dist[exit.y][exit.x],
  };
}

export function distanceField(grid, size, from) {
  const dist = [];
  for (let y = 0; y < size; y++) dist.push(new Array(size).fill(-1));
  const queue = [from];
  dist[from.y][from.x] = 0;
  for (let head = 0; head < queue.length; head++) {
    const c = queue[head];
    for (const d of DIRS) {
      const nx = c.x + d.x;
      const ny = c.y + d.y;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      if (grid[ny][nx] === 1 || dist[ny][nx] !== -1) continue;
      dist[ny][nx] = dist[c.y][c.x] + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

function farthestCell(dist, size, start) {
  let best = start;
  let bestDist = -1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (dist[y][x] > bestDist) {
        bestDist = dist[y][x];
        best = { x, y };
      }
    }
  }
  return best;
}

// Breadth-first route between two floor cells, used for click-to-move
// and for sentinel patrols. Returns the steps after `from`, or null.
export function findPath(grid, size, from, to) {
  if (from.x === to.x && from.y === to.y) return [];
  const prev = new Map();
  const seen = new Set([from.x + "," + from.y]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const c = queue[head];
    for (const d of DIRS) {
      const nx = c.x + d.x;
      const ny = c.y + d.y;
      const key = nx + "," + ny;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      if (grid[ny][nx] === 1 || seen.has(key)) continue;
      seen.add(key);
      prev.set(key, c);
      if (nx === to.x && ny === to.y) {
        const path = [];
        let cur = { x: nx, y: ny };
        while (!(cur.x === from.x && cur.y === from.y)) {
          path.unshift(cur);
          cur = prev.get(cur.x + "," + cur.y);
        }
        return path;
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

export function isFloor(grid, size, x, y) {
  return x >= 0 && y >= 0 && x < size && y < size && grid[y][x] === 0;
}
