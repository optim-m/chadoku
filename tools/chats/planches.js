// Fabrique les planches des chats : node tools/chats/planches.js [dossier]. Un dessin fait pour ce jeu (dessin.js), dix
// pelages, trente poses (poses.js). Une planche par chat, 6 × 5 images de 192 px, puis les dix visages et celui du bouton Révéler.
const R = require('./rendu.js'), P = require('./poses.js'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
(async () => { const out = path.resolve(process.argv[2] || path.join(__dirname, '../../src')), Z = 192, r = await R.open(), tmp = fs.mkdtempSync('/tmp/chats-'), W = 6, H = Math.ceil(P.length / W), ten = [...Array(10).keys()];
  const sheet = async (n, list, w, h, z) => { fs.writeFileSync(`${tmp}/${n}.png`, await r.sheet(list, w, h, z)); execFileSync('python3', ['-c', `from PIL import Image; Image.open('${tmp}/${n}.png').save('${out}/${n}.webp', quality=88, alpha_quality=95, method=6)`]); console.log(n, fs.statSync(`${out}/${n}.webp`).size); };
  for (const k of ten) await sheet('chat-' + k, P.map(u => [u, k]), W, H, Z);
  await sheet('chats', [...ten.map(k => [P[0], k]), [P[17], 8]], 11, 1, 128); await r.b.close(); fs.rmSync(tmp, { recursive: true }); })();
