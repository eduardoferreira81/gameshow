import {createCommerceTracking} from '../cms/commerce-tracking.mjs';
import {migrateConsoleMedia} from '../cms/console-media-migration.mjs';
import {syncPreviewProfiles} from '../cms/preview-profiles.mjs';
import {createPublicAnalytics} from '../cms/public-analytics.mjs';
import {migrateEditorial} from '../cms/migrate.mjs';
import { setupNewsroom } from '../cms/setup.mjs';
import { createAdminAuth } from '../cms/admin-auth.mjs';
import { createAdminBrowser } from '../cms/admin-browser.mjs';
import { createNewsroom } from '../cms/newsroom.mjs';
import { createNewsroomBrowser } from '../cms/newsroom-browser.mjs';
import { readDatabaseMedia } from '../cms/media-storage.mjs';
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
if (!['preview','editorial','readonly'].includes(mode)) throw Error('GAMESHOW_MODE inválido');
let pool, editorial, consoleArticles, consoleLibrary, newsroom, admin, analytics, commerce, mediaReader;
if (mode !== 'preview') {
  pool = createPool({...resolveMysqlConfig(),connectionLimit:4,
    waitForConnections:true,queueLimit:12,connectTimeout:4000,timezone:'Z',dateStrings:true});
}
if (mode === 'editorial') {
  editorial = createEditorialService(pool,{siteId:'gameshow'});
  consoleArticles = createConsoleArticles(pool,{siteId:'gameshow',consoleIds:[...consoleById.keys()]});
  let stage='connection';
  try {
    await pool.query('SELECT 1');
    if(process.env.GAMESHOW_SETUP==='yes') {
      stage='setup';
      const result=await setupNewsroom(pool);
      console.log('Gameshow setup completed: admin='+result.account+'; remove setup variables');
    }
    if(process.env.GAMESHOW_CONSOLE_LIBRARY==='mysql') {
      stage='console-library';
      consoleLibrary=createConsoleLibrary(pool,{siteId:'gameshow'});
      await consoleLibrary.list({size:1});
    }
    stage='editorial-articles';
    await editorial.listPublished({size:1});
    stage='console-articles';
    await consoleArticles.listPublished('nintendo-64',{size:1});
  } catch(error) {
    const allowed=new Set(['ER_ACCESS_DENIED_ERROR','ER_DBACCESS_DENIED_ERROR','ER_BAD_DB_ERROR',
      'ER_NO_SUCH_TABLE','ER_TABLEACCESS_DENIED_ERROR','ER_BAD_FIELD_ERROR','ECONNREFUSED',
      'ENOTFOUND','EAI_AGAIN','ETIMEDOUT','PROTOCOL_CONNECTION_LOST','ECONNRESET','ER_CON_COUNT_ERROR']);
    const code=allowed.has(error?.code)?error.code:'UNKNOWN';
    console.error('MySQL startup failed: stage='+stage+' code='+code);
    await pool.end().catch(()=>{});
    throw Error('MySQL ou esquema editorial indisponível');
  }
}
if (mode === 'readonly') {
  let stage='connection';
  try {
    await pool.query('SELECT 1');
    stage='published-content';
    newsroom=createNewsroom(pool,{siteId:'gameshow'});
    await newsroom.publicList();
    mediaReader=async filename=>{
      const path='/cms-media/'+filename;
      const media=await newsroom.publicRecords('media');
      if(!media.some(record=>record.payload?.verified===true&&record.payload?.proof&&
        record.payload?.license&&record.payload?.assetPath===path))return null;
      return readDatabaseMedia(pool,filename);
    };
  } catch(error) {
    const allowed=new Set(['ER_ACCESS_DENIED_ERROR','ER_DBACCESS_DENIED_ERROR','ER_BAD_DB_ERROR',
      'ER_NO_SUCH_TABLE','ER_TABLEACCESS_DENIED_ERROR','ER_BAD_FIELD_ERROR','ECONNREFUSED',
      'ENOTFOUND','EAI_AGAIN','ETIMEDOUT','PROTOCOL_CONNECTION_LOST','ECONNRESET','ER_CON_COUNT_ERROR']);
    const code=allowed.has(error?.code)?error.code:'UNKNOWN';
    console.error('MySQL read-only startup failed: stage='+stage+' code='+code);
    await pool.end().catch(()=>{});
    throw Error('MySQL editorial read-only indisponível');
  }
}
// CMS failures leave administrative routes unmounted. Never log environment values.
if(mode==='editorial'&&process.env.GAMESHOW_CMS_ENABLED==='yes') {
  const origin=process.env.GAMESHOW_CMS_ORIGIN,hex=process.env.GAMESHOW_CMS_CSRF_KEY;
  const issues=[];
  if(mode!=='editorial')issues.push('GAMESHOW_MODE must be editorial');
  try {
    const url=new URL(origin);
    if(url.protocol!=='https:'||url.origin!==origin)issues.push('GAMESHOW_CMS_ORIGIN must be an HTTPS origin without trailing slash');
  } catch {issues.push('GAMESHOW_CMS_ORIGIN missing or invalid');}
  if(!/^([a-f0-9]{2}){32,}$/i.test(hex??''))issues.push('GAMESHOW_CMS_CSRF_KEY must be even-length hex, at least 64 characters');
  if(issues.length) {
    console.error('CMS disabled: '+issues.join('; '));
  } else {
    try {
      const csrfKey=Buffer.from(hex,'hex');
      const candidate=createNewsroom(pool,{siteId:'gameshow'});
      await candidate.publicList();
      try {await migrateConsoleMedia(pool);} catch {console.error('Console media synchronization failed');}
      try {await syncPreviewProfiles(pool);} catch {console.error('Preview profile synchronization failed');}
      // Apply the additive analytics migration only after the existing schema is verified.
      try {
        const connection=await pool.getConnection();
        try {
          const plan=await migrateEditorial(connection);
          if(plan.pending.length&&plan.pending.every(name=>['007-public-analytics.sql','008-media-storage.sql','009-editorial-commerce.sql','010-dot-coverage.sql','011-grok-mcp.sql'].includes(name)))await migrateEditorial(connection,{apply:true});
          else if(plan.pending.length)throw Error('schema_pending');
          await candidate.ensureGrokMcpConfig();
          analytics=createPublicAnalytics(pool,{key:csrfKey,origin});
          commerce=createCommerceTracking(pool,{enabled:process.env.GAMESHOW_COMMERCE_TRACKING==='yes'});
        } finally {connection.release();}
      } catch {console.error('Public analytics disabled: schema migration unavailable');}
      const auth=createAdminAuth(pool,{siteId:'gameshow'});
      const authBrowser=createAdminBrowser({auth,origin,csrfKey});
      const browser=createNewsroomBrowser({auth,newsroom:candidate,origin,csrfKey,authBrowser,pool,analytics,commerce,
        assets:'/assets/next-level/',mediaDir:process.env.GAMESHOW_MEDIA_DIR??null,
        dotTokenHash:process.env.GAMESHOW_DOT_CONNECTOR_HASH??null});
      newsroom=candidate;
      admin=browser;
    } catch {
      console.error('CMS disabled: initialization failed; check newsroom migration and database access');
    }
  }
}
const server = createGameshow({fullPreview:process.env.GAMESHOW_FULL_PREVIEW!=='no',publicSiteOrigin:process.env.GAMESHOW_PUBLIC_INDEXING==='yes'?process.env.GAMESHOW_PUBLIC_ORIGIN:null,editorial,consoleArticles,consoleLibrary,newsroom,admin,analytics,commerce,mediaReader,revision:process.env.GAMESHOW_REVISION ?? null});
server.listen(port,mode==='readonly'?'127.0.0.1':process.env.HOST ?? (process.env.NODE_ENV==='production'?'0.0.0.0':'127.0.0.1'),
  ()=>console.log('Gameshow SSR ready'));
for (const signal of ['SIGTERM','SIGINT']) process.once(signal,()=>server.close(()=>pool?.end()));
