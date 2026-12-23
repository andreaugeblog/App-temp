// Disegno: tutto vettoriale su canvas, luce dall'alto a sinistra.
"use strict";

let cv, cx, DPR = 1, VW = 0, VH = 0;
const cam = { x: 0, y: 0, z: 1, fit: 1 };
let stat = null, statKey = "";
const view = { heat: false, ghost: null, hover: null, selObj: null, title: false };
const FONT = '"Lilita One","Arial Rounded MT Bold",system-ui,sans-serif', FONT2 = 'Figtree,system-ui,sans-serif';

function shade(h, k) { // k>0 schiarisce, k<0 scurisce
  const n = parseInt(h.slice(1), 16), f = v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k));
  return "#" + [n >> 16, n >> 8 & 255, n & 255].map(v => clamp(f(v), 0, 255).toString(16).padStart(2, "0")).join("");
}
const lum = h => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; };
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function box(c, x, y, w, h, r, f, s) { rr(c, x, y, w, h, r); c.fillStyle = f; c.fill(); if (s) { c.strokeStyle = s; c.stroke(); } }
function ell(c, x, y, a, b, f, rot = 0) { c.beginPath(); c.ellipse(x, y, a, b, rot, 0, 7); c.fillStyle = f; c.fill(); }
function poly(c, p, f) { c.beginPath(); p.forEach((k, i) => i ? c.lineTo(k[0], k[1]) : c.moveTo(k[0], k[1])); c.closePath(); c.fillStyle = f; c.fill(); }
function line(c, p, col, w) { c.beginPath(); p.forEach((k, i) => i ? c.lineTo(k[0], k[1]) : c.moveTo(k[0], k[1])); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = "round"; c.stroke(); }

