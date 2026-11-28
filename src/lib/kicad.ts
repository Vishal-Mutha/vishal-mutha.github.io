import type { KicadCfg } from './schema';

export type ViewerState = 'nda' | 'snapshot' | 'snapshot+live' | 'live' | 'unavailable';

export type PcbLayer = { name: string; file: string; color: string };
export type Manifest = { sch: string[]; pcb?: { layers: PcbLayer[] }; exportedAt?: string };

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

const SIDE: Record<string, string> = { F: 'Top', B: 'Bottom' };
const KIND: Record<string, string> = { Cu: 'copper', Silkscreen: 'silkscreen', Mask: 'solder mask', Paste: 'paste' };

/** Human name for a KiCad layer. */
export function layerLabel(name: string): string {
  if (name === 'Edge.Cuts') return 'Board outline';
  const inner = /^In(\d+)\.Cu$/.exec(name);
  if (inner) return `Inner copper ${inner[1]}`;
  const [side, kind] = name.split('.');
  return SIDE[side] && KIND[kind] ? `${SIDE[side]} ${KIND[kind]}` : name;
}

export type PresetKey = 'top' | 'bottom' | 'copper' | 'all';
export const PRESETS: { key: PresetKey; label: string }[] = [
  { key: 'top', label: 'Top' },
  { key: 'bottom', label: 'Bottom' },
  { key: 'copper', label: 'Copper' },
  { key: 'all', label: 'All' },
];

/** Which of `layers` a preset turns on (order preserved). */
export function presetLayers(preset: PresetKey, layers: string[]): string[] {
  const keep: Record<PresetKey, (l: string) => boolean> = {
    top: (l) => l.startsWith('F.') || l === 'Edge.Cuts',
    bottom: (l) => l.startsWith('B.') || l === 'Edge.Cuts',
    copper: (l) => l.endsWith('.Cu') || l === 'Edge.Cuts',
    all: () => true,
  };
  return layers.filter(keep[preset]);
}
