import { migrateEditorial } from './migrate.mjs';
import { hashAdminPassword } from './admin-auth.mjs';

// Explicit one-time operator setup. Never resets an existing account.
export async function setupNewsroom(pool,env=process.env) {
  if(env.GAMESHOW_SETUP!=='yes')return {enabled:false};
  const password=env.GAMESHOW_SETUP_ADMIN_PASSWORD;
  if(typeof password!=='string'||password.length<12||Buffer.byteLength(password)>256)
    throw Error('setup_password_invalid');
  const c=await pool.getConnection();
  try {
    await migrateEditorial(c,{apply:true});
    const [existing]=await c.execute("SELECT id,role,disabled_at FROM gs_admin_account WHERE site_id=? AND login_name=?",
      ['gameshow','admin']);
    if(existing.length) {
      if(existing[0].role!=='admin'||existing[0].disabled_at)throw Error('setup_account_conflict');
      return {enabled:true,account:'existing'};
    }
    const hash=await hashAdminPassword(password);
    await c.beginTransaction();
    try {
      await c.execute('INSERT INTO gs_admin_account(site_id,login_name,password_hash,role) VALUES(?,?,?,?)',
        ['gameshow','admin',hash,'admin']);
      await c.execute('INSERT INTO gs_newsroom_audit(site_id,actor,action,target,detail) VALUES(?,?,?,?,?)',
        ['gameshow','operator:setup','account-created','admin',JSON.stringify({role:'admin'})]);
      await c.commit();
    } catch(e) {await c.rollback().catch(()=>{});throw e;}
    return {enabled:true,account:'created'};
  } finally {c.release();}
}
