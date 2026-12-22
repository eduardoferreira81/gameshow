import test from 'node:test';
import assert from 'node:assert/strict';
import settings from '../wp-content/themes/gameshow/design-system/site-components.js';
test('component settings reject unsafe CSS and out of range values',()=>{
 const defaults=settings.defaults();assert.ok(settings.valid(defaults));
 for(const change of [{radius:-1},{padding:100},{lightHeader:'red;}body{'},{extra:true}])assert.equal(settings.valid({...defaults,...change}),false);
 assert.match(settings.css({...defaults,radius:0}),/--gs-card-radius:0px/);
 assert.match(settings.css({}),/--gs-card-radius:2px/);
});
