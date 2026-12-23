// Il mondo 3D: scena, telecamera, negozio, persone. La simulazione resta in sim.js; qui si guarda soltanto.
"use strict";

let cv, ov, og, gl3, scene, camera, sun, sky, DPR = 1, VW = 0, VH = 0;
const cam = { x: 5, z: 9, yaw: .4, dist: 24, pitch: .9, fit: 24, to: null };
const view = { heat: false, ghost: null, selObj: null, title: false, walls: "auto", wall: null };
const matV = new THREE.MeshLambertMaterial({ vertexColors: true });
const matP = new THREE.MeshLambertMaterial({ vertexColors: true }); // solo per i pezzi con un colore proprio
const matOut = new THREE.MeshLambertMaterial({ vertexColors: true }), matCar = new THREE.MeshLambertMaterial({ vertexColors: true }); // fuori: di sera si scurisce, il negozio resta illuminato
const matT = (o, c = "#ffffff") => new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: o, depthWrite: false, color: c });
const matGlass = matT(.32), CAMD = new THREE.Vector3();
const FACE_YAW = [0, -Math.PI / 2, Math.PI / 2, Math.PI]; // direzione della simulazione -> rotazione
const wz = y => y === WH + 1 ? WH + .5 : y;                // il muro del magazzino sta a metà della riga 5
let seed = 1; const srnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

// ---------- texture ----------
function tex(w, h, f, rep) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function fitText(g, s, x, y, w, size, font = FONT) { g.textAlign = "center"; g.textBaseline = "middle"; do { g.font = `${size}px ${font}`; size -= 2; } while (g.measureText(s).width > w && size > 10); g.fillText(s, x, y); }
const texW = st => tex(720, 200, (g, w, h) => { g.scale(4, 2); wallFace(g, 0, 0, w / 4, h / 2, st.wall, st.wall2, st.pat); }, true); // 180 x 100 unità di disegno = 4,5 x 2,5 caselle
const texFloor = st => tex(256, 256, (g, w) => { // 2 x 2 caselle
  const a = st.floor, b = st.floor2, h = w / 2; g.fillStyle = a; g.fillRect(0, 0, w, w);
  if (st.fpat === "scacchi") { g.fillStyle = b; g.fillRect(0, 0, h, h); g.fillRect(h, h, h, h); }
  else if (st.fpat === "piastrelle") { g.strokeStyle = b; g.lineWidth = 5; for (const x of [0, h, w]) line(g, [[x, 0], [x, w]], b, 5), line(g, [[0, x], [w, x]], b, 5); }
  else if (st.fpat === "diamante") { g.fillStyle = b; for (const [x, y] of [[0, 0], [h, 0], [w, 0], [0, h], [h, h], [w, h], [0, w], [h, w], [w, w]]) poly(g, [[x, y - 26], [x + 26, y], [x, y + 26], [x - 26, y]], b); }
  else if (st.fpat === "parquet") { for (let r = 0; r < 8; r++) for (let k = -1; k < 3; k++) { const x = k * 128 + (r % 2 ? 64 : 0); g.fillStyle = (r * 3 + k * 5) % 4 === 0 ? shade(a, -.05) : (r + k) % 3 === 0 ? shade(a, .08) : a; g.fillRect(x, r * 32, 128, 32); } for (let r = 0; r < 9; r++) line(g, [[0, r * 32], [w, r * 32]], b, 2); for (let r = 0; r < 8; r++) for (let k = 0; k < 3; k++) line(g, [[k * 128 + (r % 2 ? 64 : 0), r * 32], [k * 128 + (r % 2 ? 64 : 0), r * 32 + 32]], b, 2); }
}, true);
const signTex = {};
const deptTex = d => signTex[d] || (signTex[d] = tex(512, 86, (g, w, h) => { const c = d === "promo" ? "#d7263d" : DEPTS[d].c; g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = shade(c, .25); g.fillRect(0, 0, w, 7); g.fillStyle = shade(c, -.25); g.fillRect(0, h - 7, w, 7); g.fillStyle = "#fff"; fitText(g, d === "promo" ? "In evidenza" : DEPTS[d].n, w / 2, h / 2 + 3, w - 40, 62); }));

// ---------- disegno a pezzi: ogni fotogramma si riempiono gli elenchi ----------
const PT = {};
function part(k, geo, cap = 160, mat = matP, order = 0) {
  const m = new THREE.InstancedMesh(geo, mat, cap); m.cap = cap; m.count = 0; m.frustumCulled = false; m.renderOrder = order; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); scene.add(m); return PT[k] = m;
}
function put(k, M, col) { const m = PT[k]; if (m.count >= m.cap) return; M.toArray(m.instanceMatrix.array, m.count * 16); const c = col ? hex3(col) : null, i = m.count * 3, a = m.instanceColor.array; if (c) { a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; } else a[i] = a[i + 1] = a[i + 2] = 1; m.count++; }
function flush() { for (const k in PT) { const m = PT[k]; m.visible = m.count > 0; if (!m.count) continue; m.instanceMatrix.updateRange.count = m.count * 16; m.instanceMatrix.needsUpdate = true; m.instanceColor.updateRange.count = m.count * 3; m.instanceColor.needsUpdate = true; } }
const _b = new THREE.Matrix4(), _l = new THREE.Matrix4(), _w = new THREE.Matrix4();
const sub = (B, x, y, z, rx, ry, rz, sx, sy, sz) => _w.multiplyMatrices(B, M4(x, y, z, rx, ry, rz, sx, sy, sz, _l));
const flat = (k, x, z, sx, sz, col, y = .02, ry = 0) => put(k, M4(x, y, z, 0, ry, 0, sx, 1, sz, _w), col);
const YAWS = new WeakMap();
function turn(o, dir, dt) { const t = FACE_YAW[dir || 0]; let y = YAWS.get(o); if (y === undefined) y = t; let d = (t - y) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; y += d * Math.min(1, dt * 12); YAWS.set(o, y); return y; }

function person3(x, z, yaw, L, o = {}) {
  const s = o.s || 1, sw = o.mv ? Math.sin(o.ph * 9) : 0, y = (o.mv ? Math.abs(Math.cos(o.ph * 9)) * .035 : 0) + (o.hop ? Math.abs(Math.sin(R.t * 8)) * .16 : 0), B = M4(x, y * s, z, 0, yaw, 0, s, s, s, _b), W = "#ffffff";
  flat("blob", x, z, .34 * s, .34 * s, null, .018);
  for (const k of [-1, 1]) put("leg", sub(B, k * .095, .43, 0, sw * k * .75), L.pants);
  put("torso", B, L.shirt); if (L.dress) put("skirt", B, L.shirt); if (L.apron) put("apron", B, L.apron); if (L.badge) put("badge", B, W); if (L.scarf) put("scarf", B, L.scarf); if (L.pack) put("pack", B, L.pack);
  for (const k of [-1, 1]) { let rx = -sw * k * .8, rz = k * .1; if (o.carry) { rx = -1.15; rz = -k * .12; } else if (o.trolley) { rx = -1; rz = 0; } else if (o.work) rx = -1.35 + Math.sin(o.wt * 9 + k) * .35; else if (o.basket && k > 0) rx = -.25; const A = sub(B, k * .245, .83, 0, rx, 0, rz); put("arm", A, L.shirt); put("hand", A, L.skin); if (o.bag && k > 0) { put("bag", A); put("bagc", A, S.style.sign); } }
  put("head", B, L.skin);
  if (L.hood) { put("hood", B, shade(L.shirt, .08)); put("mask", B); }
  else {
    put(((R ? R.t : 0) * .8 + (o.id || 0) * 1.7) % 3.4 < .13 ? "shut" : "face", B); put(o.mood === "sad" ? "sad" : "smile", B); put("h" + (L.hs || 0), B, L.hair); if (L.beard) put("beard", B, L.hair); if (L.gl) put("glasses", B);
    if (L.beanie) put("beanie", B, L.beanie); if (L.hat === "cap") put("cap", B, L.hatc); else if (L.hat === "beret") put("beret", B, L.hatc); else if (L.hat === "band") put("band", B, L.hatc); else if (L.hat === "chef") { put("chefb", B, L.hatc); put("cheft", B); }
  }
  if (o.carry) { put("crate", sub(B, 0, .72, .33)); dynProd(o.carry, sub(B, 0, .85, .33, 0, 0, 0, .9)); }
  const lumps = (n, bx, by, bz, w) => { const l = o.basket.slice(-n); l.forEach((p, i) => put("lump", sub(B, bx + (i % 3 - 1) * w, by + Math.floor(i / 6) * .1, bz + (i % 6 > 2 ? .13 : -.06), 0, i * 1.3), PR[p].c1 === "#ffffff" ? PR[p].c2 : PR[p].c1)); };
  if (o.trolley) { put("cart", sub(B, 0, 0, .66)); if (o.basket) lumps(12, 0, .45, .66, .13); }
  else if (o.basket && !o.carry) { put("basket", sub(B, .36, .36, .1), "#d7263d"); lumps(5, .36, .4, .08, .08); }
}
const DP = {};
function dynProd(id, M) { if (!DP[id]) DP[id] = part("p_" + id, prodGeo(id), 24); put("p_" + id, M); }

