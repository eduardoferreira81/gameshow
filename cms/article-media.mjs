import { publicJoins, publicClause, publicRevision } from './article-public-edition.mjs';
import { createHash, randomBytes } from 'node:crypto';
import sharp from 'sharp';
import { createAdminAuth } from './admin-auth.mjs';
import { EditorialError } from './editorial.mjs';

export const MEDIA_MAX_INPUT = 4 * 1024 * 1024;
export const MEDIA_MAX_SITE_BYTES = 32 * 1024 * 1024;
export const MEDIA_MAX_SITE_ASSETS = 120;
export const MEDIA_LICENSES = Object.freeze(['cc0-1.0','cc-by-4.0','cc-by-sa-4.0','public-domain','rights-cleared']);
const readers = ['editor','publisher','admin'];
const editors = ['editor','admin'];
const moderators = ['publisher','admin'];
const idValid = id => typeof id === 'string' && /^[a-f0-9]{32}$/u.test(id);
const slugValid = slug => typeof slug === 'string' && slug.length <= 120 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug);
const revValid = rev => Number.isSafeInteger(rev) && rev >= 1 && rev <= 4294967295;
const fail = (code, message) => { throw new EditorialError(code,message); };
const input = (condition,message) => { if (!condition) fail('INVALID_INPUT',message); };
const text = (value,max,min=1) => typeof value === 'string' && value.trim().length >= min &&
  value.length <= max && !/[\p{Cc}\p{Cf}]/u.test(value);
const coord = value => Number.isSafeInteger(value) && value >= 0 && value <= 100;
const fields = 'm.asset_id AS id,m.state,m.alt_text AS alt,m.caption,m.credit,m.license_code AS license,m.source_url AS source,m.focal_x AS focalX,m.focal_y AS focalY,m.width,m.height,m.thumb_width AS thumbWidth,m.thumb_height AS thumbHeight';
const published = `m.state='approved' AND EXISTS (SELECT 1 FROM gs_article_revision_image AS i
  JOIN gs_article AS a ON a.site_id=i.site_id AND a.slug=i.slug
  ${publicJoins}
  WHERE i.site_id=m.site_id AND i.asset_id=m.asset_id AND ${publicClause} AND i.revision=${publicRevision})`;

function provenance(payload) {
  input(payload && typeof payload === 'object','Invalid media metadata.');
  const {alt,caption='',credit,license,source,focalX=50,focalY=50}=payload;
  input(text(alt,250)&&text(caption,600,0)&&text(credit,250)&&MEDIA_LICENSES.includes(license)
    && typeof source==='string'&&source.length<=1500&&source.startsWith('https://')&&!/[\\\s\p{Cc}\p{Cf}]/u.test(source)
    && coord(focalX)&&coord(focalY),'Invalid media metadata.');
  let url;
  try { url=new URL(source); } catch { fail('INVALID_INPUT','Invalid media source.'); }
  input(url.protocol==='https:'&&url.hostname&&!url.username&&!url.password&&url.href.length<=1500,'Invalid media source.');
  return {alt:alt.trim(),caption:caption.trim(),credit:credit.trim(),license,source:url.href,focalX,focalY};
}

let processing = false;
async function imageFromBytes(bytes) {
  input(Buffer.isBuffer(bytes)&&bytes.length>=24&&bytes.length<=MEDIA_MAX_INPUT,'Invalid media upload size.');
  const png=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  const jpeg=bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff;
  const webp=bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
  input(png||jpeg||webp,'Only PNG, JPEG and WebP are accepted.');
  if(processing)fail('CONFLICT','Another media upload is being processed.');
  processing=true;
  try {
    const image=sharp(bytes,{limitInputPixels:12*1024*1024,failOn:'warning',pages:1,sequentialRead:true}).timeout({seconds:5});
    const metadata=await image.metadata();
    input(metadata.format===(png?'png':jpeg?'jpeg':'webp')&&metadata.width>=16&&metadata.height>=16&&
      metadata.width<=8192&&metadata.height<=8192&&!(metadata.pages>1),'Unsupported image or dimensions.');
    const render=(size,quality)=>image.clone().autoOrient().resize(size,size,{fit:'inside',withoutEnlargement:true})
      .webp({quality,effort:2}).toBuffer({resolveWithObject:true});
    const full=await render(1600,84);
    const thumb=await render(480,78);
    input(full.data.length<=2*1024*1024&&thumb.data.length<=512*1024,'Processed image is too large.');
    return {full,thumb};
  } catch (error) {
    if(error instanceof EditorialError)throw error;
    fail('INVALID_INPUT','Image cannot be processed.');
  } finally {
    processing=false;
  }
}

