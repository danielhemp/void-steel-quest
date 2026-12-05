// Void & Steel Quest — 3D view of the site.
// Black Bunny Studios.
//
// Draws only. Every rule, move and dice roll stays in the main script; the view reads the
// same quest state (S, UI) after each renderQuest() and sends taps back through questTap(c,r),
// so the 2D map and the 3D view can never disagree. Bundled with three.js into quest3d.js
// so it works offline from the app cache.
//
// World space: X = map x, Z = map y (rows run toward +Z), Y = up. One hex is 12 units
// across the flats, exactly the same numbers the 2D map uses (ctr, Sr).
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const TAU = Math.PI * 2;
const WALL_H = 13;
const LS_KEY = "vsq_view";

// ------------------------------------------------------------------ helpers
const qs = id => document.getElementById(id);
function h2(c, r, k) { let h = (c * 374761393 + r * 668265263 + (k || 0) * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const at = (c, r) => { const p = ctr(c, r); return [p[0], p[1]]; };
function hexFromXZ(x, z) {
  const px = x - F / 2, py = z - Hh / 2;
  const q = (Math.sqrt(3) / 3 * px - py / 3) / Sr, rr = (2 / 3 * py) / Sr;
  let cx = q, cz = rr, cy = -cx - cz, rx = Math.round(cx), ry = Math.round(cy), rz = Math.round(cz);
  const dx = Math.abs(rx - cx), dy = Math.abs(ry - cy), dz = Math.abs(rz - cz);
  if (dx > dy && dx > dz) rx = -ry - rz; else if (dy > dz) ry = -rx - rz; else rz = -rx - ry;
  return [rx + (rz - (rz & 1)) / 2, rz];
}
const matCache = new Map();
function mat(color, opts) {
  const k = color + JSON.stringify(opts || {});
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.7, metalness: 0.15 }, opts || {})));
  return matCache.get(k);
}
const geoCache = new Map();
function geo(key, make) { if (!geoCache.has(key)) { const g = make(); g.userData.shared = true; geoCache.set(key, g); } return geoCache.get(key); }
function mesh(g, m, x, y, z, opt) {
  const o = new THREE.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0);
  if (opt) { if (opt.rx) o.rotation.x = opt.rx; if (opt.ry) o.rotation.y = opt.ry; if (opt.rz) o.rotation.z = opt.rz; if (opt.s) o.scale.setScalar(opt.s); if (opt.sv) o.scale.set(...opt.sv); }
  o.castShadow = true; o.receiveShadow = true; return o;
}
function disposeGroup(g) {
  for (const o of [...g.children]) { g.remove(o);
    o.traverse(x => { if (x.geometry && !x.geometry.userData.shared) x.geometry.dispose();
      if (x.material && x.material.userData && x.material.userData.own) x.material.dispose(); }); }
}

