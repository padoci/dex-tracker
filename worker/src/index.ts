/**
 * dex-tracker sync Worker.
 *
 * No accounts: the client generates a long random "sync code" and uses it as the
 * KV key. Whoever holds the code can read and write that progress blob.
 *
 *   GET  /sync/:code  -> { entries }
 *   POST /sync/:code  -> body { entries }; merged (union) into the stored copy,
 *                        merged result returned.
 */

interface Env {
  PROGRESS: KVNamespace;
  /** Origin allowed by CORS, e.g. https://<user>.github.io. Defaults to "*". */
  ALLOWED_ORIGIN?: string;
}

type Entries = Record<string, { living?: true; shiny?: true }>;

const CODE_RE = /^[A-Za-z0-9_-]{22,64}$/;
const MAX_BODY_BYTES = 256 * 1024;
const DEX_TYPES = ['living', 'shiny'] as const;

function sanitize(raw: unknown): Entries {
  const out: Entries = {};
  if (typeof raw !== 'object' || raw === null) return out;
  for (const [key, flags] of Object.entries(raw)) {
    if (key.length > 64 || typeof flags !== 'object' || flags === null) continue;
    const clean: Entries[string] = {};
    for (const dex of DEX_TYPES) {
      if ((flags as Record<string, unknown>)[dex] === true) clean[dex] = true;
    }
    if (Object.keys(clean).length > 0) out[key] = clean;
  }
  return out;
}

function union(a: Entries, b: Entries): Entries {
  const out: Entries = {};
  for (const src of [a, b]) {
    for (const [key, flags] of Object.entries(src)) {
      out[key] = { ...out[key], ...flags };
    }
  }
  return out;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN ?? '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Cache-Control': 'no-store',
    };
    const json = (body: unknown, status = 200) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const match = new URL(request.url).pathname.match(/^\/sync\/([^/]+)$/);
    if (!match || !CODE_RE.test(match[1])) return json({ error: 'Not found' }, 404);
    const kvKey = `progress:${match[1]}`;

    const stored = sanitize(await env.PROGRESS.get(kvKey, 'json'));

    if (request.method === 'GET') return json({ entries: stored });

    if (request.method === 'POST') {
      const text = await request.text();
      if (text.length > MAX_BODY_BYTES) return json({ error: 'Too large' }, 413);
      let body: unknown;
      try {
        body = JSON.parse(text);
      } catch {
        return json({ error: 'Invalid JSON' }, 400);
      }
      const incoming = sanitize((body as { entries?: unknown } | null)?.entries);
      const merged = union(stored, incoming);
      await env.PROGRESS.put(kvKey, JSON.stringify(merged));
      return json({ entries: merged });
    }

    return json({ error: 'Method not allowed' }, 405);
  },
};
