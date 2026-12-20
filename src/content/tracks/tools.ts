import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const proGit = { title: 'Pro Git book (free, official Git site)', url: 'https://git-scm.com/book/en/v2', kind: 'reading' as const, note: 'Chapters 1–3 cover everything in this module' };
const ghDesktopDocs = { title: 'GitHub Docs: GitHub Desktop', url: 'https://docs.github.com/en/desktop', kind: 'docs' as const };

// ======================================================================
// Module tools-m1: Git and GitHub
// ======================================================================
export const toolsGitLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'tools-1',
    title: 'Git basics: commits, branches, history',
    minutes: 60,
    objectives: [
      'Explain why analysts use version control and define repo, commit, diff, branch, merge and pull request',
      'Run the everyday workflow in GitHub Desktop and with the equivalent command-line commands',
      'Write a .gitignore that keeps data with PHI, secrets and clutter out of the repository',
      'Resolve a simple merge conflict',
    ],
    body: `
## Why version control?

You have probably seen folders like this:

\`\`\`
readmissions_FINAL.sql
readmissions_FINAL_v2.sql
readmissions_FINAL_v2_fixed_ernie.sql
\`\`\`

**Git** replaces that with a single file and a **history** of every saved version: who changed what, when and why. For analysts it means you can:

- go back to the query that produced last quarter's numbers (auditors and managers ask);
- try an idea on a **branch** without breaking the working version;
- let a teammate **review** your SQL before it feeds a dashboard;
- show employers your work on **GitHub**, which is where portfolios live.

Git is the tool (it runs on your computer). **GitHub** is a website that hosts Git repositories and adds collaboration (pull requests, issues, profiles). **GitHub Desktop** is a free app that gives Git a point-and-click interface. On Windows, the command-line Git comes from **Git for Windows** (it includes "Git Bash"); GitHub Desktop has its own Git built in.

## The core vocabulary

| Term | Meaning |
|---|---|
| **Repository (repo)** | A project folder whose history Git tracks (the history lives in a hidden \`.git\` folder) |
| **Working directory** | The files as they are on disk right now |
| **Staging area** | The changes you have selected to go into the next commit |
| **Commit** | A saved snapshot with a message, author and timestamp. The unit of history |
| **Diff** | The line-by-line difference between two versions (green = added, red = removed) |
| **Branch** | A movable line of commits. \`main\` is the default; you branch off to work on something |
| **Merge** | Combine one branch's commits into another |
| **Remote** | The copy on GitHub (usually named \`origin\`) |
| **Push / Pull / Fetch** | Upload your commits / download and merge others' commits / download without merging |
| **Pull request (PR)** | A GitHub request to merge a branch, with a diff view, comments and review |

## The everyday loop

1. Edit files.
2. Review the **diff**.
3. **Stage** the changes that belong together.
4. **Commit** with a clear message.
5. **Push** to GitHub.

### In GitHub Desktop

- **File → New repository…** (or **Clone repository…** for one on GitHub).
- The **Changes** tab lists edited files with a diff on the right. Tick the files to include (that is staging).
- Type a **Summary** (the commit message) at the bottom left, then click **Commit to main**.
- Click **Publish repository** the first time (choose private or public), then **Push origin** after each commit.
- **Fetch origin** checks GitHub for new commits; **Pull origin** brings them in.
- The **History** tab shows every commit and its diff.
- **Current branch → New branch** creates a branch; **Branch → Create pull request** opens the PR on GitHub.

(Menu labels can shift slightly between versions; the GitHub Desktop docs have current screenshots.)

### The same thing on the command line

\`\`\`bash
git init -b main                     # start tracking the current folder (or: git clone <url>)
git status                           # what changed? what is staged?
git diff                             # line-by-line changes not yet staged
git add sql/readmissions.sql         # stage a file (git add . stages everything)
git commit -m "Add 30-day readmission query by insurance type"
git log --oneline                    # history, one line per commit
git switch -c fix-denominator        # create and switch to a branch (older: git checkout -b)
git push -u origin fix-denominator   # first push of a branch; later just: git push
git switch main
git pull                             # bring main up to date
git merge fix-denominator            # merge the branch into main
\`\`\`

Learn both. GitHub Desktop is faster for daily work; interviews and job descriptions assume you know the commands, and many tools (dbt, CI pipelines, servers) only have a command line.

> **Windows note:** Git may warn "LF will be replaced by CRLF". That is about line endings (Windows and Mac/Linux end lines differently). It is harmless for analysis files; the default Git for Windows setting handles it.

## Good commits

- **Small and focused:** one logical change per commit ("Exclude pending claims from collection rate"), not "updates".
- **Message in the imperative**, saying what and why: *"Fix readmission denominator: inpatient stays only"*.
- Commit working states often. A commit is cheap; lost work is not.

## .gitignore: what must never be committed

A \`.gitignore\` file at the root lists patterns Git should not track:

\`\`\`
# data: never in the repo (PHI, PII, confidential, or just too large)
data/
*.csv
*.xlsx
*.parquet
*.pbix

# secrets
.env
*.key
credentials.json

# clutter
__pycache__/
.ipynb_checkpoints/
.venv/
.DS_Store
\`\`\`

Notes that matter on the job:

- **Data with PHI or customer information never goes into Git**, not even a private repo. Repos get cloned, forked, shared and made public.
- \`.pbix\` and Excel files usually **contain the data** (Power BI's import mode stores it in the file). Treat them as data.
- **Secrets** (passwords, API keys, database connection strings) go in environment variables or a \`.env\` file that is ignored.
- \`.gitignore\` only affects files Git doesn't track yet. If a file is already committed, stop tracking it with \`git rm --cached <file>\`.
- **Deleting a secret in a later commit does not remove it from history.** Treat it as leaked: revoke/rotate the key immediately, then clean the history (tools such as \`git filter-repo\`; GitHub's docs on removing sensitive data explain the steps) and tell your security team. GitHub also scans pushes for some known secret formats, but don't rely on it.

In GitHub Desktop you can edit ignore rules in **Repository → Repository settings → Ignored files**, or right-click a file in Changes → **Ignore file**.

## Merge conflicts

A conflict happens when two branches change **the same lines** of the same file. Git can't choose, so it marks the spot:

\`\`\`
SELECT insurance_type,
<<<<<<< HEAD
       ROUND(100.0 * SUM(readmitted_30d) / COUNT(*), 2) AS readmit_pct
=======
       ROUND(100.0 * AVG(readmitted_30d), 1) AS readmission_rate
>>>>>>> fix-rounding
FROM encounters
\`\`\`

- Between \`<<<<<<< HEAD\` and \`=======\`: the version on your current branch.
- Between \`=======\` and \`>>>>>>> fix-rounding\`: the incoming branch's version.

To resolve: edit the file to the version you want (one of them, or a combination), **delete all three marker lines**, save, stage, and commit. GitHub Desktop lists conflicted files and offers to open them in your editor (VS Code highlights the blocks with "Accept Current / Accept Incoming / Accept Both" buttons). Then click **Continue merge**.

Avoid most conflicts by pulling often, keeping branches short-lived, and not having two people edit the same query at once.

> **On the job:** Analytics teams increasingly keep SQL, dbt models, Python and even report definitions in Git, with changes going through pull requests. "Comfortable with Git/GitHub" appears in many analyst postings, and it is assumed for data scientists.

> **Interview tip:** If asked about Git, describe your workflow concretely: "I branch for each change, commit small steps with clear messages, open a PR so someone can review the SQL, and I keep data and credentials out of the repo with .gitignore."

> **AI in practice:** Assistants are good at explaining Git error messages and suggesting commands. Read a suggested command before running it: anything with \`--force\`, \`reset --hard\` or \`clean -fd\` can destroy work.

## Common mistakes

- Committing data or a \`.env\` file, then "fixing" it with another commit (the history still has it).
- One giant commit at the end of the week.
- Working on \`main\` for everything, then being unable to separate a half-finished idea from a fix.
- Never pushing: your laptop dies, your work is gone.
`,
    resources: [
      ghDesktopDocs,
      proGit,
      yt('GitHub Desktop tutorial for beginners Windows', 'GitHub Desktop for beginners'),
    ],
    practice: [
      {
        id: 'tools-1-p1', type: 'mcq', concept: 'git-staging',
        prompt: 'You edited `readmissions.sql` and `notes.txt`, but only the SQL change is ready. In GitHub Desktop you untick `notes.txt` in the Changes list and commit. On the command line, what is the equivalent?',
        choices: [
          '`git add readmissions.sql` then `git commit -m "…"`',
          '`git add .` then `git commit -m "…"`',
          '`git commit -m "…"` with no add',
          '`git push readmissions.sql`',
        ],
        answer: 0,
        explanation: 'Staging (git add) selects what goes into the commit. `git add .` would stage both files. Committing without adding commits nothing new (unless files were already staged). Push uploads commits, not individual files.',
      },
      {
        id: 'tools-1-p2', type: 'text', concept: 'git-commands',
        prompt: 'Which command shows which files are modified, staged or untracked? Type the full command.',
        accept: ['git status'],
        hint: 'You run it constantly: before adding, before committing, when confused.',
        explanation: '`git status` is the "where am I?" command. It also tells you the current branch and whether you are ahead of or behind the remote.',
      },
      {
        id: 'tools-1-p3', type: 'multi', concept: 'gitignore',
        prompt: 'You are starting a repo for a hospital readmissions analysis. Which should be listed in `.gitignore`? (Select all that apply.)',
        choices: [
          '`data/` (the extract of encounter records)',
          '`.env` (holds the database password)',
          '`readmissions_dashboard.pbix` (Power BI file in import mode)',
          '`.ipynb_checkpoints/`',
          '`README.md`',
          '`sql/readmissions.sql`',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'Data (PHI), secrets, a .pbix that embeds the data, and notebook autosave clutter stay out. The README and the SQL are exactly what the repo is for.',
      },
      {
        id: 'tools-1-p4', type: 'mcq', concept: 'merge-conflict',
        prompt: `You merge \`fix-rounding\` into \`main\` and get:

\`\`\`
<<<<<<< HEAD
       ROUND(100.0 * SUM(readmitted_30d) / COUNT(*), 2) AS readmit_pct
=======
       ROUND(100.0 * SUM(readmitted_30d) / COUNT(*), 1) AS readmit_pct
>>>>>>> fix-rounding
\`\`\`

The team agreed on 1 decimal. What should the file contain when you commit?`,
        choices: [
          'Only the line `       ROUND(100.0 * SUM(readmitted_30d) / COUNT(*), 1) AS readmit_pct`, with all three marker lines deleted',
          'Both lines, with the markers kept so reviewers can see the conflict',
          'The `fix-rounding` line plus the `>>>>>>> fix-rounding` marker',
          'Nothing: delete both lines and let Git decide',
        ],
        answer: 0,
        explanation: 'Resolving means editing the file to its final, correct content and removing every marker line. Committing markers breaks the SQL. Git never "decides" a conflict for you.',
      },
      {
        id: 'tools-1-p5', type: 'mcq', concept: 'git-remote',
        prompt: 'In GitHub Desktop, you committed three times today, but your teammate says they can\'t see your changes on GitHub. What did you forget?',
        choices: [
          'Push origin: commits are local until you push them',
          'Fetch origin',
          'Creating a new branch',
          'Nothing; commits appear on GitHub automatically',
        ],
        answer: 0,
        explanation: 'Commits are saved in your local repo. Push uploads them to the remote. Fetch goes the other direction (checks GitHub for others\' commits).',
      },
    ],
    quiz: [
      {
        id: 'tools-1-q1', type: 'mcq', concept: 'git-commits',
        prompt: 'Which commit message is best?',
        choices: [
          '"Exclude pending claims (paid_amount NULL) from collection rate"',
          '"updates"',
          '"fixed stuff in the query lol"',
          '"Friday work"',
        ],
        answer: 0,
        explanation: 'A good message says what changed and why, in a way that is useful when scanning history months later. The others tell you nothing.',
      },
      {
        id: 'tools-1-q2', type: 'text', concept: 'git-commands',
        prompt: 'Type the command that **creates a new branch named `fix-denominator` and switches to it** (modern or classic syntax).',
        accept: ['git switch -c fix-denominator', 'git checkout -b fix-denominator'],
        explanation: '`git switch -c fix-denominator` (Git 2.23+) or the older `git checkout -b fix-denominator`. In GitHub Desktop: Current branch → New branch.',
      },
      {
        id: 'tools-1-q3', type: 'mcq', concept: 'git-secrets',
        prompt: 'You notice that last week you committed and pushed `config.py` containing a database password. What should you do first?',
        choices: [
          'Treat the password as compromised: have it rotated/revoked right away, then remove it from the history and tell your security team',
          'Delete the line in a new commit; the problem is solved',
          'Make the repository private; the problem is solved',
          'Nothing, as long as nobody has starred the repo',
        ],
        answer: 0,
        explanation: 'The old commit still contains the password, and anyone who cloned or viewed it may have it. Rotation is the only real fix; history cleanup and reporting follow. Deleting in a new commit or going private leaves the secret in the history.',
      },
      {
        id: 'tools-1-q4', type: 'mcq', concept: 'git-remote',
        prompt: 'What is the difference between **fetch** and **pull**?',
        choices: [
          'Fetch downloads new commits from the remote without changing your files; pull fetches and then merges them into your current branch',
          'Fetch uploads your commits; pull downloads others\' commits',
          'They are identical',
          'Pull creates a pull request on GitHub',
        ],
        answer: 0,
        explanation: 'Pull = fetch + merge. Uploading is push. A pull request is a GitHub feature for reviewing and merging branches, unrelated to the pull command despite the name.',
      },
      {
        id: 'tools-1-q5', type: 'mcq', concept: 'pull-request',
        prompt: 'Your team requires that changes to the SQL behind the finance dashboard go through a pull request. What does that give them?',
        choices: [
          'A reviewed diff before the change reaches main: a teammate can catch a wrong join or filter, and the discussion is recorded with the change',
          'Faster queries',
          'Automatic backups of the database',
          'Protection against all bugs',
        ],
        answer: 0,
        explanation: 'PRs are a review and audit step: the exact change, who approved it and why. That is a control in the finance sense. Reviews reduce bugs but don\'t guarantee their absence, and they have nothing to do with query speed or database backups.',
      },
      {
        id: 'tools-1-q6', type: 'mcq', concept: 'gitignore',
        prompt: '`patients_extract.csv` was committed last month. You now add `*.csv` to `.gitignore`, but Git keeps tracking changes to it. Why?',
        choices: [
          '.gitignore only affects untracked files; an already-tracked file must be removed from tracking with `git rm --cached patients_extract.csv` (and, if it holds PHI, purged from history)',
          'The pattern should be `csv` without the asterisk',
          '.gitignore only works in GitHub Desktop',
          'You need to restart the computer',
        ],
        answer: 0,
        explanation: 'Ignore rules prevent new files from being added; they never untrack files already in the repo. `git rm --cached` stops tracking while keeping the file on disk. Because the data is still in old commits, PHI requires a history cleanup and an incident report.',
      },
      {
        id: 'tools-1-q7', type: 'mcq', concept: 'git-branches',
        prompt: 'Your manager asks for an urgent fix to a live report while you are halfway through a big rewrite of the same project. With good Git habits, what do you do?',
        choices: [
          'Your rewrite lives on its own branch, so you switch to main, create a small fix branch, fix, merge, and return to the rewrite branch',
          'Finish the rewrite first, then fix the report',
          'Copy the project folder to "project_urgent" and fix it there',
          'Fix it directly in the rewrite, so both ship together',
        ],
        answer: 0,
        explanation: 'Branches keep unrelated work separate, so an urgent fix ships without half-finished changes. Copying folders is exactly what Git replaces; mixing the fix into the rewrite ties an urgent change to unfinished work.',
      },
    ],
    takeaways: [
      'A commit is a snapshot with a message; a branch is a separate line of work; a pull request is a reviewed merge.',
      'Daily loop: edit → review diff → stage → commit → push. GitHub Desktop and the command line do the same things.',
      'Never commit data with PHI/PII or secrets; a later deletion doesn\'t remove them from history. Rotate leaked secrets.',
      'Resolve conflicts by editing to the final content and deleting every marker line.',
    ],
    tips: [
      'Put this learning app\'s exercises (your best queries and notebooks) in a Git repo from today. Daily commits build the habit and your portfolio at the same time.',
      'Try the commands in Git Bash once a week even if you use GitHub Desktop daily, so the command line is familiar in interviews.',
    ],
    reflection: 'Explain to a teammate who saves files as "final_v3" why branches and commits are better, and what must never be committed to a repository at a healthcare company.',
  },
  // ------------------------------------------------------------------
  {
    id: 'tools-2',
    title: 'GitHub portfolio repos and READMEs',
    minutes: 55,
    objectives: [
      'Structure an analysis project repository so a reviewer can navigate it in a minute',
      'Write a README with question, data, method, findings and how to run',
      'Publish notebooks that render well on GitHub',
      'Plan a pinned portfolio for analyst roles, with licensing and data-sharing caution',
    ],
    body: `
## Who reads your repo, and for how long

A recruiter or hiring manager spends **a minute or two** on your GitHub. They look at your profile, open one pinned repo, read the top of the README, maybe scroll a notebook. Design for that minute: the answer, the evidence, and proof you can work cleanly.

## A repo structure for an analysis project

\`\`\`
readmissions-analysis/
├── README.md              ← the front page: question, data, method, findings, how to run
├── data/
│   └── README.md          ← where the data comes from and how to get it (raw files are git-ignored)
├── sql/
│   └── 01_readmission_rates.sql
├── notebooks/
│   ├── 01_explore.ipynb
│   └── 02_analysis.ipynb
├── src/                   ← reusable Python functions (optional)
├── reports/
│   └── figures/           ← the PNG charts used in the README
├── requirements.txt       ← package versions (the Jupyter lesson covers this)
├── .gitignore
└── LICENSE
\`\`\`

Number notebooks and SQL files in the order they run. Name the repo for what it answers (\`readmissions-analysis\`, not \`project3\`).

## The README template

\`\`\`markdown
# Which patients are readmitted within 30 days?

**TL;DR:** Medicaid inpatients are readmitted at 21% vs 15% for Commercial
(81 vs 143 stays; not statistically significant, so a lead to monitor). Synthetic data.

![Readmission rate by insurance](reports/figures/readmit_by_insurance.png)

## Question
Which inpatient stays are most likely to be followed by a readmission,
and where should a care-transitions program focus first?

## Data
- Source: synthetic encounters for a regional health system (3,000 encounters, 2024–2025).
- Grain: one row per encounter. Readmission flag recorded for inpatient stays only.
- Limitations: synthetic; no clinical severity data.

## Method
1. SQL: readmission rates by insurance, diagnosis and provider (sql/01_…).
2. Python: chi-square test of readmission × insurance; logistic regression.
3. Checks: reconciled counts to the source; excluded pending claims.

## Findings
1. …  (lead with the number and what it means)
2. …
**Recommendation:** …
**Caveats:** …

## How to run
pip install -r requirements.txt
Open notebooks/01_explore.ipynb and run all cells (Kernel → Restart & Run All).
\`\`\`

What makes it work:

- **Lead with the answer.** The TL;DR and one chart above the fold.
- **Numbers, not adjectives.** "21% vs 15%", not "much higher".
- **Say what the data can't tell you.** Caveats signal maturity.
- **How to run in 2–3 steps,** tested on a fresh copy of the repo.

## Notebooks on GitHub

GitHub renders \`.ipynb\` files as static pages, **outputs included**. So:

- For a portfolio, commit notebooks **with outputs** (tables and charts visible), after a clean **Restart & Run All**.
- Keep them readable: Markdown headings, a short intro, conclusions after each section; hide long debugging.
- Interactive widgets and some JavaScript charts don't render on GitHub; export key charts as PNG. Very large notebooks may fail to render; nbviewer (nbviewer.org) is an alternative viewer.
- Put the story in the README, not only in the notebook.

## A pinned-portfolio strategy for analyst roles

GitHub lets you **pin up to six** repositories on your profile. For a Data Analyst job search in healthcare, finance and product:

1. **One end-to-end project per target industry** (e.g. readmissions, card-spend/fraud, product funnel and retention): SQL + Python + a chart-led README.
2. **One dashboard project:** Power BI screenshots and a link to Tableau Public or a PDF export, with the data model and measures explained in the README.
3. **One SQL showcase:** a folder of well-commented queries on a public dataset (window functions, cohorts, data-quality checks).
4. Optional: a **profile README** (a repository named exactly like your username; its README shows at the top of your profile) with two lines about you, your target roles and links.

Quality beats quantity: three excellent repos beat fifteen tutorial forks. Remove or unpin course-exercise repos once you have real projects.

## Licensing and data-sharing caution

- **No license** means default copyright: others can view, but legally can't reuse. For portfolio code, a permissive license like **MIT** is common; choosealicense.com explains the options. This is not legal advice; for anything beyond a personal portfolio, ask.
- **Data has its own terms.** Public datasets (government open data, Kaggle datasets) come with licenses or terms of use; some allow redistribution, some don't. When unsure, **don't upload the data**: link to the source and explain how to download it in \`data/README.md\`.
- **Never** publish employer data, client data or anything derived from PHI, even "anonymized" or aggregated, without explicit permission. Removing names is not de-identification.
- Synthetic data (like this app's) or clearly licensed public data is the safe choice for portfolios.

> **On the job:** Many teams use the same README pattern for internal analyses. A README that says what question was answered, from which data, with which caveats, is what lets someone reuse your work six months later.

> **Interview tip:** Be ready to walk through one pinned project in two minutes: question, data, one key query or chart, finding, recommendation, what you would do next. The README is your script.

> **AI in practice:** An assistant can draft a README from your notebook quickly. Check every number against your outputs (assistants invent plausible figures), and rewrite the findings in your own words: you will be asked about them.
`,
    resources: [
      { title: 'GitHub Docs (profiles, pinning, READMEs)', url: 'https://docs.github.com/en', kind: 'docs' },
      { title: 'Choose a License', url: 'https://choosealicense.com/', kind: 'reading', note: 'Plain-language comparison of open-source licenses' },
      yt('data analyst portfolio GitHub README project', 'Data analyst GitHub portfolio'),
    ],
    practice: [
      {
        id: 'tools-2-p1', type: 'sql', concept: 'readme-data',
        prompt: 'Write the facts for the README\'s **Data** section. Return **one row, 4 columns**: the number of encounters (`encounters`), the number of distinct patients with encounters (`patients`), the first encounter date (`first_date`) and the last (`last_date`).',
        solution: `SELECT COUNT(*) AS encounters,
       COUNT(DISTINCT patient_id) AS patients,
       MIN(encounter_date) AS first_date,
       MAX(encounter_date) AS last_date
FROM encounters`,
        hint: 'COUNT(*), COUNT(DISTINCT patient_id), MIN and MAX of encounter_date.',
        explanation: 'Size, grain and coverage are the first things a reader needs. Pull them with a query rather than typing them from memory, and re-run before you publish.',
      },
      {
        id: 'tools-2-p2', type: 'sql', concept: 'readme-findings',
        prompt: 'The README\'s TL;DR needs the headline numbers: Inpatient 30-day readmission rate by insurance type, for **Commercial and Medicaid only**. Return `insurance_type` and `readmit_pct` (100 × readmissions ÷ inpatient stays, rounded to 1 decimal).',
        solution: `SELECT p.insurance_type,
       ROUND(100.0 * SUM(e.readmitted_30d) / COUNT(*), 1) AS readmit_pct
FROM encounters e
JOIN patients p ON p.patient_id = e.patient_id
WHERE e.encounter_type = 'Inpatient'
  AND p.insurance_type IN ('Commercial', 'Medicaid')
GROUP BY p.insurance_type`,
        hint: "Join encounters to patients, filter to Inpatient and the two insurance types, then 100.0 * SUM / COUNT.",
        explanation: 'Medicaid 21.0% vs Commercial 14.7%: these are the numbers in the README template. Every number in a README should come from a query or notebook cell in the repo, so a reviewer can trace it.',
      },
      {
        id: 'tools-2-p3', type: 'multi', concept: 'readme',
        prompt: 'Which belong near the top of a portfolio README? (Select all that apply.)',
        choices: [
          'A one- or two-sentence answer with the key number(s)',
          'One chart that shows the main finding',
          'The business question in plain language',
          'A complete log of every query you tried',
          'Your full résumé',
        ],
        answers: [0, 1, 2],
        explanation: 'Reviewers skim: lead with question, answer and evidence. A log of dead ends belongs (briefly) in the notebook if anywhere; the résumé belongs on your profile or website.',
      },
      {
        id: 'tools-2-p4', type: 'mcq', concept: 'notebooks-github',
        prompt: 'You want reviewers to see your charts when they open the notebook on GitHub, without running anything. What should you commit?',
        choices: [
          'The notebook with outputs, after Restart & Run All so every output matches the code in order',
          'The notebook with all outputs cleared',
          'Only the .py export of the notebook',
          'Screenshots of the notebook instead of the .ipynb',
        ],
        answer: 0,
        explanation: 'GitHub renders stored outputs. Cleared outputs show only code; a .py file shows no charts; screenshots can\'t be checked or rerun. Restart & Run All first ensures the outputs are reproducible and in order.',
      },
      {
        id: 'tools-2-p5', type: 'mcq', concept: 'data-sharing',
        prompt: 'For a portfolio project you used a Kaggle dataset whose page says "Data files © Original Authors" with no license granted. What should the repo contain?',
        choices: [
          'Your code and a data/README.md linking to the dataset page with download instructions; not the data files themselves',
          'The data files, since they are already public',
          'The data files, renamed so they are not recognizable',
          'Nothing; you cannot publish anything about that analysis',
        ],
        answer: 0,
        explanation: 'Publicly downloadable is not the same as licensed for redistribution. Linking and documenting is the safe pattern; your code and findings are yours to publish. Renaming files doesn\'t change the terms.',
      },
    ],
    quiz: [
      {
        id: 'tools-2-q1', type: 'mcq', concept: 'portfolio-strategy',
        prompt: 'You have 14 public repos: 10 course exercises, 2 tutorial forks and 2 finished projects (a fraud analysis and a product funnel). You are applying to healthcare analyst roles. What is the best next step for your pinned repos?',
        choices: [
          'Pin the two finished projects, build one healthcare project (e.g. readmissions or utilization) with a strong README, and add a SQL or dashboard showcase; unpin course exercises',
          'Pin all six most recent repos regardless of content',
          'Pin the course exercises, since they show many skills',
          'Make every repo private so nothing weak is visible',
        ],
        answer: 0,
        explanation: 'Pinned repos are your shop window: a few complete, industry-relevant projects with clear READMEs. Course exercises and forks show you followed instructions, not that you can answer a business question. Hiding everything leaves nothing to evaluate.',
      },
      {
        id: 'tools-2-q2', type: 'sql', concept: 'readme-findings',
        prompt: 'Finance project README headline: return **one row, 3 columns**: the number of fraud transactions (`fraud_txns`), the total fraud amount as a positive number rounded to 2 decimals (`fraud_amount`), and the fraud rate as a percentage of all non-Deposit transactions rounded to 2 decimals (`fraud_pct`).',
        solution: `SELECT SUM(is_fraud) AS fraud_txns,
       ROUND(-SUM(CASE WHEN is_fraud = 1 THEN amount ELSE 0 END), 2) AS fraud_amount,
       ROUND(100.0 * SUM(is_fraud) / COUNT(*), 2) AS fraud_pct
FROM transactions
WHERE category <> 'Deposit'`,
        explanation: 'All fraud is on spend transactions here, so filtering out deposits doesn\'t change the counts but does define the right denominator. A README headline like "62 fraud transactions, $54.4K, 1.23% of card transactions" is specific and checkable.',
      },
      {
        id: 'tools-2-q3', type: 'mcq', concept: 'readme',
        prompt: 'Which "Findings" bullet is written best for a README?',
        choices: [
          '"Medicaid inpatients are readmitted at 21.0% vs 14.7% for Commercial (n = 81 and 143 stays); the difference is not statistically significant at this sample size, so treat it as a lead, not a conclusion."',
          '"Readmissions are very interesting and vary a lot."',
          '"Medicaid is way worse."',
          '"See notebook for results."',
        ],
        answer: 0,
        explanation: 'Specific numbers, sample sizes and an honest caveat. The others are vague, overstated, or push the reader into the notebook. (As in the statistics track, the chi-square test of readmission × insurance in our data is not significant.)',
      },
      {
        id: 'tools-2-q4', type: 'multi', concept: 'data-sharing',
        prompt: 'Which are safe to put in a **public** portfolio repo? (Select all that apply.)',
        choices: [
          'Analysis of synthetic data you generated, including the data',
          'Code and findings from a public dataset whose license allows redistribution',
          'Aggregated statistics from your current employer\'s patient data, since no names are included',
          'A screenshot of your company\'s internal revenue dashboard',
          'A query library written against a public dataset',
        ],
        answers: [0, 1, 4],
        explanation: 'Synthetic data, properly licensed public data and your own code are fine. Employer data, even aggregated, and internal dashboards are confidential and need explicit permission; with PHI, small aggregates can still identify people.',
      },
      {
        id: 'tools-2-q5', type: 'mcq', concept: 'licensing',
        prompt: 'Your portfolio repo has no LICENSE file. What is the default situation for your code?',
        choices: [
          'Default copyright applies: people can view it on GitHub, but they have no granted permission to reuse or modify it',
          'It is automatically public domain',
          'It is automatically MIT licensed',
          'GitHub owns it',
        ],
        answer: 0,
        explanation: 'Without a license, normal copyright applies. Adding a license such as MIT grants permissions explicitly. You keep ownership either way; GitHub\'s terms let it display the repo, not own it. (Not legal advice: see choosealicense.com and GitHub\'s docs.)',
      },
      {
        id: 'tools-2-q6', type: 'mcq', concept: 'repo-structure',
        prompt: 'A reviewer clones your repo and can\'t run the notebook: it reads `C:/Users/ernie/Downloads/encounters.csv` and needs packages you didn\'t list. Which fix addresses both problems?',
        choices: [
          'Use a relative path (e.g. data/encounters.csv) with download instructions in data/README.md, add requirements.txt, and describe the steps under "How to run"',
          'Tell reviewers to create the same folder on their machine',
          'Commit your whole Downloads folder',
          'Convert the notebook to PDF',
        ],
        answer: 0,
        explanation: 'Relative paths, documented data access and a dependency file make a repo runnable on another machine (the Jupyter lesson goes deeper). A PDF can\'t be run; asking reviewers to recreate your folders won\'t happen.',
      },
      {
        id: 'tools-2-q7', type: 'mcq', concept: 'portfolio-strategy',
        prompt: 'An interviewer says: "Walk me through one of your projects." What is the most effective structure?',
        choices: [
          'Business question → data and its limits → one key method or query → main finding with a number → recommendation → what you\'d do next',
          'A chronological story of every step you tried',
          'The list of libraries and tools you used',
          'Read the README aloud',
        ],
        answer: 0,
        explanation: 'This mirrors the README and shows business thinking, technical skill and judgment in about two minutes. Tool lists and chronological detail lose the listener; reading aloud doesn\'t show you understand it.',
      },
    ],
    takeaways: [
      'Design repos for a one-minute review: clear name, numbered files, README with the answer and one chart up top.',
      'README = question, data (source, grain, limits), method, findings with numbers and caveats, how to run.',
      'Commit portfolio notebooks with outputs after Restart & Run All.',
      'Pin a few complete, industry-relevant projects; never publish employer data or PHI; respect dataset licenses.',
    ],
    tips: [
      'Before publishing, clone your repo into a new folder and follow your own "How to run". If you get stuck, so will a reviewer.',
    ],
    reflection: 'Draft (in your head or on paper) the TL;DR and the three Findings bullets for one project you plan to build, including at least one caveat.',
  },
];

