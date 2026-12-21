import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {chromium} from 'playwright-core';
const base=new URL('../wp-content/themes/gameshow/design-system/',import.meta.url);
const script=await readFile(new URL('media-browser.js',base),'utf8');
const css=await readFile(new URL('newsroom.css',base),'utf8');
const path='/cms-media/'+'a'.repeat(64)+'.webp';
const records=Array.from({length:30},(_,i)=>({slug:'image-'+i,state:'published',gameSlugs:[i<27?'final-fantasy-vii':'other'],
 payload:{title:'Cena '+i,alt:'Cena de ação '+i,credit:'Square Enix',license:'Editorial',proof:'Press kit',verified:true,assetPath:path,platformSlug:'ps5'}}));
test('filters verified records by game, accents and platform',()=>{
 const ctx={window:{}};runInNewContext(script,ctx);const api=ctx.window.GSMediaBrowser;
 assert.equal(api.filter(records,{game:'final-fantasy-vii',query:'acao'}).length,27);
 assert.equal(api.filter(records,{game:'final-fantasy-vii',scope:'all'}).length,30);
 assert.equal(api.filter(records,{platform:'switch'}).length,0);
 assert.equal(api.filter([{...records[0],state:'draft'},{...records[0],payload:{...records[0].payload,assetPath:'javascript:alert(1)'}}]).length,0);
});
let executablePath=process.env.CHROMIUM_PATH||'';
try{if(!executablePath)throw Error();await access(executablePath);}catch{executablePath='';}
test('chooser supports preview, pagination, selection and mobile layout',{skip:!executablePath},async()=>{
 const browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1200,height:800}});
  await page.setContent('<button id="start">Abrir</button>');
  await page.addStyleTag({content:css});await page.addScriptTag({content:script});
  await page.evaluate(data=>{document.querySelector('#start').onclick=()=>GSMediaBrowser.open({records:data,game:'final-fantasy-vii',onSelect:id=>window.result=id});},records);
  await page.click('#start');assert.equal(await page.locator('.gs-media-tile').count(),24);
  await page.getByRole('button',{name:'Próxima'}).click();assert.equal(await page.locator('.gs-media-tile').count(),3);
  await page.getByRole('searchbox',{name:'Buscar imagens'}).fill('Cena 26');
  await page.locator('.gs-media-tile').click();assert.match(await page.locator('.gs-media-detail').innerText(),/Square Enix/);
  await page.getByRole('button',{name:'Usar esta imagem'}).click();assert.equal(await page.evaluate(()=>window.result),'image-26');
  await page.setViewportSize({width:375,height:720});await page.click('#start');
  assert.equal(await page.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth),true);
  await page.keyboard.press('Escape');assert.equal(await page.locator('dialog').count(),0);
 }finally{await browser.close();}
});
