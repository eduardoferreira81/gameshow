import test from 'node:test';
import assert from 'node:assert/strict';
import { email, contactValid, inScope, requestMessage, classifyReply, pressConfig, createPressDesk } from './press-desk.mjs';
const contact={name:'Capcom',email:'imprensa@example.org',scopeUrl:'https://example.org/press',
 contactSource:'https://example.org/contact',verified:true,autoSend:false,language:'pt'};
test('contact scope and message require explicit verification',()=>{
 assert.equal(email('a@example.org\\nBcc: x@example.org'),null);
 assert.ok(contactValid(contact));assert.equal(contactValid({...contact,verified:false}),false);
 assert.ok(inScope('https://example.org/press/game','https://example.org/press'));
 assert.equal(inScope('https://example.org.evil.org/press/game',contact.scopeUrl),false);
 assert.equal(inScope('https://example.org/press-other',contact.scopeUrl),false);
 assert.match(requestMessage(contact,{title:'Jogo'},'abc').subject,/\[abc\]/);
 assert.equal(pressConfig({}),null);
});
test('reply classifications never constitute a permission',()=>{
 assert.equal(classifyReply('Não autorizamos a reprodução'),'possible-refusal');
 assert.equal(classifyReply('You may use these images'),'possible-permission');
 assert.equal(classifyReply('Please contact another team'),'unclear');
});
test('only authorized human roles access press desk',async()=>{
 const desk=createPressDesk({execute(){throw Error('unexpected database access')}});
 await assert.rejects(desk.dashboard({role:'agent',id:'writer'}),/press_forbidden/);
 await assert.rejects(desk.contact({role:'editor',id:'1'},'test',contact),/press_forbidden/);
});
test('worker queues, sends once and records replies for human review',async()=>{
 const db=new Map([['press-contact-capcom',{slug:'press-contact-capcom',payload:JSON.stringify({...contact,autoSend:true}),revision:1}]]);
 const pool={async execute(sql,args){
  if(sql.startsWith('SELECT slug,payload'))return [[...db.values()].filter(r=>r.slug.startsWith(args[1].slice(0,-1)))];
  if(sql.startsWith('SELECT a.slug'))return [[{slug:'jogo',title:'Jogo',metadata:JSON.stringify({mediaCandidates:[{pageUrl:'https://example.org/press/game'}]})}]];
  if(sql.startsWith('INSERT INTO gs_newsroom_record')){db.set(args[1],{slug:args[1],payload:args[2],revision:1});return [{}];}
  if(sql.startsWith('UPDATE gs_newsroom_record')){const r=db.get(args[2]);if(!r||r.revision!==args[3])return [{affectedRows:0}];r.payload=args[0];r.revision++;return [{affectedRows:1}];}
  throw Error('unexpected '+sql);
 }};
 let sent=0,token;
 const api=async(path,opts)=>{
  if(path==='/emails'){sent++;token=JSON.parse(opts.body).subject.match(/\[([a-f0-9]+)\]/)[1];return {id:'sent-1'};}
  if(path.startsWith('/emails/receiving?'))return {data:[{id:'reply-1',subject:'Re: ['+token+']'}],has_more:false};
  if(path.startsWith('/emails/receiving/reply-1'))return {id:'reply-1',from:contact.email,text:'You may use these images',created_at:'2026-12-18'};
  throw Error('unexpected endpoint');
 };
 const desk=createPressDesk(pool),config={key:'test',from:'desk@example.org',inbox:'desk@example.org'};
 await desk.run(config,api);await desk.run(config,api);
 assert.equal(sent,1);
 const request=JSON.parse([...db.values()].find(r=>r.slug.startsWith('press-request-')).payload);
 assert.equal(request.status,'reply-review');assert.equal(request.reply.classification,'possible-permission');
 assert.equal(request.verified,undefined);
});
