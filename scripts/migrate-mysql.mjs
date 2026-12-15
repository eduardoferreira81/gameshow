import { createConnection } from 'mysql2/promise';
import { migrateEditorial } from '../cms/migrate.mjs';
import { resolveMysqlConfig } from '../server/mysql-config.mjs';

async function main() {
  const args=process.argv.slice(2);
  if (args.length>1 || (args.length&&args[0]!=='--apply')) {
    throw Error('Uso: node scripts/migrate-mysql.mjs [--apply]');
  }
  const apply=args[0]==='--apply';
  const config=resolveMysqlConfig();
  if (apply && process.env.GAMESHOW_MIGRATION_CONFIRM!==config.database) {
    throw Error('Confirme o schema alvo em GAMESHOW_MIGRATION_CONFIRM');
  }
  const connection=await createConnection({...config, connectTimeout:4000});
  try {
    const result=await migrateEditorial(connection,{apply});
    console.log(JSON.stringify(result));
  } finally {
    await connection.end();
  }
}
main().catch(()=>{ console.error('Migração MySQL não concluída. Confira configuração, confirmação, permissões e estado do schema.'); process.exitCode=1; });
