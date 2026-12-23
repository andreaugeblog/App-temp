// Catalogo, arredi, ruoli e numeri di bilanciamento.
"use strict";

const T = 40;            // unità mondo per casella
const WH = 5;            // righe del magazzino (0..4); la riga 5 è il muro con la porta
const DOOR_W = [4, 5];   // colonne della porta magazzino/negozio
const DOOR_E = [1, 2];   // colonne dell'ingresso clienti
const OPEN_AT = 480, CLOSE_AT = 1200, DAY_START = 420, DAY_END = 1260;
const MIN_PER_SEC = 2.4; // minuti di gioco per secondo a velocità 1x

// Dimensioni del negozio in caselle: danno il nome al negozio. w e h servono solo ad aprire i salvataggi della prima versione.
const LEVELS = [
  { name: "Minimarket", min: 0, w: 10, h: 13 },
  { name: "Negozio di quartiere", min: 190, w: 14, h: 16 },
  { name: "Supermercato", min: 310, w: 18, h: 19 },
  { name: "Superstore", min: 450, w: 22, h: 22 },
  { name: "Ipermercato", min: 600, w: 26, h: 25 }
];
// Terreni: sei fasce affiancate, ognuna con una parte dietro (accanto al negozio) e una davanti (verso la strada).
const LX0 = -16, LX1 = 34, BACK_H = 18;
const BANDS = [
  { k: "l2", x: -16, w: 8, b: ["Terreno a sinistra", 15000], f: ["Parcheggio a sinistra", 9000] },
  { k: "l1", x: -8, w: 8, b: ["Locale accanto, a sinistra", 9000], f: ["Cortile a sinistra", 6000] },
  { k: "c", x: 0, w: 10, b: ["Il tuo locale", 0], f: ["Piazzale davanti", 7000] },
  { k: "r1", x: 10, w: 8, b: ["Locale accanto, a destra", 9000], f: ["Cortile a destra", 6000] },
  { k: "r2", x: 18, w: 8, b: ["Terreno a destra", 15000], f: ["Parcheggio a destra", 9000] },
  { k: "r3", x: 26, w: 8, b: ["Terreno in fondo a destra", 23000], f: ["Piazzale in fondo a destra", 13000] }
];
const TILE_COST = 110, WH_TILE_COST = 85, DEMO_COST = 25;

const DEPTS = {
  ort: { n: "Ortofrutta", kind: "ort", c: "#3f9b3a" },
  pan: { n: "Panetteria", kind: "pan", c: "#b9732a" },
  lat: { n: "Latticini", kind: "fri", c: "#2f86c9" },
  car: { n: "Carne e pesce", kind: "fri", c: "#c23b3b" },
  sur: { n: "Surgelati", kind: "sur", c: "#1f6db0" },
  dis: { n: "Dispensa", kind: "amb", c: "#d9851c" },
  bev: { n: "Bevande", kind: "amb", c: "#7a3fa0" },
  dol: { n: "Dolci e snack", kind: "amb", c: "#d14a86" },
  cas: { n: "Casa e pulizia", kind: "amb", c: "#1c8f8a" },
  igi: { n: "Igiene", kind: "amb", c: "#5a63c7" },
  ani: { n: "Animali", kind: "amb", c: "#7d5a3c" }
};

