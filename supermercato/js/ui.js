// Interfaccia: barra, pannelli, tocchi sul negozio, salvataggi.
"use strict";

const $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const KEY = "supermercato:v1";
const ui = { tab: null, sub: {}, cart: {}, sup: "std", dept: "cons", mf: "esposti", speed: 1, last: 1, modal: null, slow: false, role: "all", start: { name: "Il mio Super", budget: 100000, wall: "#f6c445", shirt: "#d7263d" }, ctx: null, pauseMenu: true };
let running = false, cloud = null, saved = null;

const I = {
  truck: '<svg viewBox="0 0 24 24"><path d="M2 6h12v11H2zM14 10h4l4 4v3h-8z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
  tag: '<svg viewBox="0 0 24 24"><path d="M3 3h8l10 10-8 8L3 11z"/><circle cx="7.5" cy="7.5" r="1.4"/></svg>',
  team: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-7 7-7s7 3 7 7M16 4.5a4 4 0 0 1 0 7M18 14.6c2.500 1 4 3.400 4 6.400"/></svg>',
  euro: '<svg viewBox="0 0 24 24"><path d="M18 5.500A8 8 0 1 0 18 18.500M3 10h10M3 14h9"/></svg>',
  build: '<svg viewBox="0 0 24 24"><path d="M14 6l4 4M12 8l5-5 4 4-5 5zM13 9L3 19l2 2L15 11"/></svg>',
  flame: '<svg viewBox="0 0 24 24"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z"/></svg>',
  center: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 2.500l3 6.300 6.800.9-5 4.800 1.300 6.900L12 18l-6.100 3.400 1.300-6.900-5-4.800 6.800-.9z"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z" stroke="none"/></svg>',
  turn: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.600-5.900M20 3v5h-5"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M4 21V5h16v16M4 10h16M4 15h16M10 5v5M15 10v5M9 15v6"/></svg>',
  auto: '<svg viewBox="0 0 24 24"><path d="M4 21V4h8v11h8v6zM4 9h8M4 15h8"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M3 21v-5h18v5zM9 16v5M15 16v5"/><path d="M12 3v8M8.500 8l3.500 3.500L15.500 8"/></svg>'
};

// ---------- suoni ----------
let ac = null;
function snd(k) {
  if (!running || !S.snd || !ac || ac.state !== "running") return;
  const t = ac.currentTime, n = (f, d, w = "sine", v = .05, at_ = 0, f2) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = w; o.frequency.setValueAtTime(f, t + at_); if (f2) o.frequency.linearRampToValueAtTime(f2, t + at_ + d); g.gain.setValueAtTime(v, t + at_); g.gain.exponentialRampToValueAtTime(.0001, t + at_ + d); o.connect(g).connect(ac.destination); o.start(t + at_); o.stop(t + at_ + d); };
  if (k === "beep") { if (t - (snd.b || 0) < .09) return; snd.b = t; n(1250, .05, "square", .007); }
  else if (k === "cash") { n(880, .12, "triangle", .05); n(1320, .22, "triangle", .05, .07); }
  else if (k === "ok") n(620, .12, "triangle", .06, 0, 820);
  else if (k === "goal") [523, 659, 784, 1046].forEach((f, i) => n(f, .2, "triangle", .06, i * .09));
  else if (k === "alarm") for (let i = 0; i < 3; i++) { n(900, .14, "square", .035, i * .28); n(650, .14, "square", .035, i * .28 + .14); }
  else if (k === "truck") { n(300, .18, "square", .02); n(300, .3, "square", .02, .25); }
}
function toast(t, k = "") { if (!running) return; const d = document.createElement("div"); d.className = k; d.textContent = t; $("toasts").append(d); while ($("toasts").children.length > 2) $("toasts").firstChild.remove(); setTimeout(() => d.remove(), 3400); }
HOOK.toast = toast; HOOK.sound = snd;
HOOK.thief = () => { if (running) { ui.slow = true; toast("C'è un ladro che scappa!", "bad"); } };
HOOK.dayEnd = (rec, notes, top) => { if (!running) return; save(true); ui.modal = { k: "day", rec, notes, top }; closeSheet(); $("toasts").innerHTML = ""; drawModal(); };

// ---------- salvataggio: telefono + account Claude quando c'è ----------
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
let lastCloud = 0, cloudBusy = false;
function save(force) {
  if (!running) return; let j; try { j = serialize(); } catch (e) { console.error(e); return; }
  lsSet(KEY, j); saved = j;
  if (cloud && !cloudBusy && (force || Date.now() - lastCloud > 90000)) { cloudBusy = true; lastCloud = Date.now(); cloud.set({ json: j, savedAt: Date.now() }).catch(() => {}).finally(() => cloudBusy = false); }
}
async function initCloud() {
  if (!(window.claude && window.claude.use)) return;
  try {
    const [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]); if (!db || !user) return;
    const id = await user.id(); if (!id) return; const doc = db.doc("data/users/" + id + "/supermercato"), snap = await doc.get();
    const d = snap.exists ? snap.data() : null, here = saved ? JSON.parse(saved).savedAt || 0 : 0;
    if (d && d.json && !running && JSON.parse(d.json).savedAt > here) { saved = d.json; ui.form = false; drawTitle(); }
    if (snap.metadata && snap.metadata.fromCache && !snap.exists) return; // non sappiamo cosa c'è: non sovrascrivere
    cloud = doc;
  } catch (e) { /* si gioca lo stesso, con il salvataggio sul telefono */ }
}

// ---------- barra, avvisi ----------
const hhmm = m => String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(Math.floor(m % 60 / 5) * 5).padStart(2, "0");
const WD = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];
const WALLN = { auto: "automatici", up: "alti", down: "bassi" };
const setT = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
function drawHud() {
  $("money").className = S.money < 0 ? "neg" : ""; setT($("money"), eur(Math.round(S.money)));
  setT($("hour"), hhmm(S.min)); setT($("day"), `${WD[(S.day - 1) % 7]}, g. ${S.day}`); setT($("rep"), I.star + Math.round(S.rep));
  setT($("speed"), [0, 1, 2, 4].map(v => `<button data-a="speed" data-v="${v}" class="${ui.speed === v ? "on" : ""}" aria-label="${v ? "Velocità " + v : "Pausa"}">${v ? v + "×" : I.pause}</button>`).join(""));
  const a = alerts().slice(0, 3); document.body.classList.toggle("open", !!ui.tab || !!R.sel || !!view.ghost || !!view.wall || !!ui.modal); setT($("alerts"), ui.tab || view.ghost || view.wall ? "" : a.map(k => `<button class="${k.k}" data-a="go" data-t="${k.go}"><i></i>${k.t}</button>`).join(""));
  setT($("side"), ui.tab || view.ghost || view.wall || R.sel ? "" : `<button data-a="open" class="${S.open ? "" : "on"}" aria-label="${S.open ? "Chiudi il negozio" : "Apri il negozio"}" title="${S.open ? "Chiudi" : "Apri"}"><span style="font:14px/1 var(--disp)">${S.open ? "Chiudi" : "Apri"}</span></button><button data-a="spin" aria-label="Ruota la vista">${I.turn}</button><button data-a="walls" aria-label="Muri: ${WALLN[view.walls]}">${I[view.walls]}</button><button data-a="heat" class="${view.heat ? "on" : ""}" aria-label="Dove si vende di più">${I.flame}</button><button data-a="center" aria-label="Inquadra tutto">${I.center}</button><button data-a="sheet" data-t="opzioni" aria-label="Opzioni">${I.gear}</button>`);
  const inc = S.orders.length;
  setT($("nav"), [["ordini", "Ordini", I.truck, inc], ["merce", "Merce", I.tag, 0], ["staff", "Personale", I.team, 0], ["conti", "Conti", I.euro, 0], ["costruisci", "Negozio", I.build, 0]].map(([t, n, i, b]) => `<button data-a="sheet" data-t="${t}" class="${ui.tab === t ? "on" : ""}">${b ? `<b>${b}</b>` : ""}${i}${n}</button>`).join(""));
  const th = R.cust.find(c => c.st === "flee"), ch = th && S.staff.some(s => s.task && s.task.k === "chase" && s.task.c === th.id);
  $("chase").hidden = !th; if (th) setT($("chase"), `<button data-a="stop" data-id="${th.id}">${ch ? "Inseguimento in corso!" : "Ferma il ladro!"}</button>`); else ui.slow = false;
  drawWho();
}
function drawWho() {
  const a = R.sel && R.sel.a; if (a && !S.staff.includes(a)) R.sel = null; $("who").hidden = !R.sel || !!ui.tab || !!view.ghost || !!view.wall; if ($("who").hidden) return;
  const h = `<div class="top"><canvas data-por="${a.id}" width="104" height="120"></canvas><div style="flex:1"><h3>${esc(a.name)}</h3><div class="now">${esc(taskName(a.task))}</div><div class="row" style="margin-top:5px;gap:10px"><div style="flex:1"><small class="sub">Energia</small>${bar(a.en)}</div><div style="flex:1"><small class="sub">Morale</small>${bar(a.mor)}</div></div></div><button class="x" data-a="unsel" aria-label="Chiudi">${I.x}</button></div>`
    + (a.queue.length ? `<div class="q">${a.queue.map((t, i) => `<button data-a="unq" data-i="${i}">${esc(taskName(t))} ✕</button>`).join("")}</div>` : `<div class="tip">Tocca uno scaffale, una cassa, la merce arrivata o il pavimento per dare un ordine.</div>`)
    + `<div class="row"><button class="btn sm ${a.auto ? "" : "alt"}" data-a="auto">${a.auto ? "Lavora da solo: sì" : "Lavora da solo: no"}</button><button class="btn sm alt" data-a="rest">Pausa</button><button class="btn sm alt" data-a="emp" data-id="${a.id}">Scheda</button></div>`;
  if ($("who")._h !== h) { setT($("who"), h); portraits($("who")); }
}
const bar = (v, m = 100) => { v = Math.round(v / m * 20) * 5; return `<div class="bar"><i class="${v < 25 ? "r" : v < 55 ? "y" : ""}" style="width:${v}%"></i></div>`; };
function portraits(root) {
  for (const c of root.querySelectorAll("canvas[data-por]")) { const id = +c.dataset.por, a = S.staff.find(k => k.id === id) || S.cands.find(k => k.id === id); if (!a) continue; const g = c.getContext("2d"), z = c.height / 50; g.setTransform(z, 0, 0, z, c.width / 2, c.height * .95); g.clearRect(-50, -90, 100, 120); person(g, 0, 0, a.ask ? Object.assign({}, a.look, { shirt: CLOTH[a.id % CLOTH.length], pants: "#3a4458" }) : staffLook(a)); }
}

// ---------- pannelli ----------
const TITLES = { ordini: "Ordini", merce: "Merce e offerte", staff: "Personale", conti: "Conti", costruisci: "Il negozio", obiettivi: "Obiettivi", opzioni: "Opzioni", scaffale: "", scegli: "Scegli il prodotto", prodotto: "" };
function openSheet(t, ctx) { if (view.wall) endWalls(); ui.tab = t; ui.ctx = ctx || null; $("menu").hidden = true; drawSheet(true); drawHud(); }
function closeSheet() { ui.tab = null; view.selObj = null; $("sheet").hidden = true; $("sheet").innerHTML = ""; }
const tabs = (g, list) => { const cur = ui.sub[g] || list[0][0]; return `<div class="tabs">${list.map(([k, n]) => `<button data-a="sub" data-g="${g}" data-k="${k}" class="${k === cur ? "on" : ""}">${n}</button>`).join("")}</div>`; };
function drawSheet(top) {
  if (!ui.tab) return; const el = $("sheet"), old = el.querySelector(".body"), y = old && !top ? old.scrollTop : 0, oc = el.querySelector(".chips"), cx_ = oc ? oc.scrollLeft : 0;
  const r = PAN[ui.tab](); el.hidden = false; el.className = r.half ? "half" : "";
  el.innerHTML = `<header>${r.back ? `<button class="x" data-a="back" aria-label="Indietro"><svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg></button>` : ""}<h2>${r.title || TITLES[ui.tab]}</h2><button class="x" data-a="close" aria-label="Chiudi">${I.x}</button></header>${r.tabs || ""}<div class="body">${r.body}</div>${r.foot ? `<footer>${r.foot}</footer>` : ""}`;
  el.querySelector(".body").scrollTop = y; const nc = el.querySelector(".chips"); if (nc && !top) nc.scrollLeft = cx_; portraits(el); if (r.after) r.after(el);
}
const img = p => `<img src="${purl(p)}" alt="">`;
const sw = (on, a, t, d = "", x = "") => `<button class="sw ${on ? "on" : ""}" data-a="${a}" ${x} role="switch" aria-checked="${!!on}"><span class="t"><b>${t}</b>${d ? `<small class="sub">${d}</small>` : ""}</span><i></i></button>`;
const cartCost = () => Object.entries(ui.cart).reduce((s, [p, q]) => s + q * PR[p].cost, 0) * SUPPLIERS[ui.sup].mul;

