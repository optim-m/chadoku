// Fabrique la version web autonome (dist/) à partir de src/ et web/. node tools/build-web.js
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { chromium } = require('playwright'), { tete } = require('./chats/dessin.js');
const R = path.join(__dirname, '..'), OUT = path.join(R, 'dist'), rd = f => fs.readFileSync(path.join(R, f));
(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
  for (const f of ['logic.js', 'levels.js', 'cats.js', 'fx.js', 'code.js', 'game.js']) fs.writeFileSync(path.join(OUT, f), rd('src/' + f));
  for (const f of fs.readdirSync(path.join(R, 'src')).filter(f => f.endsWith('.webp'))) fs.writeFileSync(path.join(OUT, f), rd('src/' + f));   // les chats, dessinés par tools/chats
  for (const f of ['app.js', 'fredoka.woff2', 'fredoka-OFL.txt']) fs.writeFileSync(path.join(OUT, f), rd('web/' + f));
  let h = rd('src/index.html').toString(); const sub = (a, b) => { if (h.split(a).length !== 2) throw 'attendu une fois : ' + a; h = h.replace(a, () => b); };
  sub(/<link rel="preconnect"[^>]*>\n<link rel="stylesheet"[^>]*>/.exec(h)[0], `<meta name="description" content="Trouve les chats cachés : un par couleur, un par ligne et par colonne, sans qu'ils se touchent.">
<meta name="robots" content="noindex">
<meta name="apple-mobile-web-app-title" content="Chadoku">
<meta property="og:title" content="Chadoku"><meta property="og:description" content="Trouve les chats cachés. 300 grilles, sans pub.">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-180.png?v=__VERSION__">`);
  sub('<meta name="theme-color" content="#F7F2EF">', '<meta name="theme-color" content="#F7F2EF" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#2A1C23" media="(prefers-color-scheme:dark)">');
  sub(/<meta name="claude:search"[^>]*>\n/.exec(h)[0], '');
  sub('<style>\n', '<style>\n@font-face{font-family:Fredoka;src:url(fredoka.woff2) format("woff2");font-weight:400 600;font-display:swap}\n#install{font-size:15px;line-height:1.35;max-width:36ch}#install b{font-weight:600;color:var(--ink)}\n@media(max-height:400px){#install{font-size:13px;line-height:1.25;max-width:none}#home .intro{gap:6px;padding-top:12px;padding-bottom:calc(8px + env(safe-area-inset-bottom))}}\n');
  sub(/  <label class="sw" id="rowTest">.*\n/.exec(h)[0], '');   // les aides illimitées ne servent qu'aux essais
  sub('  <claude-share class="share"></claude-share>\n', '');
  sub('<script src="game.js"></script>', '<script src="game.js"></script>\n<script src="app.js"></script>');
  sub('<html lang="fr">', '<html lang="fr" data-v="__VERSION__">');
  fs.writeFileSync(path.join(OUT, 'index.html'), h);
  fs.writeFileSync(path.join(OUT, 'manifest.webmanifest'), JSON.stringify({ name: 'Chadoku', short_name: 'Chadoku', lang: 'fr', id: './', start_url: './', scope: './', display: 'standalone', background_color: '#F7F2EF', theme_color: '#F7F2EF', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, null, 1));
  const b = await chromium.launch(); for (const [n, s, m] of [['icon-180', 180], ['icon-192', 192], ['icon-512', 512], ['icon-maskable', 512, '#m']]) { const p = await b.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 }); await p.goto('file://' + path.join(R, 'web/icon.html') + (m || '')); await p.evaluate(t => { document.querySelector('svg.c').innerHTML = t; }, tete(3)); const big = (await p.screenshot()).toString('base64'); if (s === 512) fs.writeFileSync(path.join(OUT, n + '.png'), Buffer.from(big, 'base64')); else fs.writeFileSync(path.join(OUT, n + '.png'), Buffer.from(await p.evaluate(async ([d, s]) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, s, s); return c.toDataURL('image/png').split(',')[1]; }, [big, s]), 'base64')); await p.close(); } await b.close();
  const files = fs.readdirSync(OUT).filter(f => !/OFL|index\.html/.test(f)).sort(), v = crypto.createHash('sha256'); for (const f of ['index.html', ...files]) v.update(fs.readFileSync(path.join(OUT, f)));
  const id = v.digest('hex').slice(0, 10), mark = (f, t) => fs.writeFileSync(path.join(OUT, f), t.toString().replaceAll('__VERSION__', id)); for (const f of ['index.html', 'app.js']) mark(f, fs.readFileSync(path.join(OUT, f)));
  const sri = f => 'sha256-' + crypto.createHash('sha256').update(fs.readFileSync(path.join(OUT, f))).digest('base64');
  mark('sw.js', rd('web/sw.js').toString().replace('__FILES__', JSON.stringify([['./', sri('index.html')], ...files.map(f => [f, sri(f)])])));
  // zip sans dossier racine : c'est ce qu'attend un dépôt par glisser-déposer
  require('child_process').execFileSync('python3', ['-c', "import zipfile,os\nz=zipfile.ZipFile('../chadoku-web.zip','w',zipfile.ZIP_DEFLATED)\n[z.write(f) for f in sorted(os.listdir('.'))]\nz.close()"], { cwd: OUT });
  // copie à la racine du dépôt, que sert GitHub Pages ; .nojekyll pour qu'elle soit servie telle quelle
  fs.cpSync(OUT, R, { recursive: true }); fs.writeFileSync(path.join(R, '.nojekyll'), '');
  console.log(fs.readdirSync(OUT).map(f => f + ' ' + fs.statSync(path.join(OUT, f)).size).join('\n'));
})();
