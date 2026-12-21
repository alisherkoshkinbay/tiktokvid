// Secondary sets: space (Earth), café interior (candle), arctic station.
import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";
import * as C from "./chars.js";
import { mat, box, cyl, sphere, canvasTex } from "./chars.js";
import { clamp, lerp, ease, easeIO, easeOut, rng, tau, rise, TL, S, E } from "./lib.js";

const TL_ = new THREE.TextureLoader();
const load = (f, srgb = true) => { const t = TL_.load("tex/" + f); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// ================================================================== SPACE
export const ER = 10;   // earth radius (scene units)
export function buildSpace() {
  const sc = new THREE.Scene();
  sc.background = new THREE.Color(0x02030a);
  const P = { scene: sc };
  const sunDir = new THREE.Vector3(-0.75, 0.25, 0.6).normalize(); P.sunDir = sunDir;
  const day = load("earth_atmos_2048.jpg"), night = load("earth_lights_2048.png"), spec = load("earth_specular_2048.jpg", false), clouds = load("earth_clouds_1024.png");
  const earthMat = new THREE.ShaderMaterial({
    uniforms: { day: { value: day }, night: { value: night }, spec: { value: spec }, sunDir: { value: sunDir }, band: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vP;
      void main(){ vUv=uv; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D day; uniform sampler2D night; uniform sampler2D spec; uniform vec3 sunDir; uniform float band;
      varying vec2 vUv; varying vec3 vN; varying vec3 vP;
      void main(){ vec3 n=normalize(vN); float d=dot(n,sunDir);
        vec3 dc=texture2D(day,vUv).rgb; vec3 nc=texture2D(night,vUv).rgb;
        float lit=smoothstep(-0.15,0.35,d);
        vec3 col=dc*(0.03+1.15*max(d,0.)) ;
        col+= nc*vec3(1.0,0.8,0.5)*1.4*(1.-lit);
        vec3 v=normalize(cameraPosition-vP); vec3 h=normalize(sunDir+v);
        float s=texture2D(spec,vUv).r; col+= vec3(1.0,0.95,0.85)*pow(max(dot(n,h),0.),40.)*s*0.8*lit;
        float fr=pow(1.-max(dot(n,v),0.),3.); col+= vec3(0.3,0.6,1.0)*fr*0.9*smoothstep(-0.3,0.5,d);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  const earth = new THREE.Group(); sc.add(earth); P.earth = earth;      // tilt group
  const spin = new THREE.Group(); earth.add(spin); P.spin = spin;        // spins about y
  const globe = new THREE.Mesh(new THREE.SphereGeometry(ER, 160, 100), earthMat); spin.add(globe); P.globe = globe;
  const cl = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.008, 120, 80), new THREE.MeshLambertMaterial({ map: clouds, transparent: true, opacity: 0.85, depthWrite: false }));
  spin.add(cl); P.clouds = cl;
  const atm = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.06, 96, 64), new THREE.ShaderMaterial({
    uniforms: { sunDir: { value: sunDir }, k: { value: 1.0 } }, side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: `varying vec3 vN; varying vec3 vP; void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 sunDir; uniform float k; varying vec3 vN; varying vec3 vP;
      void main(){ vec3 v=normalize(cameraPosition-vP); float i=pow(clamp(0.72+dot(vN,v),0.,1.),4.0);
        float l=smoothstep(-0.4,0.6,dot(-vN,sunDir)*-1.); gl_FragColor=vec4(vec3(0.35,0.65,1.0)*i*k*(0.25+1.2*l),1.); }`,
  }));
  earth.add(atm); P.atm = atm;
  sc.add(new THREE.AmbientLight(0x223355, 0.4));
  const sl = new THREE.DirectionalLight(0xffffff, 2.5); sl.position.copy(sunDir).multiplyScalar(100); sc.add(sl);
  // stars
  const R = rng(3); const sp = []; const sc_ = [];
  for (let i = 0; i < 6000; i++) { const v = new THREE.Vector3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1).normalize().multiplyScalar(1500); sp.push(v.x, v.y, v.z); const b = 0.5 + R() * 0.5; sc_.push(b, b, b * (0.9 + R() * 0.2)); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute("color", new THREE.Float32BufferAttribute(sc_, 3));
  sc.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true })));
  // sun glow sprite
  const gTex = canvasTex(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, "rgba(255,255,240,1)"); g.addColorStop(0.08, "rgba(255,245,210,0.9)"); g.addColorStop(0.3, "rgba(255,200,120,0.25)"); g.addColorStop(1, "rgba(255,180,90,0)"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: gTex, blending: THREE.AdditiveBlending, depthWrite: false }));
  sun.position.copy(sunDir).multiplyScalar(900); sun.scale.setScalar(260); sc.add(sun); P.sun = sun;
  // equator ring + latitude rings
  const ringM = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.0, depthWrite: false });
  P.rings = {};
  for (const lat of [0, 30, 60]) {
    const r = ER * Math.cos(lat * Math.PI / 180) * 1.004;
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 8, 200), ringM(lat === 0 ? 0xffb703 : 0x8ecae6));
    m.rotation.x = Math.PI / 2; m.position.y = ER * Math.sin(lat * Math.PI / 180) * 1.004; spin.add(m); P.rings[lat] = m;
  }
  // marker (Dan) : glowing dot on spin group
  const dotTex = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,190,60,1)"); g.addColorStop(1, "rgba(255,150,0,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  P.marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, depthTest: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  P.marker.scale.setScalar(0.9); spin.add(P.marker);
  P.dotTex = dotTex;
  // arrows for latitude speeds (on spin group, tangent eastward)
  P.arrows = [];
  for (const lat of [0, 30, 60, 89.9]) {
    const a = new THREE.Group(); const len = Math.cos(lat * Math.PI / 180) * 3.2 + 0.001;
    const sh = cyl(0.06, len, new THREE.MeshBasicMaterial({ color: 0xffb703 }), 0, len / 2, 0); a.add(sh);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.4, 16), new THREE.MeshBasicMaterial({ color: 0xffb703 })); hd.position.y = len + 0.15; a.add(hd);
    a.userData = { lat, len }; a.visible = false; spin.add(a); P.arrows.push(a);
  }
  // tangent-diagram lines
  const lm = (c, dash) => dash ? new THREE.LineDashedMaterial({ color: c, dashSize: 0.25, gapSize: 0.18, transparent: true }) : new THREE.LineBasicMaterial({ color: c, transparent: true });
  P.tanLine = new THREE.Line(new THREE.BufferGeometry(), lm(0xffffff, true)); sc.add(P.tanLine);
  P.arcLine = new THREE.Line(new THREE.BufferGeometry(), lm(0xffb703)); sc.add(P.arcLine);
  P.gapLine = new THREE.Line(new THREE.BufferGeometry(), lm(0x8ecae6, true)); sc.add(P.gapLine);
  P.dotA = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, depthWrite: false, blending: THREE.AdditiveBlending })); sc.add(P.dotA);
  P.dotB = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, depthWrite: false, blending: THREE.AdditiveBlending, color: 0x8ecae6 })); sc.add(P.dotB);
  // atmosphere leak particles
  const N = 2500; const lp = new Float32Array(N * 3); P.leakSeeds = [];
  const RL = rng(8);
  for (let i = 0; i < N; i++) { const v = new THREE.Vector3(RL() * 2 - 1, RL() * 2 - 1, RL() * 2 - 1).normalize(); P.leakSeeds.push([v, RL(), RL()]); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.BufferAttribute(lp, 3));
  P.leak = new THREE.Points(lg, new THREE.PointsMaterial({ color: 0xbfe4ff, size: 3.5, sizeAttenuation: false, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
  sc.add(P.leak);
  return P;
}

// lat/lon (deg) -> local position on the spin group (texture u=0 at lon -180)
export function llLocal(lat, lon, r = ER) {
  const la = lat * Math.PI / 180, lo = lon * Math.PI / 180;
  // three's sphere: x = -cos(phi)*sin(theta)...  u = lon; we map lon such that texture matches
  const phi = (lon + 180) / 360 * Math.PI * 2;
  return new THREE.Vector3(-Math.cos(la) * Math.cos(phi) * r, Math.sin(la) * r, Math.cos(la) * Math.sin(phi) * r);
}

export function updateSpace(P, t, o = {}) {
  // o: spin (deg), tilt, rings {0:alpha..}, marker {lat,lon,alpha}, arrows alpha, diagram u, leak k
  P.earth.rotation.set(0, 0, (o.tilt ?? 23.4) * Math.PI / 180);
  P.spin.rotation.y = (o.spin ?? 0) * Math.PI / 180;
  P.clouds.rotation.y = t * 0.004;
  for (const k in P.rings) P.rings[k].material.opacity = (o.rings && o.rings[k]) || 0;
  if (o.marker) { P.marker.visible = true; P.marker.position.copy(llLocal(o.marker.lat, o.marker.lon, ER * 1.01)); P.marker.material.opacity = o.marker.alpha ?? 1; P.marker.scale.setScalar(o.marker.size ?? 0.9); } else P.marker.visible = false;
  P.arrows.forEach((a) => {
    const al = o.arrows ?? 0; a.visible = al > 0.01 && (!o.arrowsOnly || o.arrowsOnly.includes(a.userData.lat));
    if (!a.visible) return;
    const { lat } = a.userData;
    const lon = o.arrowLon ?? 100;
    const p = llLocal(lat, lon, ER * 1.02);
    a.position.copy(p);
    const east = llLocal(lat, lon + 1, ER * 1.02).sub(p).normalize();
    a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), east);
    const s = clamp(al * 1.2 - (a.userData.lat / 90) * 0.2);
    a.scale.set(1, s + 0.001, 1);
  });
  P.atm.material.uniforms.k.value = o.atmK ?? 1;
  // tangent diagram
  const showD = o.diagram != null;
  [P.tanLine, P.arcLine, P.gapLine, P.dotA, P.dotB].forEach((x) => (x.visible = showD));
  if (showD) {
    const u = o.diagram; // 0..1 progress
    const top = new THREE.Vector3(0, ER * 1.003, 0);  // in world (earth rotation zero during diagram)
    const L = 9 * u, ang = L / ER;
    const tp = [], ap = [];
    for (let i = 0; i <= 60; i++) { const s = i / 60 * 9; tp.push(new THREE.Vector3(s, ER * 1.003, 0.6)); const a = s / ER; ap.push(new THREE.Vector3(Math.sin(a) * ER * 1.003, Math.cos(a) * ER * 1.003, 0.6)); }
    P.tanLine.geometry.setFromPoints(tp); P.tanLine.computeLineDistances();
    P.arcLine.geometry.setFromPoints(ap);
    const a = new THREE.Vector3(L, ER * 1.003, 0.6), b = new THREE.Vector3(Math.sin(ang) * ER * 1.003, Math.cos(ang) * ER * 1.003, 0.6);
    P.dotA.position.copy(a); P.dotB.position.copy(b); P.dotA.scale.setScalar(0.7); P.dotB.scale.setScalar(0.55);
    P.gapLine.geometry.setFromPoints([a, b]); P.gapLine.computeLineDistances();
    [P.tanLine, P.arcLine, P.gapLine].forEach((l) => (l.material.opacity = o.diagAlpha ?? 1));
    P.diagA = a; P.diagB = b;
  }
  // leak
  const k = o.leak ?? 0;
  P.leak.visible = k > 0;
  if (k > 0) {
    const arr = P.leak.geometry.attributes.position.array;
    P.leakSeeds.forEach(([v, r1, r2], i) => {
      const ph = (r1 + t * (0.08 + r2 * 0.12)) % 1;
      const rr = ER * (1.05 + ph * 0.9 * k);
      const sw = 0.25 * ph;
      arr[i * 3] = (v.x + sw * v.z) * rr; arr[i * 3 + 1] = v.y * rr; arr[i * 3 + 2] = (v.z - sw * v.x) * rr;
    });
    P.leak.geometry.attributes.position.needsUpdate = true;
    P.leak.material.opacity = Math.min(1, 1.2 * k);
  }
}

