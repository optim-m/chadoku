// Chadoku : état de la partie, gestes, indices, sons et sauvegarde.
{
const $ = id => document.getElementById(id);
// Mise à jour tombée pendant l'ouverture : ancienne page, nouveaux scripts. On recharge, une seule fois.
if (typeof Fx === 'undefined') try { if (!sessionStorage.mix) { sessionStorage.mix = 1; location.reload(); } } catch { }
document.body.insertAdjacentHTML('afterbegin', Art.sprite);
const use = Art.use; Art.load();
const VERSION = '1.5', DAY = '26 décembre 2026';   // à augmenter à chaque livraison, comme dans package.json ; affichée sur l'accueil et dans les réglages
const EMPTY = 0, CROSS = 1, CAT = 2, BAD = 3, HOLE = 4, GHOST = 5;
const LIVES = 3;
const COLOR = ['framboise', 'orange', 'jaune', 'verte', 'cyan', 'bleue', 'violette', 'canard', 'rose', 'marron'];   // dix noms différents : jamais deux nuances d'une même couleur
const AIDES = [['cat', 'tReveal', 'catwink', 'Révéler'], ['bulb', 'tHint', 'bulb', 'Indice'], ['mouse', 'tMouse', 'mouse', 'Souris'], ['undo', 'tUndo', 'undo', 'Annuler']];
const EMPTY_STOCK = { cat: 'Plus de chat à révéler. Un niveau sans erreur en rapporte un.', bulb: 'Plus d\'indice. Chaque nouveau niveau réussi en rapporte un.', mouse: 'Plus de souris. Tous les 5 niveaux réussis, tu en gagnes une.', undo: 'Plus d\'annulation. Chaque nouveau niveau réussi en rapporte une.' };
const POSTER = 'fffgggfdffggfdfggiddfbiiddjiiidjjjii';   // grille 6×6 montrée, résolue, sur l'accueil
const RANK = ['', 'Facile', 'Moyen', 'Difficile', 'Expert', 'Extrême'];
const KIND = { m: ['Mosaïque', ''], r: ['Rubans', 'des zones longues et fines.'], o: ['Océan', 'une zone immense et des îlots.'], g: ['Gruyère', 'pas de case, pas de chat.'], t: ['Tourniquet', 'à l\'envers, c\'est la même grille.'], d: ['Dessin', 'une image se cache, tu la verras à la fin.'] };
const TEST = !!$('optTest');           // le réglage de test n'existe pas dans la version pour les proches

/* ---------- Sauvegarde ---------- */
const KEY = 'chadoku.v1';
/* Aides : un stock commun à tous les niveaux. Il se déduit des niveaux résolus et de ce qui a été dépensé,
   donc rejouer un niveau ne le gonfle pas et deux appareils peuvent se fusionner sans conflit. */
const AIDS = ['cat', 'bulb', 'mouse', 'undo'];
const earned = () => { const d = Object.values(S.done), n = d.length; const w = S.rnd.w, r = w.reduce((a, b) => a + b, 0); return { cat: 5 + d.filter(x => x.f === LIVES).length + w[5], bulb: 5 + n + r, mouse: 1 + (n / 5 | 0), undo: 2 + n }; };
const free = () => TEST && S.set.test !== false;                 // aides illimitées, sans toucher au vrai stock
const stock = k => free() ? Infinity : Math.max(0, earned()[k] - (S.used[k] || 0));
const spend = k => { if (!free()) S.used[k] = (S.used[k] || 0) + 1; };
// game : partie du parcours ; rg : partie au hasard. rnd : victoires par difficulté, série en cours, record, grilles déjà vues.
let S = { cur: 1, done: {}, used: {}, set: { sound: true, auto: false, pat: false }, game: null, rg: null, tips: {}, rnd: { w: [0, 0, 0, 0, 0, 0], s: 0, best: 0, pick: 0, seen: [] } };
const merge = d => {
  if (!d || typeof d !== 'object') return;
  for (const [k, v] of Object.entries(d.done || {})) { const o = S.done[k]; if (v && (!o || v.f > o.f || (v.f === o.f && v.s > o.s))) S.done[k] = { f: v.f | 0, s: v.s | 0 }; }
  for (const k of AIDS) if (Number.isFinite(d.used?.[k])) S.used[k] = Math.max(S.used[k] ?? -Infinity, d.used[k]);
  if (d.cur > 0) S.cur = d.cur | 0;
  if (Array.isArray(d.rnd?.w)) { S.rnd.w = S.rnd.w.map((v, i) => Math.max(v, d.rnd.w[i] | 0)); S.rnd.best = Math.max(S.rnd.best, d.rnd.best | 0); for (const k of ['s', 'pick']) if (k in d.rnd) S.rnd[k] = d.rnd[k] | 0; if (Array.isArray(d.rnd.seen)) S.rnd.seen = d.rnd.seen; }
  Object.assign(S.set, d.set); if (d.game) S.game = d.game; if (d.rg) S.rg = d.rg; if (d.tip?.v === GRIDS) S.tips[d.tip.no] = { ...d.tip.paid, v: GRIDS }; if (d.tips && typeof d.tips === 'object') S.tips = d.tips;
};
const lasting = r => r && { w: r.w, best: r.best };              // ce qui se fusionne ; la série en cours reste celle de l'appareil
const save = () => {                  // on reprend d'abord ce qu'un autre onglet a pu résoudre entre-temps
  try { const o = JSON.parse(localStorage.getItem(KEY)); merge({ done: o?.done, used: o?.used, rnd: lasting(o?.rnd) }); } catch { }
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { }
};
const next = () => { let n = S.cur; while (S.done[n]) n++; return n; };
const begun = g => !!g?.st?.some(v => v && v !== HOLE), running = () => begun(S.game);
const going = g => begun(g) || !!g?.paid || g?.ms > 15000;        // au hasard : un indice ou un brouillon comptent aussi, la grille n'a pas de numéro pour y revenir
let cloud = null, cloudTimer = 0, cloudQueue = Promise.resolve();
async function connectCloud() {      // progression privée du joueur, si la page est ouverte dans Claude
  try {
    const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]);
    const id = await user?.id?.(); if (!db || !id) return;
    cloud = db.doc('data/users/' + id + '/progress'); await pull();
  } catch { }
}
async function pull() {              // au démarrage et à chaque retour sur la page
  try {
    const snap = await cloud.get(), d = snap.exists ? snap.data() : {}, fresh = !Object.keys(S.done).length;
    merge({ done: d.done, used: d.used, rnd: lasting(d.rnd), cur: fresh ? d.cur : 0 }); save(); if (!$('home').hidden) home(); else hud(); if ($('dLevels').open) { const y = $('nums').scrollTop; levels(tab); $('nums').scrollTop = y; }
    const sum = x => JSON.stringify([x.done || {}, x.rnd?.w, x.rnd?.best, AIDS.map(k => x.used?.[k] || 0)]); if (sum(d) !== sum(S)) pushCloud();
  } catch { }
}
function pushCloud() {               // relire avant d'écrire : un autre appareil a pu avancer
  clearTimeout(cloudTimer); if (!cloud) return;
  cloudTimer = setTimeout(() => { cloudQueue = cloudQueue.then(async () => {
    const snap = await cloud.get(); if (!snap.exists && snap.metadata?.fromCache) return;
    if (snap.exists) { merge({ done: snap.data().done, used: snap.data().used, rnd: lasting(snap.data().rnd) }); save(); }
    const body = { done: S.done, used: S.used, cur: S.cur, rnd: lasting(S.rnd) }; await (snap.exists ? cloud.update(body) : cloud.set(body));
  }).catch(() => { }); }, 400);
}

/* ---------- Niveaux ---------- */
const BASE = LEVELS.length, GRIDS = 3, LOOP = 100;   // GRIDS change quand les grilles changent
/* Numéros : 1 à 300 le parcours ; au-delà, on reprend à partir du 101e en tournant les grilles, au même rythme.
   RND + 8 × rang + symétrie : une grille de la réserve du mode aléatoire. Un dessin ne se retourne que de gauche à droite. */
