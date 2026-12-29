// Steer. Up to two million particles gather into a sphere, lock into a box and fall back into a spiral. Drag to turn it.
import { PRELUDE } from '../core/gl.js';
const frag = PRELUDE + `
out vec4 o;
void main(){ vec2 uv=(gl_FragCoord.xy-.5*uRes)/uUnit; vec2 q=uv+uLook.xy*.12;
  float a=fbm(q*1.6+uTime*.01,6),b=fbm(q*2.7-a*1.8+4.,6),r=dot(uv,uv);
  vec3 c=vec3(.003,.003,.008)+vec3(.05,.014,.06)*pow(b,3.4)*1.5+vec3(.008,.03,.06)*pow(a,3.6)*1.7;
  c+=vec3(.08,.035,.03)*exp(-r*7.)*(.3+uLevel);
  vec2 g=q*70.,id=floor(g); float h=hash(id); c+=step(.97,h)*smoothstep(.14,0.,length(fract(g)-.5))*.5*h;
  o=vec4(c,1.); }`;
const vert = PRELUDE + `
uniform float uCount; out vec3 vColor;
vec3 rnd(uint n){ uvec3 v=uvec3(n,n*1664525u+1013904223u,n*22695477u+1u); v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return vec3(v>>8u)/16777216.; }
mat2 rot(float a){ float s=sin(a),c=cos(a); return mat2(c,-s,s,c); }
void main(){
  uint id=uint(gl_VertexID); vec3 a=rnd(id),b=rnd(id+7919u*331u); float tau=6.28318;
  // Spiral
  float r=.12+1.5*pow(a.x,.72),arm=floor(a.y*3.)*tau/3.,sp=(b.x+b.y+b.z-1.5); 
  float th=arm+r*2.6+sp*.62/(r+.35)+uTime*.09/(r+.3);
  vec3 gal=vec3(cos(th)*r,(a.z-.5)*(b.x-.5)*.55*exp(-r*1.1),sin(th)*r);
  float ringR=.92+.09*sp; vec3 ring=vec3(cos(th*1.+a.z*tau)*ringR,(b.y-.5)*.05,sin(th+a.z*tau)*ringR);
  gal=mix(gal,ring,uEmpty*step(.35,b.z)*.95);
  // Sphere: a rippling shell with a few grains inside
  float z=a.x*2.-1.,ph=a.y*tau+uTime*.05; vec3 dir=vec3(sqrt(1.-z*z)*cos(ph),z,sqrt(1.-z*z)*sin(ph));
  float rip=noise3(dir*3.2+20.+uTime*.13)+.5*noise3(dir*8.+50.-uTime*.2);
  vec3 ball=dir*(1.02+.16*(rip-.75))*(a.z<.86?1.:pow(b.x,.4));
  // Box: mostly edges, some on the faces
  vec3 cube; float S=.74; int ax=int(b.x*3.); float s1=sign(a.y-.5),s2=sign(a.z-.5),along=(a.x*2.-1.)*S;
  if(b.y<.62) cube=vec3(along,s1*S,s2*S)+(b.zxy-.5)*.022;
  else { vec2 g=vec2(a.x,fract(a.y*2.))*2.-1.; if(b.z<.6) g.x=(floor(g.x*7.)+.5)/7.; cube=vec3(g.x*S,g.y*S,s2*S); }
  cube=ax==0?cube:ax==1?cube.yzx:cube.zxy;
  // Every grain sets off at a slightly different moment
  float w1=smoothstep(b.y*.35,.65+b.y*.35,uLevel),w2=smoothstep(a.z*.4,.6+a.z*.4,uFull);
  vec3 p=mix(gal,ball,w1); float mid=w1*(1.-w1)*4.; p.xz=rot(mid*.7)*p.xz; p=mix(p,cube,w2);
  p+=(vec3(noise3(p*2.3+uTime*.1+9.),noise3(p*2.3+31.),noise3(p*2.3-uTime*.1+63.))-.5)*(.05+.35*mid+.3*w2*(1.-w2)*4.);
  // View
  p.xz=rot(uLook.x+uTime*.06)*p.xz; p.yz=rot(-(uLook.y+.5-.12*uFull))*p.yz;
  float depth=p.z+3.9; vec2 uv=p.xy*1.12*uLook.z/depth;
  vec2 d=uv-uPointer.xy; float dd=dot(d,d); uv+=d/sqrt(dd+1e-5)*uPointer.z*.10*exp(-dd*38.)*(.4+b.x);
  gl_Position=vec4(uv*uUnit*2./uRes,0.,1.);
  float size=max(1.,uUnit*.0019*(.6+a.z*b.z*2.2)*3.9/depth); gl_PointSize=size;
  vec3 warm=vec3(1.,.45,.12),cool=vec3(.12,.28,1.),rose=vec3(.95,.14,.42),ice=vec3(.16,.70,1.);
  vec3 c=mix(mix(warm,rose,smoothstep(.1,.7,r)),cool,smoothstep(.5,1.4,r)); 
  c=mix(c,mix(ice,warm,smoothstep(.55,.95,rip)),w1*.85); c=mix(c,mix(vec3(1.,.74,.42),ice,step(.62,b.y)),w2*.8);
  float spark=1.+9.*step(.9985,b.z)*(.5+.5*sin(uTime*2.+a.x*90.));
  vColor=c*spark*uUnit*uUnit/(uCount*size*size)*mix(.24,.15,w1)*smoothstep(1.2,2.6,depth)*(3.9/depth);
}`;
const dots = `#version 300 es
precision highp float; in vec3 vColor; out vec4 o; void main(){ vec2 p=gl_PointCoord*2.-1.; o=vec4(vColor*max(0.,1.-dot(p,p)*.8),1.); }`;
export default {
  id: 'orbit', name: 'Orbit', verb: 'Steer', track: 'orbit', color: '#0b0714',
  what: 'Glowing dust you can turn',
  line: 'Stardust gathers into a sphere, locks into a box and lets go. Drag to turn it, press to part it.',
  how: 'Breathe in as the dust gathers. Hold while it makes a box. Drag to look around.',
  scene: { frag, points: { vert, frag: dots }, bloom: .8, exposure: 1.1 },
  Hud: { props: ['session', 'word'], template: `<div class="hud hud-orbit"><p class="hud-count">{{session.count}}</p><p class="hud-word" :key="session.side">{{word}}</p></div>` },
};
