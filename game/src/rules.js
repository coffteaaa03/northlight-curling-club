// Curling rules: end order, hammer, five-rock guards, hog line and scoring.
// Pure functions over plain stone objects, so the rules test without a canvas.
import {
  BACK_LINE_X, FIVE_ROCK_LIMIT, HOG_LINE_X, HOUSE, SHEET, STONE_RADIUS, STONES_PER_TEAM,
} from './config.js';

export function distanceToButton(stone) {
  return Math.hypot(stone.x - HOUSE.x, stone.y - HOUSE.y);
}
export function isInHouse(stone) {
  // A biter touching the outer ring counts, as in the real game.
  return distanceToButton(stone) <= HOUSE.outer + STONE_RADIUS;
}
export function isGuardStone(stone) {
  // In the free-guard zone: past the hog line, short of the house, in play.
  return stone.x > HOG_LINE_X && !isInHouse(stone) && stone.x < HOUSE.x;
}
export function isOutOfPlay(stone) {
  return stone.y < SHEET.top + STONE_RADIUS * 0.4
    || stone.y > SHEET.bottom - STONE_RADIUS * 0.4
    || stone.x - STONE_RADIUS > BACK_LINE_X;
}
export function failedHogLine(stone, touchedAnother) {
  // A delivered stone that stops short of the hog line without contact is removed.
  return !touchedAnother && stone.x + STONE_RADIUS < HOG_LINE_X;
}

// Who throws stone number `thrown` (0-based) of an end: the hammer team last.
export function teamToThrow(hammer, thrown) {
  const first = 1 - hammer;
  return thrown % 2 === 0 ? first : hammer;
}
export function stonesLeftInEnd(hammer, thrown) {
  const left = [STONES_PER_TEAM, STONES_PER_TEAM];
  for (let i = 0; i < thrown; i += 1) left[teamToThrow(hammer, i)] -= 1;
  return left;
}

// Score an end: only the team holding shot rock scores, one per stone in the
// house that lies closer than the opponents' best. Returns the counting ids.
export function scoreEnd(stones) {
  const inHouse = stones.filter(isInHouse)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (inHouse.length === 0) return { team: -1, points: 0, counting: [], blank: true };
  const team = inHouse[0].team;
  const counting = [];
  for (const stone of inHouse) {
    if (stone.team !== team) break;
    counting.push(stone.id);
  }
  return { team, points: counting.length, counting, blank: false };
}

// Hammer passes to the team that did not score; a blank end keeps it.
export function nextHammer(hammer, result) {
  if (result.blank) return hammer;
  return 1 - result.team;
}
export function describeEndResult(result, hammerBefore, teamNames) {
  if (result.blank) return 'BLANK END — hammer stays';
  const stole = result.team !== hammerBefore;
  const word = result.points === 1 ? '1' : String(result.points);
  return stole
    ? `STEAL OF ${word} for ${teamNames[result.team]}`
    : `${teamNames[result.team]} scores ${word}`;
}

// Five-rock rule: until the sixth stone of the end, an opponent guard in the
// free-guard zone may not be removed. `before` is the pre-shot snapshot.
export function fiveRockViolation(before, after, throwingTeam, thrownBefore) {
  if (thrownBefore >= FIVE_ROCK_LIMIT) return null;
  const afterById = new Map(after.map((s) => [s.id, s]));
  for (const stone of before) {
    if (stone.team === throwingTeam || !isGuardStone(stone)) continue;
    const now = afterById.get(stone.id);
    if (!now || isOutOfPlay(now)) return stone.id;
  }
  return null;
}
export function fiveRockActive(thrown) {
  return thrown < FIVE_ROCK_LIMIT;
}
