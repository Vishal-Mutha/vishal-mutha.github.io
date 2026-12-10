---
title: SRA development board 2025–26
type: project
category: sra
date: 2025-10-01
endDate: 2025-11-30
summary: A 9 × 9 cm ESP32 development board for SRA workshops. I led fabrication and deployment of 80+ boards.
tags: [KiCad, ESP32, Workshops]
cover: ../../assets/work/sra-board-25-26/cover.svg
featured: true
order: 2
stages:
  schematic: Onboard ESP32 module with CH340 USB-to-TTL for flashing and debugging over USB, plus 3S battery operation with onboard charging.
  pcb: Compact 9 cm × 9 cm board with a 74HC595 LED matrix, OLED, MPU-6050 IMU, TB6612FNG motor driver, MP1584 buck converter and servo breakouts for the MARIO manipulator.
  assembly: 80+ boards fabricated and deployed for technical workshops.
links:
  repo: https://github.com/Vishal-Mutha/sra-board-hardware-design
kicad:
  repo: Vishal-Mutha/sra-board-hardware-design
  ref: master
  schematic: sra_dev_board_2026/sra_dev_board_2026.kicad_sch
  pcb: sra_dev_board_2026/sra_dev_board_2026.kicad_pcb
  mode: auto
---
