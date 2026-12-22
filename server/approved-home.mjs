import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {PublicationDay,publicationGroups} from '../design-system/publication-day.mjs';
import consoleNavigation from '../catalog/console-navigation.cjs';
import { htmlToDOM } from 'html-react-parser';
import render from 'dom-serializer';
import { safeMediaPath } from '../design-system/article-media.mjs';
import { isCatalogImage } from '../cms/console-seed.mjs';
const consoleImage=value=>safeMediaPath(value)??(isCatalogImage(value)?value:null);

const parse=s=>htmlToDOM(s,{lowerCaseAttributeNames:false});
const cls=(n,c)=>(n.attribs?.class??'').split(/\s+/).includes(c);
function all(n,test){const out=[];function visit(x){if(test(x))out.push(x);for(const c of x.children??[])visit(c)}visit(n);return out}
const by=(n,c)=>all(n,x=>cls(x,c))[0];
const tag=(n,t)=>all(n,x=>x.name===t)[0];
const copy=n=>parse(render(n))[0];
const set=(n,s)=>{if(n)n.children=[{type:'text',data:String(s??'')}]};
const replaceChildren=(n,children)=>{if(n)n.children=children};
function companyMeta(n,maker,extra){
 if(!n)return;
 const badge=parse('<span class="gs-company-badge"></span>')[0];
 attr(badge,'data-company',String(maker??'').toLowerCase());set(badge,[maker,extra].filter(Boolean).join(' · '));
 n.children=maker?[badge]:[{type:'text',data:String(extra??'')}];
}