// ---------- avvio ----------
function initWorld() {
  cv = $("cv"); ov = $("ov"); og = ov.getContext("2d");
  gl3 = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
  gl3.outputEncoding = THREE.LinearEncoding; gl3.shadowMap.enabled = true; gl3.shadowMap.type = THREE.PCFSoftShadowMap; gl3.shadowMap.autoUpdate = false;
  scene = new THREE.Scene(); scene.background = new THREE.Color("#a9d488"); scene.fog = new THREE.Fog("#a9d488", 70, 130); camera = new THREE.PerspectiveCamera(30, 1, 1, 260);
  sky = new THREE.HemisphereLight("#ffffff", "#d9cdbb", .74); scene.add(sky); sun = new THREE.DirectionalLight("#fff3dc", .42); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0012; sun.shadow.normalBias = .03; scene.add(sun, sun.target);
  const pp = personParts(); for (const k in pp) part(k, pp[k], ["leg", "arm", "hand", "lump"].includes(k) ? 320 : 130);
  const disc = new Geo().add(new THREE.CircleGeometry(1, 18), M4(0, 0, 0, -Math.PI / 2), "#ffffff").done(), sq = new Geo().add(new THREE.PlaneGeometry(1, 1), M4(0, 0, 0, -Math.PI / 2), "#ffffff").done(), ring = new Geo().add(new THREE.RingGeometry(.8, 1, 30), M4(0, 0, 0, -Math.PI / 2), "#ffffff").done();
  const mb = c => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: c, depthWrite: false });
  part("blob", disc, 200, new THREE.MeshBasicMaterial({ color: "#1c1408", transparent: true, opacity: .24, depthWrite: false }), 2); part("dirt", disc, 80, mb(.5), 1); part("dot", disc, 200, mb(.9), 2); part("ring", ring, 12, mb(.95), 2); part("cell", sq, 1400, mb(.34), 1); part("lotq", sq, 24, mb(.5), 1);
  part("gem", new Geo().add(new THREE.OctahedronGeometry(1, 0), M4(0, 0, 0, 0, 0, 0, .13, .2, .13), "#ffffff").done(), 4); const bx = new Geo().box(1, 1, 1, 0, .5, 0, "#ffffff").done(); part("heat", bx, 90, mb(.42), 3); part("wallg", bx, 60, mb(.5), 3); part("bar3", bx, 60, new THREE.MeshBasicMaterial({ vertexColors: true }));
  part("box", new Geo().box(.42, .36, .38, 0, .18, 0, "#c08a4e").box(.425, .37, .08, 0, .18, 0, "#e4c493").done(), 240); part("pallet", new Geo().box(.95, .04, .95, 0, .12, 0, "#a87a45").box(.95, .08, .12, 0, .05, -.38, "#8a6236").box(.95, .08, .12, 0, .05, 0, "#8a6236").box(.95, .08, .12, 0, .05, .38, "#8a6236").done(), 8);
  part("lamp", new Geo().ball(.09, 0, 0, 0, "#ffffff", 1, 1, 1, 10).done(), 30, new THREE.MeshBasicMaterial({ vertexColors: true })); part("door", new Geo().box(.98, 2, .04, 0, 1.02, 0, "#cfefff").done(), 4, matT(.42), 4); part("doorf", (() => { const g = new Geo(); for (const x of [-.48, .48]) g.box(.05, 2.04, .06, x, 1.02, 0, "#f4f7f9"); return g.box(1, .06, .06, 0, 2.03, 0, "#f4f7f9").box(1, .1, .06, 0, .06, 0, "#f4f7f9").done(); })(), 4);
  part("steam", new Geo().ball(1, 0, 0, 0, "#ffffff", 1, 1, 1, 7).done(), 60, new THREE.MeshBasicMaterial({ transparent: true, opacity: .3, depthWrite: false }), 5);
  const car = new Geo().rbox(1.05, .42, 2.3, 0, .42, 0, "#ffffff", .14).rbox(.92, .4, 1.2, 0, .78, -.12, "#ffffff", .14).box(.94, .24, .9, 0, .79, -.12, "#39505f").box(.76, .25, 1.16, 0, .79, -.12, "#39505f").box(.8, .1, .03, 0, .45, 1.15, "#fff2b8").box(.8, .08, .03, 0, .48, -1.15, "#d7263d"); for (const x of [-.5, .5]) for (const z of [-.72, .72]) car.cyl(.22, .22, .14, x, .22, z, "#23262b", 12, 0, 0, 1.57).cyl(.1, .1, .15, x, .22, z, "#c4c9ce", 8, 0, 0, 1.57); part("car", car.done(), 24, matCar);
  const tr = new Geo().rbox(4, 1.9, 1.7, -.6, 1.45, 0, "#fbf7ec", .08).box(4.01, .36, 1.71, -.6, 1.1, 0, "#ffffff"); for (const x of [-1.9, .6, 1.9]) for (const z of [-.75, .75]) tr.cyl(.36, .36, .24, x, .36, z, "#23262b", 14, 1.57).cyl(.16, .16, .26, x, .36, z, "#c4c9ce", 9, 1.57); tr.box(5, .16, 1.4, 0, .44, 0, "#3a4046"); part("truck", tr.done(), 1); part("cab", new Geo().rbox(1.2, 1.5, 1.6, 2.1, 1.2, 0, "#ffffff", .16).box(.05, .6, 1.3, 2.69, 1.5, 0, "#39505f").box(.6, .5, 1.62, 2.25, 1.52, 0, "#39505f").box(4.02, .34, 1.72, -.6, 1.1, 0, "#ffffff").done(), 1);
  cv.addEventListener("webglcontextlost", e => e.preventDefault()); cv.addEventListener("webglcontextrestored", () => { gl3.shadowMap.needsUpdate = true; });
}

// ---------- parti fisse: terreno, mura, strada ----------
const G = { world: null, walls: null, objs: null }; let kWorld = "", kObj = "", mapRef = null, wallSets = [], sideSets = [], prodM = {}, prodK = {};
const wipe = k => { if (G[k]) { scene.remove(G[k]); G[k].traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.userData.keep) o.geometry.dispose(); if (o.userData.own && o.material) for (const t of [].concat(o.material)) if (t) { if (t.map) t.map.dispose(); t.dispose(); } }); } return scene.add(G[k] = new THREE.Group()), G[k]; };
function mesh(gr, geo, mat, o = {}) { const m = new THREE.Mesh(geo, mat || matV); m.receiveShadow = o.r !== 0; m.castShadow = !!o.cast; m.userData.own = !!mat && ![matV, matGlass, matOut].includes(mat); if (o.order) m.renderOrder = o.order; gr.add(m); return m; }
function floorQuads(g, cells, y, col, uvk = .5) { for (const [x, z0, w, z1] of cells) g.quad([x, y, z1], [x + w, y, z1], [x + w, y, z0], [x, y, z0], col, [[x * uvk, -z1 * uvk], [(x + w) * uvk, -z1 * uvk], [(x + w) * uvk, -z0 * uvk], [x * uvk, -z0 * uvk]]); return g; }

