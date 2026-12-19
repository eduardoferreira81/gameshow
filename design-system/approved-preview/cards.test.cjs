const fs=require('fs'),assert=require('assert'),vm=require('vm');
const {surfaceClasses,featureCard}=require('./cards.cjs');
assert.equal(surfaceClasses('item'),'ds-card-surface ds-card-surface--item');
assert.throws(()=>surfaceClasses('unknown'));
const html=fs.readFileSync(process.argv[2],'utf8'),key='const {pages,styles,scripts,assets,searchIndex}=',a=html.indexOf(key)+key.length,b=html.indexOf(';(function boot',a),d=JSON.parse(html.slice(a,b));
const home=d.pages['/'].body;
const features=[...home.matchAll(/<article class="ds-surface ds-feature-card ds-interactive-card ds-card-surface ds-card-surface--item"[^>]*>[\s\S]*?<\/article>/g)].map(m=>m[0]);
assert(home.includes('ds-home-release-compact'),'Calendar retains compact home card');
assert(features.some(x=>x.includes('Explorar')),'Retro Lab uses feature card');
for(const [route,p] of Object.entries(d.pages)){
 assert(p.sheets.includes('/design-system/cards.css'),route);
 assert.equal((p.body.match(/class="gs-site-footer"/g)||[]).length,1,route);
 for(const s of p.sheets)assert(s in d.styles,s);
}
for(const s of Object.values(d.scripts))new vm.Script(s);
assert(d.styles['/design-system/cards.css'].includes('--ds-card-item-glow'));
const cardCss=d.styles['/design-system/cards.css'];
assert(cardCss.includes('.ds-card:has(> .ds-card__link > .ds-card__media)'),'Shared editorial media layout');
assert(cardCss.includes('flex-direction:row!important'),'List media starts at the left edge');
assert(cardCss.includes('margin:0!important;padding:0!important;border-radius:0!important'),'Media has no inset spacing');
assert(home.includes('class="ds-review-card__link"'),'Home analysis links present');
assert(cardCss.includes('.ds-review-card__link > img{'),'Compact editorial media uses shared edge treatment');
assert(cardCss.includes('inset:0 auto 0 0!important'),'Compact media touches top, left and bottom');
const consolePages=Object.values(d.pages).filter(p=>p.body.includes('class="console-profile-layout"'));
assert(consolePages.length>0,'Console detail pages present');
for(const p of consolePages) {
 assert(p.body.includes('class="console-facts-card"'),'Technical facts are beside the platform');
 assert(!p.body.includes('aria-labelledby="console-release-dates"'),'No separate release card');
}
assert(cardCss.includes('grid-template-columns:28px minmax(0,1fr) 28px'),'Console gallery reserves space for arrows');
const saturn=d.pages['/plataformas/sega-saturn/'].body,ps=d.pages['/plataformas/playstation/'].body;
assert(saturn.includes('Próximo: PlayStation · 5ª geração'),'Saturn precedes PlayStation');
assert(ps.includes('Anterior: Sega Saturn · 5ª geração'),'PlayStation follows Saturn');
assert(saturn.includes('22/11/1994')&&saturn.includes('11/05/1995')&&saturn.includes('08/07/1995')&&ps.includes('03/12/1994'),'Regional dates are visible');
assert(saturn.includes('¥ 44.800')&&saturn.includes('Saturn japonês · modelo 2'),'Price and variants are visible');
for(const [route,p] of Object.entries(d.pages)){
 if(!route.startsWith('/plataformas/'))continue;
 for(const m of p.body.matchAll(/class="console-step" href="([^"]+)"/g)){
  const u=new URL(m[1].replaceAll('&amp;','&'),'https://preview.invalid');
  assert(d.pages[u.pathname],u.pathname);
 }
}
console.log('DS validado: calendário e Retro Lab compartilham componente; '+Object.keys(d.pages).length+' páginas.');
assert(home.match(/<section[^>]*class="[^"]*ds-calendar-panel[^"]*ds-card-surface--interactive[^"]*"[^>]*>/),'Interactive calendar panel');
assert(home.includes('data-card-destination="/lancamentos/"'),'Calendar destination');
assert(!home.includes('class="ds-text-link ds-card-destination" href="/lancamentos/"'),'Calendar header must not cover game links');
assert(d.styles['/design-system/cards.css'].includes('.ds-calendar-release{position:relative;z-index:2;cursor:pointer}'),'Game link is above panel decorations');
assert(home.match(/<a class="[^"]*ds-home-release-compact[^"]*" href="\/jogos\/mega-man-dual-override\/">[\s\S]*?ABR 2027/),'Home date and game destination');
const releasePage=d.pages['/lancamentos/'].body;
assert(!releasePage.includes('class="ds-unified-card release-row'),'Directory uses shared release card');
assert(releasePage.match(/<a class="ds-calendar-release[^"]*" href="\/jogos\/mega-man-dual-override\/">[\s\S]*?ABR 2027[\s\S]*?ds-calendar-release__art[\s\S]*?Mega Man: Dual Override[\s\S]*?ds-calendar-release__platforms/),'Directory has date, art, title and platforms');
const platforms=d.pages['/plataformas/'].body.match(/<div data-console-group="generation">([\s\S]*?)<div data-console-group="brand">/)?.[1]??'';
assert(platforms.indexOf('/nintendo-switch-2/ficha/')<platforms.indexOf('/playstation-5/ficha/'),'Newest 9th generation platform first');
assert(!d.styles['/design-system/cards.css'].includes('.ds-card-surface--interactive:is(:hover'),'No outer panel hover');
assert(d.styles['/design-system/cards.css'].includes('.ds-card-surface--item:is(:hover,:focus-visible,:focus-within)'),'Game card hover remains');
