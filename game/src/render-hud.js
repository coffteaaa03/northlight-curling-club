// Scoreboard and controls, drawn in the sport's own spirit: ends across the
// top, a hammer dot, stones remaining as little stones, named weight zones.
import { SHOT_CALLS, TEAMS, WEIGHT_ZONES } from './config.js';
import { stonesLeftInEnd } from './rules.js';

export const BUTTONS = {
  shotCalls: SHOT_CALLS.map((call, i) => ({ call, x: 356 + i * 118, y: 652, w: 108, h: 34 })),
  turn: { x: 962, y: 652, w: 132, h: 34 },
  deliver: { x: 1106, y: 650, w: 150, h: 48 },
  weightBar: { x: 356, y: 700, w: 590, h: 13 },
};
function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  roundedRect(ctx, x, y, w, h, 10);
  ctx.fill();
}

export function drawScoreboard(ctx, state) {
  panel(ctx, 24, 10, 1232, 88, 'rgba(7,24,38,0.92)');
  ctx.strokeStyle = 'rgba(150,210,235,0.35)';
  ctx.lineWidth = 1.5;
  roundedRect(ctx, 24, 10, 1232, 88, 10);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#bfe6f5';
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText('NORTHLIGHT CURLING CLUB', 42, 40);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = '#7fb6cf';
  ctx.fillText(state.modeLabel, 42, 62);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText(`END ${Math.min(state.end, state.totalEnds)}`, 42, 90);
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  const hammerTeam = TEAMS[state.hammer];
  ctx.fillText(`HAMMER: ${hammerTeam.name}`, 168, 90);

  // Per-end cells, classic curling scoreboard.
  const cellW = 52;
  const startX = 430;
  ctx.textAlign = 'center';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillStyle = '#7fb6cf';
  for (let end = 1; end <= 8; end += 1) {
    ctx.fillText(String(end), startX + (end - 1) * cellW + cellW / 2, 32);
  }
  ctx.fillText('TOTAL', startX + 8 * cellW + 38, 32);
  TEAMS.forEach((team, row) => {
    const y = 40 + row * 30;
    ctx.fillStyle = team.handle;
    ctx.beginPath();
    ctx.arc(392, y + 11, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eaf6fb';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(team.short, 348, y + 16);
    ctx.textAlign = 'center';
    for (let end = 1; end <= 8; end += 1) {
      const x = startX + (end - 1) * cellW;
      const played = end <= state.scores.length;
      const current = end === state.end && state.phase !== 'matchEnd';
      ctx.fillStyle = current ? 'rgba(255,209,102,0.22)' : 'rgba(255,255,255,0.06)';
      roundedRect(ctx, x + 2, y, cellW - 4, 26, 5);
      ctx.fill();
      if (end > state.totalEnds) {
        ctx.fillStyle = 'rgba(160,190,205,0.4)';
        ctx.fillText('·', x + cellW / 2, y + 18);
      } else if (played) {
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 17px system-ui, sans-serif';
        ctx.fillText(String(state.scores[end - 1][row]), x + cellW / 2, y + 19);
        ctx.font = '700 14px system-ui, sans-serif';
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillText(String(state.totals[row]), startX + 8 * cellW + 38, y + 21);
    if (state.hammer === row) {
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(startX + 8 * cellW + 72, y + 12, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  drawStonesRemaining(ctx, state);
}
function drawStonesRemaining(ctx, state) {
  const left = stonesLeftInEnd(state.hammer, state.thrown);
  ctx.textAlign = 'left';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = '#7fb6cf';
  ctx.fillText('STONES LEFT', 1096, 32);
  TEAMS.forEach((team, row) => {
    for (let i = 0; i < 8; i += 1) {
      const x = 1106 + i * 18;
      const y = 52 + row * 30;
      ctx.globalAlpha = i < left[row] ? 1 : 0.18;
      ctx.fillStyle = '#aeb9c2';
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = team.handle;
      ctx.fillRect(x - 6, y - 2.5, 12, 5);
      ctx.globalAlpha = 1;
    }
  });
}

export function drawBottomBar(ctx, state) {
  panel(ctx, 24, 646, 1232, 68, 'rgba(7,24,38,0.92)');
  // Shot call banner: the skip's voice, big enough for the cover.
  const team = TEAMS[state.turnTeam];
  ctx.fillStyle = team.handle;
  roundedRect(ctx, 38, 654, 304, 52, 9);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillText(state.bannerTitle, 54, 682);
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(state.bannerSub, 54, 701);

  for (const button of BUTTONS.shotCalls) {
    const active = state.call === button.call && state.phase === 'aim';
    panel(ctx, button.x, button.y, button.w, button.h, active ? '#e8f4f8' : 'rgba(255,255,255,0.10)');
    ctx.fillStyle = active ? '#0e2a3d' : '#cfe9f4';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(button.call.toUpperCase(), button.x + button.w / 2, button.y + 23);
  }
  drawWeightMeter(ctx, state);
  const turn = BUTTONS.turn;
  panel(ctx, turn.x, turn.y, turn.w, turn.h, 'rgba(255,255,255,0.10)');
  ctx.fillStyle = '#cfe9f4';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.turn > 0 ? 'TURN ↻ IN' : 'TURN ↺ OUT', turn.x + turn.w / 2, turn.y + 23);
  const deliver = BUTTONS.deliver;
  const ready = state.phase === 'aim' && state.humanTurn;
  panel(ctx, deliver.x, deliver.y, deliver.w, deliver.h, ready ? '#57b98a' : 'rgba(255,255,255,0.14)');
  ctx.fillStyle = ready ? '#06281a' : '#8fb8c9';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText(state.phase === 'sliding' ? 'SWEEP!' : 'DELIVER', deliver.x + deliver.w / 2, deliver.y + 31);
}
function drawWeightMeter(ctx, state) {
  const bar = BUTTONS.weightBar;
  const xFor = (weight) => bar.x + ((weight - 1) / 9) * bar.w;
  for (const zone of WEIGHT_ZONES) {
    ctx.fillStyle = zone.colour;
    ctx.fillRect(xFor(zone.from), bar.y, xFor(zone.to) - xFor(zone.from), bar.h);
    ctx.fillStyle = 'rgba(6,30,44,0.85)';
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(zone.name, (xFor(zone.from) + xFor(zone.to)) / 2, bar.y + 10);
  }
  const markerX = xFor(state.weight);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(markerX, bar.y - 1);
  ctx.lineTo(markerX - 7, bar.y - 11);
  ctx.lineTo(markerX + 7, bar.y - 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(markerX - 1.5, bar.y, 3, bar.h);
  if (state.phase === 'sliding') drawSweepStamina(ctx, state);
}
function drawSweepStamina(ctx, state) {
  const bar = BUTTONS.weightBar;
  ctx.fillStyle = '#bfe6f5';
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BRUSH', bar.x, bar.y - 5);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(bar.x + 52, bar.y - 12, 200, 8);
  ctx.fillStyle = state.stamina > 0.25 ? '#7fe0b2' : '#e8734b';
  ctx.fillRect(bar.x + 52, bar.y - 12, 200 * state.stamina, 8);
  ctx.fillStyle = '#bfe6f5';
  ctx.fillText('hold to sweep', bar.x + 264, bar.y - 5);
}

export function drawFiveRockPips(ctx, state) {
  if (!state.fiveRock) return;
  ctx.fillStyle = 'rgba(7,24,38,0.88)';
  roundedRect(ctx, 470, 116, 340, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#bfe6f5';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FIVE-ROCK RULE', 488, 138);
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = i < state.thrown ? '#ffd166' : 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(646 + i * 30, 133, 10, 0, Math.PI * 2);
    ctx.fill();
  }
}
export function drawCentreBanner(ctx, title, sub) {
  // Left of the house, so the counting stones stay visible beside it.
  const cx = 492;
  ctx.fillStyle = 'rgba(7,24,38,0.9)';
  roundedRect(ctx, cx - 320, 258, 640, 100, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  roundedRect(ctx, cx - 320, 258, 640, 100, 16);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 42px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, cx, 306);
  ctx.fillStyle = '#bfe6f5';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText(sub, cx, 338);
}
export function drawHelpOverlay(ctx) {
  ctx.fillStyle = 'rgba(5,18,29,0.94)';
  roundedRect(ctx, 240, 120, 800, 470, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,210,235,0.5)';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('HOW TO CURL AT NORTHLIGHT', 290, 178);
  const lines = [
    '1  Call the shot — Draw, Guard, Takeout, Freeze or Raise.',
    '2  Move the mouse to aim. The dotted line curls for real.',
    '3  Set weight on the meter (← → or drag), turn with T.',
    '4  DELIVER, then hold mouse / SPACE to sweep: sweeping',
    '     carries the stone farther and holds its line straight.',
    '5  Eight stones each, alternate throws, hammer throws last.',
    '     Only the closest stone\'s team scores. Guards are safe',
    '     under the five-rock rule until the sixth stone.',
    '',
    'Keys:  1–5 shot call · T turn · ENTER deliver · P pause',
    '          M mute · R restart · H help · E ends · V versus',
  ];
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillStyle = '#d7eef8';
  lines.forEach((line, i) => ctx.fillText(line, 290, 228 + i * 32));
}
