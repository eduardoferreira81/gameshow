import { readFile, writeFile } from 'node:fs/promises';
import { htmlToDOM } from 'html-react-parser';
import { previewBundle } from '../server/full-preview.mjs';

// Rebuild the additional catalog records from the approved preview snapshot.
const sources = {
  'master-system': ['Sega', 'https://www.sega.jp/history/hard/mastersystem/'],
  'sega-cd': ['Sega', 'https://www.sega.jp/history/hard/mega-cd/index.html'],
  'sega-32x': ['Sega', 'https://www.sega.jp/history/hard/super32x/index.html'],
  '3do': ['Panasonic FZ-1 · Virginia Computer Museum', 'https://www.vacomputermuseum.org/collections/hardware/panasonic-3do/'],
  'atari-jaguar': ['Computer History Museum', 'https://www.computerhistory.org/revolution/computer-games/16/210/893'],
  'game-gear': ['Sega', 'https://www.sega.jp/history/hard/gamegear/index.html/'],
  'game-boy-color': ['Nintendo', 'https://www.nintendo.com/en-gb/Hardware/Nintendo-History/Game-Boy-Color/Game-Boy-Color-627137.html'],
  'game-boy-advance': ['Nintendo', 'https://www.nintendo.com/pt-pt/Consolas-e-acessorios/Historia-da-Nintendo/Game-Boy-Advance/Game-Boy-Advance-627139.html'],
  'atari-lynx': ['Science Museum Group', 'https://collection.sciencemuseumgroup.org.uk/objects/co504414/atari-lynx-game-console']
};
const names = {
  'master-system':['Sega','sega'], 'sega-cd':['Sega','sega'], 'sega-32x':['Sega','sega'],
  '3do':['3DO Company','3do'], 'atari-jaguar':['Atari','atari'], 'game-gear':['Sega','sega'],
  'game-boy-color':['Nintendo','nintendo'], 'game-boy-advance':['Nintendo','nintendo'], 'atari-lynx':['Atari','atari']
};
const text=n=>n?.type==='text'?n.data:(n?.children??[]).map(text).join('');
const find=(n,tag)=>[...(n?.name===tag?[n]:[]),...(n?.children??[]).flatMap(c=>find(c,tag))];
const bundle=await previewBundle(), records=[];
for(const [slug,source] of Object.entries(sources)){
  const body=bundle.pages['/plataformas/'+slug+'/ficha/']?.body;
  if(!body)throw Error('Ficha ausente: '+slug);
  const doc={children:htmlToDOM(body)};
  const sections=[...body.matchAll(/<section class="gs-panel">([\s\S]*?)<\/section>/g)]
    .map(m=>({children:htmlToDOM(m[1])}));
  const section=title=>sections.find(s=>text(find(s,'h2')[0])===title);
  const history=find(section('História'),'p').map(text);
  const specs=find(section('Ficha técnica'),'div').map(d=>[text(find(d,'dt')[0]),text(find(d,'dd')[0])]).filter(v=>v.every(Boolean));
  const games=find(section('Jogos marcantes'),'li').map(n=>({name:text(find(n,'h3')[0]),reason:text(find(n,'p')[0]).trim()}));
  const variants=find(section('Modelos e revisões'),'li').map(text).map(v=>{
    const [name,...rest]=v.split(' — ');return {name,description:rest.join(' — ')||v};
  });
  const figure=find(doc,'figure').find(n=>n.attribs?.class==='gs-console-figure');
  const img=find(figure,'img')[0],caption=find(figure,'figcaption')[0],link=find(caption,'a')[0];
  const index=Number(img.attribs.src.match(/__GS_ASSET_(\d+)__/)[1]);
  const image=bundle.assets[index].match(/^data:image\/webp;base64,(.*)$/);
  if(!image||!link?.attribs?.href)throw Error('Imagem ou crédito ausente: '+slug);
  const path='/assets/next-level/media/'+slug+'.webp';
  const bytes=Buffer.from(image[1],'base64');
  if(bytes.toString('ascii',12,16)!=='VP8X')throw Error('Formato WebP inesperado: '+slug);
  const width=bytes.readUIntLE(24,3)+1,height=bytes.readUIntLE(27,3)+1;
  await writeFile(new URL('../wp-content/themes/gameshow/design-system/media/'+slug+'.webp',import.meta.url),bytes);
  const tags=body.match(/<ul class="gs-tags console-generation-tag"[^>]*>([\s\S]*?)<\/ul>/)[1];
  const generation=tags.match(/([2-9])ª geração/)[1];
  const year=slug==='master-system'?1986:Number(specs.find(([k])=>k==='Estreia')?.[1].match(/\d{4}/)?.[0]);
  if(slug==='master-system'){
    const debut=specs.find(([k])=>k==='Estreia');
    if(debut)debut[1]='1986 no mercado internacional; 1987 no Japão';
  }
  const [maker,makerId]=names[slug];
  const license=slug==='3do'?'CC BY-SA 3.0':'Domínio público (fotografia)';
  records.push({slug,payload:{title:text(find(doc,'h1')[0]),description:history[0],maker,makerId,year,generation,
    kind:tags.includes('Portáteis')?'handheld':'home',history,specs,games,variants,
    sales:'Sem total mundial oficial confirmado neste cadastro.',
    sources:[source],image:{path,source:text(link)&&link.attribs.href,credit:text(link),license,
      ...(slug==='3do'?{licenseUrl:'https://creativecommons.org/licenses/by-sa/3.0/'}:{}),width,height}}});
}
await writeFile(new URL('../cms/preview-console-additions.json',import.meta.url),JSON.stringify(records,null,2)+'\n');
console.log('Mapped '+records.length+' additional preview consoles.');
