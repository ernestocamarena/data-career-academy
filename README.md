# Data Career Academy

A personal learning platform for going from beginner to **Data Analyst**, then **Data Scientist**.
Everything runs in the browser: SQL runs on a real SQLite database (via sql.js), and progress is saved in local storage.

## What's inside

- **Curriculum** ordered by hiring impact: Orientation, SQL, Excel, Statistics, Python, Visualization, Power BI (PL-300 prep), Business/Product analytics, Math for ML, Machine Learning, Career Launch.
- **Lesson loop:** Learn → hands-on Practice → Mastery quiz (80% to unlock the next lesson; "test out" allowed) → Wrap-up (summary, tips, explain-it-back).
- **Spaced repetition** (SM-2) with confidence ratings and interleaved reviews across tracks.
- **Mistake journal**, **calibration tracking**, **weak-spot detection**, **job-readiness scores**, weekly study-time tracking.
- **Practice data** in healthcare, finance and product domains (synthetic, generated from a fixed seed).

## Run locally

```bash
npm install
npm run dev
```

## Project layout

- `src/content/curriculum.ts`: tracks, modules and the planned roadmap
- `src/content/tracks/*.ts`: lesson content (markdown, practice, quizzes)
- `src/data/datasets.ts`: synthetic dataset generator
- `src/lib/`: progress storage, spaced repetition, analytics, SQL engine
- `src/pages/`, `src/components/`: UI

## Deploy

Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`
(enable it once in the repo under Settings → Pages → Source: GitHub Actions).
