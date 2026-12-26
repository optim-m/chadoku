// Remplit la réserve de grilles demandée par plan.js, sur tous les cœurs. node tools/generate.js [minutes] → tools/pool.json
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), fs = require('fs'), path = require('path');
const F = require('./forge.js'), L = require('../src/logic.js'), { TIER, slots, bank } = require('./plan.js');
const key = s => s.type + s.n + '-' + s.tier;
if (!isMainThread) {
  const { seed, need, ms } = workerData, R = F.rng(seed), t0 = Date.now(), jobs = Object.entries(need).map(([k, v]) => ({ k, type: k[0], n: parseInt(k.slice(1)), tier: +k.slice(-1), left: v, spent: 0, arts: {} }));
  while (Date.now() - t0 < ms) {
    const open = jobs.filter(j => j.left > 0); if (!open.length) break; const j = open.reduce((a, b) => a.spent <= b.spent ? a : b), t = Date.now(), T = TIER[j.tier];
    const g = F.make(j.type, j.n, R); if (g && F.looks(g) && !(g.art && (j.arts[g.art] || 0) > 1)) {
      const goal = T.lo + R() * (T.hi - T.lo), slack = goal * .07 + 2;
      const want = d => Math.max(0, Math.abs(d.score - goal) - slack) + (j.tier === 5 ? Math.max(0, 3 - (d.kinds[9] || 0)) * 60 + Math.max(0, d.deep - 4) * 200 : j.tier === 4 ? Math.max(0, 3 - (d.kinds[6] || 0) - (d.kinds[8] || 0)) * 30 : 0);
      const b = F.push(g, R, want, j.tier < 3 ? 250 : 2500, T.cap);
      if (b && b.e === 0 && b.d.score >= T.lo && b.d.score <= T.hi) { j.left--; if (b.art) j.arts[b.art] = (j.arts[b.art] || 0) + 1; parentPort.postMessage({ type: b.type, n: b.n, tier: j.tier, reg: b.reg, sol: b.sol, art: b.art, pin: b.pin, score: b.d.score, max: b.d.max, deep: b.d.deep, steps: b.d.steps, kinds: b.d.kinds, key: F.canon(b.n, b.reg) }); }
    }
    j.spent += Date.now() - t + .2;
  }
  parentPort.postMessage({ end: true, left: jobs.filter(j => j.left > 0).map(j => j.k + ':' + j.left) });
} else (async () => {
  const W = 4, file = path.join(__dirname, 'pool.json'), pool = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : [], seen = new Set(pool.map(g => g.key)), need = {}; for (const s of [...slots, ...bank]) need[key(s)] = (need[key(s)] || 0) + 1;
  for (const k in need) need[k] = Math.max(0, Math.ceil(need[k] * 1.5) + 2 - pool.filter(g => key(g) === k).length); const share = Object.fromEntries(Object.entries(need).filter(x => x[1]).map(([k, v]) => [k, Math.ceil(v / W)]));
  console.log('à trouver', Object.values(need).reduce((a, b) => a + b, 0)); const min = +process.argv[2] || 8, seed = pool.length * 7 + 11; let n = 0; const save = () => fs.writeFileSync(file, JSON.stringify(pool));
  await Promise.all([...Array(W).keys()].map(i => new Promise((ok, ko) => { const w = new Worker(__filename, { workerData: { seed: seed * 100 + i, need: share, ms: min * 60000 } }); w.on('error', ko); w.on('message', m => { if (m.end) { console.log('cœur', i, 'reste', m.left.join(' ') || 'rien'); return ok(); } if (!seen.has(m.key)) { seen.add(m.key); pool.push(m); if (++n % 40 === 0) save(); } }); })));
  save(); console.log(pool.length, 'grilles en réserve');
})();
