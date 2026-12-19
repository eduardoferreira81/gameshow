import test from 'node:test';
import assert from 'node:assert/strict';
import { consoleSeed, isCatalogImage } from '../cms/console-seed.mjs';
import { publicUrl } from '../cms/newsroom.mjs';
import { calendarDate } from '../design-system/calendar.mjs';
test('initial console catalog has sourced profiles and licensed images',()=>{
  const entries=consoleSeed();assert.equal(entries.length,33);
  assert.equal(new Set(entries.map(e=>e.slug)).size,entries.length);
  for(const slug of ['nintendo-switch-2','game-boy','nintendo-ds','nintendo-3ds','psp','master-system','sega-cd','sega-32x','3do','atari-jaguar','game-gear','game-boy-color','game-boy-advance','atari-lynx'])assert.ok(entries.some(e=>e.slug===slug));
  for(const {slug,payload:p} of entries){
    assert.ok(slug&&p.history.length&&p.specs.length&&p.games.length&&p.sales);
    assert.ok(p.sources.length>0&&p.sources.every(([,url])=>publicUrl(url)));
    assert.ok(isCatalogImage(p.image.path));assert.ok(p.image.credit&&p.image.license);
    assert.ok(p.games.every(g=>g.name));
  }
});
test('calendar dates preserve the release day and reject invalid dates',()=>{
  assert.deepEqual(calendarDate('2027-04-23'),{day:'23',month:'ABR'});
  assert.equal(calendarDate('2027-02-31'),null);
});