const PAN = {
  ordini() {
    const have = carried(S), ds = [["cons", "Da ordinare"], ["arrivo", "In arrivo"], ["tutti", "Esposti"], ...Object.entries(DEPTS).map(([k, d]) => [k, d.n])];
    const tb = `<div class="chips">${ds.map(([k, n]) => `<button data-a="dept" data-k="${k}" class="${ui.dept === k ? "on" : ""}">${n}</button>`).join("")}</div>`;
    let body = "";
    if (ui.dept === "arrivo") {
      body = S.orders.length ? S.orders.map(o => `<div class="card"><div class="row sp"><h3>${o.n} pezzi</h3><span class="pill">${o.day > S.day ? "Domani" : "Oggi"} alle ${hhmm(o.min)}</span></div><small class="sub">${SUPPLIERS[o.sup].n}, pagato ${eur(o.cost)}</small><p style="margin-top:6px;font-size:14.5px">${Object.entries(o.items).map(([p, q]) => `${PR[p].n} ×${q}`).join(", ")}</p></div>`).join("") : `<p class="card">Nessuna consegna in arrivo. Scegli i prodotti da «Da ordinare» o da un reparto.</p>`;
    } else {
      let l = ui.dept === "tutti" ? have.map(p => PR[p]) : ui.dept === "cons" ? have.filter(p => suggested(p) || ui.cart[p]).sort((a, b) => totalQty(a) / shelfCap(a) - totalQty(b) / shelfCap(b)).map(p => PR[p]) : PLIST.filter(p => p.d === ui.dept);
      if (ui.dept === "cons") body += sw(S.auto.on, "autoord", "Riordino automatico", "Il magazzino ordina da solo ciò che sta finendo") + (S.auto.on ? `<div class="row sp" style="padding-bottom:8px"><span class="sub">Tieni sempre da parte</span><div class="step"><button data-a="res" data-v="-500" aria-label="Meno">−</button><b style="width:74px;font-size:16px">${eur(S.auto.reserve)}</b><button data-a="res" data-v="500" aria-label="Più">+</button></div></div>` : "") + (l.length ? `<button class="btn wide" data-a="fillcart">Metti nel carrello le quantità consigliate</button>` : `<p class="card">Hai scorte a sufficienza per tutto ciò che è esposto.</p>`);
      body += l.map(p => { const c = ui.cart[p.id] || 0, sc = shelfCap(p.id), inc = incoming(p.id); return `<div class="it">${img(p.id)}<div class="t"><b>${p.n}</b><small>${eur(p.cost)} al pezzo. ${sc ? `Scaffale ${shelfQty(p.id)}/${sc}` : `<span class="pill r">Non esposto</span>`}, magazzino ${whQty(p.id) + dockQty(p.id)}${inc ? `, in arrivo ${inc}` : ""}</small></div><div class="step"><button data-a="cart" data-p="${p.id}" data-v="-1" aria-label="Togli ${p.cs}">−</button><b class="${c ? "has" : ""}">${c}</b><button data-a="cart" data-p="${p.id}" data-v="1" aria-label="Aggiungi ${p.cs}">+</button></div></div>`; }).join("");
    }
    const cc = cartCost(), n = Object.values(ui.cart).reduce((a, b) => a + b, 0), cap = c => { const u = poolUsed(c) + poolUsed(c, "dock") + poolIncoming(c), k = Object.entries(ui.cart).reduce((s, [p, q]) => s + (isCold(p) === c ? q : 0), 0), m = poolCap(c), v = (u + k) / Math.max(1, m); return `<div style="flex:1"><small class="sub">${c ? "Cella frigo" : "Scaffalature"} ${u + k}/${m}</small><div class="bar"><i class="${v > 1 ? "r" : v > .85 ? "y" : ""}" style="width:${Math.min(100, v * 100)}%"></i></div></div>`; };
    const foot = `<div class="row" style="gap:14px">${cap(false)}${cap(true)}</div><div class="seg">${Object.entries(SUPPLIERS).map(([k, s]) => `<button data-a="sup" data-k="${k}" class="${ui.sup === k ? "on" : ""}">${s.n}<small>${s.d}</small></button>`).join("")}</div><div class="row">${n ? `<button class="btn alt" style="flex:0 0 auto" data-a="clearcart">Svuota</button>` : ""}<button class="btn red" data-a="buy" ${n ? "" : "disabled"}>${n ? `Ordina ${n} pezzi, ${eur(r2(cc))}` : "Carrello vuoto"}</button></div>`;
    return { tabs: tb, body, foot: ui.dept === "arrivo" ? "" : foot };
  },
  merce() {
    const f = [["esposti", "Esposti"], ["offerta", "In offerta"], ["chiesti", "Richiesti dai clienti"], ["magazzino", "Magazzino"], ...Object.entries(DEPTS).map(([k, d]) => [k, d.n])], have = carried(S);
    const tb = `<div class="chips">${f.map(([k, n]) => `<button data-a="mf" data-k="${k}" class="${ui.mf === k ? "on" : ""}">${n}</button>`).join("")}</div>`;
    let l, pre = "";
    if (ui.mf === "esposti") { l = have.map(p => PR[p]).sort((a, b) => (S.soldToday[b.id] || 0) - (S.soldToday[a.id] || 0)); pre = `<p class="sub">Stai vendendo ${have.length} prodotti su ${PLIST.length}. Tocca un prodotto per cambiare prezzo o metterlo in offerta.</p>`; }
    else if (ui.mf === "offerta") { l = have.filter(offerOf).map(p => PR[p]); if (!l.length) pre = `<p class="card">Nessuna offerta attiva. Le offerte fanno comprare più pezzi e attirano clienti, ma riducono il guadagno.</p>`; }
    else if (ui.mf === "chiesti") { l = Object.entries(S.asked).filter(([p, n]) => n > 0 && !shelfQty(p)).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([p]) => PR[p]); pre = `<p class="sub">${l.length ? "I clienti li hanno cercati senza trovarli." : "Per ora nessuno ha chiesto prodotti mancanti."}</p>`; }
    else if (ui.mf === "magazzino") { l = PLIST.filter(p => whQty(p.id) + dockQty(p.id) > 0); pre = `<div class="row" style="gap:14px;margin:6px 0 4px">${[false, true].map(c => `<div style="flex:1"><small class="sub">${c ? "Cella frigo" : "Scaffalature"} ${poolUsed(c)}/${poolCap(c)}</small>${bar(100 - poolUsed(c) / Math.max(1, poolCap(c)) * 100)}</div>`).join("")}</div><p class="sub">Barra: spazio ancora libero. ${poolUsed(false, "dock") + poolUsed(true, "dock") ? `Restano ${poolUsed(false, "dock") + poolUsed(true, "dock")} pezzi consegnati da sistemare.` : ""}</p>`; }
    else { l = PLIST.filter(p => p.d === ui.mf); const on = l.filter(p => have.includes(p.id)); if (on.length) pre = `<div class="card"><h3>Offerta su tutto il reparto</h3><div class="seg" style="margin-top:8px">${[0, 10, 20, 30].map(d => `<button data-a="depoff" data-v="${d}">${d ? "−" + d + "%" : "Nessuna"}</button>`).join("")}</div><small class="sub" style="margin-top:6px">Dura 3 giorni.</small></div>`; }
    return { tabs: tb, body: pre + l.map(p => { const o = offerOf(p.id), e = shelfCap(p.id); return `<button class="it" data-a="prod" data-p="${p.id}">${img(p.id)}<span class="t"><b>${p.n}</b><small>${e ? `Venduti oggi ${S.soldToday[p.id] || 0}, scaffale ${shelfQty(p.id)}/${e}` : `<span class="pill">Non esposto</span>`}${whQty(p.id) + dockQty(p.id) ? `, magazzino ${whQty(p.id) + dockQty(p.id)}` : ""}${S.asked[p.id] && !e ? ` Richieste: ${S.asked[p.id]}` : ""}</small></span><span class="tag ${o ? "off" : ""}">${eur(sellPrice(p.id))}</span></button>`; }).join("") };
  },
  prodotto() {
    const id = ui.ctx.p, p = PR[id], pr = priceOf(id), o = offerOf(id), sp = sellPrice(id), m = Math.round((sp - p.cost) / sp * 100), r = sp / p.price, h = (S.sales[id] || []).slice(-7), inShelf = S.obj.filter(k => k.slots && k.slots.some(s => s.p === id)), al = aisles(), days = ui.offDays || 3;
    const mood = r > 1.35 ? ["Quasi nessuno lo comprerà", "r"] : r > 1.12 ? ["I clienti lo trovano caro", "r"] : r > .93 ? ["Prezzo giusto", "g"] : ["Prezzo conveniente: vende di più", "g"];
    return { back: 1, title: p.n, body: `<div class="row" style="gap:16px"><img src="${purl(id)}" alt="" style="width:88px;height:88px"><div><span class="big">${eur(sp)}</span><small class="sub">Lo paghi ${eur(p.cost)}, consigliato ${eur(p.price)}</small><span class="pill ${mood[1]}" style="margin-top:5px">${mood[0]}</span></div></div>
      <div class="card"><div class="row sp"><h3>Prezzo</h3><b>${m >= 0 ? "Guadagno" : "Perdita"} ${eur(r2(Math.abs(sp - p.cost)))} al pezzo (${m}%)</b></div><div class="row" style="margin-top:9px"><button class="btn alt" data-a="price" data-v="-.1">−0,10</button><button class="btn alt" data-a="price" data-v="0">Consigliato</button><button class="btn alt" data-a="price" data-v=".1">+0,10</button></div>${pr !== p.price ? `<small class="sub" style="margin-top:7px">Prezzo base ${eur(pr)}</small>` : ""}</div>
      <div class="card"><h3>Offerta</h3><div class="seg" style="margin:9px 0;flex-wrap:wrap">${[0, 10, 20, 30, 50].map(d => `<button style="min-width:56px" data-a="offer" data-v="${d}" class="${o === d ? "on" : ""}">${d ? "−" + d + "%" : "No"}</button>`).join("")}</div><div class="seg">${[1, 3, 7].map(d => `<button data-a="offdays" data-v="${d}" class="${days === d ? "on" : ""}">${d === 1 ? "1 giorno" : d + " giorni"}</button>`).join("")}</div>${o ? `<small class="sub" style="margin-top:7px">Finisce alla chiusura del giorno ${S.offers[id].until}.</small>` : ""}</div>
      <div class="card"><h3>Dove si trova</h3><p style="margin:5px 0 9px">${inShelf.length ? inShelf.map(k => `${FURN[k.t].n}${k.t !== "iso" ? ", corsia " + al[aisleKey(k)] : ""}`).join("; ") + "." : "Non è esposto: i clienti non possono comprarlo."} In magazzino ce ne sono ${whQty(id) + dockQty(id)}${p.life ? `. Dura ${p.life} giorni` : ""}.</p>${inShelf.length ? "" : `<button class="btn wide" data-a="expose" data-p="${id}">Metti nel primo posto libero adatto</button>`}</div>
      ${h.length ? `<div class="card"><h3>Venduti negli ultimi giorni</h3>${chart(h.map((v, i) => [v, S.day - h.length + i]))}</div>` : ""}` };
  },
  staff() {
    const g = ui.sub.staff || "squadra", tb = tabs("staff", [["squadra", `Squadra (${S.staff.length})`], ["assumi", "Assumi"], ["divise", "Divise"]]);
    if (g === "assumi") return { tabs: tb, body: `<p class="sub">I candidati cambiano ogni giorno. Con una buona reputazione si presentano persone più preparate.</p>` + S.cands.map(c => `<div class="card"><div class="emp"><canvas data-por="${c.id}" width="132" height="156"></canvas><div class="t"><h3>${esc(c.name)}</h3><b>${ROLES[c.role].n}</b><small class="sub">${ROLES[c.role].d}</small><span class="pill" style="margin-top:5px">Chiede ${eur(c.ask)} al giorno</span></div></div>${stats(c)}<button class="btn wide" style="margin-top:11px" data-a="deal" data-id="${c.id}">Tratta e assumi</button></div>`).join("") + `<button class="btn alt wide" data-a="agency">Cerca altri candidati con l'agenzia, 150 €</button>` };
    if (g === "divise") {
      const u = ui.role === "all" ? S.uni.all : Object.assign({}, S.uni.all, S.uni.roles[ui.role]), hats = [["", "Niente"], ["cap", "Cappellino"], ["beret", "Basco"], ["band", "Fascia"], ["chef", "Cuffia alta"]];
      const pal = ["#d7263d", "#f2852a", "#ffd92e", "#4fa84a", "#1d7a6e", "#3a9ad8", "#1f3a5f", "#7a4ac0", "#e86aa4", "#ffffff", "#c9c2b4", "#2b2f36"];
      return { tabs: tb, body: `<canvas id="uni" width="640" height="240" style="width:100%;height:auto;border-radius:15px;background:var(--sand)"></canvas><div class="chips" style="padding-top:10px">${[["all", "Tutti"], ...Object.entries(ROLES).map(([k, r]) => [k, r.pl]), ["capo", "Tu"]].map(([k, n]) => `<button data-a="urole" data-k="${k}" class="${ui.role === k ? "on" : ""}">${n}</button>`).join("")}</div>
        ${ui.role !== "all" && S.uni.roles[ui.role] ? `<button class="btn alt sm wide" data-a="ureset" style="margin-bottom:8px">Torna alla divisa comune</button>` : ""}
        <p class="lab">Maglia</p>${sws("uni", "shirt", pal, u.shirt)}<p class="lab">Grembiule</p>${sws("uni", "apron", pal, u.apron, true)}<p class="lab">Pantaloni</p>${sws("uni", "pants", ["#2b3340", "#1f3a5f", "#4a4a52", "#6b5a48", "#7a2f3a", "#2e5a3a", "#c9c2b4", "#17181c"], u.pants)}
        <p class="lab">Copricapo</p><div class="seg" style="flex-wrap:wrap;margin:7px 0 12px">${hats.map(([k, n]) => `<button style="min-width:92px" data-a="hat" data-k="${k}" class="${(u.hat || "") === k ? "on" : ""}">${n}</button>`).join("")}</div>${u.hat ? `<p class="lab">Colore del copricapo</p>${sws("uni", "hatc", pal, u.hatc)}` : ""}`,
        after() { const c = $("uni"), g = c.getContext("2d"); g.setTransform(4.4, 0, 0, 4.4, 0, 0); const rs = ui.role === "all" ? ["cassiere", "scaffalista", "guardia"] : [ui.role, ui.role, ui.role]; rs.forEach((r, i) => { const L = Object.assign({ skin: SKINS[[1, 4, 2][i]], hair: HAIRS[[1, 7, 3][i]], hs: [3, 0, 2][i] }, r === "capo" ? S.uni.roles.capo || { shirt: "#fbfbf7", apron: "", pants: "#26334a", hat: "" } : uniOf({ role: r }), { badge: true }); person(g, 38 + i * 35, 51, L, { dir: [0, 2, 3][i], carry: i === 1 ? "latte" : "" }); }); } };
    }
    return { tabs: tb, body: `<p class="sub">Stipendi: ${eur(wagesTotal())} al giorno.</p>` + S.staff.map(a => `<button class="card emp" style="width:100%;text-align:left" data-a="emp" data-id="${a.id}"><canvas data-por="${a.id}" width="132" height="156"></canvas><span class="t"><h3>${esc(a.name)}</h3><b>${a.boss ? "Responsabile" : ROLES[a.role].n}</b>${a.trial ? ` <span class="pill">In prova</span>` : ""}<small class="sub">${esc(taskName(a.task))}</small><small class="sub" style="margin-top:4px">Energia</small>${bar(a.en)}${a.boss ? "" : `<small class="sub" style="margin-top:3px">Morale</small>${bar(a.mor)}`}</span></button>`).join("") + `<button class="btn wide" data-a="sub" data-g="staff" data-k="assumi">Assumi qualcuno</button>` };
  },
  dip() {
    const a = S.staff.find(k => k.id === ui.ctx.id); if (!a) { ui.tab = "staff"; return PAN.staff(); } const tc = trainCost(a);
    return { back: 1, title: esc(a.name), body: `<div class="emp"><canvas data-por="${a.id}" width="132" height="156" style="background:var(--sand)"></canvas><div class="t"><b>${a.boss ? "Responsabile (sei tu)" : ROLES[a.role].n}</b>${a.boss ? "" : `<small class="sub">${eur(a.wage)} al giorno, ${a.trial ? "in prova" : "a tempo indeterminato"} dal giorno ${a.hired}</small>`}<small class="sub">Lavori fatti: ${a.done}. Errori: ${a.err}.</small><small class="sub" style="margin-top:4px">Energia</small>${bar(a.en)}${a.boss ? "" : `<small class="sub" style="margin-top:3px">Morale</small>${bar(a.mor)}`}</div></div>
      <button class="btn red wide" style="margin-top:13px" data-a="command" data-id="${a.id}">Dai un ordine nel negozio</button>
      ${sw(a.auto, "autoemp", "Lavora da solo", "Se è spento, fa solo ciò che ordini tu", `data-id="${a.id}"`)}
      <div class="card"><h3>Capacità</h3>${stats(a, true)}<p class="sub" style="margin-top:9px">${a.trainDay === S.day ? "Ha già fatto un corso oggi." : `Un corso costa ${eur(tc)} e migliora la capacità scelta. Uno al giorno.`}</p><div class="acts">${Object.entries(STATS).map(([k, s]) => `<button class="btn alt sm" style="background:#fff" data-a="train" data-k="${k}" data-id="${a.id}" ${a.trainDay === S.day || S.money < tc ? "disabled" : ""}>${s.n}</button>`).join("")}</div></div>
      ${a.boss ? "" : `<div class="card"><h3>Mansione</h3><div class="acts">${Object.entries(ROLES).map(([k, r]) => `<button class="btn sm ${a.role === k ? "" : "alt"}" ${a.role === k ? "" : `style="background:#fff"`} data-a="role" data-k="${k}" data-id="${a.id}">${r.n}</button>`).join("")}</div></div>
      <div class="acts"><button class="btn alt" data-a="raise" data-id="${a.id}">Aumenta di 5 € al giorno</button><button class="btn alt" data-a="bonus" data-id="${a.id}">Premio di 100 €</button></div><button class="btn alt wide" style="margin-top:12px;color:var(--red2)" data-a="fire" data-id="${a.id}">Licenzia…</button>`}` };
  },
  conti() {
    const g = ui.sub.conti || "oggi", tb = tabs("conti", [["oggi", "Oggi"], ["storico", "Andamento"], ["banca", "Banca"], ["pub", "Pubblicità"]]), T0 = S.today;
    if (g === "storico") {
      if (!S.led.length) return { tabs: tb, body: `<p class="card">L'andamento compare dopo la prima giornata.</p>` }; const l = S.led.slice(-10), L = S.led[S.led.length - 1];
      return { tabs: tb, body: `<h3 style="font:19px var(--disp)">Utile di gestione per giorno</h3>${chart(l.map(r => [Math.round(r.op), r.day]))}<h3 style="font:19px var(--disp);margin-top:16px">Vendite per giorno</h3>${chart(l.map(r => [Math.round(r.sales), r.day]))}<div class="card"><h3>Giorno ${L.day}</h3>${ledTable(L)}</div>` };
    }
    if (g === "banca") return { tabs: tb, body: S.loan ? `<div class="card"><h3>Prestito in corso</h3><p>Restano ${eur(S.loan.left)}. Paghi ${eur(S.loan.rate)} al giorno.</p><button class="btn wide" style="margin-top:9px" data-a="payloan" ${S.money < S.loan.left ? "disabled" : ""}>Estingui subito, ${eur(S.loan.left)}</button></div>` : `<p class="sub">Un prestito alla volta. La rata si paga ogni sera.</p>` + [[10000, 20, .08], [30000, 30, .11], [70000, 40, .15]].map(([v, d, i]) => `<div class="card row sp"><div><h3>${eur(v)}</h3><small class="sub">${d} rate da ${eur(Math.round(v * (1 + i) / d))}. Interessi ${eur(v * i)}</small></div><button class="btn sm" data-a="loan" data-v="${v}" data-d="${d}" data-i="${i}">Richiedi</button></div>`).join("") };
    if (g === "pub") return { tabs: tb, body: `<p class="sub">Clienti previsti oggi: circa ${Math.round(customersPerDay())}.</p>` + Object.entries(ADS).map(([k, a]) => { const on = S.ads.find(x => x.t === k); return `<div class="card row sp"><div style="flex:1"><h3>${a.n}</h3><small class="sub">${a.d}</small></div>${on ? `<span class="pill g">Attiva fino al giorno ${on.until}</span>` : `<button class="btn sm" data-a="ad" data-k="${k}">${eur(a.cost)}</button>`}</div>`; }).join("") };
    return { tabs: tb, body: `<span class="big">${eur(Math.round(S.money))}</span><small class="sub">in cassa. Capitale iniziale ${eur(S.start)}</small><div class="card"><h3>Movimenti di oggi</h3><table class="led">${Object.entries(CATS).filter(([k]) => T0[k]).map(([k, [n, s]]) => `<tr><td>${n}</td><td class="${s > 0 ? "pos" : ""}">${s > 0 ? "+" : "−"}${eur(T0[k])}</td></tr>`).join("") || "<tr><td>Ancora nessun movimento</td><td></td></tr>"}</table></div><div class="card"><h3>Da pagare stasera</h3><table class="led"><tr><td>Stipendi (${S.staff.length - 1} dipendenti)</td><td>${eur(wagesTotal())}</td></tr><tr><td>Affitto</td><td>${eur(rent())}</td></tr><tr><td>Energia</td><td>${eur(energyCost())}</td></tr>${S.loan ? `<tr><td>Rata del prestito</td><td>${eur(S.loan.rate)}</td></tr>` : ""}<tr class="tot"><td>Totale</td><td>${eur(fixedCosts())}</td></tr></table></div><div class="card"><h3>Clienti di oggi</h3><table class="led"><tr><td>Entrati</td><td>${T0.cust}</td></tr><tr><td>Hanno pagato</td><td>${T0.served}</td></tr><tr><td>Usciti senza comprare</td><td>${T0.lost}</td></tr><tr><td>Merce rubata</td><td>${eur(T0.theft)}</td></tr></table></div>` };
  },
  costruisci() {
    const g = ui.sub.neg || "arredi", tb = tabs("neg", [["arredi", "Arredi"], ["amplia", "Terreni e mura"], ["stile", "Colori"], ["sic", "Sicurezza"]]);
    if (g === "amplia") {
      const n = areaTiles(S), nx = LEVELS[S.level + 1], l = LOTS(), can = l.filter(canBuyLot), mine = l.filter(k => owned(k.id)), far = l.length - can.length - mine.length;
      return { tabs: tb, body: `<div class="card"><div class="row sp"><h3>${lvl().name}</h3><b>${n + S.ww * WH} m²</b></div><small class="sub">Negozio ${n} m², magazzino ${S.ww * WH} m². Affitto ${eur(rent())} al giorno.${nx ? ` Con ${nx.min} m² di negozio diventa: ${nx.name.toLowerCase()}.` : ""}</small><button class="btn red wide" style="margin-top:11px" data-a="drawwalls">Disegna le mura col dito</button></div>
        <p class="sub">Costruire costa ${eur(TILE_COST)} al m² (${eur(WH_TILE_COST)} in magazzino), demolire ${eur(DEMO_COST)}. Puoi fare la forma che vuoi, anche a L, sui terreni che possiedi.</p><p class="lab">Terreni in vendita</p>` + can.map(k => `<div class="card row sp"><div style="flex:1"><h3>${k.n}</h3><small class="sub">${k.w} × ${k.h} m, ${k.w * k.h} m²</small></div><button class="btn sm" data-a="buyland" data-k="${k.id}" ${S.money < k.cost ? "disabled" : ""}>${eur(k.cost)}</button></div>`).join("") + (far ? `<p class="sub">Altri ${far} si potranno comprare quando avrai quelli confinanti.</p>` : "") + `<p class="lab">Già tuoi</p><p>${mine.map(k => k.n).join(", ")}.</p>` };
    }
    if (g === "sic") return { tabs: tb, body: Object.entries(SECUR).map(([k, s]) => `<div class="card row sp"><div style="flex:1"><h3>${s.n}</h3><small class="sub">${s.d}</small></div>${S.sec[k] ? `<span class="pill g">Installate</span>` : `<button class="btn sm" data-a="sec" data-k="${k}">${eur(s.cost)}</button>`}</div>`).join("") + `<p class="sub">Anche una guardia aiuta: più è attenta, più da lontano nota i ladri.</p>` };
    if (g === "stile") {
      const s = S.style, W1 = ["#f6c445", "#ef8a5a", "#e2606a", "#d98ab8", "#8f7ad0", "#5b9ad8", "#4fb3a8", "#7fb35a", "#f3ead6", "#c9b79c", "#7d8590", "#ffffff"];
      return { tabs: tb, half: 1, body: `<p class="lab">Nome sull'insegna</p><input type="text" id="shopname" maxlength="22" value="${esc(S.name)}" style="margin:6px 0 10px">
        <p class="lab">Muri</p>${sws("sty", "wall", W1, s.wall)}<p class="lab">Decorazione dei muri</p><div class="pats">${[["tinta", "Tinta unita"], ["fascia", "Fascia"], ["righe", "Righe"], ["mattonelle", "Mattonelle"], ["pois", "Pois"]].map(([k, n]) => `<button data-a="pat" data-f="pat" data-k="${k}" class="${s.pat === k ? "on" : ""}"><canvas data-pat="${k}" width="180" height="84"></canvas>${n}</button>`).join("")}</div>${s.pat !== "tinta" ? `<p class="lab">Secondo colore</p>${sws("sty", "wall2", ["#ffffff", "#fff6dc", ...W1.slice(0, 8), "#3a3f48"], s.wall2)}` : ""}
        <p class="lab">Pavimento</p><div class="seg" style="flex-wrap:wrap;margin:7px 0 10px">${[["piastrelle", "Piastrelle"], ["scacchi", "Scacchi"], ["diamante", "Rombi"], ["parquet", "Parquet"], ["liscio", "Liscio"]].map(([k, n]) => `<button style="min-width:88px" data-a="pat" data-f="fpat" data-k="${k}" class="${s.fpat === k ? "on" : ""}">${n}</button>`).join("")}</div>${sws("sty", "floor", ["#f7ecd6", "#ece4d4", "#f7f5ef", "#dfe6ea", "#d8b486", "#b98a5a", "#c9d8c0", "#f0d3cf", "#8a8f98"], s.floor)}<p class="lab">Fughe e disegno del pavimento</p>${sws("sty", "floor2", ["#eedcb9", "#dcd1bc", "#c9ced2", "#ffffff", "#a87a4a", "#3a3f48", "#e2606a", "#5b9ad8", "#7fb35a"], s.floor2)}
        <p class="lab">Insegna e furgone</p>${sws("sty", "sign", ["#d7263d", "#f2852a", "#1d7a6e", "#4fa84a", "#1f5fae", "#1f3a5f", "#7a4ac0", "#c83a86", "#2b2f36", "#ffd92e"], s.sign)}`,
        after(el) { for (const c of el.querySelectorAll("[data-pat]")) { const g = c.getContext("2d"); g.scale(1.6, 1.6); wallFace(g, 0, 0, 113, 53, s.wall, s.wall2, c.dataset.pat); } } };
    }
    return { tabs: tb, body: `<p class="sub">Scegli un arredo, poi toccalo o trascinalo dove vuoi e giralo. Per spostare o vendere un arredo già presente, toccalo nel negozio.</p>` + Object.entries(FURN).map(([k, f]) => `<div class="it"><img src="${thumb(k)}" alt="" style="width:72px;height:72px;border-radius:12px"><div class="t"><b>${f.n}</b><small>${f.d}${f.en ? `. Energia ${eur(f.en)} al giorno` : ""}</small></div><button class="btn sm" data-a="build" data-k="${k}" ${S.money < f.cost ? "disabled" : ""}>${eur(f.cost)}</button></div>`).join("") };
  },
  scaffale() {
    const o = S.obj.find(k => k.id === ui.ctx.o); if (!o) { ui.tab = "costruisci"; return PAN.costruisci(); } const al = o.t !== "iso" && aisles()[aisleKey(o)], h = Math.round(R.heat[o.id] || 0);
    return { half: 1, title: FURN[o.t].n + (al ? `, corsia ${al}` : ""), body: `${h > 3 ? `<span class="pill r">Venduti ${h} pezzi nell'ultima ora</span>` : ""}` + o.slots.map((k, i) => k.p ? `<div class="it">${img(k.p)}<div class="t"><b>${PR[k.p].n} ${offerOf(k.p) ? `<span class="pill r">−${offerOf(k.p)}%</span>` : ""}</b><small>${bq(k.b)}/${PR[k.p].cap} esposti, ${whQty(k.p) + dockQty(k.p)} in magazzino</small>${bar(bq(k.b), PR[k.p].cap)}<div class="acts" style="margin-top:8px"><button class="btn sm" data-a="refill" data-i="${i}" ${whQty(k.p) + dockQty(k.p) && bq(k.b) < PR[k.p].cap ? "" : "disabled"}>Rifornisci</button><button class="btn sm alt" data-a="prod" data-p="${k.p}">Prezzo e offerta</button><button class="btn sm alt" data-a="choose" data-i="${i}">Cambia</button></div></div></div>` : `<div class="it"><div class="t"><b>Posto libero</b><small>Scegli cosa vendere qui</small></div><button class="btn" data-a="choose" data-i="${i}">Scegli prodotto</button></div>`).join("") + `<div class="acts"><button class="btn alt" data-a="move">Sposta</button><button class="btn alt" data-a="sell">Vendi, +${eur(FURN[o.t].cost * .5)}</button></div>` };
  },
  arredo() {
    const o = S.obj.find(k => k.id === ui.ctx.o); if (!o) { ui.tab = "costruisci"; return PAN.costruisci(); } const f = FURN[o.t], ch = isTill(o) ? cashierAt(o) : null, cold = o.t === "cel";
    return { half: 1, title: f.n + (isTill(o) ? " " + tillNo(o.id) : ""), body: (isTill(o) ? `<p>${o.t === "aut" ? "I clienti pagano da soli." : ch ? `In cassa: <b>${esc(ch.name)}</b>` : "Nessuno in cassa."} In fila: ${tq(o.id).q.length}.</p>${o.t === "cas" ? `<p class="lab" style="margin-top:12px">Chi mandi in cassa?</p>` + S.staff.map(a => `<button class="it" data-a="tocash" data-id="${a.id}"><span class="t"><b>${esc(a.name)}</b><small>${a.boss ? "Responsabile" : ROLES[a.role].n}. Velocità ${Math.floor(a.st.vel)}, precisione ${Math.floor(a.st.pre)}, cortesia ${Math.floor(a.st.cor)}</small></span>${a.post === o.id ? `<span class="pill g">Assegnato qui</span>` : ""}</button>`).join("") : ""}` : f.cap ? `<p>${poolUsed(cold)} pezzi su ${poolCap(cold)} in ${cold ? "tutte le celle" : "tutte le scaffalature"}.</p><div class="acts"><button class="btn" data-a="wh">Vedi cosa c'è in magazzino</button></div>` : `<p>${f.d}.</p>`) + `<div class="acts"><button class="btn alt" data-a="move">Sposta</button><button class="btn alt" data-a="sell">Vendi, +${eur(f.cost * .5)}</button></div>` };
  },
  scegli() {
    const o = S.obj.find(k => k.id === ui.ctx.o), have = carried(S), l = PLIST.filter(p => FURN[o.t].kinds.includes(p.kind)); const by = {}; for (const p of l) (by[p.d] = by[p.d] || []).push(p);
    return { back: 1, body: `<p class="sub">Con il bordo verde: non lo vendi ancora. Più varietà porta più clienti.</p>` + Object.entries(by).map(([d, ps]) => `<p class="lab">${DEPTS[d].n}</p><div class="pal">${ps.map(p => `<button data-a="assign" data-p="${p.id}" class="${have.includes(p.id) ? "" : "nu"}">${img(p.id)}${p.n}<small>${whQty(p.id) + dockQty(p.id) ? `${whQty(p.id) + dockQty(p.id)} in mag.` : p.pop > 8 ? "Molto richiesto" : p.pop > 5 ? "Richiesto" : "Poco richiesto"}</small></button>`).join("")}</div>`).join("") };
  },
  obiettivi() { return { body: `<div class="row" style="gap:14px"><span class="big">${Math.round(S.rep)}</span><div style="flex:1"><b>Reputazione</b>${bar(S.rep)}</div></div><p class="sub" style="margin:7px 0 4px">Sale se i clienti trovano ciò che cercano, aspettano poco e vengono serviti con cortesia.</p>` + GOALS.map(g => `<div class="it" ${S.goals[g.id] ? `style="opacity:.55"` : ""}><div class="t"><b>${g.n}</b><small>${S.goals[g.id] ? "Raggiunto il giorno " + S.goals[g.id] : "Premio " + eur(g.r)}</small></div>${S.goals[g.id] ? `<span class="pill g">Fatto</span>` : g.go ? `<button class="btn sm" data-a="go" data-t="${g.go}">Vai</button>` : ""}</div>`).join("") }; },
  opzioni() { return { body: sw(S.snd, "optsnd", "Suoni") + sw(ui.pauseMenu, "optpause", "Pausa quando apro un menu") + sw(S.autoOpen, "optopen", "Apri da solo alle 8:00") + `<div class="card"><h3>Salvataggio</h3><p class="sub" style="margin:5px 0 9px">La partita si salva da sola. Per portarla su un altro telefono, copia il codice e incollalo lì.</p><textarea id="code" placeholder="Incolla qui un codice di salvataggio" spellcheck="false"></textarea><div class="acts"><button class="btn sm" data-a="copy">Copia il mio codice</button><button class="btn sm alt" style="background:#fff" data-a="import">Carica il codice incollato</button></div></div><button class="btn alt wide" data-a="totitle">Esci e torna alla schermata iniziale</button>` }; }
};
function stats(a, d) { const pr = a.boss ? [] : ROLES[a.role].st; return `<div class="st">${Object.entries(STATS).map(([k, s]) => `<span class="${pr.includes(k) || a.boss ? "" : "k"}">${s.n}</span>${bar(a.st[k], 10)}<b>${Math.floor(a.st[k])}</b>${d ? `<small class="sub" style="grid-column:1/-1;margin-top:-3px">${s.d}</small>` : ""}`).join("")}</div>`; }
function sws(a, f, pal, cur, none) { return `<div class="sws">${none ? `<button data-a="${a}" data-f="${f}" data-k="" class="${cur ? "" : "on"}" style="background:linear-gradient(135deg,#fff 46%,#d7263d 46% 54%,#fff 54%)" aria-label="Nessuno"></button>` : ""}${pal.map(c => `<button data-a="${a}" data-f="${f}" data-k="${c}" class="${cur === c ? "on" : ""}" style="background:${c}" aria-label="Colore ${c}"></button>`).join("")}<label class="${cur && !pal.includes(cur) ? "on" : ""}" ${cur && !pal.includes(cur) ? `style="background:${cur}"` : ""} title="Altro colore"><input type="color" id="c-${a}-${f}" data-col="${a}" data-f="${f}" value="${cur || "#ffffff"}" aria-label="Scegli un altro colore"></label></div>`; }
function chart(l) { const m = Math.max(1, ...l.map(k => Math.abs(k[0]))); return `<div class="chart">${l.map(([v, d]) => `<div><span>${Math.abs(v) >= 1000 ? (v / 1000).toFixed(1).replace(".", ",") + "k" : v}</span><i class="${v < 0 ? "n" : ""}" style="height:${Math.abs(v) / m * 70}%"></i>g${d}</div>`).join("")}</div>`; }
function ledTable(r) { const x = [["Vendite", r.sales], ["Costo della merce venduta", -(r.cogs || 0)], ["Stipendi", -(r.wages || 0)], ["Affitto ed energia", -((r.rent || 0) + (r.energy || 0))], ["Pubblicità", -(r.ads || 0)], ["Merce scaduta o rotta", -r.waste], ["Furti", -r.theft], ["Errori di cassa", -(r.err || 0)]].filter(k => k[1]); return `<table class="led">${x.map(([n, v]) => `<tr><td>${n}</td><td>${v > 0 ? "+" : ""}${eur(r2(v))}</td></tr>`).join("")}<tr class="tot"><td>Utile</td><td class="${r.op < 0 ? "neg" : "pos"}">${eur(Math.round(r.op))}</td></tr></table>`; }

