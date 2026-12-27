import * as THREE from "three";

// The film's look after the 3D picture: depth of field, bloom, light shafts, grade, grain, bars and the title cards.
// Everything before the last step is linear light in half floats; the last step writes sRGB to the canvas.

const VS = "precision highp float;in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}";
const TRI = new THREE.BufferGeometry();
TRI.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const CAM = new THREE.Camera();

function pass(fragment, uniforms) {
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: `precision highp float;in vec2 vUv;out vec4 o;\n${fragment}`,
    uniforms, depthTest: false, depthWrite: false,
  });
  const mesh = new THREE.Mesh(TRI, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  return { scene, u: uniforms };
}
const target = (w, h, more = {}) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), {
  type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...more,
});

const DOF = `
uniform sampler2D tColor,tDepth;uniform vec2 uPx;uniform float uNear,uFar,uFocus,uRange,uMax,uSkyBlur;
float lin(float d){float z=d*2.-1.;return 2.*uNear*uFar/(uFar+uNear-z*(uFar-uNear));}
float coc(float d){float z=lin(d);float c=clamp(abs(z-uFocus)/uRange,0.,1.);return d>.99999?min(c,uSkyBlur):c;}
void main(){
  float d0=texture(tDepth,vUv).r,z0=lin(d0),c0=coc(d0);
  vec3 acc=texture(tColor,vUv).rgb;float w=1.;
  if(uMax>.01){
    for(int i=1;i<=56;i++){
      float fi=float(i),rad=sqrt(fi/56.);vec2 uv=vUv+vec2(cos(fi*2.39996),sin(fi*2.39996))*rad*uMax*uPx;
      float ds=texture(tDepth,uv).r,zs=lin(ds),cs=coc(ds);
      float k=smoothstep(rad-.12,rad+.02,cs)*max(step(zs,z0+.02*z0),smoothstep(rad-.12,rad+.02,c0));
      vec3 s=texture(tColor,uv).rgb;k*=1.+dot(s,vec3(.3));
      acc+=s*k;w+=k;
    }
  }
  o=vec4(acc/w,1.);
}`;
const BRIGHT = `
uniform sampler2D tColor;uniform float uThreshold,uKnee;
void main(){vec3 c=texture(tColor,vUv).rgb;float l=max(c.r,max(c.g,c.b)),s=clamp(l-uThreshold+uKnee,0.,2.*uKnee);s=s*s/(4.*uKnee+1e-4);o=vec4(c*max(s,l-uThreshold)/max(l,1e-4),1.);}`;
const DOWN = `
uniform sampler2D tSrc;uniform vec2 uHalf;
void main(){vec3 s=texture(tSrc,vUv).rgb*4.;s+=texture(tSrc,vUv-uHalf).rgb+texture(tSrc,vUv+uHalf).rgb+texture(tSrc,vUv+vec2(uHalf.x,-uHalf.y)).rgb+texture(tSrc,vUv-vec2(uHalf.x,-uHalf.y)).rgb;o=vec4(s/8.,1.);}`;
const UP = `
uniform sampler2D tSrc,tAdd;uniform vec2 uHalf;uniform float uAdd;
void main(){vec2 h=uHalf;vec3 s=texture(tSrc,vUv+vec2(-h.x*2.,0.)).rgb+texture(tSrc,vUv+vec2(h.x*2.,0.)).rgb+texture(tSrc,vUv+vec2(0.,h.y*2.)).rgb+texture(tSrc,vUv+vec2(0.,-h.y*2.)).rgb;
  s+=(texture(tSrc,vUv+vec2(-h.x,h.y)).rgb+texture(tSrc,vUv+vec2(h.x,h.y)).rgb+texture(tSrc,vUv+vec2(h.x,-h.y)).rgb+texture(tSrc,vUv+vec2(-h.x,-h.y)).rgb)*2.;
  o=vec4(s/12.+texture(tAdd,vUv).rgb*uAdd,1.);}`;
