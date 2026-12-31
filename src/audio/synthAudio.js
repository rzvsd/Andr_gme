// WebAudio synth: music loops and SFX, ported from dev/audio-lab.html.
// Every generator takes (audioContext, destination) and nothing else.
// No DOM access at import time; nothing here creates an AudioContext.

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI note -> Hz

const noiseCache = new WeakMap();
function noiseBuffer(ctx) {
  let buf = noiseCache.get(ctx);
  if (buf) return buf;
  buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  noiseCache.set(ctx, buf);
  return buf;
}

function noise(ctx, dest, { t, dur, gain = 0.3, type = "highpass", from = 1000, to = from, q = 1 }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  if (to !== from) f.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  src.connect(f).connect(g).connect(dest);
  src.start(t);
  src.stop(t + dur + 0.05);
}

function tone(ctx, dest, { t, dur, type = "sine", from, to = from, gain = 0.2, attack = 0.002, curve = "exp" }) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(Math.max(20, from), t);
  if (to !== from) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0005, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  if (curve === "exp") g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  else g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + dur + 0.05);
  return o;
}

function crusher(ctx, amount = 30) {
  // soft-clip waveshaper for grit
  const ws = ctx.createWaveShaper();
  const n = 256;
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    c[i] = ((Math.PI + amount) * x) / (Math.PI + amount * Math.abs(x));
  }
  ws.curve = c;
  ws.oversample = "2x";
  return ws;
}

// Lookahead scheduler: calls onStep(stepIndex, time) for each step, 100 ms ahead.
function makeScheduler(ctx, stepSeconds, onStep) {
  let timer = null;
  let step = 0;
  let next = 0;
  return {
    start() {
      step = 0;
      next = ctx.currentTime + 0.05;
      timer = setInterval(() => {
        while (next < ctx.currentTime + 0.1) {
          onStep(step, next);
          step += 1;
          next += stepSeconds;
        }
      }, 25);
    },
    setStep(seconds) {
      stepSeconds = seconds;
    },
    stop() {
      clearInterval(timer);
      timer = null;
    },
  };
}

function stopAll(nodes) {
  for (const n of nodes) {
    try {
      n.stop();
    } catch {
      // Already stopped.
    }
  }
}

// ---------------------------------------------------------------------------
// MUSIC LOOP A — Dark Pulse. Drone + sub pulse at 90 bpm. 4-bar cycle.
// ---------------------------------------------------------------------------
export function createLoopA(ctx, destination) {
  const beat = 60 / 90;
  let nodes = [];
  const out = ctx.createGain();
  out.connect(destination);

  function startDrone() {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 220;
    lp.Q.value = 2;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.08;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 120;
    lfo.connect(lfoGain).connect(lp.frequency);
    const g = ctx.createGain();
    g.gain.value = 0.11;
    for (const [n, det] of [[33, -6], [33, 6], [40, 0], [45, 3]]) {
      // A1 A1 E2 A2
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = NOTE(n);
      o.detune.value = det;
      o.connect(lp);
      o.start();
      nodes.push(o);
    }
    lp.connect(g).connect(out);
    lfo.start();
    nodes.push(lfo);
  }

  const sched = makeScheduler(ctx, beat, (i, t) => {
    tone(ctx, out, { t, dur: 0.35, from: 60, to: 38, gain: 0.55 }); // sub thump every beat
    if (i % 2 === 1) tone(ctx, out, { t, dur: 0.12, from: 110, to: 55, gain: 0.12, type: "triangle" });
    if (i % 16 === 12) noise(ctx, out, { t, dur: beat * 4, gain: 0.08, type: "bandpass", from: 300, to: 1800, q: 2 });
    if (i % 8 === 0) {
      tone(ctx, out, { t, dur: beat * 2, from: NOTE(i % 16 === 0 ? 57 : 56), gain: 0.03, attack: 0.4, type: "triangle" });
    }
  });

  return {
    start() {
      startDrone();
      sched.start();
    },
    stop() {
      sched.stop();
      stopAll(nodes);
      nodes = [];
      out.disconnect();
    },
  };
}

