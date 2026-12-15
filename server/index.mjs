import { createPool } from 'mysql2/promise';
import { createEditorialService } from '../cms/editorial.mjs';
import { createGameshow } from './app.mjs';

// Hosted runners may import the entry instead of invoking it as argv[1].
// This is the executable entry; import app.mjs to test without listening.
const port=Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port)||port<1||port>65535) throw Error('PORT inválida');
const mode = process.env.GAMESHOW_MODE ?? 'preview';
if (!['preview','editorial'].includes(mode)) throw Error('GAMESHOW_MODE inválido');
let pool, editorial;
if (mode === 'editorial') {
  const required = ['GAMESHOW_DB_HOST','GAMESHOW_DB_NAME','GAMESHOW_DB_USER','GAMESHOW_DB_PASSWORD'];
  if (required.some(key=>!process.env[key])) throw Error('Configuração MySQL incompleta');
  const dbPort = Number(process.env.GAMESHOW_DB_PORT ?? 3306);
  if (!Number.isInteger(dbPort)||dbPort<1||dbPort>65535) throw Error('Porta MySQL inválida');
  pool = createPool({host:process.env.GAMESHOW_DB_HOST, port:dbPort, database:process.env.GAMESHOW_DB_NAME,
    user:process.env.GAMESHOW_DB_USER,password:process.env.GAMESHOW_DB_PASSWORD,connectionLimit:4,
    waitForConnections:true,queueLimit:12,connectTimeout:4000,timezone:'Z',dateStrings:true});
  editorial = createEditorialService(pool,{siteId:'gameshow'});
  try { await editorial.listPublished({size:1}); }
  catch { await pool.end().catch(()=>{});throw Error('MySQL ou esquema editorial indisponível'); }
}
// Admin is disabled in the deployed entry point. qaWrites is for local
// integration tests, not a public environment-variable toggle.
const server = createGameshow({editorial,revision:process.env.GAMESHOW_REVISION ?? null});
server.listen(port,process.env.HOST ?? (process.env.NODE_ENV==='production'?'0.0.0.0':'127.0.0.1'),
  ()=>console.log('Gameshow SSR ready'));
for (const signal of ['SIGTERM','SIGINT']) process.once(signal,()=>server.close(()=>pool?.end()));
