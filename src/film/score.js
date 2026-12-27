// The sound of the film: music and noises, made from nothing but oscillators and noise, like the game's own sound
// (src/audio/synthAudio.js). It is rendered off-line into one buffer, so it is the same on every machine.
// Every cue hangs on a shot of story.js by name, so the sound follows when a shot gets longer or shorter.
//   a music box plays the lighthouse's little tune; in the glass it comes back in minor, one beat too early;
//   three knocks, a crack, a rush, CRUNCH, a gulp; six lights going out; three toy shots and a memory that rings;
//   the tune again, slower, with something cold under it and three far knocks; the title; a switch.

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const D2 = 38, D3 = 50, A3 = 57, D4 = 62, F4 = 65, Fs4 = 66, A4 = 69, D5 = 74, E5 = 76, F5 = 77, Fs5 = 78, G5 = 79, A5 = 81, Bb5 = 82, B5 = 83, Cs5 = 73, D6 = 86, Fs6 = 90;

function seeded(seed) { let k = seed; return () => { k = (k * 16807) % 2147483647; return k / 2147483647; }; }

export async function renderScore(shots, duration, sampleRate = 48000) {
  const ctx = new OfflineAudioContext(2, Math.ceil(duration * sampleRate), sampleRate);
  const S = Object.fromEntries(shots.map((s) => [s.name, s.from]));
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

  // ---- 1. worlds: the tune, warm ----
  let t = S.worlds;
  pad(t + 0.2, 3.6, [D3, A3, Fs4], 0.045, 1100);
  pad(t + 3.4, 3.0, [43, 55, 62, 71], 0.045, 1200); // G
  drone(t + 0.2, 6.2, D2, 0.07);
  [[1.0, Fs5], [1.5, A5], [2.0, D6], [2.5, B5], [3.0, A5], [3.5, Fs5], [4.5, E5], [5.0, G5], [5.5, B5]].forEach(([at, n]) => box(t + at, n, 0.15));
  hiss(t, 5.5, bus(0, 0.5), { type: "highpass", from: 6000, gainPoints: [[t, 0], [t + 2, 0.012], [t + 5.5, 0]] }); // the hush of space

  // ---- 2. mirror: the same, lighter on its feet ----
  t = S.mirror;
  box(t, A5, 0.16, 2.2);
  pad(t, 2.6, [47, 54, 62, 66], 0.045, 1200); // B minor
  pad(t + 2.2, 2.5, [45, 52, 61, 64], 0.045, 1300); // A
  drone(t, 4.5, D2 - 3, 0.05);
  [[0.6, D5], [1.05, Fs5], [1.5, A5], [1.95, Fs5], [2.6, E5], [3.05, Cs5], [3.5, E5]].forEach(([at, n]) => box(t + at, n, 0.13, 1.1));

  // ---- 3. first: the glass sings it before he does, in minor ----
  t = S.first;
  pad(t, 4.0, [D3, A3, F4], 0.05, 520);
  drone(t, 3.9, D2, 0.09);
  [[0.35, F5], [0.85, A5], [1.35, D6]].forEach(([at, n]) => dark(t + at, n));
  box(t + 2.15, F5, 0.09, 1.6); // he tries to answer: one note, and stops
  glass(t + 0.5, 3.4, A5, Bb5, 0.03);

  // ---- 4. knocks, and the crack ----
  t = S.knocks;
  drone(t, 4.6, D2 - 2, 0.1);
  [0.45, 0.95, 1.45].forEach((at, i) => knock(t + at, 0.42 + 0.07 * i));
  crackle(t + 2.05, 0.3);
  knock(t + 2.05, 0.3);
  pad(t + 2.2, 2.4, [D4, 63, A4], 0.04, 900); // two notes that grind
  glass(t + 2.2, 2.3, Bb5, B5, 0.03);

  // ---- 5. crunch ----
  t = S.crunch;
  const BITE = 2.05;
  rise(t, BITE, 0.17);
  [0.2, 0.7, 1.1, 1.4, 1.62, 1.8, 1.93].forEach((at, i) => drum(t + at, 0.22 + 0.035 * i));
  { // the bite: three teeth of noise, a floor that drops, and then, in the dark, a gulp
    const at = t + BITE, dest = bus(0, 0.25);
    [0, 0.05, 0.11].forEach((d, i) => hiss(at + d, 0.1, dest, { type: "bandpass", from: [1700, 1000, 650][i], q: 0.7, gainPoints: [[at + d, 0.85], [at + d + 0.1, 0]], offset: i * 0.4 }));
    crackle(at, 0.3);
    boom(at, 0.6);
    const g = osc("sine", 300, at + 0.55, 0.22, bus(0, 0.2), [[at + 0.55, 0], [at + 0.57, 0.3], [at + 0.66, 0.24], [at + 0.77, 0]]);
    g.frequency.setValueAtTime(330, at + 0.55); g.frequency.exponentialRampToValueAtTime(140, at + 0.65); g.frequency.exponentialRampToValueAtTime(240, at + 0.76);
  }

  // ---- 6. blackout: six lights go out ----
  t = S.blackout;
  drone(t, 3.8, D2, 0.1);
  pad(t + 0.2, 3.4, [D3, A3], 0.04, 520);
  hiss(t, 3.6, bus(0, 0.4), { type: "bandpass", from: 420, to: 260, q: 2, gainPoints: [[t, 0], [t + 1, 0.035], [t + 3.6, 0]] }); // wind
  [A4, F4, D4, 58, 55, D3].forEach((n, i) => lightOut(t + 0.45 + i * 0.36, n + 12, 0.2, [-0.3, 0.45, -0.6, 0.6, -0.5, 0.4][i]));

  // ---- 7. whisper: almost nothing ----
  t = S.whisper;
  drone(t, 4.6, D2, 0.08);
  box(t + 0.55, A5, 0.07, 0.8); box(t + 0.67, D6, 0.07, 0.9); // two eyes
  box(t + 2.25, D4 + 12, 0.15, 2.6); // "it was already broken"
  glass(t + 2.2, 2.3, A5, A5, 0.018);

  // ---- 8. duel: three shots, then the memory rings ----
  t = S.duel;
  drone(t, 2.2, D2, 0.07);
  pew(t + 0.5, -0.6); pew(t + 1.35, 0.6);
  pew(t + 2.2, -0.5, 0.16); pew(t + 2.22, 0.5, 0.16);
  [D5, A5, D6, Fs6].forEach((n, i) => box(t + 2.22 + i * 0.07, n, 0.13, 2.6)); // the crystal takes light
  pad(t + 2.2, 4.0, [D3, A3, Fs4, A4], 0.055, 1500);
  drone(t + 2.2, 4.0, D2, 0.09);
  [2.2, 2.9, 3.6, 4.3, 5.0].forEach((at, i) => { drum(t + at, 0.3 + 0.03 * i); drum(t + at + 0.35, 0.12); });
  [[2.75, Fs5], [3.1, A5], [3.45, D6], [4.15, B5], [4.5, A5]].forEach(([at, n]) => box(t + at, n, 0.14, 1.4));
  rise(t + 4.6, 1.6, 0.15);

  // ---- 9. memory: the tune, slow; something cold under it; three far knocks ----
  t = S.memory;
  [D5, Fs5, A5, D6, Fs6].forEach((n, i) => box(t + 0.02 + i * 0.05, n, 0.1, 3)); // we are in
  hiss(t, 1.6, bus(0, 0.6), { type: "highpass", from: 5000, gainPoints: [[t, 0.09], [t + 1.6, 0]] });
  pad(t + 0.1, 3.4, [D3, A3, Fs4], 0.045, 1000);
  pad(t + 3.3, 2.15, [D3, A3, F4, Cs5], 0.05, 700); // it does not come home
  drone(t + 0.1, 5.3, D2, 0.08);
  [[0.9, Fs5], [1.6, A5], [2.3, D6], [3.0, B5]].forEach(([at, n]) => box(t + at, n, 0.13, 2.0));
  glass(t + 1.9, 3.5, Bb5, Bb5 + 0.3, 0.04);
  { const far = bus(0.15, 1.3, 0.5); [3.3, 3.8, 4.3].forEach((at) => knock(t + at, 0.3, far)); }
  click(t + 5.45, 0.28);

  // ---- 10. title ----
  t = S.title;
  boom(t + 0.3, 0.55);
  { // the title comes on like a lamp: a hum, a catch in it
    const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420; f.connect(bus(0, 0.2));
    for (const [freq, g] of [[100, 0.05], [200, 0.045], [300, 0.03]]) osc("sawtooth", freq, t + 0.3, 3.6, f, [[t + 0.3, 0], [t + 0.34, g], [t + 0.44, g], [t + 0.45, g * 0.3], [t + 0.53, g * 0.3], [t + 0.54, g], [t + 3.88, g], [t + 3.9, 0]]);
  }
  drone(t + 0.3, 3.6, D2, 0.09);
  pad(t + 0.4, 3.5, [D3, A3, F4], 0.055, 800);
  glass(t + 1.0, 4.0, D6, D6 + 1, 0.03); // the smile opens
  box(t + 2.1, Fs5, 0.11, 1.5); box(t + 2.75, A5, 0.11, 2.2); // a question
  click(t + 3.9, 0.4); lightOut(t + 3.9, A4, 0.2);
  box(t + 5.0, D6, 0.05, 0.35); // and one note more, cut short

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
