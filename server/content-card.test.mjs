import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ContentCard} from '../design-system/content-card.mjs';
import {EditorialRail} from './newsroom-public.mjs';
test('related and topics share the same card frame; advertising stays separate',()=>{
 const html=renderToStaticMarkup(React.createElement(EditorialRail,{related:[{slug:'test',title:'Exemplo',content_type:'news'}]}));
 assert.equal((html.match(/class="ds-content-card(?: [^"]*)?"/g)||[]).length,2);
 assert.equal((html.match(/class="ds-content-card__header"/g)||[]).length,2);
 assert.ok(html.indexOf('Leia também')<html.indexOf('Explore por assunto'));
 assert.ok(html.indexOf('Explore por assunto')<html.indexOf('gs-rail-ad'));
 assert.match(html,/class="gs-rail-ad"/);
 const card=renderToStaticMarkup(React.createElement(ContentCard,{title:'Título'},'Conteúdo'));
 assert.match(card,/ds-content-card__body/);
});
