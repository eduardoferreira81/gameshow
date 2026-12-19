import test from 'node:test';
import assert from 'node:assert/strict';
import config from './console-navigation.cjs';
import timeline from './console-timeline.cjs';
test('CMS controls families, view and generation order',()=>{
 const settings=structuredClone(config.defaults);
 settings.kindFamilies.hybrid='mesa';settings.generationOrder='ascending';settings.defaultView='brand';
 assert.equal(config.validNavigation(settings),true);
 const items=[{id:'a',kind:'home',generation:5},{id:'b',kind:'hybrid',generation:6},{id:'c',kind:'home',generation:7},{id:'d',kind:'handheld',generation:8}];
 assert.equal(timeline.neighbors(items,items[1],'generation',settings).previous.id,'a');
 assert.equal(timeline.neighbors(items,items[1],'generation',settings).next.id,'c');
 assert.equal(timeline.neighbors(items,items[1]).total,2);
 assert.equal(config.validNavigation({...settings,generationOrder:'script'}),false);
 assert.equal(config.family('hybrid',{}),'portatil');
});
