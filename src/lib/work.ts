import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { getCollection, type CollectionEntry } from 'astro:content';
import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import { captionFromFile, type GalleryItem } from './belt';
import { CATEGORIES, CATEGORY_LABEL, type Category } from './schema';

export type WorkEntry = CollectionEntry<'work'>;

const TYPE_RANK = { project: 0, experience: 1, achievement: 2 } as const;
export const TYPE_LABEL = { project: 'Project', experience: 'Experience', achievement: 'Achievement' } as const;

// Drafts (unfinished entries and the viewer test fixtures) only appear in builds made with SHOW_DRAFTS=1.
const SHOW_DRAFTS = process.env.SHOW_DRAFTS === '1';

/** Published entries: featured first, then by `order`, then newest. */
export async function getWork(): Promise<WorkEntry[]> {
  const all = await getCollection('work', (e) => SHOW_DRAFTS || !e.data.draft);
  return all.sort(
    (a, b) =>
      Number(b.data.featured) - Number(a.data.featured) ||
      a.data.order - b.data.order ||
      TYPE_RANK[a.data.type] - TYPE_RANK[b.data.type] ||
      b.data.date.getTime() - a.data.date.getTime(),
  );
}

/** Entries split into the work page's sections, in CATEGORIES order; empty sections are left out. */
export function groupByCategory(work: WorkEntry[]): { category: Category; label: string; entries: WorkEntry[] }[] {
  return CATEGORIES.map((category) => ({ category, label: CATEGORY_LABEL[category], entries: work.filter((e) => e.data.category === category) })).filter(
    (g) => g.entries.length > 0,
  );
}

type Img = { default: ImageMetadata };
const photos = import.meta.glob<Img>('/src/assets/gallery/*/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP}', { eager: true });
const renders = import.meta.glob<Img>('/src/assets/renders/*/*.png', { eager: true });

const inFolder = (files: Record<string, Img>, folder: string) =>
  Object.entries(files)
    .filter(([p]) => p.split('/').at(-2) === folder)
    .sort(([a], [b]) => a.localeCompare(b));

/** The angled 3D render of a board, if the export script made one. */
export function boardRender(slug: string): ImageMetadata | undefined {
  return renders[`/src/assets/renders/${slug}/angle.png`]?.default;
}

/** Card / hero picture for an entry: first photo, else the 3D render, else the cover. */
export function coverFor(e: WorkEntry): { src: ImageMetadata; render: boolean } {
  const photo = inFolder(photos, e.id)[0]?.[1].default;
  if (photo) return { src: photo, render: false };
  const render = e.data.kicad?.publishLayouts !== false ? boardRender(e.id) : undefined;
  return render ? { src: render, render: true } : { src: e.data.cover, render: false };
}

function videoSize(file: string): { w: number; h: number } {
  try {
    const out = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file])
      .toString()
      .trim();
    const [w, h] = out.split(',').map(Number);
    if (w > 0 && h > 0) return { w, h };
  } catch {
    /* ffprobe missing: fall through */
  }
  return /vertical|portrait/i.test(file) ? { w: 9, h: 16 } : { w: 16, h: 9 };
}

/**
 * Everything for the belt and the lightbox, grouped by entry in site order. The belt shuffles it in the browser.
 * Photos: src/assets/gallery/<slug>/*. Videos: public/gallery/<slug>/*.mp4|webm (poster: same name .jpg/.webp).
 */
export async function getGallery(entries: WorkEntry[]): Promise<GalleryItem[]> {
  const out: GalleryItem[] = [];
  for (const e of entries) {
    const meta = { title: e.data.title, href: `/work/${e.id}/` };
    let added = 0;

    for (const [p, mod] of inFolder(photos, e.id)) {
      const img = mod.default;
      const [small, big] = await Promise.all([
        getImage({ src: img, width: Math.min(img.width, 720), format: 'webp' }),
        getImage({ src: img, width: Math.min(img.width, 1800), format: 'webp' }),
      ]);
      const file = p.split('/').pop()!;
      out.push({ id: `${e.id}/${file}`, kind: 'image', src: small.src, full: big.src, w: img.width, h: img.height, caption: captionFromFile(file), ...meta });
      added++;
    }

    const videoDir = path.join(process.cwd(), 'public/gallery', e.id);
    if (fs.existsSync(videoDir)) {
      const files = fs.readdirSync(videoDir).sort();
      for (const file of files.filter((f) => /\.(mp4|webm)$/i.test(f))) {
        const base = file.replace(/\.[^.]+$/, '');
        const poster = files.find((f) => f !== file && f.startsWith(`${base}.`) && /\.(jpe?g|webp|png)$/i.test(f));
        const src = `/gallery/${e.id}/${file}`;
        out.push({
          id: `${e.id}/${file}`, kind: 'video', src, full: src,
          ...(poster ? { poster: `/gallery/${e.id}/${poster}` } : {}),
          ...videoSize(path.join(videoDir, file)),
          caption: captionFromFile(file), ...meta,
        });
        added++;
      }
    }

    const render = e.data.kicad?.publishLayouts !== false ? boardRender(e.id) : undefined;
    if (render) {
      const [small, big] = await Promise.all([
        getImage({ src: render, width: 720, format: 'webp' }),
        getImage({ src: render, width: 1600, format: 'webp' }),
      ]);
      out.push({ id: `${e.id}/render`, kind: 'image', src: small.src, full: big.src, w: 4, h: 3, caption: '3D render from KiCad', contain: true, ...meta });
      added++;
    }

    if (added === 0) {
      const [small, big] = await Promise.all([
        getImage({ src: e.data.cover, width: 720 }),
        getImage({ src: e.data.cover, width: 1400 }),
      ]);
      out.push({ id: `${e.id}/cover`, kind: 'image', src: small.src, full: big.src, w: e.data.cover.width, h: e.data.cover.height, caption: e.data.summary, ...meta });
    }
  }
  return out;
}
