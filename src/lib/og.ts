// Build-time Open Graph images (1200×630 PNG): satori lays out the card, resvg rasterises it.
// Runs only during `astro build` (static endpoints); nothing ships to the browser.
// See docs/decisions/007.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

type Weight = 400 | 500 | 600 | 700;
const fontFile = (pkg: string, subset: string, weight: Weight) =>
  readFileSync(join(process.cwd(), 'node_modules/@fontsource', pkg, 'files', `${pkg}-${subset}-${weight}-normal.woff`));

let fonts: Parameters<typeof satori>[1]['fonts'] | undefined;
function loadFonts() {
  fonts ??= [
    { name: 'Space Grotesk', data: fontFile('space-grotesk', 'latin', 700), weight: 700, style: 'normal' },
    { name: 'Space Grotesk VI', data: fontFile('space-grotesk', 'vietnamese', 700), weight: 700, style: 'normal' },
    { name: 'Inter', data: fontFile('inter', 'latin', 400), weight: 400, style: 'normal' },
    { name: 'Inter VI', data: fontFile('inter', 'vietnamese', 400), weight: 400, style: 'normal' },
    { name: 'JetBrains Mono', data: fontFile('jetbrains-mono', 'latin', 500), weight: 500, style: 'normal' },
  ];
  return fonts;
}

// The Wayfinder mark (CLAUDE.md geometry) on ivory.
const MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
<path d="M 121 142.2 A 58 58 0 1 1 142.2 121" stroke="#1E1C1A" stroke-width="14" fill="none"/>
<polygon points="74,74 123,97 184,184 101,119" fill="#C2541B" stroke="#F5F1E8" stroke-width="8" stroke-linejoin="round"/>
<polygon points="74,74 123,97 184,184" fill="#8E3A10"/>
<circle cx="92" cy="92" r="7" fill="#1E1C1A" stroke="#F5F1E8" stroke-width="4"/></svg>`;
const MARK_URI = `data:image/svg+xml;base64,${Buffer.from(MARK).toString('base64')}`;

interface Node {
  type: string;
  props: Record<string, unknown> & { children?: Node | string | (Node | string)[] };
}
const h = (type: string, style: Record<string, unknown>, children?: Node['props']['children'], extra = {}): Node => ({
  type,
  props: { style, ...extra, ...(children === undefined ? {} : { children }) },
});

export interface OgCard {
  eyebrow: string;
  title: string;
  body: string;
  footer: string;
}

export async function renderOg(card: OgCard): Promise<Uint8Array> {
  const tree = h(
    'div',
    {
      width: 1200, height: 630, display: 'flex', background: '#F5F1E8', color: '#1E1C1A',
      padding: '64px 72px', fontFamily: 'Inter, Inter VI',
    },
    [
      h('div', { display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 740, height: 502 }, [
        h('div', { display: 'flex', flexDirection: 'column' }, [
          h('div', { fontFamily: 'JetBrains Mono', fontSize: 24, letterSpacing: 2, color: '#6B5E4F' }, card.eyebrow),
          h('div', { fontFamily: 'Space Grotesk, Space Grotesk VI', fontWeight: 700, fontSize: 84, lineHeight: 1, letterSpacing: -3, marginTop: 28 }, card.title),
          h('div', { fontSize: 32, lineHeight: 1.35, color: '#4A433B', marginTop: 28 }, card.body),
        ]),
        h('div', { display: 'flex', fontFamily: 'JetBrains Mono', fontSize: 24, color: '#A9441A' }, card.footer),
      ]),
      h('div', { display: 'flex', alignItems: 'center', justifyContent: 'flex-end', width: 316 }, [
        h('img', { width: 300, height: 300 }, undefined, { src: MARK_URI, width: 300, height: 300 }),
      ]),
    ],
  );
  // satori's element type is React's; this plain object tree has the same shape.
  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], { width: 1200, height: 630, fonts: loadFonts() });
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}