// ---------- finestre ----------
function drawModal() {
  const m = ui.modal, el = $("modal"); el.hidden = !m; if (!m) { el.innerHTML = ""; return; } let h = "", c = "";
  if (m.k === "day") { const r = m.rec; c = "receipt"; h = `<h2>Chiusura del giorno ${r.day}</h2><p class="sub">${esc(S.name)}. ${r.served} clienti serviti${r.lost ? `, ${r.lost} usciti senza comprare` : ""}. Reputazione ${r.rep}.</p>${ledTable(r)}${m.top.length ? `<p class="lab">I più venduti</p><div class="row" style="gap:12px">${m.top.map(([p, q]) => `<span class="row" style="gap:5px"><img src="${purl(p)}" alt="" style="width:32px;height:32px"><span style="font-size:14px;line-height:1.15">${PR[p].n}<br><b>${q}</b></span></span>`).join("")}</div>` : ""}${m.notes.length ? `<div class="warn">${m.notes.map(esc).join("<br>")}</div>` : ""}${S.money < 0 ? `<div class="warn"><b>Sei in rosso di ${eur(-S.money)}.</b> ${S.money < -8000 ? "Il negozio non può andare avanti senza un aiuto." : "Riduci le spese o chiedi un prestito in Conti, Banca."}</div>` : ""}${S.money < -8000 ? `<div class="acts"><button class="btn red" data-a="rescue">Accetta 15.000 € dalla banca</button><button class="btn alt" data-a="totitle">Dichiara fallimento</button></div>` : `<button class="btn red wide" style="margin-top:12px" data-a="nextday">Inizia il giorno ${S.day}</button>`}`; }
  else if (m.k === "deal") { const c = S.cands.find(k => k.id === m.id), p = acceptProb(c, m.w, m.tr), d = Math.round(p * 100); h = `<h2>Tratta con ${esc(c.name)}</h2><p>${ROLES[c.role].n}. Chiede ${eur(c.ask)} al giorno.${c.no ? " Ha già rifiutato una volta: al prossimo no se ne va." : ""}</p><p class="big" id="dw">${eur(m.w)}</p><input type="range" id="wage" min="${Math.round(c.wage * .65)}" max="${Math.round(c.wage * 1.35)}" value="${m.w}" aria-label="Stipendio al giorno"><div class="seg" style="margin:8px 0"><button data-a="contract" data-v="" class="${m.tr ? "" : "on"}">Indeterminato<small>Morale più alto</small></button><button data-a="contract" data-v="1" class="${m.tr ? "on" : ""}">In prova<small>7 giorni, licenziamento facile</small></button></div><p>Probabilità che accetti: <b id="dp">${d}%</b></p><div class="acts"><button class="btn red" data-a="offerjob">Fai l'offerta</button><button class="btn alt" data-a="cancel">Annulla</button></div>`; }
  else if (m.k === "fire") { const a = S.staff.find(k => k.id === m.id), f = fireCost(a); h = `<h2>Licenziare ${esc(a.name)}?</h2><p>Ecco quanto ti costerebbe:</p><table class="led">${f.rows.map(r => `<tr><td>${r[0]}</td><td>${eur(r[1])}</td></tr>`).join("")}<tr class="tot"><td>Totale</td><td>${eur(f.tot)}</td></tr></table>${f.trial ? `<p class="sub">È ancora in prova: puoi chiudere il contratto senza indennità.</p>` : `<div class="warn"><b>Rischio di vertenza: ${Math.round(f.risk * 100)}%.</b> Se ti fa causa e vince, paghi altri ${eur(f.amt)} entro pochi giorni. Anche il morale dei colleghi scende.</div>`}<div class="acts" style="display:grid"><button class="btn red" data-a="dofire">Licenzia e paga ${eur(f.tot)}</button>${f.deal ? `<button class="btn" data-a="dodeal">Accordo senza rischio di causa, ${eur(f.deal)}</button>` : ""}<button class="btn alt" data-a="cancel">Annulla</button></div>`; }
  else if (m.k === "intro") h = `<h2>Benvenuto in negozio!</h2><p>Sei il responsabile di <b>${esc(S.name)}</b>. Alle 8:00 si apre e hai già un po' di merce esposta.</p><p><b>1. Assumi un cassiere</b> in Personale. Finché non c'è, in cassa ci vai tu.</p><p><b>2. Ordina la merce</b> che finisce. Il camion la scarica in magazzino e gli addetti la portano sugli scaffali.</p><p><b>3. Dai ordini diretti:</b> tocca una persona della squadra, poi tocca dove deve lavorare. Tu sei quello con la stella.</p><p><b>Visuale:</b> un dito per spostarti, due dita per ingrandire e ruotare.</p><button class="btn red wide" style="margin-top:10px" data-a="cancel">Inizia</button>`.replace("Benvenuto in negozio!", "Il negozio è tuo!").replace("Tu sei quello con la stella", "La stella indica te");
  else if (m.k === "news") h = `<h2>Il negozio ora è in 3D</h2><p>La tua partita è rimasta com'era: soldi, merce, scaffali e squadra.</p><p><b>Visuale:</b> un dito per spostarti, due dita per ingrandire e ruotare. I muri davanti si abbassano da soli.</p><p><b>Terreni e mura:</b> in Negozio compri i terreni accanto e disegni col dito la forma del locale.</p><p><b>Arredi:</b> quando li metti o li sposti, adesso puoi girarli.</p><button class="btn red wide" style="margin-top:10px" data-a="cancel">Vediamo</button>`;
  else if (m.k === "ask") h = `<h2>${m.t}</h2><p>${m.d}</p><div class="acts"><button class="btn red" data-a="yes">${m.y}</button><button class="btn alt" data-a="cancel">Annulla</button></div>`;
  el.innerHTML = `<div class="${c}">${h}</div>`;
}
const ask = (t, d, y, f) => { ui.modal = { k: "ask", t, d, y, f }; drawModal(); };

