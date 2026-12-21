import {createHash} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {isAbsolute,join} from 'node:path';

// The caller validates the image type and size before storing it.
export async function storeEditorialMedia(directory,bytes,extension) {
  if(!directory||!isAbsolute(directory))throw Object.assign(Error('Diretório de mídia inválido.'),{code:'INVALID_MEDIA_DIRECTORY'});
  if(!['png','jpg','webp'].includes(extension))throw Error('Extensão inválida.');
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
