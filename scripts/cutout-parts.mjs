#!/usr/bin/env node
// Cut a part photo out of a plain background, ready to sit on the breadboard map.
//
//   node scripts/cutout-parts.mjs <in> <out.png> [--rotate deg] [--crop x,y,w,h] [--tol 28] [--width 600 | --size WxH]
//                                 [--keep-bg] [--round r] [--no-trim]
//
// Flood-fills from every edge pixel through pixels close to the corner colour and makes them
// transparent, softens the cut edge by one pixel, then trims. Photos that already have a
// transparent background pass straight through. --keep-bg skips the cut (for photos on busy
// backgrounds, crop tightly to the part instead). --round r masks the result to a rounded
// rectangle, for a board cropped edge to edge out of a busy photo.
import sharp from 'sharp';

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};
const [input, output] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
if (!input || !output) {
  console.error('usage: cutout-parts.mjs <in> <out.png> [--tol 28] [--crop x,y,w,h] [--width 600] [--keep-bg]');
  process.exit(1);
}
const tol = Number(opt('tol', 28));
const width = Number(opt('width', 600));
const crop = opt('crop');

let img = sharp(input).rotate();
const rotate = Number(opt('rotate', 0));
if (rotate) img = sharp(await img.rotate(rotate).png().toBuffer());
if (crop) {
  const [left, top, w, h] = crop.split(',').map(Number);
  img = img.extract({ left, top, width: w, height: h });
}
const size = opt('size')?.split('x').map(Number);
const { data, info } = await img.resize(size ? { width: size[0], height: size[1], fit: 'fill' } : { width, withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;

if (!args.includes('--keep-bg')) {
  const px = (i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]];
  const corners = [0, W - 1, (H - 1) * W, H * W - 1].map(px);
  const bg = corners.map((c, k) => corners.reduce((s, c2) => s + c2[k], 0) / 4).slice(0, 3);
  const near = (i) => {
    const [r, g, b, a] = px(i);
    return a < 10 || Math.hypot(r - bg[0], g - bg[1], b - bg[2]) <= tol;
  };
  const seen = new Uint8Array(W * H);
  const stack = [];
  for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
  while (stack.length) {
    const i = stack.pop();
    if (seen[i] || !near(i)) continue;
    seen[i] = 1;
    const x = i % W, y = (i / W) | 0;
    if (x > 0) stack.push(i - 1);
    if (x < W - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - W);
    if (y < H - 1) stack.push(i + W);
  }
  for (let i = 0; i < W * H; i++) {
    if (seen[i]) { data[i * 4 + 3] = 0; continue; }
    // soften the edge: a kept pixel touching the background gets half alpha
    const x = i % W, y = (i / W) | 0;
    const edge = (x > 0 && seen[i - 1]) || (x < W - 1 && seen[i + 1]) || (y > 0 && seen[i - W]) || (y < H - 1 && seen[i + W]);
    if (edge) data[i * 4 + 3] = Math.min(data[i * 4 + 3], 140);
  }
}

const round = opt('round');
let out = sharp(data, { raw: { width: W, height: H, channels: 4 } });
if (round) {
  const mask = Buffer.from(`<svg width="${W}" height="${H}"><rect width="${W}" height="${H}" rx="${round}" fill="#fff"/></svg>`);
  out = sharp(await out.png().toBuffer()).composite([{ input: mask, blend: 'dest-in' }]);
}
await (args.includes('--no-trim') ? out : out.trim({ threshold: 1 })).png({ compressionLevel: 9 }).toFile(output);
const meta = await sharp(output).metadata();
console.log(`${output}: ${meta.width}×${meta.height}`);
