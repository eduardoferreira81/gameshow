import { createPool } from 'mysql2/promise';
import { createAdminAuth } from '../cms/admin-auth.mjs';

const [siteId, login] = process.argv.slice(2);
try {
  if (process.argv.length !== 4 || process.stdin.isTTY) throw Error();
  const cfg = Object.fromEntries(['HOST','NAME','USER','PASSWORD'].map(k=>[k,process.env['GAMESHOW_DB_'+k]]));
  if (Object.values(cfg).some(v=>!v)) throw Error();
  const port=Number(process.env.GAMESHOW_DB_PORT ?? 3306);
  if (!Number.isInteger(port) || port<1 || port>65535) throw Error();
  const chunks=[];
  let size=0;
  for await (const chunk of process.stdin) {
    size+=chunk.length;
    if (size>258) throw Error();
    chunks.push(chunk);
  }
  const password=Buffer.concat(chunks).toString('utf8').replace(/\r?\n$/,'');
  const pool=createPool({host:cfg.HOST,port,database:cfg.NAME,user:cfg.USER,password:cfg.PASSWORD,connectionLimit:1,connectTimeout:4000});
  try {
    if (!await createAdminAuth(pool,{siteId}).recover(login,password)) throw Error();
    console.log('Acesso redefinido; sessões anteriores revogadas.');
  } finally { await pool.end(); }
} catch {
  console.error('Redefinição não concluída. Confira configuração, conta ativa e política de senha.');
  process.exitCode=1;
}