const attr=(n,k,v)=>{if(n){n.attribs??={};if(v==null)delete n.attribs[k];else n.attribs[k]=String(v)}};
const articleHref=a=>'/materias/'+a.slug+'/';
const labels={news:'Notícias',review:'Reviews',analysis:'Análises',guide:'Guias',release:'Lançamentos',hardware:'Hardware',retro:'Retro Lab'};
const validSlug=s=>typeof s==='string'&&/^[a-z0-9-]+$/.test(s);
function media(a){return safeMediaPath(a?.media?.assetPath)}
function image(n,a,originalHref){
  const img=tag(n,'img'),src=media(a);
  if(!img&&!by(n,'ds-card__media')&&!by(n,'home-hero__art'))return;
  if(src){
    if(img){attr(img,'src',src);attr(img,'alt',a.media.alt??'')}
    else {const target=by(n,'ds-card__media')??by(n,'home-hero__art')??n;
      replaceChildren(target,parse('<img alt="" loading="lazy">'));attr(tag(target,'img'),'src',src);attr(tag(target,'img'),'alt',a.media.alt??'')}
  } else if(originalHref!==articleHref(a)&&img){
    if(cls(n,'ds-rail-card')){attr(img,'src',null);attr(img,'hidden','')}
    else if(by(n,'home-hero__art')){replaceChildren(by(n,'home-hero__art'),[])}
    else if(by(n,'ds-card__media')){replaceChildren(by(n,'ds-card__media'),parse('<span class="ds-card__placeholder" aria-hidden="true"><svg class="ds-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m13 2-9 12h7l-1 8 10-13h-7l1-7Z"></path></svg></span>'))}
    else {attr(img,'src',null);attr(img,'hidden','')}
  }
}
function bindArticle(n,a,kind){
  const link=n.name==='a'?n:tag(n,'a'),original=link?.attribs?.href;
  attr(link,'href',articleHref(a));
  if(link?.attribs?.['aria-label'])attr(link,'aria-label','Ler matéria: '+a.title);
  const title=tag(n,'h1')??tag(n,'h3')??tag(n,'b');set(title,a.title);
  const p=tag(n,'p');if(p)set(p,a.summary);
  const label=by(n,'ds-tag');if(label){set(label,labels[a.content_type]??'Matéria');attr(label,'data-content-type',a.content_type)}
  if(kind==='hero'){
    const removeActions=x=>{if(x.children){x.children=x.children.filter(c=>!cls(c,'ds-actions')&&!cls(c,'ds-action'));x.children.forEach(removeActions)}};
    removeActions(n);
  }
  if(kind==='review'){const small=tag(n,'small');set(small,(a.metadata?.platforms??[]).join(' · '))}
  if(kind==='feature'){
    const action=by(n,'ds-action'),heading=tag(n,'h3');
    if(heading){
      const remove=x=>{if(x.children){x.children=x.children.filter(c=>c!==action);x.children.forEach(remove)}};
      if(action)remove(n);
      heading.children=parse(renderToStaticMarkup(React.createElement('a',{className:'ds-feature-card__link',href:articleHref(a)},a.title)));
      attr(n,'data-card-destination',null);
    }
  }
  image(n,a,original);
  return n;
}
function panel(root,title){return all(root,n=>n.name==='section'&&cls(n,'ds-panel')).find(n=>{
 const head=by(n,'ds-section-heading'),h=head&&tag(head,'h2');return h&&all(h,x=>x.type==='text').map(x=>x.data).join('').includes(title);
})}
function cards(container,selector,items,bind,{chronological=false,locale='pt-BR'}={}){
  if(!container)return;
  const samples=all(container,n=>cls(n,selector));
  if(!samples.length)return;
  const links=new Map(samples.map(n=>[(n.name==='a'?n:tag(n,'a'))?.attribs?.href,n]));
  const card=a=>bind(copy(links.get(articleHref(a))??samples[0]),a);
  const valid=items.filter(a=>validSlug(a.slug));
  if(chronological){
    attr(container,'class',container.attribs.class+' ds-publication-feed');
    replaceChildren(container,publicationGroups(valid).map(({day,articles})=>{
      const group=parse('<div class="ds-publication-group"><div class="ds-publication-items"></div></div>')[0];
      replaceChildren(by(group,'ds-publication-items'),articles.map(card));
      if(day)group.children.unshift(...parse(renderToStaticMarkup(React.createElement(PublicationDay,{day,locale}))));
      return group;
    }));
  }else replaceChildren(container,valid.map(card));
}
export function approvedHome(body,{articles=[],curation=null,releases=[],consoles=[],locale='pt-BR'}={}){
 const root=parse(body).find(n=>n.name==='main');
 if(!root)throw Error('Prévia sem conteúdo principal.');
 const order=curation?.payload?.slugs??[];
 const ranked=articles.filter(a=>validSlug(a.slug)).sort((a,b)=>{
   const ai=order.indexOf(a.slug),bi=order.indexOf(b.slug);
   return (ai<0?10000:ai)-(bi<0?10000:bi)||(!order.length?Number(Boolean(media(b)))-Number(Boolean(media(a))):0);
 });
 const lead=by(root,'home-lead'),hero=by(root,'home-hero__link'),rail=by(root,'home-rail');
 if(ranked.length){
   bindArticle(hero,ranked[0],'hero');
   cards(rail,'ds-rail-card',ranked.slice(1,4),(n,a)=>bindArticle(n,a,'rail'));
 } else if(lead)replaceChildren(lead,parse('<p>Nenhuma matéria publicada.</p>'));
 const news=panel(root,'Últimas Notícias'),reviews=panel(root,'Análises em Destaque'),guides=all(root,n=>n.name==='section'&&cls(n,'home-guides'))[0];
 cards(by(news??{},'home-news-cards'),'ds-card',publicationGroups(articles.filter(a=>a.content_type==='news'&&validSlug(a.slug))).flatMap(g=>g.articles).slice(0,3),(n,a)=>bindArticle(n,a,'card'),{chronological:true,locale});
 const scored=ranked.filter(a=>a.content_type==='review');
 const reviewItems=(scored.length?scored:ranked.filter(a=>a.content_type==='analysis')).slice(0,2);
 cards(by(reviews??{},'home-reviews'),'ds-review-card',reviewItems,(n,a)=>bindArticle(n,a,'review'));
 if(scored.length){set(tag(reviews,'h2'),'Reviews em Destaque');attr(by(reviews,'ds-text-link'),'href','/reviews/')}
 cards(by(guides??{},'home-news-cards'),'ds-card',ranked.filter(a=>a.content_type==='guide').slice(0,3),(n,a)=>bindArticle(n,a,'card'));
 const retro=panel(root,'Retro Lab'),feature=by(retro??{},'ds-feature-card'),r=ranked.find(a=>a.content_type==='retro');
 if(feature){if(r)bindArticle(feature,r,'feature');else replaceChildren(feature,parse('<p>Em breve.</p>'))}
 const calendar=by(root,'ds-calendar-list');
 if(calendar){
   const credits=[];
   const sample=tag(calendar,'li');
   if(sample)replaceChildren(calendar,releases.filter(r=>/^\d{4}-\d\d-\d\d$/.test(r.payload?.date??'')).slice(0,3).map(r=>{
     const n=copy(sample),p=r.payload,d=new Date(p.date+'T12:00:00Z'),a=tag(n,'a'),t=tag(n,'time');
     attr(t,'datetime',p.date);set(tag(t,'b'),p.date.slice(8));set(tag(t,'small'),new Intl.DateTimeFormat(locale,{month:'short',timeZone:'UTC'}).format(d).replace('.','').toUpperCase()+' '+p.date.slice(0,4));
     const c=by(n,'home-release-copy');set(tag(c,'b'),p.title);set(tag(c,'small'),(p.platforms??[]).join(' · '));
     if(a){
       a.children=a.children.filter(x=>!cls(x,'card-arrow')&&!cls(x,'home-release-art'));
       const src=consoleImage(p.coverPath)??(p.artCredit?.path===p.coverPath?p.coverPath:null);
       if(src&&p.artCredit&&!credits.some(c=>c.source===p.artCredit.source))credits.push(p.artCredit);
       if(src){
         const art=parse(renderToStaticMarkup(React.createElement('span',{className:'home-release-art','aria-hidden':'true'},
           React.createElement('img',{src,alt:'',loading:'lazy',decoding:'async'}))))[0];
         const index=a.children.indexOf(c);a.children.splice(index<0?a.children.length:index,0,art);
       }
     }
     attr(a,'href',validSlug(p.gameSlug)?'/jogos/'+p.gameSlug+'/':validSlug(p.articleSlug)?'/materias/'+p.articleSlug+'/':'/lancamentos/');
     return n;
   }));
   if(credits.length){
     const parent=all(root,n=>(n.children??[]).includes(calendar))[0];
     if(parent){
       const creditMarkup=credits.map(c=>renderToStaticMarkup(React.createElement('small',{className:'home-release-credit'},
         'Imagem: ',React.createElement('a',{href:c.source},c.author),' · ',
         React.createElement('a',{href:c.license},'CC BY 4.0'),' · Redimensionada')));
       parent.children.splice(parent.children.indexOf(calendar)+1,0,...parse(creditMarkup.join('')));
     }
   }
 }
 const showcase=by(root,'ds-console-showcase');
 if(showcase){
   const samples=all(showcase,n=>cls(n,'ds-console-showcase-card'));
   const original=new Map(samples.map(n=>[n.attribs.href?.match(/\/plataformas\/([^/]+)/)?.[1]??n.attribs.href?.match(/\/consoles\/([^/]+)/)?.[1],n]));
   const rows=consoles.filter(r=>validSlug(r.slug)).sort((a,b)=>String(b.payload.firstRelease??b.payload.year??'').localeCompare(String(a.payload.firstRelease??a.payload.year??''))).slice(0,4);
   if(rows.length&&samples.length)replaceChildren(showcase,rows.map(r=>{
     const n=copy(original.get(r.slug)??samples[0]),p=r.payload;
     attr(n,'href','/consoles/'+r.slug+'/ficha/');
     set(by(n,'gs-console-name')??tag(n,'b'),p.title);
     companyMeta(by(n,'gs-console-maker')??tag(n,'small'),p.manufacturer??p.maker,[p.year,p.generation?p.generation+'ª geração':null].filter(Boolean).join(' · '));
     const img=tag(n,'img');if(!original.has(r.slug)&&img){attr(img,'hidden','');attr(img,'src',null)}
     if(consoleImage(p.coverPath)&&img){attr(img,'src',p.coverPath);attr(img,'hidden',null)}
     return n;
   }));else replaceChildren(showcase,[]);
 }
 return body.replace(/<main\b[\s\S]*?<\/main>/,()=>render(root));
}

