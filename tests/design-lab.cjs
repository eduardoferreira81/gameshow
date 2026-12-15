const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { mkdir, readFile, writeFile } = require('node:fs/promises');
const { createServer } = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright-core');
const axeSource = require.resolve('axe-core/axe.min.js');

const ROOT = path.resolve(__dirname, '..');
const capture = process.env.GAMESHOW_CAPTURE_DIR;
const lab = '/tools/design-lab/';
const canonical = '/wp-content/themes/gameshow/design-system/';
const served = new Set([lab + 'index.html', lab + 'lab.js', ...['tokens.css','themes.css','components.css','layouts.css','theme.js','fonts/inter-400-800.woff2','fonts/barlow-condensed-700.woff2','fonts/barlow-condensed-800.woff2'].map(n => canonical+n)]);
const allowedTypes = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.woff2':'font/woff2' };
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const requestPath = url.pathname === lab ? lab+'index.html' : url.pathname;
  if (!served.has(requestPath)) { res.writeHead(404).end(); return; }
  try {
    const content = await readFile(path.join(ROOT, requestPath));
    res.writeHead(200, { 'Content-Type': allowedTypes[path.extname(requestPath)], 'X-Robots-Tag':'noindex, nofollow' });
    res.end(content);
  } catch { res.writeHead(500).end(); }
});
async function run() {
  if (capture) await mkdir(capture,{recursive:true});
  await new Promise((resolve,reject) => server.listen(0,'127.0.0.1', resolve).once('error',reject));
  const base = `http://127.0.0.1:${server.address().port}${lab}`;
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_EXECUTABLE, args:['--disable-gpu'],
    chromiumSandbox: process.env.GAMESHOW_SANDBOX_BROWSER === 'yes',
  });
  const log = [];
  const designs = new Set();
  const axes = [
    ['desktop',1440,1000], ['tablet',768,1000], ['mobile',390,844],
  ];
  try {
    for (const [device,width,height] of axes) {
      const tab = await browser.newPage({viewport:{width,height}, reducedMotion:'reduce'});
      const errors = [];
      tab.on('pageerror', e => errors.push(e.message));
      for (const direction of ['press','grid','archive','montage']) {
        for (const theme of ['light','dark']) {
          await tab.emulateMedia({colorScheme:theme, reducedMotion:'reduce'});
          for (const surface of ['home','article']) {
            const response = await tab.goto(base+`?direcao=${direction}&pagina=${surface}`);
            assert.equal(response.status(),200);
            assert.match(response.headers()['x-robots-tag'],/noindex/);
            await tab.getByRole('heading',{name:'O que um patch muda?',level:1}).waitFor();
            assert.equal(await tab.locator('html').getAttribute('data-direction'),direction);
            assert.equal(await tab.locator('html').evaluate(e => getComputedStyle(e).colorScheme),'light dark');
            assert(await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `overflow ${direction}/${theme}/${device}/${surface}`);
            const background = await tab.locator('body').evaluate(e => getComputedStyle(e).backgroundColor);
            assert.notEqual(background,'rgba(0, 0, 0, 0)');
            if (device === 'desktop' && theme === 'light' && surface === 'home') {
              const geometry = await tab.locator('.ds-cover').evaluate(e => [getComputedStyle(e).gridTemplateColumns, getComputedStyle(e.querySelector('h1')).fontFamily, getComputedStyle(e.querySelector('.ds-cover-art')).clipPath]);
              designs.add(JSON.stringify(geometry));
            }
            await tab.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
            const violations = await tab.evaluate(async () => (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(({id,nodes})=>[id,nodes.map(n=>[n.target,n.failureSummary])]));
            assert.deepEqual(violations,[],`${direction} ${theme} ${device} ${surface}: ${JSON.stringify(violations)}`);
            const name = `${direction}-${theme}-${device}-${surface}.png`;
            const shots = capture && device !== 'tablet' ? await tab.screenshot({path:path.join(capture,name),fullPage:true,animations:'disabled'}) : null;
            log.push({direction,theme,device,surface,width,height,axeViolations:0,sha256:shots ? createHash('sha256').update(shots).digest('hex') : null});
          }
        }
      }
      assert.deepEqual(errors,[]);
      await tab.close();
    }
    assert.equal(designs.size,4,'Directions must differ in desktop layout/typography/geometry');
    for(const theme of ['light','dark']) {
      const tab = await browser.newPage({viewport:{width:390,height:844},colorScheme:theme,reducedMotion:'reduce'});
      await tab.goto(base+'?direcao=press&pagina=catalog');
      await tab.getByRole('heading',{name:'Catálogo do Design System'}).waitFor();
      await tab.keyboard.press('Tab');
      assert.match(await tab.evaluate(()=>document.activeElement.textContent),/Pular/);
      await tab.keyboard.press('Enter');
      assert.equal(new URL(tab.url()).hash,'#ds-content');
      const other = theme === 'light' ? 'dark' : 'light';
      await tab.getByLabel('Tema',{exact:true}).selectOption(other);
      await tab.reload();
      assert.equal(await tab.locator('html').getAttribute('data-theme'),other);
      await tab.getByLabel('Tema',{exact:true}).selectOption(theme);
      await tab.locator('#ds-open').click();
      assert.equal(await tab.getByRole('dialog').count(),1);
      await tab.keyboard.press('Escape');
      assert.equal(await tab.getByRole('dialog').count(),0);
      await tab.waitForFunction(()=>document.activeElement.id === 'ds-open');
      await tab.getByRole('tab',{name:'Notícias'}).focus();
      await tab.keyboard.press('ArrowRight');
      assert.equal(await tab.evaluate(()=>document.activeElement.id),'ds-tab-lab');
      assert.equal(await tab.getByRole('tab',{name:'Retro Lab'}).getAttribute('aria-selected'),'true');
      await tab.getByRole('button',{name:'Próxima'}).click();
      await tab.getByText('2 de 2',{exact:true}).waitFor();
      assert.equal(await tab.getByText('01 · Estudo geométrico original').isVisible(),false);
      await tab.getByLabel('Mostrar reserva publicitária').uncheck();
      assert.equal(await tab.locator('#ds-ad-example').isVisible(),false);
      await tab.getByLabel('Mostrar reserva publicitária').check();
      assert.equal(await tab.locator('#ds-ad-example').isVisible(),true);
      assert.equal(await tab.locator('#ds-open').evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
      await tab.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
      const violations = await tab.evaluate(async () => (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(x=>[x.id,x.nodes.map(n=>n.target)]));
      assert.deepEqual(violations,[]);
      if (capture) await tab.screenshot({path:path.join(capture,`catalog-${theme}-mobile.png`),fullPage:true,animations:'disabled'});
      await tab.close();
    }
    if (process.env.GAMESHOW_NEXT_CAPTURE_DIR) {
      const folder = process.env.GAMESHOW_NEXT_CAPTURE_DIR;
      await mkdir(folder, {recursive:true});
      for (const width of [360,390,768,1024,1440,1920]) for (const theme of ['light','dark']) {
        const tab = await browser.newPage({viewport:{width,height:width < 768 ? 844 : 1080},
          colorScheme:theme,reducedMotion:'reduce'});
        await tab.goto(base+'?direcao=next-level&pagina=catalog');
        await tab.getByRole('heading',{name:'Catálogo do Design System'}).waitFor();
        await tab.evaluate(()=>document.fonts.ready);
        assert(await tab.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
        await tab.addScriptTag({path:axeSource});
        const violations=await tab.evaluate(async()=> (await axe.run({runOnly:{type:'tag',
          values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
        assert.deepEqual(violations,[],JSON.stringify({width,theme,violations}));
        await tab.screenshot({path:path.join(folder,`catalogo-ds-${width}-${theme}.png`),fullPage:true,animations:'disabled'});
        await tab.close();
      }
      console.log('Next Level: 12 cenários de catálogo (6 larguras × 2 temas).');
    }
    if (process.env.GAMESHOW_GOLDEN) {
      assert(capture, 'Specify GAMESHOW_CAPTURE_DIR to compare golden pixels.');
      const golden = JSON.parse(await readFile(process.env.GAMESHOW_GOLDEN, 'utf8'));
      assert.deepEqual(log, golden, 'Changed screenshots or browser/font environment');
    }
    if (capture) await writeFile(path.join(capture,'evidence.json'),JSON.stringify(log,null,2)+'\n');
    console.log(`${log.length} cenários: 4 propostas × 2 temas × 2 páginas × 3 larguras. Catálogo interativo verificado nos dois temas.`);
  } finally { await browser.close(); }
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
