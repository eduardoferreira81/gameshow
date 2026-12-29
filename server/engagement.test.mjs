import test from 'node:test';
import assert from 'node:assert/strict';
import {createPublicAnalytics,validateEvent,validAnalyticsPath,classifyAgent,referrerHost} from '../cms/public-analytics.mjs';
import {localizeArticle,articleTranslationHash} from '../cms/localized-content.mjs';
import {engagementMarkup} from './public-engagement.mjs';

const event={type:'view',path:'/materias/teste/',locale:'pt-BR',session:'a'.repeat(32),referrer:'https://example.org/private?q=secret'};
test('analytics validates events and minimizes stored data',async()=>{
 assert.ok(validateEvent(event));
 for(const path of ['/redacao/','/api/public/','/../','/materias/a/?secret=1','//evil/'])assert.equal(validAnalyticsPath(path),false);
 assert.equal(validateEvent({...event,type:'share',detail:'unknown'}),false);
 assert.equal(validateEvent({...event,type:'engagement',seconds:9999}),false);
 assert.equal(classifyAgent('Googlebot'),null);
 assert.equal(classifyAgent('Mozilla Android Mobile Chrome/123').device,'mobile');
 assert.equal(referrerHost(event.referrer,'https://gameshow.test'),'example.org');
 assert.equal(referrerHost('https://gameshow.test/private','https://gameshow.test'),'');
 const calls=[],pool={execute:async(sql,args)=>{calls.push([sql,args]);return [sql.startsWith('SELECT')?[{}]:[]];}};
 const analytics=createPublicAnalytics(pool,{key:Buffer.alloc(32,1),origin:'https://gameshow.test'});
 assert.ok(await analytics.collect(event,'Mozilla Windows Chrome/123'));
 const args=calls[0][1];assert.notEqual(args[4],event.session);assert.match(args[4],/^[a-f0-9]{64}$/);
 assert.equal(args[5],'example.org');assert.ok(!JSON.stringify(args).includes('secret'));
 assert.equal(await analytics.collect(event,'Googlebot'),false);
 assert.ok(await analytics.report(7));await assert.rejects(analytics.report(1));
});
test('manual translations require current source and ready state',()=>{
 const a={title:'Título',summary:'Resumo',body:'Texto',metadata:{}};
 const t={title:'Title',summary:'Summary',body:'Text',state:'ready',sourceHash:articleTranslationHash(a)};
 const article={...a,metadata:{translations:{en:t}}};
 assert.equal(localizeArticle(article,'en').title,'Title');
 assert.equal(localizeArticle({...article,summary:'Novo resumo'},'en'),null);
 assert.equal(localizeArticle({...article,metadata:{translations:{en:{...t,state:'draft'}}}},'en'),null);
 assert.equal(localizeArticle(article,'es'),null);
});
test('sharing is localized and restricted to public detail pages',()=>{
 const html='<html><head></head><body><main><article class="ve-article"><header>Title</header></article></main></body></html>';
 const out=engagementMarkup(html,'/materias/teste/','es',{tracking:true});
 assert.match(out,/Compartir/);assert.match(out,/data-share="whatsapp"/);assert.match(out,/data-track="yes"/);
 assert.ok(out.indexOf('</header>')<out.indexOf('class="gs-share ds-share-panel"'));
 assert.doesNotMatch(engagementMarkup(html,'/','en'),/class="gs-share"/);
 assert.doesNotMatch(engagementMarkup(html,'/redacao/','en'),/public-engagement/);
});
