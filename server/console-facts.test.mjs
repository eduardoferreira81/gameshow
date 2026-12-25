import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { consoleFacts, consoleVariants } from './console-facts.mjs';
import { createElement } from 'react';
import { localizeInterface } from './ui-locales.mjs';
import timeline from '../catalog/console-timeline.cjs';
test('facts combine specifications, regional dates, prices and sales',()=>{
 const html=renderToStaticMarkup(createElement(consoleFacts,{specs:[['CPU','SH-2']],sales:'Remessas documentadas',
  releaseDates:timeline.knownReleases['sega-saturn']}));
 for(const value of ['Ficha técnica','SH-2','22/11/1994','11/05/1995','¥ 44.800','Estados Unidos','Remessas documentadas'])assert.ok(html.includes(value),value);
 assert.ok(!timeline.validReleaseDates([{region:'Japão',date:'1994-11-22',sourceUrl:'https://example.com',launchPrice:123}]));
});
test('variants are independent cards',()=>{
 const html=renderToStaticMarkup(createElement(consoleVariants,{variants:timeline.knownVariants['sega-saturn']}));
 assert.ok(html.includes('Modelos e cores')&&html.includes('V Saturn')&&html.includes('Hi Saturn'));
});

test('console release fallback and browser title follow the selected public edition',()=>{
 const body=renderToStaticMarkup(createElement(consoleFacts,{year:2025,releaseDates:[]}));
 const html='<title>Nintendo Switch 2 · Ficha técnica | Projeto editorial</title>'+body;
 assert.equal(localizeInterface(html,'pt-BR'),html);
 assert.match(html,/Estreia: 2025 · mercados em apuração\./);
 const en=localizeInterface(html,'en'),es=localizeInterface(html,'es');
 assert.match(en,/<title>Nintendo Switch 2 · Specifications \| Editorial project<\/title>/);
 assert.match(en,/Debut: 2025 · regional launches are being researched\./);
 assert.match(es,/<title>Nintendo Switch 2 · Ficha técnica \| Proyecto editorial<\/title>/);
 assert.match(es,/Estreno: 2025 · lanzamientos por mercado en investigación\./);
 for(const localized of [en,es])assert.doesNotMatch(localized,/mercados em apuração|Projeto editorial/);
 const unknown='<p>Texto editorial não traduzido.</p>';
 assert.equal(localizeInterface(unknown,'en'),unknown);
});