const RND = 1e6, EACH = BANK.length / 5, isRnd = no => no >= RND, slot = no => isRnd(no) ? 'rg' : 'game';
function about(no) {
  if (isRnd(no)) { const k = no - RND, i = k >> 3, kind = BANK_KINDS[i]; return { str: BANK[i], kind, rank: 1 + (i / EACH | 0), pic: PICS['b' + i], sym: kind === 'd' ? k & 2 : k & 7 }; }
  const k = no - BASE - 1, i = k < 0 ? no - 1 : LOOP + k % (BASE - LOOP), kind = KINDS[i]; return { str: LEVELS[i], kind, rank: +RANKS[i], pic: PICS[i + 1], sym: k < 0 ? 0 : kind === 'd' ? 2 : 1 + (k / (BASE - LOOP) | 0) % 7 };
}
const size = no => Math.sqrt(about(no).str.length);
const level = no => { const a = about(no); return { no, kind: a.kind, rank: a.rank, pic: a.pic, ...parse(a.str, a.sym) }; };
function parse(str, sym = 0) {
  const n = Math.sqrt(str.length), at = (r, c) => { if (sym & 1) r = n - 1 - r; if (sym & 2) c = n - 1 - c; if (sym & 4) [r, c] = [c, r]; return str[r * n + c]; };
  const color = []; for (let c = 0; c < n * n; c++) { const ch = at(c / n | 0, c % n); color.push(ch === '.' ? -1 : ch.charCodeAt() - 97); }
  const pal = [...new Set(color)].filter(k => k >= 0).sort((a, b) => a - b), reg = color.map(x => pal.indexOf(x));
  const sol = Logic.solve(n, reg, 1).sols[0].map((k, r) => r * n + k);
  return { n, color, pal, reg, sol: new Set(sol), logic: Logic.build(n, reg) };
}
function draw(rank) {                 // une grille au hasard, pas encore vue dans cette difficulté
  const t = rank || [1, 2, 2, 2, 3, 3, 3, 4, 4, 5][Math.random() * 10 | 0], from = (t - 1) * EACH, all = [...Array(EACH).keys()].map(i => from + i); let left = all.filter(i => !S.rnd.seen.includes(i));
  if (!left.length) { S.rnd.seen = S.rnd.seen.filter(i => !all.includes(i)); left = all; } const i = left[Math.random() * left.length | 0]; S.rnd.pick = rank; S.rnd.seen.push(i); return RND + i * 8 + (Math.random() * 8 | 0);
}

/* ---------- Partie ---------- */
let L, G, cells = [], air = null, lastCat = 0, over = false, timers = [];
const later = (f, ms) => timers.push(setTimeout(f, ms));
function open(no, resume) {
  timers.forEach(clearTimeout); timers = []; skip = null; Fx.clear(); stopStroke(); closeHint();
  L = level(no); over = false;
  const g = resume && S[slot(no)]?.v === GRIDS && S[slot(no)], was = G?.no === no && !G.saved && G.paid;   // recommencer ne fait pas repayer l'indice
  G = g && g.no === no && g.st?.length === L.n * L.n ? { ...g, score: g.score | 0 } : { v: GRIDS, no, st: L.reg.map(k => k < 0 ? HOLE : EMPTY), lives: LIVES, score: 0, ms: 0 };
  G.undo = []; G.paid ||= was || (S.tips[no]?.v === GRIDS ? S.tips[no] : null);
  if (!isRnd(no)) S.cur = no; since = Date.now(); delete $('strip').dataset.no; delete $('strip').dataset.key;   // la bande de têtes repart de la grille
  persist();
  const from = $('game').hidden; $('home').hidden = true; $('game').hidden = false; $('board').classList.remove('lost', 'dimmed', 'bare');
  lastCat = found()[0] ?? 0; $('board').classList.remove('draft'); $('tDraft').classList.remove('on'); $('tDraft').setAttribute('aria-pressed', false); drawBoard(); autoCross(null); lit = new Set(full()); hud(); Fx.deal(cells, L.n);
  if (from) { for (const id of ['back', 'sLevel', 'lives', 'sScore', 'gear', 'rules']) Fx.rise($(id), -14); [...$('tools').children].forEach((b, i) => Fx.rise(b, 22, 60 + i * 45)); } else Fx.bump($('sLevel').lastChild);
  say(Object.keys(S.done).length < 3 && (isRnd(no) ? !S.rnd.best : L.kind === 'm') ? 'Tap : barrer. Glisser : barrer plusieurs cases. Double tap : tenter un chat.' : L.rank > 4 ? `${KIND[L.kind][0]} extrême. Tout se déduit, rien ne se devine. Le brouillon sert à supposer sans risque.` : KIND[L.kind][1] ? `${KIND[L.kind].join(' : ')}` : `Trouve les ${L.n} chats.`);
  if (found().length === L.n) win(); else if (G.lives < 1) lose();
}
let since = 0;                         // temps passé sur la grille, écran allumé
const clock = leaving => { if (G && !over && (leaving || !document.hidden) && !$('game').hidden) G.ms = (G.ms || 0) + Math.min(Date.now() - since, 12e5); since = Date.now(); };
const persist = () => {               // regarder un autre niveau, encore vide, n'efface pas la partie en cours
  clock(); const { undo, keep, ...g } = G; if (keep) g.st = keep.st;
  if (isRnd(G.no) && going(S.rg) && S.rg.no !== G.no && !begun(g) && !g.paid) return save();
  if (!isRnd(G.no) && running() && S.game.no !== G.no && !begun(g)) return save();
  S[slot(G.no)] = g; save();
};
const found = () => G.st.flatMap((v, c) => v === CAT ? [c] : []);
const where = c => `Ligne ${(c / L.n | 0) + 1}, colonne ${c % L.n + 1}, ${L.reg[c] < 0 ? 'trou' : 'zone ' + COLOR[L.color[c]]}`;
function drawBoard() {
  const b = $('board'), n = L.n; b.style.gridTemplateColumns = `repeat(${n},minmax(0,1fr))`;
  b.style.setProperty('--gap', n > 8 ? '3px' : '4px');
  b.innerHTML = Array.from({ length: n }, (_, r) => `<div role="row">${Array.from({ length: n }, (_, k) => `<div role="gridcell" class="cell ${L.reg[r * n + k] < 0 ? 'hole' : 'k' + L.color[r * n + k]}" tabindex="${r + k ? -1 : 0}"></div>`).join('')}</div>`).join('');
  cells = [...b.querySelectorAll('.cell')]; b.insertAdjacentHTML('beforeend', '<div class="air low" aria-hidden="true"></div><div class="air" aria-hidden="true"></div>'); air = b.lastChild; cells.forEach((_, c) => paint(c));
}
function paint(c, delay = null, from = EMPTY) {   // delay : attente avant l'animation, null pour poser sans animer
  const el = cells[c], v = G.st[c]; if (v === HOLE) return el.setAttribute('aria-label', where(c)); el.classList.toggle('no', v === CROSS); el.classList.toggle('cat', v === CAT); el.classList.toggle('bad', v === BAD); el.classList.toggle('ghost', v === GHOST); el.classList.toggle('new', !!G.keep && G.keep.st[c] !== v);
  const soft = !!el.querySelector('.soft');
  el.innerHTML = v === EMPTY ? '' : v === CAT || v === GHOST ? Art.kit(L.color[c]) : v === CROSS && el.classList.contains('new') ? Fx.SOFT : v === BAD ? Fx.BAD : Fx.X;
  if (delay !== null) { if (v === CROSS || v === BAD) Fx.draw(el, delay); else if (v === EMPTY && from === CROSS && !unseen(c)) Fx.rub(air, el, L.n, c, L.color[c], soft, delay); }
  el.setAttribute('aria-label', `${where(c)}, ${['vide', 'barrée', 'chat trouvé', 'pas de chat ici', '', 'chat supposé'][v]}`);
}
const unseen = c => performance.now() < (cells[c].due || 0);          // croix décidée, mais pas encore tracée à l'écran
function put(c, v, delay = 0) { if (G.st[c] === v) return; const from = G.st[c]; G.st[c] = v; paint(c, delay, from); cells[c].due = v === CROSS && delay && !Fx.off() ? performance.now() + delay + 200 : 0; }
const once = (el, key, f) => { if (el.dataset.key !== key) { el.dataset.key = key; f(); } };   // ne redessine que ce qui change, pour ne pas couper une animation
function hud() {
  $('sLevel').firstChild.data = isRnd(G.no) ? 'Hasard' : L.rank > 3 ? RANK[L.rank] : 'Niveau'; $('sLevel').classList.toggle('hot', L.rank > 3); $('sLevel').classList.toggle('word', isRnd(G.no)); $('sLevel').lastChild.textContent = isRnd(G.no) ? RANK[L.rank] : G.no; if ($('sScore').dataset.no !== '' + G.no || !G.score) { $('sScore').dataset.no = G.no; $('sScore').dataset.key = '' + G.score; Fx.halt($('sScore').lastChild); $('sScore').lastChild.textContent = G.score; } else once($('sScore'), '' + G.score, () => Fx.count($('sScore').lastChild, G.score, 400, Fx.ARRIVE));   // le score attend l'étoile qui part du chat
  once($('lives'), '' + G.lives, () => { $('lives').innerHTML = [0, 1, 2].map(i => use(i < G.lives ? 'fish' : 'bone')).join(''); $('lives').setAttribute('aria-label', `${G.lives} poisson${G.lives > 1 ? 's' : ''} sur ${LIVES}`); });
  const ok = new Set(found().map(c => L.color[c]));
  once($('strip'), G.no + ':' + [...ok].sort(), () => { const s = $('strip'); if (s.dataset.no !== '' + G.no || !ok.size) { s.dataset.no = G.no; s.innerHTML = L.pal.map(k => `<i class="k${k}">${use('sil')}</i>`).join(''); s.dataset.fresh = 1; }
    L.pal.forEach((k, i) => { if (ok.has(k) && !s.children[i].querySelector('b')) s.children[i].insertAdjacentHTML('beforeend', use('cat' + k) + '<b></b>'); }); const sort = () => L.pal.forEach((k, i) => { s.children[i].style.order = ok.has(k) ? 0 : 1; });   // les chats trouvés se rangent à gauche
    if (s.dataset.fresh) { delete s.dataset.fresh; sort(); } else later(() => Fx.slide([...s.children], sort), Fx.off() ? 0 : 760);   // on ajoute sans refaire la bande, un autre chat y arrive peut-être
    $('strip').setAttribute('aria-label', `${ok.size} chat${ok.size > 1 ? 's trouvés' : ' trouvé'} sur ${L.n}`); });
  for (const [k, id] of AIDES) { const n = k === 'undo' && G.keep ? Infinity : stock(k), b = $(id), e = b.querySelector('em'), s = n === Infinity ? '∞' : '' + n; if (e.textContent !== s) { if (e.textContent) Fx.bump(e, 1.5); e.textContent = s; } b.classList.toggle('off', !n || (k === 'undo' && !G.undo.length)); b.setAttribute('aria-label', `${b.dataset.t}, ${n === Infinity ? 'illimité' : 'il en reste ' + n}`); }
}
const say = t => { if (t && $('msg').textContent !== t) Fx.rise($('msg'), 6); $('msg').textContent = t; };

