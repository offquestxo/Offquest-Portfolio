export interface Env {
  ASSETS: Fetcher;
}

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return json({ ok: false, error: 'method_not_allowed' }, 405);
      }
      return json({ ok: true });
    }

    if (url.pathname.startsWith('/api/')) {
      return json({ ok: false, error: 'not_found' }, 404);
    }

    // Not reached with run_worker_first: ["/api/*"], but keep assets as the fallback.
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
