import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createLights, toy, v3 } from "./toy.js";

// The film's sets, all made of simple toy shapes: the lighthouse on its rock at the edge of the universe, the small
// worlds it lights, a home world for the heroes, and a dark arena. Sizes are in the heroes' own units (a hero is
// about two units tall).

export const HOME_R = 70; // the home world's size
export const LAMP_Y = 12.7; // the height of the lamp above the lighthouse's rock
export const FAMILIES = ["#b48cff", "#7fd8ff", "#ff7a4a", "#ffd23f", "#9be36a", "#ff8fc7"]; // the six lenses

const rand = (seed) => () => { seed = (seed * 16807 + 12345) % 2147483647; return (seed & 0xffffff) / 0x1000000; };
const at = (geometry, x, y, z) => geometry.translate(x, y, z);

// ---------- the lighthouse ----------
function lighthouse(L) {
  const g = new THREE.Group();
  const add = (geometry, material, parent = g) => { const m = new THREE.Mesh(geometry, material); parent.add(m); return m; };
  // the tower: cream with red bands, a little waist
  const pts = [];
  for (let i = 0; i <= 44; i += 1) { const y = (i / 44) * 10.6; const k = y / 10.6; pts.push(new THREE.Vector2(2.55 - 1.0 * k + 0.32 * (k - 0.5) * (k - 0.5) * 2.4, 0.5 + y)); }
  add(new THREE.LatheGeometry(pts, 64), toy(L, {
    color: "#f4ead6", color2: "#e2503c", color3: "#2a1b3d", gloss: 0.55,
    paint: `float b=smoothstep(.235,.25,abs(fract((vO.y-.5)/4.4+.33)-.5));col=mix(uCol,uCol2,b);ao=mix(.55,1.,smoothstep(.4,2.2,vO.y))*mix(.5,1.,smoothstep(11.1,9.9,vO.y));
      float a=atan(vO.x,vO.z);vec2 w=vec2(a*2.2,vO.y);float win=0.;
      for(int i=0;i<3;i++){vec2 c=vec2(mix(.9,-1.3,float(i)*.5)*2.2,3.4+float(i)*2.7);vec2 d=abs(w-c)-vec2(.34,.5);float r=max(d.x,d.y);r=min(r,length(w-c-vec2(0.,.5))-.34);
        col=mix(col,uCol3,1.-smoothstep(.1,.14,r));win=max(win,1.-smoothstep(0.,.03,r));}
      emit=uEmit*win;`,
    emit: "#ffc267", emitPower: 2.2,
  }));
  // the plinth, the door
  add(at(new THREE.CylinderGeometry(3.05, 3.3, 0.6, 48), 0, 0.3, 0), toy(L, { color: "#8d86a8", gloss: 0.3, paint: "col*=.8+.3*vn(vO*3.);" }));
  const door = add(new THREE.BoxGeometry(1.0, 1.7, 0.3), toy(L, { color: "#3c2a5c", gloss: 0.5, emit: "#ffb85c", emitPower: 0.0 }));
  door.position.set(0, 1.4, 2.5);
  // the gallery: a deck with a railing
  add(at(new THREE.CylinderGeometry(2.75, 2.35, 0.34, 48), 0, 11.2, 0), toy(L, { color: "#3a2a5e", gloss: 0.6 }));
  const rail = [at(new THREE.TorusGeometry(2.62, 0.05, 8, 64).rotateX(Math.PI / 2), 0, 12.05, 0), at(new THREE.TorusGeometry(2.62, 0.035, 8, 64).rotateX(Math.PI / 2), 0, 11.72, 0)];
  for (let i = 0; i < 24; i += 1) { const a = (i / 24) * Math.PI * 2; rail.push(at(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 6), Math.cos(a) * 2.62, 11.7, Math.sin(a) * 2.62)); }
  add(mergeGeometries(rail), toy(L, { color: "#2b2146", gloss: 0.8 }));
  // the lamp room: a floor ring, glass, six coloured lenses, posts, the lamp
  add(at(new THREE.CylinderGeometry(1.62, 1.75, 0.3, 40), 0, 11.5, 0), toy(L, { color: "#4a3a72", gloss: 0.85 }));
  const posts = [];
  for (let i = 0; i < 6; i += 1) { const a = ((i + 0.5) / 6) * Math.PI * 2; posts.push(at(new THREE.CylinderGeometry(0.06, 0.06, 2.3, 6), Math.cos(a) * 1.5, 12.8, Math.sin(a) * 1.5)); }
  add(mergeGeometries(posts), toy(L, { color: "#3a2a5e", gloss: 0.7 }));
  const lenses = [];
  for (let i = 0; i < 6; i += 1) {
    const from = ((i + 0.5) / 6) * Math.PI * 2 + 0.07;
    const m = add(at(new THREE.CylinderGeometry(1.5, 1.5, 2.3, 12, 1, true, from, Math.PI / 3 - 0.14), 0, 12.8, 0), toy(L, {
      color: FAMILIES[i], gloss: 0.9, alpha: 0.05, side: THREE.DoubleSide, emit: FAMILIES[i], emitPower: 0.5, add: true,
      paint: "float fr=pow(1.-abs(dot(n,v)),3.);float ed=smoothstep(1.0,1.14,abs(vO.y-12.8));col*=.05;emit=mix(emit,vec3(1.,.7,.4)*length(emit),.45)*(.1+fr*.8+.5*ed);",
    }));
    m.renderOrder = 3;
    lenses.push(m);
  }
  // the light fills the room: a soft ball of glare round the lamp
  const glare = add(at(new THREE.SphereGeometry(1.42, 40, 24), 0, LAMP_Y, 0), new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Vector3(1, 0.62, 0.26) }, uPower: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 vN,vP;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*p;}",
    fragmentShader: "varying vec3 vN,vP;uniform vec3 uCol;uniform float uPower;void main(){float k=max(dot(normalize(vN),normalize(-vP)),0.);gl_FragColor=vec4(uCol*uPower*(pow(k,2.2)*5.+pow(k,9.)*9.),1.);}",
  }));
  glare.renderOrder = 2;
  const lamp = add(at(new THREE.SphereGeometry(0.5, 32, 20), 0, LAMP_Y, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(16, 10, 4) }));
  add(at(new THREE.CylinderGeometry(0.22, 0.4, 0.75, 16), 0, 11.95, 0), toy(L, { color: "#57497f", gloss: 0.85 }));
  // the roof
  const roof = [];
  for (let i = 0; i <= 14; i += 1) { const k = i / 14; roof.push(new THREE.Vector2(2.0 * (1 - k) * (1 - 0.35 * k) + 0.02, 13.95 + 1.9 * k)); }
  add(new THREE.LatheGeometry(roof, 48), toy(L, { color: "#1f9e96", color2: "#17736f", gloss: 0.7, paint: "col=mix(uCol2,uCol,smoothstep(13.9,15.2,vO.y));ao=.75+.25*step(.0,n.y);" }));
  add(at(new THREE.CylinderGeometry(2.0, 2.0, 0.12, 48), 0, 13.95, 0), toy(L, { color: "#17736f", gloss: 0.6 }));
  add(at(new THREE.SphereGeometry(0.2, 16, 12), 0, 15.95, 0), toy(L, { color: "#d9a441", gloss: 0.9 }));
  return { group: g, lamp, lenses, door, glare };
}

