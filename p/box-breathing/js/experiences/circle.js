// Simple. One circle that grows and shrinks. In a session it is plain CSS (.plain-orb), so it is almost no work
// for the computer. The scene below is only for its preview in the overview.
import { PRELUDE } from '../core/gl.js';
const frag = PRELUDE + `
out vec4 o;
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uRes)/uUnit; float R=.28*(.4+.6*uLevel),r=length(p),edge=1.5/uUnit;
  vec3 c=mix(vec3(.004,.016,.02),mix(vec3(.50,.80,.78),vec3(.035,.20,.23),clamp(r/R,0.,1.)),smoothstep(R+edge,R-edge,r));
  o=vec4(c,1.);
}`;
export default {
  id: 'circle', name: 'Circle', verb: 'Simple', track: 'tide', color: '#0b1a1e', plain: true,
  what: 'A plain circle that grows',
  line: 'One circle that grows and shrinks. Nothing else to look at, and the lightest on your computer.',
  how: 'Breathe in as the circle grows. Hold while it stays. Breathe out as it shrinks.',
  scene: { frag, bloom: .1, exposure: 1 },
  Hud: { props: ['session', 'word'], template: `<div class="hud hud-circle"><p class="hud-count">{{session.count}}</p><p class="hud-word" :key="session.side">{{word}}</p></div>` },
};
