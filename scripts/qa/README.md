# End-to-end QA (Playwright)

Drives the built app in Chromium. Requires Playwright (`npm i -D playwright` if it isn't installed globally) and `node scripts/fetch-pyodide.mjs`.

```bash
npx tsx scripts/qa/export-answers.mts "$PWD" /tmp/answers.json   # every question with its correct answer
npm run build && npx vite preview --port 4190 &
node scripts/qa/lessons.cjs /tmp/answers.json http://localhost:4190/ 4            # all lessons (optional 4th arg: lesson-id regex)
node scripts/qa/pages.cjs http://localhost:4190/ /tmp/answers.json                # gating, mistakes, review, sandbox, widgets, backup, mobile
node scripts/qa/python-sandbox.cjs http://localhost:4190/
```

`lessons.cjs` opens every lesson, renders widgets, runs every Python cell, answers one practice question wrong (must be marked wrong), answers every practice and quiz question correctly through the UI (must be marked correct, quiz must score 100%), saves a wrap-up explanation, and reports any console errors.
