'use strict';
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const {chromium}=require('playwright-core');
const base=process.env.GS_TEST_URL??'http://127.0.0.1:43864';

async function audit(page,out){
  await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  const violations=await page.evaluate(async()=> (await axe.run('.ds-library-section',{runOnly:{type:'tag',
    values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(x=>x.target)]));
  assert.deepEqual(violations,[],out);
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE});
 const evidence=process.env.GS_DS_EVIDENCE;
 if(evidence)mkdirSync(evidence,{recursive:true});
 try{
  for(const width of [360,390,768,1024,1440,1920])for(const colorScheme of ['light','dark']){
   const context=await b.newContext({viewport:{width,height:884},colorScheme,reducedMotion:'reduce',bypassCSP:true});
   try{
    const page=await context.newPage();
    const url=base+'/design-system/';
    const response=await page.goto(url,{waitUntil:'load'});
    assert.equal(response.status(),200);
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.locator('main h1').count(),1);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.ds-swatch--background')).backgroundColor),colorScheme==='dark'?'rgb(16, 17, 29)':'rgb(245, 246, 250)');
    const input=page.getByRole('textbox',{name:'Identificador'});
    assert.equal(await input.getAttribute('aria-describedby'),'ds-example-slug-error');
    assert.equal(await input.getAttribute('aria-invalid'),'true');
    const trigger=page.getByRole('button',{name:'Abrir diálogo'});
    const rect=await trigger.boundingBox();
    assert(rect.width>=44&&rect.height>=44);
    const radios=page.getByRole('radio');
    await radios.last().check();
    assert(!(await radios.first().isChecked()));
    const switchButton=page.getByRole('switch');
    await switchButton.focus();
    await page.keyboard.press('Space');
    assert(await switchButton.isChecked());
    const queue=page.getByRole('tab',{name:'Fila'});
    const history=page.getByRole('tab',{name:'Histórico'});
    await queue.focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await history.getAttribute('aria-selected'),'true');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'ds-example-tabs-history-tab');
    assert(!(await page.locator('#ds-example-tabs-queue').isVisible()));
    await page.keyboard.press('Home');
    assert.equal(await queue.getAttribute('aria-selected'),'true');
    await trigger.focus();
    await page.keyboard.press('Enter');
    assert(await page.getByRole('dialog',{name:'Confirmar ação'}).isVisible());
    await page.keyboard.press('Escape');
    assert(!(await page.getByRole('dialog',{name:'Confirmar ação'}).isVisible()));
    assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Abrir diálogo');
    await page.getByRole('button',{name:'Abrir painel lateral'}).click();
    assert(await page.getByRole('dialog',{name:'Opções de revisão'}).isVisible());
    await page.getByRole('button',{name:'Fechar'}).click();
    await page.waitForFunction(()=>document.activeElement.textContent==='Abrir painel lateral');
    assert(!(await page.getByRole('dialog',{name:'Opções de revisão'}).isVisible()));
    const help=page.getByRole('button',{name:'Ajuda sobre revisões'});
    await help.focus();
    assert(await page.locator('#ds-example-tooltip').isVisible(), JSON.stringify(await page.evaluate(()=>{const el=document.getElementById('ds-example-tooltip');return [document.activeElement?.outerHTML,el.parentElement.outerHTML,getComputedStyle(el).visibility,el.getBoundingClientRect().toJSON()];})));
    await page.keyboard.press('Escape');
    assert(!(await page.getByRole('tooltip').isVisible()));
    if(width===390||width===1440)await audit(page,width+'/'+colorScheme);
    if(evidence&&(width===390||width===1440))await page.screenshot({path:join(evidence,'catalogo-'+width+'-'+colorScheme+'.png'),fullPage:true,animations:'disabled'});
   }finally{await context.close();}
  }
  const c=await b.newContext({javaScriptEnabled:false});
  try{
   const page=await c.newPage();
   await page.goto(base+'/design-system/');
   assert(await page.locator('#ds-example-tabs-queue').isVisible());
   assert(await page.locator('#ds-example-tabs-history').isVisible());
   await page.getByRole('link',{name:'Histórico',exact:true}).click();
   assert.equal(new URL(page.url()).hash,'#ds-example-tabs-history');
  }finally{await c.close();}
  console.log('12 combinações de largura e tema, 4 auditorias axe e fallback sem JS passaram no catálogo SSR.');
 }finally{await b.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
