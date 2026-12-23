import test from 'node:test';
import assert from 'node:assert/strict';
import {validCompanyGuidance,guidanceSeedFor,relevantCompanyGuidance,dotMediaCandidates,companyGuidanceSeed} from './company-media-guidance.mjs';

test('reviewed seed has unique names and valid guidance',()=>{
 assert.equal(companyGuidanceSeed.length,100);
 for(const row of companyGuidanceSeed)assert.ok(validCompanyGuidance(row.guidance),row.name);
 assert.equal(guidanceSeedFor('CD Projekt Red').guidance.decision,'conditional');
 assert.equal(guidanceSeedFor('Nintendo').guidance.decision,'review');
 assert.equal(guidanceSeedFor('Empresa desconhecida'),null);
});
test('conditional decisions require evidence and date',()=>{
 const g=guidanceSeedFor('CD PROJEKT RED').guidance;
 assert.equal(validCompanyGuidance({...g,evidenceUrl:'http://example.org'}),false);
 assert.equal(validCompanyGuidance({...g,checkedAt:'invalid'}),false);
});
test('DOT receives matching guidance and excludes explicitly restricted company media',()=>{
 const g=guidanceSeedFor('CD PROJEKT RED').guidance;
 const companies=[{slug:'company-cd-projekt',payload:{category:'company',name:'CD Projekt Red',url:'https://cdprojektred.com/',mediaGuidance:{...g,accessConfirmed:true}}},
 {slug:'company-other',payload:{category:'company',name:'Other',url:'https://other.example/',mediaGuidance:{...g,decision:'restricted'}}}];
 const media=[{slug:'a',payload:{companySlug:'company-cd-projekt',originKind:'press-material'}},{slug:'b',payload:{companySlug:'company-other'}}];
 assert.equal(relevantCompanyGuidance(companies,[{url:'https://cdprojektred.com/news'}],[])[0].id,'company-cd-projekt');
 assert.deepEqual(dotMediaCandidates(media,companies).map(m=>m.slug),['a']);
 assert.equal(dotMediaCandidates(media,companies)[0].payload.verified,undefined);
});

test('access and provenance must match the documented scope',()=>{
 const g=guidanceSeedFor('Team Cherry').guidance;
 const companies=[{slug:'team',payload:{category:'company',mediaGuidance:g}}];
 const items=['press-material','own-gameplay','unknown'].map(originKind=>({slug:originKind,payload:{companySlug:'team',originKind}}));
 assert.deepEqual(dotMediaCandidates(items,companies).map(x=>x.slug),['own-gameplay']);
 const gated=[{slug:'team',payload:{category:'company',mediaGuidance:{...g,access:'registered',accessConfirmed:false}}}];
 assert.deepEqual(dotMediaCandidates(items,gated),[]);
});
