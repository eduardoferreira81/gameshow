import {platformLogos} from '../design-system/platform-logos.mjs';
import timeline from '../catalog/console-timeline.cjs';

export const mediaTypes=['game-art','console-photo','console-logo','console-edition','profile-portrait','other'];
// The approved calendar wordmarks are editorial identifiers for these platforms.
const previewMarks={
 'nintendo-switch-2':'Nintendo Switch 2','nintendo-switch':'Nintendo Switch',
 'playstation-5':'PS5','playstation-4':'PS4','xbox-series-x':'Xbox Series X|S','xbox-one':'Xbox One'
};
export function consoleIdentity(slug,payload={},media=null){
 if(!slug)return null;
 if(media?.verified&&media.proof&&media.license&&media.assetType==='console-logo')
  return {name:payload.title||slug,src:media.assetPath,credit:media.credit,source:media.sourceUrl};
 if(Object.hasOwn(payload,'logoMedia'))return null;
 const name=previewMarks[slug];
 if(name&&platformLogos[name])return {name:payload.title||name,src:platformLogos[name],credit:'Marca do respectivo titular'};
 const key=payload.logoKey||slug,mark=Object.hasOwn(timeline.marks,key)?timeline.marks[key]:null;
 return mark?{name:payload.title||mark.label,src:'/assets/next-level/media/marks/'+mark.file,credit:mark.label,source:mark.source}:null;
}
