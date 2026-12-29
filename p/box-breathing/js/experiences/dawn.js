// Travel. A flight over mountains that starts at night and ends at sunrise. Breathing in lifts you above the clouds.
import { PRELUDE } from '../core/gl.js';
import { ref, onMounted, onUnmounted } from '../../../shared/vue.js';
import { onFrame } from '../core/painter.js';
import { now } from '../core/session.js';
import { locate, total } from '../core/breath.js';
const frag = PRELUDE + `
out vec4 o;
float path(float z){ return sin(z*.21)*.9+sin(z*.083+1.)*1.3; }
float land(vec2 p,int n){
  float a=0.,b=1.; vec2 q=mat2(.8,.6,-.6,.8)*p*.42+3.7,d=vec2(0.);
  for(int i=0;i<n;i++){ // height with its slope, so steep ground gets less fine detail, as if worn by water
    vec2 k=floor(q),f=q-k,u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.); ivec2 g=ivec2(k);
    float A=cell(g),B=cell(g+ivec2(1,0)),C=cell(g+ivec2(0,1)),D=cell(g+ivec2(1,1)),e=A-B-C+D;
    d+=du*(vec2(B-A,C-A)+e*u.yx); a+=b*(A+(B-A)*u.x+(C-A)*u.y+e*u.x*u.y)/(1.+dot(d,d)); b*=.49; q=mat2(1.6,-1.2,1.2,1.6)*q; }
  float side=abs(p.x-path(p.y)); return a*1.75*(.22+.78*smoothstep(.3,3.6,side))+.12*smoothstep(4.,12.,side)*5.-.25;
}
vec3 sunDir(){ return normalize(vec3(.10,mix(-.10,.17,uJourney),1.)); }
vec3 sunCol(){ return mix(vec3(.16,.20,.36),mix(vec3(1.5,.52,.24),vec3(1.9,1.2,.68),smoothstep(.55,1.,uJourney)),smoothstep(.12,.6,uJourney)); }
// disc is false when the sky is only used as a colour for fog and light
vec3 sky(vec3 d,bool disc){
  float j=uJourney,up=max(d.y,0.); vec3 s=sunDir(); float m=max(dot(d,s),0.);
  vec3 low=mix(vec3(.03,.045,.11),mix(vec3(.85,.31,.22),vec3(1.05,.68,.42),smoothstep(.5,1.,j)),smoothstep(.08,.65,j));
  vec3 mid=mix(vec3(.014,.022,.065),vec3(.36,.30,.46),smoothstep(.15,1.,j)),top=mix(vec3(.003,.006,.022),vec3(.07,.17,.40),smoothstep(.2,1.,j));
  vec3 c=mix(mix(low,mid,smoothstep(0.,.2,up)),top,smoothstep(.12,.65,up));
  c+=sunCol()*(pow(m,9.)*.22+(disc?pow(m,90.)*.35+pow(m,900.)*.8:0.))*smoothstep(.05,.5,j);
  if(disc) c+=smoothstep(.99955,.9997,m)*vec3(14.,9.,5.)*smoothstep(-.03,.03,s.y);
  vec2 g=d.xy/max(d.z,.2)*85.,id=floor(g); float h=hash(id); c+=step(.95,h)*smoothstep(.15,0.,length(fract(g)-.5))*h*(1.-smoothstep(.1,.6,j))*smoothstep(.03,.3,up)*.8;
  float cir=fbm(vec2(d.x*2.4,d.y*9.)+vec2(uTime*.006,3.),6); c=mix(c,c+sunCol()*.34,smoothstep(.48,.85,cir)*smoothstep(.04,.2,up)*smoothstep(.7,.25,up)*smoothstep(.1,.6,j));
  return c;
}
float mist(vec3 p,int n){
  vec3 q=p*vec3(1.1,2.5,1.1)+vec3(uTime*.03,-uTime*.012,0.); float a=.5,s=0.; for(int i=0;i<n;i++){ s+=a*noise3(q); q=q*2.03+vec3(11.3,7.1,3.7); a*=.5; }
  float shape=smoothstep(1.02,.68,p.y+.0)*smoothstep(-.2,.35,p.y); return clamp((s-.62+.42*shape)*4.2,0.,1.)*shape;
}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uUnit; float z=uTime*.16; vec3 S=sunDir(),sc=sunCol();
  vec3 ro=vec3(path(z),mix(1.02,1.72,uLevel),z); float turn=(path(z+2.5)-path(z))*.12;
  vec3 rd=normalize(vec3(uv.x+turn,uv.y-mix(.02,.15,uLevel),1.25)); 
  float far=42.,t=.05; int n=int(60.+120.*uQ); bool hit=false;
  for(int i=0;i<n;i++){ vec3 p=ro+rd*t; float h=p.y-land(p.xz,6); if(h<.0014*t){hit=true;break;} t+=max(h*.34,.0022*t); if(t>far||(p.y>3.6&&rd.y>0.)) break; }
  vec3 bg=sky(rd,true),c=bg; if(!hit) t=far;
  else{
    vec3 p=ro+rd*t; int k=int(8.+5.*uQ); float e=.0016*t+.001,h=land(p.xz,k); vec3 N=normalize(vec3(h-land(p.xz+vec2(e,0.),k),e,h-land(p.xz+vec2(0.,e),k)));
    float grain=fbm(p.xz*24.,4),snow=smoothstep(.52,.78,N.y+.22*(grain-.5))*smoothstep(.45,1.15,p.y+grain*.3);
    vec3 alb=mix(mix(vec3(.055,.05,.055),vec3(.10,.085,.08),grain),vec3(.62,.68,.8),snow);
    float sun=max(dot(N,normalize(S+vec3(0.,.12,0.))),0.),sh=1.; vec3 q=p; float st=.05;
    for(int i=0;i<int(4.+12.*uQ);i++){ q=p+normalize(S+vec3(0.,.1,0.))*st; sh=min(sh,.5+9.*(q.y-land(q.xz,5))/st); st*=1.45; if(sh<0.) break; }
    c=alb*(sc*sun*clamp(sh,0.,1.)*1.7+sky(vec3(0.,.55,.8),false)*(.55+.45*N.y)*1.5+sky(vec3(0.,.02,1.),false)*.18*max(0.,N.z*-.5+.5));
    c+=sc*pow(clamp(1.+dot(N,rd),0.,1.),4.)*.12*max(0.,dot(rd,S));
  }
  float hz=1.-exp(-pow(t*.047,1.6)); c=mix(c,sky(normalize(vec3(rd.x,.015,rd.z)),false),hit?hz:0.);
  // The sea of cloud, sampled where the ray is inside its layer
  float lo=-.15,hi=1.05,ta=0.,tb=min(t,24.); if(abs(rd.y)>1e-4){ float a=(lo-ro.y)/rd.y,b=(hi-ro.y)/rd.y; ta=max(ta,min(a,b)); tb=min(tb,max(a,b)); } else if(ro.y>hi) tb=-1.;
  if(tb>ta){
    int cn=int(8.+40.*uQ),oc=uQ>.8?4:3; float T=1.,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),prev=ta; vec3 sum=vec3(0.);
    float ph=.45+1.5*pow(max(dot(rd,S),0.),6.); vec3 amb=sky(vec3(0.,.6,.8),false)*.95+sky(vec3(0.,.05,1.),false)*mix(.2,.07,uJourney);
    for(int i=0;i<cn;i++){ float f=(float(i)+j)/float(cn),s=ta+(tb-ta)*f*f; vec3 p=ro+rd*s; float ds=s-prev; prev=s; float d=mist(p,oc)*smoothstep(0.,1.4,s);
      if(d>.01){ float sha=mist(p+S*.16+vec3(0.,.05,0.),2); vec3 col=amb*(.35+.65*smoothstep(.2,1.,p.y))+sc*ph*exp(-sha*2.6)*mix(.8,.42,uJourney); col=mix(col,sky(normalize(vec3(rd.x,.02,rd.z)),false)*.85,1.-exp(-s*.06));
        float a=1.-exp(-d*ds*3.4); sum+=T*a*col; T*=1.-a; if(T<.02) break; } }
    c=c*T+sum;
  }
  o=vec4(max(c,0.)*mix(1.,.5,smoothstep(.35,1.,uJourney)),1.); // the eye adjusts as it gets light
}`;
const Hud = {
  props: ['session', 'word'],
  setup(props) {
    const el = ref(null); let stop;
    // The route ahead: the next breaths as a line of hills, moving towards the marker.
    onMounted(() => {
      stop = onFrame(() => {
        const c = el.value, p = props.session.pattern; if (!c || !p) return; const w = c.clientWidth, h = c.clientHeight, k = Math.min(devicePixelRatio || 1, 2);
        if (c.width !== Math.round(w * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
        const g = c.getContext('2d'), next = props.session.next ?? p, T = total(p), span = 16, x0 = w * .22, y = l => h - 8 - l * (h - 18); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
        const at = s => s < 0 ? locate(p, Math.max(0, s)).level : s < T ? locate(p, s).level : locate(next, s - T).level;
        const line = (a, b, color, width) => { g.beginPath(); for (let x = a; x <= b; x += 2) { const s = now.t + (x - x0) / w * span; g[x === a ? 'moveTo' : 'lineTo'](x, y(at(s))); } g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'round'; g.stroke(); };
        line(x0, w, 'rgba(255,255,255,.75)', 2); line(0, x0, 'rgba(255,255,255,.3)', 2);
        g.beginPath(); g.arc(x0, y(now.level), 6, 0, 7); g.fillStyle = '#fff'; g.fill();
      });
    });
    onUnmounted(() => stop?.());
    return { el };
  },
  template: `<div class="hud hud-dawn"><p class="hud-word" :key="session.side">{{word}}</p><canvas ref="el" aria-hidden="true"></canvas></div>`,
};
export default {
  id: 'dawn', name: 'Dawn', verb: 'Travel', track: 'dawn', color: '#1a1a30',
  what: 'A flight over mountains',
  line: 'Fly from night to sunrise. Each breath in lifts you over the clouds, and the sun is up when you finish.',
  how: 'Breathe in to climb above the clouds. Breathe out to come down. No counting: follow the line.',
  scene: { frag, bloom: .55, exposure: 1.05 }, Hud,
};
