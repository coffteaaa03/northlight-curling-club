// Rendering the sheet from above: night rink, pebbled ice, house, stones,
// sweepers and the polished brush trail. Everything is drawn, nothing loaded.
import {
  BACK_LINE_X, CENTRE_Y, HACK, HOG_LINE_X, HOUSE, SHEET, STONE_RADIUS, TEAMS, VIEW,
} from './config.js';
import { isGuardStone } from './rules.js';

// Deterministic speckle so the ice looks the same in every screenshot.
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
const iceSpeckles = (() => {
  const rand = seededRandom(20261228);
  return Array.from({ length: 900 }, () => ({
    x: SHEET.left + rand() * (SHEET.right - SHEET.left),
    y: SHEET.top + rand() * (SHEET.bottom - SHEET.top),
    r: 0.6 + rand() * 1.7,
    a: 0.05 + rand() * 0.16,
  }));
})();
const pineTrees = (() => {
  const rand = seededRandom(777);
  return Array.from({ length: 46 }, (_, i) => ({
    x: 18 + i * 28 + rand() * 12,
    top: rand() > 0.5,
    h: 22 + rand() * 26,
  }));
})();

export function drawNightRink(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#0a1c2e');
  sky.addColorStop(0.55, '#0e2a3d');
  sky.addColorStop(1, '#081826');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawAurora(ctx, time);
  drawSnowBanksAndPines(ctx);
  drawWoodenBoards(ctx);
}
function drawAurora(ctx, time) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let band = 0; band < 3; band += 1) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 32) {
      const y = 26 + band * 17 + Math.sin(x / 210 + time * 0.24 + band * 1.7) * 13;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(${70 + band * 30}, 230, ${170 - band * 30}, ${0.10 - band * 0.025})`;
    ctx.lineWidth = 15 - band * 3;
    ctx.stroke();
  }
  ctx.restore();
}
function drawSnowBanksAndPines(ctx) {
  ctx.fillStyle = '#dcebf2';
  ctx.beginPath();
  ctx.ellipse(180, SHEET.top - 8, 300, 20, 0, 0, Math.PI * 2);
  ctx.ellipse(1020, SHEET.top - 8, 360, 20, 0, 0, Math.PI * 2);
  ctx.ellipse(620, SHEET.bottom + 10, 700, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const pine of pineTrees) {
    const baseY = pine.top ? SHEET.top - 4 : SHEET.bottom + 26;
    const dir = pine.top ? -1 : 1;
    ctx.fillStyle = '#123528';
    ctx.beginPath();
    ctx.moveTo(pine.x, baseY + dir * pine.h);
    ctx.lineTo(pine.x - 10, baseY);
    ctx.lineTo(pine.x + 10, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.moveTo(pine.x, baseY + dir * pine.h);
    ctx.lineTo(pine.x - 4, baseY + dir * (pine.h - 9));
    ctx.lineTo(pine.x + 4, baseY + dir * (pine.h - 9));
    ctx.closePath();
    ctx.fill();
  }
}
function drawWoodenBoards(ctx) {
  ctx.fillStyle = '#5d4128';
  ctx.fillRect(SHEET.left - 14, SHEET.top - 14, SHEET.right - SHEET.left + 28, SHEET.bottom - SHEET.top + 28);
  ctx.fillStyle = '#77552f';
  for (let x = SHEET.left - 14; x < SHEET.right + 14; x += 46) {
    ctx.fillRect(x, SHEET.top - 14, 3, 14);
    ctx.fillRect(x, SHEET.bottom, 3, 14);
  }
}

export function drawIceSheet(ctx, state) {
  const ice = ctx.createLinearGradient(SHEET.left, SHEET.top, SHEET.right, SHEET.bottom);
  ice.addColorStop(0, '#cfe6ef');
  ice.addColorStop(0.5, '#e8f4f8');
  ice.addColorStop(1, '#d3e9f2');
  ctx.fillStyle = ice;
  ctx.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  for (const s of iceSpeckles) {
    ctx.fillStyle = `rgba(90,140,170,${s.a})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.fiveRock) drawFreeGuardZone(ctx);
  drawFarHouseRings(ctx);
  drawSheetLines(ctx);
  drawHouseRings(ctx);
  drawHackAndDelivery(ctx, state);
  drawStringLights(ctx);
}
function drawFreeGuardZone(ctx) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(HOG_LINE_X, SHEET.top, HOUSE.x - HOUSE.outer - HOG_LINE_X, SHEET.bottom - SHEET.top);
  ctx.clip();
  ctx.fillStyle = 'rgba(64,145,190,0.16)';
  ctx.fillRect(HOG_LINE_X, SHEET.top, HOUSE.x - HOG_LINE_X, SHEET.bottom - SHEET.top);
  ctx.strokeStyle = 'rgba(64,145,190,0.35)';
  ctx.lineWidth = 7;
  for (let x = HOG_LINE_X - 240; x < HOUSE.x; x += 34) {
    ctx.beginPath();
    ctx.moveTo(x, SHEET.bottom);
    ctx.lineTo(x + 240, SHEET.top);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#1d5f86';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FREE GUARD ZONE', (HOG_LINE_X + HOUSE.x - HOUSE.outer) / 2, SHEET.bottom - 34);
}
// The delivery-end house, painted faint under the hack as on a real sheet.
function drawFarHouseRings(ctx) {
  const cx = 212;
  const cy = CENTRE_Y;
  const faint = (radius, colour) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  faint(146, 'rgba(46,111,183,0.30)');
  faint(102, 'rgba(244,249,251,0.55)');
  faint(62, 'rgba(198,47,69,0.30)');
  faint(25, 'rgba(244,249,251,0.7)');
  ctx.fillStyle = 'rgba(23,58,85,0.55)';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NORTHLIGHT', 452, CENTRE_Y - 118);
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(23,58,85,0.4)';
  ctx.fillText('EST. 1962 · HARBOUR SHEET', 452, CENTRE_Y - 96);
}
function drawStringLights(ctx) {
  for (let x = SHEET.left + 26; x < SHEET.right - 10; x += 54) {
    for (const y of [SHEET.top - 7, SHEET.bottom + 7]) {
      ctx.fillStyle = 'rgba(255,196,86,0.28)';
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(x, y, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
function drawSheetLines(ctx) {
  ctx.strokeStyle = 'rgba(40,90,130,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(SHEET.left + 8, CENTRE_Y);
  ctx.lineTo(SHEET.right - 8, CENTRE_Y);
  ctx.stroke();
  const line = (x, colour, width, label) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, SHEET.top);
    ctx.lineTo(x, SHEET.bottom);
    ctx.stroke();
    if (label) {
      ctx.fillStyle = colour;
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, SHEET.bottom - 12);
    }
  };
  line(HOG_LINE_X, '#c62f45', 7, 'HOG');
  line(HOUSE.x, 'rgba(40,90,130,0.5)', 3, '');
  line(BACK_LINE_X, '#c62f45', 5, 'BACK');
  line(300, 'rgba(40,90,130,0.35)', 3, '');
}
function ring(ctx, radius, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(HOUSE.x, HOUSE.y, radius, 0, Math.PI * 2);
  ctx.fill();
}
function drawHouseRings(ctx) {
  ring(ctx, HOUSE.outer, '#2e6fb7');
  ring(ctx, HOUSE.middle, '#f4f9fb');
  ring(ctx, HOUSE.inner, '#c62f45');
  ring(ctx, HOUSE.button, '#f4f9fb');
  ctx.strokeStyle = 'rgba(20,50,80,0.35)';
  ctx.lineWidth = 2;
  for (const r of [HOUSE.outer, HOUSE.middle, HOUSE.inner, HOUSE.button]) {
    ctx.beginPath();
    ctx.arc(HOUSE.x, HOUSE.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#173a55';
  ctx.beginPath();
  ctx.arc(HOUSE.x, HOUSE.y, 5, 0, Math.PI * 2);
  ctx.fill();
}
function drawHackAndDelivery(ctx, state) {
  // Two footholds angled either side of the centre line.
  ctx.fillStyle = '#274b63';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(HACK.x - 34, CENTRE_Y + side * 26);
    ctx.rotate(side * 0.5);
    ctx.fillRect(-6, -16, 12, 32);
    ctx.restore();
  }
  ctx.fillStyle = '#1d5f86';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HACK', HACK.x, SHEET.bottom - 12);
  if (state.phase === 'aim') {
    ctx.strokeStyle = 'rgba(20,60,90,0.5)';
    ctx.setLineDash([5, 7]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(HACK.x, HACK.y, STONE_RADIUS + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

// The polished path sweepers leave ahead of a running stone.
export function drawBrushTrail(ctx, trail) {
  if (trail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 1; i < trail.length; i += 1) {
    const fade = i / trail.length;
    ctx.strokeStyle = `rgba(255,255,255,${0.16 + fade * 0.5})`;
    ctx.lineWidth = 15 + fade * 23;
    ctx.beginPath();
    ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
    ctx.lineTo(trail[i].x, trail[i].y);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawStone(ctx, stone, options = {}) {
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.translate(stone.x, stone.y);
  if (options.counting) {
    ctx.strokeStyle = 'rgba(255,196,0,0.95)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, STONE_RADIUS + 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(25,55,80,0.28)';
  ctx.beginPath();
  ctx.ellipse(4, 6, STONE_RADIUS, STONE_RADIUS * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  const granite = ctx.createRadialGradient(-6, -7, 3, 0, 0, STONE_RADIUS);
  granite.addColorStop(0, '#aeb9c2');
  granite.addColorStop(0.65, '#77828d');
  granite.addColorStop(1, '#4c565f');
  ctx.fillStyle = granite;
  ctx.beginPath();
  ctx.arc(0, 0, STONE_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#333d45';
  ctx.lineWidth = 2;
  ctx.stroke();
  const rand = seededRandom(stone.id * 131 + 17);
  ctx.fillStyle = 'rgba(240,246,250,0.5)';
  for (let i = 0; i < 16; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = rand() * (STONE_RADIUS - 4);
    ctx.fillRect(Math.cos(a) * r, Math.sin(a) * r, 1.8, 1.8);
  }
  // Coloured handle: a bridge across the top with a knob, turning with spin.
  ctx.rotate(stone.angle || 0);
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.lineTo(11, 0);
  ctx.stroke();
  ctx.strokeStyle = team.handle;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.lineTo(11, 0);
  ctx.stroke();
  ctx.fillStyle = team.light;
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
  if (options.label) {
    ctx.fillStyle = '#173a55';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(options.label, stone.x, stone.y - STONE_RADIUS - 10);
  }
}

// Two sweepers working either side of a running stone, brushes on the ice
// just ahead of it — contact you can read at thumbnail size.
export function drawSweepers(ctx, stone, teamId, time, vigorous) {
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  const px = -uy;
  const py = ux;
  for (const side of [-1, 1]) {
    const sway = Math.sin(time * (vigorous ? 17 : 7) + side * 2.1) * (vigorous ? 10 : 4);
    const bodyX = stone.x + ux * 2 + px * side * 52;
    const bodyY = stone.y + uy * 2 + py * side * 52;
    const brushX = stone.x + ux * (STONE_RADIUS + 18) + px * (side * 17 + sway);
    const brushY = stone.y + uy * (STONE_RADIUS + 18) + py * (side * 17 + sway);
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bodyX, bodyY);
    ctx.lineTo(brushX, brushY);
    ctx.stroke();
    ctx.strokeStyle = '#f4f9fb';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(brushX - px * 15, brushY - py * 15);
    ctx.lineTo(brushX + px * 15, brushY + py * 15);
    ctx.stroke();
    ctx.strokeStyle = TEAMS[teamId].handle;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(brushX - px * 15, brushY - py * 15);
    ctx.lineTo(brushX + px * 15, brushY + py * 15);
    ctx.stroke();
    // Top-down curler: shoulders, head, sliding foot trailing behind.
    ctx.strokeStyle = '#22303c';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(bodyX - ux * 18, bodyY - uy * 18);
    ctx.lineTo(bodyX - ux * 42 + px * side * 10, bodyY - uy * 42 + py * side * 10);
    ctx.stroke();
    ctx.fillStyle = 'rgba(25,55,80,0.25)';
    ctx.beginPath();
    ctx.ellipse(bodyX + 3, bodyY + 5, 20, 15, Math.atan2(uy, ux), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = TEAMS[teamId].dark;
    ctx.beginPath();
    ctx.ellipse(bodyX, bodyY, 20, 15, Math.atan2(uy, ux), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = TEAMS[teamId].handle;
    ctx.beginPath();
    ctx.ellipse(bodyX, bodyY, 15, 11, Math.atan2(uy, ux), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath();
    ctx.arc(bodyX + ux * 11, bodyY + uy * 11, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#173a55';
    ctx.beginPath();
    ctx.arc(bodyX + ux * 9, bodyY + uy * 9, 9.4, Math.PI * 0.9, Math.PI * 2.05);
    ctx.fill();
  }
}

export function drawAimPrediction(ctx, prediction, teamId) {
  if (!prediction || prediction.points.length < 2) return;
  ctx.save();
  ctx.strokeStyle = TEAMS[teamId].dark;
  ctx.lineWidth = 4;
  ctx.setLineDash([2, 13]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  prediction.points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.setLineDash([]);
  const end = prediction.contact || prediction.rest;
  ctx.strokeStyle = TEAMS[teamId].handle;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(end.x, end.y, STONE_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
  if (prediction.contact) {
    ctx.fillStyle = TEAMS[teamId].dark;
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CONTACT', end.x, end.y - STONE_RADIUS - 12);
  }
  ctx.restore();
}

export function drawMeasureLines(ctx, stones, countingIds) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,176,0,0.9)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 5]);
  for (const stone of stones) {
    if (!countingIds.includes(stone.id)) continue;
    ctx.beginPath();
    ctx.moveTo(stone.x, stone.y);
    ctx.lineTo(HOUSE.x, HOUSE.y);
    ctx.stroke();
  }
  ctx.restore();
}
export function guardStonesOf(stones, team) {
  return stones.filter((s) => s.team === team && isGuardStone(s));
}