const RAYS = `
uniform sampler2D tSrc;uniform vec2 uLight;uniform float uDecay,uReach,uSeed;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+uSeed)*43758.5453);}
void main(){
  vec2 d=(vUv-uLight)*uReach/96.,uv=vUv-d*hash(vUv*917.);vec3 acc=vec3(0.);float w=1.,sum=0.;
  for(int i=0;i<96;i++){acc+=texture(tSrc,uv).rgb*w;sum+=w;w*=uDecay;uv-=d;}
  o=vec4(acc/sum,1.);
}`;
const STREAK = `
uniform sampler2D tSrc;uniform vec2 uStep;
void main(){vec3 s=vec3(0.);float sum=0.;for(int i=-24;i<=24;i++){float fi=float(i),w=exp(-fi*fi/160.);s+=texture(tSrc,vUv+uStep*fi).rgb*w;sum+=w;}o=vec4(s/sum,1.);}`;
const FINAL = `
uniform sampler2D tColor,tBloom,tRays,tStreak,tTitle;
uniform float uBloom,uRays,uStreak,uExposure,uTime,uGrain,uVignette,uFade,uBars,uCA,uSat,uContrast,uWhite;
uniform vec3 uWhiteCol;
uniform vec3 uLift,uGain,uRayCol,uStreakCol;uniform vec2 uRes;
float hash(vec2 p){uvec2 q=uvec2(ivec2(p))*uvec2(1597334673U,3812015801U);uint n=(q.x^q.y)*1597334673U;return float(n)*(1./4294967295.);}
vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 c=vUv-.5,off=c*dot(c,c)*uCA;
  vec3 col=vec3(texture(tColor,vUv+off).r,texture(tColor,vUv).g,texture(tColor,vUv-off).b);
  col+=texture(tBloom,vUv).rgb*uBloom+texture(tRays,vUv).rgb*uRays*uRayCol+texture(tStreak,vUv).rgb*uStreak*uStreakCol;
  col*=uExposure;
  col*=mix(1.-uVignette,1.,smoothstep(.98,.22,length(c*vec2(1.,.86))));
  col=film(col);
  float l=dot(col,vec3(.2126,.7152,.0722));
  col=mix(vec3(l),col,uSat);
  col=mix(vec3(.5),col,uContrast);
  col=max(col+uLift*(1.-l)*(1.-l),0.)*mix(vec3(1.),uGain,smoothstep(0.,1.,l));
  col=mix(col*uFade,uWhiteCol,uWhite);
  vec4 t=texture(tTitle,vec2(vUv.x,1.-vUv.y));col=col*(1.-t.a)+t.rgb;
  float g=hash(gl_FragCoord.xy+floor(uTime*60.)*vec2(37.,17.))-.5;
  col+=g*uGrain*(1.-.6*l)*(.35+l);
  col=max(col-.014,0.)/.986;
  col*=step(uBars,vUv.y)*step(vUv.y,1.-uBars);
  o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);
}`;

