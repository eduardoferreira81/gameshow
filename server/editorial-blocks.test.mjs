import test from 'node:test';
import assert from 'node:assert/strict';
import {validateDocument,documentText} from '../editor/document.mjs';
import {validateBlock,videoEmbed,blockReferences} from '../editor/blocks.mjs';
import {validOffer,activeOffer,validVideoRights} from '../cms/editorial-commerce.mjs';
import {dotDocument,dotCatalog} from '../cms/dot-blocks.mjs';
import {commerceDestination,createCommerceTracking} from '../cms/commerce-tracking.mjs';
import {renderEditorialDocument} from '../editor/render.mjs';
import {renderToStaticMarkup} from 'react-dom/server';
const offer={title:'Edição padrão',store:'Loja',url:'https://loja.example/jogo',price:199.9,currency:'BRL',checkedAt:'2025-01-01',evidence:'https://loja.example/jogo',enabled:true,affiliate:true};
const video={url:'https://youtu.be/abcdefghijk',channel:'Canal',holder:'Titular',evidence:'Termos arquivados',conditions:'Incorporação permitida',humanVerified:true,embedAllowed:true};
const block=(kind,data)=>({type:'editorialBlock',attrs:{kind,data}});
test('blocks validate and reject unsafe embeds and unbounded content',()=>{
 assert.equal(videoEmbed(video.url),'https://www.youtube-nocookie.com/embed/abcdefghijk');
 for(const url of ['https://evil.example/watch?v=abcdefghijk','javascript:alert(1)','https://youtube.com.evil/watch?v=abcdefghijk'])assert.equal(videoEmbed(url),null);
 assert.throws(()=>validateBlock('gallery',{media:['a','a']}));
 assert.throws(()=>validateBlock('purchase',{offer:'../evil'}));
 assert.throws(()=>validateBlock('callout',{title:'x',text:'x'.repeat(2001)}));
 assert.ok(validOffer(offer));assert.ok(activeOffer(offer));assert.equal(activeOffer({...offer,expiresAt:'2025-02-01'}),false);
 assert.equal(Boolean(validOffer({...offer,url:'javascript:alert(1)'})),false);
 assert.ok(validVideoRights(video));assert.equal(validVideoRights({...video,embedAllowed:false}),false);
});
test('document renders safe commercial blocks and keeps text stable',()=>{
 const doc={type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'Texto'}]},
  block('prices',{offers:['padrao']}),block('video',{url:video.url,rights:'canal'}),block('callout',{title:'Aviso',text:'Informação'})]};
 assert.equal(documentText(validateDocument(doc).document),'Texto');
 assert.deepEqual(blockReferences(doc),{media:[],offers:['padrao'],videos:['canal'],articles:[]});
 const html=renderToStaticMarkup(renderEditorialDocument(doc,new Map(),{commerce:{article:'teste',offers:new Map([['padrao',offer]]),videos:new Map([['canal',video]])}}));
 assert.match(html,/\/comprar\/padrao\/\?materia=teste/);assert.match(html,/sponsored/);assert.match(html,/<iframe[^>]+youtube-nocookie/);
 assert.match(html,/loading="lazy"/);assert.match(html,/Informação/);
});
test('DOT only inserts catalog references',()=>{
 const catalog=dotCatalog([],[{slug:'offer-padrao',payload:offer},{slug:'video-rights-canal',payload:video}],[]);
 const doc=dotDocument('Primeiro\nSegundo',[{after:0,kind:'purchase',data:{offer:'padrao'}},{after:0,kind:'purchase',data:{offer:'inventado'}}],catalog);
 assert.equal(doc.content.length,3);assert.equal(documentText(doc),'Primeiro\nSegundo');
});
test('redirect requires published article referencing active offer and conversions require authorization',async()=>{
 const newsroom={publicRecord:async()=>({payload:offer}),publicGet:async()=>({metadata:{document:{content:[block('purchase',{offer:'padrao'})]}}})};
 assert.ok(await commerceDestination(newsroom,'padrao','teste'));
 assert.equal(await commerceDestination(newsroom,'outro','teste'),null);
 const calls=[],tracking=createCommerceTracking({execute:async(sql,args)=>{calls.push(args);return [{affectedRows:1}];}},{enabled:true});
 assert.match(await tracking.click('teste','padrao'),/^[a-f0-9]{32}$/);
 await assert.rejects(tracking.conversion({role:'editor'},{clickId:'a'.repeat(32),amount:1,currency:'BRL',evidence:'comprovante'}));
 assert.ok(await tracking.conversion({role:'publisher',id:'1'},{clickId:'a'.repeat(32),amount:1,currency:'BRL',evidence:'comprovante'}));
});
