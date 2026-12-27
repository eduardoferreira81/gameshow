import test from 'node:test';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import {createHash} from 'node:crypto';
import {createDotConnector} from './dot-connector.mjs';

const token='a'.repeat(64),hash=createHash('sha256').update(token).digest('hex');
const calls=[];
const newsroom={
 publicRecord:async (...args)=>(calls.push(['policy',...args]),{payload:{prompt:'policy'},revision:3}),
 list:async actor=>(calls.push(['list',actor]),[]),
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