// ---------- azioni ----------
function bestFor(o) { return S.staff.filter(a => !(a.task && a.task.k === "cash" && !a.boss) && a.role !== "guardia" && a.en > 5).sort((a, b) => (a.task && a.task.m ? 6 : 0) + a.queue.length * 4 + dist(a, o) / 8 - (a.role === "scaffalista" ? 3 : 0) - ((b.task && b.task.m ? 6 : 0) + b.queue.length * 4 + dist(b, o) / 8 - (b.role === "scaffalista" ? 3 : 0)))[0]; }
const emp = d => S.staff.find(a => a.id === +d.id);
const need = c => { if (S.money < c) { toast("Non hai abbastanza soldi", "bad"); return false; } return true; };
function back() { const c = ui.ctx || {}; if (ui.tab === "scegli" || (ui.tab === "prodotto" && c.o)) openSheet("scaffale", { o: c.o }); else if (ui.tab === "prodotto") openSheet("merce"); else if (ui.tab === "dip") { ui.sub.staff = "squadra"; openSheet("staff"); } }
const A = {
  sheet(d) { ui.tab === d.t ? closeSheet() : openSheet(d.t); }, close: closeSheet, back, sub(d) { ui.sub[d.g] = d.k; drawSheet(true); },
  speed(d) { ui.speed = +d.v; if (+d.v) ui.last = +d.v; },
  go(d) { const m = { assumi: ["staff", "staff", "assumi"], arredi: ["costruisci", "neg", "arredi"], ampliamenti: ["costruisci", "neg", "amplia"] }[d.t]; if (m) { ui.sub[m[1]] = m[2]; openSheet(m[0]); } else if (d.t === "ordini") { ui.dept = "cons"; openSheet("ordini"); } else if (d.t === "liberi") { const o = S.obj.find(k => k.slots && k.slots.some(s => !s.p)); if (o) { view.selObj = o.id; openSheet("scaffale", { o: o.id }); } } else openSheet(d.t); },
  open() { if (!S.open && (S.min >= CLOSE_AT)) return toast("Dopo le 20:00 non si può riaprire"); setOpen(!S.open); toast(S.open ? "Il negozio è aperto" : "Il negozio è chiuso"); },
  heat() { view.heat = !view.heat; if (view.heat) toast("Rosso: si vende molto. Blu: fermo"); }, center() { fitCam(); }, spin() { spin(Math.PI / 4); }, walls() { view.walls = { auto: "up", up: "down", down: "auto" }[view.walls]; lsSet(KEY + ":muri", view.walls); toast("Muri " + WALLN[view.walls]); },
  stop(d) { if (stopThief(+d.id)) snd("ok"); else toast("Nessuno è libero per inseguirlo", "bad"); },
  // ordini
  dept(d) { ui.dept = d.k; drawSheet(true); }, sup(d) { ui.sup = d.k; }, cart(d) { const p = PR[d.p], v = Math.max(0, (ui.cart[d.p] || 0) + d.v * p.cs); if (v) ui.cart[d.p] = v; else delete ui.cart[d.p]; }, clearcart() { ui.cart = {}; },
  fillcart() { for (const p of carried(S)) { const q = suggested(p); if (q) ui.cart[p] = q; } },
  buy() { const r = placeOrder(ui.cart, ui.sup); if (r.err) return toast(r.err, "bad"); ui.cart = {}; toast(`Ordine inviato: arriva ${r.day > S.day ? "domani" : "oggi"} alle ${hhmm(r.min)}`, "good"); ui.dept = "arrivo"; },
  autoord() { S.auto.on = !S.auto.on; S.auto.sup = ui.sup; R.hourChk = 1; }, res(d) { S.auto.reserve = clamp(S.auto.reserve + +d.v, 0, 50000); },
  // merce
  mf(d) { ui.mf = d.k; drawSheet(true); }, prod(d) { openSheet("prodotto", { p: d.p, o: ui.tab === "scaffale" ? ui.ctx.o : null }); },
  price(d) { const p = ui.ctx.p, v = +d.v; if (!v) delete S.prices[p]; else S.prices[p] = r2(clamp(priceOf(p) + v * (PR[p].price > 5 ? 2 : 1), .1, PR[p].price * 2.5)); bump(p); },
  offer(d) { setOffer(ui.ctx.p, +d.v, ui.offDays || 3); }, offdays(d) { ui.offDays = +d.v; const o = offerOf(ui.ctx.p); if (o) setOffer(ui.ctx.p, o, ui.offDays); },
  depoff(d) { const l = PLIST.filter(p => p.d === ui.mf && carried(S).includes(p.id)); l.forEach(p => setOffer(p.id, +d.v, 3)); toast(+d.v ? `${l.length} prodotti scontati del ${d.v}%` : "Offerte tolte dal reparto", "good"); },
  expose(d) { const p = PR[d.p]; for (const o of S.obj) if (o.slots && FURN[o.t].kinds.includes(p.kind)) { const i = o.slots.findIndex(k => !k.p); if (i >= 0) { assign(o, i, d.p); return toast(`${p.n}: esposto su ${FURN[o.t].n.toLowerCase()}`, "good"); } } toast(`Nessun posto libero adatto. Serve un altro arredo: ${Object.values(FURN).find(f => f.kinds && f.kinds.includes(p.kind)).n.toLowerCase()}`, "bad"); },
  // personale
  emp(d) { openSheet("dip", { id: +d.id }); }, command(d) { const a = emp(d); closeSheet(); select(a); }, autoemp(d) { const a = emp(d); a.auto = !a.auto; if (!a.auto && a.task && !a.task.m) setTask(a, null); }, role(d) { const a = emp(d); a.role = d.k; a.post = null; if (a.task && !a.task.m) setTask(a, null); toast(`${a.name}: ${ROLES[d.k].n.toLowerCase()}`); },
  train(d) { const a = emp(d); if (train(a, d.k)) { toast(`${STATS[d.k].n} migliorata`, "good"); snd("ok"); } }, raise(d) { const a = emp(d); a.wage += 5; a.mor = Math.min(100, a.mor + 9); toast(`${a.name} ora prende ${eur(a.wage)} al giorno`, "good"); }, bonus(d) { if (!need(100)) return; const a = emp(d); pay("staff", 100); a.mor = Math.min(100, a.mor + 12); toast("Il morale è salito", "good"); },
  deal(d) { const c = S.cands.find(k => k.id === +d.id); ui.modal = { k: "deal", id: c.id, w: c.ask, tr: false }; drawModal(); }, contract(d) { ui.modal.tr = !!d.v; drawModal(); },
  offerjob() { const m = ui.modal, c = S.cands.find(k => k.id === m.id), r = hire(c, m.w, m.tr); if (r === "ok") { ui.modal = null; toast(`${c.name} entra nella squadra!`, "good"); snd("goal"); ui.sub.staff = "squadra"; } else if (r === "gone") { ui.modal = null; toast(`${c.name} ha rifiutato e se ne va`, "bad"); } else { toast(`${c.name} rifiuta: ora chiede ${eur(c.ask)}`, "bad"); m.w = Math.max(m.w, 1); } drawModal(); },
  agency() { if (!need(150)) return; pay("staff", 150); newCands(); }, fire(d) { ui.modal = { k: "fire", id: +d.id }; drawModal(); },
  dofire() { doFire(""); }, dodeal() { doFire("deal"); },
  // conti
  loan(d) { if (S.loan) return; const v = +d.v; S.loan = { left: v * (1 + +d.i), rate: Math.round(v * (1 + +d.i) / d.d) }; pay("loanIn", v); toast(`Hai ricevuto ${eur(v)}`, "good"); }, payloan() { if (need(S.loan.left)) { pay("loanOut", S.loan.left); S.loan = null; } }, ad(d) { const a = ADS[d.k]; if (need(a.cost)) { pay("ads", a.cost); S.ads.push({ t: d.k, until: S.day + a.days - 1 }); toast(a.n + ": campagna partita", "good"); } },
  rescue() { pay("loanIn", 15000); const l = (S.loan ? S.loan.left : 0) + 18000; S.loan = { left: l, rate: Math.round(l / 40) }; ui.modal = null; drawModal(); },
  nextday() { ui.modal = null; drawModal(); save(); },
  // negozio
  buyland(d) { const l = LOTS().find(k => k.id === d.k); if (!l || !canBuyLot(l)) return toast("Prima compra un terreno confinante", "bad"); ask(`Comprare: ${l.n.toLowerCase()}?`, `${l.w * l.h} m² per ${eur(l.cost)}. Dopo potrai costruirci allargando le mura.`, "Compra", () => { if (!need(l.cost)) return; if (buyLot(l.id)) { snd("goal"); toast("Terreno tuo: ora puoi allargare le mura", "good"); if (view.wall) { replan(); fitLand(); } else if (ui.tab) drawSheet(); else focusOn(l.x + l.w / 2, l.y + l.h / 2); } }); },
  drawwalls() { closeSheet(); R.sel = null; view.ghost = null; view.wall = { mode: "add", a: null, b: null, plan: null, yaw: cam.yaw }; cam.to = { yaw: Math.round(cam.yaw / (Math.PI / 2)) * Math.PI / 2 }; fitLand(); drawPlace(); drawHud(); },
  wmode(d) { view.wall.mode = d.k; replan(); }, okwalls() { const w = view.wall, l = S.level; replan(); if (!w.plan || w.plan.err) return; const del = w.mode === "del"; if (applyArea(w.plan)) { w.a = w.b = w.plan = null; snd("goal"); toast(S.level > l ? `Ora sei: ${lvl().name}!` : del ? "Demolizione finita" : `Lavori finiti: il negozio ora è di ${areaTiles(S)} m²`, "good"); save(true); drawPlace(); } }, endwalls() { endWalls(); fitCam(); drawHud(); },
  sec(d) { const s = SECUR[d.k]; if (need(s.cost)) { pay("build", s.cost); S.sec[d.k] = true; toast(s.n + " installate", "good"); } },
  pat(d) { S.style[d.f] = d.k; }, sty(d) { S.style[d.f] = d.k; }, uni(d) { setUni(d.f, d.k); }, hat(d) { setUni("hat", d.k); }, urole(d) { ui.role = d.k; }, ureset() { delete S.uni.roles[ui.role]; },
  build(d) {
    closeSheet(); R.sel = null; const f = FURN[d.k], m = f.zone === "m", c = m ? [S.ww / 2, 1] : [cam.x, cam.z]; let best = null, bd = 1e9;
    const go = (x, y) => { const k = Math.abs(x + f.w / 2 - c[0]) + Math.abs(y - c[1]) + (f.slots && (y - YT()) % 3 ? 3 : 0); if (k < bd && !placeError(d.k, x, y)) { bd = k; best = [x, y]; } }; if (m) for (let y = 0; y < WH; y++) for (let x = 0; x < S.ww; x++) go(x, y); else eachCell((x, y) => { go(x, y); if (isTill({ t: d.k })) go(x - 1, y); });
    if (!best) toast("Non c'è spazio: sposta qualcosa o allarga le mura"); const [x, y] = best || [m ? 3 : 1, m ? 0 : YT() + 3]; view.ghost = { t: d.k, x, y, r: 0, err: placeError(d.k, x, y) }; const q = center(view.ghost); focusOn(q[0], q[1], .1); drawPlace(); },
  choose(d) { openSheet("scegli", { o: ui.ctx.o, i: +d.i }); }, assign(d) { const o = S.obj.find(k => k.id === ui.ctx.o); assign(o, ui.ctx.i, d.p); const w = whQty(d.p) + dockQty(d.p); openSheet("scaffale", { o: o.id }); toast(w ? `${PR[d.p].n}: gli addetti lo porteranno qui` : `${PR[d.p].n}: ora ordinalo, in magazzino non c'è`); if (!w && suggested(d.p)) ui.cart[d.p] = suggested(d.p); },
  refill(d) { const o = S.obj.find(k => k.id === ui.ctx.o), a = bestFor(o); if (!a) return toast("Nessuno è libero", "bad"); order(a, { k: "stock", o: o.id, s: +d.i }); toast(a.boss ? "Ci pensi tu" : `${a.name} ci pensa`, "good"); },
  move() { const o = S.obj.find(k => k.id === ui.ctx.o); closeSheet(); view.ghost = { t: o.t, x: o.x, y: o.y, r: rot(o), mv: o.id, slots: o.slots, err: null }; const q = center(o); focusOn(q[0], q[1], .1); drawPlace(); }, sell() { const o = S.obj.find(k => k.id === ui.ctx.o); ask(`Vendere: ${FURN[o.t].n.toLowerCase()}?`, `Recuperi ${eur(FURN[o.t].cost * .5)}. La merce esposta torna in magazzino.`, "Vendi", () => { closeSheet(); sellObj(o); }); },
  tocash(d) { const a = emp(d); order(a, { k: "cash", o: ui.ctx.o }, false); toast(a.boss ? "Vai in cassa" : `${a.name} va in cassa`, "good"); closeSheet(); }, wh() { ui.mf = "magazzino"; openSheet("merce"); },
  okplace() { const g = view.ghost; g.err = placeError(g.t, g.x, g.y, g.mv, g.r); if (g.err) return drawPlace(); if (g.mv) { const o = S.obj.find(k => k.id === g.mv); o.x = g.x; o.y = g.y; o.r = g.r; view.ghost = null; } else { const f = FURN[g.t]; if (!need(f.cost)) return; pay("build", f.cost); const o = mkObj(g.t, g.x, g.y, null, g.r); S.obj.push(o); view.ghost = null; if (o.slots) { relayout(); drawPlace(); snd("ok"); view.selObj = o.id; return openSheet("scaffale", { o: o.id }); } } relayout(); snd("ok"); drawPlace(); }, noplace() { view.ghost = null; drawPlace(); }, turnobj() { const g = view.ghost, w = FURN[g.t].w, c = g.c || (g.c = center(g)), r = (g.r + 1) % 4; Object.assign(g, r % 2 ? { x: Math.floor(c[0]), y: Math.round(c[1] - w / 2) } : { x: Math.round(c[0] - w / 2), y: Math.floor(c[1]) }, { r }); g.err = placeError(g.t, g.x, g.y, g.mv, g.r); drawPlace(); },
  // persona selezionata
  unsel() { R.sel = null; }, auto() { A.autoemp({ id: R.sel.a.id }); }, rest() { order(R.sel.a, { k: "rest" }, false); }, unq(d) { R.sel.a.queue.splice(+d.i, 1); }, cmd(d) { const c = ui.cmds[+d.i]; $("menu").hidden = true; c.f(); snd("ok"); },
  // opzioni
  optsnd() { S.snd = !S.snd; }, optpause() { ui.pauseMenu = !ui.pauseMenu; lsSet(KEY + ":pausa", ui.pauseMenu ? "1" : "0"); }, optopen() { S.autoOpen = !S.autoOpen; },
  copy() { const t = $("code"); t.value = serialize(); t.select(); const ok = () => toast("Codice copiato", "good"), no = () => { let r = false; try { r = document.execCommand("copy"); } catch (e) {} r ? ok() : toast("Tieni premuto sul testo e scegli Copia"); }; try { navigator.clipboard.writeText(t.value).then(ok, no); } catch (e) { no(); } return "keep"; },
  import() { const v = $("code").value.trim(); if (!v) return toast("Prima incolla un codice", "bad"), "keep"; let o; try { o = JSON.parse(v); if (!Array.isArray(o.obj) || !Array.isArray(o.staff)) throw 0; } catch (e) { return toast("Il codice non è valido o è incompleto", "bad"), "keep"; } ask("Caricare questo salvataggio?", "Prende il posto della partita in corso.", "Carica", () => { lsSet(KEY + ":backup", serialize()); loadGame(o); closeSheet(); resetView(); save(true); }); return "keep"; },
  totitle() { save(true); running = false; ui.modal = null; drawModal(); closeSheet(); showTitle(); }, cancel() { ui.modal = null; drawModal(); }, yes() { const f = ui.modal.f; ui.modal = null; drawModal(); f(); },
  // titolo
  budget(d) { readName(); ui.start.budget = +d.v; drawTitle(); }, tsty(d) { readName(); ui.start[d.f] = d.k; demoStyle(); drawTitle(); }, newform() { ui.form = true; drawTitle(); }, resume() { try { const old = !JSON.parse(saved).map; loadGame(saved); begin(); if (old) { lsSet(KEY + ":prima3d", saved); ui.modal = { k: "news" }; drawModal(); save(true); } } catch (e) { console.error(e); toast("Il salvataggio non si apre"); } },
  start() { readName(); const go = () => { if (saved) lsSet(KEY + ":backup", saved); const s = ui.start; newGame({ name: s.name, budget: s.budget, style: { wall: s.wall }, uni: { shirt: s.shirt, hatc: s.shirt } }); ui.cart = {}; begin(); ui.modal = { k: "intro" }; drawModal(); save(true); }; if (saved) ask("Iniziare da capo?", "La partita salvata viene sostituita.", "Nuova partita", go); else go(); }
};
function doFire(h) { const a = S.staff.find(k => k.id === ui.modal.id), f = fireCost(a); if (!need(h ? f.deal : f.tot)) return; fire(a, h); ui.modal = null; drawModal(); if (R.sel && R.sel.a === a) R.sel = null; ui.sub.staff = "squadra"; ui.tab = "staff"; toast(`${a.name} non lavora più qui`); }
function bump(p) { for (const o of S.obj) if (o.slots && o.slots.some(k => k.p === p)) o.v = (o.v || 0) + 1; }
function setOffer(p, d, n) { if (d) S.offers[p] = { d, until: S.day + n - 1 }; else delete S.offers[p]; bump(p); R.hourChk = Math.min(R.hourChk, 1); }
function setUni(f, v) { if (ui.role === "all") S.uni.all[f] = v; else { const base = ui.role === "capo" ? { shirt: "#fbfbf7", apron: "", pants: "#26334a", hat: "", hatc: "#d7263d" } : {}; S.uni.roles[ui.role] = Object.assign(base, S.uni.roles[ui.role], { [f]: v }); } }
function select(a) { R.sel = { k: "staff", a }; view.selObj = null; focusOn(a.x + .5, a.y + .5); }
function resetView() { view.ghost = view.wall = view.selObj = null; cam.yaw = .4; fitCam(true); }
function endWalls() { const w = view.wall; view.wall = null; cam.to = { yaw: w.yaw }; drawPlace(); }
function replan() { const w = view.wall; w.plan = w.a ? areaPlan(w.a[0], w.a[1], w.b[0], w.b[1], w.mode) : null; drawPlace(); }
function drawPlace() {
  const g = view.ghost, w = view.wall, el = $("place"); el.hidden = !g && !w;
  if (g) { const f = FURN[g.t]; el.innerHTML = `<p class="${g.err ? "err" : ""}">${g.err || `${f.n}: tocca un punto o trascina per spostarlo`}</p><div class="row"><button class="btn red" data-a="okplace" ${g.err ? "disabled" : ""}>${g.mv ? "Metti qui" : "Compra, " + eur(f.cost)}</button>${canTurn(g.t) ? `<button class="btn" style="flex:0 0 auto" data-a="turnobj">Gira</button>` : ""}<button class="btn alt" style="flex:0 0 auto" data-a="noplace">Annulla</button></div>`; }
  else if (w) {
    const p = w.plan, del = w.mode === "del", rn = p && p.map !== S.map ? Math.round(p.n * .8) : 0, t = !p ? (del ? "Trascina un dito sulla parte da togliere." : "Trascina un dito per disegnare la parte nuova, partendo dal negozio.") + " Con due dita sposti, ingrandisci e ruoti." : p.err || (del ? `Togli ${p.n} m² di negozio` : `${[p.n && `+${p.n} m² di negozio`, p.wh && `+${p.wh * WH} m² di magazzino`].filter(Boolean).join(", ")}${rn ? `. Affitto circa +${eur(rn)} al giorno` : ""}`);
    el.innerHTML = `<p class="${p && p.err ? "err" : ""}">${t}</p><div class="seg"><button data-a="wmode" data-k="add" class="${del ? "" : "on"}">Allarga</button><button data-a="wmode" data-k="del" class="${del ? "on" : ""}">Demolisci</button></div><div class="row" style="margin-top:9px"><button class="btn red" data-a="okwalls" ${p && !p.err ? "" : "disabled"}>${p && !p.err ? `${del ? "Demolisci" : "Costruisci"}, ${eur(p.cost)}` : del ? "Demolisci" : "Costruisci"}</button><button class="btn alt" style="flex:0 0 auto" data-a="endwalls">Fine</button></div>`;
  }
}

