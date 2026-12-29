// Listen. Almost dark, made for closed eyes: sound and vibration lead, and a tap anywhere pauses.
import { PRELUDE } from '../core/gl.js';
const frag = PRELUDE + `
out vec4 o;
vec3 heat(float x){ return vec3(1.,.30,.055)*x+vec3(1.,.62,.22)*x*x*.9+vec3(.5,.6,.7)*x*x*x*x*.5; }
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uRes)/uUnit; float t=uTime*.1,R=.15+.055*uLevel,L=.10+.90*uLevel; int n=int(4.+4.*uQ);
  vec3 c=vec3(0.); float r=length(p);
  // The coal: a sphere with glowing cracks
  if(r<R*1.12){
    float zz=sqrt(max(0.,1.-r*r/(R*R))); vec3 N=vec3(p/R,zz); vec2 q=N.xy/(1.+zz)*5.;
    vec2 w=vec2(fbm(q+t,n),fbm(q+9.-t,n)); float v=fbm(q*1.3+w*2.6,n),crack=pow(1.-abs(v*2.-1.),7.),bed=fbm(q*.7+w+t*2.,n);
    float edge=smoothstep(1.03+.09*(v-.5),.93,r/R); c+=(heat(crack*crack*L*.62+bed*bed*L*.13)+vec3(.010,.007,.006)*(.4+bed))*edge*(.45+.55*zz);
  }
  c+=vec3(1.,.24,.05)*L*(.0007/(r*r+.018)+.016*exp(-r*5.5))*(.75+.5*fbm(p*3.-vec2(0.,uTime*.12),n));
  // Smoke
  vec2 s=p-vec2(0.,.05); float sm=fbm(vec2(s.x*4.+fbm(vec2(s.x*3.,s.y*2.-uTime*.09),n)*1.6,s.y*2.4-uTime*.13),n+1);
  c+=vec3(.42,.16,.07)*smoothstep(.45,.85,sm)*exp(-abs(s.x)*6./(1.+max(s.y,0.)*2.2))*smoothstep(-.05,.25,s.y)*exp(-s.y*2.6)*(.02+.12*L);
  // Sparks, let go on the breath out
  for(int i=0;i<int(6.+16.*uQ);i++){ float f=float(i),k=fract(uTime*(.05+.05*hash(vec2(f,1.)))+hash(vec2(f,2.))); vec2 at=vec2((hash(vec2(f,3.))-.5)*.3+sin(k*9.+f)*.05*k,.05+k*.75);
    float d=length(p-at); c+=vec3(1.,.42,.12)*(.0000055/(d*d+.0000035))*(1.-k)*smoothstep(0.,.1,k)*(.15+.85*uLevel); }
  o=vec4(c,1.);
}`;
export default {
  id: 'ember', name: 'Ember', verb: 'Listen', track: 'ember', color: '#080302', tap: 'pause', sound: true,
  what: 'A dim glow, for closed eyes',
  line: 'For closed eyes. Soft chimes lead, and the screen stays nearly dark.',
  how: 'Close your eyes. Two chimes going up mean in, one means hold, two coming down mean out. Tap to pause.',
  scene: { frag, bloom: .7, exposure: .8 },
  Hud: { props: ['session', 'word'], template: `<div class="hud hud-ember"><p class="hud-word" :key="session.side">{{word}}</p></div>` },
};
