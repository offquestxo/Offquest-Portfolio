import type { APIRoute, GetStaticPaths } from 'astro';
import { renderOg, type OgCard } from '../../lib/og';
import { site } from '../../lib/content';
import { getProjects } from '../../lib/projects';

const footer = `${new URL(site.url).host} · ${site.name}`;

export const getStaticPaths = (async () => {
  const projects = await getProjects();
  const home: OgCard = {
    eyebrow: site.studio.toUpperCase(),
    title: site.name,
    body: `${site.headline.lead} ${site.headline.accent}`,
    footer: new URL(site.url).host,
  };
  return [
    { params: { slug: 'home' }, props: { card: home } },
    ...projects.map((p) => ({
      params: { slug: p.id },
      props: { card: { eyebrow: p.data.kicker, title: p.data.title, body: p.data.summary, footer } satisfies OgCard },
    })),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const png = await renderOg((props as { card: OgCard }).card);
  return new Response(png as BodyInit, { headers: { 'content-type': 'image/png' } });
};
