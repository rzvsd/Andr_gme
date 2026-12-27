import * as THREE from "three";

// One soft, glossy toy material for everything in the film's sets, the same family of light as the heroes' own shader:
// a wrapped key light, colourful shadows, a sky and ground fill, one point light (a lamp or a muzzle flash), a rim.
// The lights are shared uniform sets (createLights), so a shot moves a light once for the whole set.

export function createLights() {
  return {
    uKey: { value: new THREE.Vector4(0.4, 0.8, 0.5, 0) }, // xyz: a direction (w 0) or a place (w 1)
    uKeyCol: { value: new THREE.Vector3(1, 0.95, 0.9) },
    uSky: { value: new THREE.Vector3(0.2, 0.22, 0.32) }, uGround: { value: new THREE.Vector3(0.1, 0.08, 0.12) },
    uPt: { value: new THREE.Vector4(0, 0, 0, 1) }, // a point light: place and reach
    uPtCol: { value: new THREE.Vector3() },
    uRimCol: { value: new THREE.Vector3(0.3, 0.35, 0.6) },
    uFogCol: { value: new THREE.Vector3(0.01, 0.01, 0.03) }, uFog: { value: 0 }, // per unit of distance
    uShade: { value: 0.5 }, uTime: { value: 0 },
  };
}

const VS = `
varying vec3 vW,vN,vO;varying vec2 vUv;
void main(){vO=position;vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(transpose(inverse(modelMatrix)))*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;

const NOISE = `
float h31(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec3(7.1,3.3,1.7);a*=.5;}return s;}`;

// paint: GLSL that may change col, gloss, emit (vec3) from vO (the place on the shape), vW, vUv, n and the uniforms
// uCol, uCol2, uCol3, uEmit, uA (four free numbers).
const FS = (paint) => `
varying vec3 vW,vN,vO;varying vec2 vUv;
uniform vec4 uKey,uPt,uA;uniform vec3 uKeyCol,uSky,uGround,uPtCol,uRimCol,uFogCol,uCol,uCol2,uCol3,uEmit;uniform float uFog,uShade,uGloss,uTime,uAlpha,uLit;
${NOISE}
void main(){
  vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
  vec3 v=normalize(cameraPosition-vW),col=uCol,emit=uEmit;float gloss=uGloss,alpha=uAlpha,ao=1.;
  ${paint}
  vec3 l=uKey.w>.5?normalize(uKey.xyz-vW):normalize(uKey.xyz);
  float wrap=smoothstep(0.,1.,clamp(dot(n,l)*.62+.42,0.,1.))*ao;
  vec3 deep=col*col*(3.-2.*col)*.55+col*.12;
  vec3 c=mix(deep*uShade,col,wrap)*uKeyCol+col*mix(uGround,uSky,n.y*.5+.5)*ao;
  vec3 pd=uPt.xyz-vW;float pr=length(pd);
  c+=col*uPtCol*clamp(dot(n,pd/pr)*.85+.15,0.,1.)/(1.+pr*pr/(uPt.w*uPt.w))*ao;
  c+=uKeyCol*pow(max(dot(n,normalize(l+v)),0.),mix(14.,130.,gloss))*gloss*mix(.25,.95,gloss)*.9*smoothstep(-.2,.2,dot(n,l));
  c+=uPtCol*pow(max(dot(n,normalize(pd/pr+v)),0.),mix(14.,130.,gloss))*gloss*.6/(1.+pr*pr/(uPt.w*uPt.w));
  c+=uRimCol*pow(1.-max(dot(n,v),0.),3.)*(.5+gloss*.6)*clamp(n.y*.6+.6,0.,1.);
  c*=uLit;
  c+=emit;
  float fogK=1.-exp(-length(cameraPosition-vW)*uFog);c=mix(c,uFogCol,fogK);
  gl_FragColor=vec4(c,alpha);
}`;

const lin = (hex) => new THREE.Color(hex).convertSRGBToLinear();
const v3 = (hex) => { const c = lin(hex); return new THREE.Vector3(c.r, c.g, c.b); };

export function toy(lights, { color = "#ffffff", color2 = color, color3 = color, emit = "#000000", emitPower = 1, gloss = 0.4, paint = "", a = [0, 0, 0, 0], alpha = 1, side = THREE.FrontSide, add = false } = {}) {
  const uniforms = {
    ...lights,
    uCol: { value: v3(color) }, uCol2: { value: v3(color2) }, uCol3: { value: v3(color3) }, uEmit: { value: v3(emit).multiplyScalar(emitPower) },
    uGloss: { value: gloss }, uA: { value: new THREE.Vector4(...a) }, uAlpha: { value: alpha }, uLit: { value: 1 },
  };
  return new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: FS(paint), uniforms, side,
    transparent: alpha < 1 || add, depthWrite: !(alpha < 1 || add), blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}
export const setEmit = (material, hex, power = 1) => material.uniforms.uEmit.value.copy(v3(hex)).multiplyScalar(power);
export { lin, v3 };
