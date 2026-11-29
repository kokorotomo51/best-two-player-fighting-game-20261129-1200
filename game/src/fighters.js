// Fighter state: what a fighter is, and how one frame of input moves it.
// One job: the state machine (idle, walk, jump, attack, block, hitstun,
// down, KO, win) and the physics. Damage and hitboxes live in combat.js.

import { GRAVITY, GROUND_Y, MAX_HP, MAX_METER, STAGE_LEFT, STAGE_RIGHT, moveDef } from './config.js';

export function createFighter(def, side, startX) {
  return {
    def,
    side,
    x: startX,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: side === 0 ? 1 : -1,
    hp: MAX_HP,
    maxHp: MAX_HP,
    meter: 0,
    state: 'idle',
    move: null,
    attackHasHit: false,
    stateTimer: 0,
    animTime: Math.random() * 40,
    dashTimer: 0,
    boltCooldown: 0,
    hitFlash: 0,
    blockSpark: 0,
    wins: 0,
    walkPhase: 0,
    landedThisJump: false,
  };
}

export function fighterIsBusy(fighter) {
  return fighter.state === 'attack' || fighter.state === 'hitstun'
    || fighter.state === 'down' || fighter.state === 'ko' || fighter.state === 'win';
}

export function startMove(fighter, moveId) {
  const def = moveDef(fighter.def, moveId);
  if (moveId === 'super' && fighter.meter < MAX_METER) return false;
  if (moveId === 'bolt' && fighter.boltCooldown > 0) return false;
  if (moveId === 'super') fighter.meter = 0;
  if (moveId === 'bolt') fighter.boltCooldown = def.cooldown || 46;
  fighter.state = 'attack';
  fighter.move = { id: moveId, def, t: 0 };
  fighter.attackHasHit = false;
  fighter.vx = 0;
  return true;
}

export function cancelIntoHitstun(fighter, frames, knockback, direction) {
  fighter.state = 'hitstun';
  fighter.stateTimer = frames;
  fighter.move = null;
  fighter.vx = knockback * direction;
  if (fighter.y < GROUND_Y) fighter.vy = Math.min(fighter.vy, -2);
}

export function knockDown(fighter, knockback, direction) {
  fighter.state = 'down';
  fighter.stateTimer = 42;
  fighter.move = null;
  fighter.vx = knockback * direction;
  fighter.vy = -5;
}

export function setKnockedOut(fighter) {
  fighter.hp = 0;
  fighter.state = 'ko';
  fighter.stateTimer = 0;
  fighter.move = null;
  fighter.vx = -fighter.facing * 3;
  fighter.vy = -6;
}

export function setWinnerPose(fighter) {
  fighter.state = 'win';
  fighter.stateTimer = 0;
  fighter.move = null;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.y = GROUND_Y;
}