export function approvedDirectory(body,articles) {
 const root=parse(body).find(n=>n.name==='main'),list=by(root,'home-news-cards');
 if(!list)return null;
 cards(list,'ds-card',articles.filter(a=>validSlug(a.slug)),(n,a)=>bindArticle(n,a,'card'));
 const count=by(root,'ds-directory-head')&&tag(by(root,'ds-directory-head'),'p');
 set(count,articles.length+' matérias publicadas');
 return body.replace(/<main\b[\s\S]*?<\/main>/,()=>render(root));
}

export function approvedCalendar(body,releases,locale='pt-BR') {
 const root=parse(body).find(n=>n.name==='main'),list=by(root,'ds-release-grid');
 if(!list)return null;
 const sample=by(list,'release-item');if(!sample)return null;
 const marks=new Map(all(sample,n=>cls(n,'platform-mark')).map(n=>[n.attribs.title,n]));
 replaceChildren(list,releases.filter(r=>/^\d{4}-\d\d-\d\d$/.test(r.payload?.date??'')).map(r=>{
   const n=copy(sample),p=r.payload,a=tag(n,'a'),t=tag(n,'time'),d=new Date(p.date+'T12:00:00Z');
   attr(a,'href',validSlug(p.gameSlug)?'/jogos/'+p.gameSlug+'/':validSlug(p.articleSlug)?'/materias/'+p.articleSlug+'/':'/lancamentos/');
   attr(t,'datetime',p.date);set(tag(t,'b'),p.date.slice(8));
   set(tag(t,'small'),new Intl.DateTimeFormat(locale,{month:'short',timeZone:'UTC'}).format(d).replace('.','').toUpperCase()+' '+p.date.slice(0,4));
   set(tag(by(n,'ds-calendar-release__copy'),'b'),p.title);
   const art=by(n,'ds-calendar-release__art'),src=consoleImage(p.coverPath);
   if(src&&art){replaceChildren(art,parse('<img alt="" loading="lazy">'));attr(tag(art,'img'),'src',src)}
   const platforms=by(n,'ds-calendar-release__platforms');
   if(platforms)replaceChildren(platforms,(p.platforms??[]).map(name=>{
     const mark=marks.get(name);
     if(mark)return copy(mark);
     const fallback=parse('<span class="platform-mark"><span></span></span>')[0];
     attr(fallback,'title',name);set(tag(fallback,'span').children[0]??tag(fallback,'span'),name);return fallback;
   }));
   return n;
 }));
 return body.replace(/<main\b[\s\S]*?<\/main>/,()=>render(root));
}

