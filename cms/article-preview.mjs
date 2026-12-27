import {renderNewsroomRoute} from './newsroom-routes.mjs';
import {previewPublicShell} from '../server/full-preview.mjs';

// Resolve only the selected article through the authenticated CMS. All other
// records retain the public resolver and its normal publication checks.
export async function renderPrivateArticlePreview(newsroom,actor,slug,{render=renderNewsroomRoute,shell=previewPublicShell,locale='pt-BR'}={}) {
  const article=await newsroom.get(actor,slug);
  const preview=Object.create(newsroom);
  preview.publicGet=async key=>key===slug?article:newsroom.publicGet(key);
  if(await newsroom.dotImageTestMode?.()){
    const ids=new Set([article.metadata?.media,...(article.metadata?.mediaItems??[]).map(v=>v.media)].filter(Boolean));
    const pending=new Map();
    for(let offset=0;offset<=10000000;offset+=500){
      const page=await newsroom.records(actor,'media',offset);
      for(const item of page)if(ids.has(item.slug)&&item.state!=='archived')pending.set(item.slug,item);
      if(page.length<500)break;
    }
    preview.publicRecord=async(kind,key)=>{
      const published=await newsroom.publicRecord(kind,key);
      if(published||kind!=='media'||!pending.has(key))return published;
      return {...pending.get(key),privatePreview:true};
    };
  }
  const path='/materias/'+slug+'/';
  const html=await render(preview,path,{locale});
  if(!html)throw Error('Prévia indisponível.');
  return shell(html,path);
}