// ---------- prodotti: riquadro 24x24, base in basso ----------
const SH = {
  apple(c, a, b) { ell(c, 12, 14.5, 8, 7.5, a); ell(c, 9, 12, 2.6, 2, shade(a, .45), -.6); line(c, [[12, 8], [13, 4.5]], "#6b4a2a", 1.6); ell(c, 16, 5.6, 3, 1.5, "#4d9a38", -.4); },
  tomato(c, a, b) { ell(c, 12, 14.5, 8.6, 7.4, a); ell(c, 8.8, 12, 2.6, 1.8, shade(a, .4), -.6); for (let i = 0; i < 5; i++) ell(c, 12 + Math.cos(i * 1.257 - 1.57) * 3, 8 + Math.sin(i * 1.257 - 1.57) * 1.8, 2.4, 1.1, b, i * 1.257 - 1.57); },
  banana(c, a, b) { c.beginPath(); c.moveTo(4, 7); c.quadraticCurveTo(5, 20, 20, 18.5); c.quadraticCurveTo(22, 17, 20.5, 15.5); c.quadraticCurveTo(10, 15.5, 7.6, 5.6); c.closePath(); c.fillStyle = a; c.fill(); c.beginPath(); c.moveTo(4.6, 9); c.quadraticCurveTo(7, 18.5, 20, 17.5); c.strokeStyle = shade(a, -.18); c.lineWidth = 1.3; c.stroke(); box(c, 4, 3.6, 3.6, 3, 1, b); },
  lettuce(c, a, b) { ell(c, 12, 14, 9.4, 8, b); ell(c, 7.6, 13, 4.6, 5.4, a, .4); ell(c, 16.4, 13, 4.6, 5.4, a, -.4); ell(c, 12, 11.6, 4.8, 6, shade(a, .28)); line(c, [[12, 8], [12, 17]], shade(a, .6), 1.2); },
  potato(c, a, b) { ell(c, 12, 14.5, 9, 6.6, a, -.25); ell(c, 9, 12, 3, 1.6, shade(a, .35), -.4); ell(c, 14, 15.5, 1, .8, b); ell(c, 9.5, 17, .9, .7, b); ell(c, 16.5, 12.5, .8, .6, b); },
  carrot(c, a, b) { line(c, [[9, 6], [7, 2.5]], b, 2.2); line(c, [[10, 6], [11, 2]], b, 2.2); poly(c, [[5.5, 8], [13.5, 5.5], [20, 21.5], [18.6, 22]], a); ell(c, 9.6, 7, 4.3, 2.8, a, -.3); line(c, [[10, 11], [13, 10]], shade(a, -.2), 1); line(c, [[13, 15], [15.6, 14]], shade(a, -.2), 1); },
  lemon(c, a, b) { ell(c, 12, 14, 8, 6.6, a, .3); ell(c, 19.6, 16.6, 2, 1.6, a, .3); ell(c, 4.6, 11.4, 1.8, 1.4, a, .3); ell(c, 9.6, 11.4, 2.6, 1.5, shade(a, .5), .1); },
  zucchini(c, a, b) { c.save(); c.translate(12, 13); c.rotate(-.5); box(c, -9.5, -3.6, 19, 7.4, 3.7, a); box(c, -7.5, -2.2, 14, 1.5, .8, b); box(c, 8.6, -1.8, 3, 3.6, 1, "#a7b86a"); c.restore(); },
  berry(c, a, b) { c.beginPath(); c.moveTo(12, 22); c.bezierCurveTo(4, 17, 3, 8, 8, 7.4); c.quadraticCurveTo(12, 6.4, 16, 7.4); c.bezierCurveTo(21, 8, 20, 17, 12, 22); c.fillStyle = a; c.fill(); for (const p of [[8, 11], [12, 12], [16, 11], [10, 15.4], [14, 15.4], [12, 18.6]]) ell(c, p[0], p[1], .8, 1.1, "#ffe08a"); poly(c, [[6, 8.6], [9, 4.6], [12, 6.4], [15, 4.6], [18, 8.6], [12, 9]], b); },
  loaf(c, a, b) { box(c, 2.5, 8.5, 19, 13, 6, b); box(c, 3, 7.5, 18, 12, 6, a); for (const x of [7, 11.5, 16]) line(c, [[x, 9.5], [x + 2.4, 14]], shade(a, .5), 1.8); },
  baguette(c, a, b) { c.save(); c.translate(12, 13); c.rotate(-.75); box(c, -11.5, -3.2, 23, 6.8, 3.4, b); box(c, -11.5, -3.6, 23, 6, 3, a); for (const x of [-7, -2.4, 2.2, 6.8]) line(c, [[x, -2.2], [x + 1.8, 1]], shade(a, .5), 1.4); c.restore(); },
  buns(c, a, b) { ell(c, 7.5, 16.5, 5.6, 5, b); ell(c, 7.5, 15.8, 5.6, 4.8, a); ell(c, 16.5, 16.5, 5.6, 5, b); ell(c, 16.5, 15.8, 5.6, 4.8, a); ell(c, 12, 11.4, 5.8, 4.9, shade(a, .12)); ell(c, 10.4, 9.8, 1.8, 1, shade(a, .55), -.4); },
  croissant(c, a, b) { c.beginPath(); c.moveTo(2.5, 18.5); c.quadraticCurveTo(3, 6.5, 12, 6.5); c.quadraticCurveTo(21, 6.5, 21.5, 18.5); c.quadraticCurveTo(17.5, 18, 16, 14.8); c.quadraticCurveTo(12, 12.8, 8, 14.8); c.quadraticCurveTo(6.5, 18, 2.5, 18.5); c.fillStyle = a; c.fill(); for (const p of [[[9, 7], [8, 14.5]], [[15, 7], [16, 14.5]], [[5, 10], [6.6, 16]], [[19, 10], [17.4, 16]]]) line(c, p, b, 1.3); },
  focaccia(c, a, b) { box(c, 2.5, 9.5, 19, 11, 3, shade(a, -.3)); box(c, 2.5, 7.5, 19, 11, 3, a); for (const p of [[7, 11], [12, 13.6], [17, 10.8], [8, 15.4], [16.4, 15.6]]) ell(c, p[0], p[1], 1.5, 1.1, shade(a, -.2)); for (const p of [[10, 10], [14.4, 11.6], [12, 16.6]]) ell(c, p[0], p[1], 1.4, .7, b, .6); },
  slice(c, a, b) { poly(c, [[3, 8], [21, 8], [12, 22.5]], a); box(c, 2, 4.6, 20, 4.6, 2.3, "#c98a45"); for (const p of [[8.6, 11.4], [14.8, 11.8], [11.8, 16]]) ell(c, p[0], p[1], 1.9, 1.7, b); ell(c, 12, 10.6, 1.5, .8, "#4d9a38", .5); },
  carton(c, a, b) { poly(c, [[6, 8], [9, 3], [15, 3], [18, 8]], shade(b, -.12)); box(c, 8.6, 1.4, 6.8, 2.4, .6, b); box(c, 6, 8, 12, 14, 1, a); box(c, 6, 13, 12, 6, 0, b); box(c, 15.4, 8, 2.6, 14, 1, "rgba(0,0,0,.1)"); ell(c, 11, 16, 2.1, 2.1, a); },
  minicarton(c, a, b) { box(c, 6.4, 10, 11.2, 12, 1, a); poly(c, [[6.4, 10], [8.6, 7], [15.4, 7], [17.6, 10]], b); box(c, 6.4, 14, 11.2, 4.4, 0, b); },
  tub(c, a, b) { poly(c, [[5, 9.5], [19, 9.5], [17.4, 22], [6.6, 22]], a); box(c, 4, 7, 16, 3.4, 1.4, b); poly(c, [[5.6, 13.5], [18.4, 13.5], [17.8, 18.4], [6.2, 18.4]], b); ell(c, 12, 16, 2, 1.6, a); },
  pouch(c, a, b) { box(c, 4.4, 7, 15.2, 15, 3.4, a, null); box(c, 4.4, 4.6, 15.2, 3.4, 1, b); ell(c, 12, 15, 5.4, 5, "#ffffff"); ell(c, 10.4, 13.2, 1.6, 1, "#dcecf5", -.4); line(c, [[6, 20], [18, 20]], b, 1.4); },
  wedge(c, a, b) { poly(c, [[2.5, 14.5], [20, 7], [21.5, 13], [21.5, 21], [2.5, 21]], a); poly(c, [[2.5, 14.5], [20, 7], [21.5, 13]], shade(a, .35)); poly(c, [[20, 7], [22.4, 12], [22.4, 21], [21, 21], [21, 13]], b); for (const p of [[8, 18], [14, 16.6], [17.6, 19]]) ell(c, p[0], p[1], .9, .7, shade(a, -.18)); },
  brick(c, a, b) { box(c, 4.5, 6.5, 15, 15.5, 1.6, a); box(c, 4.5, 11, 15, 6.4, 0, b); box(c, 4.5, 4.8, 15, 3, 1, shade(a, .22)); ell(c, 12, 14.2, 3, 2.1, shade(a, .5)); },
  eggs(c, a, b) { for (const x of [6.4, 12, 17.6]) ell(c, x, 11.6, 3, 4, shade(a, .3)); box(c, 2.4, 12.6, 19.2, 8.6, 2, b); for (const x of [6.4, 12, 17.6]) ell(c, x, 16.6, 2.2, 2.2, shade(b, -.18)); },
  tray(c, a, b) { box(c, 2, 9, 20, 12.6, 2.4, "#d9dde0"); box(c, 2, 7.8, 20, 12.4, 2.4, b); ell(c, 9, 13.8, 4.8, 3.6, a, -.2); ell(c, 15.4, 14.6, 4.4, 3.4, shade(a, -.08), .3); ell(c, 8, 12.4, 1.8, .9, shade(a, .4)); },
  steak(c, a, b) { box(c, 2, 9, 20, 12.6, 2.4, "#2b2f36"); c.beginPath(); c.moveTo(5, 13); c.bezierCurveTo(6, 7.6, 15, 8.6, 19.4, 11.4); c.bezierCurveTo(21, 16, 15, 19.4, 10.4, 18.6); c.bezierCurveTo(6.6, 18.4, 4.4, 16.6, 5, 13); c.fillStyle = b; c.fill(); ell(c, 12, 13.6, 5.8, 3.4, a, .15); ell(c, 15.6, 13.4, 1.3, 1.6, "#fff6ee"); },
  ham(c, a, b) { box(c, 3, 6, 18, 15.6, 2, "#cfe3ee"); for (let i = 0; i < 3; i++) { ell(c, 9 + i * 3, 13.8, 5, 5.6, "#fbe6e2"); ell(c, 9 + i * 3, 13.8, 4.2, 4.8, shade(a, i * .08)); } box(c, 3, 6, 18, 3.2, 1.4, "#d43a5a"); },
  salami(c, a, b) { c.save(); c.translate(12, 13); c.rotate(-.45); box(c, -10, -4, 16, 8.4, 4, shade(a, -.25)); box(c, -10, -4, 16, 3, 1.5, shade(a, .1)); ell(c, 6, .2, 3, 4.2, a); for (const p of [[5.4, -1.6], [7, .6], [5.2, 2]]) ell(c, p[0], p[1], .7, .7, b); line(c, [[-10, 0], [-12, 0]], "#f4e6c8", 1.6); c.restore(); },
  wurst(c, a, b) { box(c, 3, 5.6, 18, 16.4, 2, b); for (const y of [9, 13, 17]) { box(c, 5, y - 1.6, 14, 3.6, 1.8, a); box(c, 6.6, y - 1, 8, .9, .4, shade(a, .4)); } },
  fish(c, a, b) { c.beginPath(); c.moveTo(2, 13); c.quadraticCurveTo(9, 5, 17, 12); c.lineTo(22, 7.4); c.quadraticCurveTo(20.4, 13, 22, 18.6); c.lineTo(17, 14.4); c.quadraticCurveTo(9, 21, 2, 13); c.fillStyle = a; c.fill(); c.beginPath(); c.moveTo(3.4, 14.4); c.quadraticCurveTo(9.5, 18.6, 16, 14.2); c.strokeStyle = b; c.lineWidth = 1.8; c.stroke(); ell(c, 6, 11.8, 1, 1, "#23303a"); line(c, [[9.4, 9.8], [10.4, 13], [9.4, 16]], shade(a, -.18), 1); },
  pizzabox(c, a, b) { box(c, 2, 5, 20, 17, 1.4, a); box(c, 2, 5, 20, 3.4, 1.4, shade(a, -.25)); ell(c, 12, 15, 6.6, 5.8, "#d99a4a"); ell(c, 12, 15, 5.4, 4.7, b); for (const p of [[9.6, 13.4], [14, 13.6], [12, 17.2]]) ell(c, p[0], p[1], 1.4, 1.2, "#c8332a"); },
  icetub(c, a, b) { poly(c, [[2.6, 10], [21.4, 10], [19.6, 22], [4.4, 22]], b); box(c, 1.8, 7, 20.4, 4, 1.8, a); ell(c, 9.4, 16.4, 2.6, 2.6, a); ell(c, 14.4, 16.6, 2.6, 2.6, "#f2a3b8"); },
  frozbag(c, a, b) { c.beginPath(); c.moveTo(5, 5); c.lineTo(19, 5); c.quadraticCurveTo(21.4, 13, 19.6, 22); c.lineTo(4.4, 22); c.quadraticCurveTo(2.6, 13, 5, 5); c.fillStyle = a; c.fill(); box(c, 5, 4, 14, 2.6, .8, shade(a, -.22)); ell(c, 12, 14.4, 5.4, 4.8, "#ffffff"); for (const p of [[10, 13.4], [13.6, 13], [12, 16.4]]) ell(c, p[0], p[1], 1.6, 1.5, lum(b) > .8 ? shade(a, -.1) : b); for (const p of [[6.6, 9], [17.4, 19.4]]) ell(c, p[0], p[1], .9, .9, "#ffffff"); },
  box(c, a, b) { box(c, 4.6, 4, 14.8, 18, 1, a); box(c, 16.6, 4, 2.8, 18, 1, "rgba(0,0,0,.16)"); box(c, 6.2, 7, 9, 4, .8, b); ell(c, 10.8, 16, 3.4, 3, b); },
  smallbox(c, a, b) { box(c, 4, 9, 16, 13, 1.2, a); box(c, 4, 9, 16, 3, 1.2, shade(a, .2)); box(c, 6.4, 14, 11.2, 4.4, .8, b); },
  popsicle(c, a, b) { for (const k of [[7.6, a], [16.2, b]]) { box(c, k[0] - 1, 16, 2, 6.4, 1, "#d9b27a"); box(c, k[0] - 3.6, 4, 7.2, 13, 3.4, k[1]); box(c, k[0] - 2.2, 6, 1.5, 7, .7, "rgba(255,255,255,.5)"); } },
  pastabox(c, a, b) { box(c, 6, 2.6, 12, 19.6, 1, a); box(c, 15.6, 2.6, 2.4, 19.6, 1, "rgba(0,0,0,.18)"); box(c, 7.6, 9.6, 7, 10, 1, "#fff3cf"); for (const x of [8.8, 10.6, 12.4, 13.8]) line(c, [[x, 10.6], [x, 18.6]], shade(b, -.12), 1); box(c, 7.6, 4.6, 7, 3, .6, "#ffffff"); },
  bottle(c, a, b) { box(c, 10, 1.6, 4, 3, .8, b); poly(c, [[10.2, 4.4], [13.8, 4.4], [16.8, 9.6], [16.8, 12], [7.2, 12], [7.2, 9.6]], a); box(c, 7.2, 9.4, 9.6, 13, 1.8, a); box(c, 7.2, 12.4, 9.6, 5.6, 0, b); box(c, 8.4, 9, 1.4, 12, .7, "rgba(255,255,255,.4)"); },
  beer(c, a, b) { box(c, 10.6, 1.4, 2.8, 2, .5, b); poly(c, [[10.8, 3.2], [13.2, 3.2], [15.6, 11], [8.4, 11]], a); box(c, 8, 10.4, 8, 12, 1.4, a); box(c, 8, 13, 8, 5.6, 0, b); box(c, 9, 10, 1.2, 11, .6, "rgba(255,255,255,.35)"); },
  wine(c, a, b) { box(c, 10.4, .8, 3.2, 5, .6, "#8a1d2a"); box(c, 10.6, 5, 2.8, 5, 0, a); c.beginPath(); c.moveTo(10.6, 8); c.quadraticCurveTo(7.6, 10, 7.6, 12.6); c.lineTo(7.6, 22.4); c.lineTo(16.4, 22.4); c.lineTo(16.4, 12.6); c.quadraticCurveTo(16.4, 10, 13.4, 8); c.fillStyle = a; c.fill(); box(c, 7.6, 13.4, 8.8, 6, 0, b); box(c, 8.6, 11.4, 1.2, 10, .6, "rgba(255,255,255,.28)"); },
  can(c, a, b) { box(c, 5.6, 10, 12.8, 12, 1.6, "#b9c0c6"); ell(c, 12, 10, 6.4, 2, "#dfe4e8"); box(c, 5.6, 12, 12.8, 8, 0, a); ell(c, 12, 16, 3, 2.5, b); box(c, 6.8, 11.6, 1.5, 9, .6, "rgba(255,255,255,.4)"); },
  slimcan(c, a, b) { box(c, 7.6, 4, 8.8, 18.4, 1.8, a); box(c, 8.6, 3, 6.8, 2, .8, "#cfd5da"); poly(c, [[13, 7], [9.4, 14], [12, 14], [10.6, 19.4], [14.8, 11.8], [12.2, 11.8]], b); },
  bag(c, a, b) { box(c, 5, 5.4, 14, 16.8, 1.6, a, null); box(c, 5, 4, 14, 3, 1, shade(a, -.12)); box(c, 5, 11, 14, 6.4, 0, b); ell(c, 12, 14.2, 2.4, 2, a); box(c, 16.6, 7, 2.4, 15, 1, "rgba(0,0,0,.09)"); },
  jar(c, a, b) { box(c, 6.4, 8, 11.2, 14.2, 2.6, a); box(c, 6, 4.6, 12, 4, 1.2, b === "#ffffff" ? "#e8e8ea" : "#d9b23a"); box(c, 6.4, 12.6, 11.2, 5.6, 0, b); box(c, 7.6, 9, 1.4, 11, .7, "rgba(255,255,255,.4)"); },
  bar(c, a, b) { c.save(); c.translate(12, 13); c.rotate(-.3); box(c, -9, -5.4, 18, 11, 1, b); box(c, -9, -5.4, 11, 11, 1, "#7a2b8a"); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) box(c, 2.6 + i * 2.2, -4.4 + j * 4.8, 1.8, 4.2, .4, a); c.restore(); },
  chips(c, a, b) { c.beginPath(); c.moveTo(4.6, 3.6); c.lineTo(19.4, 3.6); c.quadraticCurveTo(17.6, 13, 19.6, 22.4); c.lineTo(4.4, 22.4); c.quadraticCurveTo(6.4, 13, 4.6, 3.6); c.fillStyle = a; c.fill(); box(c, 4.6, 3.4, 14.8, 2, 0, shade(a, -.2)); box(c, 4.4, 20.4, 15.2, 2, 0, shade(a, -.2)); ell(c, 12, 12.6, 5, 4.4, b); ell(c, 12, 12.6, 3, 2, "#fff2c2", .4); },
  jug(c, a, b) { c.beginPath(); c.moveTo(5, 9); c.lineTo(9, 5.6); c.lineTo(17, 5.6); c.quadraticCurveTo(20, 6, 20, 10); c.lineTo(20, 22.4); c.lineTo(5, 22.4); c.closePath(); c.fillStyle = a; c.fill(); box(c, 14.6, 8.4, 2.8, 6, 1.4, shade(a, .65)); box(c, 8.6, 2.6, 5, 3.6, .8, "#f0a02a"); box(c, 6.6, 15, 11.6, 5, 1, b); },
  soap(c, a, b) { box(c, 10, 2.4, 4, 3.6, .8, shade(a, -.35)); c.beginPath(); c.moveTo(10, 5.6); c.lineTo(14, 5.6); c.quadraticCurveTo(18, 8, 17.4, 13); c.lineTo(17, 22.4); c.lineTo(7, 22.4); c.lineTo(6.6, 13); c.quadraticCurveTo(6, 8, 10, 5.6); c.fillStyle = a; c.fill(); box(c, 8, 12.4, 8, 6.4, 1.4, b); box(c, 8.2, 8, 1.2, 12, .6, "rgba(255,255,255,.35)"); },
  roll(c, a, b) { box(c, 3, 7, 18, 15, 3, b); for (const x of [7.6, 16.4]) { box(c, x - 4, 8.4, 8, 12.6, 2.4, a); ell(c, x, 9.6, 4, 2.2, "#eef1f3"); ell(c, x, 9.6, 1.5, .9, "#b89a72"); } box(c, 3, 14, 18, 3, 0, b); },
  sponge(c, a, b) { box(c, 3.4, 13, 17.2, 8, 1.6, a); box(c, 3.4, 10.6, 17.2, 4, 1.4, b); for (const p of [[7, 17.6], [11.4, 19], [15.6, 17.2]]) ell(c, p[0], p[1], .9, .7, shade(a, -.2)); },
  spray(c, a, b) { box(c, 7, 11, 10, 11.4, 2, b === "#ffffff" ? "#eef3f6" : b); poly(c, [[9.6, 11], [14.4, 11], [13.6, 7], [10.4, 7]], a); box(c, 5.4, 3, 10, 4.4, 1.2, a); poly(c, [[13, 7], [16.6, 7], [15.6, 10]], a); box(c, 7, 14.4, 10, 5, 0, a); },
  tube(c, a, b) { c.save(); c.translate(12, 13); c.rotate(-.5); poly(c, [[-10, -4.4], [6, -3.6], [6, 3.6], [-10, 4.4]], shade("#ffffff", -.06)); box(c, 6, -2.6, 4, 5.2, 1, b); poly(c, [[-7.6, -3.4], [2, -3], [-1, 3.4], [-7.6, 4]], b); box(c, -11, -4.8, 2, 9.6, .6, "#cfd5da"); c.restore(); },
  pump(c, a, b) { box(c, 11, 2.6, 2, 6, .6, "#8f979e"); box(c, 6.6, 2, 7, 2.6, 1.2, "#8f979e"); box(c, 6.6, 8, 10.8, 14.4, 3, a); box(c, 8.4, 12.4, 7.2, 6, 1.2, b); },
  bigpack(c, a, b) { box(c, 2.6, 5, 18.8, 17.4, 2.4, b); box(c, 2.6, 5, 18.8, 4, 2, shade(b, .3)); ell(c, 12, 15, 5.6, 5, a); ell(c, 10.2, 14, .8, .9, "#3a2a20"); ell(c, 13.8, 14, .8, .9, "#3a2a20"); c.beginPath(); c.arc(12, 15.6, 2.2, .3, 2.8); c.strokeStyle = "#3a2a20"; c.lineWidth = 1; c.stroke(); },
  petbag(c, a, b) { box(c, 4, 4.6, 16, 18, 2, a); box(c, 4, 3, 16, 3, .8, shade(a, -.25)); ell(c, 12, 14, 5.6, 5.6, b); ell(c, 12, 15.6, 2.4, 1.9, a); for (const p of [[8.8, 13], [10.8, 11], [13.2, 11], [15.2, 13]]) ell(c, p[0], p[1], 1, 1.3, a); }
};
const PS = {};
function psprite(id) {
  if (PS[id]) return PS[id];
  const p = PR[id], c = document.createElement("canvas"); c.width = c.height = 72; const g = c.getContext("2d"); g.scale(3, 3); SH[p.sh](g, p.c1, p.c2); return PS[id] = c;
}
const PURL = {};
const purl = id => PURL[id] || (PURL[id] = psprite(id).toDataURL());

