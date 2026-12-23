// Disegni 2D: prodotti, ritratti, fumetti e fantasie dei muri. Servono ai menu e alle texture del mondo 3D.
"use strict";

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


// ---------- muri ----------
function wallFace(g, x, y, w, h, a, b, pat) {
  if (w <= 0) return; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = a; g.fillRect(x, y, w, h);
  if (pat === "righe") { g.fillStyle = b; for (let i = 0; i < w; i += 20) g.fillRect(x + i, y, 10, h); }
  else if (pat === "fascia") { g.fillStyle = b; g.fillRect(x, y + h * .52, w, h * .48); g.fillStyle = shade(a, -.25); g.fillRect(x, y + h * .52 - 1.5, w, 3); }
  else if (pat === "mattonelle") { g.strokeStyle = b; g.lineWidth = 1.4; for (let j = 0; j < h; j += 9) for (let i = -18; i < w; i += 18) g.strokeRect(x + i + (j / 9 % 2 ? 9 : 0), y + j, 18, 9); }
  else if (pat === "pois") { g.fillStyle = b; for (let j = 0; j * 11 < h; j++) for (let i = 0; i * 18 < w + 18; i++) { g.beginPath(); g.arc(x + i * 18 + (j % 2 ? 9 : 0), y + 9 + j * 11, 2.6, 0, 7); g.fill(); } }
  g.fillStyle = shade(a, .35); g.fillRect(x, y, w, 5); g.fillStyle = shade(a, -.38); g.fillRect(x, y + h - 5, w, 5); g.restore();
}

// ---------- fumetti e segnali ----------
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

function star(g, x, y, r, c) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.571 + i * .6283, q = i % 2 ? r * .45 : r; g[i ? "lineTo" : "moveTo"](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = c; g.strokeStyle = "#7a5a00"; g.lineWidth = 1; g.stroke(); g.fill(); }
function flame(g, x, y, k, now) { g.save(); g.translate(x, y); g.scale(k, k * (1 + Math.sin(now / 110 + x) * .07)); for (const [s, c] of [[1, "#f2541b"], [.62, "#ffd23a"]]) { g.beginPath(); g.moveTo(0, -13 * s); g.bezierCurveTo(8 * s, -5 * s, 8 * s, 5 * s, 0, 5 * s); g.bezierCurveTo(-8 * s, 5 * s, -7 * s, -3 * s, -3 * s, -6 * s); g.quadraticCurveTo(-1 * s, -7 * s, 0, -13 * s); g.fillStyle = c; g.fill(); } g.restore(); }
