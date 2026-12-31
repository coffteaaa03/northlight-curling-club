// The AI skip: reads the house, calls a shot, and proves it by simulation.
// Every candidate is played out with the real physics on a cloned position
// and scored on the resulting lie — guards, shot rock and counting stones.
import {
  HACK, HOUSE, STONE_RADIUS, speedToStopAt, speedToWeight, weightToSpeed,
} from './config.js';
import { cloneStones, deliverStone, makeStone, simulateToRest } from './physics.js';
import { distanceToButton, isGuardStone, isInHouse, isOutOfPlay, scoreEnd } from './rules.js';

function evaluateLie(stones, team, hasHammer) {
  const live = stones.filter((s) => !isOutOfPlay(s));
  const result = scoreEnd(live);
  let value = 0;
  if (result.team === team) value += 30 + result.points * 26;
  if (result.team === 1 - team) value -= 30 + result.points * 26;
  for (const stone of live) {
    const d = distanceToButton(stone);
    const closeness = Math.max(0, 1 - d / (HOUSE.outer + 90));
    if (isInHouse(stone)) value += (stone.team === team ? 1 : -1) * closeness * 14;
    if (isGuardStone(stone)) {
      // A centre guard is a wall; a corner guard is a door left open.
      const centre = Math.max(0, 1 - Math.abs(stone.y - HOUSE.y) / 150);
      value += (stone.team === team ? 1 : -1) * (4 + centre * 7);
    }
  }
  // With hammer, a blank is fine and a force is a win; without, steal or bust.
  if (result.blank) value += hasHammer ? 6 : -4;
  return value;
}

function candidateShots(stones, team) {
  const shots = [];
  const drawSpeed = (x) => speedToStopAt(x - HACK.x);
  // Draws to spots in and around the house, both turns.
  for (const [x, y] of [
    [HOUSE.x, HOUSE.y], [HOUSE.x - 46, HOUSE.y], [HOUSE.x - 88, HOUSE.y - 30],
    [HOUSE.x - 88, HOUSE.y + 30], [HOUSE.x + 40, HOUSE.y - 52], [HOUSE.x + 40, HOUSE.y + 52],
    [HOUSE.x - 130, HOUSE.y], [HOUSE.x - 24, HOUSE.y - 78], [HOUSE.x - 24, HOUSE.y + 78],
  ]) {
    for (const turn of [1, -1]) {
      shots.push({ call: 'Draw', aimX: x, aimY: y + turn * 34, speed: drawSpeed(x) * 1.01, turn });
    }
  }
  // Guards: centre and corner, long and short.
  for (const [x, y] of [[812, HOUSE.y], [856, HOUSE.y], [828, HOUSE.y - 96], [828, HOUSE.y + 96]]) {
    for (const turn of [1, -1]) {
      shots.push({ call: 'Guard', aimX: x, aimY: y + turn * 26, speed: drawSpeed(x), turn });
    }
  }
  // Takeouts, freezes and raises on every stone that matters.
  for (const target of stones) {
    if (isOutOfPlay(target)) continue;
    const mine = target.team === team;
    if (!mine && (isInHouse(target) || isGuardStone(target))) {
      for (const turn of [1, -1]) {
        shots.push({
          call: 'Takeout', aimX: target.x, aimY: target.y + turn * 12,
          speed: weightToSpeed(7.4), turn,
        });
        shots.push({
          call: 'Freeze', aimX: target.x - STONE_RADIUS * 2 - 4, aimY: target.y + turn * 18,
          speed: drawSpeed(target.x - 40), turn,
        });
      }
    }
    if (mine && isGuardStone(target)) {
      shots.push({
        call: 'Raise', aimX: target.x, aimY: target.y,
        speed: weightToSpeed(6.4), turn: target.y < HOUSE.y ? 1 : -1,
      });
    }
  }
  return shots;
}

// Choose a shot for `team`. Level sets how many candidates are simulated and
// how much human error is added after the choice — never before it.
export function chooseAiShot(stones, team, hammer, level, random) {
  const pool = candidateShots(stones, team);
  const stride = Math.max(1, Math.floor(pool.length / level.candidates));
  let best = null;
  for (let i = 0; i < pool.length; i += stride) {
    const shot = pool[i];
    const sim = cloneStones(stones);
    const shooter = makeStone(900 + i, team, HACK.x, HACK.y);
    sim.push(shooter);
    deliverStone(shooter, shot.aimX, shot.aimY, shot.speed, shot.turn);
    simulateToRest(sim);
    const value = evaluateLie(sim, team, hammer === team)
      + (isOutOfPlay(shooter) ? -9 : 0);
    if (!best || value > best.value) best = { ...shot, value };
  }
  const err = () => (random() * 2 - 1);
  return {
    call: best.call,
    aimX: best.aimX + err() * level.aimError,
    aimY: best.aimY + err() * level.aimError,
    weight: Math.max(1, Math.min(10,
      speedToWeight(best.speed) + err() * level.weightError)),
    turn: best.turn,
  };
}

// The suggestion shown to a human player for the shot they called.
export function suggestedShot(call, stones, team) {
  const opponents = stones.filter((s) => s.team !== team && isInHouse(s))
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const myGuards = stones.filter((s) => s.team === team && isGuardStone(s));
  if (call === 'Guard') return { aimX: 838, aimY: HOUSE.y + 24, weight: 3.4, turn: -1 };
  if (call === 'Takeout' && opponents[0]) {
    return { aimX: opponents[0].x, aimY: opponents[0].y + 10, weight: 7.5, turn: -1 };
  }
  if (call === 'Freeze' && opponents[0]) {
    return {
      aimX: opponents[0].x - STONE_RADIUS * 2 - 4, aimY: opponents[0].y + 16,
      weight: 4.9, turn: -1,
    };
  }
  if (call === 'Raise' && myGuards[0]) {
    return { aimX: myGuards[0].x, aimY: myGuards[0].y, weight: 6.4, turn: 1 };
  }
  return { aimX: HOUSE.x - 30, aimY: HOUSE.y + 42, weight: 4.8, turn: -1 };
}
