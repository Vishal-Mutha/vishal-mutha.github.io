// Pure helpers for scripts/kicad-export.mjs (unit-tested).

/** Short names in .kicad_pcb → the canonical names kicad-cli expects. */
const CANONICAL = { 'F.SilkS': 'F.Silkscreen', 'B.SilkS': 'B.Silkscreen' };

/**
 * Layers worth showing in the viewer, ordered bottom → top so they stack correctly.
 * @param {string} pcbText contents of a .kicad_pcb file
 * @returns {string[]}
 */
export function viewerLayers(pcbText) {
  const block = /\(layers\s*([\s\S]*?)\n\s*\)/.exec(pcbText)?.[1] ?? '';
  const names = [...block.matchAll(/\(\s*\d+\s+"([^"]+)"\s+(\w+)/g)].map(([, name, type]) => ({ name: CANONICAL[name] ?? name, type }));
  const has = (n) => names.some((l) => l.name === n);
  const inner = names
    .filter((l) => /^In\d+\.Cu$/.test(l.name))
    .map((l) => l.name)
    .sort((a, b) => Number(b.slice(2, -3)) - Number(a.slice(2, -3))); // deepest first
  return [
    ...['B.Silkscreen', 'B.Mask', 'B.Cu'].filter(has),
    ...inner,
    ...['F.Cu', 'F.Mask', 'F.Silkscreen', 'Edge.Cuts'].filter(has),
  ];
}

/**
 * Layers given their own name in the board setup (e.g. F.Cu → "top_layer").
 * kicad-cli names a layer's SVG after that name.
 * @returns {Record<string, string>}
 */
export function layerAliases(pcbText) {
  const block = /\(layers\s*([\s\S]*?)\n\s*\)/.exec(pcbText)?.[1] ?? '';
  const out = {};
  for (const [, name, alias] of block.matchAll(/\(\s*\d+\s+"([^"]+)"\s+\w+\s+"([^"]+)"\s*\)/g)) {
    const canonical = CANONICAL[name] ?? name;
    if (alias !== canonical && !Object.values(CANONICAL).includes(alias) && !/^(F|B)\.|^User\./.test(alias)) out[canonical] = alias;
  }
  return out;
}

/** File name kicad-cli --mode-multi gives a layer: <board>-<Layer_Name>.svg (or its custom name). */
export function layerFile(pcbPath, layer, aliases = {}) {
  const base = pcbPath.split('/').pop().replace(/\.kicad_pcb$/, '');
  return `${base}-${(aliases[layer] ?? layer).replace(/\./g, '_')}.svg`;
}

/** The colour a layer was plotted in (the most used fill/stroke that isn't black or white). */
export function layerColor(svgText) {
  const counts = new Map();
  for (const [, hex] of svgText.matchAll(/(?:fill|stroke):\s*(#[0-9a-fA-F]{6})/g)) {
    const c = hex.toLowerCase();
    if (c === '#ffffff' || c === '#000000') continue;
    counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  let best = '#b2602a';
  let n = 0;
  for (const [c, k] of counts) if (k > n) [best, n] = [c, k];
  return best;
}

/**
 * @param {{slug: string, schematic?: string, pcb?: string, layers?: string[]}} entry
 * @param {string} workDir    checkout root that the kicad paths are relative to
 * @param {string} outDir     public/kicad
 * @param {string} rendersDir src/assets/renders
 * @returns {string[][]} argv arrays for execFileSync
 */
export function buildExportCommands({ slug, schematic, pcb, layers = [] }, workDir, outDir, rendersDir) {
  const out = `${outDir}/${slug}`;
  const cmds = [];
  if (schematic) {
    cmds.push(['kicad-cli', 'sch', 'export', 'svg', '--output', `${out}/sch`, '--exclude-drawing-sheet', `${workDir}/${schematic}`]);
  }
  if (pcb) {
    const board = `${workDir}/${pcb}`;
    cmds.push([
      'kicad-cli', 'pcb', 'export', 'svg', '--mode-multi', '--page-size-mode', '2', '--exclude-drawing-sheet',
      '--layers', layers.join(','), '--output', `${out}/pcb`, board,
    ]);
    const render = ['--quality', 'high', '--background', 'transparent', '--width', '1600', '--height', '1200'];
    cmds.push(['kicad-cli', 'pcb', 'render', '--side', 'top', '--zoom', '0.85', ...render, '-o', `${rendersDir}/${slug}/top.png`, board]);
    cmds.push([
      'kicad-cli', 'pcb', 'render', '--side', 'top', '--rotate', '-35,0,25', '--perspective', '--zoom', '0.8', ...render,
      '-o', `${rendersDir}/${slug}/angle.png`, board,
    ]);
  }
  return cmds;
}

/** @param {{kicad?: {repo?: string, schematic?: string, pcb?: string, publishLayouts?: boolean}}} data */
export function shouldExport(data) {
  const k = data.kicad;
  if (!k || k.publishLayouts === false) return false;
  return Boolean(k.schematic || k.pcb);
}

/** Root sheet first (named after the .kicad_sch file), the rest alphabetical; paths relative to the entry folder. */
export function orderSheets(svgFiles, schematicPath) {
  const root = `${schematicPath.split('/').pop().replace(/\.kicad_sch$/, '')}.svg`;
  const rest = svgFiles.filter((f) => f !== root).sort();
  return [...(svgFiles.includes(root) ? [root] : []), ...rest].map((f) => `sch/${f}`);
}
