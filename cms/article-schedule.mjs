import { createAdminAuth } from './admin-auth.mjs';
import { EditorialError } from './editorial.mjs';
import { articleRevisionImageId, writeArticleRevisionImage } from './article-media.mjs';

const MAX_VERSION=4294967295;
const writers=['editor','publisher','admin'];
const publishers=['publisher','admin'];
const validSlug=s=>typeof s==='string'&&s.length<=120&&s===s.trim()&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(s);
const validVersion=(n,min)=>Number.isSafeInteger(n)&&n>=min&&n<MAX_VERSION;
const fail=(code,message)=>{throw new EditorialError(code,message);};

export function scheduleUtc(value){
  const m=typeof value==='string'&&/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)(?::(\d\d))?(Z|[+-]\d\d:\d\d)$/u.exec(value);
  if(!m||m[0]!==value)fail('INVALID_INPUT','Use an explicit ISO date and time zone offset.');
  const [year,month,day,hour,minute,second]=m.slice(1,7).map(x=>Number(x||0));
  const zone=m[7];
  const activeOffset=zone==='Z'?0:Number(zone.slice(1,3))*60+Number(zone.slice(4,6));
  if(year<1000||month<1||month>12||day<1||hour>23||minute>59||second>59||
    (zone!=='Z'&&(Number(zone.slice(4,6))>59||activeOffset>840||zone==='-00:00')))
    fail('INVALID_INPUT','Invalid schedule date or offset.');
  const wall=Date.UTC(year,month-1,day,hour,minute,second);
  if(new Date(wall).getUTCDate()!==day)fail('INVALID_INPUT','Invalid calendar date.');
  const utc=new Date(wall+(zone.startsWith('-')?1:-1)*activeOffset*60000);
  if(utc.getUTCFullYear()<1000||utc.getUTCFullYear()>9999)fail('INVALID_INPUT','UTC date is out of range.');
  return utc.toISOString();
}
const sqlDate=iso=>iso.slice(0,19).replace('T',' ');
const selectFields=`slug,article_revision AS articleRevision,version,
  DATE_FORMAT(publish_at,'%Y-%m-%dT%H:%i:%s.000Z') AS at,status,
  publisher_id AS publisherId,(publish_at<=UTC_TIMESTAMP(6)) AS due`;
const publicFields=({slug,articleRevision,version,at,status})=>({slug,articleRevision,version,at,status});

