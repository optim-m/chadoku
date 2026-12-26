// Vie et effets : chats vivants, croix qui se tracent, particules. Rien ici ne change la partie, tout peut être coupé.
// Contraintes de Safari : transform et opacity seulement (le reste n'est pas confié au processeur graphique), sur des
// couches entières, avec la même liste de fonctions à chaque étape, et l'état final toujours déjà posé dans la page.
// Seule exception, le tracé des croix : court et minuscule.
const Fx = (() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), rnd = (a, b) => a + Math.random() * (b - a), one = a => a[Math.random() * a.length | 0];
  let choice;                          // réglage du joueur ; sinon on suit l'iPhone
  const off = () => choice === undefined ? calm.matches : !choice;
  const go = (el, frames, o) => off() || !el?.animate ? null : el.animate(frames, { duration: 240, easing: 'ease-out', fill: 'backwards', ...o });
  // étapes : [instant, x %, y %, échelle x, échelle y, rotation, opacité]
  const seq = (...k) => k.map(([offset, x = 0, y = 0, sx = 1, sy = sx, a = 0, opacity]) => ({ offset, transform: `translate(${x}%,${y}%) scale(${sx},${sy}) rotate(${a}deg)`, ...(opacity === undefined ? {} : { opacity }) }));
  const X = '<svg class="x" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18"/><path d="M18 6L6 18"/></svg>';
  const SOFT = X.replace('"x"', '"x soft"').replace(/<path/, '<path class="o" d="M6 6L18 18"/><path class="o" d="M18 6L6 18"/><path');   // croix de brouillon : blanche, bordée de sombre
  const BAD = '<svg class="x" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.6 7.6L16.4 16.4"/><path d="M16.4 7.6L7.6 16.4"/><circle cx="12" cy="12" r="11"/></svg>';   // case ratée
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
  function draw(cell, delay = 0, calmly) {   // calmly : pendant un glissement, la case ne rebondit pas
    cell.querySelectorAll('.x path').forEach((p, i) => go(p, [{ strokeDashoffset: 18.6 }, { strokeDashoffset: 0 }], { duration: 120, delay: delay + i % 2 * 85, easing: 'cubic-bezier(.4,0,.3,1)' }));
    go(cell.querySelector('.x circle'), [{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay });
    if (!calmly) go(cell, seq([0], [.35, 0, 0, .88], [.7, 0, 0, 1.04], [1]), { duration: 240, delay });
  }
  const spot = (n, c) => ({ left: `calc((100% + var(--gap)) * ${(c % n) / n})`, top: `calc((100% + var(--gap)) * ${(c / n | 0) / n})`, width: `calc((100% + var(--gap)) / ${n} - var(--gap))`, height: `calc((100% + var(--gap)) / ${n} - var(--gap))` });
  function rub(air, n, c, color, soft, delay = 0) {
    puff(air, `gone k${color}`, soft ? SOFT : X, spot(n, c), seq([0, 0, 0, 1, 1, 0, 1], [1, 0, 0, .3, .3, 70, 0]), { duration: 200, delay, easing: 'ease-in' });
  }

  /* ---------- Chats ---------- */
  const kits = () => { const s = document.querySelector('#dEnd[open] .col') || document.querySelector('#home:not([hidden]) .wall') || document.querySelector('#game:not([hidden]) .board'); return s ? [...s.querySelectorAll('.kit')] : []; };
  function gaze(k, x, y, hold = 900) {
    k.style.setProperty('--x', x.toFixed(2)); k.style.setProperty('--y', y.toFixed(2)); clearTimeout(k.back);
    if (x || y) k.back = setTimeout(() => gaze(k, 0, 0), hold);
  }
  const blink = (k, n = 1) => go(k.querySelector('.ey'), seq([0], [.4, 0, 0, 1, .05], [.55, 0, 0, 1, .05], [1]), { duration: 230, iterations: n, easing: 'linear' });
  const twitch = k => { const l = Math.random() < .5, d = l ? -1 : 1; go(k.querySelector(l ? '.el' : '.er'), seq([0], [.25, 0, 0, 1, 1, 16 * d], [.5, 0, 0, 1, 1, -3 * d], [.75, 0, 0, 1, 1, 12 * d], [1]), { duration: 420, easing: 'ease-in-out' }); };
  const tilt = k => { const d = one([-1, 1]) * 11; go(k, seq([0], [.2, 0, 0, 1, 1, d], [.8, 0, 0, 1, 1, d], [1]), { duration: 1300, easing: 'ease-in-out' }); };
  const glance = k => { const s = one([-1, 1]), t = rnd(600, 1000); gaze(k, s, rnd(-.5, .5), t + 60); setTimeout(() => { if (!k.isConnected) return; if (Math.random() < .6) blink(k); gaze(k, -s, rnd(-.5, .5), rnd(600, 1000)); }, t); };
  const hop = (k, delay = 0, h = 20) => go(k, seq([0], [.18, 0, 0, 1.1, .86], [.5, 0, -h, .94, 1.08], [.8, 0, 0, 1.08, .9], [1]), { duration: 480, delay, easing: 'ease-in-out' });
  function joy(k, ms = 900) { if (off()) return; k.classList.remove('doze'); k.classList.add('joy'); clearTimeout(k.calm); k.calm = setTimeout(() => { k.classList.remove('joy'); blink(k); }, ms); }
  const ACTS = [[glance, 45], [k => blink(k, Math.random() < .3 ? 2 : 1), 32], [twitch, 13], [tilt, 10]], SUM = 100;
  let beat = 0, last = Date.now();
  function live() {                    // une petite action à la fois : la grille reste lisible et le téléphone au repos
    clearTimeout(beat); if (off() || document.hidden) return;
    const all = kits(), up = all.filter(k => !k.matches('.joy,.doze,.sad') && !(+k.style.getPropertyValue('--x')));
    if (up.length) { if (Date.now() - last > 30000 && !document.querySelector('dialog[open]')) { gaze(up[0], 0, 0); one(up).classList.add('doze'); } else { let r = Math.random() * SUM; for (const [f, w] of ACTS) if ((r -= w) < 0) { f(one(up)); break; } } }
    beat = setTimeout(live, all.length > 3 ? rnd(900, 2100) : rnd(1300, 2600));   // un geste à la fois, quel que soit leur nombre : de quoi vivre sans distraire
  }
  function stir() {                    // un doigt sur l'écran réveille tout le monde
    last = Date.now(); for (const k of document.querySelectorAll('.kit.doze')) { k.classList.remove('doze'); hop(k, 0, 8); }
  }
  function look(cells, n, c, hold = 900) {   // les chats suivent des yeux la case c
    if (off()) return; const cut = v => Math.max(-1, Math.min(1, v / 2.5));
    for (const k of document.querySelectorAll('.board .kit')) { const i = cells.indexOf(k.parentNode); if (i >= 0 && i !== c) gaze(k, cut(c % n - i % n), cut((c / n | 0) - (i / n | 0)), hold); }
  }

  /* ---------- Moments ---------- */
  function found(air, cell, n, c, color, pts, delay, slot) {
    const k = cell.querySelector('.kit'), at = spot(n, c);
    go(cell, seq([0], [.3, 0, 0, .78], [.62, 0, 0, 1.1], [1]), { duration: 420, delay });
    go(k, seq([0, 0, 0, .1, .1, 0, 0], [.1, 0, 0, .35, .35, 0, 1], [.38, 0, -26, .96, 1.22, 0, 1], [.62, 0, 4, 1.2, .84, 0, 1], [.8, 0, -5, .97, 1.05, 0, 1], [1, 0, 0, 1, 1, 0, 1]), { duration: 640, delay: delay + 60 });
    joy(k, delay + 1150);
    puff(air, `ring k${color}`, '', at, seq([0, 0, 0, .5, .5, 0, .9], [1, 0, 0, 2.7, 2.7, 0, 0]), { duration: 560, delay: delay + 90 });
    for (let i = 0; i < 11; i++) { const a = (i + rnd(-.3, .3)) / 11 * 6.283, d = rnd(95, 175), s = i % 3 === 0 ? paw : i % 3 === 1 ? star : heart;
      puff(air, `bit ${i % 2 ? 'gold' : 'k' + color}`, s, at, seq([0, 0, 0, 0, 0, 0, 1], [.5, Math.cos(a) * d * .8, Math.sin(a) * d * .8, rnd(.3, .46), undefined, rnd(-90, 90), 1], [1, Math.cos(a) * d, Math.sin(a) * d + 24, .06, .06, rnd(-200, 200), 0]), { duration: rnd(620, 860), delay: delay + 110, easing: 'cubic-bezier(.15,.7,.4,1)' }); }
    if (pts) puff(air, 'pts', '+' + pts, at, seq([0, 0, 10, .4, .4, 0, 0], [.25, 0, -75, 1.1, 1.1, 0, 1], [.7, 0, -95, 1, 1, 0, 1], [1, 0, -130, 1, 1, 0, 0]), { duration: 1050, delay: delay + 260 });
    if (slot && !off()) {              // une copie rejoint sa place en haut de la grille
      const p = mid(cell), q = mid(slot), z = q.w / p.w, dx = q.x - p.x, dy = q.y - p.y, w = p.w;
      puff(sky(), 'fly', `<svg aria-hidden="true"><use href="#cat${color}"/></svg>`, { left: p.x - w / 2 + 'px', top: p.y - w / 2 + 'px', width: w + 'px', height: w + 'px' }, [[0, 0, 0, .9, 0], [.08, 0, 0, .9, 1], [.55, dx * .45 + (dx < 0 ? 26 : -26), dy * .55, (1 + z) * .45, 1], [1, dx, dy, z, 1]].map(([offset, x, y, e, opacity]) => ({ offset, transform: `translate(${x}px,${y}px) scale(${e})`, opacity })), { duration: 560, delay: delay + 640, easing: 'ease-in-out' });
      go(slot.querySelector('svg+svg'), seq([0, 0, 0, 1, 1, 0, 0], [.01, 0, 0, 1, 1, 0, 1], [.4, 0, 0, 1.4, 1.4, 0, 1], [1, 0, 0, 1, 1, 0, 1]), { duration: 360, delay: delay + 1180 });   // déjà opaque quand la copie s'en va
      go(slot.querySelector('b'), seq([0, 0, 0, 0, 0, 0, 0], [.5, 0, 0, 1.4, 1.4, 0, 1], [1, 0, 0, 1, 1, 0, 1]), { duration: 380, delay: delay + 1180 });
    }
  }
  function love(air, n, c) { for (let i = 0; i < 4; i++) puff(air, 'bit love', heart, spot(n, c), seq([0, 0, 0, 0, 0, 0, 0], [.4, rnd(-50, 50), -60, .42, .42, 0, 1], [1, rnd(-70, 70), -130, .2, .2, 0, 0]), { duration: 900, delay: i * 110 }); }
  function sweep(air, n, c, delay) {   // éclat qui file le long de la ligne et de la colonne
    const r = c / n | 0, k = c % n, s = spot(n, c);
    puff(air, 'ray', '', { left: 0, right: 0, top: s.top, height: s.height, 'transform-origin': `${(k + .5) / n * 100}% 50%` }, seq([0, 0, 0, 0, 1, 0, .6], [.6, 0, 0, 1, 1, 0, .35], [1, 0, 0, 1, 1, 0, 0]), { duration: 620, delay });
    puff(air, 'ray col', '', { top: 0, bottom: 0, left: s.left, width: s.width, 'transform-origin': `50% ${(r + .5) / n * 100}%` }, seq([0, 0, 0, 1, 0, 0, .6], [.6, 0, 0, 1, 1, 0, .35], [1, 0, 0, 1, 1, 0, 0]), { duration: 620, delay });
  }
  function miss(air, cell, at, fish) {     // mauvaise case : elle tremble, un poisson s'échappe
    go(cell, seq(...[0, -11, 11, -8, 7, -3, 0].map((x, i) => [i / 6, x])), { duration: 430, easing: 'linear' });
    puff(air, 'flash', '', {}, [{ opacity: 0 }, { opacity: .17, offset: .2 }, { opacity: 0 }], { duration: 460 });
    puff(air, 'nope', '<svg aria-hidden="true"><use href="#sil"/></svg>', at, seq([0, 0, 30, .2, .2, 0, 0], [.3, 0, -8, 1.05, 1.05, -6, .9], [.6, 0, -6, 1, 1, 6, .9], [1, 0, 34, .3, .3, 0, 0]), { duration: 330 });   // fausse joie : une ombre de chat, puis rien
    if (!fish || off()) return; const p = mid(fish), w = p.w;
    puff(sky(), 'fly', '<svg aria-hidden="true"><use href="#fish"/></svg>', { left: p.x - w / 2 + 'px', top: p.y - w * .35 + 'px', width: w + 'px', height: w * .7 + 'px' }, seq([0, 0, 0, 1, 1, 0, 1], [.28, 0, -70, 1.25, 1.25, -24, 1], [1, 30, 400, .8, .8, 150, 0]), { duration: 850, easing: 'cubic-bezier(.4,0,.7,1)' });
    go(fish, seq([0, 0, 0, 0], [.3, 0, 0, 0], [.7, 0, 0, 1.35], [1]), { duration: 520 });
    for (const k of kits()) { k.classList.add('sad'); setTimeout(() => k.closest('.lost') || k.classList.remove('sad'), 1100); }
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
  function gloom(cells) { for (const el of cells) { const k = el.querySelector('.kit'); if (k) { k.classList.add('sad'); gaze(k, 0, 1, 4000); } } }

  /* ---------- Petits signes ---------- */
  const bump = (el, z = 1.35) => go(el, seq([0], [.35, 0, 0, z], [1]), { duration: 320 });
  function count(el, to, ms = 500) {   // le nombre défile jusqu'à sa valeur
    const from = parseInt(el.textContent) || 0; clearInterval(el.run); if (off() || from === to || document.hidden) { el.textContent = to; return; }
    const t0 = performance.now(); el.run = setInterval(() => { const t = Math.min(1, (performance.now() - t0) / ms); el.textContent = Math.round(from + (to - from) * (1 - (1 - t) ** 3)); if (t === 1) clearInterval(el.run); }, 33); bump(el, 1.18);
  }
  const TOOL = { cat: seq([0], [.3, 0, 0, 1.1, .85], [.65, 0, -16, 1, 1, -10], [1]), bulb: seq([0], [.25, 0, 0, 1.18, 1.18, -14], [.5, 0, 0, 1.18, 1.18, 12], [.75, 0, 0, 1.1, 1.1, -8], [1]), mouse: seq([0], [.25, 12], [.5, -12], [.75, 9], [1]), undo: seq([0], [1, 0, 0, 1, 1, -360]) };
  const tool = (el, kind) => go(el.querySelector('span svg'), TOOL[kind], { duration: 460, easing: 'ease-in-out' });
  const rise = (el, y = 14, delay = 0) => go(el, [{ transform: `translateY(${y}px)`, opacity: 0 }, { transform: 'translateY(0px)', opacity: 1 }], { duration: 260, delay, easing: 'cubic-bezier(.2,.9,.3,1.15)' });

  function set(v) { choice = v; const o = off(), d = document.body.classList; if (d.contains('still') !== o) { d.toggle('still', o); if (!o) for (const a of document.getAnimations?.() || []) if (/^(rise|fade)$/.test(a.animationName)) a.finish(); }   // la fenêtre ouverte ne rejoue pas son entrée
    if (o) { for (const a of document.getAnimations?.() || []) try { a.cancel(); } catch { } for (const k of document.querySelectorAll('.kit')) k.classList.remove('joy', 'doze', 'sad'); } live(); }
  calm.addEventListener?.('change', () => set(choice));
  document.addEventListener('visibilitychange', live);
  document.addEventListener('pointerdown', stir, { capture: true, passive: true });
  return { off, go, set, clear, spot, X, SOFT, BAD, draw, rub, look, blink, joy, hop, love, found, sweep, miss, mouse, deal, cheer, confetti, gloom, bump, count, tool, rise };
})();
