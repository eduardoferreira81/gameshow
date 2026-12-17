import { createHmac, timingSafeEqual } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { readFileSync } from 'node:fs';

const cookie = '__Host-gs-admin';
const tokenShape = /^[a-f0-9]{64}$/;
const payloadMax = 2048;

function session(req) {
  const candidates = (req.headers.cookie ?? '').split(';').map(v => v.trim()).filter(v => v.startsWith(cookie + '='));
  if (candidates.length !== 1) return null;
  const token = candidates[0].slice(cookie.length + 1);
  return tokenShape.test(token) ? token : null;
}

async function readJson(req, limit = payloadMax) {
  let bytes = 0;
  const chunks = [];
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > limit) throw new Error('body too large');
    chunks.push(chunk);
  }
  const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('bad request');
  return input;
}

export function createAdminBrowser({ auth, consoleEditorial = null, articleDesk = null, media = null, scheduler = null, navigation = null, origin, csrfKey, now = () => performance.now() }) {
  if (new URL(origin).origin !== origin || !origin.startsWith('https://') || !Buffer.isBuffer(csrfKey) || csrfKey.length < 32)
    throw new TypeError('Configuração de autenticação inválida');
  const csrf = token => createHmac('sha256', csrfKey).update(token).digest('hex');
  const cookieValue = (token, age) => `${cookie}=${token}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Strict`;
  const checkCsrf = (token, supplied) => typeof supplied === 'string' && tokenShape.test(supplied) &&
    timingSafeEqual(Buffer.from(supplied,'hex'),Buffer.from(csrf(token),'hex'));
  const panel = consoleEditorial && new Map([
    ['/admin/consoles/', ['text/html; charset=utf-8',readFileSync(new URL('./console-panel.html',import.meta.url))]],
    ['/admin/consoles/article-format.mjs', ['text/javascript; charset=utf-8',readFileSync(new URL('./article-format.mjs',import.meta.url))]],
    ['/admin/consoles/panel.js', ['text/javascript; charset=utf-8',readFileSync(new URL('./console-panel.js',import.meta.url))]],
  ]);
  let inflight = false, uploadInflight = false;
  let attempts = [];
  return async function admin(req, res, path) {
    const isConsole = Boolean(consoleEditorial && path==='/api/cms/consoles');
    const isNavigation = Boolean(navigation && path==='/api/cms/navigation');
    const isArticle = Boolean(articleDesk && path==='/api/cms/articles');
    const isMedia = Boolean(media && ['/api/cms/media','/api/cms/media/upload'].includes(path));
    const mediaImage=media&&/^\/api\/cms\/media\/([a-f0-9]{32})\/(full|thumb)\.webp$/u.exec(path);
    const staticPage = panel && panel.get(path);
    if (!isConsole && !isArticle && !isNavigation && !isMedia && !mediaImage && !staticPage && !path.startsWith('/api/cms/auth/')) return false;
    const privateHeaders = { 'Cache-Control':'no-store', 'X-Robots-Tag':'noindex, nofollow',
      'X-Content-Type-Options':'nosniff', 'X-Frame-Options':'DENY', 'Referrer-Policy':'no-referrer',
      'Content-Security-Policy':"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'" };
    const send = (status, value, more = {}) => {
      res.writeHead(status, {...privateHeaders,'Content-Type':'application/json; charset=utf-8',...more});
      res.end(JSON.stringify(value));
      return true;
    };
    if (staticPage) {
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(405,{error:'method'},{Allow:'GET, HEAD'});
      res.writeHead(200,{...privateHeaders,'Content-Type':staticPage[0]});
      res.end(req.method==='HEAD'?undefined:staticPage[1]);
      return true;
    }
    if(mediaImage){
      if(!['GET','HEAD'].includes(req.method))return send(405,{error:'method'},{Allow:'GET, HEAD'});
      const token=session(req);
      if(!token)return send(401,{error:'unauthenticated'});
      try{
        const image=await media.getPrivate(token,mediaImage[1],mediaImage[2]);
        if(!image)return send(404,{error:'not_found'});
        res.writeHead(200,{...privateHeaders,'Content-Type':image.contentType,'Content-Length':image.bytes.length});
        res.end(req.method==='HEAD'?undefined:image.bytes);
        return true;
      }catch(error){return send(error?.code==='FORBIDDEN'?403:503,{error:'media_unavailable'});}
    }
    if (isConsole || isArticle || isMedia || isNavigation) {
      if (req.method !== 'POST') return send(405,{error:'method'},{Allow:'POST'});
      if (req.headers.origin !== origin) return send(403,{error:'origin'});
      if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json')
        return send(415,{error:'content_type'});
      try {
        const token = session(req);
        if (!token || !await auth.authenticate(token)) return send(401,{error:'unauthenticated'});
        if (!checkCsrf(token, req.headers['x-csrf-token'])) return send(403,{error:'csrf'});
        if(path==='/api/cms/media/upload'){
          if(uploadInflight)return send(429,{error:'try_later'},{'Retry-After':'10'});
          uploadInflight=true;
          try{
            let upload;
            try{upload=await readJson(req,Math.ceil((4*1024*1024)/3)*4+8192);}
            catch{return send(400,{error:'invalid_input'});}
            const {encoded,...metadata}=upload;
            if(typeof encoded!=='string'||encoded.length>Math.ceil((4*1024*1024)/3)*4||
                !/^[A-Za-z0-9+/]+={0,2}$/u.test(encoded)||encoded.length%4!==0)
              return send(400,{error:'invalid_input'});
            return send(201,await media.upload(token,{...metadata,bytes:Buffer.from(encoded,'base64')}));
          }finally{uploadInflight=false;}
        }
        let body;
        try { body=await readJson(req,144*1024); } catch { return send(400,{error:'invalid_input'}); }
        const { action,slug,revision,payload,source }=body;
        let result;
        if(isNavigation){
          if(action==='get')result=await navigation.get(token);
          else if(action==='save')result=await navigation.save(token,revision,body.sections);
          else if(action==='restore')result=await navigation.restore(token,revision,source);
          else return send(400,{error:'invalid_input'});
        }else if(isMedia){
          if(action==='list')result=await media.list(token,{after:body.after,state:body.state});
          else if(action==='approve'||action==='retire')result=await media.moderate(token,body.id,action);
          else if(action==='remove')result=await media.remove(token,body.id);
          else return send(400,{error:'invalid_input'});
        }else if(isArticle) {
          if(action==='list')result=await articleDesk.list(token,{query:body.query,state:body.state,after:body.after,category:body.category,tag:body.tag});
          else if(action==='tags')result=await articleDesk.tags(token);
          else if(action==='create-tag')result=await articleDesk.createTag(token,slug,body.label);
          else if(action==='categories')result=await articleDesk.categories(token);
          else if(action==='create-category')result=await articleDesk.createCategory(token,slug,body.label);
          else if(action==='get')result=await articleDesk.get(token,slug);
          else if(action==='history')result=await articleDesk.history(token,slug);
          else if(scheduler&&action==='get-schedule')result={schedule:await scheduler.get(token,slug)};
          else if(scheduler&&action==='schedule-history')result=await scheduler.history(token,slug);
          else if(scheduler&&action==='schedule')result=await scheduler.schedule(token,slug,revision,{at:body.at,expectedVersion:body.version});
          else if(scheduler&&action==='cancel-schedule')result=await scheduler.cancel(token,slug,body.version);
          else if(action==='create')result=await articleDesk.create(token,slug,payload);
          else if(action==='update')result=await articleDesk.edit(token,slug,revision,payload);
          else if(action==='restore')result=await articleDesk.restore(token,slug,revision,body.from);
          else if(['submit','return','approve','publish','archive','reopen','correct','discard-correction'].includes(action))
            result=await articleDesk.transition(token,slug,revision,action);
          else return send(400,{error:'invalid_input'});
        } else switch(action) {
          case 'options': result={...await consoleEditorial.options(token),articleDesk:Boolean(articleDesk)}; break;
          case 'get': result=await consoleEditorial.get(token,slug); break;
          case 'create': result=await consoleEditorial.createDraft(token,slug,payload); break;
          case 'update': result=await consoleEditorial.updateDraft(token,slug,revision,payload); break;
          case 'add-citation': result=await consoleEditorial.addCitation(token,slug,revision,payload); break;
          case 'update-citation': result=await consoleEditorial.updateCitation(token,slug,revision,source,payload); break;
          case 'remove-citation': result=await consoleEditorial.removeCitation(token,slug,revision,source); break;
          case 'attach-image': result=await consoleEditorial.attachImage(token,slug,revision,payload); break;
          case 'add-specification': result=await consoleEditorial.addSpecification(token,slug,revision,payload); break;
          case 'submit': result=await consoleEditorial.submit(token,slug,revision); break;
          case 'return': result=await consoleEditorial.returnToDraft(token,slug,revision); break;
          case 'publish': result=await consoleEditorial.publish(token,slug,revision); break;
          case 'archive': result=await consoleEditorial.archive(token,slug,revision); break;
          default: return send(400,{error:'invalid_input'});
        }
        return result === null ? send(404,{error:'not_found'}) : send(200,result);
      } catch (error) {
        const allowed=new Map([['INVALID_INPUT',[400,'invalid_input']],['FORBIDDEN',[403,'forbidden']],
          ['NOT_FOUND',[404,'not_found']],['CONFLICT',[409,'conflict']]]);
        const [code,message]=allowed.get(error?.code)??[503,'temporarily_unavailable'];
        return send(code,{error:message});
      }
    }
    const action = path.slice('/api/cms/auth/'.length);
    const method = { login:'POST', session:'GET', logout:'POST' }[action];
    if (!['login','session','logout'].includes(action)) return send(404,{error:'not_found'});
    if (req.method !== method) return send(405,{error:'method'},{Allow:method});
    if (req.headers.origin && req.headers.origin !== origin || method === 'POST' && req.headers.origin !== origin)
      return send(403,{error:'origin'});
    try {
      if (action === 'login') {
        if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') return send(415,{error:'content_type'});
        attempts = attempts.filter(at => now() - at < 60_000);
        // Single-process staging quota deliberately ignores client-controlled forwarding headers.
        if (inflight || attempts.length >= 10) return send(429,{error:'try_later'},{'Retry-After':'60'});
        attempts.push(now());
        let body;
        try { body = await readJson(req); } catch { return send(400,{error:'invalid_input'}); }
        if (inflight) return send(429,{error:'try_later'},{'Retry-After':'60'});
        inflight = true;
        try {
          const result = await auth.login(body.username,body.password);
          if (!result) return send(401,{error:'invalid_credentials'});
          return send(200,{authenticated:true},{'Set-Cookie':cookieValue(result.token,result.ttlSeconds)});
        } finally { inflight = false; }
      }
      const token = session(req);
      const account = token && await auth.authenticate(token);
      if (!account) return send(401,{error:'unauthenticated'});
      if (action === 'session') return send(200,{role:account.role,csrf:csrf(token),...(media?{media:true}:{}),...(scheduler?{schedule:true}:{}),...(navigation&&account.role==='admin'?{navigation:true}:{})});
      const supplied = req.headers['x-csrf-token'];
      if (!checkCsrf(token,supplied)) return send(403,{error:'csrf'});
      await auth.logout(token);
      return send(200,{authenticated:false},{'Set-Cookie':cookieValue('',0)});
    } catch { return send(503,{error:'temporarily_unavailable'}); }
  };
}
