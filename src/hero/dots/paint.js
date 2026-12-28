import { rotMatrix } from "./sdf.js";
import { partsOf } from "./body.js";

// The look of the Dot family: one soft, glossy toy shader. Colours and markings are written straight into the shader of
// a definition, so every edge stays sharp at any size. Pure text: no three.js.

export const toLinear = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255].map((v) => (v / 255) ** 2.2);
};
const F = (v) => { const s = Number(v).toFixed(5); return s.includes(".") ? s : `${s}.0`; };
const V = (a) => `vec${a.length}(${a.map(F).join(",")})`;
const C = (hex) => V(toLinear(hex));
// `pal: n` in place of a colour: the colour comes from the player's world at draw time.
const P = (o, hex = o.color) => (o.pal != null ? `uPal[${o.pal}]` : C(hex));
const inFrame = (m) => (m ? `l=l*mat3(${V([m[0], m[3], m[6]])},${V([m[1], m[4], m[7]])},${V([m[2], m[5], m[8]])});` : "");

// Designs a player can choose for the ground (world.js names them). 0 is the character's own.
export const DESIGN_COUNT = 7;

function paintCode(def) {
  const parts = partsOf(def);
  const names = parts.map((p) => p.name);
  const idOf = (n) => {
    const i = names.indexOf(n);
    if (i < 0) throw new Error(`${def.id}: paint on unknown part "${n}"`);
    return i;
  };
  const on = (list) => [].concat(list).map((n) => `id==${idOf(n)}`).join("||");
  let s = "";
  parts.forEach((p, i) => {
    const a = P(p);
    const b = C(p.color2 ?? p.color ?? "#ffffff");
    s += `${i ? "else " : ""}if(id==${i}){col=${p.color2 ? `mix(${b},${a},smoothstep(${F(p.fade?.[0] ?? 0.2)},${F(p.fade?.[1] ?? 1.4)},q.y))` : a};gloss=${F(p.gloss ?? 0.35)};glow=${F(p.glow ?? 0)};}\n`;
  });
  const ground = parts.filter((p) => p.ground).map((p) => p.name); // the parts a design is painted on
  for (const m of def.paint ?? []) {
    s += `if(${m.ground ? "uDesign==0&&" : ""}(${on(m.on)})){vec3 r=${m.mirror === false ? "q" : "vec3(abs(q.x),q.yz)"};float k,e;`;
    if (m.oval) s += `vec3 l=r-${V(m.oval)};${inFrame(rotMatrix(m.rot))}k=length(l/${V(m.size)});`;
    else if (m.line) {
      s += "k=9.;";
      for (let i = 0; i < m.line.length - 1; i += 1) s += `k=min(k,seg(r,${V(m.line[i].slice(0, 3))},${V(m.line[i + 1].slice(0, 3))},${F(m.line[i][3] ?? m.width)},${F(m.line[i + 1][3] ?? m.width)}));`;
    } else s += `k=${m.glsl};`; // k < 1 is painted; q is the place at rest
    s += `e=clamp(fwidth(k),1e-4,1.2)*.75;float a=1.-smoothstep(1.-e-${F(m.soft ?? 0)},1.+e,k);${m.front === false ? "" : "a*=step(-.15,nr.z);"}`;
    s += `col=mix(col,${P(m)},a*${F(m.alpha ?? 1)});${m.gloss != null ? `gloss=mix(gloss,${F(m.gloss)},a);` : ""}${m.glow != null ? `glow=mix(glow,${F(m.glow)},a);` : ""}`;
    // A grin painted on (Gulp's): in the dark it opens from its middle out (see HAUNT below).
    if (m.sign) s += `grinOn=max(grinOn,a*(1.-smoothstep(uHaunt.z*${F(m.spread ?? 0.6)}-.06,uHaunt.z*${F(m.spread ?? 0.6)},abs(q.x-${F(m.middle ?? 0)}))));`;
    s += "}\n";
  }
  if (ground.length) {
    s += `if(${on(ground)}){vec3 d=normalize(q-${V(def.centre)});float px=max(length(fwidth(d))*.7,1e-4);if(uDesign>0)col=mix(col,uPal[1],design(d,px));`;
    s += "if(uNight>0.){col=mix(col,col*col*.35+vec3(.008,.012,.05),uNight*.85);night=uNight*lamps(d,px);}";
    s += def.haunt?.crown ? "}\n" : "if(uHaunt.x>.5&&uHaunt.w>0.)lights=max(lights,windows(d,px));}\n"; // Dot's sign: the lights of its village
  }
  const e = def.eyes;
  if (e) s += "vec2 ep=vec2(0.);float es=0.,ea=1.;vec3 em=vec3(0.);\n"; // both eyes share one call: a shader is quicker to build so
  parts.forEach((p, i) => {
    if (!p.eye) return;
    const side = p.eye < 0 ? 0 : 1;
    const lid = Array.isArray(e.lids) ? e.lids[side] : e.lids ?? 0;
    s += `if(id==${i}){vec3 l=q-${V(p.c)};${inFrame(p.m)}ep=(l/${V(p.r)}).xy;es=${F(p.eye)};ea=${F(p.r[0] / p.r[1])};em=${V([lid, e.slant ?? 0, e.cross ?? 0])};}\n`;
  });
  if (e) s += `if(es!=0.){eyeOn=1.;eye(col,gloss,ep,es,${C(e.pupil ?? "#1a1626")},${e.lidPal != null ? `uPal[${e.lidPal}]` : C(e.lid)},${F(e.pupilSize ?? 0.55)},ea,em);}\n`;
  for (const m of [].concat(def.mouth ?? [])) {
    s += `if((${on(m.on)})&&q.z>${F(m.minZ ?? 0)}&&nr.z>-.1){mouth(col,gloss,vec2(q.x,q.y)-${V(m.at)},${def.haunt?.wide ? `mix(${F(m.width)},${F(m.width * def.haunt.wide)},step(.5,uHaunt.x))` : F(m.width)},${def.haunt?.smile != null ? `mix(${F(m.smile ?? 0.06)},${F(def.haunt.smile)},step(.5,uHaunt.x))` : F(m.smile ?? 0.06)},${F(m.open ?? 0.16)},${F(m.line ?? 0.018)},${C(m.ink ?? "#3a1420")},${C(m.inside ?? "#7a1f35")},${C(m.tongue ?? "#ff7f93")},${F(m.teeth ?? 0)},${F(m.tooth ?? 0.036)});}\n`;
  }
  // In the dark a hero without a painted grin shows its mouth as the grin; glowing parts of the things layer are lights.
  if (!(def.paint ?? []).some((m) => m.sign)) s += "grinOn=max(grinOn,mouthOn);\n";
  if (def.haunt?.crown) s += `if(uHaunt.x>.5&&(${on(def.haunt.crown)}))lights=max(lights,uHaunt.w);\n`; // Eclipse: the crown glows by itself
  if (def.glowLights) s += "if(uHaunt.w>0.)lights=max(lights,step(.3,glow));\n";
  return s;
}