// nome, costo, prezzo consigliato, popolarità, forma, colore 1, colore 2, durata in giorni (0 = non scade)
const RAW = {
  ort: [
    ["mele", "Mele", 1.1, 2.2, 10, "apple", "#d8352c", "#8a1d17", 7],
    ["banane", "Banane", .9, 1.9, 10, "banana", "#ffd23a", "#a8821a", 5],
    ["pomodori", "Pomodori", 1.3, 2.6, 9, "tomato", "#e5432d", "#3d8a34", 5],
    ["insalata", "Insalata", .7, 1.6, 7, "lettuce", "#6cbf45", "#3f8f2f", 4],
    ["patate", "Patate", 1.0, 2.1, 8, "potato", "#c99a5b", "#8f6632", 14],
    ["carote", "Carote", .7, 1.5, 7, "carrot", "#f0832a", "#4d9a38", 8],
    ["arance", "Arance", 1.2, 2.4, 7, "apple", "#f7941d", "#b5640c", 8],
    ["limoni", "Limoni", .8, 1.8, 5, "lemon", "#ffe14a", "#b39a1c", 10],
    ["zucchine", "Zucchine", 1.0, 2.2, 5, "zucchini", "#4c8f3a", "#a7d08a", 6],
    ["fragole", "Fragole", 1.6, 3.2, 6, "berry", "#e0263c", "#3d8a34", 3]
  ],
  pan: [
    ["pane", "Pane casereccio", .9, 2.2, 12, "loaf", "#c98a45", "#8a5522", 2],
    ["baguette", "Baguette", .6, 1.5, 8, "baguette", "#d9a05a", "#9a642a", 2],
    ["panini", "Panini morbidi", .9, 2.0, 7, "buns", "#e0ae68", "#a87434", 3],
    ["cornetti", "Cornetti", 1.1, 2.7, 8, "croissant", "#dd9a48", "#9b5f22", 2],
    ["focaccia", "Focaccia", 1.2, 2.9, 7, "focaccia", "#e3b566", "#7f8a35", 2],
    ["pizza", "Pizza al taglio", 1.4, 3.3, 7, "slice", "#e8a83c", "#d43a2a", 2]
  ],
  lat: [
    ["latte", "Latte fresco", .9, 1.7, 12, "carton", "#ffffff", "#2d7fd0", 6],
    ["yogurt", "Yogurt", .8, 1.8, 8, "tub", "#fbe9f0", "#d64a7c", 12],
    ["mozzarella", "Mozzarella", 1.0, 2.1, 9, "pouch", "#eef6fb", "#3a8fd0", 9],
    ["parmigiano", "Parmigiano", 3.9, 7.2, 6, "wedge", "#f3cf6e", "#b98a2a", 40],
    ["burro", "Burro", 1.4, 2.7, 6, "brick", "#ffe9a0", "#c9a02c", 30],
    ["uova", "Uova fresche", 1.5, 2.9, 9, "eggs", "#d9b48a", "#9c7a54", 18],
    ["ricotta", "Ricotta", 1.0, 2.2, 5, "tub", "#ffffff", "#5aa04a", 7],
    ["panna", "Panna da cucina", .7, 1.6, 4, "minicarton", "#f6f1e4", "#b9452f", 30]
  ],
  car: [
    ["pollo", "Petto di pollo", 3.2, 6.1, 8, "tray", "#f3b7a2", "#ffffff", 4],
    ["macinato", "Carne macinata", 2.9, 5.6, 7, "tray", "#c8413a", "#ffffff", 3],
    ["bistecca", "Bistecca", 4.6, 8.9, 5, "steak", "#b8322e", "#f4d9cc", 4],
    ["prosciutto", "Prosciutto cotto", 1.8, 3.6, 8, "ham", "#f29a96", "#ffffff", 12],
    ["salame", "Salame", 2.4, 4.7, 5, "salami", "#a52a2a", "#f0c9b8", 40],
    ["wurstel", "Würstel", .9, 2.0, 5, "wurst", "#d9704a", "#f7d24a", 30],
    ["salmone", "Salmone", 4.4, 8.4, 5, "fish", "#f58a5e", "#fbd0b8", 4]
  ],
  sur: [
    ["pizzasur", "Pizza surgelata", 1.7, 3.6, 9, "pizzabox", "#c8332a", "#ffd23a", 0],
    ["gelato", "Gelato in vaschetta", 2.2, 4.5, 8, "icetub", "#8a5a3a", "#f7e3c0", 0],
    ["piselli", "Piselli surgelati", 1.1, 2.3, 6, "frozbag", "#4ca03a", "#d9f0cf", 0],
    ["bastoncini", "Bastoncini di pesce", 2.0, 4.1, 7, "box", "#1f63b0", "#ffb12e", 0],
    ["patatine", "Patatine da forno", 1.3, 2.8, 7, "frozbag", "#f2b632", "#c8332a", 0],
    ["minestrone", "Minestrone", 1.5, 3.1, 5, "frozbag", "#d9742a", "#4ca03a", 0],
    ["ghiaccioli", "Ghiaccioli", 1.2, 2.8, 5, "popsicle", "#ff5f7a", "#5ec4f0", 0]
  ],
  dis: [
    ["pasta", "Spaghetti", .6, 1.3, 12, "pastabox", "#1d4f9e", "#ffd66b", 0],
    ["penne", "Penne rigate", .6, 1.3, 10, "pastabox", "#c8332a", "#ffd66b", 0],
    ["riso", "Riso", 1.2, 2.5, 7, "box", "#2f8f4a", "#ffffff", 0],
    ["passata", "Passata di pomodoro", .6, 1.4, 10, "bottle", "#d43324", "#f4f0e2", 0],
    ["olio", "Olio extravergine", 4.4, 7.9, 7, "bottle", "#7f9a2a", "#f0e2a0", 0],
    ["tonno", "Tonno in scatola", 1.4, 2.9, 9, "can", "#1f77c4", "#ffd23a", 0],
    ["farina", "Farina", .5, 1.1, 6, "bag", "#f4efe2", "#3a78b8", 0],
    ["zucchero", "Zucchero", .8, 1.5, 6, "bag", "#ffffff", "#e05a8a", 0],
    ["sale", "Sale", .3, .8, 4, "smallbox", "#2a5fae", "#ffffff", 0],
    ["fagioli", "Fagioli in scatola", .5, 1.2, 6, "can", "#8a3b2a", "#f0e2c0", 0],
    ["pesto", "Pesto", 1.4, 2.9, 7, "jar", "#5a8f2a", "#e8d9a0", 0],
    ["caffe", "Caffè macinato", 2.3, 4.4, 9, "brick", "#4a2a1a", "#d43a2a", 0],
    ["cereali", "Cereali", 1.5, 3.1, 7, "box", "#f0a02a", "#c8332a", 0],
    ["marmellata", "Marmellata", 1.4, 2.8, 5, "jar", "#b8263a", "#ffffff", 0]
  ],
  bev: [
    ["acqua", "Acqua naturale", .3, .8, 13, "bottle", "#a8dcf5", "#2a78c8", 0],
    ["cola", "Cola", .9, 2.0, 10, "bottle", "#3a1a12", "#d8262c", 0],
    ["aranciata", "Aranciata", .8, 1.8, 7, "bottle", "#f7941d", "#2f8f3a", 0],
    ["succo", "Succo di frutta", .9, 1.9, 7, "carton", "#f5b13a", "#d8452c", 0],
    ["te", "Tè freddo", .8, 1.7, 7, "bottle", "#c8782a", "#ffe14a", 0],
    ["birra", "Birra", .8, 1.8, 9, "beer", "#7a4a1a", "#ffd23a", 0],
    ["vinor", "Vino rosso", 2.8, 5.6, 7, "wine", "#3a1420", "#e8dcc0", 0],
    ["vinob", "Vino bianco", 2.6, 5.2, 5, "wine", "#5d7a3a", "#f4eed0", 0],
    ["energy", "Energy drink", .8, 1.9, 6, "slimcan", "#1a2a5a", "#5ef0a0", 0]
  ],
  dol: [
    ["biscotti", "Biscotti", 1.2, 2.6, 10, "bag", "#f2c14a", "#8a4a1a", 0],
    ["cioccolato", "Cioccolato", .9, 2.1, 9, "bar", "#5a2f1c", "#d8a03a", 0],
    ["crema", "Crema alle nocciole", 2.1, 4.1, 9, "jar", "#5a2f1c", "#ffffff", 0],
    ["chips", "Patatine in busta", .9, 2.0, 9, "chips", "#f0c22a", "#d8262c", 0],
    ["caramelle", "Caramelle", .7, 1.7, 6, "chips", "#e84a8a", "#5ec4f0", 0],
    ["merendine", "Merendine", 1.3, 2.8, 8, "box", "#7a4ac0", "#ffd23a", 0],
    ["cracker", "Cracker", .9, 1.9, 6, "box", "#2a8fc0", "#f4d99a", 0]
  ],
  cas: [
    ["detersivo", "Detersivo lavatrice", 3.4, 6.6, 7, "jug", "#2a6fd0", "#ffffff", 0],
    ["piatti", "Detersivo piatti", .9, 2.0, 7, "soap", "#4cc04a", "#f7e14a", 0],
    ["cartaig", "Carta igienica", 1.8, 3.7, 11, "roll", "#ffffff", "#f29ac0", 0],
    ["cartacu", "Carta da cucina", 1.2, 2.5, 8, "roll", "#ffffff", "#5ab0e0", 0],
    ["spugne", "Spugne", .5, 1.4, 4, "sponge", "#ffd23a", "#3a9a4a", 0],
    ["sacchetti", "Sacchi spazzatura", .9, 2.1, 5, "smallbox", "#3a3f4a", "#f0a02a", 0],
    ["spray", "Sgrassatore", 1.2, 2.7, 5, "spray", "#f07a2a", "#ffffff", 0]
  ],
  igi: [
    ["shampoo", "Shampoo", 1.6, 3.4, 7, "soap", "#9a5ac8", "#f0e0fa", 0],
    ["bagno", "Bagnoschiuma", 1.4, 2.9, 7, "soap", "#2ab0c0", "#ffffff", 0],
    ["dentifricio", "Dentifricio", 1.0, 2.3, 8, "tube", "#ffffff", "#d8262c", 0],
    ["sapone", "Sapone mani", .9, 2.0, 6, "pump", "#f29ac0", "#ffffff", 0],
    ["fazzoletti", "Fazzoletti", .8, 1.8, 6, "smallbox", "#a8dcf5", "#ffffff", 0],
    ["pannolini", "Pannolini", 5.2, 9.6, 5, "bigpack", "#f7e14a", "#3aa0d8", 0]
  ],
  ani: [
    ["crocchette", "Crocchette cane", 3.6, 6.9, 5, "petbag", "#c8452a", "#f4e2b8", 0],
    ["umido", "Umido per gatti", .6, 1.4, 6, "can", "#e07ab0", "#ffffff", 0],
    ["lettiera", "Lettiera", 2.4, 4.7, 4, "petbag", "#5a8fc8", "#ffffff", 0]
  ]
};
const PR = {}, PLIST = [];
for (const d in RAW) for (const r of RAW[d]) {
  const bulky = /jug|roll|bigpack|petbag|icetub|pizzabox/.test(r[5]);
  const o = { id: r[0], n: r[1], d, kind: DEPTS[d].kind, cost: Math.round(r[2] * 90) / 100, price: r[3], pop: r[4], sh: r[5], c1: r[6], c2: r[7], life: r[8], cap: bulky ? 24 : 40, cs: bulky ? 6 : 12 };
  PR[o.id] = o; PLIST.push(o);
}
const isCold = pid => PR[pid].kind === "fri" || PR[pid].kind === "sur";

