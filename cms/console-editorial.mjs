import { randomUUID } from 'node:crypto';
import { reviewedConsoleMedia } from './console-media.mjs';
import { createAdminAuth } from './admin-auth.mjs';
import { EditorialError } from './editorial.mjs';

const slug = v => typeof v === 'string' && v.length <= 120 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);
const shape = v => v && Object.getPrototypeOf(v) === Object.prototype;
const prose = (v, limit) => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= limit;
const kinds = ['home', 'handheld', 'hybrid', 'microconsole', 'special'];
const writers = ['editor', 'admin'];
const publishers = ['publisher', 'admin'];
const fail = (code, message) => { throw new EditorialError(code, message); };
const input = (ok, message) => { if (!ok) fail('INVALID_INPUT', message); };

const fields = { manufacturerSlug:'manufacturer_slug', generationSlug:'generation_slug',
  name:'name', kind:'kind', firstReleaseYear:'first_release_year', summary:'summary', history:'history' };
const validators = { manufacturerSlug: slug, generationSlug: v => v === null || slug(v),
  name: v => prose(v, 180), kind: v => kinds.includes(v),
  firstReleaseYear: v => v === null || Number.isInteger(v) && v >= 1950 && v <= 2200,
  summary: v => prose(v, 2000), history: v => v === null || prose(v, 30000) };

function normalized(payload, create) {
  input(shape(payload), 'Invalid console fields.');
  const entries = Object.entries(payload);
  input(entries.length > 0 && entries.every(([key,v]) => Object.hasOwn(validators,key) && validators[key](v)),
    'Invalid or unsupported console fields.');
  if (create) input(['manufacturerSlug','name','kind','summary'].every(key => Object.hasOwn(payload,key)),
    'Manufacturer, name, kind and summary are required.');
  return entries.map(([key,v]) => [fields[key], typeof v === 'string' ? v.trim() : v]);
}

function consultationDay(day) {
  const parsed=typeof day==='string' && /^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(day) ? new Date(day+'T00:00:00Z') : null;
  input(parsed && Number.isFinite(+parsed) && parsed.toISOString().slice(0,10)===day &&
    day<=new Date().toISOString().slice(0,10),'Invalid consultation date.');
  return day;
}
function citationData(value) {
  input(shape(value) && Object.keys(value).length===6 &&
    ['title','publisher','url','consultedOn','kind','locator'].every(key=>Object.hasOwn(value,key)),
    'Invalid citation fields.');
  input(prose(value.title,240) && prose(value.publisher,180) && prose(value.url,2048) &&
    ['manufacturer','archive','specialist','community'].includes(value.kind) &&
    (value.locator===null || prose(value.locator,180)),'Invalid citation fields.');
  const day=consultationDay(value.consultedOn);
  let url;
  try { url=new URL(value.url.trim()); } catch { fail('INVALID_INPUT','Invalid citation URL.'); }
  input(/^https:\/\//i.test(value.url.trim()) && url.protocol==='https:' &&
    !url.username && !url.password && url.href.length<=2048,'Use an HTTPS citation URL.');
  return {title:value.title.trim(),publisher:value.publisher.trim(),url:url.href,
    consultedOn:day,kind:value.kind,locator:value.locator?.trim()??null};
}

export async function consoleCitations(db,siteId,id,{publicOnly=false}={}) {
  const [rows]=await db.execute(`SELECT s.slug,s.title,s.publisher,s.url,s.kind,DATE_FORMAT(s.consulted_on,'%Y-%m-%d') AS consultedOn,
    v.source_locator AS locator
    FROM gs_console_citation v JOIN gs_console_source s ON (s.site_id,s.slug)=(v.site_id,v.source_slug)
    ${publicOnly?"JOIN gs_console c ON (c.site_id,c.slug)=(v.site_id,v.console_slug) AND c.state='published'":''}
    WHERE v.site_id=? AND v.console_slug=? ORDER BY s.title,s.slug`,[siteId,id]);
  return rows;
}

