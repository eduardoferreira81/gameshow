import assert from 'node:assert/strict';
import {test} from 'node:test';
import {renderPreview,renderHome} from './presentation.mjs';
test('editorial home uses shared components and links to valid previews',()=>{
 const html=renderPreview('/');
 assert.match(html,/home-hero/);
 assert.match(html,/ds-section-heading/);
 assert.match(html,/editorial-ui.css/);
 const links=[...html.matchAll(/href="(\/(?:previa|redacao)\/[a-z0-9-]+\/)(?:#[^"]*)?"/g)].map(m=>m[1]);
 assert.ok(links.length>=15);
 for(const link of links)assert.ok(renderPreview(link),link);
});
test('published news uses its public URL and escapes text',()=>{
 const html=renderHome([{slug:'teste',title:'<script>alert(1)</script>'}]);
 assert.match(html,/\/noticias\/teste\//);
 assert.match(html,/&lt;script&gt;/);
 assert.doesNotMatch(html,/<script>alert\(1\)/);
});
test('homologation uses original art, explicit demo labeling and the approved analyses CTA',()=>{
 const html=renderPreview('/');
 assert.match(html,/href="\/analises\/"[^>]*>(?:(?!<\/a>).)*Mais análises/s);
 assert.ok(html.indexOf('pautas e notas de exemplo')<html.indexOf('<h1>'));
 for(const route of ['/','/redacao/','/redacao/pixel/','/previa/expedition-33/']){
  const page=renderPreview(route);
  assert.match(page,/\/art\/(?:summit|orbit|lab|console)\.svg/);
  assert.doesNotMatch(page,/\/next-art\//);
 }
});
