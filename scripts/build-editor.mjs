import {build} from 'esbuild';
await build({entryPoints:['editor/entry.js'],bundle:true,minify:true,format:'iife',platform:'browser',
 outfile:'wp-content/themes/gameshow/design-system/rich-editor.js',legalComments:'eof'});
