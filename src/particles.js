// Deterministic, stateless particle layers (pixel-square sprites) driven by emitter functions of time.
import * as THREE from 'three';

const VS = `
attribute float size; attribute float alpha; attribute vec3 pcolor; attribute float seed;
varying vec3 vColor; varying float vAlpha; varying float vSeed;
uniform float uScale;
void main(){
  vec4 mv = modelViewMatrix * vec4(position,1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(size * uScale / max(0.05, -mv.z), 0.0, 1000.0);
  vColor = pcolor; vAlpha = alpha; vSeed = seed;
}`;
const FS = `
varying vec3 vColor; varying float vAlpha; varying float vSeed;
uniform float uSoft;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + vSeed*91.7) * 43758.5453); }
void main(){
  vec2 pc = gl_PointCoord;
  vec2 cell = floor(pc*8.0);
  vec2 q = (cell+0.5)/8.0 - 0.5;
  float r = length(q);
  float m = 1.0;
  if (uSoft > 1.5) { float rr = length(pc - 0.5); float a = smoothstep(0.5, 0.05, rr); a *= a; gl_FragColor = vec4(vColor, vAlpha * a); return; }
  if (uSoft > 0.5) { if (r > 0.36 + h(cell)*0.14) discard; m = 0.75 + 0.35*h(cell+3.1); }
  else { m = 0.8 + 0.3*h(cell); if (max(abs(q.x),abs(q.y)) > 0.44) discard; }
  gl_FragColor = vec4(vColor*m, vAlpha);
}`;

export class ParticleLayer {
  constructor(max, { additive = false, soft = false, mist = false } = {}) {
    this.max = max;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3);
    this.size = new Float32Array(max); this.alpha = new Float32Array(max); this.seed = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('pcolor', new THREE.BufferAttribute(this.col, 3));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1));
    g.setAttribute('seed', new THREE.BufferAttribute(this.seed, 1));
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uScale: { value: 1000 }, uSoft: { value: mist ? 2 : soft ? 1 : 0 } },
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = additive ? 5 : 4;
    this.n = 0;
  }
  begin() { this.n = 0; }
  push(x, y, z, r, g, b, size, alpha, seed) {
    if (this.n >= this.max || alpha <= 0.002 || size <= 0) return;
    const i = this.n++;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.col[i * 3] = r; this.col[i * 3 + 1] = g; this.col[i * 3 + 2] = b;
    this.size[i] = size; this.alpha[i] = alpha; this.seed[i] = seed;
  }
  end(camera, height) {
    const g = this.points.geometry;
    g.setDrawRange(0, this.n);
    for (const k of ['position', 'pcolor', 'size', 'alpha', 'seed']) g.attributes[k].needsUpdate = true;
    this.mat.uniforms.uScale.value = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  }
}

// hash -> [0,1)
export function hr(i, k = 0) {
  let h = Math.imul((i | 0) + 0x9E3779B9, 0x85EBCA6B) ^ Math.imul((k | 0) + 0x27D4EB2F, 0xC2B2AE35);
  h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; h = Math.imul(h, 0x297A2D39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
