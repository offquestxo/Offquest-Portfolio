import { getCollection, type CollectionEntry } from 'astro:content';
import { checkActions } from './actions';
import { ask, guardrails, hurry, site, tours, visits, workshop } from './content';

export type Project = CollectionEntry<'projects'>;

export async function getProjects(): Promise<Project[]> {
  const all = await getCollection('projects');
  return all.sort((a, b) => a.data.order - b.data.order);
}

let checked = false;

/** Build-time content checks beyond the zod schemas. Throws, failing the build. */
export async function assertContent(): Promise<void> {
  if (checked) return;
  const [projects, xrays, answers] = await Promise.all([
    getProjects(),
    getCollection('xray'),
    getCollection('answers'),
  ]);
  const slugs = projects.map((p) => p.id);
  for (const p of projects) {
    if (!xrays.some((x) => x.id === p.id)) throw new Error(`${p.id}: missing xray.json (every project has an X-Ray, M3)`);
  }
  for (const x of xrays) {
    const ids = x.data.parts.map((p) => p.id);
    if (new Set(ids).size !== ids.length) throw new Error(`${x.id}/xray.json: part ids must be unique`);
    if (ids.some((id) => !/^[a-z0-9-]+$/.test(id))) throw new Error(`${x.id}/xray.json: part ids are lowercase, digits and dashes`);
    if (!slugs.includes(x.id)) throw new Error(`xray.json for unknown project "${x.id}"`);
    if (!x.data.parts.some((p) => p.id === x.data.defaultPart))
      throw new Error(`${x.id}/xray.json: defaultPart "${x.data.defaultPart}" is not a part`);
  }
  if (projects.filter((p) => p.data.lead).length !== 1) throw new Error('Exactly one project must have lead: true');
  for (const p of projects) {
    if (!p.data.link && !p.data.linkNote) throw new Error(`${p.id}: needs a link or a linkNote`);
  }
  const problems = checkActions(
    [
      ...answers.map((a) => ({ id: a.id, action: a.data.action })),
      ...tours.tours.flatMap((t) => t.stops.flatMap((s, i) => [
        { id: `tour ${t.id}/${i + 1}`, action: s.action },
        { id: `tour ${t.id}/${i + 1} offer`, action: s.offer ?? null },
      ])),
      ...ask.chips.map((c) => ({ id: `chip "${c.label}"`, action: c.action })),
      ...guardrails.refusals.map((r) => ({ id: `refusal ${r.id}`, action: r.action ?? null })),
    ],
    {
      slugs,
      sections: site.sections.map((s) => s.id),
      xrayParts: Object.fromEntries(xrays.map((x) => [x.id, x.data.parts.map((p) => p.id)])),
    },
  );
  const live = new Set(answers.filter((a) => !a.data.hold).map((a) => a.id));
  for (const id of ask.suggestions) if (!live.has(id)) problems.push(`suggestion "${id}" isn't a live answer`);
  for (const slug of slugs) if (!visits.projects[slug]) problems.push(`visits.json: no lead-in for "${slug}"`);
  for (const [slug, v] of Object.entries(visits.projects)) {
    const parts = xrays.find((x) => x.id === slug)?.data.parts.map((p) => p.id);
    if (!parts) { problems.push(`visits.json: unknown project "${slug}"`); continue; }
    for (const a of v.asks) {
      if (!live.has(a.answer)) problems.push(`visits.json ${slug}: "${a.answer}" isn't a live answer`);
      if (!parts.includes(a.part)) problems.push(`visits.json ${slug}: unknown X-Ray part "${a.part}"`);
    }
  }
  for (const slug of slugs) if (!hurry.lines[slug]) problems.push(`hurry.json: no line for "${slug}"`);
  const refusals = new Set(guardrails.refusals.map((r) => r.id));
  for (const s of guardrails.screens) if (!refusals.has(s.refusal)) problems.push(`screen ${s.id}: unknown refusal "${s.refusal}"`);
  if (problems.length) throw new Error(`Invalid Wayfinder content:\n  ${problems.join('\n  ')}`);
  checked = true;
}

/** Every project's automated tests, summed. Fails the build if it drifts from the approved total. */
export async function testTotal(): Promise<{ total: number; byProject: { id: string; title: string; counts: number[] }[] }> {
  const projects = await getProjects();
  const byProject = projects.map((p) => ({ id: p.id, title: p.data.title, counts: p.data.tests.map((t) => t.count) }));
  const total = byProject.reduce((sum, p) => sum + p.counts.reduce((a, b) => a + b, 0), 0);
  const expected = workshop.howIBuild.total.expected;
  if (total !== expected)
    throw new Error(`Project test counts add up to ${total}, but workshop.json says ${expected}. Update one of them.`);
  return { total, byProject };
}
