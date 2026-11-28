export type RepoCard = {
  name: string;
  url: string;
  description?: string;
  language?: string;
  stars?: number;
  updated?: string;
};

/**
 * Build-time only. Fetches details for each featured repo; any failure (rate limit, offline)
 * degrades to a plain link so the build never breaks. Optional GITHUB_TOKEN raises the rate limit.
 */
export async function fetchRepoCards(user: string, featured: string[], fetchImpl: typeof fetch = fetch): Promise<RepoCard[]> {
  const headers: Record<string, string> = { Accept: 'application/vnd.github+json' };
  const token = typeof process !== 'undefined' ? process.env.GITHUB_TOKEN : undefined;
  if (token) headers.Authorization = `Bearer ${token}`;

  const cards: RepoCard[] = [];
  for (const name of featured) {
    const fallback = { name, url: `https://github.com/${user}/${name}` };
    try {
      const res = await fetchImpl(`https://api.github.com/repos/${user}/${name}`, { headers });
      if (!res.ok) {
        cards.push(fallback);
        continue;
      }
      const r = await res.json();
      cards.push({
        name: r.name ?? name,
        url: r.html_url ?? fallback.url,
        ...(r.description ? { description: r.description } : {}),
        ...(r.language ? { language: r.language } : {}),
        ...(typeof r.stargazers_count === 'number' ? { stars: r.stargazers_count } : {}),
        ...(r.pushed_at ? { updated: r.pushed_at } : {}),
      });
    } catch {
      cards.push(fallback);
    }
  }
  return cards;
}
