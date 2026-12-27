import * as THREE from "three";

// The painted pictures of the film ("plates") and how they are filmed. A plate is one painting with a rough depth map
// (white is near). It is drawn on a fine grid whose points are pushed toward the camera by that depth, so a camera that
// moves sees the near things move more than the far ones. The colour goes through the inverse of the film curve of
// post.js, so the look of the painting comes out as it went in and its lights are bright enough to glow.
//   pictures: src/film/plates/p<n>.jpg (cut from the owner's storyboard of 2026-12-27 and sharpened to film size)
//   depth:    src/film/plates/d<n>.png

export const PLATES = [1, 2, 3, 4, 5, 7, 8];
const SPOTS = 8;
const GROW = 0.08; // the grid reaches this far past the picture, with the edge colours drawn out, so no edge shows black

const VS = `
uniform sampler2D tDepth;uniform float uRelief,uPivot,uEdgeNear;
varying vec2 vUv;
void main(){
  vUv=uv;
  vec2 q=clamp(uv,0.,1.);
  float d=texture2D(tDepth,q).r;
  vec2 e=min(q,1.-q);
  d=max(d,uEdgeNear*(1.-smoothstep(0.,.16,min(e.x*1.8,e.y))));
  vec3 p=position;p.z+=(d-uPivot)*uRelief;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const FS = `