// ======================================================================
// Module tools-m2: Modern data stack
// ======================================================================
export const toolsStackLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'tools-3',
    title: 'Cloud warehouses: BigQuery sandbox and Snowflake',
    minutes: 65,
    objectives: [
      'Explain columnar storage and the separation of storage and compute',
      'Describe the cost models of BigQuery and Snowflake and why SELECT * is expensive',
      'Use partitioning and clustering to reduce data scanned',
      'Translate warehouse SQL (QUALIFY, DATE_TRUNC, SAFE_DIVIDE, COUNTIF) to and from SQLite',
    ],
    body: `
## Where company data actually lives

The SQLite database in this app runs in your browser. At work, analytical data usually sits in a **cloud data warehouse**: **Snowflake**, **Google BigQuery**, **Amazon Redshift**, **Databricks SQL** or **Azure Synapse/Fabric**. Healthcare and banks also still run a lot of **SQL Server** and **Oracle**. The good news: about 90% of your SQL carries over. This lesson covers the other 10% and the **cost** side, which SQLite never made you think about.

## Columnar storage

Operational databases (the app's backend, the EHR) store data **by row**: all of one patient's fields together. That is fast for "fetch or update this one record".

Warehouses store data **by column**: all \`total_charge\` values together, all \`encounter_type\` values together. Analytics reads a few columns over millions of rows, so a columnar engine:

- reads **only the columns your query uses**;
- compresses each column very well (similar values sit together);
- scans and aggregates them fast.

Consequence: in a warehouse, **\`SELECT *\` reads every column** of the table, which on a wide table can be 20–50 times the data you need.

## Separation of storage and compute

In a classic database, the disk and the processors are one server. In modern warehouses they are separate:

- **Storage** is cheap cloud object storage, billed by volume.
- **Compute** is rented when queries run.

**Snowflake** makes this visible: you run queries on a **virtual warehouse** (a compute cluster sized X-Small, Small, Medium…). Each size up doubles the compute and the credits billed per hour (bigger is faster for heavy queries, not for tiny ones). Warehouses bill per second while running (with a minimum when they start) and can **auto-suspend** when idle. Two teams can use two warehouses on the same data without slowing each other down.

**BigQuery** is "serverless": you never see the compute. With **on-demand** pricing you pay by **bytes scanned** per query; organizations can instead buy reserved capacity. Prices and free allowances change: check the official pricing pages rather than memorizing numbers.

## Why SELECT * is expensive (and LIMIT doesn't save you)

On BigQuery on-demand, cost ≈ bytes of the **columns you reference** in the **partitions you read**.

- \`SELECT * FROM events LIMIT 10\` still scans **every column of the whole table** in the general case: LIMIT reduces rows returned, not data read. Use the table **Preview** tab (free) to look at data.
- BigQuery's editor shows an estimate ("This query will process 1.2 GB") before you run. Read it. A **dry run** gives the same estimate programmatically.
- In Snowflake you pay for warehouse time rather than bytes, but scanning less still means faster queries and fewer credits.

## Partitioning and clustering

- **Partitioning** splits a table into chunks, usually by **date** (one partition per day or month). A query with \`WHERE event_date >= '2025-11-01'\` reads only the matching partitions (**partition pruning**).
- **Clustering** sorts data within partitions by a few columns (e.g. \`user_id\`, \`event_name\`), so filters on them skip blocks.
- Snowflake stores data in **micro-partitions** automatically and keeps min/max metadata for pruning; you can add a **clustering key** on very large tables.

Habit: **always filter big fact tables on the partition column**, and some BigQuery tables are configured to *require* a partition filter.

## Dialect differences you will meet in week one

| Task | SQLite (this app) | BigQuery | Snowflake |
|---|---|---|---|
| Table name | \`encounters\` | \`project.dataset.encounters\` (in backticks) | \`DB.SCHEMA.ENCOUNTERS\` |
| Month start | \`date(d, 'start of month')\` | \`DATE_TRUNC(d, MONTH)\` | \`DATE_TRUNC('month', d)\` |
| Days between | \`julianday(b) - julianday(a)\` | \`DATE_DIFF(b, a, DAY)\` | \`DATEDIFF('day', a, b)\` |
| Safe division | \`x / NULLIF(y, 0)\` | \`SAFE_DIVIDE(x, y)\` | \`DIV0NULL(x, y)\` or \`x / NULLIF(y, 0)\` |
| Conditional count | \`SUM(CASE WHEN … THEN 1 ELSE 0 END)\` | \`COUNTIF(cond)\` | \`COUNT_IF(cond)\` |
| Filter on a window function | subquery/CTE, then WHERE | \`QUALIFY\` | \`QUALIFY\` |
| Integer ÷ integer | integer (truncates) | \`/\` returns FLOAT64 | decimal result |
| Case-insensitive LIKE | \`LIKE\` is case-insensitive for ASCII | \`LOWER(x) LIKE …\` | \`ILIKE\` |

**QUALIFY** filters on a window function the way HAVING filters on an aggregate:

\`\`\`sql
-- Snowflake / BigQuery: latest encounter per patient
SELECT patient_id, encounter_id, encounter_date
FROM encounters
QUALIFY ROW_NUMBER() OVER (PARTITION BY patient_id ORDER BY encounter_date DESC, encounter_id DESC) = 1;

-- SQLite (and SQL Server, PostgreSQL): wrap it
SELECT patient_id, encounter_id, encounter_date
FROM (
  SELECT patient_id, encounter_id, encounter_date,
         ROW_NUMBER() OVER (PARTITION BY patient_id ORDER BY encounter_date DESC, encounter_id DESC) AS rn
  FROM encounters
)
WHERE rn = 1;
\`\`\`

The wrapped version works **everywhere**, which is why interviewers accept it.

## BigQuery sandbox: a free warehouse to practice on

Google offers a **BigQuery sandbox**: you can use BigQuery with a Google account and **no credit card**. At the time of writing, the sandbox has limits along these lines: a small amount of storage (about 10 GB), a monthly query allowance (about 1 TB processed), and tables that **expire automatically** after about 60 days. Check the BigQuery docs ("sandbox") for the current terms before relying on them.

What to do with it:

1. Open the BigQuery console with your Google account and accept the sandbox.
2. Explore **public datasets** (the \`bigquery-public-data\` project has many, including healthcare-adjacent and finance data).
3. Upload a CSV from this app's Datasets page and rerun your SQL-track queries in BigQuery syntax.
4. Watch the "bytes processed" estimate on every query.

**Snowflake** offers a time-limited free trial with some credits (check snowflake.com for current terms). It is worth doing once before interviews at Snowflake shops so the UI (worksheets, warehouses, roles) is familiar.

> **On the job:** Your first warehouse week: find out which **database/schema** holds the curated tables (often "marts" or "analytics"), which **role** and **warehouse** you should use, whether big tables are partitioned and on which column, and whether there is a cost dashboard. Ask before running a heavy query on a shared production warehouse.

> **Interview tip:** "Why is SELECT * bad in BigQuery?" → columnar storage, billed by bytes of referenced columns; LIMIT doesn't reduce scanned bytes; select needed columns and filter on the partition column. That answer shows real warehouse experience.

> **AI in practice:** Assistants mix dialects freely (\`DATE_TRUNC\` in SQLite, \`ILIKE\` in BigQuery, \`TOP\` in Snowflake). Always tell it the dialect, and run a cheap version first (a narrow date range, the cost estimate) before a full-table query.

## Common mistakes

- Exploring with \`SELECT * … LIMIT 10\` on a multi-terabyte table.
- Forgetting the partition filter on an events table.
- Leaving a large Snowflake warehouse running with no auto-suspend.
- Assuming integer-division behavior is the same everywhere.
`,
    resources: [
      { title: 'BigQuery documentation (see "sandbox" and "pricing")', url: 'https://cloud.google.com/bigquery/docs', kind: 'docs' },
      { title: 'Snowflake documentation', url: 'https://docs.snowflake.com/', kind: 'docs' },
      yt('BigQuery sandbox tutorial public datasets beginners', 'BigQuery sandbox for beginners'),
    ],
    practice: [
      {
        id: 'tools-3-p1', type: 'sql', concept: 'qualify',
        prompt: `Translate this Snowflake query to SQLite (no QUALIFY). It returns the **single largest spend transaction per category** (spend = negative amounts; largest spend = most negative amount; ties broken by lower \`txn_id\`). Return \`category\`, \`txn_id\` and \`spend\` (as a positive number), excluding Deposit.

\`\`\`sql
SELECT category, txn_id, -amount AS spend
FROM transactions
WHERE category <> 'Deposit'
QUALIFY ROW_NUMBER() OVER (PARTITION BY category ORDER BY amount ASC, txn_id ASC) = 1;
\`\`\``,
        starter: `SELECT category, txn_id, spend\nFROM (\n  -- add ROW_NUMBER here\n)\nWHERE rn = 1\n`,
        solution: `SELECT category, txn_id, spend
FROM (
  SELECT category, txn_id, -amount AS spend,
         ROW_NUMBER() OVER (PARTITION BY category ORDER BY amount ASC, txn_id ASC) AS rn
  FROM transactions
  WHERE category <> 'Deposit'
)
WHERE rn = 1`,
        hint: 'Compute ROW_NUMBER() as a column `rn` in a subquery, then filter `WHERE rn = 1` outside.',
        explanation: 'QUALIFY is shorthand for "compute the window function, then filter on it". The subquery pattern does the same and runs in every dialect.',
      },
      {
        id: 'tools-3-p2', type: 'sql', concept: 'date-trunc',
        prompt: `Translate this BigQuery query to SQLite. Return \`month_start\` (as \`YYYY-MM-01\`) and \`signups\`, **sorted by month_start**.

\`\`\`sql
SELECT DATE_TRUNC(signup_date, MONTH) AS month_start, COUNT(*) AS signups
FROM \`my-project.product.users\`
GROUP BY month_start
ORDER BY month_start;
\`\`\``,
        solution: `SELECT date(signup_date, 'start of month') AS month_start, COUNT(*) AS signups
FROM users
GROUP BY 1
ORDER BY 1`,
        orderMatters: true,
        hint: "SQLite: `date(signup_date, 'start of month')`. The table is just `users`.",
        explanation: "`DATE_TRUNC(d, MONTH)` (BigQuery) and `DATE_TRUNC('month', d)` (Snowflake) both return the first day of the month as a date; SQLite's `date(d, 'start of month')` gives the same text value. Note the argument order differs between BigQuery and Snowflake, a classic source of errors.",
      },
      {
        id: 'tools-3-p3', type: 'sql', concept: 'safe-divide',
        prompt: `Translate this BigQuery query to SQLite. For each provider, Inpatient stays and readmission rate in **Q4 2025**; providers with no stays must show a NULL rate (not an error and not 0). Return \`provider_id\`, \`stays\` and \`readmit_pct\` (rounded to 2 decimals), one row for **every** provider.

\`\`\`sql
SELECT p.provider_id,
       COUNTIF(e.encounter_type = 'Inpatient') AS stays,
       ROUND(100 * SAFE_DIVIDE(SUM(e.readmitted_30d), COUNTIF(e.encounter_type = 'Inpatient')), 2) AS readmit_pct
FROM providers p
LEFT JOIN encounters e
  ON e.provider_id = p.provider_id AND e.encounter_date >= '2025-10-01' AND e.encounter_date < '2026-01-01'
GROUP BY p.provider_id;
\`\`\``,
        solution: `SELECT p.provider_id,
       SUM(CASE WHEN e.encounter_type = 'Inpatient' THEN 1 ELSE 0 END) AS stays,
       ROUND(100.0 * SUM(e.readmitted_30d)
             / NULLIF(SUM(CASE WHEN e.encounter_type = 'Inpatient' THEN 1 ELSE 0 END), 0), 2) AS readmit_pct
FROM providers p
LEFT JOIN encounters e
  ON e.provider_id = p.provider_id AND e.encounter_date >= '2025-10-01' AND e.encounter_date < '2026-01-01'
GROUP BY p.provider_id`,
        hint: '`COUNTIF(cond)` → `SUM(CASE WHEN cond THEN 1 ELSE 0 END)`; `SAFE_DIVIDE(x, y)` → `x / NULLIF(y, 0)`; and use 100.0 for decimal division.',
        explanation: 'NULLIF(y, 0) turns a zero denominator into NULL, and anything divided by NULL is NULL: the portable SAFE_DIVIDE. 13 providers had no inpatient stays that quarter, so their rate is NULL. In SQLite (unlike BigQuery) you also need `100.0` to avoid integer division.',
      },
      {
        id: 'tools-3-p4', type: 'numeric', concept: 'warehouse-cost',
        prompt: 'A BigQuery `claims` table holds **1,200 GB** in **60 columns** of roughly equal size and is **not** partitioned. Your query references **4 columns** and has `LIMIT 100`. About how many GB does it scan?',
        answer: 80,
        tolerance: 0.5,
        hint: 'Columnar: only referenced columns are read. LIMIT does not reduce bytes scanned.',
        explanation: '1,200 GB × 4/60 = 80 GB. LIMIT 100 changes the rows returned, not the data read. `SELECT *` would scan all 1,200 GB. If the table were partitioned by date and you filtered to one month of a two-year table, you would scan roughly 1/24 of that.',
      },
    ],
    quiz: [
      {
        id: 'tools-3-q1', type: 'mcq', concept: 'columnar',
        prompt: 'Why do columnar warehouses make analytical queries (sum one column over millions of rows) fast?',
        choices: [
          'They read only the columns a query uses, stored together and compressed, instead of reading every field of every row',
          'They keep all data in memory at all times',
          'They store each row in a separate file',
          'They automatically add an index to every column like a transactional database',
        ],
        answer: 0,
        explanation: 'Column-at-a-time storage plus compression means far fewer bytes read for typical analytics. Warehouses use pruning metadata rather than traditional per-column indexes, and data lives in storage, not all in memory.',
      },
      {
        id: 'tools-3-q2', type: 'mcq', concept: 'warehouse-cost',
        prompt: 'A new analyst runs `SELECT * FROM events LIMIT 10` on a 5 TB unpartitioned BigQuery table "just to look". What happens with on-demand pricing, and what should they do instead?',
        choices: [
          'It can scan the full 5 TB and be billed for it; use the free table Preview, or select a few columns with a partition filter',
          'It scans only 10 rows, so it is free',
          'BigQuery refuses to run queries with SELECT *',
          'It is billed by rows returned, so it costs almost nothing',
        ],
        answer: 0,
        explanation: 'On-demand billing is by bytes of the referenced columns in the partitions read; LIMIT doesn\'t reduce that in general. Preview is the free way to look at rows. (BigQuery does run SELECT * queries; it is just expensive.)',
      },
      {
        id: 'tools-3-q3', type: 'sql', concept: 'countif',
        prompt: `Translate this BigQuery query to SQLite. Return \`category\`, \`fraud_txns\` and \`fraud_pct\` (rounded to 2 decimals) for transactions in **2024**, all categories including Deposit.

\`\`\`sql
SELECT category,
       COUNTIF(is_fraud = 1) AS fraud_txns,
       ROUND(100 * SAFE_DIVIDE(COUNTIF(is_fraud = 1), COUNT(*)), 2) AS fraud_pct
FROM \`bank.core.transactions\`
WHERE txn_date >= '2024-01-01' AND txn_date < '2025-01-01'
GROUP BY category;
\`\`\``,
        solution: `SELECT category,
       SUM(CASE WHEN is_fraud = 1 THEN 1 ELSE 0 END) AS fraud_txns,
       ROUND(100.0 * SUM(CASE WHEN is_fraud = 1 THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0), 2) AS fraud_pct
FROM transactions
WHERE txn_date >= '2024-01-01' AND txn_date < '2025-01-01'
GROUP BY category`,
        explanation: 'COUNTIF → SUM(CASE …); SAFE_DIVIDE → NULLIF; `100` → `100.0` because SQLite integer division truncates while BigQuery\'s `/` always returns a float. Deposit shows 0 fraud transactions.',
      },
      {
        id: 'tools-3-q4', type: 'mcq', concept: 'partitioning',
        prompt: 'An events table in BigQuery is partitioned by `event_date`. Which query scans the least data?',
        choices: [
          '`SELECT user_id FROM events WHERE event_date BETWEEN \'2025-11-01\' AND \'2025-11-07\'`',
          '`SELECT * FROM events WHERE event_date BETWEEN \'2025-11-01\' AND \'2025-11-07\'`',
          '`SELECT user_id FROM events LIMIT 1000`',
          '`SELECT user_id FROM events WHERE EXTRACT(DAY FROM event_date) <= 7`',
        ],
        answer: 0,
        explanation: 'One column and a direct filter on the partition column: only 7 partitions of one column are read. SELECT * reads every column; LIMIT doesn\'t prune; a filter on day-of-month matches days in every month, so almost every partition is still read.',
      },
      {
        id: 'tools-3-q5', type: 'mcq', concept: 'storage-compute',
        prompt: 'At a Snowflake company, the finance team\'s month-end jobs slow down the product analysts\' dashboards. What does separation of storage and compute allow?',
        choices: [
          'Give each team its own virtual warehouse on the same data, so their compute doesn\'t compete; each can be sized and auto-suspended separately',
          'Copy the data into a second database for each team',
          'Nothing; all users share one engine',
          'Move finance to SQLite',
        ],
        answer: 0,
        explanation: 'Compute clusters (virtual warehouses) are independent of the shared storage, so workloads can be isolated without duplicating data. Copying data creates reconciliation problems; SQLite is not a multi-user warehouse.',
      },
      {
        id: 'tools-3-q6', type: 'numeric', concept: 'warehouse-cost',
        prompt: 'An events table is **3,600 GB**, partitioned by day over **360 days**, with **40 columns** of roughly equal size. Your query reads **5 columns** for the **last 30 days** (filtering on the partition column). About how many GB does it scan?',
        answer: 37.5,
        tolerance: 0.5,
        explanation: '3,600 GB × (30/360) × (5/40) = 3,600 × 0.0833 × 0.125 = 37.5 GB. Partition pruning and column selection multiply: here they cut the scan by about 99%.',
      },
      {
        id: 'tools-3-q7', type: 'mcq', concept: 'bigquery-sandbox',
        prompt: 'You practice in the BigQuery sandbox, upload a table, and come back three months later to find it gone. What is the most likely reason?',
        choices: [
          'Sandbox tables expire automatically after a set period (about 60 days at the time of writing); keep your source CSVs and SQL in Git so you can recreate them',
          'BigQuery deletes any table that hasn\'t been queried for a week',
          'Someone at Google deleted it manually',
          'Uploaded tables are always temporary in every BigQuery project',
        ],
        answer: 0,
        explanation: 'The sandbox applies a default table expiration (check the docs for current limits). Paid projects keep tables until you delete them or set an expiration. Keeping the data and SQL in a repo makes your practice reproducible anyway.',
      },
    ],
    takeaways: [
      'Warehouses are columnar and separate storage from compute: you pay for data scanned (BigQuery on-demand) or compute time (Snowflake).',
      'SELECT * reads every column, LIMIT doesn\'t reduce bytes scanned; select needed columns and filter on the partition column.',
      'Most SQL is portable; learn the differences: QUALIFY, DATE_TRUNC argument order, SAFE_DIVIDE/NULLIF, COUNTIF, integer division.',
      'The BigQuery sandbox is a free place to practice (limits apply and change; check the docs).',
    ],
    tips: [
      'Rerun three of your favorite SQL-track queries in the BigQuery sandbox, adapting the dialect. It is a concrete "BigQuery" line for your résumé, and an honest one.',
    ],
    reflection: 'Explain to a new teammate why a query that is fast and free in SQLite could cost real money in BigQuery, and two habits that prevent it.',
  },
  // ------------------------------------------------------------------
  {
    id: 'tools-4',
    title: 'dbt concepts: models, tests, documentation',
    minutes: 65,
    objectives: [
      'Explain what dbt does in the ELT stack and how models, ref() and source() fit together',
      'Read staging and mart models and compile them to plain SQL',
      'Implement dbt\'s generic tests (unique, not_null, accepted_values, relationships) as SQL checks',
      'Describe how analysts work in a dbt project: docs, lineage, branches and pull requests',
    ],
    body: `
## Where dbt fits

Modern data teams usually work **ELT**: **E**xtract and **L**oad raw data into the warehouse (tools like Fivetran or Airbyte copy the EHR, the core banking system, the event stream), then **T**ransform it inside the warehouse with SQL. **dbt** (data build tool) is the most common tool for that T.

The idea is simple: **every transformation is a SELECT statement saved as a file** (a **model**). dbt runs them in the right order and creates the results as views or tables. Around that, it adds testing, documentation and lineage, which is why "dbt" shows up in many analyst and analytics-engineer postings.

- **dbt Core** is open source and runs from the command line (\`pip install\` plus an adapter for your warehouse, e.g. \`dbt-bigquery\`, \`dbt-snowflake\`).
- **dbt Cloud** is the hosted product with a browser IDE, scheduling and CI. Plans and free tiers change: check getdbt.com.

## Layers: staging → intermediate → marts

\`\`\`
models/
├── staging/          one model per source table: rename, cast, light cleaning (no joins)
│   ├── ehr/
│   │   ├── _ehr__sources.yml
│   │   ├── stg_ehr__encounters.sql
│   │   └── stg_ehr__patients.sql
├── intermediate/     reusable joins and business logic
│   └── int_inpatient_stays.sql
└── marts/            what dashboards and analysts query
    ├── fct_encounters.sql
    ├── dim_patients.sql
    └── _marts__models.yml
\`\`\`

- **Staging** models are 1:1 with source tables: consistent names, types, NULL handling. Nothing else should read raw tables directly.
- **Marts** are business-facing: **facts** (events, transactions, encounters) and **dimensions** (patients, customers, products), exactly the star schema you built in Power BI.

## source() and ref()

\`\`\`sql
-- models/staging/ehr/stg_ehr__encounters.sql
with source as (
    select * from {{ source('ehr', 'encounters') }}
)
select
    encounter_id,
    patient_id,
    provider_id,
    cast(encounter_date as date)          as encounter_date,
    encounter_type,
    total_charge,
    paid_amount,
    paid_amount is null                   as is_pending,
    coalesce(readmitted_30d, 0)           as readmitted_30d
from source
\`\`\`

\`\`\`sql
-- models/marts/fct_monthly_encounters.sql
with enc as (
    select * from {{ ref('stg_ehr__encounters') }}
)
select
    date_trunc('month', encounter_date) as month_start,
    encounter_type,
    count(*)                             as encounters,
    sum(total_charge)                    as charges
from enc
group by 1, 2
\`\`\`

- \`{{ source('ehr', 'encounters') }}\` points to a raw table declared in a sources YAML file.
- \`{{ ref('stg_ehr__encounters') }}\` points to **another model**. dbt replaces it with the real table name for the environment (your dev schema vs production) and, crucially, learns that this model **depends on** that one. That dependency graph (the **DAG**) decides the run order and draws the **lineage** diagram.

The \`{{ … }}\` parts are **Jinja** templating. \`dbt compile\` shows the plain SQL dbt will send to the warehouse. When you debug a model, read the compiled SQL.

Never hard-code \`analytics.prod.stg_encounters\` in a model: you would lose the dependency, the lineage and the dev/prod switching.

## Tests

dbt tests are queries that return **failing rows**. **Zero rows = pass.** Four generic tests ship with dbt and cover most needs:

\`\`\`yaml
# models/marts/_marts__models.yml
version: 2
models:
  - name: fct_encounters
    description: One row per encounter (visit or stay), 2024 onward.
    columns:
      - name: encounter_id
        description: Primary key.
        data_tests:
          - unique
          - not_null
      - name: encounter_type
        data_tests:
          - accepted_values:
              values: ['Outpatient', 'Telehealth', 'Emergency', 'Inpatient']
      - name: patient_id
        data_tests:
          - relationships:
              to: ref('dim_patients')
              field: patient_id
\`\`\`

What each one checks, written as SQL you already know:

| Test | Failing rows query |
|---|---|
| \`unique\` | \`SELECT col FROM t GROUP BY col HAVING COUNT(*) > 1\` |
| \`not_null\` | \`SELECT * FROM t WHERE col IS NULL\` |
| \`accepted_values\` | \`SELECT * FROM t WHERE col NOT IN (…allowed…)\` |
| \`relationships\` | child rows whose key has no match in the parent (the orphan-key anti-join) |

You can also write **singular tests**: a \`.sql\` file in \`tests/\` that returns failing rows, e.g. "paid amount greater than charge". These are the data-quality checks from the SQL-on-the-job lesson, now run automatically on every build. Tests can be set to \`warn\` instead of \`error\` (severity), which is useful for known, accepted issues.

Version notes: recent dbt versions call these **data tests** and accept the \`data_tests:\` key (older projects use \`tests:\`); newer versions also add **unit tests** for model logic, and are moving test arguments under an \`arguments:\` key. Follow the docs for your project's version.

## Documentation and lineage

Descriptions in the YAML files plus \`dbt docs generate\` produce a documentation website: every model, column description, test, and a clickable **lineage graph** from sources to marts. This is often the best place for a new analyst to learn the data. Many teams also add **exposures** (declaring which dashboards use which models).

## Everyday commands

\`\`\`bash
dbt run                                   # build all models
dbt test                                  # run all tests
dbt build                                 # run + test, in dependency order
dbt build --select stg_ehr__encounters+   # this model and everything downstream of it
dbt compile                               # write the compiled SQL without running
dbt docs generate                         # build the documentation site
\`\`\`

## How analysts work in a dbt project

1. Create a **branch** (the Git lesson) and develop in your **dev schema** (dbt builds your versions of the models there, not in production).
2. Edit or add a model; add tests and descriptions in the YAML.
3. \`dbt build --select my_model+\` to run it and everything downstream.
4. Open a **pull request**. CI (often dbt Cloud or GitHub Actions) builds and tests the changed models.
5. A teammate reviews; after merge, the production job picks it up on its schedule.

> **On the job:** Even if you are "only" building dashboards, knowing dbt lets you fix a metric at its source (once, in a mart, tested) instead of re-implementing it in every Power BI report. Postings for analytics engineer roles, a common next step for analysts, ask for dbt explicitly.

> **Interview tip:** Be able to say: "dbt models are SELECT statements; ref() builds the dependency graph; staging cleans sources 1:1, marts are business-facing facts and dimensions; tests like unique and not_null run on every build and fail when they return rows."

> **AI in practice:** Assistants generate staging models and YAML test files quickly from a column list. Check that the primary keys they declare as unique really are unique (run the query), and that accepted_values lists come from the data, not from guesses.

## Common mistakes

- Selecting from raw tables in marts instead of via staging \`ref()\`s.
- Hard-coding schema names instead of \`ref()\`/\`source()\`.
- A primary key without \`unique\` and \`not_null\` tests.
- Business logic duplicated across several marts instead of one intermediate model.
`,
    resources: [
      { title: 'dbt documentation', url: 'https://docs.getdbt.com/', kind: 'docs' },
      { title: 'dbt Learn (free courses, incl. dbt Fundamentals)', url: 'https://learn.getdbt.com/', kind: 'practice' },
      yt('dbt tutorial for beginners models tests ref', 'dbt for beginners'),
    ],
    practice: [
      {
        id: 'tools-4-p1', type: 'sql', concept: 'dbt-tests',
        prompt: 'Implement two dbt tests on `patients` as SQL. Return **one row, 2 columns**: `unique_patient_id_failures` (the number of `patient_id` values that appear more than once) and `not_null_insurance_failures` (the number of rows where `insurance_type` is NULL).',
        solution: `SELECT
  (SELECT COUNT(*) FROM (SELECT patient_id FROM patients GROUP BY patient_id HAVING COUNT(*) > 1)) AS unique_patient_id_failures,
  (SELECT COUNT(*) FROM patients WHERE insurance_type IS NULL) AS not_null_insurance_failures`,
        hint: 'unique: GROUP BY patient_id HAVING COUNT(*) > 1, then count those groups. not_null: WHERE insurance_type IS NULL.',
        explanation: 'patient_id passes (0); a not_null test on insurance_type would fail with 15 rows. In a real project you would decide: is NULL legitimate ("unknown insurance")? Then drop the test or set it to warn, and handle NULL in staging (e.g. coalesce to \'Unknown\').',
      },
      {
        id: 'tools-4-p2', type: 'sql', concept: 'dbt-tests',
        prompt: `A teammate wrote this test, assuming the app only runs on phones:

\`\`\`yaml
- name: device
  data_tests:
    - accepted_values:
        values: ['iOS', 'Android']
\`\`\`

Write the SQL dbt would run (failing rows), aggregated: return \`device\` and \`failing_rows\` for each value that is **not** accepted.`,
        solution: `SELECT device, COUNT(*) AS failing_rows
FROM users
WHERE device NOT IN ('iOS', 'Android')
GROUP BY device`,
        hint: "WHERE device NOT IN ('iOS', 'Android'), grouped by device.",
        explanation: 'The test fails: 317 Web users. The fix is to update the accepted list (\'Web\' is legitimate), not the data. A failing test is information: either the data changed or the assumption was wrong. (Note: dbt\'s accepted_values ignores NULLs; a not_null test covers those.)',
      },
      {
        id: 'tools-4-p3', type: 'sql', concept: 'dbt-compile',
        prompt: `"Compile" the \`fct_monthly_encounters\` model from the lesson by hand for SQLite: replace \`{{ ref('stg_ehr__encounters') }}\` with \`encounters\` and \`date_trunc('month', encounter_date)\` with \`date(encounter_date, 'start of month')\`. Then, as an analyst querying the mart, return \`month_start\`, \`encounter_type\`, \`encounters\` and \`charges\` (rounded to 2 decimals) for **October–December 2025** only.`,
        starter: `WITH enc AS (\n    SELECT * FROM encounters\n),\nfct_monthly_encounters AS (\n    -- the compiled model goes here\n)\nSELECT *\nFROM fct_monthly_encounters\nWHERE month_start >= '2025-10-01'\n`,
        solution: `WITH enc AS (
    SELECT * FROM encounters
),
fct_monthly_encounters AS (
    SELECT date(encounter_date, 'start of month') AS month_start,
           encounter_type,
           COUNT(*) AS encounters,
           SUM(total_charge) AS charges
    FROM enc
    GROUP BY 1, 2
)
SELECT month_start, encounter_type, encounters, ROUND(charges, 2) AS charges
FROM fct_monthly_encounters
WHERE month_start >= '2025-10-01'`,
        hint: 'Inside the CTE: SELECT date(encounter_date, \'start of month\') AS month_start, encounter_type, COUNT(*), SUM(total_charge) FROM enc GROUP BY 1, 2.',
        explanation: 'This is what `dbt compile` does: Jinja resolved, plain SQL for your warehouse. Reading compiled SQL is how you debug a model. In a real mart the filter would come from the analyst\'s query or the dashboard, not from the model.',
      },
      {
        id: 'tools-4-p4', type: 'mcq', concept: 'dbt-ref',
        prompt: 'Why write `select * from {{ ref(\'stg_ehr__encounters\') }}` instead of `select * from analytics_prod.stg_ehr__encounters`?',
        choices: [
          'ref() records the dependency (run order and lineage) and resolves to the right schema for each environment, so your dev run reads your dev models',
          'ref() makes the query run faster',
          'Hard-coded names are not valid SQL',
          'ref() automatically adds tests',
        ],
        answer: 0,
        explanation: 'The dependency graph and environment switching are the point. Performance, SQL validity and tests are unrelated to ref().',
      },
      {
        id: 'tools-4-p5', type: 'mcq', concept: 'dbt-layers',
        prompt: 'Where should the rule "a claim is pending when paid_amount is NULL" live in a dbt project?',
        choices: [
          'Once, in the staging model (e.g. an `is_pending` column), so every downstream model and dashboard uses the same definition',
          'In each Power BI report that needs it',
          'In the raw source table',
          'In the README only',
        ],
        answer: 0,
        explanation: 'Define business logic once, as close to the source as makes sense, then reuse via ref(). Repeating it in each report invites drift; raw tables are loaded as-is and not edited.',
      },
    ],
    quiz: [
      {
        id: 'tools-4-q1', type: 'mcq', concept: 'dbt-tests',
        prompt: 'When does a dbt test pass?',
        choices: [
          'When its query returns zero rows (no failing records)',
          'When its query returns at least one row',
          'When the model builds without a SQL error',
          'When the column has a description',
        ],
        answer: 0,
        explanation: 'Tests select the rows that violate the rule. No rows, no violations. A model building successfully says nothing about its data.',
      },
      {
        id: 'tools-4-q2', type: 'sql', concept: 'dbt-tests',
        prompt: `Run a project's test suite by hand. Return \`test_name\` and \`failures\` (the number of failing rows) for these four tests, using exactly these names (UNION ALL):

- \`'unique_events_event_id'\`: \`event_id\` values appearing more than once in \`events\` (count the duplicated values)
- \`'not_null_customers_credit_score'\`: customers with NULL \`credit_score\`
- \`'accepted_values_users_current_plan'\`: users whose \`current_plan\` is not in ('Free', 'Pro')
- \`'relationships_encounters_patient_id'\`: encounters whose \`patient_id\` has no match in \`patients\``,
        solution: `SELECT 'unique_events_event_id' AS test_name,
       (SELECT COUNT(*) FROM (SELECT event_id FROM events GROUP BY event_id HAVING COUNT(*) > 1)) AS failures
UNION ALL
SELECT 'not_null_customers_credit_score', COUNT(*) FROM customers WHERE credit_score IS NULL
UNION ALL
SELECT 'accepted_values_users_current_plan', COUNT(*) FROM users WHERE current_plan NOT IN ('Free', 'Pro')
UNION ALL
SELECT 'relationships_encounters_patient_id', COUNT(*)
FROM encounters e LEFT JOIN patients p ON p.patient_id = e.patient_id
WHERE p.patient_id IS NULL`,
        explanation: 'Results: event_id is unique (0) even though 4 events are duplicates on their business columns, which is why a primary-key test alone doesn\'t catch duplicate events; 15 NULL credit scores; 83 Team users fail an incomplete accepted list; 0 orphans. This is the shape of `dbt test` output: a name and a failure count per test.',
      },
      {
        id: 'tools-4-q3', type: 'sql', concept: 'dbt-singular-test',
        prompt: "Write a **singular test** (a query returning the failing rows) for the rule \"a user whose subscription is canceled must have `current_plan = 'Free'`\". Return `user_id`, `current_plan` and `status` for every violating user.",
        solution: `SELECT u.user_id, u.current_plan, s.status
FROM users u
JOIN subscriptions s ON s.user_id = u.user_id
WHERE s.status = 'canceled'
  AND u.current_plan <> 'Free'`,
        explanation: 'This known quirk in our data fails with 64 rows. In dbt this file would live in `tests/`, run on every build, and block (or warn about) a deployment until the upstream issue is fixed or accepted.',
      },
      {
        id: 'tools-4-q4', type: 'mcq', concept: 'dbt-layers',
        prompt: 'What belongs in a **staging** model?',
        choices: [
          'One source table, renamed and cast consistently, with light cleaning; no joins or business aggregations',
          'Joins across all source systems to build the final dashboard table',
          'Hard-coded filters for one stakeholder\'s report',
          'Charts and descriptions for the dashboard',
        ],
        answer: 0,
        explanation: 'Staging is the clean, 1:1 interface to each source. Joins and business logic go into intermediate and mart models; report-specific filters belong in the report.',
      },
      {
        id: 'tools-4-q5', type: 'mcq', concept: 'dbt-lineage',
        prompt: 'You change how `stg_ehr__encounters` computes `is_pending`. Which command builds and tests that model **and everything that depends on it**?',
        choices: [
          '`dbt build --select stg_ehr__encounters+`',
          '`dbt run --select +stg_ehr__encounters`',
          '`dbt docs generate`',
          '`dbt test --select stg_ehr__encounters` only',
        ],
        answer: 0,
        explanation: 'A trailing `+` selects downstream models (descendants); a leading `+` selects upstream parents. `build` runs and tests. Docs generation and testing only the one model wouldn\'t catch breakage downstream.',
      },
      {
        id: 'tools-4-q6', type: 'mcq', concept: 'dbt-relationships',
        prompt: 'A `relationships` test from `fct_claims.member_id` to `dim_members.member_id` fails with 1,240 rows after a new month of claims loads. What is the likely meaning?',
        choices: [
          'Claims reference members missing from the member dimension (orphans), often because eligibility data loaded later or a new member feed failed; investigate before reports silently drop those claims',
          'member_id has duplicates in fct_claims',
          'member_id is NULL in dim_members',
          'The test is broken and should be deleted',
        ],
        answer: 0,
        explanation: 'relationships = the orphan-key anti-join. Duplicate keys would fail a unique test, NULLs a not_null test. Deleting a failing test hides a real problem: an INNER JOIN in the dashboard would lose those claims.',
      },
      {
        id: 'tools-4-q7', type: 'multi', concept: 'dbt-docs',
        prompt: 'Which can a dbt project document so that `dbt docs generate` shows it to other analysts? (Select all that apply.)',
        choices: [
          'Model and column descriptions',
          'Tests applied to each column',
          'The lineage graph from sources to marts',
          'Which dashboards use a model (exposures)',
          'The query history of every analyst in the warehouse',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'Descriptions, tests, lineage and exposures are all part of the project and appear in the docs site. Warehouse query history is a warehouse feature, not something dbt documents.',
      },
    ],
    takeaways: [
      'dbt = transformations as SELECT files (models) run inside the warehouse, in dependency order, with tests and docs.',
      'source() points to raw tables, ref() to other models; together they build the DAG and lineage.',
      'Staging cleans each source 1:1; marts are business-facing facts and dimensions.',
      'Tests return failing rows: unique, not_null, accepted_values and relationships are the SQL checks you already know.',
    ],
    tips: [
      'Take the free dbt Fundamentals course and build the tutorial project against your BigQuery sandbox: then "dbt" on your résumé is backed by a repo.',
    ],
    reflection: 'Explain to a hiring manager how dbt tests relate to the data-quality checks you wrote in SQL, and why a team would want them run automatically.',
  },
  // ------------------------------------------------------------------
  {
    id: 'tools-5',
    title: 'Jupyter notebooks and reproducible analysis',
    minutes: 60,
    objectives: [
      'Choose between Jupyter, Colab and VS Code notebooks on Windows',
      'Avoid hidden state with Restart & Run All and top-to-bottom code',
      'Make results reproducible with environment files, random seeds and relative paths',
      'Parameterize an analysis and turn a notebook into a shareable report',
    ],
    body: `
## Where you will run notebooks

- **Jupyter** (JupyterLab or the classic Notebook): the standard. Installed with Python (e.g. via Anaconda/Miniconda or \`pip install jupyterlab\`), runs in your browser from your own machine.
- **VS Code** with the Python and Jupyter extensions: opens \`.ipynb\` files directly, with a good editor, Git integration and variable viewer. A strong choice on Windows.
- **Google Colab**: free hosted notebooks in the browser with a Google account; nothing to install. Resources and limits change (check Colab's FAQ). Don't upload confidential or patient data to a personal Colab.
- At work: notebooks inside **Databricks**, **Snowflake**, **Hex**, **SageMaker** and similar, which are the same idea connected to the company warehouse.

The Python cells in this app's lessons behave like notebook cells, each in a fresh namespace, which is deliberately stricter than Jupyter.

## The hidden-state problem

A notebook keeps variables in memory across cells (the **kernel**). You can run cells in any order, edit a cell and re-run it, delete a cell whose variable still exists… The notebook on screen may no longer match what produced the outputs.

Classic symptoms: it works for you but fails for a reviewer; a number in your report can't be reproduced; a variable is "not defined" after a restart.

**The rule:** before you share anything, **Kernel → Restart Kernel and Run All Cells** (VS Code: **Restart**, then **Run All**). If it doesn't run top to bottom, it isn't done.

\`\`\`pyrun
# A notebook that runs top to bottom: imports, load, clean, analyze, in order.
import pandas as pd

enc = pd.read_csv('encounters.csv')
paid = enc[enc['paid_amount'].notna()]          # clean: exclude pending claims
summary = paid.groupby('encounter_type')['total_charge'].mean().round(2)
summary
\`\`\`

## Environment files: same code, same packages

"Works on my machine" usually means different package versions. Record them:

\`\`\`bash
# pip + venv
python -m venv .venv
.venv\\Scripts\\activate                 # Windows (PowerShell/cmd)
pip install pandas matplotlib jupyterlab
pip freeze > requirements.txt           # exact versions, e.g. pandas==3.0.2

# conda
conda env export --from-history > environment.yml
\`\`\`

A reviewer then runs \`pip install -r requirements.txt\` (or \`conda env create -f environment.yml\`). Version pins matter in practice: pandas 2 and pandas 3 behave differently in places (the Python track covered Copy-on-Write), so record which one produced your results.

\`\`\`pyrun
# Record the versions your notebook ran with (put this near the top)
import sys
import numpy as np
import pandas as pd
print('python', sys.version.split()[0])
print('pandas', pd.__version__)
print('numpy ', np.__version__)
\`\`\`

## Random seeds

Sampling, bootstraps, train/test splits and simulations use random numbers. Without a seed, every run gives different numbers, and your report's CI won't match the notebook's. Set seeds explicitly:

\`\`\`pyrun
import numpy as np
import pandas as pd

enc = pd.read_csv('encounters.csv')

rng = np.random.default_rng(42)                           # NumPy: one seeded generator
print(rng.integers(0, 100, size=5))

sample = enc.sample(n=100, random_state=42)               # pandas: random_state
print(round(sample['total_charge'].mean(), 2))

# scikit-learn: train_test_split(..., random_state=42), RandomForestClassifier(random_state=42)
\`\`\`

Run that cell twice: same numbers. Change 42 and they change. Report results that don't depend heavily on the seed (if a conclusion flips with the seed, it is noise).

## Relative paths

\`\`\`python
# Breaks on every other computer:
df = pd.read_csv('C:\\\\Users\\\\ernie\\\\Downloads\\\\encounters.csv')
\`\`\`

Use paths **relative to the project folder**, built with \`pathlib\` (which also handles Windows backslashes vs Mac/Linux slashes):

\`\`\`pyrun
from pathlib import Path
import pandas as pd

DATA_DIR = Path('.')          # in a real repo: Path('data')
enc = pd.read_csv(DATA_DIR / 'encounters.csv')
print(DATA_DIR / 'encounters.csv', enc.shape)
\`\`\`

## Parameterize

Put the knobs in **one cell at the top** (dates, segment, thresholds) and write the analysis as **functions** of them. Re-running for "Q1 instead of Q4" or "Medicaid instead of Commercial" is then a one-line change, not an edit hunt. (Tools such as **papermill** can run a notebook with different parameters automatically.)

\`\`\`pyrun
import pandas as pd

# ---- parameters ----
START, END = '2025-10-01', '2026-01-01'
ENCOUNTER_TYPE = 'Emergency'

def monthly_volume(df, start, end, encounter_type=None):
    d = df[(df['encounter_date'] >= start) & (df['encounter_date'] < end)]
    if encounter_type is not None:
        d = d[d['encounter_type'] == encounter_type]
    out = (d.assign(month=d['encounter_date'].str[:7])
             .groupby('month').size().reset_index(name='encounters'))
    return out.sort_values('month', ignore_index=True)

enc = pd.read_csv('encounters.csv')
monthly_volume(enc, START, END, ENCOUNTER_TYPE)
\`\`\`

## From notebook to report

- Structure: title and question → data and caveats → analysis sections with Markdown conclusions → summary. Someone should understand it by reading only the Markdown and charts.
- Export: \`jupyter nbconvert --to html notebook.ipynb\` (add \`--no-input\` to hide code for non-technical readers); or File → Save and Export As in JupyterLab; or **Quarto** for polished reports.
- For stakeholders, often the best output is 3–5 charts and a short summary in their tool (slides, email, a dashboard), with the notebook linked as the evidence.

## Notebooks and Git

Notebook files are JSON with outputs embedded, so diffs are noisy. Options: clear outputs before committing working notebooks (or use **nbstripout**), keep logic in \`.py\` modules imported by the notebook, or pair notebooks with scripts using **jupytext**. For portfolio notebooks, keep the outputs (the GitHub lesson) after a clean run.

> **On the job:** In healthcare and finance, an analysis may be re-run months later for an auditor or a regulator. "Here is the repo, the environment file, the seed, and the notebook runs top to bottom" is the answer that keeps you out of trouble.

> **Interview tip:** Take-home assignments are often graded on whether the reviewer can run your notebook. Restart & Run All, a requirements.txt, relative paths and a seed are cheap insurance.

> **AI in practice:** AI-generated notebook code often hard-codes paths from its examples, omits seeds, and assumes package versions. Ask it to "make this reproducible: relative paths, seeds, a parameters cell, and requirements", then restart and run all yourself.

## Common mistakes

- Sharing a notebook that only works because of cells run out of order.
- No seed on a sample or bootstrap, so the numbers drift between runs.
- Absolute \`C:\\Users\\…\` paths.
- No record of package versions.
- Editing a number by hand in the report instead of re-running.
`,
    resources: [
      { title: 'Project Jupyter', url: 'https://jupyter.org/', kind: 'docs' },
      { title: 'Google Colab', url: 'https://colab.research.google.com/', kind: 'practice', note: 'Free hosted notebooks (use only non-confidential data)' },
      yt('reproducible Jupyter notebooks best practices requirements seed', 'Reproducible Jupyter notebooks'),
    ],
    practice: [
      {
        id: 'tools-5-p1', type: 'python', concept: 'hidden-state',
        prompt: 'This notebook "worked" for its author because cells were run out of order (cell 3 first, after an earlier session had defined `df`). Rewrite it so it **runs top to bottom** in a fresh kernel. `result` must be the **mean `total_charge` by `encounter_type` for non-pending encounters** (`paid_amount` not missing), as a Series indexed by `encounter_type` (unrounded).',
        starter: `# Cell 3
result = df.groupby('encounter_type')['total_charge'].mean()

# Cell 1
import pandas as pd
df = pd.read_csv('encounters.csv')

# Cell 2
df = df[df['paid_amount'].notna()]
`,
        solution: `import pandas as pd

df = pd.read_csv('encounters.csv')
df = df[df['paid_amount'].notna()]
result = df.groupby('encounter_type')['total_charge'].mean()`,
        hint: 'Order: imports → load → filter → aggregate.',
        explanation: 'In a fresh kernel the original order fails (`df` is not defined). Worse, if `df` happened to exist from an earlier session, cell 3 would silently use the **unfiltered** data and include pending claims. Restart & Run All exposes both problems.',
      },
      {
        id: 'tools-5-p2', type: 'python', concept: 'random-seed',
        prompt: 'This bootstrap gives a different confidence interval every run. Make it reproducible by creating the generator with **`np.random.default_rng(7)`**, keeping everything else the same. `result` must be the list `[lower, upper]` of the 95% percentile interval for the mean Inpatient `length_of_stay`, each rounded to 3 decimals.',
        starter: `import numpy as np
import pandas as pd

enc = pd.read_csv('encounters.csv')
los = enc.loc[enc['encounter_type'] == 'Inpatient', 'length_of_stay'].to_numpy()

rng = np.random.default_rng()
means = [rng.choice(los, size=len(los), replace=True).mean() for _ in range(1000)]
result = [round(float(np.percentile(means, 2.5)), 3), round(float(np.percentile(means, 97.5)), 3)]
`,
        solution: `import numpy as np
import pandas as pd

enc = pd.read_csv('encounters.csv')
los = enc.loc[enc['encounter_type'] == 'Inpatient', 'length_of_stay'].to_numpy()

rng = np.random.default_rng(7)
means = [rng.choice(los, size=len(los), replace=True).mean() for _ in range(1000)]
result = [round(float(np.percentile(means, 2.5)), 3), round(float(np.percentile(means, 97.5)), 3)]`,
        hint: 'One change: pass the seed to `default_rng`.',
        explanation: 'With a seed, the same code gives the same interval on every run and every machine (with the same NumPy version). Without it, your report and your notebook disagree in the second decimal, and a reviewer can\'t verify you.',
      },
      {
        id: 'tools-5-p3', type: 'python', concept: 'parameterize', resultVar: '',
        prompt: 'Write a parameterized function `monthly_volume(df, start, end, encounter_type=None)` that returns a DataFrame with columns **`month`** (`YYYY-MM`) and **`encounters`** (count), for encounters with `start <= encounter_date < end`, optionally filtered to one `encounter_type`, **sorted by month** with a default 0…n−1 index. It must not modify `df`. The checker calls it with several parameter sets.',
        starter: `import pandas as pd

def monthly_volume(df, start, end, encounter_type=None):
    # your code here
    return None
`,
        solution: `import pandas as pd

def monthly_volume(df, start, end, encounter_type=None):
    d = df[(df['encounter_date'] >= start) & (df['encounter_date'] < end)]
    if encounter_type is not None:
        d = d[d['encounter_type'] == encounter_type]
    out = (d.assign(month=d['encounter_date'].str[:7])
             .groupby('month').size().reset_index(name='encounters'))
    return out.sort_values('month', ignore_index=True)`,
        check: `import pandas as pd
_enc = pd.read_csv('encounters.csv')
_n = len(_enc)
_out = monthly_volume(_enc, '2025-01-01', '2025-04-01')
assert _out is not None, "monthly_volume returned None"
assert list(_out.columns) == ['month', 'encounters'], f"columns should be ['month', 'encounters'], got {list(_out.columns)}"
assert _out['month'].tolist() == ['2025-01', '2025-02', '2025-03'], f"months for Q1 2025 should be 2025-01..2025-03, got {_out['month'].tolist()}"
assert _out['encounters'].tolist() == [143, 104, 112], f"Q1 2025 counts should be [143, 104, 112], got {_out['encounters'].tolist()}"
_er = monthly_volume(_enc, '2025-10-01', '2026-01-01', 'Emergency')
_exp = _enc[(_enc['encounter_date'] >= '2025-10-01') & (_enc['encounter_type'] == 'Emergency')].shape[0]
assert int(_er['encounters'].sum()) == _exp, f"Emergency Q4 2025 total should be {_exp}, got {int(_er['encounters'].sum())}"
assert _er['month'].tolist() == ['2025-10', '2025-11', '2025-12'], "months should be sorted ascending"
assert list(_er.index) == list(range(len(_er))), "use a default 0..n-1 index (reset_index / ignore_index=True)"
assert len(_enc) == _n, "the function must not modify the input DataFrame"`,
        hint: 'Filter with a boolean mask on the date strings, optionally filter the type, then `.assign(month=...str[:7]).groupby(\'month\').size().reset_index(name=\'encounters\')`.',
        explanation: 'A function of explicit parameters makes the analysis re-runnable for any period or segment, and testable: the checker just did what a teammate (or papermill) would do. ISO date strings compare correctly as text, so `>= start` and `< end` work without parsing.',
      },
      {
        id: 'tools-5-p4', type: 'mcq', concept: 'relative-paths',
        prompt: 'Your notebook lives in `notebooks/` and the data in `data/` (same repo). Which line works on any computer that clones the repo, Windows or Mac?',
        choices: [
          "`pd.read_csv(Path('..') / 'data' / 'encounters.csv')`",
          "`pd.read_csv('C:\\\\Users\\\\ernie\\\\repo\\\\data\\\\encounters.csv')`",
          "`pd.read_csv('/Users/ernie/repo/data/encounters.csv')`",
          "`pd.read_csv('encounters.csv')`",
        ],
        answer: 0,
        explanation: "A path relative to the notebook's folder, built with pathlib, works everywhere. Absolute paths only exist on one machine; plain `'encounters.csv'` looks in the notebook's own folder, where the file isn't.",
      },
    ],
    quiz: [
      {
        id: 'tools-5-q1', type: 'mcq', concept: 'hidden-state',
        prompt: 'You are about to send your notebook to your manager. What is the single most important check?',
        choices: [
          'Restart the kernel and run all cells top to bottom, then confirm the outputs and numbers still match your write-up',
          'Clear all outputs so the file is smaller',
          'Delete the Markdown cells',
          'Rename it to final.ipynb',
        ],
        answer: 0,
        explanation: 'Restart & Run All proves the notebook works from a clean state and that its outputs come from the code as written. Clearing outputs or deleting explanations makes it less useful, not more correct.',
      },
      {
        id: 'tools-5-q2', type: 'python', concept: 'random-seed',
        prompt: "Make this A/B assignment reproducible: assign each user to `'A'` or `'B'` with `rng.choice(['A', 'B'], size=len(users))`, where `rng = np.random.default_rng(42)`. `result` = the **number of users assigned to 'B'** (an int).",
        starter: `import numpy as np
import pandas as pd

users = pd.read_csv('users.csv')
rng = np.random.default_rng()
users['group'] = rng.choice(['A', 'B'], size=len(users))
result = int((users['group'] == 'B').sum())
`,
        solution: `import numpy as np
import pandas as pd

users = pd.read_csv('users.csv')
rng = np.random.default_rng(42)
users['group'] = rng.choice(['A', 'B'], size=len(users))
result = int((users['group'] == 'B').sum())`,
        explanation: 'Seeded once, at the top, the generator gives the same assignment on every run, so the experiment\'s groups can be reconstructed later. In production, assignment is usually done by hashing user IDs for the same reason: determinism.',
      },
      {
        id: 'tools-5-q3', type: 'mcq', concept: 'environment-files',
        prompt: 'A reviewer reruns your notebook and gets an error in a pandas method that worked for you. You used pandas 3.0; they have 2.2. What prevents this?',
        choices: [
          'A requirements.txt (or environment.yml) with pinned versions, and a "How to run" step that installs from it',
          'Telling reviewers to always use the latest pandas',
          'Avoiding pandas entirely',
          'Saving the notebook as PDF',
        ],
        answer: 0,
        explanation: 'Pinned dependencies recreate your environment. "Latest" changes over time; avoiding pandas is not realistic; a PDF can\'t be rerun.',
      },
      {
        id: 'tools-5-q4', type: 'python', concept: 'parameterize', resultVar: '',
        prompt: 'Write `pct_by(df, group_col, flag_col)` that returns a **Series** indexed by the values of `group_col`, holding `100 × mean(flag_col)` per group, rounded to 2 decimals. The checker calls it on transactions (fraud by category) and on inpatient encounters (readmission by diagnosis).',
        starter: `import pandas as pd

def pct_by(df, group_col, flag_col):
    # your code here
    return None
`,
        solution: `import pandas as pd

def pct_by(df, group_col, flag_col):
    return (100 * df.groupby(group_col)[flag_col].mean()).round(2)`,
        check: `import pandas as pd
_tx = pd.read_csv('transactions.csv')
_s = pct_by(_tx, 'category', 'is_fraud')
assert _s is not None, "pct_by returned None"
assert isinstance(_s, pd.Series), f"return a Series, got {type(_s).__name__}"
assert abs(_s['Travel'] - round(100 * _tx.loc[_tx['category'] == 'Travel', 'is_fraud'].mean(), 2)) < 0.006, "Travel fraud % is wrong"
assert _s['Deposit'] == 0, "Deposit should be 0"
_enc = pd.read_csv('encounters.csv')
_inp = _enc[_enc['encounter_type'] == 'Inpatient']
_r = pct_by(_inp, 'diagnosis', 'readmitted_30d')
_exp = (100 * _inp.groupby('diagnosis')['readmitted_30d'].mean()).round(2)
assert len(_r) == len(_exp), f"expected {len(_exp)} diagnoses, got {len(_r)}"
assert ((_r.sort_index() - _exp.sort_index()).abs() < 0.006).all(), "readmission % by diagnosis is wrong"`,
        explanation: 'One small, tested function replaces many copy-pasted cells: fraud by category, readmission by diagnosis, upgrade by channel. Parameterizing the column names is what makes it reusable.',
      },
      {
        id: 'tools-5-q5', type: 'multi', concept: 'reproducibility',
        prompt: 'Which practices make a notebook analysis reproducible by someone else? (Select all that apply.)',
        choices: [
          'Restart & Run All before sharing',
          'A pinned requirements.txt or environment.yml',
          'Seeds for every random step',
          'Relative paths and documented data access',
          'Typing final numbers into the Markdown by hand after the last edit',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'Clean run, pinned environment, seeds and portable paths are the core four. Hand-typed numbers drift from the code; print or format them from variables instead.',
      },
      {
        id: 'tools-5-q6', type: 'mcq', concept: 'notebook-tools',
        prompt: 'You work at a health insurer and want to analyze a claims extract in a notebook. Which environment is appropriate?',
        choices: [
          'The company-approved environment (e.g. local Jupyter/VS Code on a company laptop or the company\'s Databricks/warehouse notebooks), following data policy',
          'Your personal Google Colab, since it is free and fast',
          'Any public online notebook service',
          'A personal laptop at home, after emailing the extract to yourself',
        ],
        answer: 0,
        explanation: 'Claims data is PHI. It stays in approved systems. Personal cloud notebooks and personal email are not approved for PHI no matter how convenient. Colab is excellent for public or synthetic data.',
      },
      {
        id: 'tools-5-q7', type: 'mcq', concept: 'notebooks-git',
        prompt: 'Your team\'s pull requests for notebooks show thousands of changed lines even for one-line code edits. What helps most?',
        choices: [
          'Strip outputs before committing working notebooks (e.g. nbstripout) or pair them with .py scripts (jupytext), and move reusable logic into .py modules',
          'Stop using Git for notebooks',
          'Commit only once a month',
          'Convert all notebooks to Word documents',
        ],
        answer: 0,
        explanation: 'Notebooks store outputs and metadata in JSON, which floods diffs. Stripping outputs or pairing with scripts makes reviews readable; logic in modules is easier to test. Abandoning version control or committing rarely loses the benefits.',
      },
    ],
    takeaways: [
      'Hidden state is the notebook\'s main risk: Restart & Run All before sharing.',
      'Reproducibility = pinned environment + seeds + relative paths + top-to-bottom code.',
      'Put parameters in one cell and logic in functions; then re-running for a new period is a one-line change.',
      'Choose the notebook environment by data sensitivity: Colab for public/synthetic data, approved tools for PHI and financial data.',
    ],
    tips: [
      'Start every notebook with the same first cell: imports, a parameters block, a seed, and a version printout.',
    ],
    reflection: 'A reviewer can\'t reproduce your notebook\'s numbers. Walk through, in order, the four things you would check and fix.',
  },
];