// arredi: w = larghezza, slots = prodotti esposti, zona: n = negozio, m = magazzino
const FURN = {
  amb: { n: "Scaffale", w: 3, slots: 4, kinds: ["amb"], cost: 650, zone: "n", en: 2, d: "Dispensa, bevande, snack, casa, igiene e animali" },
  ort: { n: "Banco ortofrutta", w: 3, slots: 4, kinds: ["ort"], cost: 780, zone: "n", en: 3, d: "Frutta e verdura fresca" },
  pan: { n: "Banco del pane", w: 3, slots: 4, kinds: ["pan"], cost: 880, zone: "n", en: 6, d: "Pane e prodotti da forno" },
  fri: { n: "Banco frigo", w: 3, slots: 4, kinds: ["fri"], cost: 1700, zone: "n", en: 13, d: "Latticini, carne e pesce" },
  sur: { n: "Congelatore", w: 3, slots: 4, kinds: ["sur"], cost: 2100, zone: "n", en: 17, d: "Prodotti surgelati" },
  iso: { n: "Isola promozionale", w: 2, slots: 2, kinds: ["amb", "pan"], cost: 520, zone: "n", en: 1, d: "Attira gli sguardi: ciò che esponi qui si vende di più" },
  cas: { n: "Cassa", w: 3, h: 2, cost: 1500, zone: "n", en: 4, d: "Serve un cassiere per farla funzionare" },
  aut: { n: "Cassa automatica", w: 3, h: 2, cost: 5200, zone: "n", en: 8, d: "Senza cassiere, ma lenta e più esposta ai furti" },
  pia: { n: "Pianta", w: 1, cost: 90, zone: "n", en: 0, d: "Rende il negozio più gradevole" },
  rac: { n: "Scaffalatura", w: 2, cost: 700, zone: "m", en: 0, cap: 600, d: "Magazzino: 600 pezzi a temperatura ambiente" },
  cel: { n: "Cella frigo", w: 2, cost: 1900, zone: "m", en: 16, cap: 460, d: "Magazzino: 460 pezzi freschi e surgelati" }
};
const isShelf = o => !!FURN[o.t].slots;
const isTill = o => o.t === "cas" || o.t === "aut";

