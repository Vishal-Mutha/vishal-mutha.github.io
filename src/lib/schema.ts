import { z } from 'astro/zod';

export const WORK_TYPES = ['project', 'experience', 'achievement'] as const;
export const CATEGORIES = ['hackathon', 'sra', 'internship', 'side-quest'] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_LABEL: Record<Category, string> = {
  hackathon: 'Hackathon builds',
  sra: 'SRA projects',
  internship: 'Internships',
  'side-quest': 'Side quests',
};
export const KICAD_MODES = ['live', 'snapshot', 'auto'] as const;

export const kicadSchema = z.object({
  repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/, 'kicad.repo must look like "owner/repo"'),
  ref: z.string().default('main'),
  schematic: z.string().optional(),
  pcb: z.string().optional(),
  sheets: z.array(z.string()).default([]),
  mode: z.enum(KICAD_MODES).default('auto'),
  publishLayouts: z.boolean().default(true),
});
export type KicadCfg = z.infer<typeof kicadSchema>;

/** Built as a factory so Astro can inject its `image()` helper and tests can stub it. */
export function makeWorkSchema<I extends z.ZodType>(image: () => I) {
  return z.object({
    title: z.string(),
    type: z.enum(WORK_TYPES),
    category: z.enum(CATEGORIES).default('side-quest'),
    event: z.string().optional(),
    result: z.string().optional(),
    videos: z.array(z.object({ youtube: z.string().regex(/^[\w-]{11}$/, 'videos[].youtube must be an 11-character YouTube id'), title: z.string() })).default([]),
    role: z.string().optional(),
    org: z.string().optional(),
    date: z.coerce.date(),
    endDate: z.coerce.date().optional(),
    /** show only the year, for entries whose month isn't known */
    yearOnly: z.boolean().default(false),
    summary: z.string().max(200),
    tags: z.array(z.string()).default([]),
    cover: image(),
    featured: z.boolean().default(false),
    order: z.number().default(100),
    draft: z.boolean().default(false),
    stages: z
      .object({
        schematic: z.string().optional(),
        pcb: z.string().optional(),
        assembly: z.string().optional(),
        bringup: z.string().optional(),
        firmware: z.string().optional(),
      })
      .optional(),
    links: z.object({ repo: z.url().optional(), docs: z.url().optional() }).optional(),
    kicad: kicadSchema.optional(),
  });
}
