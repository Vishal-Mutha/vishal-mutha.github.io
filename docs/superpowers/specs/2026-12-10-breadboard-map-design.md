# Project pages with a breadboard wiring map

Date: 2026-12-10. Status: approved by Vishal on 2026-12-10.

## Intent
Each project page should show how the build is wired, and that wiring view matters to Vishal more than anything else on the page. It shows real photos of the actual parts plugged into a drawn breadboard, joined by solid-colour jumper wires that are cut to length, lie flat, and bend down into the holes. His reference photo shows exactly this. The photos are shot at mismatched angles on purpose, because it looks quirky.

This is Vishal's own showcase. Don't frame anything around hiring managers.

## Goals
- Projects are grouped into four sections: **Hackathon builds · SRA projects · Internships · Side quests**. "Side quests" is the approved name for personal projects.
- Every project page runs in this order:
  1. main photos and videos;
  2. a description, with the GitHub link when there is one;
  3. the breadboard wiring map.
- The first project is the **Indian note detection machine**, under Hackathon builds.
- After that come the SRA projects: Micromouse, SRA Board, Wall-E and MARIO.

## Non-goals
- No dragging, physics or animated wires. Vishal dropped these explicitly to keep things simple.
- No full schematic. The map shows parts and the wires between them.

## Anti-goals
- The map must not turn into a tangle of wires. Wires run in neat, mostly parallel lengths, the way they do on his reference breadboard.
- No broken or blank images when a photo is missing. A missing photo shows a labelled placeholder board.

## Approaches considered
1. **Real part photos on a drawn breadboard, built from a data file. Chosen by Vishal ("it will look quirky").** The site draws the breadboard and the wires. Each part is a cut-out photo placed over the holes it uses.
2. Everything drawn: breadboard, parts and wires. It would look tidier and line up perfectly. Vishal rejected it as less quirky.
3. A draggable map where the wires follow the parts with rope physics. I built a spike. Vishal dropped it ("no need for dragging, complexity also reduces").
4. One hand-made image per project. Rejected because every wiring change would mean redrawing the whole image.

## Design

### Data, one file per project: `src/content/wiring/<slug>.yaml` (my call)
```yaml
boards:                     # drawn breadboards; full-size is 63 columns × rows a–j plus two power rails each side
  - { id: bb1, size: full, x: 0, y: 0 }
parts:
  - id: esp
    name: ESP32 DevKit (WROOM-32)
    photo: esp32-devkit.png     # in src/assets/parts/, background cut out
    on: { board: bb1, col: 20, row: c }   # where its first pin sits; or { x, y } for parts off the board
    pins: { GPIO34: [3, 0], VIN: [0, 0], ... }   # pin offsets in hole steps from that first pin
    rotate: 0
wires:
  - { from: esp.GPIO34, to: ir.OUT, color: yellow, via: [[30, b]] }   # optional corner holes
  - { from: bat.+, to: l298n.12V, color: red }                       # screw terminals work the same way
```
- The page renders all of this as one inline SVG at build time, with no runtime JavaScript.
- A wire endpoint can be a breadboard hole, such as `bb1.c12`, or a part's pin. Parts that sit off the board (battery, motor, L298N) give their pin positions in pixels relative to their photo.

### Look
- **Breadboard:** off-white body, faint hole grid, column numbers and row letters, and red and blue rail lines, as in his reference photo. It is drawn as SVG and sits on the site's matte-black background.
- **Wires:**
  - colours: red, black, yellow, green, blue, orange, purple and white;
  - each wire is about 1 hole-pitch thick, with a lighter highlight line and a soft drop shadow;
  - straight runs, with rounded corners at any `via` points;
  - at each end a short grey stub shows the stripped tip going into the hole.
- **Part photos:**
  - backgrounds cut out (PNG or WebP with transparency);
  - scaled so the pin spacing roughly matches the 2.54 mm hole pitch;
  - a slight drop shadow;
  - each labelled with its name in small mono text.
- **Phones:** the map scales to the page width. Tapping it opens it full screen, reusing the existing Lightbox, so people can zoom in.

### Photos (my call)
- I source part photos from **Wikimedia Commons or other freely licensed images first**, and from manufacturer images if I have to. I avoid shop photos because the site is public.
- The source and licence for each photo go in `src/assets/parts/CREDITS.md`.
- I cut out backgrounds locally with a script in `scripts/`. The tool is the builder's choice, for example `rembg` or a threshold on a white background.
- Anything I can't find gets a placeholder board, and I give Vishal a list to photograph.

