# Portfolio Site ("Routed PCB") Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static Astro portfolio on a matte-black "PCB" theme with a two-row brick media belt, per-project pages, a hybrid KiCad viewer (kicad-cli SVG snapshots + optional live KiCanvas), and GitHub Pages deploy.

**Architecture:** Astro static output, content in a `work` content collection (one Markdown file per item). Pure logic (belt row building, KiCad viewer state, GitHub fetch, export command building) lives in small TS/MJS modules covered by Vitest; UI is `.astro` components with tiny vanilla client scripts, covered by Playwright against `astro preview`. KiCad snapshots are produced locally by a Node script calling `kicad-cli` and committed.

**Tech Stack:** Astro 7.4.x, TypeScript strict, plain CSS custom properties, `@fontsource/inter` + `@fontsource/jetbrains-mono`, Vitest 5.x, Playwright 1.65.x, kicad-cli 10, KiCanvas (vendored `kicanvas.js`).

**Spec:** `docs/superpowers/specs/2026-11-28-portfolio-design.md`

## Global Constraints

- Palette tokens exactly: `--mask #0b0d0c`, `--surface #141716`, `--copper #c8894a`, `--gold #d9b36c` (active/hover only), `--silk #e9e6df`, `--muted #8a8f8b`. No other accent colors.
- Fonts: Inter (body), JetBrains Mono (labels/silkscreen). 8px spacing grid; content max-width 1100px.
- Background components at 4–7% opacity, ~15–20 per viewport, never overlapping content.
- Only the belt moves strongly; trace + background are slow/subtle. `prefers-reduced-motion: reduce` → belt and background static, trace fully drawn.
- No UI framework, no Tailwind, no runtime API calls, no tokens in the browser.
- `site` and GitHub username come only from `src/config.ts`; no `base` (root deploy at `<username>.github.io`).
- Viewer must never show an empty box: every state renders visible content.
- `publishLayouts: false` → no files exported, no viewer, show "Design under NDA" card.
- Videos: muted, loop, `playsinline`, `preload="none"`, play only while in view.
- Clean/never messy is an acceptance criterion: final visual review against it.

## Review Focus

1. A filter category with only 1–2 items (Experience, Achievements) → belt still fills both rows and loops seamlessly (test in Task 2 `buildBeltRows`, Task 4 e2e).
2. KiCanvas fails to load or a raw GitHub URL 404s → falls back to snapshot; if no snapshot exists either → "Design files unavailable" card, never blank (Task 8 unit + e2e).
3. GitHub API offline / rate-limited at build → build still succeeds; cards render from `featuredRepos` names with links only (Task 9 unit).
4. Phone width (390px) → no horizontal page scroll; belt is one row with swipe; tapping a tile navigates (Task 4 / Task 10 e2e).
5. An entry missing required fields (no cover, bad `type`) → build fails with a clear schema error rather than a broken tile (Task 2 unit on schema).

---

## File Structure

```
astro.config.mjs            site from config, static output
src/config.ts               SITE_URL, GITHUB_USER, person info, socials, featuredRepos
src/content.config.ts       `work` collection schema (exported `workSchema`)
src/content/work/*.md       14 entries (placeholders)
src/assets/work/<slug>/     images (placeholder SVG covers)
src/lib/belt.ts             buildBeltRows()
src/lib/kicad.ts            rawGithubUrl(), viewerState()
src/lib/github.ts           fetchRepoCards()
src/styles/{tokens,global}.css
src/layouts/Base.astro
src/components/  Background, Header, Hero, TraceSpine, Belt, BeltTile, Process,
                 KicadViewer, Timeline, About, Contact, GithubRepos, Footer (.astro)
src/scripts/     background.ts, trace.ts, belt.ts, kicad-viewer.ts, panzoom.ts
src/pages/index.astro, src/pages/work/[slug].astro, src/pages/404.astro
scripts/kicad-export.mjs    CLI entry; scripts/lib/kicad-cmds.mjs pure helpers
public/vendor/kicanvas.js   vendored
public/kicad/<slug>/        committed SVG snapshots
public/resume.pdf           placeholder
.github/workflows/deploy.yml
tests/unit/*.test.ts        Vitest
tests/e2e/*.spec.ts         Playwright (webServer: build + preview on :4321)
```

---

### Task 1: Scaffold, tokens, base layout, test harness

**Files:** Create `package.json`, `astro.config.mjs`, `tsconfig.json`, `src/config.ts`, `src/styles/tokens.css`, `src/styles/global.css`, `src/layouts/Base.astro`, `src/pages/index.astro` (stub), `vitest.config.ts`, `playwright.config.ts`, `tests/e2e/smoke.spec.ts`, `.gitignore`.