// ------------------------------------------------------------------ miniatures
// Each figure stands on a 0..~9 unit tall footprint, facing +X. Built from primitives so
// every faction reads clearly at tabletop distance without any image or model files.
const G = {
  base: () => geo("base", () => new THREE.CylinderGeometry(4.3, 4.5, 1.1, 28).translate(0, 0.55, 0)),
  rim: () => geo("rim", () => new THREE.TorusGeometry(4.45, 0.38, 6, 32).rotateX(Math.PI / 2).translate(0, 1.05, 0)),
  box: () => geo("box", () => new THREE.BoxGeometry(1, 1, 1)),
  sph: () => geo("sph", () => new THREE.SphereGeometry(1, 14, 10)),
  cyl: () => geo("cyl", () => new THREE.CylinderGeometry(1, 1, 1, 12)),
  cone: () => geo("cone", () => new THREE.ConeGeometry(1, 1, 10)),
  tri: () => geo("tri", () => new THREE.ConeGeometry(1, 1, 3)),
  cap: () => geo("cap", () => new THREE.CapsuleGeometry(1, 1, 4, 10)),
  disc: () => geo("disc", () => new THREE.TorusGeometry(1, 0.18, 5, 18).rotateX(Math.PI / 2))
};
function figure(kind, body) {
  const g = new THREE.Group();
  const B = mat(body, { roughness: 0.55, metalness: 0.25 }), D = mat("#2a2e34", { roughness: 0.6, metalness: 0.4 }),
    S2 = mat("#d9dee6", { roughness: 0.3, metalness: 0.8 }), EYE = mat("#ff5a4a", { emissive: "#ff3a2a", emissiveIntensity: 1.2 }),
    HL = mat(new THREE.Color(body).lerp(new THREE.Color("#ffffff"), 0.35).getStyle(), { roughness: 0.5, metalness: 0.2 });
  const add = (gg, m, x, y, z, sx, sy, sz, rot) => { const o = mesh(gg, m, x, y, z); o.scale.set(sx, sy, sz); if (rot) o.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0); g.add(o); return o; };
  const legs = (y, w) => { add(G.box(), D, -0.2, y / 2, -w, 1.1, y, 0.9); add(G.box(), D, -0.2, y / 2, w, 1.1, y, 0.9); };
  switch (kind) {
    case "walker":
      add(G.cyl(), D, -0.5, 3.2, -2.2, 0.9, 6.4, 0.9); add(G.cyl(), D, -0.5, 3.2, 2.2, 0.9, 6.4, 0.9);
      add(G.box(), D, 0, 0.4, -2.2, 2.4, 0.8, 1.6); add(G.box(), D, 0, 0.4, 2.2, 2.4, 0.8, 1.6);
      add(G.box(), B, 0, 8.2, 0, 4.8, 3.6, 5.2); add(G.box(), HL, 0.4, 10.3, 0, 3, 0.8, 3.4);
      add(G.box(), D, 3.2, 8.2, -3.0, 4.4, 1, 1); add(G.box(), D, 3.2, 8.2, 3.0, 4.4, 1, 1);
      add(G.sph(), EYE, 2.5, 9.0, 0, 0.45, 0.45, 0.45); break;
    case "turret":
      add(G.cyl(), D, 0, 1.2, 0, 3.4, 2.4, 3.4); add(G.sph(), B, 0, 3.8, 0, 2.6, 2.2, 2.6);
      add(G.box(), D, 3.6, 4, 0, 5, 1, 1.1); add(G.box(), HL, -0.6, 5.6, 0, 1.6, 0.4, 1.6); break;
    case "drone":
      add(G.sph(), B, 0, 6, 0, 1.6, 1.3, 1.6); add(G.sph(), EYE, 1.4, 6, 0, 0.4, 0.4, 0.4);
      for (const [x, z] of [[-2, -2], [-2, 2], [2, -2], [2, 2]]) { add(G.disc(), mat("#9aa3ad"), x, 6.3, z, 1.1, 1, 1.1);
        add(G.box(), D, x / 2, 6.1, z / 2, Math.abs(x) + 0.4, 0.25, 0.3, [0, Math.atan2(z, x) * -1, 0]); }
      add(G.cyl(), mat("#000000", { transparent: true, opacity: 0.25 }), 0, 1.6, 0, 0.2, 3, 0.2); break;
    case "spore":
      add(G.sph(), B, 0, 6.2, 0, 2.6, 2.6, 2.6); add(G.sph(), HL, -0.8, 7.2, -0.6, 0.8, 0.8, 0.8);
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4; add(G.cone(), B, Math.cos(a) * 1.6, 3, Math.sin(a) * 1.6, 0.4, 3.2, 0.4, [Math.PI, 0, 0]); } break;
    case "skimmer":
      add(G.tri(), B, 0.4, 4.8, 0, 3.6, 7, 0.9, [0, 0, -Math.PI / 2]); add(G.sph(), HL, 0.6, 5.4, 0, 1.4, 0.7, 0.9);
      add(G.box(), mat("#ffef7a", { emissive: "#ffd34a", emissiveIntensity: 0.8 }), -2.8, 4.8, 0, 0.5, 0.4, 5.6); break;
    case "beast":
      add(G.cap(), B, -0.6, 3.2, 0, 1.8, 2.2, 1.8, [0, 0, Math.PI / 2]); add(G.sph(), B, 2.4, 3.9, 0, 1.4, 1.3, 1.3);
      add(G.cone(), mat("#f1e6d0"), 3.9, 3.4, -1, 0.35, 2.2, 0.35, [0, 0, -Math.PI / 2 - 0.4]); add(G.cone(), mat("#f1e6d0"), 3.9, 3.4, 1, 0.35, 2.2, 0.35, [0, 0, -Math.PI / 2 - 0.4]);
      add(G.cone(), B, -4, 2.6, 0, 0.6, 3, 0.6, [0, 0, Math.PI / 2 + 0.4]);
      for (const z of [-1.2, 1.2]) for (const x of [-1.6, 1.2]) add(G.cyl(), D, x, 1, z, 0.35, 2, 0.35);
      add(G.sph(), mat("#ffef7a", { emissive: "#ffd34a", emissiveIntensity: 1 }), 3.5, 4.3, -0.55, 0.25, 0.25, 0.25);
      add(G.sph(), mat("#ffef7a", { emissive: "#ffd34a", emissiveIntensity: 1 }), 3.5, 4.3, 0.55, 0.25, 0.25, 0.25); break;
    default: {
      const heavy = kind === "heavy", lead = kind === "leader";
      legs(3.2, heavy ? 1.0 : 0.8);
      add(G.box(), B, 0, 4.9, 0, heavy ? 2.2 : 1.8, 3.2, heavy ? 3.6 : 3.0);                // torso
      add(G.sph(), B, -0.1, 6.2, -1.9 * (heavy ? 1.15 : 1), 1, 0.9, 1); add(G.sph(), B, -0.1, 6.2, 1.9 * (heavy ? 1.15 : 1), 1, 0.9, 1); // pauldrons
      add(G.sph(), HL, 0.2, 7.4, 0, 0.95, 1, 0.95);                                          // helmet
      add(G.box(), mat("#9fe3ff", { emissive: "#4fc6ff", emissiveIntensity: 0.9 }), 1.05, 7.5, 0, 0.15, 0.3, 1.1); // visor
      if (lead) { add(G.box(), B, -1.3, 4.4, 0, 0.3, 5.2, 3.6); add(G.box(), mat("#ffd36a", { metalness: 0.8, roughness: 0.3 }), 0.2, 8.6, 0, 0.3, 0.6, 1.2); }
      if (kind === "blade" || lead) { add(G.box(), S2, 2.4, 6.2, -1.6, 4.6, 0.3, 0.5, [0, 0, -0.5]); add(G.box(), D, 0.6, 5, -1.6, 0.6, 0.6, 0.6); }
      if (kind === "blade") add(G.box(), S2, 2, 5.8, 1.6, 3.8, 0.25, 0.4, [0, 0, -0.35]);
      if (kind === "rifle" || heavy || lead) add(G.box(), D, 2.1, 5.2, 1.1, heavy ? 5.2 : 4.2, heavy ? 1.1 : 0.6, heavy ? 1.1 : 0.6);
      if (heavy) add(G.box(), D, -1.8, 5.4, 0, 1, 2.4, 2.2);
      if (kind === "rifle") add(G.box(), D, -1.4, 5.2, 0, 0.8, 2, 1.8);
    }
  }
  return g;
}

