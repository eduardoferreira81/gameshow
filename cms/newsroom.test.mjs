import test from 'node:test';
import assert from 'node:assert/strict';
import { publicUrl, fingerprint, createNewsroom } from './newsroom.mjs';
import { parseFeed, similarTitle, overlap, createOpenAIProvider } from './newsroom-worker.mjs';

test('feed parsing handles RSS and Atom without executing external entities',()=>{
  const rss='<rss><item><title><![CDATA[Rockstar anuncia GTA VI]]></title><link>https://www.rockstargames.com/news/gtavi</link><description>Data &amp; plataformas</description></item></rss>';
  assert.equal(parseFeed(rss)[0].summary,'Data & plataformas');
  assert.equal(parseFeed('<feed><entry><title>Nintendo Direct</title><link href="https://example.org/post"/></entry></feed>')[0].url,'https://example.org/post');
  assert.throws(()=>parseFeed('<!DOCTYPE rss [<!ENTITY x SYSTEM "file:///etc/passwd">]>'+rss));
  for(const url of ['http://example.org','https://127.0.0.1','https://localhost','https://example.org:8443','file:///etc/passwd','https://a.local'])assert.equal(publicUrl(url),null);
  assert.equal(fingerprint('a').length,64);
  assert.equal(similarTitle('Rockstar anuncia GTA VI','GTA VI anuncia novidades Rockstar'),true);
  assert.ok(overlap('um dois tres quatro cinco seis','um dois tres quatro cinco seis')>0);
  assert.throws(()=>createOpenAIProvider({}));
});
test('newsroom refuses unauthenticated and invalid actors before touching SQL',async()=>{
  const service=createNewsroom({getConnection(){throw Error('unexpected SQL');}});
  await assert.rejects(service.create(null,{}),{code:'FORBIDDEN'});
  await assert.rejects(service.create({role:'agent',id:'reviewer'},{}),{code:'FORBIDDEN'});
  await assert.rejects(service.create({role:'admin',id:'1'},{slug:'../bad'}),{code:'INVALID'});
  await assert.rejects(service.saveRecord({role:'agent',id:'writer'},'source','x',{}),{code:'FORBIDDEN'});
});
