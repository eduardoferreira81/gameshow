import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {storeEditorialMedia} from './media-storage.mjs';

test('stores images privately and reuses the same content address',async()=>{
 const root=await mkdtemp(join(tmpdir(),'gs-media-test-'));
 try {
  const dir=join(root,'media'),bytes=Buffer.from('test image bytes');
  const path=await storeEditorialMedia(dir,bytes,'png');
  assert.match(path,/^\/cms-media\/[a-f0-9]{64}\.png$/);
  const file=join(dir,path.split('/').pop());
  assert.deepEqual(await readFile(file),bytes);
  assert.equal((await stat(file)).mode&0o077,0);
  assert.equal(await storeEditorialMedia(dir,bytes,'png'),path);
  await assert.rejects(storeEditorialMedia('relative',bytes,'png'),{code:'INVALID_MEDIA_DIRECTORY'});
  const blocked=join(root,'file');await writeFile(blocked,'x');
  await assert.rejects(storeEditorialMedia(join(blocked,'media'),bytes,'png'));
 } finally {await rm(root,{recursive:true,force:true});}
});

test('assembles bounded private uploads for the same owner',async()=>{
 const {storeMediaPart,finishMediaParts}=await import('./media-storage.mjs');
 const root=await mkdtemp(join(tmpdir(),'gs-parts-')),id='12345678-1234-1234-1234-123456789abc';
 try{
  await storeMediaPart(root,'owner',id,0,Buffer.from('abc'));
  await storeMediaPart(root,'owner',id,1,Buffer.from('def'));
  await assert.rejects(finishMediaParts(root,'other',id,2));
  await assert.rejects(storeMediaPart(root,'owner',id,24,Buffer.from('x')));
  const {bytes,cleanup}=await finishMediaParts(root,'owner',id,2);
  assert.equal(bytes.toString(),'abcdef');await cleanup();
  await assert.rejects(finishMediaParts(root,'owner',id,2));
 }finally{await rm(root,{recursive:true,force:true});}
});

test('storage probe writes, reads and removes its temporary image',async()=>{
 const {probeMediaStorage}=await import('./media-storage.mjs');
 const {readdir}=await import('node:fs/promises');
 const root=await mkdtemp(join(tmpdir(),'gs-probe-'));
 try{assert.deepEqual(await probeMediaStorage(root),{ok:true});assert.deepEqual(await readdir(root),[]);}
 finally{await rm(root,{recursive:true,force:true});}
});