// ---------------------------------------------------------------------------
// MUSIC LOOP C — Heartbeat Stalker. Lub-dub every 1.2 s, filtered pad, rare ping.
// { heartbeat: false } keeps only the pad (game-over variant).
// ---------------------------------------------------------------------------
// Seconds from heartbeat to heartbeat: as always, when the match can end, when one step can end it (config/closeMatch.js).
export const HEARTBEAT = Object.freeze([1.2, 0.92, 0.7]);
export function createLoopC(ctx, destination, { heartbeat = true } = {}) {
  const beat = HEARTBEAT[0];
  let nodes = [];
  const out = ctx.createGain();
  out.connect(destination);

  function startPad() {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 380;
    lp.Q.value = 1.5;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.05;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain).connect(lp.frequency);
    const g = ctx.createGain();
    g.gain.value = 0.07;
    for (const [n, det] of [[38, -4], [45, 4], [53, 0], [57, -3]]) {
      // D2 A2 F3 A3 (D minor)
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.value = NOTE(n);
      o.detune.value = det;
      o.connect(lp);
      o.start();
      nodes.push(o);
    }
    lp.connect(g).connect(out);
    lfo.start();
    nodes.push(lfo);
  }

  const sched = makeScheduler(ctx, beat, (i, t) => {
    tone(ctx, out, { t, dur: 0.22, from: 70, to: 38, gain: 0.6 }); // lub
    tone(ctx, out, { t: t + 0.2, dur: 0.18, from: 58, to: 34, gain: 0.4 }); // dub
    if (i % 4 === 3) {
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      let dest = out;
      if (pan) {
        pan.pan.value = Math.random() * 1.6 - 0.8;
        pan.connect(out);
        dest = pan;
      }
      tone(ctx, dest, { t: t + 0.6, dur: 1.4, from: NOTE(i % 8 === 7 ? 86 : 89), gain: 0.05, attack: 0.01 });
    }
    if (i % 8 === 6) noise(ctx, out, { t, dur: beat * 2, gain: 0.05, type: "bandpass", from: 200, to: 900, q: 3 });
  });

  return {
    start() {
      startPad();
      if (heartbeat) sched.start();
    },
    setTension: (level) => sched.setStep(HEARTBEAT[level] ?? beat), // from the next beat on
    stop() {
      sched.stop();
      stopAll(nodes);
      nodes = [];
      out.disconnect();
    },
  };
}

// ---------------------------------------------------------------------------
// SFX bus: dry + short feedback-delay "room" for a bit of space in the dark.
// Returns the node to play SFX into.
// ---------------------------------------------------------------------------
export function createSfxBus(ctx, destination) {
  const bus = ctx.createGain();
  bus.connect(destination);
  const delay = ctx.createDelay(0.5);
  delay.delayTime.value = 0.11;
  const fb = ctx.createGain();
  fb.gain.value = 0.3;
  const wet = ctx.createGain();
  wet.gain.value = 0.22;
  const damp = ctx.createBiquadFilter();
  damp.type = "lowpass";
  damp.frequency.value = 2500;
  bus.connect(delay);
  delay.connect(damp).connect(fb).connect(delay);
  damp.connect(wet).connect(destination);
  return bus;
}

// ---------------------------------------------------------------------------
// SFX SET. Layered: tone + noise + pitch envelope.
// ---------------------------------------------------------------------------
// A little higher or lower each time, so ten shots in a row do not sound like one recording.
const vary = (by = 0.06) => 1 + (Math.random() * 2 - 1) * by;

// A shot: a click, a short "pew" with a body under it, and a breath of air after it.
export function playSfxShoot(ctx, dest) {
  const t = ctx.currentTime;
  const v = vary();
  noise(ctx, dest, { t, dur: 0.018, gain: 0.22, from: 4200 });
  tone(ctx, dest, { t, dur: 0.1, type: "square", from: 1480 * v, to: 250 * v, gain: 0.1 });
  tone(ctx, dest, { t, dur: 0.11, type: "triangle", from: 760 * v, to: 130 * v, gain: 0.26 });
  tone(ctx, dest, { t, dur: 0.12, type: "sine", from: 190, to: 52, gain: 0.34 });
  noise(ctx, dest, { t: t + 0.01, dur: 0.16, gain: 0.1, type: "bandpass", from: 2400, to: 500, q: 0.8 });
}

// The player is hit: low, dull and rough.
export function playSfxHurt(ctx, dest) {
  const t = ctx.currentTime;
  const crush = crusher(ctx, 40);
  crush.connect(dest);
  tone(ctx, crush, { t, dur: 0.18, type: "sawtooth", from: 230, to: 46, gain: 0.26 });
  tone(ctx, dest, { t, dur: 0.2, type: "sine", from: 125, to: 36, gain: 0.5 });
  noise(ctx, dest, { t, dur: 0.14, gain: 0.3, type: "lowpass", from: 1800, to: 160 });
}

// The player hits: a hard knock with a bright bell in it. This is the sound of "yes".
export function playSfxHit(ctx, dest) {
  const t = ctx.currentTime;
  const v = vary(0.04);
  noise(ctx, dest, { t, dur: 0.025, gain: 0.3, from: 3000 });
  noise(ctx, dest, { t, dur: 0.1, gain: 0.28, type: "lowpass", from: 3200, to: 260 });
  tone(ctx, dest, { t, dur: 0.13, type: "sine", from: 210, to: 52, gain: 0.45 });
  tone(ctx, dest, { t, dur: 0.07, type: "square", from: 920 * v, to: 420 * v, gain: 0.09 });
  tone(ctx, dest, { t: t + 0.012, dur: 0.2, type: "triangle", from: 1568 * v, to: 1550 * v, gain: 0.13 });
  tone(ctx, dest, { t: t + 0.012, dur: 0.14, type: "sine", from: 2349 * v, to: 2330 * v, gain: 0.07 });
}

