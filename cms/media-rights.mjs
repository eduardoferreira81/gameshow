// Editorial permissions are recorded by a human. URL discovery never grants rights.
export function validPolicy(p) {
  try {
    const u=new URL(p.scopeUrl),e=new URL(p.evidenceUrl);
    return p && u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&
      e.protocol==='https:'&&!e.username&&!e.password&&
      typeof p.holder==='string'&&p.holder.trim().length>0&&p.holder.length<=200&&
      typeof p.terms==='string'&&p.terms.trim().length>=12&&p.terms.length<=3000&&
      typeof p.checkedAt==='string'&&Number.isFinite(Date.parse(p.checkedAt))&&
      (!p.expiresAt||Number.isFinite(Date.parse(p.expiresAt)))&&
      typeof p.webEditorial==='boolean'&&typeof p.adsAllowed==='boolean'&&
      p.humanVerified===true;
  } catch{return false;}
}
export function coversMedia(policy,sourceUrl,now=Date.now()) {
  if(!validPolicy(policy)||!policy.webEditorial||!policy.adsAllowed||
    Date.parse(policy.checkedAt)>now||policy.expiresAt&&Date.parse(policy.expiresAt)<=now)return false;
  try {
    const scope=new URL(policy.scopeUrl),asset=new URL(sourceUrl);
    if(asset.protocol!=='https:'||asset.username||asset.password||asset.origin!==scope.origin)return false;
    const root=scope.pathname.replace(/\/$/,'');
    return asset.pathname===root||asset.pathname.startsWith(root+'/');
  } catch{return false;}
}
export async function activeMedia(c,siteId,m) {
  if(!m?.verified||!m.proof||!m.license||!m.assetPath)return false;
  if(!m.policyId)return true; // Previously reviewed media retains its recorded proof.
  const [rows]=await c.execute("SELECT payload FROM gs_newsroom_record WHERE site_id=? AND kind='settings' AND slug=? AND state='published'",[siteId,'rights-'+m.policyId]);
  const p=rows[0]&&(typeof rows[0].payload==='string'?JSON.parse(rows[0].payload):rows[0].payload);
  return coversMedia(p,m.sourceUrl);
}
