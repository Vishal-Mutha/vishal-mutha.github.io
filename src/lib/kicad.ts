import type { KicadCfg } from './schema';

export type ViewerState = 'nda' | 'snapshot' | 'snapshot+live' | 'live' | 'unavailable';

export type Manifest = { sch: string[]; pcbFront?: string; pcbBack?: string; exportedAt?: string };

export function rawGithubUrl(repo: string, ref: string, path: string): string {
  return `https://raw.githubusercontent.com/${repo}/${ref}/${encodeURI(path)}`;
}

/** Which viewer a board gets. Every state renders something visible; there is no empty box. */
export function viewerState(kicad: KicadCfg | undefined, hasSnapshot: boolean): ViewerState {
  if (!kicad) return 'unavailable';
  if (!kicad.publishLayouts) return 'nda';
  if (kicad.mode === 'snapshot') return hasSnapshot ? 'snapshot' : 'unavailable';
  if (hasSnapshot) return 'snapshot+live';
  return kicad.schematic || kicad.pcb ? 'live' : 'unavailable';
}
