// Single source of truth for site identity. To move to a custom domain later:
// change SITE_URL and add public/CNAME containing the bare domain.
export const SITE_URL = 'https://vishal-mutha.github.io';
export const GITHUB_USER = 'Vishal-Mutha';

export const person = {
  name: 'Vishal Mutha',
  first: 'Vishal',
  role: 'Hardware & embedded engineer',
  tagline: 'I design circuit boards, build them on my bench, and write the firmware that proves they work.',
  intro: 'Electrical engineering at VJTI, Mumbai. Most of my time goes into schematics, soldering irons, oscilloscopes and test firmware.',
  bio: [
    "I'm an electrical engineering student at VJTI, Mumbai (2023–2027). I like the whole loop of making hardware: picking parts, drawing the schematic, routing the board, soldering the first one, and then poking at it with a scope until it behaves.",
    'Most recently I was on the founding team at Eyecandy Robotics, where I carried a multi-board electronics stack for a 14-DOF bipedal robot from schematic to a robot walking around untethered. Before that I wrote UWB ranging firmware on Zephyr at Krishna Defence, and led electronics at SRA, VJTI.',
    'I use AI a lot when writing test firmware, so more of my time goes into the hardware itself.',
  ],
  email: 'vdmutha_b23@el.vjti.ac.in',
  linkedin: 'https://linkedin.com/in/vishal-mutha-',
  github: 'https://github.com/Vishal-Mutha',
  location: 'Mumbai, India',
  resume: '/resume.pdf',
};

/** Shown on the home page. Point `slug` at a work entry. */
export const bench = { label: 'ESP32-S3 FOC motor driver', slug: 'esp32s3-foc-bldc' };

/** Things people can talk to me about (contact page). */
export const talkAbout = [
  'a board you want designed or reviewed',
  'bringing up hardware that refuses to boot',
  'motor drivers, battery and power stuff',
  'robots, of any kind',
  'internships and full-time roles at hardware startups',
];

export const skills: { group: string; items: string[] }[] = [
  { group: 'Hardware design', items: ['KiCad', 'Multi-layer PCB', 'Power electronics', 'Audio codecs', 'Battery management & charging'] },
  { group: 'Embedded & firmware', items: ['C / C++', 'ESP-IDF', 'Zephyr RTOS', 'UART · I2C · SPI · I2S', 'MQTT', 'RS-485'] },
  { group: 'Bring-up & test', items: ['Oscilloscope', 'Logic analyzer', 'Board assembly & rework', 'Python test scripts'] },
  { group: 'AI-assisted workflow', items: ['AI-written test firmware', 'Automated bring-up checks', 'Linux', 'Git'] },
];

// Repos shown on the about page, in this order.
export const featuredRepos: string[] = [
  'ESP32-S3-FOC-for-BLDC',
  'dwm3001cdk_rtls_firmware',
  'MARIO_without_ROS',
  'GC9D01-Python-Driver',
  'Wall-E-Simplified',
  'ch340-ubuntu-22.04-fix',
];

/**
 * While true, only the home page is public; every other page shows a "still being built" notice.
 * Builds made with SHOW_DRAFTS=1 (the tests, local previews) always show the whole site.
 */
export const IN_PROGRESS = true;
