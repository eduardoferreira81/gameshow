import test from 'node:test';
import assert from 'node:assert/strict';
import { validPolicy, coversMedia, activeMedia } from './media-rights.mjs';
const policy={holder:'Titular de teste',scopeUrl:'https://press.example.org/kit',
 evidenceUrl:'https://press.example.org/terms',terms:'Uso editorial com anúncios autorizado.',
 checkedAt:'2026-01-01T00:00:00Z',expiresAt:'2028-01-01T00:00:00Z',
 webEditorial:true,adsAllowed:true,humanVerified:true};
const now=Date.parse('2026-12-18T00:00:00Z');
test('permission is scoped, time limited and requires human verification',()=>{
 assert.ok(validPolicy(policy));
 assert.ok(coversMedia(policy,'https://press.example.org/kit/cover.png',now));
 for(const url of ['https://evil.example/kit/a.png','https://press.example.org/kit-other/a.png',
  'https://press.example.org/kit/../private/a.png','http://press.example.org/kit/a.png'])
  assert.equal(coversMedia(policy,url,now),false);
 for(const change of [{humanVerified:false},{adsAllowed:false},{webEditorial:false},{expiresAt:'2026-02-01'},{checkedAt:'2027-01-01'}])
  assert.equal(coversMedia({...policy,...change},'https://press.example.org/kit/a.png',now),false);
});
test('revoked policy blocks linked media',async()=>{
 const media={verified:true,license:'Editorial',proof:'Documentado',assetPath:'/cms-media/test',policyId:'press',sourceUrl:'https://press.example.org/kit/a.png'};
 assert.equal(await activeMedia({execute:async()=>[[]]},'gameshow',media),false);
 assert.equal(await activeMedia({execute:async()=>[[{payload:JSON.stringify({...policy,expiresAt:'2099-01-01'})}]]},'gameshow',media),true);
});