uniform sampler2D tMap;uniform float uGain,uAspect,uShimmer,uTime,uNight;uniform vec3 uTint;uniform vec4 uBeam;
uniform vec4 uSpot[${SPOTS}];uniform vec3 uSpotMul[${SPOTS}];uniform vec3 uSpotAdd[${SPOTS}];uniform float uSpotLit[${SPOTS}];uniform float uSpotKeep[${SPOTS}];
varying vec2 vUv;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 unfilm(vec3 y){y=min(y,vec3(.955));vec3 a=2.43*y-2.51,b=.59*y-.03,c=.14*y;return (-b-sqrt(max(b*b-4.*a*c,0.)))/(2.*a);}
void main(){
  vec2 q=clamp(vUv,0.,1.);
  vec3 c=unfilm(pow(texture2D(tMap,q).rgb,vec3(2.2)));
  float hot=smoothstep(.35,1.4,dot(c,vec3(.5,.4,.1)));
  c*=1.+uShimmer*hot*(noise(q*vec2(uAspect,1.)*9.+vec2(uTime*.35,-uTime*.22))+noise(q*vec2(uAspect,1.)*23.-vec2(uTime*.5,uTime*.31))-1.);
  float light=uGain,keep=0.;vec3 mul=vec3(1.),add=vec3(0.);
  for(int i=0;i<${SPOTS};i++){
    vec2 d=(q-uSpot[i].xy)*vec2(uAspect,1.)/max(uSpot[i].zw,vec2(1e-4));
    float w=exp(-dot(d,d));
    light+=uSpotLit[i]*w;mul*=mix(vec3(1.),uSpotMul[i],w);add+=uSpotAdd[i]*w;keep+=uSpotKeep[i]*w;
  }
  // night: the picture as the dark would show it, cold and nearly without colour, the lamp's beams gone
  vec2 bm=(q-uBeam.xy)*vec2(uAspect,1.);
  float wedge=1.-smoothstep(uBeam.z*.15,uBeam.z,abs(bm.y)/(abs(bm.x)+.04));
  vec3 night=mix(vec3(dot(c,vec3(.3,.5,.2))),c,.3)*vec3(.3,.42,.9)*(1.-uBeam.w*wedge);
  c=mix(c,night,uNight*(1.-clamp(keep,0.,1.)));
  c=c*max(light,0.)*uTint*mul+add;
  gl_FragColor=vec4(c,1.);
}`;

export async function loadPlates() {
  const loader = new THREE.TextureLoader();
  const plates = {};
  await Promise.all(PLATES.map(async (n) => {
    const [map, depth] = await Promise.all([
      loader.loadAsync(new URL(`./plates/p${n}.jpg`, import.meta.url).href),
      loader.loadAsync(new URL(`./plates/d${n}.png`, import.meta.url).href),
    ]);
    for (const t of [map, depth]) { t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; }
    plates[n] = { n, map, depth, aspect: map.image.width / map.image.height };
  }));
  return plates;
}

// The one sheet all plates are shown on. `show(plate, { relief, pivot, gain, tint, edgeNear })`, then `spot(...)` for each
// place whose light changes: at (u, v) of the picture, with radii in parts of its height.
export function createSheet() {
  const uniforms = {
    tMap: { value: null }, tDepth: { value: null }, uRelief: { value: 0.8 }, uPivot: { value: 0.5 }, uEdgeNear: { value: 0 },
    uGain: { value: 1 }, uAspect: { value: 2 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uShimmer: { value: 0 }, uTime: { value: 0 },
    uBeam: { value: new THREE.Vector4(0.5, 0.5, 0.3, 0) }, uNight: { value: 0 }, uSpotKeep: { value: new Array(SPOTS).fill(0) },
    uSpot: { value: Array.from({ length: SPOTS }, () => new THREE.Vector4(0, 0, 1, 1)) },
    uSpotMul: { value: Array.from({ length: SPOTS }, () => new THREE.Vector3(1, 1, 1)) },
    uSpotAdd: { value: Array.from({ length: SPOTS }, () => new THREE.Vector3(0, 0, 0)) },
    uSpotLit: { value: new Array(SPOTS).fill(0) },
  };
  const geometry = new THREE.PlaneGeometry(2 + 4 * GROW, 2 + 4 * GROW, 288, 144);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * (1 + 2 * GROW) - GROW, uv.getY(i) * (1 + 2 * GROW) - GROW);
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  let used = 0;
  const sheet = {
    mesh, uniforms, plate: null,
    show(plate, { relief = 0.8, pivot = 0.5, gain = 1, tint = [1, 1, 1], edgeNear = 0, shimmer = 0, time = 0, night = 0 } = {}) {
      sheet.plate = plate;
      mesh.visible = true;
      mesh.scale.set(plate.aspect, 1, 1); // the picture is 2 high and 2 x aspect wide, its middle at the origin
      uniforms.tMap.value = plate.map; uniforms.tDepth.value = plate.depth;
      uniforms.uRelief.value = relief; uniforms.uPivot.value = pivot; uniforms.uEdgeNear.value = edgeNear;
      uniforms.uGain.value = gain; uniforms.uTint.value.fromArray(tint); uniforms.uAspect.value = plate.aspect;
      uniforms.uShimmer.value = shimmer; uniforms.uTime.value = time; uniforms.uBeam.value.w = 0; uniforms.uNight.value = night;
      for (let i = 0; i < SPOTS; i += 1) { uniforms.uSpotMul.value[i].set(1, 1, 1); uniforms.uSpotAdd.value[i].set(0, 0, 0); uniforms.uSpotLit.value[i] = 0; uniforms.uSpotKeep.value[i] = 0; }
      used = 0;
    },
    // ix, iy: place in the picture (0..1 from its left and from its top). rx, ry: size in parts of the picture's height.
    // mul: the light there times this. add: light put on top. lit: light given to a place the plate's gain keeps dark.
    // keep: how much of the day this place keeps when the plate is shown by night.
    spot(ix, iy, rx, ry, { mul = 1, add = [0, 0, 0], lit = 0, keep = 0 } = {}) {
      if (used >= SPOTS) throw new Error("too many spots on one plate");
      uniforms.uSpot.value[used].set(ix, 1 - iy, rx, ry);
      if (Array.isArray(mul)) uniforms.uSpotMul.value[used].fromArray(mul); else uniforms.uSpotMul.value[used].setScalar(mul);
      uniforms.uSpotAdd.value[used].fromArray(add);
      uniforms.uSpotLit.value[used] = lit; uniforms.uSpotKeep.value[used] = keep;
      used += 1;
    },
    // By night, painted beams of light go dark too: left and right of (ix, iy), inside `spread` (rise over run), `power` 0..1.
    unbeam(ix, iy, spread, power) { uniforms.uBeam.value.set(ix, 1 - iy, spread, power); },
    // where a place of the picture (from its left, from its top) is in the set: x from -aspect to aspect, y from 1 down to -1
    at(ix, iy, z = 0) { return new THREE.Vector3((ix * 2 - 1) * sheet.plate.aspect, 1 - iy * 2, z); },
  };
  return sheet;
}

// A soft round light to lay over a plate (the lamp breathing, the crystal, the blue smile).
export function glow() {
  const uniforms = { uCol: { value: new THREE.Vector3(1, 0.8, 0.5) }, uPower: { value: 1 } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec2 vUv;uniform vec3 uCol;uniform float uPower;void main(){vec2 d=(vUv-.5)*2.;float r=dot(d,d);float w=exp(-r*4.5)*(1.-smoothstep(.7,1.,r));gl_FragColor=vec4(uCol*uPower*w,1.);}",
    uniforms, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  }));
  mesh.renderOrder = 10;
  return { mesh, uniforms };
}

// Dust in the light: small warm specks that drift in front of a plate, nearer to the camera than the painting, so they
// slide across it when the camera moves. `set(time, power, colour)` before each picture.
export function motes(count = 260, seed = 5) {
  let k = seed;
  const r = () => { k = (k * 16807) % 2147483647; return k / 2147483647; };
  const position = new Float32Array(count * 3), about = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    position.set([(r() * 2 - 1) * 2.6, (r() * 2 - 1) * 1.3, 0.15 + r() * 1.5], i * 3);
    about.set([r() * 6.28, 0.5 + r(), 0.4 + r() * 0.9], i * 3); // phase, speed, size
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("about", new THREE.BufferAttribute(about, 3));
  const uniforms = { uTime: { value: 0 }, uPower: { value: 1 }, uCol: { value: new THREE.Vector3(1, 0.8, 0.5) }, uSize: { value: 14 } };
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
    vertexShader: `attribute vec3 about;uniform float uTime,uSize;varying float vA;
void main(){vec3 p=position;float t=uTime*about.y;
  p.x+=.12*sin(t*.5+about.x)+.02*uTime;p.y=mod(p.y+.035*t+1.3,2.6)-1.3;p.y+=.05*sin(t*.7+about.x*2.);p.z+=.1*sin(t*.3+about.x*3.);
  vA=.55+.45*sin(t*1.3+about.x*5.);
  vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uSize*about.z/-mv.z;}`,
    fragmentShader: "uniform vec3 uCol;uniform float uPower;varying float vA;void main(){vec2 d=gl_PointCoord*2.-1.;float r=dot(d,d);gl_FragColor=vec4(uCol*uPower*vA*exp(-r*3.5)*(1.-smoothstep(.6,1.,r)),1.);}",
    uniforms, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  }));
  points.frustumCulled = false;
  points.renderOrder = 8;
  return { points, uniforms, set(time, power = 1, colour = [1, 0.8, 0.5], size = 14) { uniforms.uTime.value = time; uniforms.uPower.value = power; uniforms.uCol.value.fromArray(colour); uniforms.uSize.value = size; points.visible = power > 0.001; } };
}
