import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { consoles } from '../catalog/consoles.mjs';
import { createGameshow } from './app.mjs';

test('console catalog SSR: every entry has a photo and hub, sourced fact pages, related content and honest empty states',async t=>{
  const server=createGameshow().listen(0,'127.0.0.1');
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  await once(server,'listening');
  const root='http://127.0.0.1:'+server.address().port;
  const page=async path=>{
    const r=await fetch(root+path);
    assert.equal(r.status,200,path);
    assert.match(r.headers.get('x-robots-tag'),/noindex/);
    const html=await r.text();
    assert.equal([...html.matchAll(/<h1(?:\s|>)/g)].length,1,path);
    return html;
  };
  const home=await page('/');
  assert.match(home,/href="\/plataformas\/"/);
  assert.doesNotMatch(home,/Explore por console/);
  const first=await page('/plataformas/');
  assert.match(first,/7 consoles encontrados/);
  assert.match(first,/\/plataformas\/\?pagina=2/);
  const index=first+await page('/plataformas/?pagina=2');
  const filtered=await page('/plataformas/?fabricante=sega&geracao=5&periodo=1990&tipo=home');
  assert.match(filtered,/1 console encontrado/);
  assert.match(filtered,/href="\/plataformas\/sega-saturn\//);
  assert.doesNotMatch(filtered,/href="\/plataformas\/nintendo-64\//);
  assert.match(await page('/plataformas/?q=nintendo+64'),/1 console encontrado/);
  assert.match(await page('/plataformas/?fabricante=atari&tipo=handheld'),/Nenhum console encontrado/);
  assert.equal((await fetch(root+'/plataformas/?fabricante=unknown')).status,400);
  assert.equal((await fetch(root+'/plataformas/?pagina=2&pagina=3')).status,400);
  const credits=await page('/plataformas/creditos/');
  for(const console of consoles){
    assert.match(index,new RegExp('href="/plataformas/'+console.id+'/ficha/"'));
    assert.ok(credits.includes(console.source));
    const hub=await page('/plataformas/'+console.id+'/');
    const image=await fetch(root+'/assets/next-level/media/'+console.image);
    assert.equal(image.status,200);
    assert.equal(image.headers.get('content-type'),'image/webp');
    if (console.profile) assert.match(hub,/Ficha técnica e história/);
    if (!['sega-saturn','nintendo-64'].includes(console.id)) assert.match(hub,/Ainda não há matérias/);
  }
  const saturn=await page('/plataformas/sega-saturn/');
  assert.match(saturn,/saturn-dois-processadores/);
  assert.doesNotMatch(saturn,/nintendo-64-vendas/);
  const n64=await page('/plataformas/nintendo-64/ficha/');
  assert.match(n64,/32,93 milhões/);
  assert.match(n64,/93,75 MHz/);
  assert.match(n64,/nintendo\.co\.jp\/ir/);
  assert.match(await page('/plataformas/sega-saturn/ficha/'),/JIPDEC/);
  assert.match(await page('/materias/saturn-dois-processadores/'),/Dois Hitachi SH-2/);
  assert.match(await page('/materias/nintendo-64-vendas/'),/6,83 unidades/);
  assert.equal((await fetch(root+'/plataformas/nao-existe/')).status,404);
  for(const [slug,proof] of [
    ['nes',/61,91 milhões/], ['super-nintendo',/49,10 milhões/],['playstation',/102,4 milhões/],
    ['mega-drive',/3 milhões/],['dreamcast',/8,20 milhões/],
  ]) assert.match(await page('/plataformas/'+slug+'/ficha/'),proof);
});
