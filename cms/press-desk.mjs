import { createHash } from 'node:crypto';
import { publicUrl } from './newsroom.mjs';
const parse=v=>typeof v==='string'?JSON.parse(v):v;
const hash=s=>createHash('sha256').update(s).digest('hex');
export const email=s=>typeof s==='string'&&!/[\r\n]/.test(s)&&s.length<=254&&/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(s)?s.toLowerCase():null;
export function contactValid(c) {
  return !!(c&&typeof c.name==='string'&&c.name.trim()&&c.name.length<=120&&email(c.email)&&publicUrl(c.scopeUrl)&&
    publicUrl(c.contactSource)&&c.verified===true&&typeof c.autoSend==='boolean'&&['pt','en'].includes(c.language));
}
export function inScope(url,scope) {
  try{const a=new URL(url),b=new URL(scope),p=b.pathname.replace(/\/$/,'');
    return !!publicUrl(url)&&!!publicUrl(scope)&&a.origin===b.origin&&(a.pathname===p||a.pathname.startsWith(p+'/'));
  }catch{return false;}
}
export function requestMessage(contact,article,token) {
  const title=String(article.title).replace(/[\r\n]/g,' ').slice(0,200);
  const en=contact.language==='en';
  return {subject:(en?'Editorial image permission request':'Solicitação de autorização de imagens')+' ['+token+']',
    text:en?'Hello '+contact.name+',\n\nWe are the Gameshow editorial team preparing coverage of '+title+'. Could you confirm whether Gameshow may reproduce official cover art and screenshots on our editorial website, including pages with advertising? Please share the permitted assets, credits, restrictions and any expiry or embargo.\n\nThank you,\nGameshow editorial team':
    'Olá, equipe '+contact.name+',\n\nSomos a redação do Gameshow e estamos preparando uma matéria sobre '+title+'. Vocês podem confirmar se podemos reproduzir capas e capturas oficiais no portal editorial, inclusive em páginas com anúncios? Pedimos os arquivos autorizados, créditos, restrições e eventual prazo ou embargo.\n\nObrigado,\nEquipe editorial Gameshow'};
}
export function classifyReply(text) {
  const s=String(text??'').toLowerCase();
  if(/cannot grant|not permitted|not authorized|não autoriz|nao autoriz|não permit|nao permit|do not use/.test(s))return 'possible-refusal';
  if(/permission granted|you may use|authorized to use|autorizamos|está autorizado|esta autorizado/.test(s))return 'possible-permission';
  return 'unclear';
}
export function pressConfig(env=process.env) {
  return env.GAMESHOW_PRESS_ENABLED==='yes'&&env.GAMESHOW_RESEND_KEY&&email(env.GAMESHOW_PRESS_FROM)&&email(env.GAMESHOW_PRESS_INBOX)
    ?{key:env.GAMESHOW_RESEND_KEY,from:email(env.GAMESHOW_PRESS_FROM),inbox:email(env.GAMESHOW_PRESS_INBOX)}:null;
}
export function createPressDesk(pool) {
  const site='gameshow';
  async function list(prefix,c=pool) {
    const [rows]=await c.execute("SELECT slug,payload,revision FROM gs_newsroom_record WHERE site_id=? AND kind='settings' AND slug LIKE ? AND state='published' ORDER BY slug LIMIT 500",[site,prefix+'%']);
    return rows.map(r=>({...r,payload:parse(r.payload)}));
  }
  async function put(key,payload,revision,c=pool) {
    if(!revision){await c.execute("INSERT INTO gs_newsroom_record(site_id,kind,slug,payload,state) VALUES(?,'settings',?,?,'published')",[site,key,JSON.stringify(payload)]);return;}
    const [r]=await c.execute("UPDATE gs_newsroom_record SET payload=?,revision=revision+1 WHERE site_id=? AND kind='settings' AND slug=? AND revision=?",[JSON.stringify(payload),site,key,revision]);
    if(r.affectedRows!==1)throw Error('press_conflict');
  }
  async function log(actor,action,key) {
    await pool.execute('INSERT INTO gs_newsroom_audit(site_id,actor,action,target,detail) VALUES(?,?,?,?,?)',[site,actor,action,key,'{}']);
  }
  const human=a=>a&&['admin','publisher'].includes(a.role)&&/^\d+$/.test(String(a.id));
  function requireHuman(a){if(!human(a))throw Error('press_forbidden');}
  return {
    async dashboard(actor){requireHuman(actor);return {enabled:!!pressConfig(),contacts:await list('press-contact-'),requests:await list('press-request-')};},
    async contact(actor,key,p,revision=0) {
      requireHuman(actor);
      if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key)||key.length>75||!contactValid(p))throw Error('press_invalid');
      const data={name:p.name,email:email(p.email),scopeUrl:p.scopeUrl,contactSource:p.contactSource,verified:true,autoSend:p.autoSend,language:p.language};
      await put('press-contact-'+key,data,revision);await log('human:'+actor.id,'press:contact','press-contact-'+key);return {ok:true};
    },
    async draft(actor,contactKey,articleKey) {
      requireHuman(actor);
      const contact=(await list('press-contact-')).find(r=>r.slug===contactKey&&contactValid(r.payload));
      if(!contact||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(articleKey)||articleKey.length>120)throw Error('press_invalid');
      const [articles]=await pool.execute('SELECT slug,title FROM gs_article WHERE site_id=? AND slug=?',[site,articleKey]);
      if(!articles[0])throw Error('press_invalid');
      const token=hash(contact.slug+'|'+articleKey).slice(0,32),key='press-request-'+token;
      if((await list('press-request-')).some(r=>r.slug===key))throw Error('press_conflict');
      await put(key,{...requestMessage(contact.payload,articles[0],token),token,contact:contact.slug,recipient:contact.payload.email,article:articleKey,status:'draft',createdAt:new Date().toISOString()},0);
      await log('human:'+actor.id,'press:draft',key);return {ok:true};
    },
    async disable(actor,key) {
      requireHuman(actor);
      const row=(await list('press-contact-')).find(r=>r.slug===key);
      if(!row)throw Error('press_invalid');
      await put(key,{...row.payload,verified:false,autoSend:false},row.revision);
      await log('human:'+actor.id,'press:disable',key);return {ok:true};
    },
    async decision(actor,key,decision) {
      requireHuman(actor);
      if(!/^press-request-[a-f0-9]{32}$/.test(key)||!['approve','cancel'].includes(decision))throw Error('press_invalid');
      const row=(await list('press-request-')).find(r=>r.slug===key);
      if(!row||row.payload.status!=='draft')throw Error('press_conflict');
      await put(key,{...row.payload,status:decision==='approve'?'approved':'cancelled'},row.revision);
      await log('human:'+actor.id,'press:'+decision,key);return {ok:true};
    },
    async run(config=pressConfig(),transport=null) {
      const contacts=(await list('press-contact-')).filter(r=>contactValid(r.payload));
      const requests=await list('press-request-');
      const [articles]=await pool.execute("SELECT a.slug,a.title,m.metadata FROM gs_article a JOIN gs_newsroom_article m ON (a.site_id,a.slug)=(m.site_id,m.slug) WHERE a.site_id=? AND a.state IN ('draft','review','approved','published') ORDER BY a.updated_at DESC LIMIT 200",[site]);
      for(const article of articles) {
        const meta=parse(article.metadata);
        for(const contact of contacts) {
          if(!(meta?.mediaCandidates??[]).some(i=>inScope(i.pageUrl,contact.payload.scopeUrl)))continue;
          const token=hash(contact.slug+'|'+article.slug).slice(0,32),key='press-request-'+token;
          if(requests.some(r=>r.slug===key))continue;
          const msg=requestMessage(contact.payload,article,token);
          const p={...msg,token,contact:contact.slug,recipient:contact.payload.email,article:article.slug,status:contact.payload.autoSend?'approved':'draft',createdAt:new Date().toISOString()};
          try{await put(key,p,0);requests.push({slug:key,payload:p,revision:1});}catch(e){if(e.code!=='ER_DUP_ENTRY')throw e;}
        }
      }
      if(!config)return {queued:requests.length,sent:0};
      const api=transport??(async(path,options={})=>{
        const res=await fetch('https://api.resend.com'+path,{...options,headers:{Authorization:'Bearer '+config.key,'Content-Type':'application/json',...options.headers},signal:AbortSignal.timeout(15000)});
        if(!res.ok)throw Error('press_provider');return res.json();
      });
      let sent=0;
      for(const row of requests) {
        const p=row.payload;if(p.status!=='approved')continue;
        const contact=contacts.find(c=>c.slug===p.contact);
        if(!contact||contact.payload.email!==p.recipient)continue;
        // Claim before sending. An uncertain delivery needs human reconciliation.
        try{await put(row.slug,{...p,status:'sending'},row.revision);}catch{continue;}
        try{
          const result=await api('/emails',{method:'POST',headers:{'Idempotency-Key':'gameshow-press/'+p.token},body:JSON.stringify({from:config.from,to:[p.recipient],reply_to:config.inbox,subject:p.subject,text:p.text})});
          if(!result.id)throw Error('press_provider');
          await put(row.slug,{...p,status:'sent',providerId:result.id,sentAt:new Date().toISOString()},row.revision+1);sent++;
        }catch{await put(row.slug,{...p,status:'delivery-uncertain'},row.revision+1).catch(()=>{});}
      }
      const fresh=await list('press-request-');
      const pending=fresh.filter(r=>r.payload.status==='sent');
      if(pending.length){
        // Poll the provider inbox; do not trust email text as permission.
        let after=null;
        for(let page=0;page<10;page++){
          const data=await api('/emails/receiving?to='+encodeURIComponent(config.inbox)+'&limit=100'+(after?'&after='+encodeURIComponent(after):''));
          const rows=data.data??[];
          for(const item of rows){
            const match=pending.find(r=>String(item.subject??'').includes('['+r.payload.token+']'));
            if(!match||!item.id)continue;
            const mail=await api('/emails/receiving/'+encodeURIComponent(item.id)+'?html_format=cid');
            const sender=String(mail.from??'').match(/[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}/i)?.[0];
            if(email(sender)!==match.payload.recipient)continue;
            await put(match.slug,{...match.payload,status:'reply-review',reply:{id:mail.id,from:sender,subject:String(mail.subject??'').slice(0,300),text:String(mail.text??'').slice(0,100000),receivedAt:mail.created_at,classification:classifyReply(mail.text)}},match.revision).catch(()=>{});
            pending.splice(pending.indexOf(match),1);
          }
          if(!data.has_more||!rows.length||!pending.length)break;
          after=rows.at(-1).id;
        }
      }
      return {queued:requests.length,sent};
    }
  };
}
