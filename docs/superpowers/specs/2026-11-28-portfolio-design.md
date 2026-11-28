# Portfolio Website — Design ("Routed PCB")

## Context / why
Vishal designs, assembles, and tests electronics, and writes test firmware with heavy AI assistance. He wants a personal portfolio that **attracts startup hiring managers** (plus some clients) and that he's proud of. Startups value people who own the whole loop: schematic → PCB → assembly → bring-up → firmware/test. The site should prove that loop with real artifacts (photos, videos, live KiCad files).

Project folder: `/home/vishal/portfolio/portfolio_website` (empty, not a git repo). Tools present: node 24, npm, git, kicad-cli 10.0.8. No `gh`.

## Goals
- Two-layer brick-offset media belt (photos + videos) scrolling right→left, covering ~10 projects, 2 experiences, 2 achievements.
- About, Contact, GitHub sections; résumé download; clear "let's talk" CTA (for startups/clients).
- KiCad schematic + PCB viewer fed from his GitHub repos (paths he provides).
- Background of faint electronic components (resistors, caps, ICs) with transparency.
- Minimal, a little interactive. **Aesthetic and clean — must never look messy.**

## Non-goals
- No CMS, backend, login, blog, analytics dashboard.
- No private-repo token in the browser.

## Anti-goals (failure even if it "works")
- Busy/cluttered: too many moving things at once, dense background, competing accents.
- Slow: heavy JS bundle, autoplaying full-res videos.
- KiCad viewer showing a blank/broken box.

## Approaches considered
1. **Astro static site — chosen.** One Markdown file per project, a page per project (linkable in applications), near-zero JS, free GitHub Pages hosting.
2. Plain HTML/JS + one JSON — simplest but per-project pages get awkward.
3. Next.js/React — heavier than needed, fights "minimal".
User picked Astro and asked for something "out of the box" → concept **Routed PCB** chosen over "Scope/test bench" and "Serial console boot".

## Decided by the user
- Astro. Routed PCB concept. **Matte-black solder mask** base.
- Repo visibility unknown → support both live and snapshot viewing per project.
- Clean/aesthetic over flashy.
- **Per-project `publishLayouts` toggle**: `false` → no export, no viewer; show photos + write-up and a clean "Design under NDA / private" card in the viewer slot.
- **Hosting at `<username>.github.io`** (repo named `<username>.github.io`, root path, no `base`). Custom domain later = add `public/CNAME` + change `site` in one place (`src/config.ts`). GitHub username not yet given → placeholder in `src/config.ts`.

## Builder calls (mine, correct if wrong)
- GitHub cards: REST can't return pinned repos without a token → hand-kept `featuredRepos` list in `src/config.ts`, details fetched at build.
- Experiences/achievements also get pages; the schematic→firmware stages are optional per entry.
- Filtered belt with few items repeats tiles to keep the loop seamless.

## Design

### Visual system (restraint rules)
- Palette: matte black mask `#0b0d0c`, raised surface `#141716`, copper `#c8894a` (single accent; gold `#d9b36c` only for active/hover), silkscreen white `#e9e6df`, muted text `#8a8f8b`. No other accent colors.
- Type: one mono for labels/silkscreen (JetBrains Mono / IBM Plex Mono), one clean sans for body (Inter). Generous whitespace, 8px spacing grid, max content width ~1100px.
- Only **one** thing moves strongly at a time: the belt. Trace animation and background drift are slow and subtle.
- `prefers-reduced-motion`: belt and background freeze; trace shows fully drawn.

### Background
- Inline SVG layer of component outlines (0805 resistor, electrolytic + ceramic cap, SOIC-8, QFP-32, crystal, diode, inductor), drawn as thin silkscreen-style strokes at **4–7% opacity**, sparse (~15–20 items per viewport, spaced on a loose grid with jitter, never overlapping content-heavy zones).
- Very slow drift + tiny cursor parallax. Pure CSS/vanilla JS, no canvas library.

### Page layout (home)
1. **Header** — silkscreen-style "VISHAL · REV A" wordmark; nav items are small round **pads**; hovering a pad lights its short trace.
2. **Hero** — one line role statement ("I take boards from schematic to bring-up — and write the firmware that tests them."), CTA buttons: *View work*, *Résumé*, *Contact*.
3. **Copper trace spine** — an SVG path on the left gutter that draws itself as you scroll (stroke-dashoffset tied to scroll). Each section header sits on a **via** that lights when reached.
4. **Work belt** — two rows styled as SMT reel tape (sprocket holes along edges, subtle). Row 2 offset by half a tile (brick). Continuous right→left CSS animation (duplicated track for seamless loop), rows at slightly different speeds. Hover: pause belt, lift tile, show title + tag (Project / Experience / Achievement). Click: go to the item's page. Videos: short muted looping clips, lazy-loaded, play only when in view, poster image fallback. Small filter chips above: All · Projects · Experience · Achievements.
5. **Process strip** — 5 steps (Schematic → Layout → Assembly → Bring-up → Firmware/AI test) as a minimal horizontal flow, the story startups care about.
6. **KiCad section** — featured board(s) with the viewer (see below) + "browse all boards" select.
7. **Experience & Achievements** — compact timeline cards.
8. **About** — photo, short bio, skills grouped (Design / Assembly / Test / Firmware / AI tooling).
9. **Contact** — email, LinkedIn, GitHub, résumé; footer styled as board fab notes.