// A knockout: a deep boom that falls, a crackle, and pieces that rain down.
export function playSfxKill(ctx, dest) {
  const t = ctx.currentTime;
  noise(ctx, dest, { t, dur: 0.03, gain: 0.4, from: 2500 });
  tone(ctx, dest, { t, dur: 0.75, type: "sine", from: 120, to: 27, gain: 0.75, attack: 0.004 });
  noise(ctx, dest, { t, dur: 0.6, gain: 0.42, type: "lowpass", from: 5200, to: 110 });
  const crush = crusher(ctx, 60);
  crush.connect(dest);
  tone(ctx, crush, { t: t + 0.02, dur: 0.32, type: "sawtooth", from: 320, to: 38, gain: 0.18 });
  for (let k = 0; k < 6; k += 1) tone(ctx, dest, { t: t + 0.16 + k * 0.055 + Math.random() * 0.02, dur: 0.08, type: "triangle", from: (1500 - k * 130) * vary(0.12), to: 420, gain: 0.07 });
}

export function playSfxDodge(ctx, dest) {
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 6;
  bp.frequency.setValueAtTime(400, t);
  bp.frequency.exponentialRampToValueAtTime(3200, t + 0.12);
  bp.frequency.exponentialRampToValueAtTime(600, t + 0.28);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0005, t);
  g.gain.linearRampToValueAtTime(0.45, t + 0.1);
  g.gain.exponentialRampToValueAtTime(0.0005, t + 0.3);
  src.connect(bp).connect(g).connect(dest);
  src.start(t);
  src.stop(t + 0.35);
  tone(ctx, dest, { t, dur: 0.22, type: "sine", from: 320, to: 1100, gain: 0.06, attack: 0.05 });
}

export function playSfxJump(ctx, dest) {
  const t = ctx.currentTime;
  tone(ctx, dest, { t, dur: 0.16, type: "sine", from: 240, to: 640, gain: 0.18, attack: 0.01 });
  tone(ctx, dest, { t, dur: 0.14, type: "triangle", from: 480, to: 1280, gain: 0.06, attack: 0.01 });
  noise(ctx, dest, { t, dur: 0.03, gain: 0.12, from: 3000 });
}

export function playSfxClick(ctx, dest) {
  const t = ctx.currentTime;
  tone(ctx, dest, { t, dur: 0.035, type: "sine", from: 1900, to: 1500, gain: 0.18 });
  noise(ctx, dest, { t, dur: 0.012, gain: 0.2, from: 5000 });
}

// Menu family (A-17): one sine voice, same room. Confirm rises and is brighter (PLAY, RESUME,
// REMATCH); back falls and is duller (QUIT, MENU). Both under 200 ms.
export function playSfxConfirm(ctx, dest) {
  const t = ctx.currentTime;
  tone(ctx, dest, { t, dur: 0.07, type: "sine", from: 880, to: 900, gain: 0.16 });
  tone(ctx, dest, { t: t + 0.06, dur: 0.12, type: "sine", from: 1320, to: 1360, gain: 0.16 });
  tone(ctx, dest, { t: t + 0.06, dur: 0.1, type: "triangle", from: 2640, to: 2700, gain: 0.04 });
  noise(ctx, dest, { t, dur: 0.012, gain: 0.16, from: 5000 });
}

export function playSfxBack(ctx, dest) {
  const t = ctx.currentTime;
  tone(ctx, dest, { t, dur: 0.07, type: "sine", from: 990, to: 960, gain: 0.14 });
  tone(ctx, dest, { t: t + 0.06, dur: 0.12, type: "sine", from: 660, to: 600, gain: 0.14 });
}

