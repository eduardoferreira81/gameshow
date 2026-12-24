import {createHash} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {isAbsolute,join} from 'node:path';

// The caller validates the image type and size before storing it.
export async function storeEditorialMedia(directory,bytes,extension) {
  if(!directory||!isAbsolute(directory))throw Object.assign(Error('Diretório de mídia inválido.'),{code:'INVALID_MEDIA_DIRECTORY'});
  if(!['png','jpg','webp','avif'].includes(extension))throw Error('Extensão inválida.');
  const name=createHash('sha256').update(bytes).digest('hex')+'.'+extension;
  await mkdir(directory,{recursive:true,mode:0o700});
  await writeFile(join(directory,name),bytes,{flag:'wx',mode:0o600}).catch(error=>{
    if(error.code!=='EEXIST')throw error;
  });
  return '/cms-media/'+name;
}

import {readFile,rm} from 'node:fs/promises';
export const MEDIA_PART_BYTES=128*1024;
function uploadDirectory(directory,owner,id){
  if(!directory||!isAbsolute(directory)||!/^[a-f0-9-]{36}$/.test(id??''))throw Object.assign(Error('Envio inválido.'),{code:'INVALID_UPLOAD'});
  const key=createHash('sha256').update(String(owner)+':'+id).digest('hex');
  return join(directory,'.upload-'+key);
}
export async function storeMediaPart(directory,owner,id,index,bytes){
  if(!Number.isInteger(index)||index<0||index>=24||!bytes.length||bytes.length>MEDIA_PART_BYTES)
    throw Object.assign(Error('Parte inválida.'),{code:'INVALID_UPLOAD'});
  const dir=uploadDirectory(directory,owner,id);
  await mkdir(dir,{recursive:true,mode:0o700});
  await writeFile(join(dir,String(index)),bytes,{flag:'wx',mode:0o600});
}
export async function finishMediaParts(directory,owner,id,count){
  if(!Number.isInteger(count)||count<1||count>24)throw Object.assign(Error('Envio inválido.'),{code:'INVALID_UPLOAD'});
  const dir=uploadDirectory(directory,owner,id);
  const parts=[];
  for(let i=0;i<count;i++)parts.push(await readFile(join(dir,String(i))));
  const bytes=Buffer.concat(parts);
  if(bytes.length>3*1024*1024)throw Object.assign(Error('Imagem grande demais.'),{code:'INVALID_UPLOAD'});
  return {bytes,cleanup:()=>rm(dir,{recursive:true,force:true})};
}

export async function probeMediaStorage(directory){
  if(!directory||!isAbsolute(directory))throw Object.assign(Error('Diretório inválido.'),{code:'INVALID_MEDIA_DIRECTORY'});
  const {mkdtemp}=await import('node:fs/promises');
  await mkdir(directory,{recursive:true,mode:0o700});
  const dir=await mkdtemp(join(directory,'.probe-'));
  try {
    const file=join(dir,'test.png');
    const bytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aX8AAAAASUVORK5CYII=','base64');
    await writeFile(file,bytes,{flag:'wx',mode:0o600});
    if(!(await readFile(file)).equals(bytes))throw Object.assign(Error('Leitura divergente.'),{code:'READ_MISMATCH'});
    return {ok:true};
  } finally {await rm(dir,{recursive:true,force:true});}
}

const site='gameshow';
const partKey=(owner,id,index)=>{
  if(!/^[0-9]{1,20}$/.test(String(owner))||!/^[a-f0-9-]{36}$/.test(id??'')||!Number.isInteger(index)||index<0||index>=24)
    throw Object.assign(Error('Envio inválido.'),{code:'INVALID_UPLOAD'});
  return 'part:'+owner+':'+id+':'+String(index).padStart(2,'0');
};
export async function storeDatabasePart(pool,owner,id,index,bytes){
  if(!bytes.length||bytes.length>MEDIA_PART_BYTES)throw Object.assign(Error('Parte inválida.'),{code:'INVALID_UPLOAD'});
  const key=partKey(owner,id,index);
  await pool.execute('DELETE FROM gs_media_storage WHERE expires_at IS NOT NULL AND expires_at < UTC_TIMESTAMP(6) LIMIT 200');
  await pool.execute('INSERT INTO gs_media_storage(site_id,object_key,content,expires_at) VALUES(?,?,?,UTC_TIMESTAMP(6)+INTERVAL 1 HOUR)',[site,key,bytes]);
}
export async function readDatabaseParts(pool,owner,id,count){
  if(!Number.isInteger(count)||count<1||count>24)throw Object.assign(Error('Envio inválido.'),{code:'INVALID_UPLOAD'});
  const keys=Array.from({length:count},(_,i)=>partKey(owner,id,i));
  const [rows]=await pool.query('SELECT object_key,content FROM gs_media_storage WHERE site_id=? AND object_key IN (?) ORDER BY object_key',[site,keys]);
  if(rows.length!==count)throw Object.assign(Error('Parte ausente.'),{code:'INVALID_UPLOAD'});
  const bytes=Buffer.concat(rows.map(r=>r.content));
  if(bytes.length>3*1024*1024)throw Object.assign(Error('Imagem grande demais.'),{code:'INVALID_UPLOAD'});
  return {bytes,cleanup:()=>pool.query('DELETE FROM gs_media_storage WHERE site_id=? AND object_key IN (?)',[site,keys])};
}
export async function storeDatabaseMedia(pool,bytes,extension){
  if(!['png','jpg','webp','avif'].includes(extension))throw Error('Extensão inválida.');
  const name=createHash('sha256').update(bytes).digest('hex')+'.'+extension;
  await pool.execute('INSERT INTO gs_media_storage(site_id,object_key,content) VALUES(?,?,?) ON DUPLICATE KEY UPDATE object_key=object_key',[site,'file:'+name,bytes]);
  return '/cms-media/'+name;
}
export async function readDatabaseMedia(pool,name){
  if(!/^[a-f0-9]{64}\.(png|jpg|webp|avif)$/.test(name))return null;
  const [rows]=await pool.execute('SELECT content FROM gs_media_storage WHERE site_id=? AND object_key=?',[site,'file:'+name]);
  return rows[0]?.content??null;
}
export async function probeDatabaseMedia(pool){
  const {randomUUID}=await import('node:crypto');
  const key='probe:'+randomUUID(),bytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aX8AAAAASUVORK5CYII=','base64');
  const c=await pool.getConnection();
  try {
    await c.beginTransaction();
    await c.execute('INSERT INTO gs_media_storage(site_id,object_key,content) VALUES(?,?,?)',[site,key,bytes]);
    const [rows]=await c.execute('SELECT content FROM gs_media_storage WHERE site_id=? AND object_key=?',[site,key]);
    if(!rows[0]?.content.equals(bytes))throw Error('Leitura divergente.');
    await c.rollback();
    return {ok:true,backend:'mysql'};
  } catch(e){await c.rollback().catch(()=>{});throw e;}finally{c.release();}
}
