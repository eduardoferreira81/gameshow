import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import test from 'node:test';
import { createAdminBrowser } from '../cms/admin-browser.mjs';
import { createGameshow } from './app.mjs';

test('explicit local admin wiring: cookie properties, method, origin, role, CSRF, logout, throttle', async t => {
  const origin = 'https://qa.gameshow.invalid';
  const token = randomBytes(32).toString('hex');
  let active = false;
  const ttlSeconds = 120;
  let clock = 0;
  const auth = {
    ttlSeconds,
    async login(username) {
      if (username !== 'demo.editor') return null;
      active = true;
      return {token, ttlSeconds};
    },
    async authenticate(value) { return active && value === token ? {role:'editor'} : null; },
    async logout() { active = false; },
  };
  const revision = 'a'.repeat(40);
  const admin = createAdminBrowser({auth,origin,csrfKey:randomBytes(32),now:()=>clock});
  const server = createGameshow({admin,revision}).listen(0,'127.0.0.1');
  t.after(() => new Promise(resolve=>server.close(resolve)));
  await once(server,'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  assert.equal((await (await fetch(base+'/healthz')).json()).revision,revision);
  const get = (path, options) => fetch(base+'/api/cms/auth/'+path,options);
  const post = (path, body, headers = {}) => get(path,{method:'POST',
    headers:{origin,'content-type':'application/json',...headers},body:JSON.stringify(body)});
  assert.equal((await get('session')).status,401);
  assert.equal((await get('login')).status,405);
  assert.equal((await post('login',{},{origin:'https://other.invalid'})).status,403);
  const login = await post('login',{username:'demo.editor'});
  assert.deepEqual(await login.json(),{authenticated:true});
  assert.equal(login.headers.get('cache-control'),'no-store');
  const fullCookie=login.headers.get('set-cookie');
  assert.match(fullCookie,/^__Host-gs-admin=[a-f0-9]{64}; Path=\/; Max-Age=120; Secure; HttpOnly; SameSite=Strict$/);
  const cookie=fullCookie.split(';')[0];
  const current=await get('session',{headers:{cookie}});
  const identity=await current.json();
  assert.equal(identity.role,'editor');
  assert.match(identity.csrf,/^[0-9a-f]{64}$/);
  assert.match(current.headers.get('set-cookie'),new RegExp('^__Host-gs-admin='+token+'; Path=\\/; Max-Age='+ttlSeconds+'; Secure; HttpOnly; SameSite=Strict$'));
  assert.equal((await post('logout',{},{cookie})).status,403);
  assert.equal((await get('session',{headers:{cookie:cookie+'; '+cookie}})).status,401);
  const logout=await post('logout',{},{cookie,'x-csrf-token':identity.csrf});
  assert.equal(logout.status,200);
  assert.match(logout.headers.get('set-cookie'),/Max-Age=0/);
  assert.equal((await get('session',{headers:{cookie}})).status,401);
  for (let i=0;i<9;i++) assert.equal((await post('login',{username:'demo.invalid'})).status,401);
  assert.equal((await post('login',{username:'demo.editor'})).status,429);
  clock=61_000;
  assert.equal((await post('login',{username:'demo.editor'})).status,200);
});
