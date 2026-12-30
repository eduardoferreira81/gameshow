
export const mediaTypes=['game-art','console-photo','console-logo','console-edition','profile-portrait','other'];
export function consoleIdentity(slug,payload={},media=null){
 if(!slug)return null;
 if(media?.verified&&media.proof&&media.license&&media.assetType==='console-logo')
  return {name:payload.title||slug,src:media.assetPath,credit:media.credit,source:media.sourceUrl};
 return null;
}
