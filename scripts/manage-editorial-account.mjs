import { createPool } from 'mysql2/promise';
import { resolveMysqlConfig } from '../server/mysql-config.mjs';
import { createAdminOperator } from '../cms/admin-operator.mjs';
import { createAdminAuth } from '../cms/admin-auth.mjs';

async function passwordFromPipe(){
  if(process.stdin.isTTY)throw Error('Use uma entrada protegida.');
  const chunks=[];
  let bytes=0;
  for await(const chunk of process.stdin){
    bytes+=chunk.length;
    if(bytes>258)throw Error('Entrada excede limite.');
    chunks.push(chunk);
  }
  const buffer=Buffer.concat(chunks);
  try{return new TextDecoder('utf-8',{fatal:true}).decode(buffer).replace(/\r?\n$/u,'');}
  finally{buffer.fill(0);for(const chunk of chunks)chunk.fill(0);}
}
try{
  const args=process.argv.slice(2),[action,siteId,login,role]=args;
  const expected={create:4,disable:3,recover:3};
  if(!Object.hasOwn(expected,action)||args.length!==expected[action])throw Error('Argumentos inválidos.');
  const cfg=resolveMysqlConfig();
  if(process.env.GAMESHOW_ACCOUNT_CONFIRM!==cfg.database)throw Error('Schema não confirmado.');
  const password=action==='disable'?null:await passwordFromPipe();
  const pool=createPool({...cfg,connectionLimit:1,connectTimeout:4000});
  try{
    const operator=createAdminOperator(pool,{siteId});
    const ok=action==='create'?await operator.provision(login,role,password)
      :action==='disable'?await operator.disable(login)
      :await createAdminAuth(pool,{siteId}).recover(login,password);
    if(!ok)throw Error('Conta não encontrada.');
    console.log('Operação administrativa registrada.');
  }finally{await pool.end();}
}catch{
  console.error('Operação recusada. Confira ação, conta, schema e segurança da entrada.');
  process.exitCode=1;
}
