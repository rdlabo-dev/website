import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join, extname, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve('dist/docs/browser');
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
  '.json': 'application/json',
};
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = join(root, path);
    const target = (await stat(file)).isDirectory() ? join(file, 'index.html') : file;
    const content = await readFile(target);
    res.writeHead(200, { 'Content-Type': types[extname(target)] ?? 'application/octet-stream' });
    res.end(content);
  } catch {
    res.writeHead(404).end();
  }
});
const executablePath = process.env.PLAYGROUND_CHROME;
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
try {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const base = origin + '/projects/agent-inside';
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  const errors = [],
    assets = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin) {
      assets.push(url.pathname);
      return route.continue();
    }
    if (route.request().frame()?.parentFrame() || page.url().startsWith(base + '/playground'))
      errors.push(url.origin);
    return route.abort();
  });
  for (const lang of ['en', 'ja', 'fr', 'de', 'es', 'zh']) {
    const guide = base.replace(
      '/projects/',
      lang === 'en' ? '/projects/' : '/' + lang + '/projects/',
    );
    await page.goto(guide + '/docs/getting-started');
    await page
      .locator('article img[src="/agent-inside/getting-started.svg"]')
      .evaluate((image) => image.decode());
    await page.locator('article a[href*="scenario=reapproval"]').first().click();
    await page.getByRole('combobox', { name: 'Model', exact: true }).waitFor();
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert.equal(await page.locator('.ui-language').count(), 0);
    const tabs = page.locator('.inspect mat-button-toggle');
    assert.deepEqual(
      (await tabs.allTextContents()).map((label) => label.trim()),
      ['Tools', 'Reviewer', 'Events'],
    );
    const approve = page.getByRole('button', { name: 'Approve', exact: true });
    await approve.click();
    await page.getByText('Simulated price change', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Approve $220', exact: true }).click();
    await page
      .getByText('Your booking has been updated to 4 guests. The total is $220.', {
        exact: true,
      })
      .waitFor();
    for (const sdk of ['typescript', 'python']) {
      const from = guide + '/docs/' + sdk + '-mcp';
      await page.goto(from);
      await page.locator('article a[href*="view=mcp"]').first().click();
      await page.getByRole('article').first().waitFor();
      assert.equal(await page.locator('html').getAttribute('lang'), 'en');
      assert.equal(
        await page
          .locator('.language')
          .innerText()
          .then((s) => s.trim()),
        sdk === 'python' ? 'Python' : 'TypeScript',
      );
      assert.equal(await page.locator('.user').count(), 0);
      await page.getByText('Server setup', { exact: true }).click();
      await page.getByText('Tool source', { exact: true }).click();
      await page.getByText('Chat', { exact: true }).click();
      await page.locator('.reply p').first().waitFor();
      assert.match(await page.locator('.reply p').first().innerText(), /12/);
      await page.getByLabel('Message', { exact: true }).fill('draft');
      for (const [label, key] of [
        ['Resize code', 'ArrowRight'],
        ['Resize chat and Inspector', 'ArrowDown'],
      ]) {
        const divider = page.getByRole('separator', { name: label, exact: true });
        await divider.waitFor();
        const initial = await divider.getAttribute('aria-valuenow');
        assert(initial);
        await divider.press(key);
        await page.waitForFunction(
          ([el, value]) => el.getAttribute('aria-valuenow') !== value,
          [await divider.elementHandle(), initial],
        );
        await divider.press('Enter');
        await page.waitForFunction(
          ([el, value]) => el.getAttribute('aria-valuenow') === value,
          [await divider.elementHandle(), initial],
        );
      }
      await page.getByText('MCP', { exact: true }).click();
      await page.getByText('Chat', { exact: true }).click();
      assert.equal(await page.locator('input[aria-label]').first().inputValue(), 'draft');
      await page.locator('header a').first().click();
      await page.waitForURL(from);
      await page.goto(guide + '/docs/' + sdk + '-drafts');
      await page.locator('article a[href*="demo=walkthrough"]').first().click();
      const log = page.getByRole('log');
      await log.getByText(/12 red bottles/).waitFor();
      const inspector = page.getByRole('region', { name: 'Inspector' });
      await inspector
        .getByRole('group', { name: 'stock', exact: true })
        .getByText('count · integer')
        .waitFor();
      await inspector.getByRole('group', { name: 'estimate', exact: true }).waitFor();
      await inspector.getByText('Events', { exact: true }).click();
      const events = inspector.getByRole('listitem');
      await events.last().getByText('run.completed').waitFor();
      const sequence = await events.allTextContents();
      const read = sequence.findIndex((text) => text.includes('read.started'));
      assert.ok(read >= 0 && read < sequence.findIndex((text) => text.includes('tool.completed')));
      const choices = page.locator('.suggestions');
      await choices.getByRole('button', { name: 'Preview', exact: true }).click();
      await log.getByText(/11 bottles/).waitFor();
      await choices.getByRole('button', { name: 'Reserve', exact: true }).click();
      await log.getByText(/from 12 to 11 bottles.*Reserve one red bottle/).waitFor();
      console.log(lang, sdk, 'OK');
    }
  }
  await page.goto(base + '/playground?lang=unknown&from=bogus&demo=__proto__&sdk=bad&view=other');
  await page
    .getByText(/7 pm or 8 pm/)
    .first()
    .waitFor();
  assert.equal(
    await page.locator('header a').first().getAttribute('href'),
    '/projects/agent-inside/docs/getting-started',
  );
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  await page.locator('.suggestions button').nth(1).click();
  assert.match(await page.locator('.reply p').nth(1).innerText(), /5.*8 pm/);
  await page.setViewportSize({ width: 390, height: 844 });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assets.length = 0;
  await page.goto(base);
  const toggle = page.locator('button[aria-controls="lookup-panel"]');
  assert.equal(await toggle.isVisible(), false);
  assert(await page.locator('.project-actions a[href*="playground"]').isVisible());
  await page.setViewportSize({ width: 1280, height: 850 });
  await toggle.waitFor();
  assert(!assets.some((p) => p.includes('/playground/')));
  await toggle.focus();
  await page.keyboard.press('Enter');
  const frame = page.frameLocator('#lookup-panel iframe');
  await frame.getByRole('button').nth(1).click();
  assert.match(await frame.locator('output').innerText(), /5.*8 pm/);
  assert.equal(await frame.locator('input,form').count(), 0);
  assert.deepEqual(
    assets.filter((p) => p.includes('/playground/')).map((p) => p.split('/').pop()),
    ['lookup.html', 'lookup.js'],
  );
  assert.equal(
    assets.some((p) => p.includes('pyodide')),
    false,
  );
  await toggle.click();
  await page.locator('#lookup-panel iframe').waitFor({ state: 'detached' });
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  assert.deepEqual(errors, []);
} finally {
  server.close();
  await browser.close();
}
