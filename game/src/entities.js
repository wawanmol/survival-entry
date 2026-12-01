// Living things: the player's movement (with water and world-edge collision)
// and the wolves — how they prowl, hunt, fear firelight and bite.

import {
  TILE, WORLD_W, WORLD_H, PLAYER_SPEED, PLAYER_RADIUS,
  WOLF_SPEED, WOLF_BITE, WOLF_BITE_COOLDOWN, WOLF_SIGHT, WOLF_FIRE_FEAR, FIRE_RADIUS,
} from './config.js';
import { isBlocked } from './world.js';

function slideMove(world, e, dx, dy) {
  // Axis-separated movement so the player and wolves slide along shores
  // and tree lines instead of sticking to them.
  const nx = e.x + dx;
  if (!isBlocked(world, nx + Math.sign(dx) * PLAYER_RADIUS, e.y) &&
      !isBlocked(world, nx - Math.sign(dx) * PLAYER_RADIUS, e.y)) e.x = nx;
  const ny = e.y + dy;
  if (!isBlocked(world, e.x, ny + Math.sign(dy) * PLAYER_RADIUS) &&
      !isBlocked(world, e.x, ny - Math.sign(dy) * PLAYER_RADIUS)) e.y = ny;
  const maxX = WORLD_W * TILE - PLAYER_RADIUS, maxY = WORLD_H * TILE - PLAYER_RADIUS;
  e.x = Math.max(PLAYER_RADIUS, Math.min(maxX, e.x));
  e.y = Math.max(PLAYER_RADIUS, Math.min(maxY, e.y));
}

export function movePlayer(state, dt) {
  const p = state.player, inp = state.input;
  let dx = 0, dy = 0;
  if (inp.left) dx -= 1;
  if (inp.right) dx += 1;
  if (inp.up) dy -= 1;
  if (inp.down) dy += 1;
  if (dx || dy) {
    const len = Math.hypot(dx, dy);
    p.facing = Math.atan2(dy, dx);
    p.moving = true;
    slideMove(state.world, p, (dx / len) * PLAYER_SPEED * dt, (dy / len) * PLAYER_SPEED * dt);
  } else {
    p.moving = false;
  }
}

function nearestFireDist(state, x, y) {
  let best = Infinity;
  for (const f of state.fires) {
    const d = Math.hypot(f.x - x, f.y - y);
    if (d < best) best = d;
  }
  return best;
}

export function updateWolves(state, dt) {
  const p = state.player;
  for (const w of state.wolves) {
    if (w.hp <= 0) continue;
    w.biteTimer -= dt;
    w.wander -= dt;
    const toPlayer = Math.hypot(p.x - w.x, p.y - w.y);
    const fireDist = nearestFireDist(state, w.x, w.y);
    let tx = null, ty = null, speed = WOLF_SPEED * 0.45;

    if (fireDist < WOLF_FIRE_FEAR) {
      // Too close to a campfire's light: back away from the fire, not the player.
      let fx = 0, fy = 0, bd = Infinity;
      for (const f of state.fires) { const d = Math.hypot(f.x - w.x, f.y - w.y); if (d < bd) { bd = d; fx = f.x; fy = f.y; } }
      tx = w.x + (w.x - fx); ty = w.y + (w.y - fy); speed = WOLF_SPEED * 0.8;
    } else if (toPlayer < WOLF_SIGHT && state.darkness > 0.25) {
      tx = p.x; ty = p.y; speed = WOLF_SPEED;
    } else if (w.wander <= 0) {
      w.wander = 1.6 + state.rng() * 2.4;
      w.wanderDir = state.rng() * Math.PI * 2;
    }
    if (tx === null) { tx = w.x + Math.cos(w.wanderDir) * 40; ty = w.y + Math.sin(w.wanderDir) * 40; }

    const d = Math.hypot(tx - w.x, ty - w.y);
    if (d > 4) {
      w.facing = Math.atan2(ty - w.y, tx - w.x);
      slideMove(state.world, w, (tx - w.x) / d * speed * dt, (ty - w.y) / d * speed * dt);
      w.moving = true;
    } else w.moving = false;

    if (toPlayer < 26 && w.biteTimer <= 0 && state.darkness > 0.25) {
      w.biteTimer = WOLF_BITE_COOLDOWN;
      hurtPlayer(state, WOLF_BITE, 'A wolf tore into you.');
    }
  }
  // The dead feed the survivor: each fallen wolf leaves raw meat behind.
  for (let i = state.wolves.length - 1; i >= 0; i--) {
    if (state.wolves[i].hp <= 0) {
      const w = state.wolves[i];
      state.wolves.splice(i, 1);
      p.inventory.rawmeat += 1 + (state.rng() < 0.5 ? 1 : 0);
      state.flash = 'Wolf down: +raw meat';
      state.kills += 1;
    }
  }
}

export function hurtPlayer(state, amount, why) {
  const p = state.player;
  p.hp -= amount;
  p.hurtFlash = 0.25;
  if (p.hp <= 0 && state.mode === 'playing') {
    p.hp = 0;
    state.mode = 'over';
    state.deathCause = why;
  }
}
