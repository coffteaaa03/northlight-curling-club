// Deterministic screenshot scenes, reached with ?shot=cover|aim|sweep|score.
// Each is a real game state rendered by the real renderer — seeded positions,
// a running stone with its brush trail, and the scoreboard mid-match.
import { CENTRE_Y, HOUSE } from './config.js';
import { makeStone } from './physics.js';

function placed(id, team, x, y, angle = 0.4) {
  const stone = makeStone(id, team, x, y);
  stone.delivered = true;
  stone.angle = angle;
  return stone;
}
function trailBehind(stone, length, bend) {
  const points = [];
  for (let i = 0; i <= 22; i += 1) {
    const t = i / 22;
    points.push({
      x: stone.x - length * (1 - t),
      y: stone.y + bend * (1 - t) * (1 - t),
    });
  }
  return points;
}
// A crowded house both teams have fought over: shot rock amber on the button,
// crimson counting two behind it, guards standing in front.
function crowdedHouse() {
  return [
    placed(1, 1, HOUSE.x + 6, HOUSE.y - 4, 0.9),
    placed(2, 0, HOUSE.x - 34, HOUSE.y + 26, 2.1),
    placed(3, 0, HOUSE.x + 42, HOUSE.y + 44, 1.2),
    placed(4, 1, HOUSE.x - 66, HOUSE.y - 52, 0.2),
    placed(5, 0, HOUSE.x - 96, HOUSE.y + 8, 2.8),
    placed(6, 1, HOUSE.x + 88, HOUSE.y - 34, 1.7),
    placed(7, 0, 846, CENTRE_Y - 18, 0.6),
    placed(8, 1, 812, CENTRE_Y + 74, 2.4),
    placed(9, 1, HOUSE.x - 18, HOUSE.y - 92, 1.0),
    placed(10, 0, HOUSE.x + 118, HOUSE.y + 66, 0.1),
  ];
}
const baseScores = [[0, 2], [1, 0], [0, 1], [2, 0], [1, 0]];

export function coverScene() {
  const stones = crowdedHouse();
  const shooter = placed(11, 0, 792, CENTRE_Y - 72, 0.8);
  shooter.vx = 392;
  shooter.vy = 82;
  shooter.spin = -7.5;
  shooter.moving = true;
  shooter.trail = trailBehind(shooter, 540, 118);
  stones.push(shooter);
  return {
    stones, shooterId: 11, phase: 'sliding', end: 6, totalEnds: 8,
    scores: baseScores, totals: [4, 3], hammer: 1, thrown: 11, turnTeam: 0,
    call: 'Takeout', weight: 7.5, turn: -1, stamina: 0.72, sweeping: true,
    bannerTitle: 'TAKEOUT', bannerSub: 'weight 7.5 · out-turn · sweep it home',
    modeLabel: 'vs AI Skip · League', fiveRock: false, frozen: true,
  };
}
export function aimScene() {
  const stones = [
    placed(1, 1, HOUSE.x - 10, HOUSE.y + 12, 1.1),
    placed(2, 0, 852, CENTRE_Y - 64, 0.3),
    placed(3, 1, HOUSE.x - 72, HOUSE.y - 44, 2.2),
  ];
  return {
    stones, shooterId: -1, phase: 'aim', end: 2, totalEnds: 8,
    scores: [[0, 2]], totals: [0, 2], hammer: 0, thrown: 3, turnTeam: 0,
    call: 'Draw', weight: 4.8, turn: -1, stamina: 1, sweeping: false,
    aimX: HOUSE.x - 36, aimY: HOUSE.y + 96,
    bannerTitle: 'DRAW BEHIND', bannerSub: 'weight 4.8 · out-turn · use the guard',
    modeLabel: 'vs AI Skip · League', fiveRock: true, frozen: true,
  };
}
export function sweepScene() {
  const stones = crowdedHouse().slice(0, 8);
  const shooter = placed(11, 0, 862, CENTRE_Y + 112, 1.9);
  shooter.vx = 252;
  shooter.vy = -44;
  shooter.spin = -7.5;
  shooter.moving = true;
  shooter.trail = trailBehind(shooter, 520, 130);
  stones.push(shooter);
  return {
    stones, shooterId: 11, phase: 'sliding', end: 7, totalEnds: 8,
    scores: [...baseScores, [0, 1]], totals: [4, 4], hammer: 0, thrown: 13,
    turnTeam: 0, call: 'Draw', weight: 5.2, turn: -1, stamina: 0.46,
    sweeping: true, bannerTitle: 'SWEEP! SWEEP!', bannerSub: 'draw weight · past the guard',
    modeLabel: 'vs AI Skip · League', fiveRock: false, frozen: true,
  };
}
export function scoreScene() {
  const stones = [
    placed(1, 0, HOUSE.x - 16, HOUSE.y + 8, 0.7),
    placed(2, 0, HOUSE.x + 38, HOUSE.y - 30, 2.0),
    placed(3, 1, HOUSE.x - 58, HOUSE.y - 58, 1.3),
    placed(4, 1, HOUSE.x + 92, HOUSE.y + 52, 0.4),
    placed(5, 0, 850, CENTRE_Y - 22, 2.6),
    placed(6, 1, HOUSE.x - 110, HOUSE.y + 30, 1.8),
    placed(7, 0, HOUSE.x + 14, HOUSE.y + 96, 0.9),
    placed(8, 1, 806, CENTRE_Y + 66, 2.9),
  ];
  return {
    stones, shooterId: -1, phase: 'endScore', end: 6, totalEnds: 8,
    scores: [...baseScores, [2, 0]], totals: [6, 3], hammer: 1, thrown: 16,
    turnTeam: 0, call: 'Draw', weight: 5.0, turn: -1, stamina: 1,
    sweeping: false, counting: [1, 2],
    bannerTitle: 'STEAL OF 2', bannerSub: 'counts two · hammer to Harbour',
    modeLabel: 'vs AI Skip · League', fiveRock: false, frozen: true,
    centreTitle: 'STEAL OF 2', centreSub: 'End 6 · Northlight 6 — 3 Harbour · hammer changes hands',
  };
}
export function sceneForShot(name) {
  if (name === 'cover') return coverScene();
  if (name === 'aim') return aimScene();
  if (name === 'sweep') return sweepScene();
  if (name === 'score') return scoreScene();
  return null;
}
