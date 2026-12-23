import {renderNewsroomRoute} from './newsroom-routes.mjs';
import {previewPublicShell} from '../server/full-preview.mjs';

// Resolve only the selected article through the authenticated CMS. All other
// records retain the public resolver and its normal publication checks.
export async function renderPrivateArticlePreview(newsroom,actor,slug,{render=renderNewsroomRoute,shell=previewPublicShell,locale='pt-BR'}={}) {
  const article=await newsroom.get(actor,slug);
  const preview=Object.create(newsroom);
  preview.publicGet=async key=>key===slug?article:newsroom.publicGet(key);
  const path='/materias/'+slug+'/';
  const html=await render(preview,path,{locale});
  if(!html)throw Error('Prévia indisponível.');
  return shell(html,path);
}
