const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const axeSource = require.resolve('axe-core/axe.min.js');
const path = require('node:path');
const { mkdir } = require('node:fs/promises');

(async () => {
  const base = new URL(process.env.GAMESHOW_TEST_URL || 'http://127.0.0.1:43318');
  assert(new Set(['127.0.0.1', 'localhost']).has(base.hostname), 'Only a disposable local preview is allowed');
  const capture = process.env.GAMESHOW_CAPTURE_DIR;
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_EXECUTABLE,
    args: ['--disable-gpu'],
    chromiumSandbox: process.env.GAMESHOW_SANDBOX_BROWSER === 'yes',
  });
  try {
    const results = [];
    for (const [name, width, height] of [['desktop', 1440, 1024], ['mobile', 390, 844]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      const home = await page.goto(base.href);
      assert.equal(home.status(), 200);
      assert.equal(await page.locator('html').getAttribute('lang'), 'pt-BR');
      assert.match(await page.locator('body').evaluate(el => getComputedStyle(el).backgroundColor), /245, 246, 250/);
      await page.getByLabel('Tema', { exact:true }).selectOption('dark');
      await page.reload();
      assert.match(await page.locator('body').evaluate(el => getComputedStyle(el).backgroundColor), /16, 17, 29/);
      assert.match(home.headers()['x-robots-tag'], /noindex/);
      await page.getByRole('heading', { level: 1, name: 'O que um patch muda?' }).waitFor();
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      await page.keyboard.press('Tab');
      assert.match(await page.evaluate(() => document.activeElement.textContent), /Pular/);
      await page.keyboard.press('Enter');
      await page.waitForURL(url => url.hash === "#conteudo");
      await page.reload();
      await page.addScriptTag({ path: axeSource });
      const scan = await page.evaluate(() => axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } }));
      assert.deepEqual(scan.violations.map(x => [x.id, x.nodes.map(y => y.target)]), []);
      if (capture) {
        await mkdir(capture, { recursive: true });
        await page.screenshot({ path: path.join(capture, `gameshow-${name}.png`), fullPage: true });
      }
      await page.getByRole('link', { name: 'Ler matéria' }).click();
      await page.getByText('Demonstração editorial.', { exact: true }).waitFor();
      await page.getByRole('region', { name: 'No Retro Lab' })
        .getByRole('link', { name: 'Ficha de patch · modelo' }).click();
      await page.getByRole('region', { name: 'Matérias relacionadas' })
        .getByRole('link', { name: 'O que um patch muda?' }).waitFor();
      if (name === 'mobile') await page.locator('.nl-menu summary').click();
      await page.getByRole('navigation', { name: 'Navegação editorial', exact: true }).getByRole('link', { name: 'Retro Lab' }).click();
      await page.getByRole('heading', { name: 'Ficha de patch · modelo' }).waitFor();
      await page.getByRole('searchbox', { name: 'Buscar' }).fill('patch');
      await page.getByLabel('Plataforma', { exact: true }).selectOption('saturn');
      await page.getByLabel('Tipo de projeto', { exact: true }).selectOption('patch');
      await page.getByRole('button', { name: 'Pesquisar' }).click();
      await page.getByRole('heading', { name: 'Ficha de patch · modelo' }).waitFor();
      assert.equal(new URL(page.url()).searchParams.get('post_type'), 'gs_project');
      const filteredOut = new URL(page.url());
      filteredOut.searchParams.set('tipo_projeto', 'nao-existe');
      await page.goto(filteredOut.href);
      await page.getByText('Nenhum resultado encontrado.').waitFor();
      await page.goBack();
      await page.getByRole('heading', { name: 'Ficha de patch · modelo' }).getByRole('link').click();
      await page.getByRole('heading', { name: 'Ficha do projeto' }).waitFor();
      results.push(`${name} ${width}×${height}: teclado, largura, artigo, catálogo, busca e axe aprovados`);
      await page.close();
    }
    console.log(results.join('\n'));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
