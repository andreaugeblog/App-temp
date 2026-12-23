// Simulazione: nessun accesso al DOM, così si può provare anche da Node.
"use strict";

const SAVE_V = 2;
let S = null;   // stato salvato
let R = null;   // stato volatile (clienti, effetti, percorsi)
const HOOK = { toast() {}, sound() {}, dayEnd() {}, dirty() {}, thief() {} };

const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r2 = v => Math.round(v * 100) / 100;
function wpick(list, w) {
  let t = 0; for (const x of list) t += w(x);
  if (t <= 0) return null;
  let k = Math.random() * t;
  for (const x of list) { k -= w(x); if (k <= 0) return x; }
  return list[list.length - 1];
}

// ---------- geometria ----------
// S.map: una riga di "0" e "1" per ogni y da YT() in giù; "1" = pavimento del negozio. Le colonne vanno da LX0 a LX1.
// Il magazzino è largo S.ww e occupa le righe 0..4; la riga 5 è il muro con la porta.
const YT = () => WH + 1;                // prima riga del negozio
const WW = () => S.ww;                  // larghezza del magazzino
const inStore = (x, y, m = S.map) => { const r = m[y - YT()]; return !!r && r[x - LX0] === "1"; };
function doorRow(m = S.map) { let y = YT(); while (inStore(1, y, m)) y++; return y; }
let _yb = [null, 0];
const YB = () => { if (_yb[0] !== S.map) _yb = [S.map, doorRow()]; return _yb[1]; }; // riga dell'ingresso
const SY = () => S.street;              // riga del marciapiede
const areaTiles = s => s.map.reduce((a, r) => a + r.split("1").length - 1, 0);
const levelOf = n => { let i = 0; LEVELS.forEach((l, j) => { if (n >= l.min) i = j; }); return i; };
const lvl = () => LEVELS[S.level];
const rent = () => Math.round(90 + Math.max(0, areaTiles(S) - 120) * .8 + Math.max(0, S.ww - 10) * 2);
const blankMap = h => Array.from({ length: h }, () => "0".repeat(LX1 - LX0));
function rectMap(m, x0, y0, x1, y1, v) { return m.map((r, i) => { const y = i + YT(); return y < y0 || y > y1 ? r : r.slice(0, x0 - LX0) + v.repeat(x1 - x0 + 1) + r.slice(x1 - LX0 + 1); }); }
function storeBox() { let x0 = 99, x1 = -99, y1 = 0; S.map.forEach((r, i) => { const a = r.indexOf("1"); if (a >= 0) { x0 = Math.min(x0, a + LX0); x1 = Math.max(x1, r.lastIndexOf("1") + LX0); y1 = i + YT(); } }); return { x0: Math.min(0, x0), x1: Math.max(x1, S.ww - 1), y0: 0, y1 }; }
function eachCell(f) { S.map.forEach((r, i) => { for (let k = 0; k < r.length; k++) if (r[k] === "1") f(k + LX0, i + YT()); }); }

// Terreni
const LOTS = () => BANDS.flatMap(b => [{ id: b.k + "b", band: b, part: "b", n: b.b[0], cost: b.b[1], x: b.x, y: 0, w: b.w, h: BACK_H }, { id: b.k + "f", band: b, part: "f", n: b.f[0], cost: b.f[1], x: b.x, y: BACK_H, w: b.w, h: SY() - 1 - BACK_H }]);
const lotAt = (x, y) => LOTS().find(l => x >= l.x && x < l.x + l.w && y >= l.y && y < l.y + l.h);
const owned = id => S.lots.includes(id);
function canBuyLot(l) { if (owned(l.id)) return false; const i = BANDS.indexOf(l.band), nb = [l.band.k + (l.part === "b" ? "f" : "b")]; for (const j of [i - 1, i + 1]) if (BANDS[j]) nb.push(BANDS[j].k + l.part); return nb.some(owned); }
function buyLot(id) { const l = LOTS().find(k => k.id === id); if (!l || !canBuyLot(l) || S.money < l.cost) return false; pay("land", l.cost); S.lots.push(id); HOOK.dirty(); return true; }

// orientamento: r = 0 davanti verso la strada, 1 verso destra, 2 verso il magazzino, 3 verso sinistra
const fw = o => FURN[o.t].w, rot = o => o.r || 0;
const canTurn = t => !isTill({ t }) && t !== "pia";
function solidCells(o) {
  if (isTill(o)) return [[o.x + 1, o.y], [o.x + 1, o.y + 1]];
  const c = [], v = rot(o) % 2; for (let i = 0; i < fw(o); i++) c.push(v ? [o.x, o.y + i] : [o.x + i, o.y]); return c;
}
const FDX = [0, 1, 0, -1], FDY = [1, 0, -1, 0], FACE = [3, 1, 0, 2]; // FACE: dove guarda chi sta davanti
function frontCells(o) {
  if (isTill(o)) return [[o.x, o.y], [o.x, o.y + 1], [o.x + 2, o.y], [o.x + 2, o.y + 1]];
  if (o.t === "pia") return [];
  const r = rot(o); return solidCells(o).map(([x, y]) => [x + FDX[r], y + FDY[r]]);
}
// casella davanti al posto j, contando i posti da sinistra per chi guarda lo scaffale
function slotSpot(o, j) { const w = fw(o), i = Math.min(w - 1, Math.floor((j + .5) * w / o.slots.length)), f = frontCells(o), r = rot(o); return f[r === 1 || r === 2 ? w - 1 - i : i]; }
// centro del posto j in coordinate del mondo
function slotPos(o, j) { const w = fw(o), c = center(o), u = (j + .5) * w / o.slots.length - w / 2, r = rot(o); return r === 0 ? [c[0] + u, c[1]] : r === 1 ? [c[0], c[1] - u] : r === 2 ? [c[0] - u, c[1]] : [c[0], c[1] + u]; }
function center(o) { if (isTill(o)) return [o.x + 1.5, o.y + 1]; const w = fw(o) / 2; return rot(o) % 2 ? [o.x + .5, o.y + w] : [o.x + w, o.y + .5]; }

function buildGrid(objs) {
  const w = LX1 - LX0, h = SY() + 2, g = new Uint8Array(w * h).fill(1), yb = YB(), open = (x, y) => { g[y * w + x - LX0] = 0; };
  for (let y = 0; y < WH; y++) for (let x = 0; x < S.ww; x++) open(x, y);
  for (const x of DOOR_W) open(x, WH);
  eachCell(open);
  for (const x of DOOR_E) { open(x, yb); open(x, yb + 1); }
  for (const o of objs) for (const [x, y] of solidCells(o)) if (x >= LX0 && x < LX1 && y >= 0 && y < h) g[y * w + x - LX0] = 1;
  return { g, w, h };
}
const freeAt = (G, x, y) => x >= LX0 && y >= 0 && x < LX1 && y < G.h && !G.g[y * G.w + x - LX0];
function bfs(G, sx, sy, tx, ty) {
  if (!freeAt(G, tx, ty)) return null;
  const w = G.w, id = (x, y) => y * w + x - LX0, prev = new Int32Array(w * G.h).fill(-1), s = id(sx, sy), t = id(tx, ty), q = [s];
  prev[s] = s;
  for (let i = 0; i < q.length; i++) {
    const c = q[i]; if (c === t) break;
    const cx = c % w + LX0, cy = (c / w) | 0;
    const dirs = Math.abs(tx - cx) > Math.abs(ty - cy) ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[0, 1], [0, -1], [1, 0], [-1, 0]];
    for (const [dx, dy] of dirs) { const nx = cx + dx, ny = cy + dy; if (freeAt(G, nx, ny) && prev[id(nx, ny)] < 0) { prev[id(nx, ny)] = c; q.push(id(nx, ny)); } }
  }
  if (prev[t] < 0) return null;
  const out = []; let c = t;
  while (c !== s) { out.push([c % w + LX0, (c / w) | 0]); c = prev[c]; }
  return out.reverse();
}
function nearestFree(x, y) {
  x = clamp(Math.round(x), LX0, LX1 - 1); y = clamp(Math.round(y), 0, YB() - 1);
  for (let r = 0; r < 50; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++)
    if (Math.max(Math.abs(dx), Math.abs(dy)) === r && y + dy < YB() + 0 + (inStore(x + dx, y + dy) ? 99 : 0) && freeAt(R.G, x + dx, y + dy)) return [x + dx, y + dy];
  return [1, YB() - 1];
}
// tutto deve restare raggiungibile dall'ingresso
function reachError(all, G = buildGrid(all)) {
  const seen = new Uint8Array(G.w * G.h), id = (x, y) => y * G.w + x - LX0, q = [[DOOR_E[0], YB() - 1]];
  if (!freeAt(G, DOOR_E[0], YB() - 1) || !freeAt(G, DOOR_E[1], YB() - 1)) return "Blocca una porta";
  seen[id(...q[0])] = 1;
  while (q.length) { const [cx, cy] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (freeAt(G, nx, ny) && !seen[id(nx, ny)]) { seen[id(nx, ny)] = 1; q.push([nx, ny]); } } }
  for (const k of all) for (const [cx, cy] of frontCells(k)) if (!seen[id(cx, cy)]) return "Chiuderebbe un passaggio";
  if (!seen[id(DOOR_W[0], WH - 1)]) return "Chiuderebbe il magazzino";
  return null;
}
// Posizione valida? Restituisce null oppure il motivo.
function placeError(t, x, y, ignoreId, r = 0) {
  const f = FURN[t], o = { id: -1, t, x, y, r: canTurn(t) ? r : 0 }, objs = S.obj.filter(k => k.id !== ignoreId), m = f.zone === "m";
  const ok = ([cx, cy]) => m ? cx >= 0 && cx < S.ww && cy >= 0 && cy < WH : cy >= YT() && inStore(cx, cy);
  const sc = solidCells(o), fr = frontCells(o), sol = new Set(sc.map(String));
  if (!sc.every(ok)) return m ? "Va messo nel magazzino" : "Va messo dentro il negozio";
  const reserved = [...DOOR_W.flatMap(c => [[c, WH - 1], [c, WH + 1]]), ...DOOR_E.map(c => [c, YB() - 1])];
  if (reserved.some(c => sol.has(String(c)))) return "Blocca una porta";
  if (m) for (const [cx, cy] of sc) {
    if (cx <= 2 && cy >= 1 && cy <= 3) return "Qui arrivano le consegne";
    if (cx >= S.ww - 2 && cy <= 3) return "Qui c'è l'area pausa";
  }
  if (!fr.every(ok)) return "Lascia libero il lato davanti";
  for (const k of objs) {
    const ks = solidCells(k), kf = frontCells(k);
    if (ks.some(c => sol.has(String(c)))) return "Spazio già occupato";
    if (kf.some(c => sol.has(String(c)))) return "Copre il davanti di: " + FURN[k.t].n.toLowerCase();
    const kss = new Set(ks.map(String));
    if (fr.some(c => kss.has(String(c)))) return "Il davanti sarebbe coperto";
    if (isTill(o) && isTill(k) && kf.some(c => fr.some(e => String(e) === String(c)))) return "Troppo vicina a un'altra cassa";
  }
  return reachError([...objs, o]);
}