export function createPost(renderer, w, h) {
  const depth = new THREE.DepthTexture(w, h);
  depth.type = THREE.FloatType;
  const scene = target(w, h, { samples: 4, depthBuffer: true, depthTexture: depth });
  const sharp = target(w, h);
  const LEVELS = 6;
  const downs = [], ups = [];
  for (let i = 0, s = 2; i < LEVELS; i += 1, s *= 2) { downs.push(target(w / s, h / s)); ups.push(target(w / s, h / s)); }
  const raysSrc = target(w / 4, h / 4), raysA = target(w / 4, h / 4), raysB = target(w / 4, h / 4);
  const streakA = target(w / 8, h / 8);
  const title = new THREE.CanvasTexture(document.createElement("canvas"));
  title.image.width = w; title.image.height = h;
  title.flipY = false; title.premultiplyAlpha = true; title.minFilter = THREE.LinearFilter; title.generateMipmaps = false;
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;

  const dof = pass(DOF, { tColor: { value: scene.texture }, tDepth: { value: depth }, uPx: { value: new THREE.Vector2(1 / w, 1 / h) }, uNear: { value: 0.1 }, uFar: { value: 1000 }, uFocus: { value: 10 }, uRange: { value: 10 }, uMax: { value: 0 }, uSkyBlur: { value: 0.12 } });
  const bright = pass(BRIGHT, { tColor: { value: sharp.texture }, uThreshold: { value: 1 }, uKnee: { value: 0.5 } });
  const down = pass(DOWN, { tSrc: { value: null }, uHalf: { value: new THREE.Vector2() } });
  const up = pass(UP, { tSrc: { value: null }, tAdd: { value: null }, uHalf: { value: new THREE.Vector2() }, uAdd: { value: 1 } });
  const rays = pass(RAYS, { tSrc: { value: null }, uLight: { value: new THREE.Vector2(0.5, 0.5) }, uDecay: { value: 0.97 }, uReach: { value: 1 }, uSeed: { value: 0 } });
  const streak = pass(STREAK, { tSrc: { value: null }, uStep: { value: new THREE.Vector2() } });
  const final = pass(FINAL, {
    tColor: { value: sharp.texture }, tBloom: { value: ups[0].texture }, tRays: { value: raysB.texture }, tStreak: { value: streakA.texture }, tTitle: { value: title },
    uBloom: { value: 0.6 }, uRays: { value: 0 }, uStreak: { value: 0 }, uExposure: { value: 1 }, uTime: { value: 0 }, uGrain: { value: 0.05 }, uVignette: { value: 0.45 }, uFade: { value: 1 }, uWhite: { value: 0 }, uWhiteCol: { value: new THREE.Vector3(1, 1, 1) },
    uBars: { value: 0 }, uCA: { value: 0.012 }, uSat: { value: 1 }, uContrast: { value: 1 }, uLift: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3(1, 1, 1) },
    uRayCol: { value: new THREE.Vector3(1, 1, 1) }, uStreakCol: { value: new THREE.Vector3(1, 1, 1) }, uRes: { value: new THREE.Vector2(w, h) },
  });
  const draw = (p, to) => { renderer.setRenderTarget(to); renderer.render(p.scene, CAM); };

  // look: see DEFAULT_LOOK in filmLab.js
  function render(world, camera, look, time) {
    renderer.setRenderTarget(scene);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    renderer.render(world, camera);

    dof.u.uNear.value = camera.near; dof.u.uFar.value = camera.far;
    dof.u.uFocus.value = look.focus; dof.u.uRange.value = look.focusRange; dof.u.uMax.value = look.blur * (h / 780); dof.u.uSkyBlur.value = look.skyBlur;
    draw(dof, sharp);

    bright.u.uThreshold.value = look.bloomAt; bright.u.uKnee.value = look.bloomAt * 0.5;
    draw(bright, downs[0]);
    for (let i = 1; i < LEVELS; i += 1) {
      down.u.tSrc.value = downs[i - 1].texture; down.u.uHalf.value.set(0.5 / downs[i - 1].width, 0.5 / downs[i - 1].height);
      draw(down, downs[i]);
    }
    for (let i = LEVELS - 2; i >= 0; i -= 1) {
      const from = i === LEVELS - 2 ? downs[i + 1] : ups[i + 1];
      up.u.tSrc.value = from.texture; up.u.tAdd.value = downs[i].texture; up.u.uHalf.value.set(0.5 / from.width, 0.5 / from.height);
      up.u.uAdd.value = look.bloomTight;
      draw(up, ups[i]);
    }

    if (look.rays > 0 && look.raysFrom) {
      bright.u.tColor.value = downs[0].texture; bright.u.uThreshold.value = look.raysAt; bright.u.uKnee.value = 0.2;
      draw(bright, raysSrc);
      bright.u.tColor.value = sharp.texture;
      rays.u.uLight.value.copy(look.raysFrom); rays.u.uDecay.value = look.raysDecay; rays.u.uReach.value = look.raysReach; rays.u.uSeed.value = time;
      rays.u.tSrc.value = raysSrc.texture; draw(rays, raysA);
      rays.u.tSrc.value = raysA.texture; rays.u.uReach.value = look.raysReach * 0.35; draw(rays, raysB);
    }
    if (look.streak > 0) {
      streak.u.tSrc.value = downs[2].texture; streak.u.uStep.value.set(1.6 / downs[2].width, 0);
      draw(streak, streakA);
    }

    const f = final.u;
    f.uBloom.value = look.bloom; f.uRays.value = look.raysFrom ? look.rays : 0; f.uStreak.value = look.streak; f.uExposure.value = look.exposure;
    f.tRays.value = look.rays > 0 && look.raysFrom ? raysB.texture : black; f.tStreak.value = look.streak > 0 ? streakA.texture : black;
    f.uTime.value = time; f.uGrain.value = look.grain; f.uVignette.value = look.vignette; f.uFade.value = look.fade; f.uWhite.value = look.white; f.uWhiteCol.value.fromArray(look.whiteCol ?? [1, 1, 1]);
    f.uBars.value = look.bars; f.uCA.value = look.ca; f.uSat.value = look.sat; f.uContrast.value = look.contrast;
    f.uLift.value.fromArray(look.lift); f.uGain.value.fromArray(look.gain); f.uRayCol.value.fromArray(look.rayCol); f.uStreakCol.value.fromArray(look.streakCol);
    draw(final, null);
  }
  return { render, title, titleCtx: title.image.getContext("2d") };
}
