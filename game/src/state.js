// The run itself: game state, the day/night clock, and every verb the player
// has — gather, attack, craft, eat, cook, place a fire. Rendering and input
// live elsewhere; this module is the rules of surviving Duskfall Vale.

import {
  TILE, WORLD_W, WORLD_H, DAY_LENGTH, DAY_FRACTION, DUSK_FRACTION,
  PLAYER_MAX_HP, PLAYER_MAX_HUNGER, HUNGER_PER_SECOND, STARVE_HP_PER_SECOND,
  GATHER_RANGE, GATHER_COOLDOWN, ATTACK_RANGE, ATTACK_COOLDOWN, FIST_DAMAGE,
  MAX_WOLVES, WOLF_HP, FIRE_LIFE, NODE_KINDS,
} from './config.js';
import { makeRng } from './random.js';
import { generateWorld, nearestNode } from './world.js';
import { emptyInventory, RECIPES, FOOD, canAfford, payCost } from './items.js';
import { movePlayer, updateWolves, hurtPlayer } from './entities.js';

export function createState(seed) {
  const rng = makeRng(seed);
  const world = generateWorld(rng);
  return {
    rng, world,
    mode: 'title',           // title | playing | over
    time: DAY_LENGTH * 0.12, // start mid-morning of day 1
    day: 1,
    darkness: 0,
    player: {
      x: WORLD_W * TILE / 2, y: WORLD_H * TILE / 2,
      hp: PLAYER_MAX_HP, hunger: PLAYER_MAX_HUNGER,
      facing: -Math.PI / 2, moving: false, hurtFlash: 0,
      inventory: emptyInventory(),
      tools: { axe: false, spear: false },
      gatherTimer: 0, attackTimer: 0, swing: 0,
    },
    wolves: [], fires: [],
    input: { left: false, right: false, up: false, down: false },
    flash: '', flashAt: -10, kills: 0, gathered: 0,
    deathCause: '', elapsed: 0,
  };
}

// 0 in full day, 1 in full night; dusk ramps between the two fractions.
export function computeDarkness(time) {
  const t = (time % DAY_LENGTH) / DAY_LENGTH;
  if (t < DAY_FRACTION) return 0;
  if (t < DUSK_FRACTION) return (t - DAY_FRACTION) / (DUSK_FRACTION - DAY_FRACTION);
  return 1;
}

function spawnWolf(state) {
  const p = state.player;
  const angle = state.rng() * Math.PI * 2;
  const dist = 420 + state.rng() * 160;
  const x = Math.max(20, Math.min(WORLD_W * TILE - 20, p.x + Math.cos(angle) * dist));
  const y = Math.max(20, Math.min(WORLD_H * TILE - 20, p.y + Math.sin(angle) * dist));
  state.wolves.push({ x, y, hp: WOLF_HP, facing: angle, moving: false, biteTimer: 0, wander: 0, wanderDir: angle });
}

export function update(state, dt) {
  if (state.mode !== 'playing') return;
  const p = state.player;
  state.elapsed += dt;
  const prevDay = state.day;
  state.time += dt;
  state.day = 1 + Math.floor(state.time / DAY_LENGTH);
  if (state.day > prevDay) state.flash = 'Day ' + state.day + ' — you are still alive.';
  state.darkness = computeDarkness(state.time);

  // The night pack: wolves drift in while it is dark, capped by MAX_WOLVES,
  // and slink away at dawn (the survivors of the night simply leave).
  if (state.darkness > 0.55 && state.wolves.length < MAX_WOLVES && state.rng() < dt * 0.55) spawnWolf(state);
  if (state.darkness === 0 && state.wolves.length) state.wolves.length = 0;

  p.hunger = Math.max(0, p.hunger - HUNGER_PER_SECOND * dt);
  if (p.hunger <= 0) hurtPlayer(state, STARVE_HP_PER_SECOND * dt, 'You starved under the trees.');
  p.gatherTimer -= dt; p.attackTimer -= dt;
  p.hurtFlash = Math.max(0, p.hurtFlash - dt);
  p.swing = Math.max(0, p.swing - dt * 3.2);

  for (let i = state.fires.length - 1; i >= 0; i--) {
    state.fires[i].life -= dt;
    if (state.fires[i].life <= 0) state.fires.splice(i, 1);
  }
  movePlayer(state, dt);
  updateWolves(state, dt);
}

