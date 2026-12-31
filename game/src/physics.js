// Stone physics: sliding friction, curl from the turn, sweeping, collisions.
// One integrator serves the live game, the aim prediction and the AI skip,
// so the weight a player sets is the weight the stone actually plays.
import { ICE_FRICTION, STONE_RADIUS } from './config.js';

export function makeStone(id, team, x, y) {
  return {
    id, team, x, y, vx: 0, vy: 0, spin: 0, angle: 0,
    moving: false, delivered: false, touched: false, trail: [],
  };
}
export function cloneStones(stones) {
  return stones.map((s) => ({ ...s, trail: [] }));
}
export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}
export function anyStoneMoving(stones) {
  return stones.some((s) => stoneSpeed(s) > 2.5);
}

// Advance every stone by dt seconds. `sweeping` acts on the delivered stone:
// polished ice ahead of it means less friction and a straighter line.
export function stepStones(stones, dt, sweepingId = -1) {
  const events = [];
  for (const stone of stones) {
    const speed = stoneSpeed(stone);
    if (speed <= 0) continue;
    const swept = stone.id === sweepingId;
    const friction = ICE_FRICTION * (swept ? 0.52 : 1);
    // Curl grows as the stone slows: the late bend is the readable one.
    const curl = stone.spin * (swept ? 0.32 : 1) * (900 / (speed + 130));
    const ux = stone.vx / speed;
    const uy = stone.vy / speed;
    stone.vx += (-ux * friction - uy * curl) * dt;
    stone.vy += (-uy * friction + ux * curl) * dt;
    const newSpeed = stoneSpeed(stone);
    if (newSpeed < friction * dt + 1.2) {
      stone.vx = 0;
      stone.vy = 0;
    } else {
      stone.x += stone.vx * dt;
      stone.y += stone.vy * dt;
    }
    stone.angle += stone.spin * dt * 0.55;
    stone.moving = stoneSpeed(stone) > 2.5;
  }
  collideStones(stones, events);
  return events;
}

// Equal-mass granite on granite: near-elastic, with a whisper of energy loss.
export function collideStones(stones, events) {
  const minDist = STONE_RADIUS * 2;
  for (let i = 0; i < stones.length; i += 1) {
    for (let j = i + 1; j < stones.length; j += 1) {
      const a = stones[i];
      const b = stones[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist === 0 || dist >= minDist) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = (minDist - dist) / 2;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;
      const along = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (along < 0) {
        const impulse = -(1 + 0.94) * along / 2;
        a.vx -= impulse * nx;
        a.vy -= impulse * ny;
        b.vx += impulse * nx;
        b.vy += impulse * ny;
        // A struck stone picks up a little of the shooter's turn.
        b.spin += a.spin * 0.35;
        a.touched = true;
        b.touched = true;
        events.push({ type: 'click', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, force: -along });
      }
    }
  }
}

// Launch a stone from the hack toward an aim point at a chosen speed and turn.
// Turn +1 curls right (clockwise from above), -1 curls left.
export function deliverStone(stone, aimX, aimY, speed, turn) {
  const dx = aimX - stone.x;
  const dy = aimY - stone.y;
  const len = Math.hypot(dx, dy) || 1;
  stone.vx = (dx / len) * speed;
  stone.vy = (dy / len) * speed;
  stone.spin = turn * 7.5;
  stone.delivered = true;
  stone.touched = false;
  stone.moving = true;
}

// Run a cloned position to rest; used by prediction and by the AI skip.
export function simulateToRest(stones, maxSeconds = 26) {
  const dt = 1 / 120;
  let t = 0;
  while (anyStoneMoving(stones) && t < maxSeconds) {
    stepStones(stones, dt);
    t += dt;
  }
  for (const stone of stones) { stone.vx = 0; stone.vy = 0; stone.moving = false; }
  return stones;
}

// The dotted line the player aims with: the real integrator, sampled, stopping
// at first contact so a takeout line ends on the stone it would hit.
export function predictPath(stones, shooterId, aimX, aimY, speed, turn) {
  const sim = cloneStones(stones);
  const shooter = sim.find((s) => s.id === shooterId);
  deliverStone(shooter, aimX, aimY, speed, turn);
  const points = [{ x: shooter.x, y: shooter.y }];
  const dt = 1 / 120;
  let contact = null;
  for (let step = 0; step < 120 * 24 && stoneSpeed(shooter) > 3; step += 1) {
    const before = sim.filter((s) => s.id !== shooterId)
      .map((s) => ({ id: s.id, x: s.x, y: s.y }));
    stepStones(sim, dt);
    if (step % 9 === 0) points.push({ x: shooter.x, y: shooter.y });
    for (const other of before) {
      const now = sim.find((s) => s.id === other.id);
      if (Math.hypot(now.x - other.x, now.y - other.y) > 0.6) {
        contact = { x: shooter.x, y: shooter.y, hitId: other.id };
        break;
      }
    }
    if (contact) break;
  }
  points.push({ x: shooter.x, y: shooter.y });
  return { points, contact, rest: { x: shooter.x, y: shooter.y } };
}

// Where a running stone is headed if nobody sweeps: the same integrator from
// its current velocity, so the dashed line bends exactly as the stone will.
export function predictRunningLine(stones, shooterId) {
  const sim = cloneStones(stones);
  const shooter = sim.find((s) => s.id === shooterId);
  if (!shooter || stoneSpeed(shooter) < 8) return null;
  const points = [{ x: shooter.x, y: shooter.y }];
  const dt = 1 / 120;
  let contact = null;
  for (let step = 0; step < 120 * 16 && stoneSpeed(shooter) > 3; step += 1) {
    const before = sim.filter((s) => s.id !== shooterId)
      .map((s) => ({ id: s.id, x: s.x, y: s.y }));
    stepStones(sim, dt);
    if (step % 9 === 0) points.push({ x: shooter.x, y: shooter.y });
    for (const other of before) {
      const now = sim.find((s) => s.id === other.id);
      if (Math.hypot(now.x - other.x, now.y - other.y) > 0.6) {
        contact = { x: shooter.x, y: shooter.y, hitId: other.id };
        break;
      }
    }
    if (contact) break;
  }
  points.push({ x: shooter.x, y: shooter.y });
  return { points, contact, rest: { x: shooter.x, y: shooter.y } };
}
