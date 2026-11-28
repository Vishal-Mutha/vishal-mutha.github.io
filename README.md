# Vishal Mutha — portfolio

Static Astro site styled like a lab notebook on engineering paper, with copper traces running through it.
Pages: home (hello + photo belt), `/work/`, `/work/<slug>/`, `/boards/` (KiCad viewer), `/notebook/`,
`/about/` and `/contact/`.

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
  publishLayouts: true        # false = NDA: no viewer, a short "under NDA" note instead
---
Optional longer write-up in Markdown.
```

## Photos and videos

Drop files into folders named after the entry; they appear on the home belt (shuffled on every visit),
in the photo grid on the entry's page, and in the click-to-enlarge viewer.

- **Photos:** `src/assets/gallery/<slug>/` (jpg, png, webp; any size, Astro optimizes them).
- **Videos:** `public/gallery/<slug>/` (short H.264 MP4 or WebM, ideally under ~5 MB).
  A poster is any image with the same name, e.g. `bringup.mp4` + `bringup.jpg`.
- **Captions come from file names:** `03-first-power-up.jpg` becomes "First power up" (a leading number
  only sets the order). Camera names like `IMG_2041.jpg` get no caption.
- Boards with a KiCad export also get their 3D render on the belt.
- The first photo becomes the entry's picture on cards; without photos, the 3D render, then
  `cover:` is used. `node scripts/make-placeholder-covers.mjs` makes a placeholder cover.
- **Your photo** on the about page: `src/assets/me.jpg`.

## KiCad boards

1. Fill in the `kicad` block of the entry.
2. Run `npm run kicad:export`. It clones each repo with your own git login (so private repos work),
   runs `kicad-cli`, and writes schematic sheets and one SVG per PCB layer to `public/kicad/<slug>/`,
   plus two 3D renders to `src/assets/renders/<slug>/`.
   - One entry: `npm run kicad:export -- --only <slug>`
   - From a local checkout: `npm run kicad:export -- --only <slug> --from ~/path/to/repo`
3. Commit the generated files.

Anything exported is public once deployed. For NDA work set `publishLayouts: false`; the export
then deletes old snapshots for that entry.

The viewer has three views: **Schematic** (with a sheet list), **PCB layers** (toggle each layer,
presets for top / bottom / copper / all, view from below) and **3D**. "Open in KiCanvas" loads the
current view's KiCad file from `raw.githubusercontent.com`, so it only works for **public** repos;
if it can't load, visitors are put back on the exported view.

## Settings

`src/config.ts` holds the site URL, GitHub username, bio, skills, the "on my bench" board shown on the
home page (`bench`), the contact page topics (`talkAbout`) and the repos shown on the about page (`featuredRepos`).

## Deploying (GitHub Pages)

1. Create a GitHub repo named **`Vishal-Mutha.github.io`** and push this project to its `main` branch.
2. In the repo: Settings → Pages → Build and deployment → Source: **GitHub Actions**.
3. Every push to `main` builds and deploys to https://vishal-mutha.github.io.

### Custom domain later

1. Change `SITE_URL` in `src/config.ts` to `https://yourdomain.com`.
2. Add `public/CNAME` containing just `yourdomain.com`.
3. Point the domain's DNS at GitHub Pages and set the domain under Settings → Pages.
