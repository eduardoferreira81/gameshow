import {htmlToDOM} from 'html-react-parser';
import render from 'dom-serializer';

const parse=s=>htmlToDOM(s,{lowerCaseAttributeNames:false,lowerCaseTags:false});
const has=(n,c)=>(n.attribs?.class??'').split(/\s+/).includes(c);
function find(n,p){if(p(n))return n;for(const c of n.children??[]){const r=find(c,p);if(r)return r;}return null;}
const by=(n,c)=>find(n,x=>has(x,c));
const html=n=>n?render(n):'';
const label={
 'arcade-ink':['Revista','Edição editorial'],
 signal:['Atlas','Base de conhecimento'],
 museum:['Arquivo','Coleção editorial'],
 prism:['Cinema','Gameshow Pictures'],
 broadcast:['Arcade','Central Gameshow']
};
const group=(cls,...items)=>'<div class="'+cls+'">'+items.join('')+'</div>';
const section=(cls,...items)=>'<section class="'+cls+'">'+items.join('')+'</section>';
function mast(theme){
 const [name,sub]=label[theme];
 return '<div class="edition-mast" aria-hidden="true"><span class="edition-mast__name">'+name+'</span><span class="edition-mast__rule"></span><span class="edition-mast__sub">'+sub+'</span></div>';
}
function story(hero){
 if(!hero)return '';
 const link=by(hero,'home-hero__link'),art=by(hero,'home-hero__art'),copy=by(hero,'home-hero__copy');
 if(!link||!art||!copy)return html(hero);
 // The original link is serialized by the HTML serializer, including its escaped URL.
 const start=(html(link).match(/^<a\b[^>]*>/)?.[0]??'<a href="/">').replace('home-hero__link','edition-story__link');
 return '<article class="edition-story">'+start+group('edition-story__art',html(art))+
  group('edition-story__copy',html(copy))+'</a></article>';
}
function home(main,theme){
 const lead=by(main,'home-lead');if(!lead)return null;
 const hero=story(by(lead,'home-hero')),rail=html(by(lead,'home-rail'));
 const news=by(main,'home-news-grid'),feature=by(main,'home-feature-grid'),bottom=by(main,'home-bottom-grid');
 const panels=n=>(n?.children??[]).filter(x=>x.name==='section').map(html);
 const [latest='',reviews='']=panels(news),[calendar='',retro='',hardware='']=panels(feature),[consoles='',more='']=panels(bottom);
 const guides=html(by(main,'home-guides'));
 let body='';
 switch(theme){
  case 'arcade-ink':
   body=group('edition-magazine',group('edition-magazine__lead',hero,rail),group('edition-magazine__columns',group('edition-stack',latest,guides,hardware),group('edition-stack',reviews,calendar,retro,consoles,more)));break;
  case 'signal':
   body=group('edition-atlas',group('edition-atlas__spotlight',hero,rail),group('edition-atlas__shelf',consoles,calendar),group('edition-atlas__matrix',latest,reviews,guides,retro,hardware,more));break;
  case 'museum':
   body=group('edition-archive',hero,group('edition-archive__index',latest,reviews,guides),group('edition-archive__catalog',consoles,retro,calendar,hardware,more),rail);break;
  case 'prism':
   body=group('edition-cinema',hero,group('edition-cinema__strip',rail),group('edition-cinema__features',reviews,latest),group('edition-cinema__shelves',guides,retro,calendar,consoles,hardware,more));break;
  case 'broadcast':
   body=group('edition-arcade',group('edition-arcade__sidebar',rail,consoles),group('edition-arcade__feed',hero,latest,reviews,guides,calendar,retro,hardware,more));break;
 }
 return '<main id="conteudo" class="edition-home">'+mast(theme)+body+html(by(main,'home-ad'))+'</main>';
}
function reading(main,theme){
 const article=by(main,'ve-article');if(!article)return html(main);
 const heading=(article.children??[]).find(n=>n.name==='header');
 if(!heading)return html(main);
 const original=html(article),open=original.match(/^<article\b[^>]*>/)?.[0];if(!open)return html(main);
 const rest=(article.children??[]).filter(n=>n!==heading).map(html).join('');
 const head=html(heading);
 let content;
 switch(theme){
  case 'arcade-ink':content=group('edition-reading__column',head,group('edition-reading__text',rest));break;
  case 'signal':content=group('edition-reading__split',group('edition-reading__index',head),group('edition-reading__text',rest));break;
  case 'museum':content=group('edition-reading__folio',head,group('edition-reading__text',rest));break;
  case 'prism':content=group('edition-reading__screen',head,group('edition-reading__text',rest));break;
  case 'broadcast':content=group('edition-reading__console',group('edition-reading__index',head),group('edition-reading__text',rest));break;
 }
 return html(main).replace(original,()=>open+content+'</article>');
}
function inner(main,theme,path){
 const mode=path.startsWith('/materias/')?'reading':path.startsWith('/plataformas/')?'catalog':'section';
 const listing=by(main,'gs-listing')??by(main,'home-news-cards');
 if(listing)listing.attribs.class=(listing.attribs.class??'')+' edition-listing';
 const content=mode==='reading'?reading(main,theme):html(main);
 // Preserve the original main landmark while replacing its surrounding composition.
 const parsed=parse(content).find(n=>n.name==='main');
 const children=(parsed?.children??[]).map(html).join('');
 return '<main id="conteudo" class="edition-page edition-page--'+mode+'">'+mast(theme)+
  group('edition-page__frame',group('edition-page__body',children))+'</main>';
}
export function editionLayout(document,theme,path){
 if(!label[theme])return document;
 return document.replace(/<main\b[\s\S]*?<\/main>/,original=>{
  const main=parse(original).find(n=>n.name==='main');if(!main)return original;
  return (path==='/'?home(main,theme):null)??inner(main,theme,path);
 });
}
