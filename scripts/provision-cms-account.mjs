import { createConnection } from 'mysql2/promise';
import { resolveMysqlConfig } from '../server/mysql-config.mjs';
import { hashAdminPassword } from '../cms/admin-auth.mjs';

async function main() {
  const [login,role,...extra]=process.argv.slice(2);
  if(!/^[a-z0-9][a-z0-9._-]{2,63}$/.test(login??'')||!['admin','publisher','editor','contributor'].includes(role)||extra.length)
    throw Error('usage');
  const config=resolveMysqlConfig();
  if(process.env.GAMESHOW_ACCOUNT_CONFIRM!==config.database)throw Error('confirmation');
  // Read only from stdin; never place passwords in command arguments or logs.
  let input='';
  for await (const chunk of process.stdin) { input+=chunk.toString('utf8'); if(Buffer.byteLength(input)>258)throw Error('input'); }
  const password=input.replace(/\r?\n$/,'');
  const hash=await hashAdminPassword(password);
  const c=await createConnection(config);
  try {
    await c.beginTransaction();
    await c.execute('INSERT INTO gs_admin_account(site_id,login_name,password_hash,role) VALUES(?,?,?,?)',['gameshow',login,hash,role]);
    await c.execute("INSERT INTO gs_newsroom_audit(site_id,actor,action,target,detail) VALUES(?,?,?,?,?)",
      ['gameshow','operator:provision','account-created',login,JSON.stringify({role})]);
    await c.commit();console.log('Conta criada.');
  } catch(e){await c.rollback().catch(()=>{});throw e;}finally{await c.end();}
}
main().catch(()=>{console.error('Conta não criada. Confira parâmetros, confirmação e entrada segura.');process.exitCode=1;});