**Interfaces — Produces:**
- `src/config.ts`: `export const SITE_URL = "https://vishal-mutha.github.io"`, `export const GITHUB_USER = "Vishal-Mutha"`, `export const person = { name: "Vishal Mutha", role: "Hardware & Embedded Engineer", tagline, email: "vdmutha_b23@el.vjti.ac.in", linkedin: "https://linkedin.com/in/vishal-mutha-", location: "Mumbai, India" }` (no phone number on the site), `export const featuredRepos: string[]` (empty until Vishal lists repos).
- Résumé: copy `../Vishal_Mutha.pdf` → `public/resume.pdf`.
- `Base.astro` props: `{ title: string; description?: string }`; renders `<slot/>`, includes fonts, tokens, `<Background/>` slot point (added Task 3).
- npm scripts: `dev`, `build`, `preview`, `test` (vitest run), `test:e2e` (playwright), `kicad:export`.

- [ ] Step 1: `npm create astro@latest . -- --template minimal --typescript strict --no-install --no-git --yes`, then `npm i` + `npm i -D vitest @playwright/test` + `npm i @fontsource/inter @fontsource/jetbrains-mono`; `npx playwright install chromium`.
- [ ] Step 2: Write `tests/e2e/smoke.spec.ts`: `test('home renders with theme')` → `page.goto('/')`, expect `<title>` contains `person.name`, expect computed `body` background-color `rgb(11, 13, 12)`.
- [ ] Step 3: Run `npm run test:e2e` → FAIL (stub has no theme).
- [ ] Step 4: Implement tokens/global CSS (Global Constraints values), Base layout, config, index stub using Base.
- [ ] Step 5: `npm run test:e2e` → PASS; `npm run build` → exit 0.
- [ ] Step 6: Commit `feat: scaffold astro site with pcb theme tokens`.

### Task 2: Content collection + belt row logic

**Files:** Create `src/content.config.ts`, `src/lib/belt.ts`, 14 files in `src/content/work/` (10 project, 2 experience, 2 achievement), placeholder covers `src/assets/work/<slug>/cover.svg`, `tests/unit/schema.test.ts`, `tests/unit/belt.test.ts`.

**Interfaces — Produces:**
- `workSchema` (zod, exported, takes Astro `image()` helper): `title: string`, `type: 'project'|'experience'|'achievement'`, `date: coerce.date`, `summary: string (≤160)`, `tags: string[] default []`, `cover: image()`, `media: {src: string, kind: 'image'|'video', poster?: string, alt: string}[] default []`, `featured: bool default false`, `order: number default 100`, `stages?: {schematic?, pcb?, assembly?, bringup?, firmware?: string}`, `links?: {repo?, docs?: url}`, `kicad?: {repo: string /^[\w.-]+\/[\w.-]+$/, ref: default 'main', schematic?, pcb?, sheets: string[] default [], mode: 'live'|'snapshot'|'auto' default 'auto', publishLayouts: bool default true}`.
- `type BeltItem = { slug: string; title: string; type: string; coverSrc: string; video?: {src: string; poster?: string} }`
- `buildBeltRows(items: BeltItem[], minPerRow = 8): { rowA: BeltItem[]; rowB: BeltItem[] }` — sort input stable by caller; alternate items into rows (even→A, odd→B); then repeat each row cyclically until length ≥ `minPerRow`. Empty input → both rows empty. Single item → both rows contain it.

- [ ] Step 1: Tests `belt.test.ts`: 14 items → rowA 7→ padded to 8, rowB 7→8, no item in both rows originally; 2 items → rowA.length ≥ 8 and rowB.length ≥ 8; 1 item → both rows ≥ 8 of that item; 0 → `{rowA:[], rowB:[]}`. `schema.test.ts` (using a stub `image = () => z.string()`): valid entry parses; `type: 'blog'` throws; missing `cover` throws; `kicad.repo: 'nope'` throws; defaults `mode 'auto'`, `publishLayouts true`.
- [ ] Step 2: `npm test` → FAIL.
- [ ] Step 3: Implement schema + `buildBeltRows`; write entries seeded from `../Vishal_Mutha.pdf`:
  - experience `eyecandy-robotics` (Electronics Intern, Founding Team, Dec 2025–Jul 2026, 14-DOF bipedal dino robot stack; `kicad.publishLayouts: false`),
  - experience `kdai-uwb-rtls` (Project Intern, Krishna Defence & Allied Industries @ IIT Gandhinagar, May–Jul 2025, Zephyr UWB SS/DS-TWR, sub-2 cm ranging),
  - projects `esp32s3-foc-bldc` (Aug 2026, 4-layer 12 V/10 A FOC driver), `sra-dev-board` (Oct–Nov 2025, 80+ boards fabricated), `micromouse` (Jul–Sep 2024, ESP-IDF PID) — each with a `kicad` block using repo `Vishal-Mutha/<TODO>` and `mode: auto`,
  - 5–7 more projects marked `draft: true` placeholders (add `draft: bool default false` to schema; drafts excluded from belt/pages in production builds),
  - achievements `sra-electronics-head` (Electronics Head, SRA VJTI, Aug 2024–Apr 2026) and `workshops-250` (WALL-E/MARIO workshops for 250+ students) — Vishal to confirm/replace.
  Copy only facts from the résumé; no invented metrics.