// Map sounds (Phase 8, DD 4): one short voice per map event, each under 300 ms except the bell (about 1 s, capped).
export function playSfxLamp(ctx, dest) {
  const t = ctx.currentTime;
  noise(ctx, dest, { t, dur: 0.015, gain: 0.18, from: 4000 });
  tone(ctx, dest, { t: t + 0.01, dur: 0.22, type: "triangle", from: 120, to: 120, gain: 0.08, attack: 0.04 });
}
export function playSfxBounce(ctx, dest) {
  const t = ctx.currentTime;
  tone(ctx, dest, { t, dur: 0.18, type: "sine", from: 1800, to: 1500, gain: 0.14 });
  tone(ctx, dest, { t, dur: 0.12, type: "triangle", from: 3600, to: 3000, gain: 0.04 });
}
export function playSfxPierce(ctx, dest) {
  const t = ctx.currentTime;
  tone(ctx, dest, { t, dur: 0.12, type: "sine", from: 160, to: 60, gain: 0.35 });
  noise(ctx, dest, { t, dur: 0.08, gain: 0.25, type: "lowpass", from: 1200, to: 300 });
}
export function playSfxPlumb(ctx, dest) {
  const t = ctx.currentTime;
  tone(ctx, dest, { t, dur: 0.14, type: "sawtooth", from: 300, to: 2400, gain: 0.07 });
  tone(ctx, dest, { t, dur: 0.14, type: "sawtooth", from: 2400, to: 300, gain: 0.05 });
}
export function playSfxSprinkler(ctx, dest) {
  const t = ctx.currentTime;
  noise(ctx, dest, { t, dur: 0.28, gain: 0.2, type: "highpass", from: 5000, to: 3000 });
}
export function playSfxFizz(ctx, dest) {
  const t = ctx.currentTime;
  noise(ctx, dest, { t, dur: 0.25, gain: 0.16, type: "bandpass", from: 3000, to: 6000, q: 3 });
}
export function playSfxPop(ctx, dest) {
  const t = ctx.currentTime;
  noise(ctx, dest, { t, dur: 0.09, gain: 0.35, type: "lowpass", from: 3000, to: 400 });
  tone(ctx, dest, { t, dur: 0.08, type: "sine", from: 220, to: 70, gain: 0.25 });
}
export function playSfxBell(ctx, dest) {
  const t = ctx.currentTime;
  // A few inharmonic partials, long decay, kept quiet (volume capped).
  [[220, 0.12], [440, 0.06], [528, 0.05], [660, 0.03], [880, 0.02]].forEach(([f, g]) =>
    tone(ctx, dest, { t, dur: 1.0, type: "sine", from: f, to: f * 0.998, gain: g, attack: 0.003 }));
}
// Crash's glitch: a broken arcade voice, three wrong steps and a crackle. It comes a moment before he flips something.
export function playSfxGlitch(ctx, dest) {
  const t = ctx.currentTime;
  [[880, 0], [233, 0.07], [1244, 0.13], [185, 0.2]].forEach(([f, at]) => tone(ctx, dest, { t: t + at, dur: 0.06, type: "square", from: f, to: f, gain: 0.07, attack: 0.002, curve: "lin" }));
  noise(ctx, dest, { t, dur: 0.24, gain: 0.08, type: "bandpass", from: 5200, to: 1800, q: 4 });
}
// Somebody knocks from the other side of the glass: a dull, close blow with a little ring in it.
export function playSfxKnock(ctx, dest) {
  const t = ctx.currentTime;
  tone(ctx, dest, { t, dur: 0.16, type: "sine", from: 170, to: 92, gain: 0.42, attack: 0.002 });
  tone(ctx, dest, { t, dur: 0.3, type: "sine", from: 1420, to: 1400, gain: 0.025, attack: 0.002 });
  noise(ctx, dest, { t, dur: 0.05, gain: 0.16, type: "lowpass", from: 900, to: 300, q: 0.8 });
}
// An eye of Thorn's garden stares: a dry creak that rises.
export function playSfxStare(ctx, dest) {
  const t = ctx.currentTime;
  tone(ctx, dest, { t, dur: 0.24, type: "triangle", from: 190, to: 420, gain: 0.13, attack: 0.03 });
  tone(ctx, dest, { t: t + 0.03, dur: 0.2, type: "sawtooth", from: 95, to: 210, gain: 0.03, attack: 0.03 });
}
export function playSfxHonk(ctx, dest) {
  const t = ctx.currentTime;
  tone(ctx, dest, { t, dur: 0.26, type: "square", from: 330, to: 320, gain: 0.08, attack: 0.01, curve: "lin" });
  tone(ctx, dest, { t, dur: 0.26, type: "square", from: 415, to: 405, gain: 0.06, attack: 0.01, curve: "lin" });
}
export function playSfxSqueak(ctx, dest) {
  const t = ctx.currentTime;
  tone(ctx, dest, { t, dur: 0.12, type: "triangle", from: 1300, to: 2200, gain: 0.12, attack: 0.01 });
  tone(ctx, dest, { t: t + 0.12, dur: 0.1, type: "triangle", from: 2200, to: 1500, gain: 0.08 });
}
export function playSfxCuckoo(ctx, dest) {
  const t = ctx.currentTime;
  tone(ctx, dest, { t, dur: 0.12, type: "sine", from: 784, to: 784, gain: 0.14, attack: 0.01 });
  tone(ctx, dest, { t: t + 0.14, dur: 0.14, type: "sine", from: 622, to: 622, gain: 0.14, attack: 0.01 });
}
export function playSfxMug(ctx, dest) {
  const t = ctx.currentTime;
  for (let k = 0; k < 3; k += 1) tone(ctx, dest, { t: t + k * 0.07, dur: 0.06, type: "sine", from: 2600, to: 2400, gain: 0.06 });
}
export function playSfxChair(ctx, dest) {
  const t = ctx.currentTime;
  noise(ctx, dest, { t, dur: 0.28, gain: 0.18, type: "bandpass", from: 500, to: 300, q: 2 });
  tone(ctx, dest, { t, dur: 0.28, type: "triangle", from: 90, to: 70, gain: 0.08 });
}
export function playSfxClock(ctx, dest) {
  const t = ctx.currentTime;
  tone(ctx, dest, { t, dur: 0.28, type: "triangle", from: 500, to: 140, gain: 0.1 });
  noise(ctx, dest, { t, dur: 0.02, gain: 0.15, from: 3000 });
}

