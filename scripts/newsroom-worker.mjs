import { createPool } from 'mysql2/promise';
import { resolveMysqlConfig } from '../server/mysql-config.mjs';
import { createPressDesk, pressConfig } from '../cms/press-desk.mjs';
import { createNewsroom } from '../cms/newsroom.mjs';
import { createNewsroomWorker, createOpenAIProvider } from '../cms/newsroom-worker.mjs';

async function main() {
  if(process.env.GAMESHOW_WORKER_ENABLED!=='yes')throw Error('worker_disabled');
  if(process.env.GAMESHOW_MODE!=='editorial')throw Error('editorial_mode_required');
  const env=process.env;
  let provider=null,limits={};
  if(env.GAMESHOW_AI_ENABLED==='yes') {
    limits={maxCallMicrousd:Number(env.GAMESHOW_AI_MAX_CALL_MICROUSD),dailyMicrousd:Number(env.GAMESHOW_AI_DAILY_MICROUSD),monthlyMicrousd:Number(env.GAMESHOW_AI_MONTHLY_MICROUSD)};
    if(!Object.values(limits).every(n=>Number.isSafeInteger(n)&&n>0))throw Error('budget_configuration');
    provider=createOpenAIProvider({key:env.OPENAI_API_KEY,model:env.GAMESHOW_AI_MODEL});
  }
  const pool=createPool({...resolveMysqlConfig(),connectionLimit:3,timezone:'Z',dateStrings:true,connectTimeout:4000});
  try {
    const worker=createNewsroomWorker(pool,createNewsroom(pool),{provider,...limits});
    if(pressConfig()) {
      try {console.log(JSON.stringify({press:await createPressDesk(pool).run()}));}
      catch {console.error('Assessoria indisponível; confira a integração.');}
    }
    await worker.scheduleScans();
    const max=Math.min(100,Math.max(1,Number(env.GAMESHOW_WORKER_BATCH)||10));
    let count=0;while(count<max&&await worker.tick())count++;
    console.log(JSON.stringify({processed:count}));
  } finally {await pool.end();}
}
main().catch(()=>{console.error('Worker indisponível. Confira configuração, schema e orçamento.');process.exitCode=1;});
