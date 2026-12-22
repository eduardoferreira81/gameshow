import {updatedConsolePhoto} from './console-photo-updates.mjs';
import timeline from '../catalog/console-timeline.cjs';
// Existing wordmarks used by the approved portal, retained with their provenance.
const marks={
 'nintendo-switch-2':['Nintendo Switch 2','https://www.nintendo.com/us/gaming-systems/switch-2/'],
 'nintendo-switch':['Nintendo Switch','https://www.nintendo.com/us/gaming-systems/switch/'],
 'playstation-5':['PlayStation 5','https://www.playstation.com/'],
 'playstation-4':['PlayStation 4','https://www.playstation.com/'],
 'xbox-series-x':['Xbox Series X|S','https://www.xbox.com/'],
 'xbox-one':['Xbox One','https://www.xbox.com/']
};
export function consoleMediaEntries(slug,p){
 const entries=[],image=updatedConsolePhoto(slug,p.image);
 if(image?.path&&image.source&&image.credit&&image.license){
  entries.push({field:'imageMedia',slug:'console-'+slug+'-photo',payload:{title:p.title+' · foto do console',
   assetType:'console-photo',consoleSlug:slug,platformSlug:slug,assetPath:image.path,sourceUrl:image.source,
   credit:image.credit,license:image.license,proof:image.source,alt:p.title,verified:true}});
 }
 const mark=marks[slug],legacy=timeline.marks[p.logoKey||slug];
 if(mark||legacy){
  const source=mark?.[1]??legacy.source,name=mark?.[0]??legacy.label;
  const path=mark?'/assets/next-level/media/logo-'+slug+'.webp':'/assets/next-level/media/marks/'+legacy.file;
  entries.push({field:'logoMedia',slug:'console-'+slug+'-logo',payload:{title:p.title+' · logo',
   assetType:'console-logo',consoleSlug:slug,platformSlug:slug,assetPath:path,sourceUrl:source,
   credit:name+' · marca do respectivo titular',license:'Identificação editorial de marca; direitos do titular',
   proof:source,alt:name,verified:true}});
 }
 return entries;
}
// Copy existing public catalog assets into the editable media library without replacing editorial choices.
export async function migrateConsoleMedia(pool,siteId='gameshow'){
 const c=await pool.getConnection();
 try{
  await c.beginTransaction();
  const [rows]=await c.execute("SELECT slug,payload FROM gs_newsroom_record WHERE site_id=? AND kind='console' FOR UPDATE",[siteId]);
  for(const row of rows){
   const p=typeof row.payload==='string'?JSON.parse(row.payload):row.payload;
   let changed=false;
   // Refresh attribution only for the three exact replaced built-in assets.
   // Custom uploads and editorial media selections are not touched.
   const image=updatedConsolePhoto(row.slug,p.image);
   if(image?.path===p.image?.path&&image?.source!==p.image?.source){p.image=image;changed=true;}
   for(const entry of consoleMediaEntries(row.slug,p)){
    if(Object.hasOwn(p,entry.field)){
     if(['playstation-4','xbox-one','xbox'].includes(row.slug)&&entry.field==='imageMedia'&&p[entry.field]===entry.slug){
      const [existing]=await c.execute("SELECT payload FROM gs_newsroom_record WHERE site_id=? AND kind='media' AND slug=? FOR UPDATE",[siteId,entry.slug]);
      const m=typeof existing[0]?.payload==='string'?JSON.parse(existing[0].payload):existing[0]?.payload;
      if(m?.assetType==='console-photo'&&m.consoleSlug===row.slug){
       const old={path:m.assetPath,source:m.sourceUrl,credit:m.credit,license:m.license};
       const next=updatedConsolePhoto(row.slug,old);
       if(next?.path===old.path&&next?.source!==old.source){
        const payload={...m,sourceUrl:next.source,credit:next.credit,license:next.license,proof:next.source};
        await c.execute("UPDATE gs_newsroom_record SET payload=?,revision=revision+1 WHERE site_id=? AND kind='media' AND slug=?",[JSON.stringify(payload),siteId,entry.slug]);
       }
      }
     }
     continue;
    }
    await c.execute("INSERT IGNORE INTO gs_newsroom_record(site_id,kind,slug,payload,state) VALUES(?,'media',?,?,'published')",[siteId,entry.slug,JSON.stringify(entry.payload)]);
    const [existing]=await c.execute("SELECT payload,state FROM gs_newsroom_record WHERE site_id=? AND kind='media' AND slug=?",[siteId,entry.slug]);
    const m=typeof existing[0]?.payload==='string'?JSON.parse(existing[0].payload):existing[0]?.payload;
    if(existing[0]?.state==='published'&&m?.consoleSlug===row.slug&&m.assetType===entry.payload.assetType){
     p[entry.field]=entry.slug;changed=true;
    }
   }
   if(changed)await c.execute("UPDATE gs_newsroom_record SET payload=?,revision=revision+1 WHERE site_id=? AND kind='console' AND slug=?",[JSON.stringify(p),siteId,row.slug]);
  }
  await c.commit();
 }catch(e){await c.rollback();throw e;}finally{c.release();}
}
