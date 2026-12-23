import {randomBytes} from 'node:crypto';
import {blockReferences,validId} from '../editor/blocks.mjs';
import {activeOffer,offerKey,httpsUrl} from './editorial-commerce.mjs';
export async function commerceDestination(newsroom,offer,article){
 if(!newsroom||!offerKey(offer)||!validId(article))return null;
 const [record,a]=await Promise.all([newsroom.publicRecord('settings',offerKey(offer)),newsroom.publicGet(article)]);
 if(!a||!record||!activeOffer(record.payload)||!blockReferences(a.metadata?.document).offers.includes(offer))return null;
 return {url:httpsUrl(record.payload.url),offer:record.payload};
}
export function createCommerceTracking(pool,{siteId='gameshow',enabled=false}={}){
 return {
  async click(article,offer,payload){
   if(!enabled)return null;
   const id=randomBytes(16).toString('hex');
   await pool.execute('INSERT INTO gs_commerce_click(click_id,site_id,article_slug,offer_slug) VALUES(?,?,?,?)',[id,siteId,article,offer]);
   return id;
  },
  async report(days=30){
   if(![7,30,90].includes(days))throw Error('Período inválido.');
   const [rows]=await pool.execute('SELECT offer_slug,COUNT(*) clicks,COUNT(converted_at) conversions,currency,COALESCE(SUM(amount),0) revenue FROM gs_commerce_click WHERE site_id=? AND clicked_at>=UTC_TIMESTAMP()-INTERVAL ? DAY GROUP BY offer_slug,currency ORDER BY clicks DESC',[siteId,days]);
   const [recent]=await pool.execute('SELECT click_id,article_slug,offer_slug,clicked_at,converted_at,amount,currency FROM gs_commerce_click WHERE site_id=? AND clicked_at>=UTC_TIMESTAMP()-INTERVAL ? DAY ORDER BY clicked_at DESC LIMIT 100',[siteId,days]);
   return {totals:rows,recent,enabled};
  },
  async conversion(actor,{clickId,amount,currency,evidence}){
   if(!['admin','publisher'].includes(actor?.role)||!/^[a-f0-9]{32}$/.test(clickId??'')||
    typeof amount!=='number'||!Number.isFinite(amount)||amount<0||amount>1000000||
    !['BRL','USD','EUR'].includes(currency)||typeof evidence!=='string'||evidence.trim().length<8||evidence.length>1000)throw Error('Conversão inválida ou acesso negado.');
   const [r]=await pool.execute('UPDATE gs_commerce_click SET converted_at=UTC_TIMESTAMP(6),amount=?,currency=?,evidence=?,verified_by=? WHERE site_id=? AND click_id=? AND converted_at IS NULL',[amount,currency,evidence,String(actor.id),siteId,clickId]);
   if(r.affectedRows!==1)throw Error('Clique inexistente ou conversão já registrada.');
   return true;
  }
 };
}
