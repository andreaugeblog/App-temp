// Modelli 3D: tutto è costruito qui con forme semplici, senza file esterni. Unità: 1 = una casella, y verso l'alto.
"use strict";

const COLC = {};
const hex3 = h => COLC[h] || (COLC[h] = [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _n3 = new THREE.Matrix3();
function M4(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, out = new THREE.Matrix4()) { return out.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); }

// Raccoglie pezzi colorati in un'unica geometria.
const PRIM = {};
const prim = (k, f) => PRIM[k] || (PRIM[k] = f());
class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  add(g, m, col) {
    const b = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, k = hex3(col); _n3.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z); this.c.push(k[0], k[1], k[2]); this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(b + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(b + i);
    return this;
  }
  box(w, h, d, x, y, z, col, rx, ry, rz) { return this.add(prim("box", () => new THREE.BoxGeometry(1, 1, 1)), M4(x, y, z, rx, ry, rz, w, h, d, _m), col); }
  cyl(rt, rb, h, x, y, z, col, seg = 9, rx, ry, rz) { return this.add(prim(`cy${(rt / Math.max(rt, rb)).toFixed(2)},${(rb / Math.max(rt, rb)).toFixed(2)},${seg}`, () => new THREE.CylinderGeometry(rt / Math.max(rt, rb), rb / Math.max(rt, rb), 1, seg)), M4(x, y, z, rx, ry, rz, Math.max(rt, rb), h, Math.max(rt, rb), _m), col); }
  ball(r, x, y, z, col, sx = 1, sy = 1, sz = 1, seg = 9, rx, ry, rz) { return this.add(prim("sp" + seg, () => new THREE.SphereGeometry(1, seg, Math.max(5, Math.round(seg * .66)))), M4(x, y, z, rx, ry, rz, r * sx, r * sy, r * sz, _m), col); }
  dome(r, x, y, z, col, k = .5, rx = 0, sy = 1, seg = 14) { return this.add(prim(`do${k},${seg}`, () => new THREE.SphereGeometry(1, seg, 7, 0, 6.2832, 0, 3.1416 * k)), M4(x, y, z, rx, 0, 0, r, r * sy, r, _m), col); }
  ring(r, t, x, y, z, col, rx, ry, rz, arc = 6.2832, seg = 12) { return this.add(prim(`to${(t / r).toFixed(2)},${arc.toFixed(2)},${seg}`, () => new THREE.TorusGeometry(1, t / r, 5, seg, arc)), M4(x, y, z, rx, ry, rz, r, r, r, _m), col); }
  rbox(w, h, d, x, y, z, col, r = .05, rx, ry, rz) { // scatola con gli spigoli smussati
    r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001);
    const g = prim(`rb${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${r.toFixed(3)}`, () => {
      const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2];
      for (let i = 0; i < P.count; i++) {
        const v = [P.getX(i), P.getY(i), P.getZ(i)].map((k, j) => Math.abs(k) > .4 ? Math.sign(k) * H[j] : Math.sign(k) * (H[j] - r)), c = v.map((k, j) => Math.max(-H[j] + r, Math.min(H[j] - r, k))), dv = v.map((k, j) => k - c[j]), l = Math.hypot(...dv) || 1;
        P.setXYZ(i, c[0] + dv[0] / l * r, c[1] + dv[1] / l * r, c[2] + dv[2] / l * r); N.setXYZ(i, dv[0] / l, dv[1] / l, dv[2] / l);
      } return g;
    }); return this.add(g, M4(x, y, z, rx, ry, rz, 1, 1, 1, _m), col);
  }
  quad(a, b, c, d, col, uv) { // a b c d in senso antiorario visti da davanti
    const k = this.p.length / 3, e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n) || 1, K = hex3(col);
    [a, b, c, d].forEach((q, i) => { this.p.push(...q); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(...K); this.u.push(...(uv ? uv[i] : [0, 0])); }); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); return this;
  }
  done() {
    const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n)); f("position", this.p, 3); f("normal", this.n, 3); f("color", this.c, 3); f("uv", this.u, 2);
    g.setIndex(this.p.length / 3 > 65000 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : this.i); return g;
  }
}

