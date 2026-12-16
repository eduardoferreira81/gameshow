// An explicit format marker preserves existing plain-text articles.
export const formatMarker='[formato-editorial-v1]';
const marker=formatMarker+'\n';

function safeLink(value){
  if(!value.startsWith('https://')||/[\\\s]/u.test(value))return null;
  try{
    const url=new URL(value);
    return url.protocol==='https:'&&url.hostname&&!url.username&&!url.password?url.href:null;
  }catch{return null;}
}

function inline(line){
  const nodes=[];
  const tokens=/\*\*([^*\n]{1,300})\*\*|\[([^\[\]\n]{1,250})\]\(([^)\s]{1,1500})\)/gu;
  let at=0;
  for(const m of line.matchAll(tokens)){
    if(m.index>at)nodes.push({kind:'text',text:line.slice(at,m.index)});
    if(m[1])nodes.push({kind:'strong',text:m[1]});
    else{
      const href=safeLink(m[3]);
      nodes.push(href?{kind:'link',text:m[2],href}:{kind:'text',text:m[0]});
    }
    at=m.index+m[0].length;
  }
  if(at<line.length)nodes.push({kind:'text',text:line.slice(at)});
  return nodes;
}

export function articleBlocks(value){
  if(value===visualMarker||value.startsWith(visualPrefix))return renderVisualRows(parseVisualRows(value)??[]);
  const normalized=value.replace(/\r\n?/gu,'\n');
  const rich=normalized.startsWith(marker);
  const lines=(rich?normalized.slice(marker.length):normalized).split('\n');
  const blocks=[];
  for(const line of lines){
    if(!line.trim())continue;
    if(!rich){blocks.push({kind:'p',nodes:[{kind:'text',text:line}]});continue;}
    if(line.startsWith('- ')){
      if(blocks.at(-1)?.kind!=='ul')blocks.push({kind:'ul',items:[]});
      blocks.at(-1).items.push(inline(line.slice(2)));
    }else if(line.startsWith('## '))blocks.push({kind:'h2',nodes:inline(line.slice(3))});
    else if(line.startsWith('> '))blocks.push({kind:'blockquote',nodes:inline(line.slice(2))});
    else blocks.push({kind:'p',nodes:inline(line)});
  }
  return blocks;
}

export const visualMarker='[editor-visual-v2]';
const visualPrefix=visualMarker+'\n';
const kinds=new Set(['p','h2','blockquote','ul']);
const visualRowsValid=rows=>Array.isArray(rows)&&rows.length<=100&&rows.every(row=>
  row&&Object.keys(row).length===2&&kinds.has(row.kind)&&typeof row.text==='string'&&row.text.length<=10000
  &&(row.kind==='ul'||!/[\r\n]/u.test(row.text)));

export function parseVisualRows(value){
  if(!value.startsWith(visualPrefix))return null;
  try{
    const rows=JSON.parse(value.slice(visualPrefix.length));
    return visualRowsValid(rows)?rows:null;
  }catch{return null;}
}

export function serializeVisualRows(rows){
  if(!visualRowsValid(rows))return null;
  const selected=rows.filter(row=>row.text.trim());
  const result=visualPrefix+JSON.stringify(selected);
  return selected.length&&result.length<=24000?result:null;
}

function renderVisualRows(rows){
  return rows.filter(row=>row.text.trim()).map(({kind,text})=>kind==='ul'
    ?{kind,items:text.split(/\r?\n/u).filter(line=>line.trim()).map(inline)}
    :{kind,nodes:inline(text)});
}
