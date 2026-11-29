// Sound, generated in code with WebAudio: no audio files, no network.
// One job: short synth hits for every combat event, plus a quiet
// sequenced loop under the fight. Audio starts on the first user
// gesture, as browsers require, and M toggles it.

let audioCtx = null;
let masterGain = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

function ensureContext() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return true;
  }
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return false;
  audioCtx = new AudioContextClass();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.5;
  masterGain.connect(audioCtx.destination);
  return true;
}

function tone(freq, duration, type, volume, slideTo) {
  if (!audioCtx || muted) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + duration);
  gain.gain.setValueAtTime(volume, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function noiseBurst(duration, volume, lowpass) {
  if (!audioCtx || muted) return;
  const length = Math.floor(audioCtx.sampleRate * duration);
  const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = audioCtx.createGain();
  gain.gain.value = volume;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  source.start();
}

export function unlockAudio() {
  return ensureContext();
}

export function toggleMute() {
  muted = !muted;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function playSwing() {
  tone(320, 0.08, 'sine', 0.12, 140);
}

export function playHit(kind) {
  if (kind === 'super') {
    noiseBurst(0.3, 0.5, 900);
    tone(90, 0.32, 'sawtooth', 0.35, 40);
    tone(720, 0.2, 'square', 0.1, 180);
  } else if (kind === 'heavy') {
    noiseBurst(0.16, 0.4, 700);
    tone(120, 0.18, 'sawtooth', 0.3, 50);
  } else {
    noiseBurst(0.09, 0.3, 1200);
    tone(200, 0.1, 'triangle', 0.25, 80);
  }
}

export function playBlock() {
  tone(880, 0.07, 'square', 0.14, 620);
  noiseBurst(0.05, 0.14, 3200);
}

export function playBolt() {
  tone(540, 0.22, 'sawtooth', 0.14, 1200);
}

export function playKo() {
  tone(70, 0.6, 'sawtooth', 0.4, 30);
  noiseBurst(0.5, 0.4, 500);
  tone(440, 0.4, 'triangle', 0.18, 110);
}

export function playSelect() {
  tone(660, 0.09, 'triangle', 0.2, 880);
}

// A slow dusk loop: a low bass pulse and a sparse five-note figure,
// quiet enough to sit under the fight sounds.
const BASS = [110, 110, 130.8, 98];
const FIGURE = [440, 523.25, 659.25, 523.25, 392, 493.88, 587.33, 493.88];

export function startMusic() {
  if (!ensureContext() || musicTimer) return;
  musicTimer = setInterval(() => {
    if (muted) return;
    const step = musicStep % 8;
    musicStep += 1;
    if (step % 2 === 0) tone(BASS[(step / 2) % 4], 0.4, 'sine', 0.1);
    tone(FIGURE[step], 0.28, 'triangle', 0.07);
  }, 260);
}

export function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}
