import menu from '../wp-content/themes/gameshow/design-system/site-menu.js';
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const internalPath=href=>href.startsWith('/')?new URL(href,'https://gameshow.invalid').pathname:null;
export function applySiteMenu(html,settings,path,locale='pt-BR'){
 const stored=menu.valid(settings)?menu.normalize(settings):menu.defaults();
 const canonicalPlatformLink=i=>i.id==='consoles'?{...i,href:'/plataformas/'}:i;
 const header=stored.header.map(canonicalPlatformLink);
 const footer=stored.footer.map(canonicalPlatformLink);
 const hardware=footer.find(i=>i.enabled&&internalPath(i.href)==='/hardware/');
 const existing=header.find(i=>internalPath(i.href)==='/hardware/');
 if(existing){existing.enabled=true;existing.parent='';}
 else if(hardware&&!header.some(i=>i.id===hardware.id)){
   const index=header.findIndex(i=>internalPath(i.href)==='/retro-lab/'||internalPath(i.href)==='/redacao/');
   header.splice(index<0?header.length:index,0,{...hardware,enabled:true,parent:''});
 }
 const data={...stored,header,footer};
 const section=path.startsWith('/materias/')?html.match(/<nav\b[^>]*class="ds-breadcrumb[^"]*"[^>]*>[\s\S]*?<\/nav>/)?.[0].match(/href="\/(noticias|reviews|analises|guias|hardware|retro-lab)\/"/)?.[1]:null;
 const activeParent=section?'/'+section+'/':path.startsWith('/plataformas/')&&path!=='/plataformas/'?'/plataformas/':null;
 const label=i=>esc(i.labels[locale]??i.labels['pt-BR']);
 const top=menu.visible(data.header);
 if(top.length>10||top.reduce((n,i)=>n+(i.labels[locale]??i.labels['pt-BR']).length,0)>100)html=html.replace(/<html\b/,'<html data-gs-menu-dense="true"');
 const link=(item,cls='')=>'<a'+(cls?' class="'+cls+'"':'')+' data-gs-menu-item="'+esc(item.id)+'" href="'+esc(item.href)+'"'+(internalPath(item.href)===path?' aria-current="page"':internalPath(item.href)===activeParent?' aria-current="location"':'')+'>'+label(item)+'</a>';
 const links=(items,cls='',nested=true)=>menu.visible(items).map(i=>i.children.length&&nested?
  '<details class="gs-menu-group" data-gs-menu-group="'+esc(i.id)+'"><summary class="'+(cls||'gs-menu-summary')+'">'+label(i)+' <span aria-hidden="true">⌄</span></summary><div class="gs-menu-submenu">'+link(i,cls)+i.children.map(c=>link(c,cls)).join('')+'</div></details>':link(i,cls)).join('');
 // Render the CMS footer as four clear, localized columns.
 const footerNav='<nav class="gs-footer-nav gs-footer-nav--groups" aria-label="'+esc(locale==='en'?'Footer navigation':locale==='es'?'Navegación del pie':'Navegação do rodapé')+'">'+menu.groups.map(group=>{
  const items=menu.visible(data.footer).filter(i=>i.group===group);
  if(!items.length)return '';
  return '<section class="gs-footer-menu-group" data-gs-footer-group="'+esc(group)+'"><h2>'+esc(menu.groupLabels[group][locale])+'</h2>'+items.map(i=>link(i)).join('')+'</section>';
 }).join('')+'</nav>';
 html=html.replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi,footer=>{
  let inserted=false;
  return footer.replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi,()=>{if(inserted)return '';inserted=true;return footerNav;});
 });
 // The Universe map mirrors the configured header destinations.
 html=html.replace(/(<nav\b[^>]*class="gx-worlds"[^>]*>)[\s\S]*?<\/nav>/gi,(_,open)=>
  open+top.map((item,i)=>link(item).replace('>','><span aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span>')).join('')+'</nav>');
 // Main and mobile navigation, plus themes that mirror the main menu in a sidebar.
 return html.replace(/(<nav\b[^>]*class="[^"]*\b(?:nl-nav|gx-nav|gc-nav|iv-nav)\b[^"]*"[^>]*>)([\s\S]*?)<\/nav>/gi,(all,open,body,offset)=>{
  // Footer links were already rendered independently.
  const before=html.slice(0,offset);
  if(before.lastIndexOf('<footer')>before.lastIndexOf('</footer>'))return all;
  const cls=/\bnl-nav\b/.test(open)?'ds-nav-link':'';
  // Language controls are inserted after this step by presentSite.
  return open+links(data.header,cls)+'</nav>';
 });
}
