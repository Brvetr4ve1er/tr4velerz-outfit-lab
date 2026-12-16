// Pages advanced-mode worker: stores pre-order reservations in KV, serves everything else as static assets.
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function reserve(request, env) {
  if (!env.PREORDERS) return json({ error: 'storage not configured' }, 503);
  const len = Number(request.headers.get('content-length') || 0);
  if (len > 20000) return json({ error: 'too large' }, 413);
  let data;
  try { data = await request.json(); } catch { return json({ error: 'bad json' }, 400); }
  const email = String(data.email || '').trim().slice(0, 200);
  if (!EMAIL.test(email)) return json({ error: 'bad email' }, 400);
  const lines = Array.isArray(data.lines) ? data.lines.slice(0, 40) : [];
  if (!lines.length) return json({ error: 'empty bag' }, 400);
  const clean = lines.map(l => ({
    cid: String(l.cid || '').slice(0, 8), i: Number(l.i) | 0, v: Number(l.v) | 0,
    n: String(l.n || '').slice(0, 80), m: String(l.m || '').slice(0, 80), who: String(l.who || '').slice(0, 40),
    size: String(l.size || '').slice(0, 4), q: Math.min(20, Math.max(1, Number(l.q) | 0)), p: Number(l.p) || 0,
  }));
  const ts = new Date().toISOString();
  const ref = 'D01-' + crypto.randomUUID().slice(0, 8).toUpperCase();
  const record = {
    ref, ts, email, lines: clean,
    total: clean.reduce((a, l) => a + l.p * l.q, 0), cur: 'EUR',
    country: (request.cf && request.cf.country) || null,
  };
  await env.PREORDERS.put('po:' + ts + ':' + ref, JSON.stringify(record));
  return json({ ok: true, ref });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.endsWith('/api/reserve')) {
      if (request.method !== 'POST') return json({ error: 'method' }, 405);
      return reserve(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
