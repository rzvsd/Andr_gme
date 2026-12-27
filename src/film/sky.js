import * as THREE from "three";

// Deep space behind everything: stars in three sizes and a slow violet nebula. Drawn on the inside of a huge ball, so
// it turns with the camera like a real sky. Values are linear light; a few stars are bright enough to bloom.

const VS = `varying vec3 vDir;void main(){vDir=normalize(position);vec4 p=modelViewMatrix*vec4(position,0.);gl_Position=projectionMatrix*vec4(p.xyz,1.);gl_Position.z=gl_Position.w*.99999;}`;
const FS = `
varying vec3 vDir;uniform float uTime,uStars,uNebula,uWarm;uniform vec3 uWarmDir;
float h31(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){return vec3(h31(p),h31(p+17.3),h31(p+41.7));}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec3(7.1,3.3,1.7);a*=.5;}return s;}
vec3 stars(vec3 d,float scale,float size,float many){
  vec3 p=d*scale,c=floor(p);vec3 acc=vec3(0.);
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
    vec3 cell=c+vec3(x,y,z);vec3 r=h33(cell);if(r.x>many)continue;
    vec3 sp=normalize(cell+.2+.6*h33(cell+3.1));float dist=length(d-sp)*scale;
    float tw=.75+.25*sin(uTime*(1.5+r.y*3.)+r.z*40.);
    float b=pow(r.y,3.)*3.+.25;
    vec3 tint=mix(vec3(.75,.85,1.),vec3(1.,.86,.7),r.z);
    acc+=tint*b*tw*exp(-dist*dist/(size*size));
  }
  return acc;
}
void main(){
  vec3 d=normalize(vDir);
  vec3 q=d*1.6+vec3(.3,1.2,-.7);
  float warp=fbm(q*1.3+2.);
  float n=fbm(q+warp*.9),band=exp(-pow((d.y*.9+d.x*.35-.08)*2.6,2.));
  float cloud=smoothstep(.38,.78,n)*(.35+.9*band);
  vec3 neb=mix(vec3(.004,.003,.014),vec3(.03,.011,.062),cloud);
  neb=mix(neb,vec3(.075,.018,.07),smoothstep(.62,.9,n)*band*.8);
  neb+=vec3(.003,.016,.026)*smoothstep(.5,.85,fbm(q*.8-3.+warp))*.7;
  float dark=smoothstep(.45,.7,fbm(q*2.2+9.));
  neb*=1.-.55*dark*band;
  vec3 col=vec3(.0012,.0012,.004)+neb*uNebula*2.3;
  col+=vec3(1.,.55,.22)*uWarm*pow(max(dot(d,normalize(uWarmDir)),0.),6.)*(.6+.8*cloud);
  vec3 st=stars(d,70.,.03,.1)*2.2+stars(d,160.,.035,.22)*.5+stars(d,330.,.05,.5)*.1;
  col+=st*uStars*(1.-.6*cloud*band);
  gl_FragColor=vec4(col,1.);
}`;

export function createSky() {
  const uniforms = { uTime: { value: 0 }, uStars: { value: 1 }, uNebula: { value: 1 }, uWarm: { value: 0 }, uWarmDir: { value: new THREE.Vector3(0, 0, -1) } };
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 5), new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms, side: THREE.BackSide, depthWrite: false, depthTest: true }));
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}