- [ ] Step 4: `npm test` → PASS; `npm run build` → exit 0.
- [ ] Step 5: Commit `feat: work content collection and belt row builder`.

### Task 3: Background, header pads, hero, trace spine

**Files:** Create `Background.astro` + `src/scripts/background.ts`, `Header.astro`, `Hero.astro`, `TraceSpine.astro` + `src/scripts/trace.ts`; modify `Base.astro`, `index.astro`; Test `tests/e2e/chrome.spec.ts`.

**Interfaces — Produces:** sections on the home page use `<section id="..." data-via>`; ids: `work`, `process`, `kicad`, `experience`, `about`, `contact`. `trace.ts` adds class `via--lit` to a section's via when its top passes 60% viewport height, and sets the spine path `stroke-dashoffset` from scroll progress.

- [ ] Step 1: Tests: header has nav pads linking to `#work #kicad #about #contact`; background SVG has 15–20 `[data-part]` children and computed opacity between 0.04 and 0.07; after scrolling to `#about`, its via has `via--lit`; with `page.emulateMedia({reducedMotion:'reduce'})` the spine path dashoffset is `0` and background has no running animation (`getAnimations().length === 0`).
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Implement. Background: inline SVG symbols for 0805 resistor, electrolytic cap, ceramic cap, SOIC-8, QFP-32, crystal, diode, inductor; positions from a seeded PRNG on a jittered grid, skipping a central content column band; slow CSS drift + ≤8px pointer parallax via `background.ts` (rAF, disabled on reduced motion). Hero copy: "I take boards from schematic to bring-up — and write the firmware that tests them." CTAs: View work (`#work`), Résumé (`/resume.pdf`, the real PDF), Contact (`#contact`).
- [ ] Step 4: Run → PASS.
- [ ] Step 5: Commit `feat: pcb background, header pads, hero, scroll trace`.

### Task 4: Media belt

**Files:** Create `Belt.astro`, `BeltTile.astro`, `src/scripts/belt.ts`; modify `index.astro`; Test `tests/e2e/belt.spec.ts`.

**Interfaces — Consumes:** `buildBeltRows`, `workSchema` entries. **Produces:** `<div data-belt>` with filter buttons `[data-filter="all|project|experience|achievement"]`, rows `[data-row="a"|"b"]`, tiles `a[data-tile][data-type]` linking to `/work/<slug>/`.

Each row's track renders its items twice for a seamless CSS `translateX(0 → -50%)` loop; row B offset by half a tile width and ~15% slower. Filtering rebuilds rows client-side from a JSON island of all `BeltItem`s using the same `buildBeltRows` (import from `src/lib/belt.ts`). Tape styling: thin sprocket-hole strip top/bottom of each row. Hover/focus within row → `animation-play-state: paused`, tile lifts. Videos: `IntersectionObserver` plays/pauses; `preload="none"`. ≤640px: single row (rowA+rowB merged), horizontal scroll-snap swipe, no auto animation.

- [ ] Step 1: Tests: two rows visible at 1440px; row B's first tile x-offset ≈ half tile width from row A's; track transform changes over 1s; hovering a tile → play state `paused`; click tile → URL `/work/<slug>/`; click `experience` filter → every visible tile has `data-type="experience"` and each row has ≥ 8 tiles; at 390px `document.documentElement.scrollWidth <= 390` and only one row; reduced motion → no running animation.
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Implement.
- [ ] Step 4: Run → PASS.
- [ ] Step 5: Commit `feat: two-row brick media belt with filters`.

### Task 5: Process strip, timeline, about, contact, footer

**Files:** Create `Process.astro`, `Timeline.astro`, `About.astro`, `Contact.astro`, `Footer.astro`, (résumé already copied in Task 1); modify `index.astro`; Test `tests/e2e/sections.spec.ts`.

