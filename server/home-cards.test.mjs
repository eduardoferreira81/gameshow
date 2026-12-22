import test from 'node:test';
import assert from 'node:assert/strict';
import {frameHomeCards} from '../design-system/home-cards.mjs';
test('home frames retain icons and links and leave advertising alone',()=>{
 const html='<main><section class="ds-panel"><header class="ds-section-heading"><span class="ds-section-icon">icon</span><h2>Notícias</h2><a href="/noticias/">Ver</a></header><p>Texto</p></section><aside class="home-ad">Publicidade</aside></main>';
 const out=frameHomeCards(html);
 assert.match(out,/ds-content-card home-content-card/);
 assert.match(out,/ds-content-card__header ds-section-heading/);
 assert.match(out,/ds-section-icon/);
 assert.match(out,/href="\/noticias\/"/);
 assert.match(out,/<aside class="home-ad">Publicidade<\/aside>/);
});
