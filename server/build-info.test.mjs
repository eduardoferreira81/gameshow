import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {sourceFingerprint,resolveRevision,buildInfo} from './build-info.mjs';
test('identifica alterações no código e nos estilos sem depender de Git',()=>{
 const dir=mkdtempSync(join(tmpdir(),'gameshow-build-'));
 try{
  mkdirSync(join(dir,'server'));writeFileSync(join(dir,'server','app.mjs'),'a');
  const a=sourceFingerprint(dir);assert.equal(a,sourceFingerprint(dir));
  writeFileSync(join(dir,'server','app.mjs'),'b');assert.notEqual(a,sourceFingerprint(dir));
  assert.equal(resolveRevision({},dir),null);
  assert.equal(resolveRevision({GAMESHOW_REVISION:'A'.repeat(40)},dir),'a'.repeat(40));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('identidade de execução é estável e tem hash completo',()=>{
 assert.match(buildInfo().fingerprint,/^[a-f0-9]{64}$/);
 assert.equal(buildInfo(),buildInfo());
});