Process steps exactly: Schematic → Layout → Assembly → Bring-up → Firmware / AI test. Timeline lists `experience` + `achievement` entries by date desc, each linking to its page. About: photo placeholder, bio from `person` (EE B.Tech @ VJTI 2023–2027), skills groups from the résumé: Hardware Design (KiCad, multi-layer PCB, power electronics, audio codec, battery management/charging), Embedded & Firmware (C/C++, ESP-IDF, Zephyr RTOS, UART/I2C/SPI/I2S, MQTT, RS-485), Test & Tools (oscilloscope, logic analyzer, Linux, Python, Git), AI-assisted firmware/test. Contact: email (`mailto:`), LinkedIn, GitHub (`https://github.com/${GITHUB_USER}`), Résumé. Footer as fab notes ("FAB NOTES: 1. Built with Astro…").

- [ ] Step 1: Tests: 5 process steps in that order; timeline has 4 items sorted by date desc; contact has `mailto:` link, GitHub link with `GITHUB_USER`, résumé link returns 200.
- [ ] Step 2–4: FAIL → implement → PASS.
- [ ] Step 5: Commit `feat: process, timeline, about, contact sections`.

### Task 6: Project pages

**Files:** Create `src/pages/work/[slug].astro`, `src/pages/404.astro`; Test `tests/e2e/project-page.spec.ts`.

`getStaticPaths` over the `work` collection. Layout: title, type tag, date, summary; cover; stages rendered only when present, in order schematic → pcb → assembly → bringup → firmware; Markdown body; gallery from `media`; `<KicadViewer entry=…/>` slot (placeholder div until Task 8) only when `kicad` set; links; back-to-work link (`/#work`).

- [ ] Step 1: Tests: every slug from the collection returns 200; a project with stages shows them in order; an experience with no stages shows no empty stage headings; unknown slug serves 404 page.
- [ ] Step 2–4: FAIL → implement → PASS.
- [ ] Step 5: Commit `feat: per-item work pages`.

### Task 7: KiCad export script

**Files:** Create `scripts/lib/kicad-cmds.mjs`, `scripts/kicad-export.mjs`; Test `tests/unit/kicad-cmds.test.ts`.

**Interfaces — Produces:**
- `buildExportCommands({slug, schematic?, pcb?}, workDir, outDir): string[][]` → argv arrays:
  - schematic: `['kicad-cli','sch','export','svg','--output', `${outDir}/${slug}/sch`, '--exclude-drawing-sheet', `${workDir}/${schematic}`]`
  - pcb front: `['kicad-cli','pcb','export','svg','--output', `${outDir}/${slug}/pcb-front.svg`, '--layers','F.Cu,F.Silkscreen,F.Mask,Edge.Cuts','--mode-single','--exclude-drawing-sheet', `${workDir}/${pcb}`]`
  - pcb back: same with `B.Cu,B.Silkscreen,B.Mask,Edge.Cuts` → `pcb-back.svg`, plus `'--mirror'`.
  (Verify flag names with `kicad-cli pcb export svg --help` on 10.0.8 before writing the test; adjust test + impl together.)
- `shouldExport(entry): boolean` → true iff `kicad` present and `publishLayouts !== false`.
- CLI: reads `src/content/work/*.md` frontmatter (use `gray-matter`, dev dep), for each exportable entry does `git clone --depth 1 --filter=blob:none --sparse --branch <ref> git@github.com:<repo>.git` (fallback https) into an `os.tmpdir()` dir, `git sparse-checkout set` the file dirs, runs commands with `execFileSync`, writes `public/kicad/<slug>/manifest.json` `{sch: string[], pcbFront?: string, pcbBack?: string, exportedAt}`; removes `public/kicad/<slug>/` for entries with `publishLayouts:false`. Per-entry failures logged and skipped; exit code 1 if any failed.

- [ ] Step 1: Tests: commands for schematic-only, pcb-only, both; `shouldExport` false for missing kicad and for `publishLayouts:false`.
- [ ] Step 2–4: FAIL → implement → PASS.
- [ ] Step 5: Run `npm run kicad:export` on the placeholder public-repo entry → `public/kicad/<slug>/manifest.json` exists and SVGs open.
- [ ] Step 6: Commit `feat: kicad-cli snapshot export script` (include generated SVGs).

### Task 8: KiCad viewer component

**Files:** Create `src/lib/kicad.ts`, `KicadViewer.astro`, `src/scripts/kicad-viewer.ts`, `src/scripts/panzoom.ts`, `public/vendor/kicanvas.js` (download `https://kicanvas.org/kicanvas/kicanvas.js`); modify `[slug].astro`, `index.astro` (featured board + select of all boards with snapshots); Test `tests/unit/kicad.test.ts`, `tests/e2e/viewer.spec.ts`.

