// Typed content collections. A missing or malformed field fails the build.
// SPEC 7 lists the files; docs/decisions/006 explains the shape.
import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

// projects/<slug>/index.md → id "<slug>"
const folderId = ({ entry }: { entry: string }) => entry.split('/')[0] ?? entry;

const clip = z.object({
  mp4: z.string(),
  webm: z.string().optional(),
  poster: z.string(),
  alt: z.string(),
});

/** The moving preview on each Work panel (M1.5, decision 012). */
const preview = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('pitch'), label: z.string() }),
  z.object({ kind: z.literal('ticker'), label: z.string(), lines: z.array(z.string()).min(1), done: z.string() }),
  z.object({ kind: z.literal('map'), label: z.string() }),
  z.object({
    kind: z.literal('flipcard'),
    label: z.string(),
    front: z.string(),
    /** The answer, shown above `back`. `es` lists the Spanish words in it, marked lang="es". */
    answer: z.object({ text: z.string(), es: z.array(z.string()) }).optional(),
    back: z.string(),
  }),
  z.object({ kind: z.literal('clip'), label: z.string() }),
]);

const projects = defineCollection({
  loader: glob({ pattern: '*/index.md', base: './src/content/projects', generateId: folderId }),
  schema: z.object({
    title: z.string(),
    order: z.number().int(),
    /** Compass bearing on the Work dial, three digits ("060"). */
    bearing: z.string().regex(/^[0-3]\d{2}$/),
    group: z.enum(['work', 'arcade']),
    lead: z.boolean().default(false),
    kicker: z.string(),
    status: z.string(),
    summary: z.string(),
    why: z.string(),
    result: z.object({ value: z.string(), label: z.string() }),
    preview,
    underTheHood: z.string().optional(),
    poster: z.object({ value: z.string(), label: z.string() }),
    facts: z.array(z.object({ value: z.string(), label: z.string() })),
    /** Automated test counts; summed for the Workshop's How I build total. */
    tests: z.array(z.object({ count: z.number().int().nonnegative(), label: z.string() })).min(1),
    hardPart: z.object({ text: z.string(), value: z.string() }).optional(),
    link: z.object({ href: z.url(), label: z.string(), note: z.string().optional() }).optional(),
    linkNote: z.string().optional(),
    clip: clip.optional(),
  }),
});

const xray = defineCollection({
  loader: glob({ pattern: '*/xray.json', base: './src/content/projects', generateId: folderId }),
  schema: z.object({
    heading: z.string(),
    flow: z.string(),
    defaultPart: z.string(),
    parts: z.array(
      z.object({
        id: z.string(),
        tech: z.string(),
        title: z.string(),
        metric: z.string(),
        desc: z.string(),
        why: z.string(),
      }),
    ),
    // The hard part lives once, in the project's index.md (hardPart).
  }),
});

const answers = defineCollection({
  loader: file('src/content/wayfinder/answers.json'),
  schema: z.object({
    category: z.string(),
    question: z.string(),
    alternatives: z.array(z.string()),
    answer: z.string(),
    action: z.string().nullable(),
    /** Why this answer isn't live yet. Held answers never reach the browser. */
    hold: z.string().optional(),
  }),
});

const lines = defineCollection({
  loader: file('src/content/wayfinder/lines.json'),
  schema: z.object({ trigger: z.string(), state: z.string(), lines: z.array(z.string()) }),
});

const glossary = defineCollection({
  loader: file('src/content/wayfinder/glossary.json'),
  schema: z.object({ term: z.string(), definition: z.string(), aliases: z.array(z.string()) }),
});

export const collections = { projects, xray, answers, lines, glossary };
