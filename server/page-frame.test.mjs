import test from 'node:test';
import assert from 'node:assert/strict';
import {framePublicPage} from './full-preview.mjs';
test('public directories share a single breadcrumb above their content',()=>{
 for(const route of ['/consoles/','/lancamentos/','/especiais/','/redacao/','/guias/']){
  const html=framePublicPage('<main class="editorial-home"><h1>Conteúdo</h1></main>',route);
  assert.match(html,/gs-page-frame/);assert.match(html,/gs-page-crumb/);
  assert.ok(html.indexOf('ds-breadcrumb')<html.indexOf('<h1'));
  assert.equal((html.match(/class="ds-breadcrumb"/g)||[]).length,1);
 }
});
test('existing breadcrumb moves outside its article surface',()=>{
 const html=framePublicPage('<main><div class="home-shell gs-crumb-shell"><nav class="ds-breadcrumb"><ol></ol></nav></div><article><h1>Título</h1></article></main>','/materias/teste/');
 assert.equal((html.match(/class="ds-breadcrumb"/g)||[]).length,1);
 assert.doesNotMatch(html,/gs-crumb-shell/);
 assert.ok(html.indexOf('ds-breadcrumb')<html.indexOf('<article>'));
});

test('Next Level section headers share compact markup and detail pages retain breadcrumbs',async()=>{
 const {presentSite}=await import('./site-presentation.mjs');
 const {PageHeader}=await import('../design-system/page-header.mjs');
 const {default:React}=await import('react');
 const {renderToStaticMarkup}=await import('react-dom/server');
 const present=(main,path)=>presentSite('<html><head></head><body>'+framePublicPage(main,path)+'</body></html>',{path,query:new URLSearchParams()});
 for(const [path,cls] of [['/noticias/','gs-directory-head'],['/lancamentos/','ds-directory-head'],['/consoles/','console-library-head']]){
  const html=present('<main><header class="'+cls+'"><h1>Seção</h1><p>5 itens</p></header></main>',path);
  assert.match(html,/data-ds-page-kind="section"/);
  assert.match(html,new RegExp(cls+' ds-page-header'));
  assert.match(html,/5 itens/);assert.match(html,/page-header\.css/);
 }
 const html=present('<main><article><header class="ds-article-head"><h1>Matéria</h1></header></article></main>','/materias/exemplo/');
 assert.doesNotMatch(html,/data-ds-page-kind="section"/);
 assert.doesNotMatch(html,/ds-article-head ds-page-header/);
 assert.match(html,/ds-breadcrumb-current">Matéria/);
 assert.match(renderToStaticMarkup(React.createElement(PageHeader,{title:'Busca',description:'5 itens'})),/<header class="ds-page-header"><h1>Busca<\/h1><p>5 itens<\/p><\/header>/);
});
