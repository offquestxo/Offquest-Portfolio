// Single-object content files (site, workshop, guardrails), parsed with zod at build time.
// Collections (projects, xray, answers, lines, glossary) live in src/content.config.ts.
import { z } from 'astro/zod';
import siteJson from '../content/site.json';
import workshopJson from '../content/workshop.json';
import guardrailsJson from '../content/wayfinder/guardrails.json';
import arcadeJson from '../content/arcade.json';

const sectionSchema = z.object({
  id: z.enum(['top', 'work', 'arcade', 'workshop', 'contact']),
  bearing: z.string(),
  compass: z.string(),
  name: z.string(),
  title: z.string().optional(),
  eyebrow: z.string().optional(),
  /** Work only: the project the dial starts on, and falls back to for #work. Checked against real ids in Work.astro. */
  defaultProject: z.string().optional(),
});

const siteSchema = z.object({
  name: z.string(),
  studio: z.string(),
  email: z.email(),
  url: z.url(),
  status: z.string(),
  description: z.string(),
  greeting: z.string(),
  greetingVi: z.string(),
  greetingAsl: z.object({ label: z.string(), tag: z.string() }),
  pronunciation: z.string(),
  pronunciationLabel: z.string(),
  pronunciationPlay: z.string(),
  headline: z.object({ lead: z.string(), accent: z.string() }),
  roles: z.string(),
  links: z.object({ linkedin: z.url(), github: z.url() }),
  resume: z.string(),
  signOff: z.string(),
  contact: z.object({ emailLabel: z.string(), copyLabel: z.string(), copiedLabel: z.string() }),
  hero: z.object({
    chips: z.array(z.object({ label: z.string(), href: z.string() })),
    wayfinderLabel: z.string(),
    pause: z.object({ pause: z.string(), play: z.string() }),
  }),
  theme: z.object({ label: z.string() }),
  sections: z.array(sectionSchema).length(5),
  notFound: z.object({ title: z.string(), body: z.string(), back: z.string() }),
  analytics: z.object({ token: z.string().regex(/^[0-9a-f]{32}$/), host: z.string() }),
});

const workshopSchema = z.object({
  howIBuild: z.object({
    title: z.string(),
    line: z.string(),
    steps: z
      .array(z.object({ id: z.string(), name: z.string(), text: z.string(), badges: z.array(z.string()) }))
      .length(4),
    /** The approved total; the page shows the sum of every project's `tests`, and the build fails if they differ. */
    total: z.object({ expected: z.number().int(), label: z.string() }),
  }),
  evidence: z.array(
    z.object({ id: z.string(), file: z.string(), value: z.string(), label: z.string(), dark: z.boolean() }),
  ),
  video: z.object({
    title: z.string(),
    short: z.object({
      id: z.string().regex(/^[\w-]{11}$/),
      url: z.url(),
      title: z.string(),
      aiNote: z.string(),
      playLabel: z.string(),
      loadsNote: z.string(),
      watchLabel: z.string(),
    }),
    channel: z.object({ href: z.url(), label: z.string() }),
    posterTodo: z.string(),
    /** Alt text for the Short's poster (src/content/workshop/video/poster.*). */
    posterAlt: z.string().min(1),
    entries: z.array(
      z.object({ title: z.string(), summary: z.string(), notes: z.array(z.string()).default([]), status: z.string() }),
    ),
  }),
});

const guardrailsSchema = z.object({
  offLimitsTopics: z.array(z.string()),
  handedToJasonTopics: z.array(z.string()),
  refusals: z.array(
    z.object({ id: z.string(), situation: z.string(), line: z.string(), action: z.string().optional() }),
  ),
  scopeNote: z.string(),
});

const square = z.string().regex(/^[a-h][1-8]$/);
const arcadeSchema = z.object({
  attract: z.string(),
  insertCoin: z.string(),
  eject: z.string(),
  nowPlaying: z.string(),
  pause: z.object({ pause: z.string(), play: z.string() }),
  bonus: z.object({
    title: z.string(),
    intro: z.string(),
    privacy: z.string(),
    forget: z.string(),
    coinsLabel: z.string(),
    sources: z.array(z.object({ id: z.string(), label: z.string() })).min(1),
  }),
  chess: z.object({
    cost: z.number().int().positive(),
    title: z.string(),
    prompt: z.string(),
    description: z.string(),
    pieces: z.array(z.object({ square, piece: z.enum(['k', 'q', 'r', 'b', 'n', 'p']), side: z.enum(['w', 'b']) })),
    options: z
      .array(z.object({ san: z.string(), says: z.string(), mate: z.boolean() }))
      .refine((o) => o.filter((x) => x.mate).length === 1, 'exactly one mating move'),
    right: z.string(),
    wrong: z.string(),
  }),
  coffee: z.object({
    cost: z.number().int().positive(),
    title: z.string(),
    heading: z.string(),
    methods: z.array(z.string()).min(1),
    beans: z.string(),
  }),
});

export const site = siteSchema.parse(siteJson);
export const workshop = workshopSchema.parse(workshopJson);
export const guardrails = guardrailsSchema.parse(guardrailsJson);
export const arcade = arcadeSchema.parse(arcadeJson);

export type Site = typeof site;
export type SectionId = Site['sections'][number]['id'];

export function section(id: SectionId) {
  const s = site.sections.find((x) => x.id === id);
  if (!s) throw new Error(`Missing section "${id}" in site.json`);
  return s;
}