// --- verbs ---------------------------------------------------------------

export function tryGather(state) {
  const p = state.player;
  if (p.gatherTimer > 0) return;
  const node = nearestNode(state.world, p.x, p.y, GATHER_RANGE, state.elapsed);
  if (!node) return;
  p.gatherTimer = GATHER_COOLDOWN;
  p.swing = 1;
  p.facing = Math.atan2(node.y - p.y, node.x - p.x);
  const kind = NODE_KINDS[node.kind];
  const power = kind.tool && p.tools[kind.tool] ? 2 : 1;
  if (node.kind === 'bush' && node.hp <= 0) return;
  node.hp -= power;
  if (node.hp <= 0) {
    p.inventory[kind.item] += kind.amount;
    state.gathered += kind.amount;
    state.flash = '+' + kind.amount + ' ' + kind.item;
    if (node.kind === 'bush') { node.hp = 0; node.regrowAt = state.elapsed + (kind.regrow || 40); }
    else node.gone = true;
  }
}

export function tryAttack(state) {
  const p = state.player;
  if (p.attackTimer > 0) return;
  p.attackTimer = ATTACK_COOLDOWN;
  p.swing = 1;
  const dmg = p.tools.spear ? 34 : FIST_DAMAGE;
  const reach = p.tools.spear ? ATTACK_RANGE + 12 : ATTACK_RANGE - 10;
  for (const w of state.wolves) {
    if (w.hp <= 0) continue;
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    const ang = Math.atan2(w.y - p.y, w.x - p.x);
    let diff = Math.abs(ang - p.facing);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (d < reach + 12 && diff < 1.15) w.hp -= dmg;
  }
}

export function tryCraft(state, recipeId) {
  const p = state.player;
  const r = RECIPES.find((x) => x.id === recipeId);
  if (!r) return;
  if (r.gives === 'tool' && p.tools[r.id]) { state.flash = 'Already crafted: ' + r.name; return; }
  if (!canAfford(p.inventory, r.cost)) { state.flash = 'Not enough for ' + r.name; return; }
  payCost(p.inventory, r.cost);
  if (r.gives === 'tool') p.tools[r.id] = true; else p.inventory[r.id] += 1;
  state.flash = 'Crafted: ' + r.name;
}

export function tryEat(state, item) {
  const p = state.player;
  const food = FOOD[item];
  if (!food || (p.inventory[item] || 0) <= 0) return;
  p.inventory[item] -= 1;
  p.hunger = Math.min(PLAYER_MAX_HUNGER, p.hunger + food.hunger);
  p.hp = Math.max(1, Math.min(PLAYER_MAX_HP, p.hp + food.hp));
  state.flash = 'Ate ' + item + ' (' + (food.hunger >= 0 ? '+' : '') + food.hunger + ' hunger)';
}

export function tryPlaceFire(state) {
  const p = state.player;
  if ((p.inventory.firekit || 0) <= 0) { state.flash = 'Craft a Campfire Kit first (key 3)'; return; }
  p.inventory.firekit -= 1;
  state.fires.push({ x: p.x + Math.cos(p.facing) * 30, y: p.y + Math.sin(p.facing) * 30, life: FIRE_LIFE });
  state.flash = 'Campfire lit. Wolves keep off its light.';
}

export function tryCook(state) {
  const p = state.player;
  if ((p.inventory.rawmeat || 0) <= 0) { state.flash = 'No raw meat to cook'; return; }
  const near = state.fires.some((f) => Math.hypot(f.x - p.x, f.y - p.y) < 90);
  if (!near) { state.flash = 'You need to stand by a campfire to cook'; return; }
  p.inventory.rawmeat -= 1;
  p.inventory.cookedmeat += 1;
  state.flash = 'Cooked meat ready — far better food.';
}
