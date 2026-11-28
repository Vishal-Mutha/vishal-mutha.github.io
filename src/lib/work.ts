import { getCollection, type CollectionEntry } from 'astro:content';
import { getImage } from 'astro:assets';
import type { BeltItem } from './belt';

export type WorkEntry = CollectionEntry<'work'>;

const TYPE_RANK = { project: 0, experience: 1, achievement: 2 } as const;

/** Published entries: featured first, then by `order`, then newest. */
export async function getWork(): Promise<WorkEntry[]> {
  const all = await getCollection('work', (e) => !e.data.draft);
  return all.sort(
    (a, b) =>
      Number(b.data.featured) - Number(a.data.featured) ||
      a.data.order - b.data.order ||
      TYPE_RANK[a.data.type] - TYPE_RANK[b.data.type] ||
      b.data.date.getTime() - a.data.date.getTime(),
  );
}

export async function toBeltItem(e: WorkEntry): Promise<BeltItem> {
  const img = await getImage({ src: e.data.cover, width: 560 });
  const video = e.data.media.find((m) => m.kind === 'video');
  return {
    slug: e.id,
    title: e.data.title,
    type: e.data.type,
    coverSrc: img.src,
    ...(video ? { video: { src: video.src, poster: video.poster } } : {}),
  };
}
