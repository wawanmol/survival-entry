// Keyboard and mouse. Movement keys feed state.input (read every frame by
// the entity update); action keys fire their verb once per press, except
// gather, which repeats while E is held so chopping feels like work with a
// rhythm instead of a single click. Mouse clicks hit the craft panel first,
// then attack toward the click; on the title and game-over screens any
// click (or Enter) starts the run.

import { tryGather, tryAttack, tryCraft, tryEat, tryPlaceFire, tryCook } from './state.js';
import { RECIPES } from './items.js';

export function bindInput(canvas, state, restart) {
  const held = { gather: false };
  state.held = held;

  const keymap = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
  };

  window.addEventListener('keydown', (ev) => {
    if (keymap[ev.code]) { state.input[keymap[ev.code]] = true; ev.preventDefault(); return; }
    if (ev.code === 'Enter') {
      if (state.mode === 'title') state.mode = 'playing';
      else if (state.mode === 'over') restart();
      return;
    }
    if (state.mode !== 'playing') return;
    switch (ev.code) {
      case 'KeyE': held.gather = true; tryGather(state); break;
      case 'Space': tryAttack(state); ev.preventDefault(); break;
      case 'Digit1': case 'Digit2': case 'Digit3': {
        const r = RECIPES.find((x) => x.key === ev.code.slice(-1));
        if (r) tryCraft(state, r.id);
        break;
      }
      case 'KeyQ': tryEat(state, 'berry'); break;
      case 'KeyR':
        if ((state.player.inventory.cookedmeat || 0) > 0) tryEat(state, 'cookedmeat');
        else tryEat(state, 'rawmeat');
        break;
      case 'KeyC': tryCook(state); break;
      case 'KeyF': tryPlaceFire(state); break;
    }
  });
  window.addEventListener('keyup', (ev) => {
    if (keymap[ev.code]) state.input[keymap[ev.code]] = false;
    if (ev.code === 'KeyE') held.gather = false;
  });

  canvas.addEventListener('mousedown', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const mx = (ev.clientX - rect.left) * (canvas.width / rect.width);
    const my = (ev.clientY - rect.top) * (canvas.height / rect.height);
    if (state.mode === 'title') { state.mode = 'playing'; return; }
    if (state.mode === 'over') { restart(); return; }
    for (const r of state.uiRects || []) {
      if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
        if (r.action === 'craft') tryCraft(state, r.id);
        return;
      }
    }
    // Attack toward the click: face the world point under the cursor.
    const cam = state.cam || { x: 0, y: 0 };
    state.player.facing = Math.atan2(my + cam.y - state.player.y, mx + cam.x - state.player.x);
    tryAttack(state);
  });
}
