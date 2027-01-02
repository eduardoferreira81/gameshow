import {blockReferences,videoEmbed} from '../editor/blocks.mjs';
import {validOffer,activeOffer,validVideoRights,offerKey,videoKey} from './editorial-commerce.mjs';
import {policyKey,defaultPolicy,validEditorialPolicy,validDay,sourceDecision,permitsGrokAutonomousPublication} from './editorial-policy.mjs';
import platformTags from '../wp-content/themes/gameshow/design-system/platform-tags.js';
import {isSpecialFeature} from '../server/premium-editorial.mjs';
import componentCatalog from '../wp-content/themes/gameshow/design-system/component-catalog.js';
import componentSettings from '../wp-content/themes/gameshow/design-system/site-components.js';
import {mediaTypes} from './console-media.mjs';
import {conceptIds,previousConceptIds} from '../server/game-concept-definitions.mjs';
import {validateDocument,documentText} from '../editor/document.mjs';
import {editorialLocalizations} from './editorial-localizations.mjs';
import {sourceHash,articleTranslationHash} from './localized-content.mjs';
import siteMenu from '../wp-content/themes/gameshow/design-system/site-menu.js';
import consoleNavigation from '../catalog/console-navigation.cjs';
import enrichment from './console-preview-enrichment.json' with {type:'json'};
import { companyDirectory } from './company-directory.mjs';
import {companyNewsChannels,validNewsChannels} from './company-news-channels.mjs';
import { isEditorialAsset, editorialMedia, critics, companies, games, collectionArticles } from './editorial-collection.mjs';
import timeline from '../catalog/console-timeline.cjs';
import { consoleSeed } from './console-seed.mjs';
import {legacyCompanyTagColors,legacyGenericTagColors,neutralCompanyTagStyle} from './platform-tag-color-migration.mjs';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { hashAdminPassword } from './admin-auth.mjs';
import { validPolicy, coversMedia, activeMedia } from './media-rights.mjs';
import { validCompanyGuidance, guidanceSeedFor } from './company-media-guidance.mjs';
import {mediaGames} from './game-media.mjs';
import {articleReleaseEvents,mergeReleaseRecords,recoveryArticleSlugs} from './release-calendar.mjs';
import {articleWorkflow} from './article-workflow.mjs';
import {articleOrigin,articleSourceIndex,duplicateOrigin,sourceMatchesDay} from './article-origin.mjs';

export class NewsroomError extends Error {
  constructor(code,message=code) { super(message); this.code=code; }
}
const fail=(code,message)=>{throw new NewsroomError(code,message);};
const check=(condition,message)=>{if(!condition)fail('INVALID',message);};
const slug=s=>typeof s==='string' && s.length<=120 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
const text=(s,n,empty=false)=>typeof s==='string' && s.length<=n && (empty||s.trim().length>0);
function institutionalCopy(value,required=false) {
  check(value&&typeof value==='object'&&!Array.isArray(value),'Conteúdo institucional inválido.');
  const title=value.title??'',summary=value.summary??'',sections=value.sections??[];
  check(text(title,160,!required)&&text(summary,1000,!required)&&Array.isArray(sections)&&sections.length<=24,
    'Informe título, resumo e até 24 seções.');
  const normalized=sections.map(section=>{
    check(section&&typeof section==='object'&&!Array.isArray(section)&&text(section.heading,160)&&
      Array.isArray(section.paragraphs??[])&&(section.paragraphs??[]).length<=16&&
      (section.paragraphs??[]).every(p=>text(p,5000))&&Array.isArray(section.items??[])&&(section.items??[]).length<=24&&
      (section.items??[]).every(p=>text(p,1000)),'Confira títulos, parágrafos e listas das seções.');
    return {heading:section.heading,paragraphs:section.paragraphs??[],items:section.items??[]};
  });
  check(!required||normalized.length>0,'Uma página publicada precisa de ao menos uma seção.');
  return {title,summary,sections:normalized};
}
function institutionalPage(value,required=false) {
  const base=institutionalCopy(value,required),localizations=value.localizations??{};
  check(localizations&&typeof localizations==='object'&&!Array.isArray(localizations)&&
    Object.keys(localizations).every(locale=>['en','es'].includes(locale)),'Idiomas institucionais inválidos.');
  const result={...base,localizations:{}};
  for(const locale of ['en','es']) {
    const content=localizations[locale];
    check(!required||content,'A versão em inglês e espanhol é obrigatória antes da publicação.');
    if(content)result.localizations[locale]=institutionalCopy(content,required);
  }
  return result;
}
const types=['news','review','analysis','guide','release','hardware','retro','special'];
const facts=['rumor','confirmed','official','leak','denied','updated','investigating'];
const kinds=['source','media','event','release','console','game','profile','settings','curation','translation','institutional'];
const parse=v=>typeof v==='string'?JSON.parse(v):v;
const json=v=>JSON.stringify(v);
// Translations use a reserved settings namespace, compatible with existing MySQL schemas.
const translationPrefix='translation-v1-';
const dotConnectorKey='dot-connector-token-v1';
const dotImageTestKey='dot-image-test-v1';
const storedKind=kind=>['translation','institutional'].includes(kind)?'settings':kind;
const institutionalPrefix='institutional-v1-';
const storedKey=(kind,key)=>kind==='translation'?translationPrefix+createHash('sha256').update(key).digest('hex'):
  kind==='institutional'?institutionalPrefix+createHash('sha256').update(key).digest('hex'):key;
const recordScope=kind=>kind==='translation'?\" AND slug LIKE 'translation-v1-%'\":
  kind==='institutional'?\" AND slug LIKE 'institutional-v1-%'\":
  kind==='settings'?\" AND slug NOT LIKE 'translation-v1-%' AND slug NOT LIKE 'institutional-v1-%' AND slug NOT IN ('dot-connector-token-v1','dot-image-test-v1')\":'';
function logicalRecord(kind,row){
  const payload=parse(row.payload);
  if(kind==='institutional'){
    const originalSlug=payload._institutionalSlug;
    delete payload._institutionalSlug;
    return {...row,slug:originalSlug??row.slug,payload};
  }
  return {...row,slug:kind==='translation'?payload.locale+'-'+payload.articleSlug:row.slug,payload};
}
export const fingerprint=s=>createHash('sha256').update(s).digest('hex');
export function publicUrl(value) {
  try {const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&
    !/^(localhost|[\d.]+|\[.*\]|.*\.local|.*\.internal)$/i.test(u.hostname)?u.href:null;} catch{return null;}
}
function metadata(input={}) {
  check(input && typeof input==='object'&&!Array.isArray(input),'Metadados inválidos.');
  const sources=input.sources??[];
  check(Array.isArray(sources)&&sources.length<=30,'Fontes inválidas.');
  const normalized=sources.map(s=>{
    check(s && publicUrl(s.url)&&text(s.name,180)&&['primary','secondary','discovery','licensed'].includes(s.kind)&&text(s.evidence??'',1500,true),'Fonte inválida.');
    return {url:publicUrl(s.url),name:s.name,kind:s.kind,evidence:s.evidence??'',author:String(s.author??'').slice(0,180),
      publishedOn:String(s.publishedOn??'').slice(0,32),checkedAt:String(s.checkedAt??'').slice(0,32),...(s.independenceGroup?{independenceGroup:String(s.independenceGroup).slice(0,120)}:{})};
  });
  const editorialDate=input.editorialDate??'';
  check(!editorialDate||validDay(editorialDate)&&editorialDate<=new Date().toISOString().slice(0,10)&&
    normalized.some(s=>s.publishedOn.slice(0,10)===editorialDate||sourceMatchesDay(s.publishedOn,editorialDate)),'Data editorial exige uma data original documentada.');
  const originUrl=input.originUrl??'';
  check(typeof originUrl==='string'&&(!originUrl||publicUrl(originUrl)),'URL da origem editorial inválida.');
  const origin=articleOrigin({sources:normalized,editorialDate,originUrl});
  check(!originUrl||origin?.basis==='declared','A origem editorial deve corresponder a uma fonte primária ou secundária citada, com evidência e data editorial compatível.');
  const refs=input.related??[];
  check(Array.isArray(refs)&&refs.length<=30&&refs.every(slug),'Relações inválidas.');
  const media=input.media===''?null:(input.media??null);
  check(media===null||slug(media),'Mídia inválida.');
  const mediaLayout=input.mediaLayout??'auto';
  check(['auto','cover','gallery','inline'].includes(mediaLayout),'Formato de mídia inválido.');
  const mediaItems=input.mediaItems??[];
  check(Array.isArray(mediaItems)&&mediaItems.length<=12&&mediaItems.every(v=>v&&slug(v.media)&&
    (v.after==null||Number.isSafeInteger(v.after)&&v.after>=0&&v.after<500)&&
    text(v.caption??'',500,true)&&text(v.alt??'',220,true))&&
    new Set(mediaItems.map(v=>v.media)).size===mediaItems.length,'Galeria inválida.');
  let document=null;
  if(input.document!=null){
    try{document=validateDocument(input.document).document;}catch(e){fail('INVALID',e.message);}
    const ids=[...validateDocument(document).images,...blockReferences(document).media];
    check(ids.every(id=>mediaItems.some(v=>v.media===id)),'Imagem do documento sem vínculo editorial.');
  }
  const releaseEvents=input.releaseEvents??[];
  check(Array.isArray(releaseEvents)&&releaseEvents.length<=20&&releaseEvents.every(e=>e&&slug(e.key)&&text(e.title,200)&&
    typeof e.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&Number.isFinite(Date.parse(e.date))&&
    new Date(e.date).toISOString().slice(0,10)===e.date&&['confirmed','rumor'].includes(e.status)&&
    Array.isArray(e.platforms??[])&&(e.platforms??[]).length<=20&&(e.platforms??[]).every(p=>text(p,80))&&
    (!e.sourceUrl||publicUrl(e.sourceUrl))&&(!e.gameSlug||slug(e.gameSlug))&&text(e.region??'',80,true)),'Lançamento inválido.');
  const score=input.score??null;
  check(score===null||typeof score==='number'&&Number.isFinite(score)&&score>=0&&score<=10,'Nota inválida.');
  const candidates=input.mediaCandidates??[];
  check(Array.isArray(candidates)&&candidates.length<=24&&candidates.every(v=>v&&publicUrl(v.url)&&publicUrl(v.pageUrl)&&text(v.alt??'',220,true)&&
    (v.width===undefined||Number.isInteger(v.width)&&v.width>0&&v.width<=100000)&&(v.height===undefined||Number.isInteger(v.height)&&v.height>0&&v.height<=100000)),'Candidatos de mídia inválidos.');
  const headline=input.headline??'',coverFocus=input.coverFocus??'center';
  check(typeof headline==='string'&&headline.length<=140,'Título de chamada inválido.');
  check(['center','top','bottom','left','right'].includes(coverFocus),'Posição de capa inválida.');
  check(input.specialFeature===undefined||typeof input.specialFeature==='boolean','Especial inválido.');
  const result={...(headline.trim()?{headline:headline.trim()}:{}),coverFocus,...(input.specialFeature===undefined?{}:{specialFeature:input.specialFeature}),...(input.releaseRecoveryDismissed===true?{releaseRecoveryDismissed:true}:{}),...(document?{document}:{}),...(editorialDate?{editorialDate}:{}),...(originUrl?{originUrl:origin.url}:{}),...(origin?{origin}:{}),sources:normalized,mediaCandidates:candidates.map(v=>({url:v.url,pageUrl:v.pageUrl,alt:v.alt??'',...(v.width?{width:v.width}:{}),...(v.height?{height:v.height}:{}),...(slug(v.mediaSlug)?{mediaSlug:v.mediaSlug}:{}),...(typeof v.assetPath==='string'&&v.assetPath.startsWith('/cms-media/')?{assetPath:v.assetPath}:{}),...(Number.isSafeInteger(v.sizeBytes)&&v.sizeBytes>0?{sizeBytes:v.sizeBytes}:{}),rights:v.rights==='verified'?'verified':'unverified'})),media,mediaLayout,mediaItems:mediaItems.map(v=>({media:v.media,after:v.after??null,caption:v.caption??'',alt:v.alt??''})),releaseEvents:releaseEvents.map(e=>({key:e.key,title:e.title,date:e.date,status:e.status,platforms:e.platforms??[],sourceUrl:e.sourceUrl??'',gameSlug:e.gameSlug??'',region:e.region??''})),related:refs,score};
  for(const key of ['platformSlugs','tagSlugs']) {
    const a=input[key]??[];check(Array.isArray(a)&&a.length<=30&&a.every(slug)&&new Set(a).size===a.length,'Tags inválidas.');result[key]=a;
  }
  for(const key of ['platforms','tags']) {
    const a=input[key]??[];
    check(Array.isArray(a)&&a.length<=30&&a.every(v=>text(v,80)),'Lista inválida.');
    result[key]=a;
  }
  for(const key of ['profile','event','game','console','evaluation','seoTitle','seoDescription','correction']) {
    const v=input[key]??'';check(text(v,1000,true),'Campo inválido.');result[key]=v;
  }
  if(input.translations!==undefined){
    const t=input.translations;
    check(t&&typeof t==='object'&&!Array.isArray(t)&&Object.keys(t).every(k=>['en','es'].includes(k)),'Idiomas inválidos.');
    result.translations={};
    for(const [lang,v] of Object.entries(t)){
      check(v&&text(v.title??'',200,true)&&text(v.summary??'',1200,true)&&text(v.body??'',50000,true)&&
        ['draft','ready'].includes(v.state??'draft')&&
        (v.sourceHash===undefined||/^[a-f0-9]{64}$/.test(v.sourceHash)),'Tradução inválida.');
      if(v.state==='ready')check(text(v.title,200)&&text(v.summary,1200)&&text(v.body,50000),'Tradução pronta exige título, resumo e texto.');
      result.translations[lang]={title:v.title??'',summary:v.summary??'',body:v.body??'',state:v.state??'draft',
        ...(v.sourceHash?{sourceHash:v.sourceHash}:{}),...(v.confirmSource===true?{confirmSource:true}:{})};
    }
  }
  return result;
}
function articleInput(input) {
  check(input&&slug(input.slug)&&text(input.title,200)&&text(input.summary??'',600,true)&&text(input.body,50000),'Matéria inválida.');
  check(types.includes(input.type)&&facts.includes(input.factState),'Classificação inválida.');
  const result={slug:input.slug,title:input.title.trim(),summary:(input.summary??'').trim(),body:input.body,
    type:input.type,factState:input.factState,metadata:metadata(input.metadata)};
  if(result.metadata.document)check(documentText(result.metadata.document)===result.body,'Texto e documento divergentes.');
  for(const v of Object.values(result.metadata.translations??{})){
    if(v.confirmSource||!v.sourceHash)v.sourceHash=articleTranslationHash(result);
    delete v.confirmSource;
  }
  return result;
}
function actorName(actor) {
  if(!actor||!['admin','publisher','editor','contributor','agent'].includes(actor.role)||!text(actor.id,100))
    fail('FORBIDDEN');
  return actor.role+':'+actor.id;
}
function human(actor) {actorName(actor);if(actor.role!=='admin'&&actor.role!=='publisher')fail('FORBIDDEN','Aprovação exclusiva do editor-chefe.');}
function writer(actor) {actorName(actor);if(actor.role==='agent'&&!['writer','grok'].includes(actor.id))fail('FORBIDDEN');}
function revision(n) {check(Number.isSafeInteger(n)&&n>=1&&n<4294967294,'Revisão inválida.');}

