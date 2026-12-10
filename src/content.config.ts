import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { makeWorkSchema } from './lib/schema';
import { partSchema, wiringSchema } from './lib/breadboard';

const work = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/work' }),
  schema: ({ image }) => makeWorkSchema(image),
});

// a library of part photos with their pin positions, reused across projects
const parts = defineCollection({ loader: glob({ pattern: '*.yaml', base: './src/content/parts' }), schema: partSchema });
// one wiring map per project; the file name is the work entry's slug
const wiring = defineCollection({ loader: glob({ pattern: '*.yaml', base: './src/content/wiring' }), schema: wiringSchema });

export const collections = { work, parts, wiring };
