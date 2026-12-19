import {createHash} from 'node:crypto';
import {editorialLocalizations} from './editorial-localizations.mjs';
export const sourceHash=a=>createHash('sha256').update(JSON.stringify([a.title,a.body])).digest('hex');
const seeds=new Map(editorialLocalizations.map(t=>[t.locale+'-'+t.slug,t]));
export function localizeArticle(a,locale,translations=new Map()){
 if(!['en','es'].includes(locale))return a;
 const t=translations.get(locale+'-'+a.slug)?.payload;
 if(t&&(!t.sourceHash||t.sourceHash===sourceHash(a)))
  return {...a,title:t.title,summary:t.summary,body:t.body,metadata:{...a.metadata,seoTitle:t.title,seoDescription:t.summary}};
 const seed=seeds.get(locale+'-'+a.slug);
 if(seed&&seed.source?.title===a.title&&seed.source?.body===a.body)
  return {...a,title:seed.title,summary:seed.summary,body:seed.body,metadata:{...a.metadata,seoTitle:seed.title,seoDescription:seed.summary}};
 return null;
}
export async function localizedArticleMap(newsroom,locale){
 if(!['en','es'].includes(locale))return new Map();
 return new Map((await newsroom.publicRecords('translation')).filter(r=>r.payload.locale===locale).map(r=>[r.slug,r]));
}