// Tentative sur une case : le chat apparaît, ou un poisson est perdu.
function attempt(c) {
  if (over) return; if (G.keep) return guess(c); if (G.st[c] > CROSS) return;
  if (L.sol.has(c)) return catch_(c, 100);
  put(c, BAD, Fx.off() ? 0 : Fx.MISS - 60); G.lives--; sound('bad'); hud(); persist();
  Fx.miss(air, cells[c], Fx.spot(L.n, c), $('lives').children[G.lives], G.lives < 1); Fx.look(cells, L.n, c, 1100);
  if (G.lives < 1) { over = true; S[slot(G.no)] = null; if (isRnd(G.no)) S.rnd.s = 0; save(); say('Raté, et c\'était le dernier poisson.'); return later(lose, 1500); }
  say(`Raté, pas de chat ici. Il reste ${G.lives} poisson${G.lives > 1 ? 's' : ''}.`);
}
function catch_(c, pts) {
  put(c, CAT); lastCat = c; G.score += pts; hud(); Fx.found(air, cells[c], L.n, c, L.color[c], pts, $('strip').children[L.reg[c]], $('sScore').lastChild); Fx.look(cells, L.n, c, found().length === L.n ? 600 : 1400);
  autoCross(c); shine(c, 820); sound('meow', L.color[c]); persist();
  say(`${CATS[L.color[c]].name} était là !`);
  if (found().length === L.n) { over = true; record(); later(win, 1000); }
  else if (!S.set.auto && !S.set.asked) later(offerAuto, 900);
}
/* Brouillon : on suppose des chats et on suit les conséquences, sans rien risquer.
   keep garde la vraie partie ; c'est elle qui est enregistrée, et elle revient telle quelle quand on sort.
   own : cases barrées par les suppositions (auto), et ce qu'il y avait sous chaque chat supposé (base). Chaque geste est
   une entrée complète de la pile, donc Annuler rend exactement l'état d'avant. */
function guess(c) {
  const v = G.st[c], was = G.keep.own, auto = new Set(was.auto), base = { ...was.base }, ch = [], hits = L.logic.conflicts; if (v > CROSS && v !== GHOST) return;
  const set = (x, to, d) => { if (G.st[x] !== to) { ch.push([x, G.st[x], to]); put(x, to, d); } };
  if (v === GHOST) {                   // on retire la supposition ; ce qu'une autre bloque encore reste barré
    const rest = G.st.flatMap((u, x) => u === GHOST && x !== c ? [x] : []), held = x => rest.some(k => hits[k].has(x)); if (!base[c] && held(c)) { auto.add(c); set(c, CROSS); } else set(c, base[c]); delete base[c];
    for (const x of [...auto]) if (!held(x)) { auto.delete(x); if (G.st[x] === CROSS) set(x, EMPTY); } sound('erase');
  } else {
    base[c] = v === CROSS && !auto.delete(c) ? CROSS : EMPTY; set(c, GHOST); Fx.hop(cells[c].querySelector('.kit')); sound('pop', 1);
    for (const x of hits[c]) if (G.st[x] === EMPTY) { auto.add(x); set(x, CROSS, 60 + Math.hypot(x % L.n - c % L.n, (x / L.n | 0) - (c / L.n | 0)) * 25); }
  }
  ch.own = was; G.undo.push(ch); G.keep.own = { auto, base }; hud(); if (right()) later(offerDraft, 500);
}
const right = () => G.keep && G.st.every((v, c) => (v === CAT || v === GHOST) === L.sol.has(c));
function offerDraft() {              // le brouillon est complet et juste : la solution est unique, il n'y a plus rien à cacher
  if (K) return later(offerDraft, 400);
  if (over || !$('hint').hidden || !right()) return;
  H = { at: Date.now(), text: 'Ton brouillon est juste : tous les chats sont à leur place. On les pose pour de vrai ?', act: 'Poser les chats', mark: [], look: [], run: () => { draft(false); for (const c of L.sol) if (G.st[c] !== CAT) catch_(c, 100); } };
  panel('Pas encore'); say(H.text);
}
function draft(on) {
  if (!!G.keep === on) return; closeHint(); stopStroke(); $('board').classList.toggle('draft', on); $('tDraft').classList.toggle('on', on); $('tDraft').setAttribute('aria-pressed', on);
  if (on) { G.keep = { st: G.st.slice(), undo: G.undo, own: { auto: new Set(), base: {} } }; G.undo = []; say('Brouillon : un double tap suppose un chat. Rien ne compte, tout s\'efface en sortant.'); }
  else { const { st, undo } = G.keep; G.keep = null; G.undo = undo; st.forEach((v, c) => { put(c, v); cells[c].classList.remove('new'); }); say('Brouillon effacé.'); }
  hud(); persist();
}
const blocked = cats => [...new Set(cats.flatMap(c => [...L.logic.conflicts[c]]))].filter(c => G.st[c] === EMPTY);
function cross(list, delays) { if (!list.length) return; G.undo.push(list.map(c => [c, G.st[c], CROSS])); list.forEach((c, i) => { put(c, CROSS, delays ? delays[i] : i * 45); if (i && i < 12) later(() => sound('step', i), delays ? delays[i] : i * 45); }); shine(list[0], 150 + (delays ? Math.max(...delays) : list.length * 45)); }
/* Barrage automatique, hors de la pile d'annulation. La partie change tout de suite ; à l'écran, les croix partent
   du chat trouvé (from) et gagnent la grille de proche en proche. Avec null, elles sont posées sans animation. */
function autoCross(from) {
  if (!S.set.auto) return; const cats = found(), list = blocked(cats), n = L.n; if (!list.length) return;
  const far = c => Math.min(...(from >= 0 ? [from] : cats).map(k => Math.hypot(k % n - c % n, (k / n | 0) - (c / n | 0)))), wait = from >= 0 ? 320 : 60, steps = new Set();
  for (const c of list) { if (from === null) { G.st[c] = CROSS; paint(c); continue; } const d = far(c); put(c, CROSS, wait + d * 40); steps.add(Math.round(d)); }
  if (from === null) return; full().forEach(u => lit.add(u)); if (!Fx.off()) steps.forEach(d => later(() => sound('step', d), wait + d * 40));
}
/* Une ligne, une colonne ou une zone qui a son chat et plus une case vide : un reflet la parcourt, une seule fois.
   Rien pour celles que le barrage automatique vient de remplir, sa vague suffit. */
