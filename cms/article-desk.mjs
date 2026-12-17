import { articleRevisionImageId, writeArticleRevisionImage } from './article-media.mjs';
import { createAdminAuth } from './admin-auth.mjs';
import { EditorialError } from './editorial.mjs';
import { articleBlocks } from './article-format.mjs';

const writers=['editor','admin'];
const reviewers=['publisher','admin'];
const editorial=[...writers,...reviewers];
const slug=v=>typeof v==='string'&&v.length<=120&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);
const fail=(code,message)=>{throw new EditorialError(code,message);};
const input=(ok,message)=>{if(!ok)fail('INVALID_INPUT',message);};
const view='slug,title,summary,body,state,revision';
function content(payload){
  input(payload&&Object.getPrototypeOf(payload)===Object.prototype&&Object.keys(payload).every(k=>['title','summary','body','category','image','tags'].includes(k)),'Invalid fields.');
  const {title,summary,body,category,image,tags}=payload;
  input(typeof title==='string'&&title.trim()&&title.length<=200&&
    typeof summary==='string'&&summary.length<=600&&typeof body==='string'&&body.length<=24000&&articleBlocks(body).length>0,
    'Invalid article content.');
  input(category===undefined||category===''||slug(category),'Invalid category.');
  input(image===undefined||image===''||typeof image==='string'&&/^[a-f0-9]{32}$/u.test(image),'Invalid image.');
  input(tags===undefined||Array.isArray(tags)&&tags.length<=8&&tags.every(slug)&&new Set(tags).size===tags.length,'Invalid tags.');
  return {...(tags===undefined?{}:{tags:[...tags].sort()}),title:title.trim(),summary:summary.trim(),body,...(category===undefined?{}:{category:category||null}),
    ...(image===undefined?{}:{image:image||null})};
}
const actions={
  submit:['draft','review','submitted',writers],
  return:['review','draft','returned',reviewers],
  approve:['review','approved','approved',reviewers],
  publish:['approved','published','published',reviewers],
  archive:['published','archived','archived',reviewers],
  reopen:['archived','draft','reopened',reviewers],
};

