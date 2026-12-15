import assert from 'node:assert/strict';
const [base, sha, mode = 'preview'] = process.argv.slice(2);
const origin = new URL(base);
assert.equal(origin.protocol,'https:');
assert.ok(!origin.username && !origin.password && !origin.search && !origin.hash && origin.pathname==='/');
assert.match(sha,/^[a-f0-9]{40}$/);
assert.ok(['preview','editorial'].includes(mode));
const read = (path,method='GET') => fetch(new URL(path,origin),{method,redirect:'manual',signal:AbortSignal.timeout(10000)});
async function get(path,type) {
  const r = await read(path);
  assert.equal(r.status,200,`${path} HTTP status`);
  assert.ok(r.headers.get('content-type')?.startsWith(type),`${path} content type`);
  assert.match(r.headers.get('x-robots-tag') ?? '',/\bnoindex\b/);
  return r;
}
const health=await get('/healthz','application/json');
assert.equal(health.headers.get('cache-control'),'no-store');
assert.deepEqual(await health.json(),{status:'ok',renderer:'react-ssr',revision:sha});
const home=await get('/','text/html');
assert.equal(home.headers.get('x-gameshow-renderer'),'react-ssr');
const html=await home.text();
assert.match(html,/<h1(?:\s|>)/i);
assert.match(html,/Retro Lab/i);
const styles=[...html.matchAll(/href="([^"<>]+\.css)"/g)].map(x=>new URL(x[1],origin));
const css=styles.find(x=>x.origin===origin.origin && x.pathname.startsWith('/assets/next-level/'));
assert.ok(css,'same-origin stylesheet');
await (await get(css.pathname,'text/css')).arrayBuffer();
assert.match(await (await get('/robots.txt','text/plain')).text(),/Disallow: \/\n/);
assert.equal((await read('/api/cms/auth/session')).status,404);
const redirect=await read('/personagens/');
assert.equal(redirect.status,301);
assert.equal(redirect.headers.get('location'),'/redacao/');
if (mode==='editorial') {
  const list=await get('/api/public/articles','application/json');
  assert.equal(list.headers.get('cache-control'),'no-store');
  assert.ok(Array.isArray(await list.json()));
  await (await get('/noticias/','text/html')).text();
} else assert.equal((await read('/api/public/articles')).status,404);
console.log('PASS: HTTPS, revision, SSR, CSS, noindex, redirect, closed admin; mode='+mode);
