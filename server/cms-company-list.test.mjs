import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const base=new URL('../wp-content/themes/gameshow/design-system/',import.meta.url);
const js=await readFile(new URL('newsroom.js',base),'utf8');
const css=await readFile(new URL('newsroom.css',base),'utf8');
const start=js.indexOf(' function companyPermission(g){');
const end=js.indexOf('\n function listTools(',start);
assert.ok(start>=0&&end>start);
const permission=runInNewContext('('+js.slice(start,end).trim()+')',{URL,Date});
const guidance={decision:'conditional',scope:'Kit do jogo',instructions:'Dar crédito',origin:'press-material',
 access:'public',accessConfirmed:false,evidenceUrl:'https://example.com/press',checkedAt:'2026-12-23'};
test('company permission requires evidence and eligible access',()=>{
 assert.equal(permission(guidance).key,'yes');
 assert.equal(permission({...guidance,access:'registered'}).key,'unverified');
 assert.equal(permission({...guidance,access:'registered',accessConfirmed:true}).key,'yes');
 for(const change of [{evidenceUrl:''},{evidenceUrl:'http://example.com'},{checkedAt:'invalid'},{access:'unknown'},{scope:''}]){
  assert.equal(permission({...guidance,...change}).key,'unverified');
 }
 assert.equal(permission({decision:'restricted'}).key,'no');
 assert.equal(permission({decision:'review'}).key,'unverified');
 assert.equal(permission(null).key,'unverified');
});
test('company list provides permission filters, ordering and visible status styles',()=>{
 for(const value of ['Filtrar por permissão','Empresa A–Z','Empresa Z–A','permission-yes','permission-no','nr-company-list-head'])assert.ok(js.includes(value),value);
 for(const value of ['data-permission="yes"','data-permission="no"','data-permission="unverified"'])assert.ok(css.includes(value),value);
});

test('company news channels are separately editable and occupy the company name column',()=>{
 assert.ok(js.includes("Canais de notícias do DOT"));
 assert.ok(js.includes("row.append(companyName,badge)"));
 assert.ok(js.includes("newsChannels.value.split"));
 assert.ok(css.includes(".nr-company-name"));
});
