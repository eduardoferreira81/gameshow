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
  input(payload&&Object.getPrototypeOf(payload)===Object.prototype&&Object.keys(payload).length===3,'Invalid fields.');
  const {title,summary,body}=payload;
  input(typeof title==='string'&&title.trim()&&title.length<=200&&
    typeof summary==='string'&&summary.length<=600&&typeof body==='string'&&body.length<=24000&&articleBlocks(body).length>0,
    'Invalid article content.');
  return {title:title.trim(),summary:summary.trim(),body};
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
  const record=(db,entry,event,actor)=>db.execute(
    `INSERT INTO gs_article_revision (site_id,slug,revision,state,event,actor_id,title,summary,body) VALUES (?,?,?,?,?,?,?,?,?)`,
    [siteId,entry.slug,entry.revision,entry.state,event,actor.id,entry.title,entry.summary,entry.body]);
  async function mutate(token,id,revision,roles,run){
    const actor=await authorize(token,roles);
    input(slug(id)&&Number.isSafeInteger(revision)&&revision>=1&&revision<4294967295,'Invalid revision.');
    return tx(async db=>{
      const [[row]]=await db.execute('SELECT '+view+' FROM gs_article WHERE site_id=? AND slug=? FOR UPDATE',[siteId,id]);
      if(!row)fail('NOT_FOUND','Article not found.');
      if(row.revision!==revision)fail('CONFLICT','Reload the latest revision.');
      const {next,event}=await run(db,row,actor);
      const state=next.state;
      await db.execute(`UPDATE gs_article SET title=?,summary=?,body=?,state=?,revision=?,
        published_at=CASE WHEN ?='published' THEN UTC_TIMESTAMP(6) ELSE published_at END
        WHERE site_id=? AND slug=?`,[next.title,next.summary,next.body,state,next.revision,state,siteId,id]);
      await record(db,next,event,actor);
      return next;
    });
  }
  return {
    async list(token, {query='', state='', after=''}={}){
      await authorize(token);
      input(typeof query==='string'&&query.length<=100&&
        (state===''||['draft','review','approved','published','archived'].includes(state))&&
        (after===''||slug(after)),'Invalid newsroom filters.');
      const params=[siteId];
      const where=['site_id=?'];
      if(state){where.push('state=?');params.push(state);}
      if(after){where.push('slug>?');params.push(after);}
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
      const [[row]]=await pool.execute('SELECT '+view+' FROM gs_article WHERE site_id=? AND slug=?',[siteId,id]);
      return row??null;
    },
    async history(token,id){
      await authorize(token);input(slug(id),'Invalid slug.');
      const [rows]=await pool.execute(`SELECT revision,state,event,title FROM gs_article_revision
        WHERE site_id=? AND slug=? ORDER BY revision DESC LIMIT 20`,[siteId,id]);
      return rows;
    },
    async create(token,id,payload){
      const actor=await authorize(token,writers);input(slug(id),'Invalid slug.');
      const entry={slug:id,...content(payload),state:'draft',revision:1};
      return tx(async db=>{
        await db.execute('INSERT INTO gs_article (site_id,slug,title,summary,body) VALUES (?,?,?,?,?)',
          [siteId,id,entry.title,entry.summary,entry.body]);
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
        return {next:{...row,...snapshot,revision:revision+1},event:'restored'};
      });
    },
    transition(token,id,revision,intent){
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
