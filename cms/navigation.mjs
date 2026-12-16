import { defaultNavigation, navigationSections, validNavigation } from '../config/navigation.mjs';
import { createAdminAuth } from './admin-auth.mjs';
import { EditorialError } from './editorial.mjs';

export function createNavigation(pool,{siteId}={}) {
  const auth=createAdminAuth(pool,{siteId});
  const invalid=()=>new EditorialError('INVALID_INPUT','Invalid navigation.');
  const conflict=()=>new EditorialError('CONFLICT','Reload the latest navigation.');
  async function authorize(token){
    const actor=await auth.authenticate(token);
    if(actor?.role!=='admin')throw new EditorialError('FORBIDDEN','Administrator required.');
    return actor;
  }
  const maxRevision=4294967295;
  const validRevision=(revision,upper=maxRevision)=> Number.isSafeInteger(revision)&&revision>=0&&revision<=upper;
  function parse(row){
    const sections=typeof row.sections==='string'?JSON.parse(row.sections):row.sections;
    if(!validNavigation(sections))throw new Error('Invalid persisted navigation.');
    return {revision:row.revision,sections};
  }
  async function read(){
    const [[row]]=await pool.execute(`SELECT revision,ordered_sections AS sections
      FROM gs_navigation_revision WHERE site_id=? ORDER BY revision DESC LIMIT 1`,[siteId]);
    if(!row)return {revision:0,sections:[...defaultNavigation]};
    return parse(row);
  }
  async function view(current){
    const [rows]=await pool.execute(`SELECT revision,ordered_sections AS sections
      FROM gs_navigation_revision WHERE site_id=? AND revision<? ORDER BY revision DESC LIMIT 12`,[siteId,current.revision]);
    return {...current,options:navigationSections,history:[...rows.map(parse),...(current.revision>0?[{revision:0,sections:[...defaultNavigation]}]:[])]};
  }
  async function append(actor,expectedRevision,sections){
    if((await read()).revision!==expectedRevision)throw conflict();
    const revision=expectedRevision+1;
    try {
      await pool.execute('INSERT INTO gs_navigation_revision (site_id,revision,ordered_sections,actor_id) VALUES (?,?,?,?)',
        [siteId,revision,JSON.stringify(sections),actor.id]);
    } catch(error){
      if(error?.code==='ER_DUP_ENTRY')throw conflict();
      throw error;
    }
    return view({revision,sections});
  }
  return {
    async publicSections(){return (await read()).sections;},
    async get(token){await authorize(token);return view(await read());},
    async save(token,expectedRevision,sections){
      const actor=await authorize(token);
      if(!validRevision(expectedRevision,maxRevision-1)||!validNavigation(sections))throw invalid();
      return append(actor,expectedRevision,sections);
    },
    async restore(token,expectedRevision,sourceRevision){
      const actor=await authorize(token);
      if(!validRevision(expectedRevision,maxRevision-1)||!validRevision(sourceRevision)||sourceRevision>=expectedRevision)
        throw invalid();
      if((await read()).revision!==expectedRevision)throw conflict();
      if(sourceRevision===0)return append(actor,expectedRevision,[...defaultNavigation]);
      const [[row]]=await pool.execute(`SELECT revision,ordered_sections AS sections
        FROM gs_navigation_revision WHERE site_id=? AND revision=?`,[siteId,sourceRevision]);
      if(!row)throw new EditorialError('NOT_FOUND','Navigation revision not found.');
      return append(actor,expectedRevision,parse(row).sections);
    }
  };
}