const STATS = {
  vel: { n: "Velocità", d: "Cammina, batte la cassa e sistema più in fretta" },
  pre: { n: "Precisione", d: "Meno errori di cassa e meno prodotti rotti" },
  cor: { n: "Cortesia", d: "I clienti escono più contenti" },
  res: { n: "Resistenza", d: "Si stanca meno e porta più merce" },
  vig: { n: "Attenzione", d: "Nota i ladri da più lontano" }
};
const ROLES = {
  cassiere: { n: "Cassiere", pl: "Cassieri", st: ["vel", "pre", "cor"], d: "Sta in cassa; se non serve, rifornisce" },
  scaffalista: { n: "Scaffalista", pl: "Scaffalisti", st: ["vel", "pre", "res"], d: "Porta la merce dal magazzino agli scaffali" },
  magazziniere: { n: "Magazziniere", pl: "Magazzinieri", st: ["vel", "res"], d: "Sistema le consegne, poi rifornisce" },
  pulizie: { n: "Addetto pulizie", pl: "Pulizie", st: ["vel", "pre"], d: "Tiene puliti i pavimenti" },
  guardia: { n: "Guardia", pl: "Guardie", st: ["vig", "vel"], d: "Pattuglia e insegue i ladri" }
};

const SUPPLIERS = {
  eco: { n: "Economico", mul: .93, d: "Domani mattina, −7%" },
  std: { n: "Standard", mul: 1, h: 4, d: "In 4 ore" },
  exp: { n: "Espresso", mul: 1.15, h: 1, d: "In 1 ora, +15%" }
};
const ADS = {
  soc: { n: "Post sui social", cost: 150, days: 1, mul: 1.15, d: "+15% clienti per 1 giorno" },
  vol: { n: "Volantino in zona", cost: 450, days: 3, mul: 1.25, d: "+25% clienti per 3 giorni; le offerte attirano di più" },
  rad: { n: "Spot in radio", cost: 1400, days: 5, mul: 1.4, d: "+40% clienti per 5 giorni" }
};
const SECUR = {
  gate: { n: "Barriere antitaccheggio", cost: 2600, d: "Suonano e rallentano i ladri all'uscita" },
  cam: { n: "Telecamere", cost: 1900, d: "Le guardie vedono i furti in tutto il negozio" }
};

