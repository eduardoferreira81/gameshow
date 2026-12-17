import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import sharp from 'sharp';
import { createAdminAuth,hashAdminPassword } from './admin-auth.mjs';
import { createArticleDesk } from './article-desk.mjs';
import { articleRevisionImageId,createArticleMedia,MEDIA_MAX_INPUT,MEDIA_MAX_SITE_ASSETS,writeArticleRevisionImage } from './article-media.mjs';
import { migrateEditorial } from './migrate.mjs';

test('SQL article images: private processing, independent approval, revision visibility, tenant isolation and quota', {
  skip:process.env.GS_TEST_SQL_DISPOSABLE!=='yes',timeout:30000,
},async()=>{
  const {createConnection,createPool}=await import('mysql2/promise');
  const port=Number(process.env.GS_TEST_SQL_PORT);
  assert.ok(Number.isInteger(port)&&port>=1024&&port<=65535);
  const opts={host:'127.0.0.1',port,user:process.env.GS_TEST_SQL_USER||'root',password:process.env.GS_TEST_SQL_PASSWORD||''};
  if(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE)opts.serverPublicKey=await readFile(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE,'utf8');
  const connect=await createConnection(opts),db='gs_image_'+randomBytes(8).toString('hex');
  let pool,owned=false;
  try {
    await connect.query('CREATE DATABASE `'+db+'`');owned=true;
    await connect.query('USE `'+db+'`');
    await migrateEditorial(connect,{apply:true});
    pool=createPool({...opts,database:db});
    const password=randomBytes(32).toString('hex'),hash=await hashAdminPassword(password);
    await pool.execute(`INSERT INTO gs_admin_account (site_id,login_name,password_hash,role)
      VALUES ('gameshow','editor',?,'editor'),('gameshow','publisher',?,'publisher'),
      ('gameshow','manager',?,'admin'),('other','editor',?,'editor')`,[hash,hash,hash,hash]);
    const auth=createAdminAuth(pool,{siteId:'gameshow'}),otherAuth=createAdminAuth(pool,{siteId:'other'});
    const editor=(await auth.login('editor',password)).token,publisher=(await auth.login('publisher',password)).token;
    const admin=(await auth.login('manager',password)).token,foreign=(await otherAuth.login('editor',password)).token;
    const media=createArticleMedia(pool,{siteId:'gameshow'}),other=createArticleMedia(pool,{siteId:'other'});
    const desk=createArticleDesk(pool,{siteId:'gameshow'});
    const bytes=await sharp({create:{width:640,height:360,channels:3,background:'#9353b1'}})
      .withExif({IFD0:{Artist:'fixture-only'}}).png().toBuffer();
    const payload={bytes,alt:'Arte fictícia de teste',caption:'Legenda',credit:'Equipe de teste',
      license:'cc0-1.0',source:'https://example.org/acervo/arte',focalX:61,focalY:42};
    await assert.rejects(media.upload(publisher,payload),{code:'FORBIDDEN'});
    await assert.rejects(media.upload(foreign,payload),{code:'FORBIDDEN'});
    await assert.rejects(media.upload(editor,{...payload,alt:' '}),{code:'INVALID_INPUT'});
    await assert.rejects(media.upload(editor,{...payload,bytes:Buffer.alloc(MEDIA_MAX_INPUT+1)}),{code:'INVALID_INPUT'});
    await assert.rejects(media.upload(editor,{...payload,bytes:bytes.subarray(0,28)}),{code:'INVALID_INPUT'});
    const asset=await media.upload(editor,payload),id=asset.id;
    assert.match(id,/^[a-f0-9]{32}$/);
    assert.deepEqual([asset.state,asset.width,asset.height,asset.thumbWidth,asset.thumbHeight],['private',640,360,480,270]);
    assert.equal((await media.list(editor,{state:'private'})).rows[0].license,'cc0-1.0');
    assert.equal(await media.getPublished(id),null);
    assert.equal(await other.getPrivate(foreign,id),null);
    await assert.rejects(media.getPrivate(foreign,id),{code:'FORBIDDEN'});
    const image=await media.getPrivate(editor,id,'thumb'),meta=await sharp(image.bytes).metadata();
    assert.equal(image.contentType,'image/webp');assert.equal(meta.exif,undefined);
    assert.deepEqual([meta.format,meta.width,meta.height],['webp',480,270]);

    const own=await media.upload(admin,payload);
    await assert.rejects(media.moderate(admin,own.id,'approve'),{code:'FORBIDDEN'});
    await media.remove(admin,own.id);
    await assert.rejects(media.moderate(editor,id,'approve'),{code:'FORBIDDEN'});
    const slug='demo-editorial';
    await desk.create(editor,slug,{title:'Notícia de teste',summary:'Resumo',body:'Texto fictício.',image:id});
    const link=({revision,state,assetId=id,siteId='gameshow'})=>writeArticleRevisionImage(pool,{siteId,slug,revision,state,assetId});
    await assert.rejects(link({revision:1,state:'published'}),{code:'CONFLICT'});
    const conn=await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.execute(`INSERT INTO gs_article_revision (site_id,slug,revision,state,event,actor_id,title,summary,body)
        SELECT site_id,slug,2,'published','published',actor_id,title,summary,body FROM gs_article_revision WHERE site_id=? AND slug=? AND revision=1`,
      ['gameshow',slug]);
      await assert.rejects(writeArticleRevisionImage(conn,{siteId:'gameshow',slug,revision:2,assetId:id,state:'published'}),
        {code:'CONFLICT',message:'The image requires approval before publication.'});
    } finally {await conn.rollback();conn.release();}
    assert.equal(await articleRevisionImageId(pool,{siteId:'gameshow',slug,revision:1}),id);
    await media.moderate(publisher,id,'approve');
    assert.equal(await media.getPublished(id),null,'approval by itself is not publication');
    assert.equal(await media.getPublishedCover(slug),null);
    await desk.transition(editor,slug,1,'submit');
    await desk.transition(publisher,slug,2,'approve');
    assert.equal(await media.getPublished(id),null);
    await desk.transition(publisher,slug,3,'publish');
    assert.equal((await media.getPublishedCover(slug)).id,id);
    assert.equal((await media.getPublishedCover(slug)).focalX,61);
    assert.equal((await media.getPublished(id)).contentType,'image/webp');
    assert.equal(await other.getPublished(id),null);
    await desk.transition(publisher,slug,4,'archive');
    assert.equal(await media.getPublished(id),null,'archived article cannot expose the image');
    await media.moderate(publisher,id,'retire');
    await assert.rejects(media.remove(editor,id),{code:'CONFLICT'});
    const [[persisted]]=await pool.execute('SELECT used_bytes,asset_count FROM gs_media_quota WHERE site_id=?',['gameshow']);
    assert.equal(persisted.asset_count,1,'deleted unlinked media releases quota');
    assert.ok(persisted.used_bytes>0);
    await pool.execute('UPDATE gs_media_quota SET asset_count=? WHERE site_id=?',[MEDIA_MAX_SITE_ASSETS,'gameshow']);
    await assert.rejects(media.upload(editor,payload),{code:'CONFLICT'});
    assert.deepEqual((await pool.execute('SELECT event FROM gs_media_event WHERE site_id=? AND asset_id=? ORDER BY event_id',['gameshow',id]))[0].map(x=>x.event),
      ['uploaded','approved','retired']);
  } finally {
    if(pool)await pool.end();
    if(owned)await connect.query('DROP DATABASE `'+db+'`');
    await connect.end();
  }
});