// ---------- mura ----------
// Prova a costruire o demolire il rettangolo dato (angoli compresi) e dice quanto costa o perché non si può.
function areaPlan(x0, y0, x1, y1, mode) {
  [x0, x1] = [Math.min(x0, x1), Math.max(x0, x1)]; [y0, y1] = [Math.min(y0, y1), Math.max(y0, y1)];
  const p = { x0, y0, x1, y1, mode, n: 0, wh: 0, cost: 0, map: S.map, ww: S.ww, err: null }, fail = e => { p.err = e; return p; };
  if (x0 < LX0 || x1 >= LX1 || y0 < 0 || y1 > SY() - 2) return fail("Qui non si può costruire");
  const cells = []; for (let y = Math.max(y0, YT()); y <= y1; y++) for (let x = x0; x <= x1; x++) if (inStore(x, y) === (mode === "del")) cells.push([x, y]);
  p.n = cells.length;
  if (mode === "del") {
    p.cost = p.n * DEMO_COST; if (!p.n) return fail(y1 < YT() ? "Il magazzino non si può demolire" : "Seleziona una parte del negozio");
    const cut = new Set(cells.map(String)), keep = [...DOOR_W.map(c => [c, YT()])]; if (keep.some(c => cut.has(String(c)))) return fail("Serve il passaggio per il magazzino");
    for (const o of S.obj) if (FURN[o.t].zone === "n" && [...solidCells(o), ...frontCells(o)].some(c => cut.has(String(c)))) return fail("Prima sposta: " + FURN[o.t].n.toLowerCase());
    p.map = rectMap(S.map, x0, Math.max(y0, YT()), x1, y1, "0");
  } else {
    if (y0 < WH && x1 >= S.ww) { if (x0 > S.ww) return fail("Il magazzino si allarga a partire dal suo muro"); p.wh = x1 + 1 - S.ww; p.ww = x1 + 1; }
    p.cost = p.n * TILE_COST + p.wh * WH * WH_TILE_COST;
    if (!p.n && !p.wh) return fail("Allarga il rettangolo oltre le mura");
    const land = cells.slice(); for (let x = S.ww; x < p.ww; x++) land.push([x, 0]);
    const no = land.map(c => lotAt(...c)).find(l => !l || !owned(l.id)); if (land.some(c => !lotAt(...c))) return fail("Qui non si può costruire"); if (no) return fail("Prima compra: " + no.n.toLowerCase());
    if (p.n) p.map = rectMap(S.map, x0, Math.max(y0, YT()), x1, y1, "1");
  }
  if (p.map !== S.map) {
    const m = p.map, yb = doorRow(m); if (yb < YT() + 6) return fail("Il negozio diventerebbe troppo piccolo");
    for (let y = YT(); y < m.length + YT(); y++) for (const x of DOOR_E) if (inStore(x, y, m) !== (y < yb)) return fail(y < yb ? "L'ingresso deve restare largo 2 caselle" : "Davanti all'ingresso serve il passaggio");
    const seen = new Set(["1,6"]), q = [[1, YT()]]; while (q.length) { const [cx, cy] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (cx + dx) + "," + (cy + dy); if (inStore(cx + dx, cy + dy, m) && !seen.has(k)) { seen.add(k); q.push([cx + dx, cy + dy]); } } }
    if (seen.size !== areaTiles({ map: m })) return fail(mode === "del" ? "Dividerebbe il negozio in due" : "L'area nuova deve toccare il negozio");
    if (mode === "del") { const old = S.map; S.map = m; const e = reachError(S.obj); S.map = old; if (e) return fail(e); }
  }
  if (p.cost > S.money) return fail("Non hai abbastanza soldi: servono " + eur(p.cost));
  return p;
}
function applyArea(p) {
  if (p.err) return false; const yb = YB(); pay("build", p.cost); S.map = p.map; S.ww = p.ww; S.level = levelOf(areaTiles(S));
  if (YB() !== yb) R.cust = R.cust.filter(c => c.y < Math.min(yb, YB()) - 1 && c.st !== "out" && c.st !== "in" && c.st !== "flee");
  for (const id in R.till) R.till[id].q = R.till[id].q.filter(c => R.cust.includes(c));
  for (const a of S.staff) if (a.y > YB() - 1) { a.y = YB() - 1; a.x = DOOR_E[0]; }
  relayout(); return true;
}

// ---------- merce ----------
const bq = b => b ? b.reduce((a, x) => a + x[0], 0) : 0;
function badd(list, batches) {
  for (const [q, e] of batches) { if (q <= 0) continue; const k = list.find(x => x[1] === e); if (k) k[0] += q; else list.push([q, e]); }
  list.sort((a, b) => a[1] - b[1]);
}
function btake(list, n) { // prima ciò che scade prima
  const out = [];
  while (n > 0 && list.length) { const b = list[0], q = Math.min(n, b[0]); out.push([q, b[1]]); b[0] -= q; n -= q; if (b[0] <= 0) list.shift(); }
  return out;
}
const expOf = pid => PR[pid].life ? S.day + PR[pid].life : 9999;
const whQty = pid => bq(S.wh[pid]);
const dockQty = pid => bq(S.dock[pid]);
const incoming = pid => S.orders.reduce((a, o) => a + (o.items[pid] || 0), 0);
function shelfQty(pid) { let n = 0; for (const o of S.obj) if (o.slots) for (const k of o.slots) if (k.p === pid) n += bq(k.b); return n; }
function shelfCap(pid) { let n = 0; for (const o of S.obj) if (o.slots) for (const k of o.slots) if (k.p === pid) n += PR[pid].cap; return n; }
const totalQty = pid => shelfQty(pid) + whQty(pid) + dockQty(pid) + incoming(pid);
const poolCap = cold => S.obj.reduce((a, o) => a + (o.t === (cold ? "cel" : "rac") ? FURN[o.t].cap : 0), 0);
function poolUsed(cold, src = "wh") { let n = 0; for (const p in S[src]) if (isCold(p) === cold) n += bq(S[src][p]); return n; }
const poolIncoming = cold => { let n = 0; for (const o of S.orders) for (const p in o.items) if (isCold(p) === cold) n += o.items[p]; return n; };
function toWh(pid, batches) { if (!S.wh[pid]) S.wh[pid] = []; badd(S.wh[pid], batches); }
const priceOf = pid => S.prices[pid] ?? PR[pid].price;
const offerOf = pid => S.offers[pid] && S.offers[pid].until >= S.day ? S.offers[pid].d : 0;
const sellPrice = pid => r2(priceOf(pid) * (1 - offerOf(pid) / 100));
function avgSales(pid) {
  const h = S.sales[pid] || [];
  if (!h.length) return shelfCap(pid) * .9;
  const m = h.slice(-3).reduce((a, b) => a + b, 0) / Math.min(3, h.length);
  return Math.max(m, S.soldToday[pid] || 0, shelfCap(pid) * .3);
}
function suggested(pid) {
  const p = PR[pid], cap = shelfCap(pid); if (!cap) return 0;
  const days = p.life && p.life <= 3 ? 1.3 : 2.2;
  const want = Math.max(cap, avgSales(pid) * days * (offerOf(pid) ? 1.4 : 1)), miss = want - totalQty(pid);
  return miss <= p.cs * .4 ? 0 : Math.ceil(miss / p.cs) * p.cs;
}

// ---------- contabilità ----------
const CATS = {
  sales: ["Vendite", 1], goal: ["Premi obiettivi", 1], loanIn: ["Prestito ricevuto", 1], sell: ["Arredi venduti", 1],
  goods: ["Acquisto merce", -1], wages: ["Stipendi", -1], rent: ["Affitto", -1], energy: ["Energia", -1], ads: ["Pubblicità", -1],
  land: ["Terreni", -1], build: ["Arredi e lavori", -1], staff: ["Selezione e formazione", -1], fire: ["Licenziamenti e vertenze", -1], loanOut: ["Rate del prestito", -1], err: ["Errori di cassa", -1]
};
const newDay = () => ({ sales: 0, cust: 0, served: 0, lost: 0, theft: 0, waste: 0, cogs: 0 });
function pay(cat, amt) { const s = CATS[cat][1]; S.money = r2(S.money + s * amt); S.today[cat] = r2((S.today[cat] || 0) + amt); }
const energyCost = () => 12 + S.obj.reduce((a, o) => a + FURN[o.t].en, 0);
const wagesTotal = () => S.staff.reduce((a, s) => a + s.wage, 0);
const fixedCosts = () => rent() + energyCost() + wagesTotal() + (S.loan ? S.loan.rate : 0);