// ------------------------------------------------------------------ the view
let renderer, scene, camera, controls, holder, wrap, active = false, built = false;
let boardRoot, propRoot, overlayRoot, unitRoot, tileMesh, tileCR = [], sun, lamps = [], coreLight = null;
let boardSig = "", siteRef = null, lastSel = null, lastFlash = null, anim = [], raf = 0, lastT = 0;
const ents = new Map();
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function build() {
  if (built) return; built = true;
  wrap = document.createElement("div"); wrap.id = "q3d";
  wrap.innerHTML = `<div class="q3bar"><button class="mini sec" data-q3="hero">◎ Hero</button><button class="mini sec" data-q3="tilt">Tilt</button><button class="mini sec" data-q3="top">Top</button>` +
    `<span class="q3hint">drag to turn · two fingers to pan and zoom · tap to act · double-tap to look closer</span></div><div class="q3canvas"></div>`;
  holder = wrap.querySelector(".q3canvas");
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  holder.appendChild(renderer.domElement);
  scene = new THREE.Scene(); scene.background = new THREE.Color("#07090c"); scene.fog = new THREE.Fog("#07090c", 260, 620);
  camera = new THREE.PerspectiveCamera(40, 1, 1, 3000); camera.position.set(0, 120, 90);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.12; controls.maxPolarAngle = 1.35; controls.minDistance = 30; controls.maxDistance = 700;
  controls.screenSpacePanning = false;
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  controls.addEventListener("change", kick);
  scene.add(new THREE.HemisphereLight("#b9c8e2", "#3a3328", 1.25));
  sun = new THREE.DirectionalLight("#dfe8ff", 1.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.5; scene.add(sun, sun.target);
  for (let i = 0; i < 4; i++) { const l = new THREE.PointLight("#ffe7b8", 0, 90, 1.7); l.position.y = 16; lamps.push(l); scene.add(l); }
  coreLight = new THREE.PointLight("#ff9a3a", 0, 90, 1.5); scene.add(coreLight);
  boardRoot = new THREE.Group(); propRoot = new THREE.Group(); overlayRoot = new THREE.Group(); unitRoot = new THREE.Group();
  scene.add(boardRoot, propRoot, overlayRoot, unitRoot);
  new ResizeObserver(resize).observe(holder);
  let down = null;
  renderer.domElement.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; });
  renderer.domElement.addEventListener("pointerup", e => {
    if (!down || down.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
    if (moved < 8 && dt < 600) pick(e);
  });
  renderer.domElement.addEventListener("dblclick", e => { const p = groundAt(e); if (p) glide(p.x, p.z, Math.min(110, camera.position.distanceTo(controls.target) * 0.55)); });
  wrap.querySelector(".q3bar").addEventListener("click", e => { const b = e.target.closest("[data-q3]"); if (!b) return;
    const v = b.getAttribute("data-q3"); if (v === "hero") centerHero(true); else frame(v); });
}
function resize() { if (!renderer) return; const w = holder.clientWidth || 300, h = holder.clientHeight || 300;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); kick(); }
function groundAt(e) {
  const rc = renderer.domElement.getBoundingClientRect(), p = new THREE.Vector3();
  ndc.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
  ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(groundPlane, p) ? p : null;
}
function pick(e) {
  if (!S) return;
  const rc = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects([unitRoot, propRoot, tileMesh].filter(Boolean), true);
  let cr = null;
  for (const h of hits) {
    if (h.object.userData.wall) continue;                       // walls can't be acted on: look past them
    let o = h.object; while (o && !o.userData.cr && o.parent) o = o.parent;
    if (o && o.userData.cr) { cr = o.userData.cr; break; }
    if (h.object === tileMesh && h.instanceId != null) { cr = tileCR[h.instanceId]; break; }
    if (h.object.userData.prop) { cr = hexFromXZ(h.point.x, h.point.z); break; }
  }
  if (!cr) { const p = groundAt(e); if (p) cr = hexFromXZ(p.x, p.z); }
  if (cr && Number.isInteger(cr[0]) && Number.isInteger(cr[1]) && cr[0] >= 0 && cr[1] >= 0 && cr[0] < S.site.Wd && cr[1] < S.site.Ht && window.questTap) window.questTap(cr[0], cr[1]);
}
function frame(mode) {
  if (!S) return;
  const t = controls.target.clone(), dist = Math.max(120, camera.position.distanceTo(t));
  const dir = mode === "top" ? new THREE.Vector3(0.001, 1, 0.12).normalize() : TILT.clone();
  glideTo(t, t.clone().addScaledVector(dir, dist));
}
function centerHero(force) {
  const h = selHero() || liveHeroes()[0]; if (!h) return;
  const [x, z] = at(h.c, h.r);
  if (!force && onScreen(x, z)) return;
  glide(x, z, force ? 150 : camera.position.distanceTo(controls.target));
}
function onScreen(x, z) { const p = new THREE.Vector3(x, 2, z).project(camera); return Math.abs(p.x) < 0.75 && Math.abs(p.y) < 0.75 && p.z < 1; }
const TILT = new THREE.Vector3(0.18, 0.8, 0.58).normalize();
function glide(x, z, dist) {
  let dir = camera.position.clone().sub(controls.target);
  dir = dir.length() < 1 ? TILT.clone() : dir.normalize();
  const t1 = new THREE.Vector3(x, 0, z);
  glideTo(t1, t1.clone().addScaledVector(dir, dist));
}
function glideTo(t1, p1) {
  const t0 = controls.target.clone(), p0 = camera.position.clone(), start = performance.now();
  anim = anim.filter(a => a.kind !== "cam");
  anim.push({ kind: "cam", step(now) { const k = Math.min(1, (now - start) / 500), e = k * k * (3 - 2 * k);
    controls.target.lerpVectors(t0, t1, e); camera.position.lerpVectors(p0, p1, e); return k < 1; } });
  kick();
}
function kick() { if (!raf && active) raf = requestAnimationFrame(tick); }
function tick(now) {
  raf = 0; if (!active) return;
  const dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
  anim = anim.filter(a => a.step(now));
  let moving = controls.update();
  for (const e of ents.values()) moving = moveEnt(e) || moving;
  // living things: the reactor pulses, relics turn, the selection ring breathes
  const pulse = 0.5 + 0.5 * Math.sin(now / (S && S.obj && S.obj.planted ? 140 : 420));
  propRoot.traverse(o => { if (o.userData.spin) o.rotation.y += dt * o.userData.spin;
    if (o.userData.pulse && o.material) o.material.emissiveIntensity = o.userData.pulse[0] + pulse * o.userData.pulse[1]; });
  if (coreLight && coreLight.userData.on) coreLight.intensity = 160 + 140 * pulse;
  overlayRoot.traverse(o => { if (o.userData.breathe) { const s = 1 + 0.07 * Math.sin(now / 260); o.scale.set(s, 1, s); } });
  renderer.render(scene, camera);
  if (active) raf = requestAnimationFrame(tick);   // keep animating while the view is open
}

