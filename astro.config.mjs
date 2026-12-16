// @ts-check
import { defineConfig } from 'astro/config';

// Fully static build. The Cloudflare Worker in worker/ serves dist/ as static
// assets and only handles /api/* (see wrangler.jsonc, docs/decisions/001).
export default defineConfig({
  site: 'https://offquest-dev.app',
  output: 'static',
  trailingSlash: 'ignore',
});
