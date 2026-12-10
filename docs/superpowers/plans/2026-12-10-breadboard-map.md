# Breadboard Wiring Map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Project pages grouped into four sections. Each page shows its media first, then the description, then a static breadboard map: real part photos on a drawn breadboard, joined by flat, cut-to-length jumper wires. The first page done this way is the note detection machine.

**Architecture:**
- **Data:** two new Astro content collections, both YAML:
  - `parts`: a reusable library of part photos with their pin positions;
  - `wiring`: one file per project listing boards, placed parts and wires.
- **Geometry:** a pure module, `src/lib/breadboard.ts`, turns wiring data into resolved coordinates and SVG path strings, and is unit-tested.
- **Rendering:** `BreadboardMap.astro` draws one inline SVG at build time. The only runtime JS is a dialog toggle for viewing it full size.

**Tech Stack:** Astro 5 content collections (glob loader, YAML), Zod (`astro/zod`), sharp (already installed, used for photo cut-outs), Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-10-breadboard-map-design.md`

## Global Constraints
- No dragging, physics or animated wires. The map is static.
- Section order and labels:
  1. `hackathon` → "Hackathon builds"
  2. `sra` → "SRA projects"
  3. `internship` → "Internships"
  4. `side-quest` → "Side quests"
- Page order: photos and videos → description (prose, GitHub link, event and result) → "How it's wired" map → existing "How it went" log, Files and KiCad viewer.
- Wire palette, exactly: `red #d8342c`, `black #2b2b2b`, `yellow #e6c43a`, `green #3fae5a`, `blue #3a7bd5`, `orange #e8862a`, `purple #9b59d0`, `white #e4e1da`.
- The YouTube player loads from `https://www.youtube-nocookie.com/embed/<id>` only after a click. The poster image is self-hosted, so YouTube gets no request on page load.
- Part photos: prefer Wikimedia Commons or other free licences. Record the source and licence for each in `src/assets/parts/CREDITS.md`.
- Matte-black site palette and tokens from `src/styles/tokens.css`. Don't use hiring-manager framing in the copy.
- Note detection facts:
  - TSEC Tech-a-Thon 2024 by Electroverse, a 48-hour hardware hackathon, 1st place;
  - YouTube ID `8mYdH9kHAQE`;
  - no repo link.
