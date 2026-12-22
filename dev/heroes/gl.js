import { paintCode, palette, rootMatrix } from "./rig.js";

// One WebGL canvas draws every hero. A page shows that canvas itself (`left`, `bottom` say where the picture goes);
// the check sheets copy each picture out of its corner instead.

const VS = (nb) => `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec2 aMisc; layout(location=3) in vec4 aBone;
uniform vec3 uPiv[${nb}],uRot[${nb}],uMov[${nb}]; uniform float uSca[${nb}];
uniform mat3 uRoot; uniform vec3 uPos; uniform vec4 uBody; // squash, height, ripple, ripple time
uniform vec2 uLag; uniform float uHard; uniform vec4 uView; // px per unit, w, h, hull px
uniform vec3 uCam; // origin x px, origin y px, tilt
out vec3 vQ,vN,vNr,vW; out float vAo; flat out int vId;
vec3 rv(vec3 v,vec3 r){float a=length(r);if(a<1e-5)return v;vec3 k=r/a;float c=cos(a);return v*c+cross(k,v)*sin(a)+k*dot(k,v)*(1.-c);}
void bone(inout vec3 p,inout vec3 n,float b,float w){if(b<-.5)return;int i=int(b+.5);vec3 r=uRot[i]*w;p=uPiv[i]+rv(p-uPiv[i],r)*mix(1.,uSca[i],min(w,1.))+uMov[i]*w;n=rv(n,r);}
void main(){
  vec3 p=aPos,n=aNor; vQ=aPos; vNr=aNor; vId=int(aMisc.x+.5); vAo=aMisc.y;
  bone(p,n,aBone.x,aBone.y); bone(p,n,aBone.z,aBone.w);
  float s=uBody.x,H=uBody.y,h=clamp(p.y/H,0.,1.3),f=mix(1.,1./sqrt(s),mix(1.,.65,h));
  float e=max(p.y-uHard,0.); f=mix(f,1.,.8*smoothstep(0.,.12,e)); // above uHard sits something stiff: it rides on the soft body
  p.xz*=f; p.y=(p.y-e)*s+e*mix(1.,s,.3); n=normalize(vec3(n.x/f,n.y/s,n.z/f));
  p+=n*uBody.z*.035*sin(p.y*8.-uBody.w*24.);
  p=uRoot*p; n=normalize(uRoot*n);
  float k=max(p.y,0.)/H; k*=k; p.x+=uLag.x*k; p.y-=uLag.x*uLag.x*k*.5;
  p+=uPos;
  float ct=cos(uCam.z),st=sin(uCam.z); vec3 v=vec3(p.x,p.y*ct-p.z*st,p.y*st+p.z*ct); vec3 m=vec3(n.x,n.y*ct-n.z*st,n.y*st+n.z*ct);
  vN=m; vW=v;
  float w=1.-v.z*.07;
  vec2 px=uCam.xy*w+v.xy*uView.x+normalize(m.xy+1e-5)*uView.w*w*(uView.w>0.?1.:0.);
  gl_Position=vec4(px*2./uView.yz-w,-v.z*.12*w,w);
}`;

