import { createServer } from 'node:http';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import test from 'node:test';
import { handleEditorialRequest } from './http.mjs';

test('editorial admin is off by default; validates token, origin, input and errors without public caching', async () => {
  let enabled = false;
  let calls = 0;
  const service = { async createDraft(token, data) {
    calls++;
    assert.equal(token, 'a'.repeat(32));
    if (data.fail) throw Error('private connection cause');
    return { slug: data.slug, state: 'draft', revision: 1 };
  }};
  const server = createServer((req, res) => handleEditorialRequest(req, res, {
    pathname: new URL(req.url, 'http://localhost').pathname, editorial: service, enabled,
  }));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + '/api/editorial/articles';
  function post(body, headers = {}) {
    return fetch(url, { method: 'POST', body: JSON.stringify(body),
      headers: { authorization: 'Bearer '+ 'a'.repeat(32), 'content-type': 'application/json', ...headers } });
  }
  try {
    assert.equal((await post({ slug: 'guide' })).status, 404);
    enabled = true;
    assert.equal((await post({}, { authorization: '' })).status, 403);
    assert.equal((await post({}, { origin: 'https://example.invalid' })).status, 403);
    assert.equal((await post({}, { 'content-type': 'text/plain' })).status, 415);
    assert.equal((await post([])).status, 400);
    assert.equal((await post({ title: 'x'.repeat(70_000) })).status, 413);
    assert.equal(calls, 0);
    const success = await post({ slug: 'guide' });
    assert.equal(success.status, 201);
    assert.equal(success.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await success.json(), { slug: 'guide', state: 'draft', revision: 1 });
    const fail = await post({ fail: true });
    assert.equal(fail.status, 503);
    assert.deepEqual(await fail.json(), { error: 'EDITORIAL_UNAVAILABLE' });
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});
