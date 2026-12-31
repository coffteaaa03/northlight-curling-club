// Northlight Curling Club — sheet geometry and tuning, in canvas pixels.
// The sheet runs left to right: hack, hog line, free-guard zone, house.
export const VIEW = { width: 1280, height: 720 };
export const SHEET = { left: 46, right: 1234, top: 112, bottom: 638 };
export const CENTRE_Y = (SHEET.top + SHEET.bottom) / 2;
export const HACK = { x: 168, y: CENTRE_Y };
export const HOUSE = { x: 1012, y: CENTRE_Y, outer: 148, middle: 102, inner: 62, button: 25 };
export const HOG_LINE_X = 688;
export const BACK_LINE_X = 1192;
export const TEE_LINE_X = HOUSE.x;
export const STONE_RADIUS = 19;
export const STONES_PER_TEAM = 8;
export const FIVE_ROCK_LIMIT = 5;

export const TEAMS = [
  { id: 0, name: 'NORTHLIGHT', short: 'NOR', handle: '#c62f45', dark: '#7e1626', light: '#ff8296' },
  { id: 1, name: 'HARBOUR', short: 'HAR', handle: '#f0a51e', dark: '#9a6105', light: '#ffd166' },
];

// Weight is shown to the player on the familiar 1..10 scale; speed is px/s.
export const WEIGHT_ZONES = [
  { name: 'GUARD', from: 1.0, to: 3.4, colour: '#5aa7c7' },
  { name: 'DRAW', from: 3.4, to: 5.6, colour: '#57b98a' },
  { name: 'TAKEOUT', from: 5.6, to: 8.2, colour: '#e8b13c' },
  { name: 'PEEL', from: 8.2, to: 10.0, colour: '#d95f4b' },
];
export function weightToSpeed(weight) {
  return 165 + weight * 32;
}
export function speedToWeight(speed) {
  return (speed - 165) / 32;
}
// Speed whose stone, unswept and uncurled, stops after travelling distance.
export const ICE_FRICTION = 58;
export function speedToStopAt(distance) {
  return Math.sqrt(Math.max(0, 2 * ICE_FRICTION * distance));
}

export const SHOT_CALLS = ['Draw', 'Guard', 'Takeout', 'Freeze', 'Raise'];
export const AI_LEVELS = [
  { name: 'Club', aimError: 26, weightError: 0.85, candidates: 26 },
  { name: 'League', aimError: 13, weightError: 0.42, candidates: 54 },
  { name: 'Skip', aimError: 5, weightError: 0.16, candidates: 96 },
];
