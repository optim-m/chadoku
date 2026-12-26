// Choisit les grilles dans la réserve (pool.json) en suivant plan.js, attribue les 10 couleurs, puis écrit src/levels.js.
// Deux zones voisines doivent être franchement différentes, et le plus possible pour un daltonien (deutan, protan).
// Entre deux choix égaux, on évite aussi de réunir dans une même grille deux couleurs qui se ressemblent.
const fs = require('fs'), L = require('../src/logic.js'), { TIER, slots, bank } = require('./plan.js'), ART = require('./dessins.js');
const PAL = ['#E66560', '#FB9C3E', '#FEE67A', '#8ED08A', '#288E84', '#56CBFA', '#6F5BBD', '#D06BB2', '#FEC1CE', '#8C6240'];   // mêmes valeurs que --c0 à --c9 dans index.html
const lin = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92);
// matrices de Machado, Oliveira et Fernandes (2009), sévérité 1
const SIM = { normal: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], deutan: [[.367322, .860646, -.227968], [.280085, .672501, .047413], [-.01182, .04294, .968881]], protan: [[.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]] };
const lab = c => { const [r, g, b] = c.map(v => Math.min(1, Math.max(0, v))), f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, x = f((.4124 * r + .3576 * g + .1805 * b) / .95047), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
function de2000([L1, a1, b1], [L2, a2, b2]) {
  const R = Math.PI / 180, C = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2, G = .5 * (1 - Math.sqrt(C ** 7 / (C ** 7 + 25 ** 7))), A1 = a1 * (1 + G), A2 = a2 * (1 + G), c1 = Math.hypot(A1, b1), c2 = Math.hypot(A2, b2);
  const h = (b, a) => (Math.atan2(b, a) / R + 360) % 360, h1 = h(b1, A1), h2 = h(b2, A2), dL = L2 - L1, dC = c2 - c1; let dh = h2 - h1; if (dh > 180) dh -= 360; if (dh < -180) dh += 360;
  const dH = 2 * Math.sqrt(c1 * c2) * Math.sin(dh / 2 * R), Lm = (L1 + L2) / 2, Cm = (c1 + c2) / 2; let hm = (h1 + h2) / 2; if (Math.abs(h1 - h2) > 180) hm += hm < 180 ? 180 : -180;
  const T = 1 - .17 * Math.cos((hm - 30) * R) + .24 * Math.cos(2 * hm * R) + .32 * Math.cos((3 * hm + 6) * R) - .2 * Math.cos((4 * hm - 63) * R), SL = 1 + .015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), SC = 1 + .045 * Cm, SH = 1 + .015 * Cm * T;
  const RT = -2 * Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)) * Math.sin(60 * R * Math.exp(-(((hm - 275) / 25) ** 2)));
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * dC / SC * dH / SH);
}
const D = {}; for (const k in SIM) { const c = PAL.map(h => { const v = lin(h); return lab(SIM[k].map(m => m[0] * v[0] + m[1] * v[1] + m[2] * v[2])); }); D[k] = c.map(a => c.map(b => de2000(a, b))); }
const cvd = PAL.map((_, i) => PAL.map((_, j) => Math.min(D.deutan[i][j], D.protan[i][j])));
let s = 20261223; const R = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pool = JSON.parse(fs.readFileSync(__dirname + '/pool.json')), used = new Set(), stat = [], key = s => s.type + s.n + '-' + s.tier, by = {};
function paint({ n, reg, pin = [] }, test) {
  const adj = new Set(); for (let c = 0; c < n * n; c++) for (const x of [c % n < n - 1 ? c + 1 : -1, c + n]) if (x >= 0 && x < n * n && reg[x] >= 0 && reg[c] >= 0 && reg[x] !== reg[c]) adj.add([reg[c], reg[x]].sort((a, b) => a - b).join());
  const E = [...adj].map(e => e.split(',').map(Number)), rest = [...PAL.keys()].filter(i => !pin.includes(i)); let best = null;
  const rate = p => {
    let a = 99, b = 99; for (const [x, y] of E) { a = Math.min(a, D.normal[p[x]][p[y]]); b = Math.min(b, cvd[p[x]][p[y]]); }
    let g = 99; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) g = Math.min(g, D.normal[p[i]][p[j]]); return { v: Math.min(a, 30) * 1.5 + Math.min(b, 16) + g * .6, a, b, g };
  };
  for (let t = 0; t < 60; t++) {       // départs au hasard, puis échanges de deux couleurs tant que ça s'améliore
    for (let i = rest.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [rest[i], rest[j]] = [rest[j], rest[i]]; } const p = [...pin, ...rest]; let e = rate(p), up = true;
    while (up) { up = false; for (let i = pin.length; i < 10; i++) for (let j = i + 1; j < 10; j++) { [p[i], p[j]] = [p[j], p[i]]; const f = rate(p); if (f.v > e.v + 1e-9) { e = f; up = true; } else [p[i], p[j]] = [p[j], p[i]]; } }
    if (!best || e.v > best.v) best = { ...e, p: p.slice() };
  }
  if (test) return best.a; stat.push(best); return reg.map(x => x < 0 ? '.' : 'abcdefghij'[best.p[x]]).join('');
}
// L'effort dépend un peu de l'ordre des zones : on le remesure dans l'ordre où le jeu les lira, et on écarte ce qui sort de sa difficulté.
// Un dessin garde ses couleurs : on écarte aussi celui qui en mettrait deux trop proches côte à côte.
for (const g of pool) { const ids = [...new Set(g.reg)].filter(x => x >= 0), m = L.grade(g.n, g.reg.map(x => x < 0 ? -1 : ids.indexOf(x))), T = TIER[g.tier]; if (!m || m.score < T.lo || m.score > T.hi || m.max > T.cap || m.deep > 4) continue; if (g.pin?.length && paint(g, true) < 27) continue; g.score = m.score; (by[key(g)] ||= []).push(g); }
 for (const k in by) by[k].sort((a, b) => a.score - b.score);