// ================================================================== CAFÉ INTERIOR (candle macro)
export function buildCafe() {
  const sc = new THREE.Scene();
  const P = { scene: sc };
  // blurry street behind the window
  const bg = canvasTex(1024, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, "#9fc6ea"); g.addColorStop(0.55, "#e6d3b3"); g.addColorStop(1, "#6d6a66"); c.fillStyle = g; c.fillRect(0, 0, 1024, 512);
    c.filter = "blur(18px)";
    const R = rng(4);
    for (let i = 0; i < 14; i++) { c.fillStyle = ["#c9705a", "#7d8fa6", "#5e9c8f", "#e0b15a"][i % 4]; c.fillRect(i * 80 - 20, 80 + R() * 80, 70 + R() * 30, 400); }
    for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(255,240,200,${0.3 + R() * 0.4})`; c.beginPath(); c.arc(R() * 1024, 100 + R() * 300, 10 + R() * 25, 0, 7); c.fill(); }
    c.fillStyle = "#2a9d8f"; c.beginPath(); c.arc(700, 380, 70, 0, 7); c.fill();
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), new THREE.MeshBasicMaterial({ map: bg })); back.position.set(0, 1.6, -4.5); sc.add(back);
  // window frame
  const wm = mat(0x43324a, 0.5);
  sc.add(box(6, 0.12, 0.1, wm, 0, 0.82, -1.2)); sc.add(box(0.1, 3, 0.1, wm, -1.3, 2.2, -1.2)); sc.add(box(0.1, 3, 0.1, wm, 1.6, 2.2, -1.2));
  sc.add(box(6, 0.8, 0.3, mat(0x6b4a32, 0.7), 0, 0.4, -1.2));
  // table
  const tt = canvasTex(512, 512, (c) => { c.fillStyle = "#8b5e3c"; c.fillRect(0, 0, 512, 512); const R = rng(2); for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(60,30,10,${0.1 + R() * 0.2})`; c.lineWidth = 1 + R() * 3; c.beginPath(); const y = R() * 512; c.moveTo(0, y); c.bezierCurveTo(170, y + R() * 20 - 10, 340, y + R() * 20 - 10, 512, y + R() * 10); c.stroke(); } });
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 1.4), new THREE.MeshStandardMaterial({ map: tt, roughness: 0.45 })); table.position.set(0, 0.74, 0); table.receiveShadow = true; sc.add(table);
  P.candle = C.candle(); P.candle.position.set(0, 0.77, 0.1); P.candle.scale.setScalar(1.3); sc.add(P.candle);
  const holder = cyl(0.07, 0.03, mat(0xd4a373, 0.3, 0.8), 0, 0.785, 0.1); sc.add(holder);
  const cup = C.mug(0xfefae0); cup.position.set(0.42, 0.83, 0.25); cup.scale.setScalar(1.15); sc.add(cup); P.cup = cup;
  const saucer = cyl(0.09, 0.01, mat(0xfefae0, 0.3), 0.42, 0.775, 0.25); sc.add(saucer); P.saucer = saucer;
  const menu = box(0.25, 0.35, 0.02, mat(0x2b2d42, 0.6), -0.5, 0.95, -0.2); menu.rotation.x = -0.2; sc.add(menu);
  const vase = cyl(0.04, 0.16, mat(0x90e0ef, 0.1, 0.1, { transparent: true, opacity: 0.6 }), -0.25, 0.85, -0.25); sc.add(vase);
  sc.add(sphere(0.05, mat(0xff6b6b, 0.8), -0.25, 0.98, -0.25)); sc.add(sphere(0.04, mat(0xffd166, 0.8), -0.22, 1.02, -0.22));
  P.sugar = []; for (let i = 0; i < 4; i++) { const s = box(0.03, 0.03, 0.03, mat(0xffffff, 0.8)); s.position.set(0.3 + i * 0.04, 0.79, 0.45); sc.add(s); P.sugar.push(s); }
  P.spoon = box(0.012, 0.006, 0.14, mat(0xdee2e6, 0.2, 0.9)); P.spoon.position.set(0.55, 0.785, 0.25); sc.add(P.spoon);
  sc.add(new THREE.HemisphereLight(0xffe8c8, 0x3a2a20, 0.7));
  const key = new THREE.DirectionalLight(0xfff0d8, 1.0); key.position.set(-2, 3, -3); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); sc.add(key);
  sc.fog = new THREE.Fog(0x3a2a20, 3, 12);
  sc.background = new THREE.Color(0x2b1f18);
  return P;
}
export function updateCafe(P, t) {
  const blue = ease((t - (S("vo3", 7) + 1.5)) / 2.2);
  C.animCandle(P.candle, t, blue);
  const tu = tau(t);
  P.sugar.forEach((s, i) => { const k = Math.max(0, tu - 10); s.position.y = 0.79 + rise(tu) * 0.0 + 0.004 * k * (1 + i * 0.3); s.rotation.set(k * 0.05 * i, k * 0.04, 0); });
  P.spoon.position.y = 0.785 + 0.005 * Math.max(0, tu - 10); P.spoon.rotation.z = 0.02 * Math.max(0, tu - 10);
}

