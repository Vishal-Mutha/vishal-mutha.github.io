import { IN_PROGRESS } from '../config';

/** True when this build shows every page: the site is finished, or it's a SHOW_DRAFTS=1 preview. */
export const FULL_SITE = !IN_PROGRESS || process.env.SHOW_DRAFTS === '1';

/** Should this page show the "still being built" notice instead of its content? */
export function showsInProgress(pathname: string, fullSite: boolean = FULL_SITE): boolean {
  if (fullSite) return false;
  const p = pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/\/+$/, '');
  return p !== '' && p !== '/404';
}
