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
  assert.equal(await reviewer.getByRole('button',{name:'Nova ficha'}).count(),0);
  await writer.getByRole('button',{name:'Nova ficha'}).click();
  await writer.getByLabel('Identificador',{exact:true}).fill('saturn');
  await writer.getByLabel('Nome',{exact:true}).fill('Sega Saturn · ficha de teste');
  await writer.getByLabel('Fabricante').selectOption('sega');
  await writer.getByLabel('Primeiro lançamento (ano)').fill('1994');
  await writer.getByLabel('Resumo').fill('Resumo inicial da ficha fictícia.');
  await writer.getByRole('button',{name:'Salvar rascunho'}).click();
  await status(writer,'Rascunho salvo.');
  assert.equal(await consoleLibrary.get('saturn'),null);
  await writer.getByLabel('Resumo').fill('Resumo revisado da ficha fictícia.');
  await writer.getByRole('button',{name:'Salvar rascunho'}).click();
  await status(writer,'Rascunho salvo.');
  await writer.locator('#record-state').filter({hasText:'revisão 2'}).waitFor();
  if(process.env.GS_CMS_SCREENSHOTS){
   await mkdir(process.env.GS_CMS_SCREENSHOTS,{recursive:true});
   await writer.screenshot({path:join(process.env.GS_CMS_SCREENSHOTS,'painel-editor-rascunho.png'),fullPage:true});
  }
  await writer.getByRole('button',{name:'Enviar para revisão'}).click();
  await status(writer,'Situação atualizada.');
  assert.equal(await writer.getByRole('button',{name:'Publicar ficha'}).count(),0);
  await reviewer.getByLabel('Identificador de busca').fill('saturn');
  await reviewer.getByRole('button',{name:'Abrir ficha'}).click();await status(reviewer,'Ficha carregada.');
  assert.equal(await reviewer.getByLabel('Resumo').isDisabled(),true);
  reviewer.once('dialog',d=>d.accept());
  await reviewer.getByRole('button',{name:'Publicar ficha'}).click();
  await status(reviewer,'Situação atualizada.');
  const visible=await reviewer.goto(origin+'/consoles/saturn/ficha/');
  assert.equal(visible.status(),200);
  assert.match(await reviewer.locator('main').innerText(),/Resumo revisado da ficha fictícia/);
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
  assert.deepEqual(rows.map(x=>x.event),['created','edited','submitted','published','archived']);
 }finally{
  try{if(browser)await browser.close();if(https)await new Promise(r=>https.close(r));
    if(pool)await pool.end();if(owned)await connect.query('DROP DATABASE `'+db+'`');
  }finally{await connect.end();if(dir)await rm(dir,{recursive:true,force:true});}
 }
});
