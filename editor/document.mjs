import {validateBlock,blockReferences} from './blocks.mjs';
// A deliberately small, portable editorial schema. Only these nodes and marks
// can reach the public renderer.
const names=new Set(['doc','paragraph','heading','bulletList','orderedList','listItem','blockquote','hardBreak','text','editorialImage','editorialBlock']);
const marks=new Set(['bold','italic','underline','link']);
export function safeEditorLink(value){
 if(typeof value!=='string'||value.length>2048)return null;
 if(/^\/(?!\/)[a-z0-9/-]*(?:#[a-z0-9-]+)?$/i.test(value))return value;
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
export function validateDocument(doc){
 let count=0,chars=0;const images=[];
 function visit(n,depth,parent){
  if(!n||typeof n!=='object'||depth>12||++count>6000||!names.has(n.type))throw Error('Documento inválido.');
  const type=n.type;
  const allowed={root:['doc'],doc:['paragraph','heading','bulletList','orderedList','blockquote','editorialImage','editorialBlock'],
   paragraph:['text','hardBreak'],heading:['text','hardBreak'],bulletList:['listItem'],orderedList:['listItem'],
   listItem:['paragraph','bulletList','orderedList'],blockquote:['paragraph','bulletList','orderedList']};
  if(!(allowed[parent]??[]).includes(type))throw Error('Estrutura de documento inválida.');
  const out={type};
  if(type==='text'){
   if(typeof n.text!=='string'||(chars+=n.text.length)>50000)throw Error('Texto inválido.');
   out.text=n.text;
   if(n.marks!==undefined){
    if(!Array.isArray(n.marks)||n.marks.length>4)throw Error('Formatação inválida.');
    const seen=new Set();
    out.marks=n.marks.map(m=>{
     if(!m||!marks.has(m.type)||seen.has(m.type))throw Error('Formatação inválida.');
     seen.add(m.type);
     if(m.type==='link'){const href=safeEditorLink(m.attrs?.href);if(!href)throw Error('Link inválido.');return {type:'link',attrs:{href}};}
     return {type:m.type};
    });
   }
  }else if(type==='heading'){
   const level=n.attrs?.level;if(![2,3,4].includes(level))throw Error('Título inválido.');out.attrs={level};
  }else if(type==='orderedList'){
   const start=n.attrs?.start??1;if(!Number.isSafeInteger(start)||start<1||start>999)throw Error('Lista inválida.');out.attrs={start};
  }else if(type==='editorialBlock'){
   out.attrs={kind:n.attrs?.kind,data:validateBlock(n.attrs?.kind,n.attrs?.data)};
  }else if(type==='editorialImage'){
   const {media,caption='',alt=''}=n.attrs??{};
   if(typeof media!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(media)||media.length>120||
    typeof caption!=='string'||caption.length>500||typeof alt!=='string'||alt.length>220||
    images.includes(media)||images.length>=12)throw Error('Imagem inválida ou repetida.');
   images.push(media);out.attrs={media,caption,alt};
  }
  if(allowed[type]){
   if(n.content!==undefined&&!Array.isArray(n.content))throw Error('Conteúdo inválido.');
   const children=(n.content??[]).map(c=>visit(c,depth+1,type));
   if(children.length)out.content=children;
  }
  return out;
 }
 const document=visit(doc,0,'root');
 if(new Set([...images,...blockReferences(document).media]).size>12)throw Error('Limite de 12 imagens excedido.');
 return {document,images};
}
export function documentText(doc){
 const walk=n=>n.type==='text'?n.text:n.type==='hardBreak'?'\n':n.type==='editorialImage'||n.type==='editorialBlock'?'':
  (n.content??[]).map(walk).join(['doc','bulletList','orderedList','listItem','blockquote'].includes(n.type)?'\n':'');
 return walk(doc).split('\n').filter(s=>s.trim()).join('\n');
}
