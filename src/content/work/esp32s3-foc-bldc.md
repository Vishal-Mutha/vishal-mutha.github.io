---
title: ESP32-S3 FOC motor driver
type: project
date: 2026-08-01
summary: A 4-layer 12 V, 10 A three-phase BLDC driver with field-oriented control, built around an ESP32-S3.
tags: [KiCad, ESP-IDF, Power electronics, 4-layer]
cover: ../../assets/work/esp32s3-foc-bldc/cover.svg
featured: true
order: 1
stages:
  schematic: ESP32-S3 with an FD6288 gate driver, six IRLR7843 MOSFETs, an AS5047D magnetic encoder and INA181 current sensing for closed-loop control.
  pcb: Four layers. Full power path with reverse-polarity protection, bootstrapped high-side gate drive and a 12 V to 3.3 V synchronous buck rail.
  bringup: RC snubbing and gate-resistor tuning to tame switch-node ringing.
  firmware: Boards daisy-chain into a distributed system, with per-motor boards coordinated over a shared half-duplex RS-485 bus.
links:
  repo: https://github.com/Vishal-Mutha/ESP32-S3-FOC-for-BLDC
kicad:
  repo: Vishal-Mutha/ESP32-S3-FOC-for-BLDC
  ref: main
  schematic: FOC-driver.kicad_sch
  pcb: FOC-driver.kicad_pcb
  mode: auto
---
