/**
 * Cute, kid-friendly Web Audio API sound effects (100% offline, zero external files).
 */
let audioCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playCorrectSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 -> E5 -> G5 -> C6 bright sparkle
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + i * 0.065);
    gain.gain.setValueAtTime(0.001, now + i * 0.065);
    gain.gain.exponentialRampToValueAtTime(0.18, now + i * 0.065 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.065);
    osc.stop(now + i * 0.065 + 0.26);
  });
}

export function playWrongSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Funny cartoon "uh-oh / boing-wah" two-step downward slide
  const steps = [
    { start: 330, end: 270, t: 0, dur: 0.16 },
    { start: 255, end: 175, t: 0.18, dur: 0.28 },
  ];
  steps.forEach((s) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(s.start, now + s.t);
    osc.frequency.exponentialRampToValueAtTime(s.end, now + s.t + s.dur);
    gain.gain.setValueAtTime(0.001, now + s.t);
    gain.gain.linearRampToValueAtTime(0.09, now + s.t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + s.t + s.dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + s.t);
    osc.stop(now + s.t + s.dur + 0.02);
  });
}

let victoryVoiceAudio = null;

export function playVictoryVoice() {
  if (typeof window === 'undefined') return;
  try {
    if (!victoryVoiceAudio) {
      victoryVoiceAudio = new Audio('/audio/win-2.wav');
      victoryVoiceAudio.volume = 0.95;
    }
    victoryVoiceAudio.currentTime = 0;
    victoryVoiceAudio.play().catch(() => {});
  } catch {
    // ignore autoplay restriction
  }
}

export function playVictoryFanfare() {
  // Play Astro-Cai's real studio-generated cute cheering voice ("Woof! Wow! You win! Bravo! Good job! Excellent!")
  playVictoryVoice();
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Soft sparkly background victory chime beneath Astro-Cai's cheer
  const melody = [
    { f: 523.25, t: 0.0, d: 0.14 },
    { f: 659.25, t: 0.12, d: 0.14 },
    { f: 783.99, t: 0.24, d: 0.14 },
    { f: 1046.5, t: 0.38, d: 0.42 },
  ];
  melody.forEach((n) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(n.f, now + n.t);
    gain.gain.setValueAtTime(0.001, now + n.t);
    gain.gain.exponentialRampToValueAtTime(0.11, now + n.t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + n.t);
    osc.stop(now + n.t + n.d + 0.03);
  });
}

export function playBingoSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Dramatic whoosh + bright sparkling "BINGO!" chord!
  const notes = [587.33, 880.0, 1174.66, 1760.0];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + i * 0.045);
    gain.gain.setValueAtTime(0.001, now + i * 0.045);
    gain.gain.exponentialRampToValueAtTime(0.22, now + i * 0.045 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.045);
    osc.stop(now + i * 0.045 + 0.48);
  });
}

export function playCollectSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(660, now);
  osc.frequency.exponentialRampToValueAtTime(1320, now + 0.12);
  gain.gain.setValueAtTime(0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.18);
}

export function playHitSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(160, now);
  osc.frequency.exponentialRampToValueAtTime(55, now + 0.22);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.26);
}

/**
 * Sleek, quiet Star Wars-style Hyperspace Warp "Shwooooosh~" (1.45s)
 * — matches the full 1.5s Naked-Eye 3D planet breakout with a smooth lightspeed jump feel!
 */
export function playCinemaBurstSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.value = 0.13; // Tasteful, quiet, high-tech
  master.connect(ctx.destination);

  // 1. Extended 1.45s silky hyperspace warp whoosh
  const dur = 1.48;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buf;

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 2.6;
  bp.frequency.setValueAtTime(220, now);
  bp.frequency.exponentialRampToValueAtTime(3200, now + 0.62);
  bp.frequency.exponentialRampToValueAtTime(520, now + 1.42);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.0001, now);
  nGain.gain.linearRampToValueAtTime(0.58, now + 0.28);
  nGain.gain.linearRampToValueAtTime(0.45, now + 0.72);
  nGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);

  noise.connect(bp);
  bp.connect(nGain);
  nGain.connect(master);
  noise.start(now);
  noise.stop(now + dur);

  // 2. Classic sci-fi twin-harmonic hyperspace engine glide (smooth lightspeed jump!)
  [
    { fStart: 145, fPeak: 580, fEnd: 440, amp: 0.28 },
    { fStart: 218, fPeak: 870, fEnd: 660, amp: 0.18 },
    { fStart: 440, fPeak: 1320, fEnd: 990, amp: 0.10 },
  ].forEach((voice, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = i === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(voice.fStart, now);
    osc.frequency.exponentialRampToValueAtTime(voice.fPeak, now + 0.65);
    osc.frequency.exponentialRampToValueAtTime(voice.fEnd, now + 1.4);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(voice.amp, now + 0.24);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.42);

    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 1.46);
  });
}
