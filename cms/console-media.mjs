import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { consoles } from '../catalog/consoles.mjs';

const directory=new URL('../wp-content/themes/gameshow/design-system/media/',import.meta.url);
const records=JSON.parse(await readFile(new URL('../review-preview/media-technical.json',import.meta.url),'utf8'));
const manifests=new Map(records.map(record=>[record.file,record]));
let pending;
export function reviewedConsoleMedia() {
  return pending??=Promise.all(consoles.map(async c=>{
    const listed=manifests.get(c.image);
    if (!listed || !/^[a-z0-9-]+\.webp$/.test(c.image)) return null;
    let bytes;
    try { bytes=await readFile(new URL(c.image,directory)); } catch { return null; }
    if (bytes.length<30 || bytes.toString('ascii',0,4)!=='RIFF' ||
      bytes.toString('ascii',8,16)!=='WEBPVP8X' || !(bytes[20]&0x10)) return null;
    const width=1+bytes.readUIntLE(24,3),height=1+bytes.readUIntLE(27,3);
    if (width!==(listed.web_dimensions?.[0]??listed.width) || height!==(listed.web_dimensions?.[1]??listed.height) ||
      createHash('sha256').update(bytes).digest('hex')!==listed.web_sha256) return null;
    return Object.freeze({id:c.id,title:c.name,maker:c.makerId,
      path:'/assets/next-level/media/'+c.image,width,height,source:c.source,
      credit:'Evan-Amos / Vanamo Online Game Museum',license:c.license});
  })).then(rows=>Object.freeze(rows.filter(Boolean)));
}
