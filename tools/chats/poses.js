// Une ligne par image de la planche ; les angles sont en radians.
const L = { yaw: -.30, roll: .085, pitch: .02, gaze: [-.34, 0] }, D = { yaw: .30, roll: -.085, pitch: .02, gaze: [.34, 0] }, mix = (a, b, t, o) => { const r = {}; for (const k of ['yaw', 'roll', 'pitch', 'ears', 'sad', 'mo', 'joy']) r[k] = (a[k] || 0) * (1 - t) + (b[k] || 0) * t; const g = a.gaze || [0, 0], h = b.gaze || [0, 0]; r.gaze = [g[0] * (1 - t) + h[0] * t, g[1] * (1 - t) + h[1] * t]; return { ...r, ...o }; };
const F = {}, S = { ears: 1, sad: 1, mo: .55, pitch: .06, roll: 0 }, Z = { ears: 1, sad: .6, pitch: .15, lid: 1 };
module.exports = [F, mix(F, L, .15, { lid: .55 }), mix(F, L, .5, { lid: 1 }), mix(F, L, .88, { lid: .45 }), L,            // 0-4 : face, vers la gauche
  mix(L, D, .1, { lid: .55 }), mix(L, D, .35, { lid: 1 }), mix(L, D, .65, { lid: 1 }), mix(L, D, .92, { lid: .45 }), D,    // 5-9 : de gauche à droite
  mix(D, F, .15, { lid: .55 }), mix(D, F, .5, { lid: 1 }), mix(D, F, .9, { lid: .45 }),                                       // 10-12 : retour de face
  { lid: .5 }, { lid: 1 },                                                                                                    // 13-14 : clignement
  { roll: .06, lidR: .5, joy: .5 }, { roll: .13, yaw: -.06, lidR: 1, joy: 1 }, { roll: .05, mo: .5, joy: .6 },              // 15-17 : trouvé, clin d'œil, sourire
  { lid: .5, joy: .7 }, { lid: 1, joy: 1 },                                                                                   // 18-19 : content, yeux fermés
  { mo: .35 }, mix({ mo: .5 }, S, .3), mix({ mo: .6 }, S, .7), S,              // 20-23 : surprise, oreilles qui tombent
  { ...Z, lid: .7 }, Z, { ...Z, yaw: -.18, roll: .05 }, { ...Z, yaw: -.36, roll: .10 }, { ...Z, yaw: .18, roll: -.05 }, { ...Z, yaw: .36, roll: -.10 }];   // 24-29 : « non » de la tête
