import { createPool } from 'mysql2/promise';
import { createArticleSchedule } from '../cms/article-schedule.mjs';
import { resolveMysqlConfig } from '../server/mysql-config.mjs';

async function main(){
  const flags=process.argv.slice(2);
  if(flags.length>1||(flags.length===1&&flags[0]!=='--apply'))throw Error('Invalid arguments.');
  const apply=flags[0]==='--apply';
  const siteId=process.env.GAMESHOW_SITE_ID;
  if(!siteId||siteId.length>63||siteId!==siteId.trim()||!(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(siteId)))throw Error('Invalid installation.');
  const config=resolveMysqlConfig();
  if(apply&&process.env.GAMESHOW_SCHEDULE_CONFIRM!==config.database+':'+siteId)throw Error('Unconfirmed target.');
  const pool=createPool({...config,connectTimeout:4000,connectionLimit:2,timezone:'Z',supportBigNumbers:true,bigNumberStrings:true});
  try{
    const worker=createArticleSchedule(pool,{siteId});
    const result=await (apply?worker.runDue():worker.planDue());
    console.log(JSON.stringify(result));
    if(result.failed)process.exitCode=1;
  }finally{await pool.end();}
}
main().catch(()=>{
  console.error('Agendamento não concluído. Confira o modo, a configuração, a confirmação e as migrações.');process.exitCode=1;
});