/* Pour chaque place : la grille dont l'effort suit l'avancée du parcours, sans reprendre un dessin vu récemment. */
let arts = [];
function choose(s, q) {
  const left = (by[key(s)] || []).filter(g => !used.has(g.key)); if (!left.length) throw 'réserve vide : ' + key(s);
  const fresh = s.type === 'd' ? left.filter(g => !arts.slice(-14).includes(g.art)) : left, a = fresh.length ? fresh : left, g = a[Math.min(a.length - 1, Math.round(q * (a.length - 1)))]; used.add(g.key); if (g.art) arts.push(g.art); return g;
}
const last = slots[slots.length - 1], camp = slots.map(s => s === last ? null : choose(s, (s.no - 1) / slots.length)); camp[camp.length - 1] = choose(last, 1); arts = [];
const extra = bank.map((s, i) => choose(s, R()));
const pics = Object.fromEntries([...camp.map((g, i) => [i + 1, g]), ...extra.map((g, i) => ['b' + i, g])].filter(x => x[1].art).map(([k, g]) => [k, [ART.label(g.art), g.pin.map(c => 'abcdefghij'[c]).join('')]]));
const A = camp.map(g => paint(g)), B = extra.map(g => paint(g)), txt = (o, name) => `const ${name} = \`\n${o.join('\n')}\n\`.trim().split('\\n');\n`;
fs.writeFileSync(__dirname + '/../src/levels.js', `// Généré par tools/generate.js puis tools/colorize.js. Une lettre par case = une couleur (a à j), un point = un trou.
// KINDS : style de chaque niveau (m mosaïque, r rubans, o océan, g gruyère, t tourniquet, d dessin). RANKS : difficulté, de 1 à 5.
${txt(A, 'LEVELS')}const KINDS = '${camp.map(g => g.type).join('')}';
const RANKS = '${camp.map(g => g.tier).join('')}';
// Réserve du mode aléatoire : ${bank.length / 5} grilles par difficulté, de la plus facile à la plus dure.
${txt(B, 'BANK')}const BANK_KINDS = '${extra.map(g => g.type).join('')}';
// Dessins : ce que c'est, et les couleurs de ses zones.
const PICS = ${JSON.stringify(pics).replace(/"(\d+|b\d+)":/g, '$1:').replace(/"/g, "'")};
if (typeof module !== 'undefined') module.exports = { LEVELS, KINDS, RANKS, BANK, BANK_KINDS, PICS };
`);
const med = a => a.sort((x, y) => x - y)[a.length >> 1], of = k => stat.map(x => x[k]), f = v => v.toFixed(1);
console.log(A.length, 'niveaux,', B.length, 'en réserve ; entre zones voisines (CIEDE2000) : min', f(Math.min(...of('a'))), 'médiane', f(med(of('a'))), '; daltonien min', f(Math.min(...of('b'))), 'médiane', f(med(of('b'))));
for (let c = 0; c < 30; c++) console.log(String(c + 1).padStart(2), camp.slice(c * 10, c * 10 + 10).map(g => `${g.type}${g.n}:${g.score}${g.art ? ' ' + g.art : ''}`).join('  '));
