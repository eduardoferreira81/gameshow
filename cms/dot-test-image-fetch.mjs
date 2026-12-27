import https from 'node:https';
import {lookup} from 'node:dns/promises';
import {publicUrl} from './newsroom.mjs';

const publicV4=ip=>{
  const a=ip.split('.').map(Number);
  return a.length===4&&a.every(n=>Number.isInteger(n)&&n>=0&&n<=255)&&
    ![0,10,127,224,225,226,227,228,229,230,231,232,233,234,235,236,237,238,239,240,241,242,243,244,245,246,247,248,249,250,251,252,253,254,255].includes(a[0])&&
    !(a[0]===169&&a[1]===254)&&!(a[0]===172&&a[1]>=16&&a[1]<=31)&&!(a[0]===192&&[0,168,88].includes(a[1]))&&
    !(a[0]===100&&a[1]>=64&&a[1]<=127)&&!(a[0]===198&&[18,19,51].includes(a[1]))&&!(a[0]===203&&a[1]===0);
};
export async function fetchImage(url,redirects=0) {
  if(redirects>4)throw Error('image_redirect_limit');
  const safe=publicUrl(url);if(!safe)throw Error('invalid_image_url');
  const u=new URL(safe),addresses=await lookup(u.hostname,{family:4,all:true});
  if(!addresses.length||addresses.some(a=>!publicV4(a.address)))throw Error('private_address');
  return new Promise((resolve,reject)=>{
    const req=https.get(u,{timeout:12000,headers:{'User-Agent':'GameshowEditorial/1.0','Accept':'image/avif,image/webp,image/png,image/jpeg'} ,
      lookup:(_host,opts,cb)=>opts?.all?cb(null,[addresses[0]]):cb(null,addresses[0].address,4)},res=>{
      if([301,302,303,307,308].includes(res.statusCode)&&res.headers.location){res.resume();
        let next;try{next=new URL(res.headers.location,safe).href;}catch{reject(Error('image_redirect_invalid'));return;}
        resolve(fetchImage(next,redirects+1));return;}
      if(res.statusCode!==200){res.resume();reject(Error('image_status'));return;}
      const chunks=[];let length=0;
      res.on('data',chunk=>{length+=chunk.length;if(length>3*1024*1024){req.destroy(Error('image_too_large'));return;}chunks.push(chunk);});
      res.on('end',()=>{
        const bytes=Buffer.concat(chunks),type=res.headers['content-type']?.split(';')[0]?.toLowerCase();
        const ext=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'png':
          bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'jpg':
          bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'?'webp':
          bytes.toString('ascii',4,12).includes('ftypavif')||bytes.toString('ascii',4,12).includes('ftypavis')?'avif':null;
        if(!ext||(type&&type!=='application/octet-stream'&&!['image/png','image/jpeg','image/webp','image/avif'].includes(type))){reject(Error('unsupported_image'));return;}
        resolve({bytes,ext});
      });
      res.on('error',reject);
    });
    req.on('timeout',()=>req.destroy(Error('image_timeout')));req.on('error',reject);
  });
}
export function imageDimensions(bytes,ext) {
  if(ext==='png'&&bytes.length>=24)return {width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)};
  if(ext==='avif')for(let i=4;i+16<=bytes.length;i++)if(bytes.toString('ascii',i,i+4)==='ispe')
    return {width:bytes.readUInt32BE(i+8),height:bytes.readUInt32BE(i+12)};
  if(ext==='webp'&&bytes.length>=30&&bytes.toString('ascii',12,16)==='VP8X')return {
    width:1+bytes[24]+(bytes[25]<<8)+(bytes[26]<<16),height:1+bytes[27]+(bytes[28]<<8)+(bytes[29]<<16)};
  if(ext==='jpg')for(let i=2;i+9<bytes.length;){
    if(bytes[i]!==0xff){i++;continue;}const marker=bytes[i+1];
    if(marker===0xd8||marker===0xd9||marker===0x01||(marker>=0xd0&&marker<=0xd7)){i+=2;continue;}
    const length=bytes.readUInt16BE(i+2);if(length<2||i+2+length>bytes.length)break;
    if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker))
      return {height:bytes.readUInt16BE(i+5),width:bytes.readUInt16BE(i+7)};
    i+=2+length;
  }
  return {};
}
