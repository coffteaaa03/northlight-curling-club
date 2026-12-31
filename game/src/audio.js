// Procedural rink audio: granite rumble, stone click, brush hiss, score chime.
// No audio files; everything is synthesised with WebAudio on first input.
let context = null;
let muted = false;
let rumbleGain = null;
let brushGain = null;

function ensureContext() {
  if (context) return context;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  context = new AudioCtor();
  const noise = makeNoiseSource(context);
  const rumbleFilter = context.createBiquadFilter();
  rumbleFilter.type = 'lowpass';
  rumbleFilter.frequency.value = 220;
  rumbleGain = context.createGain();
  rumbleGain.gain.value = 0;
  noise.connect(rumbleFilter).connect(rumbleGain).connect(context.destination);
  const brushSource = makeNoiseSource(context);
  const brushFilter = context.createBiquadFilter();
  brushFilter.type = 'bandpass';
  brushFilter.frequency.value = 2600;
  brushFilter.Q.value = 0.7;
  brushGain = context.createGain();
  brushGain.gain.value = 0;
  brushSource.connect(brushFilter).connect(brushGain).connect(context.destination);
  return context;
}
function makeNoiseSource(ctx) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.start();
  return source;
}
export function unlockAudio() {
  const ctx = ensureContext();
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
export function toggleMute() {
  muted = !muted;
  if (muted) setRinkNoise(0, false);
  return muted;
}
export function isMuted() { return muted; }

// Called each frame with the fastest stone's speed and the sweeping state.
export function setRinkNoise(speed, sweeping) {
  if (!context || muted) return;
  const t = context.currentTime;
  rumbleGain.gain.setTargetAtTime(Math.min(0.16, speed / 2600), t, 0.08);
  brushGain.gain.setTargetAtTime(sweeping ? 0.07 : 0, t, 0.05);
}
export function playStoneClick(force) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1900 + Math.min(900, force * 3), ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(720, ctx.currentTime + 0.07);
  gain.gain.setValueAtTime(Math.min(0.32, 0.05 + force / 900), ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.11);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.12);
}
export function playScoreChime(points) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const notes = [523.25, 659.25, 783.99, 1046.5].slice(0, 1 + Math.min(3, points));
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + i * 0.13;
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.14, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.6);
  });
}
export function playWhistle() {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(2350, ctx.currentTime);
  gain.gain.setValueAtTime(0.05, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.3);
}
