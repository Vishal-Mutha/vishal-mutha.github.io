// Generates a clean placeholder cover (board silhouette) for every work entry lacking one.
// Usage: node scripts/make-placeholder-covers.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const workDir = path.join(root, 'src/content/work');
const assetDir = path.join(root, 'src/assets/work');

function rng(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
}

function cover(slug, label) {
  const r = rng(slug);
  const W = 640, H = 480;
  const bw = 300 + Math.round(r() * 120), bh = 200 + Math.round(r() * 80);
  const bx = (W - bw) / 2, by = (H - bh) / 2;
  let parts = '';
  // one main IC
  const icw = 60 + r() * 30, icx = bx + bw * (0.3 + r() * 0.3), icy = by + bh * (0.3 + r() * 0.2);
  parts += `<rect x="${icx}" y="${icy}" width="${icw}" height="${icw}" rx="3" fill="none" stroke="#1c2a29" stroke-opacity=".55" stroke-width="1.5"/>`;
  for (let i = 0; i < 6; i++) {
    const t = icy + 8 + (i * (icw - 16)) / 5;
    parts += `<line x1="${icx - 6}" y1="${t}" x2="${icx}" y2="${t}" stroke="#b2602a" stroke-width="1.5"/><line x1="${icx + icw}" y1="${t}" x2="${icx + icw + 6}" y2="${t}" stroke="#b2602a" stroke-width="1.5"/>`;
  }
  // traces
  for (let i = 0; i < 5; i++) {
    const y = by + 24 + r() * (bh - 48);
    const x2 = bx + 20 + r() * (bw - 40);
    parts += `<path d="M${bx + 16} ${y} H${(x2 + bx) / 2} L${x2} ${y + (r() > 0.5 ? 18 : -18)}" fill="none" stroke="#b2602a" stroke-opacity=".8" stroke-width="2.2"/>`;
    parts += `<circle cx="${x2}" cy="${y + (r() > 0.5 ? 18 : -18)}" r="4.5" fill="#f2f4ee" stroke="#b2602a" stroke-width="2.2"/>`;
  }
  // passives
  for (let i = 0; i < 6; i++) {
    const x = bx + 20 + r() * (bw - 60), y = by + 20 + r() * (bh - 40);
    parts += `<rect x="${x}" y="${y}" width="22" height="10" rx="1.5" fill="none" stroke="#1c2a29" stroke-opacity=".4" stroke-width="1.3"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<!-- placeholder: replace by adding photos to src/assets/gallery/${slug}/ -->
<defs><pattern id="g" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke="#4a705c" stroke-opacity=".12"/></pattern></defs>
<rect width="${W}" height="${H}" fill="#e8ece3"/><rect width="${W}" height="${H}" fill="url(#g)"/>
<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="14" fill="#fbfcf9" stroke="#1c2a29" stroke-opacity=".75" stroke-width="2"/>
${parts}
<text x="${bx + 14}" y="${by + bh - 14}" fill="#4f5e5b" font-family="monospace" font-size="13">${label}</text>
</svg>`;
}

for (const f of fs.readdirSync(workDir).filter((f) => f.endsWith('.md'))) {
  const slug = f.replace(/\.md$/, '');
  const out = path.join(assetDir, slug, 'cover.svg');
  // only (re)write generated placeholders, never a real cover
  if (fs.existsSync(out) && !/placeholder|#141716/.test(fs.readFileSync(out, 'utf8'))) continue;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const title = /title:\s*['"]?(.+?)['"]?\s*$/m.exec(fs.readFileSync(path.join(workDir, f), 'utf8'))?.[1] ?? slug;
  fs.writeFileSync(out, cover(slug, title.slice(0, 40)));
  console.log('cover', out);
}
