// A small WebGL2 renderer: scene in HDR, then bloom, then tone mapping. Scenes only supply GLSL.
// A scene is { frag, points?, bloom?, exposure? }. See experiences/README in ../../README.md.

/** Added to the top of every scene shader. These are the values a scene can use. */
export const PRELUDE = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform vec2 uRes;      // size of the picture in pixels
uniform float uUnit;    // pixels in one unit: the shorter side of the visible part
uniform float uTime;    // seconds
uniform float uQ;       // detail: .4 on weak phones, 1.6 on a top desktop card
uniform float uLevel;   // 0 empty .. 1 full
uniform float uFull;    // rises during the full hold
uniform float uEmpty;   // rises during the empty hold
uniform float uBox;     // 0..4 around the square
uniform float uJourney; // 0..1 through the session
uniform vec3 uPointer;  // finger or mouse in units from the center, and how firmly it is pressed
uniform vec3 uLook;     // turn, tilt, zoom from dragging
uniform float uTouch;   // set by Neon: 1 while the finger is on the light
uniform sampler2D uNoise;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float cell(ivec2 i){ return texelFetch(uNoise,i&255,0).x; }
float noise(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); ivec2 k=ivec2(i);
  return mix(mix(cell(k),cell(k+ivec2(1,0)),f.x),mix(cell(k+ivec2(0,1)),cell(k+ivec2(1,1)),f.x),f.y); }
