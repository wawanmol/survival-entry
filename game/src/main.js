// Boot and the frame loop. With no query string this is the game a person
// plays; with ?shot=<scene>&seed=<n> it arranges one frozen scene for the
// harness screenshots (see shots.js), so the entry's pictures never drift
// from the game itself.

import { createState, update, tryGather } from './state.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = createState(seed);
function restart() {
  // Mutate in place: the input bindings hold this object, so a fresh run is
  // poured into it rather than swapping the reference out from under them.
  const fresh = createState(seed + Math.floor(Math.random() * 100000));
  Object.assign(state, fresh);
  if (shot) applyShot(state, shot);
}
bindInput(canvas, state, restart);
if (shot) applyShot(state, shot);

let last = performance.now();
let lastFlash = '';
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (!shot) {
    if (state.flash !== lastFlash) { state.flashAt = state.elapsed; lastFlash = state.flash; }
    update(state, dt);
    if (state.mode === 'playing' && state.held && state.held.gather) tryGather(state);
  }
  state.cam = null;
  render(ctx, state, nowMs / 1000);
  // render() reads the camera from the player; stash it for input hit-tests.
  state.cam = {
    x: Math.max(0, Math.min(64 * 32 - 960, state.player.x - 480)),
    y: Math.max(0, Math.min(48 * 32 - 640, state.player.y - 320)),
  };
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
