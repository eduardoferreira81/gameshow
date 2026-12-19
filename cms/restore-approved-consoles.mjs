import {consoleSeed} from './console-seed.mjs';
import approved from './console-preview-catalog.json' with {type:'json'};

// One-time, additive restoration of the approved preview catalog. Preserve
// editorial records and custom images, including archived records.
export async function restoreApprovedConsoles(pool,siteId='gameshow') {
 const c=await pool.getConnection(),lock='gs:approved-console-v1:'+siteId;
 let locked=false;
 try {
  const [[result]]=await c.execute('SELECT GET_LOCK(?,5) AS locked',[lock]);
  if(Number(result.locked)!==1)throw Error('Catalog restoration lock unavailable');
  locked=true;
  await c.beginTransaction();
  const [done]=await c.execute("SELECT id FROM gs_newsroom_audit WHERE site_id=? AND action='catalog:restore-v1' AND target='console' LIMIT 1",[siteId]);
  if(done.length){await c.commit();return {created:0,updated:0};}
  const seed=new Map(consoleSeed().map(r=>[r.slug,r]));
  let created=0,updated=0;
  for(const entry of approved){
   const [rows]=await c.execute("SELECT payload,revision,state FROM gs_newsroom_record WHERE site_id=? AND kind='console' AND slug=? FOR UPDATE",[siteId,entry.slug]);
   if(!rows.length){
    await c.execute("INSERT INTO gs_newsroom_record(site_id,kind,slug,payload,state) VALUES(?,'console',?,?,'published')",[siteId,entry.slug,JSON.stringify(seed.get(entry.slug).payload)]);
    created++;continue;
   }
   const old=rows[0],p=typeof old.payload==='string'?JSON.parse(old.payload):old.payload;
   const legacy={wii:'/assets/next-level/media/wii.webp','nintendo-switch':'/assets/next-level/media/nintendo-switch.webp'}[entry.slug];
   if(legacy&&old.state==='published'&&!p.imageMedia&&p.image?.path===legacy){
    const payload={...p,image:entry.payload.image};
    await c.execute("UPDATE gs_newsroom_record SET payload=?,revision=revision+1 WHERE site_id=? AND kind='console' AND slug=? AND revision=?",
      [JSON.stringify(payload),siteId,entry.slug,old.revision]);
    updated++;
   }
  }
  await c.execute('INSERT INTO gs_newsroom_audit(site_id,actor,action,target,detail) VALUES(?,?,?,?,?)',
    [siteId,'system:approved-catalog','catalog:restore-v1','console',JSON.stringify({created,updated})]);
  await c.commit();return {created,updated};
 }catch(error){await c.rollback().catch(()=>{});throw error;}
 finally{if(locked)await c.execute('SELECT RELEASE_LOCK(?)',[lock]).catch(()=>{});c.release();}
}
