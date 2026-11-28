---
# Test fixture only: drafts are hidden from production builds (see src/lib/work.ts).
title: KiCad demo board (test fixture)
type: project
date: 2020-01-01
summary: KiCad's bundled pic_programmer demo, used to test the board viewer.
cover: ../../assets/work/fixture-demo-board/cover.svg
draft: true
order: 999
kicad:
  repo: KiCad/kicad-source-mirror
  ref: master
  schematic: demos/pic_programmer/pic_programmer.kicad_sch
  sheets: [demos/pic_programmer/pic_sockets.kicad_sch]
  pcb: demos/pic_programmer/pic_programmer.kicad_pcb
  mode: auto
---