// ------------------------------------------------------------------ site
function boardSignature() {
  const M = S.site; let s = S.theme + "|" + M.Wd + "x" + M.Ht + "|";
  for (const R of M.regions) s += R.revealed ? "1" : "0";
  s += "|" + Object.keys(M.marks).length + "|" + (S.obj.planted ? 1 : 0) + (S.obj.done ? 1 : 0);
  return s;
}
function buildSite() {
  const M = S.site, P = TPAL[S.theme] || TPAL.derelict;
  disposeGroup(boardRoot); disposeGroup(propRoot); coreLight.userData.on = false; coreLight.intensity = 0;
  const floors = [], walls = [], darks = [];
  for (let r = 0; r < M.Ht; r++) for (let c = 0; c < M.Wd; c++) {
    const g = M.reg[r * M.Wd + c], rev = g >= 0 && M.regions[g].revealed;
    const nRev = !rev && nb(c, r).some(([a, b]) => isRevealed(a, b));
    if (g < 0) { if (nRev) walls.push([c, r]); continue; }
    if (!rev) { if (nRev) darks.push([c, r]); continue; }
    floors.push([c, r, g]);
  }
  // floor tiles (pickable)
  const tileGeo = geo("tile", () => new THREE.CylinderGeometry(Sr * 0.985, Sr * 0.985, 1.2, 6).translate(0, -0.6, 0));
  const all = floors.concat(darks.map(d => [d[0], d[1], -1]));
  tileMesh = new THREE.InstancedMesh(tileGeo, new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.2 }), Math.max(1, all.length));
  tileMesh.material.userData.own = true; tileMesh.receiveShadow = true; tileCR = [];
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  all.forEach(([c, r, g], i) => {
    const [x, z] = at(c, r); m4.makeTranslation(x, g < 0 ? -0.5 : 0, z); tileMesh.setMatrixAt(i, m4);
    const R = g >= 0 ? M.regions[g] : null;
    col.set(g < 0 ? "#141922" : g === M.entry ? P.air : R.kind === "corr" ? P.corr : P.floor).offsetHSL(0, 0, (h2(c, r, 1) - 0.5) * 0.05);
    tileMesh.setColorAt(i, col); tileCR.push([c, r]);
  });
  boardRoot.add(tileMesh);
  // seams between floor plates
  const pts = [];
  for (const [c, r] of floors) { const [x, z] = at(c, r);
    for (let s = 0; s < 6; s++) { const a0 = (90 + 60 * s) * Math.PI / 180, a1 = (90 + 60 * (s + 1)) * Math.PI / 180;
      pts.push(x + Sr * Math.cos(a0), 0.04, z - Sr * Math.sin(a0), x + Sr * Math.cos(a1), 0.04, z - Sr * Math.sin(a1)); } }
  if (pts.length) { const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const lm = new THREE.LineBasicMaterial({ color: P.seam, transparent: true, opacity: 0.55 }); lm.userData.own = true;
    boardRoot.add(new THREE.LineSegments(lg, lm)); }
  // airlock hazard stripes on the room's edge tiles
  // walls: dark hex prisms with a lit cap
  if (walls.length) {
    const wg = geo("wall", () => new THREE.CylinderGeometry(Sr, Sr, WALL_H, 6).translate(0, WALL_H / 2 - 0.6, 0));
    const wm = new THREE.InstancedMesh(wg, new THREE.MeshStandardMaterial({ color: P.wallTop, roughness: 0.9, metalness: 0.1 }), walls.length);
    const cg = geo("wallcap", () => new THREE.CylinderGeometry(Sr * 0.82, Sr * 0.82, 0.4, 6).translate(0, WALL_H - 0.4, 0));
    const cm = new THREE.InstancedMesh(cg, new THREE.MeshStandardMaterial({ color: P.wallHi, roughness: 0.7, metalness: 0.3 }), walls.length);
    wm.material.userData.own = cm.material.userData.own = true;
    walls.forEach(([c, r], i) => { const [x, z] = at(c, r); m4.makeTranslation(x, 0, z); wm.setMatrixAt(i, m4); cm.setMatrixAt(i, m4);
      col.set(P.wallTop).offsetHSL(0, 0, (h2(c, r, 3) - 0.5) * 0.06); wm.setColorAt(i, col); });
    wm.castShadow = wm.receiveShadow = true; cm.receiveShadow = true; wm.userData.wall = cm.userData.wall = true;
    propRoot.add(wm, cm);
  }
  // features and markers
  const addP = o => { o.userData.prop = true; propRoot.add(o); return o; };
  for (const [c, r] of floors) {
    const k = K(c, r), f = M.feat[k], mk = M.marks[k], [x, z] = at(c, r), rot = h2(c, r, 9) * TAU;
    if (f === "cover") {
      const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = rot;
      if (P.rubble) { for (let i = 0; i < 4; i++) { const s = 1.5 + h2(c, r, 20 + i) * 1.6;
          grp.add(mesh(geo("rock", () => new THREE.DodecahedronGeometry(1, 0)), mat(i % 2 ? P.crate : P.crateTop, { roughness: 0.95, flatShading: true }),
            (h2(c, r, 30 + i) - 0.5) * 6, s * 0.6, (h2(c, r, 40 + i) - 0.5) * 6, { s, ry: h2(c, r, 50 + i) * 3 })); } }
      else { grp.add(mesh(G.box(), mat(P.crate, { roughness: 0.85 }), -1, 2.4, 0, { sv: [6, 4.8, 5] }));
        grp.add(mesh(G.box(), mat(P.crateTop, { roughness: 0.8 }), 2.6, 1.6, 1.2, { sv: [3.6, 3.2, 3.6], ry: 0.4 }));
        grp.add(mesh(G.box(), mat(P.crateEdge), -1, 4.85, 0, { sv: [6.2, 0.2, 0.6] })); }
      addP(grp);
    }
    if (f === "block") { const grp = new THREE.Group(); grp.position.set(x, 0, z);
      grp.add(mesh(geo("pillar", () => new THREE.CylinderGeometry(Sr * 0.82, Sr * 0.9, WALL_H, 6).translate(0, WALL_H / 2, 0)), mat(P.block, { roughness: 0.7, metalness: 0.4 })));
      grp.add(mesh(geo("pring", () => new THREE.TorusGeometry(Sr * 0.7, 0.5, 6, 6).rotateX(Math.PI / 2)), mat(P.wallHi, { metalness: 0.6, roughness: 0.4 }), 0, WALL_H * 0.7, 0));
      addP(grp); }
    if (f === "vent") { const v = mesh(geo("vent", () => new THREE.CylinderGeometry(4, 4, 0.5, 18)), mat("#2a1d12", { emissive: "#ff7a1a", emissiveIntensity: 0.6 }), x, 0.25, z);
      v.material = v.material.clone(); v.material.userData.own = true; v.userData.pulse = [0.3, 0.9]; addP(v);
      for (let i = -1; i <= 1; i++) addP(mesh(G.box(), mat("#4a3a2a", { metalness: 0.5 }), x, 0.6, z + i * 1.6, { sv: [7, 0.3, 0.45] })); }
    if (f === "core") { const planted = S.obj.planted;
      addP(mesh(geo("coreBase", () => new THREE.CylinderGeometry(Sr * 0.95, Sr, 2.4, 6).translate(0, 1.2, 0)), mat("#2a2420", { metalness: 0.6 }), x, 0, z));
      const glow = mesh(geo("coreGlow", () => new THREE.CylinderGeometry(2.6, 2.6, 10, 16).translate(0, 7, 0)),
        new THREE.MeshStandardMaterial({ color: planted ? "#ff5a3a" : "#ffd36a", emissive: planted ? "#ff3a2a" : "#ff9a2a", emissiveIntensity: 1.6, transparent: true, opacity: 0.92 }), x, 0, z);
      glow.material.userData.own = true; glow.userData.pulse = [1.2, 1.6]; addP(glow);
      for (const y of [4, 8, 12]) addP(mesh(geo("coreRing", () => new THREE.TorusGeometry(3.6, 0.45, 6, 18).rotateX(Math.PI / 2)), mat("#5a4a3a", { metalness: 0.7, roughness: 0.4 }), x, y, z));
      coreLight.position.set(x, 9, z); coreLight.color.set(planted ? "#ff4a2a" : "#ff9a3a"); coreLight.userData.on = true; }
    if (f === "console") { const done = S.obj.done;
      addP(mesh(G.box(), mat("#22272e", { metalness: 0.5 }), x, 2.6, z, { sv: [8, 5.2, 4.4] }));
      const scr = mesh(G.box(), new THREE.MeshStandardMaterial({ color: done ? "#5fd38a" : "#4fc6ff", emissive: done ? "#2fb35a" : "#1f86c6", emissiveIntensity: 1.4 }), x, 6.4, z - 0.6, { sv: [7, 3.2, 0.4], rx: -0.3 });
      scr.material.userData.own = true; scr.userData.pulse = [1, 0.8]; addP(scr); }
    if (mk === "cache") { const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = rot;
      grp.add(mesh(G.box(), mat("#4a3f2a", { roughness: 0.7 }), 0, 1.6, 0, { sv: [5, 3.2, 3.6] }));
      const band = mesh(G.box(), new THREE.MeshStandardMaterial({ color: "#ffd36a", emissive: "#c8902a", emissiveIntensity: 0.9, metalness: 0.7, roughness: 0.3 }), 0, 1.6, 0, { sv: [5.2, 0.6, 3.8] });
      band.material.userData.own = true; band.userData.pulse = [0.5, 0.8]; grp.add(band); addP(grp); }
    if (mk === "relic") { const g = mesh(geo("relic", () => new THREE.OctahedronGeometry(2.4, 0)),
        new THREE.MeshStandardMaterial({ color: "#fff3c4", emissive: "#ffc84a", emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.2 }), x, 5.5, z);
      g.material.userData.own = true; g.userData.spin = 1.2; g.userData.pulse = [0.9, 0.8]; addP(g);
      addP(mesh(geo("plinth", () => new THREE.CylinderGeometry(2.4, 3, 2.6, 8).translate(0, 1.3, 0)), mat("#5a5348", { metalness: 0.3 }), x, 0, z)); }
    if (mk === "crew") for (const [dx, dz] of [[-2, -1.2], [1.8, -1.4], [0, 2]]) { const grp = new THREE.Group(); grp.position.set(x + dx, 0, z + dz);
      grp.add(mesh(G.cap(), mat("#d9c9a3", { roughness: 0.8 }), 0, 2.6, 0, { sv: [1.1, 1.3, 1.1] })); grp.add(mesh(G.sph(), mat("#f4e7c8"), 0, 5.2, 0, { s: 0.9 })); addP(grp); }
  }
  // room name boards floating over each explored room
  for (const R of M.regions) { if (R.kind !== "room" || !R.revealed) continue;
    const [x, z] = at(R.x0 + (R.w >> 1), R.y0);
    const sp = label(R.name.toUpperCase() + (R.id === M.entry ? " · EXIT" : ""), R.id === M.objRoom ? "#ffd36a" : R.id === M.entry ? "#9fe3ff" : "#c8d3df", 0.024);
    sp.position.set(x, 18, z - 3); sp.userData.prop = false; boardRoot.add(sp); }
  // moonlight covering the site
  const W = M.Wd * DX + F / 2, H = M.Ht * DY + Hh / 2, ext = Math.max(W, H) * 0.62;
  sun.position.set(W / 2 - ext * 0.5, ext * 1.4, H / 2 - ext * 0.8); sun.target.position.set(W / 2, 0, H / 2);
  Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: ext * 4 }); sun.shadow.camera.updateProjectionMatrix();
}

