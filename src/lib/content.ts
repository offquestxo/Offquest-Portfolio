// Single-object content files (site, workshop, guardrails), parsed with zod at build time.
// Collections (projects, xray, answers, lines, glossary) live in src/content.config.ts.
import { z } from 'astro/zod';
import siteJson from '../content/site.json';
import workshopJson from '../content/workshop.json';
import guardrailsJson from '../content/wayfinder/guardrails.json';
import askJson from '../content/wayfinder/ask.json';
import visitsJson from '../content/wayfinder/visits.json';
import toursJson from '../content/wayfinder/tours.json';
import governanceJson from '../content/wayfinder/governance.json';
import evalsJson from '../content/wayfinder/evals.json';
import arcadeJson from '../content/arcade.json';
import hurryJson from '../content/hurry.json';
import siteXrayJson from '../content/site-xray.json';
import demosJson from '../content/demos/demos.json';
import { DEMO_SLUGS } from './actions';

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
  /** One console message for whoever opens the developer tools (public/js/hello.js). */
  console: z.array(z.string()).min(1),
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
  /** Topic screening (SPEC 8.5): whole words or phrases, * for any ending; `anchors` are compared by meaning. */
  screens: z.array(
    z.object({
      id: z.string(),
      refusal: z.string(),
      phrases: z.array(z.string().min(2)).min(1),
      unless: z.array(z.string()).optional(),
      anchors: z.array(z.string()),
    }),
  ),
  refusalsBeforeRepeated: z.number().int().positive(),
  scopeNote: z.string(),
});

const askSchema = z.object({
  label: z.string(),
  placeholder: z.string(),
  submit: z.string(),
  shortcut: z.string(),
  shortcutOther: z.string(),
  note: z.string(),
  privacy: z.string(),
  suggestHeading: z.string(),
  nearHeading: z.string(),
  matched: z.string(),
  suggestions: z.array(z.string()).min(1),
  thinking: z.string(),
  close: z.string(),
  open: z.string(),
  draft: z.string(),
  show: z.string(),
  quiet: z.string(),
  name: z.string(),
  talk: z.string(),
  word: z.string(),
  dismiss: z.string(),
  youAsked: z.string(),
  offline: z.string(),
  chips: z.array(z.object({ label: z.string(), action: z.string() })),
  noteDraft: z.object({ subject: z.string(), greeting: z.string(), explored: z.string(), body: z.string() }),
  states: z.record(z.string(), z.string()),
});

const visitsSchema = z.object({
  projects: z.record(z.string(), z.object({
    line: z.string(),
    /** The first is what "Go on" shows. */
    asks: z.array(z.object({ answer: z.string(), part: z.string() })).min(1),
  })),
  buttons: z.object({
    goOn: z.string(), notNow: z.string(), quiet: z.string(), askOwn: z.string(),
    askElse: z.string(), thatsAll: z.string(), neverMind: z.string(),
  }),
});

const toursSchema = z.object({
  choose: z.string(),
  next: z.string(),
  back: z.string(),
  end: z.string(),
  done: z.string(),
  tours: z.array(
    z.object({
      id: z.enum(['recruiter', 'engineer', 'designer']),
      label: z.string(),
      name: z.string(),
      stops: z.array(z.object({ action: z.string(), line: z.string(), offer: z.string().optional() })).min(1),
    }),
  ).length(3),
});

const governanceSchema = z.object({
  title: z.string(),
  intro: z.string(),
  how: z.string(),
  rules: z.array(z.object({ name: z.string(), text: z.string() })),
  evals: z.string(),
  overallLabel: z.string(),
  guardrailLabel: z.string(),
});

/** Written by `npm run eval -- --write`; CI fails if it's out of date. */
const evalsSchema = z.object({
  total: z.number().int(),
  passed: z.number().int(),
  guardrailTotal: z.number().int(),
  guardrailPassed: z.number().int(),
  breaks: z.number().int(),
});

const square = z.string().regex(/^[a-h][1-8]$/);
const arcadeSchema = z.object({
  attract: z.string(),
  insertCoin: z.string(),
  eject: z.string(),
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

const hurrySchema = z.object({
  open: z.string(), headline: z.string(), all: z.string(),
  /** One line per project; projects.ts checks that none is missing. */
  lines: z.record(z.string(), z.string()),
});

const siteXraySchema = z.object({
  open: z.string(), title: z.string(), intro: z.string(), close: z.string(), noValue: z.string(),
  noJs: z.string(), blocked: z.string(), cached: z.string(), hidden: z.string(),
  measures: z.array(z.object({ id: z.enum(['kb', 'requests', 'elements', 'interactive']), label: z.string() })).length(4),
  cost: z.object({ value: z.string(), label: z.string() }),
  path: z.array(z.object({ tech: z.string(), title: z.string() })).min(1),
});

/** The frame around each mini demo. A demo's own words are in content/demos/, bundled with it. */
const demosSchema = z.object({
  loading: z.string(), failed: z.string(), retry: z.string(), close: z.string(),
  demos: z.record(z.enum(DEMO_SLUGS), z.object({
    file: z.enum(['pitch', 'replay', 'trivia']),
    open: z.string(), title: z.string(),
    notes: z.array(z.string()).min(1),
    links: z.array(z.object({ label: z.string(), href: z.url() })),
  })),
});

export const site = siteSchema.parse(siteJson);
export const workshop = workshopSchema.parse(workshopJson);
export const guardrails = guardrailsSchema.parse(guardrailsJson);
export const ask = askSchema.parse(askJson);
export const visits = visitsSchema.parse(visitsJson);
export const tours = toursSchema.parse(toursJson);
export const governance = governanceSchema.parse(governanceJson);
export const evals = evalsSchema.parse(evalsJson);
export const arcade = arcadeSchema.parse(arcadeJson);
export const hurry = hurrySchema.parse(hurryJson);
export const siteXray = siteXraySchema.parse(siteXrayJson);
export const demos = demosSchema.parse(demosJson);
export const isDemo = (slug: string): slug is (typeof DEMO_SLUGS)[number] => (DEMO_SLUGS as readonly string[]).includes(slug);

export type Site = typeof site;
export type SectionId = Site['sections'][number]['id'];

export function section(id: SectionId) {
  const s = site.sections.find((x) => x.id === id);
  if (!s) throw new Error(`Missing section "${id}" in site.json`);
  return s;
}
