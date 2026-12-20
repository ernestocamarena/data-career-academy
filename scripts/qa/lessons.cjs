// Full UI walkthrough: every lesson's tabs, every practice + quiz question answered through the UI.
// usage: node qa-e2e.cjs <answers.json> <baseUrl> <workers> [lessonFilterRegex]
const { chromium } = require('playwright');
const fs = require('fs');
const [answersPath, base, workersArg, filter] = process.argv.slice(2);
let lessons = JSON.parse(fs.readFileSync(answersPath, 'utf8'));
if (filter) lessons = lessons.filter((l) => new RegExp(filter).test(l.id));
const WORKERS = Number(workersArg || 4);

function displayOrder(id, n) {
  let h = 2166136261;
  for (let k = 0; k < id.length; k++) h = Math.imul(h ^ id.charCodeAt(k), 16777619);
  const order = Array.from({ length: n }, (_, k) => k);
  for (let k = n - 1; k > 0; k--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (k + 1);
    [order[k], order[j]] = [order[j], order[k]];
  }
  return order;
}

async function answer(card, q, wrong) {
  if (q.type === 'mcq') {
    const ord = displayOrder(q.id, q.n);
    const target = wrong ? (q.answer + 1) % q.n : q.answer;
    await card.locator('.choice').nth(ord.indexOf(target)).click();
  } else if (q.type === 'multi') {
    const ord = displayOrder(q.id, q.n);
    const set = wrong ? [...Array(q.n).keys()].filter((i) => !q.answers.includes(i)).slice(0, 1) : q.answers;
    if (wrong && set.length === 0) set.push(q.answers[0]); // all correct: pick subset below
    const pick = wrong && q.answers.length === q.n ? q.answers.slice(1) : set;
    for (const a of pick) await card.locator('.choice').nth(ord.indexOf(a)).click();
  } else if (q.type === 'numeric' || q.type === 'computed') {
    await card.locator('input.text-answer').fill(wrong ? String(Number(q.value) + 12345) : q.value);
  } else if (q.type === 'text') {
    await card.locator('input.text-answer').fill(wrong ? 'zzzz wrong' : q.value);
  } else if (q.type === 'sql') {
    await card.locator('textarea').fill(wrong ? 'SELECT 1 AS x' : q.value);
  } else if (q.type === 'python') {
    await card.locator('textarea').fill(wrong ? 'result = None' : q.value);
  }
}

async function submitAndRead(card, timeout) {
  await card.getByRole('button', { name: 'Submit', exact: true }).click();
  await card.locator('.feedback').waitFor({ timeout });
  return (await card.locator('.feedback strong').first().innerText()).trim();
}