export function createArticleDesk(pool,{siteId}={}){
  const auth=createAdminAuth(pool,{siteId});
  async function authorize(token,roles=editorial){
    const actor=await auth.authenticate(token);
    if(!actor||!roles.includes(actor.role))fail('FORBIDDEN','Article permission required.');
    return actor;
  }
  async function tx(run){
    const db=await pool.getConnection();
    try{await db.beginTransaction();const result=await run(db);await db.commit();return result;}
    catch(error){
      await db.rollback().catch(()=>{});
      if(error?.code==='ER_DUP_ENTRY')fail('CONFLICT','Article already exists or revision changed.');
      throw error;
    }finally{db.release();}
  }
  async function currentCategory(db,id){
    const [[row]]=await db.execute('SELECT category_slug FROM gs_article_category WHERE site_id=? AND slug=?',[siteId,id]);
    return row?.category_slug??null;
  }
  async function writeCategory(db,id,category){
    if(!category){
      await db.execute('DELETE FROM gs_article_category WHERE site_id=? AND slug=?',[siteId,id]);return;
    }
    const [[exists]]=await db.execute('SELECT slug FROM gs_editorial_category WHERE site_id=? AND slug=?',[siteId,category]);
    if(!exists)fail('INVALID_INPUT','Category does not exist.');
    await db.execute(`INSERT INTO gs_article_category (site_id,slug,category_slug) VALUES (?,?,?)
      ON DUPLICATE KEY UPDATE category_slug=?`,[siteId,id,category,category]);
  }
  async function readTags(db,id,revision){
    const [rows]=revision===undefined
      ?await db.execute('SELECT tag_slug FROM gs_article_tag WHERE site_id=? AND slug=? ORDER BY tag_slug',[siteId,id])
      :await db.execute('SELECT tag_slug FROM gs_article_revision_tag WHERE site_id=? AND slug=? AND revision=? ORDER BY tag_slug',[siteId,id,revision]);
    return rows.map(row=>row.tag_slug);
  }
  async function writeTags(db,id,tags){
    for(const tag of tags){
      const [[existing]]=await db.execute('SELECT slug FROM gs_editorial_tag WHERE site_id=? AND slug=?',[siteId,tag]);
      if(!existing)fail('INVALID_INPUT','Tag does not exist.');
    }
    await db.execute('DELETE FROM gs_article_tag WHERE site_id=? AND slug=?',[siteId,id]);
    for(const tag of tags)await db.execute('INSERT INTO gs_article_tag (site_id,slug,tag_slug) VALUES (?,?,?)',[siteId,id,tag]);
  }
  async function record(db,entry,event,actor){
    await db.execute(
      'INSERT INTO gs_article_revision (site_id,slug,revision,state,event,actor_id,title,summary,body) VALUES (?,?,?,?,?,?,?,?,?)',
      [siteId,entry.slug,entry.revision,entry.state,event,actor.id,entry.title,entry.summary,entry.body]);
    if(entry.category)await db.execute('INSERT INTO gs_article_revision_category (site_id,slug,revision,category_slug) VALUES (?,?,?,?)',
      [siteId,entry.slug,entry.revision,entry.category]);
    for(const tag of entry.tags)await db.execute('INSERT INTO gs_article_revision_tag (site_id,slug,revision,tag_slug) VALUES (?,?,?,?)',[siteId,entry.slug,entry.revision,tag]);
    if(entry.image)await writeArticleRevisionImage(db,{siteId,slug:entry.slug,revision:entry.revision,assetId:entry.image,state:entry.state});
  }
  async function mutate(token,id,revision,roles,run){
    const actor=await authorize(token,roles);
    input(slug(id)&&Number.isSafeInteger(revision)&&revision>=1&&revision<4294967295,'Invalid revision.');
    return tx(async db=>{
      const [[row]]=await db.execute('SELECT '+view+' FROM gs_article WHERE site_id=? AND slug=? FOR UPDATE',[siteId,id]);
      if(!row)fail('NOT_FOUND','Article not found.');
      if(row.revision!==revision)fail('CONFLICT','Reload the latest revision.');
      row.category=await currentCategory(db,id);
      row.tags=await readTags(db,id);
      row.image=await articleRevisionImageId(db,{siteId,slug:id,revision});
      const [[visible]]=await db.execute('SELECT public_revision AS publicRevision FROM gs_article_correction WHERE site_id=? AND slug=?',[siteId,id]);
      row.publicRevision=visible?.publicRevision??null;
      const {next,event}=await run(db,row,actor);
      const state=next.state;
      await db.execute(`UPDATE gs_article SET title=?,summary=?,body=?,state=?,revision=?,
        published_at=CASE WHEN ?='published' AND ?<>'returned' THEN UTC_TIMESTAMP(6) ELSE published_at END
        WHERE site_id=? AND slug=?`,[next.title,next.summary,next.body,state,next.revision,state,event,siteId,id]);
      if(next.category!==row.category)await writeCategory(db,id,next.category);
      if(next.tags.join(',')!==row.tags.join(','))await writeTags(db,id,next.tags);
      await record(db,next,event,actor);
      if(state==='published'){
        await db.execute('DELETE FROM gs_article_correction WHERE site_id=? AND slug=?',[siteId,id]);
        next.publicRevision=null;
      }
      return next;
    });
  }
  return {
    async categories(token){
      await authorize(token);
      return (await pool.execute('SELECT slug,label FROM gs_editorial_category WHERE site_id=? ORDER BY label,slug',[siteId]))[0];
    },
    async createCategory(token,id,label){
      const actor=await authorize(token,['admin']);
      input(slug(id)&&typeof label==='string'&&label.trim()&&label.length<=80,'Invalid category.');
      return tx(async db=>{
        await db.execute('INSERT INTO gs_editorial_category (site_id,slug,label,created_by) VALUES (?,?,?,?)',[siteId,id,label.trim(),actor.id]);
        return {slug:id,label:label.trim()};
      });
    },
    async tags(token){
      await authorize(token);
      return (await pool.execute('SELECT slug,label FROM gs_editorial_tag WHERE site_id=? ORDER BY label,slug',[siteId]))[0];
    },
    async createTag(token,id,label){
      const actor=await authorize(token,['admin']);
      input(slug(id)&&typeof label==='string'&&label.trim()&&label.length<=80,'Invalid tag.');
      return tx(async db=>{
        await db.execute('INSERT INTO gs_editorial_tag (site_id,slug,label,created_by) VALUES (?,?,?,?)',[siteId,id,label.trim(),actor.id]);
        return {slug:id,label:label.trim()};
      });
    },
    async list(token, {query='', state='', after='', category='', tag=''}={}){
      await authorize(token);
      input(typeof query==='string'&&query.length<=100&&
        (state===''||['draft','review','approved','published','archived'].includes(state))&&
        (after===''||slug(after))&&(category===''||slug(category))&&(tag===''||slug(tag)),'Invalid newsroom filters.');
      const params=[siteId];
      const where=['site_id=?'];
      if(state){where.push('state=?');params.push(state);}
      if(after){where.push('slug>?');params.push(after);}
      if(category){where.push('EXISTS (SELECT 1 FROM gs_article_category c WHERE c.site_id=gs_article.site_id AND c.slug=gs_article.slug AND c.category_slug=?)');params.push(category);}
      if(tag){where.push('EXISTS (SELECT 1 FROM gs_article_tag t WHERE t.site_id=gs_article.site_id AND t.slug=gs_article.slug AND t.tag_slug=?)');params.push(tag);}
      if(query.trim()){
        const term='%'+query.trim().replace(/[=%_]/gu,ch=>'='+ch)+'%';
        where.push("(title LIKE ? ESCAPE '=' OR slug LIKE ? ESCAPE '=')");
        params.push(term,term);
      }
      const [rows]=await pool.execute('SELECT slug,title,state,revision FROM gs_article WHERE '+where.join(' AND ')+' ORDER BY slug LIMIT 31',params);
      const hasMore=rows.length===31;
      if(hasMore)rows.pop();
      return {rows,next:hasMore?rows.at(-1).slug:null};
    },
    async get(token,id){
      await authorize(token);input(slug(id),'Invalid slug.');
      const [[row]]=await pool.execute(`SELECT a.slug,title,summary,body,state,a.revision,c.category_slug AS category,i.asset_id AS image,p.public_revision AS publicRevision
        FROM gs_article a LEFT JOIN gs_article_category c ON c.site_id=a.site_id AND c.slug=a.slug
        LEFT JOIN gs_article_revision_image i ON i.site_id=a.site_id AND i.slug=a.slug AND i.revision=a.revision
        LEFT JOIN gs_article_correction p ON p.site_id=a.site_id AND p.slug=a.slug
        WHERE a.site_id=? AND a.slug=?`,[siteId,id]);
      return row?{...row,tags:await readTags(pool,id,row.revision)}:null;
    },
    async history(token,id){
      await authorize(token);input(slug(id),'Invalid slug.');
      const [rows]=await pool.execute(`SELECT revision,state,event,title FROM gs_article_revision
        WHERE site_id=? AND slug=? ORDER BY revision DESC LIMIT 20`,[siteId,id]);
      return rows;
    },
    async create(token,id,payload){
      const actor=await authorize(token,writers);input(slug(id),'Invalid slug.');
      const entry={slug:id,category:null,image:null,tags:[],...content(payload),state:'draft',revision:1};
      return tx(async db=>{
        await db.execute('INSERT INTO gs_article (site_id,slug,title,summary,body) VALUES (?,?,?,?,?)',
          [siteId,id,entry.title,entry.summary,entry.body]);
        if(entry.category)await writeCategory(db,id,entry.category);
        if(entry.tags.length)await writeTags(db,id,entry.tags);
        await record(db,entry,'created',actor);
        return entry;
      });
    },
    edit(token,id,revision,payload){
      return mutate(token,id,revision,writers,async(_db,row)=>{
        if(row.state!=='draft')fail('CONFLICT','Only drafts can be edited.');
        return {next:{...row,...content(payload),revision:revision+1},event:'edited'};
      });
    },
    restore(token,id,revision,from){
      input(Number.isSafeInteger(from)&&from>=1&&from<revision,'Invalid earlier revision.');
      return mutate(token,id,revision,writers,async(db,row)=>{
        if(row.state!=='draft')fail('CONFLICT','Only drafts can be restored.');
        const [[snapshot]]=await db.execute('SELECT title,summary,body FROM gs_article_revision WHERE site_id=? AND slug=? AND revision=?',[siteId,id,from]);
        if(!snapshot)fail('NOT_FOUND','Earlier revision not found.');
        const [[classification]]=await db.execute('SELECT category_slug FROM gs_article_revision_category WHERE site_id=? AND slug=? AND revision=?',[siteId,id,from]);
        return {next:{...row,...snapshot,tags:await readTags(db,id,from),category:classification?.category_slug??null,image:await articleRevisionImageId(db,{siteId,slug:id,revision:from}),revision:revision+1},event:'restored'};
      });
    },
    transition(token,id,revision,intent){
      if(intent==='correct')return mutate(token,id,revision,writers,async(db,row)=>{
        if(row.state!=='published'||row.publicRevision)fail('CONFLICT','Only a published article can be corrected.');
        const [[snapshot]]=await db.execute("SELECT revision FROM gs_article_revision WHERE site_id=? AND slug=? AND revision=? AND state='published'",[siteId,id,revision]);
        if(!snapshot)fail('CONFLICT','Legacy article has no publication snapshot.');
        await db.execute('INSERT INTO gs_article_correction (site_id,slug,public_revision) VALUES (?,?,?)',[siteId,id,revision]);
        return {next:{...row,state:'draft',revision:revision+1,publicRevision:revision},event:'edited'};
      });
      if(intent==='discard-correction')return mutate(token,id,revision,reviewers,async(db,row)=>{
        if(!row.publicRevision||!['draft','review','approved'].includes(row.state))fail('CONFLICT','No correction to discard.');
        const [[snapshot]]=await db.execute(`SELECT v.title,v.summary,v.body,c.category_slug AS category,CASE WHEN m.state='approved' THEN i.asset_id ELSE NULL END AS image
          FROM gs_article_revision v LEFT JOIN gs_article_revision_category c ON c.site_id=v.site_id AND c.slug=v.slug AND c.revision=v.revision
          LEFT JOIN gs_article_revision_image i ON i.site_id=v.site_id AND i.slug=v.slug AND i.revision=v.revision
          LEFT JOIN gs_media_asset m ON m.site_id=i.site_id AND m.asset_id=i.asset_id
          WHERE v.site_id=? AND v.slug=? AND v.revision=?`,[siteId,id,row.publicRevision]);
        return {next:{...row,...snapshot,tags:await readTags(db,id,row.publicRevision),state:'published',revision:revision+1},event:'returned'};
      });
      input(typeof intent==='string'&&Object.hasOwn(actions,intent),'Invalid action.');
      const [from,to,event,roles]=actions[intent];
      return mutate(token,id,revision,roles,async(db,row,actor)=>{
        if(row.state!==from)fail('CONFLICT','Invalid state transition.');
        if(intent==='approve'||intent==='publish'){
          const [[submission]]=await db.execute(`SELECT actor_id FROM gs_article_revision WHERE site_id=? AND slug=? AND event='submitted'
            ORDER BY revision DESC LIMIT 1`,[siteId,id]);
          if(!submission||String(submission.actor_id)===String(actor.id))fail('FORBIDDEN','An independent account must review.');
        }
        return {next:{...row,state:to,revision:revision+1},event};
      });
    },
  };
}
