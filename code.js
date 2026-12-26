// Code de sauvegarde : toute la progression en un seul mot de lettres et de chiffres, à garder dans Notes et à recoller.
// CHADO1, puis la longueur (2 signes), le contenu et son contrôle. Un code coupé ou modifié est reconnu et refusé.
// Le format est lu par les versions suivantes : pour le changer, passer à CHADO2 et continuer à lire CHADO1.
const Code = (() => {
  const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', AIDS = ['cat', 'bulb', 'mouse', 'undo'], FLAGS = ['sound', 'auto', 'pat', 'anim', 'asked'], THEMES = [undefined, 'day', 'night'], RND = 1e6;
  const crc = b => { let c = -1; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ~c >>> 0; };
  const digits = (n, len) => { let s = ''; for (; n > 0n; n /= 62n) s = ABC[Number(n % 62n)] + s; return s.padStart(len || 0, '0'); };
  const value = s => { let n = 0n; for (const c of s) n = n * 62n + BigInt(ABC.indexOf(c)); return n; };

  /* Un seul parcours pour écrire et pour lire, donc les deux sens ne peuvent pas diverger. En lecture, io ignore ce
     qu'on lui donne et rend ce qu'il lit. num : petits nombres sur peu de bits, par paquets de g. */
  const tools = bits => { const io = { bits, bit: v => !!bits(v ? 1 : 0, 1), num(v, g = 4) { v = v > 0 ? Math.floor(v) : 0; let out = 0, k = 1; for (; ;) { const low = bits(v % 2 ** g, g); out += low * k; k *= 2 ** g; v = Math.floor(v / 2 ** g); if (!bits(v ? 1 : 0, 1)) return out; if (k > 1e12) throw 0; } }, int: v => { const z = io.num(v < 0 ? -2 * v - 1 : 2 * v || 0); return z % 2 ? -(z + 1) / 2 : z / 2; } }; return io; };
  function walk(io, S, size, holes, now) {   // now : grilles du jeu qui lit
    const d = { grids: io.num(S.grids), day: io.num(S.day), cur: io.num(S.cur), done: {}, used: {}, rnd: {}, set: {} };
    for (let i = 1, top = io.num(Math.max(0, ...Object.keys(S.done || {}).map(Number))); i <= top; i++) {
      const x = S.done?.[i], k = x ? (x.s - 50 * x.f) / 100 : 0; if (!io.bit(x)) continue;
      if (io.bit(x && x.f === 3 && k === size(i))) { d.done[i] = { f: 3, s: 150 + 100 * size(i) }; continue; }   // sans faute ni aide, le cas courant
      const f = io.bits(x?.f, 2), q = io.bits(Number.isInteger(k) && k >= 0 && k < 15 ? k : 15, 4); d.done[i] = { f, s: q < 15 ? q * 100 + 50 * f : io.num(x?.s) };
    }
    for (const k of AIDS) d.used[k] = io.int(S.used?.[k]);
    const r = S.rnd || {}; d.rnd.w = [0, 1, 2, 3, 4, 5].map(i => io.num(r.w?.[i])); for (const k of ['s', 'best', 'pick']) d.rnd[k] = io.num(r[k]);
    const seen = [...new Set(r.seen || [])].sort((a, b) => a - b); d.rnd.seen = []; for (let i = 0, last = -1, n = io.num(seen.length); i < n; i++) d.rnd.seen.push(last += 1 + io.num(seen[i] - last - 1, 2));
    for (const k of FLAGS) { const v = io.bits([undefined, false, true].indexOf(S.set?.[k]), 2); if (v) d.set[k] = v === 2; }
    const m = THEMES[io.bits(Math.max(0, THEMES.indexOf(S.set?.theme)), 2)]; if (m) d.set.theme = m;
    if (now && now !== d.grids) return d;   // les grilles ont changé depuis : les parties en cours ne sont plus lisibles, le reste est gardé
    for (const [key, base] of [['game', 0], ['rg', RND]]) {   // parties en cours ; les trous se déduisent de la grille
      const g = S[key]; if (!io.bit(g)) continue; const no = base + io.num(g?.no - base), lives = io.bits(g?.lives, 2), score = io.num(g?.score), sec = io.num(Math.round((g?.ms || 0) / 1000));
      d[key] = { v: d.grids, no, st: holes(no).map((h, c) => h ? 4 : io.bits(g?.st[c], 2)), lives, score, ms: sec * 1000 };
    }
    /* Ajouts depuis la 1.4, à la fin et dans l'ordre : elle les ignore, et un code plus ancien s'arrête avant. */
    try { const v = io.bits([undefined, false, true].indexOf(S.set?.loud), 2); if (v) d.set.loud = v === 2; } catch { }
    return d;
  }
  function pack(S, size, holes) {
    const b = []; walk(tools((v = 0, n) => { v = Number(v) || 0; for (let i = n - 1; i >= 0; i--) b.push(v >> i & 1); return v; }), S, size, holes);
    while (b.length % 8) b.push(0); const bytes = []; for (let i = 0; i < b.length; i += 8) bytes.push(parseInt(b.slice(i, i + 8).join(''), 2));
    const c = crc(bytes); bytes.push(c >>> 24, c >>> 16 & 255, c >>> 8 & 255, c & 255);
    const body = digits(BigInt('0x01' + bytes.map(x => x.toString(16).padStart(2, '0')).join(''))); return 'CHADO1' + digits(BigInt(body.length), 2) + body;
  }
  /* Le texte peut contenir autre chose, des retours à la ligne ou plusieurs codes (une note où ils s'ajoutent) : on rend
     le plus récent, et à jour égal le plus avancé. error dit ce qui ne va pas, dans le seul code ou dans un des autres. */
  const wins = d => Object.keys(d.done).length + d.rnd.w.reduce((a, b) => a + b, 0);
  function read(text, size, holes, now) {
    let data = null, bad = ''; const t = String(text).replace(/[^0-9A-Za-z]+/g, ''), none = 'Ce texte ne contient pas de code. Il commence par CHADO1.';
    for (const m of t.matchAll(/CHADO(\d)/g)) {
      if (m[1] !== '1') { bad = 'Ce code vient d\'une version plus récente du jeu. Mets d\'abord le jeu à jour.'; continue; }
      const rest = t.slice(m.index + 6), n = rest.length > 1 ? Number(value(rest.slice(0, 2))) : 99, body = rest.slice(2, 2 + n);
      if (body.length < n) { bad = 'Il manque la fin du code. Copie-le en entier, du premier au dernier signe.'; continue; }
      try {
        const hex = value(body).toString(16), bytes = hex.slice(1).match(/../g).map(x => parseInt(x, 16)), sum = bytes.splice(-4); if (hex[0] !== '1' || hex.length % 2 === 0 || crc(bytes) !== sum.reduce((a, x) => a * 256 + x, 0)) throw 0;
        let at = 0; const d = walk(tools((_, n) => { let v = 0; while (n--) { if (at >= bytes.length * 8) throw 0; v = v * 2 + (bytes[at >> 3] >> 7 - (at++ & 7) & 1); } return v; }), {}, size, holes, now);
        if (!data || d.day > data.day || d.day === data.day && wins(d) >= wins(data)) data = d;
      } catch { bad = 'Ce code est abîmé : un signe a changé. Recopie-le depuis l\'original.'; }
    }
    return data ? { data, bad } : { error: bad || none };
  }
  return { pack, read, wins };
})();
if (typeof module === 'object') module.exports = Code;