### Sections (my calls; Vishal to check)
- The content schema gets a `category` field: `hackathon | sra | internship | side-quest`.
- The work page shows the four sections in that order. The filter chips stay as they are.
- Existing entries get a first-guess category:
  - SRA: SRA Board, Micromouse, MARIO without ROS, Electronics Head;
  - Internships: the experience entries;
  - Side quests: the rest.
- Vishal corrects any of these as we reach each project.

### Page order
- **Photos and videos come first.**
  - A YouTube video is shown as a thumbnail with a play button. Clicking it loads the player from `youtube-nocookie.com`, so nothing from YouTube loads until someone clicks.
  - The schema gets `videos: [{ youtube: <id>, title }]`.
- **Then the description.**
  - The Markdown body.
  - The GitHub link, if there is one.
  - Event details for hackathon builds, as new fields `event` and `result`.
- **Then the map**, under the heading "How it's wired".
- The existing sections ("How it went", "Photos" and "Files", the KiCad viewer) stay below the map when a project has them.

## First project: Indian note detection machine
- **Event:** TSEC Tech-a-Thon 2024 by Electroverse, a 48-hour hardware hackathon. **Result: 1st place.** Year 2024; month not known.
- **Video:** https://www.youtube.com/shorts/8mYdH9kHAQE
- **GitHub:** none yet, so no link until Vishal creates the repo.
- **How it works**, from his own words:
  - The IR sensor detects a note being inserted. The geared motor then spins a rubber roller to pull it in, and stops when the same IR sensor sees the note is fully in.
  - The TCS3200 checks the note's colour against the expected range. The BH1750 checks for the shiny security strip.
  - If both checks pass, the roller keeps turning the same way and the note is accepted. Otherwise the motor reverses and the note is pushed back out to the user.
- **Parts:** ESP32-WROOM DevKit, TCS3200 colour sensor, BH1750 light sensor, IR obstacle sensor, L298N motor driver (using its on-board 5 V regulator), yellow TT geared DC motor, 3S 18650 pack (11.1 V), DFPlayer Mini with a speaker (added by Vishal mid-build: it announces the note received, like "50 rupees received", or that it's fake).

### Wiring
Vishal said "you figure it out for now", so this is my call and he'll correct it later.

| From | To | Wire |
|---|---|---|
| 3S pack + / − | L298N 12V / GND | red / black |
| L298N 5V | top + rail (5 V) and DFPlayer VCC | red |
| L298N GND | bottom − rail; the two − rails are tied | black |
| top + rail / − rail | ESP32 VIN / GND | red / black |
| ESP32 3V3 | bottom + rail (3.3 V) → TCS3200 VCC, BH1750 VCC, IR VCC | orange |
| bottom − rail | TCS3200 GND, BH1750 GND and ADDR, IR GND, DFPlayer GND | black |
| 3.3 V / GND | TCS3200 S0 / S1 (fixed 20 % frequency scaling) | orange / black |
| ESP32 GPIO27 / 14 | TCS3200 S2 / S3 (colour filter select) | purple |
| ESP32 GPIO35 | TCS3200 OUT (input-only pin) | yellow |
| ESP32 GPIO21 / 22 | BH1750 SDA / SCL | blue / green |
| ESP32 GPIO4 | IR sensor OUT | yellow |
| ESP32 GPIO18 | L298N ENB (PWM speed) | white |
| ESP32 GPIO19 / 23 | L298N IN3 / IN4 (direction) | purple |
| L298N OUT3 / OUT4 | BO motor | black / red |
| ESP32 GPIO16 / 17 (UART2) | DFPlayer TX / RX | blue / green |
| DFPlayer SPK1 / SPK2 | speaker | red / black |

- The pin choices avoid the ESP32 boot-strapping pins 0, 2, 5, 12 and 15, and put the inputs on pins that can only be inputs.
- **Layout:** the ESP32 sits across the centre channel of a full-size breadboard, and the three sensors are plugged into the same board. The L298N, the battery and the motor sit off the board, and their wires run to the screw terminals.

## Left to the builder
- The exact SVG styling, the wire shadow and highlight, and the label placement.
- The breadboard dimensions in pixels.
- Exact part placement on the board.
- Tests:
  - unit tests for hole and pin geometry, and checks that the wiring file is valid (every `from` and `to` resolves, colours come from the palette);
  - an e2e test that the map renders on the note-detection page.
