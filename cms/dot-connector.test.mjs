import test from 'node:test';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import {createHash} from 'node:crypto';
import {createDotConnector} from './dot-connector.mjs';

const token='a'.repeat(64),hash=createHash('sha256').update(token).digest('hex');
const calls=[];
const newsroom={
 publicRecord:async (...args)=>(calls.push(['policy',...args]),{payload:{prompt:'policy'},revision:3}),
 dotArticleIndex:async actor=>(calls.push(['list',actor]),[]),
 publicRecords:async kind=>(calls.push(['publicRecords',kind]),[]),
 records:async (...args)=>(calls.push(['records',...args]),[]),
 dotCreate:async (...args)=>(calls.push(['create',...args]),{state:'draft'}),
 dotSubmit:async (...args)=>(calls.push(['submit',...args]),{state:'review'})
};
async function invoke(handler,path,{method='GET',authorization=`Bearer ${token}`,body}={}){
 const req=Readable.from(body===undefined?[]:[Buffer.from(body)]);
 req.method=method;req.url=path;req.headers={authorization,'content-type':'application/json'};
 let status,data;const res={writeHead:(s)=>{status=s},end:(b)=>{data=JSON.parse(b)}};
 const handled=await handler(req,res,path.split('?')[0]);return {handled,status,data};
}
const configured=()=>createDotConnector({newsroom,tokenHash:hash,origin:'https://example.com'});
test('connector is disabled by default and does not intercept other routes',async()=>{
 const handler=createDotConnector({newsroom,origin:'https://example.com'});
 assert.equal((await invoke(handler,'/api/cms/dot/policy')).status,404);
 assert.equal((await invoke(handler,'/ordinary')).handled,false);
});
test('coverage endpoints require the existing token and preserve run revisions',async()=>{
 const seen=[];const coverageService={latest:async()=>({revision:2}),get:async id=>(seen.push(['get',id]),{run_id:id}),
  start:async()=>(seen.push(['start']),{revision:1}),queue:async(...args)=>(seen.push(['queue',...args]),{revision:3}),
  resume:async(...args)=>(seen.push(['resume',...args]),{revision:4}),finish:async(...args)=>(seen.push(['finish',...args]),{state:'incomplete'})};
 const h=createDotConnector({newsroom,tokenHash:hash,origin:'https://example.com',coverageService});
 assert.equal((await invoke(h,'/api/cms/dot/coverage',{authorization:''})).status,401);
 assert.equal((await invoke(h,'/api/cms/dot/coverage-start',{method:'POST',body:'{}'})).status,200);
 assert.equal((await invoke(h,'/api/cms/dot/coverage?runId=run')).data.run_id,'run');
 const items=[{kind:'channel',slug:'test'}];
 assert.equal((await invoke(h,'/api/cms/dot/coverage-queue',{method:'POST',body:JSON.stringify({runId:'run',revision:2,items})})).data.revision,3);
 await invoke(h,'/api/cms/dot/coverage-resume',{method:'POST',body:JSON.stringify({runId:'run',revision:3})});
 assert.equal((await invoke(h,'/api/cms/dot/coverage-finish',{method:'POST',body:JSON.stringify({runId:'run',revision:4})})).data.state,'incomplete');
 assert.deepEqual(seen,[['start'],['get','run'],['queue','run',2,items],['resume','run',3],['finish','run',4]]);
});
test('collection endpoint requires authentication and forwards only the specified channel',async()=>{
 let called;const coverageService={};
 const h=createDotConnector({newsroom,tokenHash:hash,origin:'https://example.com',coverageService,
  collectPage:async args=>(called=args,{revision:2,state:'running'})});
 const body=JSON.stringify({runId:'run',revision:1,slug:'sega',url:'https://example.org/news'});
 assert.equal((await invoke(h,'/api/cms/dot/coverage-collect',{method:'POST',authorization:'',body})).status,401);
 assert.equal(called,undefined);
 assert.equal((await invoke(h,'/api/cms/dot/coverage-collect',{method:'POST',body})).data.revision,2);
 assert.deepEqual(called,{coverage:coverageService,runId:'run',revision:1,slug:'sega',url:'https://example.org/news'});
});
test('requires token and does not expose arbitrary methods or publication',async()=>{
 const h=configured();calls.length=0;
 assert.equal((await invoke(h,'/api/cms/dot/policy',{authorization:'Bearer '+ 'b'.repeat(64)})).status,401);
 assert.equal((await invoke(h,'/api/cms/dot/publish',{method:'POST',body:'{}'})).status,404);
 assert.equal((await invoke(h,'/api/cms/dot/records?kind=settings')).status,400);
 assert.deepEqual(calls,[]);
});
test('exposes policy and authorized media with fixed methods',async()=>{
 const h=configured();calls.length=0;
 assert.deepEqual((await invoke(h,'/api/cms/dot/policy')).data,{policy:{prompt:'policy'},revision:3});
 await invoke(h,'/api/cms/dot/records?kind=media');
 assert.deepEqual(calls,[['policy','settings','editorial-policy'],['publicRecords','media']]);
});
test('allows only draft creation and submission and rejects oversized bodies',async()=>{
 const h=configured();calls.length=0;
 assert.equal((await invoke(h,'/api/cms/dot/create',{method:'POST',body:JSON.stringify({article:{title:'Example'},policyRevision:3})})).data.state,'draft');
 assert.equal((await invoke(h,'/api/cms/dot/submit',{method:'POST',body:JSON.stringify({slug:'example',revision:1,policyRevision:3})})).data.state,'review');
 assert.equal((await invoke(h,'/api/cms/dot/create',{method:'POST',body:'x'.repeat(140000)})).status,413);
 assert.deepEqual(calls,[['create',{title:'Example'},3],['submit','example',1,3]]);
});

