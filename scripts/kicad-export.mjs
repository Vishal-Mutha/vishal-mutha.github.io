#!/usr/bin/env node
// Exports schematic + PCB snapshots (SVG) for every work entry with a `kicad` block.
// Runs locally (needs kicad-cli + your git credentials, so private repos work). Commit the output.
//
//   npm run kicad:export                       all entries, cloning each repo
//   npm run kicad:export -- --only foc         one entry
//   npm run kicad:export -- --from ~/hw/foc    use a local checkout instead of cloning (with --only)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import matter from 'gray-matter';
import { buildExportCommands, orderSheets, shouldExport } from './lib/kicad-cmds.mjs';

const root = path.resolve(import.meta.dirname, '..');
const workDir = path.join(root, 'src/content/work');
const outDir = path.join(root, 'public/kicad');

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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kicad-'));
  const dirs = [...new Set(files.map((f) => path.posix.dirname(f)).filter((d) => d !== '.'))];
  const urls = [`https://github.com/${repo}.git`, `git@github.com:${repo}.git`];
  let lastErr;
  for (const url of urls) {
    try {
      run('git', ['clone', '--quiet', '--depth', '1', '--filter=blob:none', '--sparse', '--branch', ref, url, dir]);
      if (dirs.length) run('git', ['-C', dir, 'sparse-checkout', 'set', ...dirs]);
      return dir;
    } catch (e) {
      lastErr = e;
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir);
    }
  }
  throw new Error(`could not clone ${repo}@${ref}: ${lastErr?.stderr?.toString().trim() || lastErr?.message}`);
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
  if (data.kicad?.publishLayouts === false) {
    if (fs.existsSync(target)) {
      fs.rmSync(target, { recursive: true, force: true });
      console.log(`- ${slug}: layouts not published, removed old snapshots`);
    }
    continue;
  }
  if (!shouldExport(data)) continue;
  if (data.draft && !only) continue; // drafts (e.g. the test fixture) only with --only

  const k = data.kicad;
  let src = from ? path.resolve(from) : null;
  try {
    if (!src) src = checkout(k.repo, k.ref ?? 'main', [k.schematic, k.pcb, ...(k.sheets ?? [])].filter(Boolean));
    fs.rmSync(target, { recursive: true, force: true });
    fs.mkdirSync(target, { recursive: true });
    for (const [cmd, ...argv] of buildExportCommands({ slug, schematic: k.schematic, pcb: k.pcb }, src, outDir)) {
      run(cmd, argv);
    }
    const schDir = path.join(target, 'sch');
    const sch = fs.existsSync(schDir) ? orderSheets(fs.readdirSync(schDir).filter((f) => f.endsWith('.svg')), k.schematic) : [];
    const manifest = {
      sch,
      ...(fs.existsSync(path.join(target, 'pcb-front.svg')) ? { pcbFront: 'pcb-front.svg' } : {}),
      ...(fs.existsSync(path.join(target, 'pcb-back.svg')) ? { pcbBack: 'pcb-back.svg' } : {}),
      exportedAt: new Date().toISOString(),
    };
    fs.writeFileSync(path.join(target, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
    console.log(`✓ ${slug}: ${sch.length} schematic sheet(s)${manifest.pcbFront ? ', PCB front/back' : ''}`);
  } catch (e) {
    failed++;
    console.error(`✗ ${slug}: ${e.stderr?.toString().trim() || e.message}`);
  } finally {
    if (src && !from && src.startsWith(os.tmpdir())) fs.rmSync(src, { recursive: true, force: true });
  }
}
if (failed) {
  console.error(`${failed} entr${failed === 1 ? 'y' : 'ies'} failed. Fix the repo/paths in src/content/work/*.md and re-run.`);
  process.exit(1);
}