async function runLesson(page, l, problems) {
  const errs = [];
  const onConsole = (m) => { if (m.type() === 'error') errs.push(m.text()); };
  const onPageErr = (e) => errs.push('pageerror: ' + e.message);
  page.on('console', onConsole); page.on('pageerror', onPageErr);
  const bad = (msg) => problems.push(`${l.id}: ${msg}`);
  const T = [...l.practice, ...l.quiz].some((q) => q.type === 'python') ? 120000 : 30000;
  try {
    await page.goto(`${base}#/lesson/${l.id}`);
    await page.locator('h1').first().waitFor();
    if (/not found/i.test(await page.locator('h1').first().innerText())) return bad('lesson not found');
    // Learn tab: widgets render
    if (l.widgets.length) {
      await page.waitForTimeout(300);
      const svgs = await page.locator('article ~ * svg, .widget svg, .widget canvas').count();
      if (svgs === 0) bad(`widgets ${l.widgets.join(',')} rendered no svg/canvas`);
    }
    if (l.downloads.length && (await page.getByRole('button', { name: /⬇/ }).count()) === 0) bad('download buttons missing');
    const cells = page.locator('.py-cell');
    const nc = await cells.count();
    for (let k = 0; k < nc; k++) {
      const cell = cells.nth(k);
      await cell.getByRole('button', { name: '▶ Run' }).click();
      await cell.locator('.py-output').waitFor({ timeout: T });
      if (await cell.locator('.py-err').count()) bad(`cell ${k + 1} error: ${(await cell.locator('.py-err').innerText()).split('\n').pop().slice(0, 150)}`);
      const outText = await cell.locator('.py-output').innerText();
      const warn = outText.match(/[A-Za-z]*Warning:.*/);
      if (warn) bad(`cell ${k + 1} printed a warning: ${warn[0].slice(0, 150)}`);
    }
    // Practice
    if (l.practice.length) {
      await page.getByRole('button', { name: /2 · Practice/ }).click();
      const cards = page.locator('.card.question');
      if ((await cards.count()) !== l.practice.length) bad(`practice card count ${await cards.count()} != ${l.practice.length}`);
      for (let i = 0; i < l.practice.length; i++) {
        const q = l.practice[i];
        const card = cards.nth(i);
        if (i === 0) {
          await answer(card, q, true);
          const fb = await submitAndRead(card, T);
          if (!fb.includes('Not quite')) bad(`${q.id} wrong answer was graded "${fb}"`);
          await card.getByRole('button', { name: 'Try again' }).click();
          if (q.type === 'mcq' || q.type === 'multi') {
            // clear multi selections by re-clicking the wrong picks: simpler to reload page state
            await page.reload(); await page.getByRole('button', { name: /2 · Practice/ }).click();
          }
        }
        const c2 = page.locator('.card.question').nth(i);
        await answer(c2, q, false);
        const fb = await submitAndRead(c2, T);
        const w2 = (await c2.locator(".py-output, .feedback").allInnerTexts()).join("\n").match(/[A-Za-z]*Warning:.*/);
        if (w2) bad(`${q.id} output shows a warning: ${w2[0].slice(0, 150)}`);
        if (!fb.includes('Correct')) {
          const msg = (await c2.locator('.feedback').innerText()).slice(0, 200).replace(/\n/g, ' ');
          bad(`${q.id} (${q.type}) correct answer graded wrong: ${msg}`);
        }
      }
    }
    // Quiz
    await page.getByRole('button', { name: /3 · Mastery quiz/ }).click();
    await page.getByRole('button', { name: 'Start quiz' }).click();
    if (l.timed && (await page.getByText(/left|over/).count()) === 0) bad('timed quiz shows no countdown');
    for (let i = 0; i < l.quiz.length; i++) {
      const q = l.quiz[i];
      const card = page.locator('.card.question').first();
      await answer(card, q, false);
      await card.getByRole('button', { name: 'Sure', exact: true }).click();
      const fb = await submitAndRead(card, T);
      const wq = (await card.locator(".py-output, .feedback").allInnerTexts()).join("\n").match(/[A-Za-z]*Warning:.*/);
      if (wq) bad(`${q.id} output shows a warning: ${wq[0].slice(0, 150)}`);
      if (!fb.includes('Correct')) {
        const msg = (await card.locator('.feedback').innerText()).slice(0, 200).replace(/\n/g, ' ');
        bad(`${q.id} (${q.type}) quiz correct answer graded wrong: ${msg}`);
      }
      await page.getByRole('button', { name: i + 1 >= l.quiz.length ? 'See results' : 'Next question →' }).click();
    }
    const res = await page.locator('.result-card').innerText();
    if (!res.includes('100%')) bad(`quiz result not 100%: ${res.slice(0, 60)}`);
    // Wrap-up
    await page.getByRole('button', { name: 'Wrap-up & explain it back →' }).click();
    await page.locator('textarea.reflection').fill('Test explanation');
    await page.getByRole('button', { name: 'Save explanation' }).click();
    await page.getByText('Saved to My explanations').waitFor({ timeout: 5000 });
  } catch (e) {
    bad('EXCEPTION ' + String(e.message).split('\n')[0]);
  } finally {
    page.off('console', onConsole); page.off('pageerror', onPageErr);
    for (const e of errs) bad('console error: ' + e.slice(0, 200));
  }
}

(async () => {
  const browser = await chromium.launch();
  const problems = [];
  const queue = [...lessons];
  let done = 0;
  const t0 = Date.now();
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    while (queue.length) {
      const l = queue.shift();
      await runLesson(page, l, problems);
      done++;
      if (done % 10 === 0) console.log(`${done}/${lessons.length} lessons, ${problems.length} problems, ${Math.round((Date.now() - t0) / 1000)} s`);
    }
    await ctx.close();
  }));
  await browser.close();
  console.log(`\nDONE ${lessons.length} lessons in ${Math.round((Date.now() - t0) / 1000)} s. ${problems.length} problem(s):`);
  for (const p of problems) console.log(' ✗', p);
})();