let lit = new Set();
const unit = u => cells.flatMap((_, c) => [c / L.n | 0, L.n + c % L.n, 2 * L.n + L.reg[c]][u / L.n | 0] === u ? [c] : []);
const full = () => [...Array(3 * L.n).keys()].filter(u => { const a = unit(u).map(c => G.st[c]); return a.includes(CAT) && !a.includes(EMPTY); });
function shine(c, delay = 0) {
  if (G.keep) return; const now = full().filter(u => !lit.has(u)); if (!now.length) return; now.forEach(u => lit.add(u));
  later(() => {                      // une annulation a pu rouvrir la ligne entre-temps : elle aura son reflet plus tard
    if (G.keep) return; const done = full(), go = now.filter(u => done.includes(u) || !lit.delete(u));
    if (go.length) Fx.line(air, cells, L.n, [...new Set(go.flatMap(unit))].filter(x => G.st[x] !== HOLE), c);
  }, delay);
}
function undo() {
  if (!G.undo.length) return say('Rien à annuler.');
  if (!G.keep && !stock('undo')) return say(EMPTY_STOCK.undo);
  const held = new Set(S.set.auto ? found().flatMap(c => [...L.logic.conflicts[c]]) : []);   // reste barré tant que l'option est active
  while (G.undo.length) {
    const e = G.undo.pop(), live = e.filter(([c, from, to]) => G.st[c] === to && to !== CAT && (from || !held.has(c)));
    if (e.own) G.keep.own = { ...e.own, auto: new Set([...e.own.auto].filter(c => !held.has(c))) };
    if (live.length) { live.reverse().forEach(([c, from], i) => put(c, from, Math.min(i * 28, 300))); const back = live.find(x => x[1] === CROSS); if (back) shine(back[0], 450); if (!G.keep) spend('undo'); Fx.tool($('tUndo'), 'undo'); sound('erase'); hud(); if (right()) later(offerDraft, 500); return persist(); }
  }
  say('Rien à annuler.'); hud();
}
function record() {                  // dès le dernier chat, avant l'animation
  const total = G.score + G.lives * 50;
  if (G.saved) return total; G.saved = true; const had = earned();
  if (isRnd(G.no)) { const r = S.rnd; r.w[L.rank]++; r.best = Math.max(r.best, ++r.s); S.rg = null; }
  else { merge({ done: { [G.no]: { f: G.lives, s: total } } }); delete S.tips[G.no]; S.cur = G.no + 1; S.game = null; } save(); pushCloud();
  const now = earned(); G.gain = AIDES.map(([k, , art]) => [art, now[k] - had[k]]).filter(x => x[1] > 0);
  return total;
}
function win() {
  clock(); over = true; const total = record();
  sound('win'); [320, 520, 760].forEach((t, i) => later(() => sound('meow', (lastCat + i * 4) % 10), t));   // chœur de miaous
  if (!Fx.off()) { Fx.cheer(cells, L.n, lastCat); Fx.confetti(); }
  const title = L.pic ? `C'était ${L.pic[0]} !` : G.no === BASE ? 'Niveau 300, bravo !' : ['', 'De justesse !', 'Bien vu !', 'Sans une erreur !'][G.lives];
  if (L.pic) later(() => { const own = [...L.pic[1]].map(x => x.charCodeAt() - 97); cells.forEach((el, c) => el.classList.toggle('pic', own.includes(L.color[c]))); $('board').classList.add('bare'); say(title); }, Fx.off() ? 0 : 750);
  const time = G.ms > 5000 ? ` en ${span(G.ms)}` : '', text = `<b>${total}</b>points${time}`;
  const show = () => { skip = null; isRnd(G.no) ? end(title, text, 'Encore une', 'Changer de difficulté', () => open(draw(S.rnd.pick)), () => { home(); chance(); }) : end(title, text, 'Niveau suivant', 'Rejouer ce niveau', () => open(G.no + 1), () => open(G.no)); };
  later(show, L.pic ? 2900 : 1200); later(() => { skip = () => { timers.forEach(clearTimeout); timers = []; show(); }; }, L.pic && !Fx.off() ? 1400 : 350);
}
function lose() {
  over = true; S[slot(G.no)] = null; save(); $('board').classList.add('lost'); Fx.gloom(cells); closeHint();
  const left = L.n - found().length;
  later(() => end('Plus de poissons', `Il restait ${left} chat${left > 1 ? 's' : ''} à trouver.`, 'Recommencer', isRnd(G.no) ? 'Une autre grille' : L.rank > 3 ? 'Passer ce niveau' : 'Choisir un niveau', () => open(G.no), () => { if (isRnd(G.no)) open(draw(S.rnd.pick)); else if (L.rank > 3) open(G.no + 1); else { home(); levels(); } }), Fx.off() ? 0 : 700);
}
const span = ms => { const s = Math.round(ms / 1000), m = s / 60 | 0; return m > 59 ? `${m / 60 | 0} h ${String(m % 60).padStart(2, '0')}` : m ? `${m} min ${String(s % 60).padStart(2, '0')}` : `${s} s`; };
// Sous le résultat : la série au hasard, ou ce que réserve le niveau suivant.
function coming() {
  if (isRnd(G.no)) return G.lives ? `Série : ${S.rnd.s} · Record : ${S.rnd.best}` : S.rnd.best ? `Record : ${S.rnd.best} d'affilée` : ''; if (!G.lives) return '';
  const a = about(G.no + 1), n = size(G.no + 1); return `<i>${use('g-' + a.kind)}</i><span>À suivre : ${a.rank > 3 ? `<b>${RANK[a.rank].toLowerCase()}</b>, ` : ''}${KIND[a.kind][0].toLowerCase()} ${n}×${n}</span>`;
}
let endGo, endAlt, shown = 0, skip = null;          // skip : un appui pendant la fête mène droit au résultat
function end(title, html, go, alt, f, g) {
  $('eGain').hidden = !G.gain?.length; $('eGain').innerHTML = (G.gain || []).map(([art, n], i) => `<span style="--i:${i}">${use(art)}+${n}</span>`).join('');
  $('eTitle').textContent = title; $('eText').innerHTML = html; $('eNext').innerHTML = coming(); $('eNext').hidden = !$('eNext').textContent; $('eNext').classList.toggle('hot', !isRnd(G.no) && G.lives > 0 && about(G.no + 1).rank > 4); $('eGo').textContent = go; $('eAlt').textContent = alt; endGo = f; endAlt = g;
  $('eCrew').innerHTML = found().sort((a, b) => L.color[a] - L.color[b]).map((c, i) => `<i style="--i:${i}">${Art.kit(L.color[c])}</i>`).join('');
  $('eStar').hidden = !G.lives; $('eStar').innerHTML = G.lives ? Art.kit(L.color[lastCat]) : '';
  $('eFish').innerHTML = [0, 1, 2].map(i => `<i style="--i:${i}">${use(i < G.lives ? 'fish' : 'bone')}</i>`).join(''); $('eFish').setAttribute('aria-label', `${G.lives} poisson${G.lives > 1 ? 's restants' : ' restant'}`);
  $('dSet').close(); $('dHelp').close(); if (!$('dEnd').open) $('dEnd').showModal(); shown = performance.now();
  const b = $('eText').querySelector('b'); if (b) { const v = +b.textContent; b.textContent = Fx.off() ? v : 0; Fx.count(b, v, 800); for (let i = 0; i < G.lives; i++) later(() => sound('pop', i), 260 + i * 150); }
  if (G.lives) Fx.joy($('eStar').firstChild, 3600);
  $('eCrew').querySelectorAll('.kit').forEach((k, i) => { if (G.lives) later(() => Fx.joy(k, 1200), 350 + i * 60); else Fx.mope(k, true); });
}
const seen = () => performance.now() - shown > 450;                  // fenêtre ouverte sous un doigt qui jouait encore
$('eGo').onclick = () => { if (seen()) { $('dEnd').close(); endGo(); } };
$('eAlt').onclick = () => { if (seen()) { $('dEnd').close(); endAlt(); } };
$('dEnd').addEventListener('cancel', e => e.preventDefault());

/* ---------- Gestes ----------
   Le premier tap barre tout de suite, sans attente. Un second tap sur la même case
   annule cette croix et tente un chat. Un glissement peint toutes les cases traversées. */
const TAP_MS = 320, SLOP = 9;
let K = null, last = { c: -1, t: 0, n: 0 };
const stopStroke = () => { K = null; last.c = -1; };
function geo() { const r = $('board').getBoundingClientRect(), cs = getComputedStyle($('board')), pad = parseFloat(cs.paddingLeft), gap = parseFloat(cs.columnGap); return { x: r.left + pad - gap / 2, y: r.top + pad - gap / 2, p: (r.width - 2 * pad + gap) / L.n }; }
const at = (g, x, y) => { const k = Math.floor((x - g.x) / g.p), r = Math.floor((y - g.y) / g.p); return k < 0 || r < 0 || k >= L.n || r >= L.n ? -1 : r * L.n + k; };
function touch(c) {
  if (c < 0 || K.seen.has(c)) return; K.seen.add(c); Fx.look(cells, L.n, c);
  const v = G.st[c]; if (v > CROSS) return;
  const soon = v === CROSS && unseen(c);
  if (K.to === null) K.to = v === CROSS && c === K.c && !soon ? EMPTY : CROSS;   // n'efface que si le geste part d'une croix visible
  if (v !== K.to) { K.ch.push([c, v, K.to]); put(c, K.to); sound(K.to === CROSS ? 'tick' : 'erase'); if (K.to === CROSS) shine(c, 150); }
  else if (soon) { cells[c].due = 0; paint(c, 0); sound('tick'); }
}
/* Le double tap est le geste du jeu, on le fait donc aussi sur les boutons. Hors de la grille, le second appui au même
   endroit ne compte pas : il dépenserait une aide de plus ou toucherait ce qui vient d'apparaître. Sauf sur Annuler. */
