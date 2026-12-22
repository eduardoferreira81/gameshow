import test from 'node:test';
import assert from 'node:assert/strict';
import catalog from '../wp-content/themes/gameshow/design-system/component-catalog.js';
test('catalog accepts only registered components and bounded CSS values',()=>{
 assert.ok(catalog.valid({consoleCard:{radius:0,light_background:'#ffffff'},navigation:{fontSize:18}}));
 for(const value of [{unknown:{}},{consoleCard:{radius:-1}},{action:{light_background:'red;}body{}'}},{action:{fontSize:999}}])assert.equal(catalog.valid(value),false);
 assert.match(catalog.css({consoleCard:{radius:0}}),/border-radius:0px!important/);
 assert.equal(catalog.css({unknown:{}}),'');
});
