// Pure helpers for scripts/kicad-export.mjs (unit-tested).

const PCB_COMMON = ['--mode-single', '--page-size-mode', '2', '--exclude-drawing-sheet'];

/**
 * @param {{slug: string, schematic?: string, pcb?: string}} entry
 * @param {string} workDir  checkout root that the kicad paths are relative to
 * @param {string} outDir   public/kicad
 * @returns {string[][]} argv arrays for execFileSync
 */
export function buildExportCommands({ slug, schematic, pcb }, workDir, outDir) {
  const out = `${outDir}/${slug}`;
  const cmds = [];
  if (schematic) {
    cmds.push(['kicad-cli', 'sch', 'export', 'svg', '--output', `${out}/sch`, '--exclude-drawing-sheet', `${workDir}/${schematic}`]);
  }
  if (pcb) {
    cmds.push(['kicad-cli', 'pcb', 'export', 'svg', '--output', `${out}/pcb-front.svg`, '--layers', 'F.Cu,F.Silkscreen,F.Mask,Edge.Cuts', ...PCB_COMMON, `${workDir}/${pcb}`]);
    cmds.push(['kicad-cli', 'pcb', 'export', 'svg', '--output', `${out}/pcb-back.svg`, '--layers', 'B.Cu,B.Silkscreen,B.Mask,Edge.Cuts', ...PCB_COMMON, '--mirror', `${workDir}/${pcb}`]);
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
