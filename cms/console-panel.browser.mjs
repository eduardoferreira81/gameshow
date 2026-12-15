import assert from 'node:assert/strict';
import { createServer } from 'node:https';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { chromium } from 'playwright-core';
import { createAdminAuth, hashAdminPassword } from './admin-auth.mjs';
import { createConsoleEditorial } from './console-editorial.mjs';
import { createConsoleLibrary } from './console-library.mjs';
import { createAdminBrowser } from './admin-browser.mjs';
import { migrateEditorial } from './migrate.mjs';
import { createGameshow } from '../server/app.mjs';

test('isolated console panel edits, reviews and publishes with two real SQL accounts', {
  skip:process.env.GS_TEST_SQL_DISPOSABLE!=='yes',timeout:90000,
}, async () => {
 const {createConnection,createPool}=await import('mysql2/promise');
 const port=Number(process.env.GS_TEST_SQL_PORT);
 assert.ok(Number.isInteger(port)&&port>=1024&&port<=65535);
 const opts={host:'127.0.0.1',port,user:process.env.GS_TEST_SQL_USER||'root',password:process.env.GS_TEST_SQL_PASSWORD||''};
 if(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE)opts.serverPublicKey=await readFile(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE,'utf8');
 const connect=await createConnection(opts),db='gs_panel_'+randomBytes(8).toString('hex');
 let pool,https,browser,owned=false,dir;
 try{
  await connect.query('CREATE DATABASE `'+db+'`');owned=true;
  await connect.query('USE `'+db+'`');await migrateEditorial(connect,{apply:true});
  pool=createPool({...opts,database:db});
  await pool.query("INSERT INTO gs_console_manufacturer VALUES ('gameshow','sega','Sega')");
  const password=randomBytes(32).toString('hex'),hash=await hashAdminPassword(password);
  await pool.execute("INSERT INTO gs_admin_account (site_id,login_name,password_hash,role) VALUES ('gameshow','writer',?,'editor'),('gameshow','reviewer',?,'publisher')",[hash,hash]);
  const auth=createAdminAuth(pool,{siteId:'gameshow'}),consoleEditorial=createConsoleEditorial(pool,{siteId:'gameshow'});
  const consoleLibrary=createConsoleLibrary(pool,{siteId:'gameshow'});
  dir=await mkdtemp(join(tmpdir(),'gs-panel-ssl-'));
  const key=join(dir,'key.pem'),cert=join(dir,'cert.pem');
  // Local test fixture only: ephemeral certificate and generated credentials.
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost',
    '-addext','subjectAltName=IP:127.0.0.1','-keyout',key,'-out',cert],{stdio:'ignore'});
  let listener;
  https=createServer({key:await readFile(key),cert:await readFile(cert)},(req,res)=>listener(req,res));
  https.listen(0,'127.0.0.1');await once(https,'listening');
  const origin='https://127.0.0.1:'+https.address().port;
  const admin=createAdminBrowser({auth,consoleEditorial,origin,csrfKey:randomBytes(32)});
  listener=createGameshow({admin,consoleLibrary}).listeners('request')[0];
  browser=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE});
  const context=()=>browser.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:880}});
  const status=(p,msg)=>p.getByRole('status').filter({hasText:msg}).waitFor();
  async function login(name) {
   const c=await context(),p=await c.newPage();
   const res=await p.goto(origin+'/admin/consoles/');
   assert.equal(res.status(),200);
   assert.equal(res.headers()['cache-control'],'no-store');
   assert.match(res.headers()['content-security-policy'],/frame-ancestors 'none'/);
   await p.getByLabel('Usuário').fill(name);
   await p.getByLabel('Senha').fill(password);
   await p.getByRole('button',{name:'Entrar',exact:true}).click();
   await status(p,'Sessão ativa.');
   assert((await c.cookies()).some(x=>x.name==='__Host-gs-admin'&&x.secure&&x.httpOnly&&x.sameSite==='Strict'));
   return p;
  }
  const writer=await login('writer');
  const reviewer=await login('reviewer');
  const account=await auth.login('writer',password);
  const cite={title:'Manual fictício de QA',publisher:'Coleção de teste',url:'https://example.com/manual-qa',
    consultedOn:'2026-12-14',kind:'manufacturer',locator:'p. 21'};
  assert.equal(await reviewer.getByRole('button',{name:'Nova ficha'}).count(),0);
  await writer.getByRole('button',{name:'Nova ficha'}).click();
  await writer.getByLabel('Identificador',{exact:true}).fill('saturn');
  await writer.getByLabel('Nome',{exact:true}).fill('Sega Saturn · ficha de teste');
  await writer.locator('#record-fields').getByLabel('Fabricante').selectOption('sega');
  await writer.getByLabel('Primeiro lançamento (ano)').fill('1994');
  await writer.getByLabel('Resumo').fill('Resumo inicial da ficha fictícia.');
  await writer.getByRole('button',{name:'Salvar rascunho'}).click();
  await status(writer,'Rascunho salvo.');
  assert.equal(await consoleLibrary.get('saturn'),null);
  await writer.getByLabel('Resumo').fill('Resumo revisado da ficha fictícia.');
  await writer.getByRole('button',{name:'Salvar rascunho'}).click();
  await status(writer,'Rascunho salvo.');
  await writer.locator('#record-state').filter({hasText:'revisão 2'}).waitFor();
  await writer.getByLabel('Título da fonte').fill('Manual fictício de QA');
  await writer.getByLabel('Publicador da fonte').fill('Coleção de teste');
  await writer.getByLabel('URL da fonte (HTTPS)').fill('https://example.com/manual-qa');
  await writer.getByLabel('Data da consulta',{exact:true}).fill('2026-12-14');
  await writer.getByLabel('Página ou trecho').fill('p. 21');
  await writer.getByRole('button',{name:'Adicionar fonte'}).click();
  await status(writer,'Fonte adicionada ao rascunho.');
  await writer.locator('#record-state').filter({hasText:'revisão 3'}).waitFor();
  assert.match(await writer.locator('#source-list').innerText(),/Manual fictício de QA.*p. 21/s);
  await assert.rejects(consoleEditorial.addCitation(account.token,'saturn',2,cite),{code:'CONFLICT'});
  await assert.rejects(consoleEditorial.addCitation(account.token,'saturn',3,cite),{code:'CONFLICT'});
  await assert.rejects(consoleEditorial.addCitation(account.token,'saturn',3,{...cite,consultedOn:'2026-02-30'}),{code:'INVALID_INPUT'});
  const [[{total}]]=await pool.query('SELECT COUNT(*) AS total FROM gs_console_source');
  assert.equal(Number(total),1);
  const original=(await consoleEditorial.get(account.token,'saturn')).citations[0];
  await writer.getByRole('button',{name:'Editar fonte',exact:true}).click();
  assert.equal(await writer.getByLabel('Título da fonte').inputValue(),'Manual fictício de QA');
  await writer.getByRole('button',{name:'Cancelar edição'}).click();
  assert.equal(await writer.getByLabel('Título da fonte').inputValue(),'');
  await writer.getByRole('button',{name:'Editar fonte',exact:true}).click();
  await writer.getByLabel('Título da fonte').fill('Manual corrigido de QA');
  await writer.getByLabel('Página ou trecho').fill('p. 22');
  await writer.getByRole('button',{name:'Salvar correção'}).click();
  await status(writer,'Fonte corrigida no rascunho.');
  assert.match(await writer.locator('#source-list').innerText(),/Manual corrigido de QA.*p. 22/s);
  await assert.rejects(consoleEditorial.removeCitation(account.token,'saturn',3,original.slug),{code:'CONFLICT'});
  await assert.rejects(consoleEditorial.removeCitation(account.token,'saturn',4,original.slug),{code:'NOT_FOUND'});
  await writer.getByLabel('Título da fonte').fill('Fonte temporária');
  await writer.getByLabel('Publicador da fonte').fill('Coleção de teste');
  await writer.getByLabel('URL da fonte (HTTPS)').fill('https://example.com/temporaria');
  await writer.getByLabel('Data da consulta',{exact:true}).fill('2026-12-14');
  await writer.getByRole('button',{name:'Adicionar fonte'}).click();
  await status(writer,'Fonte adicionada ao rascunho.');
  writer.once('dialog',d=>d.accept());
  await writer.locator('.ve-record-card').filter({hasText:'Fonte temporária'})
    .getByRole('button',{name:'Desvincular fonte'}).click();
  await status(writer,'Fonte desvinculada.');
  assert.equal(await writer.locator('#source-list').getByText('Fonte temporária').count(),0);
  await writer.getByText('Histórico recente das fontes').click();
  assert.match(await writer.locator('#source-changes').innerText(),/Desvinculada.*Fonte temporária/);
  assert.match(await writer.locator('#source-changes').innerText(),/Corrigida.*Manual fictício de QA.*Manual corrigido de QA/);
  const [audit]=await pool.query(`SELECT v.action,b.title AS previousTitle,a.title AS nextTitle,v.before_locator,v.after_locator
    FROM gs_console_citation_audit v
    LEFT JOIN gs_console_source b ON (b.site_id,b.slug)=(v.site_id,v.before_slug)
    LEFT JOIN gs_console_source a ON (a.site_id,a.slug)=(v.site_id,v.after_slug) ORDER BY v.revision`);
  assert.deepEqual(audit.map(x=>x.action),['added','replaced','added','unlinked']);
  assert.deepEqual({...audit[1]},{action:'replaced',previousTitle:'Manual fictício de QA',nextTitle:'Manual corrigido de QA',before_locator:'p. 21',after_locator:'p. 22'});
  assert.equal(audit[3].previousTitle,'Fonte temporária');

  assert.equal(await consoleLibrary.get('saturn'),null);
  if(process.env.GS_CMS_SCREENSHOTS){
   await mkdir(process.env.GS_CMS_SCREENSHOTS,{recursive:true});
   await writer.screenshot({path:join(process.env.GS_CMS_SCREENSHOTS,'painel-editor-rascunho.png'),fullPage:true});
   await writer.setViewportSize({width:390,height:844});
   await writer.emulateMedia({colorScheme:'dark'});
   await writer.locator('#sources').scrollIntoViewIfNeeded();
   assert.equal(await writer.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await writer.locator('#sources').screenshot({path:join(process.env.GS_CMS_SCREENSHOTS,'fontes-mobile-escuro.png')});
   await writer.setViewportSize({width:1280,height:880});
   await writer.emulateMedia({colorScheme:'light'});
  }
  await assert.rejects(consoleEditorial.attachImage(account.token,'saturn',6,
    {asset:'nintendo-64',alt:'Foto de QA',consultedOn:'2026-12-14'}),{code:'INVALID_INPUT'});
  await writer.getByLabel('Imagem do acervo').selectOption('sega-saturn');
  await writer.getByLabel('Descrição alternativa').fill('Sega Saturn com controle');
  await writer.getByLabel('Data da consulta da imagem').fill('2026-12-14');
  await writer.getByRole('button',{name:'Vincular imagem'}).click();
  await status(writer,'Imagem vinculada ao rascunho.');
  assert.equal(await writer.locator('#media-card img').getAttribute('src'),'/assets/next-level/media/saturn.webp');
  await writer.locator('#media-card img').evaluate(image=>image.decode());
  const source=(await consoleEditorial.get(account.token,'saturn')).citations[0];
  await writer.getByLabel('Modelo de referência').fill('Modelo de QA');
  await writer.getByLabel('Nome da característica').fill('Clock de QA');
  await writer.getByLabel('Fonte do dado').selectOption(source.slug);
  await writer.getByLabel('Grau de certeza').selectOption('official');
  await writer.getByLabel('Formato do dado').selectOption('number');
  await writer.getByLabel('Valor numérico').fill('28,636');
  await writer.getByLabel('Unidade',{exact:true}).fill('MHz');
  await writer.getByLabel('Data de referência').fill('2026-12-14');
  await writer.getByRole('button',{name:'Adicionar dado técnico'}).click();
  await status(writer,'Dado técnico salvo no rascunho.');
  assert.match(await writer.locator('#technical-list').innerText(),/28,636 MHz/);
  await assert.rejects(consoleEditorial.removeCitation(account.token,'saturn',8,source.slug),{code:'CONFLICT'});
  assert.equal(await consoleLibrary.get('saturn'),null);
  if(process.env.GS_CMS_SCREENSHOTS) {
   await writer.setViewportSize({width:390,height:844});
   await writer.emulateMedia({colorScheme:'dark'});
   assert.equal(await writer.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await writer.locator('#media').screenshot({path:join(process.env.GS_CMS_SCREENSHOTS,'imagem-principal-mobile.png')});
   await writer.locator('#technical').screenshot({path:join(process.env.GS_CMS_SCREENSHOTS,'dados-tecnicos-mobile.png')});
   await writer.setViewportSize({width:1280,height:880});
  }
  await writer.getByRole('button',{name:'Enviar para revisão'}).click();
  await status(writer,'Situação atualizada.');
  assert.equal(await writer.getByRole('button',{name:'Publicar ficha'}).count(),0);
  await assert.rejects(consoleEditorial.addCitation(account.token,'saturn',9,{...cite,locator:'p. 22'}),{code:'CONFLICT'});
  await reviewer.getByLabel('Identificador de busca').fill('saturn');
  await reviewer.getByRole('button',{name:'Abrir ficha'}).click();await status(reviewer,'Ficha carregada.');
  assert.equal(await reviewer.getByLabel('Resumo').isDisabled(),true);
  assert.match(await reviewer.locator('#source-list').innerText(),/Manual corrigido de QA/);
  assert.equal(await reviewer.getByRole('button',{name:'Adicionar fonte'}).count(),0);
  assert.equal(await reviewer.getByRole('button',{name:'Adicionar dado técnico'}).count(),0);
  assert.equal(await reviewer.getByRole('button',{name:'Vincular imagem'}).count(),0);
  assert.match(await reviewer.locator('#technical-list').innerText(),/28,636 MHz/);
  reviewer.once('dialog',d=>d.accept());
  await reviewer.getByRole('button',{name:'Publicar ficha'}).click();
  await status(reviewer,'Situação atualizada.');
  const visible=await reviewer.goto(origin+'/consoles/saturn/ficha/');
  assert.equal(visible.status(),200);
  assert.match(await reviewer.locator('main').innerText(),/Resumo revisado da ficha fictícia/);
  assert.match(await reviewer.locator('main').innerText(),/Clock de QA.*28,636 MHz/s);
  const shot=reviewer.getByRole('img',{name:'Sega Saturn com controle'});
  await shot.evaluate(img=>img.decode());
  assert.equal(await shot.getAttribute('src'),'/assets/next-level/media/saturn.webp');
  assert.equal(await reviewer.getByRole('region',{name:'Fontes da ficha'}).getByRole('link',{name:'Manual corrigido de QA'}).getAttribute('href'),'https://example.com/manual-qa');
  await reviewer.goto(origin+'/admin/consoles/');
  await status(reviewer,'Sessão ativa.');
  await reviewer.getByLabel('Identificador de busca').fill('saturn');
  await reviewer.getByRole('button',{name:'Abrir ficha'}).click();
  await status(reviewer,'Ficha carregada.');
  reviewer.once('dialog',d=>d.accept());
  await reviewer.getByRole('button',{name:'Arquivar ficha'}).click();
  await status(reviewer,'Situação atualizada.');
  assert.equal(await consoleLibrary.get('saturn'),null);
  await writer.getByRole('button',{name:'Sair'}).click();
  await status(writer,'Sessão encerrada.');
  const [rows]=await pool.query('SELECT event FROM gs_console_editorial_event ORDER BY revision');
  assert.deepEqual(rows.map(x=>x.event),['created','edited','edited','edited','edited','edited','edited','edited','submitted','published','archived']);
 }finally{
  try{if(browser)await browser.close();if(https)await new Promise(r=>https.close(r));
    if(pool)await pool.end();if(owned)await connect.query('DROP DATABASE `'+db+'`');
  }finally{await connect.end();if(dir)await rm(dir,{recursive:true,force:true});}
 }
});