// Muri: tratti uniti per lato. n = normale verso l'esterno.
function wallRuns() {
  const H = [], V = [], add = (L, k, a) => (L[k] = L[k] || []).push(a), h = {}, v = {}, yb = YB(), inS = (x, y) => inStore(x, y);
  eachCell((x, y) => {
    if (!inS(x, y - 1) && y > WH + 1) add(h, `${y},-1`, x); if (!inS(x, y + 1) && !(y + 1 === yb && DOOR_E.includes(x))) add(h, `${y + 1},1`, x);
    if (!inS(x - 1, y)) add(v, `${x},-1`, y); if (!inS(x + 1, y)) add(v, `${x + 1},1`, y);
  });
  const runs = (l, f) => { l.sort((a, b) => a - b); let s = l[0], p = s; for (const k of [...l.slice(1), 1e9]) { if (k !== p + 1) { f(s, p + 1); s = k; } p = k; } };
  for (const k in h) { const [y, n] = k.split(",").map(Number); runs(h[k], (a, b) => H.push({ x0: a, x1: b, z0: wz(y), z1: wz(y), nx: 0, nz: n, win: n > 0 })); }
  for (const k in v) { const [x, n] = k.split(",").map(Number); runs(v[k], (a, b) => V.push({ x0: x, x1: x, z0: wz(a), z1: b, nx: n, nz: 0, win: 0 })); }
  const ww = S.ww, W5 = WH + .5; H.push({ x0: 0, x1: ww, z0: 0, z1: 0, nx: 0, nz: -1 }); V.push({ x0: ww, x1: ww, z0: 0, z1: W5, nx: 1, nz: 0 }, { x0: 0, x1: 0, z0: 0, z1: 1.2, nx: -1, nz: 0 }, { x0: 0, x1: 0, z0: 3.9, z1: W5, nx: -1, nz: 0 });
  // riga del magazzino: muro interno dove il negozio c'è da tutte e due le parti, esterno altrimenti
  const mid = [], st = [], wh = []; for (let x = LX0; x < LX1; x++) { const a = x >= 0 && x < ww, b = inS(x, WH + 1); if (DOOR_W.includes(x)) continue; if (a && b) mid.push(x); else if (b) st.push(x); else if (a) wh.push(x); }
  if (mid.length) runs(mid, (a, b) => H.push({ x0: a, x1: b, z0: W5, z1: W5, nx: 0, nz: -1, mid: 1 })); if (st.length) runs(st, (a, b) => H.push({ x0: a, x1: b, z0: W5, z1: W5, nx: 0, nz: -1 })); if (wh.length) runs(wh, (a, b) => H.push({ x0: a, x1: b, z0: W5, z1: W5, nx: 0, nz: 1 }));
  return [...H, ...V];
}
const WALLH = 2.5, TH = .09;
function wallMesh(gr, runs, h, st, mt) { // h = altezza; sotto 1 è il muro abbassato
  const t = new Geo(), p = new Geo(), gls = new Geo(), ext = shade(st.wall, .3), top = shade(st.wall, -.3), base = "#b8a68e";
  for (const r of runs) {
    const hor = r.nz !== 0, a = hor ? r.x0 : r.z0, b = hor ? r.x1 : r.z1, c = hor ? r.z0 : r.x0, n = hor ? r.nz : r.nx, A = a - TH, Bb = b + TH, P = (u, y, o) => hor ? [u, y, c + o * n] : [c + o * n, y, u], rev = hor ? n > 0 : n < 0;
    const face = (g, o, u0, u1, y0, y1, col, uv) => { const q = [P(u0, y0, o), P(u1, y0, o), P(u1, y1, o), P(u0, y1, o)], tt = [[u0 / 4.5, y0 / WALLH], [u1 / 4.5, y0 / WALLH], [u1 / 4.5, y1 / WALLH], [u0 / 4.5, y1 / WALLH]]; const f = (o > 0) !== rev; if (f) { q.reverse(); tt.reverse(); } g.quad(...q, col, uv ? tt : null); };
    const slab = (u0, u1, y0, y1) => { face(t, -TH, u0, u1, y0, y1, "#ffffff", 1); if (r.mid) face(t, TH, u0, u1, y0, y1, "#ffffff", 1); else { if (y0 < .5) face(p, TH, u0, u1, y0, Math.min(.5, y1), base); if (y1 > .5) face(p, TH, u0, u1, Math.max(.5, y0), y1, ext); } };
    const cap = (u0, u1, y) => { const q = [P(u0, y, -TH), P(u1, y, -TH), P(u1, y, TH), P(u0, y, TH)]; if (rev === hor) q.reverse(); p.quad(...q, top); }; const ends = (u, y0, y1, s) => { const q = [P(u, y0, -TH), P(u, y0, TH), P(u, y1, TH), P(u, y1, -TH)]; p.quad(...q, top); p.quad(...q.reverse(), top); };
    if (r.win && h > 2 && b - a >= 2) { // vetrine
      const w0 = a + .3, w1 = b - .3; slab(A, w0, 0, h); slab(w1, Bb, 0, h); slab(w0, w1, 0, .45); slab(w0, w1, 2.05, h); cap(w0, w1, .45); const k = Math.max(1, Math.round((w1 - w0) / 1.6)); for (let i = 0; i <= k; i++) { const u = w0 + (w1 - w0) * i / k; hor && p.box(.07, 1.6, .1, u, 1.25, c, "#fbfaf5"); } gls.quad(P(w0, .45, 0), P(w1, .45, 0), P(w1, 2.05, 0), P(w0, 2.05, 0), "#cfefff");
    } else slab(A, Bb, 0, h);
    cap(A, Bb, h); ends(A, 0, h); ends(Bb, 0, h);
  }
  if (t.p.length) mesh(gr, t.done(), mt, { cast: 1 }).userData.own = false; if (p.p.length) mesh(gr, p.done(), null, { cast: 1 }); if (gls.p.length) { const m = mesh(gr, gls.done(), matGlass, { r: 0, order: 4 }); m.material.side = THREE.DoubleSide; }
}
function buildWalls() {
  const gr = wipe("walls"), st = S.style, runs = wallRuns(); if (G.wt) G.wt.dispose(); G.wt = texW(st); const mt = G.wm || (G.wm = new THREE.MeshLambertMaterial({ vertexColors: true })); mt.map = G.wt; mt.needsUpdate = true; wallSets = [];
  for (const [nx, nz] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) { const l = runs.filter(r => !r.mid && r.nx === nx && r.nz === nz); if (!l.length) continue; const hi = new THREE.Group(), lo = new THREE.Group(); wallMesh(hi, l, WALLH, st, mt); wallMesh(lo, l, .3, st, mt); decor(hi, l); gr.add(hi, lo); wallSets.push({ nx, nz, hi, lo }); }
  const l = runs.filter(r => r.mid), hi = new THREE.Group(), md = new THREE.Group(), lo = new THREE.Group(); wallMesh(hi, l, WALLH, st, mt); wallMesh(md, l, 1.15, st, mt); wallMesh(lo, l, .3, st, mt); gr.add(hi, md, lo); wallSets.push({ mid: 1, hi, md, lo });
}
let posters = null;
function decor(gr, runs) { // manifesti sulle pareti interne
  if (!posters) posters = [["Offerte", "#d7263d", "#ffd92e", "cola"], ["Freschi", "#3f9b3a", "#fff6dc", "mele"], ["Buongiorno", "#2f86c9", "#ffffff", "cornetti"], ["Buona pasta", "#d9851c", "#fff6dc", "pasta"]].map(([s, a, b, p]) => new THREE.MeshLambertMaterial({ map: tex(160, 200, (g, w, h) => { box(g, 0, 0, w, h, 0, "#fffdf6"); box(g, 8, 8, w - 16, h - 16, 6, a); ell(g, w / 2, 86, 54, 54, b); g.drawImage(psprite(p), 34, 36, 92, 92); g.fillStyle = "#fff"; fitText(g, s, w / 2, 168, w - 28, 34); }) }));
  let i = 0; for (const r of runs) if (!r.win) { const hor = r.nz !== 0, a = hor ? r.x0 : r.z0, b = hor ? r.x1 : r.z1, c = hor ? r.z0 : r.x0, n = hor ? r.nz : r.nx; for (let u = a + 1.6; u < b - .8; u += 3.4) { const inW = hor ? c < 1 : u < WH + .5; if (inW) continue; const m = new THREE.Mesh(prim("poster", () => new THREE.PlaneGeometry(.88, 1.1)), posters[i++ % 4]); m.userData.keep = 1; const o = c - n * (TH + .012); m.position.set(hor ? u : o, 1.62, hor ? o : u); m.rotation.y = hor ? (n > 0 ? Math.PI : 0) : n > 0 ? -Math.PI / 2 : Math.PI / 2; gr.add(m); } }
}

