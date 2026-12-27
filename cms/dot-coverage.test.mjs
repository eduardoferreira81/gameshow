import test from 'node:test';
import assert from 'node:assert/strict';
import {applyCoverage,summarizeCoverage} from './dot-coverage.mjs';
const initial={companies:[{slug:'a',name:'A',status:'pending'},{slug:'b',name:'B',status:'pending'}]};
test('a rodada só fica completa com evidência para todas as empresas',()=>{
 const a=applyCoverage(initial,[{slug:'a',status:'verified',sources:[{url:'https://example.org/news',detail:'Página oficial consultada'}]}]);
 assert.deepEqual(summarizeCoverage(a),{total:2,verified:1,blocked:0,pending:1,complete:false});
 const b=applyCoverage(a,[{slug:'b',status:'blocked',sources:[],reason:'Não respondeu'}]);
 assert.equal(summarizeCoverage(b).complete,false);assert.equal(b.companies[1].reason,'Não respondeu');
 const done=applyCoverage(b,[{slug:'b',status:'verified',sources:[{url:'https://example.com/news',detail:'Página oficial consultada'}]}]);
 assert.equal(summarizeCoverage(done).complete,true);assert.equal(initial.companies[0].status,'pending');
});
test('rejeita cobertura sem evidência, fontes privadas, duplicadas e fora da rodada',()=>{
 for(const items of [[{slug:'a',status:'verified',sources:[]}],[{slug:'a',status:'blocked',sources:[],reason:''}],
  [{slug:'a',status:'verified',sources:[{url:'http://localhost/',detail:'x'}]}],
  [{slug:'c',status:'verified',sources:[{url:'https://example.org/',detail:'x'}]}],
  [{slug:'a',status:'blocked',sources:[],reason:'x'},{slug:'a',status:'blocked',sources:[],reason:'x'}]])
  assert.throws(()=>applyCoverage(initial,items),{code:'INVALID'});
});