// Service-only: no route registration or runtime setting activates this module.
export function createConsoleEditorial(pool, { siteId } = {}) {
  input(pool && typeof pool.getConnection === 'function' && slug(siteId) && siteId.length <= 63,
    'Invalid console editorial configuration.');
  const auth = createAdminAuth(pool, {siteId});
  async function authorize(token, roles = [...writers, ...publishers]) {
    const account = await auth.authenticate(token);
    if (!account || !roles.includes(account.role)) fail('FORBIDDEN', 'Console editorial permission required.');
    return account;
  }
  async function transaction(fn) {
    const db = await pool.getConnection();
    try {
      await db.beginTransaction();
      const result = await fn(db);
      await db.commit();
      return result;
    } catch (error) {
      await db.rollback().catch(() => {});
      if (error?.code === 'ER_DUP_ENTRY') fail('CONFLICT', 'Console or revision already exists.');
      if (error?.code === 'ER_NO_REFERENCED_ROW_2') fail('CONFLICT', 'Invalid reference in this catalog.');
      throw error;
    } finally { db.release(); }
  }
  const record = (db, id, version, event, actor) => db.execute(
    'INSERT INTO gs_console_editorial_event (site_id,console_slug,revision,event,account_id) VALUES (?,?,?,?,?)',
    [siteId,id,version,event,actor]);
  function adapt(row) {
    const result = Object.fromEntries(Object.entries(fields).map(([key,column])=>[key,row[column]]));
    return {slug:row.slug,...result,state:row.state==='draft' && row.event==='submitted' ? 'in_review' : row.state,
      revision:Number(row.revision ?? 0)};
  }
  async function change(token, id, version, roles, apply) {
    const actor = await authorize(token, roles);
    input(slug(id) && Number.isSafeInteger(version) && version >= 0 && version < 4294967295, 'Invalid console or revision.');
    return transaction(async db => {
      const [[row]] = await db.execute('SELECT * FROM gs_console WHERE site_id=? AND slug=? FOR UPDATE',[siteId,id]);
      if (!row) fail('NOT_FOUND', 'Console not found.');
      const [[event]] = await db.execute('SELECT revision,event,account_id FROM gs_console_editorial_event WHERE site_id=? AND console_slug=? ORDER BY revision DESC LIMIT 1 FOR UPDATE',[siteId,id]);
      const before = adapt({...row,...event});
      if (before.revision !== version) fail('CONFLICT', 'Console was changed; reload the latest revision.');
      return apply(db, before, actor, event);
    });
  }
  function transition(token,id,version,roles,{from,event,state,next}) {
    return change(token,id,version,roles,async(db,before,actor,last) => {
      if (!from.includes(before.state)) fail('CONFLICT', 'Invalid state transition.');
      if (event === 'published' && String(last.account_id) === String(actor.id))
        fail('FORBIDDEN', 'Publication requires a different reviewer.');
      if (state) await db.execute('UPDATE gs_console SET state=? WHERE site_id=? AND slug=?',[state,siteId,id]);
      await record(db,id,version+1,event,actor.id);
      return {...before,state:next ?? state,revision:version+1};
    });
  }
  async function technicalSpecs(db,id) {
    const [rows]=await db.execute(`SELECT v.spec_key AS id,m.name AS model,v.label,v.value_text AS text,
      CAST(v.value_number AS CHAR) AS number,v.unit,v.confidence,s.title AS source
      FROM gs_console_specification v
      JOIN gs_console_model m ON (m.site_id,m.console_slug,m.slug)=(v.site_id,v.console_slug,v.model_slug)
      JOIN gs_console_source s ON (s.site_id,s.slug)=(v.site_id,v.source_slug)
      WHERE v.site_id=? AND v.console_slug=? ORDER BY v.label,v.spec_key LIMIT 40`,[siteId,id]);
    return rows;
  }
  async function mainImage(db,id) {
    const [[row]]=await db.execute(`SELECT i.asset_path AS path,i.alt_text AS alt,i.credit,i.license,
      i.intrinsic_width AS width,i.intrinsic_height AS height,s.url AS source
      FROM gs_console_image i JOIN gs_console_source s ON (s.site_id,s.slug)=(i.site_id,i.source_slug)
      WHERE i.site_id=? AND i.console_slug=? AND i.slot='main'`,[siteId,id]);
    return row??null;
  }
  async function citationHistory(db,id) {
    const [rows]=await db.execute(`SELECT v.revision,v.action,b.title AS previousTitle,a.title AS nextTitle
      FROM gs_console_citation_audit v
      LEFT JOIN gs_console_source b ON (b.site_id,b.slug)=(v.site_id,v.before_slug)
      LEFT JOIN gs_console_source a ON (a.site_id,a.slug)=(v.site_id,v.after_slug)
      WHERE v.site_id=? AND v.console_slug=? ORDER BY v.revision DESC LIMIT 12`,[siteId,id]);
    return rows;
  }
  function changeCitation(token,id,version,action,sourceKey,payload) {
    return change(token,id,version,writers,async(db,before,actor) => {
      if (before.state!=='draft') fail('CONFLICT','Only drafts may be edited.');
      const existing=await consoleCitations(db,siteId,id);
      const previous=action==='added'?null:existing.find(c=>c.slug===sourceKey);
      if (action!=='added' && !previous) fail('NOT_FOUND','Citation is not linked to this console.');
      if(previous) {
        const [[dependent]]=await db.execute('SELECT 1 AS found FROM gs_console_specification WHERE site_id=? AND console_slug=? AND source_slug=? LIMIT 1',
          [siteId,id,previous.slug]);
        if(dependent) fail('CONFLICT','This citation is used by a technical specification.');
      }
      const source=action==='unlinked'?null:citationData(payload);
      if (source && ((action==='added' && existing.length>=24) ||
        existing.some(c=>c.slug!==sourceKey && c.url===source.url && c.locator===source.locator)))
        fail('CONFLICT','Citation already linked or limit reached.');
      const next=source?'citation-'+randomUUID():null;
      if (source) {
        await db.execute(`INSERT INTO gs_console_source
          (site_id,slug,title,publisher,url,consulted_on,kind) VALUES (?,?,?,?,?,?,?)`,
          [siteId,next,source.title,source.publisher,source.url,source.consultedOn,source.kind]);
        await db.execute('INSERT INTO gs_console_citation (site_id,console_slug,source_slug,source_locator) VALUES (?,?,?,?)',
          [siteId,id,next,source.locator]);
      }
      if (previous) await db.execute('DELETE FROM gs_console_citation WHERE site_id=? AND console_slug=? AND source_slug=?',
        [siteId,id,previous.slug]);
      await record(db,id,version+1,'edited',actor.id);
      await db.execute(`INSERT INTO gs_console_citation_audit
        (site_id,console_slug,revision,action,before_slug,before_locator,after_slug,after_locator) VALUES (?,?,?,?,?,?,?,?)`,
        [siteId,id,version+1,action,previous?.slug??null,previous?.locator??null,next,source?.locator??null]);
      return {...before,revision:version+1,citations:await consoleCitations(db,siteId,id),
        citationHistory:await citationHistory(db,id)};
    });
  }
  return {
    async get(token,id) {
      await authorize(token);
      input(slug(id),'Invalid console slug.');
      const [[row]] = await pool.execute(
        `SELECT c.*,e.revision,e.event FROM gs_console c
         LEFT JOIN gs_console_editorial_event e ON (e.site_id,e.console_slug,e.revision)=
         (c.site_id,c.slug,(SELECT MAX(v.revision) FROM gs_console_editorial_event v WHERE v.site_id=c.site_id AND v.console_slug=c.slug))
         WHERE c.site_id=? AND c.slug=?`,[siteId,id]);
      return row ? {...adapt(row),citations:await consoleCitations(pool,siteId,id),
        citationHistory:await citationHistory(pool,id),mainImage:await mainImage(pool,id),technicalSpecs:await technicalSpecs(pool,id)} : null;
    },
    async options(token) {
      await authorize(token);
      const [[manufacturers],[generations]] = await Promise.all([
        pool.execute('SELECT slug,name AS label FROM gs_console_manufacturer WHERE site_id=? ORDER BY name,slug',[siteId]),
        pool.execute('SELECT slug,label FROM gs_console_generation WHERE site_id=? ORDER BY ordinal,slug',[siteId]),
      ]);
      return {manufacturers,generations,kinds:[...kinds],media:await reviewedConsoleMedia()};
    },
    async createDraft(token,id,payload) {
      const actor = await authorize(token,writers);
      input(slug(id),'Invalid console slug.');
      input(shape(payload),'Invalid console fields.');
      const data = normalized({generationSlug:null,firstReleaseYear:null,history:null,...payload},true);
      return transaction(async db => {
        await db.execute(`INSERT INTO gs_console (site_id,slug,${data.map(([column])=>column).join(',')}) VALUES (?, ?,${data.map(()=>'?').join(',')})`,
          [siteId,id,...data.map(([,v])=>v)]);
        await record(db,id,1,'created',actor.id);
        return adapt({slug:id,state:'draft',revision:1,...Object.fromEntries(data)});
      });
    },
    updateDraft(token,id,version,patch) {
      return change(token,id,version,writers,async(db,before,actor) => {
        if (before.state !== 'draft') fail('CONFLICT', 'Only drafts may be edited.');
        const data=normalized(patch,false);
        if(patch.manufacturerSlug!==undefined && patch.manufacturerSlug!==before.manufacturerSlug && await mainImage(db,id))
          fail('CONFLICT','The existing image must be reviewed before changing manufacturer.');
        await db.execute(`UPDATE gs_console SET ${data.map(([column])=>column+'=?').join(',')} WHERE site_id=? AND slug=?`,
          [...data.map(([,v])=>v),siteId,id]);
        await record(db,id,version+1,'edited',actor.id);
        return {...before,...Object.fromEntries(data.map(([column,v])=>[Object.keys(fields).find(key=>fields[key]===column),v])),revision:version+1};
      });
    },
    addSpecification(token,id,version,payload) {
      return change(token,id,version,writers,async(db,before,actor)=>{
        if(before.state!=='draft') fail('CONFLICT','Only drafts may be edited.');
        const keys=['model','label','text','number','unit','referenceOn','confidence','source'];
        input(shape(payload) && Object.keys(payload).length===keys.length && keys.every(k=>Object.hasOwn(payload,k)) &&
          prose(payload.model,180) && prose(payload.label,160) && slug(payload.source) &&
          ['official','estimate','reverse-engineered','unconfirmed'].includes(payload.confidence),'Invalid specification fields.');
        const numeric=payload.number!==null;
        input(numeric
          ? payload.text===null && typeof payload.number==='string' && /^-?\d{1,9}(?:\.\d{1,3})?$/.test(payload.number) && prose(payload.unit,48)
          : prose(payload.text,1000)&&payload.unit===null&&payload.referenceOn===null,'Provide either a text value or a measured number.');
        const reference=numeric?consultationDay(payload.referenceOn):null;
        const citations=await consoleCitations(db,siteId,id);
        const citation=citations.find(c=>c.slug===payload.source);
        input(citation && (payload.confidence!=='official' || citation.kind==='manufacturer'),
          'Select a linked source that supports this confidence.');
        const model=payload.model.trim(),label=payload.label.trim();
        const current=await technicalSpecs(db,id);
        if(current.length>=40 || current.some(x=>x.model===model && x.label.toLowerCase()===label.toLowerCase()))
          fail('CONFLICT','Specification already exists or limit reached.');
        const [[existing]]=await db.execute(`SELECT slug FROM gs_console_model WHERE site_id=? AND console_slug=? AND name=? ORDER BY slug LIMIT 1`,
          [siteId,id,model]);
        const modelId=existing?.slug??'model-'+randomUUID();
        if(!existing)await db.execute('INSERT INTO gs_console_model (site_id,console_slug,slug,source_slug,name) VALUES (?,?,?,?,?)',
          [siteId,id,modelId,citation.slug,model]);
        await db.execute(`INSERT INTO gs_console_specification (site_id,console_slug,model_slug,spec_key,source_slug,label,
          value_text,value_number,unit,reference_on,confidence,source_locator) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
          [siteId,id,modelId,'spec-'+randomUUID(),citation.slug,label,numeric?null:payload.text.trim(),
            payload.number,numeric?payload.unit.trim():null,reference,payload.confidence,citation.locator]);
        await record(db,id,version+1,'edited',actor.id);
        return {...before,revision:version+1,technicalSpecs:await technicalSpecs(db,id)};
      });
    },
    attachImage(token,id,version,payload) {
      return change(token,id,version,writers,async(db,before,actor)=>{
        if(before.state!=='draft') fail('CONFLICT','Only drafts may be edited.');
        input(shape(payload)&&Object.keys(payload).length===3&&
          ['asset','alt','consultedOn'].every(key=>Object.hasOwn(payload,key))&&
          slug(payload.asset)&&prose(payload.alt,220),'Invalid image fields.');
        const day=consultationDay(payload.consultedOn);
        const item=(await reviewedConsoleMedia()).find(m=>m.id===payload.asset && m.maker===before.manufacturerSlug);
        input(item,'Select a reviewed image for the console manufacturer.');
        if(await mainImage(db,id)) fail('CONFLICT','This console already has a main image.');
        const source='media-'+randomUUID();
        await db.execute(`INSERT INTO gs_console_source
          (site_id,slug,title,publisher,url,consulted_on,kind) VALUES (?,?,?,?,?,?,'archive')`,
          [siteId,source,item.title,'Wikimedia Commons',item.source,day]);
        await db.execute(`INSERT INTO gs_console_image (site_id,console_slug,slot,source_slug,asset_path,credit,license,
          alt_text,intrinsic_width,intrinsic_height,alpha_verified_at) VALUES (?,?,'main',?,?,?,?,?,?,?,CURRENT_TIMESTAMP(6))`,
          [siteId,id,source,item.path,item.credit,item.license,payload.alt.trim(),item.width,item.height]);
        await record(db,id,version+1,'edited',actor.id);
        return {...before,revision:version+1,mainImage:await mainImage(db,id)};
      });
    },
    addCitation(token,id,version,payload) { return changeCitation(token,id,version,'added',null,payload); },
    updateCitation(token,id,version,source,payload) { return changeCitation(token,id,version,'replaced',source,payload); },
    removeCitation(token,id,version,source) { return changeCitation(token,id,version,'unlinked',source); },
    submit(token,id,v) { return transition(token,id,v,writers,{from:['draft'],event:'submitted',next:'in_review'}); },
    returnToDraft(token,id,v) { return transition(token,id,v,publishers,{from:['in_review'],event:'returned',next:'draft'}); },
    publish(token,id,v) { return transition(token,id,v,publishers,{from:['in_review'],event:'published',state:'published'}); },
    archive(token,id,v) { return transition(token,id,v,publishers,{from:['published'],event:'archived',state:'archived'}); },
  };
}
