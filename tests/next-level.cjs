const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const {mkdir} = require('node:fs/promises');
const path = require('node:path');
const axeSource = require.resolve('axe-core/axe.min.js');
const widths = [360,390,768,1024,1440,1920];
const routes = {
  home: '/', noticia: '/materias/demo-leitura-do-retro-lab/',
  review: '/materias/demo-review-limiar/', 'retro-lab': '/retro-lab/',
  personagem: '/redacao/demo-lia-vetor/', categoria: '/category/reviews/',
  busca: '/?s=patch',
};
(async () => {
  const base = new URL(process.env.GAMESHOW_TEST_URL || 'http://127.0.0.1:43318');
  assert(['127.0.0.1', 'localhost'].includes(base.hostname));
  const capture = process.env.GAMESHOW_NEXT_CAPTURE_DIR;
  if (capture) await mkdir(capture,{recursive:true});
  const browser = await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE,args:['--disable-gpu']});
  let checked = 0;
  try {
    for (const width of widths) for (const theme of ['light','dark']) {
      const context = await browser.newContext({
        viewport:{width,height:width < 768 ? 844 : 1080}, colorScheme:theme,reducedMotion:'reduce',
      });
      const page = await context.newPage();
      const errors=[];
      page.on('pageerror', error => errors.push(String(error)));
      page.on('response', response => {
        if (['font','image','stylesheet','script'].includes(response.request().resourceType()) && !response.ok() && response.status() !== 304)
          errors.push(response.status()+': '+response.url());
      });
      for (const [name,route] of Object.entries(routes)) {
        const resolved = name === "categoria" ? await (async () => { await page.goto(base.href); return page.locator(".nl-desktop-nav").getByRole("link", {name:"Reviews",exact:true,includeHidden:true}).getAttribute("href"); })() : route;
        const response = await page.goto(new URL(resolved, base).href);
        assert.equal(response.status(),200,route);
        assert.match(response.headers()['x-robots-tag'],/noindex/);
        assert.equal(await page.locator('html').getAttribute('data-direction'),'next-level');
        assert.equal(await page.locator('main h1').count(),1);
        await page.evaluate(() => document.fonts.ready);
        const layout = await page.evaluate(() => ({
          width: document.documentElement.scrollWidth, viewport: window.innerWidth,
          scheme:getComputedStyle(document.body).backgroundColor,
          inter: [...document.fonts].some(f => f.family === 'Inter' && f.status === 'loaded'),
        }));
        assert(layout.width <= layout.viewport,JSON.stringify({name,width,theme,layout}));
        assert.equal(layout.scheme,theme === 'light' ? 'rgb(245, 246, 250)' : 'rgb(16, 17, 29)');
        assert(layout.inter);
        await page.addScriptTag({path:axeSource});
        const violations = await page.evaluate(async () => (await axe.run({
          runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},
        })).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
        assert.deepEqual(violations,[],JSON.stringify({name,width,theme,violations}));
        if (capture) await page.screenshot({path:path.join(capture,`${name}-${width}-${theme}.png`),fullPage:true,animations:'disabled'});
        checked++;
      }
      await page.goto(base.href);
      for (const control of ['.nl-search-link','.nl-mode select']) {
        const size = await page.locator(control).boundingBox();
        assert(size.width >= 44 && size.height >= 44,control);
      }
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(()=>document.activeElement.className),'skip');
      if (width < 1024) {
        await page.locator('.nl-menu summary').focus();
        await page.keyboard.press('Enter');
        assert(await page.locator('.nl-menu').evaluate(el=>el.open));
        await page.getByRole('navigation',{name:'Navegação editorial'}).getByRole('link',{name:'Retro Lab'}).click();
        assert.match(page.url(),/retro-lab/);
      }
      const selector=page.getByLabel('Tema',{exact:true});
      const opposite=theme === 'dark' ? 'light' : 'dark';
      await selector.selectOption(opposite);
      await page.reload();
      assert.equal(await page.locator('html').getAttribute('data-theme'),opposite);
      await selector.selectOption('auto');
      assert.equal(await page.locator('html').getAttribute('data-theme'),null);
      assert.deepEqual(errors,[]);
      await context.close();
      console.log(width,theme,'7 rotas, links/foco, tema e axe');
    }
    assert.equal(checked,84);
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