// ---------- prodotti: larghi circa 0,2, base in y = 0 ----------
const carton3 = (g, w, h, d, a, b) => g.box(w, h, d, 0, h / 2, 0, a).box(w * .72, h * .26, .006, -.01, h * .74, d / 2 + .003, b).ball(w * .26, 0, h * .32, d / 2, b, 1, 1, .16, 8);
const sack3 = (g, w, h, d, a, b) => g.rbox(w, h * .9, d, 0, h * .45, 0, a, .035).box(w * .92, h * .12, d * .35, 0, h * .94, 0, shade(a, -.18)).rbox(w * .72, h * .4, .02, 0, h * .44, d / 2, b, .008);
const bottle3 = (g, a, b, r = .062, h = .23) => g.cyl(r, r, h, 0, h / 2, 0, a, 8).cyl(.024, r, .075, 0, h + .037, 0, a, 8).cyl(.028, .028, .035, 0, h + .09, 0, b, 7).cyl(r + .003, r + .003, h * .42, 0, h * .5, 0, b, 8);
const can3 = (g, a, b, r, h) => g.cyl(r, r, h, 0, h / 2, 0, "#c3c9ce", 10).cyl(r + .003, r + .003, h * .76, 0, h / 2, 0, a, 10).ball(r * .55, 0, h / 2, r * .92, b, 1, 1, .3, 7);
const fruit3 = (g, a, leaf, r = .078, sy = .92) => g.ball(r, 0, r * sy, 0, a, 1, sy, 1, 9).cyl(.006, .008, .04, 0, r * sy * 2 + .005, 0, leaf, 4);
const tub3 = (g, a, b, r = .08, h = .13) => g.cyl(r, r * .82, h, 0, h / 2, 0, a, 10).cyl(r * .97, r * .88, h * .5, 0, h * .5, 0, b, 10).cyl(r * 1.08, r * 1.08, .02, 0, h, 0, b, 10);
const P3 = {
  apple: (g, a) => fruit3(g, a, "#6b4a2a").ball(.03, .03, .16, 0, "#4d9a38", 1, .3, .6, 6),
  tomato(g, a, b) { fruit3(g, a, b, .078, .82); for (let i = 0; i < 5; i++) g.ball(.03, Math.cos(i * 1.26) * .025, .13, Math.sin(i * 1.26) * .025, b, 1, .25, .5, 5, 0, -i * 1.26); },
  banana(g, a, b) { for (const k of [-1, 0, 1]) g.ring(.12, .028, k * .036, .125, .01, a, 0, 1.57, 0, 2.3, 6); g.box(.09, .035, .035, 0, .13, .125, b); },
  lettuce: (g, a, b) => g.ball(.1, 0, .085, 0, b, 1, .8, 1, 8).ball(.075, .02, .115, .03, a, 1, .8, 1, 7).ball(.05, -.04, .13, -.02, shade(a, .25), 1, .8, 1, 6),
  potato: (g, a, b) => g.ball(.072, 0, .055, 0, a, 1.25, .8, .9, 8).ball(.012, .03, .09, .045, b, 1, 1, 1, 4),
  carrot(g, a, b) { g.cyl(.036, .008, .24, 0, .04, 0, a, 8, 1.57); for (const k of [-.02, .02, 0]) g.cyl(.004, .012, .09, k, .06, -.15, b, 4, -1.2, 0, k * 14); },
  lemon: (g, a) => g.ball(.062, 0, .055, 0, a, 1.2, .9, .95, 9).ball(.02, .075, .055, 0, a, 1, 1, 1, 5),
  zucchini: (g, a, b) => g.cyl(.036, .036, .2, 0, .04, 0, a, 8, 1.57).ball(.036, 0, .04, .1, a, 1, 1, .6, 8).cyl(.018, .02, .04, 0, .04, -.115, b, 6, 1.57),
  berry: (g, a, b) => g.box(.2, .05, .2, 0, .025, 0, "#d8eef2").ball(.045, -.045, .075, .045, a, 1, 1.1, 1, 7).ball(.045, .05, .075, .04, a, 1, 1.1, 1, 7).ball(.045, 0, .08, -.05, shade(a, -.1), 1, 1.1, 1, 7).ball(.02, -.045, .125, .045, b, 1.4, .4, 1.4, 5).ball(.02, .05, .125, .04, b, 1.4, .4, 1.4, 5),
  loaf(g, a, b) { g.ball(.11, 0, .075, 0, a, 1.05, .75, .8, 10); for (const k of [-.05, 0, .05]) g.box(.012, .02, .1, k, .15, 0, shade(a, .45), 0, .5); g.cyl(.09, .1, .02, 0, .012, 0, b, 10); },
  baguette(g, a) { g.ball(.055, 0, .055, 0, a, .95, .85, 3, 8); for (const k of [-.09, -.03, .03, .09]) g.box(.05, .012, .012, 0, .1, k, shade(a, .5), 0, .6); },
  buns: (g, a, b) => g.ball(.062, -.055, .045, .03, a, 1, .8, 1, 8).ball(.062, .06, .045, .03, b, 1, .8, 1, 8).ball(.062, 0, .05, -.06, shade(a, .1), 1, .85, 1, 8).ball(.055, 0, .115, .01, shade(a, .15), 1, .8, 1, 8),
  croissant(g, a, b) { for (const [t, r] of [[-1.05, .03], [-.55, .046], [0, .058], [.55, .046], [1.05, .03]]) g.ball(r, Math.sin(t) * .1, r, .06 - Math.cos(t) * .09, Math.abs(t) === .55 ? shade(a, -.12) : a, 1, 1, 1, 7); g.box(.02, .01, .07, 0, .115, -.03, b); },
  focaccia(g, a, b) { g.rbox(.22, .05, .2, 0, .025, 0, a, .02); for (const [x, z] of [[-.06, -.05], [.05, -.04], [0, .05], [.07, .06], [-.07, .05]]) g.ball(.016, x, .05, z, b, 1.3, .5, 1, 5); },
  slice(g, a, b) { g.cyl(.115, .115, .028, 0, .016, 0, "#d79a52", 3).cyl(.1, .1, .02, 0, .035, 0, a, 3); for (const [x, z] of [[0, .05], [.035, -.02], [-.035, -.02]]) g.ball(.02, x, .046, z, b, 1, .4, 1, 6); },
  carton: (g, a, b) => g.box(.13, .22, .13, 0, .11, 0, a).box(.132, .09, .132, 0, .09, 0, b).cyl(.03, .092, .06, 0, .25, 0, shade(b, -.1), 4, 0, .785).box(.13, .03, .02, 0, .29, 0, b),
  minicarton: (g, a, b) => g.box(.13, .13, .09, 0, .065, 0, a).box(.132, .05, .092, 0, .06, 0, b),
  tub: (g, a, b) => tub3(g, a, b), icetub: (g, a, b) => g.rbox(.22, .12, .18, 0, .06, 0, b, .03).rbox(.235, .03, .195, 0, .13, 0, a, .012).ball(.035, 0, .06, .09, a, 1, 1, .2, 7),
  pouch: (g, a, b) => g.rbox(.17, .17, .07, 0, .085, 0, a, .03).box(.17, .03, .03, 0, .18, 0, b).ball(.045, 0, .09, .036, "#ffffff", 1, 1, .3, 8),
  wedge: (g, a, b) => g.cyl(.17, .17, .09, 0, .045, .03, a, 3, 0, 3.14).cyl(.172, .172, .02, 0, .01, .03, b, 3, 0, 3.14),
  brick: (g, a, b) => g.rbox(.13, .19, .1, 0, .095, 0, a, .012).box(.132, .07, .102, 0, .09, 0, b).box(.12, .02, .04, 0, .2, 0, shade(a, .22)),
  eggs(g, a, b) { g.rbox(.22, .06, .15, 0, .03, 0, b, .015); for (const x of [-.07, 0, .07]) for (const z of [-.035, .035]) g.ball(.032, x, .068, z, shade(a, .3), 1, 1.2, 1, 7); },
  tray: (g, a, b) => g.rbox(.21, .035, .16, 0, .018, 0, b, .012).ball(.05, -.03, .045, 0, a, 1.2, .5, 1, 8).ball(.045, .045, .043, .015, shade(a, -.08), 1.1, .5, 1, 8),
  steak: (g, a, b) => g.rbox(.21, .03, .16, 0, .015, 0, "#2b2f36", .012).ball(.075, 0, .038, 0, b, 1.15, .22, .85, 9).ball(.062, 0, .044, 0, a, 1.1, .24, .8, 9),
  ham: (g, a) => g.box(.19, .2, .035, 0, .1, 0, "#d9eaf3").cyl(.065, .065, .045, 0, .09, 0, a, 10, 1.57).box(.192, .045, .038, 0, .18, 0, "#d43a5a"),
  salami: (g, a) => g.cyl(.045, .045, .17, 0, .045, 0, shade(a, -.2), 9, 0, 0, 1.57).ball(.045, .085, .045, 0, a, .5, 1, 1, 8).ball(.045, -.085, .045, 0, a, .6, 1, 1, 8).cyl(.006, .006, .05, -.13, .045, 0, "#f4e6c8", 4, 0, 0, 1.57),
  wurst(g, a, b) { g.box(.18, .18, .03, 0, .09, 0, b); for (const y of [.045, .09, .135]) g.cyl(.018, .018, .14, 0, y, .02, a, 6, 0, 0, 1.57); },
  fish: (g, a, b) => g.rbox(.22, .03, .15, 0, .015, 0, "#e6eef2", .01).ball(.06, -.015, .05, 0, a, 1.3, .6, .8, 9).cyl(.05, .005, .06, .085, .05, 0, a, 4, 0, 0, -1.57).ball(.045, -.02, .06, .01, b, 1.2, .4, .5, 7),
  pizzabox: (g, a, b) => g.box(.22, .22, .035, 0, .11, 0, a).cyl(.075, .075, .04, 0, .095, 0, b, 12, 1.57).ball(.016, -.03, .11, .02, "#c8332a", 1, 1, .4, 5).ball(.016, .03, .08, .02, "#c8332a", 1, 1, .4, 5).ball(.016, .015, .125, .02, "#c8332a", 1, 1, .4, 5),
  frozbag: (g, a, b) => g.rbox(.18, .22, .075, 0, .11, 0, a, .032).box(.17, .025, .02, 0, .225, 0, shade(a, -.22)).ball(.06, 0, .11, .034, "#ffffff", 1, .9, .22, 9).ball(.022, -.02, .115, .046, lum(b) > .8 ? shade(a, -.15) : b, 1, 1, .4, 6).ball(.022, .025, .1, .046, lum(b) > .8 ? shade(a, -.15) : b, 1, 1, .4, 6),
  box: (g, a, b) => carton3(g, .165, .26, .075, a, b), smallbox: (g, a, b) => g.box(.17, .12, .1, 0, .06, 0, a).box(.12, .045, .104, 0, .06, 0, b).box(.172, .02, .102, 0, .112, 0, shade(a, .2)),
  popsicle(g, a, b) { for (const [x, c] of [[-.045, a], [.045, b]]) g.rbox(.065, .15, .035, x, .14, 0, c, .016).box(.018, .07, .01, x, .035, 0, "#d9b27a"); },
  pastabox: (g, a, b) => g.box(.12, .27, .06, 0, .135, 0, a).box(.085, .12, .064, 0, .11, 0, b).box(.09, .04, .063, 0, .22, 0, "#ffffff"),
  bottle: (g, a, b) => bottle3(g, a, b), beer: (g, a, b) => bottle3(g, a, b, .05, .17), wine: (g, a, b) => g.cyl(.052, .052, .2, 0, .1, 0, a, 9).cyl(.02, .052, .05, 0, .225, 0, a, 9).cyl(.02, .02, .08, 0, .28, 0, a, 7).cyl(.022, .022, .045, 0, .31, 0, "#8a1d2a", 7).cyl(.054, .054, .085, 0, .1, 0, b, 9),
  can: (g, a, b) => can3(g, a, b, .065, .12), slimcan: (g, a, b) => can3(g, a, b, .042, .19), bag: (g, a, b) => sack3(g, .16, .22, .1, a, b),
  jar: (g, a, b) => g.cyl(.06, .06, .14, 0, .07, 0, a, 10).cyl(.062, .062, .06, 0, .07, 0, b, 10).cyl(.058, .058, .035, 0, .157, 0, b === "#ffffff" ? "#e2e2e6" : "#d9b23a", 10),
  bar: (g, a, b) => g.box(.18, .1, .025, 0, .05, 0, b).box(.1, .102, .028, -.03, .05, 0, "#7a2b8a").box(.05, .085, .03, .055, .05, 0, a),
  chips: (g, a, b) => g.rbox(.17, .23, .08, 0, .115, 0, a, .036).box(.17, .02, .015, 0, .235, 0, shade(a, -.2)).ball(.055, 0, .12, .035, b, 1, .9, .25, 8).ball(.03, 0, .12, .046, "#fff2c2", 1.1, .6, .3, 6),
  jug: (g, a, b) => g.rbox(.17, .22, .1, 0, .11, 0, a, .03).box(.13, .08, .104, 0, .08, 0, b).cyl(.028, .028, .05, -.035, .24, 0, "#f0a02a", 7).ring(.04, .013, .05, .225, 0, a, 0, 0, 0, 3.14, 6),
  soap: (g, a, b) => g.rbox(.1, .19, .065, 0, .095, 0, a, .028).box(.07, .08, .068, 0, .09, 0, b).cyl(.02, .024, .045, 0, .21, 0, shade(a, -.35), 7),
  roll(g, a, b) { for (const x of [-.052, .052]) for (const y of [.055, .165]) g.cyl(.05, .05, .1, x, y, 0, a, 10).cyl(.018, .018, .104, x, y, 0, "#b89a72", 6); g.box(.212, .035, .106, 0, .11, 0, b); },
  sponge: (g, a, b) => g.rbox(.17, .05, .1, 0, .025, 0, a, .012).rbox(.17, .025, .1, 0, .062, 0, b, .01), spray: (g, a, b) => g.cyl(.03, .055, .16, 0, .08, 0, b === "#ffffff" ? "#eef3f6" : b, 8).cyl(.056, .058, .06, 0, .07, 0, a, 8).cyl(.018, .03, .04, 0, .18, 0, a, 7).box(.1, .035, .035, .02, .215, 0, a),
  tube: (g, a, b) => g.box(.2, .05, .05, 0, .025, 0, "#ffffff").box(.1, .052, .052, -.04, .025, 0, b).box(.02, .052, .052, .07, .025, 0, "#cfd5da"),
  pump: (g, a, b) => g.rbox(.1, .16, .07, 0, .08, 0, a, .028).box(.07, .07, .073, 0, .075, 0, b).cyl(.012, .012, .05, 0, .185, 0, "#8f979e", 6).box(.07, .018, .025, .015, .215, 0, "#8f979e"),
  bigpack: (g, a, b) => g.rbox(.22, .26, .13, 0, .13, 0, b, .03).ball(.062, 0, .13, .062, a, 1, 1, .2, 9).ball(.009, -.02, .145, .077, "#3a2a20", 1, 1, .4, 5).ball(.009, .02, .145, .077, "#3a2a20", 1, 1, .4, 5),
  petbag: (g, a, b) => sack3(g, .19, .29, .11, a, b).ball(.03, 0, .115, .062, a, 1, .8, .3, 6).ball(.012, -.032, .15, .064, a, 1, 1, .4, 5).ball(.012, 0, .16, .064, a, 1, 1, .4, 5).ball(.012, .032, .15, .064, a, 1, 1, .4, 5)
};
const PG = {};
function prodGeo(id) { if (!PG[id]) { const g = new Geo(); P3[PR[id].sh](g, PR[id].c1, PR[id].c2); PG[id] = g.done(); } return PG[id]; }

