let actx = null;
let bgmStarted = false;
let bgmMuted = false;

function getCtx() {
  if (!actx) {
    actx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (actx.state === 'suspended') {
    actx.resume().catch(() => {});
  }
  return actx;
}

export function playBeep() {
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1180, ctx.currentTime);
  gain.gain.setValueAtTime(0.12, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.15);
}

export function playPunch() {
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(160, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(42, ctx.currentTime + 0.16);
  gain.gain.setValueAtTime(0.28, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.17);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.18);
}

export function playSlash() {
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(520, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.14);
  gain.gain.setValueAtTime(0.14, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.16);
}

export function playGunshot() {
  const ctx = getCtx();
  const bufSize = ctx.sampleRate * 0.14;
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.22));
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buf;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.35, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
  noise.connect(gain);
  gain.connect(ctx.destination);
  noise.start();
}

export function playMotorStart() {
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(65, ctx.currentTime);
  osc.frequency.linearRampToValueAtTime(135, ctx.currentTime + 0.25);
  osc.frequency.linearRampToValueAtTime(88, ctx.currentTime + 0.45);
  gain.gain.setValueAtTime(0.09, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.52);
}

export function startBGM() {
  if (bgmStarted) return;
  bgmStarted = true;
  const ctx = getCtx();
  const bassNotes = [130.81, 130.81, 110.0, 110.0, 87.31, 87.31, 98.0, 98.0];
  const melody = [523.25, 0, 440.0, 392.0, 349.23, 0, 392.0, 440.0, 523.25, 587.33, 523.25, 0, 392.0, 329.63, 392.0, 0];
  let step = 0;

  setInterval(() => {
    if (bgmMuted || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    const bOsc = ctx.createOscillator();
    const bGain = ctx.createGain();
    bOsc.type = 'triangle';
    bOsc.frequency.setValueAtTime(bassNotes[Math.floor(step / 2) % bassNotes.length], now);
    bGain.gain.setValueAtTime(0.05, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    bOsc.connect(bGain);
    bGain.connect(ctx.destination);
    bOsc.start(now);
    bOsc.stop(now + 0.38);

    const mFreq = melody[step % melody.length];
    if (mFreq > 0) {
      const mOsc = ctx.createOscillator();
      const mGain = ctx.createGain();
      mOsc.type = 'sine';
      mOsc.frequency.setValueAtTime(mFreq, now);
      mGain.gain.setValueAtTime(0.025, now);
      mGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      mOsc.connect(mGain);
      mGain.connect(ctx.destination);
      mOsc.start(now);
      mOsc.stop(now + 0.26);
    }
    step++;
  }, 380);
}

export function toggleBGM() {
  bgmMuted = !bgmMuted;
  return !bgmMuted;
}
