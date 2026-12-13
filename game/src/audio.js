// Procedural WebAudio: river ambience, cast whoosh, plop, bite blip, reel clicks,
// catch chime and a soft marimba loop. No audio files, everything synthesized.
let ctx = null, master = null, muted = false, musicTimer = null, noteIdx = 0;

export function audioInit() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
    riverNoise(); startMusic();
  } catch { /* audio is a garnish, never a blocker */ }
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;

function riverNoise() {
  const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0); let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; d[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
  const g = ctx.createGain(); g.gain.value = 0.055;
  src.connect(f).connect(g).connect(master); src.start();
  const lfo = ctx.createOscillator(), lg = ctx.createGain();
  lfo.frequency.value = 0.13; lg.gain.value = 140; lfo.connect(lg).connect(f.frequency); lfo.start();
}
const SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
const MELODY = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, -1];
function startMusic() {
  musicTimer = setInterval(() => {
    if (!ctx || muted) return;
    const n = MELODY[noteIdx++ % MELODY.length];
    if (n >= 0) tone(SCALE[n], 0.55, 'triangle', 0.045);
    if (noteIdx % 4 === 0) tone(SCALE[0] / 2, 1.4, 'sine', 0.05);
  }, 430);
}
function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noiseBurst(dur, freq, vol) {
  if (!ctx || muted) return;
  const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(master); src.start();
}
export const sfx = {
  cast: () => noiseBurst(0.35, 1400, 0.10),
  plop: () => { tone(420, 0.18, 'sine', 0.14, 120); noiseBurst(0.12, 700, 0.06); },
  nibble: () => tone(880, 0.07, 'square', 0.035),
  bite: () => { tone(1180, 0.12, 'square', 0.07); setTimeout(() => tone(1480, 0.14, 'square', 0.07), 90); },
  reel: () => noiseBurst(0.05, 2600, 0.035),
  splash: () => noiseBurst(0.3, 900, 0.12),
  snap: () => { noiseBurst(0.08, 3200, 0.14); tone(220, 0.3, 'sawtooth', 0.05, 70); },
  coin: () => { tone(1320, 0.1, 'square', 0.05); setTimeout(() => tone(1760, 0.16, 'square', 0.05), 70); },
  catchFanfare: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.11), i * 110)),
  boss: () => [196, 196, 233, 196, 311].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sawtooth', 0.06), i * 170)),
  ui: () => tone(660, 0.06, 'triangle', 0.05),
};