export async function articleRevisionImageId(db,{siteId,slug,revision}) {
  const [[row]]=await db.execute('SELECT asset_id FROM gs_article_revision_image WHERE site_id=? AND slug=? AND revision=?',[siteId,slug,revision]);
  return row?.asset_id??null;
}

// Call after inserting the immutable article revision, inside the same authorized transaction.
export async function writeArticleRevisionImage(db,{siteId,slug,revision,assetId,state}) {
  input(slugValid(slug)&&revValid(revision),'Invalid article revision.');
  if(assetId===null)return;
  input(idValid(assetId),'Invalid asset.');
  const [[revisionRow]]=await db.execute('SELECT state FROM gs_article_revision WHERE site_id=? AND slug=? AND revision=?',[siteId,slug,revision]);
  if(!revisionRow)fail('NOT_FOUND','Article revision not found.');
  if(state!==undefined&&state!==revisionRow.state)fail('CONFLICT','Article revision state does not match.');
  const [[row]]=await db.execute('SELECT state FROM gs_media_asset WHERE site_id=? AND asset_id=? FOR UPDATE',[siteId,assetId]);
  if(!row)fail('NOT_FOUND','Asset not found.');
  if(revisionRow.state==='published'&&row.state!=='approved')fail('CONFLICT','The image requires approval before publication.');
  await db.execute('INSERT INTO gs_article_revision_image (site_id,slug,revision,asset_id) VALUES (?,?,?,?)',[siteId,slug,revision,assetId]);
}

