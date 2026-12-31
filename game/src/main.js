// Northlight Curling Club — match flow and input.
// Aim with the mouse, set weight and turn, deliver, then sweep the stone home.
// Full ends of eight stones a side, hammer, five-rock rule, AI skip or hotseat.
import { AI_LEVELS, HACK, SHOT_CALLS, TEAMS, VIEW, weightToSpeed } from './config.js';
import { chooseAiShot, suggestedShot } from './ai-skip.js';
import {
  anyStoneMoving, cloneStones, deliverStone, makeStone, predictPath, predictRunningLine,
  stepStones, stoneSpeed,
} from './physics.js';
import {
  describeEndResult, failedHogLine, fiveRockActive, fiveRockViolation, isOutOfPlay,
  nextHammer, scoreEnd, teamToThrow,
} from './rules.js';
import {
  drawAimPrediction, drawBrushTrail, drawIceSheet, drawMeasureLines, drawNightRink,
  drawStone, drawSweepers,
} from './render-sheet.js';
import {
  BUTTONS, drawBottomBar, drawCentreBanner, drawFiveRockPips, drawHelpOverlay, drawScoreboard,
} from './render-hud.js';
import { isMuted, playScoreChime, playStoneClick, playWhistle, setRinkNoise, toggleMute, unlockAudio } from './audio.js';
import { sceneForShot } from './shots.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const shotScene = sceneForShot(new URLSearchParams(location.search).get('shot'));
const state = {
  stones: [], shooterId: -1, phase: 'aim', end: 1, totalEnds: 8,
  scores: [], totals: [0, 0], hammer: 1, thrown: 0, turnTeam: 0,
  call: 'Draw', weight: 5.0, turn: -1, aimX: 980, aimY: 405,
  stamina: 1, sweeping: false, humanTurn: true, versusAi: true, aiLevel: 1,
  bannerTitle: 'DRAW', bannerSub: '', modeLabel: '', fiveRock: true,
  counting: [], centreTitle: '', centreSub: '', frozen: false,
  paused: false, help: false, noteUntil: 0, aiAt: 0, settleAt: 0, nextStoneId: 1,
  snapshot: null, prediction: null, predictionKey: '',
};
if (shotScene) Object.assign(state, shotScene, { humanTurn: false });

function modeLabel() {
  const versus = state.versusAi ? `vs AI Skip · ${AI_LEVELS[state.aiLevel].name}` : '2P hotseat';
  return `${versus} · ${state.totalEnds} ends · H help`;
}
function isHumanTeam(team) {
  return !state.versusAi || team === 0;
}
function setBanner(title, sub) {
  state.bannerTitle = title.toUpperCase().slice(0, 18);
  state.bannerSub = sub;
}
function newMatch() {
  state.scores = [];
  state.totals = [0, 0];
  state.end = 1;
  state.hammer = 1; // Harbour holds hammer first; Northlight throws first.
  state.nextStoneId = 1;
  startEnd();
}
function startEnd() {
  state.stones = [];
  state.thrown = 0;
  state.counting = [];
  state.centreTitle = '';
  beginTurn();
}
function beginTurn() {
  state.phase = 'aim';
  state.shooterId = -1;
  state.stamina = 1;
  state.sweeping = false;
  state.turnTeam = teamToThrow(state.hammer, state.thrown);
  state.humanTurn = isHumanTeam(state.turnTeam);
  state.fiveRock = fiveRockActive(state.thrown);
  state.predictionKey = '';
  const team = TEAMS[state.turnTeam];
  const stoneNo = Math.floor(state.thrown / 2) + 1;
  if (state.humanTurn) {
    applySuggestion(state.call);
    setBanner(state.call, `${team.name} stone ${stoneNo} of 8 · aim, weight, DELIVER`);
  } else {
    setBanner('AI SKIP', `${team.name} is reading the house…`);
    state.aiAt = performance.now() + 950;
  }
  state.modeLabel = modeLabel();
}
function applySuggestion(call) {
  state.call = call;
  const suggestion = suggestedShot(call, state.stones, state.turnTeam);
  state.aimX = suggestion.aimX;
  state.aimY = suggestion.aimY;
  state.weight = suggestion.weight;
  state.turn = suggestion.turn;
  state.predictionKey = '';
}
function launchStone(aimX, aimY, weight, turn, call) {
  state.snapshot = cloneStones(state.stones);
  const stone = makeStone(state.nextStoneId, state.turnTeam, HACK.x, HACK.y);
  state.nextStoneId += 1;
  deliverStone(stone, aimX, aimY, weightToSpeed(weight), turn);
  stone.trail = [{ x: stone.x, y: stone.y }];
  state.stones.push(stone);
  state.shooterId = stone.id;
  state.phase = 'sliding';
  state.call = call;
  state.weight = weight;
  state.turn = turn;
  setBanner(call, `weight ${weight.toFixed(1)} · ${turn > 0 ? 'in-turn' : 'out-turn'} · sweep!`);
  unlockAudio();
}
function deliverHumanShot() {
  if (state.phase !== 'aim' || !state.humanTurn) return;
  launchStone(state.aimX, state.aimY, state.weight, state.turn, state.call);
}
function deliverAiShot() {
  const shot = chooseAiShot(
    state.stones, state.turnTeam, state.hammer, AI_LEVELS[state.aiLevel], Math.random,
  );
  launchStone(shot.aimX, shot.aimY, shot.weight, shot.turn, shot.call);
}

