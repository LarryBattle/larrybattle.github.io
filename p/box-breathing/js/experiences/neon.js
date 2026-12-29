// Trace. A light runs around a neon square in a wet room, one side for each part of the breath. Follow it with a finger.
import { PRELUDE } from '../core/gl.js';
import { ref, onUnmounted } from '../../../shared/vue.js';
import { onFrame, pointer } from '../core/painter.js';
import { now } from '../core/session.js';
const HALF = .3, UP = .05; // half the square's side and how far it sits above the middle, in units
const frag = PRELUDE + `
out vec4 o; const float S=${HALF.toFixed(3)}; const vec2 C=vec2(0.,${UP.toFixed(3)});
const vec3 COL[4]=vec3[4](vec3(.10,.95,.72),vec3(1.,.72,.30),vec3(1.,.22,.36),vec3(.30,.42,1.));
vec2 corner(int i){ i&=3; return S*vec2(i==0||i==1?-1.:1.,i==0||i==3?-1.:1.); }
float seg(vec2 p,vec2 a,vec2 b,out float h){ vec2 q=p-a,d=b-a; h=clamp(dot(q,d)/dot(d,d),0.,1.); return length(q-d*h); }
vec2 head(){ int i=int(uBox)&3; return mix(corner(i),corner(i+1),fract(uBox)); }
// How far p is from the lit part of side i, or a long way if it is dark
float lit(vec2 p,int i){ int k=int(uBox)&3; float h; return i>k?9.:seg(p,corner(i),i<k?corner(i+1):head(),h); }
// Light from the tubes at p. soft widens it, for haze and rough reflections.
vec3 tubes(vec2 p,float soft){
  vec3 c=vec3(0.); float h;
  for(int i=0;i<4;i++){
    float d=seg(p,corner(i),corner(i+1),h),at=float(i)+h,far=lit(p,i);
    float age=max(0.,uBox-at),fade=mix(1.,.5,smoothstep(0.,3.5,age)),on=mix(.035,fade,smoothstep(.02,-.02,at-uBox));
    float core=smoothstep(.0085+soft,.002,d)*(soft>0.?.3:1.),halo=.0052/(far+.012+soft)*exp(-far*2.6)*fade;
    c+=COL[i]*halo*1.5+mix(COL[i],vec3(1.),.22)*core*on*1.9+COL[i]*.012*smoothstep(.011+soft,.009,d);
  }
  float r=length(p-head()); int k=int(uBox)&3; vec3 hc=mix(COL[k],vec3(1.),.5+.3*uTouch);
  c+=hc*((.0035+.006*uTouch)/(r*r+.0009+soft*.02)*exp(-r*7.)*.42);
  return c;
}
vec3 scene(vec2 p,float soft){
  vec3 L=tubes(p-C,soft); vec2 b=vec2(p.x*7.+step(1.,mod(p.y*17.,2.))*.5,p.y*17.),f=abs(fract(b)-.5);
  float mortar=smoothstep(.5,.44,f.x)*smoothstep(.5,.40,f.y),tex=.55+.7*fbm(p*26.,5),tone=.7+.5*hash(floor(b));
  // Light on the brick wall: a wide, soft sum of the same tubes
  vec3 w=vec3(0.); for(int i=0;i<4;i++){ float d=lit(p-C,i); w+=COL[i]/(1.+d*d*55.); }
  w+=vec3(.6)*(1.+uTouch)/(1.+pow(length(p-C-head()),2.)*120.);
  return L+w*mix(.012,.052,mortar)*tex*tone+vec3(.0035,.004,.007);
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uRes)/uUnit; const float F=-.36; vec3 c;
  if(p.y>F) c=scene(p,0.);
  else{
    float z=1./(F-p.y+.06),depth=(F-p.y); vec2 g=vec2(p.x*z*.35,z*.5); // the floor, seen at a low angle
    float wet=smoothstep(.36,.6,fbm(g*2.1+3.,5)),rough=mix(.055,.004,wet);
    vec2 rip=vec2(noise(g*vec2(9.,26.)+uTime*.35),noise(g*vec2(11.,30.)-uTime*.3+40.))-.5;
    int n=int(3.+11.*uQ); c=vec3(0.); float j=hash(gl_FragCoord.xy);
    for(int i=0;i<n;i++){ float k=(float(i)+j)/float(n),a=k*39.; vec2 q=vec2(p.x,2.*F-p.y)+rip*vec2(.03,.11)*(.3+depth*3.)+vec2(cos(a)*.4,sin(a)*2.2)*sqrt(k)*rough*(.2+depth*3.);
      c+=scene(q,rough*.35); }
    c=c/float(n)*mix(.24,.74,wet)*(1.-depth*.6)+vec3(.002,.002,.004);
    c+=tubes(vec2(p.x,(F-p.y)*.5+.0)-vec2(0.,-.06),.2)*.05*(.4+fbm(g*18.,4));
  }
  // Drizzle haze in the light
  c*=1.+.25*(fbm(p*3.+vec2(uTime*.05,uTime*.02),4)-.5);
  o=vec4(c,1.);
}`;
const Hud = {
  props: ['session', 'word'],
  setup(props) {
    const share = ref(0), on = ref(false), tried = ref(false); let near = 0, all = 0;
    const corner = i => [[-1, -1], [-1, 1], [1, 1], [1, -1]][i & 3].map(x => x * HALF);
    const stop = onFrame(dt => {
      const i = Math.floor(now.box) & 3, k = now.box % 1, a = corner(i), b = corner(i + 1);
      const far = Math.hypot(pointer.x - (a[0] + (b[0] - a[0]) * k), pointer.y - UP - (a[1] + (b[1] - a[1]) * k)), hit = pointer.down && far < .09;
      pointer.touch += ((hit ? 1 : 0) - pointer.touch) * Math.min(1, dt * 7);
      if (pointer.down && props.session.status === 'run') { tried.value = true; all += dt; if (hit) near += dt; share.value = Math.round(near / all * 100); }
      on.value = hit;
    });
    onUnmounted(() => { stop(); pointer.touch = 0; });
    return { share, on, tried };
  },
  template: `<div class="hud hud-neon"><div class="neon-in"><p class="hud-count">{{session.count}}</p><p class="hud-word" :key="session.side">{{word}}</p></div>
  <p class="hud-tip">{{tried ? (on ? 'With the light' : 'Find the light') + ', ' + share + '% so far' : 'Hold a finger on the light and follow it'}}</p></div>`,
};
export default {
  id: 'neon', name: 'Neon', verb: 'Trace', track: 'neon', color: '#0a0b12',
  what: 'A light going round a square',
  line: 'A light runs round a square, one side for each part of the breath. Follow it with a finger.',
  how: 'Up the side, breathe in. Over the top, hold. Down, breathe out. Back along the bottom, hold.',
  scene: { frag, bloom: .8, exposure: 1.2 }, Hud,
};
