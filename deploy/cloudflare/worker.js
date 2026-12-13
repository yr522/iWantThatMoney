/** Passes /api and /plaza to the game server. Game files are served without running this code. */

const unavailable = () =>
  Response.json(
    { error: 'server_waking', message: '서버가 켜지는 중이에요. 잠시 후 다시 시도해 주세요.' },
    { status: 503, headers: { 'Cache-Control': 'no-store' } },
  );

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isApi = url.pathname.startsWith('/api/');
    if (!isApi && url.pathname !== '/plaza') return new Response('Not found', { status: 404 });

    const headers = new Headers(request.headers);
    // Always overwritten, so a visitor can't supply them. The hosting provider replaces
    // CF-Connecting-IP on the way, so the visitor's address travels in a header of our own.
    headers.set('x-moratorium-proxy', env.PROXY_SECRET);
    headers.set('x-moratorium-client-ip', request.headers.get('cf-connecting-ip') ?? 'unknown');

    let response;
    try {
      response = await fetch(new Request(new URL(url.pathname + url.search, env.BACKEND_ORIGIN), { method: request.method, headers, body: request.body, redirect: 'manual' }));
    } catch {
      return unavailable();
    }
    // The server always answers the API in JSON. Anything else is the host's own page while it starts.
    if (isApi && !response.headers.get('content-type')?.includes('application/json')) return unavailable();
    return response;
  },
};
