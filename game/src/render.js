// All drawing: fighters, sparks, projectiles, HUD and banners.
// One job: turn match state into a picture. It reads state, never
// changes it, so a screenshot is always a true render of the game.

import {
  CANVAS_HEIGHT, CANVAS_WIDTH, GROUND_Y, MAX_HP, MAX_METER, MOUSE_BUTTONS, ROUND_SECONDS,
} from './config.js';
import { drawStage } from './stage.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// A fighter drawn in code: distinct silhouette per fighter (Ryn tall and
// lean with a flame crest, Tove broad with wide shoulders and a fin crest),
// posed by state and by the current move's phase.
function drawFighter(ctx, fighter, time) {
  const def = fighter.def;
  const h = def.height;
  const bulk = def.bulk;
  const bob = fighter.state === 'idle' ? Math.sin(time * 0.08 + fighter.side * 2) * 2 : 0;
  const flash = fighter.hitFlash > 0;

  ctx.save();
  ctx.translate(fighter.x, fighter.y + bob);
  ctx.scale(fighter.facing, 1);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 46 * bulk, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const hipY = -h * 0.48;
  const shoulderY = -h * 0.86;
  const headY = -h * 0.97;

  // Pose: where the hands and feet go, by state.
  let frontHand = { x: 30 * bulk, y: shoulderY + 22 };
  let backHand = { x: -22 * bulk, y: shoulderY + 26 };
  let frontFoot = { x: 20, y: 0 };
  let backFoot = { x: -24, y: 0 };
  let lean = 0.06;
  let crouch = 0;

  if (fighter.state === 'walk') {
    const s = Math.sin(fighter.walkPhase);
    frontFoot = { x: 24 * s, y: -Math.max(0, Math.cos(fighter.walkPhase)) * 6 };
    backFoot = { x: -24 * s, y: -Math.max(0, -Math.cos(fighter.walkPhase)) * 6 };
    lean = 0.1;
  } else if (fighter.state === 'block') {
    frontHand = { x: 34 * bulk, y: shoulderY + 12 };
    backHand = { x: 34 * bulk, y: shoulderY + 30 };
    lean = -0.08;
    crouch = 6;
  } else if (fighter.state === 'jump') {
    frontFoot = { x: 18, y: -18 };
    backFoot = { x: -20, y: -8 };
    frontHand.y -= 8;
  } else if (fighter.state === 'hitstun') {
    lean = -0.22;
    frontHand = { x: 12, y: shoulderY + 6 };
    backHand = { x: -30, y: shoulderY + 10 };
  } else if (fighter.state === 'down' || fighter.state === 'ko') {
    // Fallen flat on the deck: the body lies along the ground line,
    // head to the side, so the knockout reads instantly.
    drawFallen(ctx, def, h, bulk, flash);
    ctx.restore();
    return;
  } else if (fighter.state === 'win') {
    frontHand = { x: 26, y: shoulderY - 34 };
    backHand = { x: -24, y: shoulderY - 30 };
    lean = -0.06;
    crouch = -4;
  }

  if (fighter.state === 'attack' && fighter.move) {
    const move = fighter.move;
    const phase = move.t < move.def.startup ? 'windup'
      : move.t < move.def.startup + move.def.active ? 'active' : 'recover';
    if (move.id === 'jab') {
      frontHand = phase === 'active'
        ? { x: 30 + move.def.reach * 0.72, y: shoulderY + 16 }
        : phase === 'windup' ? { x: 8, y: shoulderY + 20 } : { x: 34, y: shoulderY + 22 };
      lean = phase === 'active' ? 0.22 : 0.08;
    } else if (move.id === 'heavy') {
      frontHand = phase === 'active'
        ? { x: 30 + move.def.reach * 0.72, y: shoulderY + 10 }
        : phase === 'windup' ? { x: -14, y: shoulderY + 34 } : { x: 30, y: shoulderY + 24 };
      backHand = phase === 'active' ? { x: -30, y: shoulderY + 30 } : backHand;
      lean = phase === 'active' ? 0.3 : phase === 'windup' ? -0.14 : 0.1;
    } else if (move.id === 'sweep') {
      frontFoot = phase === 'active'
        ? { x: 30 + move.def.reach * 0.72, y: -4 }
        : phase === 'windup' ? { x: -6, y: -2 } : { x: 26, y: 0 };
      frontHand = { x: 18, y: shoulderY + 30 };
      lean = phase === 'active' ? 0.3 : 0.1;
      crouch = phase === 'active' ? 14 : 6;
    } else if (move.id === 'bolt') {
      frontHand = phase === 'active'
        ? { x: 52, y: shoulderY + 8 }
        : { x: 20, y: shoulderY + 18 };
      backHand = { x: -26, y: shoulderY + 26 };
      lean = 0.14;
    } else if (move.id === 'super') {
      // A two-handed thrust: both arms drive forward into the blast.
      frontHand = phase === 'active'
        ? { x: 30 + move.def.reach * 0.55, y: shoulderY + 12 }
        : phase === 'windup' ? { x: 34, y: shoulderY - 30 } : { x: 30, y: shoulderY + 22 };
      backHand = phase === 'active'
        ? { x: -28, y: shoulderY + 26 }
        : phase === 'windup' ? { x: -28, y: shoulderY - 26 } : backHand;
      lean = phase === 'active' ? 0.3 : 0.08;
    }
  }

  ctx.rotate(lean);
  ctx.translate(0, crouch);

  // Legs.
  limb(ctx, -6, hipY, backFoot.x, backFoot.y - 4, 13 * bulk, def.bodyDark);
  limb(ctx, 6, hipY, frontFoot.x, frontFoot.y - 4, 13 * bulk, def.body);
  // Boots.
  ctx.fillStyle = '#241610';
  ctx.fillRect(frontFoot.x - 8, frontFoot.y - 10, 22, 10);
  ctx.fillRect(backFoot.x - 10, backFoot.y - 10, 20, 10);

  // Torso: a tapered gi top with a belt and trim.
  ctx.fillStyle = def.body;
  ctx.beginPath();
  ctx.moveTo(-20 * bulk, shoulderY + 4);
  ctx.lineTo(20 * bulk, shoulderY + 4);
  ctx.lineTo(15 * bulk, hipY + 6);
  ctx.lineTo(-15 * bulk, hipY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = def.trim;
  ctx.fillRect(-19 * bulk, shoulderY + 30, 38 * bulk, 5);
  ctx.fillStyle = '#241610';
  ctx.fillRect(-16 * bulk, hipY - 2, 32 * bulk, 7);
  // Shoulder pad on the front shoulder (Tove's is wide, Ryn's is a flame plate).
  ctx.fillStyle = def.bodyDark;
  ctx.beginPath();
  ctx.arc(16 * bulk, shoulderY + 8, 13 * bulk, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.trim;
  ctx.beginPath();
  ctx.arc(16 * bulk, shoulderY + 8, 6 * bulk, 0, Math.PI * 2);
  ctx.fill();

  // Arms: back arm first, then front arm over the torso.
  limb(ctx, -12 * bulk, shoulderY + 10, backHand.x, backHand.y, 11 * bulk, def.bodyDark);
  limb(ctx, 12 * bulk, shoulderY + 10, frontHand.x, frontHand.y, 11 * bulk, def.body);
  // Fists.
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(frontHand.x, frontHand.y, 9 * bulk, 0, Math.PI * 2);
  ctx.arc(backHand.x, backHand.y, 8 * bulk, 0, Math.PI * 2);
  ctx.fill();
  // Glowing fist while a strike is active.
  if (fighter.state === 'attack' && fighter.move
    && fighter.move.t >= fighter.move.def.startup
    && fighter.move.t < fighter.move.def.startup + fighter.move.def.active) {
    ctx.fillStyle = def.glow;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(frontHand.x, frontHand.y, 13 * bulk, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Head with crest: Ryn's flame crest sweeps back, Tove's fin stands tall.
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(4, headY, 17 * bulk, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.crest;
  if (def.id === 'ryn') {
    ctx.beginPath();
    ctx.moveTo(-12, headY - 10);
    ctx.quadraticCurveTo(-30, headY - 34, -8, headY - 26);
    ctx.quadraticCurveTo(-20, headY - 44, 4, headY - 30);
    ctx.quadraticCurveTo(14, headY - 38, 12, headY - 12);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-10, headY - 8);
    ctx.quadraticCurveTo(-4, headY - 40, 6, headY - 34);
    ctx.quadraticCurveTo(14, headY - 22, 12, headY - 8);
    ctx.closePath();
    ctx.fill();
  }
  // Headband and eye.
  ctx.fillStyle = def.trim;
  ctx.fillRect(-13, headY - 8, 32, 5);
  ctx.fillStyle = '#1c1210';
  ctx.fillRect(10, headY - 2, 5, 4);

  if (flash) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.5, 34 * bulk, h * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Block shimmer.
  if (fighter.blockSpark > 0) {
    ctx.globalAlpha = 0.5 + fighter.blockSpark * 0.05;
    ctx.strokeStyle = '#bfe9ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(30, -h * 0.55, 44, -1.1, 1.1);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawFallen(ctx, def, h, bulk, flash) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 78 * bulk, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs stretched out behind the torso, boots at the far end.
  ctx.fillStyle = def.bodyDark;
  roundRect(ctx, -112 * bulk, -24, 58 * bulk, 15, 7);
  ctx.fill();
  roundRect(ctx, -108 * bulk, -12, 54 * bulk, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#241610';
  ctx.fillRect(-116 * bulk, -26, 14, 16);
  ctx.fillRect(-112 * bulk, -13, 14, 15);
  // Torso lying along the deck, belt and trim still showing.
  ctx.fillStyle = def.body;
  roundRect(ctx, -58 * bulk, -32, 116 * bulk, 32, 12);
  ctx.fill();
  ctx.fillStyle = def.trim;
  ctx.fillRect(-20, -32, 8, 32);
  ctx.fillStyle = '#241610';
  ctx.fillRect(6, -32, 7, 32);
  // One arm flung up over the face.
  limb(ctx, 20, -28, 44, -44, 10 * bulk, def.body);
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(46, -46, 8 * bulk, 0, Math.PI * 2);
  ctx.fill();
  // Head to the side, crest flat, X eyes for the KO.
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(68 * bulk, -16, 15 * bulk, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.crest;
  ctx.beginPath();
  ctx.arc(68 * bulk, -26, 12 * bulk, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c1210';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(62 * bulk, -19); ctx.lineTo(70 * bulk, -11);
  ctx.moveTo(70 * bulk, -19); ctx.lineTo(62 * bulk, -11);
  ctx.stroke();
  if (flash) {
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, -58 * bulk, -34, 132 * bulk, 36, 12);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawSparks(ctx, sparks) {
  for (const spark of sparks) {
    const life = spark.life / spark.maxLife;
    if (spark.kind === 'ring') {
      ctx.globalAlpha = life;
      ctx.strokeStyle = '#ffe9a8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, (1 - life) * 64 + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      continue;
    }
    const color = spark.kind === 'super' ? '#ffd23d'
      : spark.kind === 'block' ? '#9fdcff'
      : spark.kind === 'heavy' ? '#ff8a3d' : '#ffe9a8';
    ctx.globalAlpha = Math.min(1, life * 1.4);
    ctx.fillStyle = color;
    const size = spark.kind === 'super' ? 7 : 5;
    ctx.save();
    ctx.translate(spark.x, spark.y);
    ctx.rotate(Math.atan2(spark.vy, spark.vx));
    ctx.beginPath();
    ctx.moveTo(-size * 2, 0);
    ctx.lineTo(0, -size * 0.6);
    ctx.lineTo(size * 2, 0);
    ctx.lineTo(0, size * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

function drawProjectiles(ctx, projectiles, time) {
  for (const bolt of projectiles) {
    const grad = ctx.createRadialGradient(bolt.x, bolt.y, 2, bolt.x, bolt.y, 30);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, bolt.def.glow);
    grad.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(bolt.x, bolt.y, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bolt.def.accent;
    ctx.beginPath();
    ctx.arc(bolt.x, bolt.y, 11, 0, Math.PI * 2);
    ctx.fill();
    // Trail.
    ctx.fillStyle = bolt.def.glow;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(bolt.x - Math.sign(bolt.vx) * 22, bolt.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    void time;
  }
}

function healthBar(ctx, fighter, x, y, w, flip) {
  const h = 22;
  ctx.fillStyle = 'rgba(10,8,16,0.78)';
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 6);
  ctx.fill();
  const ratio = Math.max(0, fighter.hp / fighter.maxHp);
  const barX = flip ? x + w * (1 - ratio) : x;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (flip) {
    grad.addColorStop(0, '#ff9a3d');
    grad.addColorStop(1, '#e83a2a');
  } else {
    grad.addColorStop(0, '#e83a2a');
    grad.addColorStop(1, '#ff9a3d');
  }
  ctx.fillStyle = grad;
  roundRect(ctx, barX, y, w * ratio, h, 4);
  ctx.fill();
  // Tick marks every quarter, so damage reads at a glance.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (let i = 1; i < 4; i += 1) ctx.fillRect(x + (w * i) / 4, y, 2, h);
  ctx.strokeStyle = '#f5e6c8';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 4);
  ctx.stroke();
}

function meterBar(ctx, fighter, x, y, w, flip) {
  const h = 12;
  ctx.fillStyle = 'rgba(10,8,16,0.78)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 4);
  ctx.fill();
  const ratio = fighter.meter / MAX_METER;
  const ready = fighter.meter >= MAX_METER;
  ctx.fillStyle = ready ? '#ffd23d' : fighter.def.accent;
  if (ready) {
    ctx.shadowColor = '#ffd23d';
    ctx.shadowBlur = 12;
  }
  const barX = flip ? x + w * (1 - ratio) : x;
  roundRect(ctx, barX, y, w * ratio, h, 3);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = ready ? '#fff3c4' : 'rgba(245,230,200,0.7)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 3);
  ctx.stroke();
  if (ready) {
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = flip ? 'left' : 'right';
    ctx.fillText('SUPER READY', flip ? x + w + 10 : x - 10, y + 11);
    ctx.textAlign = 'left';
  }
}

function drawHud(ctx, match) {
  const [a, b] = match.fighters;
  // Top panel.
  ctx.fillStyle = 'rgba(12,8,20,0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 120);

  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#fff3dc';
  ctx.textAlign = 'left';
  ctx.fillText(a.def.name, 28, 34);
  ctx.textAlign = 'right';
  ctx.fillText(b.def.name, 1252, 34);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#e8c9a0';
  ctx.textAlign = 'left';
  ctx.fillText(a.def.title, 28, 52);
  ctx.textAlign = 'right';
  ctx.fillText(b.def.title, 1252, 52);

  healthBar(ctx, a, 28, 58, 480, false);
  healthBar(ctx, b, 772, 58, 480, true);
  meterBar(ctx, a, 28, 86, 240, false);
  meterBar(ctx, b, 1012, 86, 240, true);

  // Round pips under each health bar.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < a.wins ? '#ffd23d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(40 + i * 26, 108, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < b.wins ? '#ffd23d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(1240 - i * 26, 108, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Timer in the middle.
  const seconds = Math.ceil(match.timerFrames / 60);
  ctx.fillStyle = '#fff3dc';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(seconds).padStart(2, '0'), 640, 62);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#e8c9a0';
  ctx.fillText(`ROUND ${match.round}`, 640, 84);
  ctx.textAlign = 'left';

  // Damage floaters.
  ctx.textAlign = 'center';
  for (const floater of match.floaters) {
    ctx.globalAlpha = Math.min(1, floater.life / 20);
    ctx.font = floater.kind === 'super' ? 'bold 34px system-ui, sans-serif' : 'bold 24px system-ui, sans-serif';
    ctx.fillStyle = floater.kind === 'super' ? '#ffd23d' : '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 4;
    ctx.strokeText(floater.text, floater.x, floater.y);
    ctx.fillText(floater.text, floater.x, floater.y);
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'left';
}

function drawBanner(ctx, match) {
  if (match.phase === 'fight' && match.phaseTimer > 0 && match.banner === 'FIGHT!') {
    centerBanner(ctx, 'FIGHT!', '#ffd23d', 84);
    return;
  }
  if (match.phase === 'intro') {
    centerBanner(ctx, match.banner, '#fff3dc', 72);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.textAlign = 'center';
    ctx.fillText(match.fighters[0].def.taunt, 640, 352);
    ctx.fillText(match.fighters[1].def.taunt, 640, 382);
    ctx.textAlign = 'left';
    return;
  }
  if (match.phase === 'roundEnd') {
    centerBanner(ctx, match.banner, '#ffd23d', 64);
    return;
  }
  if (match.phase === 'matchEnd') {
    centerBanner(ctx, match.banner, '#ffd23d', 60);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#fff3dc';
    ctx.textAlign = 'center';
    ctx.fillText('Press R or click REMATCH to fight again', 640, 330);
    ctx.textAlign = 'left';
  }
}

function centerBanner(ctx, text, color, size) {
  // Shrink the banner text until the whole line fits the screen, so a
  // long winner line never runs off the edges.
  let fontSize = size;
  ctx.font = `bold ${fontSize}px system-ui, sans-serif`;
  while (ctx.measureText(text).width + 64 > 1220 && fontSize > 26) {
    fontSize -= 4;
    ctx.font = `bold ${fontSize}px system-ui, sans-serif`;
  }
  const w = ctx.measureText(text).width + 64;
  ctx.fillStyle = 'rgba(12,8,20,0.62)';
  roundRect(ctx, 640 - w / 2, 218, w, fontSize + 30, 12);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  roundRect(ctx, 640 - w / 2, 218, w, fontSize + 30, 12);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(text, 640, 218 + fontSize + 2);
  ctx.textAlign = 'left';
}

function drawMouseButtons(ctx, match) {
  for (const button of MOUSE_BUTTONS) {
    const fighter = match.fighters[button.player];
    const isSuper = button.action === 'super';
    const ready = !isSuper || fighter.meter >= MAX_METER;
    const cooling = button.action === 'bolt' && fighter.boltCooldown > 0;
    ctx.fillStyle = ready ? 'rgba(20,14,28,0.82)' : 'rgba(20,14,28,0.45)';
    roundRect(ctx, button.x, button.y, button.w, button.h, 8);
    ctx.fill();
    ctx.strokeStyle = ready ? fighter.def.accent : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    roundRect(ctx, button.x, button.y, button.w, button.h, 8);
    ctx.stroke();
    ctx.fillStyle = ready ? '#fff3dc' : 'rgba(255,255,255,0.45)';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cooling ? '…' : button.label, button.x + button.w / 2, button.y + 28);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = 'rgba(255,243,220,0.75)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Mouse: click buttons or a fighter  •  P1: A/D move, W jump, S block, F/G/H attacks, T bolt, E super  •  P2: Arrows + Numpad 1/2/3, 0 bolt, Enter super  •  C: CPU opponent  •  M: mute',
    640, 636);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, match, time) {
  ctx.fillStyle = 'rgba(12,8,20,0.45)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 8;
  ctx.strokeText('EMBER CLASH', 640, 210);
  ctx.fillText('EMBER CLASH', 640, 210);
  ctx.fillStyle = '#fff3dc';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('A TWO-PLAYER FIGHTING GAME ON THE SUNSET PIER', 640, 256);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText(`${match.fighters[0].def.name}  vs  ${match.fighters[1].def.name}`, 640, 296);
  ctx.fillStyle = '#fff3dc';
  ctx.font = 'bold 24px system-ui, sans-serif';
  const pulse = 0.7 + Math.sin(time * 0.06) * 0.3;
  ctx.globalAlpha = pulse;
  ctx.fillText('CLICK OR PRESS ENTER TO FIGHT  —  BEST OF 3 ROUNDS', 640, 360);
  ctx.globalAlpha = 1;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#e8c9a0';
  ctx.fillText('P1 keyboard: A/D, W, S block, F jab, G heavy, H sweep, T bolt, E super, Q dash', 640, 420);
  ctx.fillText('P2 keyboard: Arrows, Numpad 1/2/3, 0 bolt, Enter super, Right Shift dash', 640, 446);
  ctx.fillText('Mouse works too: click the buttons at the bottom, or click a fighter to jab.', 640, 472);
  ctx.textAlign = 'left';
}

export function drawGame(ctx, match, screen, time) {
  ctx.save();
  if (match.shake > 0) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawStage(ctx, time);
  drawProjectiles(ctx, match.projectiles, time);
  // The fighter further back (higher feet) draws first.
  const ordered = [...match.fighters].sort((p, q) => p.y - q.y);
  for (const fighter of ordered) drawFighter(ctx, fighter, time);
  drawSparks(ctx, match.sparks);
  ctx.restore();

  drawHud(ctx, match);
  drawMouseButtons(ctx, match);
  drawBanner(ctx, match);
  if (screen === 'title') drawTitle(ctx, match, time);
  if (screen === 'paused') {
    ctx.fillStyle = 'rgba(12,8,20,0.55)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    centerBanner(ctx, 'PAUSED — PRESS P TO RESUME', '#fff3dc', 40);
  }
}
