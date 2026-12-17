// Wayfinder action whitelist (SPEC 8.3). Every action in the answer bank must name
// real IDs from content; checkActions() runs at build time and throws on anything else.
export const ACTIONS = [
  'open_card',
  'open_xray',
  'launch_demo',
  'navigate',
  'start_tour',
  'toggle_hurry',
  'open_site_xray',
  'draft_intro',
] as const;
export type ActionName = (typeof ACTIONS)[number];

export const TOUR_ROLES = ['recruiter', 'engineer', 'designer', 'choose'] as const;
/** Projects with a mini demo (SPEC 6). */
export const DEMO_SLUGS = ['thanh-viet', 'wyrd', 'goodcompany'] as const;

export interface ParsedAction {
  name: ActionName;
  args: string[];
}

export function parseAction(raw: string): ParsedAction {
  const m = /^([a-z_]+)(?:\(([^)]*)\))?$/.exec(raw.trim());
  if (!m || !m[1]) throw new Error(`Malformed action "${raw}"`);
  const name = m[1];
  if (!(ACTIONS as readonly string[]).includes(name)) throw new Error(`Unknown action "${name}" in "${raw}"`);
  const args = m[2] ? m[2].split(',').map((a) => a.trim()).filter(Boolean) : [];
  return { name: name as ActionName, args };
}

export interface ActionContext {
  slugs: readonly string[];
  sections: readonly string[];
  /** slug → part ids, for projects that have an xray.json */
  xrayParts: Readonly<Record<string, readonly string[]>>;
}

/** Returns a list of problems; empty means every action is valid. */
export function checkActions(actions: ReadonlyArray<{ id: string; action: string | null }>, ctx: ActionContext): string[] {
  const problems: string[] = [];
  for (const { id, action } of actions) {
    if (action === null) continue;
    try {
      const { name, args } = parseAction(action);
      const [first, second] = args;
      const need = (n: number) => {
        if (args.length !== n) problems.push(`${id}: ${name} takes ${n} argument(s), got "${action}"`);
      };
      switch (name) {
        case 'open_card':
          need(1);
          if (first && !ctx.slugs.includes(first)) problems.push(`${id}: unknown project "${first}"`);
          break;
        case 'launch_demo':
          need(1);
          if (first && !(DEMO_SLUGS as readonly string[]).includes(first)) problems.push(`${id}: "${first}" has no demo`);
          break;
        case 'open_xray':
          if (args.length < 1 || args.length > 2) problems.push(`${id}: open_xray takes 1–2 arguments`);
          if (first && !ctx.slugs.includes(first)) problems.push(`${id}: unknown project "${first}"`);
          // Part ids can only be checked once that project's xray.json exists (M3 for most).
          if (first && second && ctx.xrayParts[first] && !ctx.xrayParts[first].includes(second))
            problems.push(`${id}: unknown X-Ray part "${first}/${second}"`);
          break;
        case 'navigate':
          need(1);
          if (first && !ctx.sections.includes(first)) problems.push(`${id}: unknown section "${first}"`);
          break;
        case 'start_tour':
          need(1);
          if (first && !(TOUR_ROLES as readonly string[]).includes(first)) problems.push(`${id}: unknown tour "${first}"`);
          break;
        default:
          need(0);
      }
    } catch (e) {
      problems.push(`${id}: ${(e as Error).message}`);
    }
  }
  return problems;
}
