// Deterministic screenshot staging: each named shot puts the real
// match state into a real mid-fight pose (real fighters, real health,
// real sparks) and freezes it, so a screenshot is a true render of the
// game's own code. ?shot=cover|clash|ko|super in the page URL.
// The live game never reads this file's poses; it only plays.

import { GROUND_Y, MAX_HP, moveDef } from './config.js';

function poseAttack(fighter, moveId, t) {
  fighter.state = 'attack';
  fighter.move = { id: moveId, def: moveDef(fighter.def, moveId), t };
  fighter.attackHasHit = true;
}

function addSparks(match, x, y, kind, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    match.sparks.push({
      x, y, vx: Math.cos(angle) * 4, vy: Math.sin(angle) * 4,
      life: 12, maxLife: 16, kind,
    });
  }
  match.sparks.push({ x, y, vx: 0, vy: 0, life: 9, maxLife: 10, kind: 'ring' });
}

export function stageShot(name, match) {
  const [ryn, tove] = match.fighters;
  match.phase = 'fight';
  match.phaseTimer = 0;
  match.banner = '';
  match.hitStop = 0;
  match.shake = 0;
  match.projectiles = [];
  match.sparks = [];
  match.floaters = [];

  if (name === 'cover') {
    match.round = 1;
    match.timerFrames = 60 * 60;
    ryn.hp = MAX_HP; tove.hp = MAX_HP;
    ryn.meter = 34; tove.meter = 28;
    ryn.x = 520; tove.x = 780;
    ryn.y = GROUND_Y; tove.y = GROUND_Y;
    poseAttack(ryn, 'heavy', 15);
    tove.state = 'block';
    tove.move = null;
    addSparks(match, 660, GROUND_Y - 118, 'hit', 10);
    return 'cover';
  }

  if (name === 'clash') {
    match.round = 2;
    match.timerFrames = 37 * 60;
    ryn.hp = 68; tove.hp = 74;
    ryn.meter = 61; tove.meter = 88;
    ryn.x = 500; tove.x = 700;
    ryn.y = GROUND_Y; tove.y = GROUND_Y;
    poseAttack(ryn, 'jab', 7);
    tove.state = 'hitstun';
    tove.stateTimer = 8;
    tove.hitFlash = 5;
    match.projectiles.push({
      owner: 1, x: 610, y: GROUND_Y - 112, vx: -8.5, life: 90, def: tove.def,
    });
    addSparks(match, 640, GROUND_Y - 116, 'heavy', 14);
    match.floaters.push({ x: 660, y: GROUND_Y - 180, text: '11', kind: 'hit', life: 40 });
    return 'clash';
  }

  if (name === 'ko') {
    match.round = 2;
    match.timerFrames = 12 * 60;
    ryn.hp = 41; tove.hp = 0;
    ryn.meter = 12; tove.meter = 57;
    ryn.wins = 1; tove.wins = 0;
    ryn.x = 560; tove.x = 760;
    ryn.y = GROUND_Y; tove.y = GROUND_Y;
    ryn.state = 'win';
    ryn.move = null;
    tove.state = 'ko';
    tove.move = null;
    tove.vx = 0; tove.vy = 0;
    match.phase = 'roundEnd';
    match.phaseTimer = 80;
    match.roundWinner = 0;
    match.banner = 'K.O. — RYN ASHFALL TAKES THE ROUND';
    addSparks(match, 700, GROUND_Y - 60, 'heavy', 12);
    return 'ko';
  }

  if (name === 'super') {
    match.round = 3;
    match.timerFrames = 23 * 60;
    ryn.hp = 52; tove.hp = 22;
    ryn.meter = 0; tove.meter = 44;
    ryn.wins = 1; tove.wins = 1;
    ryn.x = 470; tove.x = 660;
    ryn.y = GROUND_Y; tove.y = GROUND_Y;
    poseAttack(ryn, 'super', 22);
    tove.state = 'hitstun';
    tove.stateTimer = 16;
    tove.hitFlash = 6;
    match.shake = 6;
    addSparks(match, 600, GROUND_Y - 118, 'super', 24);
    match.floaters.push({ x: 620, y: GROUND_Y - 190, text: '24', kind: 'super', life: 40 });
    return 'super';
  }

  return 'cover';
}
