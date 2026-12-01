// World generation: a vale of grass with a pond, tree stands, pine clusters,
// rock outcrops and berry bushes, scattered by the run's seeded RNG. Tiles
// only decide the ground look and what blocks movement (water); everything
// harvestable is a node with its own hit points and yield.

import { WORLD_W, WORLD_H, TILE, NODE_KINDS } from './config.js';
import { randInt } from './random.js';

export const GROUND = { GRASS: 0, DARK: 1, SAND: 2, WATER: 3 };

export function generateWorld(rng) {
  const tiles = new Uint8Array(WORLD_W * WORLD_H);
  // Patches of darker grass give the ground its patchwork look.
  for (let i = 0; i < 260; i++) {
    const cx = randInt(rng, 0, WORLD_W - 1), cy = randInt(rng, 0, WORLD_H - 1);
    const r = randInt(rng, 1, 3);
    for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
      if (x >= 0 && y >= 0 && x < WORLD_W && y < WORLD_H) tiles[y * WORLD_W + x] = GROUND.DARK;
    }
  }
  // One pond, off-centre, with a sandy rim. Water blocks movement.
  const px = randInt(rng, 10, WORLD_W - 14), py = randInt(rng, 8, WORLD_H - 12);
  const pr = randInt(rng, 3, 4);
  for (let y = py - pr - 1; y <= py + pr + 1; y++) for (let x = px - pr - 1; x <= px + pr + 1; x++) {
    if (x < 0 || y < 0 || x >= WORLD_W || y >= WORLD_H) continue;
    const d = Math.hypot(x - px, y - py);
    if (d <= pr) tiles[y * WORLD_W + x] = GROUND.WATER;
    else if (d <= pr + 1 && tiles[y * WORLD_W + x] !== GROUND.WATER) tiles[y * WORLD_W + x] = GROUND.SAND;
  }

  const nodes = [];
  const taken = new Set();
  const spawnX = Math.floor(WORLD_W / 2), spawnY = Math.floor(WORLD_H / 2);
  function place(kind, count) {
    let placed = 0, guard = 0;
    while (placed < count && guard++ < count * 60) {
      const x = randInt(rng, 1, WORLD_W - 2), y = randInt(rng, 1, WORLD_H - 2);
      const key = x + ',' + y;
      if (taken.has(key)) continue;
      if (tiles[y * WORLD_W + x] === GROUND.WATER) continue;
      if (Math.abs(x - spawnX) <= 2 && Math.abs(y - spawnY) <= 2) continue; // keep spawn clear
      taken.add(key);
      nodes.push({
        kind, tx: x, ty: y,
        x: x * TILE + TILE / 2, y: y * TILE + TILE / 2,
        hp: NODE_KINDS[kind].hp, maxHp: NODE_KINDS[kind].hp,
        gone: false, regrowAt: 0, wobble: rng() * Math.PI * 2,
      });
      placed++;
    }
  }
  place('tree', 90);
  place('pine', 46);
  place('rock', 40);
  place('bush', 34);

  return { tiles, nodes, pond: { x: px, y: py } };
}

export function tileAt(world, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= WORLD_W || ty >= WORLD_H) return GROUND.WATER;
  return world.tiles[ty * WORLD_W + tx];
}

export function isBlocked(world, wx, wy) {
  const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
  return tileAt(world, tx, ty) === GROUND.WATER;
}

// The nearest live node to a point within `range` px, or null. Bushes that
// have been picked clean count again once their regrow timer has passed.
export function nearestNode(world, x, y, range, now) {
  let best = null, bestD = range;
  for (const n of world.nodes) {
    if (n.gone) continue;
    if (n.kind === 'bush' && n.hp <= 0 && now < n.regrowAt) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}