const FS = (paint) => `#version 300 es
precision highp float;
in vec3 vQ,vN,vNr,vW; in float vAo; flat in int vId; out vec4 o;
uniform float uThru,uAlpha; uniform vec3 uPal[4]; uniform vec4 uHullCol,uFlash; uniform vec3 uKey,uKeyCol,uSky,uGround,uRim; uniform vec4 uFace,uMood; // eye mode, lid, open, smile | look x, y, wide, glow
float seg(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*t)/mix(ra,rb,t);}
float aa(float d){return clamp(.5-d/max(fwidth(d),1e-5),0.,1.);}
void eye(inout vec3 c,inout float g,vec2 p,float side,vec3 pup,vec3 iris,vec3 lid,float ps,float is,float asp,vec3 md){ // md: lid at rest, slant (+ fierce), pupils to the nose
  float mode=uFace.x; vec2 q=p; q.x*=asp;
  if(mode<.5){
    vec2 l=(q-uMood.xy*(1.-min(ps,.9))+vec2(md.z*side,0.))/(1.+uMood.z);
    if(is>0.)c=mix(c,iris,aa(length(l)-is));
    c=mix(c,pup,aa(length(l/vec2(1.,1.08))-ps));
    c=mix(c,vec3(1.),aa(length(l-vec2(-.34,.40)*max(ps,.5)*1.05)-.30*max(ps,.45)));
    c=mix(c,vec3(1.),aa(length(l-vec2(.36,-.34)*max(ps,.5))-.13*max(ps,.5)));
    float L=max(md.x*(1.-clamp(uMood.z*7.,0.,1.)),uFace.y),t=1.-L*1.6+md.y*p.x*side*min(1.,L*4.),lidA=aa(t-p.y); c=mix(c,lid,lidA); g=mix(g,.3,lidA);
    c=mix(c,lid*lid*.35,aa(abs(p.y-t)-.05)*step(.03,L));
  } else {
    float d; vec2 e=p;
    if(mode<1.5)d=abs(e.y-.38+1.05*e.x*e.x)-.2;             // happy
    else if(mode<2.5)d=min(abs(e.x-e.y),abs(e.x+e.y))*.707-.17; // out
    else if(mode<3.5)d=abs(e.y+.12-.35*e.x*e.x)-.16;        // blink
    else d=abs(abs(e.y)-.55*(e.x*side+.55))-.18;            // squeezed: > <
    float inside=step(length(e),mode<2.5&&mode>1.5?.85:.92);
    c=mix(lid,pup,aa(d)*inside); g=.3;
  }
}
void mouth(inout vec3 c,inout float g,vec2 p,float w,float smile,float open,float line,vec3 ink,vec3 ins,vec3 ton,float teeth,float ts){ // teeth: 1 zigzag rows, 2 one flat row, 3 a single fang; ts: tooth size
  float u=p.x/w; if(abs(u)>1.25)return;
  float par=1.-u*u, cv=smile*uFace.w, op=open*uFace.z;
  float top=-cv*par, bot=-cv*par-op*sqrt(max(par,0.));
  float cap=length(vec2(max(abs(p.x)-w,0.),p.y-clamp(p.y,min(bot,top),max(top,bot))));
  float d=abs(u)<1.?max(p.y-top,bot-p.y):cap;
  if(smile==0.){float h=max(op*.5,.02); top=h*.8; bot=-h*1.2; d=(length(vec2(p.x/w,(p.y+h*.2)/h))-1.)*min(w,h);} // a round "o"
  float edge=aa(d-line);
  vec3 m=mix(ink,ins,aa(d+line*.2));
  m=mix(m,ton,aa(length((p-vec2(0.,bot+op*.12))/vec2(w*.62,max(op*.5,1e-3)))-1.)*step(.02,op)*aa(d+line*.2));
  if(teeth>0.){
    float zig=1.-abs(fract(u*3.+.5)*2.-1.), z=teeth>2.5?ts*(1.-abs(u-.42)*w/(ts*.55)):teeth>1.5?op*.38:op*.12+ts*zig;
    float white=aa(top-p.y-z); if(teeth<1.5&&ts>.05)white=max(white,aa(p.y-bot-ts*.75*(1.-zig)));
    m=mix(m,vec3(1.),white*step(.03,op)*aa(d+line*.2));
  }
  c=mix(c,m,edge); g=mix(g,.25,edge);
}
void main(){
  if(uHullCol.a>0.){o=vec4(uHullCol.rgb,1.)*uAlpha;return;}
  vec3 q=vQ,p=vQ,nr=vNr,col=vec3(1.);float gloss=.3,jelly=0.,glow=0.;int id=vId;
  ${paint}
  vec3 n=normalize(vN),l=normalize(uKey),v=vec3(0.,0.,1.);
  float nl=dot(n,l),wrap=clamp(nl*.62+.42,0.,1.); wrap=smoothstep(0.,1.,wrap);
  float ao=mix(.42,1.,vAo),nv=clamp(n.z,0.,1.),fr=pow(1.-nv,3.);
  vec3 deep=col*col*(3.-2.*col)*.55+col*.12;                   // shadows stay colourful, never grey
  vec3 lit=mix(deep*1.05,col,wrap*ao);
  vec3 c=lit*uKeyCol+col*mix(uGround,uSky,n.y*.5+.5)*ao;
  if(jelly>0.){
    // light goes in at the lit side and gathers on the far side; thin edges are deep and rich, ears and hands glow
    vec3 far=normalize(vec3(-l.x,-l.y*.9,.35)); float thru=pow(clamp(dot(n,far)*.5+.5,0.,1.),2.2);
    vec3 rich=col*col*vec3(.75,.55,.7)+col*.06, hot=mix(col,vec3(1.,.9,.85),.3);
    vec3 j=mix(rich,col*1.02,smoothstep(.1,.95,nv)*.75+.1); j=mix(j,hot,thru*.7*ao); j*=mix(.72,1.08,ao);
    j=j*(uKeyCol*.72+uSky*.75)+hot*uMood.w*1.3*nv;
    c=mix(c,j,jelly);
  }
  vec3 hv=normalize(l+v); float sp=pow(max(dot(n,hv),0.),mix(14.,130.,gloss));
  c+=vec3(1.)*sp*gloss*mix(.25,.95,gloss)*length(uKeyCol)*.58;
  c+=uRim*fr*clamp(n.y*.6+.55,0.,1.)*ao*(.5+gloss*.6);
  c+=col*glow+col*uMood.w*.25;
  c=mix(c,uFlash.rgb,uFlash.a);
  c=c/(1.+max(max(c.r,max(c.g,c.b))-1.,0.)*.55);
  float a=1.-jelly*uThru*smoothstep(.15,1.,nv)*(1.-uFlash.a); // jelly lets the scene behind it through
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*a,a)*uAlpha;
}`;