const HUSH_FS = `varying vec2 vUv;uniform float uSmile,uEyes,uCrack;uniform vec3 uCol;
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*t);}
void main(){vec2 p=vUv*2.-1.;p.x*=1.25;vec3 c=vec3(0.);
  // a thin smile, far too wide, that opens from its middle
  float y=-.24+.3*p.x*p.x+.22*p.x*p.x*p.x*p.x+.05*p.x,th=.02*(1.-smoothstep(.0,1.02,abs(p.x)))*uSmile;
  float sm=(1.-smoothstep(th*.6,th+.01,abs(p.y-y)))*step(abs(p.x),1.02*uSmile);
  // two small slanted eyes
  float ey=0.;for(int i=0;i<2;i++){vec2 q=p-vec2(i==0?-.36:.4,.34);q.y+=q.x*(i==0?-.7:.7);ey=max(ey,1.-smoothstep(.6,1.,length(q/vec2(i==0?.13:.17,.024*uEyes+1e-4))));}
  c+=uCol*(sm*1.6+ey*uEyes*1.8);
  gl_FragColor=vec4(c,1.);}`;
function crackLines() { // a crack as lines: a main line down the glass and a few branches, each [x0, y0, x1, y1, from, to] on a 0..1 square
  const r = rand(21), lines = [];
  const walk = (x, y, a, n, from, len, wide) => {
    for (let i = 0; i < n; i += 1) {
      const na = a + (r() - 0.5) * 1.3, l = len * (0.6 + r() * 0.8), nx = x + Math.cos(na) * l, ny = y + Math.sin(na) * l;
      lines.push([x, y, nx, ny, from + i / n * (1 - from), wide * (1 - 0.6 * i / n)]);
      if (wide > 0.8 && r() < 0.45) walk(nx, ny, na + (r() < 0.5 ? 1 : -1) * (0.7 + r() * 0.5), 3 + Math.floor(r() * 3), from + (i + 1) / n * (1 - from), len * 0.6, 0.6);
      x = nx; y = ny; a = a * 0.7 + na * 0.3;
    }
  };
  walk(0.2, 0.1, 1.15, 14, 0, 0.085, 1);
  return lines;
}
const PLANE_VS = "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
// What the end of the film shows up in the lamp room: a crack in the glass, and a thin cold smile behind it.
export function secret() {
  const hush = { uSmile: { value: 0 }, uEyes: { value: 0 }, uCol: { value: new THREE.Vector3(0.55, 0.95, 1.1) } };
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const texture = new THREE.CanvasTexture(canvas);
  const all = crackLines();
  const crack = { uCol: { value: new THREE.Vector3(1, 0.95, 0.85) }, tMap: { value: texture } };
  const draw = (grown) => { // grown: 0 none .. 1 all of it
    const c = canvas.getContext("2d");
    c.clearRect(0, 0, 1024, 1024);
    c.strokeStyle = "#fff"; c.lineCap = "round";
    for (const [x0, y0, x1, y1, from, wide] of all) {
      const k = Math.min(1, Math.max(0, (grown - from) * 14));
      if (k <= 0) continue;
      for (const [w, a] of [[9, 0.07], [3.2, 0.25], [1.3, 1]]) { c.globalAlpha = a; c.lineWidth = w * wide; c.beginPath(); c.moveTo(x0 * 1024, y0 * 1024); c.lineTo((x0 + (x1 - x0) * k) * 1024, (y0 + (y1 - y0) * k) * 1024); c.stroke(); }
    }
    texture.needsUpdate = true;
  };
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.76), new THREE.ShaderMaterial({ vertexShader: PLANE_VS, fragmentShader: HUSH_FS, uniforms: hush, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const lines = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.ShaderMaterial({ vertexShader: PLANE_VS, fragmentShader: "varying vec2 vUv;uniform sampler2D tMap;uniform vec3 uCol;void main(){gl_FragColor=vec4(uCol*texture2D(tMap,vUv).a,1.);}", uniforms: crack, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  face.renderOrder = 4; lines.renderOrder = 5;
  return { face, lines, hush, crack, draw };
}

// ---------- the rock it stands on ----------
function rock(L) {
  const g = new THREE.Group();
  const r = rand(7);
  const top = new THREE.CylinderGeometry(7.4, 6.6, 1.1, 40, 3);
  const p = top.attributes.position;
  for (let i = 0; i < p.count; i += 1) { const a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  top.computeVertexNormals();
  const grass = new THREE.Mesh(at(top, 0, -0.55, 0), toy(L, {
    color: "#3fae8f", color2: "#2a7f78", color3: "#e9d9a8", gloss: 0.25,
    paint: `float nz=fbm(vO*.9);col=mix(uCol2,uCol,smoothstep(.35,.65,nz));float path=1.-smoothstep(.45,.6,abs(vO.x+.6*sin(vO.z*.6)));col=mix(col,uCol3,path*step(2.4,vO.z)*step(.5,n.y)*.9);
      col=mix(col,uCol2*.6,step(n.y,.5));ao=mix(.6,1.,smoothstep(2.6,4.2,length(vO.xz)));`,
  }));
  g.add(grass);
  const under = new THREE.ConeGeometry(6.6, 11, 40, 12, true);
  const q = under.attributes.position;
  for (let i = 0; i < q.count; i += 1) {
    const y = q.getY(i), k = (5.5 - y) / 11; // 0 at the tip (after the flip), 1 at the rim
    const a = Math.atan2(q.getZ(i), q.getX(i));
    const bump = 1 + 0.16 * Math.sin(a * 5 + y * 1.3) + 0.1 * Math.sin(a * 9 - y * 2.1) + 0.12 * Math.sin(y * 2.4 + a * 2);
    q.setX(i, q.getX(i) * bump * (0.75 + 0.25 * k)); q.setZ(i, q.getZ(i) * bump * (0.75 + 0.25 * k));
  }
  under.computeVertexNormals();
  under.rotateX(Math.PI);
  const stone = new THREE.Mesh(at(under, 0, -6.6, 0), toy(L, {
    color: "#6b5a8e", color2: "#3b2f5c", gloss: 0.2, side: THREE.DoubleSide,
    paint: "float nz=fbm(vO*vec3(.7,.35,.7));col=mix(uCol2,uCol,smoothstep(.3,.7,nz));col*=mix(.45,1.,smoothstep(-12.,-1.5,vO.y));",
  }));
  g.add(stone);
  // a few round trees, stones and two lanterns by the door
  const crowns = [], trunks = [], stones = [];
  for (let i = 0; i < 9; i += 1) {
    const a = 0.6 + i * 0.66 + r() * 0.3, d = 4.6 + r() * 1.8, s = 0.7 + r() * 0.7, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.abs(x) < 1.6 && z > 0) continue;
    trunks.push(at(new THREE.CylinderGeometry(0.09 * s, 0.13 * s, 0.9 * s, 6), x, 0.45 * s, z));
    crowns.push(at(new THREE.SphereGeometry(0.62 * s, 16, 12), x, 1.15 * s, z), at(new THREE.SphereGeometry(0.42 * s, 14, 10), x + 0.2 * s, 1.7 * s, z - 0.1 * s));
  }
  for (let i = 0; i < 7; i += 1) { const a = r() * 6.28, d = 3.6 + r() * 3; stones.push(at(new THREE.SphereGeometry(0.22 + r() * 0.3, 8, 6).scale(1, 0.65, 1), Math.cos(a) * d, 0.05, Math.sin(a) * d)); }
  g.add(new THREE.Mesh(mergeGeometries(crowns), toy(L, { color: "#2fbf9a", color2: "#1c7d78", gloss: 0.35, paint: "col=mix(uCol2,uCol,smoothstep(-.3,.5,n.y));" })));
  g.add(new THREE.Mesh(mergeGeometries(trunks), toy(L, { color: "#6d4a6a", gloss: 0.2 })));
  g.add(new THREE.Mesh(mergeGeometries(stones), toy(L, { color: "#8d86a8", gloss: 0.3 })));
  return g;
}

// ---------- a small world ----------
function world(L, i, colour, { radius = 2, ring = false, moon = false, seed = 1, bands = 0 } = {}) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), toy(L, {
    color: colour[0], color2: colour[1], color3: colour[2], gloss: 0.55, a: [seed, 0, 1, bands],
    paint: `vec3 q=normalize(vO);float wv=fbm(q*1.2+uA.x*3.7);float band=sin(q.y*(3.+uA.w)+(wv-.5)*3.4+uA.x);float m=smoothstep(-.3,.3,band);
      col=mix(uCol2,uCol,m);col=mix(col,uCol3,smoothstep(.6,1.,band)*.3);gloss=.6;
      vec3 kl=normalize(uKey.xyz-vW);float day=dot(n,kl);
      vec3 cell=floor(q*13.),cp=(cell+.5)/13.;float hh=h31(cell+uA.x);float dot1=1.-smoothstep(.005,.014,length(q-normalize(cp)));
      emit=uEmit*dot1*step(.6,hh)*m*uA.y*(.7+.3*sin(uTime*2.+hh*40.))*smoothstep(.2,-.3,day);
      emit+=uCol*pow(1.-max(dot(n,v),0.),2.4)*smoothstep(-.5,.6,day)*.55*uA.z;`,
    emit: "#ffd28a", emitPower: 5,
  }));
  g.add(body);
  if (ring) { const t = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.6, radius * 0.03, 10, 72).scale(1, 1, 0.35).rotateX(Math.PI / 2 - 0.35).rotateZ(0.25), toy(L, { color: colour[2], color2: "#fff3dc", gloss: 0.8, paint: "col=mix(uCol,uCol2,.55);" })); g.add(t); }
  let moonMesh = null;
  if (moon) { moonMesh = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.2, 20, 14), toy(L, { color: "#e9e4f5", color2: "#b9b1d6", gloss: 0.4, paint: "col=mix(uCol2,uCol,smoothstep(.4,.6,fbm(vO*4.)));" })); g.add(moonMesh); }
  return { group: g, body, moon: moonMesh, radius, index: i };
}