const head = (bones) => `precision highp float;precision highp int;\n#define NB ${bones}\n`;

export const vertexShader = (bones) => `${head(bones)}
in vec3 position,normal;in vec2 misc;in vec4 bone;
uniform mat4 modelViewMatrix,projectionMatrix;uniform float uHull;
#if NB>0
uniform vec3 uPiv[NB],uRot[NB],uMov[NB];uniform float uSca[NB];
uniform mat3 uRoot;uniform vec4 uBody;uniform vec2 uLift; // squash, height, ripple, ripple time | lag, bob
#endif
out vec3 vQ,vN,vNr;out float vAo;flat out int vId;
vec3 rv(vec3 v,vec3 r){float a=length(r);if(a<1e-5)return v;vec3 k=r/a;float c=cos(a);return v*c+cross(k,v)*sin(a)+k*dot(k,v)*(1.-c);}
#if NB>0
void hang(inout vec3 p,inout vec3 n,float b,float w){if(b<-.5)return;int i=int(b+.5);vec3 r=uRot[i]*w;p=uPiv[i]+rv(p-uPiv[i],r)*mix(1.,uSca[i],min(w,1.))+uMov[i]*w;n=rv(n,r);}
#endif
void main(){
  vec3 p=position,n=normal;vQ=p;vNr=n;vId=int(misc.x+.5);vAo=misc.y;
#if NB>0
  hang(p,n,bone.x,bone.y);hang(p,n,bone.z,bone.w);
  float s=uBody.x,H=uBody.y,h=clamp(p.y/H,0.,1.3),f=mix(1.,1./sqrt(s),mix(1.,.65,h));
  p.xz*=f;p.y*=s;n=normalize(vec3(n.x/f,n.y/s,n.z/f));
  p+=n*uBody.z*.035*sin(p.y*8.-uBody.w*24.);
  p=uRoot*p;n=normalize(uRoot*n);
  float k=max(p.y,0.)/H;k*=k;p.x+=uLift.x*k;p.y-=uLift.x*uLift.x*k*.5;p.y+=uLift.y;
#endif
  vec4 v=modelViewMatrix*vec4(p,1.);vN=normalize(mat3(modelViewMatrix)*n);
  v.xy+=normalize(vN.xy+1e-5)*uHull;
  gl_Position=projectionMatrix*v;
}`;

