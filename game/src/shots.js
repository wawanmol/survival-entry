// Canned scenes for the harness screenshots (?shot=start|play|end&seed=1).
// Each one arranges a real game state — the same world, HUD and rules — so
// the pictures on the entry page are the game itself, not artwork: the cover
// shows exactly what a judge reads first, a survivor in a day/night world
// with health and hunger on screen, a stocked inventory, a lit campfire and
// a wolf already closing in.

import { DAY_LENGTH, WOLF_HP } from './config.js';

export function applyShot(state, name) {
  const p = state.player;
  if (name === 'start') {
    state.mode = 'title';
    return;
  }
  if (name === 'play') {
    state.mode = 'playing';
    state.time = DAY_LENGTH * 1.5;      // afternoon of day 2
    state.day = 2;
    p.hp = 82; p.hunger = 64;
    p.inventory.wood = 7; p.inventory.stone = 5;
    p.inventory.berry = 3; p.inventory.rawmeat = 1; p.inventory.firekit = 1;
    p.tools.axe = true;
    state.fires.push({ x: p.x + 64, y: p.y + 30, life: 60 });
    state.wolves.push(
      { x: p.x + 215, y: p.y - 88, hp: WOLF_HP, facing: Math.PI, moving: false, biteTimer: 0, wander: 2, wanderDir: Math.PI },
      { x: p.x - 248, y: p.y + 120, hp: WOLF_HP, facing: 0.4, moving: false, biteTimer: 0, wander: 2, wanderDir: 0.4 },
    );
    state.gathered = 21; state.kills = 1;
    state.flash = '';
    return;
  }
  if (name === 'end') {
    state.mode = 'over';
    state.day = 3; state.kills = 4; state.gathered = 57;
    state.time = DAY_LENGTH * 2.8;
    state.deathCause = 'A wolf tore into you on the third night.';
    p.hp = 0; p.hunger = 22;
    return;
  }
  state.mode = 'title';
}
