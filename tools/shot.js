const { chromium, devices } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(process.env.ROOT || path.join(__dirname, '../src')), T = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
// real : le vrai parcours ; sinon les grilles fixes de test/grilles.js.
module.exports.serve = (real = true) => new Promise(ok => { const s = http.createServer((q, r) => { const u = q.url.split('?')[0], f = !real && u === '/levels.js' ? path.join(__dirname, '../test/grilles.js') : path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'text/plain' }); r.end(b); }); }).listen(0, () => ok(s)); });
module.exports.url = s => `http://localhost:${s.address().port}/`;