export const fragmentShader = (def) => `${head(1)}
in vec3 vQ,vN,vNr;in float vAo;flat in int vId;out vec4 o;
uniform vec3 uPal[4];uniform vec3 uHullCol;uniform float uHull,uLit,uDim,uNight;uniform int uDesign;uniform vec4 uFace,uMood; // eyes, lid, open, smile | look x, y, wide, light
uniform float uFlash; // to white
uniform vec4 uHaunt;uniform vec3 uHauntCol; // in the dark: on, eyes open, grin open, lights | the colour the sign glows in
uniform vec3 uKeyCol,uSky,uGround,uRim;
float seg(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*t)/mix(ra,rb,t);}
float aa(float d){return clamp(.5-d/max(fwidth(d),1e-5),0.,1.);}
vec4 spotNear(vec3 d,float rows,float many){ // spots in rows round the planet: the middle of the nearest one, and a number of its own
  float row=min(floor(acos(clamp(d.y,-1.,1.))*rows/3.14159),rows-1.),up=(row+.5)*3.14159/rows,n=max(1.,floor(sin(up)*many)),x=mod(floor((atan(d.x,d.z)*.15915+.5)*n+row*.37),n),a=((x+.5-row*.37)/n-.5)*6.28318;
  return vec4(sin(up)*sin(a),cos(up),sin(up)*cos(a),fract(sin(dot(vec2(x,row),vec2(12.9898,78.233)))*43758.5));}
float design(vec3 d,float px){ // d: the way from the middle of the planet; px: how far the next pixel is
  float o=0.;
  if(uDesign==2||uDesign==6){
    vec3 c=spotNear(d,4.,7.).xyz;float r=length(d-c),edge=.33;
    if(uDesign==6){vec3 u=normalize(vec3(c.z,0.,-c.x));vec2 p=vec2(dot(d,u),dot(d,cross(c,u)));edge=mix(.36,.16,abs(fract(atan(p.x,p.y)*.79577+.5)-.5)*2.);}
    o=clamp(.5+(edge-r)/px,0.,1.);
  }else{
    float a=atan(d.x,d.z),k=sin(a*4.)*sin(d.y*5.5);
    if(uDesign==1)k=sin(d.y*7.5+.6)+.05;
    if(uDesign==3)k=sin(a*2.+d.y*7.);
    if(uDesign==4)k=sin(d.y*9.+abs(fract(a*1.2732)*2.-1.)*4.);
    o=aa(-k);
  }
  return o;
}
float windows(vec3 d,float px){vec4 c=spotNear(d,5.,8.);float r=.07;return c.w>.72?1.-smoothstep(r,r+max(.03,px),length(d-c.xyz)):0.;} // a few lit windows, in the dark
float lamps(vec3 d,float px){vec4 c=spotNear(d,8.,13.);float r=.065+.04*c.w;return c.w>.3?1.-smoothstep(r,r+max(.03,px),length(d-c.xyz)):0.;} // small lights
void eye(inout vec3 c,inout float g,vec2 p,float side,vec3 pup,vec3 lid,float ps,float asp,vec3 md){ // md: lid at rest, slant (+ fierce), pupils to the nose
  float mode=uFace.x;vec2 q=p;q.x*=asp;
  if(mode<.5){
    vec2 l=(q-uMood.xy*(1.-min(ps,.9))+vec2(md.z*side,0.))/(1.+uMood.z);
    c=mix(c,pup,aa(length(l/vec2(1.,1.08))-ps));
    c=mix(c,vec3(1.),aa(length(l-vec2(-.34,.40)*max(ps,.5)*1.05)-.30*max(ps,.45)));
    c=mix(c,vec3(1.),aa(length(l-vec2(.36,-.34)*max(ps,.5))-.13*max(ps,.5)));
    float L=max(md.x*(1.-clamp(uMood.z*7.,0.,1.)),uHaunt.x>.5?1.-uHaunt.y:uFace.y),t=1.-L*1.6+md.y*p.x*side*min(1.,L*4.),k=aa(t-p.y);c=mix(c,lid,k);g=mix(g,.3,k);eyeOn*=1.-k;
    c=mix(c,lid*lid*.35,aa(abs(p.y-t)-.05)*step(.03,L));
  }else{
    float d;vec2 e=p;
    if(mode<1.5)d=abs(e.y-.38+1.05*e.x*e.x)-.2;                  // happy
    else if(mode<2.5)d=min(abs(e.x-e.y),abs(e.x+e.y))*.707-.17;  // out
    else if(mode<3.5)d=abs(e.y+.12-.35*e.x*e.x)-.16;             // blink
    else d=abs(abs(e.y)-.55*(e.x*side+.55))-.18;                 // squeezed: > <
    float inside=step(length(e),mode<2.5&&mode>1.5?.85:.92);
    c=mode>1.5&&mode<2.5?mix(c,pup,aa(d)*inside):mix(lid,pup,aa(d)*inside);g=.3;if(mode<1.5||mode>2.5)eyeOn=0.;
  }
}
void mouth(inout vec3 c,inout float g,vec2 p,float w,float smile,float open,float line,vec3 ink,vec3 ins,vec3 ton,float teeth,float ts){ // teeth: 1 zigzag rows, 2 one flat row
  float u=p.x/w;if(abs(u)>1.25)return;
  float hz=step(.5,uHaunt.x),par=1.-u*u,cv=smile*mix(uFace.w,1.5,hz),op=open*mix(uFace.z,.25,hz);
  float top=-cv*par,bot=-cv*par-op*sqrt(max(par,0.));
  float cap=length(vec2(max(abs(p.x)-w,0.),p.y-clamp(p.y,min(bot,top),max(top,bot))));
  float d=abs(u)<1.?max(p.y-top,bot-p.y):cap;
  float edge=aa(d-line);
  vec3 m=mix(ink,ins,aa(d+line*.2));
  m=mix(m,ton,aa(length((p-vec2(0.,bot+op*.12))/vec2(w*.62,max(op*.5,1e-3)))-1.)*step(.02,op)*aa(d+line*.2));
  if(teeth>0.){
    float zig=1.-abs(fract(u*3.+.5)*2.-1.),z=teeth>1.5?op*.38:op*.12+ts*zig,white=aa(top-p.y-z);
    if(teeth<1.5&&ts>.05)white=max(white,aa(p.y-bot-ts*.75*(1.-zig)));
    m=mix(m,vec3(1.),white*step(.03,op)*aa(d+line*.2));
  }
  c=mix(c,m,edge);g=mix(g,.25,edge);
  mouthOn=max(mouthOn,edge*mix(1.,1.-smoothstep(uHaunt.z*1.3-.2,uHaunt.z*1.3,abs(u)),hz));
}
void main(){
  if(uHull>0.){if(uHaunt.x>.5)discard;o=vec4(uHullCol*uDim,1.);return;}
  vec3 q=vQ,nr=vNr,col=vec3(1.);float gloss=.3,glow=0.,night=0.;int id=vId;
  ${paintCode(def)}
  vec3 n=normalize(vN),l=vec3(-.42,.7,.58);
  float wrap=smoothstep(0.,1.,clamp(dot(n,l)*.62+.42,0.,1.)),ao=mix(.42,1.,vAo),nv=clamp(n.z,0.,1.),fr=pow(1.-nv,3.);
  vec3 deep=col*col*(3.-2.*col)*.55+col*.12;                   // shadows stay colourful, never grey
  vec3 c=mix(deep*1.05,col,wrap*ao)*uKeyCol+col*mix(uGround,uSky,n.y*.5+.5)*ao;
  vec3 hv=normalize(l+vec3(0.,0.,1.));float sp=pow(max(dot(n,hv),0.),mix(14.,130.,gloss));
  c+=vec3(1.)*sp*gloss*mix(.25,.95,gloss)*length(uKeyCol)*.58;
  c+=uRim*fr*clamp(n.y*.6+.55,0.,1.)*ao*(.5+gloss*.6);
  c+=col*glow+col*uMood.w*.25;
  c*=mix(mix(.2,.75,max(eyeOn,min(glow*1.6,1.))),1.,uLit);     // the own fighter in the dark: the eyes and the lamps stay
  c+=vec3(1.,.78,.36)*night*(1.25-.55*wrap);
  c=mix(c,vec3(1.),uFlash);
  c=c/(1.+max(max(c.r,max(c.g,c.b))-1.,0.)*.55);
  o=vec4(pow(clamp(c*uDim,0.,1.),vec3(1./2.2)),1.);
  if(uHaunt.x>.5){ // HAUNT: the body is gone, only the eyes, the grin and the lights glow out of the dark
    float e=eyeOn*uHaunt.y,s=grinOn*uHaunt.z,li=lights*${def.haunt?.crown ? "1." : "max(uHaunt.y,uHaunt.z)"},k=max(max(e,s),li);
    if(k<.04){if(uHaunt.x<1.5)discard;o=vec4(.012,.010,.030,1.);return;} // 2: a shadow, its body black before the light
    vec3 h=s>e&&s>=li?mix(col,uHauntCol,.7)*1.25:li>e?vec3(1.,.8,.42)*1.2:mix(col,col*uHauntCol,.5)*1.3; // the pupils stay dark
    o=vec4(pow(clamp(h*k*uDim,0.,1.),vec3(1./2.2)),1.);
  }
}`.replace("float seg(", "float eyeOn=0.,mouthOn=0.,grinOn=0.,lights=0.;\nfloat seg(");
