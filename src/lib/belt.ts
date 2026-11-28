export type BeltItem = {
  slug: string;
  title: string;
  type: string;
  coverSrc: string;
  video?: { src: string; poster?: string };
};

function padCyclic<T>(row: T[], min: number): T[] {
  if (row.length === 0) return [];
  const out = [...row];
  for (let i = 0; out.length < min; i++) out.push(row[i % row.length]);
  return out;
}

/** Alternate items into two rows, then repeat each row until it has at least `minPerRow` tiles. */
export function buildBeltRows(items: BeltItem[], minPerRow = 8): { rowA: BeltItem[]; rowB: BeltItem[] } {
  if (items.length === 0) return { rowA: [], rowB: [] };
  const a = items.filter((_, i) => i % 2 === 0);
  const b = items.length === 1 ? a : items.filter((_, i) => i % 2 === 1);
  return { rowA: padCyclic(a, minPerRow), rowB: padCyclic(b, minPerRow) };
}
