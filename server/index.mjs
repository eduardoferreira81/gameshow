import { createAdminAuth } from '../cms/admin-auth.mjs';
import { createAdminBrowser } from '../cms/admin-browser.mjs';
import { createNewsroom } from '../cms/newsroom.mjs';
import { createNewsroomBrowser } from '../cms/newsroom-browser.mjs';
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
let pool, editorial, consoleArticles, consoleLibrary, newsroom, admin;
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
// Explicit opt-in. No default account, keys, migrations, or public write access.
if(process.env.GAMESHOW_CMS_ENABLED==='yes') {
  const origin=process.env.GAMESHOW_CMS_ORIGIN,hex=process.env.GAMESHOW_CMS_CSRF_KEY;
  if(mode!=='editorial'||!origin||!/^([a-f0-9]{2}){32,}$/i.test(hex??''))throw Error('CMS configuration required');
  const csrfKey=Buffer.from(hex,'hex');
  newsroom=createNewsroom(pool,{siteId:'gameshow'});
  await newsroom.publicList(); // fail closed if the migration is absent
  const auth=createAdminAuth(pool,{siteId:'gameshow'});
  const authBrowser=createAdminBrowser({auth,origin,csrfKey});
  admin=createNewsroomBrowser({auth,newsroom,origin,csrfKey,authBrowser,pool,
    assets:'/assets/next-level/',mediaDir:process.env.GAMESHOW_MEDIA_DIR??null});
}
const server = createGameshow({publicSiteOrigin:process.env.GAMESHOW_PUBLIC_INDEXING==='yes'?process.env.GAMESHOW_PUBLIC_ORIGIN:null,editorial,consoleArticles,consoleLibrary,newsroom,admin,revision:process.env.GAMESHOW_REVISION ?? null});
server.listen(port,process.env.HOST ?? (process.env.NODE_ENV==='production'?'0.0.0.0':'127.0.0.1'),
  ()=>console.log('Gameshow SSR ready'));
for (const signal of ['SIGTERM','SIGINT']) process.once(signal,()=>server.close(()=>pool?.end()));
