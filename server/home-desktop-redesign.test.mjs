import test from 'node:test';
import assert from 'node:assert/strict';
import {htmlToDOM} from 'html-react-parser';
import {previewBundle} from './full-preview.mjs';
import {approvedHome} from './approved-home.mjs';
const story=(slug,type)=>({slug,title:'Título '+slug,summary:'Resumo',content_type:type,metadata:{},published_at:'2026-12-25T12:00:00Z'});
const all=(n,p)=>[...(p(n)?[n]:[]),...(n.children??[]).flatMap(c=>all(c,p))];
const cls=(n,name)=>n.attribs?.class?.split(' ').includes(name);
test('guided and analytical highlights also appear within their named sections',async()=>{
 const bundle=await previewBundle(),articles=[story('analise','analysis'),story('guia','guide'),story('hardware','hardware'),story('retro','retro'),...Array.from({length:6},(_,i)=>story('news-'+i,'news'))];
 const html=approvedHome(bundle.pages['/'].body,{articles,releases:[{slug:'r',payload:{title:'Jogo',date:'2099-01-12'}}]});
 const root={children:htmlToDOM(html)};const extra=all(root,n=>cls(n,'home-premium-extra'))[0];assert.ok(extra);
 for(const slug of ['analise','guia','hardware','retro'])assert.ok(all(extra,n=>n.name==='a'&&n.attribs?.href==='/materias/'+slug+'/').length,slug);
 const time=all(root,n=>cls(n,'ds-home-release-compact'))[0].children.find(n=>n.name==='time');
 assert.deepEqual(Object.keys(time.attribs).filter(k=>k.toLowerCase()==='datetime'),['datetime']);
 assert.equal(time.attribs.datetime,'2099-01-12');
});
test('console showcase provides plain maker and year without badge',async()=>{
 const bundle=await previewBundle(),articles=[story('news','news')],consoles=[{slug:'ps5',payload:{title:'PlayStation 5',maker:'Sony',year:2020,coverPath:'/assets/next-level/media/console-preview-playstation-5.webp'}}];
 const html=approvedHome(bundle.pages['/'].body,{articles,consoles});
 const root={children:htmlToDOM(html)},card=all(root,n=>cls(n,'ds-console-showcase-card'))[0];assert.ok(card);
 assert.equal(all(card,n=>cls(n,'gs-company-badge')).length,0);
 const words=all(card,n=>n.type==='text').map(n=>n.data).join(' ');assert.match(words,/Sony/);assert.match(words,/2020/);
});
