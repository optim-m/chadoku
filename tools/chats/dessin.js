// Une tête de chat en SVG, dans un carré de 200 (= une case) : tete(pelage, pose). Dessin fait pour ce jeu : tête en
// galet, petites oreilles rondes, grands yeux sombres dans un halo clair, museau minuscule, contour brun fin.
// Les coordonnées « x,y » sont comptées depuis l'axe du visage ; tourner la tête les fait glisser comme sur une boule,
// et tout ce qui est posé dessus (rayures, yeux, museau) suit. Poses : poses.js.
const lerp = (a, b, t) => a + (b - a) * t, r1 = v => +v.toFixed(2), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mirror = d => d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${-x},${y}`);
// Demi-contour, du sommet du crâne au menton : d'un seul trait, l'oreille se fond dans la tête. Les points 3 à 10 sont l'oreille.
const TOUR = [[0, 40.5], [9, 40.5], [17, 41], [24, 42.3], [31, 43.5], [37, 28.5], [51.5, 28], [62, 27.6], [67.8, 37], [68.8, 50], [69.3, 58], [69.2, 65], [71.8, 72], [75.6, 82], [82.4, 101], [82.4, 118], [82.4, 150], [54, 174], [0, 174]];
const PLI = [0, 0, 0, 0, .6, 1, 1, 1, 1, .85, .55, .2];   // part de chaque point quand l'oreille se couche
const INNER = [[41.5, 53], [43.5, 47], [47.5, 41.5], [52, 40], [57.5, 38.5], [60.5, 43.5], [60.8, 50], [61, 56], [60, 61], [57.5, 64], [55.5, 66], [53, 65], [50.5, 62.3], [47.5, 59], [40, 57.5], [41.5, 53]];
const top3 = c => ['M-5.500,38L5.500,38C6.500,50 5.500,60 3.500,65C2,69 -2,69 -3.500,65C-5.500,60 -6.500,50 -5.500,38Z', 'M12.500,38L23.500,38C23.500,48 21.500,55 18.500,59.500C16,63 12.500,61.500 11.800,57.500C11,52 11.500,45 12.500,38Z', 'M-12.500,38L-23.500,38C-23.500,48 -21.500,55 -18.500,59.500C-16,63 -12.500,61.500 -11.800,57.500C-11,52 -11.500,45 -12.500,38Z'].map(d => [d, c]);
const side2 = c => ['M92,97C80,96 71,97.500 65,100C61,102 61,105.500 65,107C72,109.500 81,110 92,109Z', 'M92,117C81,115.500 74,117 69,119.500C65.500,121.500 66,125 69.500,126C76,128 83,128 92,127Z'].flatMap(d => [[d, c], [mirror(d), c]]);
const LISTE = 'M0,52C6,52 8.500,60 10,72C12,90 18,102 27,112L20,128L-20,128L-27,112C-18,102 -12,90 -10,72C-8.500,60 -6,52 0,52Z';   // trait blanc du front, sur le noir et blanc
const ROUX = ['#FDC167', '#F8AB4B'], NOIR = ['#6A6070', '#524A5A'], CREME = '#FFF6E6', BLANC = '#FFFFFF', BRUN = '#7F4C2E', OMBRE = '#43353C';
// fur : [haut, bas] ; ears : [gauche, droite] ; low : bas du visage ; halo : tour des yeux ; line : contour ; marks : taches, avec leur couleur
const PELAGES = [
  { fur: ['#FFFFFF', '#FFF9F2'], low: BLANC, halo: '#FFFFFF', line: '#A98A80', inner: '#FBB3B3', marks: [] },
  { fur: NOIR, low: '#7A7082', halo: '#A79DB0', line: OMBRE, inner: '#D98F9A', marks: [], ink: '#2F2533' },
  { fur: ['#BCC1CF', '#A3A9BB'], low: '#FFFDFA', halo: '#FFFDFA', line: '#5C5663', inner: '#F6A9A9', marks: [...top3('#8A8FA3'), ...side2('#8A8FA3')] },
  { fur: ROUX, low: CREME, halo: CREME, line: BRUN, inner: '#F7A096', marks: [...top3('#E48A35'), ...side2('#E48A35')] },
  { fur: ['#FFFFFF', '#FFF9F2'], low: BLANC, halo: '#FFFFFF', line: BRUN, inner: '#F8A9A6', ears: [ROUX, NOIR], marks: [['M-100,20L-12,30C-12,52 -18,70 -30,80C-48,92 -70,92 -100,96Z', '#F9AA58'], ['M100,20L14,30C14,50 22,66 34,76C52,88 72,88 100,92Z', '#5B5262']] },
  { fur: ['#FFF3E0', '#FBE6CB'], low: '#FFF3E0', halo: '#FFF3E0', line: '#7A5546', inner: '#C98F88', ears: [['#94705F', '#7E5B4D'], ['#94705F', '#7E5B4D']], marks: [], mask: '#A57F6C' },
  { fur: ['#FFE9D0', '#FBD9B8'], low: '#FFFAF2', halo: '#FFFAF2', line: '#A5745A', inner: '#F8AEA6', marks: [...top3('#F2C49A'), ...side2('#F2C49A')] },
  { fur: ['#FFFFFF', '#FFF9F2'], low: BLANC, halo: '#FFFFFF', line: '#6B5560', inner: '#F8A9A6', ears: [null, NOIR], marks: [['M100,20L10,30C6,52 8,78 16,96C26,116 48,122 66,114C80,108 90,104 100,100Z', '#5B5262']], halo2: '#BDB3C4' },
  { fur: NOIR, low: BLANC, halo: '#FFFFFF', line: OMBRE, inner: '#EE9CA0', marks: [], white: 1 },
  { fur: ['#DCC3A2', '#C9A983'], low: '#FFF8EC', halo: '#FFF8EC', line: '#7B5A42', inner: '#EFA294', marks: [...top3('#8C6749'), ...side2('#8C6749')] }
];
const EARMASK = 'M20,20L80,10L90,74C78,74 70,70 62,66C52,61 40,62 27,52Z';   // oreille d'une autre couleur
let uid = 0;
function tete(k, u = {}) {
  const P = PELAGES[k], id = 't' + uid++, yaw = (u.yaw || 0) * .82, R = 96, dy = (u.pitch || 0) * 62, defs = [], out = [], LW = 2.8;
  const at = (x, y) => { const a = Math.asin(clamp(x / R, -1, 1)) + yaw * clamp(.3 + (y - 40) / 55, .3, 1); return [100 + (Math.abs(x) >= R ? x : R * Math.sin(clamp(a, -1.57, 1.57))), y + dy * (1 - Math.abs(y - 112) / 120)]; }, sq = x => { const a = Math.asin(clamp(x / R, -.99, .99)); return clamp(Math.cos(a + yaw) / Math.cos(a), .6, 1.25); };
  const path = (d, f) => d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => f(+x, +y).map(r1).join(' '));
  const lin = (c, y0, y1) => { const g = id + 'g' + defs.length; defs.push(`<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="0" y1="${y0}" x2="0" y2="${y1}"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient>`); return `url(#${g})`; };
  const rad = (stops, extra = '') => { const g = id + 'r' + defs.length; defs.push(`<radialGradient id="${g}" ${extra}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`); return `url(#${g})`; };
  const both = f => f(-1) + f(1), line = `stroke="${P.line}" stroke-width="${LW}" stroke-linejoin="round" stroke-linecap="round"`;
  // Contour : e couche les oreilles sur les côtés, en tournant leurs points autour de leur pied
  const e = u.ears || 0, fold = ([x, y], t = 1) => { const a = e * .52 * t, X = x - 48, Y = y - 60, q = 1 - e * .05 * t; return [48 + (X * Math.cos(a) - Y * Math.sin(a)) * q, 60 + (X * Math.sin(a) + Y * Math.cos(a)) * q + e * 6 * t]; };
  const place = s => ([x, y]) => [100 + yaw * (y < 70 ? -6 + (y - 28) * .28 : 6) + s * x * (y < 70 ? 1 - s * yaw * .12 : 1), y].map(r1).join(' ');
  const half = TOUR.map((p, i) => PLI[i] ? fold(p, PLI[i]) : p), all = [...half.map(place(1)), ...half.slice(0, -1).reverse().map(place(-1))], head = `M${all[0]}` + Array.from({ length: (all.length - 1) / 3 }, (_, i) => `C${all.slice(i * 3 + 1, i * 3 + 4).join(' ')}`).join('') + 'Z';
  const inner = s => { const p = INNER.map(q => place(s)(fold(q))); return `M${p[0]}` + [0, 1, 2, 3, 4].map(i => `C${p.slice(i * 3 + 1, i * 3 + 4).join(' ')}`).join('') + 'Z'; };
  // Tête, taches, bas du visage clair
  defs.push(`<clipPath id="${id}h"><path d="${head}"/></clipPath>`); const skin = lin(P.fur, 36, 150);
  out.push(`<path d="${head}" fill="${skin}"/>`);
  out.push(`<g clip-path="url(#${id}h)">`);
  if (P.white) out.push(`<path d="${path(LISTE, at)}" fill="${P.low}"/>`);
  out.push(both(s => P.ears?.[s < 0 ? 0 : 1] ? `<path d="${path(s < 0 ? mirror(EARMASK) : EARMASK, (x, y) => [100 + x, y])}" fill="${lin(P.ears[s < 0 ? 0 : 1], 28, 80)}"/>` : ''));
  out.push(P.marks.map(([d, c]) => `<path d="${path(d, at)}" fill="${c}"/>`).join(''));
  out.push([[-29, 149, 53, 43], [29, 149, 53, 43], [0, 160, 78, 38], [0, 120, 32, 17]].map(([x, y, a, b], i) => { const [X, Y] = at(x, y); return `<ellipse cx="${r1(X)}" cy="${r1(Y)}" rx="${a}" ry="${b}" fill="${rad([[0, P.low, 1], [i < 3 ? .8 : .7, P.low, 1], [1, P.low, 0]])}"/>`; }).join(''));
  out.push(`<ellipse cx="100" cy="186" rx="86" ry="26" fill="${rad([[0, '#C98F78', .22], [1, '#C98F78', 0]])}"/></g>`);
  out.push(both(s => `<path d="${inner(s)}" fill="${P.inner}"/>`), `<path d="${head}" fill="none" ${line}/>`);
  // Yeux : un halo clair, puis l'œil sombre et ses reflets
  const g = u.gaze || [0, 0], big = 1 + (u.wide || 0) * .1, joy = u.joy || 0, sad = u.sad || 0, eye = id + 'o'; defs.push(`<radialGradient id="${eye}" cx=".52" cy=".88" r=".84"><stop offset="0" stop-color="#A4633A"/><stop offset=".34" stop-color="#6E3C25"/><stop offset=".7" stop-color="#44261B"/><stop offset="1" stop-color="#351D16"/></radialGradient>`);
  const EX = 31.8, EY = 106;
  out.push(both(s => { const l = clamp(s > 0 && u.lidR !== undefined ? u.lidR : u.lid || 0, 0, 1), [x, y] = at(s * EX, EY), w = sq(s * EX), i = s + 1, c = s > 0 && P.halo2 || P.halo, o = l > .8 && (P.ink || s > 0 && P.halo2) ? .5 : 1;
    const halo = `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1((l > .8 ? 20 : 23.5) * w)}" ry="${l > .8 ? 17 : 24}" fill="${rad([[0, c, o], [P.white ? .8 : .72, c, o], [1, c, 0]])}"/>`;
    if (l > .8) { const up = joy > .3; return halo + `<path transform="translate(${r1(x)} ${r1(y + (up ? 3 : 2))}) scale(${r1(w)} 1) rotate(${r1(s * sad * 12)})" d="${up ? 'M-13.500 5.500C-9 -5.500 9 -5.500 13.500 5.500' : 'M-13 -1Q0 9 13 -1'}" fill="none" stroke="#4A2A20" stroke-width="4.600" stroke-linecap="round"/>`; }
    // Paupière : l'œil s'aplatit d'un bloc, sans jamais couper l'iris (un œil à demi couvert a l'air fâché)
    const q = 1 - l * .68, brow = sad > .1 && l < .5 ? `<path transform="translate(${r1(x)} ${r1(y - 23.5)}) rotate(${r1(s * 17 * sad)})" d="M-5.500 .8Q0 -1.800 5.500 .8" fill="none" stroke="${P.line}" stroke-width="2.800" stroke-linecap="round" opacity="${r1(clamp(sad * 1.4, 0, 1))}"/>` : '';
    return halo + brow + `<g transform="translate(${r1(x + g[0] * 5)} ${r1(y + g[1] * 5 + l * 3)}) scale(${r1(w * big * (1 + l * .08))} ${r1(big * q)})"><ellipse rx="16.200" ry="16.900" fill="url(#${eye})"/><circle cx="${r1(-5 + g[0] * 5)}" cy="-6" r="5.800" fill="#fff"/><circle cx="${r1(6 + g[0] * 4)}" cy="6.500" r="2.700" fill="#fff" opacity=".9"/></g>`; }));
  if (P.mask) { const [x, y] = at(0, 119); out.push(`<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="24" ry="17" fill="${rad([[0, P.mask, .62], [.4, P.mask, .5], [1, P.mask, 0]])}"/>`); }
  // Joues, nez, bouche
  out.push(both(s => { const [x, y] = at(s * 50, 128.5); return `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(12.5 * sq(s * 50))}" ry="7.800" fill="${rad([[0, '#FF938F', .68], [.5, '#FF938F', .46], [1, '#FF938F', 0]])}"/>`; }));
  const [mx, ny] = at(0, 117), my = ny + 7.8, mo = u.mo || 0, ink = P.ink || '#7A4A38';
  if (mo > .05) { const h = 6 + mo * 22, m = joy > .3 ? 9.500 : 4.5 + mo * 2; out.push(joy > .3 ? `<g transform="translate(${r1(mx)} ${r1(my)}) scale(1 ${r1(h / 17)})"><path d="M-9 .5Q-4.500 4.500 0 0Q4.500 4.500 9 .5C10.500 11 5 17 0 17C-5 17 -10.500 11 -9 .5Z" fill="#9C4348"/><path d="M-6.200 12.500C-4 8.800 4 8.800 6.200 12.500C4.500 15.600 2 17 0 17C-2 17 -4.500 15.600 -6.200 12.500Z" fill="#FF98A0"/></g>` : `<ellipse cx="${r1(mx)}" cy="${r1(my + 3 + h * .4)}" rx="${r1(m * .8)}" ry="${r1(h * .44)}" fill="#A34850"/>`); }
  const w = 10 + joy, d = 4.4;
  out.push(sad > .5 ? (mo > .05 ? '' : `<path d="M${r1(mx - 7)} ${r1(my + 5)}Q${r1(mx)} ${r1(my - 2)} ${r1(mx + 7)} ${r1(my + 5)}" fill="none" stroke="${ink}" stroke-width="2.600" stroke-linecap="round"/>`) : mo > .05 && joy < .3 ? '' : `<path d="M${r1(mx - w)} ${r1(my)}C${r1(mx - w * .8)} ${r1(my + d * 1.35)} ${r1(mx - w * .12)} ${r1(my + d * 1.35)} ${r1(mx)} ${r1(my - .5)}C${r1(mx + w * .12)} ${r1(my + d * 1.35)} ${r1(mx + w * .8)} ${r1(my + d * 1.35)} ${r1(mx + w)} ${r1(my)}" fill="none" stroke="${ink}" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>`);
  out.push(`<path transform="translate(${r1(mx)} ${r1(ny)})" d="M-5 -2.500Q0 -4.600 5 -2.500Q5.400 .8 1.500 3.400Q0 4.300 -1.500 3.400Q-5.400 .8 -5 -2.500Z" fill="#E98A86"/>`);
  return `<defs>${defs.join('')}</defs><g transform="rotate(${r1((u.roll || 0) * 57.3)} 100 150)">${out.join('')}</g>`;
}
module.exports = { tete, PELAGES };
