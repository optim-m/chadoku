// Dessins du jeu : dix chats, le poisson, l'arête et les icônes, en symboles SVG réutilisables.
// Un chat existe sous deux formes : figé (symbole catN) et vivant (Art.kit), fait de couches que l'on déplace
// une à une. Safari n'anime pas l'intérieur d'un <use> : on ne bouge donc que des couches entières.
const CATS = [
  { name: 'Flocon',    base: '#FFFDF8', ear: '#FFFDF8', iris: '#4FA6E0', iris2: '#E9A02E', muzzle: '#FFF3EC' },
  { name: 'Réglisse',  base: '#3E3543', ear: '#3E3543', iris: '#F6CF4A', muzzle: '#5A4F60', night: true, dark: 3 },
  { name: 'Ardoise',   base: '#8B99AC', ear: '#77859C', iris: '#F0A23A', muzzle: '#B6C0CD' },
  { name: 'Abricot',   base: '#F6A652', ear: '#E9923C', iris: '#62AE45', muzzle: '#FFF1DE', mark: 'tabby', markColor: '#CC7124' },
  { name: 'Confetti',  base: '#FFF9F0', ear: '#EE9A4A', earR: '#4A3D42', iris: '#78BA57', muzzle: '#FFFFFF', mark: 'calico' },
  { name: 'Siam',      base: '#F8E9D3', ear: '#5C4038', iris: '#3F92DB', muzzle: '#7A574B', mark: 'mask', night: true, dark: 3 },
  { name: 'Biscotte',  base: '#F5CDBB', ear: '#EDB9A4', iris: '#4FB3A3', muzzle: '#FBE1D5', mark: 'sphynx' },
  { name: 'Moustache', base: '#B0957B', ear: '#977C62', iris: '#C6D34B', muzzle: '#F3E6D6', mark: 'tabby', markColor: '#5D4636' },
  { name: 'Domino',    base: '#453A44', ear: '#453A44', earR: '#F0A04B', iris: '#F4CE53', muzzle: '#FFF4E8', mark: 'split', dark: 1 },
  { name: 'Pirate',    base: '#FFFBF4', ear: '#FFFBF4', earR: '#453A44', iris: '#62A854', muzzle: '#FFF1EA', mark: 'patch', dark: 2 }
];   // dark : œil gauche (1), œil droit (2) ou les deux (3) sur un pelage sombre ; night : museau sombre

