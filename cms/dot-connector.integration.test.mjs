import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {migrateEditorial} from './migrate.mjs';
import {createNewsroom} from './newsroom.mjs';
import {editorialMedia} from './editorial-collection.mjs';

test('DOT creates only eligible drafts and submits its own to human review', {skip:process.env.GS_TEST_SQL_DISPOSABLE!=='yes'},async()=>{
 const {createConnection,createPool}=await import('mysql2/promise');
 const port=Number(process.env.GS_TEST_SQL_PORT);assert.ok(port>=1024&&port<=65535);
 const config={host:'127.0.0.1',port,user:process.env.GS_TEST_SQL_USER||'root',password:process.env.GS_TEST_SQL_PASSWORD||'',timezone:'Z',dateStrings:true};
 if(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE)config.serverPublicKey=await readFile(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE,'utf8');
 const db='gs_dot_test_'+randomBytes(8).toString('hex'),root=await createConnection(config);let pool,created=false;
 try {
  await root.query('CREATE DATABASE `'+db+'` CHARACTER SET utf8mb4');created=true;
  await root.query('USE `'+db+'`');await migrateEditorial(root,{apply:true});
  pool=createPool({...config,database:db});const n=createNewsroom(pool),admin={role:'admin',id:'1'},writer={role:'agent',id:'writer'};
  await n.ensureEditorialPolicy();
  const p=await n.editorialPolicy(admin);
  const original=editorialMedia[0].payload;
  const scope=new URL(original.sourceUrl);scope.pathname=scope.pathname.replace(/\/[^/]+$/,'');scope.search='';scope.hash='';
  const rights={scopeUrl:scope.href,evidenceUrl:original.proof,holder:'Test rights holder',terms:'Editorial use including advertising is authorized.',checkedAt:'2020-01-01T00:00:00Z',webEditorial:true,adsAllowed:true,humanVerified:true};
  await n.saveRecord(admin,'settings','rights-dot-test',rights,0,'published');
  await n.saveRecord(admin,'media','dot-cover',{...original,policyId:'dot-test'},0,'published');
  const a={slug:'dot-example',title:'Exemplo',summary:'Resumo',body:'Texto original.',type:'news',factState:'official',metadata:{media:'dot-cover',editorialDate:'2020-01-02',sources:[{name:'Empresa',url:'https://example.com/announcement',kind:'primary',evidence:'Anúncio oficial',publishedOn:'2020-01-02'}]}};
  await assert.rejects(n.dotCreate({...a,metadata:{...a.metadata,media:null}},p.revision),{code:'BLOCKED'});
  await assert.rejects(n.dotCreate(a,p.revision+1),{code:'CONFLICT'});
  let draft=await n.dotCreate(a,p.revision);assert.equal(draft.state,'draft');assert.equal(await n.publicGet(a.slug),null);
  await assert.rejects(n.action(writer,a.slug,'publish',draft.revision),{code:'FORBIDDEN'});
  draft=await n.dotEdit(a.slug,{...a,title:'Exemplo revisado'},draft.revision,p.revision);
  assert.equal((await n.get(admin,a.slug)).title,'Exemplo revisado');
  await assert.rejects(n.dotSubmit(a.slug,draft.revision,p.revision+1),{code:'CONFLICT'});
  let reused=await n.dotCreate({...a,slug:'reused-slug'},p.revision);
  await n.deleteArticle(admin,reused.slug,reused.revision,reused.slug);
  reused=await n.create(writer,{...a,slug:'reused-slug'});
  await assert.rejects(n.dotSubmit(reused.slug,reused.revision,p.revision),{code:'FORBIDDEN'});
  const unrelated=await n.create(writer,{...a,slug:'other-agent-draft'});
  await assert.rejects(n.dotSubmit(unrelated.slug,unrelated.revision,p.revision),{code:'FORBIDDEN'});
  draft=await n.dotSubmit(a.slug,draft.revision,p.revision);assert.equal(draft.state,'review');assert.equal(await n.publicGet(a.slug),null);
 } finally {if(pool)await pool.end();if(created)await root.query('DROP DATABASE `'+db+'`');await root.end();}
});
