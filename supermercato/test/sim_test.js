// Prove del motore di gioco, senza browser:  node supermercato/test/sim_test.js
const vm = require("vm"), fs = require("fs"), path = require("path"), D = path.join(__dirname, "..", "js");
vm.runInThisContext(fs.readFileSync(path.join(D, "data.js"), "utf8") + fs.readFileSync(path.join(D, "sim.js"), "utf8") + `
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log("NO:", m); } };
const day = (n = 1) => { for (let i = 0; i < n; i++) { let d = 0; HOOK.dayEnd = () => d = 1; let g = 0; while (!d && g++ < 9000) step(.05); ok(d, "la giornata non finisce"); } };
const join = (r, n = 1) => { while (n--) { const c = mkStaff(r, 6); c.fair = c.wage; prepAgent(c, S.staff.length); S.staff.push(c); } };
const goods = () => { let n = 0; for (const p of PLIST) n += shelfQty(p.id) + whQty(p.id) + dockQty(p.id); for (const a of S.staff) if (a.carry) n += bq(a.carry.b); for (const c of R.cust) for (const k of c.cart) if (!c.paid) n += bq(k[1]); return n; };

ok(PLIST.length >= 60, "almeno 60 prodotti");
for (const b of [50000, 100000, 150000]) { newGame({ budget: b }); ok(S.money === b, "budget"); for (const o of S.obj) ok(!placeError(o.t, o.x, o.y, o.id), "arredo iniziale non valido: " + o.t + " " + placeError(o.t, o.x, o.y, o.id)); }

// terreni e mura: a ogni ampliamento, anche a L, tutto resta valido, raggiungibile e pagato il giusto
const fill = n => { for (let i = 0; i < n; i++) { const t = pick(Object.keys(FURN)), b = storeBox(), x = rint(b.x0, b.x1), y = rint(0, b.y1), r = rint(0, 3); if (!placeError(t, x, y, undefined, r)) S.obj.push(mkObj(t, x, y, null, r)); } relayout(); };
const valid = w => { for (const o of S.obj) { const e = placeError(o.t, o.x, o.y, o.id, o.r); ok(!e, w + ", " + o.t + ": " + e); } ok(!reachError(S.obj), w + ": " + reachError(S.obj)); };
let built = 0, demolished = 0;
for (let g = 0; g < 14; g++) {
  newGame(); S.money = 1e7; fill(40); valid("inizio");
  for (let l = 0; l < 40; l++) {
    const cs = []; eachCell((x, y) => cs.push([x, y])); const lot = pick(LOTS()), m0 = S.money, can = canBuyLot(lot); ok(buyLot(lot.id) === can, "acquisto terreno"); if (can) ok(S.money === m0 - lot.cost && owned(lot.id), "terreno pagato");
    const [x, y] = l % 9 ? pick(cs) : [rint(LX0, LX1 - 1), rint(0, SY())], p = areaPlan(x, y, x + rint(-9, 9), y + rint(-9, 9), pick(["add", "add", "del"])), m1 = S.money, a0 = areaTiles(S);
    if (p.err) { ok(!applyArea(p) && S.money === m1, "lavori non validi"); continue; }
    ok(applyArea(p) && Math.abs(m1 - p.cost - S.money) < .01, "lavori pagati"); ok(areaTiles(S) === a0 + (p.mode === "del" ? -p.n : p.n), "superficie"); p.mode === "del" ? demolished++ : built++;
    eachCell((cx, cy) => ok(owned(lotAt(cx, cy).id), "costruito su un terreno non tuo")); fill(5); valid("dopo i lavori");
  }
}
ok(built > 25 && demolished > 0, "ampliamenti provati: " + built + ", demolizioni: " + demolished);
newGame(); ok(areaPlan(10, 8, 13, 12, "add").err, "serve il terreno"); buyLot("r1b"); { const p = areaPlan(10, 8, 13, 12, "add"); ok(!p.err && p.n === 20 && p.cost === 20 * TILE_COST, "ampliamento a L: " + p.err); applyArea(p); ok(inStore(13, 12) && !inStore(13, 7) && areaTiles(S) === 140, "pianta a L"); }
ok(areaPlan(10, 0, 13, 4, "add").wh === 4, "magazzino più largo"); ok(areaPlan(0, 6, 3, 9, "del").err && areaPlan(4, 6, 5, 7, "del").err, "demolizioni vietate");
// scaffali girati: chi rifornisce e chi compra sta davanti
for (let r = 0; r < 4; r++) { newGame(); S.obj = S.obj.filter(o => !["ort", "amb", "iso", "pan"].includes(o.t)); const p = nearSpot("amb", 5, 11, r); ok(p, "posto per lo scaffale girato " + r); const o = mkObj("amb", ...p, ["pasta", "riso", "tonno", "sale"], r); S.obj.push(o); relayout(); for (let j = 0; j < 4; j++) { const f = slotSpot(o, j), q = slotPos(o, j); ok(freeAt(R.G, f[0], f[1]) && Math.hypot(f[0] + .5 - q[0], f[1] + .5 - q[1]) < 1.2, "posto davanti, lato " + r); } S.autoOpen = false; S.staff[0].auto = false; toWh("tonno", [[30, 99]]); order(S.staff[0], { k: "stock", o: o.id, s: 2 }); for (let i = 0; i < 700; i++) step(.05); ok(bq(o.slots[2].b) > 20, "rifornito, lato " + r); }

// la merce non si crea né si perde: iniziale + comprata = venduta + rimasta + buttata/rubata
const po = placeOrder; let bought = 0; placeOrder = (i, s, a) => { const r = po(i, s, a); if (!r.err) bought += r.n; return r; };
for (let g = 0; g < 12; g++) {
  newGame(); S.auto.on = true; S.rep = 50 + g * 4; if (g % 3) join("cassiere"); join("scaffalista"); const start = goods(); bought = 0; day();
  const sold = Object.values(S.sales).reduce((a, h) => a + h[0], 0), left = goods() + S.orders.reduce((a, o) => a + o.n, 0), miss = start + bought - sold - left;
  ok(miss >= 0, "merce creata dal nulla: " + -miss); ok(miss * .1 <= S.led[0].waste + S.led[0].theft + 1, "merce sparita: " + miss); ok(!(g % 3) || S.led[0].sales > 800, "vendite del primo giorno: " + S.led[0].sales);
}
placeOrder = po;

// ordini diretti: ogni comando viene portato a termine
newGame(); S.autoOpen = false; S.staff[0].auto = false; const me = S.staff[0], shelf = S.obj[0]; toWh("latte", [[50, 9]]);
order(me, { k: "stock", o: shelf.id, s: 0 }); order(me, { k: "goto", x: 0, y: 10 }); ok(me.queue.length === 1, "coda"); for (let i = 0; i < 900; i++) step(.05);
ok(bq(shelf.slots[0].b) > 24, "rifornimento su ordine"); ok(Math.round(me.x) === 0 && Math.round(me.y) === 10, "spostamento su ordine"); ok(!me.task && !me.queue.length, "ordini finiti");
addDirt(3, 10); order(me, { k: "clean", d: S.dirt[0].id }); for (let i = 0; i < 500; i++) step(.05); ok(!S.dirt.length, "pulizia su ordine");
const till = S.obj.find(o => o.t === "cas"); S.open = true; order(me, { k: "cash", o: till.id }); for (let i = 0; i < 300; i++) step(.05); ok(cashierAt(till) === me, "in cassa su ordine");

// licenziamento: costo coerente e addebitato
join("guardia"); const w = S.staff[1]; w.hired = -20; const f = fireCost(w), m0 = S.money; ok(f.tot === f.rows.reduce((a, r) => a + r[1], 0) && f.tot > w.wage * 5, "costo di licenziamento"); fire(w); ok(Math.abs(m0 - f.tot - S.money) < .01 && !S.staff.includes(w), "licenziamento addebitato");
const c = S.cands[0]; ok(acceptProb(c, c.ask * .75) < acceptProb(c, c.ask), "trattativa");

// ladri: si fermano con una guardia, la merce torna
newGame(); S.min = 600; S.open = true; join("guardia"); { const t0 = whQty("olio"); spawnCust(); const t = R.cust[0]; t.thief = true; t.x = 3; t.y = 8; t.path = []; t.cart = [["olio", [[4, 9999]]]]; flee(t); stopThief(t.id); for (let i = 0; i < 300; i++) step(.05); ok(S.stats.caught === 1 && whQty("olio") === t0 + 4, "ladro fermato"); }

// salvataggi: andata e ritorno, e apertura di un salvataggio vecchio senza alcuni campi
newGame({ name: "Prova" }); S.auto.on = true; join("cassiere"); join("scaffalista"); day(2); for (let i = 0; i < 2500; i++) step(.05); const g0 = goods(), t1 = serialize(), mo = S.money; loadGame(t1); ok(S.money === mo && S.name === "Prova" && S.staff.length === 3 && S.day === 3, "salvataggio"); ok(goods() === g0, "merce nel salvataggio " + g0 + " " + goods());
const old = JSON.parse(t1); for (const k of ["asked", "ads", "disputes", "sec", "loan", "auto"]) delete old[k]; delete old.uni.all.hatc; delete old.style.fpat; loadGame(old); ok(S.auto && S.sec && S.uni.all.hatc && S.style.fpat, "salvataggio vecchio"); day();
for (const [i, v] of JSON.parse(fs2("salvataggi_v1_livelli.json")).entries()) { const n = v.obj.length, m = v.money, q = JSON.stringify(v.obj.map(o => [o.id, o.t, o.x, o.y])); loadGame(v); ok(S.v === 2 && S.obj.length === n && S.money === m && JSON.stringify(S.obj.map(o => [o.id, o.t, o.x, o.y])) === q && S.level >= i + 1, "negozio v1 di livello " + (i + 1) + " ora " + S.level); valid("negozio v1 di livello " + (i + 1)); eachCell((x, y) => ok(owned(lotAt(x, y).id), "terreno del negozio v1")); const z = serialize(); loadGame(z); ok(S.obj.length === n && S.street === JSON.parse(z).street, "di nuovo salvato"); if (i === 3) day(); }
const stat = fs2("salvataggio_v1.json"); if (stat) { loadGame(stat); ok(S.name === "Salvataggio v1" && S.staff.length === 3, "salvataggio della prima versione"); valid("salvataggio v1"); day(); }
console.log(fails ? fails + " errori" : "OK"); process.exitCode = fails ? 1 : 0;
`.replace(/fs2\("(.*?)"\)/g, (_, f) => JSON.stringify(fs.readFileSync(path.join(__dirname, f), "utf8"))));