// ---------- nuova partita ----------
function mkObj(t, x, y, ps, r = 0) {
  const o = { id: S.nid++, t, x, y, r: canTurn(t) ? r : 0 };
  if (FURN[t].slots) o.slots = Array.from({ length: FURN[t].slots }, (_, i) => ({ p: ps && ps[i] || null, b: [] }));
  if (isTill(o)) o.on = true;
  return o;
}
function newGame(opt = {}) {
  S = {
    v: SAVE_V, name: opt.name || "Il mio Super", money: opt.budget || 100000, start: opt.budget || 100000, day: 1, min: DAY_START, rep: 50, level: 0, open: false, autoOpen: true, nid: 1, map: rectMap(blankMap(20), 0, WH + 1, 9, WH + 12, "1"), ww: 10, lots: ["cb"], street: 27,
    style: Object.assign({ wall: "#f6c445", wall2: "#fff6dc", pat: "fascia", floor: "#f7ecd6", floor2: "#eedcb9", fpat: "scacchi", sign: "#d7263d" }, opt.style),
    uni: { all: Object.assign({ shirt: "#d7263d", apron: "#1f3a5f", pants: "#2b3340", hat: "cap", hatc: "#d7263d" }, opt.uni), roles: {} },
    obj: [], wh: {}, dock: {}, orders: [], prices: {}, offers: {}, staff: [], cands: [],
    auto: { on: false, sup: "std", reserve: 2000 }, autoShelf: true, led: [], today: newDay(), sales: {}, soldToday: {}, asked: {},
    loan: null, ads: [], dirt: [], sec: {}, goals: {}, disputes: [], stats: { served: 0, caught: 0, orders: 0, lost: 0 }, snd: true, news: []
  };
  S.obj.push(
    mkObj("fri", 1, 6, ["latte", "mozzarella", "uova", "prosciutto"]),
    mkObj("amb", 6, 6, ["pasta", "passata", "tonno", "caffe"]),
    mkObj("ort", 1, 9, ["mele", "banane", "pomodori", "patate"]),
    mkObj("amb", 6, 9, ["acqua", "cola", "biscotti", "cartaig"]),
    mkObj("pan", 1, 12, ["pane", "cornetti", "focaccia", "panini"]),
    mkObj("iso", 7, 12, ["cioccolato", "chips"]), mkObj("pia", 9, 17), mkObj("pia", 9, 6),
    mkObj("cas", 4, 14), mkObj("rac", 3, 0), mkObj("cel", 5, 0)
  );
  for (const o of S.obj) if (o.slots) for (const k of o.slots) k.b = [[Math.round(PR[k.p].cap * .6), expOf(k.p)]];
  const me = mkStaff("scaffalista", 5, true); me.name = "Tu"; me.st = { vel: 5, pre: 6, cor: 6, res: 6, vig: 5 }; me.wage = 0; me.boss = true; me.role = "capo";
  S.staff.push(me);
  newCands();
  initRun();
  return S;
}
function mkStaff(role, q = 5) {
  const f = Math.random() < .5, st = {};
  for (const k in STATS) st[k] = clamp(Math.round((q + rnd(-3, 3)) * 10) / 10, 1, 9.5);
  for (const k of ROLES[role].st) st[k] = clamp(Math.round((st[k] + rnd(0, 2)) * 10) / 10, 1, 9.8);
  const prim = ROLES[role].st.reduce((a, k) => a + st[k], 0) / ROLES[role].st.length;
  const all = Object.values(st).reduce((a, b) => a + b, 0) / 5;
  return {
    id: S.nid++, name: pick(f ? NAMES_F : NAMES_M) + " " + pick(SURN), role, st, wage: Math.round(34 + prim * 5.2 + all * 1.6 + rnd(-4, 6)), en: 100, mor: 75,
    look: { skin: pick(SKINS), hair: pick(HAIRS), hs: f ? pick([1, 2, 3, 5]) : pick([0, 0, 4, 6]) }, auto: true, post: null, hired: S.day, trial: false, xp: 0, done: 0, err: 0
  };
}
function newCands() {
  const rs = Object.keys(ROLES), need = S.staff.some(s => s.role === "cassiere") ? pick(rs) : "cassiere";
  S.cands = [need, "cassiere", "scaffalista", ...Array.from({ length: 3 }, () => pick(rs))].map(r => {
    const c = mkStaff(r, clamp(rnd(3, 6) + S.rep / 50, 2.5, 8)); c.ask = c.wage; c.no = 0; return c;
  });
}
function initRun() {
  R = { cust: [], fx: [], till: {}, t: 0, spawn: 2, heat: {}, truck: null, thiefT: 0, sel: null, G: null, qs: {}, hourChk: 0, closing: false, warn: {} };
  regrid();
  S.staff.forEach((a, i) => { prepAgent(a, i); });
}
function prepAgent(a, i = 0) {
  const store = a.role === "cassiere" || a.boss;
  a.x = store ? 3 + (i % 5) : 3 + (i % 4); a.y = store ? YT() + 2 : WH - 1;
  [a.x, a.y] = nearestFree(a.x, a.y);
  a.path = []; a.dir = 0; a.ph = 0; a.task = null; a.queue = []; a.carry = null; a.say = null; a.mv = false; a.cd = 0;
}
function regrid() {
  R.G = buildGrid(S.obj); R.qs = {};
  for (const o of S.obj) if (isTill(o)) R.qs[o.id] = queueSpots(o);
  HOOK.dirty();
}
// Dopo una modifica agli arredi: percorsi e incarichi vanno ricalcolati.
function relayout() {
  regrid();
  for (const a of S.staff) {
    if (a.carry) dropCarry(a);
    a.path = []; if (!freeAt(R.G, Math.round(a.x), Math.round(a.y))) [a.x, a.y] = nearestFree(a.x, a.y);
    if (a.task && a.task.o && !S.obj.find(o => o.id === a.task.o)) a.task = null; else if (a.task) a.task.s0 = 0;
  }
  for (const id in R.till) if (!S.obj.find(o => o.id == id)) { for (const c of R.till[id].q) { c.st = "shop"; c.till = null; } delete R.till[id]; }
  for (const c of R.cust) {
    if (c.y > YB()) continue;
    if (!freeAt(R.G, Math.round(c.x), Math.round(c.y))) [c.x, c.y] = nearestFree(c.x, c.y);
    c.path = []; c.go = false;
  }
}
function queueSpots(o) {
  const G = R ? R.G : buildGrid(S.obj), out = [[o.x + 2, o.y + 1], [o.x + 2, o.y]], seen = new Set(out.map(String));
  const cash = new Set(S.obj.filter(isTill).flatMap(k => frontCells(k)).map(String));
  let [x, y] = out[1];
  while (out.length < 7) {
    const n = [[x, y - 1], [x + 1, y], [x - 1, y]].find(c => freeAt(G, c[0], c[1]) && c[1] >= YT() && !seen.has(String(c)) && !cash.has(String(c)));
    if (!n) break; out.push(n); seen.add(String(n)); [x, y] = n;
  }
  return out;
}

// ---------- movimento ----------
function setPath(a, tx, ty) {
  const sx = clamp(Math.round(a.x), LX0, LX1 - 1), sy = clamp(Math.round(a.y), 0, YB() + 1);
  let s = [sx, sy]; if (!freeAt(R.G, sx, sy)) s = nearestFree(a.x, a.y);
  const p = bfs(R.G, s[0], s[1], tx, ty);
  a.path = p || []; if (p && !p.length) a.path = [[tx, ty]];
  return !!p;
}
function advance(a, d) {
  a.mv = false; const d0 = d;
  while (a.path.length && d > 0) {
    const [tx, ty] = a.path[0], dx = tx - a.x, dy = ty - a.y, l = Math.hypot(dx, dy);
    if (Math.abs(dx) > Math.abs(dy) + .01) a.dir = dx > 0 ? 2 : 1; else if (l > .01) a.dir = dy > 0 ? 0 : 3;
    if (l <= d) { a.x = tx; a.y = ty; a.path.shift(); d -= l; } else { a.x += dx / l * d; a.y += dy / l * d; d = 0; }
    a.mv = true;
  }
  a.ph += (d0 - d) * .6;
  return !a.path.length;
}
const at = (a, x, y) => Math.abs(a.x - x) < .05 && Math.abs(a.y - y) < .05;
function goTo(a, x, y, d) { // true quando è arrivato
  if (at(a, x, y)) { a.path = []; a.mv = false; return true; }
  const e = a.path[a.path.length - 1];
  if (!e || e[0] !== x || e[1] !== y) if (!setPath(a, x, y)) { a.stuck = true; return false; }
  return advance(a, d);
}
function fx(k, x, y, o = {}) { if (R.fx.length < 80) R.fx.push(Object.assign({ k, x, y, t: 0, l: 1.3 }, o)); }