export function createArticleSchedule(pool,{siteId}={}){
  const auth=createAdminAuth(pool,{siteId});
  async function authorize(token,roles=publishers){
    const actor=await auth.authenticate(token);
    if(!actor||!roles.includes(actor.role))fail('FORBIDDEN','Scheduling permission required.');
    return actor;
  }
  async function tx(work){
    const db=await pool.getConnection();
    try{await db.beginTransaction();const result=await work(db);await db.commit();return result;}
    catch(err){await db.rollback().catch(()=>{});throw err;}
    finally{db.release();}
  }
  async function articleLock(db,slug){
    const [[row]]=await db.execute('SELECT state,revision,title,summary,body FROM gs_article WHERE site_id=? AND slug=? FOR UPDATE',[siteId,slug]);
    return row;
  }
  async function scheduleRow(db,slug,lock=false){
    const [[row]]=await db.execute('SELECT '+selectFields+' FROM gs_article_schedule WHERE site_id=? AND slug=?'+(lock?' FOR UPDATE':''),[siteId,slug]);
    return row;
  }
  async function independentPublisher(db,slug,id){
    const [[allowed]]=await db.execute(`SELECT id FROM gs_admin_account
      WHERE site_id=? AND id=? AND disabled_at IS NULL AND role IN ('publisher','admin') FOR UPDATE`,[siteId,id]);
    const [[submission]]=await db.execute(`SELECT actor_id FROM gs_article_revision
      WHERE site_id=? AND slug=? AND event='submitted' ORDER BY revision DESC LIMIT 1`,[siteId,slug]);
    return allowed&&submission&&String(submission.actor_id)!==String(id);
  }
  async function matchesApproval(db,slug,article,revision){
    if(!article||article.state!=='approved'||article.revision!==revision||!validVersion(revision,1))return false;
    const [[snapshot]]=await db.execute(`SELECT title,summary,body FROM gs_article_revision
      WHERE site_id=? AND slug=? AND revision=? AND state='approved' AND event='approved'`,[siteId,slug,revision]);
    return snapshot&&['title','summary','body'].every(key=>snapshot[key]===article[key]);
  }
  async function event(db,record,action,actorId){
    await db.execute(`INSERT INTO gs_article_schedule_event
      (site_id,slug,version,article_revision,actor_id,event,publish_at,occurred_at) VALUES (?,?,?,?,?,?,?,UTC_TIMESTAMP(6))`,
      [siteId,record.slug,record.version,record.articleRevision,actorId,action,sqlDate(record.at)]);
  }
  async function finish(db,row,status,action,actorId){
    await db.execute('UPDATE gs_article_schedule SET status=?,version=version+1 WHERE site_id=? AND slug=?',
      [status,siteId,row.slug]);
    const record={...publicFields(row),status,version:row.version+1};
    await event(db,record,action,actorId);
    return record;
  }
  function validateLimit(limit){
    if(!Number.isSafeInteger(limit)||limit<1||limit>100)fail('INVALID_INPUT','Invalid scheduling batch size.');
  }
  async function due(limit){
    validateLimit(limit);
    const [rows]=await pool.execute(`SELECT slug FROM gs_article_schedule WHERE site_id=? AND status='pending'
      AND publish_at<=UTC_TIMESTAMP(6) ORDER BY publish_at,slug LIMIT ?`,[siteId,limit]);
    return rows;
  }
  return {
    async get(token,slug){
      await authorize(token,writers);
      if(!validSlug(slug))fail('INVALID_INPUT','Invalid article slug.');
      const row=await scheduleRow(pool,slug);
      return row?publicFields(row):null;
    },
    async history(token,slug){
      await authorize(token,writers);
      if(!validSlug(slug))fail('INVALID_INPUT','Invalid article slug.');
      const [events]=await pool.execute(`SELECT version,article_revision AS articleRevision,event,actor_id AS actorId,
        DATE_FORMAT(publish_at,'%Y-%m-%dT%H:%i:%s.000Z') AS at,
        DATE_FORMAT(occurred_at,'%Y-%m-%dT%H:%i:%s.%fZ') AS recordedAt
        FROM gs_article_schedule_event WHERE site_id=? AND slug=? ORDER BY version DESC LIMIT 30`,[siteId,slug]);
      return events.map(row=>({...row,actorId:String(row.actorId)}));
    },
    async schedule(token,slug,revision,options={}){
      const actor=await authorize(token);
      if(!options||typeof options!=='object'||Array.isArray(options))fail('INVALID_INPUT','Invalid schedule options.');
      const {at,expectedVersion=0}=options;
      if(!validSlug(slug)||!validVersion(revision,1)||!validVersion(expectedVersion,0)||expectedVersion>=MAX_VERSION-1)
        fail('INVALID_INPUT','Invalid article or schedule version.');
      const utc=scheduleUtc(at);
      return tx(async db=>{
        const article=await articleLock(db,slug);
        if(!article)fail('NOT_FOUND','Article not found.');
        if(!await matchesApproval(db,slug,article,revision))fail('CONFLICT','Schedule the exact approved revision.');
        const current=await scheduleRow(db,slug,true);
        if((current?.version??0)!==expectedVersion)fail('CONFLICT','Reload the schedule.');
        if(!await independentPublisher(db,slug,actor.id))fail('FORBIDDEN','An independent publisher is required.');
        const [[{ future }]]=await db.execute('SELECT CAST(? AS DATETIME(6))>UTC_TIMESTAMP(6) AS future',[sqlDate(utc)]);
        if(Number(future)!==1)fail('INVALID_INPUT','Schedule time must be in the future.');
        const row={slug,articleRevision:revision,version:expectedVersion+1,at:utc,status:'pending'};
        // Keep one monotonic history per article; all schedule mutations lock the article first.
        if(current)await db.execute(`UPDATE gs_article_schedule SET article_revision=?,version=?,publisher_id=?,publish_at=?,status='pending'
          WHERE site_id=? AND slug=?`,[revision,row.version,actor.id,sqlDate(utc),siteId,slug]);
        else await db.execute(`INSERT INTO gs_article_schedule (site_id,slug,article_revision,version,publisher_id,publish_at,status)
          VALUES (?,?,?,?,?,?,'pending')`,[siteId,slug,revision,row.version,actor.id,sqlDate(utc)]);
        await event(db,row,current?.status==='pending'?'rescheduled':'scheduled',actor.id);
        return row;
      });
    },
    async cancel(token,slug,expectedVersion){
      const actor=await authorize(token);
      if(!validSlug(slug)||!validVersion(expectedVersion,1))fail('INVALID_INPUT','Invalid schedule version.');
      return tx(async db=>{
        if(!await articleLock(db,slug))fail('NOT_FOUND','Article not found.');
        const row=await scheduleRow(db,slug,true);
        if(!row)fail('NOT_FOUND','Schedule not found.');
        if(row.status!=='pending'||row.version!==expectedVersion)fail('CONFLICT','Reload the pending schedule.');
        if(!await independentPublisher(db,slug,actor.id))fail('FORBIDDEN','An independent publisher is required.');
        return finish(db,row,'cancelled','cancelled',actor.id);
      });
    },
    // Operator/cron only; never mount these two operations as public HTTP routes.
    async planDue({limit=25}={}){return {due:(await due(limit)).length};},
    async runDue({limit=25}={}){
      const candidates=await due(limit), result={considered:candidates.length,published:0,blocked:0,skipped:0,failed:0};
      for(const {slug} of candidates){
        try{
          const outcome=await tx(async db=>{
            const article=await articleLock(db,slug);
            const row=await scheduleRow(db,slug,true);
            if(!row||row.status!=='pending'||Number(row.due)!==1)return 'skipped';
            if(!validVersion(row.version,1))throw Error('Scheduling version limit reached.');
            if(!await matchesApproval(db,slug,article,row.articleRevision)){
              await finish(db,row,'blocked','article_changed',row.publisherId);return 'blocked';
            }
            if(!await independentPublisher(db,slug,row.publisherId)){
              await finish(db,row,'blocked','publisher_ineligible',row.publisherId);return 'blocked';
            }
            const revision=article.revision+1;
            await db.query('SAVEPOINT gs_before_scheduled_publication');
            await db.execute(`UPDATE gs_article SET state='published',revision=?,published_at=UTC_TIMESTAMP(6)
              WHERE site_id=? AND slug=?`,[revision,siteId,slug]);
            await db.execute(`INSERT INTO gs_article_revision (site_id,slug,revision,state,event,actor_id,title,summary,body)
              VALUES (?,?,?,'published','published',?,?,?,?)`,[siteId,slug,revision,row.publisherId,article.title,article.summary,article.body]);
            await db.execute(`INSERT INTO gs_article_revision_category (site_id,slug,revision,category_slug)
              SELECT site_id,slug,?,category_slug FROM gs_article_revision_category WHERE site_id=? AND slug=? AND revision=?`,
              [revision,siteId,slug,article.revision]);
            await db.execute(`INSERT INTO gs_article_revision_tag (site_id,slug,revision,tag_slug)
              SELECT site_id,slug,?,tag_slug FROM gs_article_revision_tag WHERE site_id=? AND slug=? AND revision=?`,
              [revision,siteId,slug,article.revision]);
            try{
              const assetId=await articleRevisionImageId(db,{siteId,slug,revision:article.revision});
              await writeArticleRevisionImage(db,{siteId,slug,revision,assetId,state:'published'});
            }catch(err){
              if(!['INVALID_INPUT','CONFLICT','FORBIDDEN','NOT_FOUND'].includes(err?.code))throw err;
              await db.query('ROLLBACK TO SAVEPOINT gs_before_scheduled_publication');
              await finish(db,row,'blocked','media_unavailable',row.publisherId);return 'blocked';
            }
            await db.execute('DELETE FROM gs_article_correction WHERE site_id=? AND slug=?',[siteId,slug]);
            await finish(db,row,'published','published',row.publisherId);
            return 'published';
          });
          result[outcome]++;
        }catch{result.failed++;}
      }
      return result;
    }
  };
}
