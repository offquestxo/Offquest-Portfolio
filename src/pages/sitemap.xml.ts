import type { APIRoute } from 'astro';
import { site } from '../lib/content';
import { getProjects } from '../lib/projects';

export const GET: APIRoute = async () => {
  const paths = ['/', ...(await getProjects()).map((p) => `/work/${p.id}/`)];
  const urls = paths.map((p) => `  <url><loc>${new URL(p, site.url).href}</loc></url>`).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
