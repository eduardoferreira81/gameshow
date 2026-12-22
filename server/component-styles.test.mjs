import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('shared component stylesheet retains card, topic, badge and toolbar rules',async()=>{
 const css=await readFile(new URL('../wp-content/themes/gameshow/design-system/component-unification.css',import.meta.url),'utf8');
 assert.doesNotMatch(css,/\bundefined\b/);
 for(const selector of ['.gs-rail-topics','.gs-company-badge[data-company="nintendo"]','.gs-company-badge[data-company="microsoft"]','.ds-console-showcase-card','.console-toolbar','.nl-nav .ds-nav-link'])assert.ok(css.includes(selector),selector);
 assert.match(css,/border-radius:var\(--gs-card-radius,2px\)/);
});