// After every stone stops: hog line, out of play, five-rock, then scoring.
function settleShot() {
  const shooter = state.stones.find((s) => s.id === state.shooterId);
  const violation = fiveRockViolation(
    state.snapshot, state.stones, state.turnTeam, state.thrown,
  );
  if (violation !== null) {
    state.stones = state.snapshot;
    playWhistle();
    setBanner('FIVE-ROCK!', 'guard restored — opponent guards are safe');
    state.noteUntil = performance.now() + 2400;
  } else {
    if (shooter && failedHogLine(shooter, shooter.touched)) {
      state.stones = state.stones.filter((s) => s.id !== shooter.id);
      playWhistle();
      setBanner('HOGGED', 'stone short of the hog line is removed');
      state.noteUntil = performance.now() + 2400;
    }
    state.stones = state.stones.filter((s) => !isOutOfPlay(s));
  }
  state.thrown += 1;
  state.shooterId = -1;
  setRinkNoise(0, false);
  if (state.thrown >= 16) finishEnd();
  else if (performance.now() < state.noteUntil) {
    state.phase = 'note';
    state.settleAt = state.noteUntil;
  } else beginTurn();
}
function finishEnd() {
  const result = scoreEnd(state.stones);
  const row = [0, 0];
  if (!result.blank) row[result.team] = result.points;
  state.scores.push(row);
  state.totals[0] += row[0];
  state.totals[1] += row[1];
  state.counting = result.counting;
  const hammerBefore = state.hammer;
  state.hammer = nextHammer(state.hammer, result);
  state.centreTitle = describeEndResult(result, hammerBefore, TEAMS.map((t) => t.name));
  state.centreSub = `End ${state.end} · ${TEAMS[0].name} ${state.totals[0]} — `
    + `${state.totals[1]} ${TEAMS[1].name} · hammer: ${TEAMS[state.hammer].name}`;
  setBanner(state.centreTitle, state.centreSub);
  playScoreChime(result.points);
  state.phase = state.end >= state.totalEnds && state.totals[0] !== state.totals[1]
    ? 'matchEnd' : 'endScore';
  if (state.phase === 'matchEnd') {
    const winner = state.totals[0] > state.totals[1] ? 0 : 1;
    state.centreTitle = `${TEAMS[winner].name} WINS`;
    state.centreSub = `${state.totals[0]} — ${state.totals[1]} · press R for a rematch`;
  }
  state.settleAt = performance.now() + 4200;
}
function advanceAfterEnd() {
  if (state.phase === 'matchEnd') return;
  state.end += 1;
  if (state.end > state.totalEnds) state.totalEnds = state.end; // tied: extra end
  startEnd();
}

function update(now, dt) {
  if (state.frozen || state.paused || state.help) return;
  if (state.phase === 'aim' && !state.humanTurn && now >= state.aiAt) deliverAiShot();
  if (state.phase === 'note' && now >= state.settleAt) beginTurn();
  if (state.phase === 'endScore' && now >= state.settleAt) advanceAfterEnd();
  if (state.phase !== 'sliding') return;
  const shooter = state.stones.find((s) => s.id === state.shooterId);
  const aiSweeping = !state.humanTurn && shooter && shooter.x < 900 && stoneSpeed(shooter) > 120;
  const sweeping = (state.sweeping || aiSweeping) && state.stamina > 0.02;
  if (sweeping) state.stamina = Math.max(0, state.stamina - dt * 0.24);
  else state.stamina = Math.min(1, state.stamina + dt * 0.1);
  const steps = Math.max(1, Math.round(dt / (1 / 240)));
  for (let i = 0; i < steps; i += 1) {
    const events = stepStones(state.stones, dt / steps, sweeping ? state.shooterId : -1);
    for (const event of events) playStoneClick(event.force);
  }
  if (shooter) {
    shooter.trail.push({ x: shooter.x, y: shooter.y });
    if (shooter.trail.length > 90) shooter.trail.shift();
    setRinkNoise(stoneSpeed(shooter), sweeping);
  }
  state.sweepingNow = sweeping;
  if (!anyStoneMoving(state.stones)) settleShot();
}

function currentPrediction() {
  if (state.phase !== 'aim') return null;
  const key = [state.aimX | 0, state.aimY | 0, state.weight.toFixed(2), state.turn,
    state.thrown, state.stones.length].join(':');
  if (key !== state.predictionKey) {
    const preview = makeStone(999, state.turnTeam, HACK.x, HACK.y);
    state.prediction = predictPath(
      [...state.stones, preview], 999, state.aimX, state.aimY,
      weightToSpeed(state.weight), state.turn,
    );
    state.predictionKey = key;
  }
  return state.prediction;
}