// Posizioni dei prodotti in un posto dello scaffale, dal primo pezzo che resta all'ultimo. Asse z verso chi compra.
const SHN = { amb: 18, fri: 18, ort: 16, pan: 9, sur: 9, iso: 12 }, SLOTL = {};
function slotLayout(t) {
  if (SLOTL[t]) return SLOTL[t]; const l = [];
  if (t === "amb" || t === "fri") { const by = t === "fri" ? [.2, .7, 1.2] : [.14, .67, 1.2]; for (const b of [1, 0, 2]) for (const z of [.02, .28]) for (const x of [-.235, 0, .235]) l.push([x, by[b], z, 0, 0, 1.08]); }
  else if (t === "ort") for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) l.push([(c - 1.5) * .165 + (r % 2 ? .03 : -.03), .79 - (r - 1.5) * .075, (r - 1.5) * .185, .35, (r * 7 + c * 3) % 5, 1.1]);
  else if (t === "pan") { for (const x of [-.22, 0, .22]) l.push([x, 1.13, -.17, .25, .2, 1.12]); for (const z of [.02, .27]) for (const x of [-.22, 0, .22]) l.push([x, .75 - z * .28, z, .28, .15, 1.12]); }
  else if (t === "sur") for (const z of [-.24, 0, .24]) for (const x of [-.22, 0, .22]) l.push([x, .6, z, -.85, 0, 1.15]);
  else for (const [y, z] of [[.86, -.16], [.6, .08], [.34, .32]]) for (let c = 0; c < 4; c++) l.push([(c - 1.5) * .225, y, z, 0, 0, 1.02]);
  return SLOTL[t] = l;
}

