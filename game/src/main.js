// Boot and the one loop: title screen, the fight, pause and rematch.
// One job: own the screens, the fixed-timestep loop, and the wiring
// between input, combat, rendering and sound. ?shot=cover|clash|ko|super
// stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot, as the kit's starter does.

import { CANVAS_HEIGHT, CANVAS_WIDTH, FIGHTER_DEFS } from './config.js';
import { buildMatch, stepMatch } from './combat.js';
import { createInput, cpuInputFor } from './input.js';
import { drawGame } from './render.js';
import {
  playBlock, playBolt, playHit, playKo, playSelect, playSwing, startMusic,
  toggleMute, unlockAudio,
} from './audio.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
const ctx = canvas.getContext('2d');

let match = buildMatch(FIGHTER_DEFS);
let screen = 'title';
let canvasClicked = false;
let time = 0;
let prevPhase = match.phase;
let prevHp = [match.fighters[0].hp, match.fighters[1].hp];

canvas.addEventListener('pointerdown', () => { canvasClicked = true; });

function startFight() {
  unlockAudio();
  startMusic();
  playSelect();
  match = buildMatch(FIGHTER_DEFS);
  prevPhase = match.phase;
  prevHp = [match.fighters[0].hp, match.fighters[1].hp];
  screen = 'fight';
}

function rematch() {
  playSelect();
  match = buildMatch(FIGHTER_DEFS);
  prevPhase = match.phase;
  prevHp = [match.fighters[0].hp, match.fighters[1].hp];
  screen = 'fight';
}

// Exposed for live play-testing only: the match state, read-only in
// practice, so a test can prove keys move fighters and end rounds.
window.__game = {
  get match() { return match; },
  get screen() { return screen; },
  startFight,
  rematch,
};

function runShot(name) {
  const staged = stageShot(name, match);
  void staged;
  let painted = 0;
  function paint() {
    drawGame(ctx, match, 'fight', 120);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    time += 1;

    const { players, global } = input.poll(match.fighters);

    if (global.mute) toggleMute();
    if (global.pause && screen === 'fight') screen = 'paused';
    else if (global.pause && screen === 'paused') screen = 'fight';

    if (screen === 'title') {
      if (global.confirm || canvasClicked) startFight();
      canvasClicked = false;
    } else if (screen === 'matchEnd') {
      if (global.rematch || global.confirm || canvasClicked) rematch();
      canvasClicked = false;
    } else if (screen === 'paused') {
      canvasClicked = false;
    }

    if (screen === 'fight') {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const liveInputs = [players[0], players[1]];
        if (input.cpuForPlayer2) {
          liveInputs[1] = cpuInputFor(match.fighters[1], match.fighters[0], match.frame);
        }
        stepMatch(match, liveInputs, {
          swing: playSwing,
          bolt: playBolt,
        });
        // Sounds from what the step did: a health drop is a hit or a
        // block, a fresh round end with a winner is a KO.
        for (let i = 0; i < 2; i += 1) {
          if (match.fighters[i].hp < prevHp[i]) {
            if (match.lastHitKind === 'block') playBlock();
            else playHit(match.lastHitKind);
          }
          prevHp[i] = match.fighters[i].hp;
        }
        if (prevPhase !== 'roundEnd' && match.phase === 'roundEnd' && match.roundWinner !== 2) {
          playKo();
        }
        prevPhase = match.phase;
        if (match.phase === 'matchEnd') screen = 'matchEnd';
      }
    }

    drawGame(ctx, match, screen, time);
  }

  requestAnimationFrame(frame);
}

if (shotName) runShot(shotName);
else runGame();
