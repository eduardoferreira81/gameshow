import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Score} from '../design-system/editorial-ui.mjs';
const render=value=>renderToStaticMarkup(React.createElement(Score,{value}));
test('score maps the entire 0–10 range to the circular track',()=>{
 assert.doesNotMatch(render(0),/ds-score__progress/);
 assert.match(render(5),/stroke-dasharray="50 100"/);
 assert.match(render('9,5'),/stroke-dasharray="95 100"/);
 assert.match(render('9,5'),/aria-label="Nota 9,5 de 10"/);
 assert.match(render(10),/ds-score__progress/);
 assert.doesNotMatch(render(10),/stroke-dasharray/);
 for(const value of [-1,11,NaN,null,undefined,''])assert.throws(()=>render(value),RangeError);
});
