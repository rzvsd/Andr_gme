// The sound of the intro film: music and noises, made from nothing but oscillators and noise, like the game's own sound
// (src/audio/synthAudio.js). It is rendered off-line into one buffer, so it is the same on every machine.
// Every cue hangs on the film's clock (T in smile.js), so the sound follows when a moment moves.
//   The music tells the story too. The six worlds wake on the six notes of a little tune. Gulp hums it at his glass, and
//   the glass hums along, a bit lower. When he stops, the glass goes on alone, slightly too slow. It is the tune he is
//   still humming on the path that night, while something above already plays it. Under the title it asks once more.
import { T } from "./smile.js";

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const D2 = 38, D3 = 50, A3 = 57, D4 = 62, F4 = 65, Fs4 = 66, A4 = 69, D5 = 74, E5 = 76, F5 = 77, Fs5 = 78, G5 = 79, A5 = 81, Bb5 = 82, B5 = 83, Cs5 = 73, D6 = 86, Fs6 = 90;

function seeded(seed) { let k = seed; return () => { k = (k * 16807) % 2147483647; return k / 2147483647; }; }

export async function renderScore(duration, sampleRate = 48000) {
  const ctx = new OfflineAudioContext(2, Math.ceil(duration * sampleRate), sampleRate);
  const rnd = seeded(77);

  // ---- the room: one long soft echo, and the way out ----
  const master = ctx.createGain();
  master.gain.value = 0.85;
  const squeeze = ctx.createDynamicsCompressor();
  squeeze.threshold.value = -12; squeeze.knee.value = 10; squeeze.ratio.value = 3; squeeze.attack.value = 0.008; squeeze.release.value = 0.3;
  master.connect(squeeze).connect(ctx.destination);
  const room = ctx.createConvolver();
  const tail = ctx.createBuffer(2, Math.ceil(3.4 * sampleRate), sampleRate);
  for (let c = 0; c < 2; c += 1) {
    const d = tail.getChannelData(c);
    let low = 0;
    for (let i = 0; i < d.length; i += 1) { const t = i / sampleRate; low += 0.22 * ((rnd() * 2 - 1) - low); d[i] = low * Math.exp(-t * 2.1) * Math.min(1, t * 60) * 1.6; }
  }
  room.buffer = tail;
  const roomIn = ctx.createGain();
  roomIn.connect(room).connect(master);
  const noiseBuf = ctx.createBuffer(1, sampleRate * 3, sampleRate);
  { const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i += 1) d[i] = rnd() * 2 - 1; }

  // a way into the mix: where (left -1 .. right 1), how much echo
  function bus(pan = 0, echo = 0.3, level = 1) {
    const g = ctx.createGain(); g.gain.value = level;
    const p = ctx.createStereoPanner(); p.pan.value = pan;
    const e = ctx.createGain(); e.gain.value = echo;
    g.connect(p); p.connect(master); p.connect(e); e.connect(roomIn);
    return g;
  }
  const line = (param, points) => { param.setValueAtTime(points[0][1], Math.max(0, points[0][0])); for (const [t, v] of points.slice(1)) param.linearRampToValueAtTime(v, Math.max(0, t)); };
  function osc(type, freq, t, dur, dest, gainPoints, detune = 0) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.detune.value = detune;
    const g = ctx.createGain(); g.gain.value = 0; line(g.gain, gainPoints);
    o.connect(g).connect(dest); o.start(Math.max(0, t)); o.stop(t + dur + 0.05);
    return o;
  }
  function hiss(t, dur, dest, { type = "bandpass", from = 1000, to = from, q = 1, gainPoints, offset = 0 }) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(from, Math.max(0, t)); if (to !== from) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain(); g.gain.value = 0; line(g.gain, gainPoints);
    src.connect(f).connect(g).connect(dest); src.start(Math.max(0, t), offset); src.stop(t + dur + 0.05);
  }

  // ---- the instruments ----
  const boxOut = bus(0.12, 0.5), darkOut = bus(-0.25, 0.7), padOut = bus(0, 0.35), lowOut = bus(0, 0.12), glassOut = bus(0.2, 0.8), hitOut = bus(0, 0.35);
  // the music box: a small clear bell
  function box(t, midi, gain = 0.16, long = 1.7, dest = boxOut) {
    const f = hz(midi);
    osc("sine", f, t, long, dest, [[t, 0], [t + 0.004, gain], [t + 0.12, gain * 0.5], [t + long, 0]]);
    osc("sine", f * 2.003, t, long * 0.6, dest, [[t, 0], [t + 0.003, gain * 0.4], [t + long * 0.6, 0]]);
    osc("sine", f * 5.4, t, 0.12, dest, [[t, 0], [t + 0.002, gain * 0.16], [t + 0.12, 0]]);
  }
  // the same tune as the glass sings it: lower, duller, a little out of tune
  function dark(t, midi, gain = 0.14, long = 2.2) {
    const f = hz(midi - 12);
    osc("triangle", f, t, long, darkOut, [[t, 0], [t + 0.02, gain], [t + long, 0]], -18);
    osc("sine", f * 2, t, long, darkOut, [[t, 0], [t + 0.03, gain * 0.35], [t + long, 0]], 14);
  }
  // soft strings under it all
  function pad(t, dur, notes, gain = 0.05, bright = 900, dest = padOut) {
    const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.Q.value = 0.5;
    line(f.frequency, [[t, bright * 0.5], [t + dur * 0.5, bright], [t + dur, bright * 0.45]]);
    f.connect(dest);
    for (const n of notes) for (const cents of [-7, 6]) osc("sawtooth", hz(n), t, dur, f, [[t, 0], [t + Math.min(1.1, dur * 0.4), gain], [t + dur - Math.min(1.2, dur * 0.4), gain], [t + dur, 0]], cents);
  }
  const drone = (t, dur, midi, gain = 0.11) => {
    // made to be heard on a phone's small speaker: most of it sits above 150 Hz
    const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 480; f.Q.value = 0.4; f.connect(lowOut);
    const a = Math.min(1.2, dur * 0.3), z = Math.min(0.8, dur * 0.3);
    osc("sawtooth", hz(midi + 12), t, dur, f, [[t, 0], [t + a, gain * 0.5], [t + dur - z, gain * 0.5], [t + dur, 0]], -5);
    osc("sawtooth", hz(midi), t, dur, f, [[t, 0], [t + a, gain * 0.6], [t + dur - z, gain * 0.6], [t + dur, 0]], 4);
    osc("sine", hz(midi), t, dur, lowOut, [[t, 0], [t + a, gain * 0.5], [t + dur - z, gain * 0.5], [t + dur, 0]]);
  };
  // the cold thing: a thin high tone that wavers
  function glass(t, dur, from, to = from, gain = 0.035) {
    const o = osc("sine", hz(from), t, dur, glassOut, [[t, 0], [t + dur * 0.45, gain], [t + dur - 0.25, gain], [t + dur, 0]]);
    o.frequency.setValueAtTime(hz(from), Math.max(0, t)); o.frequency.exponentialRampToValueAtTime(hz(to), t + dur);
    const wob = ctx.createOscillator(); wob.frequency.value = 4.6; const depth = ctx.createGain(); depth.gain.value = hz(from) * 0.006;
    wob.connect(depth).connect(o.frequency); wob.start(Math.max(0, t)); wob.stop(t + dur + 0.05);
  }
  // a knock on thick glass, from the other side
  function knock(t, gain = 0.5, dest = hitOut) {
    const o = osc("sine", 110, t, 0.22, dest, [[t, 0], [t + 0.004, gain], [t + 0.22, 0]]);
    o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(58, t + 0.2);
    const body = osc("triangle", 250, t, 0.12, dest, [[t, 0], [t + 0.003, gain * 0.8], [t + 0.12, 0]]);
    body.frequency.setValueAtTime(270, t); body.frequency.exponentialRampToValueAtTime(170, t + 0.1);
    osc("sine", 520, t, 0.05, dest, [[t, 0], [t + 0.002, gain * 0.3], [t + 0.05, 0]]);
    hiss(t, 0.035, dest, { type: "bandpass", from: 1300, q: 1.0, gainPoints: [[t, gain * 0.9], [t + 0.035, 0]] });
  }
  function crackle(t, gain = 0.3) {
    for (let i = 0; i < 16; i += 1) { const at = t + i * i * 0.0022 + rnd() * 0.012, g = gain * (1 - i / 22); hiss(at, 0.018, hitOut, { type: "highpass", from: 2600 + rnd() * 3000, gainPoints: [[at, g], [at + 0.018, 0]], offset: rnd() * 2 }); }
    [3150, 4210, 5330, 2480].forEach((f, i) => osc("sine", f, t + i * 0.05, 0.5, glassOut, [[t + i * 0.05, 0], [t + i * 0.05 + 0.003, gain * 0.12], [t + i * 0.05 + 0.5, 0]]));
  }
  function drum(t, gain = 0.4) {
    const o = osc("sine", 90, t, 0.4, hitOut, [[t, 0], [t + 0.005, gain], [t + 0.4, 0]]);
    o.frequency.setValueAtTime(96, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.3);
    const skin = osc("triangle", 190, t, 0.2, hitOut, [[t, 0], [t + 0.004, gain * 0.7], [t + 0.2, 0]]);
    skin.frequency.setValueAtTime(200, t); skin.frequency.exponentialRampToValueAtTime(95, t + 0.18);
    hiss(t, 0.07, hitOut, { type: "lowpass", from: 1100, gainPoints: [[t, gain * 0.7], [t + 0.07, 0]] });
  }
  function rise(t, dur, gain = 0.16) {
    hiss(t, dur, bus(0, 0.3), { type: "bandpass", from: 280, to: 5200, q: 0.9, gainPoints: [[t, 0], [t + dur * 0.7, gain * 0.5], [t + dur, gain]] });
    for (const [n, cents] of [[D4, 0], [A4, 9], [D5, -8]]) { const o = osc("sawtooth", hz(n), t, dur, padOut, [[t, 0], [t + dur, gain * 0.22]], cents); o.frequency.setValueAtTime(hz(n), t); o.frequency.exponentialRampToValueAtTime(hz(n + 7), t + dur); }
  }
  function lightOut(t, midi, gain = 0.22, pan = 0) { // a light going out: a note that sinks
    const dest = bus(pan, 0.45);
    const o = osc("triangle", hz(midi), t, 0.5, dest, [[t, 0], [t + 0.01, gain], [t + 0.5, 0]]);
    o.frequency.setValueAtTime(hz(midi), t); o.frequency.exponentialRampToValueAtTime(hz(midi - 12), t + 0.45);
    hiss(t, 0.02, dest, { type: "highpass", from: 3000, gainPoints: [[t, gain * 0.5], [t + 0.02, 0]] });
  }
  function pew(t, pan, gain = 0.2) { // a toy pistol
    const dest = bus(pan, 0.3);
    const o = osc("square", 1500, t, 0.16, dest, [[t, 0], [t + 0.003, gain * 0.5], [t + 0.16, 0]]);
    o.frequency.setValueAtTime(1700, t); o.frequency.exponentialRampToValueAtTime(260, t + 0.15);
    hiss(t, 0.06, dest, { type: "highpass", from: 1800, gainPoints: [[t, gain * 0.7], [t + 0.06, 0]] });
    const b = osc("sine", 150, t, 0.12, dest, [[t, 0], [t + 0.004, gain * 0.8], [t + 0.12, 0]]);
    b.frequency.setValueAtTime(170, t); b.frequency.exponentialRampToValueAtTime(70, t + 0.1);
  }
  function click(t, gain = 0.3) {
    hiss(t, 0.012, hitOut, { type: "highpass", from: 1500, gainPoints: [[t, gain], [t + 0.012, 0]] });
    osc("sine", 1900, t, 0.03, hitOut, [[t, 0], [t + 0.001, gain * 0.4], [t + 0.03, 0]]);
    osc("sine", 140, t, 0.05, hitOut, [[t, 0], [t + 0.002, gain * 0.6], [t + 0.05, 0]]);
  }
  function boom(t, gain = 0.6) {
    const o = osc("sine", 62, t, 1.8, lowOut, [[t, 0], [t + 0.01, gain * 0.45], [t + 1.8, 0]]);
    o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(31, t + 1.2);
    const mid = osc("triangle", 150, t, 0.7, hitOut, [[t, 0], [t + 0.008, gain * 0.6], [t + 0.7, 0]]);
    mid.frequency.setValueAtTime(165, t); mid.frequency.exponentialRampToValueAtTime(62, t + 0.6);
    hiss(t, 0.4, hitOut, { type: "lowpass", from: 1400, to: 160, gainPoints: [[t, gain * 0.9], [t + 0.4, 0]] });
  }

  // a small voice: a reed with a mouth that opens and shuts
  function voice(t, dur, from, to, gain = 0.1, open = 700, dest = voiceOut) {
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.6;
    line(f.frequency, [[t, open * 0.6], [t + dur * 0.4, open * 1.35], [t + dur, open * 0.55]]);
    f.connect(dest);
    const o = osc("sawtooth", from, t, dur, f, [[t, 0], [t + Math.min(0.05, dur * 0.3), gain], [t + dur * 0.75, gain * 0.8], [t + dur, 0]]);
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    const s = osc("sine", from, t, dur, dest, [[t, 0], [t + Math.min(0.05, dur * 0.3), gain * 0.35], [t + dur, 0]]);
    s.frequency.setValueAtTime(from, t); s.frequency.exponentialRampToValueAtTime(to, t + dur);
  }
  function hum(t, midi, dur, gain = 0.06) { // Gulp hums, mouth shut
    const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900; f.connect(voiceOut);
    const o = osc("triangle", hz(midi - 12), t, dur, f, [[t, 0], [t + 0.05, gain], [t + dur * 0.8, gain * 0.8], [t + dur, 0]]);
    const wob = ctx.createOscillator(); wob.frequency.value = 5.5; const d = ctx.createGain(); d.gain.value = hz(midi - 12) * 0.012;
    wob.connect(d).connect(o.frequency); wob.start(t); wob.stop(t + dur + 0.05);
  }
  function squeak(t, up, gain = 0.02) { // the cloth on the glass
    const o = osc("sine", up ? 1500 : 1900, t, 0.22, bus(0.15, 0.25), [[t, 0], [t + 0.06, gain], [t + 0.22, 0]]);
    o.frequency.setValueAtTime(up ? 1500 : 1900, t); o.frequency.exponentialRampToValueAtTime(up ? 2100 : 1400, t + 0.2);
  }
  function boing(t, from, to, gain = 0.09) {
    const o = osc("triangle", from, t, 0.42, bus(-0.1, 0.25), [[t, 0], [t + 0.01, gain], [t + 0.42, 0]]);
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + 0.16); o.frequency.exponentialRampToValueAtTime(to * 0.86, t + 0.4);
  }
  function creak(t, dur, gain = 0.06, low = 95, pan = 0.25) { // slow, like a neck made of glass and old wood
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 5; line(f.frequency, [[t, 520], [t + dur * 0.6, 1150], [t + dur, 760]]);
    f.connect(bus(pan, 0.5));
    let at = t;
    while (at < t + dur) { // single ticks that come faster and slower
      const x = (at - t) / dur, g = gain * Math.sin(Math.PI * Math.min(1, x * 0.96 + 0.04));
      osc("sawtooth", low * (1 + 0.5 * x), at, 0.03, f, [[at, 0], [at + 0.002, g * 6], [at + 0.03, 0]]);
      at += 0.028 + 0.055 * (0.5 + 0.5 * Math.sin(x * 9)) + rnd() * 0.02;
    }
  }
  const step = (t, pan, gain = 0.1) => { hiss(t, 0.05, bus(pan, 0.2), { type: "lowpass", from: 900, gainPoints: [[t, gain], [t + 0.05, 0]], offset: rnd() * 2 }); osc("sine", 120, t, 0.06, bus(pan, 0.1), [[t, 0], [t + 0.004, gain * 0.7], [t + 0.06, 0]]); };
  const together = (t, midi, long = 1.2, gain = 0.13) => { box(t, midi, gain, long); dark(t + 0.012, midi, gain * 0.5, long * 1.2); };
  const voiceOut = bus(-0.2, 0.22);
  const ping = (t, gain = 0.05, long = 2.6) => { osc("sine", hz(98), t, long, glassOut, [[t, 0], [t + 0.01, gain], [t + long, 0]]); osc("sine", hz(93), t, long, glassOut, [[t, 0], [t + 0.02, gain * 0.4], [t + long, 0]]); };
  const TUNE = [Fs5, A5, D6, B5, A5, Fs5]; // six notes for six worlds

  // ---- the dark, and one small blue light ----
  ping(0.25, 0.05, 3);
  hiss(0, 5.5, bus(0, 0.5), { type: "highpass", from: 6000, gainPoints: [[0, 0], [2, 0.010], [5.5, 0]] });
  // ---- the lamp comes on; each world wakes on its own note ----
  click(T.lamp, 0.22); click(T.lamp + 0.18, 0.12);
  hiss(T.lamp, 1.2, bus(0, 0.4), { type: "bandpass", from: 260, to: 900, q: 0.8, gainPoints: [[T.lamp, 0], [T.lamp + 0.2, 0.10], [T.lamp + 1.2, 0]] });
  pad(T.lamp, 2.6, [D3, A3, Fs4], 0.05, 1100);
  pad(T.wake[3] - 0.1, 2.4, [43, 55, 62, 71], 0.05, 1300);
  drone(T.lamp, 5.4, D2, 0.07);
  T.wake.forEach((at, i) => { box(at + 0.08, TUNE[i], 0.17, 2.0); box(at + 0.08, TUNE[i] - 12, 0.07, 1.4); hiss(at - 0.1, 0.35, bus([-0.6, -0.8, -0.4, 0.4, 0.8, 0.6][i], 0.4), { type: "bandpass", from: 500, to: 1700, q: 1, gainPoints: [[at - 0.1, 0], [at + 0.08, 0.055], [at + 0.25, 0]] }); });
  // we ride the beam in
  hiss(T.ride, 2.3, bus(0, 0.3), { type: "bandpass", from: 300, to: 2600, q: 0.8, gainPoints: [[T.ride, 0], [T.ride + 1.3, 0.15], [T.ride + 2.3, 0]] });
  pad(T.ride, 2.6, [45, 57, 64, 73], 0.045, 1700);

  // ---- Gulp and his glass: one tune, two players, exactly together ----
  { const t = T.room, beat = 0.42;
    [Fs5, A5, D6, null, B5, A5, Fs5, null, E5, Fs5, G5, A5, null, D5, E5, Fs5].forEach((n, i) => { if (n) together(t + 0.15 + i * beat, n, 1.0); });
    for (const [at, notes] of [[0, [D3, A3, Fs4]], [1.7, [47, 54, 62]], [3.4, [43, 55, 62]], [5.1, [45, 57, 64]]]) pad(t + at, 1.9, notes, 0.038, 1100);
    for (let i = 0; i < 4; i += 1) squeak(t + 0.3 + i * 0.604, i % 2 === 0);
    for (let i = 0; i < 16; i += 2) osc("triangle", hz(i % 4 ? A3 : D3), t + 0.15 + i * beat, 0.22, lowOut, [[t + 0.15 + i * beat, 0], [t + 0.16 + i * beat, 0.16], [t + 0.37 + i * beat, 0]]); // a small bass that skips
    voice(T.wave + 0.35, 0.16, 330, 420, 0.10, 900); voice(T.wave + 0.62, 0.22, 420, 300, 0.10, 800); // "hel-lo"
  }
  boing(T.silly - 0.1, 220, 520); for (let i = 0; i < 4; i += 1) voice(T.silly + 0.25 + i * 0.24, 0.17, 300 + 40 * (i % 2), 340 + 60 * (i % 2), 0.09, 1200); // blub blub
  boing(T.grin - 0.08, 300, 900, 0.08); [D6, Fs6].forEach((n, i) => together(T.grin + 0.05 + 0.09 * i, n, 1.6, 0.12)); // the grin: ting
  // ---- he yawns and stops. The glass does not. ----
  voice(T.yawn, 1.55, 300, 150, 0.34, 620);
  hiss(T.yawn + 1.35, 0.6, voiceOut, { type: "bandpass", from: 900, to: 420, q: 0.9, gainPoints: [[T.yawn + 1.35, 0], [T.yawn + 1.5, 0.08], [T.yawn + 1.95, 0]] });
  drone(T.yawn + 1.4, T.lean + 0.6 - T.yawn, D2, 0.075);
  [Fs5, A5, D6, B5, A5].forEach((n, i) => dark(T.still - 0.55 + i * 0.62 + i * i * 0.02, n, 0.12, 2.0)); // alone, slightly too slow
  // he sees it. The tune stops in the middle of a breath
  voice(T.sees, 0.13, 480, 720, 0.16, 1300);
  glass(T.sees + 0.1, 4.6, A5, A5 + 0.35, 0.026);
  [0, 0.86, 1.72, 2.5, 3.2, 3.85, 4.45].forEach((d, i) => { drum(T.sees + 0.5 + d, 0.10 + 0.018 * i); drum(T.sees + 0.72 + d, 0.05 + 0.01 * i); }); // his heart
  creak(T.lean + 0.1, 0.55, 0.018, 70, -0.4); // the floor under him
  dark(T.tilt - 0.9, A5, 0.09, 2.4);
  creak(T.tilt, 2.2, 0.040, 95, 0.3); // its head tilts
  pad(T.tilt, 3.4, [D4, 63], 0.022, 700); // two notes that grind
  dark(T.tilt + 2.3, D6, 0.10, 2.2);
  drone(T.tilt - 0.6, 7.4, D2 - 2, 0.085);
  // ---- three knocks, from inside ----
  T.knocks.forEach((at, i) => { knock(at, 0.40 + 0.06 * i); osc("sine", 1240, at, 0.9, glassOut, [[at, 0], [at + 0.004, 0.035], [at + 0.9, 0]]); });
  voice(T.knocks[0] + 0.16, 0.12, 620, 480, 0.09, 1300); voice(T.knocks[2] + 0.2, 0.3, 420, 260, 0.05, 800);
  step(T.palm, 0, 0.16);
  T.cracks.forEach((at, i) => crackle(at, 0.24 + 0.06 * i));
  glass(T.palm, 1.9, Bb5, B5, 0.03);
  pad(T.palm, 2.0, [D4, 63, A4], 0.04, 900);
  voice(T.cracks[1] - 0.05, 0.35, 520, 300, 0.12, 1000);
  { const at = T.dies - 0.55, o = osc("sawtooth", 180, at, 0.7, bus(0, 0.3), [[at, 0], [at + 0.05, 0.05], [at + 0.7, 0]]); o.frequency.setValueAtTime(180, at); o.frequency.exponentialRampToValueAtTime(38, at + 0.65); } // the lamp runs down
  lightOut(T.dies, A4, 0.2);
  click(T.eyesShut, 0.10); click(T.grinOut + 0.05, 0.16);
  // ---- CRUNCH ----
  { const at = T.crunch, dest = bus(0, 0.25);
    [0, 0.05, 0.11].forEach((d, i) => hiss(at + d, 0.1, dest, { type: "bandpass", from: [1700, 1000, 650][i], q: 0.7, gainPoints: [[at + d, 0.62], [at + d + 0.1, 0]], offset: i * 0.4 }));
    crackle(at, 0.24);
    boom(at, 0.45);
    const g = osc("sine", 300, at + 0.5, 0.22, bus(0, 0.2), [[at + 0.5, 0], [at + 0.52, 0.26], [at + 0.61, 0.2], [at + 0.72, 0]]); // and something swallows
    g.frequency.setValueAtTime(330, at + 0.5); g.frequency.exponentialRampToValueAtTime(140, at + 0.6); g.frequency.exponentialRampToValueAtTime(240, at + 0.71);
  }
  // ---- we are pulled out; the smile stays; six worlds go dark on the tune, backwards ----
  glass(T.smile, 5.6, D6, D6 + 0.4, 0.034);
  hiss(T.smile, 3.6, bus(0, 0.4), { type: "bandpass", from: 1500, to: 240, q: 1.2, gainPoints: [[T.smile, 0], [T.smile + 0.9, 0.12], [T.smile + 3.6, 0]] });
  drone(T.smile, 6.0, D2, 0.10);
  pad(T.smile + 0.3, 5.4, [D3, A3, F4], 0.04, 560);
  T.sleep.forEach((at, i) => lightOut(at, [Fs5, A5, B5, D6, A5, Fs5][i] - 12, 0.2, [0.6, -0.4, 0.4, -0.6, 0.8, -0.4][i]));
  [Fs5, A5, D6].forEach((n, i) => dark(T.sleep[5] + 0.25 + i * 0.36, n, 0.09, 1.4));
  click(T.smileOut + 0.18, 0.14);
  // ---- eyes ----
  drone(T.eyes[0] - 0.4, 5.6, D2, 0.075);
  T.eyes.slice(0, 5).forEach((at, i) => { const n = [B5, D6, A5, E5, G5][i]; box(at, n, 0.075, 0.7); box(at + 0.07, n + 3, 0.05, 0.6); });
  hiss(T.come, 1.0, bus(0, 0.5), { type: "bandpass", from: 260, to: 1100, q: 1.4, gainPoints: [[T.come, 0], [T.come + 0.55, 0.075], [T.come + 1.0, 0]] }); // they leave their worlds and come
  voice(T.eyes[5], 0.14, 380, 460, 0.07, 1000);
  hiss(T.turn, 0.22, bus(0, 0.4), { type: "bandpass", from: 700, to: 2400, q: 1.2, gainPoints: [[T.turn, 0], [T.turn + 0.1, 0.13], [T.turn + 0.22, 0]] }); // they all turn
  pad(T.turn + 0.05, 2.6, [D3, 51], 0.05, 600);
  drum(T.turn + 0.1, 0.24);
  [[0, 300, 330], [0.17, 280, 260], [0.36, 330, 380], [0.52, 300, 280], [0.70, 340, 300], [0.90, 280, 330], [1.06, 260, 190]].forEach(([d, a, b]) => voice(T.says + d, 0.15, a, b, 0.10, 760)); // "it was al-rea-dy bro-ken"
  // ---- the shard, the duel ----
  [D6, Fs6, A5 + 12].forEach((n, i) => box(T.shard + 0.15 + i * 0.28, n, 0.05, 2.2));
  glass(T.shard, 3.1, Fs5, Fs5 + 0.2, 0.022);
  for (let i = 0; i < 5; i += 1) for (const d of [0, 0.3, 0.6]) step(T.gather + 0.13 * i + d, [-0.7, -0.3, 0.1, 0.3, 0.7][i], 0.045);
  creak(T.shots - 1.05, 0.4, 0.02, 120, 0.4);
  for (const [pan, low] of [[-0.5, 220], [0.5, 277]]) { // both shots swell in the hand, then sing through the air
    const swell = osc("triangle", low, T.shots - 0.45, 0.45, bus(pan, 0.3), [[T.shots - 0.45, 0], [T.shots - 0.05, 0.07], [T.shots, 0]]);
    swell.frequency.exponentialRampToValueAtTime(low * 2, T.shots);
    const fly = osc("sine", low * 3, T.shots, T.flash - T.shots, bus(pan * 0.6, 0.5), [[T.shots, 0], [T.shots + 0.1, 0.05], [T.flash - 0.05, 0.06], [T.flash, 0]]);
    fly.frequency.linearRampToValueAtTime(low * 4, (T.shots + T.flash) / 2); fly.frequency.linearRampToValueAtTime(low * 2.5, T.flash);
  }
  pew(T.shots, -0.6); pew(T.shots + 0.015, 0.6);
  [D5, A5, D6, Fs6].forEach((n, i) => box(T.flash + i * 0.07, n, 0.14, 2.6)); // the glass takes light
  boom(T.flash, 0.30);
  pad(T.flash, 2.8, [D3, A3, Fs4, A4], 0.055, 1600);
  drone(T.flash, 2.6, D2, 0.08);
  rise(T.inside - 1.35, 1.35, 0.13);
  // ---- that night ----
  [D5, Fs5, A5, D6].forEach((n, i) => box(T.inside + 0.02 + i * 0.05, n, 0.09, 3));
  pad(T.inside, 2.6, [D3, A3, Fs4], 0.04, 1000);
  for (let i = 0; i < 9; i += 1) step(T.inside + 0.1 + i * 0.49, i % 2 ? 0.12 : -0.12, 0.085 * (1 - i / 11));
  [[0.2, Fs5], [0.65, A5], [1.1, D6], [1.75, B5], [2.2, A5], [2.65, Fs5]].forEach(([d, n]) => hum(T.inside + d, n, 0.42, 0.075 * (1 - d / 5))); // he hums on the path
  drone(T.climb, 5.6, D2, 0.085);
  hiss(T.climb, 2.6, bus(0, 0.4), { type: "bandpass", from: 320, to: 900, q: 1.2, gainPoints: [[T.climb, 0], [T.climb + 1.6, 0.05], [T.climb + 2.6, 0]] }); // the wind up the tower
  [Fs5, A5, D6, B5, A5].forEach((n, i) => dark(T.climb + 0.55 + i * 0.6, n, 0.07 + 0.016 * i, 1.9)); // and above, already, the same tune
  // it sees us
  osc("sine", 2300, T.seesYou, 0.5, glassOut, [[T.seesYou, 0], [T.seesYou + 0.01, 0.03], [T.seesYou + 0.5, 0]]);
  creak(T.turns, 0.75, 0.045, 100, 0);
  pad(T.comes, 3.8, [D4, 63], 0.035, 900);
  drone(T.comes - 0.3, 4.2, D2 - 2, 0.12);
  glass(T.comes, 3.9, A5, Bb5, 0.036);
  // ---- three knocks, on your screen: nearer, and dry ----
  { const here = bus(-0.15, 0.06);
    T.yours.forEach((at, i) => { knock(at, 0.40 + 0.04 * i, here); osc("sine", 1240, at, 0.6, here, [[at, 0], [at + 0.004, 0.03], [at + 0.6, 0]]); });
    crackle(T.yours[1] + 0.02, 0.14); crackle(T.yours[2] + 0.02, 0.34); crackle(T.yours[2] + 0.36, 0.40);
  }
  click(T.breaks, 0.3); lightOut(T.breaks, D4, 0.14);
  // ---- the blue light, the title, the smile ----
  ping(T.blue, 0.055, 2.4);
  boom(T.title, 0.40);
  { const t = T.title, f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420; f.connect(bus(0, 0.2)); // it hums like a lamp, with a catch in it
    const z = T.off;
    for (const [freq, g] of [[100, 0.045], [200, 0.04], [300, 0.026]]) osc("sawtooth", freq, t, z - t, f, [[t, 0], [t + 0.05, g], [t + 0.34, g], [t + 0.40, g * 0.4], [t + 0.62, g * 0.4], [t + 0.70, g], [z - 0.02, g], [z, 0]]);
  }
  drone(T.title, T.off - T.title, D2, 0.08);
  pad(T.title + 0.1, T.off - T.title, [D3, A3, F4], 0.05, 800);
  glass(T.opens, T.end - T.opens, D6, D6 + 0.8, 0.03);
  [Fs5, A5, D6].forEach((n, i) => dark(T.opens + 0.35 + i * 0.62, n, 0.11, 1.8));
  click(T.off, 0.35); lightOut(T.off, A4, 0.16);
  dark(T.off + 0.2, B5, 0.09, 0.45); // one note more, cut short

  return ctx.startRendering();
}

// The buffer as a WAV file (16 bit), in base64, for the script that saves it.
export function wavBase64(buffer) {
  const n = buffer.length, ch = buffer.numberOfChannels, bytes = new Uint8Array(44 + n * ch * 2), v = new DataView(bytes.buffer);
  const text = (at, s) => { for (let i = 0; i < s.length; i += 1) bytes[at + i] = s.charCodeAt(i); };
  text(0, "RIFF"); v.setUint32(4, 36 + n * ch * 2, true); text(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, buffer.sampleRate, true); v.setUint32(28, buffer.sampleRate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); text(36, "data"); v.setUint32(40, n * ch * 2, true);
  const data = Array.from({ length: ch }, (_, c) => buffer.getChannelData(c));
  let peak = 0;
  for (const d of data) for (let i = 0; i < n; i += 1) peak = Math.max(peak, Math.abs(d[i]));
  const k = peak > 0 ? Math.min(4, 0.89 / peak) : 1; // as loud as it goes without clipping
  for (let i = 0, at = 44; i < n; i += 1) for (let c = 0; c < ch; c += 1, at += 2) v.setInt16(at, Math.round(Math.max(-1, Math.min(1, data[c][i] * k)) * 32767), true);
  let out = "";
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(out);
}
