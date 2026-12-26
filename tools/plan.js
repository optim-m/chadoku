// Le parcours : 30 chapitres de 10 niveaux. Styles et tailles alternent, l'effort monte par vagues, chaque chapitre finit par un défi.
// Styles : m mosaïque, r rubans, o océan, g gruyère (trous), t tourniquet (demi-tour), d dessin.
// Après chaque défi, une grille facile : c'est la courbe en dents de scie que décrivent King et Wooga.
// Difficultés : 1 facile, 2 moyen, 3 difficile, 4 expert, 5 extrême. Bornes de l'effort mesuré par Logic.grade, technique maximale.
const { rng, shuffle } = require('./forge.js');
const TIER = { 1: { lo: 9, hi: 24, cap: 2 }, 2: { lo: 27, hi: 50, cap: 4 }, 3: { lo: 60, hi: 125, cap: 6 }, 4: { lo: 165, hi: 360, cap: 8 }, 5: { lo: 480, hi: 1100, cap: 9 } };
const R = rng(2026), slots = [], add = (type, n, tier) => slots.push({ no: slots.length + 1, type, n, tier });
[['m', 5, 1], ['m', 5, 1], ['o', 5, 1], ['m', 6, 1], ['o', 6, 1], ['d', 7, 1], ['m', 6, 1], ['o', 6, 1], ['m', 7, 2], ['g', 6, 2]].forEach(x => add(...x));
[['m', 6, 1], ['g', 7, 1], ['r', 6, 1], ['o', 7, 2], ['d', 8, 1], ['m', 6, 2], ['r', 7, 2], ['g', 6, 1], ['o', 8, 2], ['t', 8, 3]].forEach(x => add(...x));
const WAVES = [[5, [1, 2, 1, 2, 1, 2, 3, 1, 2]], [12, [1, 2, 3, 2, 1, 3, 2, 1, 3]], [21, [1, 3, 2, 3, 2, 3, 4, 1, 3]], [30, [1, 4, 2, 4, 2, 3, 4, 1, 3]]];
const SIZE = { 1: [[6, 7], [7, 8]], 2: [[7, 8], [8, 9]], 3: [[8, 9], [8, 9, 10]], 4: [[8, 9], [9, 10]], 5: [[9, 10], [9, 10]] };
const boss = ch => ch === 3 ? 3 : ch === 4 ? 4 : ch === 30 || ch % 2 ? 5 : 4, HARD = ['g', 'm', 'r', 'o'], KEEN = ['o', 't', 'g', 'r', 'm']; let nh = 0, nk = 0;   // pas de tourniquet extrême : trouver un chat y donne aussi son symétrique
for (let ch = 3; ch <= 30; ch++) {
  const wave = WAVES.find(w => ch <= w[0])[1], fin = boss(ch) === 5 ? HARD[nh++ % 4] : KEEN[nk++ % 5]; let order;
  const bag = ['m', 'm', 'r', 'r', 'o', 'o', 'g', 'g', 't', 't']; bag.splice(bag.indexOf(fin), 1); bag.splice(bag.indexOf(['m', 'r', 'o', 'g', 't'][ch % 5]), 1);
  do { order = shuffle(bag.slice(), R); order.splice(4, 0, 'd'); order.push(fin); } while (order.some((t, i) => t === (i ? order[i - 1] : slots[slots.length - 1].type)));
  order.forEach((type, i) => {
    const tier = i === 9 ? boss(ch) : wave[i], late = ch > 11 ? 1 : 0, before = slots[slots.length - 1].n;
    let c = type === 'd' ? (ch < 9 ? [7, 8] : ch < 18 ? [8, 9] : [9, 10]) : SIZE[tier][late]; const other = c.filter(n => n !== before); if (other.length) c = other; add(type, c[R() * c.length | 0], tier);
  });
}
// Le mode aléatoire pioche dans cette réserve, puis tourne et retourne les grilles.
const EACH = 80, BANK = { 1: ['mogtrd', [5, 6, 7]], 2: ['mogtrd', [7, 8]], 3: ['mogtrd', [8, 9]], 4: ['mogtr', [8, 9, 10]], 5: ['mogr', [9, 10]] }, bank = [];
for (const t in BANK) for (let i = 0; i < EACH; i++) { const [ty, ns] = BANK[t], type = ty[i % ty.length]; let n = ns[(i / ty.length | 0) % ns.length]; if (type === 'd') n = t === '1' ? 7 + i % 2 : t === '2' ? 8 + i % 3 : 9 + i % 2; if (type === 'r' && n === 5) n = 6; bank.push({ type, n, tier: +t }); }
module.exports = { TIER, slots, bank };
if (require.main === module) for (let c = 0; c < 30; c++) console.log(String(c + 1).padStart(2), slots.slice(c * 10, c * 10 + 10).map(s => s.type + s.n + '·' + s.tier).join('  '));
