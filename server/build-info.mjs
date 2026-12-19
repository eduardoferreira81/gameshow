import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join,relative} from 'node:path';

export const CMS_RELEASE='1.1.0';
const root=fileURLToPath(new URL('../',import.meta.url));
const theme='wp-content/themes/gameshow/design-system';
// Include the runtime and administrative assets even when the host deploys an archive.
export function sourceFingerprint(directory=root){
 const paths=['package.json','package-lock.json','server','cms','editor','catalog','design-system',theme];
 const files=[];
 function collect(path){
  const absolute=join(directory,path);
  if(!existsSync(absolute))return;
  const entries=readdirSync(absolute,{withFileTypes:true});
  for(const entry of entries){
   const child=join(path,entry.name);
   if(entry.isDirectory()){if(entry.name!=='node_modules'&&!entry.name.startsWith('.'))collect(child);}
   else if(entry.isFile()&&/\.(?:mjs|js|css|json|sql)$/.test(entry.name)&&!/(?:\.test|\.integration\.test)\.mjs$/.test(entry.name))files.push(child);
  }
 }
 for(const path of paths){
  if(path.endsWith('.json')){if(existsSync(join(directory,path)))files.push(path);}
  else collect(path);
 }
 const hash=createHash('sha256');
 for(const path of files.sort()){
  const data=readFileSync(join(directory,path));
  hash.update(relative(directory,join(directory,path)).replaceAll('\\','/')).update('\0').update(String(data.length)).update('\0').update(data);
 }
 return hash.digest('hex');
}
export function resolveRevision(env=process.env,directory=root){
 const provided=env.GAMESHOW_REVISION??env.GITHUB_SHA;
 if(/^[a-f0-9]{40}$/i.test(provided??''))return provided.toLowerCase();
 try{
  const top=execFileSync('git',['rev-parse','--show-toplevel'],{cwd:directory,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
  if(top!==directory.replace(/\/$/,''))return null;
  const changes=execFileSync('git',['status','--porcelain','--untracked-files=normal'],{cwd:directory,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
  if(changes)return null;
  const sha=execFileSync('git',['rev-parse','HEAD'],{cwd:directory,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
  return /^[a-f0-9]{40}$/.test(sha)?sha:null;
 }catch{return null;}
}
let cached;
export function buildInfo(){
 return cached??=Object.freeze({release:CMS_RELEASE,fingerprint:sourceFingerprint(),revision:resolveRevision()});
}