### Project pages (`/work/<slug>`)
Markdown frontmatter + body. Sections: overview, then stages (schematic → PCB → assembled → bring-up/test → firmware & how AI was used), gallery, embedded KiCad viewer, links (repo, docs).

### Content model (Astro content collections, Zod-validated)
```yaml
title, slug, type: project|experience|achievement, date, summary, tags[],
cover: image, media: [{src, kind: image|video, poster?, alt}],
featured: bool, order: number,
kicad?: { repo: "user/repo", ref: "main", schematic?: "path/to/x.kicad_sch",
          pcb?: "path/to/x.kicad_pcb", sheets?: [paths], mode: live|snapshot|auto,
          publishLayouts: bool (default true) }
```
Media lives in `src/assets/work/<slug>/` (images optimized by Astro `<Image>`); videos in `public/media/<slug>/` (user should supply short H.264/WebM clips ≤ ~5 MB).

### KiCad viewer (hybrid — because KiCanvas is alpha, KiCad 9/10 support partial, open load-failure issues)
- **Snapshot (always available, the default view):** local script `npm run kicad:export` reads every project's `kicad` block, fetches the files (shallow sparse git clone using the user's own git credentials, so private repos work), runs `kicad-cli sch export svg` and `kicad-cli pcb export svg` (front/back copper + silkscreen layer sets), writes to `public/kicad/<slug>/`. Outputs are committed. Shown in a clean pan/zoom SVG viewer (small vanilla pan/zoom, no heavy lib), with tabs Schematic / PCB-Front / PCB-Back.
- **Live (public repos, mode live/auto):** "Open interactive viewer" button lazily loads self-hosted `kicanvas.js` (vendored in `public/vendor/`) and mounts `<kicanvas-embed controls="basic">` with `raw.githubusercontent.com/<repo>/<ref>/<path>` sources. If it fails to render within a timeout, fall back to the snapshot with a quiet note. Never show a blank box.
- **GitHub section:** fetch public repos + pinned/featured list at build time via GitHub REST API (unauthenticated; cached), rendered as minimal cards. No runtime API calls.

### Tech
- Astro (latest stable), TypeScript, plain CSS with custom properties (no Tailwind — keeps markup clean), no UI framework; tiny vanilla scripts for belt filters, trace scroll, background, viewer.
- Fonts self-hosted via `@fontsource`.
- Deploy: GitHub Pages via official Astro GitHub Action (`withastro/action`). Custom domain optional.

## Left to the builder
Exact component SVG drawings, animation timings, breakpoints (belt collapses to one row + swipe on mobile), file/component naming, placeholder content (realistic dummy entries + placeholder images until Vishal supplies real ones).

## Implementation steps (after approval)
1. Save this design to `portfolio_website/docs/superpowers/specs/2026-11-28-portfolio-design.md`; `git init`.
2. Scaffold Astro (`npm create astro@latest` minimal, TS strict) + fonts; design tokens in `src/styles/tokens.css`.
3. Layout + header pads + background component layer.
4. Content collection schema + 14 placeholder entries.
5. Belt component (brick rows, tape styling, filters, hover/click, lazy video).
6. Trace spine + vias; remaining home sections (process, experience, about, contact).
7. Project page template.
8. KiCad: export script, snapshot viewer, lazy KiCanvas live mode with fallback.
9. GitHub repo cards (build-time fetch).
10. Reduced-motion, responsive, accessibility pass; GitHub Pages workflow.

## What I'll need from Vishal (no installs required now)
- Name/handle, bio, links (email, LinkedIn, GitHub username), résumé PDF.
- Per item: title, summary, photos/short videos, and KiCad repo + paths.
- Optional later: fix the Claude Code GitHub plugin auth (currently fails to connect) — not required for the site.

## Verification
- `npm run build` passes with zero content-schema errors; `npm run preview`.
- Playwright: screenshot home at 1440px and 390px; confirm belt animates, pauses on hover, filters work, tile click routes to project page; reduced-motion emulation freezes motion; no console errors.
- KiCad: run `kicad:export` on one real public repo → SVGs render; live viewer loads it; break the URL → snapshot fallback appears.
- Lighthouse (chrome-devtools) performance & accessibility ≥ 90 on home.
- Visual review against the "clean, not messy" anti-goal before calling done.