// The toys of the world maps (src/worlds/toys.js), and what the weapon says to the hand.
export function playSfxBoing(ctx, dest) {
  const t = ctx.currentTime;
  const v = vary(0.05);
  tone(ctx, dest, { t, dur: 0.09, type: "sine", from: 150 * v, to: 420 * v, gain: 0.34 });
  tone(ctx, dest, { t: t + 0.05, dur: 0.34, type: "sine", from: 300 * v, to: 760 * v, gain: 0.24, attack: 0.02 });
  tone(ctx, dest, { t: t + 0.05, dur: 0.26, type: "triangle", from: 600 * v, to: 1500 * v, gain: 0.06, attack: 0.02 });
}
export function playSfxDoor(ctx, dest) {
  const t = ctx.currentTime;
  tone(ctx, dest, { t, dur: 0.22, type: "sawtooth", from: 190, to: 330, gain: 0.05, attack: 0.03, curve: "lin" });
  noise(ctx, dest, { t: t + 0.05, dur: 0.24, gain: 0.16, type: "bandpass", from: 700, to: 2600, q: 1.4 });
  for (const [k, f] of [880, 1175, 1568].entries()) tone(ctx, dest, { t: t + 0.12 + k * 0.05, dur: 0.18, from: f, gain: 0.06 });
}
export function playSfxMunch(ctx, dest) {
  const t = ctx.currentTime;
  for (const at of [0, 0.07]) {
    noise(ctx, dest, { t: t + at, dur: 0.05, gain: 0.34, type: "lowpass", from: 2600 * vary(0.2), to: 500 });
    tone(ctx, dest, { t: t + at, dur: 0.06, type: "sine", from: 330 * vary(0.1), to: 140, gain: 0.22 });
  }
}
export function playSfxSizzle(ctx, dest) {
  const t = ctx.currentTime;
  noise(ctx, dest, { t, dur: 0.6, gain: 0.26, type: "highpass", from: 3200, to: 6800 });
  tone(ctx, dest, { t, dur: 0.3, type: "sine", from: 260, to: 1150, gain: 0.26, attack: 0.01 });
  tone(ctx, dest, { t, dur: 0.16, type: "sine", from: 120, to: 50, gain: 0.34 });
}
export function playSfxGust(ctx, dest) {
  const t = ctx.currentTime;
  for (const [at, f] of [[0, 420], [0.25, 620]]) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 1.6;
    bp.frequency.setValueAtTime(f, t + at);
    bp.frequency.linearRampToValueAtTime(f * 2.2, t + at + 0.6);
    bp.frequency.linearRampToValueAtTime(f, t + at + 1.3);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0005, t + at);
    g.gain.linearRampToValueAtTime(0.24, t + at + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0005, t + at + 1.4);
    src.connect(bp).connect(g).connect(dest);
    src.start(t + at);
    src.stop(t + at + 1.5);
  }
}
export function playSfxSplash(ctx, dest) {
  const t = ctx.currentTime;
  noise(ctx, dest, { t, dur: 0.18, gain: 0.2, type: "bandpass", from: 900, to: 300, q: 0.9 });
  for (let k = 0; k < 3; k += 1) tone(ctx, dest, { t: t + 0.04 + k * 0.05, dur: 0.07, type: "sine", from: 380 * vary(0.3), to: 900 * vary(0.2), gain: 0.09 });
}
export function playSfxTile(ctx, dest) {
  const t = ctx.currentTime;
  const f = [523, 587, 659, 784, 880][Math.floor(Math.random() * 5)];
  tone(ctx, dest, { t, dur: 0.09, type: "square", from: f, gain: 0.022 });
  tone(ctx, dest, { t, dur: 0.12, type: "sine", from: f * 2, gain: 0.03 });
}
export function playSfxWhee(ctx, dest) {
  const t = ctx.currentTime;
  tone(ctx, dest, { t, dur: 0.6, type: "sine", from: 1250, to: 420, gain: 0.14, attack: 0.04, curve: "lin" });
  noise(ctx, dest, { t, dur: 0.7, gain: 0.12, type: "bandpass", from: 1200, to: 3400, q: 0.8 });
}
export function playSfxRumble(ctx, dest) {
  const t = ctx.currentTime;
  noise(ctx, dest, { t, dur: 1.6, gain: 0.5, type: "lowpass", from: 90, to: 260 });
  for (const at of [0, 0.42, 0.84]) tone(ctx, dest, { t: t + at, dur: 0.26, type: "triangle", from: 330, to: 440, gain: 0.13, attack: 0.02, curve: "lin" });
}
export function playSfxFall(ctx, dest) {
  const t = ctx.currentTime;
  tone(ctx, dest, { t, dur: 0.5, type: "sine", from: 1400, to: 300, gain: 0.16, attack: 0.02 });
  tone(ctx, dest, { t: t + 0.5, dur: 0.14, type: "sine", from: 300, to: 620, gain: 0.2 });
}
// A press on an empty clip, and the clip that is full again.
export function playSfxDry(ctx, dest) {
  const t = ctx.currentTime;
  noise(ctx, dest, { t, dur: 0.015, gain: 0.2, from: 3500 });
  tone(ctx, dest, { t, dur: 0.05, type: "square", from: 240, to: 170, gain: 0.07 });
}
export function playSfxReloaded(ctx, dest) {
  const t = ctx.currentTime;
  for (const [k, f] of [660, 880, 1320].entries()) {
    noise(ctx, dest, { t: t + k * 0.055, dur: 0.012, gain: 0.14, from: 4000 });
    tone(ctx, dest, { t: t + k * 0.055, dur: k === 2 ? 0.16 : 0.05, type: "triangle", from: f, gain: 0.14 });
  }
}
export function playSfxGo(ctx, dest) {
  const t = ctx.currentTime;
  for (const [f, g] of [[523, 0.16], [784, 0.13], [1047, 0.1]]) tone(ctx, dest, { t, dur: 0.34, type: "triangle", from: f, gain: g, attack: 0.006 });
  noise(ctx, dest, { t, dur: 0.12, gain: 0.12, from: 2600 });
}
export function playSfxPickup(ctx, dest) {
  const t = ctx.currentTime;
  for (const [k, f] of [587, 880, 1175].entries()) tone(ctx, dest, { t: t + k * 0.05, dur: 0.14, type: "triangle", from: f, gain: 0.17 });
  noise(ctx, dest, { t: t + 0.02, dur: 0.05, gain: 0.16, type: "bandpass", from: 2400, q: 2 });
}
// After a knockout: three steps up for the player, two down for the robot.
export function playSfxPoint(ctx, dest, wait = 0) {
  const t = ctx.currentTime + wait;
  for (const [k, f] of [659, 784, 1047].entries()) {
    tone(ctx, dest, { t: t + k * 0.09, dur: k === 2 ? 0.45 : 0.14, type: "triangle", from: f, gain: 0.2 });
    tone(ctx, dest, { t: t + k * 0.09, dur: k === 2 ? 0.35 : 0.1, type: "square", from: f, gain: 0.035 });
  }
}
export function playSfxLostPoint(ctx, dest, wait = 0) {
  const t = ctx.currentTime + wait;
  for (const [k, f] of [392, 311].entries()) tone(ctx, dest, { t: t + k * 0.16, dur: 0.3, type: "triangle", from: f, to: f * 0.94, gain: 0.2 });
}

