// T-68: measures the four starters by the DDC 2.2 method (src/hero/lantern/rules.js measureRig).
// Run: `npx vite --port 5187 --strictPort`, open http://localhost:5187/character-options.html, paste this
// into the page console (top-level await). The returned JSON is saved as measures.json.
const src = await (await fetch("/src/hero/lantern/rules.js")).text();
const THREE = await import(src.match(/from\s+"([^"]*three[^"]*)"/)[1]);
const { buildLantern } = await import("/src/hero/lantern/buildLantern.js");
const { CREATURES } = await import("/src/hero/lantern/creatures.js");
const R = await import("/src/hero/lantern/rules.js");
const canvas = document.createElement("canvas");
canvas.width = 8;
canvas.height = 8;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
const rows = {};
const masks = {};
for (const def of CREATURES) {
  const rig = buildLantern(def);
  rig.setTeam(0);
  const { mask, ...m } = R.measureRig(renderer, rig);
  masks[def.id] = mask;
  rows[def.id] = {
    key: R.uniquenessKey(def),
    drawCalls: m.calls,
    triangles: m.tris,
    bodyLum: +m.bodyLum.toFixed(4),
    faceLum: +m.faceLum.toFixed(4),
    bodyContrast: +m.contrast.toFixed(2),
    faceOverBody: +m.faceRatio.toFixed(2),
    zoneW: m.zoneW,
    zoneH: m.zoneH,
    widthOverHeight: +m.ratio.toFixed(3),
    drawnW: m.drawnW,
    drawnH: m.drawnH,
    faceMarksW: m.faceW,
    faceMarksH: m.faceH,
    softTopPx: m.softTopPx,
    signatureCentrePx: m.signatureCentre,
    statsInNode: rig.stats(),
    coloursOverChroma15: Object.entries(def.colors)
      .filter(([, hex]) => R.chroma(hex) > R.RULES.chromaMax)
      .map(([k, hex]) => `${k} ${hex} C ${R.chroma(hex).toFixed(1)}`),
  };
  rig.dispose();
}
const ids = Object.keys(masks);
const pairs = [];
for (let i = 0; i < ids.length; i += 1) {
  for (let j = i + 1; j < ids.length; j += 1) {
    const [a, b] = [ids[i], ids[j]];
    const [ca, cb] = [a, b].map((id) => CREATURES.find((c) => c.id === id));
    const v = R.iou(masks[a].silhouette, masks[b].silhouette);
    const ra = rows[a].widthOverHeight;
    const rb = rows[b].widthOverHeight;
    const ratioGap = Math.abs(ra - rb) / Math.max(ra, rb);
    const same = ca.bodyClass === cb.bodyClass;
    const sigIou = same ? R.iou(masks[a].signature, masks[b].signature) : null;
    const pass = same
      ? v <= R.RULES.iouSameClass
      : v <= R.RULES.iouCrossClass && (v <= R.RULES.iouRatioOver || ratioGap >= R.RULES.ratioGap);
    pairs.push({ pair: `${a}-${b}`, sameClass: same, idleIoU: +v.toFixed(3), ratioGap: +ratioGap.toFixed(3), signatureIoU: sigIou, pass });
  }
}
for (const id of ids) rows[id].highestIdleIoU = Math.max(...pairs.filter((p) => p.pair.split("-").includes(id)).map((p) => p.idleIoU));
const gl = renderer.getContext();
const result = { gl: gl.getParameter(gl.VERSION), rows, pairs };
renderer.dispose();
JSON.stringify(result, null, 1);
