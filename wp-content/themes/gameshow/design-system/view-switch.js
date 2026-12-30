(function(root){
 const paths={list:'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1',grid:'M3 3h8v8H3zM14 3h7v8h-7zM3 14h8v7H3zM14 14h7v7h-7z'};
 function icon(name){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');
  for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(k,v);
  path.setAttribute('d',paths[name]);svg.append(path);return svg;
 }
 function create({value='grid',onChange=()=>{}}={}){
  const group=document.createElement('div');group.className='gs-view-switch';group.setAttribute('role','group');group.setAttribute('aria-label','Visualização');
  const buttons={};
  function setValue(v){for(const [key,b] of Object.entries(buttons))b.setAttribute('aria-pressed',String(key===v));}
  for(const [key,label] of [['list','Lista'],['grid','Grade']]){
   const b=document.createElement('button'),content=document.createElement('span');b.type='button';b.className='ds-action';b.dataset.size='sm';b.dataset.variant='neutral';b.dataset.dsToggle='true';b.title=label;b.setAttribute('aria-label',label);content.className='ds-action__content';content.append(icon(key));b.append(content);b.onclick=()=>{setValue(key);onChange(key);};buttons[key]=b;group.append(b);
  }
  setValue(value);group.setValue=setValue;return group;
 }
 const api={paths,create};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GSViewSwitch=api;
})(typeof window!=='undefined'?window:globalThis);
