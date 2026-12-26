// Choisit les grilles dans la réserve (pool.json) en suivant plan.js, attribue les 10 couleurs, puis écrit src/levels.js.
// node tools/colorize.js repeindre : garde les grilles de src/levels.js, à leur place, et ne refait que leurs couleurs.
// Règle : dans une même grille, deux couleurs ne se ressemblent jamais, voisines ou non. On prend donc les couleurs
// les plus éloignées, on éloigne encore les zones voisines, et on en tient compte pour un daltonien (deutan, protan).
const fs = require('fs'), L = require('../src/logic.js'), { TIER, slots, bank } = require('./plan.js'), ART = require('./dessins.js'), { SIM, see, de2000 } = require('./couleurs.js');
const PAL = ['#EA3D3E', '#F4910C', '#F8F12D', '#16D578', '#42EFFF', '#2D9FFF', '#9461F0', '#FFF4EB', '#FBA0CD', '#7D8079'];   // mêmes valeurs que --c0 à --c9 dans index.html
const D = {}; for (const k in SIM) { const c = PAL.map(h => see(h, k)); D[k] = c.map(a => c.map(b => de2000(a, b))); }
const cvd = PAL.map((_, i) => PAL.map((_, j) => Math.min(D.deutan[i][j], D.protan[i][j])));
let s = 20261223; const R = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const SAME = process.argv[2] === 'repeindre', pool = SAME ? [] : JSON.parse(fs.readFileSync(__dirname + '/pool.json')), used = new Set(), stat = [], key = s => s.type + s.n + '-' + s.tier, by = {};
function paint({ n, reg, pin = [] }, test) {
  const adj = new Set(); for (let c = 0; c < n * n; c++) for (const x of [c % n < n - 1 ? c + 1 : -1, c + n]) if (x >= 0 && x < n * n && reg[x] >= 0 && reg[c] >= 0 && reg[x] !== reg[c]) adj.add([reg[c], reg[x]].sort((a, b) => a - b).join());
  const E = [...adj].map(e => e.split(',').map(Number)), rest = [...PAL.keys()].filter(i => !pin.includes(i)); let best = null;
  const rate = p => {
    let a = 99, b = 99; for (const [x, y] of E) { a = Math.min(a, D.normal[p[x]][p[y]]); b = Math.min(b, cvd[p[x]][p[y]]); }
    let g = 99, h = 99; const z = new Set(reg).size - reg.includes(-1); for (let i = 0; i < z; i++) for (let j = i + 1; j < z; j++) { g = Math.min(g, D.normal[p[i]][p[j]]); h = Math.min(h, cvd[p[i]][p[j]]); }
    const dull = z < 8 ? p.slice(0, z).filter(x => x === 7 || x === 9).length : 0;                  // le blanc et le gris seulement quand il faut beaucoup de couleurs
    return { v: g * 2 + Math.min(a, 40) * .8 + Math.min(b, 20) * .6 + Math.min(h, 14) * .3 - dull * 6, a, b, g };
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
let camp, extra;
if (SAME) {                            // un dessin retrouve ses couleurs par son nom : dans PICS, elles suivent l'ordre d'apparition dans dessins.js
  const O = require('../src/levels.js'), pins = Object.fromEntries(ART.map(a => [ART.label(a.name), a])), read = (str, kind, tier, key) => {
    const old = [...str].map(ch => ch === '.' ? -1 : ch.charCodeAt() - 97), pic = O.PICS[key], ids = pic ? [...pic[1]].map(ch => ch.charCodeAt() - 97) : [], pin = pic ? [...new Set(pins[pic[0]].map.join('').replace(/\./g, ''))].map(Number) : [];
    if (pic && pin.length !== ids.length) throw 'dessin inconnu : ' + pic; for (const x of old) if (x >= 0 && !ids.includes(x)) ids.push(x);
    return { n: Math.sqrt(str.length), reg: old.map(x => x < 0 ? -1 : ids.indexOf(x)), pin, type: kind, tier: +tier, score: 0, art: pic && pins[pic[0]].name };
  };
  camp = O.LEVELS.map((g, i) => read(g, O.KINDS[i], O.RANKS[i], i + 1)); extra = O.BANK.map((g, i) => read(g, O.BANK_KINDS[i], 1 + i * 5 / O.BANK.length, 'b' + i));
} else {
  const last = slots[slots.length - 1]; camp = slots.map(s => s === last ? null : choose(s, (s.no - 1) / slots.length)); camp[camp.length - 1] = choose(last, 1); arts = []; extra = bank.map(s => choose(s, R()));
}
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
console.log(A.length, 'niveaux,', B.length, 'en réserve ; entre zones voisines (CIEDE2000) : min', f(Math.min(...of('a'))), 'médiane', f(med(of('a'))), '; daltonien min', f(Math.min(...of('b'))), 'médiane', f(med(of('b'))), '; dans toute la grille : min', f(Math.min(...of('g'))), 'médiane', f(med(of('g'))));
if (!SAME) for (let c = 0; c < 30; c++) console.log(String(c + 1).padStart(2), camp.slice(c * 10, c * 10 + 10).map(g => `${g.type}${g.n}:${g.score}${g.art ? ' ' + g.art : ''}`).join('  '));
