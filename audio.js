let actx = null;
let bgmStarted = false;
let bgmMuted = false;
let engOsc = null;
let engGain = null;

function getCtx() {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  if (actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}

export function playStep() {
  const ctx = getCtx();
  const bufSize = Math.floor(ctx.sampleRate * 0.045);
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.3));
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 380;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.08, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);
  src.connect(f); f.connect(g); g.connect(ctx.destination);
  src.start();
}

export function updateEngine(active, speed = 0, isMotor = false) {
  if (!actx || actx.state !== 'running') return;
  if (active) {
    if (!engOsc) {
      engOsc = actx.createOscillator();
      engGain = actx.createGain();
      const f = actx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = isMotor ? 420 : 260;
      engOsc.type = 'sawtooth';
      engGain.gain.value = 0.035;
      engOsc.connect(f); f.connect(engGain); engGain.connect(actx.destination);
      engOsc.start();
    }
    const base = isMotor ? 68 : 44;
    engOsc.frequency.setTargetAtTime(base + speed * (isMotor ? 3.8 : 2.6), actx.currentTime, 0.08);
    engGain.gain.setTargetAtTime(speed > 0.5 ? 0.055 : 0.025, actx.currentTime, 0.1);
  } else if (engOsc) {
    engOsc.stop();
    engOsc.disconnect();
    engOsc = null;
    engGain = null;
  }
}

export function playBeep() {
  const ctx = getCtx();
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(1180, ctx.currentTime);
  g.gain.setValueAtTime(0.11, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
  o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.13);
}

export function playPunch() {
  const ctx = getCtx();
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(165, ctx.currentTime);
  o.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.15);
  g.gain.setValueAtTime(0.28, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
  o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.17);
}

export function playSlash() {
  const ctx = getCtx();
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(560, ctx.currentTime);
  o.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.14);
  g.gain.setValueAtTime(0.13, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
  o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.16);
}

export function playGunshot() {
  const ctx = getCtx();
  const bufSize = Math.floor(ctx.sampleRate * 0.14);
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.2));
  const src = ctx.createBufferSource(); src.buffer = buf;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.35, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
  src.connect(g); g.connect(ctx.destination); src.start();
}

export function playMotorStart() {
  const ctx = getCtx();
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(60, ctx.currentTime);
  o.frequency.linearRampToValueAtTime(140, ctx.currentTime + 0.22);
  o.frequency.linearRampToValueAtTime(85, ctx.currentTime + 0.45);
  g.gain.setValueAtTime(0.09, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.48);
  o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.5);
}

export function playHorn() {
  const ctx = getCtx();
  [370, 466].forEach((f) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f, ctx.currentTime);
    g.gain.setValueAtTime(0.045, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.26);
    o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.28);
  });
}

export function playTrainHorn() {
  const ctx = getCtx();
  [185, 233, 277].forEach((f) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f, ctx.currentTime);
    g.gain.setValueAtTime(0.038, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.92);
  });
}

export function playCrash() {
  const ctx = getCtx();
  const bufSize = Math.floor(ctx.sampleRate * 0.25);
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.28));
  const src = ctx.createBufferSource(); src.buffer = buf;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.3, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
  src.connect(g); g.connect(ctx.destination); src.start();
}

export function startBGM() {
  if (bgmStarted) return;
  bgmStarted = true;
  const ctx = getCtx();
  const bassSeq = [73.42, 0, 0, 73.42, 0, 87.31, 0, 98.0, 65.41, 0, 0, 65.41, 0, 73.42, 0, 82.41];
  let step = 0;
  setInterval(() => {
    if (bgmMuted || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const i = step % 16;
    if (i === 0 || i === 6 || i === 10) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.14);
      g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.22);
    }
    const bf = bassSeq[i];
    if (bf > 0) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(bf, t);
      g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.24);
    }
    step++;
  }, 168);
}

export function toggleBGM() {
  bgmMuted = !bgmMuted;
  return !bgmMuted;
}
