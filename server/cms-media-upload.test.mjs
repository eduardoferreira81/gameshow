import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createHmac} from 'node:crypto';
import {mkdtemp,rm,writeFile,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createNewsroomBrowser} from '../cms/newsroom-browser.mjs';

test('CMS upload writes private media and reports storage failures distinctly',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'gs-upload-route-')),key=Buffer.alloc(32,7),token='a'.repeat(64);
 const csrf=createHmac('sha256',key).update(token).digest('hex');
 const bytes=Buffer.from([137,80,78,71,13,10,26,10,1,2,3]);
 async function withStorage(mediaDir,fn){
  const handler=createNewsroomBrowser({auth:{authenticate:async()=>({id:1,role:'admin'})},newsroom:{},
   origin:'https://example.test',csrfKey:key,authBrowser:async()=>false,assets:'/assets/',mediaDir,pool:{}});
  const server=createServer((req,res)=>handler(req,res,new URL(req.url,'http://localhost').pathname));
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  try {await fn(()=>fetch('http://127.0.0.1:'+server.address().port+'/api/cms/workspace/upload',{
   method:'POST',headers:{origin:'https://example.test',cookie:'__Host-gs-admin='+token,'x-csrf-token':csrf,'content-type':'application/json'},
   body:JSON.stringify({base64:bytes.toString('base64')})}));}
  finally {await new Promise(r=>server.close(r));}
 }
 try {
  await withStorage(join(dir,'media'),async upload=>{
   const r=await upload();assert.equal(r.status,200);const {assetPath}=await r.json();
   assert.match(assetPath,/^\/cms-media\/[a-f0-9]{64}\.png$/);
   assert.deepEqual(await readFile(join(dir,'media',assetPath.split('/').pop())),bytes);
  });
  const file=join(dir,'file');await writeFile(file,'x');
  await withStorage(join(file,'media'),async upload=>{
   const r=await upload();assert.equal(r.status,503);assert.equal((await r.json()).error,'MEDIA_STORAGE_UNAVAILABLE');
  });
 }finally {await rm(dir,{recursive:true,force:true});}
});
