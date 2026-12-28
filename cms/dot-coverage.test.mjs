import test from 'node:test';
import assert from 'node:assert/strict';
import {applyCoverage,applyCoverageQueue,summarizeCoverage} from './dot-coverage.mjs';
const initial={companies:[{slug:'a',name:'A',status:'pending'},{slug:'b',name:'B',status:'pending'}]};
test('a rodada só fica completa com evidência para todas as empresas',()=>{
 const a=applyCoverage(initial,[{slug:'a',status:'verified',sources:[{url:'https://example.org/news',detail:'Página oficial consultada'}]}]);
 assert.deepEqual(summarizeCoverage(a),{total:2,verified:1,blocked:0,pending:1,complete:false});
 const b=applyCoverage(a,[{slug:'b',status:'blocked',sources:[],reason:'Não respondeu'}]);
 assert.equal(summarizeCoverage(b).complete,false);assert.equal(b.companies[1].reason,'Não respondeu');
 const done=applyCoverage(b,[{slug:'b',status:'verified',sources:[{url:'https://example.com/news',detail:'Página oficial consultada'}]}]);
 assert.equal(summarizeCoverage(done).complete,true);assert.equal(initial.companies[0].status,'pending');
});
test('fila exige todos os canais e resolve pautas antes de marcar completa',()=>{
 const start={version:2,companies:[{slug:'a',status:'pending',channels:[{url:'https://example.org/news',status:'pending'},{url:'https://example.org/blog',status:'pending'}]}],candidates:[]};
 const first=applyCoverageQueue(start,[{kind:'channel',slug:'a',url:'https://example.org/news',status:'verified',detail:'Índice lido',dates:'2026-12-28'},
  {kind:'candidate',slug:'a',url:'https://example.org/news/1?utm_source=test',title:'Pauta',status:'media_pending',detail:'Direitos pendentes'}]);
 assert.equal(summarizeCoverage(first).complete,false);assert.equal(start.candidates.length,0);
 const second=applyCoverageQueue(first,[{kind:'channel',slug:'a',url:'https://example.org/blog',status:'verified',detail:'Índice lido',dates:'2026-12-28'}]);
 assert.equal(summarizeCoverage(second).candidatesPending,1);assert.equal(summarizeCoverage(second).complete,false);
 const done=applyCoverageQueue(second,[{kind:'company',slug:'a',detail:'Canais oficiais conferidos',pressEvidence:'Imprensa consultada'}, {kind:'candidate',slug:'a',url:'https://example.org/news/1',title:'Pauta',status:'review',detail:'Envio confirmado',articleSlug:'pauta'}]);
 assert.equal(done.candidates.length,1);assert.equal(summarizeCoverage(done).complete,true);
 assert.throws(()=>applyCoverageQueue(start,[{kind:'channel',slug:'a',url:'https://example.org/news',status:'verified',detail:'Lido'}]),{code:'INVALID'});
 assert.throws(()=>applyCoverageQueue(start,[{kind:'candidate',slug:'a',url:'https://example.org/news/1',title:'Pauta',status:'review',detail:'ok'}]),{code:'INVALID'});
 assert.throws(()=>applyCoverage(start,[{slug:'a',status:'verified',sources:[{url:'https://example.org',detail:'x'}]}]),{code:'INVALID'});
});
test('rejeita cobertura sem evidência, fontes privadas, duplicadas e fora da rodada',()=>{
 for(const items of [[{slug:'a',status:'verified',sources:[]}],[{slug:'a',status:'blocked',sources:[],reason:''}],
  [{slug:'a',status:'verified',sources:[{url:'http://localhost/',detail:'x'}]}],
  [{slug:'c',status:'verified',sources:[{url:'https://example.org/',detail:'x'}]}],
  [{slug:'a',status:'blocked',sources:[],reason:'x'},{slug:'a',status:'blocked',sources:[],reason:'x'}]])
  assert.throws(()=>applyCoverage(initial,items),{code:'INVALID'});
});
test('pautas externas e imagens pendentes permanecem rastreáveis',()=>{
 const snapshot={version:2,companies:[{slug:'a',status:'pending',channels:[{url:'https://example.org/news',status:'pending'}]}],candidates:[]};
 const item={kind:'candidate',slug:'external',url:'https://example.net/news/1',title:'Notícia de empresa fora do catálogo',status:'review',detail:'Revisão confirmada; autorização de imagem pendente',articleSlug:'noticia-externa',mediaPending:true};
 const next=applyCoverageQueue(snapshot,[item]);
 assert.equal(next.candidates[0].company,'external');
 assert.equal(summarizeCoverage(next).candidatesPending,1);
 const updated=applyCoverageQueue(next,[{...item,detail:'Confirmação atualizada',mediaPending:undefined}]);
 assert.equal(updated.candidates[0].mediaPending,true);
 const resolved=applyCoverageQueue(updated,[{...item,mediaPending:false}]);
 assert.equal(summarizeCoverage(resolved).candidatesPending,0);
 assert.throws(()=>applyCoverageQueue(snapshot,[{...item,slug:'missing'}]),{code:'INVALID'});
});
