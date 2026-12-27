let actx = null;
let bgmStarted = false;
let bgmMuted = false;

function getCtx() {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  if (actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}

export function playBeep() {
  const ctx = getCtx();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(1180, ctx.currentTime);
  g.gain.setValueAtTime(0.11, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
  o.connect(g); g.connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + 0.13);
}

export function playPunch() {
  const ctx = getCtx();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(165, ctx.currentTime);
  o.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.15);
  g.gain.setValueAtTime(0.3, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
  o.connect(g); g.connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + 0.17);
}

export function playSlash() {
  const ctx = getCtx();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(560, ctx.currentTime);
  o.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.14);
  g.gain.setValueAtTime(0.13, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
  o.connect(g); g.connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + 0.16);
}

export function playGunshot() {
  const ctx = getCtx();
  const bufSize = ctx.sampleRate * 0.15;
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.2));
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.38, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
  src.connect(g); g.connect(ctx.destination);
  src.start();
}

export function playMotorStart() {
  const ctx = getCtx();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(60, ctx.currentTime);
  o.frequency.linearRampToValueAtTime(140, ctx.currentTime + 0.22);
  o.frequency.linearRampToValueAtTime(85, ctx.currentTime + 0.45);
  g.gain.setValueAtTime(0.09, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.48);
  o.connect(g); g.connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + 0.5);
}

export function playHorn() {
  const ctx = getCtx();
  [370, 466].forEach((f) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f, ctx.currentTime);
    g.gain.setValueAtTime(0.045, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.26);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.28);
  });
}

export function playTrainHorn() {
  const ctx = getCtx();
  [185, 233, 277].forEach((f) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f, ctx.currentTime);
    g.gain.setValueAtTime(0.038, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.92);
  });
}

export function playCrash() {
  const ctx = getCtx();
  const bufSize = ctx.sampleRate * 0.28;
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.28));
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.32, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
  src.connect(g); g.connect(ctx.destination);
  src.start();
}

function playKick(ctx, t) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(145, t);
  o.frequency.exponentialRampToValueAtTime(38, t + 0.14);
  g.gain.setValueAtTime(0.24, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
  o.connect(g); g.connect(ctx.destination);
  o.start(t); o.stop(t + 0.24);
}

function playSnare(ctx, t) {
  const bufSize = Math.floor(ctx.sampleRate * 0.1);
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.25));
  const n = ctx.createBufferSource();
  n.buffer = buf;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.11, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
  n.connect(g); g.connect(ctx.destination);
  n.start(t);
}

function playHat(ctx, t) {
  const bufSize = Math.floor(ctx.sampleRate * 0.03);
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) d[i] = (Math.random() * 2 - 1) * 0.4;
  const n = ctx.createBufferSource();
  n.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'highpass'; f.frequency.value = 6500;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.032, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
  n.connect(f); f.connect(g); g.connect(ctx.destination);
  n.start(t);
}

// BGM Beat Hip-Hop / G-Funk ala GTA San Andreas (92 BPM)
export function startBGM() {
  if (bgmStarted) return;
  bgmStarted = true;
  const ctx = getCtx();
  const bassSeq = [
    73.42, 0, 0, 73.42, 0, 87.31, 0, 98.0,
    65.41, 0, 0, 65.41, 0, 73.42, 0, 82.41,
  ];
  const leadSeq = [
    587.33, 0, 0, 698.46, 0, 659.25, 587.33, 0,
    523.25, 0, 0, 587.33, 0, 440.0, 0, 0,
  ];
  const chords = [
    [293.66, 349.23, 440.0], // Dm
    [261.63, 329.63, 392.0], // C
  ];
  let step = 0;

  setInterval(() => {
    if (bgmMuted || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const i = step % 16;

    // Drum groove
    if (i === 0 || i === 6 || i === 10) playKick(ctx, t);
    if (i === 4 || i === 12) playSnare(ctx, t);
    if (i % 2 === 0 || i === 15) playHat(ctx, t);

    // Sub bass funk
    const bf = bassSeq[i];
    if (bf > 0) {
      const o = ctx.createOscillator();
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(bf, t);
      f.type = 'lowpass'; f.frequency.setValueAtTime(340, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      o.connect(f); f.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.26);
    }

    // Chord stabs tiap bar
    if (i === 0 || i === 8) {
      chords[i === 0 ? 0 : 1].forEach((cf) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(cf, t);
        g.gain.setValueAtTime(0.025, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.48);
      });
    }

    // Lead whistle G-funk
    const lf = leadSeq[i];
    if (lf > 0) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(lf, t);
      g.gain.setValueAtTime(0.024, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.3);
    }

    step++;
  }, 163);
}

export function toggleBGM() {
  bgmMuted = !bgmMuted;
  return !bgmMuted;
}