document.addEventListener("click", e => {
  const b = e.target.closest("[data-a]"); if (!b) { if (e.target.id === "modal" && ui.modal && ["ask", "deal", "fire"].includes(ui.modal.k)) A.cancel(); return; } if (b.disabled) return;
  const f = A[b.dataset.a]; if (!f) return; const r = f(b.dataset); if (running) { if (ui.tab && r !== "keep" && !["sub", "dept", "mf"].includes(b.dataset.a)) drawSheet(); drawHud(); }
});
document.addEventListener("input", e => {
  const t = e.target;
  if (t.id === "wage") { const m = ui.modal, c = S.cands.find(k => k.id === m.id); m.w = +t.value; $("dw").textContent = eur(m.w); $("dp").textContent = Math.round(acceptProb(c, m.w, m.tr) * 100) + "%"; }
  else if (t.id === "shopname") S.name = t.value.trim() || "Supermercato";
  else if (t.id === "newname") { ui.start.name = t.value; S.name = t.value.trim() || "Il mio Super"; }
  else if (t.dataset.col) { if (t.dataset.col === "uni") setUni(t.dataset.f, t.value); else if (t.dataset.col === "tsty") { ui.start[t.dataset.f] = t.value; demoStyle(); } else S.style[t.dataset.f] = t.value; }
});
document.addEventListener("change", e => { if (e.target.dataset.col && running) drawSheet(); });

