import { createDotConnector } from './dot-connector.mjs';
import { createGrokMcp } from './grok-mcp.mjs';
import {createDotCoverage} from './dot-coverage.mjs';
import { guidanceSeedFor } from './company-media-guidance.mjs';
import {buildInfo} from '../server/build-info.mjs';
import {localizeArticle,localizedArticleMap,articleTranslationHash} from './localized-content.mjs';
import { companyDirectory } from './company-directory.mjs';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { NewsroomError } from './newsroom.mjs';
import { renderPrivateArticlePreview } from './article-preview.mjs';
import { createPressDesk } from './press-desk.mjs';
import { createNewsroomWorker,workerOptionsFromEnv } from './newsroom-worker.mjs';
import { storeEditorialMedia,storeDatabasePart,readDatabaseParts,storeDatabaseMedia,readDatabaseMedia,probeDatabaseMedia,MEDIA_PART_BYTES } from './media-storage.mjs';

const h=React.createElement;
const cookie='__Host-gs-admin';
function tokenFrom(req) {
  const values=(req.headers.cookie??'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(cookie+'='));
  const token=values.length===1?values[0].slice(cookie.length+1):'';
  return /^[a-f0-9]{64}$/.test(token)?token:null;
}
async function jsonBody(req,max=5*1024*1024) {
  if(req.headers['content-type']?.split(';')[0].trim()!=='application/json')throw new NewsroomError('INVALID');
  let size=0;const chunks=[];
  for await(const b of req.iterator({destroyOnReturn:false})) {
    size+=b.length;if(size>max)throw new NewsroomError('TOO_LARGE');chunks.push(b);
  }
  try {const o=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!o||typeof o!=='object'||Array.isArray(o))throw Error();return o;}
  catch {throw new NewsroomError('INVALID');}
}
function adminPage(assets,version) {
  return '<!doctype html>'+renderToStaticMarkup(h('html',{lang:'pt-BR','data-direction':'next-level'},
    h('head',null,h('meta',{charSet:'utf-8'}),h('meta',{name:'viewport',content:'width=device-width, initial-scale=1'}),
      h('meta',{name:'robots',content:'noindex,nofollow'}),h('title',null,'Redação · Gameshow'),
      h('link',{rel:'stylesheet',href:assets+'tokens.css'}),h('link',{rel:'stylesheet',href:assets+'themes.css'}),h('link',{rel:'stylesheet',href:assets+'editorial-ui.css'}),
      h('link',{rel:'stylesheet',href:assets+'platform-tags.css'}),h('link',{rel:'stylesheet',href:assets+'actions.css'}),h('link',{rel:'stylesheet',href:assets+'select.css'}),h('link',{rel:'stylesheet',href:assets+'newsroom.css?v=studio-shell-2027-01b'}),h('link',{rel:'stylesheet',href:assets+'editorial-blocks.css'}),h('link',{rel:'stylesheet',href:assets+'view-switch.css'}),
      h('script',{src:assets+'view-switch.js',defer:true}),h('script',{src:assets+'ui-dialog.js',defer:true}),h('script',{src:assets+'select.js',defer:true}),h('script',{src:assets+'newsroom-guide.js',defer:true}),h('script',{src:assets+'newsroom-i18n.js',defer:true}),h('script',{src:assets+'media-browser.js',defer:true}),h('script',{src:assets+'rich-editor.js',defer:true}),h('script',{src:assets+'component-catalog.js',defer:true}),h('script',{src:assets+'site-components.js',defer:true}),h('script',{src:assets+'site-menu.js',defer:true}),h('script',{src:assets+'platform-tags.js',defer:true}),h('script',{src:assets+'newsroom.js',defer:true})),
    h('body',{className:'newsroom'},h('header',{className:'nr-header'},h('strong',null,'Gameshow · Estúdio editorial'),
      h('details',{className:'nr-version-info'},h('summary',null,'CMS '+version.release+' · '+version.fingerprint.slice(0,12)),
        h('div',{className:'nr-version-popover'},
          h('p',null,'Identificador dos arquivos em execução'),
          h('code',null,version.fingerprint),
          h('p',null,version.revision?'Commit informado ou identificado no servidor':'Commit indisponível no servidor'),
          version.revision&&h('code',null,version.revision))),
      h('a',{href:'/'},'Ver portal')),
      h('main',{id:'nr-main'},h('section',{id:'nr-login'},h('h1',null,'Acessar redação'),
        h('form',{id:'nr-login-form'},h('label',null,'Usuário',h('input',{name:'username',autoComplete:'username',required:true})),
          h('label',null,'Senha',h('input',{name:'password',type:'password',autoComplete:'current-password',required:true})),
          h('button',{type:'submit',className:'ds-action','data-variant':'neutral'},h('span',{className:'ds-action__content'},'Entrar')))),
        h('div',{id:'nr-workspace',hidden:true},h('nav',{id:'nr-nav','aria-label':'Módulos da redação'}),
          h('section',{id:'nr-content'})),h('p',{id:'nr-status',role:'status','aria-live':'polite'})))));
}
export function createNewsroomBrowser({auth,newsroom,origin,csrfKey,authBrowser,assets,mediaDir=null,pool,analytics=null,commerce=null,dotTokenHash=null}) {
  if(!auth||!newsroom||!authBrowser||new URL(origin).origin!==origin||!origin.startsWith('https://')||
    !Buffer.isBuffer(csrfKey)||csrfKey.length<32)throw Error('Configuração inválida.');
  const dotConnector=createDotConnector({newsroom,tokenHash:dotTokenHash,origin,pool});
  const grokMcp=createGrokMcp({newsroom,origin,pool});
  const version=buildInfo();
  const press=createPressDesk(pool);
  const csrf=token=>createHmac('sha256',csrfKey).update(token).digest('hex');
  const validCsrf=(value,token)=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)&&
    timingSafeEqual(Buffer.from(value,'hex'),Buffer.from(csrf(token),'hex'));
  const actor=a=>({id:String(a.id),role:a.role});
  const send=(res,status,body,type='application/json; charset=utf-8',extra={})=>{
    res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow',
      'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",...extra});
    res.end(typeof body==='string'||Buffer.isBuffer(body)?body:JSON.stringify(body));return true;
  };
  return async (req,res,path,{decoratePreview=null}={})=>{
    if(await dotConnector(req,res,path))return true;
    if(await grokMcp(req,res,path))return true;
    if(path==='/api/cms/auth/login'&&req.method==='POST') {
      if(req.headers.origin!==origin)return send(res,403,{error:'ORIGIN'});
      try {
        const bucket=Math.floor(Date.now()/60000);
        await pool.execute('INSERT INTO gs_newsroom_login_limit(site_id,minute_bucket,attempts) VALUES(?,?,1) ON DUPLICATE KEY UPDATE attempts=attempts+1',['gameshow',bucket]);
        const [[limit]]=await pool.execute('SELECT attempts FROM gs_newsroom_login_limit WHERE site_id=? AND minute_bucket=?',['gameshow',bucket]);
        if(Number(limit.attempts)>20)return send(res,429,{error:'RATE_LIMIT'});
        await pool.execute('DELETE FROM gs_newsroom_login_limit WHERE site_id=? AND minute_bucket<?',['gameshow',bucket-60]);
      } catch{return send(res,503,{error:'UNAVAILABLE'});}
    }
    if(path.startsWith('/api/cms/auth/'))return authBrowser(req,res,path);
    if(path==='/redacao/admin/preview/'||path==='/redacao/admin/preview') {
      if(req.method!=='GET')return send(res,405,{error:'METHOD'});
      try {
        const token=tokenFrom(req),account=token&&await auth.authenticate(token);
        if(!account)return send(res,401,'Entre no CMS para visualizar esta página.','text/plain; charset=utf-8');
        const query=new URL(req.url,origin).searchParams,slug=query.get('slug');
        const locale=['en','es'].includes(query.get('lang'))?query.get('lang'):'pt-BR';
        if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug??'')||slug.length>120)
          return send(res,400,'Identificador inválido.','text/plain; charset=utf-8');
        let html=await renderPrivateArticlePreview(newsroom,actor(account),slug,{locale});
        if(decoratePreview)html=await decoratePreview(html,'/materias/'+slug+'/',slug,locale);
        return send(res,200,html,'text/html; charset=utf-8',{
          'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; frame-src https://www.youtube-nocookie.com https://player.vimeo.com; connect-src 'self'; base-uri 'none'; form-action 'self'; object-src 'none'; frame-ancestors 'none'",
          'Referrer-Policy':'strict-origin-when-cross-origin'
        });
      } catch(error) {
        const code=error instanceof NewsroomError?error.code:'UNAVAILABLE';
        return send(res,({NOT_FOUND:404,FORBIDDEN:403})[code]??503,'Prévia indisponível.','text/plain; charset=utf-8');
      }
    }
    if(path==='/redacao/admin/'||path==='/redacao/admin') {
      if(req.method!=='GET')return send(res,405,{error:'METHOD'});
      return send(res,200,adminPage(assets,version),'text/html; charset=utf-8');
    }
    const media=/^\/cms-media\/([a-f0-9]{64}\.(?:png|jpg|webp|avif))$/.exec(path);
    if(media) {
      if(!['GET','HEAD'].includes(req.method)||!mediaDir)return send(res,404,{error:'NOT_FOUND'});
      const records=await newsroom.publicRecords('media');
      const match=records.some(r=>r.payload.verified===true&&r.payload.assetPath===path&&r.payload.proof&&r.payload.license);
      if(!match){
        const token=tokenFrom(req),account=token&&await auth.authenticate(token);
        if(!account||!await newsroom.dotImageTestMode?.())return send(res,404,{error:'NOT_FOUND'});
        const who=actor(account);let found=false;
        for(let offset=0;offset<=10000000;offset+=500){
          const page=await newsroom.records(who,'media',offset);
          if(page.some(r=>r.state!=='archived'&&r.payload.assetPath===path)){found=true;break;}
          if(page.length<500)break;
        }
        if(!found)return send(res,404,{error:'NOT_FOUND'});
        res.setHeader('Cache-Control','private, no-store');
      }
      try {
        const ext=media[1].split('.').pop(),mime={png:'image/png',jpg:'image/jpeg',webp:'image/webp',avif:'image/avif'}[ext];
        let bytes;
        try {bytes=await readDatabaseMedia(pool,media[1]);}catch{}
        if(!bytes)bytes=await readFile(join(resolve(mediaDir),media[1]));
        if(req.method==='HEAD')return send(res,200,Buffer.alloc(0),mime,{'Content-Length':String(bytes.length)});
        return send(res,200,bytes,mime,{'Content-Length':String(bytes.length)});
      } catch{return send(res,404,{error:'NOT_FOUND'});}
    }
    if(!path.startsWith('/api/cms/workspace/'))return false;
    try {
      const token=tokenFrom(req),account=token&&await auth.authenticate(token);
      if(!account)return send(res,401,{error:'UNAUTHENTICATED'});
      const who=actor(account),op=path.slice('/api/cms/workspace/'.length);
      if(req.headers.origin&&req.headers.origin!==origin)return send(res,403,{error:'FORBIDDEN'});
      if(req.method==='GET') {
        const url=new URL(req.url,origin);
        const key=url.searchParams.get('key'),kind=url.searchParams.get('kind');
        if(op==='company-guidance-seed'){
          const seed=guidanceSeedFor(url.searchParams.get('name'));
          return send(res,200,seed);
        }
        if(op==='article-localizations'){
          const article=await newsroom.get(who,key);
          const translations={};
          for(const lang of ['en','es']){
            const embedded=article.metadata?.translations?.[lang];
            if(embedded){translations[lang]={...embedded,stale:embedded.sourceHash!==articleTranslationHash(article)};continue;}
            const legacy=localizeArticle(article,lang,await localizedArticleMap(newsroom,lang));
            if(legacy)translations[lang]={title:legacy.title,summary:legacy.summary,body:legacy.body,state:'ready',sourceHash:articleTranslationHash(article)};
          }
          return send(res,200,translations);
        }
        if(op==='commerce-report'){
          if(!['admin','publisher','editor'].includes(who.role))return send(res,403,{error:'FORBIDDEN'});
          const days=Number(url.searchParams.get('days')??30);
          if(![7,30,90].includes(days))return send(res,400,{error:'INVALID'});
          return send(res,200,commerce?await commerce.report(days):{totals:[],recent:[],enabled:false});
        }
        if(op==='dot-coverage'){
          if(!['admin','publisher','editor'].includes(who.role))return send(res,403,{error:'FORBIDDEN'});
          return send(res,200,await createDotCoverage(pool).latest());
        }
        if(op==='analytics'){
          if(!['admin','publisher','editor'].includes(who.role))return send(res,403,{error:'FORBIDDEN'});
          const days=Number(url.searchParams.get('days')??30);
          if(![7,30,90].includes(days))return send(res,400,{error:'INVALID'});
          return send(res,200,analytics?{enabled:true,...await analytics.report(days)}:{enabled:false});
        }
        const data=op==='press'?await press.dashboard(who):op==='articles'?await newsroom.list(who):op==='article'?await newsroom.workspaceArticle(who,key):
          op==='records'?await newsroom.records(who,kind,Number(url.searchParams.get('offset')??0)):op==='audit'?await newsroom.auditLog(who):
          op==='editorial-policy'?await newsroom.editorialPolicy(who):op==='dot-access'?await newsroom.dotConnectorStatus(who):op==='dot-image-test'?await newsroom.dotImageTestStatus(who):op==='grok-mcp'?await newsroom.grokMcpStatus(who):op==='discoveries'?await newsroom.discoveries(who):op==='tasks'?await newsroom.tasks(who):
          op==='proposals'?await newsroom.proposals(who):op==='accounts'?await newsroom.accounts(who):
          op==='history'?await newsroom.history(who,key):op==='operations'?await newsroom.operations(who):op==='company-directory'?companyDirectory:null;
        return data===null?send(res,404,{error:'NOT_FOUND'}):send(res,200,data);
      }
      if(req.method!=='POST')return send(res,405,{error:'METHOD'});
      if(req.headers.origin!==origin||!validCsrf(req.headers['x-csrf-token'],token))return send(res,403,{error:'CSRF'});
      const b=await jsonBody(req);
      let result;
      if(op==='dot-image-test'){
        result=await newsroom.setDotImageTestMode(who,b.enabled);
      }
      else if(op==='grok-mcp'){
        if(!['rotate-token','revoke-token','set-autonomous'].includes(b.action))throw new NewsroomError('INVALID');
        if(b.action==='rotate-token')result=await newsroom.rotateGrokMcpToken(who);
        else if(b.action==='revoke-token')result=await newsroom.revokeGrokMcpToken(who);
        else result=await newsroom.setGrokAutonomousPublish(who,b.enabled);
      }
      else if(op==='dot-access'){
        if(!['connect','revoke'].includes(b.action))throw new NewsroomError('INVALID');
        result=await newsroom.configureDotConnector(who,b.action==='revoke'?null:b.pair);
      }
      else if(op==='dot-run-task'){
        if(!['admin','publisher'].includes(who.role))throw new NewsroomError('FORBIDDEN');
        if(!/^[0-9]{1,20}$/.test(String(b.id)))throw new NewsroomError('INVALID');
        const config=workerOptionsFromEnv();
        const worker=createNewsroomWorker(pool,newsroom,config.options);
        await newsroom.auditTaskRun(who,String(b.id));
        const state=await worker.startOne(String(b.id),{allowDraft:config.ready});
        result={state};
      }
      else if(op==='company-guidance-import')result=await newsroom.importCompanyGuidance(who);
      else if(op==='press-contact')result=await press.contact(who,b.key,b.payload,b.revision??0);
      else if(op==='press-draft')result=await press.draft(who,b.contact,b.article);
      else if(op==='press-decision')result=await press.decision(who,b.key,b.decision);
      else if(op==='press-disable')result=await press.disable(who,b.key);
      else if(op==='create')result=await newsroom.create(who,b.article);
      else if(op==='edit')result=await newsroom.edit(who,b.slug,b.article,b.revision);
      else if(op==='delete-article')result=await newsroom.deleteArticle(who,b.slug,b.revision,b.confirm);
      else if(op==='delete-media'){
        result=await newsroom.deleteMedia(who,b.slug,b.revision,b.confirm);
        if(result.legacyFile&&mediaDir){
          const {unlink}=await import('node:fs/promises');
          try{await unlink(join(mediaDir,result.legacyFile.split('/').pop()));}
          catch(e){if(e.code!=='ENOENT')console.error('Legacy media cleanup failed:',e.code??'UNKNOWN');}
        }
        delete result.legacyFile;
      }
      else if(op==='action')result=await newsroom.action(who,b.slug,b.action,b.revision,b.detail??{});
      else if(op==='propose')result=await newsroom.propose(who,b.slug,b.article,b.revision,b.reason);
      else if(op==='decide')result=await newsroom.decideProposal(who,b.id,b.accept,b.notes,b.overrideReason);
      else if(op==='task-retry')result=await newsroom.retryTask(who,b.id);
      else if(op==='account-create')result=await newsroom.createAccount(who,b.login,b.password,b.role);
      else if(op==='account-update')result=await newsroom.updateAccount(who,b.id,b.role,b.disabled);
      else if(op==='company-import')result=await newsroom.importCompanyDirectory(who);
      else if(op==='collection-import')result=await newsroom.importEditorialCollection(who);
      else if(op==='localization-import')result=await newsroom.importEditorialLocalizations(who);
      else if(op==='console-enrich')result=await newsroom.enrichConsoleCatalog(who);
      else if(op==='console-media-import')result=await newsroom.importConsoleMedia(who);
      else if(op==='console-import')result=await newsroom.importConsoleCatalog(who);
      else if(op==='commerce-conversion'){
        if(!commerce||!['admin','publisher'].includes(who.role))return send(res,403,{error:'FORBIDDEN'});
        result=await commerce.conversion(who,b);
      }
      else if(op==='record')result=await newsroom.saveRecord(who,b.kind,b.slug,b.payload,b.revision??0,b.state??'draft');
      else if(op==='enqueue')result=await newsroom.enqueue(who,b.kind,b.key,b.payload);
      else if(op==='media-storage-test') {
        if(!['admin','publisher'].includes(who.role)||!mediaDir)return send(res,403,{error:'MEDIA_DISABLED'});
        try {result=await probeDatabaseMedia(pool);}
        catch(error){console.error('CMS media storage probe failed:',error.code??'UNKNOWN');
          return send(res,503,{error:'MEDIA_STORAGE_UNAVAILABLE',reason:error.code??'UNKNOWN'});}
      }
      else if(op==='upload-part'||op==='upload-finish') {
        if(!['admin','publisher'].includes(who.role)||!mediaDir)return send(res,403,{error:'MEDIA_DISABLED'});
        let cleanup;
        try {
          if(op==='upload-part'){
            if(typeof b.base64!=='string'||b.base64.length>Math.ceil(MEDIA_PART_BYTES/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(b.base64))throw new NewsroomError('INVALID');
            await storeDatabasePart(pool,who.id,b.id,b.index,Buffer.from(b.base64,'base64'));result={stored:true};
          } else {
            const upload=await readDatabaseParts(pool,who.id,b.id,b.count);cleanup=upload.cleanup;
            const bytes=upload.bytes;
            const ext=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'png':
              bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'jpg':
              bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'?'webp':null;
            if(!ext)throw new NewsroomError('INVALID');
            result={assetPath:await storeDatabaseMedia(pool,bytes,ext)};
          }
        } catch(error) {
          if(error instanceof NewsroomError||error.code==='INVALID_UPLOAD')throw new NewsroomError('INVALID');
          console.error('CMS media storage failed:',error.code??'UNKNOWN');
          return send(res,503,{error:'MEDIA_STORAGE_UNAVAILABLE'});
        } finally {if(cleanup)await cleanup().catch(()=>{});}
      }
      else if(op==='upload') {
        if(!['admin','publisher'].includes(who.role)||!mediaDir)return send(res,403,{error:'MEDIA_DISABLED'});
        if(typeof b.base64!=='string'||b.base64.length>4200000||!/^[A-Za-z0-9+/]+={0,2}$/.test(b.base64))throw new NewsroomError('INVALID');
        const bytes=Buffer.from(b.base64,'base64');
        const ext=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'png':
          bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'jpg':
          bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'?'webp':null;
        if(!ext||bytes.length>3*1024*1024)throw new NewsroomError('INVALID');
        try {
          let assetPath;
          try {assetPath=await storeEditorialMedia(mediaDir,bytes,ext);}
          catch(e){if(!['EACCES','EPERM','EROFS'].includes(e.code))throw e;assetPath=await storeDatabaseMedia(pool,bytes,ext);}
          result={assetPath};
        }
        catch(error) {
          // Log only the filesystem error code, without paths or request data.
          console.error('CMS media storage failed:',error.code??'UNKNOWN');
          return send(res,503,{error:'MEDIA_STORAGE_UNAVAILABLE'});
        }
      } else return send(res,404,{error:'NOT_FOUND'});
      return send(res,200,result);
    } catch(e) {
      const code=e instanceof NewsroomError?e.code:'UNAVAILABLE';
      return send(res,({INVALID:400,FORBIDDEN:403,NOT_FOUND:404,CONFLICT:409,SEPARATION:409,BLOCKED:422,TOO_LARGE:413})[code]??503,
        {error:code,...(e instanceof NewsroomError?{message:e.message}:{})},undefined,code==='TOO_LARGE'?{Connection:'close'}:{});
    }
  };
}
