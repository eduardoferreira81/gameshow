import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import { createGameshow } from '../server/app.mjs';
import test from 'node:test';
import { createAdminAuth, hashAdminPassword } from './admin-auth.mjs';
import { createConsoleArticles } from './console-articles.mjs';
import { migrateEditorial } from './migrate.mjs';

test('SQL catalog membership follows publication and enforces tenant and access boundaries', {
  skip: process.env.GS_TEST_SQL_DISPOSABLE !== 'yes',
}, async () => {
  const { createPool, createConnection } = await import('mysql2/promise');
  const port=Number(process.env.GS_TEST_SQL_PORT);
  assert.ok(Number.isInteger(port)&&port>=1024&&port<=65535);
  const config={host:'127.0.0.1',port,user:process.env.GS_TEST_SQL_USER||'root',password:process.env.GS_TEST_SQL_PASSWORD||''};
  if (process.env.GS_TEST_SQL_PUBLIC_KEY_FILE) config.serverPublicKey=await readFile(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE,'utf8');
  const db='gs_membership_'+randomBytes(8).toString('hex');
  const conn=await createConnection(config);
  let owns=false, pool, server;
  try {
    await conn.query(`CREATE DATABASE \`${db}\``);
    owns=true;
    await conn.query(`USE \`${db}\``);
    await migrateEditorial(conn,{apply:true});
    pool=createPool({...config,database:db});
    const password=randomBytes(20).toString('hex');
    const stored=await hashAdminPassword(password);
    for (const [site,login,role] of [['alpha','alpha.editor','editor'],['alpha','alpha.writer','contributor'],['beta','beta.editor','editor']]) {
      await pool.execute('INSERT INTO gs_admin_account (site_id,login_name,password_hash,role) VALUES (?,?,?,?)',
        [site,login,stored,role]);
    }
    const alphaAuth=createAdminAuth(pool,{siteId:'alpha'}), betaAuth=createAdminAuth(pool,{siteId:'beta'});
    const {token:editor}=await alphaAuth.login('alpha.editor',password);
    const {token:writer}=await alphaAuth.login('alpha.writer',password);
    const {token:betaEditor}=await betaAuth.login('beta.editor',password);
    const options={consoleIds:['sega-saturn','nintendo-64'],authFactory:createAdminAuth};
    const a=createConsoleArticles(pool,{siteId:'alpha',...options});
    const b=createConsoleArticles(pool,{siteId:'beta',...options});
    const readOnly=createConsoleArticles(pool,{siteId:'alpha',consoleIds:options.consoleIds});
    server=createGameshow({consoleArticles:readOnly}).listen(0,'127.0.0.1');
    await once(server,'listening');
    const url='http://127.0.0.1:'+server.address().port;
    for (const [site,slug] of [['alpha','sample'],['beta','sample'],['beta','other']]) {
      await pool.execute('INSERT INTO gs_article (site_id,slug,title,summary,body) VALUES (?,?,?,?,?)',
        [site,slug,site+' article','Summary','Privately stored body']);
    }
    await assert.rejects(a.link(writer,'sega-saturn','sample'),{code:'FORBIDDEN'});
    await assert.rejects(a.link(betaEditor,'sega-saturn','sample'),{code:'FORBIDDEN'});
    await assert.rejects(readOnly.link(editor,'sega-saturn','sample'),{code:'FORBIDDEN'});
    await assert.rejects(a.link(editor,'sega-saturn','other'),{code:'CONFLICT'});
    await assert.rejects(a.link(editor,'unknown','sample'),{code:'INVALID_INPUT'});
    assert.deepEqual(await a.link(editor,'sega-saturn','sample'),{linked:true});
    assert.deepEqual(await a.link(editor,'sega-saturn','sample'),{linked:false});
    assert.deepEqual(await b.link(betaEditor,'sega-saturn','sample'),{linked:true});
    assert.deepEqual(await a.listPublished('sega-saturn'),[]);
    for (const state of ['review','approved','published','archived']) {
      await pool.execute("UPDATE gs_article SET state=?, published_at=UTC_TIMESTAMP(6) WHERE site_id='alpha' AND slug='sample'",[state]);
      const rows=await readOnly.listPublished('sega-saturn',{size:1});
      assert.deepEqual(rows.map(row=>row.title),state==='published'?['alpha article']:[]);
      assert.ok(rows.every(row=>!Object.hasOwn(row,'body')));
      const res=await fetch(url+'/plataformas/sega-saturn/');
      assert.equal(res.status,200);
      assert.match(res.headers.get('x-robots-tag'),/noindex/);
      const rendered=await res.text();
      assert.equal(rendered.includes('alpha article'),state==='published');
      assert.equal(rendered.includes('href="/noticias/sample/"'),state==='published');
      assert.doesNotMatch(rendered,/beta article|saturn-dois-processadores|Privately stored body/);
      assert.deepEqual(await readOnly.listPublished('sega-saturn',{size:1,page:2}),[]);
      assert.deepEqual(await a.listPublished('nintendo-64'),[]);
      assert.deepEqual(await b.listPublished('sega-saturn'),[]);
    }
    for(let n=1;n<=21;n++){
      const slug='catalog-item-'+String(n).padStart(2,'0');
      await pool.execute("INSERT INTO gs_article (site_id,slug,title,summary,body,state,published_at) VALUES ('alpha',?,?,?,?,'published','2026-12-15 01:02:03')",
        [slug,slug,'Summary','Body']);
      await a.link(editor,'sega-saturn',slug);
    }
    const first=await (await fetch(url+'/plataformas/sega-saturn/')).text();
    assert.match(first,/catalog-item-20/);
    assert.doesNotMatch(first,/catalog-item-21/);
    assert.match(first,/href="\/consoles\/sega-saturn\/\?pagina=2"/);
    const next=await (await fetch(url+'/plataformas/sega-saturn/?pagina=2')).text();
    assert.match(next,/catalog-item-21/);
    assert.doesNotMatch(next,/catalog-item-20/);
    assert.equal((await fetch(url+'/plataformas/sega-saturn/?pagina=0')).status,400);
    assert.equal((await fetch(url+'/plataformas/sega-saturn/?pagina=3')).status,404);
    assert.deepEqual(await a.unlink(editor,'sega-saturn','sample'),{removed:true});
    assert.deepEqual(await a.unlink(editor,'sega-saturn','sample'),{removed:false});
    await pool.execute("UPDATE gs_article SET state='published', published_at=UTC_TIMESTAMP(6) WHERE site_id='beta' AND slug='sample'");
    assert.deepEqual((await b.listPublished('sega-saturn')).map(row=>row.title),['beta article']);
  } finally {
    try {
      if (server) await new Promise(resolve=>server.close(resolve));
      if (pool) await pool.end();
      if (owns) await conn.query(`DROP DATABASE \`${db}\``);
    } finally { await conn.end(); }
  }
});