// ---------- persone ----------
// dir: 0 giù, 1 sinistra, 2 destra, 3 su
function person(c, x, y, L, o = {}) {
  const d = o.dir || 0, ph = o.mv ? Math.sin(o.ph * 9) : 0, side = d === 1 || d === 2, f = d === 1 ? -1 : 1;
  c.save(); c.translate(x, y); ell(c, 0, 0, 11, 4.2, "rgba(40,30,20,.22)");
  c.scale(f, 1); const bob = (o.mv ? Math.abs(ph) * 1.6 : 0) + (o.hop ? Math.abs(Math.sin(R.t * 8)) * 6 : 0); c.translate(0, -bob);
  const sk = L.skin, sh = L.shirt, dk = shade(sh, -.18);
  // gambe
  const l1 = ph * 3.2, blink = ((R ? R.t : 0) * .8 + (o.id || 0) * 1.7) % 3.4 < .13;
  if (L.pack && d === 0) box(c, -9, -23, 18, 12, 4, shade(L.pack, -.2));
  if (side) { box(c, -3.4 - l1, -11, 5.2, 11 + bob, 2, shade(L.pants, -.2)); box(c, -2 + l1, -11, 5.2, 11 + bob, 2, L.pants); box(c, -2.6 + l1, -2.6 + bob, 7, 3, 1.4, "#2a2522"); }
  else { box(c, -5.4, -11 + Math.max(0, l1), 4.8, 11 + bob - Math.max(0, l1), 2, L.pants); box(c, .6, -11 + Math.max(0, -l1), 4.8, 11 + bob - Math.max(0, -l1), 2, L.pants); box(c, -5.8, -2.8 + bob - Math.max(0, l1), 5.4, 3, 1.4, "#2a2522"); box(c, .4, -2.8 + bob - Math.max(0, -l1), 5.4, 3, 1.4, "#2a2522"); }
  // braccio dietro, corpo, grembiule
  const arm = o.carry || o.work ? 0 : ph * 3;
  if (side && !o.carry) box(c, -1.8 - arm, -21, 4, 10, 2, dk);
  box(c, side ? -5.8 : -7.4, -23.5, side ? 11.6 : 14.8, 14, 4.6, sh);
  c.save(); rr(c, side ? -5.8 : -7.4, -23.5, side ? 11.6 : 14.8, 14, 4.6); c.clip(); c.fillStyle = "rgba(0,0,0,.1)"; c.fillRect(side ? -6 : 2.6, -24, 6, 16); c.restore();
  if (L.dress) { poly(c, side ? [[-5.4, -13], [5.4, -13], [7, -4.6], [-7, -4.6]] : [[-7, -13], [7, -13], [9, -4.6], [-9, -4.6]], sh); poly(c, side ? [[-6.6, -6.6], [6.6, -6.6], [7, -4.6], [-7, -4.6]] : [[-8.5, -6.6], [8.5, -6.6], [9, -4.6], [-9, -4.6]], shade(sh, -.2)); }
  if (L.pack && d === 3) { box(c, -6.4, -23.5, 12.8, 13.5, 4, L.pack); box(c, -4, -17, 8, 5, 1.6, shade(L.pack, -.2)); } else if (L.pack && side) box(c, -10.4, -23, 6, 12.5, 3, L.pack);
  if (L.apron) { if (d === 3) { line(c, [[-6.4, -16.5], [6.4, -16.5]], L.apron, 2); } else if (side) box(c, -.6, -20, 6.4, 11.5, 2, L.apron); else { box(c, -5, -20, 10, 11.6, 2.2, L.apron); line(c, [[-4, -20], [-3.4, -23]], L.apron, 1.6); line(c, [[4, -20], [3.4, -23]], L.apron, 1.6); } }
  if (L.badge && d === 0) box(c, 1.4, -18.6, 3, 2, .5, "#fff");
  // braccia
  if (o.carry) { }
  else if (o.work) { const w = Math.sin(o.wt * 9) * 2.2; if (side) box(c, 1, -21 + w, 8.6, 3.8, 1.9, sh), ell(c, 9.6, -19 + w, 2, 2, sk); else { box(c, -9.6, -24 + w, 3.8, 9, 1.9, sh); box(c, 5.8, -24 - w, 3.8, 9, 1.9, sh); ell(c, -7.7, -25 + w, 2, 2, sk); ell(c, 7.7, -25 - w, 2, 2, sk); } }
  else if (side) { box(c, -1.8 + arm, -21.4, 4.2, 9, 2, dk); ell(c, .3 + arm, -11.8, 2.1, 2.1, sk); }
  else { box(c, -9.8, -22 + arm * .4, 3.8, 10, 1.9, sh); box(c, 6, -22 - arm * .4, 3.8, 10, 1.9, sh); ell(c, -7.9, -11.6 + arm * .4, 2, 2, sk); ell(c, 7.9, -11.6 - arm * .4, 2, 2, sk); }
  // testa
  const hy = -31.5; box(c, -2.2, -25.5, 4.4, 4, 1.4, shade(sk, -.12));
  if ((L.hs === 1 || L.hs === 3) && !L.hood) { box(c, -8.6, hy - 5, 17.2, L.hs === 1 ? 15 : 11.5, 5, shade(L.hair, -.12)); }
  if (L.hs === 2 && !L.hood && d !== 0) ell(c, side ? -9.4 : 0, hy + (side ? 1 : 4), 3.2, 5, L.hair, side ? .4 : 0);
  ell(c, 0, hy, 8.1, 8, sk);
  if (d === 3) { ell(c, 0, hy - .6, 8.4, 8, L.hood ? shade(sh, .08) : L.hair); }
  else {
    const ex = side ? 2.6 : 0; if (side) ell(c, -.6, hy + 1, 1.7, 2, shade(sk, -.12));
    for (const e of side ? [4.6] : [-3, 3]) { if (blink) line(c, [[e - 1.3, hy + 1.2], [e + 1.3, hy + 1.2]], "#2a2028", 1); else { ell(c, e, hy + 1, 1.4, 1.9, "#2a2028"); ell(c, e + .5, hy + .3, .55, .6, "#fff"); } }
    if (!side) for (const e of [-5, 5]) ell(c, e, hy + 3.4, 1.5, 1, "rgba(230,90,80,.28)");
    if (o.mood === "sad") { c.beginPath(); c.arc(ex + (side ? 1.6 : 0), hy + 6, 1.8, 3.5, 5.9); c.strokeStyle = "#7a3a30"; c.lineWidth = 1; c.stroke(); }
    else { c.beginPath(); c.arc(ex + (side ? 1.6 : 0), hy + 3, 1.9, .35, 2.8); c.strokeStyle = "#8a4a3a"; c.lineWidth = 1; c.stroke(); }
    if (L.beard) { c.beginPath(); if (side) { c.arc(1, hy + 1.6, 6.6, .1, 1.9); c.quadraticCurveTo(1, hy + 4, 7.4, hy + 3.4); } else { c.arc(0, hy + .4, 7.8, .35, 2.79); c.quadraticCurveTo(-3, hy + 3, 0, hy + 3.4); c.quadraticCurveTo(3, hy + 3, 7.2, hy + 3); } c.closePath(); c.fillStyle = shade(L.hair, -.05); c.fill(); if (!side) line(c, [[-1.4, hy + 5], [1.4, hy + 5]], "#e8a08a", 1.1); }
    if (L.gl) { c.strokeStyle = "#33303a"; c.lineWidth = .9; for (const e of side ? [4.6] : [-3, 3]) { c.beginPath(); c.arc(e, hy + 1, 2.5, 0, 7); c.stroke(); } if (!side) line(c, [[-.6, hy + .8], [.6, hy + .8]], "#33303a", .9); else line(c, [[2.2, hy + .8], [-1, hy + .4]], "#33303a", .9); }
    if (L.hood) { c.beginPath(); c.arc(0, hy, 8.8, 2.9, 6.55); c.lineTo(6.6, hy - 1.6); c.quadraticCurveTo(0, hy - 6.6, -6.6, hy - 1.6); c.closePath(); c.fillStyle = shade(sh, .08); c.fill(); if (!side) box(c, -6.4, hy - .6, 12.8, 3.4, 1.4, "#15171b"), ell(c, -3, hy + 1, 1.2, 1, "#fff"), ell(c, 3, hy + 1, 1.2, 1, "#fff"); else box(c, .4, hy - .6, 7.2, 3.4, 1.4, "#15171b"), ell(c, 4.6, hy + 1, 1.2, 1, "#fff"); }
    else if (L.hs !== 6) { c.beginPath(); if (side) { c.arc(-.4, hy - .4, 8.5, 2.2, 6.0); c.quadraticCurveTo(4, hy - 4.8, 1, hy - 3); c.quadraticCurveTo(-3, hy - 1, -4, hy + 5); } else { c.arc(0, hy - .4, 8.5, 2.9, 6.52); c.quadraticCurveTo(L.hs === 4 ? 1 : 4, hy - 5.4, L.hs === 5 ? 0 : -1, hy - 4.4); c.quadraticCurveTo(-5.6, hy - 4, -8, hy + 1); } c.closePath(); c.fillStyle = L.hair; c.fill(); if (L.hs === 5) ell(c, side ? -2 : 0, hy - 9.4, 3.8, 3.2, L.hair); }
    else box(c, -8, hy - 2.6, 3, 4.6, 1.2, L.hair);
  }
  if (L.beanie) { c.beginPath(); c.ellipse(0, hy - 2.6, 8.8, 8, 0, Math.PI, 0); c.fillStyle = L.beanie; c.fill(); box(c, -9, hy - 4.6, 18, 3.6, 1.6, shade(L.beanie, .3)); ell(c, 0, hy - 11, 2.2, 2.2, shade(L.beanie, .5)); }
  if (L.scarf) { box(c, -5.6, -25.6, 11.2, 4, 2, L.scarf); if (d !== 3) box(c, side ? 1 : 2, -23, 3.6, 8, 1.4, shade(L.scarf, -.12)); }
  if (L.hat === "cap") { c.beginPath(); c.ellipse(0, hy - 2.4, 8.7, 7.6, 0, Math.PI, 0); c.fillStyle = L.hatc; c.fill(); if (d !== 3) { if (side) box(c, 4, hy - 4.2, 8, 2.4, 1.2, shade(L.hatc, -.22)); else box(c, -6.6, hy - 4.2, 13.2, 3, 1.5, shade(L.hatc, -.22)); } }
  else if (L.hat === "chef") { ell(c, -4, hy - 11, 4.6, 4, "#fff"); ell(c, 4, hy - 11, 4.6, 4, "#f0f0f0"); ell(c, 0, hy - 12.6, 5, 4.4, "#fff"); box(c, -6.8, hy - 9.4, 13.6, 5, 1.2, L.hatc); }
  else if (L.hat === "band") { box(c, -8.4, hy - 6.2, 16.8, 3.4, 1.4, L.hatc); if (d === 3) ell(c, 0, hy - 3.4, 2, 2.6, L.hatc); }
  else if (L.hat === "beret") { ell(c, -1, hy - 6.4, 9.4, 4.2, L.hatc, -.15); ell(c, -1.4, hy - 10.4, 1.2, 1.2, shade(L.hatc, -.25)); }
  // ciò che porta
  if (o.carry) { const by = d === 3 ? -27 : -22; if (d !== 3) { box(c, -8, by, 16, 12, 1.4, "#c79257"); box(c, -8, by, 16, 3, 1.4, "#deae76"); box(c, -1.4, by, 2.8, 12, 0, "#ead1a4"); c.save(); c.scale(f, 1); c.drawImage(psprite(o.carry), -5, by + 2, 10, 10); c.restore(); ell(c, -8, by + 8, 2.1, 2.1, sk); ell(c, 8, by + 8, 2.1, 2.1, sk); } }
  if (o.trolley && o.basket !== undefined) { // carrello
    const bx = side ? 17 : 0, by = side ? 0 : d === 3 ? -9 : 9; c.save(); c.translate(bx, by); ell(c, 0, 0, 11, 3.4, "rgba(40,30,20,.16)");
    (o.basket || []).slice(-6).forEach((p, i) => { c.save(); c.scale(f, 1); c.drawImage(psprite(p), f * (-7 + (i % 3) * 5) - 5, -25 - Math.floor(i / 3) * 5, 10.5, 10.5); c.restore(); });
    poly(c, [[-10, -19], [10, -19], [8.4, -7], [-8.4, -7]], "rgba(205,214,222,.92)"); for (let i = -2; i < 3; i++) line(c, [[i * 4, -18], [i * 3.4, -8]], "#8b97a2", .8); line(c, [[-9.4, -14], [9.4, -14]], "#8b97a2", .8); line(c, [[-10.4, -19.6], [10.4, -19.6]], "#d7263d", 2); for (const x of [-6.6, 6.6]) { line(c, [[x, -7], [x, -2]], "#8b97a2", 1.2); ell(c, x, -1, 1.7, 1.7, "#33383e"); } c.restore();
  } else if (o.basket !== undefined && !o.carry) { const bx = side ? 8 : 10; c.beginPath(); c.arc(bx, -10, 4.6, Math.PI, 0); c.strokeStyle = "#8a1d2a"; c.lineWidth = 1.2; c.stroke(); (o.basket || []).slice(-3).forEach((p, i) => { c.save(); c.scale(f, 1); c.drawImage(psprite(p), f * bx - 6.5 + i * 2.6, -17.5 - (i % 2), 9, 9); c.restore(); }); poly(c, [[bx - 6.4, -10], [bx + 6.4, -10], [bx + 5, -3], [bx - 5, -3]], "#d7263d"); line(c, [[bx - 5.8, -7.4], [bx + 5.8, -7.4]], "#f0808e", .9); }
  if (o.bag) { box(c, 7, -13, 8, 10, 1.2, "#f4ead2"); c.beginPath(); c.arc(11, -13, 2.2, Math.PI, 0); c.strokeStyle = "#b89a6a"; c.lineWidth = 1; c.stroke(); box(c, 7, -9.6, 8, 3, 0, S ? S.style.sign : "#d7263d"); }
  c.restore();
}
const uniOf = a => Object.assign({}, S.uni.all, S.uni.roles[a.role]);
function staffLook(a) { const u = a.boss && !S.uni.roles.capo ? { shirt: "#fbfbf7", apron: "", pants: "#26334a", hat: "", hatc: "#fff" } : uniOf(a); return Object.assign({}, a.look, u, { badge: true, apron: u.apron || "" }); }