// Hero voices (DDC 6, names in dots/family `sounds`): short, and all at one peak gain, so a creature is never easier
// to hear than another. The layers of a preset sound together and their gains add up to VOICE_PEAK. `boost` gives back
// what the filter of a noise takes away, or what a short or soft tone lacks, so the loudest 50 ms of every voice lie
// inside 3 dB (harness/evidence/T-210). `wait` (s) lets a voice start after another sound.
export const VOICE_PEAK = 0.4;
const voice = (...layers) => (ctx, dest, wait = 0) => {
  const t = ctx.currentTime + wait;
  for (const { part, boost, filter, at = 0, ...layer } of layers) {
    const sound = { ...layer, t: t + at, gain: part * VOICE_PEAK };
    const lift = ctx.createGain();
    lift.gain.value = boost ?? 1;
    lift.connect(dest);
    if (!filter) tone(ctx, lift, sound);
    else noise(ctx, lift, { ...sound, type: filter });
  }
};
const VOICES = {
  puff: voice({ part: 1, boost: 3.6, filter: "bandpass", from: 900, to: 380, q: 0.8, dur: 0.16 }),
  gutter: voice({ part: 0.6, boost: 4.8, filter: "lowpass", from: 900, to: 160, dur: 0.2 }, { part: 0.4, type: "triangle", from: 190, to: 90, dur: 0.18 }),
  pop: voice({ part: 0.7, boost: 1.2, from: 260, to: 120, dur: 0.12 }, { part: 0.3, boost: 3.6, filter: "lowpass", from: 1400, to: 400, dur: 0.05 }),
  hiss: voice({ part: 1, boost: 0.65, filter: "highpass", from: 4200, to: 6500, dur: 0.4 }),
  tink: voice({ part: 0.7, from: 2500, to: 2420, dur: 0.16 }, { part: 0.3, from: 4100, to: 4000, dur: 0.09 }),
  buzz: voice({ part: 0.7, boost: 1.2, type: "sawtooth", from: 118, to: 62, dur: 0.3 }, { part: 0.3, boost: 1.2, type: "square", from: 236, to: 124, dur: 0.24 }),
  bong: voice({ part: 0.7, boost: 0.88, from: 196, to: 174, dur: 0.24 }, { part: 0.3, boost: 0.88, type: "triangle", from: 415, to: 370, dur: 0.18 }),
  clank: voice({ part: 0.45, boost: 1.1, type: "square", from: 620, to: 560, dur: 0.16 }, { part: 0.3, type: "triangle", from: 1490, to: 1430, dur: 0.22 }, { part: 0.25, boost: 1.3, filter: "highpass", from: 2600, dur: 0.04 }),
  creak: voice({ part: 0.7, boost: 0.8, type: "sawtooth", from: 150, to: 330, dur: 0.38, attack: 0.04, curve: "lin" }, { part: 0.3, boost: 2, filter: "bandpass", from: 700, to: 1500, q: 2, dur: 0.36 }),
  scratch: voice({ part: 1, boost: 2.8, filter: "bandpass", from: 2200, to: 5200, q: 0.9, dur: 0.12 }),
  fizz: voice({ part: 1, boost: 1.7, filter: "bandpass", from: 5200, to: 3400, q: 1.4, dur: 0.26 }),
  rustle: voice({ part: 0.55, boost: 4.6, filter: "bandpass", from: 1500, to: 3400, q: 0.7, dur: 0.15 }, { part: 0.45, boost: 4.6, filter: "lowpass", from: 700, to: 300, dur: 0.11 }),
  chirp: voice({ part: 0.75, from: 1500, to: 3300, dur: 0.12, attack: 0.012 }, { part: 0.25, type: "triangle", from: 3000, to: 2300, dur: 0.16 }),
  chime: voice({ part: 0.5, from: 1318, to: 1316, dur: 0.34 }, { part: 0.3, from: 1976, to: 1973, dur: 0.28 }, { part: 0.2, from: 3520, to: 3515, dur: 0.18 }),
  ring: voice({ part: 0.6, from: 1760, to: 1640, dur: 0.22 }, { part: 0.4, from: 2793, to: 2620, dur: 0.14 }),
  squeak: voice({ part: 0.7, type: "triangle", from: 900, to: 1750, dur: 0.13, attack: 0.01 }, { part: 0.3, from: 1800, to: 900, dur: 0.18 }),
  squelch: voice({ part: 0.6, boost: 1.2, from: 340, to: 95, dur: 0.15 }, { part: 0.4, boost: 3.6, filter: "lowpass", from: 500, to: 1600, q: 4, dur: 0.12 }),
  thud: voice({ part: 0.75, from: 120, to: 44, dur: 0.18 }, { part: 0.25, boost: 4, filter: "lowpass", from: 420, to: 90, dur: 0.08 }),
  click: voice({ part: 0.6, boost: 1.6, type: "square", from: 1250, to: 880, dur: 0.06 }, { part: 0.4, boost: 4, filter: "bandpass", from: 3200, q: 1.5, dur: 0.03 }),
  tap: voice({ part: 0.7, boost: 1.5, type: "triangle", from: 520, to: 300, dur: 0.1 }, { part: 0.3, boost: 4, filter: "lowpass", from: 1800, to: 500, dur: 0.04 }),
  pat: voice({ part: 0.55, boost: 1.5, from: 210, to: 130, dur: 0.1 }, { part: 0.45, boost: 4.6, filter: "lowpass", from: 800, to: 260, dur: 0.08 }),
  tick: voice({ part: 0.65, boost: 2.3, type: "triangle", from: 2100, to: 1700, dur: 0.05 }, { part: 0.35, boost: 4.6, filter: "bandpass", from: 5600, q: 2, dur: 0.025 }),
  clink: voice({ part: 0.6, boost: 1.15, from: 3150, to: 3110, dur: 0.12 }, { part: 0.4, boost: 1.4, from: 170, to: 80, dur: 0.07 }),
  pfft: voice({ part: 0.7, boost: 4, filter: "bandpass", from: 2600, to: 1100, q: 1.1, dur: 0.1 }, { part: 0.3, boost: 1.8, type: "triangle", from: 420, to: 230, dur: 0.08 }),
  bloop: voice({ part: 0.6, boost: 1.75, type: "triangle", from: 140, to: 290, dur: 0.11 }, { part: 0.4, boost: 4.4, filter: "lowpass", from: 700, to: 200, dur: 0.06 }),
  donk: voice({ part: 0.5, boost: 1.3, type: "square", from: 230, to: 205, dur: 0.09 }, { part: 0.3, boost: 1.1, type: "triangle", from: 690, to: 660, dur: 0.14 }, { part: 0.2, boost: 3.3, filter: "bandpass", from: 1300, q: 3, dur: 0.03 }),
  wilt: voice({ part: 0.7, boost: 0.74, from: 1800, to: 260, dur: 0.34 }, { part: 0.3, boost: 0.74, type: "triangle", from: 900, to: 130, dur: 0.3 }),
  wheeze: voice({ part: 0.7, boost: 2.5, filter: "bandpass", from: 1400, to: 250, q: 0.9, dur: 0.45 }, { part: 0.3, boost: 1.25, type: "triangle", from: 300, to: 90, dur: 0.4 }),
};

