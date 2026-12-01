// All drawing: the vale by day and by night, its creatures, and the HUD the
// player reads at a glance — health, hunger, the day count, a small inventory
// and the craft panel. Night is a real darkness layer with light cut out
// around the player and every campfire, so firelight is information, not
// decoration: what you cannot see can still bite you.

import { VIEW_W, VIEW_H, TILE, WORLD_W, WORLD_H, FIRE_RADIUS } from './config.js';
import { GROUND } from './world.js';
import { ITEMS, RECIPES, canAfford } from './items.js';

const darkCanvas = document.createElement('canvas');
darkCanvas.width = VIEW_W; darkCanvas.height = VIEW_H;

function camera(state) {
  const maxX = WORLD_W * TILE - VIEW_W, maxY = WORLD_H * TILE - VIEW_H;
  return {
    x: Math.max(0, Math.min(maxX, state.player.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(maxY, state.player.y - VIEW_H / 2)),
  };
}

function drawGround(ctx, state, cam) {
  const x0 = Math.max(0, Math.floor(cam.x / TILE)), y0 = Math.max(0, Math.floor(cam.y / TILE));
  const x1 = Math.min(WORLD_W - 1, x0 + Math.ceil(VIEW_W / TILE) + 1);
  const y1 = Math.min(WORLD_H - 1, y0 + Math.ceil(VIEW_H / TILE) + 1);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const g = state.world.tiles[ty * WORLD_W + tx];
    ctx.fillStyle = g === GROUND.WATER ? '#2d5a7b' : g === GROUND.SAND ? '#c9b078' : g === GROUND.DARK ? '#3c6132' : '#47753b';
    ctx.fillRect(tx * TILE - cam.x, ty * TILE - cam.y, TILE + 1, TILE + 1);
    if (g === GROUND.WATER) {
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fillRect(tx * TILE - cam.x + 4, ty * TILE - cam.y + 10, 12, 2);
    }
  }
}