function buildWorld() {
  const gr = wipe("world"), st = S.style, sy = SY(), yb = YB(), out = new Geo(), b = storeBox(); let g = out; sideSets = [];
  const GR = "#93c972", q = (x0, z0, x1, z1, y, c) => floorQuads(g, [[x0, z0, x1 - x0, z1]], y, c);
  q(-120, -110, 140, sy - .2, -.03, GR); q(-120, sy + 9.6, 140, 130, -.03, GR);
  // marciapiedi e strada
  q(-120, sy - .2, 140, sy + 2, 0, "#ddd5c4"); g.box(260, .12, .16, 10, .0, sy + 2.05, "#b9b1a1"); q(-120, sy + 2.1, 140, sy + 7.4, -.02, "#6b717b"); for (let x = -60; x < 80; x += 3.2) q(x, sy + 4.66, x + 1.6, sy + 4.82, -.012, "#f3efe2"); q(-120, sy + 7.4, 140, sy + 9.6, 0, "#ddd5c4"); g.box(260, .12, .16, 10, 0, sy + 7.45, "#b9b1a1");
  for (let x = -60; x < 80; x += 2) q(x, sy - .2, x + .04, sy + 2, .004, "#c9c0ad"); for (let i = 0; i < 7; i++) q(.2, sy + 2.3 + i * .74, 3.8, sy + 2.7 + i * .74, -.01, "#f3efe2");
  // corsia del camion
  q(-60, 1, 0, 4.2, .006, "#8d929a"); for (let x = -40; x < -1; x += 2.4) q(x, 2.55, x + 1.1, 2.65, .01, "#e8e2d2");
  // terreni
  const bld = []; seed = 77;
  for (const l of LOTS()) {
    const own = owned(l.id), x0 = l.x, x1 = l.x + l.w, z0 = l.part === "b" ? (l.x < 0 ? 5 : 0) : BACK_H, z1 = l.y + l.h, wild = own ? (l.part === "f" ? "#a6abb0" : "#a3d57f") : l.part === "f" ? "#a9ada6" : "#b3bd83";
    q(x0 + .06, z0 + .06, x1 - .06, z1 - .06, .004, wild); const e = own ? "#fff6dc" : "#d9c79a"; for (const z of [z0, z1 - .12]) q(x0, z, x1, z + .12, .009, e); for (const x of [x0, x1 - .12]) q(x, z0, x + .12, z1, .009, e);
    if (!own && l.part === "b" && (l.band.k === "l1" || l.band.k === "r1")) bld.push([l, z0 < 5 ? 7 : 6.4]);
    else if (!own) for (let i = 0; i < 9; i++) { const x = x0 + .8 + srnd() * (l.w - 1.6), z = z0 + 1 + srnd() * (z1 - z0 - 2); if (l.part === "b") g.ball(.3 + srnd() * .25, x, .2, z, ["#6f9c4a", "#84ad55", "#5f8c42"][i % 3], 1, .8, 1, 7); else g.box(.5 + srnd() * .8, .012, .3 + srnd() * .5, x, .008, z, "#969b93"); }
    if (!own) for (const x of [x0 + .3, x1 - .3]) for (let z = z0 + .5; z < z1; z += 1.6) g.box(.08, .5, .08, x, .25, z, "#c9a873").box(.04, .06, 1.5, x, .4, z + .75, "#dcbd8a");
  }
  // vialetto e parcheggio
  q(.7, yb, 3.3, sy, .012, "#e9dfca"); for (let z = yb + 1; z < sy; z++) q(.7, z, 3.3, z + .04, .015, "#d5c9b0"); const ps = parkSpots(); if (ps.length) { q(3.7, 20.4, 17, sy - .5, .01, "#a2a7ad"); for (const [x] of ps) for (const d of [-1, 1]) q(x + .5 + d * .95 - .04, 20.7, x + .5 + d * .95 + .04, 23.2, .014, "#fbf8ee"); }
  // magazzino e zona consegne
  g = new Geo();
  q(0, 0, S.ww, WH + .5, .02, "#cfcac0"); for (let x = 0; x <= S.ww; x += 2) q(x, 0, x + .03, WH + .5, .023, "#bab4a8"); for (let z = 0; z < WH + .5; z += 2) q(0, z, S.ww, z + .03, .023, "#bab4a8"); for (const [x0, z0, x1, z1] of [[.12, 1, 3, 1.1], [.12, 3.9, 3, 4], [2.9, 1, 3, 4]]) q(x0, z0, x1, z1, .026, "#f0b52a"); for (let i = 0; i < 5; i++) q(.2, 1.2 + i * .55, .5, 1.45 + i * .55, .026, "#f0b52a");
  q(DOOR_W[0], WH + .3, DOOR_W[1] + 1, WH + .7, .03, "#8a929a"); q(S.ww - 2, .1, S.ww - .1, 4, .025, "#e2c9a8");
  const X = S.ww - 2; g.rbox(.7, 1.7, .6, X + .42, .85, .45, "#4a3a32", .06).box(.5, .6, .02, X + .42, 1.2, .76, "#241812").box(.4, .1, .02, X + .42, 1.4, .775, "#5cc25a").rbox(.95, .34, .75, X + 1.42, .19, .5, "#c84a5a", .08).rbox(.95, .5, .2, X + 1.42, .45, .2, "#d85a6a", .08).cyl(.03, .03, .55, X + 1, .28, 1.55, "#8a929a", 7).cyl(.4, .4, .05, X + 1, .56, 1.55, "#fff6e2", 16);
  // stipiti: porta del magazzino, carico, ingresso con insegna
  const fr = "#fbfaf5"; for (const x of DOOR_W.map((d, i) => d + i)) g.box(.12, 1.18, .24, x, .59, WH + .5, "#d9d2c2"); g.box(.24, 1.3, .12, 0, .65, 1.2, "#f0b52a").box(.24, 1.3, .12, 0, .65, 3.9, "#f0b52a"); for (const x of [1, 3]) g.rbox(.2, 2.34, .26, x, 1.17, yb, fr, .04); g.rbox(2.2, .2, .28, 2, 2.2, yb, fr, .04); for (let i = 0; i < 6; i++) g.box(.4, .04, .8, 1 + i * .4, 2.16, yb + .45, i % 2 ? "#ffffff" : st.sign, .35); g.box(1.8, .02, .7, 2, .03, yb + .55, "#5a4a40");
  mesh(gr, g.done(), matV); mesh(gr, out.done(), matOut);
  mesh(gr, floorQuads(new Geo(), (() => { const c = []; S.map.forEach((r, i) => { const y = i + YT(); let s = -1; for (let k = 0; k <= r.length; k++) { if (r[k] === "1") { if (s < 0) s = k; } else if (s >= 0) { c.push([s + LX0, wz(y), k - s, y + 1]); s = -1; } } }); return c; })(), .022, "#ffffff").done(), new THREE.MeshLambertMaterial({ map: texFloor(st), vertexColors: true }));
  const sg = new THREE.Mesh(new THREE.BoxGeometry(3.5, .78, .16), [0, 1, 2, 3, 4, 5].map(i => i > 3 ? null : new THREE.MeshLambertMaterial({ color: shade(st.sign, -.2) }))); const nm = new THREE.MeshLambertMaterial({ map: tex(700, 156, (c, w, h) => { c.fillStyle = st.sign; c.fillRect(0, 0, w, h); c.strokeStyle = lum(st.sign) > .6 ? "#23201c" : "#ffd92e"; c.lineWidth = 8; c.strokeRect(9, 9, w - 18, h - 18); c.fillStyle = lum(st.sign) > .6 ? "#23201c" : "#fff"; fitText(c, S.name, w / 2, h / 2 + 5, w - 60, 100); }) }); sg.material[4] = sg.material[5] = nm; sg.position.set(2, 2.72, yb); sg.castShadow = true; sg.userData.own = true; gr.add(sg);
  // cartelli «in vendita»
  G.signs = []; for (const l of LOTS()) if (canBuyLot(l)) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.05, .07), new THREE.MeshLambertMaterial({ map: tex(256, 128, (c, w, h) => { box(c, 0, 0, w, h, 0, "#fffdf6"); c.fillStyle = "#d7263d"; c.fillRect(0, 0, w, 56); c.fillStyle = "#fff"; fitText(c, "In vendita", w / 2, 31, w - 20, 40); c.fillStyle = "#23201c"; fitText(c, eur(l.cost), w / 2, 94, w - 20, 48); }) })); m.userData.own = true; const P = signPos(l); m.position.set(P[0], 1.35, P[1]); gr.add(m); G.signs.push(m); g; const pole = mesh(gr, new Geo().cyl(.05, .05, 1.2, P[0], .6, P[1], "#8a6236", 6).done(), matV, { cast: 1 }); pole.userData.lot = l.id; }
  // edifici accanto: si vedono interi solo quando non coprono il negozio
  for (const [l, z0] of bld) {
    const hi = new Geo(), lo = new Geo(), x0 = l.x + .7, w = l.w - 1.4, z1 = 16, d = z1 - z0, cx = x0 + w / 2, cz = (z0 + z1) / 2, c1 = l.x < 0 ? "#d8a27a" : "#a9b6c9";
    hi.box(w, 2.7, d, cx, 1.35, cz, c1).box(w + .3, .2, d + .3, cx, 2.8, cz, shade(c1, -.25)).box(w * .5, .5, d * .3, cx, 3.1, cz, shade(c1, -.1)); for (let i = 0; i < 2; i++) { const x = x0 + w * (.28 + i * .44); hi.box(w * .34, 1.7, .06, x, .95, z1 + .02, "#8f979e"); for (let k = 0; k < 7; k++) hi.box(w * .34, .03, .08, x, .25 + k * .24, z1 + .03, "#767e85"); } hi.box(w * .86, .5, .1, cx, 2.25, z1 + .04, "#6a5a4a"); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) hi.box(.06, .9, 1.1, cx + s * w / 2, 1.5, z0 + d * (.2 + k * .3), "#5f6f7c");
    for (const [a, bb, c, dd] of [[w, .2, cx, z0], [w, .2, cx, z1], [.2, d, x0, cz], [.2, d, x0 + w, cz]]) lo.box(a, .3, bb, c, .15, dd, shade(c1, -.1)); lo.box(w, .02, d, cx, .02, cz, "#b8b2a4"); for (let i = 0; i < 5; i++) lo.box(.5, .4, .5, x0 + 1 + srnd() * (w - 2), .2, z0 + 1 + srnd() * (d - 2), "#a87a45");
    const H = new THREE.Group(), L_ = new THREE.Group(); mesh(H, hi.done(), matOut, { cast: 1 }); mesh(L_, lo.done(), matOut, { cast: 1 }); gr.add(H, L_); sideSets.push({ nx: l.x < 0 ? -1 : 1, nz: 0, hi: H, lo: L_ });
  }
  // case, alberi e siepi intorno, divisi per lato
  const cols = ["#f2c6a0", "#f6e0a8", "#c9dcc0", "#e9b3a2", "#c6d3e6", "#efe3cf", "#dcc3de"], sides = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  const house = (g, x, z, w, d, h, c, f) => { const [fx, fz] = f, rf = ["#a8553f", "#7d5a4a", "#8a4a3a"][Math.floor(srnd() * 3)]; g.box(w, h, d, x, h / 2, z, c).cyl(.001, .74, 1.3, x, h + .65, z, rf, 4, 0, .785); const last = g.p.length / 3; for (let i = last - 5 * 5; i < last; i++) if (i >= 0) { } for (let r = 0; r < Math.floor(h / 1.7); r++) for (let k = -1; k < 2; k++) { const y = 1 + r * 1.7, u = k * w * .3; if (!r && !k) { g.box(fx ? .06 : .8, 1.5, fx ? .8 : .06, x + fx * w / 2, .75, z + fz * d / 2, "#7a4a34"); continue; } const X = fx ? x + fx * w / 2 : x + u, Z = fx ? z + k * d * .3 : z + fz * d / 2; g.box(fx ? .06 : .8, .95, fx ? .8 : .06, X, y, Z, "#fff8ea").box(fx ? .1 : .6, .75, fx ? .6 : .1, X, y, Z, "#6f93ab"); } };
  const tree = (g, x, z, k) => { g.cyl(.09 * k, .14 * k, .9 * k, x, .45 * k, z, "#7a5534", 7).ball(.62 * k, x, 1.35 * k, z, "#5f9f48", 1, 1, 1, 9).ball(.45 * k, x + .32 * k, 1.1 * k, z + .2 * k, "#6fb155", 1, 1, 1, 8).ball(.42 * k, x - .3 * k, 1.2 * k, z - .15 * k, "#52913e", 1, 1, 1, 8).ball(.32 * k, x + .05 * k, 1.8 * k, z, "#7cbf60", 1, 1, 1, 8); };
  for (const [nx, nz] of sides) {
    const s = new Geo(); seed = 311 + nx * 17 + nz * 5;
    if (nz) { const z = nz < 0 ? -8.5 : sy + 13.5; for (let x = -34; x < 54; x += 5.4) house(s, x + srnd(), z + srnd(), 4 + srnd() * .8, 4.4, 3.4 + Math.floor(srnd() * 3) * 1.7, cols[Math.floor(srnd() * 7)], [0, -nz]); for (let x = -32; x < 54; x += 4.1) tree(s, x + srnd() * 1.6, nz < 0 ? -2.6 - srnd() * 1.6 : sy + 10.6 + srnd() * .5, .95 + srnd() * .5); }
    else { const x = nx < 0 ? LX0 - 7 : LX1 + 7; for (let z = -4; z < sy - 4; z += 5.6) house(s, x + srnd(), z + srnd(), 4.4, 4.2, 3.4 + Math.floor(srnd() * 2) * 1.7, cols[Math.floor(srnd() * 7)], [-nx, 0]); for (let z = -3; z < sy - 1; z += 3.7) if (Math.abs(z - 2.6) > 2.4) tree(s, x - nx * 4.6 + srnd(), z + srnd(), .9 + srnd() * .5); }
    const H = new THREE.Group(); mesh(H, s.done(), matOut, { cast: 1 }); gr.add(H); sideSets.push({ nx, nz, hi: H, far: 1 });
  }
  const pt = new Geo(); for (const x of [-14.6, -9.6, -5.2, 20.6, 26, 31.6]) { let free = true; for (let y = sy - 4; y < sy; y++) if (inStore(Math.round(x), y)) free = false; if (free) tree(pt, x, sy - 1.1, .75); } for (const x of [-.2, 4.2]) if (yb < sy - 2) { pt.rbox(.7, .34, .7, x, .17, yb + .9, "#d9693a", .05); pt.ball(.4, x, .62, yb + .9, "#57ab48", 1, .9, 1, 8); for (let i = 0; i < 5; i++) pt.ball(.08, x + Math.cos(i * 1.26) * .27, .84, yb + .9 + Math.sin(i * 1.26) * .27, ["#ff6f8a", "#ffd23a", "#ffffff"][i % 3], 1, 1, 1, 6); }
  mesh(gr, pt.done(), matOut, { cast: 1 });
  sun.target.position.set((b.x0 + b.x1) / 2 + .5, 0, yb / 2); sun.position.set(sun.target.position.x - 14, 30, sun.target.position.z + 9); const e = Math.max(b.x1 - b.x0, yb) / 2 + 12, c = sun.shadow.camera; c.left = -e; c.right = e; c.top = e; c.bottom = -e; c.near = 1; c.far = 80; c.updateProjectionMatrix();
}
const signPos = l => l.part === "b" ? [l.x + l.w / 2, 17.1] : [l.x + (l.band.k === "c" ? 8.8 : l.w / 2), SY() - 2.4];

