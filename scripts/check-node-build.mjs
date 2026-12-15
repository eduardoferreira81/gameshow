import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { renderPreview } from '../server/presentation.mjs';
for (const dir of ['server','cms','scripts']) {
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.mjs')) continue;
    const {status}=spawnSync(process.execPath,['--check',dir+'/'+name],{stdio:'inherit'});
    assert.equal(status,0,dir+'/'+name);
  }
}
assert.match(renderPreview('/'),/<h1(?:\s|>)/i);
console.log('Production source validated; React SSR renders without a database at build time.');
