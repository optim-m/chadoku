// Vie et effets : chats vivants, croix qui se tracent, particules. Rien ici ne change la partie, tout peut être coupé.
// Durées et mouvements réglés sur le jeu dont celui-ci s'inspire : croix 0,95 s, effacement 0,28 s, erreur 1,1 s.
// Contraintes de Safari : transform et opacity seulement (le reste n'est pas confié au processeur graphique), sur des
// couches entières, avec la même liste de fonctions à chaque étape, et l'état final toujours déjà posé dans la page.
const Fx = (() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), rnd = (a, b) => a + Math.random() * (b - a), one = a => a[Math.random() * a.length | 0];
  let choice;                          // réglage du joueur ; sinon on suit l'iPhone
  const off = () => choice === undefined ? calm.matches : !choice;
  const go = (el, frames, o) => off() || !el?.animate ? null : el.animate(frames, { duration: 240, easing: 'ease-out', fill: 'backwards', ...o });
  // étapes : [instant, x %, y %, échelle x, échelle y, rotation, opacité]
  const seq = (...k) => k.map(([offset, x = 0, y = 0, sx = 1, sy = sx, a = 0, opacity]) => ({ offset, transform: `translate(${x}%,${y}%) scale(${sx},${sy}) rotate(${a}deg)`, ...(opacity === undefined ? {} : { opacity }) }));
  const bars = (o, k = '') => `<span class="x${k}" aria-hidden="true">${o ? '<b class="o"></b><b class="o"></b>' : ''}<b></b><b></b></span>`;
  const X = bars(1), SOFT = bars(1, ' soft'), BAD = bars(1, ' ko');   // croix ; croix de brouillon, évidée ; case ratée, orange bordée de blanc
  const paw = '<svg aria-hidden="true"><use href="#paw"/></svg>', star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500L15 9L22.500 12L15 15L12 22.500L9 15L1.500 12L9 9Z"/></svg>', heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15.500 2 12 2 8Q2 3 7 3Q10.500 3 12 6Q13.500 3 17 3Q22 3 22 8C22 12 19 15.500 12 21Z"/></svg>';

  /* Élément éphémère : il s'anime puis disparaît. */
  function puff(host, cls, html, style, frames, o) {
    if (off() || !host) return null;
    const e = document.createElement('i'); e.className = 'p ' + cls; e.innerHTML = html; for (const k in style) e.style.setProperty(k, style[k]);
    host.append(e); const a = e.animate(frames, { duration: 400, easing: 'ease-out', fill: 'both', ...o }); a.onfinish = a.oncancel = () => e.remove(); return e;
  }
  const sky = () => { let e = document.getElementById('sky'); if (!e) { e = document.createElement('div'); e.id = 'sky'; e.setAttribute('aria-hidden', 'true'); document.body.append(e); } return e; };
  const clear = () => document.getElementById('sky')?.replaceChildren();
  const mid = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; };

  /* ---------- Croix ---------- */
  const press = (cell, delay = 0) => go(cell, seq([0], [.35, 0, 0, .91], [.5, 0, 0, .91], [1]), { duration: 140, delay, easing: 'linear' });
  const strokes = (x, T) => x.querySelectorAll('b').forEach((e, i) => i % 2 ? go(e, [{ transform: 'rotate(-45deg) translateX(49%) scaleX(0)' }, { transform: 'rotate(-45deg) translateX(0%) scaleX(1)' }], { duration: 120, delay: T + 75, easing: 'cubic-bezier(.3,0,.4,1)' }) : go(e, [{ transform: 'rotate(45deg) translateX(-12%) scaleX(0)' }, { transform: 'rotate(45deg) translateX(0%) scaleX(1)' }], { duration: 85, delay: T, easing: 'ease-in' }));
  function draw(cell, delay = 0) {     // la case s'enfonce, un trait puis l'autre, en grand, et la croix se pose
    const x = cell.querySelector('.x'), T = delay + 70; press(cell, delay); strokes(x, T);
    go(x, [{ transform: 'scale(1.34)', easing: 'ease-in-out' }, { transform: 'scale(1.3)', offset: .3, easing: 'ease-in-out' }, { transform: 'scale(1)' }], { duration: 850, delay: T });
  }
  const spot = (n, c) => ({ left: `calc((100% + var(--gap)) * ${(c % n) / n})`, top: `calc((100% + var(--gap)) * ${(c / n | 0) / n})`, width: `calc((100% + var(--gap)) / ${n} - var(--gap))`, height: `calc((100% + var(--gap)) / ${n} - var(--gap))` });
  function rub(air, cell, n, c, color, soft, delay = 0) {
    press(cell, delay); puff(air, `gone k${color}`, soft ? SOFT : X, spot(n, c), seq([0, 0, 0, 1, 1, 0, 1], [.3, 0, 0, .9, .9, 0, 1], [1, 0, 0, .58, .58, 0, 0]), { duration: 285, delay, easing: 'linear' });
  }

  /* ---------- Chats ----------
     Une planche de trente poses (tools/chats/poses.js) : F de face, L vers la gauche, R vers la droite, et les passages de
     l'une à l'autre, yeux fermés au milieu. */
  const T = 36, WAY = { FL: [1, 2, 3, 4], LF: [3, 2, 1, 0], LR: [5, 6, 7, 8, 9], RL: [8, 7, 6, 5, 4], RF: [10, 11, 12, 0], FR: [12, 11, 10, 9] }, REST = { F: 0, L: 4, R: 9 };
  const kits = () => { const s = document.querySelector('#dEnd[open] .col') || document.querySelector('#home:not([hidden]) .wall') || document.querySelector('#game:not([hidden]) .board'); return s ? [...s.querySelectorAll('.kit')] : []; };
  const show = (k, f) => { k.f = f; k.firstChild.style.backgroundPosition = `${f % Art.COLS / (Art.COLS - 1) * 100}% ${(f / Art.COLS | 0) / (Art.ROWS - 1) * 100}%`; };
  const side = k => k.f === 4 || k.f === 3 || k.f === 5 || k.f === 6 ? 'L' : k.f > 6 && k.f < 11 ? 'R' : 'F';
  const turn = (from, to, hold = 0) => from === to ? [[REST[to], hold]] : [...WAY[from + to].slice(0, -1).map((f, i, a) => [f, i === (a.length >> 1) ? T * 1.6 : T]), [REST[to], hold]];
  function play(k, list, end) {        // list : [pose, durée], … ; la dernière pose reste
    clearTimeout(k.tick); let i = 0; k.busy = true;
    const step = () => { if (i >= list.length || !k.isConnected) { k.busy = false; end?.(); return; } const [f, ms] = list[i++]; show(k, f); k.tick = setTimeout(step, ms); }; step();
  }
  const fixed = k => k.matches('.joy,.sad,.doze');
  function gaze(k, x, hold = 900) {    // regarde de ce côté un moment, puis revient de face
    const to = x < -.3 ? 'L' : x > .3 ? 'R' : 'F'; clearTimeout(k.back); if (fixed(k)) return;
    if (k.want !== to) { k.want = to; k.dataset.look = to; play(k, turn(side(k), to)); }
    if (to !== 'F') k.back = setTimeout(() => gaze(k, 0), hold);
  }
  const blink = (k, n = 1) => { if (side(k) === 'F' && !k.busy) play(k, Array(n).fill([[13, T], [14, 60], [13, T], [0, 90]]).flat()); };
  const glance = k => { const a = one(['L', 'R']), b = a === 'L' ? 'R' : 'L', two = Math.random() < .6; play(k, [...turn('F', a, rnd(700, 1100)), ...(two ? turn(a, b, rnd(700, 1100)) : []), ...turn(two ? b : a, 'F')]); };
  const hop = (k, delay = 0, h = 20) => go(k, seq([0], [.18, 0, 0, 1.1, .86], [.5, 0, -h, .94, 1.08], [.8, 0, 0, 1.08, .9], [1]), { duration: 480, delay, easing: 'ease-in-out' });
  const still = k => !k.getAnimations?.().length;   // rien ne le déplace déjà : ni son apparition, ni un saut
  const calmDown = k => { clearTimeout(k.back); k.want = 'F'; k.dataset.look = 'F'; k.classList.remove('joy', 'doze', 'sad'); };
  function joy(k, ms = 900) { if (off()) return; calmDown(k); k.classList.add('joy'); play(k, [[18, T], [19, ms], [18, T], [0, 0]], () => k.classList.remove('joy')); }
  function mope(k, keep) {             // surprise, oreilles qui tombent, « non » de la tête, puis tout va mieux
    const from = side(k); calmDown(k); k.classList.add('sad'); if (off()) { show(k, keep ? 23 : 0); keep || k.classList.remove('sad'); return; }
    const no = [[26, T], [27, 170], [26, T], [25, T], [28, T], [29, 170], [28, T], [25, T]];
    play(k, [...(from === 'F' ? [] : turn(from, 'F')), [20, 210], [21, 45], [22, 45], [23, 480], [24, 50], [25, 70], ...no, ...no, [25, 260], [24, 60], ...(keep ? [[23, 0]] : [[22, 60], [21, 60], [0, 0]])], () => keep || k.classList.remove('sad'));
  }
  const ACTS = [[glance, 62], [k => blink(k, Math.random() < .3 ? 2 : 1), 38]], SUM = 100;
  let beat = 0, last = Date.now();
  function live() {                    // une petite action à la fois : la grille reste lisible et le téléphone au repos
    clearTimeout(beat); if (off() || document.hidden) return;
    const all = kits(), up = all.filter(k => !fixed(k) && !k.busy && side(k) === 'F');
    if (up.length) { if (Date.now() - last > 30000 && !document.querySelector('dialog[open]')) { const k = one(up); k.classList.add('doze'); play(k, [[13, 90], [14, 0]]); } else { let r = Math.random() * SUM; for (const [f, w] of ACTS) if ((r -= w) < 0) { f(one(up)); break; } } }
    beat = setTimeout(live, all.length > 3 ? rnd(700, 1600) : rnd(1100, 2200));   // un geste à la fois, quel que soit leur nombre : de quoi vivre sans distraire
  }
  function stir() {                    // un doigt sur l'écran réveille tout le monde
    last = Date.now(); for (const k of document.querySelectorAll('.kit.doze')) { k.classList.remove('doze'); play(k, [[13, T], [0, 0]]); hop(k, 0, 8); }
  }
  function look(cells, n, c, hold = 900) {   // les chats suivent des yeux la case c
    if (off()) return;
    for (const k of document.querySelectorAll('.board .kit')) { const i = cells.indexOf(k.parentNode); if (i >= 0 && i !== c) gaze(k, (c % n - i % n) / 2.5, hold); }
  }

  /* ---------- Moments ---------- */
  function found(air, cell, n, c, color, pts, slot, score) {
    const k = cell.querySelector('.kit'), at = spot(n, c); if (off()) return;
    // il jaillit plus grand que sa case, penche la tête avec un clin d'œil, sourit et prend sa place
    press(cell); go(cell, [{ zIndex: 4 }, { zIndex: 4 }], { duration: 1000 }); calmDown(k); k.classList.add('joy');
    go(k, seq([0, 0, 0, 0], [.08, 0, 0, 0], [.21, 0, -4, 1.34], [.28, 0, -2, 1.24], [.84, 0, -2, 1.27], [1]), { duration: 960, easing: 'ease-in-out' });
    play(k, [[0, 260], [15, T], [16, 470], [15, T], [17, 260], [13, T], [14, 50], [13, T], [0, 0]], () => k.classList.remove('joy'));
    puff(air, 'glow', '', at, seq([0, 0, 0, .3, .3, 0, 0], [.18, 0, 0, 1, 1, 0, 1], [.5, 0, 0, 1.06, 1.06, 0, .85], [1, 0, 0, 1.1, 1.1, 0, 0]), { duration: 680, delay: 60, easing: 'linear' });
    for (let i = 0; i < 7; i++) { const a = (i + rnd(-.3, .3)) / 7 * 6.283, d = rnd(75, 120); puff(air, `crumb k${color}`, '', at, seq([0, 0, 0, .2, .2, 0, 1], [.4, Math.cos(a) * d * .8, Math.sin(a) * d * .7, 1, 1, rnd(-90, 90), 1], [1, Math.cos(a) * d, Math.sin(a) * d * .7 + 80, .5, .5, rnd(-220, 220), 0]), { duration: rnd(560, 760), delay: 80, easing: 'cubic-bezier(.2,.6,.5,1)' }); }
    puff(air, 'bit spark', star, at, seq([0, 34, -8, 0, 0, 0, 0], [.4, 34, -8, .42, .42, 30, 1], [1, 34, -8, 0, 0, 80, 0]), { duration: 420, delay: 420 });
    if (pts) {
      puff(air, 'pts', '+' + pts, at, seq([0, 0, -62, .3, .3, 0, 0], [.13, 0, -84, 1.12, 1.12, 0, 1], [.2, 0, -84, 1, 1, 0, 1], [.82, 0, -90, 1, 1, 0, 1], [1, 0, -96, 1, 1, 0, 0]), { duration: 980, delay: 60, easing: 'linear' });
      const p = mid(cell), q = mid(score), w = Math.min(30, p.w * .8), dx = q.x - p.x, dy = q.y - p.y;   // une étoile et sa traînée rejoignent le score
      for (let i = 0; i < 7; i++) puff(sky(), 'bit gold trail', star, { left: p.x - w / 2 + 'px', top: p.y - w / 2 + 'px', width: w + 'px', height: w + 'px' }, [[0, 0, 0, 0, 0], [.14, 0, -8, 1, 1], [.55, dx * .3, dy * .45, .95, 1], [.96, dx, dy, .8, 1], [1, dx, dy, .8, 0]].map(([offset, x, y, e, o]) => ({ offset, transform: `translate(${x}px,${y}px) scale(${e * (1 - i * .11)}) rotate(${offset * 200}deg)`, opacity: o * (1 - i * .13) })), { duration: 560, delay: ARRIVE - 560 + i * 20, easing: 'ease-in' });
    }
    if (slot) {                        // sa tête s'allume dans la bande
      go(slot.querySelector('svg+svg'), seq([0, 0, 0, 0], [.55, 0, 0, 1.35], [1]), { duration: 300, delay: 140 }); go(slot.querySelector('b'), seq([0, 0, 0, 0], [.6, 0, 0, 1.4], [1]), { duration: 260, delay: 360 });
    }
  }
  const ARRIVE = 1280;                 // l'étoile touche le score
  function love(air, n, c) { for (let i = 0; i < 4; i++) puff(air, 'bit love', heart, spot(n, c), seq([0, 0, 0, 0, 0, 0, 0], [.4, rnd(-50, 50), -60, .42, .42, 0, 1], [1, rnd(-70, 70), -130, .2, .2, 0, 0]), { duration: 900, delay: i * 110 }); }
  function line(air, cells, n, list, from, delay = 0) {   // ligne, colonne ou zone terminée : un reflet la parcourt depuis la case from
    const far = c => Math.max(Math.abs(c % n - from % n), Math.abs((c / n | 0) - (from / n | 0)));
    if (!off()) for (const c of list) { const t = delay + far(c) * 38; go(cells[c], seq([0], [.4, 0, 0, 1.09], [1]), { duration: 300, delay: t, easing: 'ease-in-out' }); puff(air, 'glint', '', spot(n, c), seq([0, 0, 0, 1, 1, 0, 0], [.4, 0, 0, 1.09, 1.09, 0, .42], [1, 0, 0, 1, 1, 0, 0]), { duration: 300, delay: t }); }
  }
  /* Mauvaise case : elle vire au rouge, sa croix devient un cœur qui se brise, puis la croix orange reste. Un poisson se
     casse, les chats baissent les oreilles. */
  const MISS = 1040, half = d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`, HEART = half('M12 21C5 15.500 2 12 2 8Q2 3 7 3Q10 3 11.500 5.500L9.500 9.500L13.500 12L11 15.500Z') + half('M12 21C19 15.500 22 12 22 8Q22 3 17 3Q13.500 3 11.500 5.500L9.500 9.500L13.500 12L11 15.500Z');
  function miss(air, cell, at, fish, last) {
    const host = air.parentNode; go(host, seq([0], [.25, -1.1], [.5, 1.1], [.75, -.6], [1]), { duration: 170, easing: 'linear' });
    const e = puff(air, 'err', X + `<span class="hb">${HEART}</span>`, at, seq([0], [.86], [1, 0, 0, 0]), { duration: MISS, easing: 'linear' });
    if (e) {
      const [l, r] = e.querySelectorAll('.hb svg'); strokes(e.querySelector('.x'), 0);
      go(e.querySelector('.x'), seq([0, 0, 0, 1.3, 1.3, 0, 1], [.7, 0, 0, 1.1, 1.1, 0, 1], [1, 0, 0, .7, .7, 0, 0]), { duration: 400, easing: 'linear', fill: 'both' });
      go(e.querySelector('.hb'), seq([0, 0, 0, .5, .5, 0, 0], [1, 0, 0, 1, 1, 0, 1]), { duration: 170, delay: 330, fill: 'both' });
      go(l, seq([0], [.3, -9, 0, 1, 1, -9], [1, -9, 3, 1, 1, -12]), { duration: 420, delay: 540, fill: 'both' }); go(r, seq([0], [.3, 9, 0, 1, 1, 8], [1, 9, 4, 1, 1, 11]), { duration: 420, delay: 540, fill: 'both' });
    }
    for (const k of kits()) mope(k, last);
    if (!fish || off()) return; const p = mid(fish), w = p.w;
    go(fish, seq([0, 0, 0, 1, 1, 0, 0], [.35, 0, 0, 1, 1, 0, 0], [1, 0, 0, 1, 1, 0, 1]), { duration: 620 });
    [[0, 48, -26, 170, -140], [48, 0, 20, 210, 120]].forEach(([a, b, dx, dy, t], i) => puff(sky(), 'fly', '<svg aria-hidden="true"><use href="#fish"/></svg>', { left: p.x - w / 2 + 'px', top: p.y - w * .35 + 'px', width: w + 'px', height: w * .7 + 'px', 'clip-path': `inset(-40% ${b}% -40% ${a}%)` }, seq([0], [.16, 0, 8, 1.06, 1.06, i ? 5 : -5], [.3, dx * .3, -46, 1.1, 1.1, t * .25, 1], [1, dx * 2.2, dy, .8, .8, t, 0]), { duration: 720, easing: 'cubic-bezier(.4,0,.8,1)' }));
  }
  function mouse(from, targets) {      // la souris court d'une case à l'autre ; renvoie l'instant de chaque passage
    if (off()) return targets.map(() => 0);
    const p = mid(from), pts = targets.map(mid), way = [p, ...pts], end = pts[pts.length - 1], out = { x: end.x > innerWidth / 2 ? innerWidth + 50 : -50, y: end.y + 20 };
    way.push(out); const len = way.map((q, i) => i ? Math.max(70, Math.hypot(q.x - way[i - 1].x, q.y - way[i - 1].y)) : 0), sum = len.reduce((a, b) => a + b), T = Math.min(1500, 420 + sum * .9); let s = 0;
    const off_ = len.map(l => (s += l) / sum), f = way.map((q, i) => ({ transform: `translate(${q.x - 19}px,${q.y - 19}px)`, offset: off_[i], easing: 'ease-in-out' }));
    puff(sky(), 'run', '<svg aria-hidden="true"><use href="#mouse"/></svg>', {}, f, { duration: T, easing: 'linear' });
    return pts.map((_, i) => off_[i + 1] * T);
  }
  const deal = (cells, n) => cells.forEach((el, c) => el.classList.contains('hole') || go(el, seq([0, 0, 0, .2, .2, 0, 0], [.7, 0, 0, 1.06, 1.06, 0, 1], [1, 0, 0, 1, 1, 0, 1]), { duration: 300, delay: ((c / n | 0) + c % n) * (170 / n) }));
  function cheer(cells, n, c) {        // victoire : une vague part du dernier chat, puis tous sautent
    const far = i => Math.hypot(i % n - c % n, (i / n | 0) - (c / n | 0));
    cells.forEach((el, i) => el.classList.contains('cat') || el.classList.contains('hole') || go(el, seq([0], [.4, 0, 0, .8], [.75, 0, 0, 1.07], [1]), { duration: 420, delay: far(i) * 45 }));
    cells.filter(el => el.classList.contains('cat')).forEach((el, i) => { const k = el.querySelector('.kit'); joy(k, 3000); go(k, seq([0], [.1, 0, 0, 1.12, .84], [.3, 0, -34, 1, 1, -9], [.5, 0, 0, 1.1, .88], [.7, 0, -20, 1, 1, 8], [1]), { duration: 900, delay: i * 70, easing: 'ease-in-out' }); });
  }
  function confetti() {
    const H = innerHeight + 90; for (let i = 0; i < 34; i++) { const s = rnd(14, 30), x = rnd(-70, 70), a = rnd(-420, 420); puff(sky(), `bit k${i % 10}`, i % 4 ? paw : star, { left: rnd(-2, 98) + '%', top: '-40px', width: s + 'px', height: s + 'px' }, [0, .5, 1].map(v => ({ offset: v, transform: `translate(${x * v}px,${H * v}px) rotate(${a * v}deg)` })), { duration: rnd(1700, 3100), delay: rnd(0, 700), easing: 'linear' }); }
  }
  function gloom(cells) { for (const el of cells) { const k = el.querySelector('.kit'); if (k && !k.matches('.sad')) mope(k, true); } }

  /* ---------- Petits signes ---------- */
  const bump = (el, z = 1.35) => go(el, seq([0], [.35, 0, 0, z], [1]), { duration: 320 });
  const halt = el => { clearInterval(el.run); (el.waits || []).forEach(clearTimeout); el.waits = []; };
  function count(el, to, ms = 500, wait = 0) {   // le nombre défile jusqu'à sa valeur, après l'attente demandée
    if (off() || document.hidden) { wait ? halt(el) : clearInterval(el.run); el.textContent = to; return; }
    if (wait) { (el.waits ||= []).push(setTimeout(() => { count(el, to, ms); if (off() || !mid(el).w) return; go(el, [{ color: '#E5A91A' }, { color: '#E5A91A', offset: .7 }, {}], { duration: 1500 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + rnd(-.4, .4), p = mid(el); puff(sky(), 'bit gold', star, { left: p.x - 7 + 'px', top: p.y - 7 + 'px', width: '14px', height: '14px' }, [[0, 0, .2, 1], [.5, .8, 1, 1], [1, 1, .1, 0]].map(([offset, d, e, opacity]) => ({ offset, opacity, transform: `translate(${Math.cos(a) * 34 * d}px,${Math.sin(a) * 24 * d}px) scale(${e})` })), { duration: 620 }); } }, wait)); return; }   // une attente par étoile : le chat suivant ne retient pas le compte en cours
    clearInterval(el.run);
    const from = parseInt(el.textContent) || 0; if (from === to) { el.textContent = to; return; }
    const t0 = performance.now(); el.run = setInterval(() => { const t = Math.min(1, (performance.now() - t0) / ms); el.textContent = Math.round(from + (to - from) * (1 - (1 - t) ** 3)); if (t === 1) clearInterval(el.run); }, 33); bump(el, 1.18);
  }
  function slide(els, change, delay = 0) {   // change déplace des éléments ; on les voit glisser à leur nouvelle place
    if (off()) return change(); const a = els.map(e => e.getBoundingClientRect().left); change();
    els.forEach((e, i) => { const d = a[i] - e.getBoundingClientRect().left; if (Math.abs(d) > 1) go(e, [{ transform: `translateX(${d}px)` }, { transform: 'translateX(0px)' }], { duration: 300, delay, easing: 'cubic-bezier(.4,0,.2,1)' }); });
  }
  const TOOL = { cat: seq([0], [.3, 0, 0, 1.1, .85], [.65, 0, -16, 1, 1, -10], [1]), bulb: seq([0], [.25, 0, 0, 1.18, 1.18, -14], [.5, 0, 0, 1.18, 1.18, 12], [.75, 0, 0, 1.1, 1.1, -8], [1]), mouse: seq([0], [.25, 12], [.5, -12], [.75, 9], [1]), undo: seq([0], [1, 0, 0, 1, 1, -360]) };
  const tool = (el, kind) => go(el.querySelector('span svg'), TOOL[kind], { duration: 460, easing: 'ease-in-out' });
  const rise = (el, y = 14, delay = 0) => go(el, [{ transform: `translateY(${y}px)`, opacity: 0 }, { transform: 'translateY(0px)', opacity: 1 }], { duration: 260, delay, easing: 'cubic-bezier(.2,.9,.3,1.15)' });

  function set(v) { choice = v; const o = off(), d = document.body.classList; if (d.contains('still') !== o) { d.toggle('still', o); if (!o) for (const a of document.getAnimations?.() || []) if (/^(rise|fade)$/.test(a.animationName)) a.finish(); }   // la fenêtre ouverte ne rejoue pas son entrée
    if (o) { for (const a of document.getAnimations?.() || []) try { a.cancel(); } catch { } for (const k of document.querySelectorAll('.kit')) { clearTimeout(k.tick); clearTimeout(k.back); const keep = k.matches('.sad') && k.closest('.lost,#dEnd'); calmDown(k); k.busy = false; show(k, keep ? 23 : 0); if (keep) k.classList.add('sad'); } } live(); }
  calm.addEventListener?.('change', () => set(choice));
  document.addEventListener('visibilitychange', live);
  document.addEventListener('pointerdown', stir, { capture: true, passive: true });
  return { off, go, set, clear, spot, X, SOFT, BAD, MISS, ARRIVE, draw, rub, look, blink, joy, mope, hop, still, love, found, line, miss, mouse, deal, cheer, confetti, gloom, bump, count, halt, slide, tool, rise };
})();
