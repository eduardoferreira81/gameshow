import {createHash} from 'node:crypto';
import {editorialLocalizations} from './editorial-localizations.mjs';
export const sourceHash=a=>createHash('sha256').update(JSON.stringify([a.title,a.body])).digest('hex');
export const articleTranslationHash=a=>createHash('sha256').update(JSON.stringify([a.title,a.summary,a.body])).digest('hex');
const seeds=new Map(editorialLocalizations.map(t=>[t.locale+'-'+t.slug,t]));
export function localizeArticle(a,locale,translations=new Map()){
 if(!['en','es'].includes(locale))return a;
 const translated=(value)=>typeof value?.title==='string'&&value.title.trim()&&
  typeof value?.summary==='string'&&value.summary.trim()&&typeof value?.body==='string'&&value.body.trim();
 const embedded=a.metadata?.translations?.[locale];
 if(embedded?.state==='ready'&&embedded.sourceHash===articleTranslationHash(a)&&translated(embedded))
  return {...a,title:embedded.title,summary:embedded.summary,body:embedded.body,
    metadata:{...a.metadata,headline:undefined,document:null,seoTitle:embedded.title,seoDescription:embedded.summary}};
 const t=translations.get(locale+'-'+a.slug)?.payload;
 if(t&&(!t.sourceHash||t.sourceHash===sourceHash(a))&&translated(t))
  return {...a,title:t.title,summary:t.summary,body:t.body,metadata:{...a.metadata,headline:undefined,document:null,seoTitle:t.title,seoDescription:t.summary}};
 const seed=seeds.get(locale+'-'+a.slug);
 if(seed&&seed.source?.title===a.title&&seed.source?.body===a.body&&translated(seed))
  return {...a,title:seed.title,summary:seed.summary,body:seed.body,metadata:{...a.metadata,headline:undefined,document:null,seoTitle:seed.title,seoDescription:seed.summary}};
 // Keep the Portuguese source visible when this article has no current translation.
 return {...a,languageFallback:true,sourceLocale:'pt-BR'};
}
export async function localizedArticleMap(newsroom,locale){
 if(!['en','es'].includes(locale))return new Map();
 return new Map((await newsroom.publicRecords('translation')).filter(r=>r.payload.locale===locale).map(r=>[r.slug,r]));
}