// ------------------------------------------------------------------ labels
const texCache = new Map();
function label(text, color, h, bar) {
  const k = text + "|" + color + "|" + (bar ? bar.join(",") : "");
  let tex = texCache.get(k);
  if (!tex) {
    const cv = document.createElement("canvas"), g = cv.getContext("2d"), fs = 40;
    g.font = `800 ${fs}px -apple-system, system-ui, sans-serif`;
    const w = Math.max(bar ? 150 : 0, Math.ceil(g.measureText(text).width) + 26); cv.width = w; cv.height = fs + 18 + (bar ? 16 : 0);
    g.font = `800 ${fs}px -apple-system, system-ui, sans-serif`;
    g.fillStyle = "rgba(10,14,20,0.78)"; g.beginPath(); if (g.roundRect) g.roundRect(0, 0, w, cv.height, 14); else g.rect(0, 0, w, cv.height); g.fill();
    g.fillStyle = color; g.textBaseline = "middle"; g.fillText(text, 13, fs / 2 + 10);
    if (bar) { const [frac, bc] = bar; g.fillStyle = "rgba(0,0,0,.7)"; g.fillRect(13, fs + 14, w - 26, 10); g.fillStyle = bc; g.fillRect(13, fs + 14, (w - 26) * Math.max(0, frac), 10); }
    tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.userData = { aspect: w / cv.height };
    texCache.set(k, tex);
    if (texCache.size > 400) { const first = texCache.keys().next().value; texCache.get(first).dispose(); texCache.delete(first); }
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, sizeAttenuation: false, transparent: true }));
  sp.material.userData.own = true; const hh = h || 0.03; sp.scale.set(hh * tex.userData.aspect, hh, 1); sp.renderOrder = 10; return sp;
}