// ---------- the light in the air: two beams and the dust they catch ----------
const BEAM_VS = "varying vec3 vN,vP;varying float vAlong;void main(){vAlong=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*p;}";
const BEAM_FS = `varying vec3 vN,vP;varying float vAlong;uniform vec3 uCol;uniform float uPower,uTime;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float e=pow(abs(dot(normalize(vN),normalize(-vP))),2.4);float far=1.-vAlong;float along=pow(vAlong,1.7)*smoothstep(0.,.08,far);
  float dust=.7+.6*n2(vec2(far*26.-uTime*.25,vP.y*.6));gl_FragColor=vec4(uCol*uPower*e*along*dust,1.);}`;
function beams(length = 130) {
  const g = new THREE.Group();
  const uniforms = { uCol: { value: v3("#ffe2b0") }, uPower: { value: 1 }, uTime: { value: 0 } };
  const material = new THREE.ShaderMaterial({ vertexShader: BEAM_VS, fragmentShader: BEAM_FS, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  for (const dir of [1, -1]) {
    for (const [wide, order] of [[0.105, 8], [0.05, 9]]) { // the beam and its brighter heart
      const cone = new THREE.CylinderGeometry(0.4 * (wide / 0.105), length * wide, length, 48, 1, true); // uv.y: 1 at the lamp
      cone.translate(0, -length / 2, 0).rotateZ((dir * Math.PI) / 2);
      const m = new THREE.Mesh(cone, material);
      m.renderOrder = order;
      g.add(m);
    }
  }
  return { group: g, uniforms };
}

const DUST_VS = `attribute vec4 seed;uniform float uTime,uSize,uBeamCos,uPtPower;uniform vec3 uLamp,uBeam;uniform vec4 uPt;varying float vB;
void main(){vec3 p=position+vec3(sin(uTime*.2+seed.x*40.),cos(uTime*.17+seed.y*40.),sin(uTime*.13+seed.z*40.))*.6;
  vec3 d=normalize(p-uLamp);float c=abs(dot(d,uBeam));vB=smoothstep(uBeamCos-.03,uBeamCos+.012,c)/(1.+length(p-uLamp)*.03);
  vec3 pd=p-uPt.xyz;vB+=uPtPower/(1.+dot(pd,pd)/(uPt.w*uPt.w));
  vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=uSize*(.4+seed.w)/max(-mv.z,.1);gl_Position=projectionMatrix*mv;}`;
const DUST_FS = `varying float vB;uniform vec3 uCol,uBase;uniform float uPower;
void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.2,r);gl_FragColor=vec4((uBase+uCol*vB*uPower)*a,1.);}`;
function dust(count, spread, seed = 3) {
  const r = rand(seed);
  const pos = new Float32Array(count * 3), sd = new Float32Array(count * 4);
  for (let i = 0; i < count; i += 1) {
    pos.set([(r() - 0.5) * spread[0], (r() - 0.5) * spread[1], (r() - 0.5) * spread[2]], i * 3);
    sd.set([r(), r(), r(), r()], i * 4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute("seed", new THREE.BufferAttribute(sd, 4));
  const uniforms = {
    uTime: { value: 0 }, uSize: { value: 420 }, uBeamCos: { value: Math.cos(0.1) }, uLamp: { value: new THREE.Vector3(0, LAMP_Y, 0) }, uBeam: { value: new THREE.Vector3(1, 0, 0) },
    uCol: { value: v3("#ffd9a0") }, uBase: { value: new THREE.Vector3(0.0015, 0.0015, 0.004) }, uPower: { value: 1.5 }, uPt: { value: new THREE.Vector4(0, 0, 0, 1) }, uPtPower: { value: 0 },
  };
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({ vertexShader: DUST_VS, fragmentShader: DUST_FS, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  points.frustumCulled = false;
  points.renderOrder = 9;
  return { points, uniforms };
}

// ---------- the home world: a round green hill with small houses, seen from its top ----------
function home(L) {
  const g = new THREE.Group();
  const R = HOME_R;
  const hill = new THREE.Mesh(at(new THREE.SphereGeometry(R, 128, 64, 0, Math.PI * 2, 0, 0.5), 0, -R, 0), toy(L, {
    color: "#2fbf8f", color2: "#178a80", color3: "#d9c9a0", gloss: 0.05,
    paint: `float nz=fbm(vO*.35);col=mix(uCol2,uCol,smoothstep(.35,.65,nz));float st=fbm(vO*vec3(5.,1.,5.));col*=.82+.36*st;
      float path=1.-smoothstep(.35,.6,abs(vO.x-2.6-1.4*sin(vO.z*.25)));col=mix(col,uCol3,path*.6);`,
  }));
  g.add(hill);
  const r = rand(11);
  const put = (geometry, x, z, turn = 0) => { // stand a shape on the hill at (x, z), upright to the ground there
    const y = Math.sqrt(R * R - x * x - z * z) - R;
    const up = new THREE.Vector3(x, y + R, z).normalize();
    const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn)));
    m.setPosition(x, y, z);
    return geometry.applyMatrix4(m);
  };
  const walls = [], roofs = [], crowns = [], trunks = [], panes = [];
  const houses = [[-9, -8, 1.2, 0.5], [-5.2, -11.5, 1, -0.3], [-1.2, -13.5, 1.3, 0.2], [8.5, -10, 1.1, -0.6], [12.5, -6.5, 1, 0.9], [-13.5, -5, 1.1, 1.2], [3.4, -17, 1.4, 0], [9, -18, 1.1, 0.4], [-9, -17, 1.2, -0.5], [-17, -12, 1.3, 0.3], [16, -13, 1.2, -0.2]];
  for (const [x, z, s, turn] of houses) {
    walls.push(put(at(new THREE.BoxGeometry(1.7 * s, 1.5 * s, 1.5 * s), 0, 0.75 * s, 0), x, z, turn));
    roofs.push(put(at(new THREE.ConeGeometry(1.45 * s, 1.2 * s, 4).rotateY(Math.PI / 4), 0, 2.1 * s, 0), x, z, turn));
    panes.push(put(at(new THREE.PlaneGeometry(0.42 * s, 0.5 * s), -0.4 * s, 0.85 * s, 0.76 * s), x, z, turn), put(at(new THREE.PlaneGeometry(0.42 * s, 0.5 * s), 0.4 * s, 0.85 * s, 0.76 * s), x, z, turn));
  }
  for (let i = 0; i < 34; i += 1) {
    const a = r() * 6.28, d = 7 + r() * 15, s = 0.8 + r() * 1.1, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (z > -3 || houses.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 2.4) || Math.abs(x - 2.2) < 2) continue;
    trunks.push(put(at(new THREE.CylinderGeometry(0.09 * s, 0.14 * s, 1.0 * s, 6), 0, 0.5 * s, 0), x, z));
    crowns.push(put(at(new THREE.SphereGeometry(0.7 * s, 16, 12), 0, 1.35 * s, 0), x, z), put(at(new THREE.SphereGeometry(0.46 * s, 14, 10), 0.22 * s, 1.95 * s, -0.1 * s), x, z));
  }
  g.add(new THREE.Mesh(mergeGeometries(walls), toy(L, { color: "#f1e3d0", gloss: 0.4, paint: "ao=mix(.6,1.,smoothstep(0.,1.,vUv.y));" })));
  g.add(new THREE.Mesh(mergeGeometries(roofs), toy(L, { color: "#e2503c", gloss: 0.55 })));
  const windows = new THREE.Mesh(mergeGeometries(panes), toy(L, { color: "#2a1b3d", gloss: 0.8, emit: "#ffc267", emitPower: 3 }));
  g.add(windows);
  g.add(new THREE.Mesh(mergeGeometries(crowns), toy(L, { color: "#2fbf9a", color2: "#1c7d78", gloss: 0.35, paint: "col=mix(uCol2,uCol,smoothstep(-.3,.5,n.y));" })));
  g.add(new THREE.Mesh(mergeGeometries(trunks), toy(L, { color: "#6d4a6a", gloss: 0.2 })));
  return { group: g, windows, R };
}

// A soft round shadow under a hero, pulled long away from the light.
const SHADOW_FS = "varying vec2 vUv;uniform float uDark;void main(){vec2 p=vUv*2.-1.;float d=length(p);gl_FragColor=vec4(0.,0.,0.,uDark*smoothstep(1.,.15,d));}";
export function blobShadow() {
  const uniforms = { uDark: { value: 0.6 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: SHADOW_FS, uniforms, transparent: true, depthWrite: false }));
  m.renderOrder = 2;
  return { mesh: m, uniforms };
}

const FLASH_FS = `varying vec2 vUv;uniform vec3 uCol;uniform float uPower,uSeed;
void main(){vec2 p=vUv*2.-1.;float r=length(p),a=atan(p.y,p.x)+uSeed;
  float spikes=pow(abs(cos(a*2.5)),22.)*.9+pow(abs(cos(a*3.5+1.3)),40.)*.5;
  float i=exp(-r*r*26.)*4.+spikes*exp(-r*4.2)*2.2+exp(-r*6.)*.7;gl_FragColor=vec4(uCol*uPower*i*smoothstep(1.,.7,r),1.);}`;
export function muzzleFlash() {
  const uniforms = { uCol: { value: new THREE.Vector3(1, 0.62, 0.24) }, uPower: { value: 1 }, uSeed: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: FLASH_FS, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.renderOrder = 12;
  return { mesh: m, uniforms };
}

// ---------- the arena: a few dark platforms, as in a duel of the game ----------
function arena(L) {
  const g = new THREE.Group();
  const slabs = [], legs = [];
  const plat = (x, y, z, w, d = 3) => { // a slab on two brackets that run back into the wall
    slabs.push(at(new THREE.BoxGeometry(w, 0.36, d), x, y - 0.18, z));
    for (const sx of [-1, 1]) legs.push(at(new THREE.BoxGeometry(0.26, 0.3, 6), x + sx * (w / 2 - 0.6), y - 0.5, z - 2.2));
  };
  plat(-4.2, 0, 0, 7.5);
  plat(5.2, 1.9, 0, 6);
  plat(0.5, 5.2, -0.6, 5.5);
  plat(-9, 3.6, -1, 4);
  plat(11.5, -1.4, 0.4, 5);
  g.add(new THREE.Mesh(mergeGeometries(slabs), toy(L, { color: "#a08fd6", color2: "#6f5fa8", gloss: 0.45, paint: "float pl=abs(fract(vO.x*.8)-.5);col=mix(uCol2,uCol,smoothstep(.02,.06,pl))*(.85+.3*h31(floor(vec3(vO.x*.8,0.,0.))));col=mix(col,uCol2*.5,step(n.y,.5));" })));
  g.add(new THREE.Mesh(mergeGeometries(legs), toy(L, { color: "#5b4c8c", gloss: 0.3 })));
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(80, 50), toy(L, {
    color: "#6a5c9e", color2: "#40346c", gloss: 0.15,
    paint: "vec2 b=vO.xy*vec2(.55,1.1);b.x+=.5*floor(b.y);vec2 f=abs(fract(b)-.5);col=mix(uCol2,uCol,smoothstep(.44,.47,.5-max(f.x,f.y)+.44)*(.8+.4*h31(floor(vec3(b,1.)))));",
  }));
  wall.position.set(0, 4, -3.4);
  g.add(wall);
  return { group: g };
}

export function createSet() {
  const lights = { tower: createLights(), worlds: createLights(), home: createLights(), arena: createLights() };
  const tower = new THREE.Group();
  const house = lighthouse(lights.tower);
  tower.add(house.group, rock(lights.tower));
  const beam = beams();
  beam.group.position.y = LAMP_Y;
  tower.add(beam.group);

  const PAL = [["#8f5cff", "#40237f", "#e27dff"], ["#69b7ff", "#274a9c", "#dff3ff"], ["#ff8a4a", "#9c2f1f", "#ffd23f"], ["#ffd23f", "#b0721a", "#fff3c2"], ["#7fd86a", "#1f7d55", "#e4ffb0"], ["#ff9fcb", "#a03a7d", "#ffe9a8"]];
  const SPOTS = [[-27, 4.5, -20, 3.4, true, false, 0], [22, -4, -30, 2.6, false, true, 5], [-46, -8, -58, 4.6, false, true, 0], [46, 13, -70, 5, true, false, 7], [-10, 19, -80, 3.4, false, false, 0], [15, -16, -46, 2.2, false, false, 9]];
  const worlds = SPOTS.map(([x, y, z, radius, ring, moon, bands], i) => {
    const w = world(lights.worlds, i, PAL[i], { radius, ring, moon, seed: i + 1, bands });
    w.group.position.set(x, y, z);
    w.home = new THREE.Vector3(x, y, z);
    return w;
  });
  const space = new THREE.Group();
  for (const w of worlds) space.add(w.group);

  return {
    lights, tower, house, beam, worlds, space,
    air: dust(5200, [170, 60, 170]), near: dust(420, [40, 22, 40], 9),
    home: home(lights.home), arena: arena(lights.arena),
    time(t) { for (const l of Object.values(lights)) l.uTime.value = t; beam.uniforms.uTime.value = t; },
  };
}
