import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createNewsroomBrowser} from '../cms/newsroom-browser.mjs';
import {buildInfo} from './build-info.mjs';
test('login do CMS exibe a identificação do processo',async()=>{
 const admin=createNewsroomBrowser({auth:{},newsroom:{},origin:'https://example.test',
  csrfKey:Buffer.alloc(32,1),authBrowser:async()=>false,assets:'/assets/',pool:{}});
 const server=createServer((req,res)=>admin(req,res,new URL(req.url,'http://localhost').pathname));
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  const r=await fetch('http://127.0.0.1:'+server.address().port+'/redacao/admin/');
  assert.equal(r.status,200);
  const html=await r.text();assert.ok(html.includes(buildInfo().fingerprint));
  assert.ok(html.includes('CMS '+buildInfo().release));
 }finally{await new Promise(r=>server.close(r));}
});
