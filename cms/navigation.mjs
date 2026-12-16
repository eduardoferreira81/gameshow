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
  async function read(){
    const [[row]]=await pool.execute(`SELECT revision,ordered_sections AS sections
      FROM gs_navigation_revision WHERE site_id=? ORDER BY revision DESC LIMIT 1`,[siteId]);
    if(!row)return {revision:0,sections:[...defaultNavigation]};
    const sections=typeof row.sections==='string'?JSON.parse(row.sections):row.sections;
    if(!validNavigation(sections))throw new Error('Invalid persisted navigation.');
    return {revision:row.revision,sections};
  }
  return {
    async publicSections(){return (await read()).sections;},
    async get(token){await authorize(token);return {...await read(),options:navigationSections};},
    async save(token,expectedRevision,sections){
      const actor=await authorize(token);
      if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||expectedRevision>=4294967295||!validNavigation(sections))
        throw invalid();
      if((await read()).revision!==expectedRevision)throw conflict();
      const revision=expectedRevision+1;
      try {
        // The append-only primary key also rejects concurrent saves from the same base.
        await pool.execute('INSERT INTO gs_navigation_revision (site_id,revision,ordered_sections,actor_id) VALUES (?,?,?,?)',
          [siteId,revision,JSON.stringify(sections),actor.id]);
      } catch(error){
        if(error?.code==='ER_DUP_ENTRY')throw conflict();
        throw error;
      }
      return {revision,sections,options:navigationSections};
    }
  };
}
