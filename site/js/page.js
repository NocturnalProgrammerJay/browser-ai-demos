// Shared by both pages: the moving background, the motion switch, and a small element builder
export const $ = (s) => document.querySelector(s);

/** el('p', { class: 'x', onclick }, 'text', child). Text is always inserted as text, never as HTML. */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) node[k] = v; else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.flat().filter((c) => c != null && c !== false));
  return node;
}
export const icon = (path) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', path); s.append(p); return s; };
export const wait = (ms) => new Promise((r) => setTimeout(r, moving() ? ms : 0));
export const moving = () => !document.body.classList.contains('still');
export const show = (node) => { const box = node.getBoundingClientRect(); if (box.top < 80 || box.top > innerHeight * .7) node.scrollIntoView({ behavior: moving() ? 'smooth' : 'auto', block: 'start' }); };

const SHADER = `precision mediump float;uniform vec2 r;uniform float t;uniform vec3 a,b,c;
float n(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 u=gl_FragCoord.xy/r;u.x*=min(r.x/r.y,1.6);float s=t*.06;
u+=.22*vec2(sin(u.y*2.6+s*2.),cos(u.x*2.1-s));
float w=.5+.5*sin(4.2*(u.x+u.y*.35+.32*cos(2.6*u.x+3.*u.y+s*3.)+.18*sin(5.*u.y-s*2.)));
float g=.5+.5*sin(2.4*u.x-1.7*u.y+s*2.+1.4);
vec3 k=mix(c,a,smoothstep(.25,.95,w));k=mix(k,b,smoothstep(.62,1.,w*g)*.75);
gl_FragColor=vec4(k-n(gl_FragCoord.xy)*.035,1.);}`;

function silk(canvas, colors) {
  const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
  if (!gl) return () => {};
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}'], [gl.FRAGMENT_SHADER, SHADER]]) {
    const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return () => {};
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  const at = (n) => gl.getUniformLocation(program, n);
  ['a', 'b', 'c'].forEach((n, i) => gl.uniform3fv(at(n), colors[i].map((v) => v / 255)));
  const r = at('r'), t = at('t');
  let last = 0, time = 40, frame = 0;
  const draw = () => { gl.uniform1f(t, time); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  // Soft shapes don't need full resolution or 60 frames a second
  const size = () => { canvas.width = Math.ceil(innerWidth / 2); canvas.height = Math.ceil(innerHeight / 2); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(r, canvas.width, canvas.height); draw(); };
  const loop = (now) => { frame = requestAnimationFrame(loop); if (now - last < 33) return; time += Math.min(now - last, 100) / 1000; last = now; draw(); };
  const sync = () => { cancelAnimationFrame(frame); if (moving() && !document.hidden) frame = requestAnimationFrame(loop); };
  addEventListener('resize', size); document.addEventListener('visibilitychange', sync);
  size(); sync();
  return sync;
}

export function setup(colors) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) document.body.classList.add('still');
  const sync = silk($('#silk'), colors), button = $('#motion');
  const label = () => { button.textContent = moving() ? 'Turn motion off' : 'Turn motion on'; };
  button.onclick = () => { document.body.classList.toggle('still'); label(); sync(); };
  label();
}
