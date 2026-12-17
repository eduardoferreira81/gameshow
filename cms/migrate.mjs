import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const submissionMigration = '005-article-submissions.sql';
const migrations = [
  ['001-editorial.sql', ['gs_article']],
  ['002-admin-auth.sql', ['gs_admin_account', 'gs_admin_session', 'gs_admin_auth_event']],
  ["003-console-articles.sql", ["gs_console_article"]],
  ['004-console-library.sql', ['gs_console_manufacturer', 'gs_console_generation', 'gs_console_region', 'gs_console_source', 'gs_console', 'gs_console_model', 'gs_console_specification', 'gs_console_image']],
  [submissionMigration, ['gs_article_submission', 'gs_article_transition_event']],
  ['005-console-editorial.sql', ['gs_console_editorial_event']],
  ['006-console-reference.sql', ['gs_console_revision', 'gs_console_sales', 'gs_console_accessory', 'gs_game', 'gs_game_platform']],
  ['007-console-citations.sql', ['gs_console_citation']],
  ['008-console-citation-audit.sql', ['gs_console_citation_audit']],
  ['009-article-revisions.sql', ['gs_article_revision']],
  ['010-article-categories.sql',['gs_editorial_category','gs_article_category','gs_article_revision_category']],
  ['011-article-media.sql',['gs_media_quota','gs_media_asset','gs_media_event','gs_article_revision_image']],
  ['012-article-schedule.sql',['gs_article_schedule','gs_article_schedule_event']],
  ['013-account-provisioning.sql',['gs_admin_account_event']],
  ['014-article-corrections.sql',['gs_article_correction']],
  ['015-article-tags.sql',['gs_editorial_tag','gs_article_tag','gs_article_revision_tag']],
  ['016-navigation.sql',['gs_navigation_revision']],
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
    function matchesPrefix(lineage) {
      return applied.every((entry,index)=>{
        const file=lineage[index];
        return file && entry.filename===file.name && entry.sha256===file.hash &&
          file.tables.every(table=>tables.has(table));
      });
    }
    // Accept both exact historical lineages. Adding the missing submissions
    // migration first converts a draft lineage to the canonical ordering.
    if (!matchesPrefix(files) &&
      !matchesPrefix(files.filter(file=>file.name!==submissionMigration))) {
      throw Error('Histórico de schema não corresponde aos arquivos versionados');
    }
    const appliedNames=new Set(applied.map(entry=>entry.filename));
    const pending=files.filter(file=>!appliedNames.has(file.name));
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
