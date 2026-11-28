# Vishal Mutha — portfolio

Static Astro site on a matte-black "PCB" theme: a two-row media belt, a page per project, and a
KiCad viewer (exported SVG snapshots plus an optional live viewer powered by KiCanvas).

## Everyday commands

```bash
npm install
npm run dev            # http://localhost:4321
npm run build          # production build into dist/
npm test               # unit tests (Vitest)
npm run test:e2e       # browser tests (Playwright; builds the site with test fixtures)
npm run kicad:export   # regenerate schematic/PCB snapshots (needs kicad-cli)
```

## Add or edit a project, experience or achievement

Each item is one Markdown file in `src/content/work/<slug>.md`; the page lives at `/work/<slug>/`.

```yaml
---
title: ESP32-S3 FOC motor driver
type: project                 # project | experience | achievement
date: 2026-08-01
endDate: 2026-09-30           # optional
role: Electronics Intern      # optional (experience)
org: Company, City            # optional
summary: One or two sentences, shown on cards and at the top of the page.
tags: [KiCad, ESP-IDF]
cover: ../../assets/work/<slug>/cover.jpg
featured: true                # featured items come first
order: 1                      # lower comes first
draft: false                  # true hides it from the live site
media:                        # photos and short videos for the gallery and the belt
  - { src: /media/<slug>/bringup.mp4, kind: video, poster: /media/<slug>/bringup.jpg, alt: Bring-up on the bench }
  - { src: /media/<slug>/assembled.jpg, kind: image, alt: Assembled board }
stages:                       # each one is optional; shown in this order
  schematic: ...
  pcb: ...
  assembly: ...
  bringup: ...
  firmware: ...
links:
  repo: https://github.com/Vishal-Mutha/<repo>
kicad:                        # optional
  repo: Vishal-Mutha/<repo>
  ref: main
  schematic: path/to/board.kicad_sch
  pcb: path/to/board.kicad_pcb
  sheets: []                  # extra hierarchical sheets, for the live viewer
  mode: auto                  # auto | snapshot | live
  publishLayouts: true        # false = NDA: no viewer, a "Design files are private" card instead
---
Optional longer write-up in Markdown.
```

- **Cover images** go in `src/assets/work/<slug>/` (any size; Astro optimizes them).
  `node scripts/make-placeholder-covers.mjs` makes a placeholder for entries that lack one.
- **Videos** go in `public/media/<slug>/`. Keep them short and small (H.264 MP4 or WebM, under ~5 MB),
  and give each a poster image. The first video in `media` plays in the belt.

## KiCad boards

1. Fill in the `kicad` block of the entry.
2. Run `npm run kicad:export`. It clones each repo with your own git login (so private repos work),
   runs `kicad-cli`, and writes SVGs to `public/kicad/<slug>/`.
   - One entry: `npm run kicad:export -- --only <slug>`
   - From a local checkout: `npm run kicad:export -- --only <slug> --from ~/path/to/repo`
3. Commit the generated files.

Anything exported is public once deployed. For NDA work set `publishLayouts: false`; the export
then deletes old snapshots for that entry.

The live viewer loads files from `raw.githubusercontent.com`, so it only works for **public** repos.
If it can't load, visitors see the snapshot instead.

## Settings

`src/config.ts` holds the site URL, GitHub username, bio, skills and the repos shown in the GitHub section
(`featuredRepos`).

## Deploying (GitHub Pages)

1. Create a GitHub repo named **`Vishal-Mutha.github.io`** and push this project to its `main` branch.
2. In the repo: Settings → Pages → Build and deployment → Source: **GitHub Actions**.
3. Every push to `main` builds and deploys to https://vishal-mutha.github.io.

### Custom domain later

1. Change `SITE_URL` in `src/config.ts` to `https://yourdomain.com`.
2. Add `public/CNAME` containing just `yourdomain.com`.
3. Point the domain's DNS at GitHub Pages and set the domain under Settings → Pages.