// ---------- sfondo fisso (pavimenti, muri, strada) ----------
const OUT_T = 150, OUT_B = 210, OUT_S = 46;
function drawStatic() {
  const w = W() * T, h = YB() * T, st = S.style, sc = Math.min(2.5, Math.max(1.2, DPR * Math.min(2, cam.fit * 1.6)));
  const key = [S.level, JSON.stringify(st), S.name, sc.toFixed(2)].join("|"); if (key === statKey) return; statKey = key;
  const c = document.createElement("canvas"); c.width = (w + OUT_S * 2) * sc; c.height = (h + OUT_T + OUT_B) * sc; const g = c.getContext("2d"); g.scale(sc, sc); g.translate(OUT_S, OUT_T);
  stat = { c, sc };
  // esterno: strada delle consegne sopra, erba, marciapiede e via sotto
  g.fillStyle = "#8fbf6a"; g.fillRect(-OUT_S, -OUT_T, w + OUT_S * 2, h + OUT_T + OUT_B);
  g.fillStyle = "#5a606b"; g.fillRect(-OUT_S, -118, w + OUT_S * 2, 78); g.fillStyle = "#d9d3c4"; g.fillRect(-OUT_S, -42, w + OUT_S * 2, 12); g.fillRect(-OUT_S, -124, w + OUT_S * 2, 7);
  for (let x = -OUT_S; x < w + OUT_S; x += 44) { g.fillStyle = "#f4efe0"; g.fillRect(x, -80, 24, 3); }
  g.fillStyle = "#dcd5c5"; g.fillRect(-OUT_S, h + 34, w + OUT_S * 2, 84); g.strokeStyle = "#c6bda9"; g.lineWidth = 1;
  for (let x = -OUT_S; x < w + OUT_S; x += 28) { g.beginPath(); g.moveTo(x, h + 34); g.lineTo(x, h + 118); g.stroke(); } g.beginPath(); g.moveTo(-OUT_S, h + 92); g.lineTo(w + OUT_S, h + 92); g.stroke();
  g.fillStyle = "#b5ab95"; g.fillRect(-OUT_S, h + 118, w + OUT_S * 2, 6); g.fillStyle = "#5a606b"; g.fillRect(-OUT_S, h + 124, w + OUT_S * 2, 90);
  for (let x = -OUT_S; x < w + OUT_S; x += 44) { g.fillStyle = "#f4efe0"; g.fillRect(x, h + 166, 24, 3); }
  for (let i = 0; i < 6; i++) { g.fillStyle = "#f4efe0"; g.fillRect(DOOR_E[0] * T + i * 13, h + 126, 8, 84); }
  // pavimento del magazzino
  g.fillStyle = "#b9bcc0"; g.fillRect(0, 0, w, WH * T); for (let y = 0; y < WH; y++) for (let x = 0; x < W(); x++) if ((x + y) % 2) { g.fillStyle = "rgba(255,255,255,.06)"; g.fillRect(x * T, y * T, T, T); }
  g.save(); rr(g, 4, T + 4, 3 * T - 8, 3 * T - 10, 4); g.strokeStyle = "#f2c230"; g.lineWidth = 3; g.setLineDash([10, 7]); g.stroke(); g.restore();
  g.fillStyle = "#8d6f56"; g.fillRect(w - 2 * T, 1.55 * T, 2 * T, 2.4 * T); g.fillStyle = "rgba(255,255,255,.09)"; for (let i = 0; i < 5; i++) g.fillRect(w - 2 * T, 1.55 * T + i * 19, 2 * T, 9);
  // pavimento del negozio
  const y0 = (WH + 1) * T, n = lvl().h; g.fillStyle = st.floor; g.fillRect(0, WH * T, w, h - WH * T);
  for (let y = 0; y < n; y++) for (let x = 0; x < W(); x++) {
    const px = x * T, py = y0 + y * T;
    if (st.fpat === "scacchi") { if ((x + y) % 2) { g.fillStyle = st.floor2; g.fillRect(px, py, T, T); } }
    else if (st.fpat === "parquet") { for (let i = 0; i < 2; i++) { g.fillStyle = shade(st.floor, ((x * 7 + y * 13 + i * 5) % 5 - 2) * .035); g.fillRect(px, py + i * 20, T, 20); g.fillStyle = st.floor2; g.fillRect(px, py + i * 20, T, 1.2); g.fillRect(px + ((y + i) % 2 ? 20 : 0), py + i * 20, 1.2, 20); } }
    else if (st.fpat === "diamante") { g.strokeStyle = st.floor2; g.lineWidth = 1; g.strokeRect(px, py, T, T); poly(g, [[px, py - 7], [px + 7, py], [px, py + 7], [px - 7, py]], st.floor2); }
    else if (st.fpat === "piastrelle") { g.strokeStyle = st.floor2; g.lineWidth = 1.3; g.strokeRect(px, py, T, T); if ((x * 3 + y * 5) % 7 === 0) { g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(px + 1, py + 1, T - 2, T - 2); } }
  }
  // fasce di sole e pozze di luce delle lampade
  for (let i = 0; i < Math.ceil(w / 300); i++) poly(g, [[30 + i * 300, y0], [120 + i * 300, y0], [260 + i * 300, h], [140 + i * 300, h]], "rgba(255,250,215,.2)");
  for (let y = 1; y < n; y += 3) for (let x = 2.500; x < W(); x += 5) { const X = x * T, Y = y0 + (y + 1) * T, rg = g.createRadialGradient(X, Y, 4, X, Y, 92); rg.addColorStop(0, "rgba(255,248,205,.5)"); rg.addColorStop(1, "rgba(255,248,205,0)"); g.fillStyle = rg; g.fillRect(X - 92, Y - 92, 184, 184); }
  // zona casse
  { const cy = h - 4 * T; g.fillStyle = shade(st.sign, .1); g.globalAlpha = .13; g.fillRect(0, cy - 6, w, 2 * T + 12); g.globalAlpha = 1; g.fillStyle = st.sign; g.globalAlpha = .5; for (let x = 0; x < w; x += 16) { g.fillRect(x, cy - 8, 9, 3); g.fillRect(x, cy + 2 * T + 5, 9, 3); } g.globalAlpha = 1; }
  for (let i = 0; i < 3; i++) poly(g, [[2 * T - 9, h - 50 - i * 17], [2 * T, h - 60 - i * 17], [2 * T + 9, h - 50 - i * 17], [2 * T + 9, h - 44 - i * 17], [2 * T, h - 54 - i * 17], [2 * T - 9, h - 44 - i * 17]], `rgba(255,255,255,${.85 - i * .22})`);
  // ombre dei muri e luce dall'ingresso
  g.fillStyle = "rgba(50,35,20,.10)"; g.fillRect(0, 0, 9, h); g.fillRect(0, y0, w, 9);
  const lg = g.createLinearGradient(0, h, 0, h - 120); lg.addColorStop(0, "rgba(255,246,200,.5)"); lg.addColorStop(1, "rgba(255,246,200,0)"); poly(g, [[T - 4, h], [3 * T + 4, h], [3 * T + 56, h - 120], [T - 34, h - 120]], lg);
  box(g, T + 6, h - 30, 2 * T - 12, 24, 3, shade(st.sign, -.2)); box(g, T + 10, h - 26, 2 * T - 20, 16, 2, st.sign);
  // muri
  wallFace(g, 0, -46, w, 46, "#cfd3d6", "#e2e5e7", "tinta");
  g.fillStyle = "#4a5058"; g.fillRect(4, -40, 3 * T - 8, 40); for (let i = 0; i < 5; i++) { g.fillStyle = "#6b737d"; g.fillRect(4, -39 + i * 8, 3 * T - 8, 5.4); } g.fillStyle = "#f2c230"; g.fillRect(4, -42, 3 * T - 8, 4);
  // muro tra magazzino e negozio, con la porta a strisce
  const dx = DOOR_W[0] * T; wallFace(g, 0, WH * T - 26, dx, T + 26, st.wall, st.wall2, st.pat); wallFace(g, dx + 2 * T, WH * T - 26, w - dx - 2 * T, T + 26, st.wall, st.wall2, st.pat);
  g.fillStyle = shade(st.wall, -.35); g.fillRect(dx - 4, WH * T - 26, 5, T + 26); g.fillRect(dx + 2 * T - 1, WH * T - 26, 5, T + 26); box(g, dx - 7, WH * T - 40, 2 * T + 14, 17, 4, shade(st.sign, -.3)); box(g, dx - 7, WH * T - 42, 2 * T + 14, 17, 4, st.sign); g.fillStyle = lum(st.sign) > .62 ? "#23201c" : "#fff"; g.font = `11px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Magazzino", dx + T, WH * T - 33.4);
  wallDecor(g, w, st);
  // magazzino: transpallet, bacheca, scatole
  { g.save(); g.translate(2.7 * T, -16); box(g, 3 * T + 6, 3 * T - 6, 30, 5, 2, "#e8602a"); box(g, 3 * T + 6, 3 * T + 3, 30, 5, 2, "#e8602a"); box(g, 3 * T + 34, 3 * T - 10, 9, 22, 2, "#c44a1a"); line(g, [[3 * T + 42, 3 * T], [3 * T + 58, 3 * T - 9]], "#33383e", 3); g.restore();
    for (const [a, b, z] of [[w - 34, 4 * T + 2, 20], [w - 52, 4 * T + 8, 16], [w - 30, 4 * T - 14, 15]]) { box(g, a, b, z, z * .9, 1.5, "#b9824a"); box(g, a, b, z, z * .28, 1.5, "#dcab72"); g.fillStyle = "#ead1a4"; g.fillRect(a + z * .4, b, z * .2, z * .9); }
    if (w > 420) { box(g, 7.4 * T, -40, 44, 28, 2, "#8a5a34"); box(g, 7.4 * T + 3, -37, 38, 22, 1, "#c99a64"); for (const [a, b, c_] of [[6, -34, "#fff"], [18, -35, "#ffe94a"], [29, -33, "#bfe3f5"], [10, -25, "#ffc9d2"], [24, -24, "#fff"]]) box(g, 7.4 * T + a, b, 9, 7, .5, c_); } }
  // muri laterali
  for (const x of [-10, w]) { g.fillStyle = shade(st.wall, -.12); g.fillRect(x, -46, 10, h + 60); g.fillStyle = shade(st.wall, .25); g.fillRect(x, -46, 3, h + 60); }
  // facciata con insegna
  facade(g, w, h, st);
  outside(g, w, h, st);
}
function wallDecor(g, w, st) { // quadri e festoni sul muro del negozio
  const y = WH * T - 22, spots = []; for (let x = 0; x < W(); x += 5) if (x) spots.push(x * T + 3); spots.push(4);
  const art = [["apple", "#d8352c", "#8a1d17", "#bfe3c0"], ["loaf", "#c98a45", "#8a5522", "#ffe3a8"], ["fish", "#f58a5e", "#fbd0b8", "#bfe0f2"], ["wedge", "#f3cf6e", "#b98a2a", "#f6c9c0"], ["carrot", "#f0832a", "#4d9a38", "#fff0b0"]];
  spots.forEach((x, i) => { if (x / T > 3.4 && x / T < 6) return; const a = art[i % art.length]; box(g, x + 1, y + 2, 32, 34, 2, "rgba(0,0,0,.2)"); box(g, x, y, 32, 34, 2, "#fff"); box(g, x + 2.5, y + 2.5, 27, 29, 1, a[3]); g.save(); g.translate(x + 4, y + 5); SH[a[0]](g, a[1], a[2]); g.restore(); });
  const cs = [st.sign, "#ffd92e", "#4fb3a8", "#ffffff", "#f2852a"], dx = DOOR_W[0] * T;
  for (const [a, b] of [[0, dx - 8], [dx + 2 * T + 8, w]]) { const n = Math.max(1, Math.round((b - a) / 13)), sag = t => WH * T - 25 + Math.sin(t * Math.PI * Math.max(1, Math.round((b - a) / 150))) ** 2 * 7; for (let i = 0; i < n; i++) { const x = a + (b - a) * (i + .5) / n, Y = sag((i + .5) / n); poly(g, [[x - 5, Y], [x + 5, Y], [x, Y + 10]], cs[i % cs.length]); } }
}
function outside(g, w, h, st) {
  const d1 = (DOOR_E[0] + 2) * T, ax = d1 + 6;
  // tendone a righe
  const n = Math.max(6, Math.round((w - ax + 8) / 18)), sw = (w - ax + 8) / n; for (let i = 0; i < n; i++) { const c = i % 2 ? "#fffaf0" : st.sign; g.fillStyle = c; g.fillRect(ax + i * sw, h + 34, sw + .5, 11); ell(g, ax + (i + .5) * sw, h + 45, sw / 2, 6, c); g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(ax + i * sw, h + 34, sw + .5, 3); }
  // fioriere
  for (let x = ax + 30; x < w - 60; x += 118) { ell(g, x + 27, h + 77, 30, 5, "rgba(60,45,30,.2)"); box(g, x, h + 62, 54, 15, 3, "#a8623a"); box(g, x, h + 62, 54, 4, 2, "#c67c50"); for (let i = 0; i < 9; i++) { const X = x + 5 + i * 5.6, Y = h + 58 - (i % 3) * 4; ell(g, X, Y + 3, 5, 5, i % 2 ? "#5da446" : "#4c8a3c"); ell(g, X, Y - 1, 3, 3, ["#ff6f91", "#ffd92e", "#fff", "#e5483a"][i % 4]); ell(g, X, Y - 1, 1, 1, "#d98a1c"); } }
  // carrelli parcheggiati
  for (let i = 0; i < 4; i++) { const X = -30 + i * 8, Y = h + 74; poly(g, [[X, Y - 20], [X + 20, Y - 20], [X + 17, Y - 8], [X + 3, Y - 8]], "#ccd5dc"); line(g, [[X - 1, Y - 21], [X + 21, Y - 21]], "#d7263d", 2); line(g, [[X + 5, Y - 8], [X + 5, Y]], "#8b97a2", 1.4); line(g, [[X + 15, Y - 8], [X + 15, Y]], "#8b97a2", 1.4); }
  // lampione, panchina e alberi
  for (const x of [w * .46, w + 22]) { ell(g, x, h + 113, 9, 3, "rgba(0,0,0,.2)"); box(g, x - 1.6, h + 62, 3.2, 51, 1, "#3c444d"); box(g, x - 6, h + 54, 12, 10, 3, "#3c444d"); box(g, x - 4, h + 56, 8, 7, 2, "#fff2b0"); }
  box(g, w * .56, h + 94, 58, 5, 2, "#a8703e"); box(g, w * .56, h + 101, 58, 6, 2, "#c08850"); for (const x of [5, 49]) box(g, w * .56 + x, h + 106, 4, 8, 1, "#3c444d");
  // bici
  for (const x of [w * .3]) { g.strokeStyle = "#33383e"; g.lineWidth = 1.8; for (const q of [0, 25]) { g.beginPath(); g.arc(x + q, h + 104, 7.6, 0, 7); g.stroke(); } line(g, [[x, h + 104], [x + 8, h + 93], [x + 20, h + 93], [x + 25, h + 104]], "#2f86c9", 2.2); line(g, [[x + 8, h + 93], [x + 13, h + 104], [x + 20, h + 93]], "#2f86c9", 2.2); line(g, [[x + 20, h + 93], [x + 19, h + 87], [x + 24, h + 86]], "#33383e", 2); box(g, x + 4, h + 89, 8, 3, 1.4, "#33383e"); }
  tree(g, w - 26, h + 116, 1.05); if (w > 480) tree(g, w - 250, h + 116, .95); tree(g, -24, -8, .8); tree(g, w + 28, 130, 1); tree(g, -28, h * .5, 1); tree(g, w + 28, h * .62, .9); tree(g, -28, h * .22, .8);
}
function drawEntrance(g, now) { // porte scorrevoli, cestini, orologio
  const h = YB() * T, x0 = DOOR_E[0] * T, near = R.cust.some(c => Math.abs(c.y - YB()) < 1.7 && c.x > -.5 && c.x < 4) || S.staff.some(c => Math.abs(c.y - YB()) < 1.4), o = R.door = (R.door || 0) + ((near ? 1 : 0) - (R.door || 0)) * .16, k = 32 * o;
  for (const [a, w] of [[x0 + 4 - k * .0, 36 - k], [x0 + 40 + k, 36 - k]]) if (w > 3) { box(g, a, h - 14, w, 42, 2, "rgba(190,228,245,.72)"); g.strokeStyle = "#7d8a96"; g.lineWidth = 2; rr(g, a, h - 14, w, 42, 2); g.stroke(); poly(g, [[a + w * .2, h + 24], [a + w * .5, h - 11], [a + w * .7, h - 11], [a + w * .4, h + 24]], "rgba(255,255,255,.4)"); }
  if (!S.open && S.min > OPEN_AT - 400) { box(g, x0 + 20, h - 4, 40, 15, 3, "#fff"); box(g, x0 + 21.5, h - 2.5, 37, 12, 2, S.style.sign); g.fillStyle = lum(S.style.sign) > .62 ? "#23201c" : "#fff"; g.font = `9px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Chiuso", x0 + 40, h + 4); }
  for (let i = 0; i < 5; i++) { const y = h - 20 - i * 4.4; poly(g, [[7, y], [33, y], [30, y + 12], [10, y + 12]], i % 2 ? "#d7263d" : "#e8485c"); line(g, [[7, y], [33, y]], "#ff9aa8", 1.2); }
}
function zones(g) { // pavimento colorato davanti a ogni reparto
  for (const o of S.obj) if (o.slots) { const f = o.slots.find(k => k.p), d = DEPTS[f ? PR[f.p].d : { ort: "ort", pan: "pan", fri: "lat", sur: "sur" }[o.t] || "dis"], x = o.x * T, y = o.y * T, w = fw(o) * T; g.globalAlpha = .2; rr(g, x - 5, y + 14, w + 10, T + 27, 9); g.fillStyle = o.t === "iso" ? "#ffd92e" : d.c; g.fill(); g.globalAlpha = .45; g.setLineDash([6, 5]); g.lineWidth = 1.6; g.strokeStyle = o.t === "iso" ? "#d7263d" : d.c; rr(g, x - 5, y + 14, w + 10, T + 27, 9); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
}
function passers(g, w, h) { // gente che passa sul marciapiede
  const L = [["#3f9ea0", "#2f3f5c", 1, 0, 21], ["#e0a030", "#4a4a52", 3, 9, 27], ["#8d5fb5", "#38506e", 0, 17, 33]];
  L.forEach(([sh, pa, hs, off, per], i) => { const k = ((R.t + off) % per) / per, r = i % 2, x = r ? w + 170 - (w + 340) * k : -170 + (w + 340) * k, y = h + 111 - i * 4; person(g, x, y, { skin: SKINS[i * 2], hair: HAIRS[i * 2 + 1], hs, shirt: sh, pants: pa, dress: i === 1, gl: i === 2 }, { dir: r ? 1 : 2, mv: true, ph: R.t * 1.1 + i, id: i });
    if (i === 0) { const X = x + 27, b = Math.sin(R.t * 12); line(g, [[x + 6, y - 14], [X - 5, y - 11]], "#8a4a3a", 1); ell(g, X + 1, y + 1, 11, 3, "rgba(40,30,20,.18)"); for (const q of [-6, -3, 4, 7]) line(g, [[X + q, y - 6], [X + q + b * (q % 2 ? 1.6 : -1.6), y]], "#a8703e", 2.2); box(g, X - 9, y - 12, 18, 8, 4, "#c08850"); ell(g, X + 10, y - 13, 5, 4.6, "#c08850"); ell(g, X + 14, y - 12, 2.6, 2, "#e0b27c"); ell(g, X + 7.6, y - 13, 2, 4, "#8a5a34"); ell(g, X + 11.4, y - 14, .8, .9, "#2a2028"); line(g, [[X - 9, y - 10], [X - 13, y - 15 + b]], "#c08850", 2.2); } });
}
function wallFace(g, x, y, w, h, a, b, pat) {
  if (w <= 0) return; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = a; g.fillRect(x, y, w, h);
  if (pat === "righe") { g.fillStyle = b; for (let i = 0; i < w; i += 20) g.fillRect(x + i, y, 10, h); }
  else if (pat === "fascia") { g.fillStyle = b; g.fillRect(x, y + h * .52, w, h * .48); g.fillStyle = shade(a, -.25); g.fillRect(x, y + h * .52 - 1.5, w, 3); }
  else if (pat === "mattonelle") { g.strokeStyle = b; g.lineWidth = 1.4; for (let j = 0; j < h; j += 9) for (let i = -18; i < w; i += 18) g.strokeRect(x + i + (j / 9 % 2 ? 9 : 0), y + j, 18, 9); }
  else if (pat === "pois") { g.fillStyle = b; for (let j = 0; j * 11 < h; j++) for (let i = 0; i * 18 < w + 18; i++) { g.beginPath(); g.arc(x + i * 18 + (j % 2 ? 9 : 0), y + 9 + j * 11, 2.6, 0, 7); g.fill(); } }
  g.fillStyle = shade(a, .35); g.fillRect(x, y, w, 5); g.fillStyle = shade(a, -.38); g.fillRect(x, y + h - 5, w, 5); g.restore();
}
function facade(g, w, h, st) {
  const y = h - 6, H = 44, d0 = DOOR_E[0] * T, d1 = d0 + 2 * T;
  for (const [a, b] of [[-10, d0], [d1, w + 10]]) { g.fillStyle = shade(st.wall, -.05); g.fillRect(a, y, b - a, H); g.fillStyle = shade(st.wall, .35); g.fillRect(a, y, b - a, 5); g.fillStyle = shade(st.wall, -.4); g.fillRect(a, y + H - 5, b - a, 5); }
  g.fillStyle = "#e9e2d2"; g.fillRect(d0, h, 2 * T, 36); box(g, d0 + 6, h + 8, 2 * T - 12, 20, 3, "rgba(60,45,30,.18)");
  const ax = d1 + 6, aw = w - ax + 6; g.fillStyle = "rgba(40,30,20,.2)"; g.fillRect(ax, y + H, aw, 7);
  // insegna
  const sw = aw - 14, sx = ax + 7; box(g, sx, y + 6, sw, 30, 6, shade(st.sign, -.3)); box(g, sx, y + 4, sw, 29, 6, st.sign);
  let fs = 21; g.font = `${fs}px ${FONT}`; while (g.measureText(S.name).width > sw - 24 && fs > 9) g.font = `${--fs}px ${FONT}`;
  g.fillStyle = lum(st.sign) > .62 ? "#23201c" : "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(S.name, sx + sw / 2, y + 19.5);
  for (let i = 0; i < 2; i++) { g.fillStyle = "#e9e4d8"; g.fillRect(i ? d1 - 5 : d0, y - 4, 5, H + 4); }
}
function tree(g, x, y, k) { g.save(); g.translate(x, y); g.scale(k, k); ell(g, 3, 0, 18, 6, "rgba(40,50,20,.25)"); box(g, -3, -20, 6, 20, 2, "#7a5534"); ell(g, 0, -30, 18, 17, "#4c8a3c"); ell(g, -4, -34, 13, 12, "#66a84c"); ell(g, -7, -39, 6, 5, "#86c264"); g.restore(); }

// ---------- arredi ----------
const SHELF_H = 42;
const SKIN = { amb: ["#eceff1", "#b7bfc6", "#7c8790"], ort: ["#b9834c", "#8f5f31", "#6a4320"], pan: ["#d9a866", "#a87434", "#7a4f1f"], fri: ["#f5fbff", "#a9d3ea", "#4e90b8"], sur: ["#e4f0fb", "#7fb2dc", "#28639c"], iso: ["#f3c63a", "#d79c14", "#9c6e08"] };
const objCache = {};
function shelfSprite(o) {
  const lowZ = cam.z * DPR, sc = lowZ > 2.6 ? 3 : lowZ > 1.6 ? 2 : 1.5, off = o.slots.map(k => k.p ? offerOf(k.p) : 0).join(), key = [o.v || 0, sc, o.slots.map(k => k.p + ":" + bq(k.b)).join(), off].join("|");
  const e = objCache[o.id]; if (e && e.key === key) return e;
  const w = fw(o) * T, H = SHELF_H + T, c = e ? e.c : document.createElement("canvas"); c.width = w * sc; c.height = (H + 4) * sc; const g = c.getContext("2d"); g.setTransform(sc, 0, 0, sc, 0, 0); g.clearRect(0, 0, w, H + 4);
  const [a, b, d] = SKIN[o.t], n = o.slots.length, sw = (w - 8) / n, dp = DEPTS[(o.slots.find(k => k.p) ? PR[o.slots.find(k => k.p).p].d : { ort: "ort", pan: "pan", fri: "lat", sur: "sur" }[o.t])] || DEPTS.dis;
  box(g, 1, 0, w - 2, H, 4, d); box(g, 1, 0, w - 2, 15, 4, o.t === "iso" ? "#d7263d" : dp.c); box(g, 1, 0, w - 2, 2.6, 2, a); // dorso e testata
  const cold = o.t === "fri" || o.t === "sur", wood = o.t === "ort" || o.t === "pan", ry = [15, 36, 57], rh = 21;
  // insegna del reparto sulla testata
  const nm = o.t === "iso" ? "Scelti per te" : dp.n; g.font = `9.5px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(nm, w / 2, 7.6);
  for (const y of ry) { box(g, 4, y, w - 8, rh, 1, wood ? shade(b, -.22) : cold ? "#cfe8f5" : shade(b, -.3)); g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(4, y, w - 8, 4); if (cold) { g.fillStyle = "rgba(255,255,255,.95)"; g.fillRect(4, y, w - 8, 2); } }
  o.slots.forEach((k, i) => {
    const x = 4 + i * sw;
    if (i) { g.fillStyle = "rgba(0,0,0,.14)"; g.fillRect(x - .5, 15, 1, H - 19); }
    if (!k.p) { box(g, x + sw / 2 - 9, 37, 18, 18, 9, "#ffd92e"); line(g, [[x + sw / 2 - 5, 46], [x + sw / 2 + 5, 46]], "#23201c", 2.6); line(g, [[x + sw / 2, 41], [x + sw / 2, 51]], "#23201c", 2.6); return; }
    const q = bq(k.b), cap = PR[k.p].cap, im = psprite(k.p), z = 18, tot = q ? Math.max(1, Math.round(q / cap * 15)) : 0;
    for (let j = 0; j < tot; j++) { const r = 2 - Math.floor(j / 5), n5 = j % 5, back = n5 < 2, m = back ? 2 : 3, ix = back ? n5 : n5 - 2, yy = ry[r] + rh - z - (back ? 3 : 0) - 1.6, xx = x + (sw - z) / 2 + (ix - (m - 1) / 2) * (sw - z) / 1.9; g.drawImage(im, xx, yy, z, z); }
  });
  for (let r = 0; r < 3; r++) { box(g, 3, ry[r] + rh - 2.4, w - 6, 4, 1, a); o.slots.forEach((k, i) => { if (!k.p) return; const x = 4 + i * sw + sw / 2; box(g, x - 5, ry[r] + rh - 2.8, 10, 4.6, 1, bq(k.b) === 0 ? "#2b2b2b" : offerOf(k.p) ? "#e0162e" : "#ffd92e"); }); }
  o.slots.forEach((k, i) => { const of = k.p && offerOf(k.p); if (!of) return; const x = 4 + i * sw + sw / 2; g.save(); g.translate(x, 21); g.rotate(-.1); box(g, -13, -7, 26, 14, 3, "#a50f22"); box(g, -13, -8, 26, 14, 3, "#e0162e"); g.fillStyle = "#ffe94a"; g.font = `11.5px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("-" + of + "%", 0, -.6); g.restore(); });
  if (cold) { g.save(); g.globalAlpha = .3; for (let i = 0; i < fw(o); i++) poly(g, [[8 + i * T, 77], [24 + i * T, 15], [31 + i * T, 15], [15 + i * T, 77]], "#fff"); g.restore(); }
  { const lg = g.createLinearGradient(0, 0, w, 0); lg.addColorStop(0, "rgba(255,255,255,.14)"); lg.addColorStop(.5, "rgba(255,255,255,0)"); lg.addColorStop(1, "rgba(0,0,0,.16)"); rr(g, 1, 0, w - 2, H, 4); g.fillStyle = lg; g.fill(); }
  box(g, 1, H - 3, w - 2, 3, 1, d);
  return objCache[o.id] = { key, c, w, h: H + 4 };
}
function drawObj(g, o) {
  const x = o.x * T, y = o.y * T, w = fw(o) * T;
  if (o.slots) {
    poly(g, [[x + 2, y + T - 6], [x + w - 1, y + T - 6], [x + w + 11, y + T + 9], [x + 12, y + T + 9]], "rgba(70,45,20,.17)"); poly(g, [[x + w - 1, y - 20], [x + w + 11, y - 4], [x + w + 11, y + T + 9], [x + w - 1, y + T - 6]], "rgba(70,45,20,.1)");
    const s = shelfSprite(o); g.drawImage(s.c, x, y - SHELF_H, s.w, s.h);
    return;
  }
  if (isTill(o)) return drawTill(g, o, x, y);
  if (o.t === "pia") { ell(g, x + 20, y + 34, 12, 4, "rgba(40,30,20,.22)"); for (const [a, l] of [[-.9, 18], [-.45, 23], [0, 25], [.45, 23], [.9, 18]]) { g.save(); g.translate(x + 20, y + 22); g.rotate(a); ell(g, 0, -l / 2 - 2, 4.4, l / 2 + 2, a < 0 ? "#5da446" : "#3f8536"); g.restore(); } poly(g, [[x + 11, y + 19], [x + 29, y + 19], [x + 26, y + 36], [x + 14, y + 36]], "#c8643a"); box(g, x + 9.5, y + 17, 21, 5, 1.5, "#dd7d50"); return; }
  if (o.t === "rac" || o.t === "cel") {
    const cold = o.t === "cel", f = poolCap(cold) ? clamp(poolUsed(cold) / poolCap(cold), 0, 1) : 0, n = Math.ceil(f * 12);
    ell(g, x + w / 2, y + T, w / 2, 5, "rgba(20,20,30,.25)");
    box(g, x + 2, y - 26, w - 4, T + 26, 3, cold ? "#3c7ca8" : "#31507a"); box(g, x + 6, y - 21, w - 12, T + 15, 2, cold ? "#cfeaf8" : "#1f2f49");
    const ps = whList(cold);
    for (let i = 0; i < n; i++) { const r = 2 - Math.floor(i / 4), cx_ = x + 9 + (i % 4) * 15.8, cy = y - 18 + r * 18; box(g, cx_, cy, 14, 13, 1, cold ? "#8cc3e6" : "#c79257"); box(g, cx_, cy, 14, 3.4, 1, cold ? "#b9def2" : "#e0b27c"); const p = ps[i % (ps.length || 1)]; if (p) g.drawImage(psprite(p), cx_ + 2, cy + 2.4, 10, 10); }
    for (let r = 0; r < 3; r++) box(g, x + 4, y - 5 + r * 18, w - 8, 3.4, 1, cold ? "#f5fbff" : "#f0852a");
    if (cold) { g.save(); g.globalAlpha = .25; poly(g, [[x + 12, y + 34], [x + 34, y - 20], [x + 46, y - 20], [x + 24, y + 34]], "#fff"); g.restore(); }
  }
}
let whL = { t: -1 };
function whList(cold) { if (whL.t !== Math.floor(R.t)) { whL = { t: Math.floor(R.t), true: Object.keys(S.wh).filter(isCold), false: Object.keys(S.wh).filter(p => !isCold(p)) }; } return whL[cold]; }
function drawTill(g, o, x, y) {
  const q = tq(o.id), on = tillStaffed(o), au = o.t === "aut", n = tillNo(o.id);
  ell(g, x + 60, y + 82, 22, 5, "rgba(40,30,20,.2)");
  box(g, x + 43, y - 12, 34, 92, 4, au ? "#30506e" : "#8c5a35"); box(g, x + 43, y - 12, 34, 78, 4, au ? "#dfe8ee" : "#e2c39a");
  box(g, x + 48, y - 8, 24, 44, 2, "#2e3238"); g.fillStyle = "rgba(255,255,255,.1)"; for (let i = 0; i < 4; i++) g.fillRect(x + 48, y - 6 + ((i * 11 + (q.t > 0 ? R.t * 26 : 0)) % 42), 24, 2);
  const c = q.q[0]; if (c && c.ready) c.cart.slice(0, 4).forEach((k, i) => g.drawImage(psprite(k[0]), x + 49 + (i % 2) * 10, y - 9 + i * 9, 14, 14));
  box(g, x + 48, y + 38, 24, 8, 1, q.fl > 0 ? "#ff4a4a" : "#1c2630"); // scanner
  box(g, x + 45, y + 44, 18, 13, 2, "#2b3640"); box(g, x + 47, y + 46, 14, 8, 1, on ? "#9ef0b0" : "#56616c"); box(g, x + 64, y + 50, 9, 9, 1.4, "#3c4650");
  box(g, x + 41, y - 26, 38, 15, 2, "#d7263d"); box(g, x + 43, y - 24, 34, 10, 1, "#7c1424"); ["caramelle", "cioccolato", "chips"].forEach((p, i) => g.drawImage(psprite(p), x + 43 + i * 11, y - 26, 12, 12)); // dolci alla cassa
  // numero di cassa: verde se servita
  box(g, x + 58, y - 38, 3, 14, 1, "#8f979e"); box(g, x + 47, y - 52, 25, 18, 4, on ? "#1d9a4a" : "#9aa1a8"); g.fillStyle = "#fff"; g.font = `13px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(n, x + 59.5, y - 42.6);
}

// ---------- fumetti ----------
function bubble(g, x, y, k, p) {
  const w = k === "caro" || k === "no" ? 31 : 21; g.save(); g.translate(x, y);
  box(g, -w / 2, -21, w, 20, 7, "#fff"); poly(g, [[-3.5, -2], [3.5, -2], [0, 3]], "#fff");
  if (p) g.drawImage(psprite(p), -w / 2 + 2.5, -19.5, 16, 16);
  const X = p ? w / 2 - 7.5 : 0, Y = -11;
  if (k === "no") line(g, [[X - 3, Y - 3], [X + 3, Y + 3]], "#d7263d", 2.4), line(g, [[X + 3, Y - 3], [X - 3, Y + 3]], "#d7263d", 2.4);
  else if (k === "caro") { g.fillStyle = "#d7263d"; g.font = `15px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("€", X, Y + .5); }
  else if (k === "wait") { ell(g, X, Y, 6, 6, "#f0a02a"); ell(g, X, Y, 4.4, 4.4, "#fff"); line(g, [[X, Y - 3], [X, Y], [X + 2.2, Y + 1]], "#6a4a10", 1.3); }
  else if (k === "mad" || k === "sad" || k === "happy") { ell(g, X, Y, 7, 7, k === "happy" ? "#5cc25a" : k === "mad" ? "#e5483a" : "#f0b03a"); ell(g, X - 2.4, Y - 1.4, 1, 1.3, "#2a1a14"); ell(g, X + 2.4, Y - 1.4, 1, 1.3, "#2a1a14"); g.beginPath(); if (k === "happy") g.arc(X, Y + .6, 3.2, .3, 2.84); else g.arc(X, Y + 5, 2.8, 3.6, 5.82); g.strokeStyle = "#2a1a14"; g.lineWidth = 1.2; g.stroke(); if (k === "mad") line(g, [[X - 4.4, Y - 4.4], [X - 1.4, Y - 3]], "#2a1a14", 1.1), line(g, [[X + 4.4, Y - 4.4], [X + 1.4, Y - 3]], "#2a1a14", 1.1); }
  else if (k === "alert") { box(g, X - 1.5, Y - 6, 3, 7.4, 1.4, "#d7263d"); ell(g, X, Y + 4, 1.7, 1.7, "#d7263d"); }
  else if (k === "ok") line(g, [[X - 4, Y], [X - 1, Y + 3.4], [X + 4.4, Y - 4]], "#1d9a4a", 2.6);
  g.restore();
}

