import {blockReferences,videoEmbed} from '../editor/blocks.mjs';

// CMS profile IDs are stable even when a character's display name changes.
export function dotProfiles(records) {
  return new Map(records.filter(r=>r.payload?.title&&r.payload?.specialty)
    .map(r=>[r.slug,{title:r.payload.title,specialty:r.payload.specialty,description:r.payload.description??''}]));
}
export function selectedProfile(id,profiles) {
  return typeof id==='string'&&profiles.has(id)?id:'';
}
// Include only videos actually inserted in the validated document.
export function videoSources(document,catalog,existing=[]) {
  if(!document)return [];
  const refs=blockReferences(document);
  const seen=new Set(existing.map(s=>videoEmbed(s.url)).filter(Boolean));
  return refs.videos.flatMap(id=>{
    const video=catalog.videos.get(id),embed=video&&videoEmbed(video.url);
    if(!embed||seen.has(embed))return [];
    seen.add(embed);
    return [{url:video.url,name:video.channel+' — vídeo oficial',kind:'primary',
      evidence:video.evidence,checkedAt:new Date().toISOString()}];
  });
}
