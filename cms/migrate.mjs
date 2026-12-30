import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const migrations = [
  ['001-editorial.sql', ['gs_article']],
  ['002-admin-auth.sql', ['gs_admin_account', 'gs_admin_session', 'gs_admin_auth_event']],
  ["003-console-articles.sql", ["gs_console_article"]],
  ['004-console-library.sql', ['gs_console_manufacturer', 'gs_console_generation', 'gs_console_region', 'gs_console_source', 'gs_console', 'gs_console_model', 'gs_console_specification', 'gs_console_image']],
  ['005-article-submissions.sql', ['gs_article_submission', 'gs_article_transition_event']],
  ['006-newsroom.sql', ['gs_newsroom_article','gs_newsroom_revision','gs_newsroom_audit','gs_newsroom_record','gs_newsroom_task','gs_newsroom_discovery','gs_newsroom_budget','gs_newsroom_proposal','gs_newsroom_login_limit']],
  ['007-public-analytics.sql', ['gs_public_analytics']],
  ['008-media-storage.sql', ['gs_media_storage']],
  ['009-editorial-commerce.sql', ['gs_commerce_click']],
  ['010-dot-coverage.sql', ['gs_dot_coverage_run']],
  ['011-grok-mcp.sql', ['gs_grok_mcp']],
];

async function load() {
  return Promise.all(migrations.map(async ([name,tables]) => {
    const sql=await readFile(new URL('./migrations/'+name,import.meta.url),'utf8');
    const steps=sql.split(';').map(step=>step.trim()).filter(Boolean);
    if (steps.length!==tables.length || steps.some((step,index)=>
      !step.startsWith('CREATE TABLE IF NOT EXISTS '+tables[index]+' ('))) {
      throw Error('Migração não aditiva ou formato inválido');
    }
    return { name,tables,steps,hash:createHash('sha256').update(sql).digest('hex') };
  }));
}

export async function migrateEditorial(connection, { apply = false } = {}) {
  const files=await load();
  const [[{ active }]]=await connection.query('SELECT DATABASE() AS active');
  if (!active) throw Error('Banco MySQL não selecionado');
  const lock='gs:ddl:'+createHash('sha256').update(active).digest('hex').slice(0,48);
  const [[{ locked }]]=await connection.execute('SELECT GET_LOCK(?,5) AS locked',[lock]);
  if (Number(locked)!==1) throw Error('Migração concorrente ou bloqueada');
  try {
    const [rows]=await connection.query(
      'SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE()');
    const tables=new Set(rows.map(row=>row.name));
    if (tables.size&&!tables.has('gs_schema_migration')) {
      throw Error('Banco não está vazio e não possui histórico de migração Gameshow');
    }
    const allowed=new Set(['gs_schema_migration',...files.flatMap(file=>file.tables)]);
    if ([...tables].some(table=>!allowed.has(table))) throw Error('Banco contém tabelas fora do Gameshow');
    const applied=tables.has('gs_schema_migration')
      ? (await connection.query('SELECT filename, sha256 FROM gs_schema_migration ORDER BY filename'))[0]
      : [];
    if (applied.some((entry,index)=>entry.filename!==files[index]?.name ||
      entry.sha256!==files[index]?.hash || files[index].tables.some(table=>!tables.has(table)))) {
      throw Error('Histórico de schema não corresponde aos arquivos versionados');
    }
    const pending=files.slice(applied.length);
    if (apply && pending.length) {
      await connection.query(`CREATE TABLE IF NOT EXISTS gs_schema_migration (
        filename VARCHAR(90) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
        sha256 CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
        applied_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
      ) ENGINE=InnoDB`);
      for (const file of pending) {
        for (const step of file.steps) await connection.query(step);
        await connection.execute('INSERT INTO gs_schema_migration (filename,sha256) VALUES (?,?)',[file.name,file.hash]);
      }
    }
    return { applied: apply ? pending.map(file=>file.name) : [], pending: apply ? [] : pending.map(file=>file.name) };
  } finally {
    await connection.execute('SELECT RELEASE_LOCK(?)',[lock]);
  }
}
