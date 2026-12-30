import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('article text, header, image and sources share the same reading column',async()=>{
 const css=await readFile(new URL('../wp-content/themes/gameshow/design-system/premium-refinement.css',import.meta.url),'utf8');
 const sharedRule=/\.gs-article-surface \.ds-article-head,[\s\S]*?\.gs-article-surface \.ve-article>\.entry-content,[\s\S]*?\{width:var\(--article-column\);max-width:100%/;
 assert.match(css,sharedRule);
 assert.doesNotMatch(css,/\.gs-article-surface \.entry-content \{max-width:68ch;margin-inline:auto/);
 assert.match(css,/\.gs-article-surface \.entry-content \{max-width:none;margin-inline:0/);
});
