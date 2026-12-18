// Cloudflare Worker: Hevy OAuth token exchange only. Client secret lives in Worker env, never in browser/repo.
// Deploy: wrangler deploy; wrangler secret put HEVY_CLIENT_ID / HEVY_CLIENT_SECRET; set ALLOWED_ORIGIN var.
export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'content-type' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST') return new Response('POST only', { status: 405, headers: cors });
    const { code, refresh_token } = await req.json().catch(() => ({}));
    const body = new URLSearchParams({ client_id: env.HEVY_CLIENT_ID, client_secret: env.HEVY_CLIENT_SECRET,
      ...(code ? { grant_type: 'authorization_code', code } : { grant_type: 'refresh_token', refresh_token }) });
    const r = await fetch('https://hevy.com/api/token', { method: 'POST', body });
    return new Response(await r.text(), { status: r.status, headers: { ...cors, 'content-type': 'application/json' } });
  }
};