function render(now) {
  const time = now / 1000;
  drawNightRink(ctx, state.frozen ? 4.2 : time);
  drawIceSheet(ctx, state);
  const shooter = state.stones.find((s) => s.id === state.shooterId);
  if (shooter && shooter.trail && shooter.trail.length > 1) drawBrushTrail(ctx, shooter.trail);
  if (state.phase === 'aim') drawAimPrediction(ctx, currentPrediction(), state.turnTeam);
  if (state.phase === 'sliding' && shooter) {
    drawAimPrediction(ctx, predictRunningLine(state.stones, shooter.id), state.turnTeam);
  }
  if (state.counting && state.counting.length) drawMeasureLines(ctx, state.stones, state.counting);
  const sorted = [...state.stones].sort((a, b) => a.y - b.y);
  for (const stone of sorted) {
    drawStone(ctx, stone, { counting: (state.counting || []).includes(stone.id) });
  }
  if (state.phase === 'aim') {
    drawStone(ctx, makeStone(999, state.turnTeam, HACK.x, HACK.y));
  }
  if (shooter && state.phase === 'sliding') {
    drawSweepers(ctx, shooter, state.turnTeam, state.frozen ? 1.3 : time,
      state.frozen ? state.sweeping : state.sweepingNow);
  }
  drawScoreboard(ctx, state);
  drawFiveRockPips(ctx, state);
  drawBottomBar(ctx, state);
  if (state.centreTitle && (state.phase === 'endScore' || state.phase === 'matchEnd')) {
    drawCentreBanner(ctx, state.centreTitle, state.centreSub);
  }
  if (state.paused) drawCentreBanner(ctx, 'PAUSED', 'press P to resume');
  if (state.help) drawHelpOverlay(ctx);
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  update(now, dt);
  render(now);
  requestAnimationFrame(frame);
}

// --- Input: mouse aim and buttons, keyboard for everything else. ---
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.width / rect.width),
    y: (event.clientY - rect.top) * (VIEW.height / rect.height),
  };
}
function inside(point, box) {
  return point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h;
}
canvas.addEventListener('mousemove', (event) => {
  const point = canvasPoint(event);
  if (state.phase === 'aim' && state.humanTurn && point.y < 640 && point.x > 240) {
    state.aimX = point.x;
    state.aimY = point.y;
  }
  if (state.draggingWeight) setWeightFromX(point.x);
});
function setWeightFromX(x) {
  const bar = BUTTONS.weightBar;
  state.weight = Math.max(1, Math.min(10, 1 + ((x - bar.x) / bar.w) * 9));
}
canvas.addEventListener('mousedown', (event) => {
  unlockAudio();
  const point = canvasPoint(event);
  if (state.help) { state.help = false; return; }
  for (const button of BUTTONS.shotCalls) {
    if (inside(point, button) && state.phase === 'aim' && state.humanTurn) {
      applySuggestion(button.call);
      setBanner(button.call, `weight ${state.weight.toFixed(1)} · aim with the mouse`);
      return;
    }
  }
  if (inside(point, BUTTONS.turn) && state.phase === 'aim') { state.turn *= -1; return; }
  if (inside(point, BUTTONS.deliver)) { deliverHumanShot(); return; }
  if (point.y > 690 && point.y < 720 && point.x > 340 && point.x < 960) {
    state.draggingWeight = true;
    setWeightFromX(point.x);
    return;
  }
  state.sweeping = true;
});
window.addEventListener('mouseup', () => {
  state.sweeping = false;
  state.draggingWeight = false;
});
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  unlockAudio();
  if (key === ' ') { state.sweeping = true; event.preventDefault(); }
  if (key === 'enter') deliverHumanShot();
  if (key === 't' && state.phase === 'aim') state.turn *= -1;
  if (key === 'arrowleft') state.weight = Math.max(1, state.weight - 0.1);
  if (key === 'arrowright') state.weight = Math.min(10, state.weight + 0.1);
  if (key === 'arrowup') state.aimY -= 6;
  if (key === 'arrowdown') state.aimY += 6;
  const callIndex = ['1', '2', '3', '4', '5'].indexOf(key);
  if (callIndex >= 0 && state.phase === 'aim' && state.humanTurn) {
    applySuggestion(SHOT_CALLS[callIndex]);
  }
  if (key === 'p') state.paused = !state.paused;
  if (key === 'h') state.help = !state.help;
  if (key === 'm') setBanner(isMuted() ? 'SOUND ON' : 'MUTED', toggleMute() ? 'press M for sound' : 'rink audio on');
  if (key === 'r') newMatch();
  if (key === 'e') {
    state.totalEnds = state.totalEnds === 8 ? 4 : state.totalEnds === 4 ? 6 : 8;
    newMatch();
  }
  if (key === 'v') { state.versusAi = !state.versusAi; newMatch(); }
  if (key === 'd') { state.aiLevel = (state.aiLevel + 1) % AI_LEVELS.length; newMatch(); }
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') state.sweeping = false;
});

if (!shotScene) newMatch();
requestAnimationFrame(frame);