// ---------- clienti ----------
function customersPerDay() {
  let v = 0; const seen = new Set();
  for (const o of S.obj) if (o.slots) for (const k of o.slots) if (k.p && !seen.has(k.p) && bq(k.b) > 0) { seen.add(k.p); v++; }
  let m = 1; for (const a of S.ads) if (a.until >= S.day) m *= ADS[a.t].mul;
  const off = Object.keys(S.offers).filter(p => offerOf(p) && seen.has(p)).length;
  m *= 1 + Math.min(.25, off * .02 * (S.ads.some(a => a.t === "vol" && a.until >= S.day) ? 2 : 1));
  const wd = [1, .95, 1, 1.05, 1.2, 1.4, .85][(S.day - 1) % 7];
  const plants = Math.min(6, S.obj.filter(o => o.t === "pia").length);
  return (22 + 2.7 * v) * (.45 + S.rep / 90) * m * wd * (1 + plants * .01);
}
const HOURF = [.7, .9, 1.1, 1.25, 1.1, .75, .7, .85, 1.1, 1.35, 1.35, .9]; // 8..19
function spawnCust() {
  const thief = S.day > 1 && R.t - R.thiefT > 90 && Math.random() < .013 * (S.sec.cam ? .8 : 1) * (S.obj.some(o => o.t === "aut") ? 1.3 : 1);
  if (thief) R.thiefT = R.t;
  const side = Math.random() < .5, f = Math.random() < .5, have = carried(S);
  const c = {
    id: ++R.cid || (R.cid = 1), x: side ? -8 : 13, y: SY() + .2, dir: side ? 2 : 1, ph: rnd(6), path: [], st: "in", thief, list: [], cart: [], sat: 68, pat: rnd(38, 62), t: 0,
    sp: rnd(1.9, 2.5), ox: rnd(-.2, .2), oy: rnd(-.12, .12),
    look: { skin: pick(SKINS), hair: pick(HAIRS), hs: f ? pick([1, 2, 3, 5]) : pick([0, 0, 4, 6]), shirt: thief ? "#2e3238" : pick(CLOTH), pants: pick(["#2f3f5c", "#4a4a52", "#6b5a48", "#38506e", "#7a2f3a"]), hood: thief }
  };
  if (!thief) {
    const L = c.look, k = Math.random();
    if (f && k < .45) L.dress = 1; if (Math.random() < .22) L.gl = 1; if (!f && Math.random() < .3) L.beard = 1; if (k > .8) L.scarf = pick(CLOTH); else if (k > .68) L.pack = pick(CLOTH); else if (k > .6) L.beanie = pick(CLOTH);
    if (Math.random() < .14) { L.hair = "#d9d6d0"; L.gl = 1; c.sp *= .8; }
    if (Math.random() < .17) c.kid = { x: c.x - (side ? .7 : -.7), y: c.y, dir: c.dir, ph: 0, mv: false, look: { skin: L.skin, hair: L.hair === "#d9d6d0" ? pick(HAIRS) : L.hair, hs: pick([0, 1, 2, 5]), shirt: pick(CLOTH), pants: "#3f5f8a" } };
  }
  const spots = parkSpots(); if (!thief && spots.length && Math.random() < .5) { [c.x, c.y] = pick(spots); c.home = [c.x, c.y]; }
  const dx = pick(DOOR_E); c.path = [[dx, c.y], [dx, YB() + 1]]; if (c.kid) { c.kid.x = c.x - .6; c.kid.y = c.y; }
  const n = thief ? rint(2, 4) : rint(2, 5) + (Math.random() < .35 ? rint(2, 5) : 0) + (Math.random() < S.level * .08 ? 3 : 0);
  const pool = have.slice();
  while (c.list.length < n) {
    let p;
    if (!thief && Math.random() < .1) { p = wpick(PLIST, q => q.pop); if (!have.includes(p.id)) { S.asked[p.id] = (S.asked[p.id] || 0) + 1; if (c.miss) { c.list.push(null); continue; } c.miss = p.id; c.list.push(null); continue; } p = p.id; }
    else p = wpick(pool, q => thief ? priceOf(q) + 1 : demand(q));
    if (!p) break;
    const i = pool.indexOf(p); if (i >= 0) pool.splice(i, 1); else { if (!pool.length) break; continue; }
    c.list.push(p);
  }
  c.list = c.list.filter(Boolean); c.cartk = !thief && c.list.length > 6;
  R.cust.push(c);
  if (!thief) S.today.cust++;
}
function demand(pid) {
  const r = sellPrice(pid) / PR[pid].price, off = offerOf(pid);
  let w = PR[pid].pop * Math.pow(1 / Math.max(.3, r), 1.4) * (1 + off / 45);
  if (S.obj.some(o => o.t === "iso" && o.slots.some(k => k.p === pid))) w *= 1.6;
  return w;
}
const PARK = [[4.500, 23.600], [6.500, 23.600], [8.500, 23.600], [11.500, 23.600], [13.500, 23.600], [15.500, 23.600]]; // accanto alle auto parcheggiate
const parkSpots = () => PARK.filter(([x]) => { for (let y = BACK_H; y < SY() - 1; y++) for (const k of [-1, 0, 1]) if (inStore(Math.round(x) + k, y)) return false; return YB() < 23; });
function exitPath(c) { // dalla porta al marciapiede, o alla propria auto
  const x = DOOR_E[c.id % 2], y = c.home ? c.home[1] : SY() + .2; if (c.y < YB()) setPath(c, x, YB() + 1); else c.path = []; c.path.push([x, y], c.home ? c.home : [Math.random() < .5 ? -8 : 13, y]);
}
function leave(c, fast) { c.st = "out"; c.fast = fast; exitPath(c); }
function bye(c) { // fine visita: l'umore del cliente sposta la reputazione
  const s = clamp(c.sat, 0, 100);
  S.rep = clamp(S.rep + (s - S.rep) * .0075, 1, 100);
}
function updCust(c, dt) {
  if (c.kid) { // il bambino segue
    const k = c.kid, dx = c.x - k.x, dy = c.y + .12 - k.y, l = Math.hypot(dx, dy); k.mv = l > .62; k.ph += dt * 1.3;
    if (l > .62) { const m = Math.min(l - .6, (l > 1.5 ? 3.4 : 2.5) * dt); k.x += dx / l * m; k.y += dy / l * m; k.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 1) : dy > 0 ? 0 : 3; } else k.dir = 0;
  }
  const sp = c.sp * dt; if (c.say && (c.say.t -= dt) <= 0) c.say = null;
  switch (c.st) {
    case "in": if (advance(c, sp)) { c.st = "shop"; if (c.miss) { say(c, "no", c.miss, 1.6); c.sat -= 3; } } break;
    case "shop": {
      if (!c.go) {
        const p = c.list[0];
        if (!p) { if (c.thief) return flee(c); if (!c.cart.length) { S.today.lost++; S.stats.lost++; c.sat -= 12; say(c, "sad", null, 2); bye(c); return leave(c); } return joinTill(c); }
        const all = S.obj.filter(o => o.slots && o.slots.some(k => k.p === p));
        if (!all.length) { c.list.shift(); return; }
        const o = all.filter(o => o.slots.some(k => k.p === p && bq(k.b) > 0))[0] || all[0];
        const i = o.slots.findIndex(k => k.p === p && bq(k.b) > 0), j = i < 0 ? o.slots.findIndex(k => k.p === p) : i;
        const sp_ = slotSpot(o, j); c.go = { o: o.id, s: j, x: sp_[0], y: sp_[1], f: FACE[rot(o)] }; c.t = 0;
      }
      const g = c.go;
      if (!c.t) { if (goTo(c, g.x, g.y, sp)) { c.t = rnd(.7, 1.3) * (c.thief ? 1.5 : 1); c.dir = g.f; } else if (c.stuck) { c.stuck = false; c.list.shift(); c.go = null; } }
      else if ((c.t -= dt) <= 0) { c.t = 0; c.go = null; c.list.shift(); grab(c, g); }
      break;
    }
    case "queue": {
      const T_ = R.till[c.till]; if (!T_) { c.st = "shop"; return; }
      const i = T_.q.indexOf(c), sl = R.qs[c.till], k = sl[Math.min(i, sl.length - 1)];
      const ok = goTo(c, k[0], k[1], sp); if (ok) c.dir = i === 0 ? 1 : 0;
      c.ready = ok && i === 0;
      if (!(i === 0 && T_.t > 0)) c.pat -= dt * (tillStaffed(S.obj.find(o => o.id === c.till)) ? 1 : 1.35);
      if (c.pat < 14 && !c.w1) { c.w1 = 1; c.sat -= 14; say(c, "wait", null, 3); }
      if (c.pat <= 0) { T_.q.splice(i, 1); if (i === 0) { T_.t = 0; T_.n = 0; } for (const [p, b] of c.cart) toWh(p, b); c.cart = []; c.sat -= 40; say(c, "mad", null, 3); S.today.lost++; S.stats.lost++; bye(c); leave(c); }
      break;
    }
    case "flee": {
      if (c.hold > 0) { c.hold -= dt; c.mv = false; return; }
      if (S.sec.gate && !c.rang && c.y > YB() - 1.3) { c.rang = 1; c.hold = 2.6; HOOK.sound("alarm"); return; }
      if (advance(c, (c.y > YB() ? 1.4 : 1) * 2.5 * dt)) { c.gone = 1; const v = cartVal(c); S.today.theft = r2(S.today.theft + v); HOOK.toast(`Il ladro è scappato con merce per ${eur(v)}`, "bad"); }
      break;
    }
    case "held": if ((c.t -= dt) <= 0) { c.st = "out"; c.fast = 0; leave(c); } break;
    case "out": if (advance(c, sp * (c.fast ? 1.5 : 1.1))) c.gone = 1; break;
  }
}
const cartVal = c => r2(c.cart.reduce((a, [p, b]) => a + bq(b) * PR[p].cost, 0));
function say(a, k, p, t = 1.4) { a.say = { k, p, t }; }
function grab(c, g) {
  const o = S.obj.find(k => k.id === g.o), k = o && o.slots[g.s]; if (!k || !k.p) return;
  const p = k.p, n = bq(k.b);
  if (!n) { say(c, "no", p); c.sat -= 9; if (!c.thief) S.asked[p] = (S.asked[p] || 0) + 1; return; }
  if (c.thief) { const q = Math.min(n, rint(3, 7)); c.cart.push([p, btake(k.b, q)]); o.v = (o.v || 0) + 1; c.bad = 1; spot(c); return; }
  const r = sellPrice(p) / PR[p].price, off = offerOf(p);
  if (Math.random() > clamp(1.02 - (r - 1) * 1.9, .03, 1)) { say(c, "caro", p); c.sat -= 5; return; }
  let q = 1 + (Math.random() < .75 ? 1 : 0) + (Math.random() < .55 ? 1 : 0) + (Math.random() < .3 ? 1 : 0) + (PR[p].price < 2.2 && Math.random() < .5 ? rint(1, 3) : 0) + (off ? rint(0, 1 + Math.round(off / 20)) : 0);
  q = Math.min(q, n); c.cart.push([p, btake(k.b, q)]); c.sat += off ? 4 : 2; if (r < .92) c.sat += 1.5; if (r > 1.12) c.sat -= 3;
  o.v = (o.v || 0) + 1; R.heat[o.id] = (R.heat[o.id] || 0) + q;
  const sp_ = slotPos(o, g.s); fx("take", sp_[0], sp_[1], { h: 1.1, p, q, c: c.id });
  if (Math.random() < .035) addDirt(c.x, c.y);
  const near = S.dirt.filter(d => Math.hypot(d.x - c.x, d.y - c.y) < 2).length; c.sat -= near * 1.2;
}
function addDirt(x, y) { if (S.dirt.length < 24) S.dirt.push({ id: S.nid++, x: Math.round(x) + rnd(-.25, .25), y: Math.round(y) + rnd(-.2, .2), k: rint(0, 2) }); }
function joinTill(c) {
  const ts = S.obj.filter(isTill); if (!ts.length) { c.sat -= 40; say(c, "mad", null, 3); for (const [p, b] of c.cart) toWh(p, b); c.cart = []; S.today.lost++; bye(c); return leave(c); }
  const ok = ts.filter(tillStaffed), t = (ok.length ? ok : ts).map(o => [o, tq(o.id).q.length + (o.t === "aut" ? .8 : 0)]).sort((a, b) => a[1] - b[1])[0][0];
  c.st = "queue"; c.till = t.id; tq(t.id).q.push(c); c.path = [];
}
const tq = id => R.till[id] || (R.till[id] = { q: [], t: 0, n: 0 });
function tillStaffed(o) { if (!o) return false; if (o.t === "aut") return true; return !!cashierAt(o); }
const cashierAt = o => S.staff.find(a => a.task && a.task.k === "cash" && a.task.o === o.id && a.task.on);
function updTill(o, dt) {
  const T_ = tq(o.id), c = T_.q[0]; if (!c || !c.ready) return;
  const a = o.t === "aut" ? null : cashierAt(o); if (o.t !== "aut" && !a) return;
  const sp = a ? (.55 + a.st.vel * .09) * eff(a) : .5;
  const items = c.cart.reduce((s, x) => s + bq(x[1]), 0), per = .15, tot = 1 + items * per;
  T_.t += dt * sp; const n = Math.floor(T_.t / per); if (n > T_.n && n <= items) { T_.n = n; T_.fl = .15; HOOK.sound("beep"); }
  if (T_.t < tot) return;
  let sum = 0, cost = 0;
  for (const [p, b] of c.cart) { const q = bq(b); sum += q * sellPrice(p); cost += q * PR[p].cost; S.soldToday[p] = (S.soldToday[p] || 0) + q; }
  sum = r2(sum); pay("sales", sum); S.today.cogs = r2((S.today.cogs || 0) + cost); S.today.served++; S.stats.served++;
  if (a) {
    c.sat += (a.st.cor - 4.5) * 2.2; gain(a, "vel", "cor", "pre");
    if (Math.random() < (10 - a.st.pre) * .0045) { const e = r2(sum * rnd(.1, .35)); pay("err", e); a.err++; fx("txt", o.x + .5, o.y + 1.5, { h: 1.9, s: "Errore −" + eur(e), c: "#d7263d", l: 2 }); }
  } else c.sat -= 1;
  fx("txt", o.x + 1.5, o.y + 1, { h: 1.7, s: "+" + eur(sum), c: "#157a3a", l: 1.7 }); HOOK.sound("cash");
  T_.q.shift(); T_.t = 0; T_.n = 0; c.paid = 1; if (c.sat >= 78) say(c, "happy", null, 1.8); bye(c); leave(c);
}

