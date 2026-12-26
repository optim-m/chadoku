// Images des chats dans Chromium : sheet([[pose, pelage], …], colonnes, lignes, taille, fond) rend un PNG transparent.
const { chromium } = require('playwright'), { tete } = require('./dessin.js');
exports.open = async () => { const b = await chromium.launch(), p = await b.newPage(); return { b, sheet: async (list, w, h, z, bg) => { await p.setViewportSize({ width: w * z, height: h * z });
  await p.setContent(`<body style="margin:0;background:transparent"><div style="display:grid;grid-template-columns:repeat(${w},${z}px)">${list.map(([u, k], i) => `<svg viewBox="0 0 200 200" width="${z}" height="${z}" style="display:block;overflow:hidden${bg ? ';background:' + bg[i % bg.length] : ''}">${tete(k, u)}</svg>`).join('')}</div>`); return p.screenshot({ omitBackground: true }); } }; };