// ------------------------------------------------------------------ overlays
function plate(x, z, color, op) {
  const m = new THREE.Mesh(geo("plate", () => new THREE.CircleGeometry(Sr * 0.86, 6, Math.PI / 2).rotateX(-Math.PI / 2)),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false }));
  m.material.userData.own = true; m.position.set(x, 0.12, z); m.renderOrder = 2; return m;
}
function ring(x, z, color, y, breathe) {
  const m = new THREE.Mesh(geo("ring", () => new THREE.RingGeometry(Sr * 0.74, Sr * 0.95, 6, 1, Math.PI / 2).rotateX(-Math.PI / 2)),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }));
  m.material.userData.own = true; m.position.set(x, y || 0.25, z); m.renderOrder = 3; if (breathe) m.userData.breathe = true; return m;
}
function buildOverlays() {
  disposeGroup(overlayRoot);
  const h = selHero(), R = UI.R, accent = css("--accent") || "#6ea3dd", amber = css("--amber") || "#e0a44a", gold = css("--gold") || "#d9b24a", green = css("--green") || "#7cc47a";
  if (h && R && S.phase === "hero" && !UI.mode) for (const k in R.ends) { const [c, r] = k.split(",").map(Number), [x, z] = at(c, r);
    const rush = R.ends[k] > heroMoveAllowance(h); overlayRoot.add(plate(x, z, rush ? amber : accent, rush ? 0.22 : 0.36)); }
  for (const t of (UI.targets || [])) { const kk = t.key || K(t.c, t.r); const [c, r] = kk.split(",").map(Number), [x, z] = at(c, r);
    overlayRoot.add(ring(x, z, UI.mode === "heal" || UI.mode === "order" ? green : gold, 0.3, true)); }
  if (h && !UI.mode) for (const e of liveEnemies()) if (e.id in (UI.charge || {})) { const [x, z] = at(e.c, e.r); overlayRoot.add(ring(x, z, "#ff4a3a", 0.3, true)); }
  if (h) { const [x, z] = at(h.c, h.r); overlayRoot.add(ring(x, z, "#ffd36a", 0.35, true)); }
  // party lamps
  const H = liveHeroes();
  lamps.forEach((l, i) => { const x = H[i]; if (x) { const [px, pz] = at(x.c, x.r); l.position.set(px, 22, pz); l.intensity = 260; } else l.intensity = 0; });
}