float noise3(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.-2.*f); vec2 s=textureLod(uNoise,(i.xy+vec2(37.,17.)*i.z+f.xy+.5)/256.,0.).xy; return mix(s.x,s.y,f.z); }
float fbm(vec2 p,int n){ float a=.5,s=0.; for(int i=0;i<n;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
`;
const FULL = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }`;
const HEAD = `#version 300 es
precision highp float; uniform sampler2D uTex,uBloom; uniform vec2 uPx; uniform float uAmt,uExp,uSeed; out vec4 o;
`;
const DOWN = HEAD + `void main(){ vec2 u=gl_FragCoord.xy*uPx; vec2 d=uPx*.5;
  vec3 c=texture(uTex,u).rgb*4.+texture(uTex,u+d).rgb+texture(uTex,u-d).rgb+texture(uTex,u+vec2(d.x,-d.y)).rgb+texture(uTex,u-vec2(d.x,-d.y)).rgb; o=vec4(min(c/8.,vec3(40.)),1); }`;
const UP = HEAD + `void main(){ vec2 u=gl_FragCoord.xy*uPx,d=uPx; vec3 c=vec3(0);
  c+=(texture(uTex,u+vec2(d.x,0)).rgb+texture(uTex,u-vec2(d.x,0)).rgb+texture(uTex,u+vec2(0,d.y)).rgb+texture(uTex,u-vec2(0,d.y)).rgb)*2.;
  c+=texture(uTex,u+d).rgb+texture(uTex,u-d).rgb+texture(uTex,u+vec2(d.x,-d.y)).rgb+texture(uTex,u-vec2(d.x,-d.y)).rgb; o=vec4(c/12.+0.,1); }`;
const FINISH = HEAD + `float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){ vec2 u=gl_FragCoord.xy*uPx; vec3 c=(texture(uTex,u).rgb+texture(uBloom,u).rgb*uAmt)*uExp;
  vec2 v=u-.5; c*=1.-dot(v,v)*.55; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2));
  o=vec4(c+(h(gl_FragCoord.xy+uSeed)-.5)/200.,1); }`;

export function createRenderer() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  let programs, targets, noise, half, vao, par, timer, query = null, spent = 0;

  function setup() {
    programs = new Map(); targets = null; query = null; timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    par = gl.getExtension('KHR_parallel_shader_compile');
    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    // Random values. Green repeats red at an offset, so one lookup gives two layers of 3D noise.
    const n = 256, r = new Float32Array(n * n), px = new Float32Array(n * n * 2); let s = 7;
    for (let i = 0; i < r.length; i++) { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0; r[i] = ((s ^ s >>> 13) >>> 0) / 2 ** 32; }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { px[(y * n + x) * 2] = r[y * n + x]; px[(y * n + x) * 2 + 1] = r[(y + 17) % n * n + (x + 37) % n]; }
    noise = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, noise);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, n, n, 0, gl.RG, gl.FLOAT, px);
    for (const k of ['MIN', 'MAG']) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}_FILTER`], gl.LINEAR);
  }
  setup();
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', setup);

  /** Starts compiling the first time, and returns the program once it is ready. */
  function program(vert, frag) {
    const key = vert + frag; let p = programs.get(key);
    if (!p) {
      const shaders = [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]].map(([type, src]) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; });
      const id = gl.createProgram(); shaders.forEach(x => gl.attachShader(id, x)); gl.linkProgram(id);
      programs.set(key, p = { id, shaders, ok: null, at: {} });
    }
    if (p.ok === null) {
      if (par && !gl.getProgramParameter(p.id, par.COMPLETION_STATUS_KHR)) return null;
      p.ok = gl.getProgramParameter(p.id, gl.LINK_STATUS);
      if (!p.ok && !gl.isContextLost()) console.error('Shader problem:\n' + p.shaders.map(x => gl.getShaderInfoLog(x)).join('\n') + gl.getProgramInfoLog(p.id));
    }
    return p.ok ? p : null;
  }
  function use(p, values) {
    gl.useProgram(p.id);
    for (const k in values) {
      const at = p.at[k] ??= { loc: gl.getUniformLocation(p.id, k) }, v = values[k]; if (!at.loc) continue;
      if (typeof v === 'number') k === 'uTex' || k === 'uBloom' || k === 'uNoise' ? gl.uniform1i(at.loc, v) : gl.uniform1f(at.loc, v);
      else gl[`uniform${v.length}fv`](at.loc, v);
    }
  }
  function target(w, h) {
    const tex = gl.createTexture(), fbo = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, half ? gl.RGBA16F : gl.RGBA8, w, h);
    for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo, w, h };
  }
  function resize(w, h) {
    if (targets?.[0].w === w && targets[0].h === h) return;
    targets?.forEach(t => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); });
    gl.activeTexture(gl.TEXTURE0); targets = [target(w, h)];
    while (targets.length < 2 || (targets.length < 8 && Math.min(w, h) > 12)) // the last pass always needs a second one
      targets.push(target(w = Math.max(1, w >> 1), h = Math.max(1, h >> 1)));
  }
  const bind = (unit, tex) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); };
  const into = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t?.fbo ?? null); gl.viewport(0, 0, t?.w ?? canvas.width, t?.h ?? canvas.height); };
  const pass = (frag, to, from, more) => { const p = program(FULL, frag); if (!p) return false; into(to); bind(0, from.tex); use(p, { uTex: 0, uPx: [1 / (to?.w ?? canvas.width), 1 / (to?.h ?? canvas.height)], ...more }); gl.drawArrays(gl.TRIANGLES, 0, 3); return true; };

  // How long the graphics card spends on a frame, where the browser can tell. One frame is timed at a time.
  function readTimer() {
    if (!query || !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) return;
    if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6; spent = spent ? spent * .8 + ms * .2 : ms; }
    gl.deleteQuery(query); query = null;
  }

  return {
    canvas,
    /** Milliseconds a frame takes on the graphics card, or 0 if unknown. */
    cost: () => spent, forgetCost() { spent = 0; },
    name() { const x = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); },
    /** Draws one frame. Returns false while the shaders are still compiling. */
    draw(scene, values, w, h, points = 0) {
      if (gl.isContextLost()) return false;
      const back = program(FULL, scene.frag), dots = scene.points && program(scene.points.vert, scene.points.frag);
      const post = [DOWN, UP, FINISH].map(f => program(FULL, f));
      if (!back || (scene.points && !dots) || post.includes(null)) return false;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      if (timer) readTimer(); const timed = timer && !query; if (timed) gl.beginQuery(timer.TIME_ELAPSED_EXT, query = gl.createQuery());
      resize(w, h); gl.disable(gl.BLEND); values = { ...values, uRes: [w, h], uNoise: 2 };
      into(targets[0]); bind(2, noise); use(back, values); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (dots) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); use(dots, { ...values, uCount: points }); gl.drawArrays(gl.POINTS, 0, points); gl.disable(gl.BLEND); }
      for (let i = 1; i < targets.length; i++) pass(DOWN, targets[i], targets[i - 1]);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = targets.length - 1; i > 1; i--) pass(UP, targets[i - 1], targets[i]);
      gl.disable(gl.BLEND);
      pass(FINISH, null, targets[0], { uBloom: (bind(1, targets[1].tex), 1), uAmt: (scene.bloom ?? .5) / targets.length, uExp: scene.exposure ?? 1, uSeed: (values.uTime * 60) % 997 });
      if (timed) gl.endQuery(timer.TIME_ELAPSED_EXT);
      return true;
    },
  };
}