- The commit trailer is `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Stop the dev server (`npx astro dev stop`) before `npx playwright test`, then restart it with `(npx astro dev --port 4321 > /dev/null 2>&1 &)`.

## Review Focus
1. **A wiring file names a pin or hole that doesn't exist** (a typo like `esp.GPIO43`). The build must fail with a message naming the file and the bad ref, never draw a wire to (0,0). Covered by a Task 2 test.
2. **A part's photo file is missing.** The map still renders, with a labelled placeholder rectangle at the part's position. Covered by a Task 3 test (`placeholder` flag).
3. **A project has no wiring file.** No "How it's wired" section appears and nothing breaks. Covered by a Task 4 e2e test on a page without one.
4. **Phone width (390px).** The map scales to the width without horizontal page overflow, and the full-size dialog opens and can be scrolled. Covered by a Task 4 e2e test.
5. **Filter chips on the grouped work page.** A section whose cards are all filtered out hides its heading. Covered by a Task 1 e2e test.

---

### Task 1: Categories, event fields and video fields; grouped work page

**Files:**
- Modify: `src/lib/schema.ts`, `src/lib/work.ts`, `src/pages/work/index.astro`, every `src/content/work/*.md` (add `category:`), `src/content/work/note-detection-machine.md`
- Test: `tests/unit/schema.test.ts`, `tests/e2e/work.spec.ts`

**Interfaces:**
- Produces:
  - `CATEGORIES = ['hackathon','sra','internship','side-quest'] as const`;
  - `CATEGORY_LABEL: Record<Category,string>` (labels as in Global Constraints);
  - schema fields `category` (enum, default `'side-quest'`), `event?: string`, `result?: string`, `videos: {youtube: string; title: string}[]` (default `[]`; `youtube` matches `/^[\w-]{11}$/`).
  - `getWork()` keeps its existing sort.
  - New `groupByCategory(work: WorkEntry[]): {category: Category; label: string; entries: WorkEntry[]}[]`: only non-empty groups, in `CATEGORIES` order.

- [ ] **Step 1: Write the failing tests** in `schema.test.ts`:
  - `it('defaults category to side-quest and videos to []')`: parse `valid` and expect `out.category === 'side-quest'` and `out.videos` toEqual `[]`.
  - `it('rejects an unknown category')`: `{...valid, category: 'misc'}` throws.
  - `it('accepts a hackathon entry with event, result and a YouTube id')`: `{...valid, category:'hackathon', event:'TSEC Tech-a-Thon 2024', result:'1st place', videos:[{youtube:'8mYdH9kHAQE', title:'Demo'}]}` parses.
  - `it('rejects a malformed YouTube id')`: `videos:[{youtube:'nope', title:'x'}]` throws.
- [ ] **Step 2:** Run `npx vitest run tests/unit/schema.test.ts`. Expected: these 4 fail.
- [ ] **Step 3:** Implement the schema fields. Add `groupByCategory` to `src/lib/work.ts`, where it is pure: it takes the array and imports `CATEGORIES` and `CATEGORY_LABEL` from schema.ts.
- [ ] **Step 4:** Set `category:` in the content files:
  - **sra:** sra-board-25-26, micromouse, mario-without-ros, sra-electronics-head, workshops-250
  - **internship:** kdail-uwb-rtls, eyecandy-robotics
  - **hackathon:** note-detection-machine
  - everything else keeps the default.

  In `note-detection-machine.md`:
  - set `title: Indian note detection machine`, `date: 2024-01-01`, `event: TSEC Tech-a-Thon 2024 by Electroverse, a 48-hour hardware hackathon`, `result: 1st place`, `videos: [{ youtube: 8mYdH9kHAQE, title: The machine accepting and rejecting notes }]`, `tags: [ESP32, TCS3200, BH1750, L298N]`;
  - set `summary:` to under 200 characters, from the spec's "How it works";
  - write the body as three short first-person paragraphs covering exactly the spec's "How it works" bullets, with nothing invented.
- [ ] **Step 5:** In `work/index.astro`, render one `<section class="group" data-group>` per group. Each section holds an `<h2>` with the label and its own `<ul class="cards" data-cards>`. Card markup and filter chips stay as they are. The filter script also sets `section.hidden` when none of the section's `li` are visible.
- [ ] **Step 6: Write the e2e test** `test('work page is grouped into sections, and empty sections hide when filtering')`:
  - The headings "Hackathon builds", "SRA projects", "Internships" and "Side quests" are visible.
  - The "Hackathon builds" section contains the link "Indian note detection machine".
  - After clicking the `Experience` chip, the "Hackathon builds" heading is hidden and "Internships" is visible.
- [ ] **Step 7:** Run `npx vitest run`, then `npx astro check`, then stop the dev server and run `npx playwright test`. Expected: everything passes. The existing `work page filters by kind` test still passes, because `[data-cards] > li` spans all the lists.
- [ ] **Step 8:** Commit with `feat: project sections and hackathon/video fields`.

### Task 2: Breadboard geometry and wiring data

**Files:**
- Create: `src/lib/breadboard.ts`, `tests/unit/breadboard.test.ts`
- Modify: `src/content.config.ts` (add the `parts` and `wiring` collections)

**Interfaces:**
- Produces, from `src/lib/breadboard.ts`:
  - `PITCH = 18` (SVG units per 2.54 mm).
  - `boardSize(size: 'full'|'half'): {w:number; h:number; cols:63|30}`.
  - `holeXY(board: BoardPlacement, hole: string): [number, number]`.
    - `hole` is a row letter `a`–`j` followed by a column number (`'c20'`), or a rail: `tp`/`tn` for the top + and − rails, `bp`/`bn` for the bottom ones, followed by a column (`'tp5'`).
    - It throws `Error("unknown hole bb1.z99")` for anything else.
  - Zod schemas:
    - `partSchema = {name: string; photo?: string; w: number; pins: Record<string,[number,number]>; anchor: string}`. Pin coordinates are px on the photo at width `w`. `anchor` is the pin that lands on the placement point.
    - `wiringSchema = {boards: BoardPlacement[]; parts: Placement[]; wires: Wire[]}`:
      - `BoardPlacement = {id: string; size: 'full'|'half'; x: number; y: number}`;
      - `Placement = {id: string; part: string; at: string | [number,number]; rotate?: 0|90|180|270}`; `at` is a hole ref `'bb1.c20'` or absolute px;
      - `Wire = {from: string; to: string; color: WireColor; via?: (string|[number,number])[]}`.
    - `WIRE_COLORS: Record<WireColor,string>`, using the palette from Global Constraints.
  - `resolveWiring(w: Wiring, parts: Record<string, Part>, file: string): Resolved`.
    - `Resolved = {width, height, boards: (BoardPlacement & {w,h,cols})[], parts: {id, name, photo?: string, x, y, w, h?, rotate, placeholder: boolean, pins: Record<string,[number,number]>}[], wires: {color: string; points: [number,number][]}[]}`.
    - A ref `x.y` resolves to a board hole when `x` is a board id, and otherwise to a placed part's pin.
    - It throws `Error(\`${file}: unknown ref "${ref}"\`)` for an unknown part id or pin.
    - `placeholder` is true when the part has no `photo` or the file isn't in `src/assets/parts/`. The existence check is passed in as an optional `hasPhoto(name) => boolean`, defaulting to `() => true`, so the module stays pure.
    - `width` and `height` are the bounding box of everything plus 24px of padding. All coordinates are shifted so the box starts at 0,0.
  - `wirePath(points: [number,number][], r = 8): string`: an SVG path with straight segments and arcs or quadratic curves of radius `r` at the corners. Two points give a straight `M…L…`.

**Breadboard geometry** (pins this down so the photos line up):
- Column `c` sits at `x + 2*PITCH + (c-1)*PITCH`.
- Row y offsets from the board's `y`, in PITCH units:
  - `tn` 1, `tp` 2
  - `a`–`e` 4–8
  - (channel)
  - `f`–`j` 10–14
  - `bp` 16, `bn` 17
- Board height is `19*PITCH`. Width is `(cols+3)*PITCH`.
- Rail holes skip every 6th column (`(c-1)%6 === 5`), and `holeXY` throws for those.

- [ ] **Step 1: Write the failing tests** in `breadboard.test.ts`:
  - `holeXY({id:'bb1',size:'full',x:0,y:0}, 'a1')` equals `[36, 72]`; `'j63'` equals `[36+62*18, 14*18]`; `'tp1'` equals `[36, 36]`.
  - `holeXY` throws `/unknown hole/` for `'k1'`, `'a64'` and `'tp6'`.
  - `resolveWiring` with one board, part `esp` (pins `{VIN:[0,0], GPIO34:[36,0]}`, anchor `VIN`) at `'bb1.c20'`, and one wire `esp.GPIO34 → bb1.a30`: the wire has 2 points, and the first one is hole `c22` (36px = 2 pitches to the right), after the padding shift.
  - A `via` hole is inserted between the two ends, in order.
  - Unknown refs throw `/wiring\/x.yaml: unknown ref "esp.GPIO43"/` and `/unknown ref "nope.VIN"/`.
  - A colour outside `WIRE_COLORS` fails `wiringSchema.parse`.
  - `placeholder` is true when `hasPhoto` returns false.
  - `wirePath([[0,0],[100,0]])` matches `/^M0 0 L100 0$/`. A 3-point L-shape path contains one `Q`, or `A`, segment.
- [ ] **Step 2:** Run `npx vitest run tests/unit/breadboard.test.ts`. Expected: FAIL, because the module doesn't exist yet.
- [ ] **Step 3:** Implement `src/lib/breadboard.ts` to the interfaces above. Rotation turns pin offsets about the anchor in 90° steps. Register the collections in `content.config.ts`:
  - `parts`: `glob({pattern:'*.yaml', base:'./src/content/parts'})`, schema `partSchema`;
  - `wiring`: the same in `./src/content/wiring`, schema `wiringSchema`.

  The entry id is the file name, which for wiring is the work slug.
- [ ] **Step 4:** Run `npx vitest run`. Expected: PASS.
- [ ] **Step 5:** Commit with `feat: breadboard geometry and wiring data`.

### Task 3: Part photos and the parts library

**Files:**
- Create:
  - `scripts/cutout-parts.mjs`;
  - `src/assets/parts/*.png`: esp32-devkit, tcs3200, bh1750, ir-sensor, l298n, tt-motor, 18650-3s;
  - `src/assets/parts/CREDITS.md`;
  - `src/content/parts/*.yaml`, one per photo.
- Test: `tests/unit/breadboard.test.ts`, which gains a library check.

**Interfaces:**
- Consumes: `partSchema` and `PITCH` from Task 2.
- Produces: part ids `esp32-devkit`, `tcs3200`, `bh1750`, `ir-sensor`, `l298n`, `tt-motor`, `18650-3s`. Their `pins` use the pin names from the spec's wiring table: `3V3, GND, VIN, GPIO13, GPIO14, GPIO21, GPIO22, GPIO25, GPIO26, GPIO27, GPIO32, GPIO33, GPIO34, GPIO35`; `S0–S3, OUT, OE, VCC`; `SDA, SCL, ADDR`; `12V, 5V, ENA, IN1, IN2, OUT1, OUT2`; `M+, M-`; `+, -`.

- [ ] **Step 1:** Find one photo per part, preferring top-down views and free licences: use Wikimedia Commons search, otherwise manufacturer pages. Download each into a fresh directory under the scratchpad, never into the repo. Record the URL, author and licence in `CREDITS.md`.
- [ ] **Step 2:** Write `scripts/cutout-parts.mjs <in> <out.png> [--tol 28]`. Using sharp's raw pixel buffer, it flood-fills from every edge pixel through pixels within `tol` of the corner colour, sets those pixels transparent, feathers the alpha edge by 1px, trims, and writes a PNG.
- [ ] **Step 3:** Cut out each photo into `src/assets/parts/<id>.png`, then view each one. If the background wasn't plain, retry with a different `--tol` or a tighter crop.
- [ ] **Step 4:** Write `src/content/parts/<id>.yaml` for each part.
  - Set `w` so that pin spacing on the photo equals `PITCH`, for example 0.1″ headers 18px apart.
  - Measure pin pixel positions by viewing the photo scaled to that width.
  - Breadboard parts (`esp32-devkit`, `tcs3200`, `bh1750`, `ir-sensor`) must have pins that are integer multiples of `PITCH` apart.
- [ ] **Step 5: Add a test** `it('every library part has its anchor among its pins, and breadboard parts sit on the 0.1" grid')`. It loads the YAML files with the `yaml` package if present, or with `fs` plus Astro's bundled `js-yaml`. For each part it asserts that `pins[anchor]` is defined. For the four breadboard parts, every pin offset from the anchor divided by `PITCH` must be within 0.15 of an integer.
- [ ] **Step 6:** Run `npx vitest run`. Expected: PASS.
- [ ] **Step 7:** Commit with `feat: part photo library`.

### Task 4: BreadboardMap, YouTube embed, page order and note-detection wiring

**Files:**
- Create: `src/components/BreadboardMap.astro`, `src/components/YoutubeLite.astro`, `src/content/wiring/note-detection-machine.yaml`, `src/assets/video-posters/8mYdH9kHAQE.jpg`
- Modify: `src/pages/work/[slug].astro`
- Test: `tests/e2e/work.spec.ts`

**Interfaces:**
- Consumes: `resolveWiring`, `wirePath`, `WIRE_COLORS`, `boardSize`, `holeXY` and `PITCH` from Task 2; the parts collection from Task 3; `videos`, `event` and `result` from Task 1.
- Produces:
  - `<BreadboardMap slug={string} title={string} />`, which renders nothing when there's no wiring entry for the slug;
  - `<YoutubeLite id={string} title={string} />`.

- [ ] **Step 1:** Write `note-detection-machine.yaml` from the spec's wiring table:
  - one `full` board `bb1`;
  - `esp32-devkit` straddling the channel;
  - the three sensors plugged into `bb1` with their pins in free columns;
  - 3V3 and GND carried on the `tp` and `tn` rails with short jumpers;
  - `l298n`, `18650-3s` and `tt-motor` at absolute px to the right of and below the board;
  - `via` points so parallel wires run neatly and don't cross pins.
- [ ] **Step 2: Write the failing e2e tests:**
  - `test('note detection page: video, then description, then the wiring map')`:
    - On `/work/note-detection-machine/`, the `button` named `/Play.*video/` comes before `.prose` in the DOM, which comes before the heading "How it's wired".
    - The text `TSEC Tech-a-Thon 2024` and `1st place` are visible.
    - `[data-map] svg path[data-wire]` has a count of at least 20.
    - No `iframe` exists before the click. After clicking play, an `iframe[src*="youtube-nocookie.com/embed/8mYdH9kHAQE"]` exists.
  - `test('pages without a wiring file have no map')`: `/work/esp32s3-foc-bldc/` has no "How it's wired" heading.
  - `test('the map fits a phone and opens full size')`:
    - At viewport 390×844, `document.documentElement.scrollWidth <= 390`.
    - Clicking `button` named "View full size" shows a `dialog[open]` containing the svg.
    - Pressing Escape closes it.
- [ ] **Step 3:** Run them (stop the dev server first). Expected: FAIL.
- [ ] **Step 4:** Implement `YoutubeLite.astro`:
  - The self-hosted poster `<Image>` in a 9:16 frame, `max-height: 80vh`, with a round copper play button. The button's `aria-label` is `Play video: {title}`.
  - On click, swap in `<iframe src="https://www.youtube-nocookie.com/embed/{id}?autoplay=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title={title}>`.
  - Download the poster once with `curl -sL https://i.ytimg.com/vi/8mYdH9kHAQE/hqdefault.jpg -o src/assets/video-posters/8mYdH9kHAQE.jpg`.
- [ ] **Step 5:** Implement `BreadboardMap.astro`. It gets the wiring entry plus all parts, calls `resolveWiring` with `hasPhoto` checking `import.meta.glob('/src/assets/parts/*.png')`, and emits `<section data-map aria-labelledby>` containing:
  - an `<h2>How it's wired</h2>`;
  - one `<svg viewBox="0 0 W H" role="img" aria-label="Wiring of {title}">`, which draws in this order:
    1. **Boards:**
       - an off-white `#eeeae2` rounded rect;
       - a channel groove;
       - holes as `#3a3631` 5px squares with rounded corners;
       - red and blue rail lines;
       - column numbers every 5 and row letters, in small mono `#8d887f`.
    2. **Part photos:**
       - an `<image>` using the optimised `getImage` src, with a soft drop-shadow filter;
       - a placeholder (dashed rect plus name) when `placeholder` is true;
       - a mono name label under each part.
    3. **Wires**, each a `<g data-wire>` of:
       - a shadow path (`rgba(0,0,0,.35)`, width 8, translate 1.5 2.5);
       - the colour path (width 6.5, `stroke-linecap: round`);
       - a highlight path (lighter mix, width 1.6, opacity .5, translate -0.8 -1);
       - at each end, a 3px grey `#b8b8b8` stub circle for the stripped tip.
  - a `<button>View full size</button>` that opens a `<dialog>` holding a clone of the svg at `width = W px`, scrollable, closed by Escape or a close button.

  The svg scales with `width: 100%; height: auto`.
- [ ] **Step 6:** Reorder `[slug].astro` so it runs:
  1. header: date, h1, summary, meta, with `event` and `result` added as a line in the meta;
  2. media: the cover figure, each `YoutubeLite`, the PhotoGrid;
  3. `.prose` with the GitHub button moved directly under it;
  4. `BreadboardMap`;
  5. the existing "How it went" log;
  6. the KiCad files section.
- [ ] **Step 7:** Run `npx vitest run`, `npx astro check`, then (dev server stopped) `npx playwright test`. Expected: all pass.
- [ ] **Step 8:** Take screenshots of `/work/note-detection-machine/` at 1536×864 and 390×844 with `node .superpowers/shot.mjs <url> <out> <w> <h> 1`, and view them. Fix overlapping labels, wires crossing photos, or photos that don't line up before committing. Then run the impeccable detector `--changed`.
- [ ] **Step 9:** Commit with `feat: breadboard wiring map and video on project pages`, then restart the dev server.