let press = { t: -1e9 }, again = false;
document.addEventListener('pointerdown', e => {
  const b = e.target.closest?.('button,label,dialog,#hint') || null, p = press;
  again = e.timeStamp - p.t < 400 && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 30 && !(b === p.b && (!b || b.id === 'tUndo'));
  press = again ? { ...p, t: e.timeStamp } : { b, t: e.timeStamp, x: e.clientX, y: e.clientY };
}, true);
document.addEventListener('click', e => { if (again && e.isTrusted && e.detail && !e.target.closest?.('textarea')) { e.preventDefault(); e.stopPropagation(); } again = false; }, true);
$('game').addEventListener('pointerdown', e => {
  if (again && !e.target.closest('button')) return;
  if (over && skip && !e.target.closest('button')) return skip();
  if (e.button || over || e.target.closest('button,#hint')) return;
  if (K && K.c < 0 && !K.ch.length) K = null;       // un doigt posé hors de la grille ne la bloque pas
  if (K) return;
  const g = geo(); let c = at(g, e.clientX, e.clientY);
  if (last.c >= 0 && e.timeStamp - last.t < TAP_MS && Math.hypot(e.clientX - last.x, e.clientY - last.y) < g.p * .4) c = last.c;
  if (!$('hint').hidden && !early()) closeHint();
  K = { id: e.pointerId, g, c, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, drag: false, to: null, ch: [], seen: new Set(), twice: c >= 0 && c === last.c && e.timeStamp - last.t < TAP_MS };
  try { $('game').setPointerCapture(e.pointerId); } catch { }
  if (!K.twice) touch(c);
});
$('game').addEventListener('pointermove', e => {
  if (!K || e.pointerId !== K.id) return;
  if (!K.drag) { if (Math.hypot(e.clientX - K.x0, e.clientY - K.y0) < SLOP || at(K.g, e.clientX, e.clientY) === K.c) return; K.drag = true; if (K.twice) { K.twice = false; touch(K.c); } }
  for (const m of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
    const n = Math.max(1, Math.ceil(Math.hypot(m.clientX - K.x, m.clientY - K.y) / (K.g.p / 4)));
    for (let i = 1; i <= n; i++) touch(at(K.g, K.x + (m.clientX - K.x) * i / n, K.y + (m.clientY - K.y) * i / n));
    K.x = m.clientX; K.y = m.clientY;
  }
});
function lift(e) {
  if (!K || e.pointerId !== K.id) return; const k = K; K = null;
  if (e.type === 'pointercancel' && !k.drag) { k.ch.forEach(([c, from]) => put(c, from)); last.c = -1; return; }
  if (k.twice) {
    if (last.n && G.undo.length === last.n) G.undo.pop().forEach(([c, from]) => put(c, from));
    last.c = -1;
    if (G.st[k.c] === CAT) { const p = cells[k.c].querySelector('.kit'); if (Fx.still(p)) { Fx.joy(p, 1300); Fx.hop(p); } Fx.love(air, L.n, k.c); sound('meow', L.color[k.c]); say(`${CATS[L.color[k.c]].name} ronronne.`); } else attempt(k.c);
    return hud();
  }
  if (k.ch.length) G.undo.push(k.ch);
  last = k.drag ? { c: -1, t: 0, n: 0 } : { c: k.c, x: k.x0, y: k.y0, t: e.timeStamp, n: k.ch.length ? G.undo.length : 0 };
  if (k.ch.length) { hud(); persist(); }
}
for (const t of ['pointerup', 'pointercancel']) $('game').addEventListener(t, lift);
// Hors des boutons, un appui ne produit pas de clic : il pourrait tomber sur une fenêtre ouverte entre-temps.
$('game').addEventListener('touchstart', e => { if (!e.target.closest('button,#hint')) e.preventDefault(); }, { passive: false });
addEventListener('resize', () => K && lift({ type: 'pointercancel', pointerId: K.id }));   // téléphone tourné, doigt posé
for (const t of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(t, e => { if (t === 'gesturestart' || !e.target.closest?.('textarea')) e.preventDefault(); }, { passive: false });
$('board').addEventListener('keydown', e => {
  const c = cells.indexOf(e.target); if (c < 0) return; const n = L.n, r = c / n | 0, k = c % n;
  const go = { ArrowRight: k < n - 1 && c + 1, ArrowLeft: k > 0 && c - 1, ArrowDown: r < n - 1 && c + n, ArrowUp: r > 0 && c - n }[e.key];
  if (go !== undefined) { if (go !== false) focusCell(go); e.preventDefault(); }
  else if (over) return;
  else if (e.key === ' ') { e.preventDefault(); if (G.st[c] < CAT) { const to = G.st[c] ? EMPTY : CROSS; G.undo.push([[c, G.st[c], to]]); put(c, to); sound('tick'); if (to === CROSS) shine(c, 150); hud(); persist(); } }
  else if (e.key === 'Enter') { e.preventDefault(); closeHint(); attempt(c); }
});
function focusCell(c) { if (!cells[c]) return; cells.forEach((el, i) => el.tabIndex = i === c ? 0 : -1); cells[c].focus(); }
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !$('game').hidden && !over && !document.querySelector('dialog[open]')) { e.preventDefault(); undo(); } });

/* ---------- Aides ---------- */
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1];
const col = i => COLOR[L.pal[i]];
const unitName = u => u.type === 'color' ? `la zone ${col(u.i)}` : u.type === 'row' ? `la ligne ${u.i + 1}` : `la colonne ${u.i + 1}`;
const lines = (type, ids) => `les ${type === 'row' ? 'lignes' : 'colonnes'} ${list(ids.map(i => i + 1).sort((a, b) => a - b))}`;
const cap = s => s[0].toUpperCase() + s.slice(1);
const bar = (text, remove, look, x) => ({ bar: true, text, mark: remove, look, x, act: remove.length > 1 ? `Barrer ${remove.length} cases` : 'Barrer la case', run: () => cross(remove) });   // x : { num : cases numérotées, dead : maison sans place }
const wrongHint = c => ({ wrong: true, text: 'Cette croix est une erreur : un chat se cache dessous. Enlève-la pour continuer.', mark: [c], look: [], act: 'Enlever', run: () => { G.undo.push([[c, CROSS, EMPTY]]); put(c, EMPTY); } });
function findHint() {
  const wrong = G.st.findIndex((v, c) => v === CROSS && L.sol.has(c));
  if (wrong >= 0) return wrongHint(wrong);
  const n = L.n, s = Logic.step(L.logic, G.st.map(v => v === EMPTY), found());
  if (!s || s.kind === 'broken') { const c = [...L.sol].find(x => G.st[x] !== CAT); return { text: 'Un chat se cache ici.', mark: [c], look: [], act: 'Poser le chat', run: () => catch_(c, 0) }; }
  if (s.kind === 'cat') {
    const f = found().filter(c => blocked([c]).length);
    return bar(f.length > 1 ? 'Les chats trouvés bloquent encore ces cases. Barre-les avant de chercher plus loin.' : `${CATS[L.color[f[0]]].name} bloque sa ligne, sa colonne, sa couleur et les cases qui le touchent.`, blocked(f), f);
  }
  if (s.kind === 'single') return { text: `Il ne reste qu'une case possible dans ${unitName(s.unit)}. Le chat est là.`, mark: [s.cell], look: [], act: 'Poser le chat', run: () => catch_(s.cell, 100) };
  if (s.kind === 'sees') {
    const u = s.unit, on = f => s.cand.every(c => f(c) === f(s.cand[0])), row = c => c / n | 0, co = c => c % n, hue = c => L.reg[c];
    for (const [t, f] of [['row', row], ['col', co], ['color', hue]]) {
      if (t === u.type || s.cand.length < 2 || !on(f)) continue;
      const same = s.remove.filter(c => f(c) === f(s.cand[0])), v = { type: t, i: f(s.cand[0]) };
      if (same.length) return bar(`Dans ${unitName(u)}, toutes les cases possibles sont dans ${unitName(v)}. Le reste de ${unitName(v)} ne peut pas avoir de chat.`, same, s.cand);
    }
    return bar(`Un chat ${s.remove.length > 1 ? 'sur une de ces cases' : 'sur cette case'} ne laisserait plus aucune place dans ${unitName(u)}.`, s.remove, s.cand);
  }
  if (s.kind === 'chain') {
    const k = s.path.length, dead = s.end.cells.filter(c => G.st[c] === EMPTY);
    return bar(`Un chat ici en forcerait ${k < 2 ? 'un autre en 1' : `${k} autres, en ${list(s.path.map((_, i) => i + 1))}`}, puis ${unitName(s.end)} n'aurait plus de place. Cette case est donc à barrer.`, s.remove, s.path.map(p => p.cell), { num: true, dead });
  }
  const zones = `les zones ${list(s.colors.map(col))}`;
  return s.kind === 'colorsInLines'
    ? bar(`${cap(zones)} n'ont de place que dans ${lines(s.type, s.lines)}. Aucune autre couleur ne peut y avoir de chat.`, s.remove, s.cand)
    : bar(`${cap(lines(s.type, s.lines))} n'ont de place que dans ${zones}. Ces couleurs sont donc à barrer ailleurs.`, s.remove, s.cand);
}
let H = null;
function panel(no) { $('hText').textContent = H.text; $('hDo').textContent = H.act; $('hNo').textContent = no; $('hint').hidden = false; Fx.rise($('hint'), 26); }
function offerAuto() {                // proposé une seule fois, au premier chat trouvé
  if (over || S.set.auto || S.set.asked || K || !$('hint').hidden || $('dSet').open) return;
  S.set.asked = true; save();
  H = { at: Date.now(), text: 'Barrer automatiquement la ligne, la colonne, la couleur et le tour de chaque chat trouvé ?', act: 'Oui, activer', mark: [], look: [], run: () => { setAuto(true); say('Activé. Tu peux changer d\'avis dans les réglages.'); } };
  panel('Non merci'); say(H.text);      // lu par VoiceOver
}
function setAuto(v) { S.set.auto = v; S.set.asked = true; applySet(); save(); if (v && G && !over && !$('game').hidden) {
  if (G.keep) { const k = G.keep, near = new Set(found().flatMap(c => [...L.logic.conflicts[c]])); k.st = k.st.map((s, c) => s === EMPTY && near.has(c) ? CROSS : s); k.own = { ...k.own, auto: new Set([...k.own.auto].filter(c => !near.has(c))) }; G.st.forEach((s, c) => s === CROSS && paint(c)); }   // la vraie partie en profite aussi
  autoCross(-1); hud(); persist(); } }
