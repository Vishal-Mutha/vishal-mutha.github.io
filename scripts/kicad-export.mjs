#!/usr/bin/env node
// Exports schematic sheets, per-layer PCB views (SVG) and 3D renders (PNG) for every work entry
// with a `kicad` block. Runs locally (needs kicad-cli + your git credentials, so private repos work).
// Commit the output.
//
//   npm run kicad:export                       all published entries, cloning each repo
//   npm run kicad:export -- --only foc         one entry (drafts included)
//   npm run kicad:export -- --from ~/hw/foc    use a local checkout instead of cloning (with --only)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import matter from 'gray-matter';
import { buildExportCommands, layerAliases, layerColor, layerFile, orderSheets, shouldExport, viewerLayers } from './lib/kicad-cmds.mjs';

const root = path.resolve(import.meta.dirname, '..');
const workDir = path.join(root, 'src/content/work');
const outDir = path.join(root, 'public/kicad');
const rendersDir = path.join(root, 'src/assets/renders');

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const only = opt('--only');
const from = opt('--from');
if (from && !only) {
  console.error('--from needs --only <slug>');
  process.exit(2);
}

// GIT_TERMINAL_PROMPT=0: fail fast instead of hanging on an https password prompt; ssh is tried next.
const run = (cmd, argv, cwd) =>
  execFileSync(cmd, argv, { cwd, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }).toString();

function checkout(repo, ref, files) {
  const dirs = [...new Set(files.map((f) => path.posix.dirname(f)).filter((d) => d !== '.'))];
  const urls = [`https://github.com/${repo}.git`, `git@github.com:${repo}.git`];
  let lastErr;
  for (const url of urls) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kicad-src-'));
    try {
      run('git', ['clone', '--quiet', '--depth', '1', '--filter=blob:none', '--sparse', '--branch', ref, url, dir]);
      if (dirs.length) run('git', ['-C', dir, 'sparse-checkout', 'set', ...dirs]);
      return dir;
    } catch (e) {
      lastErr = e;
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
  throw new Error(`could not clone ${repo}@${ref}: ${lastErr?.stderr?.toString().trim() || lastErr?.message}`);
}

/** Replace `target` with `fresh` only once the export has fully succeeded. */
function swapInto(fresh, target) {
  fs.rmSync(target, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.cpSync(fresh, target, { recursive: true });
}

const entries = fs
  .readdirSync(workDir)
  .filter((f) => f.endsWith('.md'))
  .map((f) => ({ slug: f.replace(/\.md$/, ''), data: matter.read(path.join(workDir, f)).data }))
  .filter((e) => !only || e.slug === only);

if (only && entries.length === 0) {
  console.error(`no entry named ${only}`);
  process.exit(2);
}

let failed = 0;
for (const { slug, data } of entries) {
  const target = path.join(outDir, slug);
  const renderTarget = path.join(rendersDir, slug);
  if (data.kicad?.publishLayouts === false) {
    for (const t of [target, renderTarget]) {
      if (fs.existsSync(t)) {
        fs.rmSync(t, { recursive: true, force: true });
        console.log(`- ${slug}: layouts not published, removed ${path.relative(root, t)}`);
      }
    }
    continue;
  }
  if (!shouldExport(data)) continue;
  if (data.draft && !only) continue; // drafts (e.g. the test fixtures) only with --only

  const k = data.kicad;
  let src = from ? path.resolve(from) : null;
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'kicad-out-'));
  try {
    if (!src) src = checkout(k.repo, k.ref ?? 'main', [k.schematic, k.pcb, ...(k.sheets ?? [])].filter(Boolean));
    const pcbText = k.pcb ? fs.readFileSync(path.join(src, k.pcb), 'utf8') : '';
    const layers = k.pcb ? viewerLayers(pcbText) : [];
    const aliases = layerAliases(pcbText);
    const stageOut = path.join(stage, 'kicad');
    const stageRenders = path.join(stage, 'renders');
    fs.mkdirSync(path.join(stageOut, slug), { recursive: true });
    fs.mkdirSync(path.join(stageRenders, slug), { recursive: true });

    for (const [cmd, ...argv] of buildExportCommands({ slug, schematic: k.schematic, pcb: k.pcb, layers }, src, stageOut, stageRenders)) {
      run(cmd, argv);
    }

    const out = path.join(stageOut, slug);
    const schDir = path.join(out, 'sch');
    const sch = fs.existsSync(schDir) ? orderSheets(fs.readdirSync(schDir).filter((f) => f.endsWith('.svg')), k.schematic) : [];
    const pcbLayers = layers
      .map((name) => ({ name, file: `pcb/${layerFile(k.pcb, name, aliases)}` }))
      .filter((l) => fs.existsSync(path.join(out, l.file)))
      .map((l) => ({ ...l, color: layerColor(fs.readFileSync(path.join(out, l.file), 'utf8')) }));
    const missing = layers.filter((n) => !pcbLayers.some((l) => l.name === n));
    if (missing.length) console.warn(`! ${slug}: no SVG for ${missing.join(', ')}`);
    const manifest = { sch, ...(pcbLayers.length ? { pcb: { layers: pcbLayers } } : {}), exportedAt: new Date().toISOString() };
    fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

    swapInto(out, target);
    if (k.pcb) swapInto(path.join(stageRenders, slug), renderTarget);
    console.log(`✓ ${slug}: ${sch.length} schematic sheet(s)${pcbLayers.length ? `, ${pcbLayers.length} PCB layers, 3D renders` : ''}`);
  } catch (e) {
    failed++;
    console.error(`✗ ${slug}: ${e.stderr?.toString().trim() || e.message} (previous snapshot left untouched)`);
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
    if (src && !from && src.startsWith(os.tmpdir())) fs.rmSync(src, { recursive: true, force: true });
  }
}
if (failed) {
  console.error(`${failed} entr${failed === 1 ? 'y' : 'ies'} failed. Fix the repo/paths in src/content/work/*.md and re-run.`);
  process.exit(1);
}
