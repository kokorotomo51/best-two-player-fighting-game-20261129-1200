// Combat resolution and match flow: hitboxes, blocking, damage, meter,
// hit-stop, projectiles, sparks, the round timer and round/match ends.
// One job: decide what happens when attacks meet bodies. It never draws.

import {
  CHIP_DAMAGE, GROUND_Y, MAX_HP, MAX_METER, ROUND_SECONDS, ROUNDS_TO_WIN,
} from './config.js';
import {
  cancelIntoHitstun, createFighter, knockDown, separateFighters, setKnockedOut,
  setWinnerPose, startMove, updateFighter,
} from './fighters.js';

export function createMatch() {
  return {
    frame: 0,
    round: 1,
    phase: 'intro',
    phaseTimer: 70,
    timerFrames: ROUND_SECONDS * 60,
    hitStop: 0,
    shake: 0,
    fighters: [createFighter(null, 0, 430), createFighter(null, 1, 850)],
    projectiles: [],
    sparks: [],
    floaters: [],
    dust: [],
    banner: 'ROUND 1',
    winner: -1,
    roundWinner: -1,
    lastHitKind: '',
  };
}

// Fighters are created with their definitions once the match is built,
// so the defs travel in one place and createMatch stays definition-free.
export function buildMatch(defs) {
  const match = createMatch();
  match.fighters = [createFighter(defs[0], 0, 430), createFighter(defs[1], 1, 850)];
  return match;
}

export function resetPositions(match) {
  const [a, b] = match.fighters;
  a.x = 430; b.x = 850;
  for (const f of match.fighters) {
    f.y = GROUND_Y;
    f.vx = 0; f.vy = 0;
    f.hp = MAX_HP;
    f.state = 'idle';
    f.move = null;
    f.boltCooldown = 0;
    f.hitFlash = 0;
  }
  match.projectiles = [];
  match.sparks = [];
  match.floaters = [];
  match.dust = [];
  match.timerFrames = ROUND_SECONDS * 60;
  match.hitStop = 0;
  match.shake = 0;
}

function spawnSpark(match, x, y, kind) {
  const count = kind === 'super' ? 26 : kind === 'heavy' ? 16 : 10;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const speed = kind === 'super' ? 7 + Math.random() * 5 : 3 + Math.random() * 4;
    match.sparks.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1,
      life: kind === 'super' ? 26 : 16, maxLife: kind === 'super' ? 26 : 16, kind,
    });
  }
  match.sparks.push({ x, y, vx: 0, vy: 0, life: 10, maxLife: 10, kind: 'ring' });
}

function addFloater(match, x, y, text, kind) {
  match.floaters.push({ x, y, text, kind, life: 42 });
}

function dealHit(match, attacker, defender, move) {
  // Blocking only works when the defender faces the attack: holding
  // away from the opponent. A block held the wrong way is no block.
  const facingAttacker = Math.sign(attacker.x - defender.x) === defender.facing;
  const isBlocked = defender.state === 'block' && defender.y >= GROUND_Y && facingAttacker;

  const hitX = defender.x - defender.facing * 24;
  const hitY = defender.y - defender.def.height * 0.62;

  if (isBlocked) {
    defender.hp = Math.max(1, defender.hp - CHIP_DAMAGE);
    defender.meter = Math.min(MAX_METER, defender.meter + 4);
    attacker.meter = Math.min(MAX_METER, attacker.meter + 3);
    defender.blockSpark = 8;
    spawnSpark(match, hitX, hitY, 'block');
    defender.vx = move.knockback * 0.4 * Math.sign(attacker.x - defender.x) * -1;
    match.hitStop = Math.max(match.hitStop, 2);
    match.lastHitKind = 'block';
    return 'blocked';
  }

  defender.hp = Math.max(0, defender.hp - move.damage);
  defender.meter = Math.min(MAX_METER, defender.meter + 4);
  attacker.meter = Math.min(MAX_METER, attacker.meter + move.meterGain);
  defender.hitFlash = 6;
  spawnSpark(match, hitX, hitY, move.kind === 'super' ? 'super' : move.id === 'heavy' ? 'heavy' : 'hit');
  addFloater(match, hitX, hitY - 30, String(move.damage), move.id === 'super' ? 'super' : 'hit');
  match.hitStop = Math.max(match.hitStop, move.hitStop);
  match.shake = move.id === 'super' ? 14 : move.id === 'heavy' ? 7 : 3;
  match.lastHitKind = move.id;
  const dir = Math.sign(defender.x - attacker.x) || attacker.facing;

  if (defender.hp <= 0) {
    setKnockedOut(defender);
    return 'ko';
  }
  if (move.height === 'low' && defender.y >= GROUND_Y) {
    knockDown(defender, move.knockback, dir);
  } else {
    cancelIntoHitstun(defender, move.id === 'heavy' ? 20 : move.id === 'super' ? 26 : 13, move.knockback, dir);
  }
  return 'hit';
}

function meleeHitBox(attacker, move) {
  const front = attacker.x + attacker.facing * 20;
  const reach = move.reach;
  return {
    x1: Math.min(front, front + attacker.facing * reach),
    x2: Math.max(front, front + attacker.facing * reach),
    top: attacker.y - attacker.def.height - 6,
    bottom: attacker.y + 4,
  };
}

function bodiesOverlap(box, defender) {
  const half = 26 * defender.def.bulk;
  const dx1 = defender.x - half;
  const dx2 = defender.x + half;
  const top = defender.y - defender.def.height;
  const bottom = defender.y;
  return box.x2 >= dx1 && box.x1 <= dx2 && box.bottom >= top && box.top <= bottom;
}

