import test from 'node:test';
import assert from 'node:assert/strict';
import { consoleSeed, isCatalogImage } from '../cms/console-seed.mjs';
import { publicUrl } from '../cms/newsroom.mjs';
import { calendarDate } from '../design-system/calendar.mjs';
test('initial console catalog has sourced profiles and licensed images',()=>{
  const entries=consoleSeed();assert.equal(entries.length,7);
  for(const {slug,payload:p} of entries){
    assert.ok(slug&&p.history.length&&p.specs.length&&p.games.length&&p.sales);
    assert.ok(p.sources.every(([,url])=>publicUrl(url)));
    assert.ok(isCatalogImage(p.image.path));assert.ok(p.image.credit&&p.image.license);
    assert.ok(p.games.every(g=>g.name&&g.reason));
  }
});
test('calendar dates preserve the release day and reject invalid dates',()=>{
  assert.deepEqual(calendarDate('2027-04-23'),{day:'23',month:'ABR'});
  assert.equal(calendarDate('2027-02-31'),null);
});
