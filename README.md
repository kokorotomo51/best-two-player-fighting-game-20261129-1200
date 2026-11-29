[![Ember Clash](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/kokorotomo51/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/kokorotomo51/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

# Ember Clash

A complete, original two-player fighting game that runs offline in a desktop browser from its own files. Two fighters meet on a sunset pier: Ryn Ashfall, a fast ember brawler, against Tove Brine, a heavy tide guardian. Best of three rounds, timed rounds, and a match winner at the end.

Play it: serve `game/` with any static server and open `game/index.html` in desktop Chrome. No network requests, no build step.

[Bounty page](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

## The fighters

- **Ryn Ashfall, Ember Brawler** — tall and lean, flame crest, quick jab and a fast dash. Wins by pressure and speed.
- **Tove Brine, Tide Guardian** — broad and heavy, fin crest, harder hits and a longer sweep. Wins by reading the opponent and punishing whiffs.

Both are drawn in code with distinct silhouettes and colours, on a stage that stays muted behind them.

## Moves

Every fighter has the same five moves with their own reach, startup and recovery, plus a block and a dash:

- **Jab** — fast, short reach, safe. The poke that starts pressure.
- **Heavy** — slower, longer reach, big knockback and hit-stop.
- **Sweep** — the longest reach, knocks a grounded opponent down, but the longest recovery, so a whiffed sweep is punishable. Jumping beats it.
- **Bolt** — a projectile that crosses the stage. It can be jumped or blocked, and has a cooldown.
- **Super** — unlocked at a full Spirit meter. Slow to start, huge reach and damage, with a long recovery.

Blocking (hold away from your opponent, or the block key) cuts a hit down to chip damage and builds meter. Spirit meter builds when you land hits, take hits and block. Hits freeze the action for a few frames, sparks fly, the screen shakes on heavy hits, and damage numbers float up.

## Controls

Keyboard and mouse both work, for both players.

Player 1 (left side):

- Move: `A` / `D` — Jump: `W` — Block: hold `S`
- Jab: `F` — Heavy: `G` — Sweep: `H` — Bolt: `T` — Super: `E` — Dash: `Q` or Left Shift

Player 2 (right side):

- Move: Left / Right arrows — Jump: Up arrow — Block: hold Down arrow
- Jab: Numpad `1` or `,` — Heavy: Numpad `2` or `.` — Sweep: Numpad `3` or `/`
- Bolt: Numpad `0` — Super: `Enter` — Dash: Right Shift

Mouse: click the on-screen buttons at the bottom for either player, or click a fighter to jab with that side. Click the title screen to start.

Other keys: `C` toggles a CPU opponent for player 2, `P` pauses, `M` mutes the sound, `R` rematches after a match ends.

## Rounds

Rounds last sixty seconds. A round ends on a knockout or when the timer runs out, in which case the fighter with more health takes it. First to two rounds wins the match. A double knockout draws the round and it is replayed.

## Sound

All sound is generated in code with WebAudio: hit thuds, block clangs, bolt whooshes, the knockout boom and a quiet sequenced loop under the fight. No audio files are loaded.

## Structure

The source is split into files with one clear job each, under `game/src/`:

- `config.js` — tuning, fighter definitions, move table, mouse-button layout
- `input.js` — keyboard and mouse input, plus the CPU opponent brain
- `fighters.js` — the fighter state machine and physics
- `combat.js` — hitboxes, damage, blocking, meter, rounds and the timer
- `stage.js` — the sunset pier background
- `render.js` — fighters, sparks, projectiles, HUD and banners
- `audio.js` — WebAudio sound effects and music
- `shots.js` — deterministic screenshot staging from real match state
- `main.js` — screens, the game loop and wiring

`main.ts` at the repository root copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts`.

## Screenshots

The screenshots in `screenshots/` are real renders of this game's own code in a browser: the cover shows the two fighters mid-exchange with health bars, the clash shows a projectile and a hit, the knockout frame shows a round ending with a winner, and the super frame shows a full-meter super landing.

## License

MIT — see `LICENSE`.