// ---------- arredi: centro in 0,0, davanti verso z positivo ----------
const FG = {};
function furnGeo(t) {
  if (FG[t]) return FG[t]; const g = new Geo(), gl = new Geo(); let hd = null; // hd: cartello del reparto
  if (t === "amb") {
    g.box(2.94, .12, .82, 0, .06, 0, "#5c656e").box(2.94, 1.72, .05, 0, .9, -.4, "#e6dfd0"); for (const x of [-1.46, 1.46]) g.box(.05, 1.75, .8, x, .88, -.02, "#cfc6b4"); for (const y of [.12, .65, 1.18]) g.box(2.9, .035, .76, 0, y, 0, "#f6f2e8").box(2.9, .06, .02, 0, y, .39, "#ffd92e"); g.box(2.94, .05, .44, 0, 1.75, -.2, "#f6f2e8"); hd = [0, 1.98, -.2, 2.5];
  } else if (t === "fri") {
    g.rbox(2.96, .2, .92, 0, .1, 0, "#3f4b56", .04).box(2.9, 1.8, .07, 0, 1, -.41, "#e9f6fc").rbox(2.96, .16, .72, 0, 1.86, -.1, "#f7fbfd", .05).box(2.8, .03, .1, 0, 1.77, .16, "#ffffff"); for (const x of [-1.45, 1.45]) g.rbox(.07, 1.9, .84, x, .95, -.03, "#f7fbfd", .03); for (const y of [.18, .68, 1.18]) g.box(2.84, .03, .76, 0, y, 0, "#c9e6f4").box(2.84, .06, .02, 0, y, .39, "#2f86c9"); hd = [0, 2.14, -.1, 2.5];
  } else if (t === "ort") {
    g.box(2.94, .5, .78, 0, .25, 0, "#a8703a").box(2.96, .1, .84, 0, .05, 0, "#6a4320"); for (let i = 0; i < 9; i++) g.box(.02, .4, .01, -1.32 + i * .33, .28, .395, "#7f5228"); for (let i = 0; i < 4; i++) { const x = -1.125 + i * .75; g.box(.72, .05, .86, x, .69, 0, "#59a848", .38).box(.72, .13, .04, x, .58, .42, "#c98f52").box(.72, .15, .04, x, .93, -.4, "#c98f52"); } for (let i = 0; i < 5; i++) g.box(.035, .17, .88, -1.5 + i * .75, .76, 0, "#c98f52", .38); for (const x of [-1.3, 1.3]) g.box(.05, 1.25, .05, x, 1, -.42, "#6a4320"); hd = [0, 1.62, -.42, 2.5];
  } else if (t === "pan") {
    g.rbox(2.94, .55, .84, 0, .28, 0, "#b9793a", .04).box(2.96, .06, .86, 0, .03, 0, "#7a4f1f"); for (let i = 0; i < 10; i++) g.box(.02, .42, .01, -1.35 + i * .3, .3, .425, "#8f5a26"); g.box(2.86, .04, .66, 0, .68, .12, "#e2b678", .28).box(2.86, .08, .03, 0, .62, .45, "#c98a45").box(2.86, .04, .4, 0, 1.1, -.18, "#e2b678", .25).box(2.9, 1.75, .06, 0, .88, -.4, "#8f5a26"); for (const x of [-1.44, 1.44]) g.box(.06, 1.7, .5, x, .86, -.18, "#a8682e"); for (let i = 0; i < 8; i++) g.box(.37, .05, .6, -1.295 + i * .37, 1.74, -.1, i % 2 ? "#fff6e2" : "#d7263d", .32); hd = [0, 2.06, -.3, 2.5];
  } else if (t === "sur") {
    g.rbox(2.96, .16, .92, 0, .08, 0, "#3a4650", .03).box(2.92, .66, .06, 0, .5, .42, "#f4f9fc").box(2.92, .66, .06, 0, .5, -.42, "#f4f9fc").box(.06, .66, .9, 1.44, .5, 0, "#f4f9fc").box(.06, .66, .9, -1.44, .5, 0, "#f4f9fc").box(2.86, .03, .82, 0, .5, 0, "#cfe6f2").box(2.93, .16, .01, 0, .5, .455, "#1f6db0").box(2.93, .16, .01, 0, .5, -.455, "#1f6db0"); for (const z of [-.42, .42]) g.rbox(2.98, .07, .1, 0, .85, z, "#aebcc6", .02); for (const x of [-1.44, -.75, 0, .75, 1.44]) g.box(.04, .05, .84, x, .86, 0, "#aebcc6"); gl.box(2.9, .02, .8, 0, .87, 0, "#d9f1ff"); for (const x of [-1.3, 1.3]) g.box(.04, .55, .04, x, 1.12, -.42, "#8a98a3"); hd = [0, 1.5, -.42, 2.5];
  } else if (t === "iso") {
    g.box(1.92, .2, .9, 0, .1, 0, "#d7263d").box(1.92, .04, .92, 0, .22, 0, "#ffd92e").box(1.88, .1, .3, 0, .28, .3, "#f7f0dd").box(1.88, .36, .28, 0, .41, .05, "#f0e6cc").box(1.88, .62, .3, 0, .54, -.2, "#f7f0dd").box(1.9, .5, .04, 0, 1.05, -.38, "#d7263d"); hd = [0, 1.45, -.38, 1.5];
  } else if (t === "cas") {
    g.rbox(.78, .74, 1.9, 0, .37, 0, "#efe9dd", .04).box(.8, .1, 1.92, 0, .06, 0, "#4a5058").box(.81, .14, 1.93, 0, .56, 0, "#d7263d").box(.5, .03, 1.15, .06, .755, .32, "#2f343a").box(.56, .02, .6, .04, .755, -.6, "#b9c0c6").rbox(.3, .06, .3, -.12, .78, -.32, "#33383e", .015).rbox(.3, .24, .05, -.2, 1.02, -.3, "#33383e", .02, 0, -1.1).box(.24, .18, .01, -.225, 1.02, -.285, "#8fd6ff", 0, -1.1).cyl(.02, .02, .2, -.18, .88, -.32, "#33383e", 6).box(.1, .1, .14, .28, .82, -.35, "#4a5058", 0, 0, -.4).cyl(.025, .025, 1.05, -.32, 1.27, -.88, "#8a929a", 7); for (const z of [-.2, .9]) g.cyl(.03, .03, .5, .06, .755, z, "#8a929a", 8, 0, 0, 1.57);
  } else if (t === "aut") {
    for (const z of [-.5, .5]) g.rbox(.62, .72, .84, 0, .36, z, "#e9eef2", .04).box(.64, .1, .86, 0, .06, z, "#3f4b56").rbox(.3, .62, .5, -.14, 1.02, z, "#3a4a5c", .05).box(.02, .34, .4, .02, 1.12, z, "#7fe0ff").box(.02, .06, .4, .02, .86, z, "#5cf0a0").box(.42, .02, .4, .12, .735, z, "#23282e").cyl(.05, .05, .1, -.14, 1.4, z, "#4fd070", 8);
  } else if (t === "pia") {
    g.cyl(.24, .17, .34, 0, .17, 0, "#d9693a", 10).cyl(.26, .26, .05, 0, .34, 0, "#c25a2e", 10).cyl(.21, .21, .02, 0, .36, 0, "#4a3020", 10); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .1 + i % 3 * .05; g.ball(.2, Math.cos(a) * r, .62 + (i % 4) * .13, Math.sin(a) * r, ["#3f8f3e", "#57ab48", "#2f7a3a"][i % 3], .45, 1.15, .3, 7, .4 * Math.sin(a), -a, .5 * Math.cos(a)); }
  } else if (t === "rac") {
    for (const x of [-.95, 0, .95]) for (const z of [-.38, .38]) g.box(.06, 2.05, .06, x, 1.03, z, "#2a5fae"); for (const y of [.14, .8, 1.46]) g.box(1.96, .06, .82, 0, y, 0, "#f0852a").box(1.9, .02, .78, 0, y + .04, 0, "#d9c9a8");
  } else if (t === "cel") {
    g.rbox(1.96, 2, .86, 0, 1, -.03, "#eef4f7", .05).box(1.96, .12, .88, 0, .06, -.03, "#4a5661").box(1.97, .18, .02, 0, 1.78, .405, "#2f86c9"); for (const x of [-.48, .48]) g.rbox(.9, 1.42, .05, x, .9, .4, "#dbe8ef", .02).box(.62, .7, .02, x, 1.1, .43, "#a9d3ea").box(.04, .4, .06, x + (x < 0 ? .36 : -.36), .85, .45, "#7c8790");
  }
  return FG[t] = { solid: g.done(), glass: gl.p.length ? gl.done() : null, hd };
}