function drawNode(ctx, n, sx, sy, now) {
  const sway = Math.sin(now * 1.4 + n.wobble) * 1.5;
  if (n.kind === 'tree' || n.kind === 'pine') {
    ctx.fillStyle = '#5d4020';
    ctx.fillRect(sx - 3, sy + 2, 6, 12);
    ctx.fillStyle = n.kind === 'pine' ? '#274d2e' : '#2f6b2f';
    if (n.kind === 'pine') {
      for (let i = 0; i < 3; i++) {
        const w = 20 - i * 5, yy = sy + 6 - i * 9;
        ctx.beginPath(); ctx.moveTo(sx - w / 2, yy); ctx.lineTo(sx + w / 2, yy); ctx.lineTo(sx + sway, yy - 13); ctx.fill();
      }
    } else {
      ctx.beginPath(); ctx.arc(sx + sway, sy - 6, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a7d3a';
      ctx.beginPath(); ctx.arc(sx - 6 + sway, sy - 10, 9, 0, Math.PI * 2); ctx.fill();
    }
  } else if (n.kind === 'rock') {
    ctx.fillStyle = '#8d9299';
    ctx.beginPath();
    ctx.moveTo(sx - 13, sy + 9); ctx.lineTo(sx - 7, sy - 7); ctx.lineTo(sx + 4, sy - 12);
    ctx.lineTo(sx + 13, sy - 2); ctx.lineTo(sx + 11, sy + 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a8adb4';
    ctx.beginPath(); ctx.moveTo(sx - 7, sy - 7); ctx.lineTo(sx + 4, sy - 12); ctx.lineTo(sx + 6, sy - 1); ctx.lineTo(sx - 3, sy + 1); ctx.closePath(); ctx.fill();
  } else if (n.kind === 'bush') {
    ctx.fillStyle = '#356b2c';
    ctx.beginPath(); ctx.arc(sx, sy + 2, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx - 8, sy + 5, 8, 0, Math.PI * 2); ctx.fill();
    if (n.hp > 0) {
      ctx.fillStyle = '#e35d8a';
      for (const [ox, oy] of [[-6, -2], [3, -6], [7, 3], [-2, 5]]) { ctx.beginPath(); ctx.arc(sx + ox, sy + oy, 2.4, 0, Math.PI * 2); ctx.fill(); }
    }
  }
  if (n.hp < n.maxHp && n.kind !== 'bush') {
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(sx - 12, sy - 24, 24, 4);
    ctx.fillStyle = '#d8c95a'; ctx.fillRect(sx - 12, sy - 24, 24 * (n.hp / n.maxHp), 4);
  }
}

function drawFire(ctx, f, sx, sy, now) {
  const flick = 1 + Math.sin(now * 11 + f.x) * 0.08;
  ctx.fillStyle = '#4a3826';
  ctx.fillRect(sx - 10, sy + 4, 20, 4);
  ctx.fillStyle = '#e07b24';
  ctx.beginPath(); ctx.moveTo(sx - 8, sy + 5); ctx.lineTo(sx, sy - 13 * flick); ctx.lineTo(sx + 8, sy + 5); ctx.fill();
  ctx.fillStyle = '#f5c542';
  ctx.beginPath(); ctx.moveTo(sx - 4, sy + 5); ctx.lineTo(sx, sy - 7 * flick); ctx.lineTo(sx + 4, sy + 5); ctx.fill();
}

function drawWolf(ctx, w, sx, sy) {
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(w.facing);
  ctx.fillStyle = '#3b3f47';
  ctx.beginPath(); ctx.ellipse(0, 0, 15, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(13, 0, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(10, -5); ctx.lineTo(13, -10); ctx.lineTo(15, -4); ctx.fill();
  ctx.beginPath(); ctx.moveTo(15, 5); ctx.lineTo(18, 10); ctx.lineTo(19, 3); ctx.fill();
  ctx.strokeStyle = '#3b3f47'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-21, -4); ctx.stroke();
  ctx.fillStyle = '#ff5347';
  ctx.beginPath(); ctx.arc(15.5, -2.5, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (w.hp < 60) {
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(sx - 12, sy - 18, 24, 4);
    ctx.fillStyle = '#c9403a'; ctx.fillRect(sx - 12, sy - 18, 24 * (w.hp / 60), 4);
  }
}

function drawPlayer(ctx, p, sx, sy) {
  ctx.save(); ctx.translate(sx, sy);
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(0, 10, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(p.facing);
  if (p.swing > 0) {
    ctx.strokeStyle = p.tools.spear ? '#d9d9d9' : 'rgba(255,255,255,.75)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, p.tools.spear ? 40 : 26, -0.7, 0.7); ctx.stroke();
  }
  ctx.fillStyle = '#31572c';
  ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(-14, 0); ctx.lineTo(-8, 6); ctx.fill();
  ctx.restore();
  ctx.fillStyle = p.hurtFlash > 0 ? '#d9534f' : '#e8b04b';
  ctx.beginPath(); ctx.arc(sx, sy, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath(); ctx.arc(sx, sy - 2, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2d5a0';
  const fx = sx + Math.cos(p.facing) * 5, fy = sy + Math.sin(p.facing) * 5;
  ctx.beginPath(); ctx.arc(fx, fy - 2, 3.4, 0, Math.PI * 2); ctx.fill();
}

function bar(ctx, x, y, w, frac, color, label) {
  ctx.fillStyle = 'rgba(8,10,14,.72)'; ctx.fillRect(x - 2, y - 2, w + 4, 16);
  ctx.fillStyle = '#23262d'; ctx.fillRect(x, y, w, 12);
  ctx.fillStyle = color; ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, 12);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Georgia'; ctx.textAlign = 'left';
  ctx.fillText(label, x + 4, y + 10);
}

function drawHud(ctx, state) {
  const p = state.player;
  bar(ctx, 16, 14, 190, p.hp / 100, p.hp < 30 ? '#c9403a' : '#58a34c', 'HEALTH ' + Math.ceil(p.hp));
  bar(ctx, 16, 36, 190, p.hunger / 100, '#e08a2e', 'HUNGER ' + Math.ceil(p.hunger));

  ctx.fillStyle = 'rgba(8,10,14,.72)'; ctx.fillRect(VIEW_W - 196, 12, 180, 42);
  ctx.fillStyle = '#f5eeda'; ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'right';
  ctx.fillText('Day ' + state.day, VIEW_W - 26, 32);
  ctx.font = '12px Georgia'; ctx.fillStyle = state.darkness > 0.5 ? '#9fb6ff' : '#ffd968';
  ctx.fillText(state.darkness === 0 ? 'Daylight — gather & craft' : state.darkness < 1 ? 'Dusk — the pack stirs' : 'Night — wolves hunt', VIEW_W - 26, 49);

  // Inventory chips, bottom-left.
  const inv = p.inventory;
  let ix = 16;
  ctx.textAlign = 'left';
  for (const [item, def] of Object.entries(ITEMS)) {
    const n = inv[item] || 0;
    ctx.fillStyle = 'rgba(8,10,14,.72)'; ctx.fillRect(ix, VIEW_H - 44, 86, 30);
    ctx.fillStyle = def.color; ctx.beginPath(); ctx.arc(ix + 13, VIEW_H - 29, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = n > 0 ? '#fff' : '#8a8f98'; ctx.font = 'bold 12px Georgia';
    ctx.fillText(n + ' ' + def.name.split(' ')[0], ix + 24, VIEW_H - 25);
    ix += 92;
  }
  if (p.tools.axe || p.tools.spear) {
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 12px Georgia';
    ctx.fillText('Tools: ' + [p.tools.axe ? 'Stone Axe' : null, p.tools.spear ? 'Spear' : null].filter(Boolean).join(' + '), 16, VIEW_H - 56);
  }

  // Craft panel, bottom-right; rects are exported for mouse input.
  state.uiRects = [];
  let ry = VIEW_H - 44 - RECIPES.length * 36 + 8;
  for (const r of RECIPES) {
    const owned = r.gives === 'tool' && p.tools[r.id];
    const afford = canAfford(inv, r.cost);
    ctx.fillStyle = owned ? 'rgba(46,74,42,.85)' : afford ? 'rgba(8,10,14,.78)' : 'rgba(8,10,14,.5)';
    ctx.fillRect(VIEW_W - 262, ry, 246, 32);
    ctx.fillStyle = owned ? '#b8e6a0' : afford ? '#fff' : '#9aa0a8'; ctx.font = 'bold 12px Georgia';
    const cost = Object.entries(r.cost).map(([k, v]) => v + ' ' + k).join(' · ');
    ctx.fillText('[' + r.key + '] ' + r.name + (owned ? ' ✓' : ' — ' + cost), VIEW_W - 252, ry + 20);
    state.uiRects.push({ x: VIEW_W - 262, y: ry, w: 246, h: 32, action: 'craft', id: r.id });
    ry += 36;
  }

  ctx.fillStyle = 'rgba(8,10,14,.55)';
  const hint = 'WASD move · E gather · Space attack · Q eat berries · R eat meat · C cook at fire · F place fire';
  ctx.font = '12px Georgia';
  const hw = ctx.measureText(hint).width + 20;
  ctx.fillRect(VIEW_W / 2 - hw / 2, 100, hw, 20);
  ctx.fillStyle = 'rgba(245,238,218,.9)'; ctx.textAlign = 'center';
  ctx.fillText(hint, VIEW_W / 2, 114);

  if (state.flash && state.elapsed - state.flashAt < 2.6) {
    ctx.font = 'bold 16px Georgia';
    ctx.fillStyle = 'rgba(8,10,14,.6)';
    const w = ctx.measureText(state.flash).width + 24;
    ctx.fillRect(VIEW_W / 2 - w / 2, 66, w, 26);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(state.flash, VIEW_W / 2, 84);
  }
  ctx.textAlign = 'left';
}

export function render(ctx, state, now) {
  const cam = camera(state);
  drawGround(ctx, state, cam);
  for (const n of state.world.nodes) {
    if (n.gone) continue;
    const sx = n.x - cam.x, sy = n.y - cam.y;
    if (sx < -40 || sy < -40 || sx > VIEW_W + 40 || sy > VIEW_H + 40) continue;
    if (n.kind === 'bush' && n.hp <= 0 && now < n.regrowAt) continue;
    drawNode(ctx, n, sx, sy, now);
  }
  for (const f of state.fires) drawFire(ctx, f, f.x - cam.x, f.y - cam.y, now);
  for (const w of state.wolves) drawWolf(ctx, w, w.x - cam.x, w.y - cam.y);
  drawPlayer(ctx, state.player, state.player.x - cam.x, state.player.y - cam.y);

  if (state.darkness > 0.02) {
    const dctx = darkCanvas.getContext('2d');
    dctx.clearRect(0, 0, VIEW_W, VIEW_H);
    dctx.fillStyle = 'rgba(5,7,24,' + (state.darkness * 0.82).toFixed(3) + ')';
    dctx.fillRect(0, 0, VIEW_W, VIEW_H);
    dctx.globalCompositeOperation = 'destination-out';
    const cut = (x, y, r) => {
      const g = dctx.createRadialGradient(x, y, r * 0.25, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = g; dctx.beginPath(); dctx.arc(x, y, r, 0, Math.PI * 2); dctx.fill();
    };
    cut(state.player.x - cam.x, state.player.y - cam.y, 96);
    for (const f of state.fires) cut(f.x - cam.x, f.y - cam.y, FIRE_RADIUS);
    dctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(darkCanvas, 0, 0);
  }
  if (state.player.hurtFlash > 0) {
    ctx.fillStyle = 'rgba(190,30,20,' + (state.player.hurtFlash * 0.55).toFixed(3) + ')';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (state.mode === 'playing' || state.mode === 'over') drawHud(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'over') drawOver(ctx, state);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(6,8,14,.62)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5eeda'; ctx.font = 'bold 54px Georgia';
  ctx.fillText('DUSKFALL VALE', VIEW_W / 2, 208);
  ctx.font = 'italic 18px Georgia'; ctx.fillStyle = '#ffd968';
  ctx.fillText('Gather by day. Craft before dusk. The wolves own the night.', VIEW_W / 2, 244);
  ctx.font = '15px Georgia'; ctx.fillStyle = '#e8e4d8';
  ctx.fillText('Chop wood and chip stone, pick berries, and build a stone axe, a spear and a campfire.', VIEW_W / 2, 300);
  ctx.fillText('Cook wolf meat by the fire — raw meat is a gamble, starvation is a certainty.', VIEW_W / 2, 324);
  ctx.fillText('WASD / arrows to move · E gather · Space attack · 1-3 craft · Q/R eat · C cook · F place fire', VIEW_W / 2, 348);
  ctx.font = 'bold 20px Georgia'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Click or press Enter to step into the vale', VIEW_W / 2, 408);
  ctx.textAlign = 'left';
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(10,4,4,.66)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f0d9d0'; ctx.font = 'bold 44px Georgia';
  ctx.fillText('THE VALE CLAIMS ANOTHER', VIEW_W / 2, 226);
  ctx.font = 'italic 16px Georgia'; ctx.fillStyle = '#ffb3a0';
  ctx.fillText(state.deathCause || '', VIEW_W / 2, 258);
  ctx.font = '17px Georgia'; ctx.fillStyle = '#f5eeda';
  ctx.fillText('You survived ' + state.day + (state.day === 1 ? ' day' : ' days') + ' · gathered ' + state.gathered + ' resources · slew ' + state.kills + (state.kills === 1 ? ' wolf' : ' wolves'), VIEW_W / 2, 300);
  ctx.font = 'bold 19px Georgia'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Click or press Enter to try again', VIEW_W / 2, 356);
  ctx.textAlign = 'left';
}