**Interfaces — Produces:**
- `rawGithubUrl(repo: string, ref: string, path: string): string` → `https://raw.githubusercontent.com/${repo}/${ref}/${encodeURI(path)}`.
- `type ViewerState = 'nda' | 'snapshot' | 'snapshot+live' | 'live' | 'unavailable'`
- `viewerState(kicad: KicadCfg|undefined, hasSnapshot: boolean): ViewerState` — no kicad → `'unavailable'`; `publishLayouts false` → `'nda'`; mode `snapshot` → hasSnapshot ? `'snapshot'` : `'unavailable'`; mode `live` → hasSnapshot ? `'snapshot+live'` : `'live'`; mode `auto` → hasSnapshot ? `'snapshot+live'` : `'live'`.
- `hasSnapshot` determined at build by `fs.existsSync(public/kicad/<slug>/manifest.json)`.

UI: tabs Schematic (one sub-tab per sheet) / PCB Front / PCB Back over a pan/zoom (`panzoom.ts`: wheel zoom about cursor, drag pan, double-click reset, buttons +/−/reset). "Open interactive viewer" button (in `snapshot+live`/`live`) dynamically injects `<script type=module src=/vendor/kicanvas.js>` once, mounts `<kicanvas-embed controls="basic">` with `<kicanvas-source>` per file (raw URLs). Fallback: if after 8s the embed has no rendered `canvas` with non-zero size (check `embed.shadowRoot?.querySelector('canvas')`), remove it and show the snapshot (or, in `live`-only, an "Design files unavailable — view on GitHub" card) with a quiet note. `nda` → card "Design under NDA — photos and write-up only."

- [ ] Step 1: Unit tests for `rawGithubUrl` (path with spaces encoded) and all `viewerState` branches. E2E: snapshot tab shows an `<img>`/`<svg>` with non-zero size; zoom button changes transform; NDA entry shows NDA card and no viewer; route-intercept `raw.githubusercontent.com/**` → 404, click "Open interactive viewer", within 10s fallback note visible and viewer box height > 0.
- [ ] Step 2–4: FAIL → implement → PASS.
- [ ] Step 5: Manual: live viewer renders the public example board.
- [ ] Step 6: Commit `feat: hybrid kicad viewer with snapshot fallback`.

### Task 9: GitHub repo cards

**Files:** Create `src/lib/github.ts`, `GithubRepos.astro`; modify `index.astro`; Test `tests/unit/github.test.ts`.

**Interfaces — Produces:**
- `type RepoCard = { name: string; url: string; description?: string; language?: string; stars?: number; updated?: string }`
- `fetchRepoCards(user: string, featured: string[], fetchImpl = fetch): Promise<RepoCard[]>` — GET `https://api.github.com/repos/${user}/${name}` per featured name (header `Accept: application/vnd.github+json`, optional `GITHUB_TOKEN` env at build only); on any non-OK/throw for a repo, return `{name, url: https://github.com/${user}/${name}}` for it. Never throws. Preserves `featured` order.

- [ ] Step 1: Tests with mocked fetch: success maps fields; 403 → minimal card; network throw → minimal card; order preserved.
- [ ] Step 2–4: FAIL → implement → PASS. Section hidden if `featuredRepos` empty.
- [ ] Step 5: Commit `feat: build-time github repo cards`.

### Task 10: Deploy, responsive + a11y + performance pass

**Files:** Create `.github/workflows/deploy.yml` (`withastro/action` + `actions/deploy-pages`, on push to `main`), `README.md` (how to add an entry, run `kicad:export`, set username/domain, add `public/CNAME`); Test `tests/e2e/responsive.spec.ts`.

- [ ] Step 1: Tests: at 390, 768, 1440 widths, `scrollWidth <= innerWidth` on `/` and one `/work/*` page; all images have `alt`; all interactive elements reachable by Tab with visible focus ring (copper outline); zero console errors on `/`.
- [ ] Step 2–4: FAIL → fix → PASS.
- [ ] Step 5: Lighthouse via chrome-devtools MCP on `npm run preview` home: performance ≥ 90, accessibility ≥ 90. Fix regressions.
- [ ] Step 6: Screenshot 1440 + 390 and review against "clean, not messy"; adjust density/opacity if busy.
- [ ] Step 7: `npm test && npm run test:e2e && npm run build` all pass. Commit `chore: deploy workflow, responsive and a11y pass`.