// ---------- tocchi sul negozio ----------
const ptr = new Map(); let drag = null, two = null;
const pair = () => { const [a, b] = [...ptr.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), t: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
const cellAt = (sx, sy) => { const [x, z] = ground(sx, sy); return [Math.floor(x), z > WH + .5 && z < WH + 1 ? WH + 1 : Math.floor(z)]; };
function footBox(g) { const c = solidCells(g), xs = c.map(k => k[0]), ys = c.map(k => k[1]); return rayBox(Math.min(...xs) - .3, 0, Math.min(...ys) - .3, Math.max(...xs) + 1.3, 1.6, Math.max(...ys) + 1.3) !== null; }
function initInput() {
  cv.addEventListener("pointerdown", e => {
    if (ac === null) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (x) { ac = false; } if (ac && ac.state === "suspended") ac.resume();
    const X = e.clientX, Y = e.clientY; ptr.set(e.pointerId, [X, Y]); try { cv.setPointerCapture(e.pointerId); } catch (x) {} if (cam.to && running) cam.to = null; camApply();
    if (ptr.size === 1) {
      drag = { x: X, y: Y, g0: ground(X, Y), mv: false }; const g = view.ghost, w = view.wall;
      if (g) { ray(X, Y); if (footBox(g)) drag.g = [drag.g0[0] - g.x, drag.g0[1] - g.y]; }
      else if (w) { drag.w = { a: cellAt(X, Y), old: [w.a, w.b] }; if (w.a) { const xs = [Math.min(w.a[0], w.b[0]), Math.max(w.a[0], w.b[0])], ys = [Math.min(w.a[1], w.b[1]), Math.max(w.a[1], w.b[1])]; for (const i of [0, 1]) for (const j of [0, 1]) { const [px, py] = P2(xs[i] + i, .5, ys[j] + j); if (Math.hypot(px - X, py - Y) < 30) drag.w.a = [xs[1 - i], ys[1 - j]]; } } }
    } else { if (drag && drag.w && drag.mv) { [view.wall.a, view.wall.b] = drag.w.old; replan(); } drag = null; two = ptr.size === 2 ? pair() : null; }
  });
  cv.addEventListener("pointermove", e => {
    if (!ptr.has(e.pointerId) || !running) return; const X = e.clientX, Y = e.clientY; ptr.set(e.pointerId, [X, Y]);
    if (two && ptr.size === 2) { const n = pair(), g0 = ground(two.x, two.y); let da = n.t - two.t; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; cam.yaw += da; cam.dist *= two.d / n.d; clampCam(); keep(g0, n.x, n.y); two = n; $("menu").hidden = true; return; }
    if (!drag) return; if (!drag.mv && Math.hypot(X - drag.x, Y - drag.y) < 9) return; drag.mv = true; $("menu").hidden = true;
    drag.at = [X, Y]; if (drag.w) wallTo(X, Y);
    else if (drag.g) { const [x, z] = ground(X, Y); moveGhost(Math.round(x - drag.g[0]), Math.round(z - drag.g[1])); } else keep(drag.g0, X, Y);
  });
  const up = e => { if (!ptr.has(e.pointerId)) return; ptr.delete(e.pointerId); two = null; if (drag && !drag.mv && e.type === "pointerup" && running) tap(e.clientX, e.clientY); drag = null; };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", e => { e.preventDefault(); if (!running) return; const g = ground(e.clientX, e.clientY); if (e.shiftKey) cam.yaw += (e.deltaX + e.deltaY) / 400; else cam.dist *= Math.exp(e.deltaY / 600); clampCam(); keep(g, e.clientX, e.clientY); }, { passive: false });
}
function wallTo(X, Y) { const w = view.wall, c = cellAt(X, Y); if (w && (!w.b || w.a !== drag.w.a || c[0] !== w.b[0] || c[1] !== w.b[1])) { w.a = drag.w.a; w.b = c; replan(); } }
function edgePan(dt) { // col dito vicino al bordo la vista scorre da sola
  if (!drag || !drag.mv || !drag.at || !(drag.w || drag.g)) return; const [X, Y] = drag.at, m = 34, dx = X < m ? -1 : X > VW - m ? 1 : 0, dy = Y < 70 + m ? -1 : Y > VH - 90 - m ? 1 : 0; if (!dx && !dy) return;
  const v = cam.dist * .28 * dt, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); cam.x += (dx * c + dy * s) * v; cam.z += (dy * c - dx * s) * v; clampCam(); camApply(); if (drag.w) wallTo(X, Y); else { const [x, z] = ground(X, Y); moveGhost(Math.round(x - drag.g[0]), Math.round(z - drag.g[1])); }
}
function keep(g, x, y) { camApply(); const n = ground(x, y); cam.x += g[0] - n[0]; cam.z += g[1] - n[1]; clampCam(); camApply(); } // il punto toccato resta sotto il dito
function moveGhost(x, y) { const g = view.ghost; if (g.x === x && g.y === y) return; g.x = x; g.y = y; g.c = null; g.err = placeError(g.t, x, y, g.mv, g.r); drawPlace(); }
const OBJH = { ort: 1.3, sur: 1, iso: 1.3, cas: 1.2, aut: 1.4, pia: 1.1 };
function hit(sx, sy) {
  const near = (l, h, m) => { let b = null, bd = 1e9; for (const p of l) { const X = p.x + .5 + (p.ox || 0), Z = p.y + .5 + (p.oy || 0), [x0, y0] = P2(X, .1, Z), [x1, y1] = P2(X, h, Z), t = clamp((sy - y0) / ((y1 - y0) || 1), 0, 1), d = Math.hypot(sx - x0 - (x1 - x0) * t, sy - y0 - (y1 - y0) * t); if (d < Math.max(m, Math.abs(y1 - y0) * .28) && d < bd) { bd = d; b = p; } } return b; };
  const th = near(R.cust.filter(c => c.st === "flee"), 1.4, 34); if (th) return { k: "thief", c: th };
  const st = near(S.staff, 1.4, 19); if (st) return { k: "staff", a: st };
  ray(sx, sy); let o = null, bd = 1e9; for (const k of S.obj) { const cs = solidCells(k), x0 = Math.min(...cs.map(c => c[0])), y0 = Math.min(...cs.map(c => c[1])), d = rayBox(x0, 0, y0, Math.max(...cs.map(c => c[0])) + 1, OBJH[k.t] || 1.95, Math.max(...cs.map(c => c[1])) + 1); if (d !== null && d < bd) { bd = d; o = k; } }
  if (!R.sel) { const c = near(R.cust, 1.4, 13); if (c && (!o || Math.hypot(camera.position.x - c.x - .5, camera.position.y - .7, camera.position.z - c.y - .5) < bd + 1)) return { k: "cust", c }; }
  const [gx, gz] = ground(sx, sy), d = S.dirt.find(d => Math.hypot(d.x + .5 - gx, d.y + .6 - gz) < .42); if (d && !(o && bd < _ro.distanceTo(new THREE.Vector3(gx, 0, gz)) - .3)) return { k: "dirt", d };
  if (o) return { k: "obj", o };
  ray(sx, sy); for (const l of LOTS()) if (canBuyLot(l)) { const [x, z] = signPos(l); if (rayBox(x - 1.1, 0, z - .8, x + 1.1, 2, z + .8) !== null) return { k: "lot", l }; }
  if (gx > 0 && gx < 3 && gz > .8 && gz < 4.2) return { k: "dock" }; if (gx > S.ww - 2 && gx < S.ww && gz > 0 && gz < 4) return { k: "break" };
  const [x, y] = cellAt(sx, sy), l = lotAt(x, y); if (l && !owned(l.id) && !inStore(x, y)) return { k: "lot", l }; return { k: "tile", x, y };
}
function tap(sx, sy) {
  if (!$("menu").hidden) { $("menu").hidden = true; return; }
  if (ui.tab) { closeSheet(); drawHud(); return; }
  if (view.wall) { const l = lotAt(...cellAt(sx, sy)); if (l && !owned(l.id)) A.buyland({ k: l.id }); return; }
  if (view.ghost) { const g = view.ghost, [x, z] = ground(sx, sy), w = isTill(g) ? 3 : fw(g), v = rot(g) % 2; return moveGhost(Math.floor(x - (v ? 0 : (w - 1) / 2)), Math.floor(z - (v ? (w - 1) / 2 : isTill(g) ? .5 : 0))); }
  const h = hit(sx, sy), sel = R.sel && R.sel.a;
  if (h.k === "thief") return A.stop({ id: h.c.id });
  if (h.k === "staff") { if (sel === h.a) R.sel = null; else R.sel = { k: "staff", a: h.a }; snd("ok"); return drawHud(); }
  if (sel) return orderMenu(sel, h, sx, sy);
  if (h.k === "obj") { const c = center(h.o); openSheet(h.o.slots ? "scaffale" : "arredo", { o: h.o.id }); view.selObj = h.o.id; if (innerWidth < 900) focusOn(c[0], c[1], .19); return; }
  if (h.k === "lot") return canBuyLot(h.l) ? A.buyland({ k: h.l.id }) : toast(`${h.l.n}: prima compra un terreno confinante`);
  if (h.k === "dirt") { const a = bestFor(h.d); if (a) { order(a, { k: "clean", d: h.d.id }); toast(a.boss ? "Pulisci tu" : `${a.name} va a pulire`); } return; }
  if (h.k === "dock") return A.wh();
  if (h.k === "cust") { const c = h.c, n = c.cart.reduce((s, k) => s + bq(k[1]), 0); toast(c.paid ? "Ha finito la spesa" : `Cliente ${c.sat > 74 ? "di buon umore" : c.sat > 48 ? "sereno" : "di cattivo umore"}: ${n} pezzi nel cestino, ${c.list.length} da cercare`); }
}
function orderMenu(a, h, sx, sy) {
  const c = [], who = a.boss ? "Tu" : a.name.split(" ")[0]; let t = who + ":";
  const add = (n, f, p, s) => c.push({ n, f, p, s });
  if (h.k === "obj") {
    const o = h.o;
    if (o.slots) { const l = o.slots.map((k, i) => ({ k, i })).filter(x => x.k.p); l.forEach(({ k, i }) => { const w = whQty(k.p) + dockQty(k.p); if (bq(k.b) < PR[k.p].cap) add("Rifornisci " + PR[k.p].n.toLowerCase(), () => w ? order(a, { k: "stock", o: o.id, s: i }) : toast("In magazzino non ce n'è: ordinalo", "bad"), k.p, w ? `${bq(k.b)}/${PR[k.p].cap}` : "finito"); }); const r = l.filter(({ k }) => whQty(k.p) + dockQty(k.p) && bq(k.b) < PR[k.p].cap); if (r.length > 1) c.unshift({ n: "Rifornisci tutto lo scaffale", f: () => r.forEach(({ i }) => order(a, { k: "stock", o: o.id, s: i })) }); if (!c.length) add("È già pieno", () => {}); add("Apri lo scaffale", () => { view.selObj = o.id; openSheet("scaffale", { o: o.id }); }); }
    else if (o.t === "cas") add("Vai in cassa " + tillNo(o.id), () => order(a, { k: "cash", o: o.id }, false));
    else if (FURN[o.t].cap) add("Sistema la merce consegnata", () => { const w = wantUnload(); w ? order(a, w) : toast("Non c'è niente da sistemare"); });
  }
  else if (h.k === "dock") add("Sistema la merce consegnata", () => { const w = wantUnload(); w ? order(a, w) : toast(poolUsed(false, "dock") + poolUsed(true, "dock") ? "Il magazzino è pieno" : "Non c'è niente da sistemare"); });
  else if (h.k === "break") add("Fai una pausa", () => order(a, { k: "rest" }));
  else if (h.k === "dirt") add("Pulisci qui", () => order(a, { k: "clean", d: h.d.id }));
  if (h.k === "tile" || (h.k === "obj" && h.o.t === "pia")) { if (h.k === "tile" && freeAt(R.G, h.x, h.y) && (h.y < WH + 1 || inStore(h.x, h.y))) add("Vai qui", () => order(a, { k: "goto", x: h.x, y: h.y })); if (h.k === "tile" && inStore(h.x, h.y)) add("Pattuglia il negozio", () => order(a, { k: "patrol" }, false)); if (S.dirt.length) add("Pulisci i pavimenti", () => S.dirt.slice(0, 5).forEach(d => order(a, { k: "clean", d: d.id })), null, String(S.dirt.length)); if (a.queue.length || a.task && a.task.m) add("Annulla gli ordini", () => { a.queue = []; setTask(a, null); }); }
  if (!c.length) { R.sel = null; return drawHud(); }
  ui.cmds = c; const m = $("menu"); m.innerHTML = `<p>${esc(t)}</p>` + c.map((k, i) => `<button data-a="cmd" data-i="${i}">${k.p ? img(k.p) : ""}${k.n}${k.s ? `<small>${k.s}</small>` : ""}</button>`).join(""); m.hidden = false;
  const r = m.getBoundingClientRect(); m.style.left = clamp(sx - r.width / 2, 8, VW - r.width - 8) + "px"; m.style.top = clamp(sy - r.height - 14 < 62 ? sy + 14 : sy - r.height - 14, 62, Math.max(62, VH - r.height - 84)) + "px";
}