const Art = (() => {
  const HEAD = 'M50 25C72 25 89 38 89 59C89 80 72 91 50 91C28 91 11 80 11 59C11 38 28 25 50 25Z';
  const EL = 'M13 54L12 17Q12 8 20 12L48 29Z', ER = 'M87 54L88 17Q88 8 80 12L52 29Z';
  const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const marks = {
    tabby: c => `<g fill="none" stroke="${c.markColor}" stroke-width="5" stroke-linecap="round"><path d="M50 24v13M39 25q0 6 3 10M61 25q0 6-3 10M10 58q6 0 9 2M12 70q5-1 9 0M90 58q-6 0-9 2M88 70q-5-1-9 0"/></g>`,
    calico: () => '<path d="M8 20H46Q50 38 40 48Q26 66 8 60Z" fill="#F0A052"/><path d="M96 20H60Q58 36 70 42Q80 60 96 56Z" fill="#4A3D42"/>',
    mask: () => '<ellipse cx="50" cy="69" rx="31" ry="27" fill="#6B4B41"/><path d="M42 50Q50 24 58 50Z" fill="#6B4B41"/>',
    sphynx: () => '<g fill="none" stroke="#D89A86" stroke-width="3" stroke-linecap="round"><path d="M38 31q12 5 24 0M41 37q9 4 18 0"/></g>',
    split: () => '<path d="M50 20H95V95H50Q46 70 50 58Q54 40 50 20Z" fill="#F2A552"/>',
    patch: () => '<path d="M54 22H94V60Q86 74 68 70Q52 64 54 44Z" fill="#4B3F4A"/>'
  };
  const CX = [32.5, 67.5], lash = (c, i) => c.dark & (i ? 2 : 1) ? '#F8E9E1' : '#2E2129';
  const rim = d => `<path d="${d}" fill="#fff" stroke="#fff" stroke-width="8" stroke-linejoin="round"/>`;
  const MOUTH = '<path d="M42.5 78Q50 81.5 57.5 78Q57 90 50 90Q43 90 42.5 78Z" fill="#8E2F3E"/>';
  const part = {                      // couches, de l'arrière vers l'avant
    el: c => rim(EL) + `<path d="${EL}" fill="${c.ear}"/><path d="M19 42L18.5 23Q19 18 23 21L37 30Z" fill="#F7A9AE"/>`,
    er: c => rim(ER) + `<path d="${ER}" fill="${c.earR || c.ear}"/><path d="M81 42L81.5 23Q81 18 77 21L63 30Z" fill="#EE9BA3"/>`,
    bk: () => rim(HEAD),
    hd: c => `<path d="${HEAD}" fill="${c.base}"/><g clip-path="url(#headclip)">${c.mark ? marks[c.mark](c) : ''}<path d="${HEAD}" fill="url(#volume)"/><ellipse cx="33" cy="32" rx="17" ry="5.5" transform="rotate(-22 33 32)" fill="#fff" opacity=".28"/></g>`,
    mz: c => `<g fill="none" stroke="${c.night ? '#fff' : '#5B3A40'}" stroke-width="1.5" stroke-linecap="round" opacity=".42"><path d="M29 73L10 69M29 77L11 80M71 73L90 69M71 77L89 80"/></g>
      <ellipse cx="21" cy="71" rx="6.5" ry="4.2" fill="#F58B95" opacity=".5"/><ellipse cx="79" cy="71" rx="6.5" ry="4.2" fill="#F58B95" opacity=".5"/>
      <g fill="${mix(c.muzzle, '#6B2F45', .14)}"><ellipse cx="42.5" cy="76.2" rx="11" ry="8.5"/><ellipse cx="57.5" cy="76.2" rx="11" ry="8.5"/></g><g fill="${c.muzzle}"><ellipse cx="42.5" cy="75" rx="11" ry="8"/><ellipse cx="57.5" cy="75" rx="11" ry="8"/></g>
      <path d="M44 68.5Q50 65.5 56 68.5Q54.5 74.5 50 75Q45.5 74.5 44 68.5Z" fill="#EE7F8B"/><ellipse cx="48" cy="69.5" rx="2" ry="1" fill="#fff" opacity=".55"/>
      <path d="M50 75v2.5M50 77.5q-4.5 5-9.5 1.2M50 77.5q4.5 5 9.5 1.2" fill="none" stroke="${c.night ? '#F6E3DA' : '#5B3A40'}" stroke-width="2.3" stroke-linecap="round"/>`,
    wh: () => CX.map(x => `<ellipse cx="${x}" cy="54" rx="14" ry="14.8" fill="#4A1F35" opacity=".2"/><ellipse cx="${x}" cy="54" rx="12.8" ry="13.6" fill="#fff"/>`).join(''),
    ir: c => CX.map((x, i) => { const k = i && c.iris2 || c.iris; return `<circle cx="${x}" cy="54.5" r="9.2" fill="${mix(k, '#2A1020', .35)}"/><circle cx="${x}" cy="55" r="8.2" fill="${k}"/><ellipse cx="${x}" cy="54.5" rx="5.8" ry="6.8" fill="#1F161D"/><circle cx="${x - 3.2}" cy="50.5" r="3.1" fill="#fff"/><circle cx="${x + 3}" cy="58" r="1.5" fill="#fff" opacity=".8"/>`; }).join(''),
    jo: c => CX.map((x, i) => `<path d="M${x - 10} 58q10-14 20 0" fill="none" stroke="${lash(c, i)}" stroke-width="4.5" stroke-linecap="round"/>`).join('') + MOUTH + '<path d="M45 85.5Q50 82 55 85.5Q53.5 90 50 90Q46.500 90 45 85.5Z" fill="#F58B95"/>',
    zz: c => CX.map((x, i) => `<path d="M${x - 9.5} 55q9.5 8 19 0" fill="none" stroke="${lash(c, i)}" stroke-width="4" stroke-linecap="round"/>`).join('')
  };
  const still = (c, face) => part.el(c) + part.er(c) + part.bk() + part.hd(c) + part.mz(c) + (face || part.wh() + part.ir(c));
  const wink = c => `<g clip-path="url(#halfr)">${part.wh()}${part.ir(c)}</g><g clip-path="url(#halfl)">${part.jo(c)}</g>${MOUTH}<path d="M45 83Q50 80.5 55 83V89Q55 95 50 95Q45 95 45 89Z" fill="#F58B95"/>`;
  const sym = (id, body) => `<symbol id="${id}" viewBox="0 0 100 100">${body}</symbol>`;
  const sprite = `<svg style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true"><defs><clipPath id="headclip"><path d="${HEAD}"/></clipPath><clipPath id="halfl"><path d="M0 0H50V72H0Z"/></clipPath><clipPath id="halfr"><path d="M50 0H100V100H50Z"/></clipPath>
    <radialGradient id="volume" cx=".42" cy=".3" r=".78"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#4A1F35" stop-opacity="0"/><stop offset="1" stop-color="#4A1F35" stop-opacity=".34"/></radialGradient></defs>
    ${sym('k-bk', part.bk())}${sym('k-wh', part.wh())}${CATS.map((c, i) => sym('cat' + i, still(c)) + ['el', 'er', 'hd', 'mz', 'ir', 'jo', 'zz'].map(p => sym(`k${i}-${p}`, part[p](c))).join('')).join('')}${sym('catwink', still(CATS[3], wink(CATS[3])))}
    <symbol id="sil" viewBox="0 0 100 100"><path d="${HEAD}"/><path d="${EL}"/><path d="${ER}"/></symbol>
    <symbol id="x" viewBox="0 0 24 24"><path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"/></symbol>
    <symbol id="fish" viewBox="0 0 64 44"><path d="M42 22L58 8Q62 6 61 11Q57 22 61 33Q62 38 58 36Z" fill="#E77F2E"/><path d="M4 23Q12 6 28 6Q42 7 47 22Q42 37 28 38Q12 39 4 23Z" fill="#F9A63F"/><path d="M4 23Q12 39 28 38Q42 37 47 22Q40 30 27 31Q12 31 4 23Z" fill="#E98A2E"/><path d="M22 7Q30-1 38 8Z" fill="#E77F2E"/><path d="M27 15q5 6 0 13M35 15q4 6 0 13" fill="none" stroke="#D9731F" stroke-width="2.4" stroke-linecap="round"/><circle cx="15" cy="19" r="4.2" fill="#fff"/><circle cx="14.5" cy="19.5" r="2.3" fill="#3A2530"/></symbol>
    <symbol id="bone" viewBox="0 0 64 44"><g fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 22H54M28 14v16M36 12v20M44 15v14M54 22l6-9M54 22l6 9"/><path d="M18 11Q4 14 4 22Q4 30 18 33Q23 22 18 11Z"/></g><circle cx="12" cy="19" r="2.2" fill="currentColor"/></symbol>
    <symbol id="bulb" viewBox="0 0 64 64"><path d="M32 5C19 5 11 14 11 26C11 34 16 38 20 43Q22 46 22 49H42Q42 46 44 43C48 38 53 34 53 26C53 14 45 5 32 5Z" fill="#FFC83D"/><path d="M53 26C53 14 45 5 36 5Q48 14 44 28Q41 38 34 49H42Q42 46 44 43C48 38 53 34 53 26Z" fill="#F0A728"/><path d="M19 23Q20 14 28 12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M27 48V34L23 28M37 48V34L41 28M27 34H37" fill="none" stroke="#C9751B" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M23 50H41V55Q41 60 36 60H28Q23 60 23 55Z" fill="#8A6FC4"/><path d="M23 54.500H41" stroke="#6A51A3" stroke-width="2.4"/></symbol>
    <symbol id="mouse" viewBox="0 0 100 100"><circle cx="21" cy="30" r="19" fill="#93919F"/><circle cx="79" cy="30" r="19" fill="#93919F"/><circle cx="21" cy="30" r="12" fill="#F5A5AA"/><circle cx="79" cy="30" r="12" fill="#E8929B"/><path d="M50 22C72 22 82 40 82 56C82 76 66 90 50 90C34 90 18 76 18 56C18 40 28 22 50 22Z" fill="#B4B2BF"/><path d="M82 56C82 76 66 90 50 90C40 90 30 85 24 77C52 86 74 66 74 36Q82 45 82 56Z" fill="#93919F" opacity=".6"/><circle cx="36" cy="52" r="7.5" fill="#2C2229"/><circle cx="64" cy="52" r="7.5" fill="#2C2229"/><circle cx="33.5" cy="49.5" r="2.6" fill="#fff"/><circle cx="61.5" cy="49.5" r="2.6" fill="#fff"/><ellipse cx="50" cy="68" rx="6.5" ry="5" fill="#EE7F8B"/><path d="M46 75h8v7q-4 2-8 0Z" fill="#fff"/></symbol>
    <symbol id="undo" viewBox="0 0 64 64"><path d="M24 10L8 25L24 40V31H36Q47 31 47 41Q47 50 36 50H28" fill="none" stroke="#2F93CF" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 10L8 25L24 40V31H36Q47 31 47 41Q47 50 36 50H28" fill="none" stroke="#59BDF0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" transform="translate(-1 -1.5)"/></symbol>
    <symbol id="i-back" viewBox="0 0 24 24"><path d="M20 12H5M11 5.500L4.5 12L11 18.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></symbol>
    <symbol id="i-gear" viewBox="0 0 24 24"><g fill="none" stroke="currentColor"><circle cx="12" cy="12" r="5.6" stroke-width="4"/><path stroke-width="3.6" d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4M4.6 4.6l2.8 2.8M16.6 16.6l2.8 2.8M4.6 19.4l2.8-2.8M16.6 7.4l2.8-2.8"/></g></symbol>
    <symbol id="g-m" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.500" y="3.500" width="7" height="10" rx="2"/><rect x="14" y="3.500" width="6.500" height="5" rx="2"/><rect x="14" y="12" width="6.500" height="8.500" rx="2"/><rect x="3.500" y="17" width="7" height="3.500" rx="1.700"/></g></symbol>
    <symbol id="g-r" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6H17Q21 6 21 9.500Q21 13 17 13H7Q3 13 3 16.500Q3 20 7 20H21"/></g></symbol>
    <symbol id="g-o" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.500"/><circle cx="9" cy="9.500" r="1.200"/><circle cx="15.500" cy="12" r="1.200"/><circle cx="10" cy="15.500" r="1.200"/></g></symbol>
    <symbol id="g-g" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10L18 4Q21 6 21 10V20H3Z"/><circle cx="8.500" cy="15" r="1.800"/><circle cx="15.500" cy="12" r="1.200"/></g></symbol>
    <symbol id="g-t" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12A8 8 0 0 1 18 6.500M18 2.500V6.500H14M20 12A8 8 0 0 1 6 17.500M6 21.500V17.500H10"/></g></symbol>
    <symbol id="g-d" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20L5 15L16 4Q18 2.500 20 4.500Q21.500 6.500 20 8L9 19Z"/></g></symbol>
    <symbol id="draft" viewBox="0 0 64 64"><path d="M10 54L14 40L43 11Q48 7 53 12Q58 17 53 22L24 50Z" fill="#FFC83D"/><path d="M24 50L53 22Q58 17 53 12L48.500 16.500L19 45Z" fill="#F0A728"/><path d="M10 54L14 40L24 50Z" fill="#F8E0C0"/><path d="M10 54L11.800 47.500L16.500 52.200Z" fill="#4A3D42"/><path d="M39 15L49 25L53 22Q58 17 53 12Q48 7 43 11Z" fill="#F0828C"/></symbol>
    <symbol id="paw" viewBox="0 0 24 24"><path d="M12 12.500c3 0 5.5 3 5.5 5.3 0 2-1.7 2.7-3 2.4-1-.2-1.6-.4-2.5-.4s-1.5.2-2.5.4c-1.3.3-3-.4-3-2.4 0-2.3 2.5-5.3 5.5-5.300Z"/><ellipse cx="4.6" cy="11.5" rx="2" ry="2.7"/><ellipse cx="9" cy="6.8" rx="2.1" ry="3"/><ellipse cx="15" cy="6.8" rx="2.1" ry="3"/><ellipse cx="19.4" cy="11.5" rx="2" ry="2.7"/></symbol>
  </svg>`;
  const use = (id, cls = '') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
  const kit = i => `<span class="kit" aria-hidden="true">${use(`k${i}-el`, 'el')}${use(`k${i}-er`, 'er')}${use('k-bk')}${use(`k${i}-hd`)}<span class="fc">${use(`k${i}-mz`)}<span class="ey">${use('k-wh')}${use(`k${i}-ir`, 'ir')}</span>${use(`k${i}-jo`, 'jo')}${use(`k${i}-zz`, 'zz')}</span></span>`;
  return { sprite, use, kit };
})();