// ------------------------------------------------------------------ units
function facing(u, foes) { let best = null, bd = 1e9; for (const f of foes) { const d = du(u, f); if (d < bd) { bd = d; best = f; } }
  if (!best) return 0; const [x1, z1] = at(u.c, u.r), [x2, z2] = at(best.c, best.r); return -Math.atan2(z2 - z1, x2 - x1); }
function entity(key) {
  let e = ents.get(key);
  if (!e) { e = { key, group: new THREE.Group(), rot: new THREE.Group(), sig: "", lab: null, labSig: "", target: new THREE.Vector3(), yaw: 0, fresh: true };
    e.group.add(e.rot); unitRoot.add(e.group); ents.set(key, e); }
  return e;
}
function moveEnt(e) {
  const p = e.group.position, d = p.distanceTo(e.target); let moving = false;
  if (d > 0.05) { p.lerp(e.target, d > 80 ? 0.2 : 0.16); moving = true; } else p.copy(e.target);
  let dy = e.yaw - e.rot.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  if (Math.abs(dy) > 0.01) { e.rot.rotation.y += dy * 0.2; moving = true; } else e.rot.rotation.y = e.yaw;
  return moving;
}
function setFigure(e, kind, body, rim, opts) {
  const sig = kind + body + rim + JSON.stringify(opts);
  if (sig === e.sig) return; e.sig = sig;
  for (const o of [...e.rot.children]) e.rot.remove(o);
  const base = mesh(G.base(), mat("#2a2f36", { roughness: 0.8 })); e.rot.add(base);
  const rimM = mesh(G.rim(), mat(rim, { emissive: rim, emissiveIntensity: 0.5, roughness: 0.4 })); e.rot.add(rimM);
  const fig = figure(kind, body); fig.position.y = 1.1; if (opts.big) fig.scale.setScalar(1.35);
  if (opts.down) { fig.rotation.z = Math.PI / 2; fig.position.set(-2.5, 2.2, 0); fig.traverse(o => { if (o.material) o.material = mat("#6b7178"); }); }
  if (opts.ghost) fig.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; o.material.userData.own = true; } });
  e.rot.add(fig); e.top = opts.big ? 15 : 10;
}
function setLabel(e, text, color, frac, bar) {
  const sig = text + color + frac.toFixed(2);
  if (sig === e.labSig) return; e.labSig = sig;
  if (e.lab) { e.group.remove(e.lab); e.lab.material.dispose(); }
  e.lab = label(text, color, 0.026, [frac, bar]); e.lab.position.set(0, (e.top || 10) + 5, 0); e.group.add(e.lab);
}
function syncUnits() {
  const live = new Set(), H = liveHeroes(), E = liveEnemies();
  const place = (key, u, kind, body, rim, yaw, opts, text, tcol, frac, bcol) => {
    live.add(key); const e = entity(key), [x, z] = at(u.c, u.r);
    e.target.set(x, 0, z); e.yaw = yaw; e.group.userData.cr = [u.c, u.r];
    if (e.fresh) { e.group.position.copy(e.target); e.rot.rotation.y = yaw; e.fresh = false; }
    setFigure(e, kind, body, rim, opts); setLabel(e, text, tcol, frac, bcol);
  };
  for (const x of S.heroes) {
    if (x.down) { place("h" + x.hid, x, spriteFor(x.fid, x.unit), "#6b7178", "#555555", 0, { down: 1 }, x.name + " ✕", "#ff8a7a", 0, "#ff8a7a"); continue; }
    place("h" + x.hid, x, spriteFor(x.fid, x.unit), FAC[x.fid].col, "#6fd3ff", facing(x, E), { done: !!(x.done && S.phase === "hero") },
      x.name + (x.carry ? (x.carry === "relic" ? " ✦" : " ☺") : "") + (x.pinned ? " ⊘" : ""), "#dff4ff", x.w / x.wMax, "#8ff0a4");
  }
  for (const e of E) {
    place("e" + e.id, e, spriteFor(S.fac, e.uname), FAC[S.fac].col, "#e0453a", facing(e, H), { big: e.role === "Walker", ghost: !!e.fresh },
      "#" + e.id + (S.vowMark === e.id ? " ✠" : "") + (e.pinned ? " ⊘" : ""), S.vowMark === e.id ? "#ffd36a" : "#ffb3a8", e.w / e.wMax, "#ff9a8c");
  }
  for (const [k, e] of ents) if (!live.has(k)) { unitRoot.remove(e.group); ents.delete(k); }
}