test('managed revocation overrides an environment token and takes effect immediately',async()=>{
 let managed={hash,nonce:'c'.repeat(64)};const h=createDotConnector({newsroom:{...newsroom,dotConnectorConfig:async()=>managed},tokenHash:hash,origin:'https://example.com'});
 assert.equal((await invoke(h,'/api/cms/dot/policy')).status,200);
 assert.deepEqual((await invoke(h,'/api/cms/dot/challenge',{authorization:''})).data,{nonce:'c'.repeat(64)});
 managed=null;
 assert.equal((await invoke(h,'/api/cms/dot/challenge',{authorization:''})).status,404);assert.equal((await invoke(h,'/api/cms/dot/policy')).status,404);
 managed={hash:createHash('sha256').update('b'.repeat(64)).digest('hex'),nonce:'d'.repeat(64)};
 assert.equal((await invoke(h,'/api/cms/dot/policy')).status,401);
 assert.equal((await invoke(h,'/api/cms/dot/policy',{authorization:'Bearer '+'b'.repeat(64)})).status,200);
});


test('test mode exposes pending media and signals the effective mode',async()=>{
 const h=createDotConnector({newsroom:{...newsroom,dotImageTestMode:async()=>true,
  records:async()=>[{slug:'pending',state:'draft',payload:{verified:false}}]},tokenHash:hash,origin:'https://example.com'});
 const policy=await invoke(h,'/api/cms/dot/policy');
 assert.equal(policy.data.policy.imageTestMode,true);
 assert.match(policy.data.policy.prompt,/MODO DE TESTE ATIVO/);
 const media=await invoke(h,'/api/cms/dot/records?kind=media');
 assert.equal(media.data[0].imageRightsPending,true);
});

test('test mode imports candidates as pending and attaches them only to the draft',async()=>{
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aX8AAAAASUVORK5CYII=','base64');
 const candidate={url:'https://example.org/image.png',pageUrl:'https://example.org/news',alt:'Jogo'};
 let edited,registered;
 const fake={...newsroom,dotImageTestMode:async()=>true,dotCreate:async()=>({slug:'teste',revision:1,state:'draft'}),
  get:async()=>({slug:'teste',title:'Teste',type:'news',factState:'official',body:'Texto',metadata:{media:null,mediaItems:[],mediaCandidates:[candidate]}}),
  records:async()=>[],registerDiscoveredMedia:async(_actor,_slug,payload)=>{registered=payload;},
  dotEdit:async(slug,article,revision,policy)=>{edited=article;assert.equal(revision,1);assert.equal(policy,3);return {slug,revision:2,state:'draft'};}};
 const h=createDotConnector({newsroom:fake,tokenHash:hash,origin:'https://example.com',pool:{execute:async()=>[{}]},fetchTestImage:async()=>({bytes:png,ext:'png'})});
 const res=await invoke(h,'/api/cms/dot/create',{method:'POST',body:JSON.stringify({article:{},policyRevision:3})});
 assert.equal(res.data.state,'draft');assert.equal(res.data.mediaImport.rights,'unverified');
 assert.match(edited.metadata.media,/^discovered-/);assert.equal(edited.metadata.mediaItems.length,1);
 assert.equal(registered.proof,candidate.pageUrl);assert.notEqual(registered.verified,true);
});

test('article index includes sources for deduplication and source catalogue reads all pages',async()=>{
 const index=[{slug:'existing',state:'review',metadata:{editorialDate:'2026-12-27',sources:[{url:'https://example.com/announcement'}]}}];
 const page=Array.from({length:500},(_,i)=>({slug:'company-'+i,payload:{enabled:false}}));
 const seen=[];
 const h=createDotConnector({newsroom:{...newsroom,dotArticleIndex:async()=>index,records:async(_actor,kind,offset)=>{seen.push(offset);return offset===0?page:[{slug:'last',payload:{enabled:false}}];}},tokenHash:hash,origin:'https://example.com'});
 assert.deepEqual((await invoke(h,'/api/cms/dot/articles')).data,index);
 const result=await invoke(h,'/api/cms/dot/records?kind=source');
 assert.equal(result.data.length,501);assert.deepEqual(seen,[0,500]);assert.equal(result.data[500].payload.enabled,false);
});