// Advance one fighter one frame: timers, gravity, walking, jumping,
// dashing and the attack timeline. Blocking is a held state, read fresh
// every frame from input, so a block reads the instant the key goes down.
export function updateFighter(fighter, foe, input, canAct) {
  fighter.animTime += 1;
  if (fighter.hitFlash > 0) fighter.hitFlash -= 1;
  if (fighter.blockSpark > 0) fighter.blockSpark -= 1;
  if (fighter.boltCooldown > 0) fighter.boltCooldown -= 1;

  if (fighter.state === 'ko' || fighter.state === 'win') {
    applyPhysics(fighter);
    return;
  }

  if (fighter.state === 'hitstun' || fighter.state === 'down') {
    fighter.stateTimer -= 1;
    if (fighter.stateTimer <= 0) {
      fighter.state = 'idle';
      fighter.vx = 0;
    }
    applyPhysics(fighter);
    return;
  }

  if (fighter.state === 'attack') {
    const move = fighter.move;
    move.t += 1;
    const total = move.def.startup + move.def.active + move.def.recovery;
    // A little forward drift on heavy moves sells the weight behind them.
    if (move.def.kind === 'punch' && move.t > move.def.startup && move.t <= move.def.startup + move.def.active) {
      fighter.x += fighter.facing * (move.id === 'heavy' ? 0.8 : 0.3);
    }
    if (move.t >= total) {
      fighter.state = 'idle';
      fighter.move = null;
    }
    applyPhysics(fighter);
    clampToStage(fighter);
    return;
  }

  // Free to act.
  fighter.facing = foe.x >= fighter.x ? 1 : -1;
  if (!canAct) {
    fighter.vx = 0;
    applyPhysics(fighter);
    return;
  }

  const blocking = input.block && fighter.y >= GROUND_Y;
  fighter.state = blocking ? 'block' : fighter.state;

  if (input.pressed.dash && fighter.dashTimer <= 0 && fighter.y >= GROUND_Y) {
    fighter.dashTimer = 12;
  }
  if (fighter.dashTimer > 0) {
    fighter.dashTimer -= 1;
    const dir = input.left ? -1 : input.right ? 1 : fighter.facing;
    fighter.vx = dir * 9.5;
    fighter.state = 'walk';
    applyPhysics(fighter);
    clampToStage(fighter);
    return;
  }

  if (blocking) {
    fighter.vx = 0;
    applyPhysics(fighter);
    return;
  }

  // Attacks, in priority order: the first pressed button wins the frame,
  // so a simultaneous press never fires two moves.
  if (input.pressed.super) startMove(fighter, 'super');
  else if (input.pressed.bolt) startMove(fighter, 'bolt');
  else if (input.pressed.heavy) startMove(fighter, 'heavy');
  else if (input.pressed.sweep) startMove(fighter, 'sweep');
  else if (input.pressed.jab) startMove(fighter, 'jab');

  if (fighter.state === 'attack') {
    applyPhysics(fighter);
    return;
  }

  if (input.pressed.jump && fighter.y >= GROUND_Y) {
    fighter.vy = -fighter.def.jump;
    fighter.state = 'jump';
    fighter.y -= 1;
  }

  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  fighter.vx = dir * fighter.def.walk;
  if (dir !== 0 && fighter.y >= GROUND_Y) {
    fighter.state = 'walk';
    fighter.walkPhase += 0.22;
  } else if (fighter.y >= GROUND_Y) {
    fighter.state = 'idle';
  }
  if (fighter.y < GROUND_Y) fighter.state = 'jump';

  applyPhysics(fighter);
  clampToStage(fighter);
}

function applyPhysics(fighter) {
  fighter.vy += GRAVITY;
  fighter.x += fighter.vx;
  fighter.y += fighter.vy;
  if (fighter.y >= GROUND_Y) {
    if (fighter.vy > 6) fighter.landedThisJump = true;
    fighter.y = GROUND_Y;
    fighter.vy = 0;
    if (fighter.state === 'jump') fighter.state = 'idle';
  }
  // Ground friction so knockback slides out instead of gliding forever.
  if (fighter.y >= GROUND_Y && fighter.state !== 'walk') fighter.vx *= 0.82;
  if (Math.abs(fighter.vx) < 0.05) fighter.vx = 0;
}

function clampToStage(fighter) {
  if (fighter.x < STAGE_LEFT) fighter.x = STAGE_LEFT;
  if (fighter.x > STAGE_RIGHT) fighter.x = STAGE_RIGHT;
}

// Keep the two bodies from passing through each other: push them apart
// on the ground plane, unless one of them is knocked down.
export function separateFighters(a, b) {
  if (a.state === 'down' || a.state === 'ko' || b.state === 'down' || b.state === 'ko') return;
  const minGap = 46;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap && Math.abs(a.y - b.y) < 120) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x -= push * dir;
    b.x += push * dir;
    clampToStage(a);
    clampToStage(b);
  }
}