// ================================================================== ARCTIC
export function buildArctic() {
  const sc = new THREE.Scene(); const P = { scene: sc };
  const sky = new Sky(); sky.scale.setScalar(20000); sc.add(sky);
  const u = sky.material.uniforms; u.turbidity.value = 2; u.rayleigh.value = 2.5; u.mieCoefficient.value = 0.003; u.mieDirectionalG.value = 0.9;
  const sd = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(80), THREE.MathUtils.degToRad(40)); u.sunPosition.value.copy(sd);
  sc.fog = new THREE.Fog(0xdfe9f3, 60, 900);
  const g = new THREE.PlaneGeometry(1600, 1600, 200, 200); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const d = Math.hypot(x, z); p.setY(i, (Math.sin(x * 0.05) * Math.cos(z * 0.04) * 0.6 + Math.sin(x * 0.013 + z * 0.02) * 2.5) * clamp((d - 25) / 60)); }
  g.computeVertexNormals();
  const snow = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.9 })); snow.receiveShadow = true; sc.add(snow);
  // ice ridges
  const R = rng(6);
  for (let i = 0; i < 40; i++) { const a = R() * Math.PI * 2, d = 120 + R() * 300; const m = new THREE.Mesh(new THREE.ConeGeometry(8 + R() * 20, 6 + R() * 18, 5), new THREE.MeshStandardMaterial({ color: 0xe6f0fa, roughness: 0.6, flatShading: true })); m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d - 100); m.rotation.y = R() * 3; sc.add(m); }
  // station (red hut on stilts)
  const st = new THREE.Group(); st.position.set(-6, 0, -6); sc.add(st);
  const red = mat(0xd62839, 0.55);
  st.add(box(8, 3.2, 4.5, red, 0, 2.6, 0, true));
  st.add(box(8.3, 0.3, 4.8, mat(0xf1f1f1, 0.7), 0, 4.3, 0));
  for (const x of [-3.5, 3.5]) for (const z of [-2, 2]) st.add(cyl(0.12, 1.2, mat(0x6c757d, 0.4, 0.6), x, 0.6, z));
  for (const x of [-2.5, 0, 2.5]) { st.add(box(1.0, 0.8, 0.08, mat(0x90caf9, 0.1, 0.2, { emissive: 0x2a4a6a, emissiveIntensity: 0.5 }), x, 2.9, 2.27)); }
  st.add(box(1.0, 2.0, 0.1, mat(0x8d99ae, 0.5), 3.2, 2.0, 2.27));
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 3), mat(0xf8f9fa, 0.4, 0.2, { side: THREE.DoubleSide })); dish.position.set(-2.5, 5.4, 0); dish.rotation.x = 2.3; st.add(dish);
  st.add(cyl(0.06, 1.2, mat(0x6c757d), -2.5, 4.9, 0));
  st.add(cyl(0.05, 9, mat(0xadb5bd, 0.3, 0.7), 5.5, 4.5, 2));
  const flagTex = canvasTex(256, 160, (c) => { c.fillStyle = "#1d3557"; c.fillRect(0, 0, 256, 160); c.fillStyle = "#fff"; c.font = "bold 34px sans-serif"; c.textAlign = "center"; c.fillText("NORTH", 128, 70); c.fillText("POLE", 128, 112); });
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1, 10, 4), new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide })); flag.position.set(6.45, 8.4, 2); st.add(flag); P.flag = flag; P.flagBase = flag.geometry.attributes.position.array.slice();
  // sign post
  const post = new THREE.Group(); post.position.set(4, 0, 3); sc.add(post);
  post.add(cyl(0.06, 2.6, mat(0x6b4a32), 0, 1.3, 0));
  const signT = canvasTex(512, 128, (c) => { c.fillStyle = "#fefae0"; c.fillRect(0, 0, 512, 128); c.fillStyle = "#1d3557"; c.font = "bold 54px sans-serif"; c.textAlign = "center"; c.fillText("90°N  ·  0 km/h", 256, 84); });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 0.05), new THREE.MeshStandardMaterial({ map: signT })); sign.position.set(0, 2.3, 0); post.add(sign);
  // snowmobile-ish crate & barrels
  for (let i = 0; i < 3; i++) { const b = cyl(0.3, 0.9, mat([0x1d3557, 0xe76f51, 0x1d3557][i], 0.5), -11 + i * 0.7, 0.45, -2 + (i % 2) * 0.6); sc.add(b); }
  sc.add(box(1.4, 0.9, 1.0, mat(0x8d6748, 0.8), 1.5, 0.45, -2.5, true));
  // scientist + Dan (for the outro)
  P.sci = C.human(C.PAL.scientist); P.sci.root.position.set(0.5, 0, 1.5); P.sci.root.rotation.y = 0.25; sc.add(P.sci.root);
  P.mug = C.mug(0xffffff); sc.add(P.mug);
  P.drops = [C.blob(0.012, 0x6f4518, { seed: 2 }), C.blob(0.009, 0x6f4518, { seed: 5 })]; P.drops.forEach((d) => sc.add(d));
  P.dan = C.human({ ...C.PAL.dan, parka: true, hoodie: 0xe0a526, hoodie2: 0xc58b12 }); P.dan.root.position.set(2.0, 0, 1.6); P.dan.root.rotation.y = -0.2; P.dan.root.visible = false; sc.add(P.dan.root);
  // polar bear far away (cute)
  const bear = new THREE.Group(); const bm = mat(0xfdfcf7, 0.9);
  bear.add(sphere(0.9, bm, 0, 1.1, 0, 1.6, 0.85, 0.9)); bear.add(sphere(0.45, bm, 1.45, 1.35, 0)); bear.add(sphere(0.18, bm, 1.85, 1.25, 0)); bear.add(sphere(0.06, mat(0x111111), 2.0, 1.28, 0));
  for (const s of [-1, 1]) { bear.add(sphere(0.12, bm, 1.4, 1.75, s * 0.25)); bear.add(sphere(0.05, mat(0x111111), 1.75, 1.45, s * 0.17)); }
  for (const [x, z] of [[0.8, 0.4], [0.8, -0.4], [-0.8, 0.4], [-0.8, -0.4]]) bear.add(cyl(0.22, 0.9, bm, x, 0.45, z));
  bear.position.set(-30, 0, -40); bear.rotation.y = 0.5; sc.add(bear); P.bear = bear;
  // snow particles
  const N = 1500; const arr = new Float32Array(N * 3); const RS = rng(12); P.snowSeed = [];
  for (let i = 0; i < N; i++) P.snowSeed.push([RS() * 60 - 30, RS() * 20, RS() * 50 - 30, RS()]);
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(arr, 3));
  P.snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false, transparent: true, opacity: 0.8 })); sc.add(P.snow);
  sc.add(new THREE.HemisphereLight(0xdfefff, 0xbfcfe0, 1.3));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.2); sun.position.copy(sd).multiplyScalar(60); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 200 }); sc.add(sun);
  return P;
}
export function updateArctic(P, t, o = {}) {
  const sp = o.spill ?? -1;
  C.setPose(P.sci, o.sciPose || { ...C.POSES.hold, elR: 100 + 10 * Math.sin(t * 0.7) });
  C.setFace(P.sci.face, o.sciExpr || "content", [0.3, 0], (t * 0.3) % 1 < 0.04 ? 1 : 0);
  P.sci.root.updateMatrixWorld(true);
  const h = C.handWorld(P.sci, "R"); P.mug.position.set(h.x, h.y + 0.02, h.z + 0.05);
  P.drops.forEach((d, i) => {
    d.visible = sp >= 0 && sp < 1.6;
    if (!d.visible) return;
    const k = sp; const up = 0.05 * Math.sin(Math.min(k, 1) * Math.PI) - (k > 1 ? (k - 1) * 0.25 : 0);
    d.position.set(h.x + 0.01 + i * 0.02, h.y + 0.08 + up + i * 0.01, h.z + 0.05); C.wobble(d, t + i, 0.15);
  });
  P.dan.root.visible = !!o.dan;
  if (o.dan) { C.setPose(P.dan, o.danPose || "wave"); C.setFace(P.dan.face, "grin", [0, 0], 0); if (o.danPose === "wave") { P.dan.arms.R.el.rotation.x = -0.6 - 0.5 * Math.sin(t * 8); } }
  const fa = P.flag.geometry.attributes.position; const b = P.flagBase;
  for (let i = 0; i < fa.count; i++) { const x = b[i * 3]; fa.array[i * 3 + 2] = Math.sin(x * 3 + t * 6) * 0.12 * (x + 0.9); }
  fa.needsUpdate = true;
  const arr = P.snow.geometry.attributes.position.array;
  P.snowSeed.forEach(([x, y, z, r], i) => { arr[i * 3] = x + ((t * (3 + r * 3)) % 60) - 30 + 30; arr[i * 3 + 1] = ((y - t * (0.6 + r)) % 20 + 20) % 20; arr[i * 3 + 2] = z; });
  P.snow.geometry.attributes.position.needsUpdate = true;
  P.bear.position.x = -30 + t * 0.4;
}
