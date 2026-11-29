// The stage: a sunset pier over the sea, drawn in code. One job: the
// background only. It stays dark and muted behind the fighters so the
// sprites, sparks and health bars are always what the eye finds first.

import { CANVAS_HEIGHT, CANVAS_WIDTH, GROUND_Y } from './config.js';

function lantern(ctx, x, y, glow) {
  ctx.save();
  ctx.strokeStyle = '#2a1c14';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - 46);
  ctx.lineTo(x, y - 8);
  ctx.stroke();
  const grad = ctx.createRadialGradient(x, y, 2, x, y, 42);
  grad.addColorStop(0, glow);
  grad.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath();
  ctx.ellipse(x, y, 9, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a2d12';
  ctx.fillRect(x - 9, y - 16, 18, 4);
  ctx.fillRect(x - 9, y + 12, 18, 4);
  ctx.restore();
}

export function drawStage(ctx, time) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#2b1b4d');
  sky.addColorStop(0.45, '#7a2d5e');
  sky.addColorStop(0.75, '#e0643a');
  sky.addColorStop(1, '#f5a54d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y + 4);

  // Low sun with a soft halo.
  ctx.save();
  const sun = ctx.createRadialGradient(880, 330, 10, 880, 330, 190);
  sun.addColorStop(0, 'rgba(255,220,150,0.95)');
  sun.addColorStop(0.35, 'rgba(255,170,90,0.55)');
  sun.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(880, 330, 190, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(880, 330, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Volcano silhouette on the left, ember glow in its crater.
  ctx.fillStyle = '#241530';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(128, 288);
  ctx.lineTo(172, 288);
  ctx.lineTo(196, 330);
  ctx.lineTo(300, 470);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff6a2a';
  ctx.beginPath();
  ctx.ellipse(150, 290, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Drifting ember motes above the volcano.
  ctx.fillStyle = 'rgba(255,140,60,0.7)';
  for (let i = 0; i < 8; i += 1) {
    const px = 120 + ((i * 37 + time * 0.4) % 130);
    const py = 282 - ((i * 53 + time * 0.9) % 110);
    ctx.fillRect(px, py, 3, 3);
  }

  // Distant headland on the right.
  ctx.fillStyle = '#33203f';
  ctx.beginPath();
  ctx.moveTo(1020, 470);
  ctx.lineTo(1120, 400);
  ctx.lineTo(1280, 430);
  ctx.lineTo(1280, 470);
  ctx.closePath();
  ctx.fill();

  // Birds.
  ctx.strokeStyle = 'rgba(30,16,32,0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    const bx = 420 + i * 90 + Math.sin(time * 0.02 + i) * 12;
    const by = 130 + i * 26;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by);
    ctx.quadraticCurveTo(bx - 3, by - 6, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 6, bx + 9, by);
    ctx.stroke();
  }

  // Sea: a band with slow shimmer lines.
  const sea = ctx.createLinearGradient(0, 452, 0, 520);
  sea.addColorStop(0, '#c65a3e');
  sea.addColorStop(1, '#5e2a52');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 452, CANVAS_WIDTH, 70);
  ctx.strokeStyle = 'rgba(255,200,140,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    const y = 462 + i * 9;
    const offset = Math.sin(time * 0.03 + i * 1.7) * 18;
    ctx.beginPath();
    ctx.moveTo(60 + offset, y);
    ctx.lineTo(300 + offset, y);
    ctx.moveTo(760 - offset, y);
    ctx.lineTo(1180 - offset, y);
    ctx.stroke();
  }

  // The pier deck: planks with gaps, front edge, and support posts.
  ctx.fillStyle = '#4a2e1e';
  ctx.fillRect(0, 516, CANVAS_WIDTH, CANVAS_HEIGHT - 516);
  ctx.fillStyle = '#5d3a24';
  for (let x = 0; x < CANVAS_WIDTH; x += 86) {
    ctx.fillRect(x + 3, 520, 80, CANVAS_HEIGHT - 520);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (let x = 0; x < CANVAS_WIDTH; x += 86) {
    ctx.fillRect(x, 520, 3, CANVAS_HEIGHT - 520);
  }
  ctx.fillStyle = '#6e452a';
  ctx.fillRect(0, 516, CANVAS_WIDTH, 10);
  ctx.fillStyle = 'rgba(255,190,110,0.25)';
  ctx.fillRect(0, 516, CANVAS_WIDTH, 3);

  // Rope rail behind the fighters, at waist height, with posts.
  ctx.strokeStyle = '#2a1a10';
  ctx.lineWidth = 5;
  for (const px of [90, 420, 760, 1090, 1220]) {
    ctx.beginPath();
    ctx.moveTo(px, 516);
    ctx.lineTo(px, 478);
    ctx.stroke();
  }
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(60, 494);
  ctx.quadraticCurveTo(280, 514, 420, 494);
  ctx.quadraticCurveTo(590, 514, 760, 494);
  ctx.quadraticCurveTo(930, 514, 1090, 494);
  ctx.quadraticCurveTo(1170, 504, 1220, 494);
  ctx.stroke();

  // Lanterns at the ends of the pier.
  lantern(ctx, 150, 470, 'rgba(255,150,60,0.5)');
  lantern(ctx, 1130, 470, 'rgba(255,150,60,0.5)');

  // The fighting line: a pale chalk mark across the deck.
  ctx.strokeStyle = 'rgba(255,235,200,0.28)';
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 18]);
  ctx.beginPath();
  ctx.moveTo(640, 640);
  ctx.lineTo(640, 700);
  ctx.stroke();
  ctx.setLineDash([]);
}
