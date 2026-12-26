// Règles et déductions, partagées par le générateur, les tests et le jeu.
// Une grille n×n est un tableau de n*n numéros de couleur (0..n-1), ou -1 pour un trou : pas de case, donc pas de chat.
const Logic = (() => {
  // Maisons : lignes, colonnes, couleurs. conflicts[c] = cases interdites si c porte un chat.
  function build(n, reg) {
    const N = n * n, rows = [], cols = [], cols_ = [], conflicts = [];
    for (let i = 0; i < n; i++) { rows.push([]); cols.push([]); cols_.push([]); }
    for (let c = 0; c < N; c++) if (reg[c] >= 0) { rows[(c / n) | 0].push(c); cols[c % n].push(c); cols_[reg[c]].push(c); }
    for (let c = 0; c < N; c++) {
      const r = (c / n) | 0, k = c % n, s = new Set(); if (reg[c] < 0) { conflicts.push(s); continue; }
      for (const x of rows[r]) s.add(x);
      for (const x of cols[k]) s.add(x);
      for (const x of cols_[reg[c]]) s.add(x);
      for (let dr = -1; dr <= 1; dr++) for (let dk = -1; dk <= 1; dk++) {
        const a = r + dr, b = k + dk;
        if (a >= 0 && b >= 0 && a < n && b < n && reg[a * n + b] >= 0) s.add(a * n + b);
      }
      s.delete(c); conflicts.push(s);
    }
    const units = [
      ...cols_.map((cells, i) => ({ type: 'color', i, cells })),
      ...rows.map((cells, i) => ({ type: 'row', i, cells })),
      ...cols.map((cells, i) => ({ type: 'col', i, cells }))
    ];
    return { n, N, reg, rows, cols, colors: cols_, units, conflicts, near: conflicts.map(s => [...s]), of: reg.map((x, c) => [x, n + (c / n | 0), 2 * n + c % n]) };   // of : rang des trois maisons d'une case dans units
  }

  // Nombre de solutions (arrêt à limit). Renvoie {count, sols}.
  function solve(n, reg, limit = 2) {
    const sols = [], cur = new Array(n);
    (function rec(r, usedC, usedR, prev) {
      if (sols.length >= limit) return;
      if (r === n) { sols.push(cur.slice()); return; }
      for (let k = 0; k < n; k++) {
        if (usedC >> k & 1 || Math.abs(k - prev) < 2) continue;
        const g = reg[r * n + k];
        if (g < 0 || usedR >> g & 1) continue;
        cur[r] = k;
        rec(r + 1, usedC | 1 << k, usedR | 1 << g, k);
      }
    })(0, 0, 0, -9);
    return { count: sols.length, sols };
  }

  const same = (a, f) => a.every(x => f(x) === f(a[0]));
  const bits = m => { const o = []; for (let i = 0; m; i++, m >>= 1) if (m & 1) o.push(i); return o; };
  // Toutes les façons de réunir k masques de la liste dont l'union tient en k bits.
  function* tight(list, k, from = 0, or = 0, ids = 0, left = k) {
    if (!left) { if (size(or) === k) yield [ids, or]; return; }
    for (let i = from; i <= list.length - left; i++) { const o = or | list[i][1]; if (size(o) <= k) yield* tight(list, k, i + 1, o, ids | 1 << list[i][0], left - 1); }
  }
  const size = m => { let k = 0; for (; m; m &= m - 1) k++; return k; };

  /* Et si un chat était en c ? On suit seulement les cases forcées une à une. Si une maison se retrouve sans place,
     c est à barrer. Renvoie {path: [{cell, unit}…], end: maison sans place} ou null. */
  function suppose(g, open, left, live, c, max) {
    const { near, of, units } = g, op = open.slice(), cnt = left.slice(), on = live.slice(), path = [];
    const put = x => { op[x] = false; for (const u of of[x]) on[u] = false; for (const y of near[x]) if (op[y]) { op[y] = false; for (const u of of[y]) cnt[u]--; } };
    put(c);
    for (;;) {
      const dead = on.findIndex((v, u) => v && !cnt[u]); if (dead >= 0) return { path, end: units[dead] };
      if (path.length >= max) return null;
      const u = on.findIndex((v, i) => v && cnt[i] === 1); if (u < 0) return null;
      const cell = units[u].cells.find(x => op[x]); path.push({ cell, unit: units[u] }); put(cell);
    }
  }
  // Ne garde que les étapes utiles à la contradiction.
  function trim(g, open, c, s) {
    const holds = p => { const op = open.slice(), hit = x => { op[x] = false; for (const y of g.near[x]) op[y] = false; }, left = u => u.cells.filter(x => op[x]); hit(c); for (const { cell, unit } of p) { const l = left(unit); if (l.length !== 1 || l[0] !== cell) return false; hit(cell); } return !left(s.end).length; };
    let p = s.path; for (let i = p.length - 1; i >= 0; i--) { const q = p.filter((_, j) => j !== i); if (holds(q)) p = q; }
    return { path: p, end: s.end };
  }
  const DEEP = 7;                      // au-delà de 7 chats supposés à la suite, ce n'est plus du raisonnement

  /* Prochaine déduction, de la plus simple à la plus dure. open[c] = la case peut encore porter un chat ; cats = cases trouvées.
     Niveaux : 1 case seule, 2 et 3 case qui bloque toute une maison, 4 5 7 deux, trois ou quatre maisons enfermées ensemble,
     6 8 9 supposition qui mène à une impasse après un, deux, ou trois chats forcés et plus.
     Renvoie {level, kind, …, remove:[…]} ou {kind:'single', cell} ou null. */
  function step(g, open, cats) {
    const { n, units, reg, near, of } = g;
    // Un chat trouvé élimine sa ligne, sa colonne, sa couleur et ses voisines.
    for (const c of cats) { const remove = near[c].filter(x => open[x]); if (remove.length) return { level: 1, kind: 'cat', cat: c, remove }; }
    const live = new Array(3 * n).fill(true), left = new Array(3 * n).fill(0); for (const c of cats) for (const u of of[c]) live[u] = false;
    for (let c = 0; c < g.N; c++) if (open[c]) for (const u of of[c]) left[u]++;
    const cand = u => units[u].cells.filter(c => open[c]), unit = u => ({ ...units[u], cand: cand(u) });
    for (let u = 0; u < 3 * n; u++) if (live[u] && !left[u]) return { level: 99, kind: 'broken', unit: unit(u) };
    // Une seule case possible.
    for (let u = 0; u < 3 * n; u++) if (live[u] && left[u] === 1) { const x = unit(u); return { level: 1, kind: 'single', unit: x, cell: x.cand[0] }; }
    // Case en conflit avec toutes les cases possibles d'une couleur, ligne ou colonne.
    let best = null; const hit = new Uint8Array(g.N);
    for (let u = 0; u < 3 * n; u++) {
      if (!live[u] || left[u] > 2 * n) continue; const cs = cand(u); hit.fill(0); for (const c of cs) for (const x of near[c]) hit[x]++;
      const remove = []; for (let x = 0; x < g.N; x++) if (open[x] && hit[x] === cs.length) remove.push(x);
      if (!remove.length) continue;
      const line = same(cs, c => (c / n) | 0) || same(cs, c => c % n) || (u >= n && same(cs, c => reg[c])), level = line || cs.length <= 3 ? 2 : 3;
      if (!best || level < best.level || (level === best.level && remove.length > best.remove.length)) best = { level, kind: 'sees', unit: unit(u), cand: cs, remove };
    }
    if (best) return best;
    // k couleurs enfermées dans k lignes, ou l'inverse. Masques : couleurs → lignes, lignes → couleurs.
    const C = [], R = [], K = [], cr = new Array(n).fill(0), cc = cr.slice(), rc = cr.slice(), kc = cr.slice();
    for (let c = 0; c < g.N; c++) if (open[c]) { const r = c / n | 0, k = c % n, x = reg[c]; cr[x] |= 1 << r; cc[x] |= 1 << k; rc[r] |= 1 << x; kc[k] |= 1 << x; }
    for (let i = 0; i < n; i++) { if (live[i]) C.push(i); if (live[n + i]) R.push(i); if (live[2 * n + i]) K.push(i); }
    const cells = f => { const o = []; for (let c = 0; c < g.N; c++) if (open[c] && f(c)) o.push(c); return o; };
    const sets = k => {
      if (k > C.length - 1) return null;
      for (const [type, at, toLine, toColor, lines] of [['row', c => c / n | 0, cr, rc, R], ['col', c => c % n, cc, kc, K]]) {
        for (const [ids, or] of tight(C.map(i => [i, toLine[i]]), k)) { const remove = cells(c => or >> at(c) & 1 && !(ids >> reg[c] & 1)); if (remove.length) return { level: k + (k > 3 ? 3 : 2), kind: 'colorsInLines', type, k, colors: bits(ids), lines: bits(or), cand: cells(c => ids >> reg[c] & 1), remove }; }
        for (const [ids, or] of tight(lines.map(i => [i, toColor[i]]), k)) { const remove = cells(c => or >> reg[c] & 1 && !(ids >> at(c) & 1)); if (remove.length) return { level: k + (k > 3 ? 3 : 2), kind: 'linesInColors', type, k, colors: bits(or), lines: bits(ids), cand: cells(c => ids >> at(c) & 1), remove }; }
      }
      return null;
    };
    // Suppositions : la plus courte d'abord, puis celle qui part de la maison la plus étroite.
    let tests = null;
    const chain = max => {
      tests ||= cells(() => true).map(c => { const s = suppose(g, open, left, live, c, DEEP); return s && { c, ...trim(g, open, c, s) }; }).filter(Boolean);
      let b = null; const w = t => Math.min(...of[t.c].filter(u => live[u]).map(u => left[u])), ok = tests.filter(t => t.path.length <= max);
      for (const t of ok) if (!b || t.path.length < b.path.length || (t.path.length === b.path.length && w(t) < w(b))) b = t;
      return b && { level: b.path.length < 2 ? 6 : b.path.length < 3 ? 8 : 9, kind: 'chain', cell: b.c, path: b.path, end: b.end, remove: [b.c], ways: ok.filter(t => t.path.length === b.path.length).length, open: cells(() => true).length };
    };
    return sets(2) || sets(3) || chain(1) || sets(4) || chain(2) || chain(DEEP);
  }

  /* Résout par pure déduction, comme le ferait un joueur. null si la grille résiste.
     score : effort total ; une supposition coûte plus cher quand peu de cases y mènent. */
  const COST = [0, 1, 3, 6, 9, 16, 18, 26, 40, 60];
  function grade(n, reg, cap = 9) {
    const g = build(n, reg), open = reg.map(x => x >= 0), cats = [];
    let max = 0, score = 0, steps = 0, deep = 0; const kinds = {};
    while (cats.length < n) {
      const s = step(g, open, cats);
      if (!s || s.kind === 'broken' || s.level > cap) return null;
      steps++; max = Math.max(max, s.level); const k = s.path?.length || 0; deep = Math.max(deep, k);
      score += k ? (COST[s.level] + Math.max(0, k - 3) * 15) * Math.min(2, Math.max(.6, s.open / s.ways / 10)) : COST[s.level];
      kinds[s.level] = (kinds[s.level] || 0) + 1;
      if (s.kind === 'single') { cats.push(s.cell); open[s.cell] = false; } else for (const c of s.remove) open[c] = false;
    }
    return { max, score: Math.round(score), steps, deep, kinds, cats };
  }
  return { build, solve, step, grade };
})();
if (typeof module !== 'undefined') module.exports = Logic;
