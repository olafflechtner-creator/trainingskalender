// Baut die Trainingskalender-App (PC und Handy) in den Ordner docs/.
// Quelle bleiben ../trainingskalender.html (Plan) und ../plan_tage.json (Kohlenhydrat-Tipps).
// Aufruf: node build.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const here = __dirname;
const root = path.join(here, '..');
const out = path.join(here, 'docs');
fs.mkdirSync(out, { recursive: true });

// 1. Plan-Code aus dem bisherigen Kalender übernehmen
const html = fs.readFileSync(path.join(root, 'trainingskalender.html'), 'utf8');
const a = html.indexOf('var Z=');
const b = html.indexOf('var sel=null');
if (a < 0 || b < 0) throw new Error('Plan-Script in trainingskalender.html nicht gefunden');
const planCode = html.slice(a, b).trim();

// 2. Kohlenhydrat-Tipps pro Tag
const tageFile = path.join(root, 'plan_tage.json');
const tage = JSON.parse(fs.readFileSync(tageFile, 'utf8')).tage;
const kh = {};
tage.forEach((d) => { kh[d.datum] = d.kh; });
if (fs.statSync(tageFile).mtimeMs < fs.statSync(path.join(root, 'trainingskalender.html')).mtimeMs - 60000) {
  console.warn('Hinweis: plan_tage.json ist älter als trainingskalender.html. Erst "node plan_export.js" im Ordner Trainingsplan laufen lassen.');
}

// 3. App-Seite zusammensetzen
const tpl = fs.readFileSync(path.join(here, 'vorlage.html'), 'utf8');
if (!tpl.includes('/*@@PLAN@@*/') || !tpl.includes('/*@@KH@@*/{}')) throw new Error('Platzhalter in vorlage.html fehlen');
const page = tpl.replace('/*@@PLAN@@*/', () => planCode).replace('/*@@KH@@*/{}', () => JSON.stringify(kh));
fs.writeFileSync(path.join(out, 'index.html'), page);

// 4. Manifest
const manifest = {
  name: 'Trainingskalender',
  short_name: 'Training',
  description: 'Trainingsplan bis zur Salzkammergut Trophy am 17.07.2027',
  lang: 'de',
  start_url: './',
  scope: './',
  display: 'standalone',
  background_color: '#ffffff',
  theme_color: '#185FA5',
  icons: [
    { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
fs.writeFileSync(path.join(out, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2));

// 5. Icons: Kalenderblatt mit Leistungsprofil (Intervalle) auf blauem Grund
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const x of buf) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const inRR = (x, y, x0, y0, x1, y1, r) => {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.max(x0 + r, Math.min(x1 - r, x)), cy = Math.max(y0 + r, Math.min(y1 - r, y));
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
};
const BG = hex('#185FA5'), WHITE = hex('#FFFFFF'), HEAD = hex('#D7E6F6'), RING = hex('#0C3B69'), Z2 = hex('#378ADD'), Z4 = hex('#BA7517');
const BARS = [[0.06, 0.10, Z2], [0.06, 0.22, Z4], [0.04, 0.08, Z2], [0.06, 0.22, Z4], [0.04, 0.08, Z2], [0.06, 0.22, Z4], [0.06, 0.10, Z2]];
function glyph(x, y) {
  if (inRR(x, y, 0.35, 0.22, 0.39, 0.33, 0.02) || inRR(x, y, 0.61, 0.22, 0.65, 0.33, 0.02)) return RING;
  if (!inRR(x, y, 0.25, 0.28, 0.75, 0.74, 0.05)) return null;
  if (y < 0.38) return HEAD;
  let bx = 0.31;
  for (const [w, h, c] of BARS) { if (x >= bx && x < bx + w && y <= 0.68 && y >= 0.68 - h) return c; bx += w; }
  return WHITE;
}
function icon(size, { rounded, scale }) {
  const ss = 4, row = size * 4 + 1, raw = Buffer.alloc(row * size);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, bl = 0, al = 0;
      for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
        const u = (px + (sx + 0.5) / ss) / size, v = (py + (sy + 0.5) / ss) / size;
        if (rounded && !inRR(u, v, 0, 0, 1, 1, 0.22)) continue;
        const c = glyph((u - 0.5) / scale + 0.5, (v - 0.5) / scale + 0.5) || BG;
        r += c[0]; g += c[1]; bl += c[2]; al++;
      }
      const o = py * row + 1 + px * 4;
      if (al) { raw[o] = Math.round(r / al); raw[o + 1] = Math.round(g / al); raw[o + 2] = Math.round(bl / al); }
      raw[o + 3] = Math.round((al / (ss * ss)) * 255);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
fs.writeFileSync(path.join(out, 'icon-192.png'), icon(192, { rounded: true, scale: 1.3 }));
fs.writeFileSync(path.join(out, 'icon-512.png'), icon(512, { rounded: true, scale: 1.3 }));
fs.writeFileSync(path.join(out, 'icon-maskable-512.png'), icon(512, { rounded: false, scale: 1.0 }));
fs.writeFileSync(path.join(out, 'apple-touch-icon.png'), icon(180, { rounded: false, scale: 1.2 }));

// 6. Service Worker (Offline-Modus). Version ändert sich mit dem Inhalt, damit Updates ankommen.
const files = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
const hash = crypto.createHash('sha1');
files.forEach((f) => hash.update(fs.readFileSync(path.join(out, f))));
const version = hash.digest('hex').slice(0, 10);
const sw = `// Automatisch erzeugt von build.js
const V = 'tk-${version}';
const FILES = ['./', ${files.map((f) => `'./${f}'`).join(', ')}];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Seite: erst Netz (neuester Plan), nach 3 s oder offline aus dem Speicher. Rest: aus dem Speicher.
function page(req) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (r) => { if (!done && r) { done = true; resolve(r); } };
    const cached = () => caches.match('./index.html');
    const t = setTimeout(() => cached().then(finish), 3000);
    fetch(req).then((res) => {
      if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put('./index.html', cp)); }
      clearTimeout(t); finish(res);
    }).catch(() => cached().then((m) => finish(m || Response.error())));
  });
}
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(page(r)); return; }
  e.respondWith(caches.match(r).then((m) => m || fetch(r)));
});
`;
fs.writeFileSync(path.join(out, 'sw.js'), sw);
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log('OK: docs/ gebaut, Version ' + version + ', ' + Object.keys(kh).length + ' Tage mit Kohlenhydrat-Tipps');
