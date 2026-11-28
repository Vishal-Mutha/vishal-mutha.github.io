import { describe, it, expect } from 'vitest';
import { fetchRepoCards } from '../../src/lib/github';

const ok = (body: object) => new Response(JSON.stringify(body), { status: 200 });

describe('fetchRepoCards', () => {
  it('maps repo details and keeps the featured order', async () => {
    const seen: string[] = [];
    const fake = async (url: string | URL | Request) => {
      seen.push(String(url));
      const name = String(url).split('/').pop()!;
      return ok({ name, html_url: `https://github.com/u/${name}`, description: `${name} desc`, language: 'C', stargazers_count: 3, pushed_at: '2026-10-01T00:00:00Z' });
    };
    const cards = await fetchRepoCards('u', ['b', 'a'], fake as typeof fetch);
    expect(seen).toEqual(['https://api.github.com/repos/u/b', 'https://api.github.com/repos/u/a']);
    expect(cards).toEqual([
      { name: 'b', url: 'https://github.com/u/b', description: 'b desc', language: 'C', stars: 3, updated: '2026-10-01T00:00:00Z' },
      { name: 'a', url: 'https://github.com/u/a', description: 'a desc', language: 'C', stars: 3, updated: '2026-10-01T00:00:00Z' },
    ]);
  });

  it('falls back to a plain link when GitHub refuses (rate limit)', async () => {
    const fake = async () => new Response('rate limited', { status: 403 });
    expect(await fetchRepoCards('u', ['a'], fake as typeof fetch)).toEqual([{ name: 'a', url: 'https://github.com/u/a' }]);
  });

  it('falls back to a plain link when offline', async () => {
    const fake = async () => {
      throw new TypeError('fetch failed');
    };
    expect(await fetchRepoCards('u', ['a'], fake as typeof fetch)).toEqual([{ name: 'a', url: 'https://github.com/u/a' }]);
  });

  it('returns nothing for no featured repos without calling GitHub', async () => {
    let called = false;
    const fake = async () => ((called = true), ok({}));
    expect(await fetchRepoCards('u', [], fake as typeof fetch)).toEqual([]);
    expect(called).toBe(false);
  });
});
