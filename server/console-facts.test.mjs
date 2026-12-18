import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { consoleFacts, consoleVariants } from './console-facts.mjs';
import { createElement } from 'react';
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
