import { createHmac, timingSafeEqual } from 'node:crypto';
import { performance } from 'node:perf_hooks';

const cookie = '__Host-gs-admin';
const tokenShape = /^[a-f0-9]{64}$/;
const payloadMax = 2048;

function session(req) {
  const candidates = (req.headers.cookie ?? '').split(';').map(v => v.trim()).filter(v => v.startsWith(cookie + '='));
  if (candidates.length !== 1) return null;
  const token = candidates[0].slice(cookie.length + 1);
  return tokenShape.test(token) ? token : null;
}

async function readJson(req) {
  let bytes = 0;
  const chunks = [];
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > payloadMax) throw new Error('body too large');
    chunks.push(chunk);
  }
  const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('bad request');
  return input;
}

export function createAdminBrowser({ auth, origin, csrfKey, now = () => performance.now() }) {
  if (new URL(origin).origin !== origin || !origin.startsWith('https://') || !Buffer.isBuffer(csrfKey) || csrfKey.length < 32)
    throw new TypeError('Configuração de autenticação inválida');
  const csrf = token => createHmac('sha256', csrfKey).update(token).digest('hex');
  const cookieValue = (token, age) => `${cookie}=${token}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Strict`;
  let inflight = false;
  let attempts = [];
  return async function admin(req, res, path) {
    if (!path.startsWith('/api/cms/auth/')) return false;
    const send = (status, value, more = {}) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control':'no-store', 'X-Robots-Tag':'noindex, nofollow',
        'X-Content-Type-Options':'nosniff', ...more });
      res.end(JSON.stringify(value));
      return true;
    };
    const action = path.slice('/api/cms/auth/'.length);
    const method = { login:'POST', session:'GET', logout:'POST', password:'POST' }[action];
    if (!['login','session','logout','password'].includes(action)) return send(404,{error:'not_found'});
    if (req.method !== method) return send(405,{error:'method'},{Allow:method});
    if (req.headers.origin && req.headers.origin !== origin || method === 'POST' && req.headers.origin !== origin)
      return send(403,{error:'origin'});
    try {
      if (action === 'login') {
        if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') return send(415,{error:'content_type'});
        attempts = attempts.filter(at => now() - at < 60_000);
        // Single-process staging quota deliberately ignores client-controlled forwarding headers.
        if (inflight || attempts.length >= 10) return send(429,{error:'try_later'},{'Retry-After':'60'});
        attempts.push(now());
        let body;
        try { body = await readJson(req); } catch { return send(400,{error:'invalid_input'}); }
        if (inflight) return send(429,{error:'try_later'},{'Retry-After':'60'});
        inflight = true;
        try {
          const result = await auth.login(body.username,body.password);
          if (!result) return send(401,{error:'invalid_credentials'});
          return send(200,{authenticated:true},{'Set-Cookie':cookieValue(result.token,result.ttlSeconds)});
        } finally { inflight = false; }
      }
      const token = session(req);
      const account = token && await auth.authenticate(token);
      if (!account) return send(401,{error:'unauthenticated'});
      if (action === 'session') return send(200,{role:account.role,csrf:csrf(token)},
        {'Set-Cookie':cookieValue(token,auth.ttlSeconds??1800)});
      const supplied = req.headers['x-csrf-token'];
      if (typeof supplied !== 'string' || !tokenShape.test(supplied) ||
          !timingSafeEqual(Buffer.from(supplied,'hex'),Buffer.from(csrf(token),'hex')))
        return send(403,{error:'csrf'});
      if(action==='password') {
        if(req.headers['content-type']?.split(';')[0].trim()!=='application/json')return send(415,{error:'content_type'});
        let body;
        try {body=await readJson(req);}catch{return send(400,{error:'invalid_input'});}
        if(!await auth.changePassword(token,body.currentPassword,body.newPassword))return send(400,{error:'invalid_password'});
        return send(200,{changed:true},{'Set-Cookie':cookieValue('',0)});
      }
      await auth.logout(token);
      return send(200,{authenticated:false},{'Set-Cookie':cookieValue('',0)});
    } catch { return send(503,{error:'temporarily_unavailable'}); }
  };
}
