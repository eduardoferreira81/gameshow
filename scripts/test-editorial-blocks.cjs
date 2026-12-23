const {chromium}=require('playwright-core');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const assert=require('node:assert/strict');
const server=createServer(async(req,res)=>{
 if(req.url==='/editor.js'){res.setHeader('Content-Type','text/javascript');return res.end(await readFile('wp-content/themes/gameshow/design-system/rich-editor.js'));}
 res.setHeader('Content-Type','text/html');res.end('<!doctype html><form><label><textarea id="body">Texto inicial</textarea></label></form><input id="title" value="Título"><textarea id="summary"></textarea><script src="/editor.js"></script><script>window.studio=GSRichEditor.mount({body:document.querySelector("#body"),title:document.querySelector("#title"),summary:document.querySelector("#summary"),rows:[],available:[]});</script>');
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.locator('[aria-label="Tipo de bloco"]').selectOption('callout');
  await page.locator('dialog textarea').nth(0).fill('Atenção');
  await page.locator('dialog textarea').nth(1).fill('Preço sujeito a alteração.');
  await page.getByRole('button',{name:'Salvar bloco'}).click();
  const result=await page.evaluate(()=>{studio.validate();return studio.read();});
  assert.ok(result.document.content.some(n=>n.type==='editorialBlock'&&n.attrs.kind==='callout'));
  assert.deepEqual(errors,[]);console.log('Editor visual validado no Chromium.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
