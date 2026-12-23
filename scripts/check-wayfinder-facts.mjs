// Every number the Wayfinder can say must appear in the project content or the facts file
// (CLAUDE.md rule 4). Runs with the evals. Held answers are checked too, so releasing one is safe.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { read, root } from './wayfinder-lib.mjs';

function corpus(dir) {
  return readdirSync(dir, { withFileTypes: true }).map((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return e.name === 'wayfinder' ? '' : corpus(p);
    return /\.(md|json)$/.test(e.name) && e.name !== 'georgia-counties.json' ? readFileSync(p, 'utf8') : '';
  }).join('\n');
}
/** "1,518 indicators, p95 ~330 ms, 1.0–1.6k" → ["1,518", "95", "330", "1.0", "1.6"] */
const numbers = (text) => text.match(/\d+(?:[.,]\d+)*/g) ?? [];

/** Returns the numbers that trace to nothing, as "where: number". */
export function untracedNumbers() {
  const known = new Set(numbers(`${corpus(join(root, 'src/content'))}\n${readFileSync(join(root, 'docs/gathered/project-facts.md'), 'utf8')}`));
  const said = [
    ...read('src/content/wayfinder/answers.json').map((a) => [`answer ${a.id}`, a.answer]),
    ...read('src/content/wayfinder/lines.json').map((l) => [`lines ${l.id}`, l.lines.join(' ')]),
    ...read('src/content/wayfinder/glossary.json').map((g) => [`glossary ${g.id}`, g.definition]),
    ...Object.entries(read('src/content/wayfinder/visits.json').projects).map(([slug, v]) => [`lead-in ${slug}`, v.line]),
    ...read('src/content/wayfinder/tours.json').tours.map((t) => [`tour ${t.id}`, t.stops.map((s) => s.line).join(' ')]),
  ];
  return said.flatMap(([where, text]) => numbers(text).filter((n) => !known.has(n)).map((n) => `${where}: ${n}`));
}
