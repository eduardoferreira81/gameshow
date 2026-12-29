import test from 'node:test';
import assert from 'node:assert/strict';
import {syncPreviewProfiles} from './preview-profiles.mjs';

test('new genre profiles seed once and the retro specialist leaves active suggestions',async()=>{
 const rows=new Map([['pixel',{payload:{title:'Nico Pixel',specialty:'Retrogames'},revision:4}]]);
 const pool={getConnection:async()=>({
  beginTransaction:async()=>{},commit:async()=>{},rollback:async()=>{},release:()=>{},
  execute:async(sql,args)=>{
   if(sql.startsWith('SELECT payload,revision'))return [rows.has(args[1])?[rows.get(args[1])]:[]];
   if(sql.startsWith('INSERT INTO gs_newsroom_record')){rows.set(args[1],{payload:JSON.parse(args[2]),revision:1});return [{affectedRows:1}];}
   if(sql.startsWith('UPDATE gs_newsroom_record')){const row=rows.get(args[2]);rows.set(args[2],{payload:JSON.parse(args[0]),revision:row.revision+1});return [{affectedRows:1}];}
   return [{affectedRows:1}];
  }
 })};
 assert.equal(await syncPreviewProfiles(pool),3);
 assert.equal(rows.get('pixel').payload.active,false);
 assert.equal(rows.get('davi-placar').payload.title,'Davi Placar');
 assert.equal(rows.get('mila-prisma').payload.title,'Mila Prisma');
 assert.equal(await syncPreviewProfiles(pool),0);
});