// ---------- arredi e merce ----------
const mainDept = o => { if (o.t === "iso") return "promo"; const n = {}; let b = null; for (const k of o.slots) if (k.p) { const d = PR[k.p].d; n[d] = (n[d] || 0) + 1; if (!b || n[d] > n[b]) b = d; } return b; };
const objM = (o, out) => { const c = center(o); return M4(c[0], 0, c[1], 0, rot(o) * Math.PI / 2, 0, 1, 1, 1, out); };
function instSet(gr, geo, mat, ms, o = {}) { if (!ms.length) return; const m = new THREE.InstancedMesh(geo, mat, ms.length); ms.forEach((k, i) => m.setMatrixAt(i, k)); m.frustumCulled = false; m.castShadow = !!o.cast; m.receiveShadow = o.r !== 0; m.userData.keep = 1; if (o.order) m.renderOrder = o.order; gr.add(m); }
function buildObjs() {
  const gr = wipe("objs"), by = {}, sg = {}, z = new Geo(), mv = view.ghost && view.ghost.mv, off = {}; prodK = {}; for (const k in prodM) { scene.remove(prodM[k]); prodM[k].dispose(); } prodM = {};
  for (const o of S.obj) {
    if (o.id === mv) continue; const M = objM(o); (by[o.t] = by[o.t] || []).push(M); if (!o.slots) continue; const d = mainDept(o), hd = FG[o.t] ? FG[o.t].hd : furnGeo(o.t).hd;
    if (d) { const k = d + hd[3]; (sg[k] = sg[k] || { d, w: hd[3], l: [] }).l.push(M.clone().multiply(M4(hd[0], hd[1], hd[2], -.32))); if (d !== "promo") for (const [x, y] of frontCells(o)) z.quad([x, .028, y + 1], [x + 1, .028, y + 1], [x + 1, .028, y], [x, .028, y], DEPTS[d].c); }
    o.slots.forEach((k, j) => { const f = k.p && offerOf(k.p); if (!f) return; const u = (j + .5) * fw(o) / o.slots.length - fw(o) / 2, [y, zz, rx] = { amb: [1.05, .45, 0], fri: [1.08, .45, 0], ort: [.72, .47, -.2], pan: [.52, .5, -.1], sur: [.72, .5, 0], iso: [.5, .5, 0] }[o.t]; (off[f] = off[f] || []).push(M.clone().multiply(M4(u, y, zz, rx))); });
  }
  for (const t in by) { const f = furnGeo(t); instSet(gr, f.solid, matV, by[t], { cast: 1 }); if (f.glass) instSet(gr, f.glass, matGlass, by[t], { r: 0, order: 4 }); }
  for (const k in sg) { const { d, w, l } = sg[k]; instSet(gr, prim("sign" + w, () => new THREE.BoxGeometry(w, w * .168, .05)), prim("sm" + d, () => new THREE.MeshLambertMaterial({ map: deptTex(d) })), l, { cast: 1 }); }
  for (const f in off) instSet(gr, prim("offg", () => new THREE.BoxGeometry(.46, .27, .015)), prim("offm" + f, () => new THREE.MeshBasicMaterial({ map: tex(138, 81, (g, w, h) => { box(g, 0, 0, w, h, 0, "#ffd92e"); box(g, 5, 5, w - 10, h - 10, 8, "#d7263d"); g.fillStyle = "#fff"; fitText(g, "−" + f + "%", w / 2, h / 2 + 3, w - 20, 54); }) })), off[f], { r: 0 });
  if (z.p.length) mesh(gr, z.done(), prim("zonem", () => new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .2, depthWrite: false })), { order: 1 }).userData.own = false;
}
function updProducts() { // solo i prodotti la cui quantità esposta è cambiata
  const mv = view.ghost && view.ghost.mv, sl = {}; for (const o of S.obj) if (o.slots && o.id !== mv) o.slots.forEach((k, j) => { if (!k.p) return; const n = Math.ceil(bq(k.b) / PR[k.p].cap * SHN[o.t]); if (n > 0) (sl[k.p] = sl[k.p] || []).push([o, j, Math.min(n, SHN[o.t])]); });
  for (const p in prodM) if (!sl[p]) { prodM[p].count = 0; prodK[p] = ""; }
  for (const p in sl) {
    const key = sl[p].map(k => k[0].id + ":" + k[1] + ":" + k[2]).join(); if (prodK[p] === key) continue; prodK[p] = key; const need = sl[p].reduce((a, k) => a + SHN[k[0].t], 0); let m = prodM[p];
    if (!m || m.cap < need) { if (m) { scene.remove(m); m.dispose(); } m = prodM[p] = new THREE.InstancedMesh(prodGeo(p), matV, need); m.cap = need; m.frustumCulled = false; scene.add(m); }
    let i = 0; for (const [o, j, n] of sl[p]) { const L = slotLayout(o.t), M = objM(o, new THREE.Matrix4()), u = (j + .5) * fw(o) / o.slots.length - fw(o) / 2; for (let q = 0; q < n; q++) { const l = L[q]; m.setMatrixAt(i++, _w.multiplyMatrices(M, M4(u + l[0], l[1], l[2], l[3], l[4], 0, l[5], l[5], l[5], _l))); } }
    m.count = i; m.instanceMatrix.needsUpdate = true;
  }
}

