import { hashAdminPassword } from './admin-auth.mjs';

const username=/^[a-z0-9][a-z0-9._-]{2,63}$/u;
const roles=['contributor','editor','publisher','admin'];
export function createAdminOperator(pool,{siteId}={}){
  if(typeof siteId!=='string'||siteId.length>63||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(siteId))
    throw new TypeError('Invalid site.');
  async function tx(work){
    const db=await pool.getConnection();
    try{await db.beginTransaction();const result=await work(db);await db.commit();return result;}
    catch(error){await db.rollback().catch(()=>{});throw error;}
    finally{db.release();}
  }
  const audit=(db,id,event,role)=>db.execute(
    'INSERT INTO gs_admin_account_event (site_id,account_id,event,role) VALUES (?,?,?,?)',[siteId,id,event,role]);
  return {
    async provision(login,role,password){
      if(typeof login!=='string'||!username.test(login)||!roles.includes(role))throw new TypeError('Invalid account.');
      const hash=await hashAdminPassword(password);
      return tx(async db=>{
        const [r]=await db.execute('INSERT INTO gs_admin_account (site_id,login_name,role,password_hash) VALUES (?,?,?,?)',
          [siteId,login,role,hash]);
        await audit(db,r.insertId,'provisioned',role);
        return true;
      });
    },
    async disable(login){
      if(typeof login!=='string'||!username.test(login))throw new TypeError('Invalid account.');
      return tx(async db=>{
        const [[account]]=await db.execute('SELECT id,role FROM gs_admin_account WHERE site_id=? AND login_name=? AND disabled_at IS NULL FOR UPDATE',[siteId,login]);
        if(!account)return false;
        await db.execute('UPDATE gs_admin_account SET disabled_at=UTC_TIMESTAMP(6) WHERE site_id=? AND id=?',[siteId,account.id]);
        await db.execute('DELETE FROM gs_admin_session WHERE account_id=?',[account.id]);
        await audit(db,account.id,'disabled',account.role);
        return true;
      });
    },
  };
}
