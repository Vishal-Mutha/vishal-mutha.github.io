// Single source of truth for site identity. To move to a custom domain later:
// change SITE_URL and add public/CNAME containing the bare domain.
export const SITE_URL = 'https://vishal-mutha.github.io';
export const GITHUB_USER = 'Vishal-Mutha';

export const person = {
  name: 'Vishal Mutha',
  role: 'Hardware & embedded engineer',
  tagline: 'I take boards from schematic to bring‑up, and write the firmware that tests them.',
  bio: [
    'Electrical Engineering undergrad at VJTI, Mumbai (2023–2027). I design multi-layer boards in KiCad, assemble and bring them up on the bench, and write the firmware that proves they work.',
    'Most recently I was on the founding team at Eyecandy Robotics, carrying a multi-board electronics stack for a 14-DOF bipedal robot from schematic to a fully untethered robot. I lean on AI tooling to write test firmware faster, so more of my time goes into the hardware itself.',
  ],
  email: 'vdmutha_b23@el.vjti.ac.in',
  linkedin: 'https://linkedin.com/in/vishal-mutha-',
  github: `https://github.com/${'Vishal-Mutha'}`,
  location: 'Mumbai, India',
  resume: '/resume.pdf',
};

export const skills: { group: string; items: string[] }[] = [
  { group: 'Hardware design', items: ['KiCad', 'Multi-layer PCB', 'Power electronics', 'Audio codecs', 'Battery management & charging'] },
  { group: 'Embedded & firmware', items: ['C / C++', 'ESP-IDF', 'Zephyr RTOS', 'UART · I2C · SPI · I2S', 'MQTT', 'RS-485'] },
  { group: 'Bring-up & test', items: ['Oscilloscope', 'Logic analyzer', 'Board assembly & rework', 'Python test scripts'] },
  { group: 'AI-assisted workflow', items: ['AI-written test firmware', 'Automated bring-up checks', 'Linux', 'Git'] },
];

// Repos shown in the GitHub section, in this order. Fill with repo names.
export const featuredRepos: string[] = [
  'ESP32-S3-FOC-for-BLDC',
  'dwm3001cdk_rtls_firmware',
  'MARIO_without_ROS',
  'GC9D01-Python-Driver',
  'Wall-E-Simplified',
  'ch340-ubuntu-22.04-fix',
];