const NAMES_F = ["Giulia", "Martina", "Chiara", "Sara", "Elena", "Francesca", "Valentina", "Alice", "Aisha", "Ilaria", "Noemi", "Teresa", "Camilla", "Lucia", "Mei", "Irina"];
const NAMES_M = ["Marco", "Luca", "Andrea", "Matteo", "Davide", "Simone", "Paolo", "Ahmed", "Nicola", "Tommaso", "Fabio", "Emanuele", "Omar", "Pietro", "Diego", "Ivan"];
const SURN = ["Rossi", "Ferrari", "Russo", "Bianchi", "Colombo", "Ricci", "Marino", "Greco", "Conti", "Gallo", "Costa", "Fontana", "Moretti", "Barbieri", "Rizzo", "Lombardi", "Serra", "Villa"];
const SKINS = ["#ffe0c4", "#f6cba4", "#e5ae80", "#c98a5a", "#9a6239", "#6d4227"];
const HAIRS = ["#2b1b12", "#4a2c18", "#7a4a22", "#b9822f", "#d8b04a", "#8f3a1c", "#9a9a9a", "#15151a"];
const CLOTH = ["#e25b4a", "#4a7fc8", "#5aa862", "#e0a030", "#8d5fb5", "#d86a9a", "#3f9ea0", "#d8d2c4", "#5b6474", "#a86a42", "#f0c84a", "#7fb0dc"];

const GOALS = [
  { id: "ord", n: "Fai il tuo primo ordine", r: 300, f: s => s.stats.orders > 0, go: "ordini" },
  { id: "hire", n: "Assumi un dipendente", r: 500, f: s => s.staff.length > 1, go: "assumi" },
  { id: "off", n: "Metti un prodotto in offerta", r: 300, f: s => Object.keys(s.offers).length > 0, go: "merce" },
  { id: "c50", n: "Servi 50 clienti", r: 800, f: s => s.stats.served >= 50 },
  { id: "p24", n: "Vendi 32 prodotti diversi", r: 1000, f: s => carried(s).length >= 32, go: "arredi" },
  { id: "r65", n: "Arriva a 65 di reputazione", r: 1200, f: s => s.rep >= 65 },
  { id: "lv1", n: "Allarga le mura del negozio", r: 2000, f: s => areaTiles(s) > 120, go: "ampliamenti" },
  { id: "land", n: "Compra un terreno", r: 1500, f: s => s.lots.length > 1, go: "ampliamenti" },
  { id: "thf", n: "Ferma un ladro", r: 600, f: s => s.stats.caught > 0 },
  { id: "s5", n: "Arriva a 6 dipendenti", r: 1500, f: s => s.staff.length > 6, go: "assumi" },
  { id: "p60", n: "Vendi 60 prodotti diversi", r: 6000, f: s => carried(s).length >= 60, go: "arredi" },
  { id: "d5k", n: "Incassa 15.000 € in un giorno", r: 8000, f: s => s.today.sales >= 15000 },
  { id: "lv4", n: "Diventa un ipermercato", r: 20000, f: s => s.level >= 4, go: "ampliamenti" }
];
const carried = s => [...new Set(s.obj.flatMap(o => (o.slots || []).map(k => k.p)).filter(Boolean))];
