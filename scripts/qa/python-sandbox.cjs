const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = [];
  p.on('console', m => m.type()==='error' && errs.push(m.text())); p.on('pageerror', e => errs.push(e.message));
  await p.goto(process.argv[2] + '#/python');
  const pills = p.locator('button.pill'); const n = await pills.count();
  for (let i = 0; i < n; i++) {
    const label = await pills.nth(i).innerText();
    await pills.nth(i).click();
    await p.getByRole('button', { name: /Run \(Ctrl/ }).click();
    await p.locator('.py-output').waitFor({ timeout: 120000 });
    await p.waitForFunction(() => !document.body.innerText.includes('Running…'), null, { timeout: 120000 });
    const err = await p.locator('.py-err').count();
    console.log(err ? '✗' : '✓', label, '| figs', await p.locator('.py-fig').count(), '|', (await p.locator('.py-output').innerText()).slice(0, 80).replace(/\n/g, ' / '));
  }
  // persistent variables
  await p.locator('textarea').fill('x = 41'); await p.getByRole('button', { name: /Run \(Ctrl/ }).click(); await p.waitForTimeout(800);
  await p.locator('textarea').fill('x + 1'); await p.getByRole('button', { name: /Run \(Ctrl/ }).click();
  await p.waitForFunction(() => document.querySelector('.py-output')?.textContent?.trim() === '42', null, { timeout: 20000 }).then(() => console.log('✓ variables persist')).catch(() => console.log('✗ variables do not persist'));
  await p.getByRole('button', { name: 'Clear variables' }).click(); await p.waitForTimeout(300);
  await p.locator('textarea').fill('x'); await p.getByRole('button', { name: /Run \(Ctrl/ }).click(); await p.waitForTimeout(1500);
  console.log((await p.locator('.py-err').count()) ? '✓ clear variables works' : '✗ clear variables failed');
  console.log('errors', errs); await b.close();
})();
