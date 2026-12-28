import test from 'node:test';
import assert from 'node:assert/strict';
import seed from './company-news-channels.json' with {type:'json'};
import {companyNewsChannels,validNewsChannels} from './company-news-channels.mjs';

test('directory includes every company in the production snapshot and valid distinct HTTPS channels',()=>{
 assert.equal(Object.keys(seed.companies).length,119);
 for(const company of Object.values(seed.companies)){
  assert.ok(company.channels.length>0,company.name);
  assert.ok(validNewsChannels(company.channels.map(c=>c.url)),company.name);
  for(const channel of company.channels){assert.ok(['readable','limited','blocked'].includes(channel.access));assert.ok(channel.checkedOn);}
 }
});
test('SEGA includes game-specific and regional news, without enabling the existing worker',()=>{
 const record={slug:'company-sega',state:'draft',revision:9,payload:{category:'company',name:'Sega',url:'https://www.sega.com/',enabled:false,feedUrl:'',mediaGuidance:{decision:'review'}}};
 const result=companyNewsChannels(record);
 assert.equal(result.payload.enabled,false);assert.equal(result.payload.feedUrl,'');assert.equal(result.state,'draft');assert.equal(result.revision,9);
 assert.deepEqual(result.payload.mediaGuidance,record.payload.mediaGuidance);
 assert.ok(result.payload.newsChannels.includes('https://www.sega.jp/topics/'));
 assert.ok(result.payload.newsChannels.includes('https://segafcchampions.sega.com/en/news/'));
 assert.equal(record.payload.newsChannels,undefined);
});
test('manual edits including an explicit empty list override the versioned directory',()=>{
 const record={slug:'company-sega',payload:{category:'company',name:'Sega',newsChannels:['https://example.com/news']}};
 assert.equal(companyNewsChannels(record).newsChannelOrigin,'custom');
 assert.deepEqual(companyNewsChannels(record).payload.newsChannels,['https://example.com/news']);
 assert.equal(companyNewsChannels(record).newsChannelAudit[0].access,'unchecked');
 record.payload.newsChannels=[];assert.deepEqual(companyNewsChannels(record).payload.newsChannels,[]);
});
test('does not give unrelated records channels or preserve malformed inputs',()=>{
 const nonCompany={slug:'company-sega',payload:{category:'source',name:'Sega'}};
 assert.equal(companyNewsChannels(nonCompany),nonCompany);
 assert.equal(companyNewsChannels({slug:'company-sega',payload:{category:'company',name:'Other'}}).newsChannelOrigin,'missing');
 assert.equal(validNewsChannels(['http://example.com']),false);
 assert.equal(validNewsChannels(['https://localhost/a']),false);
 assert.equal(validNewsChannels(['https://user:password@example.com/a']),false);
 assert.equal(validNewsChannels(['https://example.com','https://example.com/']),false);
 assert.equal(validNewsChannels(['https://example.com/#fragment']),false);
 assert.equal(validNewsChannels(['https://example.com','https://example.org/news']),true);
});