// ---------- ladri ----------
function spot(c) { // qualcuno se ne accorge?
  for (const a of S.staff) if (a.role === "guardia" && !busyManual(a)) {
    const d = Math.hypot(a.x - c.x, a.y - c.y), range = S.sec.cam ? 99 : 2.5 + a.st.vig * .7;
    if (d < range && Math.random() < .25 + a.st.vig * .07) { say(a, "alert", null, 1.5); setTask(a, { k: "chase", c: c.id }); c.seen = 1; return flee(c); }
  }
}
function flee(c) {
  if (c.st === "flee") return; c.st = "flee"; c.go = null;
  if (!c.cart.length) { c.st = "shop"; c.thief = false; return leave(c); }
  exitPath(c);
  HOOK.sound("alarm"); HOOK.thief(c);
}
function stopThief(cid) { // comando del giocatore: parte chi è più vicino
  const c = R.cust.find(k => k.id === cid); if (!c || c.st !== "flee") return false;
  const a = S.staff.filter(s => !(s.task && s.task.k === "cash" && !s.boss) && !(s.task && s.task.k === "chase")).sort((p, q) => dist(p, c) - (p.role === "guardia" ? 4 : 0) - dist(q, c) + (q.role === "guardia" ? 4 : 0))[0];
  if (!a) return false; setTask(a, { k: "chase", c: cid, run: 1 }); return true;
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---------- dipendenti ----------
const eff = a => (.72 + .28 * clamp(a.en / 45, 0, 1)) * (.8 + .2 * clamp(a.mor / 65, 0, 1.2));
const walk = a => (2.0 + a.st.vel * .13) * eff(a);
const carryCap = a => Math.round(16 + a.st.res * 2.4);
const busyManual = a => a.task && a.task.m;
const INDEF = { cash: 1, patrol: 1 };
function gain(a, ...ks) { a.xp += 1; a.done++; for (const k of ks) a.st[k] = Math.min(10, a.st[k] + .0011 * (1.2 - a.st[k] / 10)); }
function dropCarry(a) { if (a.carry) { toWh(a.carry.p, a.carry.b); a.carry = null; } }
function setTask(a, t) { if (a.task && a.task.k !== "cash") dropCarry(a); a.task = t; a.path = []; }
// Ordine diretto. `add` lo mette in coda, altrimenti parte subito.
function order(a, t, add) {
  t.m = 1;
  if (a.task && a.task.m && !INDEF[a.task.k] && add !== false) { if (a.queue.length < 6) a.queue.push(t); else return false; }
  else setTask(a, t);
  if (t.k === "cash") a.post = t.o;
  return true;
}
const TASKN = {
  stock: t => { const o = S.obj.find(k => k.id === t.o), p = o && o.slots[t.s].p; return p ? "Rifornisce " + PR[p].n.toLowerCase() : "Rifornisce"; },
  unload: () => "Sistema la consegna", cash: t => t.on ? "Alla cassa " + tillNo(t.o) : "Va alla cassa " + tillNo(t.o), clean: () => "Pulisce", patrol: () => "Pattuglia", chase: () => "Insegue il ladro!", rest: () => "In pausa", goto: () => "Si sposta"
};
const tillNo = id => S.obj.filter(isTill).findIndex(o => o.id === id) + 1;
const taskName = t => t ? TASKN[t.k](t) : "Libero";
const taken = (k, f) => S.staff.some(a => (a.task && a.task.k === k && f(a.task)) || a.queue.some(t => t.k === k && f(t)));
function hasSpace(pid) { const c = isCold(pid); return poolUsed(c) < poolCap(c); }

function wantStock() { // scaffale più urgente da riempire
  let best = null, bs = 0;
  for (const o of S.obj) if (o.slots) o.slots.forEach((k, i) => {
    if (!k.p || !(whQty(k.p) + dockQty(k.p))) return;
    const f = bq(k.b) / PR[k.p].cap; if (f > .72) return;
    if (taken("stock", t => t.o === o.id && t.s === i)) return;
    const s = (1 - f) * (1 + PR[k.p].pop / 14) + (f < .2 ? .8 : 0); if (s > bs) { bs = s; best = { k: "stock", o: o.id, s: i }; }
  });
  return best;
}
function wantUnload() {
  const p = Object.keys(S.dock).sort((a, b) => isCold(b) - isCold(a)).find(p => dockQty(p) > 0 && hasSpace(p) && !taken("unload", t => t.p === p));
  return p ? { k: "unload", p } : null;
}
const wantClean = () => { const d = S.dirt.find(d => !taken("clean", t => t.d === d.id)); return d ? { k: "clean", d: d.id } : null; };
function wantCash(a) {
  if (!(S.open || R.cust.some(c => c.st !== "out"))) return null;
  const free = S.obj.filter(o => o.t === "cas" && !taken("cash", t => t.o === o.id));
  if (!free.length) return null;
  const o = free.find(o => o.id === a.post) || free.sort((p, q) => tq(q.id).q.length - tq(p.id).q.length)[0];
  return { k: "cash", o: o.id };
}
function queueTot() { let n = 0; for (const id in R.till) n += R.till[id].q.length; return n; }
function autoTask(a) {
  if (a.en < 14) return { k: "rest" };
  const st = () => wantStock(), un = () => wantUnload(), cl = () => wantClean();
  const late = S.min > CLOSE_AT - 60; if (late && (a.role === "scaffalista" || a.role === "magazziniere" || (a.boss && !queueTot()))) { const u = un(); if (u && isCold(u.p)) return u; }
  switch (a.role) {
    case "cassiere": {
      const staffed = S.staff.filter(s => s.task && s.task.k === "cash").length;
      const w = (staffed === 0 || queueTot() > staffed * 2 || a.post) ? wantCash(a) : null;
      return w || st() || un() || cl();
    }
    case "scaffalista": return st() || un() || (S.staff.some(s => s.role === "pulizie") ? null : cl());
    case "magazziniere": return un() || st();
    case "pulizie": return cl() || (S.staff.some(s => s.role === "scaffalista") ? null : st());
    case "guardia": return { k: "patrol" };
    default: { // il responsabile copre ciò che manca
      const cs = S.staff.filter(s => s.role === "cassiere"), atTill = S.staff.some(s => s !== a && s.task && s.task.k === "cash");
      if (!atTill && queueTot() > 0) return wantCash(a);
      if (!cs.length && R.cust.filter(c => c.st === "shop").length > 5) { const w = wantCash(a); if (w && queueTot() > 0) return w; }
      if (queueTot() > 6) { const w = wantCash(a); if (w) return w; }
      return st() || un() || cl();
    }
  }
}
function tick(t, dt) { t.t = (t.t || 0) - dt; return t.t <= 0; }
const DO = {
  stock(a, t, dt) {
    const o = S.obj.find(k => k.id === t.o), k = o && o.slots && o.slots[t.s]; if (!k || !k.p) return dropCarry(a), true;
    if (a.carry && a.carry.p !== k.p) dropCarry(a);
    const p = k.p, room = PR[p].cap - bq(k.b);
    if (!a.carry) {
      const src = dockQty(p) ? "dock" : "wh", av = src === "dock" ? dockQty(p) : whQty(p);
      if (!av || room <= 0) { if (t.m && !av) say(a, "no", p, 2.5); return true; }
      const s = src === "dock" ? [2, 3] : rackSpot(p);
      if (goTo(a, s[0], s[1], walk(a) * dt)) {
        a.dir = s[2] ?? 1; if (!t.w) { t.w = 1; t.t = .8; }
        if (tick(t, dt * (.6 + a.st.vel * .08))) { t.w = 0; a.carry = { p, b: btake(S[src][p], Math.min(room, carryCap(a), av)) }; if (!bq(S[src][p])) delete S[src][p]; }
      }
      return a.stuck ? (a.stuck = false, true) : false;
    }
    const fr = slotSpot(o, t.s); if (goTo(a, fr[0], fr[1], walk(a) * .93 * dt)) {
      a.dir = FACE[rot(o)]; if (!t.w) { t.w = 1; t.t = .7 + bq(a.carry.b) * .05; }
      if (tick(t, dt * (.55 + a.st.vel * .09) * eff(a))) {
        t.w = 0;
        if (Math.random() < (10 - a.st.pre) * .006) { const l = bq(btake(a.carry.b, rint(1, 3))); S.today.waste = r2(S.today.waste + l * PR[p].cost); a.err++; addDirt(a.x, a.y); fx("txt", a.x + .5, a.y + .5, { h: 1.8, s: "Ops! −" + l, c: "#d7263d", l: 1.8 }); }
        const put = btake(a.carry.b, PR[p].cap - bq(k.b)), n = bq(put); badd(k.b, put); o.v = (o.v || 0) + 1; dropCarry(a);
        const sp_ = slotPos(o, t.s); fx("txt", sp_[0], sp_[1], { h: 1.8, s: "+" + n, c: "#1f5fae", l: 1.2 }); gain(a, "vel", "pre", "res"); return true;
      }
    }
    return a.stuck ? (a.stuck = false, dropCarry(a), true) : false;
  },
  unload(a, t, dt) {
    if (!a.carry) {
      if (!dockQty(t.p) || !hasSpace(t.p)) { const w = t.m ? wantUnload() : null; if (w) { t.p = w.p; return false; } return true; }
      if (goTo(a, 2, 3, walk(a) * dt)) { a.dir = 1; if (!t.w) { t.w = 1; t.t = .7; } if (tick(t, dt * (.6 + a.st.vel * .08))) { t.w = 0; const c = isCold(t.p); a.carry = { p: t.p, b: btake(S.dock[t.p], Math.min(carryCap(a) * 2, poolCap(c) - poolUsed(c))) }; if (!dockQty(t.p)) delete S.dock[t.p]; } }
      return false;
    }
    const s = rackSpot(t.p);
    if (goTo(a, s[0], s[1], walk(a) * .93 * dt)) { a.dir = s[2]; if (!t.w) { t.w = 1; t.t = .8; } if (tick(t, dt * (.6 + a.st.vel * .08))) { t.w = 0; dropCarry(a); gain(a, "vel", "res"); if (!t.m) return true; const w = wantUnload(); if (!w) return true; t.p = w.p; } }
    return false;
  },
  cash(a, t, dt) {
    const o = S.obj.find(k => k.id === t.o); if (!o) return true;
    if (goTo(a, o.x, o.y + 1, walk(a) * dt)) { t.on = 1; a.dir = 2; }
    const q = tq(o.id).q.length;
    if (!S.open && !R.cust.some(c => c.st === "shop" || c.st === "queue" || c.st === "in")) return true;
    if (!q && a.en < 14) return true;
    if (!t.m && t.on) { // cassa vuota: chi è in automatico torna utile altrove
      t.idle = q ? 0 : (t.idle || 0) + dt;
      if (a.boss && t.idle > (S.staff.some(s => s.role === "cassiere") ? 1 : 7)) return true;
      if (a.role === "cassiere" && t.idle > 9 && S.staff.filter(s => s.task && s.task.k === "cash").length > 1 && a.post !== o.id) return true;
    }
    if (a.stuck) { a.stuck = false; return true; }
    return false;
  },
  clean(a, t, dt) {
    const d = S.dirt.find(k => k.id === t.d); if (!d) return true;
    const s = nearestFree(d.x, d.y);
    if (goTo(a, s[0], s[1], walk(a) * dt)) { if (!t.w) { t.w = 1; t.t = 2.6; } a.dir = Math.floor(R.t * 3) % 2 ? 1 : 2; if (tick(t, dt * (.4 + (a.st.vel + a.st.pre) * .06) * (a.role === "pulizie" ? 1.6 : 1))) { S.dirt = S.dirt.filter(k => k !== d); gain(a, "vel", "pre"); return true; } }
    return a.stuck ? (a.stuck = false, true) : false;
  },
  patrol(a, t, dt) {
    if (!t.g) { let g; for (let i = 0; i < 20 && !g; i++) { const b = storeBox(), x = rint(b.x0, b.x1), y = rint(YT(), b.y1); if (inStore(x, y) && freeAt(R.G, x, y)) g = [x, y]; } t.g = g || [1, YB() - 1]; t.t = rnd(.5, 1.6); }
    if (goTo(a, t.g[0], t.g[1], walk(a) * .55 * dt) && tick(t, dt)) t.g = null;
    if (a.stuck) { a.stuck = false; t.g = null; }
    return a.en < 14;
  },
  chase(a, t, dt) {
    const c = R.cust.find(k => k.id === t.c); if (!c || c.st !== "flee") return true;
    if (dist(a, c) < .95) {
      const v = cartVal(c); for (const [p, b] of c.cart) toWh(p, b); c.cart = []; c.st = "held"; c.t = 1.6; c.path = []; c.mv = false; S.stats.caught++; S.rep = Math.min(100, S.rep + .6); gain(a, "vig", "vel"); a.st.vig = Math.min(10, a.st.vig + .05);
      say(a, "ok", null, 2.5); fx("txt", c.x + .5, c.y + .5, { h: 1.9, s: "Fermato!", c: "#157a3a", l: 2 }); HOOK.sound("goal"); HOOK.toast(`${a.boss ? "Hai" : a.name.split(" ")[0] + " ha"} fermato il ladro: merce per ${eur(v)} recuperata`, "good"); return true;
    }
    const sp = (3.0 + a.st.vel * .1) * dt * (t.run ? 1.15 : 1);
    if (c.y > YB() - .5 && a.y > YB() - 1.2) { const l = dist(a, c); a.x += (c.x - a.x) / l * sp; a.y += (c.y - a.y) / l * sp; a.mv = true; a.ph += sp * .6; a.dir = Math.abs(c.x - a.x) > Math.abs(c.y - a.y) ? (c.x > a.x ? 2 : 1) : c.y > a.y ? 0 : 3; if (a.x < -5 || a.x > 10) { a.path = []; return true; } }
    else { t.r = (t.r || 0) - dt; if (t.r <= 0) { t.r = .35; const n = c.y > YB() - .5 ? [DOOR_E[0], YB() + 1] : nearestFree(c.x, c.y); setPath(a, n[0], n[1]); } advance(a, sp); }
    return false;
  },
  rest(a, t, dt) {
    const i = S.staff.indexOf(a) % 4, s = [WW() - 2 + (i % 2), 2 + (i >> 1)];
    if (goTo(a, s[0], s[1], walk(a) * dt)) { a.dir = 0; t.on = 1; a.en = Math.min(100, a.en + dt * 4.2); a.mor = Math.min(100, a.mor + dt * .05); }
    return a.stuck ? (a.stuck = false, true) : a.en >= 92;
  },
  goto(a, t, dt) { if (goTo(a, t.x, t.y, walk(a) * dt)) { if (!t.w) { t.w = 1; t.t = 2.5; } return tick(t, dt); } return a.stuck ? (a.stuck = false, true) : false; }
};
function rackSpot(pid) { const o = S.obj.filter(k => k.t === (isCold(pid) ? "cel" : "rac")); if (!o.length) return [4, WH - 1, 3]; const k = o[pid.charCodeAt(0) % o.length]; return [...frontCells(k)[pid.length % 2], FACE[rot(k)]]; }
function updStaff(a, dt) {
  if (a.say && (a.say.t -= dt) <= 0) a.say = null;
  a.mv = false;
  if (a.y > YB() - .5 && !(a.task && a.task.k === "chase")) { // è fuori: prima rientra
    if (!a.back) { a.back = 1; a.path = [[clamp(Math.round(a.x), DOOR_E[0], DOOR_E[1]), a.y], [DOOR_E[0], YB() - 1]]; }
    advance(a, walk(a) * dt); if (a.path.length) return;
  }
  a.back = 0;
  if (!a.task) {
    if (a.queue.length) a.task = a.queue.shift();
    else if (a.auto && (a.cd -= dt) <= 0) { a.task = autoTask(a); a.cd = .5; if (a.task) a.path = []; }
    else if (!a.auto && a.en < 5) a.task = { k: "rest" };
  }
  if (a.task) {
    if (a.task.k !== "rest") a.en = Math.max(0, a.en - dt * 100 / (150 + a.st.res * 22));
    if (DO[a.task.k](a, a.task, dt)) { if (a.carry) dropCarry(a); a.task = null; a.cd = 0; }
    if (a.en < 15) a.mor = Math.max(5, a.mor - dt * .06);
  } else {
    a.en = Math.min(100, a.en + dt * .4);
  }
}

// ---------- ordini ----------
function placeOrder(items, sup, auto) {
  const su = SUPPLIERS[sup], it = {}; let cost = 0, n = 0;
  for (const p in items) if (items[p] > 0) { it[p] = items[p]; n += items[p]; cost += items[p] * PR[p].cost * su.mul; }
  cost = r2(cost); if (!n) return { err: "L'ordine è vuoto" };
  if (cost > S.money) return { err: "Non hai abbastanza soldi" };
  let day = S.day, min = S.min + (su.h || 0) * 60;
  if (sup === "eco" || min > DAY_END - 30) { day++; min = DAY_START + 8; }
  pay("goods", cost); S.orders.push({ id: S.nid++, items: it, n, cost, sup, day, min }); S.stats.orders++;
  if (!auto) HOOK.sound("ok");
  return { cost, n, day, min };
}
function autoOrder() {
  const it = {}; let cost = 0; const free = c => poolCap(c) * 1.15 - poolUsed(c) - poolUsed(c, "dock") - poolIncoming(c), sp = { true: free(true), false: free(false) };
  const ps = carried(S).filter(p => totalQty(p) < Math.max(shelfCap(p) * .75, avgSales(p) * .85)).sort((a, b) => totalQty(a) / shelfCap(a) - totalQty(b) / shelfCap(b));
  const lateCold = S.auto.sup !== "eco" && S.min + SUPPLIERS[S.auto.sup].h * 60 > CLOSE_AT - 60 && S.min + SUPPLIERS[S.auto.sup].h * 60 <= DAY_END - 30;
  for (const p of ps) { if (lateCold && isCold(p)) continue; const room = sp[isCold(p)] + (shelfCap(p) - shelfQty(p)); let q = Math.min(suggested(p), Math.floor(room / PR[p].cs) * PR[p].cs); if (q <= 0) continue; const c = q * PR[p].cost * SUPPLIERS[S.auto.sup].mul; if (S.money - cost - c < S.auto.reserve) continue; it[p] = q; cost += c; sp[isCold(p)] -= q; }
  if (Object.keys(it).length) { const r = placeOrder(it, S.auto.sup, true); if (!r.err) HOOK.toast(`Ordine automatico: ${r.n} pezzi, ${eur(r.cost)}`); }
}
function updOrders(dt) {
  if (R.truck) { const t = R.truck; t.t += dt; if (t.t > 2.4 && !t.done) { t.done = 1; for (const o of t.o) { for (const p in o.items) { if (!S.dock[p]) S.dock[p] = []; badd(S.dock[p], [[o.items[p], expOf(p)]]); } HOOK.toast(`Consegna arrivata: ${o.n} pezzi da sistemare`, "good"); } HOOK.sound("truck"); } if (t.t > 6) R.truck = null; return; }
  const due = S.orders.filter(o => o.day < S.day || (o.day === S.day && o.min <= S.min));
  if (due.length) { S.orders = S.orders.filter(o => !due.includes(o)); R.truck = { t: 0, o: due }; }
}

// ---------- personale ----------
const acceptProb = (c, wage, trial) => clamp(1 + (wage / c.ask - 1) * 3.6 - (trial ? .12 : 0) + (S.rep - 50) / 400, .02, 1);
function hire(c, wage, trial) {
  if (Math.random() > acceptProb(c, wage, trial)) { c.no++; if (c.no >= 2) { S.cands = S.cands.filter(k => k !== c); return "gone"; } c.ask = Math.round(c.ask * 1.02); return "no"; }
  S.cands = S.cands.filter(k => k !== c); c.fair = c.ask; delete c.ask; delete c.no; c.wage = wage; c.trial = !!trial; c.hired = S.day; c.mor = clamp(74 + (wage / c.fair - 1) * 120 + (trial ? -6 : 4), 40, 95);
  prepAgent(c, S.staff.length); [c.x, c.y] = [DOOR_E[0], YB() - 1]; S.staff.push(c); return "ok";
}
function fireCost(a) {
  const d = Math.max(0, S.day - a.hired), rows = [];
  if (a.trial && d < 7) { rows.push(["Ultima giornata", a.wage]); return { rows, tot: a.wage, risk: 0, amt: 0, deal: 0, trial: true }; }
  const n = Math.min(15, Math.round(5 + d * .3));
  rows.push([`Preavviso (${n} giorni)`, a.wage * n], ["TFR maturato", Math.round(a.wage * (d + 2) * .08)], ["Ferie non godute", Math.round(a.wage * Math.min(10, d * .09 + .5))], ["Ticket di licenziamento", 280]);
  const tot = rows.reduce((s, r) => s + r[1], 0), good = Object.values(a.st).reduce((x, y) => x + y, 0) / 5;
  const risk = clamp(.18 + (good - 5) * .05 + Math.min(.12, d * .006) - Math.min(.2, a.err * .012), .05, .5);
  return { rows, tot, risk, amt: Math.round(a.wage * 24), deal: Math.round(tot * 1.25) };
}
function fire(a, how) {
  const f = fireCost(a); dropCarry(a); pay("fire", how === "deal" ? f.deal : f.tot);
  if (how !== "deal" && Math.random() < f.risk) S.disputes.push({ day: S.day + rint(2, 4), amt: f.amt, name: a.name });
  S.staff = S.staff.filter(k => k !== a); for (const s of S.staff) if (!s.boss) s.mor = clamp(s.mor - (f.trial ? 2 : how === "deal" ? 4 : 9), 5, 100);
}
const trainCost = a => 180 + Math.round(Object.values(a.st).reduce((x, y) => x + y, 0) * 9);
function train(a, k) { const c = trainCost(a); if (c > S.money || a.trainDay === S.day) return false; pay("staff", c); a.st[k] = Math.min(10, r2(a.st[k] + rnd(.6, 1.1))); a.trainDay = S.day; a.mor = Math.min(100, a.mor + 4); return true; }

// ---------- negozio ----------
function nearSpot(t, x0, y0, r = 0) { // il posto valido più vicino a quello voluto
  const c = [], put = (x, y) => c.push([Math.abs(x - x0) + Math.abs(y - y0), x, y]);
  if (FURN[t].zone === "m") for (let y = 0; y < WH; y++) for (let x = 0; x < S.ww; x++) put(x, y); else eachCell((x, y) => { put(x, y); if (isTill({ t })) put(x - 1, y); });
  for (const [, x, y] of c.sort((a, b) => a[0] - b[0])) if (!placeError(t, x, y, undefined, r)) return [x, y]; return null;
}
function sellObj(o) { if (o.slots) for (const k of o.slots) if (k.p) toWh(k.p, k.b); S.obj = S.obj.filter(k => k !== o); pay("sell", Math.round(FURN[o.t].cost * .5)); relayout(); }
function assign(o, i, pid) { const k = o.slots[i]; if (k.p && bq(k.b)) toWh(k.p, k.b); k.p = pid; k.b = []; o.v = (o.v || 0) + 1; }
// Corsie: ogni fila di scaffali ha il suo numero
const aisleKey = o => rot(o) % 2 ? "x" + o.x : "y" + o.y;
function aisles() { const l = S.obj.filter(o => o.slots && o.t !== "iso"), m = {}; let n = 0; for (const o of l.sort((a, b) => rot(a) % 2 - rot(b) % 2 || (rot(a) % 2 ? a.x - b.x : a.y - b.y))) { const k = aisleKey(o); if (!m[k]) m[k] = ++n; } return m; }
const aisleOf = o => aisles()[aisleKey(o)];

// ---------- tempo ----------
function setOpen(v) { S.open = v; HOOK.sound("ok"); }
function step(dt) {
  R.t += dt;
  const prev = S.min, idle = !S.open && !R.cust.length && S.min >= CLOSE_AT;
  S.min += dt * MIN_PER_SEC * (idle ? 1.6 : 1);
  if (S.autoOpen && prev < OPEN_AT && S.min >= OPEN_AT && !S.open) { S.open = true; HOOK.toast("Il negozio è aperto"); }
  if (S.min >= CLOSE_AT && S.open) { S.open = false; HOOK.toast("Chiusura: si servono gli ultimi clienti"); }
  if (S.open && (R.spawn -= dt) <= 0) {
    const h = clamp(Math.floor((S.min - 480) / 60), 0, 11), rate = customersPerDay() / 300 * HOURF[h];
    R.spawn = clamp(-Math.log(1 - Math.random()) / rate, .25, 25);
    if (R.cust.length < 60 && S.min < CLOSE_AT - 20) spawnCust();
  }
  updOrders(dt);
  for (const o of S.obj) if (isTill(o)) { const q = tq(o.id); if (q.fl > 0) q.fl -= dt; updTill(o, dt); }
  for (const c of R.cust) updCust(c, dt);
  R.cust = R.cust.filter(c => !c.gone);
  for (const a of S.staff) updStaff(a, dt);
  for (const f of R.fx) f.t += dt; R.fx = R.fx.filter(f => f.t < f.l);
  for (const k in R.heat) { R.heat[k] *= Math.exp(-dt / 45); if (R.heat[k] < .05) delete R.heat[k]; }
  if ((R.hourChk -= dt) <= 0) {
    R.hourChk = 20; if (S.auto.on && S.min < CLOSE_AT + 40) autoOrder();
    for (const g of GOALS) if (!S.goals[g.id] && g.f(S)) { S.goals[g.id] = S.day; pay("goal", g.r); HOOK.sound("goal"); HOOK.toast(`Obiettivo raggiunto: ${g.n}. Premio ${eur(g.r)}`, "good"); }
  }
  if (S.min >= DAY_END && (S.min > DAY_END + 90 || !R.cust.some(c => c.st !== "out"))) endDay();
}
function endDay() {
  for (const c of R.cust) for (const [p, b] of c.cart) if (!c.paid) toWh(p, b);
  R.cust = []; R.till = {}; R.fx = []; for (const a of S.staff) { dropCarry(a); a.task = null; a.queue = []; a.path = []; }
  if (R.truck && !R.truck.done) { S.orders.push(...R.truck.o); } R.truck = null;
  const T0 = S.today, notes = [];
  pay("wages", wagesTotal()); pay("rent", rent()); pay("energy", energyCost());
  if (S.loan) { pay("loanOut", S.loan.rate); S.loan.left = r2(S.loan.left - S.loan.rate); if (S.loan.left <= 0) { S.loan = null; notes.push("Hai finito di pagare il prestito."); } }
  // merce fresca rimasta fuori dal frigo e scadenze
  let w = 0, wn = 0;
  for (const p in S.dock) if (isCold(p)) { const q = bq(S.dock[p]); w += q * PR[p].cost; wn += q; delete S.dock[p]; }
  if (wn) notes.push(`${wn} pezzi freschi sono rimasti fuori dalla cella e si sono rovinati.`);
  let en = 0; const cut = (b, p) => b.filter(x => { if (x[1] <= S.day) { w += x[0] * PR[p].cost; en += x[0]; return false; } return true; });
  for (const o of S.obj) if (o.slots) for (const k of o.slots) if (k.p) { k.b = cut(k.b, k.p); o.v = (o.v || 0) + 1; }
  for (const src of [S.wh, S.dock]) for (const p in src) { src[p] = cut(src[p], p); if (!src[p].length) delete src[p]; }
  if (en) notes.push(`${en} pezzi scaduti sono stati buttati.`);
  T0.waste = r2(T0.waste + w);
  for (const d of S.disputes.filter(d => d.day <= S.day)) { pay("fire", d.amt); notes.push(`${d.name} ha vinto la vertenza: paghi ${eur(d.amt)}.`); }
  S.disputes = S.disputes.filter(d => d.day > S.day);
  for (const a of S.staff.slice()) if (!a.boss) {
    const fair = a.fair || a.wage, need = fair * (1 + a.xp * .00012); a.mor = clamp(a.mor + (a.wage / need - .97) * 26 + (62 - a.mor) * .05, 3, 100);
    if (a.trial && S.day - a.hired >= 6) { a.trial = false; notes.push(`${a.name} ha finito la prova: ora ha un contratto a tempo indeterminato.`); }
    if (a.mor < 22 && Math.random() < .35) { S.staff = S.staff.filter(k => k !== a); notes.push(`${a.name} si è dimesso: il morale era troppo basso.`.replace("si è dimesso", "ha dato le dimissioni")); }
    a.en = 100;
  } else a.en = 100;
  for (const p of new Set([...carried(S), ...Object.keys(S.soldToday)])) { const h = S.sales[p] || (S.sales[p] = []); h.push(S.soldToday[p] || 0); if (h.length > 14) h.shift(); }
  const top = Object.entries(S.soldToday).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const inc = Object.keys(CATS).filter(k => CATS[k][1] > 0).reduce((s, k) => s + (T0[k] || 0), 0), out = Object.keys(CATS).filter(k => CATS[k][1] < 0).reduce((s, k) => s + (T0[k] || 0), 0);
  const rec = Object.assign({ day: S.day, net: r2(inc - out), rep: Math.round(S.rep), money: S.money }, T0);
  rec.op = r2(T0.sales - (T0.cogs || 0) - (T0.wages || 0) - T0.rent - T0.energy - (T0.ads || 0) - (T0.err || 0) - T0.theft - T0.waste);
  S.led.push(rec); if (S.led.length > 60) S.led.shift();
  S.day++; S.min = DAY_START; S.open = false; S.today = newDay(); S.soldToday = {};
  for (const p in S.asked) { S.asked[p] = Math.floor(S.asked[p] * .6); if (!S.asked[p]) delete S.asked[p]; }
  for (const p in S.offers) if (S.offers[p].until < S.day) delete S.offers[p];
  S.ads = S.ads.filter(a => a.until >= S.day);
  newCands(); S.staff.forEach(prepAgent); R.heat = {}; R.hourChk = 1;
  HOOK.dayEnd(rec, notes, top);
}

// ---------- avvisi ----------
function alerts() {
  const out = [];
  const empty = [], low = [];
  for (const p of carried(S)) { const q = totalQty(p); if (!q) empty.push(p); else if (!whQty(p) && !dockQty(p) && !incoming(p) && shelfQty(p) < shelfCap(p) * .3) low.push(p); }
  if (empty.length) out.push({ k: "bad", t: empty.length === 1 ? `${PR[empty[0]].n}: finito, da ordinare` : `${empty.length} prodotti finiti, da ordinare`, go: "ordini" });
  else if (low.length) out.push({ k: "warn", t: low.length === 1 ? `${PR[low[0]].n} sta per finire` : `${low.length} prodotti stanno per finire`, go: "ordini" });
  const fs = S.obj.flatMap(o => (o.slots || []).filter(k => !k.p)).length; if (fs) out.push({ k: "warn", t: fs === 1 ? "1 posto libero sugli scaffali" : `${fs} posti liberi sugli scaffali`, go: "liberi" });
  if (S.open && !S.obj.some(tillStaffed) && queueTot() > 1) out.push({ k: "bad", t: "Clienti in fila e nessuno in cassa", go: "assumi" });
  else if (queueTot() > 7) out.push({ k: "warn", t: "File lunghe: serve un'altra cassa", go: "assumi" });
  for (const c of [false, true]) if (poolUsed(c, "dock") && poolUsed(c) >= poolCap(c)) out.push({ k: "bad", t: c ? "Cella frigo piena: la merce fresca si rovina" : "Scaffalature piene in magazzino", go: "arredi" });
  if (S.dirt.length > 7) out.push({ k: "warn", t: "Il pavimento è sporco", go: "staff" });
  const sad = S.staff.filter(a => !a.boss && a.mor < 32); if (sad.length) out.push({ k: "warn", t: `${sad[0].name.split(" ")[0]} è scontento e potrebbe andarsene`.replace("scontento", "di cattivo umore"), go: "staff" });
  if (S.money < 0) out.push({ k: "bad", t: "Sei in rosso: controlla i conti", go: "conti" });
  return out;
}

// ---------- salvataggio ----------
const eur = v => { const a = Math.abs(v), s = a >= 1000 ? Math.round(a).toLocaleString("it-IT", { useGrouping: "always" }) : a.toLocaleString("it-IT", { minimumFractionDigits: a % 1 ? 2 : 0, maximumFractionDigits: 2 }); return (v < 0 ? "−" : "") + s + " €"; };
function serialize() {
  const c = JSON.parse(JSON.stringify(S, (k, v) => (k === "v" && typeof v === "number" && v !== SAVE_V) ? undefined : v));
  c.v = SAVE_V; c.savedAt = Date.now();
  for (const a of c.staff) { if (a.carry) { if (!c.wh[a.carry.p]) c.wh[a.carry.p] = []; badd(c.wh[a.carry.p], a.carry.b); } for (const k of ["task", "queue", "path", "carry", "say", "mv", "ph", "cd", "stuck", "back"]) delete a[k]; }
  for (const o of c.obj) delete o.v;
  for (const k of R.cust) if (!k.paid && k.st !== "held") for (const [p, b] of k.cart) { if (!c.wh[p]) c.wh[p] = []; badd(c.wh[p], JSON.parse(JSON.stringify(b))); }
  if (R.truck && !R.truck.done) c.orders.push(...R.truck.o);
  return JSON.stringify(c);
}
// Le versioni nuove devono sempre aprire i salvataggi vecchi: qui si aggiungono i campi mancanti.
function migrate(o) {
  if (!o.map) { // versione 1: il negozio era un rettangolo che dipendeva dal livello, con l'altezza 12 o 13 al primo
    const l = LEVELS[o.level || 0], low = Math.max(...o.obj.map(k => k.y + (k.t === "cas" || k.t === "aut" ? 1 : 0))), h = o.level ? l.h : 12, yb = Math.max(WH + 1 + h, low + 2);
    o.street = Math.max(27, yb + 3); o.ww = l.w; o.map = rectMap(blankMap(o.street - 1 - WH - 1 + 1), 0, WH + 1, l.w - 1, yb - 1, "1");
    o.lots = BANDS.filter(b => b.x < l.w && b.x >= 0).flatMap(b => yb > BACK_H ? [b.k + "b", b.k + "f"] : [b.k + "b"]);
  }
  const cur = S, run = R; newGame({}); const def = S; S = cur; R = run;
  for (const k in def) if (o[k] === undefined && !["obj", "staff"].includes(k)) o[k] = def[k];
  for (const k of ["style", "auto", "stats"]) o[k] = Object.assign({}, def[k], o[k]);
  o.uni = Object.assign({ roles: {} }, o.uni); o.uni.all = Object.assign({}, def.uni.all, o.uni.all);
  o.today = Object.assign(newDay(), o.today);
  for (const s of o.obj) if (s.slots) for (const k of s.slots) if (k.p && !PR[k.p]) { k.p = null; k.b = []; }
  for (const s of o.obj) if (s.r === undefined) s.r = 0;
  o.level = levelOf(areaTiles(o)); o.v = SAVE_V; return o;
}
function loadGame(txt) {
  const o = typeof txt === "string" ? JSON.parse(txt) : txt;
  if (!o || !Array.isArray(o.obj) || !Array.isArray(o.staff) || !o.style) throw new Error("salvataggio non valido");
  S = migrate(o); initRun(); return S;
}