export function approvedConsoleDirectory(body,records,settings) {
 const nav=consoleNavigation.navigation(settings);
 const root=parse(body).find(n=>n.name==='main'),browse=by(root,'console-browse');
 if(!browse)return null;
 const groups=all(browse,n=>n.attribs?.['data-console-group']);
 const originalCards=all(browse,n=>cls(n,'ds-console-showcase-card'));
 if(!groups.length||!originalCards.length)return null;
 for(const button of all(browse,n=>Boolean(n.attribs?.['data-type-choice'])))set(button,nav.families[button.attribs['data-type-choice']]);
 attr(browse,'data-initial-view',nav.defaultView);attr(browse,'data-initial-type','mesa');
 const originals=new Map(originalCards.map(n=>[n.attribs.href?.match(/\/(?:plataformas|consoles)\/([^/]+)/)?.[1],n]));
 const sorted=records.filter(r=>validSlug(r.slug)).sort((a,b)=>String(b.payload.firstRelease??b.payload.year??'').localeCompare(String(a.payload.firstRelease??a.payload.year??'')));
 for(const group of groups){
   const view=group.attribs['data-console-group'];
   for(const section of all(group,n=>Boolean(n.attribs?.['data-console-type']))){
     const type=section.attribs['data-console-type'];
     const rows=sorted.filter(r=>{
       const kind=r.payload.kind??r.payload.type;
       return consoleNavigation.family(kind,nav)===type;
     });
     const template=by(section,'console-group');
     if(!template)continue;
     const buckets=new Map();
     for(const r of rows){
       const p=r.payload,key=view==='brand'?(p.manufacturer??p.maker??'Outros'):(p.generation? p.generation+'ª geração':'Outros');
       if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(r);
     }
     const entries=[...buckets];
     if(view==='generation')entries.sort((a,b)=>((parseInt(b[0])||0)-(parseInt(a[0])||0))*(nav.generationOrder==='ascending'?-1:1));
     replaceChildren(section,entries.map(([label,items])=>{
       const g=copy(template);set(tag(g,'h2'),label);set(tag(by(g,'console-group-head'),'span'),items.length);
       const grid=by(g,'ds-console-showcase');
       replaceChildren(grid,items.map(r=>{
         const n=copy(originals.get(r.slug)??originalCards[0]),p=r.payload;
         attr(n,'href','/consoles/'+r.slug+'/ficha/?view='+(view==='brand'?'brand':'generation')+'&type='+type);
         set(tag(n,'b'),p.title);companyMeta(tag(n,'small'),p.manufacturer??p.maker,p.year);
         const img=tag(n,'img'),src=consoleImage(p.coverPath);
         if(src&&img){attr(img,'src',src);attr(img,'hidden',null)}
         else if(!originals.has(r.slug)&&img){attr(img,'src',null);attr(img,'hidden','')}
         return n;
       }));
       return g;
     }));
   }
 }
 const head=by(root,'console-library-head');if(head)set(tag(head,'p'),records.length+' aparelhos e expansões');
 return body.replace(/<main\b[\s\S]*?<\/main>/,()=>render(root));
}

