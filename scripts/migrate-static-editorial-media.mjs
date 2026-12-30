import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createConnection } from 'mysql2/promise';
import { resolveMysqlConfig } from '../server/mysql-config.mjs';

const siteId='gameshow';
const assets=[
  {slug:'collection-freeciv',source:'game-freeciv.webp',oldPath:'/assets/next-level/media/game-freeciv.webp'},
  {slug:'console-playstation-5-photo',source:'console-preview-playstation-5.webp',oldPath:'/assets/next-level/media/console-preview-playstation-5.webp'},
  {slug:'collection-openttd',source:'game-openttd.webp',oldPath:'/assets/next-level/media/game-openttd.webp'},
  {slug:'collection-factorio-14',source:'game-factorio-14.webp',oldPath:'/assets/next-level/media/game-factorio-14.webp'},
  {slug:'console-sega-saturn-photo',source:'saturn.webp',oldPath:'/assets/next-level/media/saturn.webp'}
].map(async asset=>{
  const bytes=await readFile(new URL('../wp-content/themes/gameshow/design-system/media/'+asset.source,import.meta.url));
  if(bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw Error('Formato de mídia inválido: '+asset.slug);
  const name=createHash('sha256').update(bytes).digest('hex')+'.webp';
  return {...asset,bytes,name,newPath:'/cms-media/'+name};
});

async function main(){
  const args=process.argv.slice(2);
  if(args.length>1||(args.length&&args[0]!=='--apply'))throw Error('Uso: node scripts/migrate-static-editorial-media.mjs [--apply]');
  const apply=args[0]==='--apply',prepared=await Promise.all(assets),connection=await createConnection({...resolveMysqlConfig(),connectTimeout:4000,timezone:'Z'});
  let changed=0;
  try{
    if(apply)await connection.beginTransaction();
    for(const asset of prepared){
      const [rows]=await connection.execute('SELECT payload,state,revision FROM gs_newsroom_record WHERE site_id=? AND kind=\'media\' AND slug=?'+(apply?' FOR UPDATE':''),[siteId,asset.slug]);
      if(rows.length!==1)throw Error('Registro CMS ausente: '+asset.slug);
      const row=rows[0],payload=typeof row.payload==='string'?JSON.parse(row.payload):row.payload;
      if(row.state!=='published'||payload.verified!==true||!payload.proof||!payload.license)throw Error('Registro CMS sem publicação ou direitos verificados: '+asset.slug);
      if(payload.assetPath===asset.newPath){
        const [stored]=await connection.execute('SELECT content FROM gs_media_storage WHERE site_id=? AND object_key=?',[siteId,'file:'+asset.name]);
        if(!stored[0]||!Buffer.from(stored[0].content).equals(asset.bytes))throw Error('Arquivo CMS divergente: '+asset.slug);
        continue;
      }
      if(payload.assetPath!==asset.oldPath)throw Error('Caminho mudou desde a revisão: '+asset.slug);
      if(!apply){changed++;continue;}
      await connection.execute('INSERT IGNORE INTO gs_media_storage(site_id,object_key,content) VALUES(?,?,?)',[siteId,'file:'+asset.name,asset.bytes]);
      const [stored]=await connection.execute('SELECT content FROM gs_media_storage WHERE site_id=? AND object_key=?',[siteId,'file:'+asset.name]);
      if(!stored[0]||!Buffer.from(stored[0].content).equals(asset.bytes))throw Error('Falha ao validar arquivo CMS: '+asset.slug);
      const next={...payload,assetPath:asset.newPath};
      const [updated]=await connection.execute('UPDATE gs_newsroom_record SET payload=?,revision=revision+1 WHERE site_id=? AND kind=\'media\' AND slug=? AND revision=?',[JSON.stringify(next),siteId,asset.slug,row.revision]);
      if(updated.affectedRows!==1)throw Error('Conflito de revisão CMS: '+asset.slug);
      await connection.execute('INSERT INTO gs_newsroom_audit(site_id,actor,action,target,detail) VALUES(?,?,?,?,?)',[
        siteId,'system:media-storage-migration','media-storage-migrate','media:'+asset.slug,
        JSON.stringify({oldPath:asset.oldPath,newPath:asset.newPath,sha256:asset.name.slice(0,64),source:asset.source})
      ]);
      changed++;
    }
    if(apply)await connection.commit();
    else console.log('Plano: '+changed+' registros publicados migrariam para o armazenamento CMS; nenhum dado foi alterado.');
    if(apply)console.log('Migrados para o armazenamento CMS: '+changed+' registros publicados. Créditos, prova, licença e conteúdo preservados.');
  }catch(error){if(apply)await connection.rollback();throw error;}
  finally{await connection.end();}
}
main().catch(()=>{console.error('Migração de mídia CMS não concluída. Verifique estado dos registros e permissões.');process.exitCode=1;});
