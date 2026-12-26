import type { APIRoute } from 'astro';
import { readFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

/** The iPhone home-screen icon: the favicon at 180 px, with square corners (iOS rounds them itself). */
export const GET: APIRoute = () => {
  const svg = readFileSync('public/favicon.svg', 'utf8').replace(' rx="40"', '');
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 180 } }).render().asPng();
  return new Response(png as BodyInit, { headers: { 'content-type': 'image/png' } });
};
