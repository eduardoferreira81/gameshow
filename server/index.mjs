import { createPool } from 'mysql2/promise';
import { consoleById } from '../catalog/consoles.mjs';
import { createConsoleLibrary } from '../cms/console-library.mjs';
import { createConsoleArticles } from '../cms/console-articles.mjs';
import { createEditorialService } from '../cms/editorial.mjs';
import { resolveMysqlConfig } from './mysql-config.mjs';
import { createGameshow } from './app.mjs';

// Hosted runners may import the entry instead of invoking it as argv[1].
// This is the executable entry; import app.mjs to test without listening.
const port=Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port)||port<1||port>65535) throw Error('PORT inválida');
const mode = process.env.GAMESHOW_MODE ?? 'preview';
if (!['preview','editorial'].includes(mode)) throw Error('GAMESHOW_MODE inválido');
let pool, editorial, consoleArticles, consoleLibrary;
if (mode === 'editorial') {
  pool = createPool({...resolveMysqlConfig(),connectionLimit:4,
    waitForConnections:true,queueLimit:12,connectTimeout:4000,timezone:'Z',dateStrings:true});
  editorial = createEditorialService(pool,{siteId:'gameshow'});
  consoleArticles = createConsoleArticles(pool,{siteId:'gameshow',consoleIds:[...consoleById.keys()]});
  try {
    if(process.env.GAMESHOW_CONSOLE_LIBRARY==='mysql') {
      consoleLibrary=createConsoleLibrary(pool,{siteId:'gameshow'});
      await consoleLibrary.list({size:1});
    }
    await editorial.listPublished({size:1});
    await consoleArticles.listPublished('nintendo-64',{size:1});
  }
  catch { await pool.end().catch(()=>{});throw Error('MySQL ou esquema editorial indisponível'); }
}
// Admin is disabled in the deployed entry point. qaWrites is for local
// integration tests, not a public environment-variable toggle.
const server = createGameshow({editorial,consoleArticles,consoleLibrary,revision:process.env.GAMESHOW_REVISION ?? null});
server.listen(port,process.env.HOST ?? (process.env.NODE_ENV==='production'?'0.0.0.0':'127.0.0.1'),
  ()=>console.log('Gameshow SSR ready'));
for (const signal of ['SIGTERM','SIGINT']) process.once(signal,()=>server.close(()=>pool?.end()));