// ---------- telecamera ----------
const camPitch = () => view.wall ? 1.2 : clamp(.64 + (cam.dist - 8) * .008, .6, 1);
function camApply() { const p = cam.pitch, c = Math.cos(p); CAMD.set(Math.sin(cam.yaw) * c, Math.sin(p), Math.cos(cam.yaw) * c); camera.position.set(cam.x + CAMD.x * cam.dist, CAMD.y * cam.dist, cam.z + CAMD.z * cam.dist); camera.lookAt(cam.x, 0, cam.z); camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert(); }
const _pr = new THREE.Vector3();
function P2(x, y, z) { _pr.set(x, y, z).project(camera); return [(_pr.x + 1) / 2 * VW, (1 - _pr.y) / 2 * VH, _pr.z < 1]; }
const _ro = new THREE.Vector3(), _rd = new THREE.Vector3();
function ray(sx, sy) { _ro.copy(camera.position); _rd.set(sx / VW * 2 - 1, 1 - sy / VH * 2, .5).unproject(camera).sub(_ro).normalize(); }
function ground(sx, sy, y = 0) { ray(sx, sy); const t = (y - _ro.y) / Math.min(-.02, _rd.y); return [_ro.x + _rd.x * t, _ro.z + _rd.z * t]; }
function rayBox(x0, y0, z0, x1, y1, z1) { let a = 0, b = 1e9; for (const [o, d, l, h] of [[_ro.x, _rd.x, x0, x1], [_ro.y, _rd.y, y0, y1], [_ro.z, _rd.z, z0, z1]]) { if (Math.abs(d) < 1e-6) { if (o < l || o > h) return null; continue; } let t0 = (l - o) / d, t1 = (h - o) / d; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); b = Math.min(b, t1); if (a > b) return null; } return a; }
function fitCam(now, box) { // inquadra tutto il negozio, tenendo conto delle barre
  const b = box || storeBox(), z1 = box ? box.y1 : YB() + 1.6, pts = []; for (const x of [b.x0, b.x1 + 1]) for (const z of [box ? box.y0 : 0, z1]) for (const y of [0, 1.6]) pts.push([x, y, z]);
  const o = Object.assign({}, cam), top = view.title ? .02 : view.wall ? .12 : .13, bot = view.title ? .56 : view.wall ? .36 : .14; cam.yaw = cam.to && cam.to.yaw !== undefined ? cam.to.yaw : cam.yaw; let best = null;
  for (let d = 9; d < 110; d += .8) { cam.dist = d; cam.pitch = camPitch(); cam.x = (b.x0 + b.x1 + 1) / 2; cam.z = ((box ? box.y0 : 0) + z1) / 2; let good = true; for (let i = 0; i < 3; i++) { camApply(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of pts) { const [x, y, v] = P2(...p); if (!v) good = false; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (!good) break; const g0 = ground((x0 + x1) / 2, (y0 + y1) / 2), g1 = ground(VW / 2, VH * (top + 1 - bot) / 2); cam.x += g0[0] - g1[0]; cam.z += g0[1] - g1[1]; best = [x1 - x0, y1 - y0]; } if (good && best[0] < VW * .98 && best[1] < VH * (1 - top - bot)) break; }
  cam.fit = cam.dist; const t = { x: cam.x, z: cam.z, dist: cam.dist, yaw: cam.yaw }; if (now) { cam.to = null; camApply(); } else { Object.assign(cam, o); cam.to = t; }
}
function focusOn(x, z, up = .07) { const k = Math.min(cam.dist, Math.max(11, Math.min(18, cam.fit * .62))); cam.to = { x: x + Math.sin(cam.yaw) * k * up, z: z + Math.cos(cam.yaw) * k * up, dist: k }; }
function clampCam() { cam.dist = clamp(cam.dist, 6, Math.max(34, cam.fit * 1.5)); const b = storeBox(); cam.x = clamp(cam.x, Math.min(b.x0, view.wall ? LX0 : 99) - 5, Math.max(b.x1, view.wall ? LX1 : 0) + 6); cam.z = clamp(cam.z, -4, SY() + 4); }
function spin(d) { const y = (cam.to && cam.to.yaw !== undefined ? cam.to.yaw : cam.yaw) + d; cam.to = Object.assign(cam.to || {}, { yaw: y }); }
function camStep(dt) {
  if (cam.to) { const t = cam.to, k = Math.min(1, dt * 7); let far = 0; for (const f in t) { const d = t[f] - cam[f]; cam[f] += d * k; far = Math.max(far, Math.abs(d)); } if (far < .01) cam.to = null; }
  if (view.title) cam.yaw += dt * .06; cam.pitch += (camPitch() - cam.pitch) * Math.min(1, dt * 6); camApply();
}

// ---------- fotogramma ----------
let chk = 0, wmode = "", lastNow = 0, slowT = 0, slowN = 0;
const wkey = () => { const s = S.style; return [S.ww, S.street, S.name, S.lots.join(), s.wall, s.wall2, s.pat, s.floor, s.floor2, s.fpat, s.sign].join("|"); };
const okey = () => (view.ghost && view.ghost.mv || "") + ";" + S.obj.map(o => `${o.id},${o.t},${o.x},${o.y},${rot(o)}` + (o.slots ? "," + mainDept(o) + "," + o.slots.map(k => k.p ? offerOf(k.p) : 0).join("/") : "")).join(";");
function sync() {
  const kw = wkey(), ko = okey(); let sh = false; if (kw !== kWorld || S.map !== mapRef) { kWorld = kw; mapRef = S.map; buildWorld(); buildWalls(); wmode = ""; sh = true; } if (ko !== kObj) { kObj = ko; buildObjs(); sh = true; } updProducts();
  if (sh) gl3.shadowMap.needsUpdate = true;
}
function cutaway() { // i muri tra te e l'interno si abbassano, come in The Sims
  const front = s => s.nx * CAMD.x + s.nz * CAMD.z > .1, m = view.walls; let k = "";
  for (const s of wallSets) { const h = s.mid ? (m === "up" ? 2 : m === "down" ? 0 : 1) : m === "up" ? 2 : m === "down" || front(s) ? 0 : 2; s.hi.visible = h === 2; s.lo.visible = h === 0; if (s.md) s.md.visible = h === 1; k += h; }
  for (const s of sideSets) { const f = front(s); s.hi.visible = !f && !(view.wall && !s.far); if (s.lo) s.lo.visible = !s.hi.visible; k += f ? 1 : 0; }
  if (k !== wmode) { wmode = k; gl3.shadowMap.needsUpdate = true; }
}
function drawWorld(now) {
  const dt = Math.min(.1, (now - lastNow) / 1000 || 0); lastNow = now; if ((chk -= dt) <= 0) { chk = .12; sync(); } camStep(dt); cutaway(); quality(dt);
  for (const k in PT) PT[k].count = 0;
  for (const s of G.signs || []) s.rotation.y = cam.yaw;
  og.setTransform(DPR, 0, 0, DPR, 0, 0); og.clearRect(0, 0, VW, VH); const bub = [];
  if (view.wall) drawWallEdit(); if (view.ghost) drawGhost();
  for (const d of S.dirt) { const c = ["#60462a", "#78aac8", "#963c32"][d.k], x = d.x + .5, z = d.y + .6; flat("dirt", x, z, .24, .2, c, .03); flat("dirt", x + .2, z + .1, .1, .08, c, .031); flat("dirt", x - .2, z - .08, .08, .07, c, .031); }
  // merce arrivata
  const dk = Object.keys(S.dock).filter(p => dockQty(p) > 0); let dn = 0; for (const p of dk) dn += dockQty(p); if (dn) { const n = Math.min(26, Math.ceil(dn / 24)); for (let i = 0; i < (n > 12 ? 2 : 1); i++) put("pallet", M4(.95 + i * 1.1, .02, 2.45, 0, 0, 0, 1, 1, 1, _w)); for (let i = 0; i < n; i++) { const pl = n > 12 ? i % 2 : 0, q = n > 12 ? i >> 1 : i; put("box", M4(.95 + pl * 1.1 + (q % 2 - .5) * .45, .16 + (q >> 2) * .365, 2.45 + ((q >> 1) % 2 - .5) * .42, 0, (i % 3 - 1) * .06, 0, 1, 1, 1, _w)); } }
  // scatole nelle scaffalature
  const fr = clamp(poolUsed(false) / Math.max(1, poolCap(false)), 0, 1); for (const o of S.obj) if (o.t === "rac" && !(view.ghost && view.ghost.mv === o.id)) { const n = Math.ceil(fr * 24), M = objM(o, _b); for (let i = 0; i < n; i++) put("box", sub(M, -.72 + (i % 4) * .48, .185 + (i >> 3) * .66, (i >> 2) % 2 ? .19 : -.19, 0, 0, 0, .95, 1.05, .9), ["#ffffff", "#f0e4d2", "#fff2dc", "#e6dac8"][(i * 7 + o.id) % 4]); }
  // casse
  for (const o of S.obj) if (isTill(o)) { const q = tq(o.id), M = objM(o, new THREE.Matrix4()), on = tillStaffed(o), c = q.q[0]; put("lamp", o.t === "cas" ? sub(M, -.32, 1.86, -.88) : sub(M, -.14, 1.5, -.5), on ? q.fl > 0 ? "#b6ffb0" : "#3fd45a" : "#e5483a"); if (o.t === "cas" && c && c.ready) { const it = c.cart.flatMap(k => Array(Math.min(3, bq(k[1]))).fill(k[0])).slice(0, 8), mv = on ? q.t * .22 : 0; it.forEach((p, i) => { const z = .82 - i * .16 + 0 - mv; const zz = .85 - ((i * .16 + (1 - Math.min(1, mv)) * .5)) % 1.15; dynProd(p, sub(M, .06 + (i % 2 ? .1 : -.1), .775, zz, 0, i, 0, .8)); }); } }
  // porte scorrevoli
  { let near = 9; const yb = YB(); for (const c of R.cust) near = Math.min(near, Math.hypot(c.x - 1.5, c.y - yb + .2)); const t = near < 1.7 ? 1 : 0; G.dr = (G.dr || 0) + (t - (G.dr || 0)) * Math.min(1, dt * 8); for (const k of [-1, 1]) { const x = 2 + k * (.5 + G.dr * .86); put("door", M4(x, 0, yb + k * .03, 0, 0, 0, 1, 1, 1, _w)); put("doorf", _w); } }
  // squadra
  const sel = R.sel && R.sel.k === "staff" ? R.sel.a : null;
  for (const a of S.staff) {
    const t = a.task, wk = t && !a.mv && (t.w || (t.k === "cash" && t.on && tq(t.o).t > 0)), x = a.x + .5, z = a.y + .5, yaw = turn(a, a.dir, dt);
    person3(x, z, yaw, staffLook(a), { mv: a.mv, ph: a.ph, carry: a.carry && a.carry.p, work: wk && t.k !== "goto" && t.k !== "clean", wt: R.t, id: a.id, hop: a.say && a.say.k === "ok" });
    if (t && t.k === "clean" && t.w) put("mop", M4(x + Math.sin(yaw) * .3 + Math.sin(R.t * 8) * .12, 0, z + Math.cos(yaw) * .3, 0, yaw, Math.sin(R.t * 8) * .2, 1, 1, 1, _w)); if (t && t.k === "rest" && t.on) put("cup", M4(x + .1, .72, z + .3, 0, 0, 0, 1, 1, 1, _w));
    if (a === sel) { flat("ring", x, z, .52, .52, "#ffd400", .035); put("gem", M4(x, 1.95 + Math.sin(R.t * 3) * .05, z, 0, R.t * 2, 0, 1, 1, 1, _w), "#ffd400"); if (a.path) { let px = a.x, pz = a.y, l = (R.t * 1.5) % .5; for (const [qx, qz] of a.path) { const L = Math.hypot(qx - px, qz - pz); for (; l < L; l += .5) flat("dot", px + (qx - px) * l / L + .5, pz + (qz - pz) * l / L + .5, .07, .07, "#ffe100", .034); l -= L; px = qx; pz = qz; } } }
    if (a.boss) bub.push([x, 1.72, z, "star"]); if (a.say) bub.push([x, a.boss ? 1.85 : 1.62, z, a.say]); if (a.en < 20 && !(t && t.k === "rest") && Math.floor(R.t * 1.5) % 2) bub.push([x + .3, 1.5, z, "zz"]);
  }
  for (const c of R.cust) {
    const x = c.x + c.ox + .5, z = c.y + c.oy + .5, wk = c.st === "shop" && c.t > 0; if (c.st === "flee") { const p = .6 + Math.sin(now / 90) * .12; flat("ring", x, z, p, p, "#e5263d", .034); }
    const trolley = c.cartk && !(c.st === "in" || c.paid);
    person3(x, z, turn(c, c.dir, dt), c.look, { mv: c.mv, ph: c.ph + c.id, work: wk && !trolley, wt: R.t + c.id, basket: c.paid || c.thief || c.st === "in" || c.st === "out" ? undefined : c.cart.map(k => k[0]), bag: c.paid, trolley, id: c.id, hop: c.paid && c.say && c.say.k === "happy", mood: c.sat < 45 ? "sad" : "" });
    if (c.st === "flee") bub.push([x, 1.6, z, { k: "alert" }]); else if (c.say) bub.push([x, 1.6, z, c.say]);
    if (c.kid) { const k = c.kid; person3(k.x + .5, k.y + .5, turn(k, k.dir, dt), k.look, { mv: k.mv, ph: k.ph, id: k.x | 0, s: .68, hop: !k.mv && Math.floor(R.t / 2 + c.id) % 3 === 0 }); }
  }
  street(now, dt);
  // profumo di pane
  for (const o of S.obj) if (o.t === "pan" && o.slots.some(k => bq(k.b))) { const M = objM(o, new THREE.Matrix4()); for (let i = 0; i < 3; i++) { const k = (R.t * .3 + i * .33 + o.id * .2) % 1, s = .05 + Math.sin(k * 3.14) * .07; put("steam", sub(M, -.9 + i * .9 + Math.sin(R.t * 2 + i) * .05, 1.35 + k * .7, .05, 0, 0, 0, s)); } }
  if (view.selObj) { const o = S.obj.find(k => k.id === view.selObj); if (o) edges(o, "#ffd400", .045); }
  heat3(); flush(); light(); gl3.render(scene, camera); overlay(bub, now);
}
function edges(o, col, w) { const cs = solidCells(o), x0 = Math.min(...cs.map(c => c[0])), x1 = Math.max(...cs.map(c => c[0])) + 1, z0 = Math.min(...cs.map(c => c[1])), z1 = Math.max(...cs.map(c => c[1])) + 1, W = x1 - x0, D = z1 - z0; for (const z of [z0, z1]) put("bar3", M4((x0 + x1) / 2, .03, z, 0, 0, 0, W, w, w, _w), col); for (const x of [x0, x1]) put("bar3", M4(x, .03, (z0 + z1) / 2, 0, 0, 0, w, w, D, _w), col); }
let passer = null;
function street(now, dt) {
  const t = R.t, sy = SY(), CC = ["#e8a020", "#3a78c8", "#c83a4a", "#f4f1ea", "#3f9b6a", "#6a5ac0"]; [[6.5, 0, 1], [5.2, 9, -1], [7.4, 21, 1], [6, 30, -1]].forEach(([v, off, d], i) => { const D = 100, x = ((t * v + off * 4) % D) - 45; put("car", M4(d > 0 ? x : 10 - x, 0, sy + (d > 0 ? 6 : 3.4), 0, d * Math.PI / 2, 0, 1, 1, 1, _w), CC[i]); });
  parkSpots().forEach(([x], i) => { if (i !== 2) put("car", M4(x + .5, .01, 22, 0, i % 2 ? Math.PI : 0, 0, 1, 1, 1, _w), CC[(i * 2 + 1) % 6]); });
  if (!passer) { seed = 5; const p = a => a[Math.floor(srnd() * a.length)]; passer = Array.from({ length: 5 }, (_, i) => ({ v: .9 + srnd() * .6, o: srnd() * 60, d: i % 2 ? 1 : -1, look: { skin: p(SKINS), hair: p(HAIRS), hs: i % 6, shirt: p(CLOTH), pants: p(["#2f3f5c", "#4a4a52", "#6b5a48"]), dress: i === 1 ? 1 : 0, pack: i === 2 ? "#e0a030" : null, scarf: i === 3 ? "#d7263d" : null } })); }
  passer.forEach((p, i) => { const x = (t * p.v + p.o) % 60 - 24; person3(p.d > 0 ? x : 12 - x, sy + 1.55, p.d * Math.PI / 2, p.look, { mv: true, ph: t * p.v * .6, id: i }); });
  const tr = R.truck; if (tr) { const k = tr.t < 2 ? 1 - Math.pow(1 - tr.t / 2, 2) : tr.t > 3.6 ? 1 - Math.pow((tr.t - 3.6) / 2.4, 2) : 1, x = -32 + 28.4 * k, M = M4(x, 0, 2.55, 0, 0, 0, 1, 1, 1, _b); put("truck", M); put("cab", M, S.style.sign); }
}
function light() { // mattina calda, sera blu fuori e luci accese dentro
  const m = S.min, e = clamp((m - 1080) / 150, 0, 1), a = clamp((520 - m) / 100, 0, 1); sky.intensity = .74 + e * .06; sun.intensity = .42 - e * .24 - a * .05;
  sun.color.setRGB(1, .95 - a * .1, .86 - a * .25); sky.color.setRGB(1, 1 - e * .03, 1 - e * .1); matOut.color.setRGB(1 - e * .54, 1 - e * .5, 1 - e * .26); matCar.color.copy(matOut.color);
  scene.background.setRGB(.66 - e * .36, .83 - e * .42, .53 - e * .14); scene.fog.color.copy(scene.background); scene.fog.near = cam.dist + 34; scene.fog.far = cam.dist + 100;
}
function heat3() { if (!view.heat) return; let mx = 12; for (const k in R.heat) mx = Math.max(mx, R.heat[k]); for (const o of S.obj) if (o.slots) { const v = (R.heat[o.id] || 0) / mx, c = center(o); put("heat", M4(c[0], .02, c[1], 0, rot(o) * Math.PI / 2, 0, fw(o) * 1.01, o.t === "sur" ? 1 : o.t === "ort" ? 1.2 : o.t === "iso" ? 1.35 : 1.95, 1, _w), v > .66 ? "#e2261e" : v > .33 ? "#f59614" : v > .06 ? "#fad728" : "#466eb4"); } }
function overlay(bub, now) {
  const ppu = VH / (2 * Math.tan(camera.fov * Math.PI / 360) * cam.dist), k = clamp(ppu / 40, .72, 1.5), g = og;
  const at2 = (x, y, z, f) => { const [a, b, v] = P2(x, y, z); if (!v || a < -40 || b < -40 || a > VW + 40 || b > VH + 40) return; g.save(); g.translate(a, b); g.scale(k, k); f(); g.restore(); };
  if (view.heat) for (const o of S.obj) { if (!o.slots) continue; const c = center(o), n = Math.round(R.heat[o.id] || 0); at2(c[0], 1.5, c[1], () => { g.font = `17px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 3.5; g.strokeStyle = "rgba(0,0,0,.55)"; g.fillStyle = "#fff"; g.strokeText(n, 0, 0); g.fillText(n, 0, 0); g.font = `700 10px ${FONT2}`; g.lineWidth = 2.6; g.strokeText("pezzi ora", 0, 14); g.fillText("pezzi ora", 0, 14); }); }
  else { const hv = Object.values(R.heat), hot = Math.max(14, hv.reduce((a, b) => a + b, 0) / Math.max(1, hv.length) * 1.25); for (const o of S.obj) if (o.slots && R.heat[o.id] > hot) { const c = center(o), f = furnGeo(o.t).hd; at2(c[0], f[1] + .45, c[1], () => flame(g, 0, 0, Math.min(1.25, .75 + R.heat[o.id] / 60), now)); } }
  for (const [x, y, z, s] of bub) at2(x, y, z, () => { if (s === "star") star(g, 0, 0, 6, "#ffcf1a"); else if (s === "zz") { g.fillStyle = "#4a6fb0"; g.font = `12px ${FONT}`; g.fillText("z", 0, 0); g.fillText("Z", 6, -8); } else bubble(g, 0, 0, s.k, s.p); });
  for (const f of R.fx) {
    const t = f.t / f.l;
    if (f.k === "take") { const c = R.cust.find(q => q.id === f.c); if (!c) continue; const e = t * t * (3 - 2 * t), x = f.x + (c.x + .5 - f.x) * e, z = f.y + (c.y + .5 - f.y) * e; at2(x, f.h + Math.sin(t * 3.14) * .7 - e * .4, z, () => { g.globalAlpha = t > .85 ? (1 - t) / .15 : 1; ell(g, 0, 0, 13, 13, "rgba(255,255,255,.94)"); g.drawImage(psprite(f.p), -9, -9, 18, 18); if (f.q > 1) { box(g, 5, 3, 16, 12, 5, "#23201c"); g.fillStyle = "#fff"; g.font = `10px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("×" + f.q, 13, 9.5); } }); }
    else at2(f.x, f.h + t * .7, f.y, () => { g.globalAlpha = t > .7 ? (1 - t) / .3 : 1; g.font = `14px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 3.5; g.strokeStyle = "#fff"; g.lineJoin = "round"; g.strokeText(f.s, 0, 0); g.fillStyle = f.c; g.fillText(f.s, 0, 0); });
  }
  const w = view.wall; if (w) for (const l of LOTS()) if (!owned(l.id)) { const c = canBuyLot(l); at2(l.x + l.w / 2, .1, l.y + l.h / 2, () => { g.scale(1 / k, 1 / k); g.font = `15px ${FONT}`; const s = c ? eur(l.cost) : "Più avanti", q = Math.max(56, g.measureText(s).width + 18); if (ppu * l.w < q + 6) return; box(g, -q / 2, -14, q, 28, 8, c ? "#d7263d" : "rgba(60,54,46,.7)"); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, 0, 1); }); }
}

// ---------- modalità costruzione ----------
let ghostK = "", ghostG = null; const ghostM = matT(.8);
function drawGhost() {
  const o = view.ghost, ok = !o.err, m = FURN[o.t].zone === "m", c = ok ? "#1d9a4a" : "#d7263d"; if (m) { for (let y = 0; y < WH; y++) for (let x = 0; x < S.ww; x++) flat("cell", x + .5, y + .5, .94, .94, "#ffffff", .029); } else eachCell((x, y) => flat("cell", x + .5, y + .5, .94, .94, "#ffffff", .029));
  for (const [x, y] of frontCells(o)) flat("cell", x + .5, y + .5, .96, .96, c, .04); for (const [x, y] of solidCells(o)) { flat("cell", x + .5, y + .5, 1, 1, c, .045); flat("cell", x + .5, y + .5, 1, 1, c, .047); } edges(o, c, .06);
  if (ghostK !== o.t) { ghostK = o.t; if (ghostG) scene.remove(ghostG); ghostG = new THREE.Mesh(furnGeo(o.t).solid, ghostM); ghostG.matrixAutoUpdate = false; ghostG.renderOrder = 5; scene.add(ghostG); } ghostM.depthWrite = true; ghostM.color.set(ok ? "#ffffff" : "#ff9c98"); objM(o, ghostG.matrix); ghostG.matrix.multiply(M4(0, .06, 0, 0, 0, 0, 1, 1, 1, _l)); ghostG.matrixWorldNeedsUpdate = true; ghostG.visible = true;
}
function drawWallEdit() {
  const w = view.wall; for (const l of LOTS()) { const o = owned(l.id); if (!o) flat("lotq", l.x + l.w / 2, l.y + l.h / 2, l.w - .2, l.h - .2, canBuyLot(l) ? "#d98a4a" : "#8a8478", .05); else for (let y = l.y; y < l.y + l.h; y++) for (let x = l.x; x < l.x + l.w; x++) if (!inStore(x, y) && !(y < WH + 1 && x < S.ww)) flat("cell", x + .5, y + .5, .92, .92, "#ffffff", .03); }
  if (!w.a) return; const x0 = Math.min(w.a[0], w.b[0]), x1 = Math.max(w.a[0], w.b[0]) + 1, z0 = Math.min(w.a[1], w.b[1]), z1 = Math.max(w.a[1], w.b[1]) + 1, ok = !w.plan.err, c = ok ? w.mode === "del" ? "#f0852a" : "#1d9a4a" : "#d7263d", W = x1 - x0, D = z1 - z0, h = w.mode === "del" ? .3 : 1.1;
  for (let i = 0; i < 2; i++) flat("lotq", (x0 + x1) / 2, (z0 + z1) / 2, W, D, c, .06 + i * .004); for (const z of [z0, z1]) put("wallg", M4((x0 + x1) / 2, .03, z, 0, 0, 0, W, h, .14, _w), c); for (const x of [x0, x1]) put("wallg", M4(x, .03, (z0 + z1) / 2, 0, 0, 0, .14, h, D, _w), c); for (const x of [x0, x1]) for (const z of [z0, z1]) put("lamp", M4(x, h, z, 0, 0, 0, 3.2, 3.2, 3.2, _w), "#ffd92e");
}

// ---------- qualità e misure ----------
let pix = 0; function quality(dt) { if (!dt || dt >= .1 || document.hidden) return; slowT += dt; if (++slowN < 90) return; const f = slowT / slowN; slowT = slowN = 0; const lo = Math.min(1, window.devicePixelRatio || 1); if (f > .03 && pix > lo) { pix = Math.max(lo, pix - .3); gl3.setPixelRatio(pix); gl3.setSize(VW, VH, false); } }
function resize() { VW = innerWidth; VH = innerHeight; DPR = Math.min(2.5, window.devicePixelRatio || 1); if (!pix) pix = Math.min(2, window.devicePixelRatio || 1); gl3.setPixelRatio(pix); gl3.setSize(VW, VH, false); ov.width = Math.round(VW * DPR); ov.height = Math.round(VH * DPR); camera.aspect = VW / VH; camera.fov = VW > VH ? 30 : 42; camera.updateProjectionMatrix(); if (S && R) { fitCam(!running); clampCam(); } }

// Miniature degli arredi per il menu, fatte con lo stesso motore.
const THUMB = {};
function thumb(t) {
  if (THUMB[t]) return THUMB[t]; const n = 168, sc = new THREE.Scene(), rt = new THREE.WebGLRenderTarget(n, n, { samples: 4 }), f = furnGeo(t), cm = new THREE.PerspectiveCamera(24, 1, .1, 50), w = isTill({ t }) ? 2 : FURN[t].w; sc.background = new THREE.Color("#f3ecda"); sc.add(new THREE.HemisphereLight("#ffffff", "#d9cdbb", .78)); const l = new THREE.DirectionalLight("#fff3dc", .4); l.position.set(-3, 6, 5); sc.add(l); const k = new THREE.Mesh(f.solid, matV); sc.add(k);
  if (FURN[t].slots) { const ps = PLIST.filter(p => FURN[t].kinds.includes(p.kind)); for (let j = 0; j < FURN[t].slots; j++) for (const q of slotLayout(t)) { const m = new THREE.Mesh(prodGeo(ps[j * 2 % ps.length].id), matV); m.matrixAutoUpdate = false; M4((j + .5) * FURN[t].w / FURN[t].slots - FURN[t].w / 2 + q[0], q[1], q[2], q[3], q[4], 0, q[5], q[5], q[5], m.matrix); sc.add(m); } }
  const d = (w > 2 ? 7.4 : w === 2 ? 6.4 : 4.4), h = t === "sur" || t === "pia" || t === "ort" || t === "cas" ? .5 : .9; cm.position.set(d * .42, h + d * .42, d * .8); cm.lookAt(0, h, 0); gl3.setRenderTarget(rt); gl3.render(sc, cm); const px = new Uint8Array(n * n * 4); gl3.readRenderTargetPixels(rt, 0, 0, n, n, px); gl3.setRenderTarget(null); rt.dispose();
  const c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"), im = g.createImageData(n, n); for (let y = 0; y < n; y++) im.data.set(px.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), y * n * 4); g.putImageData(im, 0, 0); return THUMB[t] = c.toDataURL();
}
// I caratteri arrivano dopo l'avvio: le scritte vanno ridisegnate.
function redrawSigns() { for (const d in signTex) { signTex[d].dispose(); delete signTex[d]; } for (const k in PRIM) if (/^(sm|offm)/.test(k)) { if (PRIM[k].map) PRIM[k].map.dispose(); PRIM[k].dispose(); delete PRIM[k]; } posters = null; kWorld = kObj = ""; chk = 0; }
// In modalità mura: inquadra il negozio e i terreni che possiedi, con un po' di margine per vedere quelli in vendita.
function fitLand() { const b = storeBox(), l = LOTS().filter(k => owned(k.id)); fitCam(false, { x0: Math.min(b.x0, ...l.map(k => k.x)) - 3, x1: Math.max(b.x1, ...l.map(k => k.x + k.w - 1)) + 3, y0: 0, y1: Math.max(b.y1 + 5, ...l.map(k => k.y + k.h)) }); }
