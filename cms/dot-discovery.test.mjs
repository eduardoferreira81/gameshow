import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceCoveragePage,collectCoveragePage,parseDiscoveryPage} from './dot-discovery.mjs';
import {applyCoverageQueue} from './dot-coverage.mjs';

const base='https://example.org/news';
function service(){
 let run={state:'running',revision:1,snapshot:{version:2,companies:[{slug:'example',status:'pending',channels:[{url:base,status:'pending'}]}],candidates:[]}};
 return {get:async()=>structuredClone(run),queue:async(_id,revision,items)=>{
  assert.equal(revision,run.revision);run={...run,revision:revision+1,snapshot:applyCoverageQueue(run.snapshot,items)};return structuredClone(run);
 }};
}
test('coleta e retoma paginação sem repetir pauta ou inferir cobertura completa',async()=>{
 const coverage=service();let calls=[];
 const fetchPage=async url=>{calls.push(url);return url===base?
  '<main><article><h2><a href="/news/one?utm_source=x">Uma notícia</a></h2><time datetime="2026-12-28T10:00:00+09:00"></time></article><a rel="next" href="/news?page=2">Próxima</a></main>':
  '<article><h2><a href="/news/one">Uma notícia</a></h2></article><article><h2><a href="/news/two">Outra notícia</a></h2></article>';};
 let r=await collectCoveragePage({coverage,runId:'x',revision:1,slug:'example',url:base,fetchPage});
 assert.equal(r.snapshot.candidates.length,1);assert.equal(r.snapshot.companies[0].channels[0].status,'pending');
 assert.equal(r.snapshot.companies[0].channels[0].discovery.nextUrl,'https://example.org/news?page=2');
 r=await collectCoveragePage({coverage,runId:'x',revision:2,slug:'example',url:base,fetchPage});
 assert.equal(r.snapshot.candidates.length,2);assert.equal(r.snapshot.companies[0].channels[0].discovery.exhausted,true);
 assert.deepEqual(calls,[base,'https://example.org/news?page=2']);
 await assert.rejects(()=>collectCoveragePage({coverage,runId:'x',revision:3,slug:'example',url:base,fetchPage}),{code:'INVALID'});
});
test('página dinâmica vazia ou falha é bloqueada, não tratada como ausência de notícias',async()=>{
 for(const fetchPage of [async()=>'<html><div id="app"></div></html>',async()=>'<a rel="next" href="/news?page=2">Próxima</a>',async()=>{throw Error('timeout');}]){
  const r=await collectCoveragePage({coverage:service(),runId:'x',revision:1,slug:'example',url:base,fetchPage});
  assert.equal(r.snapshot.companies[0].channels[0].status,'blocked');assert.equal(r.snapshot.candidates.length,0);
 }
});
test('feed mantém data original e URLs sem tratar homepage como pauta',()=>{
 const xml='<rss><channel><item><title>Atualização</title><link>https://example.org/a</link><pubDate>Mon, 28 Dec 2026 12:00:00 GMT</pubDate></item></channel></rss>';
 const p=parseDiscoveryPage(xml,base);assert.equal(p.items.length,1);assert.equal(p.items[0].date,'Mon, 28 Dec 2026 12:00:00 GMT');
});
test('descobre lista oficial sem article, sem interpretar data visível como fuso comprovado',()=>{
 const html='<main><ul><li>2026.12.28 <h2><a href="/topics/detail/123/">Novo anúncio oficial</a></h2></li></ul></main>';
 const p=parseDiscoveryPage(html,'https://example.org/topics/');
 assert.equal(p.items.length,1);assert.equal(p.items[0].url,'https://example.org/topics/detail/123/');
 assert.notEqual(p.items[0].date,'2026-12-28T00:00:00Z');
});
test('avanço ignora canal bloqueado e prossegue até não haver página pendente',async()=>{
 let run={state:'running',revision:1,snapshot:{version:2,companies:[{slug:'example',status:'pending',channels:[
  {url:'https://example.org/blocked',status:'blocked'},{url:base,status:'pending'}]}],candidates:[]}};
 const coverage={get:async()=>structuredClone(run),queue:async(_id,revision,items)=>{
  assert.equal(revision,run.revision);run={...run,revision:revision+1,snapshot:applyCoverageQueue(run.snapshot,items)};return structuredClone(run);
 }};
 const fetchPage=async()=>'<article><h2><a href="/news/one">Notícia nova</a></h2></article>';
 const first=await advanceCoveragePage({coverage,runId:'x',revision:1,fetchPage});
 assert.equal(first.snapshot.candidates.length,1);assert.equal(first.snapshot.companies[0].channels[0].status,'blocked');
 const idle=await advanceCoveragePage({coverage,runId:'x',revision:2,fetchPage});assert.equal(idle.collectionIdle,true);
 assert.equal(idle.snapshot.companies[0].status,'blocked');
});
test('feed longo persiste todos os itens e retoma após interrupção entre lotes',async()=>{
 let run={state:'running',revision:1,snapshot:{version:2,companies:[{slug:'example',status:'pending',channels:[{url:base,status:'pending'}]}],candidates:[]}},interrupt=true;
 const coverage={get:async()=>structuredClone(run),queue:async(_id,revision,items)=>{
  assert.equal(revision,run.revision);if(revision===2&&interrupt){interrupt=false;throw Error('interrupção');}
  run={...run,revision:revision+1,snapshot:applyCoverageQueue(run.snapshot,items)};return structuredClone(run);
 }};
 const xml='<rss><channel>'+Array.from({length:115},(_,i)=>'<item><title>Notícia '+i+'</title><link>https://example.org/news/'+i+'</link><pubDate>Mon, 28 Dec 2026 12:00:00 GMT</pubDate></item>').join('')+'</channel></rss>';
 const fetchPage=async()=>xml;
 await assert.rejects(()=>collectCoveragePage({coverage,runId:'x',revision:1,slug:'example',url:base,fetchPage}),/interrupção/);
 assert.equal(run.snapshot.candidates.length,100);assert.equal(run.snapshot.companies[0].channels[0].discovery,undefined);
 const resumed=await collectCoveragePage({coverage,runId:'x',revision:2,slug:'example',url:base,fetchPage});
 assert.equal(resumed.snapshot.candidates.length,115);assert.equal(resumed.snapshot.companies[0].channels[0].discovery.exhausted,true);
});
test('paginação cíclica bloqueia canal mas preserva itens descobertos na página',async()=>{
 const coverage=service(),fetchPage=async()=>'<article><h2><a href="/news/one">Notícia nova</a></h2></article><a rel="next" href="/news">Próxima</a>';
 const result=await collectCoveragePage({coverage,runId:'x',revision:1,slug:'example',url:base,fetchPage});
 assert.equal(result.snapshot.candidates.length,1);assert.equal(result.snapshot.companies[0].channels[0].status,'blocked');
});
test('título sem link não gera URL inventada',()=>{
 const p=parseDiscoveryPage('<article><h2>Notícia sem link</h2></article>',base);
 assert.equal(p.items.length,0);
});
test('ignora navegação e categorias sem perder anúncios',()=>{
 const p=parseDiscoveryPage('<a href="/news?page=2">Próxima página</a><a href="/news/t/game">Categoria de jogo</a><a href="/news/announcement">Anúncio oficial novo</a>',base);
 assert.deepEqual(p.items.map(x=>x.url),['https://example.org/news/announcement']);
});
test('limite de 72 horas exige datas com fuso e preserva pendência de verificação',async()=>{
 const make=()=>{let run={state:'running',revision:1,started_at:'2026-12-28 18:00:00',snapshot:{version:2,companies:[{slug:'example',status:'pending',channels:[{url:base,status:'pending'}]}],candidates:[]}};return {get:async()=>structuredClone(run),queue:async(_id,revision,items)=>{run={...run,revision:revision+1,snapshot:applyCoverageQueue(run.snapshot,items)};return structuredClone(run);}};};
 const page=date=>'<article><h2><a href="/news/a">Notícia anterior</a></h2><time datetime="'+date+'"></time></article><a rel="next" href="/news?page=2">Próxima</a>';
 const old=await collectCoveragePage({coverage:make(),runId:'x',revision:1,slug:'example',url:base,fetchPage:async()=>page('2026-12-20T12:00:00Z')});
 assert.equal(old.snapshot.companies[0].channels[0].discovery.exhausted,true);assert.equal(old.snapshot.companies[0].channels[0].status,'pending');
 const unknown=await collectCoveragePage({coverage:make(),runId:'x',revision:1,slug:'example',url:base,fetchPage:async()=>page('2026-12-20')});
 assert.equal(unknown.snapshot.companies[0].channels[0].discovery.nextUrl,'https://example.org/news?page=2');
});
test('páginas sem data verificável não percorrem arquivo indefinidamente',async()=>{
 const coverage=service(),fetchPage=async url=>'<article><h2><a href="/news/'+(url===base?'a':'b')+'">Notícia sem data</a></h2></article><a rel="next" href="/news?page='+(url===base?'2':'3')+'">Próxima</a>';
 const first=await collectCoveragePage({coverage,runId:'x',revision:1,slug:'example',url:base,fetchPage});assert.equal(first.snapshot.companies[0].channels[0].status,'pending');
 const second=await collectCoveragePage({coverage,runId:'x',revision:2,slug:'example',url:base,fetchPage});
 assert.equal(second.snapshot.companies[0].channels[0].status,'blocked');assert.equal(second.snapshot.candidates.length,2);
});
