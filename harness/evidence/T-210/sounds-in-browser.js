// Plays every creature preset into an offline audio context and measures what comes out: the peak sample, and the
// loudest 50 ms (rms, in dB). The old shot, hit and knockout sounds are there to compare.
(async () => {
  const { SFX } = await import("/src/audio/synthAudio.js");
  const out = {};
  for (const name of [...Object.keys(SFX).filter((k) => k.startsWith("voice_")), "shoot", "hit", "kill"]) {
    const rate = 48000;
    const ctx = new OfflineAudioContext(1, rate * 0.8, rate);
    SFX[name](ctx, ctx.destination);
    const d = (await ctx.startRendering()).getChannelData(0);
    const n = rate * 0.05;
    let peak = 0, best = 0, sum = 0;
    for (let i = 0; i < d.length; i += 1) {
      peak = Math.max(peak, Math.abs(d[i]));
      sum += d[i] ** 2 - (i >= n ? d[i - n] ** 2 : 0);
      best = Math.max(best, sum / n);
    }
    out[name.replace("voice_", "")] = { peak: +peak.toFixed(2), rmsDb: +(10 * Math.log10(best)).toFixed(1) };
  }
  return out;
})()
