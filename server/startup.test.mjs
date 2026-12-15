import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import test from 'node:test';
import { setTimeout as pause } from 'node:timers/promises';

test('production entry listens when imported by a runner rather than executed directly', {timeout:8000}, async t => {
  const slot=createServer().listen(0,'127.0.0.1');
  await once(slot,'listening');
  const port=slot.address().port;
  await new Promise(resolve=>slot.close(resolve));
  const child=spawn(process.execPath, ['--input-type=module','-e','await import("./server/index.mjs");'],{
    cwd:new URL('../',import.meta.url),
    env:{PATH:process.env.PATH,NODE_ENV:'production',PORT:String(port),HOST:'127.0.0.1',GAMESHOW_MODE:'preview'},
    stdio:['ignore','ignore','pipe'],
  });
  const ended=once(child,'exit');
  t.after(async()=>{child.kill('SIGTERM');await ended;});
  let diagnostic='';
  child.stderr.setEncoding('utf8').on('data',part=>{diagnostic+=part;});
  const base='http://127.0.0.1:'+port;
  let health;
  const deadline=performance.now()+3000;
  do {
    if (child.exitCode!==null) break;
    try { health=await fetch(base+'/healthz',{signal:AbortSignal.timeout(250)}); }
    catch { await pause(30); }
  } while (!health && performance.now()<deadline);
  assert.ok(health, 'Entry did not listen within 3 seconds: '+diagnostic);
  assert.equal(health.status,200);
  assert.deepEqual(await health.json(),{status:'ok',renderer:'react-ssr'});
  const home=await fetch(base+'/');
  assert.equal(home.headers.get('x-gameshow-renderer'),'react-ssr');
  assert.match(home.headers.get('x-robots-tag')??'',/noindex/);
  assert.match(await home.text(),/Retro Lab/i);
  assert.equal((await fetch(base+'/redacao/')).status,200);
  for(const path of ['/api/cms/auth/session','/admin/consoles/','/admin/consoles/panel.js','/api/cms/consoles','/api/cms/articles'])
    assert.equal((await fetch(base+path)).status,404,path);
});
