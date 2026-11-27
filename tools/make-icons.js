// Erzeugt icon-192.png und icon-512.png aus denselben Formen wie icon.svg – nur Node, keine Pakete.
// Aufruf: node tools/make-icons.js
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rot = (x, y, deg, cx, cy) => { // Punkt um (cx,cy) zurückdrehen = Form drehen
  const a = -deg * Math.PI / 180, dx = x - cx, dy = y - cy;
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
};
const inRRect = (x, y, rx, ry, w, h, r) => {
  const qx = Math.max(rx + r - x, 0, x - (rx + w - r)), qy = Math.max(ry + r - y, 0, y - (ry + h - r));
  return x >= rx && x <= rx + w && y >= ry && y <= ry + h && qx * qx + qy * qy <= r * r;
};
const inCap = (x, y, x1, x2, cy, r) => { const cx = Math.min(Math.max(x, x1), x2); return (x - cx) ** 2 + (y - cy) ** 2 <= r * r; };
const inCircle = (x, y, cx, cy, r) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
// Formen in Koordinaten 0..512 (wie icon.svg), von hinten nach vorne
function colorAt(x, y) {
  let c = '#1e6b4a';
  let [a, b] = rot(x, y, -10, 300, 230);
  if (inRRect(a, b, 232, 118, 150, 196, 16)) {
    c = '#e8b53a';
    if ([162, 194, 226].some(ly => inCap(a, b, 256, 358, ly, 4.5)) || inCap(a, b, 256, 326, 258, 4.5)) c = '#b9871f';
  }
  [a, b] = rot(x, y, 12, 214, 296);
  if (inRRect(a, b, 130, 212, 168, 168, 38)) {
    c = '#faf5e8';
    if ([[170, 252], [258, 252], [170, 340], [258, 340]].some(([px, py]) => inCircle(a, b, px, py, 15))) c = '#14402e';
    if (inCircle(a, b, 214, 296, 15)) c = '#b23e2a';
  }
  return hex(c);
}
function png(size) {
  const ss = 4, raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const acc = [0, 0, 0];
      for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
        const col = colorAt((x + (sx + 0.5) / ss) * 512 / size, (y + (sy + 0.5) / ss) * 512 / size);
        acc[0] += col[0]; acc[1] += col[1]; acc[2] += col[2];
      }
      acc.forEach((v, i) => raw[y * (size * 3 + 1) + 1 + x * 3 + i] = Math.round(v / (ss * ss)));
    }
  }
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const t = Buffer.concat([Buffer.from(type), data]), len = Buffer.alloc(4), cr = Buffer.alloc(4); len.writeUInt32BE(data.length); cr.writeUInt32BE(crc(t)); return Buffer.concat([len, t, cr]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const out = path.join(__dirname, '..');
for (const s of [192, 512]) fs.writeFileSync(path.join(out, `icon-${s}.png`), png(s));
// Selbstcheck: Hintergrund grün, Würfelmitte rot
const [r, g, b] = colorAt(214, 296), [r2] = colorAt(5, 5);
console.assert(r === 0xb2 && g === 0x3e && b === 0x2a && r2 === 0x1e, 'Icon-Farben falsch');
console.log('icon-192.png und icon-512.png geschrieben');