// The superpowers (tower/powerMoves.js), a full POWER ring, a coin and a bought upgrade. `at`: seconds after the start.
const POWER_SOUNDS = {
  power_dot: voice({ part: 0.6, from: 420, to: 940, dur: 0.4, attack: 0.03 }, { part: 0.4, type: "triangle", from: 1260, to: 1880, dur: 0.5, at: 0.06, attack: 0.03 }),
  power_clunk: voice({ part: 0.3, boost: 2, filter: "bandpass", from: 500, to: 1800, q: 0.8, dur: 0.25 }, { part: 0.7, from: 130, to: 40, dur: 0.4, at: 0.3 }, { part: 0.3, boost: 4, filter: "lowpass", from: 700, to: 80, dur: 0.3, at: 0.3 }),
  power_zip: voice({ part: 0.6, boost: 3, filter: "bandpass", from: 700, to: 5200, q: 0.9, dur: 0.34 }, { part: 0.4, from: 420, to: 1700, dur: 0.3 }),
  power_hoop: voice({ part: 0.5, from: 990, to: 740, dur: 0.5 }, { part: 0.3, from: 1485, to: 1110, dur: 0.42 }, { part: 0.2, boost: 2, filter: "bandpass", from: 1200, to: 2600, q: 2, dur: 0.4 }),
  power_nap: voice({ part: 0.5, from: 784, to: 780, dur: 0.3 }, { part: 0.5, from: 659, to: 655, dur: 0.34, at: 0.2 }, { part: 0.5, from: 523, to: 500, dur: 0.6, at: 0.4 }),
  power_nova: voice(...[1047, 1319, 1568, 2093, 2637].map((f, i) => ({ part: 0.5, type: i % 2 ? "triangle" : "sine", from: f, to: f * 1.02, dur: 0.16, at: i * 0.05 }))),
  power_ray: voice(...[392, 523, 659, 784].map((f, i) => ({ part: 0.25, type: "triangle", from: f, to: f, dur: 0.75 - i * 0.08, at: i * 0.07, attack: 0.05 }))),
  power_gulp: voice({ part: 0.7, from: 240, to: 48, dur: 0.6, attack: 0.03 }, { part: 0.3, boost: 3, filter: "lowpass", from: 1400, to: 120, dur: 0.6 }),
  power_mochi: voice({ part: 0.4, boost: 3, filter: "bandpass", from: 2600, to: 900, q: 1.2, dur: 0.16 }, ...[392, 494, 587, 740].map((f, i) => ({ part: 0.45, type: "triangle", from: f, to: f * 1.12, dur: 0.13, at: 0.14 + i * 0.07 }))),
  power_hush: voice({ part: 0.5, from: 880, to: 220, dur: 0.5, attack: 0.02 }, { part: 0.3, from: 1319, to: 330, dur: 0.5, at: 0.04 }, { part: 0.25, boost: 2, filter: "lowpass", from: 900, to: 120, dur: 0.5 }),
  power_bite: voice(...[0, 0.09, 0.18, 0.27].map((at) => ({ part: 0.35, type: "square", from: 1500, to: 900, dur: 0.03, at })), { part: 0.6, from: 300, to: 90, dur: 0.14, at: 0.4 }, { part: 0.3, boost: 2, filter: "bandpass", from: 2400, to: 900, q: 1.2, dur: 0.08, at: 0.4 }),
  power_ready: voice({ part: 0.4, from: 1047, to: 1047, dur: 0.14 }, { part: 0.4, from: 1568, to: 1568, dur: 0.24, at: 0.09 }),
  pod_open: voice({ part: 0.3, type: "sine", from: 320, to: 760, dur: 0.16 }, { part: 0.25, type: "triangle", from: 1180, to: 1180, dur: 0.14, at: 0.1 }),
  pod_locked: voice({ part: 0.3, type: "triangle", from: 300, to: 210, dur: 0.12 }),
  coin: voice({ part: 0.3, type: "triangle", from: 1976, to: 1976, dur: 0.07 }, { part: 0.35, type: "triangle", from: 2637, to: 2637, dur: 0.22, at: 0.06 }),
  upgrade: voice(...[523, 659, 784, 1047].map((f, i) => ({ part: 0.4, type: "triangle", from: f, to: f, dur: 0.2 + i * 0.05, at: i * 0.07 }))),
};

