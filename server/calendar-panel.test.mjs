import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {CalendarPanel} from '../design-system/calendar.mjs';

const h=React.createElement;
const releases=count=>Array.from({length:count},(_,i)=>({slug:'release-'+i,payload:{title:'Jogo '+i,date:'2027-01-'+String(12+i).padStart(2,'0')}}));

test('compact calendar uses sparse space and yields it to a dense release list',()=>{
 const sparse=renderToStaticMarkup(h(CalendarPanel,{releases:releases(4),limit:4}));
 assert.equal((sparse.match(/class="gs-release-calendar-mini"/g)??[]).length,1);
 assert.equal((sparse.match(/class="ds-home-release-compact"/g)??[]).length,4);

 const dense=renderToStaticMarkup(h(CalendarPanel,{releases:releases(5),limit:4}));
 assert.equal((dense.match(/class="gs-release-calendar-mini"/g)??[]).length,0);
 assert.equal((dense.match(/class="ds-home-release-compact"/g)??[]).length,5);
});
