# Northlight Curling Club

[![make.fun competition](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![make.fun rank](https://make.fun/badge/best-curling-game-20261228-2125/coffteaaa03/northlight-curling-club/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![make.fun reward](https://make.fun/badge/best-curling-game-20261228-2125/coffteaaa03/northlight-curling-club/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

A complete curling match on a night rink at a northern harbour: eight stones
a side per end, hammer and last-stone advantage, the five-rock rule, guards,
freezes, raises and takeouts — against an AI skip that reads the house and
proves every candidate shot by simulation, or in two-player hotseat.

Entry for the make.fun bounty
[Make the best curling game](https://make.fun/bounty/best-curling-game-20261228-2125).

## Play

Serve `game/` with any static file server and open `index.html` in desktop
Chrome. No build step, no network requests, no assets to load: the ice, the
stones and the rink audio are all drawn and synthesised in code.

- **Aim** with the mouse — the dotted line curls with the turn you set.
- **Call the shot**: Draw, Guard, Takeout, Freeze or Raise (keys 1–5).
- **Set weight** on the named meter — Guard, Draw, Takeout, Peel zones
  (drag, or ← →) — and flip the turn with T.
- **Deliver** (Enter), then hold mouse or SPACE to **sweep**: sweeping
  carries the stone farther and holds its line, until brush stamina fades.
- 4, 6 or 8 ends (E), versus AI at three levels (D) or hotseat (V),
  pause (P), mute (M), restart (R), help (H).

Only the team holding shot rock scores, one point per stone in the house
closer than the opponents' best. Hammer passes to the team that did not
score; a blank end keeps it. Opponent guards cannot be removed until the
sixth stone of the end, stones short of the hog line are removed, and a
biter touching the outer ring counts.

## Structure

One clear job per file under `game/src/`:

- `config.js` — sheet geometry, teams, weight zones
- `rules.js` — end order, hammer, five-rock guards, scoring
- `physics.js` — friction, curl, sweeping, collisions, prediction
- `ai-skip.js` — the AI skip: candidate shots scored by simulation
- `render-sheet.js` — night rink, ice, house, stones, sweepers, brush trail
- `render-hud.js` — scoreboard, hammer dot, weight meter, shot calls
- `audio.js` — procedural granite rumble, clicks, brush hiss, chimes
- `shots.js` — deterministic screenshot scenes (`?shot=cover|aim|sweep|score`)
- `main.js` — match flow and input

`main.ts` hands the game in: it copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with `vendor/makefun-game.ts`.

## License

MIT — see `LICENSE`.