function resolveMelee(match, attacker, defender) {
  if (attacker.state !== 'attack' || !attacker.move || attacker.attackHasHit) return;
  const move = attacker.move;
  if (move.id === 'bolt') return;
  if (move.t < move.def.startup || move.t >= move.def.startup + move.def.active) return;
  // A sweep only connects with a grounded opponent; jumping beats it.
  if (move.def.height === 'low' && defender.y < GROUND_Y - 4) return;
  const box = meleeHitBox(attacker, move.def);
  if (!bodiesOverlap(box, defender)) return;
  if (defender.state === 'ko' || defender.state === 'down') return;
  attacker.attackHasHit = true;
  dealHit(match, attacker, defender, move.def);
}

function fireBolt(match, owner) {
  match.projectiles.push({
    owner: owner.side,
    x: owner.x + owner.facing * 52,
    y: owner.y - owner.def.height * 0.62,
    vx: owner.facing * 8.5,
    life: 130,
    def: owner.def,
  });
}

function resolveProjectiles(match) {
  const [a, b] = match.fighters;
  for (const bolt of match.projectiles) {
    bolt.x += bolt.vx;
    bolt.life -= 1;
    const target = bolt.owner === 0 ? b : a;
    const half = 26 * target.def.bulk;
    if (target.state !== 'ko' && target.state !== 'down'
      && Math.abs(bolt.x - target.x) < half + 12
      && bolt.y > target.y - target.def.height && bolt.y < target.y + 4) {
      const fakeMove = { id: 'bolt', damage: 7, knockback: 3, hitStop: 4, meterGain: 8, height: 'mid', kind: 'bolt' };
      dealHit(match, bolt.owner === 0 ? a : b, target, fakeMove);
      bolt.life = 0;
    }
  }
  match.projectiles = match.projectiles.filter((p) => p.life > 0 && p.x > 0 && p.x < 1280);
}

function checkRoundEnd(match) {
  const [a, b] = match.fighters;
  if (match.phase !== 'fight') return;
  let winner = -1;
  if (a.hp <= 0 && b.hp <= 0) winner = 2;
  else if (a.hp <= 0) winner = 1;
  else if (b.hp <= 0) winner = 0;
  else if (match.timerFrames <= 0) {
    if (a.hp === b.hp) winner = 2;
    else winner = a.hp > b.hp ? 0 : 1;
  }
  if (winner === -1) return;
  match.roundWinner = winner;
  match.phase = 'roundEnd';
  match.phaseTimer = 110;
  if (winner === 2) {
    match.banner = 'DOUBLE K.O. — DRAW ROUND';
  } else {
    match.fighters[winner].wins += 1;
    setWinnerPose(match.fighters[winner]);
    match.banner = `K.O. — ${match.fighters[winner].def.name} TAKES THE ROUND`;
  }
}

function advancePhase(match) {
  if (match.phase === 'intro') {
    match.phaseTimer -= 1;
    if (match.phaseTimer <= 0) {
      match.phase = 'fight';
      match.banner = 'FIGHT!';
      match.phaseTimer = 40;
    }
    return;
  }
  if (match.phase === 'roundEnd') {
    match.phaseTimer -= 1;
    if (match.phaseTimer > 0) return;
    const [a, b] = match.fighters;
    if (a.wins >= ROUNDS_TO_WIN || b.wins >= ROUNDS_TO_WIN) {
      match.phase = 'matchEnd';
      match.winner = a.wins > b.wins ? 0 : 1;
      match.banner = `${match.fighters[match.winner].def.name} WINS THE MATCH`;
      return;
    }
    match.round += 1;
    resetPositions(match);
    match.phase = 'intro';
    match.phaseTimer = 70;
    match.banner = `ROUND ${match.round}`;
  }
}

// One fixed 1/60s step of the match. inputs are the two polled player
// inputs; sounds is an optional callback the loop passes for hit audio.
export function stepMatch(match, inputs, sounds) {
  match.frame += 1;

  if (match.hitStop > 0) {
    match.hitStop -= 1;
    return;
  }

  advancePhase(match);
  const canAct = match.phase === 'fight';

  for (let i = 0; i < 2; i += 1) {
    const fighter = match.fighters[i];
    const foe = match.fighters[1 - i];
    const before = fighter.state;
    updateFighter(fighter, foe, inputs[i], canAct);
    // A bolt leaves the hand the moment its startup ends.
    if (fighter.state === 'attack' && fighter.move && fighter.move.id === 'bolt'
      && fighter.move.t === fighter.move.def.startup && !fighter.move.fired) {
      fighter.move.fired = true;
      fireBolt(match, fighter);
      if (sounds) sounds.bolt();
    }
    if (before !== 'attack' && fighter.state === 'attack' && sounds) sounds.swing();
  }

  separateFighters(match.fighters[0], match.fighters[1]);
  resolveMelee(match, match.fighters[0], match.fighters[1]);
  resolveMelee(match, match.fighters[1], match.fighters[0]);
  resolveProjectiles(match);

  // Particles and floaters always age, even during hit-stop's tail.
  for (const spark of match.sparks) {
    spark.x += spark.vx;
    spark.y += spark.vy;
    spark.vy += 0.25;
    spark.life -= 1;
  }
  match.sparks = match.sparks.filter((s) => s.life > 0);
  for (const floater of match.floaters) {
    floater.y -= 0.9;
    floater.life -= 1;
  }
  match.floaters = match.floaters.filter((f) => f.life > 0);
  if (match.shake > 0) match.shake -= 1;

  if (match.phase === 'fight') {
    match.timerFrames -= 1;
    if (match.timerFrames < 0) match.timerFrames = 0;
  }
  checkRoundEnd(match);
}

export { startMove };