/* L'indice à montrer. Tant que celui qu'on a payé n'est pas suivi, c'est lui qui revient, gratuitement, quoi qu'on ait barré
   d'autre. moved : un chat trouvé, une croix enlevée ou une étape barrée depuis ; l'explication ne tient plus, la conclusion si. */
function nextHint() {
  const p = G.paid, old = p && p.tint !== COLOR.join();                // old : payé avant un changement de couleurs, refait sans le recompter
  if (p && !old) {
    const moved = p.st && (p.x && p.look.some(c => G.st[c] !== EMPTY) || G.st.some((v, c) => v !== p.st[c] && (v === CAT || v === EMPTY && !p.mark.includes(c)))), c = p.mark[0], rest = p.bar ? p.mark.filter(x => G.st[x] === EMPTY) : [];
    if (rest.length) return { paid: true, h: moved ? bar(`Cet indice vaut toujours : pas de chat ${rest.length > 1 ? 'dans ces cases' : 'dans cette case'}.`, rest, []) : bar(p.text, rest, p.look, p.x) };
    if (!p.bar && G.st[c] === CROSS) return { paid: true, h: wrongHint(c) };
    if (!p.bar && G.st[c] === EMPTY) return { paid: true, h: { text: moved || p.wrong ? 'Cet indice vaut toujours : un chat se cache dans cette case.' : p.text, mark: [c], look: [], act: 'Poser le chat', run: () => catch_(c, 100) } };
  }
  return { paid: !!old && (p.bar ? p.mark.some(c => G.st[c] === EMPTY) : G.st[p.mark[0]] !== CAT), h: findHint(), fresh: true };   // déjà suivi : le suivant se paie
}
function hint() {
  if (over) return; const { h, paid, fresh } = nextHint();
  const gift = paid ? !!G.paid?.gift : free();                         // gift : aides illimitées, rien à rembourser dans le code de sauvegarde
  if (!paid) { if (!stock('bulb')) return say(EMPTY_STOCK.bulb); spend('bulb'); }
  if (fresh) { G.paid = { v: GRIDS, gift, tint: COLOR.join(), text: h.text, mark: h.mark, look: h.look, x: h.x, bar: h.bar, wrong: h.wrong, st: G.st.slice() }; if (!isRnd(G.no)) S.tips[G.no] = G.paid; }
  H = h;
  hud(); persist(); say(''); panel('J\'ai compris'); Fx.tool($('tHint'), 'bulb');
  $('board').classList.add('dimmed'); H.mark.forEach(c => cells[c].classList.add('mark')); H.look.forEach((c, i) => { cells[c].classList.add('look'); if (H.x?.num) cells[c].dataset.k = i + 1; }); H.x?.dead.forEach(c => cells[c].classList.add('dead'));
  $('hDo').focus({ preventScroll: true });
}
function closeHint() { if ($('hint').hidden) return; if ($('msg').textContent === H?.text) say(''); const back = $('hint').contains(document.activeElement); $('hint').hidden = true; if (back) $('tHint').focus({ preventScroll: true }); $('board').classList.remove('dimmed'); cells.forEach(el => { el.classList.remove('mark', 'look', 'dead'); delete el.dataset.k; }); H = null; }
const early = () => Date.now() - (H?.at || 0) < 350;   // panneau ouvert sous un doigt qui visait autre chose
$('hNo').onclick = () => { if (!early()) closeHint(); };
$('hDo').onclick = () => { if (early()) return; const h = H; closeHint(); if (!h || over) return; h.run(); hud(); if (!over) persist(); sound('tick'); };
$('tools').innerHTML = AIDES.map(([, id, art, t]) => `<button class="tool" id="${id}" data-t="${t}"><span>${use(art)}</span>${t}<em></em></button>`).join('') + `<button class="tool" id="tDraft" aria-pressed="false"><span>${use('draft')}</span>Brouillon</button>`;
$('tDraft').onclick = () => { if (!over) draft(!G.keep); };
$('tHint').onclick = () => {
  closeHint(); if (G.keep && !stock('bulb')) { const st = G.st; G.st = G.keep.st; const { paid } = nextHint(); G.st = st; if (!paid) return say(EMPTY_STOCK.bulb); }   // rien à montrer : le brouillon reste
  draft(false); hint();
};
$('tUndo').onclick = () => { if (!over) { closeHint(); undo(); } };
$('tReveal').onclick = () => {
  if (over) return; closeHint(); if (!stock('cat')) return say(EMPTY_STOCK.cat); draft(false);
  const left = [...L.sol].filter(c => G.st[c] !== CAT); spend('cat'); Fx.tool($('tReveal'), 'cat'); catch_(left[Math.random() * left.length | 0], 0);
};
$('tMouse').onclick = () => {         // trois cases sans chat, d'abord celles que les chats trouvés ne trahissent pas
  if (over) return; closeHint(); const empty = (G.keep || G).st.flatMap((v, c) => v === EMPTY && !L.sol.has(c) ? [c] : []);
  if (!empty.length) return say('Il n\'y a plus de case à barrer.'); if (!stock('mouse')) return say(EMPTY_STOCK.mouse); draft(false); const known = new Set(blocked(found()));
  const pick = empty.map(c => [known.has(c) + Math.random(), c]).sort((x, y) => x[0] - y[0]).slice(0, 3).map(x => x[1]);
  pick.sort((a, b) => (a % L.n) - (b % L.n));
  spend('mouse'); Fx.tool($('tMouse'), 'mouse'); sound('squeak'); cross(pick, Fx.mouse($('tMouse'), pick.map(c => cells[c]))); hud(); persist(); say(`La souris a barré ${pick.length > 1 ? pick.length + ' cases' : 'une case'} sans chat.`);
};

/* ---------- Sons ---------- */
let ac = null;
/* En mode silencieux, iOS coupe les sons d'une page (« ambient »). « playback » passe outre depuis Safari 16.4, mais met en
   pause la musique des autres apps : c'est une option. Le type se choisit avant d'ouvrir le contexte. Dans une page
   intégrée sans droit au micro, iOS ignore ce choix : on le vérifie avec un type sans effet, et l'option reste cachée. */
