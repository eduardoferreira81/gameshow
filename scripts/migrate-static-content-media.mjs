import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {Resvg} from '@resvg/resvg-js';
import {createConnection,createPool} from 'mysql2/promise';
import {createNewsroom} from '../cms/newsroom.mjs';
import {resolveMysqlConfig} from '../server/mysql-config.mjs';

const siteId='gameshow';
const staticPrefix='/assets/next-level/media/';
const parse=value=>typeof value==='string'?JSON.parse(value):value;

async function assetFor(path){
  if(typeof path!=='string'||!path.startsWith(staticPrefix))throw Error('Caminho estático inválido.');
  const relative=path.slice(staticPrefix.length);
  if(!/^[a-z0-9/-]+\.(?:webp|png|svg)$/.test(relative)||relative.split('/').some(part=>!part||part==='..'))
    throw Error('Nome de arquivo inválido.');
  const source=new URL('../wp-content/themes/gameshow/design-system/media/'+relative,import.meta.url);
  let bytes=await readFile(source),extension=relative.split('.').pop();
  if(extension==='svg'){
    const svg=bytes.toString('utf8');
    if(/<script\b|\bon\w+\s*=|<foreignObject\b|(?:href|src)=["']https?:/i.test(svg))throw Error('SVG com conteúdo ativo ou externo.');
    bytes=Buffer.from(new Resvg(svg).render().asPng());
    extension='png';
  }
  const name=createHash('sha256').update(bytes).digest('hex')+'.'+extension;
  return {bytes,name,path:'/cms-media/'+name,source:relative};
}

async function main(){
  const args=process.argv.slice(2);
  if(args.length>1||(args.length&&args[0]!=='--apply'))throw Error('Uso: node scripts/migrate-static-content-media.mjs [--apply]');
  const apply=args[0]==='--apply',config={...resolveMysqlConfig(),connectTimeout:4000,timezone:'Z'},pool=createPool(config),connection=await createConnection(config);
  let changedMedia=0,changedConsoles=0,createdMedia=0;
  try{
    const newsroom=createNewsroom(pool,{siteId});
    const [mediaRecords,consoleRecords]=await Promise.all([newsroom.publicRecords('media'),newsroom.publicRecords('console')]);
    const plans=new Map();
    for(const record of mediaRecords){
      const oldPath=record.payload?.assetPath;
      if(oldPath?.startsWith(staticPrefix))plans.set(record.slug,{slug:record.slug,oldPath,...await assetFor(oldPath)});
    }
    const mediaPaths=new Map(mediaRecords.map(r=>[r.slug,r.payload?.assetPath]));
    for(const plan of plans.values())mediaPaths.set(plan.slug,plan.path);

    const consolePlans=[];
    for(const record of consoleRecords){
      const payload=record.payload,image=payload.image;
      if(!image?.path?.startsWith(staticPrefix))continue;
      let mediaSlug=payload.imageMedia,path=mediaSlug?mediaPaths.get(mediaSlug):null;
      if(!mediaSlug||!path){
        if(!image.source||!image.credit||!image.license)throw Error('Foto de plataforma sem crédito, fonte ou licença: '+record.slug);
        mediaSlug='console-'+record.slug+'-photo';
        const existing=await connection.execute("SELECT state,payload FROM gs_newsroom_record WHERE site_id=? AND kind='media' AND slug=?",[siteId,mediaSlug]);
        if(existing[0].length)throw Error('Registro CMS existente exige revisão: '+mediaSlug);
        const asset=await assetFor(image.path);
        path=asset.path;
        plans.set(mediaSlug,{slug:mediaSlug,created:true,oldPath:null,...asset,payload:{title:payload.title+' · foto do console',
          assetType:'console-photo',consoleSlug:record.slug,platformSlug:record.slug,assetPath:asset.path,
          sourceUrl:image.source,credit:image.credit,license:image.license,proof:image.source,alt:payload.title,verified:true,
          ...(Number.isInteger(image.width)?{width:image.width}:{}),...(Number.isInteger(image.height)?{height:image.height}:{})}});
        mediaSlug&&mediaPaths.set(mediaSlug,path);
        createdMedia++;
      }
      consolePlans.push({slug:record.slug,revision:Number(record.revision),oldPath:image.path,newPath:path,mediaSlug});
    }

    if(!apply){
      console.log('Plano: '+plans.size+' mídias publicadas no armazenamento CMS; '+createdMedia+' novo registro de foto; '+consolePlans.length+' fichas de plataforma atualizadas. Nenhum dado foi alterado.');
      return;
    }
    await connection.beginTransaction();
    for(const plan of plans.values()){
      if(plan.created){
        await connection.execute('INSERT IGNORE INTO gs_media_storage(site_id,object_key,content) VALUES(?,?,?)',[siteId,'file:'+plan.name,plan.bytes]);
        const [stored]=await connection.execute('SELECT content FROM gs_media_storage WHERE site_id=? AND object_key=?',[siteId,'file:'+plan.name]);
        if(!stored[0]||!Buffer.from(stored[0].content).equals(plan.bytes))throw Error('Falha ao validar arquivo CMS: '+plan.slug);
        await connection.execute("INSERT INTO gs_newsroom_record(site_id,kind,slug,payload,state,revision) VALUES(?,'media',?,?,'published',1)",[siteId,plan.slug,JSON.stringify(plan.payload)]);
        await connection.execute('INSERT INTO gs_newsroom_audit(site_id,actor,action,target,detail) VALUES(?,?,?,?,?)',[
          siteId,'system:media-storage-migration','media-storage-migrate','media:'+plan.slug,
          JSON.stringify({oldPath:null,newPath:plan.path,sha256:plan.name.slice(0,64),source:plan.source})
        ]);
        changedMedia++;continue;
      }
      const [rows]=await connection.execute("SELECT payload,state,revision FROM gs_newsroom_record WHERE site_id=? AND kind='media' AND slug=? FOR UPDATE",[siteId,plan.slug]);
      if(rows.length!==1)throw Error('Registro CMS ausente: '+plan.slug);
      const row=rows[0],payload=parse(row.payload);
      if(row.state!=='published'||payload.verified!==true||!payload.proof||!payload.license)throw Error('Mídia sem publicação ou direitos verificados: '+plan.slug);
      if(payload.assetPath===plan.path){
        const [stored]=await connection.execute('SELECT content FROM gs_media_storage WHERE site_id=? AND object_key=?',[siteId,'file:'+plan.name]);
        if(!stored[0]||!Buffer.from(stored[0].content).equals(plan.bytes))throw Error('Arquivo CMS divergente: '+plan.slug);
        continue;
      }
      if(payload.assetPath!==plan.oldPath)throw Error('Caminho mudou desde a revisão: '+plan.slug);
      await connection.execute('INSERT IGNORE INTO gs_media_storage(site_id,object_key,content) VALUES(?,?,?)',[siteId,'file:'+plan.name,plan.bytes]);
      const [stored]=await connection.execute('SELECT content FROM gs_media_storage WHERE site_id=? AND object_key=?',[siteId,'file:'+plan.name]);
      if(!stored[0]||!Buffer.from(stored[0].content).equals(plan.bytes))throw Error('Falha ao validar arquivo CMS: '+plan.slug);
      const next={...payload,assetPath:plan.path};
      const [updated]=await connection.execute("UPDATE gs_newsroom_record SET payload=?,revision=revision+1 WHERE site_id=? AND kind='media' AND slug=? AND revision=?",[JSON.stringify(next),siteId,plan.slug,row.revision]);
      if(updated.affectedRows!==1)throw Error('Conflito de revisão CMS: '+plan.slug);
      await connection.execute('INSERT INTO gs_newsroom_audit(site_id,actor,action,target,detail) VALUES(?,?,?,?,?)',[
        siteId,'system:media-storage-migration','media-storage-migrate','media:'+plan.slug,
        JSON.stringify({oldPath:plan.oldPath,newPath:plan.path,sha256:plan.name.slice(0,64),source:plan.source})
      ]);
      changedMedia++;
    }

    for(const plan of consolePlans){
      const [rows]=await connection.execute("SELECT payload,state,revision FROM gs_newsroom_record WHERE site_id=? AND kind='console' AND slug=? FOR UPDATE",[siteId,plan.slug]);
      if(rows.length!==1||rows[0].state!=='published')throw Error('Ficha de plataforma indisponível: '+plan.slug);
      const row=rows[0],payload=parse(row.payload);
      if(payload.image?.path===plan.newPath&&payload.imageMedia===plan.mediaSlug)continue;
      if(payload.image?.path!==plan.oldPath)throw Error('Imagem da ficha mudou desde a revisão: '+plan.slug);
      const next={...payload,image:{...payload.image,path:plan.newPath},imageMedia:plan.mediaSlug};
      const [updated]=await connection.execute("UPDATE gs_newsroom_record SET payload=?,revision=revision+1 WHERE site_id=? AND kind='console' AND slug=? AND revision=?",[JSON.stringify(next),siteId,plan.slug,row.revision]);
      if(updated.affectedRows!==1)throw Error('Conflito de revisão da ficha: '+plan.slug);
      await connection.execute('INSERT INTO gs_newsroom_audit(site_id,actor,action,target,detail) VALUES(?,?,?,?,?)',[
        siteId,'system:media-storage-migration','media-storage-migrate','console:'+plan.slug,
        JSON.stringify({oldPath:plan.oldPath,newPath:plan.newPath,media:plan.mediaSlug})
      ]);
      changedConsoles++;
    }
    await connection.commit();
    console.log('Migração CMS concluída: '+changedMedia+' mídias e '+changedConsoles+' fichas atualizadas; '+createdMedia+' foto(s) vinculada(s).');
  }catch(error){if(apply)await connection.rollback();throw error;}
  finally{await connection.end();await pool.end();}
}
main().catch(error=>{console.error('Migração de mídia de conteúdo não concluída: '+(error?.message??error?.code??'erro desconhecido'));process.exitCode=1;});

