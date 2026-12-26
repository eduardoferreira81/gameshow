import test from 'node:test';
import assert from 'node:assert/strict';
import {homePublicationGroups,approvedHome} from './approved-home.mjs';
import {previewBundle} from './full-preview.mjs';
import {htmlToDOM} from 'html-react-parser';
const story=(i,day,type='news')=>({slug:'story-'+type+'-'+day+'-'+i,title:'Matéria '+i,summary:'Resumo',content_type:type,metadata:{},published_at:`2026-12-${day}T${String(20-i).padStart(2,'0')}:00:00Z`});
const sizes=groups=>groups.map(g=>g.rows.map(r=>r.length));
test('one date adapts from one to six stories, with the newest row widest',()=>{
 const expected={1:[[1]],2:[[2]],3:[[3]],4:[[2,2]],5:[[2,3]],6:[[3,3]],7:[[3,3]]};
 for(const [n,want] of Object.entries(expected)){
  const groups=homePublicationGroups(Array.from({length:Number(n)},(_,i)=>story(i,'25')).reverse());
  assert.deepEqual(sizes(groups),want,'count '+n);
  assert.equal(groups.flatMap(g=>g.rows.flat()).map(a=>a.slug).join(','),Array.from({length:Math.min(Number(n),6)},(_,i)=>story(i,'25').slug).join(','));
 }
});
test('dates stay separate, newer day first, with two rows maximum',()=>{
 const a=(d,n)=>Array.from({length:n},(_,i)=>story(i,d));
 assert.deepEqual(sizes(homePublicationGroups([...a('24',2),...a('25',1)])),[[1],[2]]);
 assert.deepEqual(sizes(homePublicationGroups([...a('24',3),...a('25',3)])),[[3],[3]]);
 assert.deepEqual(sizes(homePublicationGroups([...a('24',5),...a('25',1)])),[[1],[3]]);
 assert.deepEqual(sizes(homePublicationGroups([...a('24',2),...a('25',5)])),[[2,3]]);
 assert.deepEqual(sizes(homePublicationGroups([...a('23',2),...a('24',1),...a('25',2)])),[[2],[1]]);
});
test('home applies dated rows independently to analyses, reviews, guides, retro and hardware',async()=>{
 const b=await previewBundle();
 const list=['analysis','review','guide','retro','hardware'].flatMap(t=>[...Array.from({length:2},(_,i)=>story(i,'24',t)),story(0,'25',t)]);
 const root=htmlToDOM(approvedHome(b.pages['/'].body,{articles:list})).find(n=>n.name==='main');
 const all=(node,p)=>[...(p(node)?[node]:[]),...(node.children??[]).flatMap(n=>all(n,p))];
 const cls=(n,c)=>(n.attribs?.class??'').split(/\s+/).includes(c);
 const feeds=all(root,n=>cls(n,'gs-home-story-feed'));
 for(const t of ['analysis','review','guide','retro','hardware']){
  const feed=feeds.find(f=>all(f,n=>n.name==='a'&&n.attribs?.href?.includes('/story-'+t+'-')).length);
  assert.ok(feed,t);const rows=all(feed,n=>cls(n,'gs-home-story-row'));
  assert.deepEqual(rows.map(n=>Number(n.attribs['data-count'])),[1,2],t);
  assert.equal(all(feed,n=>cls(n,'ds-publication-day')).length,2,t);
 }
});
