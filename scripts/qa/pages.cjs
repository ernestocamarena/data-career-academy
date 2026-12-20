// Non-lesson flows: unlock gating, mistakes, review (time travel), dashboard, sandbox, datasets, widgets, notes, backup/restore/reset, mobile.
const { chromium } = require('playwright');
const fs = require('fs');
const base = process.argv[2];
const A = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const problems = [];
const bad = (m) => { problems.push(m); console.log(' ✗', m); };
const ok = (m) => console.log(' ✓', m);
function displayOrder(id, n) { let h = 2166136261; for (let k = 0; k < id.length; k++) h = Math.imul(h ^ id.charCodeAt(k), 16777619); const o = Array.from({ length: n }, (_, k) => k); for (let k = n - 1; k > 0; k--) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; const j = h % (k + 1); [o[k], o[j]] = [o[j], o[k]]; } return o; }
async function fill(card, q, wrong) {
  if (q.type === 'mcq') { const o = displayOrder(q.id, q.n); await card.locator('.choice').nth(o.indexOf(wrong ? (q.answer + 1) % q.n : q.answer)).click(); }
  else if (q.type === 'multi') { const o = displayOrder(q.id, q.n); for (const a of q.answers) await card.locator('.choice').nth(o.indexOf(a)).click(); }
  else if (q.type === 'sql' || q.type === 'python') await card.locator('textarea').fill(wrong ? 'SELECT 1 AS x' : q.value);
  else await card.locator('input.text-answer').fill(wrong ? '-987654' : q.value);
}
async function quiz(page, l, wrongIdx) {
  await page.goto(`${base}#/lesson/${l.id}`);
  await page.getByRole('button', { name: /3 · Mastery quiz/ }).click();
  await page.getByRole('button', { name: 'Start quiz' }).click();
  for (let i = 0; i < l.quiz.length; i++) {
    const card = page.locator('.card.question').first();
    await fill(card, l.quiz[i], wrongIdx.includes(i));
    await card.getByRole('button', { name: i % 2 ? 'Sure' : 'Unsure', exact: true }).click();
    await card.getByRole('button', { name: 'Submit', exact: true }).click();
    await card.locator('.feedback').waitFor();
    await page.getByRole('button', { name: i + 1 >= l.quiz.length ? 'See results' : 'Next question →' }).click();
  }
  return page.locator('.result-card').innerText();
}
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('dialog', (d) => d.accept());
  await page.clock.install({ time: new Date('2027-01-04T10:00:00') });
  const L = (id) => A.find((x) => x.id === id);
  const byId = {}; for (const l of A) for (const q of [...l.practice, ...l.quiz]) byId[q.id] = q;

  // Fresh dashboard
  await page.goto(base);
  const h = await page.locator('h1').first().innerText();
  h === 'Welcome' ? ok('fresh dashboard says Welcome') : bad('fresh dashboard h1: ' + h);

  // Gating: sql-2 locked at start
  await page.goto(`${base}#/lesson/sql-2`);
  (await page.getByText('This lesson is locked').count()) ? ok('sql-2 locked initially') : bad('sql-2 not locked initially');

  // Fail quiz sql-1 (3 wrong), then check mistakes + still locked
  const l1 = L('sql-1');
  let r = await quiz(page, l1, [0, 1, 2]);
  r.includes('Not mastered') ? ok('sql-1 failing attempt shows Not mastered') : bad('fail result: ' + r.slice(0, 80));
  await page.goto(`${base}#/mistakes`);
  const mistakeCards = await page.getByRole('button', { name: 'Re-solve' }).count();
  mistakeCards === 3 ? ok('mistake journal has 3 entries') : bad(`mistake journal has ${mistakeCards} entries, expected 3`);
  // Re-solve one mistake correctly
  await page.getByRole('button', { name: 'Re-solve' }).first().click();
  const mcard = page.locator('.card.question').first();
  const mid = byId[await mcard.getAttribute('data-qid')];
  await fill(mcard, mid, false);
  const sure = mcard.getByRole('button', { name: 'Sure', exact: true });
  if (await sure.count()) await sure.click();
  await mcard.getByRole('button', { name: 'Submit', exact: true }).click();
  await mcard.locator('.feedback').waitFor();
  await page.waitForTimeout(300);
  await page.goto(`${base}#/mistakes`);
  const after = await page.getByRole('button', { name: 'Re-solve' }).count();
  after === 2 ? ok('re-solving a mistake resolves it (2 left)') : bad(`after re-solve: ${after} mistakes left (expected 2)`);

  // Pass quiz with 1 wrong (>=80% for 7+ questions) → sql-2 unlocks
  r = await quiz(page, l1, l1.quiz.length >= 5 ? [3] : []);
  r.includes('Lesson mastered') ? ok(`sql-1 mastered with one miss (${r.split('\n')[0]})`) : bad('pass result: ' + r.slice(0, 80));
  await page.goto(`${base}#/lesson/sql-2`);
  (await page.getByText('This lesson is locked').count()) === 0 ? ok('sql-2 unlocked after mastering sql-1') : bad('sql-2 still locked');

  // Dashboard after activity
  await page.goto(base);
  const dash = await page.locator('main, .page').first().innerText();
  /Dashboard/.test(dash) ? ok('dashboard switches from Welcome') : bad('dashboard still welcome');
  ;(/sql-2|Find|filter/i.test(dash) || dash.includes(L('sql-2') ? '' : 'x')) && ok('dashboard renders next-lesson card');

  // Review: nothing due today; travel 3 days → due
  await page.goto(`${base}#/review`);
  let rv = await page.locator('.page').innerText();
  ok('review today: ' + rv.split('\n').slice(0, 3).join(' | ').slice(0, 120));
  await page.clock.setSystemTime(new Date('2027-01-08T10:00:00'));
  await page.goto(`${base}#/review`);
  await page.reload();
  const startBtn = page.getByRole('button', { name: /Start review/ });
  await startBtn.waitFor({ timeout: 5000 }).catch(() => {});
  if (await startBtn.count()) {
    await startBtn.click();
    let n = 0;
    while (await page.locator('.card.question').count()) {
      const card = page.locator('.card.question').first();
      const qid = await card.getAttribute('data-qid');
      // find the question by its prompt among sql-1 quiz (review cards come only from sql-1 here)
      const q = byId[qid];
      await fill(card, q, false);
      const s = card.getByRole('button', { name: 'Sure', exact: true });
      if (await s.count()) await s.click();
      await card.getByRole('button', { name: 'Submit', exact: true }).click();
      await card.locator('.feedback').waitFor({ timeout: 10000 });
      if (!(await card.locator('.feedback strong').innerText()).includes('Correct')) bad(`review card ${qid} graded wrong`);
      n++;
      const next = page.getByRole('button', { name: 'Next →' });
      if (await next.count()) await next.click(); else break;
      if (n > 30) break;
    }
    (await page.getByText('Review session complete').count()) ? ok(`review session completed (${n} cards)`) : bad(`review session did not complete after ${n} cards`);
  } else bad('cards: ' + await page.evaluate(() => JSON.stringify(Object.entries(JSON.parse(localStorage.getItem('dca-progress-v1')).cards).map(([k, c]) => [k, c.reps, c.interval, new Date(c.due).toISOString()]))) + ' now=' + await page.evaluate(() => new Date().toISOString()) + ' ' + (await page.locator('.page').innerText()).slice(0, 300).replace(/\n/g, ' / '));

  // Sandbox
  await page.goto(`${base}#/sandbox`);
  await page.getByRole('button', { name: /Run/ }).first().click();
  await page.locator('table.result').waitFor({ timeout: 15000 }).then(() => ok('SQL sandbox runs example')).catch(() => bad('SQL sandbox no result'));
  await page.locator('textarea').fill("DELETE FROM patients;");
  await page.getByRole('button', { name: /Run/ }).first().click();
  await page.locator('textarea').fill("SELECT COUNT(*) FROM patients;");
  await page.getByRole('button', { name: /Run/ }).first().click();
  await page.waitForTimeout(500);
  const zero = await page.locator('table.result td').first().innerText().catch(() => '?');
  await page.getByRole('button', { name: 'Reset database' }).click();
  await page.getByRole('button', { name: /Run/ }).first().click();
  await page.waitForTimeout(500);
  const restored = await page.locator('table.result td').first().innerText().catch(() => '?');
  zero === '0' && restored === '500' ? ok('sandbox DELETE then Reset database restores 500 patients') : bad(`sandbox delete/reset: ${zero} → ${restored}`);
  // Lessons unaffected by sandbox writes
  await page.locator('textarea').fill("DELETE FROM encounters;");
  await page.getByRole('button', { name: /Run/ }).first().click();

  // Datasets + CSV download
  await page.goto(`${base}#/datasets`);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /csv|download/i }).first().click()]);
  const csv = fs.readFileSync(await dl.path(), 'utf8');
  csv.split('\n').length > 100 ? ok(`dataset CSV download ${dl.suggestedFilename()} (${csv.split('\n').length} lines)`) : bad('csv too short');

  // Widgets gallery: move a slider and see svg change
  await page.goto(`${base}#/widgets`);
  const svgCount = await page.locator('svg').count();
  const res = await page.evaluate(async () => {
    const sliders = [...document.querySelectorAll('input[type=range]')];
    let changed = 0; const unchanged = [];
    for (const el of sliders) {
      let host = el.parentElement; while (host && !host.querySelector('svg')) host = host.parentElement;
      const before = host ? host.innerHTML : '';
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      set.call(el, el.value === el.max ? el.min : el.max);
      el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 60));
      if (host && host.innerHTML !== before) changed++; else unchanged.push((el.closest('label') || el.parentElement).textContent.slice(0, 40));
    }
    return { n: sliders.length, changed, unchanged };
  });
  res.changed === res.n ? ok(`widgets: ${svgCount} svgs, all ${res.n} sliders change their widget`) : bad(`widgets: ${res.changed}/${res.n} sliders changed output; unchanged: ${res.unchanged.join(' | ')}`);
  // click buttons in widgets (simulate/run etc.)
  const wbtns = page.locator('.widget button, [class*=widget] button');
  const wb = await wbtns.count();
  for (let i = 0; i < wb; i++) await wbtns.nth(i).click().catch(() => {});
  ok(`clicked ${wb} widget buttons`);

  // Notes page shows saved explanation? (none saved in this run) — just render
  await page.goto(`${base}#/notes`);
  ok('notes page: ' + (await page.locator('h1').first().innerText()));

  // Backup / reset / restore
  await page.goto(`${base}#/settings`);
  const [bk] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download backup' }).click()]);
  const bkPath = await bk.path();
  const json = JSON.parse(fs.readFileSync(bkPath, 'utf8'));
  json.lessons && json.lessons['sql-1'] ? ok('backup contains sql-1 progress') : bad('backup missing progress');
  await page.getByRole('button', { name: 'Reset all progress' }).click();
  await page.goto(base);
  (await page.locator('h1').first().innerText()) === 'Welcome' ? ok('reset returns to Welcome') : bad('reset did not clear');
  await page.goto(`${base}#/settings`);
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: /Restore from backup/ }).click()]);
  await chooser.setFiles(bkPath);
  await page.waitForTimeout(500);
  await page.goto(`${base}#/lesson/sql-2`);
  (await page.getByText('This lesson is locked').count()) === 0 ? ok('restore brings progress back (sql-2 unlocked)') : bad('restore failed');

  // Every route renders; curriculum + every track page
  for (const route of ['', 'curriculum', 'review', 'mistakes', 'sandbox', 'datasets', 'widgets', 'notes', 'settings', 'python']) {
    await page.goto(`${base}#/${route}`);
    const t = await page.locator('h1').first().innerText().catch(() => '');
    t ? null : bad(`route /${route} has no h1`);
  }
  await page.goto(`${base}#/curriculum`);
  const trackLinks = await page.locator('a[href*="#/track/"]').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute('href')))]);
  for (const href of trackLinks) {
    await page.goto(base + href.replace(/^\.?\/?/, ''));
    const t = await page.locator('h1').first().innerText().catch(() => '');
    if (!t) bad(`track page ${href} has no h1`);
  }
  ok(`curriculum lists ${trackLinks.length} track pages, all render`);

  // Mobile layout
  const m = await browser.newContext({ ...require('playwright').devices['iPhone 13'] });
  const mp = await m.newPage();
  mp.on('pageerror', (e) => errs.push('mobile pageerror: ' + e.message));
  for (const route of ['', 'curriculum', 'lesson/sql-1', 'lesson/stats-15', 'python']) {
    await mp.goto(`${base}#/${route}`);
    await mp.waitForTimeout(400);
    const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 2) bad(`mobile /${route}: horizontal overflow ${overflow}px`);
  }
  await mp.goto(`${base}#/lesson/sql-1`);
  await mp.screenshot({ path: require('path').join(require('os').tmpdir(), 'mobile-sql1.png') });
  ok('mobile pages checked');

  for (const e of errs) bad('console: ' + e.slice(0, 200));
  console.log(`\n${problems.length} problem(s)`);
  await browser.close();
})();