export const SFX = Object.freeze({
  shoot: playSfxShoot,
  hit: playSfxHit,
  hurt: playSfxHurt,
  kill: playSfxKill,
  dodge: playSfxDodge,
  jump: playSfxJump,
  click: playSfxClick,
  confirm: playSfxConfirm,
  back: playSfxBack,
  lamp: playSfxLamp,
  bounce: playSfxBounce,
  pierce: playSfxPierce,
  plumb: playSfxPlumb,
  sprinkler: playSfxSprinkler,
  fizz: playSfxFizz,
  pop: playSfxPop,
  bell: playSfxBell,
  glitch: playSfxGlitch,
  knock: playSfxKnock,
  stare: playSfxStare,
  honk: playSfxHonk,
  squeak: playSfxSqueak,
  cuckoo: playSfxCuckoo,
  mug: playSfxMug,
  chair: playSfxChair,
  clock: playSfxClock,
  boing: playSfxBoing,
  door: playSfxDoor,
  munch: playSfxMunch,
  sizzle: playSfxSizzle,
  gust: playSfxGust,
  splash: playSfxSplash,
  tile: playSfxTile,
  whee: playSfxWhee,
  rumble: playSfxRumble,
  fall: playSfxFall,
  dry: playSfxDry,
  reloaded: playSfxReloaded,
  go: playSfxGo,
  pickup: playSfxPickup,
  point: playSfxPoint,
  lost_point: playSfxLostPoint,
  ...POWER_SOUNDS,
  ...Object.fromEntries(Object.entries(VOICES).map(([name, play]) => [`voice_${name}`, play])),
});
