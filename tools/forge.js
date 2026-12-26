// Forge : fabrique des grilles de six styles, à solution unique, puis les pousse vers la difficulté voulue.
// Une grille : { n, type, reg (-1 = trou), sol (colonne du chat par ligne), fixed (cases du dessin, intouchables), pin (couleurs imposées) }
const L = require('../src/logic.js'), ART = require('./dessins.js');
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const shuffle = (a, R) => { for (let i = a.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const nb = (c, n) => { const r = c / n | 0, k = c % n, o = []; if (r) o.push(c - n); if (r < n - 1) o.push(c + n); if (k) o.push(c - 1); if (k < n - 1) o.push(c + 1); return o; };
const pickOf = (a, R) => a[R() * a.length | 0];

// Place un chat par ligne, colonne, sans contact. ok(r, k) dit si la case est permise. half : placement identique à l'envers.
function cats(n, R, ok = () => true, half = false) {
  const cur = new Array(n).fill(-1); let left = 4000;
  const fits = (r, k) => ok(r, k) && !cur.includes(k) && (r < 1 || cur[r - 1] < 0 || Math.abs(k - cur[r - 1]) > 1) && (r > n - 2 || cur[r + 1] < 0 || Math.abs(k - cur[r + 1]) > 1);
  const rec = r => {
    if (!left--) return false; if (r === (half ? Math.ceil(n / 2) : n)) return true;
    for (const k of shuffle([...Array(n).keys()], R)) {
      if (!fits(r, k)) continue; cur[r] = k; const m = n - 1 - r;
      if (!half) { if (rec(r + 1)) return true; } else if (m === r) { if (k === m && rec(r + 1)) return true; } else if (n - 1 - k !== k && fits(m, n - 1 - k)) { cur[m] = n - 1 - k; if (rec(r + 1)) return true; cur[m] = -1; }
      cur[r] = -1;
    } return false;
  };
  return rec(0) ? cur : null;
}
function connected(reg, n, id, without = -1) {
  const cells = []; for (let c = 0; c < n * n; c++) if (reg[c] === id && c !== without) cells.push(c);
  if (!cells.length) return false; const seen = new Uint8Array(n * n), q = [cells[0]]; seen[cells[0]] = 1; let k = 1;
  while (q.length) for (const x of nb(q.pop(), n)) if (reg[x] === id && x !== without && !seen[x]) { seen[x] = 1; k++; q.push(x); }
  return k === cells.length;
}
// Remplit les cases libres (-2) à partir des zones déjà posées. w = appétit de chaque zone.
function fill(reg, n, R, w, tidy = 0) {
  for (;;) {
    const f = []; let tot = 0;
    for (let c = 0; c < n * n; c++) if (reg[c] === -2) for (const x of nb(c, n)) if (reg[x] >= 0 && w[reg[x]]) { const t = nb(c, n).filter(y => reg[y] === reg[x]).length, p = w[reg[x]] * (tidy ? t ** tidy : 1); f.push([c, reg[x], p]); tot += p; }
    if (!f.length) return !reg.includes(-2); let p = R() * tot, i = 0; while ((p -= f[i][2]) > 0 && i < f.length - 1) i++; reg[f[i][0]] = f[i][1];
  }
}
const appetite = (n, R, s) => Array.from({ length: n }, () => Math.exp((R() - .5) * s));
const seeds = (n, sol) => { const reg = new Array(n * n).fill(-2); sol.forEach((k, r) => reg[r * n + k] = r); return reg; };

const MAKE = {
  // Mosaïque : des taches de tailles variées.
  m(n, R) { const sol = cats(n, R), reg = seeds(n, sol); fill(reg, n, R, appetite(n, R, 3.2)); return { reg, sol }; },
  // Rubans : des zones minces qui serpentent, elles n'avancent que par leurs bouts.
  r(n, R) {
    const sol = cats(n, R), reg = seeds(n, sol), ends = sol.map((k, r) => [r * n + k, r * n + k]); let alive = true;
    while (alive) { alive = false; for (const z of shuffle([...Array(n).keys()], R)) { const e = R() < .5 ? 0 : 1; for (const s of [e, 1 - e]) { const o = nb(ends[z][s], n).filter(x => reg[x] === -2 && nb(x, n).filter(y => reg[y] === z).length === 1); if (o.length) { const x = pickOf(o, R); reg[x] = z; ends[z][s] = x; alive = true; break; } } } }
    fill(reg, n, R, appetite(n, R, 1)); return { reg, sol };
  },
  // Océan : une zone immense, les autres sont des îlots.
  o(n, R) {
    const sol = cats(n, R), reg = seeds(n, sol), sea = R() * n | 0, goal = sol.map((_, z) => z === sea ? 0 : 2 + (R() * R() * (n - 1.5) | 0));
    for (const z of shuffle([...Array(n).keys()], R)) for (let i = 1; i < goal[z]; i++) { const f = []; reg.forEach((v, c) => { if (v === -2 && nb(c, n).some(x => reg[x] === z)) f.push(c); }); if (!f.length) break; reg[pickOf(f, R)] = z; }
    fill(reg, n, R, sol.map((_, z) => z === sea ? 1 : 1e-6)); return { reg, sol };
  },
  // Gruyère : des trous dans la grille, souvent disposés en motif.
  g(n, R) {
    const holes = new Set(), add = (r, k) => { if (r >= 0 && k >= 0 && r < n && k < n) holes.add(r * n + k); }, m = n - 1, h = m / 2, style = R() * 5 | 0;
    if (style === 0) { const s = 1 + (R() * (n > 7 ? 3 : 2) | 0); for (let i = 0; i < s; i++) for (let j = 0; j < s - i; j++) { add(i, j); add(i, m - j); add(m - i, j); add(m - i, m - j); } }                     // coins coupés
    else if (style === 1) { const s = (n > 8 ? 2 : 1) - (n % 2 ? .5 : 0) + (n % 2 && n > 7 ? .5 : 0); for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (Math.max(Math.abs(r - h), Math.abs(k - h)) < s + .01) add(r, k); }  // trou au milieu
    else if (style === 2) { const q = 2 + (R() * 3 | 0); for (let i = 0; i < q; i++) { const r = R() * n / 2 | 0, k = R() * n / 2 | 0; add(r, k); add(k, m - r); add(m - r, m - k); add(m - k, r); } }                                 // rosace
    else if (style === 3) { const q = 3 + (R() * n * .8 | 0); for (let i = 0; i < q; i++) { const r = R() * n | 0, k = R() * n | 0; add(r, k); if (R() < .5) add(r, k + 1); if (R() < .3) add(r + 1, k); } }                         // bulles
    else { const q = 2 + (R() * 2 | 0); for (let i = 0; i < q; i++) { const r = R() * n | 0, k = R() * n / 2 | 0; add(r, k); add(r, m - k); add(r + 1, k); add(r + 1, m - k); } }                                                     // miroir
    if (holes.size < 2 || holes.size > n * n * .24) return null;
    const sol = cats(n, R, (r, k) => !holes.has(r * n + k)); if (!sol) return null; const reg = seeds(n, sol); for (const c of holes) reg[c] = -1;
    return fill(reg, n, R, appetite(n, R, 2.6)) ? { reg, sol } : null;
  },
  // Tourniquet : la grille se lit pareil à l'envers (demi-tour).
  t(n, R) {
    const sol = cats(n, R, undefined, true); if (!sol) return null; const reg = seeds(n, sol), N = n * n, w = appetite(n, R, 2.8), back = z => n - 1 - z;
    for (let left = N - n; left > 0;) {
      const f = []; let tot = 0; for (let c = 0; c < N; c++) if (reg[c] === -2) for (const x of nb(c, n)) if (reg[x] >= 0) { const p = w[Math.min(reg[x], back(reg[x]))]; f.push([c, reg[x], p]); tot += p; }
      let p = R() * tot, i = 0; while ((p -= f[i][2]) > 0 && i < f.length - 1) i++; const [c, z] = f[i]; reg[c] = z; left--; if (N - 1 - c !== c) { reg[N - 1 - c] = back(z); left--; }
    }
    return { reg, sol, turn: true };
  },
  // Dessin : une ou plusieurs zones forment une image, le reste s'organise autour.
  d(n, R, art) {
    const all = ART.filter(a => ART.fits(a, n) && (!art || a.name === art)); if (!all.length) return null; const a = pickOf(all, R), dr = R() * (n - a.h + 1) | 0, dk = R() * (n - a.w + 1) | 0, flip = R() < .5, reg = new Array(n * n).fill(-2), pin = [], ids = [...new Set(a.map.join('').replace(/\./g, ''))];
    a.map.forEach((row, r) => [...row].forEach((ch, k) => { if (ch !== '.') reg[(r + dr) * n + dk + (flip ? a.w - 1 - k : k)] = ids.indexOf(ch); })); ids.forEach((ch, i) => pin[i] = +ch); const fixed = reg.map(x => x > -2);
    for (let t = 0; t < 300; t++) {
      const sol = cats(n, R), used = new Set(); let ok = true; for (let r = 0; r < n; r++) { const z = reg[r * n + sol[r]]; if (z >= 0) { if (used.has(z)) { ok = false; break; } used.add(z); } }
      if (!ok || used.size !== ids.length) continue; const g = reg.slice(); let z = ids.length; sol.forEach((k, r) => { if (g[r * n + k] === -2) g[r * n + k] = z++; });
      if (!fill(g, n, R, appetite(n, R, 2.2).map((v, i) => i < ids.length ? 0 : v))) return null;   // le dessin garde sa forme exacte
      return z === n && ids.every((_, i) => connected(g, n, i)) ? { reg: g, sol, fixed, pin, art: a.name, only: ids.length } : null;
    } return null;
  }
};
// Déplacements permis : une case de bord passe à une zone voisine, sans couper sa zone ni prendre un chat.
function moves(g, cells) {
  const { n, reg, sol, fixed, turn, only = 0 } = g, isCat = new Set(sol.map((k, r) => r * n + k)), o = [];
  for (const c of cells) { if (reg[c] < 0 || isCat.has(c) || fixed?.[c]) continue; if (turn && c === n * n - 1 - c) continue; for (const x of nb(c, n)) if (reg[x] >= only && reg[x] !== reg[c] && !(turn && reg[x] === n - 1 - reg[c] && x === n * n - 1 - c)) o.push([c, reg[x]]); } return o;
}
function apply(g, [c, z]) {
  const { n, reg, turn } = g, from = reg[c], out = reg.slice(); out[c] = z; if (turn) out[n * n - 1 - c] = n - 1 - z;
  const touched = turn ? [from, z, n - 1 - from, n - 1 - z] : [from]; return touched.every(i => connected(out, n, i)) ? out : null;
}
function make(type, n, R, art) {
  const g = MAKE[type](n, R, art); if (!g) return null; g.n = n; g.type = type;
  // Répare jusqu'à l'unicité : on retire en priorité les cases qui servent au plus grand nombre de fausses solutions.
  const isCat = new Set(g.sol.map((k, r) => r * n + k));
  let last = -1; for (let it = 0; it < 160; it++) {
    const s = L.solve(n, g.reg, 60); if (s.count === 1) return type === 'r' ? slim(g, R) : g; if (!s.count) return null;
    const f = new Map(); for (const a of s.sols) a.forEach((k, r) => { const c = r * n + k; if (!isCat.has(c)) f.set(c, (f.get(c) || 0) + 1); });
    const mv = moves(g, [...f.keys()]).filter(m => m[0] !== last).map(m => ({ m, v: f.get(m[0]) * (.4 + R()) })).sort((x, y) => y.v - x.v); let ok = null;
    for (const { m } of mv.slice(0, 24)) { const r = apply(g, m); if (!r) continue; if (type === 'r' && plump(r, n) > plump(g.reg, n) && R() < .85) continue; ok = r; last = m[0]; break; } if (!ok) return null; g.reg = ok;
  } return null;
}
// Carrés pleins de 2×2 : un ruban n'en a presque pas.
const plump = (reg, n) => { let q = 0; for (let r = 0; r < n - 1; r++) for (let k = 0; k < n - 1; k++) { const c = r * n + k, z = reg[c]; if (z >= 0 && reg[c + 1] === z && reg[c + n] === z && reg[c + n + 1] === z) q++; } return q; };
function slim(g, R) {
  const all = [...Array(g.n ** 2).keys()]; let q = plump(g.reg, g.n);
  for (let i = 0; i < 1500 && q >= g.n * .7; i++) { const reg = apply(g, pickOf(moves(g, all), R)); if (!reg) continue; const p = plump(reg, g.n); if (p <= q && L.solve(g.n, reg, 2).count === 1) { g.reg = reg; q = p; } } return g;
}
const sizes = g => { const s = new Array(g.n).fill(0); for (const x of g.reg) if (x >= 0) s[x]++; return s; };
// Ce qui fait le style doit rester vrai après retouches.
function looks(g) {
  const s = sizes(g), N = s.reduce((a, b) => a + b), big = Math.max(...s), one = s.filter(x => x === 1).length; if (one > 1) return false;
  if (g.type === 'o') return big > N * .4 && big < N * .68; if (g.type === 'd') return big < N * .6;
  if (g.type === 'r') return big < N * .32 && plump(g.reg, g.n) < g.n * .75;   // des rubans, pas des taches
  return big < N * .38;
}
/* Pousse une grille vers le score visé par petites retouches (recuit). want(d) : écart à l'objectif, à réduire. */
function push(g, R, want, steps, cap = 9) {
  let d = L.grade(g.n, g.reg, cap); if (!d || !looks(g)) return null; let e = want(d), best = { ...g, d, e };
  const all = [...Array(g.n * g.n).keys()]; let cur = best;
  for (let i = 0; i < steps && best.e > 0; i++) {
    const T = 12 * (1 - i / steps) + .5, mv = moves(cur, all), reg = mv.length && apply(cur, pickOf(mv, R)); if (!reg) continue; const t = { ...cur, reg };
    if (!looks(t) || L.solve(t.n, reg, 2).count !== 1) continue; t.d = L.grade(t.n, reg, cap); if (!t.d) continue; t.e = want(t.d);
    if (t.e <= cur.e || R() < Math.exp((cur.e - t.e) / T)) { cur = t; if (t.e < best.e) best = t; }
  } return best;
}
// Forme canonique (8 symétries + renumérotation des zones) pour écarter les doublons.
function canon(n, reg) {
  let best = null; for (let s = 0; s < 8; s++) { const m = {}; let k = 0, out = ''; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { let a = r, b = c; if (s & 1) a = n - 1 - a; if (s & 2) b = n - 1 - b; if (s & 4) [a, b] = [b, a]; const v = reg[a * n + b]; if (v < 0) out += '.'; else { if (!(v in m)) m[v] = k++; out += m[v]; } } if (!best || out < best) best = out; } return best;
}
module.exports = { rng, shuffle, make, push, canon, looks, sizes, nb, connected };
