# Data Career Academy

A personal learning platform for going from beginner to **Data Analyst**, then **Data Scientist**.
Everything runs in the browser: SQL runs on a real SQLite database (via sql.js), Python (pandas, matplotlib, SciPy, statsmodels, scikit-learn) runs via Pyodide, and progress is saved in local storage.

## What's inside

- **Curriculum** ordered by hiring impact: Orientation, SQL, Excel, Statistics, Python, Visualization, Power BI (PL-300 prep), Business/Product analytics, Math for ML, Machine Learning, Career Launch.
- **Lesson loop:** Learn → hands-on Practice → Mastery quiz (80% to unlock the next lesson; "test out" allowed) → Wrap-up (summary, tips, explain-it-back).
- **Spaced repetition** (SM-2) with confidence ratings and interleaved reviews across tracks.
- **Mistake journal**, **calibration tracking**, **weak-spot detection**, **job-readiness scores**, weekly study-time tracking.
- **Practice data** in healthcare, finance and product domains (synthetic, generated from a fixed seed).

## Run on your own computer (Windows, free, works with a private repo)

One-time setup:
1. Install **Node.js LTS** from https://nodejs.org (accept the defaults).
2. Install **GitHub Desktop** (https://desktop.github.com), sign in, and clone `data-career-academy`.
   (Or on GitHub: Code → Download ZIP, then unzip.)
3. Open the project folder in File Explorer, click the address bar, type `cmd`, press Enter, and run:
   `npm install`

Every time you study: open `cmd` in the folder the same way and run `npm start`.
The first run downloads Python for the browser (~340 MB download, about 56 MB kept; one time only), then the app opens at http://localhost:5173.
Keep the window open while you study; close it (or press Ctrl+C) when done.
To get new lessons: in GitHub Desktop click **Fetch/Pull origin**, then run `npm install` and `npm start` again.

Your progress is stored in the browser for that address (`localhost:5173`). Use **Settings & backup → Export** now and then.

## Project layout

- `src/content/curriculum.ts`: tracks, modules and the planned roadmap
- `src/content/tracks/*.ts`: lesson content (markdown, practice, quizzes)
- `src/data/datasets.ts`: synthetic dataset generator
- `src/lib/`: progress storage, spaced repetition, analytics, SQL engine
- `src/pages/`, `src/components/`: UI

## Deploy

Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`
(enable it once in the repo under Settings → Pages → Source: GitHub Actions).
