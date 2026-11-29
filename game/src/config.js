// Tuning, fighter definitions and stage layout for Ember Clash.
// One job: every number the rest of the game shares lives here, so a
// balance change is one edit and no other file holds a magic constant.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const GROUND_Y = 612;
export const STAGE_LEFT = 70;
export const STAGE_RIGHT = 1210;
export const GRAVITY = 0.62;
export const WALK_SPEED = 3.4;
export const JUMP_SPEED = 13.2;
export const DASH_SPEED = 9.5;
export const DASH_FRAMES = 12;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const CHIP_DAMAGE = 1;

// A move: how long it takes to come out, stay dangerous and recover,
// how far it reaches from the fighter's chest, and what it does on hit.
// Distinct reach and recovery per move is the core of the match-up:
// jab is safe and short, sweep is long and punishable, the bolt crosses
// the whole stage but can be jumped, the super is slow and huge.
export const MOVES = {
  jab:   { id: 'jab',   label: 'Jab',    startup: 6,  active: 4,  recovery: 10, reach: 66,  damage: 5,  knockback: 3.2, hitStop: 3, meterGain: 7,  kind: 'punch', height: 'mid' },
  heavy: { id: 'heavy', label: 'Heavy',  startup: 14, active: 5,  recovery: 22, reach: 80,  damage: 11, knockback: 6.0, hitStop: 6, meterGain: 11, kind: 'punch', height: 'mid' },
  sweep: { id: 'sweep', label: 'Sweep',  startup: 18, active: 6,  recovery: 30, reach: 100, damage: 9,  knockback: 4.5, hitStop: 5, meterGain: 10, kind: 'kick',  height: 'low' },
  bolt:  { id: 'bolt',  label: 'Bolt',   startup: 16, active: 2,  recovery: 26, reach: 52,  damage: 7,  knockback: 3.0, hitStop: 4, meterGain: 8,  kind: 'bolt',  height: 'mid', cooldown: 46 },
  super: { id: 'super', label: 'Super',  startup: 20, active: 8,  recovery: 34, reach: 128, damage: 24, knockback: 9.0, hitStop: 9, meterGain: 0,  kind: 'super', height: 'mid', meterCost: 100 },
};

export const FIGHTER_DEFS = [
  {
    id: 'ryn',
    name: 'RYN ASHFALL',
    title: 'Ember Brawler',
    body: '#e8491d',
    bodyDark: '#a82e10',
    trim: '#ffc53d',
    accent: '#ff7a3c',
    glow: '#ff9a3d',
    skin: '#f2b98a',
    crest: '#ff5a1f',
    height: 178,
    bulk: 1.0,
    walk: WALK_SPEED,
    jump: JUMP_SPEED,
    // Ryn is the faster fighter: slightly quicker jab recovery, lighter hits.
    moveTweaks: { jab: { recovery: 8 }, heavy: { damage: 10 } },
    taunt: 'The pier burns bright tonight!',
  },
  {
    id: 'tove',
    name: 'TOVE BRINE',
    title: 'Tide Guardian',
    body: '#1d7fa8',
    bodyDark: '#125a7c',
    trim: '#7fe3c8',
    accent: '#3cc8ff',
    glow: '#4dd8ff',
    skin: '#c9a184',
    crest: '#2fd6b5',
    height: 188,
    bulk: 1.22,
    walk: WALK_SPEED * 0.88,
    jump: JUMP_SPEED * 0.94,
    // Tove is the heavier fighter: slower, but every hit lands harder.
    moveTweaks: { heavy: { damage: 13, knockback: 7.2 }, sweep: { damage: 11 }, jab: { startup: 8 } },
    taunt: 'The tide takes everyone in the end.',
  },
];

export function moveDef(fighterDef, moveId) {
  const base = MOVES[moveId];
  const tweak = fighterDef.moveTweaks[moveId] || {};
  return { ...base, ...tweak };
}

// On-screen mouse buttons, in canvas coordinates. render.js draws them
// from this table and input.js hit-tests clicks against it, so the two
// can never drift apart. Each side mirrors the other.
export const MOUSE_BUTTONS = [
  { player: 0, action: 'jab',   label: 'JAB',   x: 24,  y: 648, w: 78, h: 44 },
  { player: 0, action: 'heavy', label: 'HEAVY', x: 110, y: 648, w: 78, h: 44 },
  { player: 0, action: 'sweep', label: 'SWEEP', x: 196, y: 648, w: 78, h: 44 },
  { player: 0, action: 'bolt',  label: 'BOLT',  x: 282, y: 648, w: 78, h: 44 },
  { player: 0, action: 'super', label: 'SUPER', x: 368, y: 648, w: 78, h: 44 },
  { player: 1, action: 'jab',   label: 'JAB',   x: 1178, y: 648, w: 78, h: 44 },
  { player: 1, action: 'heavy', label: 'HEAVY', x: 1092, y: 648, w: 78, h: 44 },
  { player: 1, action: 'sweep', label: 'SWEEP', x: 1006, y: 648, w: 78, h: 44 },
  { player: 1, action: 'bolt',  label: 'BOLT',  x: 920,  y: 648, w: 78, h: 44 },
  { player: 1, action: 'super', label: 'SUPER', x: 834,  y: 648, w: 78, h: 44 },
];
