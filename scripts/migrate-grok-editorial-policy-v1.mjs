import {createConnection} from 'mysql2/promise';
import {grokAutonomousPublicationPolicyVersion as version,grokAutonomousPublicationRule as rule} from '../cms/editorial-policy.mjs';
import {resolveMysqlConfig} from '../server/mysql-config.mjs';

const siteId='gameshow';
const parse=value=>typeof value==='string'?JSON.parse(value):value;
async function main(){
  const apply=process.argv[2]==='--apply';
  if(process.argv.length>3||process.argv[2]&&process.argv[2]!=='--apply')throw Error('Uso: node scripts/migrate-grok-editorial-policy-v1.mjs [--apply]');
  const connection=await createConnection({...resolveMysqlConfig(),connectTimeout:4000,timezone:'Z'});
  try{
    const [rows]=await connection.execute("SELECT payload,revision FROM gs_newsroom_record WHERE site_id=? AND kind='settings' AND slug='editorial-policy' AND state='published'",[siteId]);
    if(rows.length!==1)throw Error('Política editorial ativa ausente.');
    const current=parse(rows[0].payload),old='Nunca publique automaticamente.';
    let payload=current,policyChanged=false;
    if(Number(current.grokAutonomousPublicationPolicy??0)<version){
      if(!current.prompt.includes(old))throw Error('A política ativa mudou e requer revisão manual da migração.');
      payload={...current,prompt:current.prompt.replace(old,rule),grokAutonomousPublicationPolicy:version};policyChanged=true;
    }
    if(!apply){console.log('Plano v1: política '+(policyChanged?'será atualizada preservando os demais campos':'já está atualizada')+'; permissão autônoma permanece desligada por padrão. Nenhum dado alterado.');return;}
    await connection.beginTransaction();
    await connection.execute('INSERT IGNORE INTO gs_grok_mcp(site_id,autonomous_publish) VALUES(?,0)',[siteId]);
    if(policyChanged){
      const [updated]=await connection.execute("UPDATE gs_newsroom_record SET payload=?,revision=revision+1 WHERE site_id=? AND kind='settings' AND slug='editorial-policy' AND state='published' AND revision=?",[JSON.stringify(payload),siteId,rows[0].revision]);
      if(updated.affectedRows!==1)throw Error('A política mudou durante a migração.');
      await connection.execute('INSERT INTO gs_newsroom_audit(site_id,actor,action,target,detail) VALUES(?,?,?,?,?)',
        [siteId,'system:migration:grok-mcp-v1','editorial-policy:grok-mcp-v1','settings:editorial-policy',JSON.stringify({version,autonomousPublishDefault:false})]);
    }
    await connection.commit();
    console.log('Migração v1 aplicada. Publicação autônoma permanece desligada.');
  }catch(error){await connection.rollback().catch(()=>{});throw error;}
  finally{await connection.end();}
}
main().catch(error=>{console.error('Migração Grok não concluída: '+(error?.message??'erro desconhecido'));process.exitCode=1;});
