// Watch. The moon rises over the sea as you breathe in and sets as you breathe out.
import { PRELUDE } from '../core/gl.js';
const frag = PRELUDE + `
out vec4 o;
float amp(){ return .75+.55*uLevel; }
// Many sharp-crested waves, each one pushing the next sideways a little, as wind does.
float sea(vec2 p,int n){
  float f=.55,a=1.,s=0.,w=0.,ang=.6;
  for(int i=0;i<n;i++){ vec2 d=vec2(sin(ang),cos(ang)); float x=dot(d,p)*f+uTime*(.55+.42*sqrt(f)),e=exp(sin(x)-1.);
    p-=d*e*cos(x)*a*.36; s+=e*a; w+=a; a*=.8; f*=1.19; ang+=2.4; }
  return (s/w-1.)*amp();
}
vec3 moonDir(){ float e=mix(-.045,.185,uLevel); return normalize(vec3(0.,e,1.)); }
vec3 sky(vec3 d,bool sharp){
  vec3 m=moonDir(); float up=max(d.y,0.),md=max(dot(d,m),0.),lit=.35+.65*uLevel;
  vec3 c=mix(vec3(.012,.036,.055),vec3(.0015,.004,.014),pow(up,.45)*1.15);
  c+=vec3(.10,.17,.19)*lit*pow(md,14.)*.34+vec3(.5,.52,.45)*lit*pow(md,260.)*.16;
  float r=length(d-m)/.088;                                   // moon disc
  vec2 q=(d.xy-m.xy)*42.;
  float disc=smoothstep(1.,.96,r)*step(0.,d.z);
  float marks=sharp?.42+.72*smoothstep(.3,.68,fbm(q*.62+3.,7)):.9;
  c+=disc*vec3(1.,.93,.78)*marks*(sqrt(max(0.,1.-r*r))*.35+.65)*(sharp?.72:3.2);
  if(sharp){
    vec2 g=d.xy/max(d.z,.2)*95.,id=floor(g); float h=hash(id); vec2 off=vec2(hash(id+3.1),hash(id+7.7))*.6-.3;
    c+=step(.955,h)*smoothstep(.16,0.,length(fract(g)-.5+off))*(.45+.4*sin(uTime*(1.+h*3.)+h*90.))*smoothstep(.02,.25,d.y)*(1.-disc)*(1.3-.5*uLevel);
    float b=fbm(vec2(d.x*3.2+uTime*.008,d.y*17.),6),bands=smoothstep(.5,.85,b)*smoothstep(0.,.05,d.y)*smoothstep(.55,.1,d.y);
    c=mix(c,vec3(.035,.06,.075)+vec3(.55,.55,.5)*pow(md,40.)*lit,bands*.72);
  }
  return c;
}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uUnit; float t=uTime*.25;
  vec3 ro=vec3(0.,1.28+.2*sin(t*.9)*.3-.28*uLevel,t),rd=normalize(vec3(uv.x,uv.y+.09,1.35));
  vec3 c;
  if(rd.y>=-.0015) c=sky(rd,true);
  else{
    int n=int(9.+7.*uQ); float A=amp(),a=ro.y/-rd.y,b=(ro.y+A)/-rd.y,d=a;
    for(int i=0;i<int(24.+46.*uQ);i++){ vec3 p=ro+rd*d; float gap=p.y-sea(p.xz,n); if(gap<.0015*d||d>b) break; d+=max(gap,.004*d); }
    d=min(d,b); vec3 p=ro+rd*d; int m=int(16.+18.*uQ); float e=.006+.0016*d;
    float h=sea(p.xz,m); vec3 nn=normalize(vec3(h-sea(p.xz+vec2(e,0.),m),e,h-sea(p.xz+vec2(0.,e),m)));
    nn=normalize(mix(nn,vec3(0.,1.,0.),.82*min(1.,sqrt(d*.011))));
    float F=.03+.97*pow(1.-max(dot(nn,-rd),0.),5.); vec3 r=reflect(rd,nn); r.y=abs(r.y);
    float crest=clamp(1.+h/A,0.,1.);
    vec3 deep=vec3(.002,.018,.026)+vec3(.02,.12,.12)*crest*crest*(.2+.8*uLevel)*(.35+.65*pow(max(dot(rd,moonDir()),0.),6.));
    c=deep+F*sky(r,false);
    c=mix(c,sky(normalize(vec3(rd.x,.004,rd.z)),false)*.8,smoothstep(25.,190.,d)*.85);
  }
  o=vec4(max(c,0.),1.);
}`;
export default {
  id: 'tide', name: 'Tide', verb: 'Watch', track: 'tide', color: '#07181d',
  what: 'The moon over the sea',
  line: 'The moon rises as you breathe in and sets as you breathe out. Nothing to do but watch.',
  how: 'Breathe in as the moon rises. Hold while it hangs. Breathe out as it sets.',
  scene: { frag, bloom: .5, exposure: 1.1 },
  Hud: { props: ['session', 'word'], template: `<div class="hud hud-tide"><p class="hud-word" :key="session.side">{{word}}</p><p class="hud-count">{{session.count}}</p></div>` },
};