// ---------- schermata iniziale ----------
const readName = () => { const n = $("newname"); if (n) ui.start.name = n.value.trim() || "Il mio Super"; };
function demoStyle() { S.style.wall = ui.start.wall; S.uni.all.shirt = S.uni.all.hatc = ui.start.shirt; }
function showTitle() {
  view.title = true; view.heat = false; view.ghost = view.wall = view.selObj = null; ui.form = !saved; for (const i of ["hud", "side", "nav", "alerts", "who", "place", "chase", "menu"]) $(i).hidden = true;
  newGame({ name: ui.start.name }); demoStyle(); const add = r => { const a = mkStaff(r, 7); prepAgent(a, 1); S.staff.push(a); }; add("cassiere"); add("scaffalista"); add("scaffalista"); S.offers = { mele: { d: 20, until: 9 }, cola: { d: 30, until: 9 } };
  S.wh = {}; for (const p of carried(S)) S.wh[p] = [[400, 99]]; S.min = 560; S.open = true; R.spawn = 0; for (let i = 0; i < 700; i++) step(.05);
  fitCam(true); drawTitle();
}
function drawTitle() {
  if (running) return; const s = ui.start, el = $("title"); el.hidden = false; let c = null; if (saved) try { c = JSON.parse(saved); } catch (e) { saved = null; }
  el.innerHTML = `<div class="in"><h1>Il mio supermercato</h1>${c && !ui.form ? `<p style="font-weight:600">${esc(c.name)}: giorno ${+c.day}, ${eur(Math.round(+c.money))} in cassa.</p><button class="btn red wide" data-a="resume">Continua</button><button class="btn alt wide" style="margin-top:12px" data-a="newform">Nuova partita</button>` : `<p class="lab" style="margin-top:0">Come si chiama?</p><input type="text" id="newname" maxlength="22" value="${esc(s.name)}"><p class="lab">Capitale iniziale</p><div class="seg">${[[50000, "Difficile"], [100000, "Normale"], [150000, "Facile"]].map(([v, n]) => `<button data-a="budget" data-v="${v}" class="${s.budget === v ? "on" : ""}">${eur(v)}<small>${n}</small></button>`).join("")}</div><p class="lab">Colore dei muri</p>${sws("tsty", "wall", ["#f6c445", "#ef8a5a", "#e2606a", "#8f7ad0", "#5b9ad8", "#4fb3a8", "#f3ead6"], s.wall)}<p class="lab">Colore delle divise</p>${sws("tsty", "shirt", ["#d7263d", "#f2852a", "#4fa84a", "#1f5fae", "#7a4ac0", "#e86aa4", "#2b2f36"], s.shirt)}<button class="btn red wide" data-a="start">Apri il negozio</button>${c ? `<button class="btn alt wide" style="margin-top:12px" data-a="resume">Torna alla partita salvata</button>` : ""}`}</div>`;
}
function begin() { running = true; view.title = false; cam.yaw = .4; $("title").hidden = true; for (const i of ["hud", "side", "nav", "alerts"]) $(i).hidden = false; ui.speed = 1; closeSheet(); resize(); resetView(); drawHud(); }

