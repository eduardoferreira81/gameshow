import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';
import { createAdminBrowser } from '../cms/admin-browser.mjs';
import { createGameshow } from '../server/app.mjs';

const require=createRequire(import.meta.url);
const qa = createAdminBrowser({
  auth:{authenticate:async()=>null,login:async()=>null,logout:async()=>{}},
  consoleEditorial:{options:async()=>({})},origin:'https://qa.gameshow.invalid',csrfKey:randomBytes(32)
});
const server=createGameshow({admin:qa}).listen(0,'127.0.0.1');
await once(server,'listening');
const base=`http://127.0.0.1:${server.address().port}`;
try{
 const browser=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE});
 try{
  for(const width of [360,390,768,1024,1440,1920])for(const colorScheme of ['light','dark']){
   const context=await browser.newContext({viewport:{width,height:884},colorScheme,bypassCSP:true});
   try{
    const page=await context.newPage();
    const r=await page.goto(base+'/admin/consoles/');
    assert.equal(r.status(),200);
    assert.equal(r.headers()['cache-control'],'no-store');
    const controls=await page.locator('.ve-editor :is(input,select,textarea,button), .ve-editor-theme button').evaluateAll(nodes=>nodes.filter(node=>!node.classList.contains(node.tagName==='BUTTON'?'ds-button':'ds-control')).map(node=>node.outerHTML));
    assert.deepEqual(controls,[], 'Campos e botões da redação usam as primitivas');
    const group=page.getByRole('group',{name:'Tema da redação'});
    const system=group.getByRole('button',{name:'Sistema'});
    const choose=group.getByRole('button',{name:colorScheme==='light'?'Escuro':'Claro'});
    assert.equal(await system.getAttribute('aria-pressed'),'true');
    const target=await choose.boundingBox();
    assert(target.width>=44&&target.height>=44);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),colorScheme==='dark'?'rgb(16, 17, 29)':'rgb(245, 246, 250)');
    await choose.focus();
    await page.keyboard.press('Enter');
    assert.equal(await choose.getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('html').getAttribute('data-theme'),colorScheme==='light'?'dark':'light');
    await page.reload();
    assert.equal(await choose.getAttribute('aria-pressed'),'true');
    if(width===390||width===1440){
      await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
      const violations=await page.evaluate(async()=> (await axe.run('.ve-editor-banner',{runOnly:{type:'tag',
        values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(x=>x.target)]));
      assert.deepEqual(violations,[],width+'/'+colorScheme);
    }
    await page.goto(base+'/design-system/');
    assert.equal(await page.locator('html').getAttribute('data-theme'),colorScheme==='light'?'dark':'light');
    await page.goto(base+'/admin/consoles/');
    await system.click();
    assert.equal(await page.locator('html').getAttribute('data-theme'),null);
   } finally {await context.close();}
  }
 }finally{await browser.close();}
}finally{await new Promise(resolve=>server.close(resolve));}
console.log('12 combinações de tema e largura no painel QA; preferência persistente, compartilhada e auditada.');
