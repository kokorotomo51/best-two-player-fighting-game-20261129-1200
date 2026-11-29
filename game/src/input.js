// Keyboard and mouse input for both players, with per-frame edge detection.
// One job: turn raw device events into "what each player did this frame"
// (held directions plus just-pressed actions). No game logic lives here.
//
// Player 1 (left): A/D move, W jump, S block, F jab, G heavy, H sweep,
//   T bolt, E super, Q or Left Shift dash.
// Player 2 (right): Arrow keys move/jump/block, Numpad 1/2/3 or , . /
//   for jab/heavy/sweep, Numpad 0 or M for bolt, Enter or Numpad + for
//   super, Right Shift or L for dash.
// Mouse: click the on-screen buttons (see MOUSE_BUTTONS in config.js),
//   or click a fighter to jab with that side. Clicking the title screen
//   starts the match. C toggles a CPU opponent for player 2, M mutes,
//   P pauses, R rematches after a match ends.

import { MOUSE_BUTTONS } from './config.js';

const P1_KEYS = {
  left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], block: ['KeyS'],
  jab: ['KeyF'], heavy: ['KeyG'], sweep: ['KeyH'], bolt: ['KeyT'],
  super: ['KeyE'], dash: ['KeyQ', 'ShiftLeft'],
};
const P2_KEYS = {
  left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], block: ['ArrowDown'],
  jab: ['Numpad1', 'Comma'], heavy: ['Numpad2', 'Period'], sweep: ['Numpad3', 'Slash'],
  bolt: ['Numpad0', 'KeyM'], super: ['Enter', 'NumpadAdd'],
  dash: ['ShiftRight', 'KeyL'],
};
const GLOBAL_KEYS = {
  confirm: ['Enter', 'Space'],
  pause: ['KeyP'],
  rematch: ['KeyR'],
  cpu: ['KeyC'],
  mute: ['KeyM'],
};

function emptyPlayerInput() {
  return {
    left: false, right: false, jump: false, block: false,
    jab: false, heavy: false, sweep: false, bolt: false, super: false, dash: false,
    pressed: { jab: false, heavy: false, sweep: false, bolt: false, super: false, dash: false, jump: false },
  };
}

export function createInput(canvas) {
  const held = new Set();
  const justPressed = new Set();
  const clicks = [];
  let cpuForPlayer2 = false;

  function codeToAction(code) {
    for (const [action, codes] of Object.entries(P1_KEYS)) {
      if (codes.includes(code)) return { player: 0, action };
    }
    for (const [action, codes] of Object.entries(P2_KEYS)) {
      if (codes.includes(code)) return { player: 1, action };
    }
    for (const [action, codes] of Object.entries(GLOBAL_KEYS)) {
      if (codes.includes(code)) return { player: -1, action };
    }
    return null;
  }

  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(event.code);
    justPressed.add(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function onPointerDown(event) {
    const point = canvasPoint(event);
    clicks.push(point);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  function heldActions(table) {
    const out = {};
    for (const [action, codes] of Object.entries(table)) {
      out[action] = codes.some((code) => held.has(code));
    }
    return out;
  }

  function pressedActions(table) {
    const out = {};
    for (const [action, codes] of Object.entries(table)) {
      out[action] = codes.some((code) => justPressed.has(code));
    }
    return out;
  }

  function globalPressed(action) {
    return GLOBAL_KEYS[action].some((code) => justPressed.has(code));
  }

  // Read this frame's input and clear the edge/click queues. Call once
  // per frame from the game loop; every later read in the same frame
  // would see the same edges, so the loop owns the single call.
  function poll(fighters) {
    const players = [emptyPlayerInput(), emptyPlayerInput()];
    const tables = [P1_KEYS, P2_KEYS];
    for (let i = 0; i < 2; i += 1) {
      const heldNow = heldActions(tables[i]);
      const pressedNow = pressedActions(tables[i]);
      players[i].left = heldNow.left;
      players[i].right = heldNow.right;
      players[i].jump = heldNow.jump;
      players[i].block = heldNow.block;
      players[i].jab = pressedNow.jab;
      players[i].heavy = pressedNow.heavy;
      players[i].sweep = pressedNow.sweep;
      players[i].bolt = pressedNow.bolt;
      players[i].super = pressedNow.super;
      players[i].dash = pressedNow.dash;
      players[i].pressed = {
        jab: pressedNow.jab, heavy: pressedNow.heavy, sweep: pressedNow.sweep,
        bolt: pressedNow.bolt, super: pressedNow.super, dash: pressedNow.dash,
        jump: pressedNow.jump,
      };
    }

    // Mouse clicks: a button press acts like the matching key press;
    // a click on a fighter jabs with that fighter's side.
    let hadClick = clicks.length > 0;
    for (const point of clicks) {
      let hitButton = false;
      for (const button of MOUSE_BUTTONS) {
        if (point.x >= button.x && point.x <= button.x + button.w
          && point.y >= button.y && point.y <= button.y + button.h) {
          players[button.player][button.action] = true;
          players[button.player].pressed[button.action] = true;
          hitButton = true;
        }
      }
      if (!hitButton && fighters) {
        for (let i = 0; i < fighters.length; i += 1) {
          const f = fighters[i];
          if (Math.abs(point.x - f.x) < 90 && point.y > f.y - f.def.height - 30 && point.y < f.y + 20) {
            players[i].jab = true;
            players[i].pressed.jab = true;
          }
        }
      }
    }
    clicks.length = 0;

    const global = {
      confirm: globalPressed('confirm'),
      pause: globalPressed('pause'),
      rematch: globalPressed('rematch'),
      cpu: globalPressed('cpu'),
      mute: globalPressed('mute'),
      clicked: hadClick,
    };
    if (global.cpu) cpuForPlayer2 = !cpuForPlayer2;
    justPressed.clear();
    return { players, global, cpuForPlayer2 };
  }

  function destroy() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('pointerdown', onPointerDown);
  }

  return { poll, destroy, get cpuForPlayer2() { return cpuForPlayer2; } };
}

// A tiny CPU brain for player 2, so one person can still see a full
// match alone. It walks into range, sometimes blocks, sometimes jumps
// a bolt, and picks its move by distance. Pure input: it returns the
// same shape poll() does, and the combat code cannot tell the difference.
export function cpuInputFor(me, foe, frame) {
  const input = emptyPlayerInput();
  const gap = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = foe.x > me.x ? 'left' : 'right';
  const foeAttacking = foe.state === 'attack' && foe.move && foe.move.t < foe.move.def.startup + foe.move.def.active;

  if (foeAttacking && gap < 150 && frame % 3 === 0) {
    input.block = true;
    return input;
  }
  if (gap > 130) {
    input[toward] = true;
    if (frame % 210 === 0) input.pressed.bolt = true;
    if (frame % 210 === 0) input.bolt = true;
  } else if (gap > 95) {
    input[toward] = true;
    if (frame % 5 === 0) { input.pressed.sweep = true; input.sweep = true; }
  } else if (frame % 4 === 0) {
    const pick = frame % 12;
    if (pick < 5) { input.pressed.jab = true; input.jab = true; }
    else if (pick < 9) { input.pressed.heavy = true; input.heavy = true; }
    else { input.pressed.sweep = true; input.sweep = true; }
  }
  if (me.meter >= 100 && gap < 160 && frame % 7 === 0) {
    input.pressed.super = true;
    input.super = true;
  }
  if (frame % 320 === 0) { input.pressed.jump = true; input.jump = true; }
  if (frame % 260 === 0) { input[away] = true; }
  return input;
}
