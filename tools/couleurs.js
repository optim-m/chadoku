// Mesure des couleurs : écart perçu (CIEDE2000), contraste, et vue d'un daltonien.
const lin = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92);
// matrices de Machado, Oliveira et Fernandes (2009), sévérité 1
const SIM = { normal: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], deutan: [[.367322, .860646, -.227968], [.280085, .672501, .047413], [-.01182, .04294, .968881]], protan: [[.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]] };
const lab = c => { const [r, g, b] = c.map(v => Math.min(1, Math.max(0, v))), f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, x = f((.4124 * r + .3576 * g + .1805 * b) / .95047), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
function de2000([L1, a1, b1], [L2, a2, b2]) {
  const R = Math.PI / 180, C = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2, G = .5 * (1 - Math.sqrt(C ** 7 / (C ** 7 + 25 ** 7))), A1 = a1 * (1 + G), A2 = a2 * (1 + G), c1 = Math.hypot(A1, b1), c2 = Math.hypot(A2, b2);
  const h = (b, a) => (Math.atan2(b, a) / R + 360) % 360, h1 = h(b1, A1), h2 = h(b2, A2), dL = L2 - L1, dC = c2 - c1; let dh = h2 - h1; if (dh > 180) dh -= 360; if (dh < -180) dh += 360;
  const dH = 2 * Math.sqrt(c1 * c2) * Math.sin(dh / 2 * R), Lm = (L1 + L2) / 2, Cm = (c1 + c2) / 2; let hm = (h1 + h2) / 2; if (Math.abs(h1 - h2) > 180) hm += hm < 180 ? 180 : -180;
  const T = 1 - .17 * Math.cos((hm - 30) * R) + .24 * Math.cos(2 * hm * R) + .32 * Math.cos((3 * hm + 6) * R) - .2 * Math.cos((4 * hm - 63) * R), SL = 1 + .015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), SC = 1 + .045 * Cm, SH = 1 + .015 * Cm * T;
  const RT = -2 * Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)) * Math.sin(60 * R * Math.exp(-(((hm - 275) / 25) ** 2)));
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * dC / SC * dH / SH);
}
const see = (h, k = 'normal') => { const v = lin(h); return lab(SIM[k].map(m => m[0] * v[0] + m[1] * v[1] + m[2] * v[2])); };
const light = h => { const v = lin(h); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
module.exports = { SIM, see, de2000, contrast };