// ---------- fotogramma ----------
function drawWorld(now) {
  drawStatic();
  const g = cx; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#8fbf6a"; g.fillRect(0, 0, cv.width, cv.height);
  const z = cam.z * DPR; g.setTransform(z, 0, 0, z, (VW / 2 - cam.x * cam.z) * DPR, (VH / 2 - cam.y * cam.z) * DPR);
  const w = W() * T, h = YB() * T;
  const ex = 900; g.fillStyle = "#5a606b"; g.fillRect(-ex, -118, w + ex * 2, 78); g.fillRect(-ex, h + 124, w + ex * 2, 90); g.fillStyle = "#dcd5c5"; g.fillRect(-ex, h + 34, w + ex * 2, 84); g.fillStyle = "#d9d3c4"; g.fillRect(-ex, -42, w + ex * 2, 12);
  g.drawImage(stat.c, -OUT_S, -OUT_T, stat.c.width / stat.sc, stat.c.height / stat.sc);
  if (view.ghost) drawBuildGrid(g);
  for (const d of S.dirt) { const x = d.x * T + 20, y = d.y * T + 26; const col = ["rgba(96,70,40,.42)", "rgba(120,170,200,.55)", "rgba(150,60,50,.42)"][d.k]; ell(g, x, y, 9, 4.6, col); ell(g, x + 8, y + 3, 4, 2, col); ell(g, x - 7, y - 3, 3, 1.6, col); }
  zones(g); drawDock(g); drawBreak(g, w); clock(g, w);
  if (R.sel && R.sel.k === "staff") { const a = R.sel.a; g.beginPath(); g.ellipse(a.x * T + 20, a.y * T + 30, 15, 6.5, 0, 0, 7); g.strokeStyle = "#ffe100"; g.lineWidth = 3; g.stroke(); drawPlan(g, a); }
  const L = [];
  for (const o of S.obj) L.push([(o.y + (isTill(o) ? 1.35 : .8)) * T, 0, o]);
  for (const a of S.staff) L.push([a.y * T + 30, 1, a]);
  for (const c of R.cust) { L.push([(c.y + c.oy) * T + 30, 2, c]); if (c.kid) L.push([c.kid.y * T + 30, 2, { kid2: c.kid, n: c.id }]); }
  L.sort((a, b) => a[0] - b[0]);
  const bub = [];
  for (const [y, k, o] of L) {
    if (k === 0) { drawObj(g, o); if (view.selObj === o.id) { const s = isTill(o); g.strokeStyle = "#ffe100"; g.lineWidth = 3; rr(g, s ? o.x * T + 41 : o.x * T - 1, o.y * T - (s ? 14 : SHELF_H + 1), s ? 38 : fw(o) * T + 2, s ? 96 : T + SHELF_H + 3, 5); g.stroke(); } }
    else if (k === 1) {
      const a = o, t = a.task, wk = t && !a.mv && (t.w || (t.k === "cash" && t.on && tq(t.o).t > 0)), px = a.x * T + 20; person(g, px, y, staffLook(a), { dir: a.dir, mv: a.mv, ph: a.ph, carry: a.carry && a.carry.p, work: wk && t.k !== "goto", wt: R.t, id: a.id, hop: a.say && a.say.k === "ok" });
      if (t && t.k === "clean" && t.w) { const s = Math.sin(R.t * 8) * 5; line(g, [[px + 6, y - 22], [px + 12 + s, y]], "#b98a4a", 2); box(g, px + 6 + s, y - 2, 12, 4, 1.6, "#e9eef2"); }
      if (t && t.k === "rest" && t.on) { box(g, px + 6, y - 17, 6, 6, 1.4, "#fff"); }
      if (a.boss) star(g, px, y - 47, 5, "#ffcf1a"); if (a.say) bub.push([px, y - 44, a.say]);
      if (a.en < 20 && !(t && t.k === "rest") && Math.floor(R.t * 1.5) % 2) { g.fillStyle = "#4a6fb0"; g.font = `11px ${FONT}`; g.fillText("z", px + 13, y - 38); g.fillText("Z", px + 18, y - 45); }
    } else {
      if (o.kid2) { const k = o.kid2, z = .72; g.save(); g.translate(k.x * T + 20, y); g.scale(z, z); person(g, 0, 0, k.look, { dir: k.dir, mv: k.mv, ph: k.ph, id: k.x | 0, hop: !k.mv && Math.floor(R.t / 2 + o.n) % 3 === 0 }); g.restore(); continue; }
      const c = o, px = (c.x + c.ox) * T + 20, wk = c.st === "shop" && c.t > 0; if (c.st === "flee") { const p = .5 + Math.sin(now / 90) * .5; ell(g, px, y, 19 + p * 5, 8 + p * 2, "rgba(215,38,61,.4)"); }
      person(g, px, y, c.look, { dir: c.dir, mv: c.mv, ph: c.ph + c.id, work: wk, wt: R.t + c.id, basket: c.paid || c.thief || c.st === "in" || c.st === "out" ? undefined : c.cart.map(k => k[0]), bag: c.paid, trolley: c.cartk, id: c.id, hop: c.paid && c.say && c.say.k === "happy", mood: c.sat < 45 ? "sad" : "" });
      if (c.st === "flee") bub.push([px, y - 44, { k: "alert" }]); else if (c.say) bub.push([px, y - 44, c.say]);
    }
  }
  drawEntrance(g, now); passers(g, w, h); drawTruck(g); drawCars(g, now, w, h);
  for (const o of S.obj) if (o.t === "pan" && o.slots.some(k => bq(k.b))) for (let i = 0; i < 3; i++) { const k = (R.t * .35 + i * .33 + o.id * .2) % 1; g.globalAlpha = Math.sin(k * 3.14) * .4; ell(g, (o.x + .6 + i * .9) * T + Math.sin(R.t * 2 + i) * 3, o.y * T - 42 - k * 22, 4 + k * 4, 3 + k * 3, "#fff"); g.globalAlpha = 1; }
  const hv = Object.values(R.heat), hot = Math.max(14, hv.reduce((a, b) => a + b, 0) / Math.max(1, hv.length) * 1.25);
  if (view.heat) drawHeat(g); else for (const o of S.obj) { const v = R.heat[o.id]; if (v > hot && o.slots) flame(g, (o.x + fw(o)) * T - 9, o.y * T - SHELF_H - 1, Math.min(1.25, .75 + v / 60), now); }
  signs(g);
  for (const [x, y, s] of bub) bubble(g, x, y, s.k, s.p);
  for (const f of R.fx) {
    const t = f.t / f.l;
    if (f.k === "take") { const e = t * t * (3 - 2 * t), sx = f.x * T + 20, sy = f.y * T - 4, ex = f.tx * T + 20, ey = f.ty * T + 8, X = sx + (ex - sx) * e, Y = sy + (ey - sy) * e - Math.sin(t * 3.14) * 26; g.globalAlpha = t > .85 ? (1 - t) / .15 : 1; ell(g, X, Y, 13, 13, "rgba(255,255,255,.92)"); g.drawImage(psprite(f.p), X - 9, Y - 9, 18, 18); g.fillStyle = "#23201c"; g.font = `10px ${FONT}`; g.textAlign = "center"; if (f.q > 1) { box(g, X + 5, Y + 3, 15, 11, 5, "#23201c"); g.fillStyle = "#fff"; g.textBaseline = "middle"; g.fillText("×" + f.q, X + 12.5, Y + 9); } g.globalAlpha = 1; }
    else { g.globalAlpha = t > .7 ? (1 - t) / .3 : 1; g.font = `14px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 3.5; g.strokeStyle = "#fff"; g.lineJoin = "round"; const X = f.x * T + 20, Y = f.y * T - t * 24; g.strokeText(f.s, X, Y); g.fillStyle = f.c; g.fillText(f.s, X, Y); g.globalAlpha = 1; }
  }
  if (view.ghost) drawGhost(g);
  g.setTransform(1, 0, 0, 1, 0, 0); if (!view.vig || view.vw !== cv.width || view.vh !== cv.height) { view.vw = cv.width; view.vh = cv.height; const v = view.vig = g.createRadialGradient(cv.width / 2, cv.height * .48, cv.height * .3, cv.width / 2, cv.height * .5, cv.height * .78); v.addColorStop(0, "rgba(80,40,10,0)"); v.addColorStop(1, "rgba(80,40,10,.22)"); } g.fillStyle = view.vig; g.fillRect(0, 0, cv.width, cv.height);
  // sera
  const m = S.min, k = m < 500 ? (500 - m) / 80 * .16 : m > 1050 ? Math.min(1, (m - 1050) / 180) * .3 : 0; if (k > .01) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = m < 500 ? `rgba(255,170,90,${k})` : `rgba(34,30,92,${k})`; g.fillRect(0, 0, cv.width, cv.height); }
}
function star(g, x, y, r, c) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.571 + i * .6283, q = i % 2 ? r * .45 : r; g[i ? "lineTo" : "moveTo"](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = c; g.strokeStyle = "#7a5a00"; g.lineWidth = 1; g.stroke(); g.fill(); }
function flame(g, x, y, k, now) { g.save(); g.translate(x, y); g.scale(k, k * (1 + Math.sin(now / 110 + x) * .07)); for (const [s, c] of [[1, "#f2541b"], [.62, "#ffd23a"]]) { g.beginPath(); g.moveTo(0, -13 * s); g.bezierCurveTo(8 * s, -5 * s, 8 * s, 5 * s, 0, 5 * s); g.bezierCurveTo(-8 * s, 5 * s, -7 * s, -3 * s, -3 * s, -6 * s); g.quadraticCurveTo(-1 * s, -7 * s, 0, -13 * s); g.fillStyle = c; g.fill(); } g.restore(); }
function drawHeat(g) {
  let mx = 12; for (const k in R.heat) mx = Math.max(mx, R.heat[k]);
  for (const o of S.obj) if (o.slots) { const v = (R.heat[o.id] || 0) / mx, x = o.x * T, y = o.y * T - SHELF_H, w = fw(o) * T, c = v > .66 ? "226,38,30" : v > .33 ? "245,150,20" : v > .06 ? "250,215,40" : "70,110,180"; g.fillStyle = `rgba(${c},.62)`; rr(g, x, y, w, SHELF_H + T, 4); g.fill(); const n = Math.round(R.heat[o.id] || 0); g.font = `17px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.strokeStyle = "rgba(0,0,0,.45)"; g.lineWidth = 3; g.strokeText(n, x + w / 2, y + 27); g.fillText(n, x + w / 2, y + 27); g.font = `9.5px ${FONT2}`; g.lineWidth = 2.4; g.strokeText("pezzi ora", x + w / 2, y + 43); g.fillText("pezzi ora", x + w / 2, y + 43); }
}
function signs(g) { // cartelli delle corsie appesi al muro
  const m = aisles(); for (const y in m) { const X = -4, Y = (+y + 1) * T + 6; box(g, X - 9, Y, 25, 25, 5, shade(S.style.sign, -.3)); box(g, X - 9, Y - 2, 25, 25, 5, S.style.sign); g.fillStyle = lum(S.style.sign) > .62 ? "#23201c" : "#fff"; g.font = `700 6.4px ${FONT2}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Corsia", X + 3.5, Y + 4); g.font = `14px ${FONT}`; g.fillText(m[y], X + 3.5, Y + 14); }
}
function drawDock(g) {
  const ps = Object.keys(S.dock).filter(p => dockQty(p) > 0); let n = 0; for (const p of ps) n += dockQty(p); if (!n) return;
  const k = Math.min(18, Math.ceil(n / 30)); for (let i = 0; i < 2; i++) box(g, 8 + i * 54, 3.15 * T, 50, 9, 1, "#a87a45");
  for (let i = 0; i < k; i++) { const lay = Math.floor(i / 6), c = i % 6, x = 9 + (c % 6 % 3) * 17 + (c > 2 ? 54 : 0), y = 3.1 * T - 11 - lay * 13; box(g, x, y, 16, 15, 1, "#b9824a"); box(g, x, y, 16, 4, 1, "#dcab72"); g.drawImage(psprite(ps[i % ps.length]), x + 3, y + 4, 10, 10); }
}
function clock(g) { const x = (DOOR_W[1] + 1) * T + 24, y = WH * T - 6; if (S.obj.some(o => o.t === "pia" && o.y === YT() && o.x === 7)) return; ell(g, x + 1, y + 2, 11, 11, "rgba(0,0,0,.2)"); ell(g, x, y, 11, 11, "#33383e"); ell(g, x, y, 9, 9, "#fff"); const m = S.min / 60 * 6.283, H = S.min / 720 * 6.283; line(g, [[x, y], [x + Math.sin(H) * 4.6, y - Math.cos(H) * 4.6]], "#23201c", 2); line(g, [[x, y], [x + Math.sin(m) * 7, y - Math.cos(m) * 7]], "#d7263d", 1.3); }
function drawBreak(g, w) {
  const x = w - 2 * T; box(g, x + 10, 6, 26, 40, 3, "#5a3a28"); box(g, x + 13, 10, 20, 13, 2, "#2a1a12"); ell(g, x + 18, 16, 2, 2, "#e5483a"); ell(g, x + 24, 16, 2, 2, "#5cc25a"); box(g, x + 16, 28, 14, 12, 1, "#2a1a12"); box(g, x + 20, 33, 6, 6, 1, "#fff");
  box(g, x + 42, 18, 32, 22, 4, "#c84a5a"); box(g, x + 42, 30, 32, 14, 3, "#e0707e");
}
function drawTruck(g) {
  const t = R.truck; if (!t) return; const k = t.t < 2 ? 1 - Math.pow(1 - t.t / 2, 2) : t.t > 3.6 ? 1 + Math.pow((t.t - 3.6) / 2.4, 2) * 3 : 1, x = -420 + 424 * k + (t.t > 3.6 ? (k - 1) * 200 : 0), y = -98, col = S.style.sign;
  ell(g, x + 66, y + 58, 74, 7, "rgba(0,0,0,.25)"); box(g, x, y - 8, 96, 60, 4, "#f7f3e8"); box(g, x, y + 22, 96, 12, 0, col); box(g, x, y - 8, 96, 8, 4, "#ffffff"); box(g, x + 98, y + 8, 34, 44, 6, col); box(g, x + 110, y + 14, 18, 16, 3, "#bfe3f5"); for (const q of [20, 78, 116]) { ell(g, x + q, y + 53, 9, 9, "#23262b"); ell(g, x + q, y + 53, 3.6, 3.6, "#b9c0c6"); }
  g.fillStyle = "#23201c"; g.font = `15px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Consegne", x + 48, y + 10);
}
function drawCars(g, now, w, h) {
  const cs = [["#e8a020", 5200, 0, 1], ["#3a78c8", 8100, 2600, -1], ["#c83a4a", 11300, 6100, 1]], D = w + 700;
  for (const [c, per, off, d] of cs) { const k = ((R.t * 1000 + off) % per) / per, x = d > 0 ? -350 + D * k : w + 350 - D * k, y = h + (d > 0 ? 184 : 142); g.save(); g.translate(x, y); g.scale(d, 1); ell(g, 0, 13, 34, 5, "rgba(0,0,0,.25)"); box(g, -32, -4, 64, 16, 6, c); box(g, -18, -16, 34, 16, 7, shade(c, -.12)); box(g, -14, -13, 12, 10, 2.5, "#cbe8f5"); box(g, 1, -13, 12, 10, 2.5, "#cbe8f5"); for (const q of [-19, 19]) { ell(g, q, 12, 6.6, 6.6, "#23262b"); ell(g, q, 12, 2.6, 2.6, "#c4c9ce"); } g.restore(); }
}
function drawPlan(g, a) { // dove sta andando chi hai selezionato
  if (!a.path || !a.path.length) return; g.save(); g.setLineDash([5, 6]); g.lineDashOffset = -R.t * 20; g.beginPath(); g.moveTo(a.x * T + 20, a.y * T + 30); for (const p of a.path) g.lineTo(p[0] * T + 20, p[1] * T + 30); g.strokeStyle = "rgba(255,225,0,.9)"; g.lineWidth = 2.6; g.stroke(); g.restore();
}
function drawBuildGrid(g) {
  const z = FURN[view.ghost.t].zone, y0 = z === "m" ? 0 : YT(), y1 = z === "m" ? WH : YB(); g.strokeStyle = "rgba(30,60,120,.22)"; g.lineWidth = 1; for (let x = 0; x <= W(); x++) { g.beginPath(); g.moveTo(x * T, y0 * T); g.lineTo(x * T, y1 * T); g.stroke(); } for (let y = y0; y <= y1; y++) { g.beginPath(); g.moveTo(0, y * T); g.lineTo(W() * T, y * T); g.stroke(); }
}
function drawGhost(g) {
  const o = view.ghost, bad = o.err, col = bad ? "215,38,61" : "29,154,74";
  for (const [x, y] of frontCells(o)) { g.fillStyle = `rgba(${col},.2)`; g.fillRect(x * T + 2, y * T + 2, T - 4, T - 4); }
  g.save(); g.globalAlpha = .85; const tmp = Object.assign({ id: -5, v: o.t.length }, o); if (FURN[o.t].slots && !tmp.slots) tmp.slots = Array.from({ length: FURN[o.t].slots }, () => ({ p: null, b: [] })); delete objCache[-5]; drawObj(g, tmp); delete R.till[-5]; g.restore();
  for (const [x, y] of solidCells(o)) { g.fillStyle = `rgba(${col},.32)`; g.fillRect(x * T, y * T, T, T); g.strokeStyle = `rgb(${col})`; g.lineWidth = 2; g.strokeRect(x * T, y * T, T, T); }
}
function fitCam(full) {
  cam.fit = VW / (W() * T + 24); if (!full) return; const need = YB() * T + 90, h = VH - 150; cam.z = clamp(Math.min(cam.fit, Math.max(cam.fit * .86, h / need)), .4, 1.8); cam.x = W() * T / 2;
  if (view.title) { cam.z = cam.fit; cam.y = YB() * T - 60 + (VH * .5 - 180) / cam.z * .5; return; }
  cam.y = h / cam.z > need ? YB() * T / 2 - 10 / cam.z : YB() * T + 58 - (VH / 2 - 84) / cam.z;
}
function clampCam() { cam.z = clamp(cam.z, Math.min(.45, cam.fit * .8), 4); const w = W() * T, h = YB() * T, mx = Math.max(0, w / 2 + 40 - VW / 2 / cam.z + 60); cam.x = clamp(cam.x, w / 2 - mx, w / 2 + mx); cam.y = clamp(cam.y, -40, h + 100); }
