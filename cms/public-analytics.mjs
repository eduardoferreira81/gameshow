import {createHmac} from 'node:crypto';
const locales=new Set(['pt-BR','en','es']);
const networks=new Set(['whatsapp','telegram','facebook','x','copy','native']);
const pathPattern=/^\/(?:[a-z0-9-]+\/)*$/;
export function validAnalyticsPath(path){
 return typeof path==='string'&&path.length<=240&&pathPattern.test(path)&&
  !/^\/(?:redacao|api|assets|cms-media|wp-content|homologacao|healthz)(?:\/|$)/.test(path);
}
export function classifyAgent(ua=''){
 const s=String(ua).slice(0,500);
 if(/bot|crawler|spider|slurp|headless|preview|curl|wget|monitor|lighthouse/i.test(s))return null;
 const device=/ipad|tablet|android(?!.*mobile)/i.test(s)?'tablet':/mobile|iphone|android/i.test(s)?'mobile':/windows|macintosh|linux|cros/i.test(s)?'desktop':'other';
 const browser=/edg\//i.test(s)?'Edge':/opr\/|opera/i.test(s)?'Opera':/firefox\//i.test(s)?'Firefox':/chrome\/|crios\//i.test(s)?'Chrome':/safari\//i.test(s)?'Safari':'Other';
 return {device,browser};
}
export function referrerHost(value,origin){
 try {const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&u.origin!==origin&&/^[a-z0-9.-]{1,190}$/.test(u.hostname)?u.hostname:'';}catch{return '';}
}
export function validateEvent(b){
 if(!b||!['view','share','engagement'].includes(b.type)||!validAnalyticsPath(b.path)||!locales.has(b.locale)||
  typeof b.session!=='string'||! /^[a-f0-9]{32}$/.test(b.session))return false;
 if(b.type==='share'&&!networks.has(b.detail))return false;
 if(b.type==='engagement'&&(!Number.isInteger(b.seconds)||b.seconds<1||b.seconds>1800))return false;
 return true;
}
export function createPublicAnalytics(pool,{siteId='gameshow',key,origin}={}){
 if(!pool||!Buffer.isBuffer(key)||key.length<32||!/^https:\/\/[^/]+$/.test(origin??''))return null;
 let nextPrune=0,minute=-1,total=0;
 const counts=new Map();
 return {
  origin,
  async collect(b,ua){
   if(!validateEvent(b))return false;
   const agent=classifyAgent(ua);if(!agent)return false;
   const hash=createHmac('sha256',key).update(siteId+'|'+b.session).digest('hex');
   const bucket=Math.floor(Date.now()/60000);
   if(bucket!==minute){minute=bucket;total=0;counts.clear();}
   const count=counts.get(hash)??0;
   if(total>=30000||count>=180||(!count&&counts.size>=10000))return false;
   total++;counts.set(hash,count+1);
   await pool.execute('INSERT INTO gs_public_analytics(site_id,event_type,page_path,locale,session_hash,referrer_host,device,browser,detail,seconds_spent) VALUES(?,?,?,?,?,?,?,?,?,?)',
    [siteId,b.type,b.path,b.locale,hash,b.type==='view'?referrerHost(b.referrer,origin):'',agent.device,agent.browser,b.type==='share'?b.detail:'',b.type==='engagement'?b.seconds:0]);
   if(Date.now()>nextPrune){
    nextPrune=Date.now()+86400000;
    await pool.execute('DELETE FROM gs_public_analytics WHERE site_id=? AND occurred_at<UTC_TIMESTAMP()-INTERVAL 90 DAY',[siteId]).catch(()=>{nextPrune=0;});
   }
   return true;
  },
  async report(days=30){
   if(![7,30,90].includes(days))throw Error('Período inválido.');
   const base=[siteId,days],where='site_id=? AND occurred_at>=UTC_TIMESTAMP()-INTERVAL ? DAY';
   const q=async sql=>(await pool.execute(sql,base))[0];
   const [totals,daily,pages,referrers,devices,browsers,langs,shares]=await Promise.all([
    q(`SELECT SUM(event_type='view') AS views,COUNT(DISTINCT CASE WHEN event_type='view' THEN session_hash END) AS sessions,SUM(event_type='share') AS shares,COALESCE(SUM(seconds_spent),0) AS seconds,MAX(CASE WHEN event_type='view' THEN occurred_at END) AS last_view_utc FROM gs_public_analytics WHERE ${where}`),
    q(`SELECT DATE_FORMAT(occurred_at,'%Y-%m-%d') AS day,SUM(event_type='view') AS views,COUNT(DISTINCT CASE WHEN event_type='view' THEN session_hash END) AS sessions FROM gs_public_analytics WHERE ${where} GROUP BY day ORDER BY day`),
    q(`SELECT page_path AS label,COUNT(*) AS total FROM gs_public_analytics WHERE ${where} AND event_type='view' GROUP BY page_path ORDER BY total DESC LIMIT 25`),
    ...[['referrer_host',"AND referrer_host<>''"],['device',''],['browser',''],['locale',''],['detail',"AND event_type='share'"]].map(([col,extra])=>
     q(`SELECT ${col} AS label,COUNT(*) AS total FROM gs_public_analytics WHERE ${where} AND event_type='${col==='detail'?'share':'view'}' ${extra} GROUP BY ${col} ORDER BY total DESC LIMIT 25`))
   ]);
   return {days,totals:totals[0],daily,pages,referrers,devices,browsers,locales:langs,shares};
  }
 };
}