const session = type => { try { navigator.audioSession.type = type; return navigator.audioSession.type === type; } catch { return false; } };
const LOUD = session('ambient'); session('auto');
const hush = () => { if (ac) ac.close().catch(() => { }); ac = null; lastTick = 0; if (LOUD) session('auto'); };   // « auto » : iOS oublie parfois le type en arrière-plan, et ne relit pas une valeur inchangée
const wake = () => { if (!S.set.sound) return; try { if (!ac && LOUD) session(S.set.loud ? 'playback' : 'auto'); ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch { } };
for (const t of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(t, wake, { capture: true, passive: true });
let lastTick = 0;
// iOS peut rendre un contexte muet au retour dans l'app : on le ferme en partant, le prochain geste en rouvre un.
document.addEventListener('visibilitychange', () => { if (!document.hidden) { since = Date.now(); if (cloud) pull(); } else if (G && !over && !$('game').hidden) { clock(true); persist(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
function tone(type, f, t0, dur, vol, out = ac.destination) {
  const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime + t0; o.type = type;
  f.forEach((v, i) => i ? o.frequency.exponentialRampToValueAtTime(v, t + dur * i / (f.length - 1)) : o.frequency.setValueAtTime(v, t));
  a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(vol, t + Math.min(.03, dur / 4)); a.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(a).connect(out); o.start(t); o.stop(t + dur + .02);
}
function sound(kind, i = 0) {
  if (!S.set.sound || !ac || ac.state !== 'running') return;
  try {
    if (kind === 'tick' || kind === 'erase') { if (ac.currentTime - lastTick < .03) return; lastTick = ac.currentTime; tone('triangle', kind === 'tick' ? [880, 620] : [420, 330], 0, .05, .09); }
    else if (kind === 'bad') { tone('square', [190, 120], 0, .16, .05); tone('square', [150, 90], .17, .24, .05); }
    else if (kind === 'step') tone('triangle', [560 + i * 70, 430 + i * 60], 0, .05, .05);
    else if (kind === 'pop') tone('sine', [520 * 1.26 ** i, 780 * 1.26 ** i], 0, .14, .12);
    else if (kind === 'squeak') { tone('sine', [1900, 2700, 2100], 0, .09, .05); tone('sine', [2100, 3000, 2200], .13, .1, .05); }
    else if (kind === 'win') [523, 659, 784, 1047].forEach((f, k) => tone('triangle', [f, f], k * .11, .3, .12));
    else { const p = 1.22 - i * .045, b = ac.createBiquadFilter(), t = ac.currentTime; b.type = 'bandpass'; b.Q.value = 2.2; b.frequency.setValueAtTime(900, t); b.frequency.linearRampToValueAtTime(2300, t + .16); b.frequency.linearRampToValueAtTime(800, t + .46); b.connect(ac.destination); tone('sawtooth', [430 * p, 700 * p, 610 * p, 390 * p], 0, .46, .22, b); }
  } catch { }
}

/* ---------- Accueil, niveaux, réglages ---------- */
function home() {
  timers.forEach(clearTimeout); timers = []; skip = null; Fx.clear(); closeHint(); stopStroke(); if (G) { Fx.halt($('sScore').lastChild); $('sScore').lastChild.textContent = G.score; }
  $('game').hidden = true; $('home').hidden = false;
  const n = Object.keys(S.done).filter(k => k <= BASE).length;
  const no = running() ? S.game.no : next(), hot = about(no).rank > 4; $('play').innerHTML = `${running() ? 'Reprendre' : 'Jouer'} le niveau ${no}${hot ? '<small>Grille extrême</small>' : ''}`; $('rand').textContent = going(S.rg) ? 'Au hasard (en cours)' : 'Au hasard';
  $('pitch').textContent = n ? `${n} grille${n > 1 ? 's' : ''} résolue${n > 1 ? 's' : ''} sur ${BASE}.` : 'Un chat par couleur, un par ligne et par colonne. Et ils ne se touchent jamais.';
}
$('play').onclick = () => open(running() ? S.game.no : next(), true);
$('pick').onclick = () => levels(); $('rand').onclick = () => chance();
$('back').onclick = () => { if (G && !over) persist(); home(); }; $('gear').onclick = () => { closeHint(); $('optAnim').checked = !Fx.off(); sure(false); $('dSet').showModal(); };
$('help').onclick = () => $('dHelp').showModal();
for (const e of document.querySelectorAll('.ver')) e.textContent = `Version ${VERSION} du ${DAY}`;
$('back').innerHTML = use('i-back'); $('gear').innerHTML = use('i-gear');
let tab = 0; const TAB = 50, CH = 10;  // un onglet = 5 chapitres de 10 niveaux
function levels(t) {
  let on = BASE + 1; while (S.done[on]) on++; const first = t === undefined, cur = Math.min(S.cur, BASE); tab = first ? (cur - 1) / TAB | 0 : t;
  $('tabs').innerHTML = [...Array(BASE / TAB).keys()].map(i => `<button data-t="${i}" aria-pressed="${i === tab}" aria-label="Niveaux ${i * TAB + 1} à ${(i + 1) * TAB}">${i * TAB + 1}</button>`).join('');
  $('nums').innerHTML = [...Array(TAB / CH).keys()].map(k => { const c = tab * TAB / CH + k, nos = [...Array(CH).keys()].map(i => c * CH + i + 1), won = nos.filter(n => S.done[n]).length;
    return `<h3>Chapitre ${c + 1}<span>${won === CH ? 'terminé' : won ? `${won} sur ${CH}` : ''}</span></h3>` + nos.map(n => { const a = about(n), d = S.done[n], z = size(n); return `<button data-l="${n}" class="${S.cur === n ? 'cur ' : ''}${a.rank > 4 ? 'hot' : a.rank > 3 ? 'warm' : ''}" aria-label="Niveau ${n}, ${KIND[a.kind][0]} ${z} par ${z}, ${RANK[a.rank]}${d ? ', résolu' : ''}">${n}<span class="${d ? 'won' : ''}">${d ? [0, 1, 2].map(k => use(k < d.f ? 'fish' : 'bone')).join('') : use('g-' + a.kind)}</span></button>`; }).join(''); }).join('') + (S.done[BASE] && tab === BASE / TAB - 1 ? `<button class="more" data-l="${on}">Continuer au niveau ${on}</button>` : '');
  if (!$('dLevels').open) $('dLevels').showModal();
  if (first) { $('nums').querySelector('.cur')?.scrollIntoView({ block: 'center' }); $('dLevels').scrollTop = 0; } else $('nums').scrollTop = 0;
}
$('tabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) levels(+b.dataset.t); };
$('nums').onclick = e => { const b = e.target.closest('[data-l]'); if (b) { $('dLevels').close(); open(+b.dataset.l, true); } };
const SPAN = ['', '5×5 à 8×8', '7×7 à 10×10', '8×8 à 10×10', '8×8 à 10×10', '9×9 et 10×10'];
function chance() {                   // mode aléatoire : une difficulté, puis des grilles sans fin
  const r = S.rnd, g = going(S.rg) ? about(S.rg.no) : null;
  $('rList').innerHTML = (g ? `<button class="big" data-r="go">Reprendre<small>${KIND[g.kind][0]}, ${RANK[g.rank].toLowerCase()}</small></button>` : '') + [0, 1, 2, 3, 4, 5].map(t => `<button data-r="${t}" class="r${t}${t === r.pick ? ' cur' : ''}"><b>${t ? RANK[t] : 'Surprise'}</b><small>${t ? SPAN[t] : 'toutes difficultés'}</small>${t && r.w[t] ? `<em>${r.w[t]} gagnée${r.w[t] > 1 ? 's' : ''}</em>` : ''}</button>`).join('');
  $('rRow').textContent = r.best ? `Série en cours : ${r.s} · Record : ${r.best}` : 'Gagne sans perdre une grille pour faire une série.'; $('dRand').showModal();
}
$('rList').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; $('dRand').close(); b.dataset.r === 'go' ? S.rg ? open(S.rg.no, true) : home() : open(draw(+b.dataset.r)); };
const sure = on => { $('again').hidden = !on; $('restart').hidden = on; if (on) $('agNo').focus(); };   // recommencer : on demande si quelque chose serait perdu
const redo = () => { $('dSet').close(); if (!(G.saved && isRnd(G.no))) open(G.no); };   // une grille au hasard gagnée ne se rejoue pas
$('restart').onclick = () => over || !begun(G) && !begun(G.keep) ? redo() : sure(true);
$('agNo').onclick = () => { sure(false); $('restart').focus(); }; $('agYes').onclick = () => { if (!$('again').hidden) redo(); };
for (const b of document.querySelectorAll('[data-close]')) { b.innerHTML = use('x'); b.onclick = () => b.closest('dialog').close(); }
for (const d of [$('dLevels'), $('dRand'), $('dSet'), $('dHelp'), $('dSave')]) d.addEventListener('click', e => { const r = d.getBoundingClientRect(); if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close(); });
function applySet() { const m = S.set.theme === 'day' || S.set.theme === 'night' ? S.set.theme : ''; if (m) document.documentElement.dataset.mode = m; else delete document.documentElement.dataset.mode; for (const b of $('optTheme').children) b.setAttribute('aria-pressed', b.dataset.m === m);
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(); for (const e of document.querySelectorAll('meta[name=theme-color]')) { e.dataset.own ||= e.content; e.content = m ? bg : e.dataset.own; }   // barre d'état de l'iPhone
  $('optSound').checked = S.set.sound; $('optLoud').checked = !!S.set.loud; $('optLoud').disabled = !S.set.sound; $('rowLoud').hidden = !LOUD; $('optAuto').checked = S.set.auto; $('optPat').checked = S.set.pat; document.body.classList.toggle('pat', S.set.pat); Fx.set(S.set.anim); $('optAnim').checked = !Fx.off(); if (TEST) $('optTest').checked = free(); }
for (const [id, k] of [['optSound', 'sound'], ['optLoud', 'loud'], ['optAuto', 'auto'], ['optPat', 'pat'], ['optAnim', 'anim'], ['optTest', 'test']]) if ($(id)) $(id).onchange = e => { if (k === 'auto') return setAuto(e.target.checked); S.set[k] = e.target.checked; applySet(); save(); if (k === 'sound' || k === 'loud') { hush(); wake(); later(() => sound('meow', 2), 250); } if (G && !$('game').hidden) hud(); };

$('optTheme').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { S.set.theme = b.dataset.m; applySet(); save(); } };

/* ---------- Code de sauvegarde ---------- */
/* iOS efface la progression avec l'app retirée de l'accueil, et ne copie rien de Safari vers une app installée. Le code
   (code.js) la fait passer. Restaurer réunit les deux progressions, sans jamais rien retirer de celle qui est là. */
const D0 = 20454, today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) - D0;   // jours depuis le 1er janvier 2026, à l'heure du joueur
const holesOf = no => level(no).reg.map(k => k < 0);
const waits = g => g?.paid?.mark && !g.paid.gift && (g.paid.bar ? g.paid.mark.some(c => g.st[c] === EMPTY) : g.st[g.paid.mark[0]] !== CAT);   // indice payé, pas encore suivi
function myCode() {                   // un indice payé et pas encore suivi n'entre pas dans le code : on le rembourse
  const due = Object.keys(S.tips).filter(no => S.tips[no]?.v === GRIDS && !S.tips[no].gift && +no !== S.game?.no).length + (waits(S.game) ? 1 : 0) + (waits(S.rg) ? 1 : 0);
  return Code.pack({ ...S, grids: GRIDS, day: today(), game: running() ? S.game : null, rg: going(S.rg) ? S.rg : null, used: { ...S.used, bulb: (S.used.bulb || 0) - due } }, size, holesOf);
}
const tally = d => { const n = Object.keys(d.done).length, r = d.rnd.w.reduce((a, b) => a + b, 0), g = begun(d.game) && d.game.no; return [n && `${n} grille${n > 1 ? 's' : ''} résolue${n > 1 ? 's' : ''}`, r && `${r} gagnée${r > 1 ? 's' : ''} au hasard`, g && `le niveau ${g} en cours`, going(d.rg) && 'une grille au hasard en cours'].filter(Boolean).join(', '); };
const dated = d => new Date((d + D0) * 864e5).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
let paste = null;                     // sauvegarde lue dans le champ, pas encore restaurée
function backup() {
  const mine = tally(S); $('dSave').classList.remove('done', 'got'); $('tSave').textContent = 'Ma sauvegarde'; $('cNow').textContent = mine ? `Ici : ${mine}.` : 'Rien à sauvegarder pour l\'instant.'; $('cCopy').hidden = !mine; $('cOut').hidden = true; $('cIn').value = ''; paste = null; check();
  $('cTip').textContent = mine ? 'Le code contient ta progression d\'aujourd\'hui. Colle-le dans Notes, pas dans le jeu : il servira si tu réinstalles ou changes d\'iPhone.' : '';
  if (!$('dSave').open) $('dSave').showModal();
}
function check() {                    // à chaque frappe ou collage : dit ce que contient le code, sans rien changer
  const t = $('cIn').value; const r = t.trim() ? Code.read(t, size, holesOf, GRIDS) : {}; paste = r.data || null; $('cDo').hidden = !paste; $('dSave').classList.toggle('got', !!paste); $('cSay').classList.toggle('no', !!r.error); if (!paste) return $('cSay').textContent = r.error || '';
  $('cIn').blur();                    // le clavier se range et le haut de la fenêtre s'efface : le bouton Restaurer doit être visible
  const mine = tally(S), p = plan(paste); $('cSay').textContent = `Sauvegarde du ${dated(paste.day)} : ${tally(paste) || 'aucune grille résolue'}.${mine ? ' Elle s\'ajoute à ce qui est déjà ici, en gardant le meilleur résultat de chaque grille.' : ''}${begun(paste.game) && running() && p.game === S.game ? ` Ta partie d'ici, au niveau ${S.game.no}, reste en cours.` : ''}${r.bad ? ' Attention, un autre code de ce texte est illisible.' : ''}`;
  $('dSave').scrollTop = $('dSave').scrollHeight;
}
function plan(d) {                    // ce que restaurer donnerait, sans rien changer
  const old = d.grids !== GRIDS, blank = !Code.wins(S);   // blank : rien de gagné ici, le code donne aussi la série, le niveau et les réglages
  const first = blank && Code.wins(d) > 0;   // réinstallation où l'on a déjà touché une grille : la partie du code passe avant
  const game = !old && d.game && (d.done[d.game.no] || !S.done[d.game.no]) && valid(d.game, 'game'), rg = !old && d.rg && !S.rnd.seen.includes(d.rg.no - RND >> 3) && valid(d.rg, 'rg');   // déjà gagnée ou tirée ici : elle ne revient pas
  return { blank, seen: old ? S.rnd.seen : [...new Set([...S.rnd.seen, ...d.rnd.seen])], game: running() && !first && !(game && d.done[S.game.no]) ? S.game : game || S.game, rg: going(S.rg) && !first ? S.rg : rg || S.rg };
}
function restore(d) {
  const { blank, seen, game, rg } = plan(d), loud = S.set.loud;
  merge({ done: d.done, used: d.used, cur: blank ? d.cur : 0, rnd: blank ? { ...d.rnd, seen } : { ...lasting(d.rnd), seen }, set: blank ? d.set : null });
  if (!loud !== !S.set.loud) { hush(); wake(); }
  S.game = game; S.rg = rg; G = null; save(); pushCloud(); applySet(); home();
}
for (const b of document.querySelectorAll('[data-save]')) b.onclick = () => { if (G && !over && !$('game').hidden) persist(); $('dSet').close(); backup(); };
$('cCopy').onclick = async () => {
  const code = myCode(), text = `Sauvegarde Chadoku du ${dated(today())} (${tally(S)})\n${code}`;
  try { await navigator.clipboard.writeText(text); $('cTip').textContent = 'Code copié. Ouvre Notes et colle-le dans une note.'; sound('pop'); }
  catch { const o = $('cOut'); o.value = text; o.hidden = false; o.focus(); o.select(); $('cTip').textContent = 'La copie automatique est bloquée ici. Appuie longtemps sur le texte, puis Tout sélectionner et Copier.'; }
};
$('cIn').oninput = check;
$('cIn').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } };   // « Terminé » range le clavier
$('cDo').onclick = () => { if (!paste) return; const d = paste; restore(d); later(() => sound('win'), 250); backup(); $('dSave').classList.add('done'); $('tSave').textContent = 'C\'est retrouvé !'; $('cNow').textContent = `${tally(S)}.`; $('dSave').scrollTop = 0; $('tSave').focus({ preventScroll: true }); };
$('cEnd').onclick = () => $('dSave').close();

/* ---------- Décor ---------- */
{
  const mini = (k, x, c) => `<span class="mini">${[...Array(9).keys()].map(i => `<i${k[i] === '.' ? '' : ` class="k${k[i]}"`}>${i === c ? use('cat8', 'cat') : x.includes(i) ? use('xx') : ''}</i>`).join('')}</span>`;
  $('rules').innerHTML = `<div>${mini('99999.9..', [0, 1, 2, 3, 6], 4)}1 chat par couleur</div><div>${mini('999.9..9.', [0, 2, 4, 7], 1)}1 chat par ligne et colonne</div><div>${mini('999999999', [0, 1, 2, 3, 5, 6, 7, 8], 4)}Les chats ne peuvent pas se toucher</div>`;
  const w = parse(POSTER), hit = [...w.sol];
  $('wall').innerHTML = w.color.map((k, i) => `<i class="k${k}" style="--i:${(i / 6 | 0) + i % 6}">${w.sol.has(i) ? Art.kit(k) : w.logic.conflicts[hit[2]].has(i) || w.logic.conflicts[hit[3]].has(i) ? use('xx', 'cross') : ''}</i>`).join('');
  const P = ['<circle cx="6" cy="6" r="2.2" fill="#000"/>', '<path d="M0 12L12 0M-3 3L3-3M9 15L15 9"/>', '<path d="M0 6H12"/>', '<path d="M6 0V12"/>', '<path d="M0 3L3 0L9 6L12 3M0 12L3 9L6 12M6 12"/>', '<circle cx="6" cy="6" r="3"/>', '<path d="M0 0L12 12M-3 9L3 15M9-3L15 3"/>', '<path d="M6 3V9M3 6H9"/>', '', '<path d="M0 6H12M6 0V12"/>'];
  const st = document.createElement('style');
  st.textContent = P.map((p, i) => p && `.pat .cell.k${i}:not(.cat){background-image:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12"><g fill="none" stroke="#000" stroke-width="1.5" opacity=".3">${p}</g></svg>`)}")}`).join('');
  document.head.append(st);
}

/* ---------- Démarrage ---------- */
// La sauvegarde locale est lue tout de suite ; l'état rendu par la page rechargée arrive ensuite.
try { merge(JSON.parse(localStorage.getItem(KEY))); } catch { }
const valid = (g, k) => g?.v === GRIDS && Array.isArray(g.st) && slot(g.no) === k && about(g.no).str ? g : null;      // partie d'une ancienne version, ou abîmée : écartée
const fresh = () => { for (const k of ['game', 'rg']) S[k] = valid(S[k], k); };
fresh(); applySet(); home();
addEventListener('storage', e => {     // la partie avance dans un autre onglet : ne pas l'écraser d'ici avec une plus ancienne
  if (e.key !== KEY) return; const mine = G && !$('game').hidden && !over && begun(G.keep || G) && G.no;
  try { const o = JSON.parse(e.newValue); if (!o) return; for (const k of ['game', 'rg']) if (!mine || slot(mine) !== k) S[k] = valid(o[k], k); merge({ done: o.done, used: o.used, rnd: o.rnd, tips: o.tips }); if (o.set) { Object.assign(S.set, o.set); applySet(); } if (!$('home').hidden) home(); } catch { }
});
let started = false;
function start(d) {
  if (started) return; started = true;
  if (d?.S) merge(G ? { done: d.S.done, rnd: lasting(d.S.rnd) } : d.S);
  fresh();
  if (!G) { applySet(); if (d?.screen === 'game' && S.game) open(S.game.no, true); else if (d?.screen === 'rg' && S.rg) open(S.rg.no, true); else home(); }
  connectCloud();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S, screen: $('game').hidden ? 'home' : slot(G.no) }));
if (hot?.ready) { hot.ready(start); setTimeout(() => start({}), 1500); } else start(hot?.data ?? {});
}
