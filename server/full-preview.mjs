import { readFile } from 'node:fs/promises';
import { gunzip } from 'node:zlib';
import { promisify } from 'node:util';

const unpack=promisify(gunzip);
let cached;
export function fullPreviewHtml() {
  // The checked-in bundle is trusted build output, never user-provided content.
  cached??=readFile(new URL('../preview/full-preview.html.gz',import.meta.url)).then(bytes=>unpack(bytes));
  return cached;
}
export const fullPreviewCsp="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; frame-src 'self' data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'self'";