export function createNewsroom(pool,{siteId='gameshow'}={}) {
  check(pool&&typeof pool.getConnection==='function'&&slug(siteId)&&siteId.length<=63,'Configuração inválida.');
  async function transaction(fn) {
    const c=await pool.getConnection();
    try {await c.beginTransaction();const result=await fn(c);await c.commit();return result;}
    catch(e){await c.rollback().catch(()=>{});throw e;} finally{c.release();}
  }
  async function audit(c,actor,action,target,detail={}) {
    await c.execute('INSERT INTO gs_newsroom_audit(site_id,actor,action,target,detail) VALUES(?,?,?,?,?)',
      [siteId,actorName(actor),action,target,json(detail)]);
  }
  async function snapshot(c,slugValue,rev,value) {
    await c.execute('INSERT INTO gs_newsroom_revision(site_id,slug,revision,snapshot) VALUES(?,?,?,?)',
      [siteId,slugValue,rev,json(value)]);
  }
  async function load(c,key,lock=false) {
    check(slug(key),'Slug inválido.');
    const [rows]=await c.execute(`SELECT a.*,(SELECT MIN(au.occurred_at) FROM gs_newsroom_audit au WHERE au.site_id=a.site_id AND au.target=a.slug AND au.action='create') AS created_at,m.author_id,m.actor_kind,m.content_type,m.fact_state,m.metadata,m.review,m.approved_revision,m.scheduled_at
      FROM gs_article a JOIN gs_newsroom_article m ON (a.site_id,a.slug)=(m.site_id,m.slug)
      WHERE a.site_id=? AND a.slug=?`+(lock?' FOR UPDATE':''),[siteId,key]);
    if(!rows[0])fail('NOT_FOUND');
    const r=rows[0];return {...r,metadata:parse(r.metadata),review:parse(r.review),type:r.content_type,factState:r.fact_state};
  }
  function sameRevision(r,n) {revision(n);if(Number(r.revision)!==n)fail('CONFLICT','A matéria mudou. Recarregue.');}
  function editable(r,actor) {
    writer(actor);
    if(actor.role==='agent' && r.actor_kind!=='agent')fail('FORBIDDEN');
    if(actor.role==='contributor'&&String(r.author_id)!==actor.id)fail('FORBIDDEN');
  }
  async function imageTestMode(c) {
    const [rows]=await c.execute("SELECT payload FROM gs_newsroom_record WHERE site_id=? AND kind='settings' AND slug=? AND state='published'",[siteId,dotImageTestKey]);
    return !!rows[0] && parse(rows[0].payload)?.enabled===true;
  }
  async function publicationChecks(c,r,{skipImageRights=false}={}) {
    const sources=r.metadata.sources.filter(s=>s.evidence.trim());
    const corroboration=sourceDecision(sources.map(s=>({...s,independent:!!s.independenceGroup})));
    if(!corroboration.accepted &&
      !(['rumor','leak','denied'].includes(r.factState)&&sources.some(s=>s.kind==='secondary')))
      fail('BLOCKED','Falta fonte primária ou corroboração independente documentada.');
    if(r.type==='review'&&(r.metadata.score===null||!r.metadata.evaluation.trim()))
      fail('BLOCKED','Review exige nota e avaliação documentada.');
    const mediaIds=[...new Set([r.metadata.media,...(r.metadata.mediaItems??[]).map(v=>v.media),...blockReferences(r.metadata.document).media].filter(Boolean))];
    if(!mediaIds.length&&!skipImageRights)fail('BLOCKED','Toda matéria exige uma imagem com autorização verificada.');
    const articlePlatforms=new Set(r.metadata.platformSlugs??[]);
    if(!articlePlatforms.size&&slug(r.metadata.console))articlePlatforms.add(r.metadata.console);
    if(!articlePlatforms.size&&((r.metadata.platforms??[]).length||r.metadata.console)){
      const names=new Set([...(r.metadata.platforms??[]),r.metadata.console].filter(Boolean).map(v=>String(v).trim().toLocaleLowerCase('pt-BR')));
      const [platformRows]=await c.execute("SELECT slug,payload FROM gs_newsroom_record WHERE site_id=? AND kind='console' AND state='published'",[siteId]);
      for(const row of platformRows){const platformPayload=parse(row.payload);if(names.has(row.slug.toLocaleLowerCase('pt-BR'))||names.has(String(platformPayload.title??'').trim().toLocaleLowerCase('pt-BR')))articlePlatforms.add(row.slug);}
    }
    for(const id of mediaIds) {
      const [rows]=await c.execute("SELECT payload FROM gs_newsroom_record WHERE site_id=? AND kind='media' AND slug=? AND state='published'",[siteId,id]);
      const m=rows[0]&&parse(rows[0].payload);
      if(!skipImageRights&&!await activeMedia(c,siteId,m))fail('BLOCKED','Mídia sem autorização vigente verificada.');
      if(m?.platformSlug&&!articlePlatforms.size)
        fail('BLOCKED','Marque a plataforma da matéria ou use uma imagem geral sem versão específica.');
      if(m?.platformSlug&&articlePlatforms.size&&!articlePlatforms.has(m.platformSlug))
        fail('BLOCKED','Imagem de plataforma incompatível com as plataformas marcadas na matéria.');
    }
    const refs=blockReferences(r.metadata.document);
    for(const id of refs.offers){
      const [rows]=await c.execute("SELECT payload FROM gs_newsroom_record WHERE site_id=? AND kind='settings' AND slug=? AND state='published'",[siteId,offerKey(id)]);
      if(!rows[0]||!activeOffer(parse(rows[0].payload)))fail('BLOCKED','Oferta ausente ou vencida.');
    }
    for(const block of r.metadata.document?.content??[]){
      if(block.type!=='editorialBlock'||block.attrs.kind!=='video')continue;
      const {rights:id,url}=block.attrs.data;
      const [rows]=await c.execute("SELECT payload FROM gs_newsroom_record WHERE site_id=? AND kind='settings' AND slug=? AND state='published'",[siteId,videoKey(id)]);
      const rights=rows[0]&&parse(rows[0].payload);
      if(!validVideoRights(rights)||videoEmbed(rights.url)!==videoEmbed(url))fail('BLOCKED','Vídeo sem permissão de incorporação correspondente.');
    }
    for(const id of refs.articles){
      if(id===r.slug)fail('BLOCKED','Matéria relacionada não pode apontar para si própria.');
      const [rows]=await c.execute("SELECT slug FROM gs_article WHERE site_id=? AND slug=? AND state='published'",[siteId,id]);
      if(!rows[0])fail('BLOCKED','Matéria relacionada ainda não publicada.');
    }
    if(!r.review?.passed)fail('BLOCKED','Antes de aprovar, registre um parecer positivo em “Registrar parecer”.');
  }
  async function checkDotArticle(c,r,policyRevision) {
    check(Number.isSafeInteger(policyRevision)&&policyRevision>=1,'Versão da política obrigatória.');
    const [rows]=await c.execute("SELECT payload,revision FROM gs_newsroom_record WHERE site_id=? AND kind='settings' AND slug=? AND state='published' FOR UPDATE",[siteId,policyKey]);
    if(!rows[0]||Number(rows[0].revision)!==policyRevision)fail('CONFLICT','Política editorial atualizada ou indisponível.');
    const policy=parse(rows[0].payload);
    if(!validEditorialPolicy(policy))fail('BLOCKED','Política editorial inválida.');
    const testMode=await imageTestMode(c);
    if(testMode&&!r.metadata.media&&!r.metadata.mediaCandidates.length)fail('BLOCKED','Indique uma imagem candidata para o teste.');
    if(!r.metadata.media&&!testMode)fail('BLOCKED','Capa autorizada obrigatória.');
    const [covers]=await c.execute("SELECT payload FROM gs_newsroom_record WHERE site_id=? AND kind='media' AND slug=? AND state='published'",[siteId,r.metadata.media]);
    const cover=covers[0]&&parse(covers[0].payload);
    if(testMode&&r.metadata.media){
      const [pending]=await c.execute("SELECT payload FROM gs_newsroom_record WHERE site_id=? AND kind='media' AND slug=? AND state IN ('draft','published')",[siteId,r.metadata.media]);
      if(!pending[0])fail('BLOCKED','A imagem de teste deve existir na biblioteca.');
    }
    if(!testMode&&(!cover?.policyId||!text(cover.credit??'',500)||!await activeMedia(c,siteId,cover)))
      fail('BLOCKED','Capa exige crédito e autorização vigente para uso editorial com publicidade.');
    if(!r.metadata.editorialDate)fail('BLOCKED','Data editorial original verificável obrigatória.');
    const sources=r.metadata.sources.filter(s=>s.evidence.trim()).map(s=>({...s,independent:!!s.independenceGroup}));
    if(!sourceDecision(sources,policy.minSecondarySources).accepted)fail('BLOCKED','Fonte oficial ou corroboração independente insuficiente.');
    await publicationChecks(c,{...r,review:{passed:true}},{skipImageRights:testMode});
  }
  // The existing locked policy row serializes DOT writes; the conflict check also covers
  // human/legacy articles and all retained states. No worker configuration or publication path changes.
  async function checkDotOrigin(c,a) {
    const origin=a.metadata.origin;
    if(!origin||!['declared','inferred'].includes(origin.basis)||!origin.date||!['news','release'].includes(a.type))return;
    const [rows]=await c.execute(`SELECT a.slug,a.state,m.content_type,
      JSON_EXTRACT(m.metadata,'$.sources') AS source_index,
      JSON_UNQUOTE(JSON_EXTRACT(m.metadata,'$.editorialDate')) AS editorial_date,
      JSON_UNQUOTE(JSON_EXTRACT(m.metadata,'$.originUrl')) AS origin_url
      FROM gs_article a JOIN gs_newsroom_article m ON (a.site_id,a.slug)=(m.site_id,m.slug)
      WHERE a.site_id=? AND a.slug<>? AND m.content_type IN ('news','release')
      AND (JSON_EXTRACT(m.metadata,'$.origin.urlHash') IS NULL OR JSON_UNQUOTE(JSON_EXTRACT(m.metadata,'$.origin.urlHash'))=?)`,
      [siteId,a.slug,origin.urlHash]);
    const prior=rows.map(row=>({slug:row.slug,state:row.state,type:row.content_type,origin:articleOrigin({sources:parse(row.source_index)??[],editorialDate:row.editorial_date??'',originUrl:row.origin_url??''})}));
    const match=duplicateOrigin({slug:a.slug,type:a.type,origin},prior);
    if(match)fail('CONFLICT','Origem editorial já coberta pela matéria '+match.slug+' ('+match.state+'), em '+origin.date+'.');
  }
  async function checkDotOwnership(c,key,expected='agent:writer') {
    const [created]=await c.execute("SELECT actor,detail FROM gs_newsroom_audit WHERE site_id=? AND target=? AND action='create' ORDER BY id DESC LIMIT 1",[siteId,key]);
    if(created[0]?.actor!==expected||parse(created[0]?.detail)?.connector!==true)
      fail('FORBIDDEN','O conector só pode alterar seus próprios rascunhos.');
  }
  // Human account IDs remain stable when their role changes.
  const identity=actor=>actor.role==='agent'?'agent:'+actor.id:'human:'+actor.id;
  const storedIdentity=value=>{
    if(typeof value!=='string')return null;
    const match=/^(admin|publisher|editor|contributor|agent):(.+)$/.exec(value);
    return match?(match[1]==='agent'?'agent:':'human:')+match[2]:null;
  };
  async function authors(c,r) {
    const ids=new Set(r.author_id!=null?['human:'+String(r.author_id)]:[]);
    if(r.actor_kind==='agent')ids.add('agent:writer');
    const [rows]=await c.execute('SELECT snapshot FROM gs_newsroom_revision WHERE site_id=? AND slug=?',[siteId,r.slug]);
    for(const row of rows) {
      const snap=parse(row.snapshot);
      if(snap?.state==='draft'&&!snap.action) {
        const id=storedIdentity(snap.actor);if(id)ids.add(id);
      }
    }
    return ids;
  }
  function separation(actor,conflict,reason) {
    if(!conflict)return null;
    if(actor.role!=='admin')fail('FORBIDDEN','A autoria exige uma pessoa diferente nesta etapa.');
    if(typeof reason!=='string'||reason.trim().length<12||reason.length>1000)
      fail('SEPARATION','Esta etapa exige uma pessoa independente. O administrador pode registrar uma exceção justificada.');
    return reason.trim();
  }
  function accountAdmin(actor) {actorName(actor);if(actor.role!=='admin')fail('FORBIDDEN');}
  return {
    siteId,
    async accounts(actor) {
      accountAdmin(actor);
      const [rows]=await pool.execute('SELECT id,login_name,role,disabled_at FROM gs_admin_account WHERE site_id=? ORDER BY login_name',[siteId]);
      return rows;
    },
    async createAccount(actor,login,password,role) {
      accountAdmin(actor);
      check(typeof login==='string'&&/^[a-z0-9][a-z0-9._-]{2,63}$/.test(login)&&['admin','publisher','editor','contributor'].includes(role)&&
        typeof password==='string'&&password.length>=12&&Buffer.byteLength(password)<=256,'Conta inválida. Senha mínima de 12 caracteres.');
      const hash=await hashAdminPassword(password);
      return transaction(async c=>{
        try {await c.execute('INSERT INTO gs_admin_account(site_id,login_name,password_hash,role) VALUES(?,?,?,?)',[siteId,login,hash,role]);}
        catch(e){if(e.code==='ER_DUP_ENTRY')fail('CONFLICT','Usuário já existe.');throw e;}
        await audit(c,actor,'account-created',login,{role});return {login,role};
      });
    },
    async updateAccount(actor,id,role,disabled) {
      accountAdmin(actor);
      check(/^[0-9]{1,20}$/.test(String(id))&&['admin','publisher','editor','contributor'].includes(role)&&typeof disabled==='boolean','Conta inválida.');
      if(String(id)===actor.id)fail('FORBIDDEN','Use outra conta administrativa para alterar seu acesso.');
      return transaction(async c=>{
        const [rows]=await c.execute('SELECT id,login_name FROM gs_admin_account WHERE site_id=? AND id=? FOR UPDATE',[siteId,id]);
        if(!rows[0])fail('NOT_FOUND');
        await c.execute('UPDATE gs_admin_account SET role=?,disabled_at=IF(?,UTC_TIMESTAMP(6),NULL) WHERE site_id=? AND id=?',[role,disabled,siteId,id]);
        await c.execute('DELETE FROM gs_admin_session WHERE account_id=?',[id]);
        await audit(c,actor,'account-updated',rows[0].login_name,{role,disabled});return {updated:true};
      });
    },
    async create(actor,input) {
      writer(actor);const a=articleInput(input);
      return transaction(async c=>{
        try {
          await c.execute('INSERT INTO gs_article(site_id,slug,title,summary,body) VALUES(?,?,?,?,?)',[siteId,a.slug,a.title,a.summary,a.body]);
          await c.execute('INSERT INTO gs_newsroom_article(site_id,slug,author_id,actor_kind,content_type,fact_state,metadata) VALUES(?,?,?,?,?,?,?)',
            [siteId,a.slug,actor.role==='agent'?null:actor.id,actor.role==='agent'?'agent':'human',a.type,a.factState,json(a.metadata)]);
        } catch(e){if(e.code==='ER_DUP_ENTRY')fail('CONFLICT','Slug já utilizado.');throw e;}
        await snapshot(c,a.slug,1,{...a,state:'draft',actor:actorName(actor)});
        await audit(c,actor,'create',a.slug);
        return {slug:a.slug,revision:1,state:'draft'};
      });
    },
    async dotCreate(input,policyRevision,botId='writer') {
      check(['writer','grok'].includes(botId),'Identidade do conector inválida.');
      const actor={role:'agent',id:botId},a=articleInput(input);
      a.metadata.mediaCandidates=a.metadata.mediaCandidates.map(v=>({...v,rights:'unverified'}));
      return transaction(async c=>{
        await checkDotArticle(c,a,policyRevision);
        await checkDotOrigin(c,a);
        try {
          await c.execute('INSERT INTO gs_article(site_id,slug,title,summary,body) VALUES(?,?,?,?,?)',[siteId,a.slug,a.title,a.summary,a.body]);
          await c.execute('INSERT INTO gs_newsroom_article(site_id,slug,author_id,actor_kind,content_type,fact_state,metadata) VALUES(?,?,?,?,?,?,?)',
            [siteId,a.slug,null,'agent',a.type,a.factState,json(a.metadata)]);
        } catch(e){if(e.code==='ER_DUP_ENTRY')fail('CONFLICT','Slug já utilizado.');throw e;}
        await snapshot(c,a.slug,1,{...a,state:'draft',actor:actorName(actor)});
        await audit(c,actor,'create',a.slug,{policyRevision,connector:true});
        return {slug:a.slug,revision:1,state:'draft'};
      });
    },
    async dotEdit(key,input,n,policyRevision,botId='writer') {
      check(['writer','grok'].includes(botId),'Identidade do conector inválida.');
      const actor={role:'agent',id:botId},a=articleInput({...input,slug:key});revision(n);
      a.metadata.mediaCandidates=a.metadata.mediaCandidates.map(v=>({...v,rights:'unverified'}));
      return transaction(async c=>{
        const r=await load(c,key,true);editable(r,actor);sameRevision(r,n);
        if(r.state!=='draft')fail('CONFLICT','Somente rascunhos podem ser editados.');
        await checkDotOwnership(c,key,'agent:'+botId);await checkDotArticle(c,a,policyRevision);
        const priorOrigin=articleOrigin(r.metadata),nextOrigin=a.metadata.origin;
        if(priorOrigin?.urlHash!==nextOrigin?.urlHash||priorOrigin?.date!==nextOrigin?.date||priorOrigin?.basis!==nextOrigin?.basis)await checkDotOrigin(c,a);
        await c.execute('UPDATE gs_article SET title=?,summary=?,body=?,revision=revision+1 WHERE site_id=? AND slug=?',[a.title,a.summary,a.body,siteId,key]);
        await c.execute('UPDATE gs_newsroom_article SET content_type=?,fact_state=?,metadata=?,review=NULL,approved_revision=NULL,scheduled_at=NULL WHERE site_id=? AND slug=?',[a.type,a.factState,json(a.metadata),siteId,key]);
        await snapshot(c,key,n+1,{...a,state:'draft',actor:actorName(actor)});
        await audit(c,actor,'edit',key,{revision:n+1,policyRevision,connector:true});
        return {slug:key,state:'draft',revision:n+1};
      });
    },
    async dotSubmit(key,n,policyRevision,botId='writer') {
      check(['writer','grok'].includes(botId),'Identidade do conector inválida.');
      const actor={role:'agent',id:botId};revision(n);
      return transaction(async c=>{
        const r=await load(c,key,true);editable(r,actor);sameRevision(r,n);
        if(r.state!=='draft')fail('CONFLICT','Somente rascunhos podem ser enviados à revisão.');
        await checkDotOwnership(c,key,'agent:'+botId);
        await checkDotArticle(c,r,policyRevision);
        await c.execute("UPDATE gs_article SET state='review',revision=revision+1 WHERE site_id=? AND slug=?",[siteId,key]);
        await snapshot(c,key,n+1,{...r,state:'review',action:'submit',actor:actorName(actor)});
        await audit(c,actor,'submit',key,{revision:n+1,policyRevision,connector:true});
        return {slug:key,state:'review',revision:n+1};
      });
    },
    async ensureGrokMcpConfig() {
      await pool.execute('INSERT IGNORE INTO gs_grok_mcp(site_id,autonomous_publish) VALUES(?,0)',[siteId]);
      return true;
    },
    async grokMcpStatus(actor) {
      accountAdmin(actor);
      const [rows]=await pool.execute('SELECT token_hash IS NOT NULL AS token_configured,autonomous_publish,publication_changed_by,publication_changed_at FROM gs_grok_mcp WHERE site_id=?',[siteId]);
      const policy=await this.publicRecord('settings',policyKey),row=rows[0];return {tokenConfigured:!!Number(row?.token_configured),autonomousPublish:!!Number(row?.autonomous_publish),
        policyReady:permitsGrokAutonomousPublication(policy?.payload),
        publicationChangedBy:row?.publication_changed_by??null,publicationChangedAt:row?.publication_changed_at??null};
    },
    async rotateGrokMcpToken(actor) {
      accountAdmin(actor);const token=randomBytes(32).toString('hex'),digest=createHash('sha256').update(token).digest('hex');
      await this.ensureGrokMcpConfig();
      return transaction(async c=>{
        await c.execute('UPDATE gs_grok_mcp SET token_hash=?,token_changed_by=?,token_changed_at=UTC_TIMESTAMP(6) WHERE site_id=?',[digest,actorName(actor),siteId]);
        await audit(c,actor,'grok-mcp-token:rotated','grok-mcp-token');
        return {token};
      });
    },
    async revokeGrokMcpToken(actor) {
      accountAdmin(actor);await this.ensureGrokMcpConfig();
      return transaction(async c=>{
        await c.execute('UPDATE gs_grok_mcp SET token_hash=NULL,token_changed_by=?,token_changed_at=UTC_TIMESTAMP(6) WHERE site_id=?',[actorName(actor),siteId]);
        await audit(c,actor,'grok-mcp-token:revoked','grok-mcp-token');return {tokenConfigured:false};
      });
    },
    async setGrokAutonomousPublish(actor,enabled) {
      accountAdmin(actor);check(typeof enabled==='boolean','Estado de publicação inválido.');await this.ensureGrokMcpConfig();
      if(enabled){const policy=await this.publicRecord('settings',policyKey);if(!permitsGrokAutonomousPublication(policy?.payload))fail('BLOCKED','Aplique a atualização versionada da política editorial antes de ligar a publicação autônoma.');}
      return transaction(async c=>{
        await c.execute('UPDATE gs_grok_mcp SET autonomous_publish=?,publication_changed_by=?,publication_changed_at=UTC_TIMESTAMP(6) WHERE site_id=?',[enabled?1:0,actorName(actor),siteId]);
        await audit(c,actor,'grok-autonomous-publication:changed','grok-autonomous-publication',{enabled});
        return {autonomousPublish:enabled};
      });
    },
    async verifyGrokMcpToken(token) {
      if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return false;
      const [rows]=await pool.execute('SELECT token_hash FROM gs_grok_mcp WHERE site_id=?',[siteId]);
      const stored=rows[0]?.token_hash;if(typeof stored!=='string'||!/^[a-f0-9]{64}$/.test(stored))return false;
      const actual=Buffer.from(createHash('sha256').update(token).digest('hex'),'hex');
      return timingSafeEqual(actual,Buffer.from(stored,'hex'));
    },
    async grokPublish(key,n,policyRevision) {
      const actor={role:'agent',id:'grok'};
      try {
        revision(n);
        return await transaction(async c=>{
          const [setting]=await c.execute('SELECT autonomous_publish FROM gs_grok_mcp WHERE site_id=? FOR UPDATE',[siteId]);
          if(!setting[0]||Number(setting[0].autonomous_publish)!==1)fail('BLOCKED','Publicação autônoma do Grok está desligada nas configurações do CMS. O rascunho não foi publicado.');
          const [policyRows]=await c.execute("SELECT payload FROM gs_newsroom_record WHERE site_id=? AND kind='settings' AND slug=? AND state='published' FOR UPDATE",[siteId,policyKey]);
          if(!permitsGrokAutonomousPublication(policyRows[0]&&parse(policyRows[0].payload)))fail('BLOCKED','A política editorial ativa ainda não autoriza publicação autônoma condicional.');
          if(await imageTestMode(c))fail('BLOCKED','O modo de teste de imagens está ativo. Desligue-o e confirme os direitos antes de publicar.');
          const r=await load(c,key,true);sameRevision(r,n);await checkDotOwnership(c,key,'agent:grok');
          if(!['draft','review','approved'].includes(r.state))fail('CONFLICT','A matéria não está disponível para publicação.');
          await checkDotArticle(c,r,policyRevision);
          const now=new Date().toISOString(),next=n+1;
          const review={passed:true,notes:'Publicação autônoma do Grok autorizada pelo CMS após validação editorial.',
            actor:'agent:grok',at:now,autonomous:true};
          await c.execute("UPDATE gs_article SET state='published',revision=revision+1,published_at=COALESCE(published_at,UTC_TIMESTAMP(6)) WHERE site_id=? AND slug=?",[siteId,key]);
          await c.execute('UPDATE gs_newsroom_article SET review=?,approved_revision=NULL,scheduled_at=NULL WHERE site_id=? AND slug=?',[json(review),siteId,key]);
          await snapshot(c,key,next,{...r,state:'published',review,approved:null,action:'grok-publish',actor:actorName(actor)});
          await audit(c,actor,'grok-publish-attempt',key,{result:'published',revision:next,policyRevision});
          await audit(c,actor,'grok-published',key,{revision:next,policyRevision});
          return {slug:key,state:'published',revision:next};
        });
      } catch(error) {
        try {await pool.execute('INSERT INTO gs_newsroom_audit(site_id,actor,action,target,detail) VALUES(?,?,?,?,?)',
          [siteId,actorName(actor),'grok-publish-blocked',slug(key)?key:'grok-publication',json({result:'blocked',reason:error instanceof NewsroomError?error.code:'UNAVAILABLE',message:error instanceof NewsroomError?error.message:'Serviço indisponível.'})]);}
        catch {}
        throw error;
      }
    },
    async edit(actor,key,input,n) {
      const a=articleInput({...input,slug:key});
      return transaction(async c=>{
        const r=await load(c,key,true);editable(r,actor);sameRevision(r,n);
        if(r.state!=='draft')fail('CONFLICT','Somente rascunhos podem ser editados.');
        await c.execute('UPDATE gs_article SET title=?,summary=?,body=?,revision=revision+1 WHERE site_id=? AND slug=?',
          [a.title,a.summary,a.body,siteId,key]);
        await c.execute('UPDATE gs_newsroom_article SET content_type=?,fact_state=?,metadata=?,review=NULL,approved_revision=NULL,scheduled_at=NULL WHERE site_id=? AND slug=?',
          [a.type,a.factState,json(a.metadata),siteId,key]);
        await snapshot(c,key,n+1,{...a,state:'draft',actor:actorName(actor)});
        await audit(c,actor,'edit',key,{revision:n+1});return {slug:key,revision:n+1,state:'draft'};
      });
    },
    async action(actor,key,action,n,detail={}) {
      actorName(actor);revision(n);
      if(action==='fast-publish'&&actor.role!=='admin')fail('FORBIDDEN');
      return transaction(async c=>{
        const r=await load(c,key,true);sameRevision(r,n);
        let state=r.state,review=r.review,approved=r.approved_revision,scheduled=null;
        if(action==='fast-publish') {
          if(!['draft','review','approved'].includes(state))fail('CONFLICT','A matéria não está disponível para publicação direta.');
          await publicationChecks(c,{...r,review:{passed:true}});
          const now=new Date().toISOString();
          review={passed:true,notes:'Publicação direta pelo administrador.',actor:actorName(actor),approvedBy:actorName(actor),at:now,fastPublish:true};
          state='published';approved=n+1;
        } else if(action==='submit') {
          editable(r,actor);if(state!=='draft')fail('CONFLICT');state='review';
        } else if(action==='review') {
          if(!(actor.role==='admin'||actor.role==='editor'||actor.role==='publisher'||actor.role==='agent'&&actor.id==='reviewer'))fail('FORBIDDEN');
          if(state!=='review')fail('CONFLICT');
          if(actor.role==='agent'&&r.actor_kind!=='agent')fail('FORBIDDEN');
          check(typeof detail.passed==='boolean'&&text(detail.notes,3000),'Parecer obrigatório.');
          const override=separation(actor,(await authors(c,r)).has(identity(actor)),detail.overrideReason);
          review={passed:detail.passed,notes:detail.notes,actor:actorName(actor),at:new Date().toISOString(),
            ...(override?{reviewOverride:override}:{})};
          if(!detail.passed)state='draft';
        } else if(action==='return') {
          human(actor);if(!['review','approved'].includes(state))fail('CONFLICT');
          check(text(detail.reason,1000),'Informe o motivo.');state='draft';review=null;approved=null;
        } else if(action==='approve') {
          human(actor);if(state!=='review')fail('CONFLICT');await publicationChecks(c,r);
          const reviewer=storedIdentity(review?.actor);
          if(!reviewer)fail('BLOCKED','Registre um novo parecer identificado.');
          const authorIds=await authors(c,r);
          if(authorIds.has(reviewer)&&!review?.reviewOverride)
            fail('BLOCKED','O parecer foi feito pelo autor. Devolva a matéria para nova revisão.');
          const conflict=authorIds.has(identity(actor))||reviewer===identity(actor);
          const override=separation(actor,conflict,detail.overrideReason);
          review={...review,approvedBy:actorName(actor),...(override?{approvalOverride:override}:{})};
          state='approved';approved=n+1;
        } else if(action==='publish'||action==='schedule') {
          human(actor);if(state!=='approved'||Number(approved)!==n)fail('CONFLICT','Aprovação desatualizada.');
          await publicationChecks(c,r);
          if(!storedIdentity(review?.approvedBy))fail('BLOCKED','Devolva e aprove novamente para registrar a separação editorial.');
          if(action==='schedule') {
            const when=new Date(detail.at);
            check(Number.isFinite(when.getTime())&&when.getTime()>Date.now(),'Data futura inválida.');
            scheduled=when.toISOString().slice(0,23).replace('T',' ');state='approved';approved=n+1;
          } else {state='published';approved=n+1;}
        } else if(action==='archive') {
          human(actor);if(state!=='published')fail('CONFLICT');
          check(text(detail.reason,1000),'Informe o motivo.');state='archived';
        } else if(action==='restore') {
          human(actor);if(state!=='archived')fail('CONFLICT');
          state='draft';review=null;approved=null;
        } else fail('INVALID','Ação inválida.');
        await c.execute("UPDATE gs_article SET state=?,revision=revision+1,published_at=IF(?='published' AND published_at IS NULL,UTC_TIMESTAMP(6),published_at) WHERE site_id=? AND slug=?",
          [state,state,siteId,key]);
        await c.execute('UPDATE gs_newsroom_article SET review=?,approved_revision=?,scheduled_at=? WHERE site_id=? AND slug=?',
          [review?json(review):null,approved,scheduled,siteId,key]);
        await snapshot(c,key,n+1,{...r,state,review,approved,scheduled,action,detail,actor:actorName(actor)});
        await audit(c,actor,action,key,{revision:n+1,...detail});return {slug:key,state,revision:n+1};
      });
    },
    async deleteArticle(actor,key,n,confirmation) {
      human(actor);check(slug(key)&&confirmation===key,'Confirmação inválida.');
      return transaction(async c=>{
        const r=await load(c,key,true);sameRevision(r,n);
        if(!['draft','archived'].includes(r.state)&&!(actor.role==='admin'&&r.state==='review'))fail('CONFLICT','Despublique ou devolva a matéria ao rascunho antes de excluir.');
        for(const table of ['gs_newsroom_proposal','gs_newsroom_revision','gs_newsroom_article'])
          await c.execute('DELETE FROM '+table+' WHERE site_id=? AND slug=?',[siteId,key]);
        await c.execute("DELETE FROM gs_newsroom_record WHERE site_id=? AND kind='settings' AND slug LIKE 'translation-v1-%' AND JSON_UNQUOTE(JSON_EXTRACT(payload,'$.articleSlug'))=?",[siteId,key]);
        await c.execute('DELETE FROM gs_article WHERE site_id=? AND slug=?',[siteId,key]);
        await audit(c,actor,'delete-article',key,{revision:n,previousState:r.state});
        return {deleted:true};
      });
    },
    async deleteMedia(actor,key,n,confirmation) {
      human(actor);check(slug(key)&&confirmation===key,'Confirmação inválida.');revision(n);
      return transaction(async c=>{
        const [rows]=await c.execute("SELECT payload,revision FROM gs_newsroom_record WHERE site_id=? AND kind='media' AND slug=? FOR UPDATE",[siteId,key]);
        if(!rows[0])fail('NOT_FOUND');if(Number(rows[0].revision)!==n)fail('CONFLICT','A imagem mudou. Recarregue.');
        const media=parse(rows[0].payload);
        const [articles]=await c.execute('SELECT slug,metadata FROM gs_newsroom_article WHERE site_id=?',[siteId]);
        const [records]=await c.execute("SELECT kind,slug,payload FROM gs_newsroom_record WHERE site_id=? AND kind IN ('game','console','release')",[siteId]);
        const [proposals]=await c.execute("SELECT slug,payload FROM gs_newsroom_proposal WHERE site_id=? AND state='pending'",[siteId]);
        const usesArticle=m=>m&&(m.media===key||(m.mediaItems??[]).some(v=>v.media===key));
        let linked=articles.some(r=>usesArticle(parse(r.metadata)))||proposals.some(r=>usesArticle(parse(r.payload)?.metadata))||
          records.some(r=>{const p=parse(r.payload);return p.imageMedia===key||p.logoMedia===key||(p.galleryMedia??[]).includes(key)||(p.variants??[]).some(v=>v.imageMedia===key);});
        if(media.assetType==='profile-portrait'){
          const [profiles]=await c.execute("SELECT slug FROM gs_newsroom_record WHERE site_id=? AND kind='profile' AND state='published' AND JSON_UNQUOTE(JSON_EXTRACT(payload,'$.portrait'))=? LIMIT 1",[siteId,media.assetPath]);
          linked=linked||profiles.length>0;
        }
        if(linked)fail('BLOCKED','Imagem vinculada a matérias, propostas, jogos, consoles ou lançamentos. Remova os vínculos primeiro.');
        const [shared]=await c.execute("SELECT slug FROM gs_newsroom_record WHERE site_id=? AND kind='media' AND slug<>? AND JSON_UNQUOTE(JSON_EXTRACT(payload,'$.assetPath'))=?",[siteId,key,media.assetPath]);
        await c.execute("DELETE FROM gs_newsroom_record WHERE site_id=? AND kind='media' AND slug=?",[siteId,key]);
        if(!shared.length&&/^\/cms-media\/[a-f0-9]{64}\.(png|jpg|webp|avif)$/.test(media.assetPath)){
          await c.execute('DELETE FROM gs_media_storage WHERE site_id=? AND object_key=?',[siteId,'file:'+media.assetPath.split('/').pop()]);
        }
        await audit(c,actor,'delete-media',key,{revision:n,shared:!!shared.length});
        return {deleted:true,legacyFile:!shared.length&&/^\/cms-media\/[a-f0-9]{64}\.(png|jpg|webp|avif)$/.test(media.assetPath)?media.assetPath:null};
      });
    },
    // Only a previously approved, unchanged revision may be released by the scheduler.
    async publishDue() {
      return transaction(async c=>{
        const [rows]=await c.execute("SELECT slug FROM gs_newsroom_article WHERE site_id=? AND scheduled_at<=UTC_TIMESTAMP(6) ORDER BY scheduled_at LIMIT 1 FOR UPDATE SKIP LOCKED",[siteId]);
        if(!rows[0])return null;
        const r=await load(c,rows[0].slug,true);
        if(r.state!=='approved'||Number(r.approved_revision)!==Number(r.revision)) {
          await c.execute('UPDATE gs_newsroom_article SET scheduled_at=NULL WHERE site_id=? AND slug=?',[siteId,r.slug]);
          return null;
        }
        if(!storedIdentity(r.review?.approvedBy)) {
          await c.execute('UPDATE gs_newsroom_article SET scheduled_at=NULL WHERE site_id=? AND slug=?',[siteId,r.slug]);
          await audit(c,{role:'agent',id:'scheduler'},'scheduled-blocked',r.slug,{reason:'Separação editorial precisa ser renovada.'});
          return null;
        }
        await publicationChecks(c,r);
        await c.execute("UPDATE gs_article SET state='published',published_at=COALESCE(published_at,UTC_TIMESTAMP(6)),revision=revision+1 WHERE site_id=? AND slug=?",[siteId,r.slug]);
        await c.execute('UPDATE gs_newsroom_article SET scheduled_at=NULL WHERE site_id=? AND slug=?',[siteId,r.slug]);
        await snapshot(c,r.slug,Number(r.revision)+1,{...r,state:'published',action:'scheduled-publication'});
        await audit(c,{role:'agent',id:'scheduler'},'scheduled-publication',r.slug,{approvedRevision:r.revision});
        return r.slug;
      });
    },
    async propose(actor,key,input,n,reason) {
      writer(actor);revision(n);check(text(reason,1000),'Motivo obrigatório.');
      const a=articleInput({...input,slug:key});
      return transaction(async c=>{
        const r=await load(c,key,true);sameRevision(r,n);
        if(r.state!=='published')fail('CONFLICT');
        const [result]=await c.execute('INSERT INTO gs_newsroom_proposal(site_id,slug,base_revision,payload,reason,actor) VALUES(?,?,?,?,?,?)',
          [siteId,key,n,json(a),reason,actorName(actor)]);
        await audit(c,actor,'propose',key,{id:result.insertId,baseRevision:n});
        return {id:result.insertId,state:'pending'};
      });
    },
    async proposals(actor) {
      actorName(actor);if(actor.role==='contributor')fail('FORBIDDEN');
      const [rows]=await pool.execute("SELECT id,slug,base_revision,payload,reason,actor,created_at FROM gs_newsroom_proposal WHERE site_id=? AND state='pending' ORDER BY id DESC LIMIT 200",[siteId]);
      return rows.map(r=>({...r,payload:parse(r.payload)}));
    },
    async decideProposal(actor,id,accept,notes,overrideReason) {
      human(actor);check(Number.isSafeInteger(id)&&id>0&&typeof accept==='boolean'&&text(notes,3000),'Parecer inválido.');
      return transaction(async c=>{
        const [rows]=await c.execute("SELECT * FROM gs_newsroom_proposal WHERE site_id=? AND id=? AND state='pending' FOR UPDATE",[siteId,id]);
        const p=rows[0];if(!p)fail('NOT_FOUND');
        const override=accept?separation(actor,storedIdentity(p.actor)===identity(actor),overrideReason):null;
        if(accept) {
          const r=await load(c,p.slug,true);sameRevision(r,Number(p.base_revision));
          if(r.state!=='published')fail('CONFLICT');
          const a=articleInput(parse(p.payload));
          await publicationChecks(c,{...a,review:{passed:true,notes}});
          await c.execute('UPDATE gs_article SET title=?,summary=?,body=?,revision=revision+1 WHERE site_id=? AND slug=?',
            [a.title,a.summary,a.body,siteId,p.slug]);
          await c.execute('UPDATE gs_newsroom_article SET content_type=?,fact_state=?,metadata=?,review=?,approved_revision=?,scheduled_at=NULL WHERE site_id=? AND slug=?',
            [a.type,a.factState,json(a.metadata),json({passed:true,notes,actor:actorName(actor)}),Number(r.revision)+1,siteId,p.slug]);
          await snapshot(c,p.slug,Number(r.revision)+1,{...a,state:'published',action:'correction',notes,actor:actorName(actor)});
        }
        await c.execute('UPDATE gs_newsroom_proposal SET state=? WHERE site_id=? AND id=?',[accept?'accepted':'rejected',siteId,id]);
        await audit(c,actor,accept?'correction-published':'proposal-rejected',p.slug,{id,notes,...(override?{overrideReason:override}:{})});
        return {id,accepted:accept};
      });
    },
    async proposeRecord(actor,kind,key,payload) {
      if(actor?.role!=='agent'||actor.id!=='writer'||!['event','release'].includes(kind))fail('FORBIDDEN');
      check(slug(key)&&payload&&text(payload.title,200),'Registro inválido.');
      if(kind==='console'&&state==='published'){
        check(text(payload.maker,80)&&slug(payload.makerId)&&Number.isInteger(payload.year)&&payload.year>=1950&&payload.year<=2200&&
          /^[2-9]$/.test(payload.generation??'')&&['home','handheld','hybrid','microconsole','special'].includes(payload.kind)&&
          Array.isArray(payload.history)&&payload.history.length>0&&payload.history.every(v=>text(v,2000))&&
          Array.isArray(payload.specs)&&payload.specs.every(v=>Array.isArray(v)&&v.length===2&&v.every(x=>text(x,1000)))&&
          Array.isArray(payload.games)&&payload.games.every(v=>v&&text(v.name,200))&&
          text(payload.sales,3000)&&Array.isArray(payload.sources)&&payload.sources.length>0&&
          payload.sources.every(v=>Array.isArray(v)&&v.length===2&&text(v[0],200)&&publicUrl(v[1]))&&
          (/^\/cms-media\/[a-f0-9]{64}\.(png|jpg|webp|avif)$/.test(payload.image?.path??'')&&slug(payload.imageMedia)),
          'Ficha de console incompleta ou imagem sem origem autorizada.');
      }
      if(kind==='event')check(Number.isFinite(Date.parse(payload.startsAt))&&publicUrl(payload.url),'Evento inválido.');
      if(kind==='release')check(/^\d{4}-\d{2}-\d{2}$/.test(payload.date??'')&&Number.isFinite(Date.parse(payload.date)),'Data inválida.');
      return transaction(async c=>{
        const [r]=await c.execute('INSERT IGNORE INTO gs_newsroom_record(site_id,kind,slug,payload,state) VALUES(?,?,?,?,?)',
          [siteId,kind,key,json(payload),'draft']);
        if(r.affectedRows)await audit(c,actor,'record-proposed',kind+':'+key);
        return {created:r.affectedRows===1};
      });
    },
    async get(actor,key) {actorName(actor);const r=await load(pool,key);if(actor.role==='contributor'&&String(r.author_id)!==actor.id)fail('FORBIDDEN');return r;},
    // Only the interactive workspace needs these read-only eligibility checks.
    // The worker and all mutation endpoints retain their existing contracts.
    async workspaceArticle(actor,key) {
      const r=await this.get(actor,key);
      const authorIds=r.state==='review'?await authors(pool,r):new Set();
      let publicationBlock=null;
      if((r.state==='review'&&r.review?.passed===true)||r.state==='approved'){
        try{await publicationChecks(pool,r);}catch(e){if(e.code!=='BLOCKED')throw e;publicationBlock=e.message;}
      }
      const workflow=articleWorkflow(r,actor,{authorIds,publicationBlock});
      let fastPublication=null;
      if(actor.role==='admin'&&['draft','review','approved'].includes(r.state)){
        try{await publicationChecks(pool,{...r,review:{passed:true}});fastPublication={allowed:true};}
        catch(e){if(e.code!=='BLOCKED')throw e;fastPublication={allowed:false,reason:e.message};}
      }
      let imageRightsPending=false;
      if(r.metadata.media){
        const [images]=await pool.execute("SELECT payload,state FROM gs_newsroom_record WHERE site_id=? AND kind='media' AND slug=?",[siteId,r.metadata.media]);
        imageRightsPending=!images[0]||images[0].state!=='published'||!await activeMedia(pool,siteId,parse(images[0].payload));
      } else imageRightsPending=true;
      const recovered=r.state==='published'&&!r.metadata.releaseEvents?.length?articleReleaseEvents(r):[];
      return {...r,metadata:{...r.metadata,origin:articleOrigin(r.metadata)},workflow,fastPublication,imageRightsPending,recoveredReleaseEvents:recovered};
    },
    async registerDiscoveredMedia(actor,key,payload) {
      writer(actor);check(slug(key)&&payload&&typeof payload==='object'&&publicUrl(payload.sourceUrl)&&publicUrl(payload.proof)&&
        /^\/cms-media\/[a-f0-9]{64}\.(png|jpg|webp|avif)$/.test(payload.assetPath)&&text(payload.title,180)&&
        text(payload.credit,240)&&text(payload.alt,220,true),'Mídia descoberta inválida.');
      const record={title:payload.title,assetType:'game-art',originKind:'unknown',assetPath:payload.assetPath,
        sourceUrl:payload.sourceUrl,credit:payload.credit,alt:payload.alt,license:'Pendente de verificação',proof:payload.proof,
        verified:false,...(Number.isSafeInteger(payload.imageWidth)&&payload.imageWidth>0?{imageWidth:payload.imageWidth}:{}),
        ...(Number.isSafeInteger(payload.imageHeight)&&payload.imageHeight>0?{imageHeight:payload.imageHeight}:{}),
        ...(slug(payload.gameSlug)?{gameSlug:payload.gameSlug,gameSlugs:[payload.gameSlug]}:{}),
        ...(slug(payload.companySlug)?{companySlug:payload.companySlug}:{}),
        ...(slug(payload.platformSlug)?{platformSlug:payload.platformSlug}:{}),
        ...(Number.isSafeInteger(payload.sizeBytes)&&payload.sizeBytes>0?{sizeBytes:payload.sizeBytes}:{})};
      return transaction(async c=>{
        const [existing]=await c.execute("SELECT slug,payload,state,revision FROM gs_newsroom_record WHERE site_id=? AND kind='media' AND slug=?",[siteId,key]);
        if(existing[0])return {slug:key,created:false,state:existing[0].state};
        await c.execute("INSERT INTO gs_newsroom_record(site_id,kind,slug,payload,state) VALUES(?,'media',?,?,'draft')",[siteId,key,json(record)]);
        await audit(c,actor,'record:draft','media:'+key,{revision:1,sourceUrl:record.sourceUrl});
        return {slug:key,created:true,state:'draft'};
      });
    },
    async refreshMediaCandidates(actor,key,candidates) {
      writer(actor);check(slug(key)&&Array.isArray(candidates)&&candidates.length<=24,'Candidatos de mídia inválidos.');
      const current=await this.get(actor,key);
      const existing=current.metadata?.mediaCandidates??[],byKey=new Map(existing.map(v=>[v.url+'\n'+v.pageUrl,v]));
      const added=candidates.filter(v=>v&&publicUrl(v.url)&&publicUrl(v.pageUrl)&&text(v.alt??'',220,true)&&
        (v.width===undefined||Number.isInteger(v.width)&&v.width>0&&v.width<=100000)&&
        (v.height===undefined||Number.isInteger(v.height)&&v.height>0&&v.height<=100000))
        .map(v=>({url:publicUrl(v.url),pageUrl:publicUrl(v.pageUrl),alt:v.alt??'',...(v.width?{width:v.width}:{}),...(v.height?{height:v.height}:{}),...(slug(v.mediaSlug)?{mediaSlug:v.mediaSlug}:{}),...(typeof v.assetPath==='string'&&/^\/cms-media\/[a-f0-9]{64}\.(png|jpg|webp|avif)$/.test(v.assetPath)?{assetPath:v.assetPath}:{}),...(Number.isSafeInteger(v.sizeBytes)&&v.sizeBytes>0?{sizeBytes:v.sizeBytes}:{}),rights:v.rights==='verified'?'verified':'unverified'}));
      let addedCount=0;
      for(const item of added){const k=item.url+'\n'+item.pageUrl;if(byKey.has(k))byKey.set(k,{...byKey.get(k),...item});else if(byKey.size<24){byKey.set(k,item);addedCount++;}}
      const merged=[...byKey.values()];
      const authorized=await this.publicRecords('media');
      const authorizedById=new Map(authorized.filter(r=>r.payload?.verified).map(r=>[r.slug,r.payload]));
      const mediaItems=[...(current.metadata?.mediaItems??[])];
      const articlePlatforms=new Set(current.metadata?.platformSlugs??[]);
      const attached=merged.map(v=>v.mediaSlug).filter(id=>{
        const image=authorizedById.get(id);return image&&(!image.platformSlug||!articlePlatforms.size||articlePlatforms.has(image.platformSlug));
      });
      for(const id of attached)if(!mediaItems.some(item=>item.media===id)&&mediaItems.length<12)mediaItems.push({media:id,after:null,caption:'',alt:''});
      const needsAttachment=attached.some(id=>!(current.metadata?.mediaItems??[]).some(item=>item.media===id))||(!current.metadata?.media&&attached.length>0);
      if(!addedCount&&JSON.stringify(merged)===JSON.stringify(existing)&&!needsAttachment)return {slug:key,added:0,state:current.state,revision:current.revision};
      const next={...current,metadata:{...current.metadata,mediaCandidates:merged,
        ...(current.metadata?.media||!attached.length?{}:{media:attached[0]}),mediaItems}};
      if(current.state==='published') {
        const result=await this.propose(actor,key,next,current.revision,'Novas imagens candidatas encontradas nas fontes registradas; direitos ainda pendentes.');
        return {...result,slug:key,added:addedCount};
      }
      if(current.state!=='draft')fail('CONFLICT','A matéria precisa estar em rascunho ou publicada para receber candidatos de mídia.');
      const article=articleInput({...next,slug:key});
      return transaction(async c=>{
        const r=await load(c,key,true);sameRevision(r,current.revision);
        if(r.state!=='draft')fail('CONFLICT');
        await c.execute('UPDATE gs_newsroom_article SET metadata=? WHERE site_id=? AND slug=?',[json(article.metadata),siteId,key]);
        await c.execute('UPDATE gs_article SET revision=revision+1 WHERE site_id=? AND slug=?',[siteId,key]);
        await snapshot(c,key,Number(r.revision)+1,{...article,state:'draft',action:'media-refresh',actor:actorName(actor)});
        await audit(c,actor,'media-candidates-refreshed',key,{added:addedCount,total:article.metadata.mediaCandidates.length,registered:added.filter(v=>v.mediaSlug).length});
        return {slug:key,added:addedCount,registered:added.filter(v=>v.mediaSlug).length,state:'draft',revision:Number(r.revision)+1};
      });
    },
    async list(actor) {
      actorName(actor);
      const [rows]=await pool.execute(`SELECT a.slug,a.title,a.summary,a.state,a.revision,a.updated_at,(SELECT MIN(au.occurred_at) FROM gs_newsroom_audit au WHERE au.site_id=a.site_id AND au.target=a.slug AND au.action='create') AS created_at,m.content_type,m.fact_state,m.author_id,m.actor_kind
        FROM gs_article a JOIN gs_newsroom_article m ON (a.site_id,a.slug)=(m.site_id,m.slug)
        WHERE a.site_id=?`+(actor.role==='contributor'?' AND m.author_id=?':'')+' ORDER BY a.updated_at DESC LIMIT 200',
        actor.role==='contributor'?[siteId,actor.id]:[siteId]);return rows;
    },
    // Separate read-only index for editorial deduplication. No body, account secrets or media.
    // Keep the human dashboard's existing limits untouched.
    async dotArticleIndex(actor) {
      actorName(actor);if(actor.role!=='agent'||!['writer','grok'].includes(actor.id))fail('FORBIDDEN');
      const [rows]=await pool.execute(`SELECT a.slug,a.title,a.summary,a.state,a.revision,a.updated_at,(SELECT MIN(au.occurred_at) FROM gs_newsroom_audit au WHERE au.site_id=a.site_id AND au.target=a.slug AND au.action='create') AS created_at,m.content_type,m.fact_state,m.author_id,m.actor_kind,
        JSON_EXTRACT(m.metadata,'$.sources') AS source_index,JSON_UNQUOTE(JSON_EXTRACT(m.metadata,'$.editorialDate')) AS editorial_date,
        JSON_UNQUOTE(JSON_EXTRACT(m.metadata,'$.originUrl')) AS origin_url
        FROM gs_article a JOIN gs_newsroom_article m ON (a.site_id,a.slug)=(m.site_id,m.slug)
        WHERE a.site_id=? ORDER BY a.updated_at DESC,a.slug ASC`,[siteId]);
      return rows.map(({source_index,editorial_date,origin_url,...row})=>({...row,
        metadata:articleSourceIndex({sources:parse(source_index)??[],editorialDate:editorial_date??'',originUrl:origin_url??''})
      }));
    },
    async publicList(type=null) {
      check(type===null||types.includes(type),'Tipo inválido.');
      // “Especiais” é uma curadoria transversal: os artigos continuam com
      // seu tipo editorial original e recebem a marca especial nos metadados.
      const special=type==='special';
      const [rows]=await pool.execute(`SELECT a.slug,a.title,a.summary,a.body,a.published_at,a.updated_at,m.content_type,m.fact_state,m.metadata
        FROM gs_article a JOIN gs_newsroom_article m ON (a.site_id,a.slug)=(m.site_id,m.slug)
        WHERE a.site_id=? AND a.state='published'`+(!type?'':special?'':' AND m.content_type=?')+` ORDER BY a.published_at DESC,a.slug ASC LIMIT 100`,type&&!special?[siteId,type]:[siteId]);
      const articles=rows.map(r=>({...r,metadata:parse(r.metadata)}));
      return special?articles.filter(isSpecialFeature):articles;
    },
    async publicPage(type=null,{page=1,size=20}={}) {
      check(type===null||types.includes(type),'Tipo inválido.');
      check(Number.isSafeInteger(page)&&page>=1&&page<=100000&&[10,20,50].includes(size),'Paginação inválida.');
      if(type==='special') {
        const all=await this.publicList('special');
        const total=all.length,start=(page-1)*size;
        return {items:all.slice(start,start+size),total,page,size};
      }
      const condition=type?' AND m.content_type=?':'';
      const params=type?[siteId,type]:[siteId];
      const [countRows]=await pool.execute(`SELECT COUNT(*) AS total FROM gs_article a JOIN gs_newsroom_article m ON (a.site_id,a.slug)=(m.site_id,m.slug) WHERE a.site_id=? AND a.state='published'${condition}`,params);
      const total=Number(countRows[0]?.total??0),currentPage=Math.min(page,Math.max(1,Math.ceil(total/size)));
      const [rows]=await pool.execute(`SELECT a.slug,a.title,a.summary,a.body,a.published_at,a.updated_at,m.content_type,m.fact_state,m.metadata FROM gs_article a JOIN gs_newsroom_article m ON (a.site_id,a.slug)=(m.site_id,m.slug) WHERE a.site_id=? AND a.state='published'${condition} ORDER BY a.published_at DESC,a.slug ASC LIMIT ? OFFSET ?`,[...params,size,(currentPage-1)*size]);
      return {items:rows.map(r=>({...r,metadata:parse(r.metadata)})),total,page:currentPage,size};
    },
    async sitemapPaths() {
      const [articles]=await pool.execute("SELECT slug FROM gs_article WHERE site_id=? AND state='published' ORDER BY slug LIMIT 45000",[siteId]);
      const [records]=await pool.execute("SELECT kind,slug FROM gs_newsroom_record WHERE site_id=? AND state='published' AND kind IN ('event','console') ORDER BY kind,slug LIMIT 4000",[siteId]);
      return ['/',...['noticias','reviews','analises','guias','lancamentos','retro-lab','hardware','consoles','eventos'].map(s=>'/'+s+'/'),
        ...articles.map(a=>'/materias/'+a.slug+'/'),...records.map(r=>'/'+(r.kind==='event'?'eventos':'consoles')+'/'+r.slug+'/')];
    },
    async publicConsoleArticles(key) {
      check(slug(key),'Console inválido.');
      const aliases=Object.keys(platformTags.aliases).filter(name=>platformTags.aliases[name]===key);
      const [rows]=await pool.execute(`SELECT a.slug,a.title FROM gs_article a JOIN gs_newsroom_article m
        ON (a.site_id,a.slug)=(m.site_id,m.slug) WHERE a.site_id=? AND a.state='published'
        AND (JSON_UNQUOTE(JSON_EXTRACT(m.metadata,'$.console'))=?
          OR JSON_CONTAINS(JSON_EXTRACT(m.metadata,'$.platformSlugs'),JSON_QUOTE(?))
          OR EXISTS (SELECT 1 FROM gs_newsroom_record c
            JOIN JSON_TABLE(COALESCE(JSON_EXTRACT(m.metadata,'$.platforms'),JSON_ARRAY()), '$[*]'
              COLUMNS (platform_name VARCHAR(200) PATH '$')) p
            ON LOWER(TRIM(p.platform_name)) IN (LOWER(c.slug),LOWER(JSON_UNQUOTE(JSON_EXTRACT(c.payload,'$.title')))${aliases.map(()=>',?').join('')})
            WHERE c.site_id=a.site_id AND c.kind='console' AND c.state='published' AND c.slug=?))
          ORDER BY a.published_at DESC LIMIT 100`,[siteId,key,key,...aliases,key]);
      return rows;
    },
    async publicCalendar() {
      // Read existing public articles, including older articles without structured
      // release fields. Never project drafts or create a second published record.
      const [rows]=await pool.execute(`SELECT a.slug,a.title,a.summary,a.body,a.published_at,a.updated_at,m.metadata,m.fact_state
        FROM gs_article a JOIN gs_newsroom_article m ON (a.site_id,a.slug)=(m.site_id,m.slug)
        WHERE a.site_id=? AND a.state='published' AND (JSON_LENGTH(JSON_EXTRACT(m.metadata,'$.releaseEvents'))>0 OR a.slug IN (${recoveryArticleSlugs.map(()=>'?').join(',')})) ORDER BY a.updated_at DESC,a.slug ASC`,[siteId,...recoveryArticleSlugs]);
      const entries=rows.flatMap(row=>{
        const article={...row,metadata:parse(row.metadata)};
        return articleReleaseEvents(article).map(event=>({slug:event.key,payload:{...event,articleSlug:row.slug,
          imageMedia:article.metadata.media??article.metadata.mediaItems?.[0]?.media??null}}));
      });
      return mergeReleaseRecords(entries);
    },
    async publicGet(key) {
      if(!slug(key))return null;
      const [rows]=await pool.execute(`SELECT a.slug,a.title,a.summary,a.body,a.published_at,a.updated_at,m.content_type,m.fact_state,m.metadata
        FROM gs_article a JOIN gs_newsroom_article m ON (a.site_id,a.slug)=(m.site_id,m.slug)
        WHERE a.site_id=? AND a.slug=? AND a.state='published'`,[siteId,key]);
      return rows[0]?{...rows[0],metadata:parse(rows[0].metadata)}:null;
    },
    async records(actor,kind,offset=0) {
      actorName(actor);check(kinds.includes(kind),'Tipo inválido.');
      check(Number.isSafeInteger(offset)&&offset>=0&&offset<=10000000,'Página inválida.');
      const [rows]=await pool.execute("SELECT slug,payload,state,revision,(SELECT MAX(a.occurred_at) FROM gs_newsroom_audit a WHERE a.site_id=r.site_id AND a.target=CONCAT(r.kind,':',r.slug) AND a.action LIKE 'record:%') AS updated_at FROM gs_newsroom_record r WHERE site_id=? AND kind=?"+recordScope(kind)+' ORDER BY slug LIMIT 500 OFFSET '+offset,[siteId,storedKind(kind)]);
      const records=rows.map(r=>logicalRecord(kind,r));
      if(kind==='source')return records.map(companyNewsChannels);
      if(kind!=='media')return records;
      return Promise.all(records.map(async r=>({...r,gameSlugs:mediaGames(r),
        imageRightsVerified:!!(r.state==='published'&&r.payload?.credit&&await activeMedia(pool,siteId,r.payload))})));
    },
    async publicRecords(kind) {
      check(kinds.includes(kind),'Tipo inválido.');
      const [rows]=await pool.execute("SELECT slug,payload,revision FROM gs_newsroom_record WHERE site_id=? AND kind=? AND state='published'"+recordScope(kind)+" ORDER BY slug LIMIT 500",[siteId,storedKind(kind)]);
      const result=rows.map(r=>({...logicalRecord(kind,r),state:'published'}));
      if(kind==='media')return (await Promise.all(result.map(async r=>await activeMedia(pool,siteId,r.payload)?r:null))).filter(Boolean);
      return result;
    },
    async publicRecord(kind,key) {
      check(kinds.includes(kind)&&slug(key),'Registro inválido.');
      if(kind==='settings'&&(key.startsWith(translationPrefix)||(key===dotConnectorKey||key===dotImageTestKey)))return null;
      const [rows]=await pool.execute("SELECT slug,payload,revision FROM gs_newsroom_record WHERE site_id=? AND kind=? AND slug=? AND state='published'",[siteId,storedKind(kind),storedKey(kind,key)]);
      const record=rows[0]?logicalRecord(kind,rows[0]):null;
      if(kind==='media'&&record&&!await activeMedia(pool,siteId,record.payload))return null;
      return record;
    },
    async importCompanyGuidance(actor) {
      human(actor);if(actor.role!=='admin')fail('FORBIDDEN');
      let updated=0,skipped=0;
      for(let offset=0;;offset+=500){
        const records=await this.records(actor,'source',offset);
        for(const r of records){
          if(r.payload.category!=='company')continue;
          const seed=guidanceSeedFor(r.payload.name);
          if(r.payload.mediaGuidance||!seed||r.state==='archived'){skipped++;continue;}
          try{
            await this.saveRecord(actor,'source',r.slug,{...r.payload,mediaGuidance:seed.guidance},Number(r.revision),r.state);
            updated++;
          }catch(e){if(e.code==='CONFLICT'){skipped++;continue;}throw e;}
        }
        if(records.length<500)break;
      }
      return {updated,skipped};
    },
    async importCompanyDirectory(actor) {
      human(actor);if(actor.role!=='admin')fail('FORBIDDEN');
      let created=0,skipped=0;
      const existing=await this.records(actor,'source');
      const hosts=new Set(existing.filter(r=>r.payload.category==='company').map(r=>new URL(r.payload.url).hostname.replace(/^www\./,'')));
      for(const entry of companyDirectory){
        const host=new URL(entry.payload.url).hostname.replace(/^www\./,'');
        if(hosts.has(host)){skipped++;continue;}
        try{await this.saveRecord(actor,'source',entry.slug,entry.payload,0,'draft');created++;hosts.add(host);}
        catch(e){if(e.code==='CONFLICT'){skipped++;continue;}throw e;}
      }
      return {created,skipped};
    },
    async importEditorialCollection(actor) {
      human(actor);
      if(actor.role!=='admin')fail('FORBIDDEN');
      const counts={consoles:(await this.importConsoleCatalog(actor)).created,media:0,profiles:0,companies:0,games:0,articles:0};
      async function record(kind,entry) {
        const [rows]=await pool.execute('SELECT slug FROM gs_newsroom_record WHERE site_id=? AND kind=? AND slug=?',[siteId,kind,entry.slug]);
        if(rows.length)return false;
        try {await this.saveRecord(actor,kind,entry.slug,entry.payload,0,'published');return true;}
        catch(e){if(e.code==='CONFLICT')return false;throw e;}
      }
      const save=record.bind(this);
      for(const x of editorialMedia)if(await save('media',x))counts.media++;
      for(const x of critics)if(await save('profile',x))counts.profiles++;
      for(const x of companies)if(await save('source',x))counts.companies++;
      for(const x of games)if(await save('game',x))counts.games++;
      const writerAgent={role:'agent',id:'writer'},reviewAgent={role:'agent',id:'reviewer'};
      for(const a of collectionArticles) {
        let r;
        try {r=await this.create(writerAgent,a);}catch(e){if(e.code==='CONFLICT')continue;throw e;}
        // Preserve unillustrated legacy entries for editorial review.
        if(!a.metadata?.media)continue;
        r=await this.action(writerAgent,a.slug,'submit',r.revision);
        r=await this.action(reviewAgent,a.slug,'review',r.revision,{passed:true,notes:'Curadoria documental inicial. Fontes e atribuição registradas; sem teste prático ou nota.'});
        r=await this.action(actor,a.slug,'approve',r.revision);
        await this.action(actor,a.slug,'publish',r.revision);counts.articles++;
      }
      return counts;
    },
    async publicProfileArticles(key) {
      check(slug(key),'Perfil inválido.');
      const [rows]=await pool.execute(`SELECT a.slug,a.title FROM gs_article a JOIN gs_newsroom_article m
        ON (a.site_id,a.slug)=(m.site_id,m.slug) WHERE a.site_id=? AND a.state='published'
        AND JSON_UNQUOTE(JSON_EXTRACT(m.metadata,'$.profile'))=? ORDER BY a.published_at DESC LIMIT 100`,[siteId,key]);
      return rows;
    },
    async importConsoleMedia(actor) {
      human(actor);
      let created=0,skipped=0;
      for(const entry of consoleSeed()){
        const image=entry.payload.image,key='console-'+entry.slug+'-photo';
        const [existing]=await pool.execute("SELECT slug FROM gs_newsroom_record WHERE site_id=? AND kind='media' AND slug=?",[siteId,key]);
        if(existing.length){skipped++;continue;}
        const payload={title:entry.payload.title+' · foto do console',assetType:'console-photo',consoleSlug:entry.slug,
          assetPath:image.path,sourceUrl:image.source,credit:image.credit,license:image.license,
          proof:image.source,alt:entry.payload.title,verified:true,gameSlug:'',platformSlug:entry.slug,companySlug:''};
        try{await this.saveRecord(actor,'media',key,payload,0,'published');created++;}
        catch(e){if(e.code!=='CONFLICT')throw e;skipped++;}
      }
      return {created,skipped};
    },
    async importConsoleCatalog(actor) {
      human(actor);
      let created=0,updated=0,companyColorsCreated=0,genericTagsCreated=0;
      for(const entry of consoleSeed()){
        const [existing]=await pool.execute("SELECT slug,payload,revision,state FROM gs_newsroom_record WHERE site_id=? AND kind='console' AND slug=?",[siteId,entry.slug]);
        if(existing.length){
          const row=existing[0],payload=parse(row.payload),additions={};
          if(entry.payload.releaseDates){
            const dates=Array.isArray(payload.releaseDates)?payload.releaseDates:[];
            const missing=entry.payload.releaseDates.filter(d=>!dates.some(existing=>existing.region===d.region));
            if(missing.length)additions.releaseDates=[...dates,...missing];
          }
          if(!Object.hasOwn(payload,'logoKey')&&entry.payload.logoKey) additions.logoKey=entry.payload.logoKey;
          if(!Object.hasOwn(payload,'variants')&&entry.payload.variants) additions.variants=entry.payload.variants;
          if(Object.keys(additions).length){
            try{await this.saveRecord(actor,'console',entry.slug,{...payload,...additions},Number(row.revision),'published');updated++;}
            catch(e){if(e.code!=='CONFLICT')throw e;}
          }
          continue;
        }
        try{await this.saveRecord(actor,'console',entry.slug,entry.payload,0,'published');created++;}
        catch(e){if(e.code!=='CONFLICT')throw e;}
      }
      const [rows]=await pool.execute("SELECT payload FROM gs_newsroom_record WHERE site_id=? AND kind='console' AND state<>'archived'",[siteId]);
      const companies=new Map();
      for(const row of rows){
        const payload=parse(row.payload),id=platformTags.companyKey(payload);
        if(id&&!companies.has(id))companies.set(id,payload.maker||payload.makerId||id);
      }
      for(const [id,title] of companies){
        const key=platformTags.companyPrefix+id;
        const [existing]=await pool.execute("SELECT slug FROM gs_newsroom_record WHERE site_id=? AND kind='settings' AND slug=?",[siteId,key]);
        if(existing.length)continue;
        const tagStyle=legacyCompanyTagColors[id]?.tagStyle??neutralCompanyTagStyle;
        try{await this.saveRecord(actor,'settings',key,{title,tagStyle},0,'published');companyColorsCreated++;}
        catch(e){if(e.code!=='CONFLICT')throw e;}
      }
      for(const entry of legacyGenericTagColors){
        const key=platformTags.prefix+entry.slug;
        const [existing]=await pool.execute("SELECT slug FROM gs_newsroom_record WHERE site_id=? AND kind='settings' AND slug=?",[siteId,key]);
        if(existing.length)continue;
        try{await this.saveRecord(actor,'settings',key,{title:entry.title,tagStyle:entry.tagStyle},0,'published');genericTagsCreated++;}
        catch(e){if(e.code!=='CONFLICT')throw e;}
      }
      return {created,updated,companyColorsCreated,genericTagsCreated};
    },
    async importEditorialLocalizations(actor) {
      human(actor);
      let created=0,skipped=0;
      for(const t of editorialLocalizations){
        const article=await this.publicGet(t.slug);
        if(!article||article.title!==t.source.title||article.body!==t.source.body){skipped++;continue;}
        const key=t.locale+'-'+t.slug;
        const [existing]=await pool.execute("SELECT slug FROM gs_newsroom_record WHERE site_id=? AND kind='settings' AND slug=?",
          [siteId,storedKey('translation',key)]);
        if(existing.length){skipped++;continue;}
        try{
          await this.saveRecord(actor,'translation',key,{articleSlug:t.slug,locale:t.locale,title:t.title,
            summary:t.summary,body:t.body,sourceHash:sourceHash(article)},0,'published');
          created++;
        }catch(e){if(e.code!=='CONFLICT')throw e;skipped++;}
      }
      return {created,skipped};
    },
    async enrichConsoleCatalog(actor) {
      human(actor);
      let updated=0,skipped=0;
      const records=await this.publicRecords('console');
      for(const row of records){
        const extra=enrichment[row.slug],p=row.payload;
        if(!extra)continue;
        const history=p.history;
        if(!Array.isArray(history)||!extra.base.every((v,i)=>history[i]===v)||extra.append.every(v=>history.includes(v))){skipped++;continue;}
        const additions=extra.append.filter(v=>!history.includes(v));
        try{await this.saveRecord(actor,'console',row.slug,{...p,history:[...history,...additions]},Number(row.revision),'published');updated++;}
        catch(e){if(e.code!=='CONFLICT')throw e;skipped++;}
      }
      return {updated,skipped};
    },
    async saveRecord(actor,kind,key,payload,n=0,state='draft') {
      human(actor);check(!(kind==='settings'&&(key?.startsWith(translationPrefix)||(key===dotConnectorKey||key===dotImageTestKey))),'Identificador reservado.');
      check(!(kind==='settings'&&key?.startsWith('press-')),'Use o módulo de assessorias.');
      check(kinds.includes(kind)&&slug(key)&&payload&&typeof payload==='object'&&!Array.isArray(payload)&&json(payload).length<=16000,'Registro inválido.');
      check(['draft','published','archived'].includes(state),'Estado inválido.');
      if(kind==='institutional')payload={...institutionalPage(payload,state==='published'),_institutionalSlug:key};
      if(kind==='translation'){
        check(['en','es'].includes(payload.locale)&&slug(payload.articleSlug)&&key===payload.locale+'-'+payload.articleSlug&&
          text(payload.title,200)&&text(payload.summary,1200)&&text(payload.body,14000)&&
          (payload.sourceHash===undefined||/^[a-f0-9]{64}$/.test(payload.sourceHash)),'Tradução inválida.');
        if(state==='published'){
          const [articles]=await pool.execute("SELECT slug FROM gs_article WHERE site_id=? AND slug=? AND state='published'",[siteId,payload.articleSlug]);
          check(articles.length===1,'A matéria original precisa estar publicada.');
        }
      }
      const editorialTagSetting=kind==='settings'&&key.startsWith(platformTags.prefix);
      const companyTagSetting=kind==='settings'&&key.startsWith(platformTags.companyPrefix);
      if((kind==='console'||editorialTagSetting||companyTagSetting)&&payload.tagStyle!==undefined)
        check(platformTags.validStyle(payload.tagStyle),'Cores da tag inválidas.');
      if(editorialTagSetting)
        check(slug(key.slice(platformTags.prefix.length))&&text(payload.title,100),'Tag inválida.');
      if(companyTagSetting)
        check(slug(key.slice(platformTags.companyPrefix.length))&&text(payload.title,100)&&platformTags.validStyle(payload.tagStyle),'Cor da empresa inválida.');
      if(kind==='settings'&&key===policyKey)check(state==='published'&&validEditorialPolicy(payload),'Política editorial inválida.');
      if(kind==='settings'&&key==='console-navigation')check(consoleNavigation.validNavigation(payload),'Regras de navegação inválidas.');
      if(kind==='settings'&&key==='site-menu')check(state==='published'&&siteMenu.valid(payload),'Menu inválido. Confira nomes, links HTTPS ou caminhos públicos e submenus.');
      if(kind==='settings'&&key==='site-component-catalog')check(state==='published'&&componentCatalog.valid(payload),'Catálogo visual inválido.');
      if(kind==='settings'&&key==='site-components')check(state==='published'&&componentSettings.valid(payload),'Configuração visual inválida.');
      if(kind==='settings'&&key==='site-design')check(['next-level',...conceptIds,...previousConceptIds,'arcade-ink','signal','museum','prism','broadcast'].includes(payload.theme),'Tema inválido.');
      if(kind==='source'&&payload.archiveUrls!==undefined)check(Array.isArray(payload.archiveUrls)&&payload.archiveUrls.length<=100&&
        payload.archiveUrls.every(u=>publicUrl(u)&&new URL(u).origin===new URL(payload.url).origin),'URLs de arquivo devem pertencer à origem da fonte.');
      if(kind==='source'&&payload.archiveIndexUrls!==undefined)check(Array.isArray(payload.archiveIndexUrls)&&payload.archiveIndexUrls.length<=30&&
        payload.archiveIndexUrls.every(u=>publicUrl(u)&&new URL(u).origin===new URL(payload.url).origin),'Índices de arquivo devem pertencer à origem da fonte.');
      if(kind==='source'&&payload.newsChannels!==undefined)check(payload.category==='company'&&validNewsChannels(payload.newsChannels),'Canais de notícias inválidos; informe até 30 URLs HTTPS públicas e distintas.');
      if(kind==='source'&&payload.region)check(/^[a-z]{2,3}(?:-[A-Z]{2})?$/.test(payload.region),'Região inválida.');
      if(kind==='source'&&payload.independenceVerified===true)check(text(payload.independenceGroup,120),'Informe o grupo editorial independente.');
      if(kind==='source'&&payload.mediaGuidance!==undefined&&payload.mediaGuidance!==null)
        check(payload.category==='company'&&validCompanyGuidance(payload.mediaGuidance),'Condições de mídia da empresa inválidas.');
      if(kind==='source')check(publicUrl(payload.url)&&['primary','discovery','secondary','licensed'].includes(payload.kind)&&
        text(payload.name,180)&&(!payload.feedUrl||publicUrl(payload.feedUrl)),'Fonte inválida.');
      if(kind==='settings'&&key.startsWith('offer-'))check(state!=='published'||validOffer(payload),'Oferta inválida.');
      if(kind==='settings'&&key.startsWith('video-rights-'))check(state!=='published'||validVideoRights(payload),'Permissão de vídeo inválida.');
      if(kind==='media'&&payload.holder!==undefined)check(text(payload.holder,200),'Titular inválido.');
      if(kind==='media'&&payload.promotional===true)check(text(payload.usagePolicy,3000)&&text(payload.holder,200)&&publicUrl(payload.sourceUrl),'Material promocional exige titular, origem e política de uso.');
      if(kind==='settings'&&key.startsWith('rights-')) {
        check(state!=='published'||validPolicy(payload),'Política exige titular, escopo, evidência e verificação humana.');
        if(payload.scopeUrl)check(publicUrl(payload.scopeUrl),'Escopo inválido.');
      }
      if(kind==='media'&&payload.policyId) {
        check(slug(payload.policyId)&&publicUrl(payload.sourceUrl),'Referência de autorização inválida.');
        const [policies]=await pool.execute("SELECT payload FROM gs_newsroom_record WHERE site_id=? AND kind='settings' AND slug=? AND state='published'",[siteId,'rights-'+payload.policyId]);
        const policy=policies[0]&&parse(policies[0].payload);
        check(coversMedia(policy,payload.sourceUrl),'A autorização não cobre esta imagem ou não está vigente.');
        payload={...payload,license:policy.terms.slice(0,240),proof:policy.evidenceUrl};
      }
      if(kind==='media'&&payload.gameSlug)check(slug(payload.gameSlug),'Jogo da imagem inválido.');
      if(kind==='media'&&payload.originKind!==undefined)check(['unknown','press-material','own-gameplay','other'].includes(payload.originKind),'Origem de mídia inválida.');
      if(kind==='media'&&payload.assetType)check(mediaTypes.includes(payload.assetType),'Tipo de mídia inválido.');
      if(kind==='media'&&payload.consoleSlug)check(slug(payload.consoleSlug),'Console da imagem inválido.');
      if(kind==='media'&&payload.editionSlug)check(slug(payload.editionSlug),'Edição da imagem inválida.');
      if(kind==='media'&&payload.gameSlugs!==undefined)check(Array.isArray(payload.gameSlugs)&&payload.gameSlugs.length<=30&&
        payload.gameSlugs.every(slug)&&new Set(payload.gameSlugs).size===payload.gameSlugs.length,'Jogos da imagem inválidos.');
      if(kind==='media'&&payload.companySlug)check(slug(payload.companySlug),'Empresa da imagem inválida.');
      if(kind==='media'&&payload.platformSlug)check(slug(payload.platformSlug),'Plataforma da imagem inválida.');
      if(kind==='game'&&payload.companySlug)check(slug(payload.companySlug),'Empresa do jogo inválida.');
      if(kind==='game'&&payload.platformSlugs!==undefined)check(Array.isArray(payload.platformSlugs)&&payload.platformSlugs.length<=60&&
        payload.platformSlugs.every(v=>typeof v==='string'&&slug(v))&&new Set(payload.platformSlugs).size===payload.platformSlugs.length,'Plataformas do jogo inválidas.');
      if(kind==='media')check(text(payload.assetPath,200)&&/^\/cms-media\/[a-f0-9]{64}\.(png|jpg|webp|avif)$/.test(payload.assetPath)&&
        text(payload.credit,240)&&text(payload.license,240)&&text(payload.proof,1000)&&text(payload.alt,220)&&typeof payload.verified==='boolean','Mídia inválida.');
      if(kind==='profile')check(payload.portrait===undefined||payload.portrait===''||
        /^\/assets\/next-level\/media\/critic-[a-z0-9-]+\.webp$/.test(payload.portrait)||
        /^\/cms-media\/[a-f0-9]{64}\.(png|jpg|webp|avif)$/.test(payload.portrait),'Retrato inválido.');
      if(kind==='event')check(text(payload.title,200)&&Number.isFinite(Date.parse(payload.startsAt))&&
        /(?:Z|[+-]\d\d:\d\d)$/.test(payload.startsAt)&&(!payload.url||publicUrl(payload.url)),'Evento inválido.');
      if(kind==='release')check(text(payload.title,200)&&/^\d{4}-\d{2}-\d{2}$/.test(payload.date??'')&&
        Number.isFinite(Date.parse(payload.date))&&(!payload.gameSlug||slug(payload.gameSlug))&&(!payload.imageMedia||slug(payload.imageMedia)),'Lançamento inválido.');
      if(kind==='game'&&payload.imageMedia)check(slug(payload.imageMedia),'Capa do jogo inválida.');
      if(kind==='console'&&payload.logoMedia)check(slug(payload.logoMedia),'Logo do console inválido.');
      if(['console','game','profile'].includes(kind))check(text(payload.title,200)&&text(payload.description??'',10000,true),'Registro editorial inválido.');
      if(['event','release','game','profile'].includes(kind)&&payload.localizations!==undefined){
        const local=payload.localizations;
        check(local&&typeof local==='object'&&!Array.isArray(local)&&Object.keys(local).every(k=>['en','es'].includes(k)),'Traduções inválidas.');
        for(const v of Object.values(local)){
          check(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>['title','description','specialty','genre'].includes(k))&&
            Object.entries(v).every(([k,x])=>text(x,k==='description'?10000:200,true)),'Tradução inválida.');
        }
      }
      if(kind==='console'){
        if(payload.localizations!==undefined){
          const local=payload.localizations;
          check(local&&typeof local==='object'&&!Array.isArray(local)&&Object.keys(local).every(k=>['en','es'].includes(k)),'Traduções inválidas.');
          for(const p of Object.values(local)){
            check(p&&typeof p==='object'&&!Array.isArray(p)&&json(p).length<=12000,'Tradução inválida.');
            for(const k of Object.keys(p))check(['description','history','specs','games','sales','variants','accessories','sources'].includes(k),'Campo traduzido inválido.');
            if(p.description!==undefined)check(text(p.description,2000,true),'Descrição traduzida inválida.');
            if(p.sales!==undefined)check(text(p.sales,3000,true),'Vendas traduzidas inválidas.');
            if(p.history!==undefined)check(Array.isArray(p.history)&&p.history.length<=30&&p.history.every(v=>text(v,3000)),'História traduzida inválida.');
            for(const k of ['specs','accessories','sources'])if(p[k]!==undefined)check(Array.isArray(p[k])&&p[k].length<=80&&p[k].every(v=>Array.isArray(v)&&v.length===2&&v.every(x=>text(x,1000,true))),'Lista traduzida inválida.');
            for(const k of ['games','variants'])if(p[k]!==undefined)check(Array.isArray(p[k])&&p[k].length<=80&&p[k].every(v=>v&&text(v.name,200)&&text(v.reason??v.description??'',2000,true)),'Lista traduzida inválida.');
          }
        }
        if(payload.releaseDates!==undefined)check(timeline.validReleaseDates(payload.releaseDates),'Datas regionais inválidas.');
        if(payload.variants!==undefined)check(Array.isArray(payload.variants)&&payload.variants.length<=50&&
          payload.variants.every(v=>v&&text(v.name,200)&&text(v.description,2000)&&
            (v.imageMedia===undefined||v.imageMedia===''||slug(v.imageMedia))&&
            (v.sourceUrl===undefined||v.sourceUrl===''||publicUrl(v.sourceUrl))),'Variações inválidas.');
        if(payload.galleryMedia!==undefined)check(Array.isArray(payload.galleryMedia)&&payload.galleryMedia.length<=50&&
          payload.galleryMedia.every(slug)&&new Set(payload.galleryMedia).size===payload.galleryMedia.length,'Galeria do console inválida.');
        if(payload.logoKey)check(Object.hasOwn(timeline.marks,payload.logoKey)&&payload.logoKey===key,'Marca inválida.');
        if(payload.releaseDates?.length)payload={...payload,year:Number(timeline.firstRelease(payload).slice(0,4))};
      }
      if(kind==='settings') {
        for(const key of ['priorities','allowedSources','blockedSources']) {
          if(payload[key]!==undefined)check(Array.isArray(payload[key])&&payload[key].length<=100&&payload[key].every(v=>text(v,120)),'Configuração inválida.');
        }
        if(payload.maxDailyTopics!==undefined)check(Number.isSafeInteger(payload.maxDailyTopics)&&payload.maxDailyTopics>=0&&payload.maxDailyTopics<=100,'Limite inválido.');
        if(payload.paused!==undefined)check(typeof payload.paused==='boolean','Configuração inválida.');
        if(payload.autoDraft!==undefined)check(typeof payload.autoDraft==='boolean','Configuração inválida.');
      }
      if(kind==='curation'){
        check(Array.isArray(payload.slugs)&&payload.slugs.length<=20&&payload.slugs.every(slug),'Curadoria inválida.');
        if(payload.sectionTitles!==undefined){
          const titleKeys=['news','launches','reviews','analysis','retro','hardware','guides','platforms','events'];
          check(payload.sectionTitles&&typeof payload.sectionTitles==='object'&&!Array.isArray(payload.sectionTitles)&&
            Object.entries(payload.sectionTitles).every(([key,value])=>titleKeys.includes(key)&&text(value,80)),
            'Títulos das seções inválidos.');
        }
      }
      check(Number.isSafeInteger(n)&&n>=0,'Revisão inválida.');
      return transaction(async c=>{
        if(kind==='media'&&payload.assetType==='profile-portrait'&&state!=='published'){
          const [profiles]=await c.execute("SELECT slug FROM gs_newsroom_record WHERE site_id=? AND kind='profile' AND state='published' AND JSON_UNQUOTE(JSON_EXTRACT(payload,'$.portrait'))=? LIMIT 1",[siteId,payload.assetPath]);
          check(!profiles.length,'Este retrato está vinculado a um perfil publicado. Troque o retrato no perfil antes de arquivar ou excluir a imagem.');
        }
        if(kind==='profile'&&state==='published'&&payload.portrait?.startsWith('/cms-media/')){
          const [rows]=await c.execute("SELECT payload FROM gs_newsroom_record WHERE site_id=? AND kind='media' AND state='published' AND JSON_UNQUOTE(JSON_EXTRACT(payload,'$.assetPath'))=? LIMIT 1",[siteId,payload.portrait]);
          const portrait=rows[0]&&parse(rows[0].payload);
          check(portrait?.assetType==='profile-portrait'&&await activeMedia(c,siteId,portrait),'Publique o retrato editorial e confirme seus direitos antes de vinculá-lo ao perfil.');
        }
        if(kind==='console'&&state==='published'){
          for(const id of payload.galleryMedia??[]){
            const [rows]=await c.execute("SELECT payload FROM gs_newsroom_record WHERE site_id=? AND kind='media' AND slug=? AND state='published'",[siteId,id]);
            const image=rows[0]&&parse(rows[0].payload);
            check(await activeMedia(c,siteId,image)&&['console-photo','console-edition'].includes(image?.assetType)&&image.consoleSlug===key,'Imagem da galeria sem vínculo ou autorização.');
          }
          for(const variant of payload.variants??[]){
            if(!variant.imageMedia)continue;
            const [media]=await c.execute("SELECT payload FROM gs_newsroom_record WHERE site_id=? AND kind='media' AND slug=? AND state='published'",[siteId,variant.imageMedia]);
            check(await activeMedia(c,siteId,media[0]&&parse(media[0].payload)),'Imagem da variação sem autorização verificada.');
          }
        }
        if(kind==='console'&&state==='published'&&payload.logoMedia){
          const [media]=await c.execute("SELECT payload FROM gs_newsroom_record WHERE site_id=? AND kind='media' AND slug=? AND state='published'",[siteId,payload.logoMedia]);
          const image=media[0]&&parse(media[0].payload);
          check(image?.assetType==='console-logo'&&await activeMedia(c,siteId,image),'Logo sem autorização verificada.');
        }
        if(['console','game'].includes(kind)&&state==='published'&&payload.imageMedia){
          const [media]=await c.execute("SELECT payload FROM gs_newsroom_record WHERE site_id=? AND kind='media' AND slug=? AND state='published'",[siteId,payload.imageMedia]);
          const image=media[0]&&parse(media[0].payload);
          check(await activeMedia(c,siteId,image),'Imagem de capa sem autorização verificada.');
        }
        if(n===0) {
          try {await c.execute('INSERT INTO gs_newsroom_record(site_id,kind,slug,payload,state) VALUES(?,?,?,?,?)',[siteId,storedKind(kind),storedKey(kind,key),json(payload),state]);}
          catch(e){if(e.code==='ER_DUP_ENTRY')fail('CONFLICT');throw e;}
        } else {
          const [r]=await c.execute('UPDATE gs_newsroom_record SET payload=?,state=?,revision=revision+1 WHERE site_id=? AND kind=? AND slug=? AND revision=?',
            [json(payload),state,siteId,storedKind(kind),storedKey(kind,key),n]);if(r.affectedRows!==1)fail('CONFLICT');
        }
        await audit(c,actor,'record:'+state,kind+':'+key,{revision:n+1,...(kind==='settings'&&key===policyKey?{policy:payload}:{})});
        return {slug:key,revision:n+1,state};
      });
    },
    async dotImageTestMode() {return imageTestMode(pool);},
    async dotImageTestStatus(actor) {
      if(actorName(actor)&&actor.role!=='admin')fail('FORBIDDEN');
      return {enabled:await imageTestMode(pool)};
    },
    async setDotImageTestMode(actor,enabled) {
      if(actorName(actor)&&actor.role!=='admin')fail('FORBIDDEN');
      check(typeof enabled==='boolean','Estado inválido.');
      return transaction(async c=>{
        await c.execute("INSERT INTO gs_newsroom_record(site_id,kind,slug,payload,state) VALUES(?,'settings',?,?,'published') ON DUPLICATE KEY UPDATE payload=VALUES(payload),state='published',revision=revision+1",[siteId,dotImageTestKey,json({enabled})]);
        await audit(c,actor,'dot-image-test:changed','dot-image-test',{enabled});
        return {enabled};
      });
    },
    async dotConnectorConfig() {
      const [rows]=await pool.execute("SELECT payload FROM gs_newsroom_record WHERE site_id=? AND kind='settings' AND slug=? AND state='published'",[siteId,dotConnectorKey]);
      if(!rows[0])return undefined;
      const data=parse(rows[0].payload);
      return data.enabled===true&&/^[a-f0-9]{64}$/.test(data.hash??'')&&/^[a-f0-9]{64}$/.test(data.nonce??'')?{hash:data.hash,nonce:data.nonce}:null;
    },
    async dotConnectorStatus(actor) {
      if(actorName(actor)&&actor.role!=='admin')fail('FORBIDDEN');
      const config=await this.dotConnectorConfig();return {configured:!!config,managed:config!==undefined};
    },
    async configureDotConnector(actor,pair) {
      if(actorName(actor)&&actor.role!=='admin')fail('FORBIDDEN');
      check(pair===null||typeof pair==='string'&&/^[a-f0-9]{64}\.[a-f0-9]{64}$/.test(pair),'Identificação do token inválida.');
      return transaction(async c=>{
        const [nonce,hash]=pair?pair.split('.'):[null,null];
        const payload=pair?{enabled:true,nonce,hash}:{enabled:false};
        await c.execute("INSERT INTO gs_newsroom_record(site_id,kind,slug,payload,state) VALUES(?,'settings',?,?,'published') ON DUPLICATE KEY UPDATE payload=VALUES(payload),state='published',revision=revision+1",[siteId,dotConnectorKey,json(payload)]);
        await audit(c,actor,pair?'dot-connector:enabled':'dot-connector:revoked','dot-connector');
        return {configured:!!pair};
      });
    },
    async ensureEditorialPolicy() {
      return transaction(async c=>{
        const [r]=await c.execute("INSERT IGNORE INTO gs_newsroom_record(site_id,kind,slug,payload,state) VALUES(?,'settings',?,?,'published')",[siteId,policyKey,json(defaultPolicy())]);
        if(r.affectedRows)await c.execute('INSERT INTO gs_newsroom_audit(site_id,actor,action,target,detail) VALUES(?,?,?,?,?)',
          [siteId,'system','record:published','settings:'+policyKey,json({revision:1,policy:defaultPolicy()})]);
      });
    },
    async editorialPolicy(actor) {
      human(actor);await this.ensureEditorialPolicy();
      const [rows]=await pool.execute("SELECT payload,revision FROM gs_newsroom_record WHERE site_id=? AND kind='settings' AND slug=? AND state='published'",[siteId,policyKey]);
      const [history]=await pool.execute("SELECT actor,detail,occurred_at FROM gs_newsroom_audit WHERE site_id=? AND target=? ORDER BY id DESC LIMIT 100",[siteId,'settings:'+policyKey]);
      return {policy:rows[0]?parse(rows[0].payload):defaultPolicy(),revision:rows[0]?.revision??0,
        history:history.map(r=>({...r,detail:parse(r.detail)}))};
    },
    async auditLog(actor) {
      human(actor);const [rows]=await pool.execute('SELECT id,actor,action,target,detail,occurred_at FROM gs_newsroom_audit WHERE site_id=? ORDER BY id DESC LIMIT 200',[siteId]);return rows;
    },
    async discoveries(actor) {
      actorName(actor);if(actor.role==='contributor')fail('FORBIDDEN');
      const [rows]=await pool.execute('SELECT fingerprint,payload,state,discovered_at FROM gs_newsroom_discovery WHERE site_id=? ORDER BY discovered_at DESC LIMIT 200',[siteId]);
      return rows.map(r=>({...r,payload:parse(r.payload)}));
    },
    async enqueue(actor,kind,key,payload) {
      actorName(actor);if(actor.role!=='admin'&&actor.role!=='publisher')fail('FORBIDDEN');
      if(payload?.archive===true)check(kind==='scan'&&validDay(payload.from)&&validDay(payload.to)&&payload.from<=payload.to,'Período inválido.');
      check(['scan','draft','monitor','publish'].includes(kind)&&text(key,160)&&/^[a-z0-9:.-]+$/.test(key)&&payload&&json(payload).length<=8000,'Tarefa inválida.');
      const [r]=await pool.execute('INSERT IGNORE INTO gs_newsroom_task(site_id,task_key,kind,payload) VALUES(?,?,?,?)',[siteId,key,kind,json(payload)]);
      await audit(pool,actor,'enqueue',key,{kind});return {created:r.affectedRows===1};
    },
    async history(actor,key) {
      await this.get(actor,key);
      const [rows]=await pool.execute('SELECT revision,snapshot FROM gs_newsroom_revision WHERE site_id=? AND slug=? ORDER BY revision DESC LIMIT 200',[siteId,key]);
      return rows.map(r=>({...r,snapshot:parse(r.snapshot)}));
    },
    async operations(actor) {
      human(actor);
      const [tasks]=await pool.execute('SELECT state,COUNT(*) AS total FROM gs_newsroom_task WHERE site_id=? GROUP BY state',[siteId]);
      const [budgets]=await pool.execute("SELECT period_key,reserved_microusd FROM gs_newsroom_budget WHERE site_id=? AND period_key NOT LIKE 'q%' ORDER BY period_key DESC LIMIT 40",[siteId]);
      const [settings]=await pool.execute("SELECT payload,revision FROM gs_newsroom_record WHERE site_id=? AND kind='settings' AND slug='editorial' AND state='published'",[siteId]);
      return {tasks,budgets,settings:settings[0]?parse(settings[0].payload):{},revision:settings[0]?.revision??0};
    },
    async retryTask(actor,id) {
      human(actor);check(/^[0-9]{1,20}$/.test(String(id)),'Tarefa inválida.');
      return transaction(async c=>{
        const [r]=await c.execute("UPDATE gs_newsroom_task SET state='pending',attempts=0,available_at=UTC_TIMESTAMP(6),last_error=NULL,lease_token=NULL,lease_until=NULL WHERE site_id=? AND id=? AND state='failed'",[siteId,id]);
        if(r.affectedRows!==1)fail('CONFLICT');
        await audit(c,actor,'task-retry',String(id));return {retried:true};
      });
    },
    async auditTaskRun(actor,id) {
      human(actor);check(/^[0-9]{1,20}$/.test(String(id)),'Tarefa inválida.');
      await audit(pool,actor,'task-run-request',String(id));
    },
    async tasks(actor) {
      human(actor);const [rows]=await pool.execute('SELECT id,task_key,kind,state,payload,attempts,available_at,last_error FROM gs_newsroom_task WHERE site_id=? ORDER BY id DESC LIMIT 200',[siteId]);
      return rows.map(row=>({...row,payload:parse(row.payload)}));
    },
  };
}

