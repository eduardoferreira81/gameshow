// Internal JSON boundary. Mount only behind HTTPS and a deployment access gate.
import { EditorialError } from './editorial.mjs';

const prefix = '/api/editorial/articles';
const maxBytes = 64 * 1024;
const errors = { FORBIDDEN: 403, INVALID_INPUT: 400, CONFLICT: 409, TOO_LARGE: 413, UNSUPPORTED: 415 };

async function json(req) {
  if ((req.headers['content-type'] || '').split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new EditorialError('UNSUPPORTED', 'Use application/json.');
  }
  const chunks = [];
  let bytes = 0;
  // Keep the stream alive long enough to send the 413 response.
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > maxBytes) throw new EditorialError('TOO_LARGE', 'Request too large.');
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error();
    return value;
  } catch {
    throw new EditorialError('INVALID_INPUT', 'Invalid JSON object.');
  }
}

function reply(res, status, body) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'x-robots-tag': 'noindex, nofollow',
    ...(status === 413 ? { connection: 'close' } : {}),
  });
  res.end(JSON.stringify(body));
}

// Returns false for routes outside this mount. Unconfigured admin looks absent.
export async function handleEditorialRequest(req, res, { pathname, editorial, enabled = false }) {
  if (pathname !== prefix && !pathname.startsWith(prefix + '/')) return false;
  if (!enabled || !editorial) {
    reply(res, 404, { error: 'NOT_FOUND' });
    return true;
  }
  const match = /^\/api\/editorial\/articles\/([a-z0-9-]+)(\/transition)?$/.exec(pathname);
  const action = pathname === prefix && req.method === 'POST' ? 'create'
    : match?.[2] && req.method === 'POST' ? 'transition'
    : match && !match[2] && req.method === 'PATCH' ? 'edit' : null;
  if (!action) {
    reply(res, 404, { error: 'NOT_FOUND' });
    return true;
  }
  const token = /^Bearer ([A-Za-z0-9._~-]{32,256})$/i.exec(req.headers.authorization || '')?.[1];
  if (!token || req.headers.origin || req.headers['sec-fetch-site'] === 'cross-site') {
    reply(res, 403, { error: 'FORBIDDEN' });
    return true;
  }
  try {
    const body = await json(req);
    const result = action === 'create' ? await editorial.createDraft(token, body)
      : action === 'transition' ? await editorial.transition(token, match[1], body.state, body.revision)
      : await editorial.editDraft(token, match[1], body, body.revision);
    reply(res, action === 'create' ? 201 : 200, result);
  } catch (error) {
    const status = error instanceof EditorialError ? errors[error.code] : 503;
    reply(res, status ?? 503, { error: status && status !== 503 ? error.code : 'EDITORIAL_UNAVAILABLE' });
  }
  return true;
}