export function createArticleMedia(pool,{siteId}={}) {
  const auth=createAdminAuth(pool,{siteId});
  async function authorize(token,roles=readers) {
    const actor=await auth.authenticate(token);
    if(!actor||!roles.includes(actor.role))fail('FORBIDDEN','Media permission required.');
    return actor;
  }
  async function tx(run) {
    const db=await pool.getConnection();
    try { await db.beginTransaction();const result=await run(db);await db.commit();return result; }
    catch(error) { await db.rollback().catch(()=>{});throw error; }
    finally {db.release();}
  }
  const audit=(db,id,actor,event)=>db.execute('INSERT INTO gs_media_event (site_id,asset_id,actor_id,event) VALUES (?,?,?,?)',[siteId,id,actor.id,event]);
  async function readImage(db,id,variant,publicOnly) {
    input(idValid(id)&&['full','thumb'].includes(variant),'Invalid asset.');
    const col=variant==='full'?'image_full':'image_thumb';
    const [[row]]=await db.execute(`SELECT m.${col} AS bytes FROM gs_media_asset AS m
      WHERE m.site_id=? AND m.asset_id=? ${publicOnly?'AND '+published:''}`,[siteId,id]);
    return row?{bytes:row.bytes,contentType:'image/webp'}:null;
  }
  return {
    async upload(token,payload) {
      const actor=await authorize(token,editors);
      const meta=provenance(payload);
      const [[observed]]=await pool.execute('SELECT used_bytes,asset_count FROM gs_media_quota WHERE site_id=?',[siteId]);
      if(observed&&(observed.used_bytes>=MEDIA_MAX_SITE_BYTES||observed.asset_count>=MEDIA_MAX_SITE_ASSETS))
        fail('CONFLICT','Media quota reached.');
      const {full,thumb}=await imageFromBytes(payload.bytes);
      const size=full.data.length+thumb.data.length;
      const id=randomBytes(16).toString('hex');
      return tx(async db=>{
        await db.execute('INSERT INTO gs_media_quota (site_id) VALUES (?) ON DUPLICATE KEY UPDATE site_id=site_id',[siteId]);
        const [[quota]]=await db.execute('SELECT used_bytes,asset_count FROM gs_media_quota WHERE site_id=? FOR UPDATE',[siteId]);
        if(quota.used_bytes+size>MEDIA_MAX_SITE_BYTES||quota.asset_count>=MEDIA_MAX_SITE_ASSETS)fail('CONFLICT','Media quota reached.');
        await db.execute(`INSERT INTO gs_media_asset
          (site_id,asset_id,alt_text,caption,credit,license_code,source_url,focal_x,focal_y,width,height,thumb_width,thumb_height,
          sha256,byte_size,image_full,image_thumb,uploaded_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          [siteId,id,meta.alt,meta.caption,meta.credit,meta.license,meta.source,meta.focalX,meta.focalY,full.info.width,full.info.height,
            thumb.info.width,thumb.info.height,createHash('sha256').update(full.data).digest(),size,full.data,thumb.data,actor.id]);
        await db.execute('UPDATE gs_media_quota SET used_bytes=used_bytes+?,asset_count=asset_count+1 WHERE site_id=?',[size,siteId]);
        await audit(db,id,actor,'uploaded');
        return {id,state:'private',...meta,width:full.info.width,height:full.info.height,thumbWidth:thumb.info.width,thumbHeight:thumb.info.height};
      });
    },
    async list(token,{after='',state=''}={}) {
      await authorize(token);
      input((after===''||idValid(after))&&['','private','approved','retired'].includes(state),'Invalid media filters.');
      const [rows]=await pool.execute(`SELECT ${fields} FROM gs_media_asset AS m WHERE m.site_id=? AND m.asset_id>?
        ${state?'AND m.state=?':''} ORDER BY m.asset_id LIMIT 31`,state?[siteId,after,state]:[siteId,after]);
      const more=rows.length===31;
      if(more)rows.pop();
      return {rows,next:more?rows.at(-1).id:null};
    },
    async getPrivate(token,id,variant='full') {
      await authorize(token);
      return readImage(pool,id,variant,false);
    },
    getPublished(id,variant='full') { return readImage(pool,id,variant,true); },
    async getPublishedCover(slug,revision=null) {
      input(slugValid(slug)&&(revision===null||revValid(revision)),'Invalid article.');
      const [[row]]=await pool.execute(`SELECT ${fields} FROM gs_article AS a
        ${publicJoins}
        JOIN gs_article_revision_image AS i ON i.site_id=a.site_id AND i.slug=a.slug AND i.revision=${publicRevision}
        JOIN gs_media_asset AS m ON m.site_id=i.site_id AND m.asset_id=i.asset_id
        WHERE a.site_id=? AND a.slug=? AND ${publicClause} AND m.state='approved' AND (? IS NULL OR i.revision=?)`,[siteId,slug,revision,revision]);
      return row??null;
    },
    async moderate(token,id,intent) {
      const actor=await authorize(token,moderators);
      input(idValid(id)&&['approve','retire'].includes(intent),'Invalid media action.');
      return tx(async db=>{
        const [[row]]=await db.execute('SELECT state,uploaded_by FROM gs_media_asset WHERE site_id=? AND asset_id=? FOR UPDATE',[siteId,id]);
        if(!row)fail('NOT_FOUND','Asset not found.');
        if(intent==='approve'&&(row.state!=='private'||String(row.uploaded_by)===String(actor.id)))
          fail('FORBIDDEN','Image approval requires another account and a private asset.');
        if(intent==='retire'&&row.state==='retired')fail('CONFLICT','Image already retired.');
        const state=intent==='approve'?'approved':'retired';
        await db.execute('UPDATE gs_media_asset SET state=? WHERE site_id=? AND asset_id=?',[state,siteId,id]);
        await audit(db,id,actor,state);
        return {id,state};
      });
    },
    async remove(token,id) {
      const actor=await authorize(token,editors);
      input(idValid(id),'Invalid asset.');
      return tx(async db=>{
        await db.execute('SELECT site_id FROM gs_media_quota WHERE site_id=? FOR UPDATE',[siteId]);
        const [[row]]=await db.execute('SELECT state,uploaded_by,byte_size FROM gs_media_asset WHERE site_id=? AND asset_id=? FOR UPDATE',[siteId,id]);
        if(!row)fail('NOT_FOUND','Asset not found.');
        if(row.state==='approved'||(actor.role!=='admin'&&String(row.uploaded_by)!==String(actor.id)))
          fail('FORBIDDEN','Cannot remove a reviewed or another editor’s image.');
        const [[link]]=await db.execute('SELECT revision FROM gs_article_revision_image WHERE site_id=? AND asset_id=? LIMIT 1',[siteId,id]);
        if(link)fail('CONFLICT','Image is retained by article history.');
        await audit(db,id,actor,'deleted');
        await db.execute('DELETE FROM gs_media_asset WHERE site_id=? AND asset_id=?',[siteId,id]);
        await db.execute('UPDATE gs_media_quota SET used_bytes=used_bytes-?,asset_count=asset_count-1 WHERE site_id=?',[row.byte_size,siteId]);
        return {id,removed:true};
      });
    },
  };
}