// ---------- persone: alte circa 1,4, piedi in y = 0, faccia verso z positivo ----------
const HY = 1.13;
function personParts() {
  const W = "#ffffff", D = "#2a2028", P = {}, mk = (k, f) => { const g = new Geo(); f(g); P[k] = g.done(); };
  mk("leg", g => g.rbox(.15, .4, .17, 0, -.2, 0, W, .05).rbox(.16, .1, .25, 0, -.39, .035, "#3a3230", .045)); // perno all'anca
  mk("torso", g => g.rbox(.4, .46, .28, 0, .66, 0, W, .11)); mk("skirt", g => g.cyl(.17, .29, .3, 0, .42, 0, W, 12).cyl(.292, .292, .03, 0, .28, 0, "#d8d8d8", 12));
  mk("arm", g => g.rbox(.12, .34, .14, 0, -.14, 0, W, .055)); mk("hand", g => g.ball(.062, 0, -.33, 0, W, 1, 1, 1, 8)); // perno alla spalla
  mk("head", g => g.ball(.27, 0, HY, 0, W, 1, .97, .96, 16).cyl(.08, .09, .12, 0, .89, 0, "#e2e2e2", 8).ball(.05, -.265, HY - .03, 0, W, .6, 1, 1, 6).ball(.05, .265, HY - .03, 0, W, .6, 1, 1, 6));
  mk("face", g => { for (const s of [-1, 1]) g.ball(.036, s * .1, HY, .24, D, 1, 1.35, .5, 8).ball(.012, s * .1 + .012, HY + .02, .259, W, 1, 1, .5, 5).ball(.034, s * .165, HY - .075, .2, "#f09a88", 1, .62, .4, 7); g.ball(.024, 0, HY - .035, .262, "#e8a27e", 1, .8, .8, 6); });
  mk("shut", g => { for (const s of [-1, 1]) g.box(.07, .012, .012, s * .1, HY, .25, D).ball(.034, s * .165, HY - .075, .2, "#f09a88", 1, .62, .4, 7); });
  mk("smile", g => g.ring(.05, .011, 0, HY - .075, .243, "#8a3a30", -.25, 0, 3.55, 2.32, 8)); mk("sad", g => g.ring(.045, .011, 0, HY - .14, .232, "#8a3a30", -.35, 0, .42, 2.3, 8));
  // capelli: 0 corti, 1 lunghi, 2 coda, 3 caschetto, 4 ciuffo, 5 chignon, 6 stempiato
  const cap = (g, k = .5, r = .292, rx = -.42) => g.dome(r, 0, HY + .012, -.012, W, k, rx, 1);
  mk("h0", g => cap(g, .52)); mk("h1", g => cap(g, .54).rbox(.5, .44, .2, 0, HY - .16, -.17, W, .09)); mk("h2", g => cap(g, .52).ball(.1, 0, HY + .02, -.31, W, .8, 1, .8, 8).ball(.09, 0, HY - .16, -.34, "#e6e6e6", .75, 1.7, .75, 8));
  mk("h3", g => { cap(g, .54); g.rbox(.55, .3, .26, 0, HY - .08, -.12, W, .1); }); mk("h4", g => cap(g, .5).ball(.13, .08, HY + .23, .1, W, 1.35, .6, .9, 8)); mk("h5", g => cap(g, .52).ball(.11, 0, HY + .31, -.08, W, 1, .9, 1, 9)); mk("h6", g => g.ball(.09, -.24, HY + .02, -.07, W, .5, 1, 1.3, 7).ball(.09, .24, HY + .02, -.07, W, .5, 1, 1.3, 7).ball(.17, 0, HY, -.16, W, 1.3, .75, .75, 8));
  mk("beard", g => g.dome(.255, 0, HY - .035, .03, W, .36, 2.42, 1).box(.12, .022, .02, 0, HY - .06, .268, W));
  mk("glasses", g => { for (const s of [-1, 1]) g.ring(.068, .011, s * .1, HY, .262, "#33303a", 0, 0, 0, 6.2832, 12); g.box(.06, .014, .012, 0, HY + .01, .268, "#33303a"); });
  mk("hood", g => g.dome(.32, 0, HY, -.03, W, .62, -.75, 1).ring(.17, .07, 0, .92, -.02, W, 1.57)); mk("mask", g => g.rbox(.44, .11, .12, 0, HY, .19, "#15171b", .04).ball(.03, -.1, HY, .25, "#ffffff", 1, .8, .4, 7).ball(.03, .1, HY, .25, "#ffffff", 1, .8, .4, 7));
  mk("cap", g => g.dome(.305, 0, HY + .06, 0, W, .47, -.08, .95).rbox(.36, .03, .22, 0, HY + .085, .32, "#c4c4c4", .012, .12).ball(.025, 0, HY + .35, 0, W, 1, .6, 1, 6)); mk("beret", g => g.ball(.32, .03, HY + .2, -.02, W, 1, .34, 1, 12, 0, 0, -.12).cyl(.012, .016, .05, .02, HY + .32, -.02, "#c4c4c4", 5));
  mk("band", g => g.ring(.275, .032, 0, HY + .12, -.01, W, 1.4).ball(.04, .05, HY + .08, -.3, W, 1.3, .8, .6, 6).ball(.04, -.05, HY + .08, -.3, W, 1.3, .8, .6, 6)); mk("chefb", g => g.cyl(.26, .27, .12, 0, HY + .2, 0, W, 14)); mk("cheft", g => { for (let i = 0; i < 6; i++) g.ball(.13, Math.cos(i * 1.047) * .15, HY + .35, Math.sin(i * 1.047) * .15, i % 2 ? "#f2f2f2" : W, 1, 1, 1, 8); g.ball(.18, 0, HY + .4, 0, W, 1, .8, 1, 9); });
  mk("beanie", g => g.dome(.305, 0, HY + .05, -.01, W, .5, -.16, 1.05).ring(.285, .04, 0, HY + .1, 0, "#e4e4e4", 1.45).ball(.07, 0, HY + .4, -.05, "#e4e4e4", 1, 1, 1, 7));
  mk("scarf", g => g.ring(.15, .06, 0, .9, 0, W, 1.57).rbox(.1, .3, .05, .08, .74, .15, "#dcdcdc", .02)); mk("pack", g => g.rbox(.34, .4, .18, 0, .68, -.21, W, .07).rbox(.22, .16, .06, 0, .6, -.31, "#cccccc", .03));
  mk("apron", g => g.rbox(.32, .44, .04, 0, .57, .145, W, .018).box(.42, .035, .3, 0, .56, 0, W).box(.03, .14, .02, -.11, .83, .145, W).box(.03, .14, .02, .11, .83, .145, W).rbox(.18, .1, .02, 0, .5, .17, "#d8d8d8", .008)); mk("badge", g => g.box(.09, .055, .012, .1, .74, .172, W).box(.06, .012, .014, .1, .745, .173, "#7c8790"));
  mk("basket", g => { g.box(.3, .02, .2, 0, 0, 0, W); for (const s of [-1, 1]) g.box(.32, .14, .015, 0, .07, s * .1, W).box(.015, .14, .2, s * .155, .07, 0, W); g.ring(.13, .01, 0, .14, 0, "#5a2028", 0, 0, 0, 3.1416, 8); });
  mk("cart", g => { const c = "#aab4bd"; g.box(.44, .015, .56, 0, .42, 0, c); for (const s of [-1, 1]) { for (const y of [.5, .6, .72]) g.box(.012, .012, .6, s * .24, y, 0, c); for (let i = 0; i < 5; i++) g.box(.01, .3, .01, s * .235, .57, -.28 + i * .14, c); for (const z of [-.25, .25]) g.cyl(.045, .045, .03, s * .2, .045, z, "#33383e", 7, 0, 0, 1.57).box(.02, .36, .02, s * .2, .23, z, c); } for (const y of [.5, .6, .72]) g.box(.48, .012, .012, 0, y, .3, c).box(.48, .012, .012, 0, y, -.3, c); g.box(.44, .02, .52, 0, .14, 0, c).cyl(.02, .02, .5, 0, .8, -.36, "#d7263d", 6, 0, 0, 1.57).box(.012, .1, .06, -.22, .76, -.33, c).box(.012, .1, .06, .22, .76, -.33, c); });
  mk("lump", g => g.rbox(.11, .13, .1, 0, .06, 0, W, .025)); mk("bag", g => g.box(.22, .26, .12, 0, -.45, 0, "#f4ead2").ring(.05, .008, 0, -.32, 0, "#b89a6a", 0, 0, 0, 3.14, 6)); mk("bagc", g => g.box(.222, .07, .122, 0, -.45, 0, W));
  mk("crate", g => g.box(.36, .26, .28, 0, 0, 0, "#c79257").box(.362, .05, .07, 0, .11, 0, "#ead1a4").box(.07, .262, .282, 0, 0, 0, "#dcb27c")); mk("mop", g => g.cyl(.014, .014, 1.05, 0, .55, 0, "#b98a4a", 5, .2).box(.34, .05, .14, 0, .03, .1, "#e9eef2")); mk("cup", g => g.cyl(.045, .035, .09, 0, 0, 0, W, 8));
  return P;
}