export function createStage(size = 1024) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!gl) return null;
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
  const sh = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + src.split("\n").map((l, i) => `${i + 1}: ${l}`).filter((_, i, a) => gl.getShaderInfoLog(s).includes(`0:${i + 1}:`)).join("\n"));
    return s;
  };
  function load(def, mesh) {
    const p = gl.createProgram(), nb = Math.max(1, mesh.bones.length);
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS(nb))); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS(paintCode(def, mesh.parts))));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const U = {}, count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) { const n = gl.getActiveUniform(p, i).name; U[n.replace("[0]", "")] = gl.getUniformLocation(p, n); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    [[mesh.pos, 3], [mesh.nor, 3], [mesh.misc, 2], [mesh.bone, 4]].forEach(([d, n], i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);
    return { def, mesh, p, U, vao, nb, pal: palette(def.pal ?? []), buf: { piv: new Float32Array(nb * 3), rot: new Float32Array(nb * 3), mov: new Float32Array(nb * 3), sca: new Float32Array(nb).fill(1) } };
  }
  const LIGHT = {
    day: { key: [-0.45, 0.75, 0.62], keyCol: [0.98, 0.95, 0.9], sky: [0.34, 0.36, 0.42], ground: [0.2, 0.15, 0.17], rim: [0.55, 0.6, 0.75] },
    match: { key: [0.75, 0.25, 0.6], keyCol: [0.95, 0.93, 0.88], sky: [0.2, 0.23, 0.36], ground: [0.1, 0.1, 0.16], rim: [0.4, 0.5, 0.8] },
    fill: { key: [0, 0, 1], keyCol: [0, 0, 0], sky: [0, 0, 0], ground: [0, 0, 0], rim: [0, 0, 0] },
  };
  // w, h: picture size in px; ppu: px per unit; ox, oy: where the feet stand (px from left, px from bottom)
  function draw(hero, body, { w, h, ppu, ox = w / 2, oy = h * 0.12, yaw = 0.66, tilt = 0.09, light = "day", outline = 0, outlineColor = "#000000", black = false, alpha = 1, left = 0, bottom = 0 }) {
    const { U, buf, mesh, p } = hero, { s } = body, L = LIGHT[black ? "fill" : light];
    w = Math.min(canvas.width, Math.round(w)); h = Math.min(canvas.height, Math.round(h));
    gl.viewport(left, bottom, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(left, bottom, w, h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(p); gl.bindVertexArray(hero.vao);
    mesh.bones.forEach((b, i) => { const q = s.B[b.name]; buf.piv.set(b.pivot, i * 3); buf.rot.set(q.rot, i * 3); buf.mov.set(q.move, i * 3); buf.sca[i] = q.scale; });
    gl.uniform3fv(U.uPiv, buf.piv); gl.uniform3fv(U.uRot, buf.rot); gl.uniform3fv(U.uMov, buf.mov); gl.uniform1fv(U.uSca, buf.sca);
    gl.uniformMatrix3fv(U.uRoot, false, rootMatrix(s, yaw)); gl.uniform3f(U.uPos, s.x, s.y + (s.bob ?? 0), 0);
    gl.uniform4f(U.uBody, s.sq, s.height, s.ripple, s.ripT); gl.uniform2f(U.uLag, s.lag[0], 0); gl.uniform1f(U.uHard, hero.def.hard ?? 9); if (U.uPal) gl.uniform3fv(U.uPal, s.pal ?? hero.pal);
    gl.uniform3f(U.uCam, ox, oy, tilt); gl.uniform1f(U.uAlpha, alpha); gl.uniform1f(U.uThru, light === "match" ? 0.06 : 0.34);
    gl.uniform3fv(U.uKey, L.key); gl.uniform3fv(U.uKeyCol, L.keyCol); gl.uniform3fv(U.uSky, L.sky); gl.uniform3fv(U.uGround, L.ground); gl.uniform3fv(U.uRim, L.rim);
    gl.uniform4f(U.uFace, s.eye, s.lid, s.open, s.smile); gl.uniform4f(U.uMood, s.look[0], s.look[1], s.wide, s.light * 0.8);
    gl.uniform4f(U.uFlash, black ? 0 : 1, black ? 0 : 1, black ? 0 : 1, black ? 1 : s.flash * 0.75);
    if (outline > 0) {
      const n = parseInt(outlineColor.slice(1), 16);
      gl.depthMask(false); gl.cullFace(gl.FRONT); gl.uniform4f(U.uView, ppu, w, h, outline); gl.uniform4f(U.uHullCol, (n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1);
      gl.drawElements(gl.TRIANGLES, mesh.idx.length, gl.UNSIGNED_INT, 0);
    }
    gl.depthMask(true); gl.cullFace(gl.BACK); gl.uniform4f(U.uView, ppu, w, h, 0); gl.uniform4f(U.uHullCol, 0, 0, 0, 0);
    gl.drawElements(gl.TRIANGLES, mesh.idx.length, gl.UNSIGNED_INT, 0);
    return { canvas, sx: 0, sy: canvas.height - h, w, h };
  }
  return { gl, canvas, load, draw };
}
