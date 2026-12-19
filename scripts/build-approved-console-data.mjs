import {previewBundle} from '../server/full-preview.mjs';
import {parseDocument} from 'htmlparser2';
import {writeFile} from 'node:fs/promises';
const bundle=await previewBundle();
const rows=[
 ['wii','Nintendo','7','home'],['nintendo-switch','Nintendo','8','hybrid'],
 ['3do','3DO Company','5','home'],['atari-jaguar','Atari','5','home'],
 ['sega-32x','Sega','5','special'],['sega-cd','Sega','4','special'],['master-system','Sega','3','home'],
 ['nintendo-switch-2','Nintendo','9','hybrid'],['nintendo-3ds','Nintendo','8','handheld'],
 ['nintendo-ds','Nintendo','7','handheld'],['psp','Sony','7','handheld'],
 ['game-boy-advance','Nintendo','6','handheld'],['game-boy-color','Nintendo','5','handheld'],
 ['atari-lynx','Atari','4','handheld'],['game-boy','Nintendo','4','handheld'],['game-gear','Sega','4','handheld']
];
const children=n=>n?.children??[];
const walk=(n,p)=>!n?[]:[...(p(n)?[n]:[]),...children(n).flatMap(x=>walk(x,p))];
const txt=n=>n?.type==='text'?n.data:children(n).map(txt).join('');
const clean=s=>s.replace(/\s+/g,' ').trim();
const output=[];
for(const [slug,maker,generation,kind] of rows){
 const html=bundle.pages['/consoles/'+slug+'/ficha/']?.body;
 if(!html)throw Error(slug);
 const main=parseDocument(html.match(/<main[\s\S]*?<\/main>/)[0]);
 const sections=walk(main,n=>n.name==='section');
 const section=title=>sections.find(s=>clean(txt(walk(s,n=>n.name==='h2')[0]))===title);
 const image=walk(main,n=>n.name==='figure'&&txt(n).includes('·')&&walk(n,x=>x.name==='img').length)[0];
 const img=walk(image,n=>n.name==='img')[0],caption=walk(image,n=>n.name==='figcaption')[0],source=walk(caption,n=>n.name==='a')[0];
 const asset=Number(img.attribs.src.match(/__GS_ASSET_(\d+)__/)[1]);
 const title=clean(txt(walk(main,n=>n.name==='h1')[0]));
 const history=walk(section('História'),n=>n.name==='p').map(n=>clean(txt(n))).filter(Boolean);
 const spec=section('Ficha técnica'),dts=walk(spec,n=>n.name==='dt'),dds=walk(spec,n=>n.name==='dd');
 const specs=dts.map((n,i)=>[clean(txt(n)),clean(txt(dds[i]))]).filter(x=>x.every(Boolean));
 const gameSection=section('Jogos marcantes')??section('Jogos de destaque');
 const games=walk(gameSection,n=>n.name==='li'||n.name==='p'&&walk(n,x=>x.name==='b'||x.name==='strong').length).map(n=>{
   const name=clean(txt(walk(n,x=>['h3','b','strong'].includes(x.name))[0]));
   return name?{name,reason:clean(txt(n)).slice(name.length).replace(/^[\s—:–-]+/,'')}:null;
 }).filter(Boolean);
 const sources=walk(section('Fontes')??section('Fontes consultadas'),n=>n.name==='a').filter(n=>/^https:\/\//.test(n.attribs.href)).map(n=>[clean(txt(n)),n.attribs.href]);
 if(!sources.length)sources.push([clean(txt(source)),source.attribs.href]);
 const year=Number(clean(txt(walk(main,n=>n.name==='p'&&n.attribs?.class?.includes('gs-lede'))[0])).match(/\b(19|20)\d{2}\b/)?.[0])||({ '3do':1993,'atari-jaguar':1993,'sega-32x':1994,'sega-cd':1991,'master-system':1985,'nintendo-switch-2':2025,'nintendo-3ds':2011,'nintendo-ds':2004,psp:2004,'game-boy-advance':2001,'game-boy-color':1998,'atari-lynx':1989,'game-boy':1989,'game-gear':1990})[slug];
 const credit=clean(txt(source)),license=clean(txt(caption)).slice(credit.length).replace(/^[\s·]+/,'').split(' · ')[0];
 if(!history.length||!sources.length||!source.attribs.href||!year)throw Error('incomplete '+slug);
 output.push({slug,payload:{title,description:history[0],maker,makerId:maker.toLowerCase().replace(/[^a-z0-9]+/g,'-'),year,generation,kind,history,specs,games,sales:'Total mundial não confirmado neste cadastro.',sources,image:{path:'/assets/approved-media/'+asset,source:source.attribs.href,credit,license,width:300,height:180}}});
}
await writeFile(new URL('../cms/console-preview-catalog.json',import.meta.url),JSON.stringify(output,null,2)+'\n');
