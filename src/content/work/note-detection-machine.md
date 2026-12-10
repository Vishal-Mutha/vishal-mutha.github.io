---
title: Indian note detection machine
type: project
category: hackathon
date: 2024-01-01
yearOnly: true
summary: A machine that pulls in an Indian banknote, checks its colour and its security strip, and either keeps it or spits it back out. Built in 48 hours.
event: TSEC Tech-a-Thon 2024 by Electroverse, a 48-hour hardware hackathon
result: 1st place
tags: [ESP32, TCS3200, BH1750, L298N, DFPlayer Mini]
cover: ../../assets/work/note-detection-machine/cover.svg
order: 3
videos:
  - youtube: 8mYdH9kHAQE
    title: The machine accepting and rejecting notes
---
You slide a note into the slot. An IR sensor notices it and starts a yellow geared motor, which spins a rubber roller to pull the note in. The same IR sensor watches for the note to be fully inside, and the motor stops there.

Then two checks run. A TCS3200 colour sensor reads the note's colour and checks it against the range for that note, and a BH1750 light sensor looks for the shiny security strip.

If both checks pass, the roller keeps turning the same way and the machine keeps the note. If either one fails, the motor reverses and the note comes back out to you.

It also talks. A DFPlayer Mini plays a clip through a small speaker: which note it received, like "50 rupees received", or that the note is fake and can't be accepted.
