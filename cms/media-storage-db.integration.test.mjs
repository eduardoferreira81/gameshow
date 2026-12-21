import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {migrateEditorial} from './migrate.mjs';
import {storeDatabasePart,readDatabaseParts,storeDatabaseMedia,readDatabaseMedia,probeDatabaseMedia} from './media-storage.mjs';

test('isolated MySQL media storage, temporary probe and ownership',{skip:process.env.GS_TEST_SQL_DISPOSABLE!=='yes'},async()=>{
 const {createConnection,createPool}=await import('mysql2/promise');
 const config={host:'127.0.0.1',port:Number(process.env.GS_TEST_SQL_PORT),user:process.env.GS_TEST_SQL_USER||'root',password:process.env.GS_TEST_SQL_PASSWORD||''};
 assert.ok(config.port>=1024&&config.port<=65535);
 if(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE)config.serverPublicKey=await readFile(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE,'utf8');
 const root=await createConnection(config),db='gs_media_test_'+randomBytes(8).toString('hex');let pool,created=false;
 try{
  await root.query('CREATE DATABASE `'+db+'`');created=true;
  await root.query('USE `'+db+'`');await migrateEditorial(root,{apply:true});pool=createPool({...config,database:db});
  assert.equal((await probeDatabaseMedia(pool)).backend,'mysql');
  const [[count]]=await pool.query('SELECT COUNT(*) AS n FROM gs_media_storage');assert.equal(Number(count.n),0);
  const id=randomUUID();await storeDatabasePart(pool,'1',id,0,Buffer.from('abc'));await storeDatabasePart(pool,'1',id,1,Buffer.from('def'));
  await assert.rejects(readDatabaseParts(pool,'2',id,2));
  const upload=await readDatabaseParts(pool,'1',id,2);assert.equal(upload.bytes.toString(),'abcdef');
  const path=await storeDatabaseMedia(pool,upload.bytes,'png');await upload.cleanup();
  assert.equal((await readDatabaseMedia(pool,path.split('/').pop())).toString(),'abcdef');
 }finally{if(pool)await pool.end();try{if(created)await root.query('DROP DATABASE `'+db+'`');}finally{await root.end();}}
});