// ---------- ciclo ----------
let lt = 0, hudT = 0, saveT = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - lt) / 1000 || 0); lt = now;
  const stop = running && (ui.modal || view.wall || (ui.tab && ui.pauseMenu)), sp = running ? (ui.slow ? Math.min(1, ui.speed) : ui.speed) : 1;
  if (!stop) { let t = dt * sp; while (t > 0) { step(Math.min(.05, t)); t -= .05; if (running && ui.modal) break; } if (!running && S.min > 1100) S.min = 600; }
  edgePan(dt); drawWorld(now);
  if (running) { if ((hudT -= dt) <= 0) { hudT = .25; drawHud(); } if ((saveT += dt) > 12) { saveT = 0; save(); } }
}
function boot(d) {
  try { initWorld(); } catch (e) { console.error(e); const t = $("title"); t.hidden = false; t.innerHTML = `<div class="in"><h1>Il mio supermercato</h1><p>Questo browser non riesce a mostrare il 3D. Aggiornalo o provane un altro: la tua partita resta salvata.</p></div>`; return; }
  saved = lsGet(KEY); view.walls = WALLN[lsGet(KEY + ":muri")] ? lsGet(KEY + ":muri") : "auto"; if (saved) try { const o = JSON.parse(saved); if (!o.obj || !o.staff) throw 0; } catch (e) { lsSet(KEY + ":rotto", saved); saved = null; }
  ui.pauseMenu = lsGet(KEY + ":pausa") !== "0"; initInput(); resize();
  if (d && d.g) { try { loadGame(d.g); saved = d.g; begin(); } catch (e) { showTitle(); } } else showTitle();
  resize(); addEventListener("resize", resize); initCloud(); requestAnimationFrame(frame);
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load(`20px "Lilita One"`), document.fonts.load(`700 12px Figtree`)]).then(redrawSigns).catch(() => {});
  addEventListener("visibilitychange", () => { if (document.hidden) save(true); }); addEventListener("pagehide", () => save(true));
}
if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ g: running ? serialize() : null }));
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(boot); else boot((window.claude && window.claude.hot && window.claude.hot.data) || {});
