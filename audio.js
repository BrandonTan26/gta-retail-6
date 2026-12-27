let actx = null;
let bgmStarted = false;
let bgmMuted = false;
let bgmTimer = null;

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

// Musik latar santai ala jalanan kota (loop Web Audio)
export function startBGM() {
  if (bgmStarted) return;
  bgmStarted = true;
  const ctx = getCtx();

  // Progresi nada santai (C - Am - F - G)
  const bassNotes = [130.81, 130.81, 110.0, 110.0, 87.31, 87.31, 98.0, 98.0];
  const melody = [523.25, 0, 440.0, 392.0, 349.23, 0, 392.0, 440.0, 523.25, 587.33, 523.25, 0, 392.0, 329.63, 392.0, 0];
  let step = 0;

  bgmTimer = setInterval(() => {
    if (bgmMuted || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    // Bass lembut
    const bOsc = ctx.createOscillator();
    const bGain = ctx.createGain();
    bOsc.type = 'triangle';
    bOsc.frequency.setValueAtTime(bassNotes[Math.floor(step / 2) % bassNotes.length], now);
    bGain.gain.setValueAtTime(0.055, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    bOsc.connect(bGain);
    bGain.connect(ctx.destination);
    bOsc.start(now);
    bOsc.stop(now + 0.38);

    // Melodi akustik/synth tipis
    const mFreq = melody[step % melody.length];
    if (mFreq > 0) {
      const mOsc = ctx.createOscillator();
      const mGain = ctx.createGain();
      mOsc.type = 'sine';
      mOsc.frequency.setValueAtTime(mFreq, now);
      mGain.gain.setValueAtTime(0.03, now);
      mGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      mOsc.connect(mGain);
      mGain.connect(ctx.destination);
      mOsc.start(now);
      mOsc.stop(now + 0.26);
    }

    // Ketukan ringan (hi-hat / snare tipis)
    if (step % 2 === 1) {
      const bufSize = ctx.sampleRate * 0.04;
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * 0.2;
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.03, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      noise.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
    }

    step++;
  }, 380);
}

export function toggleBGM() {
  bgmMuted = !bgmMuted;
  return !bgmMuted;
}
