// Shapes the build script writes and the browser and the evals read.

export interface BankAnswer {
  id: string;
  question: string;
  answer: string;
  action: string | null;
}

export interface Screen {
  id: string;
  refusal: string;
  phrases: string[];
  unless?: string[] | undefined;
  anchors: string[];
}

/** Which answer or screen each vector belongs to, in the order of vectors.bin. */
export interface IndexEntry {
  kind: 'answer' | 'screen';
  id: string;
}

export interface Tour {
  id: string;
  label: string;
  name: string;
  stops: { action: string; line: string; offer?: string | undefined }[];
}

/** /wayfinder/bank.json: everything the Wayfinder can say. No model needed to read it. */
export interface Bank {
  answers: BankAnswer[];
  /** Normalized question or phrasing → answer id. An exact match never needs the model. */
  exact: Record<string, string>;
  refusals: { id: string; line: string; action?: string | undefined }[];
  screens: Screen[];
  refusalsBeforeRepeated: number;
  lines: Record<string, string[]>;
  glossary: { id: string; term: string; definition: string; aliases: string[] }[];
  tours: { choose: string; next: string; back: string; end: string; done: string; tours: Tour[] };
  projects: Record<string, string>;
}

export type Verdict =
  | { kind: 'answer'; id: string; score: number; near?: string[] }
  | { kind: 'refusal'; id: string; score: number; near?: string[] };

/** src/content/wayfinder/visits.json: what the companion offers on each project. */
export interface Visits {
  projects: Record<string, { line: string; asks: { answer: string; part: string }[] }>;
  buttons: Record<'goOn' | 'notNow' | 'quiet' | 'askOwn' | 'askElse' | 'thatsAll' | 'neverMind', string>;
}

/** The panel's wording (src/content/wayfinder/ask.json), shipped inside bank.json. */
export interface AskCopy {
  suggestions: string[];
  suggestHeading: string;
  nearHeading: string;
  matched: string;
  thinking: string;
  draft: string;
  show: string;
  submit: string;
  placeholder: string;
  label: string;
  dismiss: string;
  privacy: string;
  youAsked: string;
  shortcutOther: string;
  noteDraft: { subject: string; greeting: string; explored: string; body: string };
  states: Record<string, string>;
}

export type SiteBank = Bank & { visits: Visits; ui: AskCopy; email: string };