// ------------------------------------------------------------------ public
function sync() {
  if (!active || !S || !S.site) return;
  if (S.site !== siteRef) { for (const e of ents.values()) unitRoot.remove(e.group); ents.clear(); siteRef = S.site; boardSig = ""; lastSel = null; }
  const sig = boardSignature();
  if (sig !== boardSig) { buildSite(); boardSig = sig; }
  buildOverlays(); syncUnits();
  if (UI.sel !== lastSel) { const first = lastSel === null; lastSel = UI.sel; if (first) { const h = selHero() || liveHeroes()[0]; if (h) { const [x, z] = at(h.c, h.r); controls.target.set(x, 0, z); camera.position.set(x, 0, z).addScaledVector(TILT, 160); controls.update(); } }
    else centerHero(false); }
  if (UI.flash && UI.flash !== lastFlash) { lastFlash = UI.flash; const f = enemyById(UI.flash); if (f) { const [x, z] = at(f.c, f.r); if (!onScreen(x, z)) glide(x, z, camera.position.distanceTo(controls.target)); } }
  kick();
}
function mount() {
  // renderQuest() rebuilds the page; move the same canvas into the new board box
  const box = qs("boardbox"); if (!box) return;
  box.classList.toggle("is3d", active);
  if (!active) return;
  build();
  if (wrap.parentNode !== box) box.appendChild(wrap);
  resize(); sync();
}
function setActive(on) {
  if (on) { try { const c = document.createElement("canvas"); if (!(c.getContext("webgl2") || c.getContext("webgl"))) throw 0; }
    catch (e) { if (window.toast) toast("3D needs WebGL, which this browser has turned off."); return false; } }
  active = !!on; try { localStorage.setItem(LS_KEY, active ? "3d" : "2d"); } catch (e) {}
  if (!active) { if (raf) cancelAnimationFrame(raf); raf = 0; }
  else lastSel = null;
  mount(); return true;
}
window.Q3D = {
  mount, sync, setActive, active: () => active,
  zoom(f) { if (!camera) return; const off = camera.position.clone().sub(controls.target).multiplyScalar(1 / f);
    if (off.length() < 30 || off.length() > 700) return; camera.position.copy(controls.target).add(off); controls.update(); kick(); },
  look(c, r, d) { const [x, z] = at(c, r); glide(x, z, d || 130); },
  // where a hex is on screen (client px) — for tests
  screenOf(c, r) { if (!renderer) return null; const [x, z] = at(c, r), p = new THREE.Vector3(x, 1, z).project(camera), rc = renderer.domElement.getBoundingClientRect();
    return { x: rc.left + (p.x + 1) / 2 * rc.width, y: rc.top + (1 - p.y) / 2 * rc.height }; }
};
try { if (localStorage.getItem(LS_KEY) === "3d") active = true; } catch (e) {}
if (window.onQ3DReady) window.onQ3DReady();
