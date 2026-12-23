// The action whitelist (SPEC 8.3), carried out on the page. IDs were checked against content at build
// time (src/lib/actions.ts). Moving around never moves focus: the visitor is still in the panel.
import { parseAction } from '../../lib/actions.ts';
import type { SiteBank } from '../../lib/wayfinder/types.ts';
import { reduced, visit } from './store.ts';

const scrollTo = (el: Element | null): void =>
  el?.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });

/** Change the address the way a link would, without the browser's own jump. */
function go(hash: string): void {
  if (location.hash !== hash) history.pushState(null, '', hash);
  dispatchEvent(new HashChangeEvent('hashchange'));
}

function openXray(slug: string, part?: string): void {
  const slot = document.querySelector<HTMLElement>(`[data-xray-slot="${slug}"]`);
  const show = (): void => scrollTo(slot);
  const opened = (e: Event): void => {
    if ((e as CustomEvent<{ id?: string }>).detail?.id !== 'deeper') return;
    document.removeEventListener('oq:explore', opened);
    show();
  };
  if (slot && !slot.hidden && slot.querySelector('[data-xray]')) show();
  else document.addEventListener('oq:explore', opened);
  go(`#work/${slug}/xray${part ? `/${part}` : ''}`);
}

/** Open a project's X-Ray at a part, without scrolling. Resolves with that part's button, or null if it didn't load. */
export function openPart(slug: string, part?: string): Promise<HTMLElement | null> {
  const slot = document.querySelector<HTMLElement>(`[data-xray-slot="${slug}"]`);
  const find = (): HTMLElement | null => slot?.querySelector<HTMLElement>(part ? `[data-part="${part}"]` : '[data-part][aria-pressed="true"]') ?? null;
  if (slot && !slot.hidden && slot.querySelector('[data-xray]')) {
    go(`#work/${slug}/xray${part ? `/${part}` : ''}`);
    return Promise.resolve(find());
  }
  return new Promise((resolve) => {
    const done = (e?: Event): void => {
      if (e?.type === 'oq:explore' && (e as CustomEvent<{ id?: string }>).detail?.id !== 'deeper') return;
      document.removeEventListener('oq:explore', done);
      document.removeEventListener('oq:error', done);
      clearTimeout(late);
      resolve(find());
    };
    const late = setTimeout(done, 5000);
    document.addEventListener('oq:explore', done);
    document.addEventListener('oq:error', done);
    go(`#work/${slug}/xray${part ? `/${part}` : ''}`);
  });
}

function openCard(slug: string): void {
  go(`#work/${slug}`);
  // Phones stack the dial above the project, so go to the project itself.
  scrollTo(matchMedia('(max-width: 759px)').matches ? document.querySelector('[data-dial-panels]') : document.getElementById('work'));
}

/** Open a mini demo (public/js/demos.js scrolls to it). GoodCompany&Ette's is in the Arcade, not on the dial. */
function launchDemo(slug: string): void {
  if (document.querySelector(`#work [data-demo-slot="${slug}"]`)) go(`#work/${slug}`);
  document.dispatchEvent(new CustomEvent('oq:demo', { detail: { slug } }));
}

/** "In a hurry?" and "X-Ray this site" live at their own addresses (public/js/views.js). */
function openView(id: string): void { location.hash = id; }

export interface TourStarter { (role: string): void }

/** Carry out an action. draft_intro is never automatic: the panel shows it as a link. */
export function perform(raw: string, startTour: TourStarter): void {
  const { name, args } = parseAction(raw);
  const [first = '', second] = args;
  switch (name) {
    case 'open_card': return openCard(first);
    case 'launch_demo': return launchDemo(first);
    case 'open_xray': return openXray(first, second);
    case 'navigate': return scrollTo(document.getElementById(first));
    case 'open_site_xray': return openView('xray-site');
    case 'start_tour': return startTour(first);
    case 'toggle_hurry': return openView('hurry');
    case 'draft_intro':
      return;
  }
}

/** An email draft that lists what the visitor explored. It opens their mail app; nothing is sent. */
export function draftHref({ ui, email, projects }: SiteBank): string {
  const seen = [...new Set([...visit.projects, ...visit.xrays])]
    .map((slug) => (projects[slug] ?? '') + (visit.xrays.includes(slug) ? ' (and its X-Ray)' : ''))
    .filter(Boolean);
  const d = ui.noteDraft;
  const body = [d.greeting, ...(seen.length ? [d.explored.replace('{list}', seen.join(', '))] : []), d.body].join('\n\n');
  return `mailto:${email}?subject=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(body)}`;
}
