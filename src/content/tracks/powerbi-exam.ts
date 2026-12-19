import type { Lesson, Question } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const msSearch = (q: string, title: string) => ({ title: `Microsoft Learn search: ${title}`, url: `https://learn.microsoft.com/en-us/search/?terms=${encodeURIComponent(q)}`, kind: 'docs' as const });
const studyGuide = { title: 'Official PL-300 study guide (skills measured)', url: 'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300', kind: 'reading' as const, note: 'The source of truth for exam skills and weights. Re-check it before you book.' };

const lessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'pbi-24',
    title: 'Exam format, case studies, strategy and free renewal',
    minutes: 40,
    objectives: [
      'Describe the PL-300 question formats, including case studies and "series" questions you cannot return to',
      'Plan your time for a ~100-minute exam with roughly 40–60 questions',
      'Choose between online proctoring and a test center, and prepare for check-in',
      'Use the free Microsoft Learn practice assessment and know how the free yearly renewal works',
      'Follow a week-by-week study plan mapped to this platform\'s Power BI lessons (pbi-1 to pbi-23)',
    ],
    body: `
## The exam at a glance

> **Numbers on this page are approximate.** Microsoft changes exam details (length, question count, price, policies). Always confirm on the official exam page and the [PL-300 study guide](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300) before you book.

| Item | Typical value (check the official page) |
|---|---|
| Certification | Microsoft Certified: Power BI Data Analyst Associate |
| Answering time | about **100 minutes** (plan for ~2 hours of total seat time with check-in and survey) |
| Number of questions | roughly **40–60** (it varies between candidates) |
| Passing score | **700** on a 1–1000 scaled score (not "70% correct") |
| Price | varies by country (around US$165 in the US at the time of writing) |
| Valid for | 1 year, then **renew for free** online |

### Skills measured (as of April 20, 2026)

| Area | Weight | Platform module |
|---|---|---|
| Prepare the data | 25–30% | pbi-1 to pbi-6 |
| Model the data | 25–30% | pbi-7 to pbi-13 |
| Visualize and analyze the data | 25–30% | pbi-14 to pbi-19 |
| Manage and secure Power BI | 15–20% | pbi-20 to pbi-23 |

New in the 2026 outline: **Copilot** (narrative visual, creating a report page, summarizing a semantic model), **calculation groups**, **visual calculations** and **DAX query view**. Old exam dumps and older courses won't cover these, which is one more reason to avoid dumps.

## Question formats

| Format | What it looks like | How this platform renders it |
|---|---|---|
| Multiple choice | One correct answer | \`mcq\` |
| Multiple response | "Select all that apply" or "choose two" | \`multi\` |
| Drag and drop / build list | Put steps in order, or match items to targets | \`mcq\`/\`multi\` asking for the correct order or pairs |
| Hot area | Click the right option in a picture of DAX, a dialog, or a dropdown inside code | \`mcq\` on "which value completes the code" |
| Yes/No series | Same scenario repeated with a different proposed solution. Does it meet the goal? | \`mcq\` (Yes/No). **You cannot go back** to these once answered |
| Case study | A long scenario (company background, requirements, current environment) followed by several questions | Each question restates the scenario, because questions render one at a time |

### Case studies

A case study is a **separate section**. You read tabs such as *Overview*, *Existing environment*, *Requirements* and *Problem statements*, then answer 4–6 questions about it.

- **Read the question first, then search the tabs** for the requirement it is testing. Don't read every tab word for word up front.
- Requirements are usually precise: "users must only see their own region", "data must be **no more than 15 minutes old**", "**minimize** development effort". Words like *minimize*, *must* and *without* decide between two technically valid answers.
- **Once you leave a case study section, you cannot return to it.** Review your case-study answers before you click Next out of it.

### Partial credit and guessing

- There is **no penalty for a wrong answer**. Never leave a question blank.
- Questions with several parts (multiple response, drag and drop) may award partial credit, so answer every part you know.
- Some questions may be unscored (being tested for future exams). You can't tell which ones, so treat all of them seriously.

## Time management

With about 100 minutes and up to ~60 questions, you have roughly **1.5 minutes per question**, with case studies taking longer.

1. **First pass:** answer everything you know quickly. If a question takes more than ~2 minutes, pick your best answer, **mark it for review** and move on.
2. **Keep about 15 minutes** at the end for marked questions (in sections that allow going back).
3. Watch the clock at the start of each case study: budget ~10–15 minutes per case study.
4. Microsoft currently allows opening **Microsoft Learn** inside the exam for role-based exams like this one (check the current policy). It's useful to confirm a menu name, but **the clock keeps running**. Use it for one or two lookups at most, not to learn a topic.

> **Exam tip:** Most wrong answers are "real Power BI features used in the wrong situation." When two options both *work*, choose the one that meets **every** requirement with the **least effort** and follows best practice (star schema, single-direction relationships, measures over calculated columns, security in the Service).

## Booking: online vs test center

| | Online (Pearson VUE, OnVUE) | Test center |
|---|---|---|
| Where | Your own room, on your Windows computer | A Pearson VUE center (Chicago, Austin and LA all have several) |
| Setup | Run the **system test** days before; webcam, microphone, stable internet; one monitor only | Nothing to set up |
| Rules | Clear desk and walls, no one walks in, no phone in reach, stay in camera view, no talking or reading aloud | Lockers for your things; scratch materials provided |
| Check-in | Start about **30 minutes early**: photos of ID and room | Arrive about 15–30 minutes early with ID |
| Risk | Internet drops or room interruptions can end the exam | Travel, but a controlled environment |

If English isn't your first language, you can usually request **extra time** as an accommodation. Check "exam accommodations" on Microsoft Learn before booking.

**Retakes** (check the current policy): if you fail, you can typically retake after 24 hours the first time, with longer waits (around 14 days) after later attempts. Your score report shows performance by skill area. Use it with the dashboard's **Weak spots**.

## Free resources from Microsoft

- **Practice assessment (free):** on the PL-300 exam page, look for "Practice for the exam". It has about 50 questions with explanations and links. Take it **once around week 8** as a baseline and **again just before booking**. Aim for **80%+** consistently.
- **Exam sandbox (free demo):** lets you try the exam interface (marking for review, case-study tabs, drag and drop) so the format isn't a surprise on exam day.
- **Microsoft Learn learning path** for PL-300 (free) and the **study guide** (skills list + change log).

## Renewal: free, every year

The certification is valid for **one year**. Starting **about 6 months before** it expires, you can take a free, **unproctored online renewal assessment** on Microsoft Learn. It's shorter, open-book and focused on what changed in the product. You can retake it if you don't pass, until the expiration date. If you let it expire, you have to pay for and pass the full exam again. **Set a calendar reminder** for 11 months after you pass.

## Study plan (about 10 hours/week)

| Week | Do | Lessons |
|---|---|---|
| 1–2 | Prepare: Desktop tour, connecting, profiling, shaping, fact/dimension, merge/append | pbi-1 to pbi-6 |
| 3–5 | Model: star schema, date table, relationships, DAX, CALCULATE, time intelligence, semi-additive | pbi-7 to pbi-11 |
| 6 | Model: calculation groups, visual calculations, Performance Analyzer, DAX query view | pbi-12, pbi-13 |
| 7–8 | Visualize: visuals, interactivity, usability, patterns, paginated, Copilot | pbi-14 to pbi-19 |
| 8 | **Microsoft Learn practice assessment #1** (baseline) | — |
| 9 | Manage and secure: workspaces, apps, alerts, endorsement, refresh, gateways, RLS, labels | pbi-20 to pbi-23 |
| 10 | Practice exam 1 under time, then review every miss | pbi-25 |
| 11 | Re-study weak areas, then Practice exam 2 | pbi-26 |
| 12 | Final review checklist, Review queue daily, **Microsoft practice assessment #2** (book when ≥ 80%) | pbi-27 |

Daily habit: 10–15 minutes in **Review** (spaced repetition) keeps earlier modules from fading while you learn new ones.

## Exam-day checklist

- Sleep, eat, water. Close every app and notification for an online exam.
- Read the **last sentence** of each question first ("What should you do?", "Which two actions…"), then the scenario.
- Count the requirements in the scenario and **eliminate options that miss one**.
- "Choose two" means exactly two. Each correct answer is usually a complete solution or one part of it, and the question says which.
`,
    resources: [
      studyGuide,
      msSearch('PL-300 practice assessment', 'PL-300 free practice assessment'),
      yt('PL-300 exam tips case study strategy', 'PL-300 exam tips and strategy'),
    ],
    practice: [
      {
        id: 'pbi-24-p1', type: 'mcq', concept: 'exam-format',
        prompt: 'What does a PL-300 passing score of **700** mean?',
        choices: [
          'You must answer exactly 70% of the questions correctly',
          'It is a scaled score from 1 to 1000; the number of correct answers needed depends on question difficulty and weighting',
          'You need 700 correct answers across the exam and the renewal',
          'You must score at least 70% in every skill area',
        ],
        answer: 1,
        hint: 'Microsoft uses scaled scoring.',
        explanation: 'Microsoft reports a **scaled** score (1–1000), and 700 passes. Questions can carry different weights, so 700 does not map to exactly 70% correct. There is no per-area minimum; the score report only shows your relative strength by area.',
      },
      {
        id: 'pbi-24-p2', type: 'mcq', concept: 'exam-case-study',
        prompt: 'You are in a case study section and are unsure about question 3 of 5. You plan to come back to it after finishing the rest of the exam. What is the risk?',
        choices: [
          'None: every question can be revisited before you submit',
          'Once you leave the case study section, you cannot return to it, so question 3 stays as answered',
          'Case study questions are unscored, so it doesn\'t matter',
          'Marking a question for review subtracts points',
        ],
        answer: 1,
        hint: 'Case studies are their own section.',
        explanation: 'Case studies are separate sections. You can review questions **within** the case study before leaving it, but **not after** you move on. Case study questions are scored like any other, and marking for review has no penalty.',
      },
      {
        id: 'pbi-24-p3', type: 'mcq', concept: 'exam-renewal',
        prompt: 'You passed PL-300 on March 1. What is the right renewal plan?',
        choices: [
          'Retake the full proctored exam every two years',
          'Do nothing: the certification never expires',
          'Take the free online renewal assessment on Microsoft Learn in the ~6 months before next March 1',
          'Pay a yearly maintenance fee to Pearson VUE',
        ],
        answer: 2,
        explanation: 'Associate certifications are valid for **one year**. The renewal assessment is free, online and unproctored, and opens about six months before expiry. Missing the deadline means paying for and passing the full exam again.',
      },
    ],
    quiz: [
      {
        id: 'pbi-24-q1', type: 'mcq', concept: 'exam-time-management',
        prompt: 'With about 100 minutes and roughly 50 questions including one case study, which approach best protects your score?',
        choices: [
          'Answer questions strictly in order and spend as long as needed on each',
          'Do a fast first pass, mark slow questions for review with a best-guess answer, and keep ~15 minutes at the end',
          'Skip all questions you are unsure about and leave them blank',
          'Spend the first 30 minutes reading Microsoft Learn to refresh key topics',
        ],
        answer: 1,
        explanation: 'A fast first pass banks the easy points. Marking with a best guess means nothing is blank if time runs out (there is no penalty for wrong answers). Getting stuck in order can leave easy questions unanswered at the end. Blank answers always score zero. Microsoft Learn may be available during the exam, but the clock keeps running, so use it only for quick lookups.',
      },
      {
        id: 'pbi-24-q2', type: 'multi', concept: 'exam-case-study',
        prompt: 'Which strategies fit **case study** questions? (Select all that apply.)',
        choices: [
          'Read the question first, then search the scenario tabs for the requirement it tests',
          'Look for constraint words such as "must", "minimize effort" and "without granting edit access"',
          'Skip the case study and return to it after the rest of the exam',
          'Review all of the case study\'s answers before leaving the section',
        ],
        answers: [0, 1, 3],
        explanation: 'Question-first reading saves time. Constraint words decide between technically valid options. You **cannot** return to a case study after leaving its section, so review before moving on, and never plan to come back later.',
      },
      {
        id: 'pbi-24-q3', type: 'mcq', concept: 'exam-strategy',
        prompt: 'Two answer options would both produce the correct numbers. One uses a bidirectional relationship plus a calculated column; the other uses a single-direction relationship and a measure. The question says "follow best practices and minimize model size." Which do you choose?',
        choices: [
          'Bidirectional relationship plus calculated column',
          'Single-direction relationship plus measure',
          'Either; the exam accepts both',
          'Neither; best practice is to import the data twice',
        ],
        answer: 1,
        explanation: 'Calculated columns are stored and increase model size; measures are computed at query time. Bidirectional filtering can cause ambiguity and slow queries, so single direction is the default best practice. The exam rewards the option that meets **every** stated requirement, so "either" is wrong when a constraint like "minimize model size" is given.',
      },
      {
        id: 'pbi-24-q4', type: 'mcq', concept: 'exam-format',
        prompt: 'A question shows a scenario and a proposed solution, and asks "Does this meet the goal? Yes/No." The next question repeats the scenario with a different solution. What should you remember?',
        choices: [
          'You can always go back and change earlier answers in the series once you see later solutions',
          'These questions are typically locked once answered, so judge each proposed solution on its own',
          'Exactly one solution in the series is always correct',
          'They are practice questions and are not scored',
        ],
        answer: 1,
        explanation: 'Yes/No "series" questions are usually locked after you answer, so later options can\'t be used to revise earlier ones. More than one solution (or none) may meet the goal, so judge each one independently against all requirements. They are scored.',
      },
      {
        id: 'pbi-24-q5', type: 'multi', concept: 'exam-logistics',
        prompt: 'You will take PL-300 **online** from home on your Windows laptop. Which steps reduce the risk of a cancelled session? (Select all that apply.)',
        choices: [
          'Run the Pearson VUE system test on the same computer and network a few days before',
          'Start check-in about 30 minutes before the appointment',
          'Keep a second monitor connected so you can view notes',
          'Clear your desk, keep your phone out of reach, and make sure no one will enter the room',
        ],
        answers: [0, 1, 3],
        explanation: 'The system test catches webcam and network problems early. Early check-in covers ID and room photos. A **second monitor is not allowed**, and notes are prohibited. Interruptions or items on the desk can get the exam revoked.',
      },
      {
        id: 'pbi-24-q6', type: 'mcq', concept: 'exam-readiness',
        prompt: 'When are you most likely ready to book the exam?',
        choices: [
          'After finishing the video course once',
          'When you consistently score 80%+ on fresh practice questions (including the Microsoft Learn practice assessment) and have no skill area far below the others',
          'After memorizing a set of exam dumps',
          'When you have read the study guide once',
        ],
        answer: 1,
        explanation: 'Consistent scores on **unseen** questions across all four areas predict readiness. Watching videos is not the same as recall. Dumps break Microsoft\'s exam agreement, can get your certification revoked, are often wrong, and don\'t include the 2026 topics. The study guide tells you **what** to know, not whether you know it.',
      },
    ],
    takeaways: [
      'About 100 minutes, roughly 40–60 questions, scaled score of 700 to pass. Confirm the current numbers on the official page.',
      'Case studies and Yes/No series can\'t be revisited after you leave them. Everything else can be marked for review.',
      'No penalty for guessing: never leave a blank.',
      'Free practice assessment and exam sandbox on Microsoft Learn; free renewal every year in the 6-month window.',
    ],
    tips: [
      'Put two dates in your calendar now: Microsoft practice assessment #1 (week 8) and the renewal window (11 months after you pass).',
      'When two answers both "work," re-read the requirements. The extra constraint (least effort, best practice, least privilege) picks the winner.',
    ],
    reflection: 'Describe your plan for exam day: how you will pace yourself, handle a case study, and use any time left at the end.',
  },
  // ------------------------------------------------------------------
  {
    id: 'pbi-25',
    title: 'Practice exam 1',
    minutes: 70,
    timedMinutes: 50,
    objectives: [
      'Answer 30 exam-style questions weighted like the PL-300 outline in 50 minutes',
      'Work through a multi-question case study',
      'Read DAX and M code and predict what it returns',
      'Use the explanations to find which PL-300 skills need more work',
    ],
    body: `
## Instructions

This is a **timed practice exam**: 30 questions in **50 minutes**, the same pace as the real exam (~1.5–1.7 min per question).

| Area | Questions | Real exam weight |
|---|---|---|
| Prepare the data | 8 | 25–30% |
| Model the data | 8 | 25–30% |
| Visualize and analyze | 8 | 25–30% |
| Manage and secure | 6 | 15–20% |

- Questions **include a 4-question case study** about *Lakeshore Health*, a Chicago hospital network. Each case-study question repeats the scenario, so you can answer it on its own.
- "Select all that apply" questions are graded all-or-nothing here; the real exam may give partial credit.
- **Rate your confidence honestly.** A wrong answer you were "sure" about is the most important thing to review.
- No Power BI Desktop and no notes. Simulate the exam.

### After you finish

1. Read **every** explanation, including for questions you got right. Each one names the PL-300 skill and explains why the other options are wrong.
2. Open the **Mistake journal** and write one sentence per miss about *why* the right answer is right.
3. Re-study the matching lesson (see the skill checklist in pbi-27), then take **Practice exam 2** (pbi-26) a few days later.

Start with the three warm-up questions in Practice, then begin the timed quiz.
`,
    resources: [
      studyGuide,
      msSearch('PL-300 practice assessment', 'PL-300 free practice assessment'),
      yt('PL-300 practice questions explained', 'PL-300 practice questions explained'),
    ],
    practice: [
      {
        id: 'pbi-25-p1', type: 'mcq', concept: 'prepare-load-settings',
        prompt: 'You have a staging query **SalesRaw** that is only used as the source for two other queries. You need to keep it out of the model to reduce model size. What should you do?',
        choices: ['Delete SalesRaw', 'Clear **Enable load** for SalesRaw', 'Hide SalesRaw in report view', 'Set SalesRaw to DirectQuery'],
        answer: 1,
        hint: 'Right-click the query in the Queries pane.',
        explanation: '**Prepare: configure data loading for queries.** Clearing *Enable load* keeps the query as a Power Query source but doesn\'t load it into the model. Deleting it breaks the queries that reference it. Hiding it still loads the data (same size). DirectQuery changes the storage mode, not whether the table exists.',
      },
      {
        id: 'pbi-25-p2', type: 'mcq', concept: 'model-measures',
        prompt: 'You need **Total Charges** to respond to every slicer and filter on the page. What should you create?',
        choices: ['A calculated column `= encounters[total_charge]`', 'A measure `Total Charges = SUM(encounters[total_charge])`', 'A calculated table', 'A Power Query custom column'],
        answer: 1,
        explanation: '**Model: create single aggregation measures.** Measures are evaluated in the current filter context. A calculated column only copies a row-level value, and calculated tables and Power Query columns are computed at refresh, not at query time.',
      },
      {
        id: 'pbi-25-p3', type: 'mcq', concept: 'manage-workspace-roles',
        prompt: 'Which workspace role gives the **least** privilege that still lets a user view content and interact with reports, without editing?',
        choices: ['Admin', 'Member', 'Contributor', 'Viewer'],
        answer: 3,
        explanation: '**Manage: assign workspace roles.** Viewer can view and interact only. Contributor can create and edit content. Member can also share and manage the app. Admin can do everything, including deleting the workspace.',
      },
    ],
    quiz: [
      // ---------------- Prepare (8) ----------------
      {
        id: 'pbi-25-q1', type: 'mcq', concept: 'prepare-storage-mode',
        prompt: 'A bank\'s fraud team needs a report on a **2-billion-row** transactions table in Azure SQL Database. Visuals must reflect new transactions **within minutes**, and the data cannot be copied into the Power BI model for compliance reasons. Which connectivity mode should you use?',
        choices: ['Import', 'DirectQuery', 'Dual', 'Import with incremental refresh'],
        answer: 1,
        explanation: '**Prepare: choose between DirectQuery and Import.** DirectQuery sends queries to the source at view time, so data is current and isn\'t stored in the model. **Import** copies data and is only as fresh as the last refresh, which also breaks the compliance rule. **Incremental refresh** is still Import, so it has the same problem. **Dual** is meant for dimension tables in composite models, not for a huge fact table that must stay at the source.',
      },
      {
        id: 'pbi-25-q2', type: 'mcq', concept: 'prepare-reference-duplicate',
        prompt: 'The query **EncountersClean** has 12 cleaning steps. You need two new queries: an **Inpatient** fact table and a **Diagnosis** dimension. Any cleaning step added to EncountersClean later must automatically apply to both. What should you do?',
        choices: [
          'Duplicate EncountersClean twice and add the filter/group steps',
          'Reference EncountersClean twice and add the filter/group steps',
          'Append EncountersClean to itself',
          'Copy the M code from the Advanced Editor into two blank queries',
        ],
        answer: 1,
        explanation: '**Prepare: identify when to use reference or duplicate queries and the resulting impact.** A **Reference** query starts from the *output* of EncountersClean, so later changes flow through. **Duplicate** and copying the M code both create independent copies of the steps, so later changes are **not** inherited. Append stacks rows and would double the data.',
      },
      {
        id: 'pbi-25-q3', type: 'multi', concept: 'prepare-profiling',
        prompt: 'You turn on **Column quality**, **Column distribution** and **Column profile** in the Power Query Editor (View tab). Which statements are true? (Select all that apply.)',
        choices: [
          'By default, profiling is based on the top 1,000 rows',
          'You can switch profiling to the entire data set from the status bar',
          'Column quality shows the percentage of Valid, Error and Empty values',
          'Turning on Column quality automatically removes error rows',
          'Profiling tools are available only in the Power BI Service',
        ],
        answers: [0, 1, 2],
        explanation: '**Prepare: evaluate data, including data statistics and column properties.** Profiling uses the **top 1,000 rows** by default; click "Column profiling based on top 1000 rows" in the status bar to switch to the entire data set. Column quality shows Valid/Error/Empty percentages. Profiling only **shows** information and never changes data (you would use Remove Errors). It is available in Power BI Desktop\'s Power Query Editor, not only in the Service.',
      },
      {
        id: 'pbi-25-q4', type: 'mcq', concept: 'prepare-unpivot',
        prompt: 'A finance budget sheet has columns **Department, Jan, Feb, …, Dec**. Next year, columns for the new months will be added with different names (e.g. "Jan-27"). You need a table with Department, Month and Amount that keeps working when month columns change. What should you do?',
        choices: [
          'Select the month columns → Unpivot Only Selected Columns',
          'Select Department → Unpivot Other Columns',
          'Transpose the table',
          'Select the month columns → Pivot Column',
        ],
        answer: 1,
        explanation: '**Prepare: pivot, unpivot, and transpose data.** Unpivot **Other** Columns lists only the columns to *keep* (Department), so any new month columns are unpivoted automatically. *Unpivot Only Selected Columns* hard-codes the selected month names, so new ones would be missed. Transpose swaps rows and columns and doesn\'t produce Month/Amount pairs. Pivot does the opposite of what you need.',
      },
      {
        id: 'pbi-25-q5', type: 'mcq', concept: 'prepare-merge',
        prompt: 'You need a list of **accounts that have no transactions**. In Power Query, you merge **accounts** (first table) with **transactions** on account_id. Which join kind should you use?',
        choices: ['Inner', 'Left outer', 'Left anti', 'Right anti'],
        answer: 2,
        explanation: '**Prepare: merge and append queries.** **Left anti** keeps rows from the first table (accounts) with **no match** in the second, which is exactly "accounts without transactions" (like SQL `LEFT JOIN … WHERE t.account_id IS NULL`). Inner keeps only matches. Left outer keeps all accounts, matched or not. Right anti returns transactions without an account, the opposite direction.',
      },
      {
        id: 'pbi-25-q6', type: 'mcq', concept: 'prepare-group-by',
        prompt: `What does this Power Query step return?

\`\`\`m
Grouped = Table.Group(
    Filtered,
    {"plan"},
    {{"Users", each Table.RowCount(_), Int64.Type},
     {"Avg MRR", each List.Average([mrr]), type number}}
)
\`\`\``,
        choices: [
          'One row per subscription with two new columns added',
          'One row per plan, with the number of rows and the average mrr for that plan',
          'A single row with the total row count and overall average mrr',
          'One row per plan, with the distinct count of users and the sum of mrr',
        ],
        answer: 1,
        explanation: '**Prepare: group and aggregate rows.** `Table.Group` with key `{"plan"}` returns **one row per plan**. `Table.RowCount(_)` counts the rows in each group, and `List.Average([mrr])` averages that group\'s mrr. It does not keep the original rows (unlike a calculated column). A single total row would need no group key. RowCount counts **rows**, not distinct users, and Average is not Sum. This is the M version of SQL `GROUP BY plan` with `COUNT(*)` and `AVG(mrr)`.',
      },
      {
        id: 'pbi-25-q7', type: 'mcq', concept: 'prepare-parameters',
        prompt: 'Your report connects to a **development** SQL server. After publishing, the semantic model must point to the **production** server, and you want to switch servers without editing M code. What should you do?',
        choices: [
          'Create a parameter for the server name, use it in the Source step, and change its value in the semantic model settings after publishing',
          'Duplicate every query and change the server in the copies',
          'Switch the queries to DirectQuery',
          'Change the privacy level of the data source to Organizational',
        ],
        answer: 0,
        explanation: '**Prepare: create and modify parameters.** A text parameter (e.g. `ServerName`) used in `Sql.Database(ServerName, …)` can be changed in Desktop (**Home → Transform data → Edit parameters**) or in the Service under the semantic model\'s **Settings → Parameters**. Duplicating queries doubles maintenance. Storage mode and privacy level have nothing to do with which server you connect to.',
      },
      {
        id: 'pbi-25-q8', type: 'mcq', concept: 'prepare-combine-files',
        prompt: `**Case study: Lakeshore Health.** Lakeshore Health is a Chicago hospital network with six hospitals. Each hospital uploads a monthly **CSV** of encounters with identical columns to one **SharePoint Online** folder. An on-premises SQL Server in the Chicago data center holds provider and patient data. Executives want one Power BI report with all hospitals, refreshed daily, where hospital managers see only their own hospital.

You need to load all the monthly CSV files as a single encounters table that automatically includes new files. What should you do?`,
        choices: [
          'Use the SharePoint folder connector, filter to the encounters folder, and Combine Files',
          'Import each CSV separately and Merge the queries',
          'Connect to each CSV in DirectQuery mode',
          'Import one CSV and ask hospitals to paste new rows into it',
        ],
        answer: 0,
        explanation: '**Prepare: identify and connect to data sources; append queries.** The **SharePoint folder** connector with **Combine Files** builds a helper function and appends every file with the same schema, including files added later. **Merge** is a join (adds columns), not a stack of rows, and separate queries don\'t pick up new files. CSV files don\'t support DirectQuery. Manual pasting doesn\'t scale and isn\'t reproducible.',
      },
      // ---------------- Model (8) ----------------
      {
        id: 'pbi-25-q9', type: 'mcq', concept: 'model-role-playing',
        prompt: `**Case study: Lakeshore Health.** Lakeshore Health is a Chicago hospital network. Its model has an **Encounters** fact table with **AdmitDate** and **DischargeDate**, and one **Date** table. The relationship Date[Date] → Encounters[AdmitDate] is active; Date[Date] → Encounters[DischargeDate] exists but is **inactive**. Finance needs a measure for total charges by **discharge** date, while keeping the Date table as the single date dimension.

Which measure should you create?`,
        choices: [
          "`Charges by Discharge = CALCULATE([Total Charges], USERELATIONSHIP('Date'[Date], Encounters[DischargeDate]))`",
          "`Charges by Discharge = CALCULATE([Total Charges], ALL(Encounters[AdmitDate]))`",
          "`Charges by Discharge = CALCULATE([Total Charges], CROSSFILTER('Date'[Date], Encounters[AdmitDate], BOTH))`",
          "`Charges by Discharge = SUMX(Encounters, Encounters[DischargeDate])`",
        ],
        answer: 0,
        explanation: '**Model: implement role-playing dimensions.** `USERELATIONSHIP` activates the inactive DischargeDate relationship for that calculation only. Removing filters from AdmitDate doesn\'t make the discharge relationship filter anything. `CROSSFILTER` changes direction on the *existing* active relationship and doesn\'t switch to DischargeDate. `SUMX` over a date column adds up date serial numbers, which is meaningless. (Another valid design is a second "Discharge Date" table, but the requirement says to keep one Date table.)',
      },
      {
        id: 'pbi-25-q10', type: 'mcq', concept: 'model-calculate',
        prompt: `A table visual has **encounters[encounter_type]** on rows and this measure:

\`\`\`dax
Inpatient Share =
DIVIDE(
    CALCULATE(COUNTROWS(encounters), encounters[encounter_type] = "Inpatient"),
    COUNTROWS(encounters)
)
\`\`\`

What does the **Emergency** row show?`,
        choices: [
          '0, because Emergency encounters are not Inpatient',
          'Blank, because the filters conflict',
          'The number of Inpatient encounters divided by the number of Emergency encounters',
          'The share of all encounters that are Inpatient (the same value on every row)',
        ],
        answer: 2,
        explanation: '**Model: use CALCULATE to manipulate filters.** A boolean filter argument in CALCULATE **replaces** the existing filter on that column. In the Emergency row, the numerator\'s `encounter_type = "Emergency"` filter is overwritten by `"Inpatient"`, so it returns **all Inpatient encounters**. The denominator still sees only Emergency, so you get Inpatient ÷ Emergency, which can even exceed 100%. It isn\'t 0 or blank, because CALCULATE overrides the filter instead of intersecting it (that would need `KEEPFILTERS`). It isn\'t the overall share, because the denominator is still filtered to Emergency.',
      },
      {
        id: 'pbi-25-q11', type: 'mcq', concept: 'model-relationships',
        prompt: 'Your model is **providers → encounters ← patients** (both one-to-many, single cross-filter direction). A table visual shows providers[specialty] with `Patients = COUNTROWS(patients)`. Every specialty shows the **same** number, the total number of patients. What is the cause?',
        choices: [
          'The relationship cardinality should be one-to-one',
          'Filters flow from providers to encounters, but not from encounters on to patients, because of single cross-filter direction',
          'The patients table is not marked as a date table',
          'COUNTROWS ignores all filters',
        ],
        answer: 1,
        explanation: '**Model: define a relationship\'s cardinality and cross-filter direction.** With single direction, filters flow from the "one" side to the "many" side: providers filters encounters, but encounters doesn\'t filter patients. So patients is unfiltered and every row shows the total. The cardinalities are correct (one-to-many), and date tables are unrelated. COUNTROWS **does** respect filters that reach its table. The best-practice fix is a measure on the fact table, e.g. `DISTINCTCOUNT(encounters[patient_id])`, rather than making the relationship bidirectional.',
      },
      {
        id: 'pbi-25-q12', type: 'multi', concept: 'model-date-table',
        prompt: 'You want to use **Mark as date table** on your Date table. Which conditions must the date column meet? (Select all that apply.)',
        choices: [
          'It contains unique values',
          'It contains no blank values',
          'It has no missing dates between the first and last date',
          'It must start on January 1',
          'It must be created with CALENDARAUTO()',
        ],
        answers: [0, 1, 2],
        explanation: '**Model: create a common date table.** Power BI checks that the column is **unique, non-blank and contiguous**. Covering full years (starting January 1) is a best practice for time intelligence, but it isn\'t a validation rule. The table can come from CALENDAR, CALENDARAUTO, Power Query or the source database, so CALENDARAUTO isn\'t required.',
      },
      {
        id: 'pbi-25-q13', type: 'mcq', concept: 'model-semi-additive',
        prompt: 'A **daily account balance** table has one row per account per business day (no rows on weekends). A matrix by quarter must show the **closing balance** (the balance on the last day that has data), not the sum of daily balances. Some quarters end on a weekend. Which measure is correct?',
        choices: [
          "`Closing = SUM(Balances[balance])`",
          "`Closing = CALCULATE(SUM(Balances[balance]), LASTDATE('Date'[Date]))`",
          "`Closing = CALCULATE(SUM(Balances[balance]), LASTNONBLANK('Date'[Date], CALCULATE(SUM(Balances[balance]))))`",
          "`Closing = AVERAGE(Balances[balance])`",
        ],
        answer: 2,
        explanation: '**Model: create semi-additive measures.** Balances can be added across accounts but **not over time**. `LASTNONBLANK` finds the last date in the period **that has a balance**, so quarters ending on a weekend still return a value. `LASTDATE` picks the calendar\'s last day, which can be a Saturday with no rows, so the result is **blank**. SUM adds every day\'s balance (wildly too high). AVERAGE gives an average balance, not the closing balance.',
      },
      {
        id: 'pbi-25-q14', type: 'mcq', concept: 'model-calculated-columns',
        prompt: 'Analysts need a slicer with patient **age bands** ("0–17", "18–39", "40–64", "65+") based on each patient\'s age. The bands never change between refreshes. What should you create?',
        choices: [
          'A measure that returns the band',
          'A calculated column on the patients table (or a custom column in Power Query)',
          'A visual calculation',
          'A calculation group',
        ],
        answer: 1,
        explanation: '**Model: create calculated tables or columns.** A slicer needs a **column**. A row-level attribute that is fixed between refreshes belongs in a calculated column, or better upstream in Power Query. **Measures** can\'t be placed in a slicer as categories. **Visual calculations** only exist inside one visual. **Calculation groups** modify measures (like YTD or PY), not row attributes.',
      },
      {
        id: 'pbi-25-q15', type: 'multi', concept: 'model-performance',
        prompt: 'Your Import model is too large and slow. Which actions **reduce model size**? (Select all that apply.)',
        choices: [
          'Remove columns that no visual, relationship or measure uses',
          'Split a DateTime column into separate Date and Time columns (or drop the time if it isn\'t needed)',
          'Turn off Auto date/time in Options',
          'Set every relationship to bidirectional',
          'Convert measures into calculated columns',
        ],
        answers: [0, 1, 2],
        explanation: '**Model: optimize model performance (remove unnecessary rows and columns, reduce granularity).** Fewer columns means less memory. Splitting DateTime lowers **cardinality**, which compresses much better. Auto date/time creates a hidden date table for every date column. Bidirectional relationships don\'t shrink the model and can slow queries. Calculated columns are **stored**, so converting measures to columns makes the model larger.',
      },
      {
        id: 'pbi-25-q16', type: 'mcq', concept: 'model-calculate',
        prompt: `A table visual has **providers[specialty]** on rows, and a slicer is set to **providers[city] = "Chicago"**. The measure is:

\`\`\`dax
% of Charges =
DIVIDE([Total Charges], CALCULATE([Total Charges], ALL(providers[specialty])))
\`\`\`

What is the denominator on each row?`,
        choices: [
          'Total charges for all cities and all specialties',
          'Total charges for Chicago providers, across all specialties',
          'Total charges for that specialty in Chicago',
          'Total charges for that specialty across all cities',
        ],
        answer: 1,
        explanation: '**Model: use CALCULATE to manipulate filters.** `ALL(providers[specialty])` removes only the **specialty** filter. The slicer\'s **city** filter is still applied, so the denominator is the Chicago total, and the rows add up to 100% of Chicago. Removing every filter would need `ALL(providers)` or `REMOVEFILTERS(providers)`. Keeping the specialty filter would make the denominator equal the numerator (100% everywhere).',
      },
      // ---------------- Visualize and analyze (8) ----------------
      {
        id: 'pbi-25-q17', type: 'mcq', concept: 'visualize-drillthrough',
        prompt: `**Case study: Lakeshore Health.** Lakeshore Health is a Chicago hospital network with six hospitals. Executives use a summary page with several visuals that show hospitals. They want to **right-click any hospital** in those visuals and open a detail page filtered to that hospital, with a way back to the summary.

What should you configure?`,
        choices: [
          'A drillthrough page with Hospital in the drillthrough well (Power BI adds a Back button)',
          'A bookmark for each of the six hospitals',
          'A report-page tooltip',
          'Drill down on a Hospital → Department hierarchy',
        ],
        answer: 0,
        explanation: '**Visualize: configure drillthrough navigation.** Adding Hospital to the target page\'s **Drill through** well lets users right-click any visual that uses Hospital → Drill through, and the page opens filtered to it. Power BI adds a back button automatically. Bookmarks would need one per hospital and break when hospitals change. Tooltips show on hover and don\'t navigate. Drill down stays inside the same visual.',
      },
      {
        id: 'pbi-25-q18', type: 'mcq', concept: 'visualize-bookmarks',
        prompt: 'On one report page, users must be able to switch between a **chart view** and a **table view** of the same data by clicking two buttons, without changing their slicer selections. What should you do?',
        choices: [
          'Create two pages and use page navigation buttons',
          'Stack both visuals, hide one in the Selection pane, create two bookmarks with the **Data** option cleared, and link each button to a bookmark',
          'Use Edit interactions to set the table to None',
          'Use a drillthrough page for the table',
        ],
        answer: 1,
        explanation: '**Visualize: configure bookmarks; group and layer visuals with the Selection pane.** Bookmarks store which visuals are visible. Clearing the **Data** option stops the bookmark from resetting filters and slicers, so selections are kept. Two pages would duplicate the work, and slicers would need syncing. Edit interactions controls cross-filtering, not visibility. Drillthrough is for focusing on one item.',
      },
      {
        id: 'pbi-25-q19', type: 'mcq', concept: 'visualize-sync-slicers',
        prompt: 'A **Year** slicer on page 1 must also filter pages 2 and 3, and should appear only on page 1. What should you use?',
        choices: [
          'The Sync slicers pane (View → Sync slicers), with sync checked for pages 1–3 and visible checked only for page 1',
          'A report-level filter on Year',
          'Copy the slicer to each page and hide it with a bookmark',
          'Edit interactions',
        ],
        answer: 0,
        explanation: '**Visualize: configure sync slicers.** The Sync slicers pane controls **sync** (shares the selection) and **visible** (shows the slicer) separately for each page. A report-level filter lives in the filter pane, not on the canvas as a slicer, which isn\'t what was asked. Copying slicers without syncing them gives each page its own selection. Edit interactions works only within one page.',
      },
      {
        id: 'pbi-25-q20', type: 'mcq', concept: 'visualize-interactions',
        prompt: 'When users click a bar in the **Charges by Department** chart, the **Total Charges** card on the same page changes. The card must always show the overall total for the page\'s slicers. What should you do?',
        choices: [
          'Select the chart, choose Format → Edit interactions, and set the card\'s interaction to None',
          'Lock the card in the Selection pane',
          'Change the card\'s measure to use ALL()',
          'Turn on Sync slicers for the card',
        ],
        answer: 0,
        explanation: '**Visualize: edit and configure interactions between visuals.** With the **source** visual (the chart) selected, Edit interactions shows filter/highlight/none icons on the other visuals. Choose **None** on the card. Locking a visual in the Selection pane doesn\'t affect filtering. ALL() would also ignore the **slicers**, which breaks the requirement. Sync slicers applies only to slicers.',
      },
      {
        id: 'pbi-25-q21', type: 'mcq', concept: 'visualize-paginated',
        prompt: 'A bank must produce **printable monthly statements** for 40,000 customers. Each statement must fit an exact page layout, and the transaction table must continue across as many pages as needed. Which should you use?',
        choices: [
          'A Power BI report page with a table visual',
          'A paginated report built in Power BI Report Builder',
          'A dashboard with pinned tiles',
          'Analyze in Excel',
        ],
        answer: 1,
        explanation: '**Visualize: choose when to use a paginated report.** Paginated reports (.rdl, built in **Power BI Report Builder**) are pixel-perfect and print-ready, and tables grow across pages. They are ideal for statements, invoices and regulatory reports. An interactive report page scrolls inside the visual and doesn\'t paginate for printing. Dashboards are single-screen tile summaries. Analyze in Excel is for ad hoc pivoting, not formatted output.',
      },
      {
        id: 'pbi-25-q22', type: 'mcq', concept: 'visualize-ai-visuals',
        prompt: 'A care-quality team asks: "Which factors make a **30-day readmission** more likely (age band, diagnosis, length of stay, insurance)?" They want a ranked list of factors without writing code. Which visual should you use?',
        choices: ['Key influencers', 'Decomposition tree', 'Q&A visual', 'Gauge'],
        answer: 0,
        explanation: '**Visualize: use the AI visuals.** **Key influencers** analyzes which factors change the likelihood of an outcome (readmitted = 1) and ranks them, e.g. "when diagnosis is CHF, readmission is 2.1× more likely". The **decomposition tree** breaks a measure down by dimensions you choose and is good for root-cause drilling, but it doesn\'t rank influencers statistically. Q&A answers typed questions. A gauge shows one value against a target.',
      },
      {
        id: 'pbi-25-q23', type: 'mcq', concept: 'visualize-tooltips',
        prompt: 'When users hover over a month in a line chart, you want to show a small chart of the **top 5 diagnoses for that month**. What should you do?',
        choices: [
          'Create a new page, turn on **Allow use as tooltip** in its page information, set the canvas to tooltip size, build the visual, then set the line chart\'s tooltip to that report page',
          'Add the diagnosis field to the line chart\'s Tooltips well',
          'Create a drillthrough page',
          'Use a bookmark that shows a hidden chart',
        ],
        answer: 0,
        explanation: '**Visualize: create custom tooltips.** A **report-page tooltip** can contain any visual and is automatically filtered to the hovered data point. Adding a field to the Tooltips well only shows a value, not a top-5 chart. Drillthrough needs a right-click and moves to another page. Bookmarks need a click and don\'t filter by the hovered point.',
      },
      {
        id: 'pbi-25-q24', type: 'multi', concept: 'visualize-accessibility',
        prompt: 'You must make a patient-experience report more **accessible**. Which actions help? (Select all that apply.)',
        choices: [
          'Add alt text to visuals describing the key insight',
          'Set a logical tab order in the Selection pane',
          'Use color plus a second cue (labels, icons or patterns), with sufficient contrast',
          'Add decorative images to every page to guide the eye',
          'Turn off visual titles to reduce clutter',
        ],
        answers: [0, 1, 2],
        explanation: '**Visualize: design reports for accessibility and usability.** Screen readers read **alt text**. Keyboard users follow the **tab order** (set in the Selection pane). **Not relying on color alone** helps color-blind users. Decorative images add noise and screen-reader clutter unless hidden from tab order. Titles give essential context to all users, including screen readers.',
      },
      // ---------------- Manage and secure (6) ----------------
      {
        id: 'pbi-25-q25', type: 'mcq', concept: 'manage-gateway',
        prompt: `**Case study: Lakeshore Health.** Lakeshore Health is a Chicago hospital network. The published semantic model combines CSV files in **SharePoint Online** with provider and patient tables from a **SQL Server in the Chicago data center (on-premises)**. Scheduled refresh in the Power BI Service fails with a data source credentials/connection error for the SQL Server source only.

What should you do so the model refreshes daily?`,
        choices: [
          'Install an on-premises data gateway (standard mode), add the SQL Server data source to it, and map the semantic model to the gateway',
          'Install a gateway for SharePoint Online too',
          'Switch the SQL Server tables to DirectQuery; no gateway is needed then',
          'Increase the refresh frequency to 8 times per day',
        ],
        answer: 0,
        explanation: '**Manage: identify when a gateway is required.** The Service runs in the cloud and can\'t reach an on-premises SQL Server without an **on-premises data gateway**. Standard mode supports scheduled refresh for shared models. SharePoint Online is a cloud source and doesn\'t need a gateway. DirectQuery to an on-premises source **also** needs a gateway. Changing the frequency doesn\'t fix connectivity.',
      },
      {
        id: 'pbi-25-q26', type: 'mcq', concept: 'manage-workspace-roles',
        prompt: 'A new analyst must be able to **publish and edit** reports in a workspace, but must **not** add people to the workspace or manage permissions. Following least privilege, which role should you assign?',
        choices: ['Viewer', 'Contributor', 'Member', 'Admin'],
        answer: 1,
        explanation: '**Manage: assign workspace roles.** **Contributor** can create, edit and delete content (publish reports), but can\'t add users or share items. Viewer can\'t edit. Member can add Members/Contributors/Viewers and publish the app, which is too much. Admin has full control, including deleting the workspace.',
      },
      {
        id: 'pbi-25-q27', type: 'mcq', concept: 'manage-rls',
        prompt: `**Case study: Lakeshore Health.** Lakeshore Health is a Chicago hospital network. You created an RLS role **HospitalManager** with a filter on the Hospital table and assigned each manager to it in the Service. Hospital managers are **Members** of the workspace, and they report seeing **all** hospitals.

What should you do?`,
        choices: [
          'Change the managers\' workspace role to Viewer (or share the app/report with them instead of giving a workspace role)',
          'Change the role\'s DAX filter to use ALL(Hospital)',
          'Turn on bidirectional filtering on every relationship',
          'Re-publish the report from Power BI Desktop',
        ],
        answer: 0,
        explanation: '**Manage: implement row-level security roles; configure RLS group membership.** RLS applies only to users with **Viewer** permission (or content shared through an app/link). Workspace **Admins, Members and Contributors** have edit rights on the model, so RLS doesn\'t filter their view. `ALL()` would remove filtering, the opposite of what you want. Bidirectional relationships don\'t fix a permissions issue. Re-publishing changes nothing about roles.',
      },
      {
        id: 'pbi-25-q28', type: 'mcq', concept: 'manage-rls',
        prompt: 'A **Regions** table has columns Region and ManagerEmail. Each regional manager should see only their region\'s rows, and you want **one** role instead of one role per region. Which DAX filter should the role use on the Regions table?',
        choices: [
          "`[ManagerEmail] = USERPRINCIPALNAME()`",
          "`[Region] = \"West\"`",
          "`[ManagerEmail] = \"*\"`",
          "`USERELATIONSHIP(Regions[Region], Sales[Region])`",
        ],
        answer: 0,
        explanation: '**Manage: implement row-level security roles (dynamic RLS).** `USERPRINCIPALNAME()` returns the signed-in user\'s UPN (usually their email), so one role filters each manager to their own rows, and the filter flows from Regions to the fact tables. A hard-coded "West" is static RLS and would need one role per region. `"*"` is a literal string, not a wildcard. `USERELATIONSHIP` is a CALCULATE modifier and can\'t be a security filter.',
      },
      {
        id: 'pbi-25-q29', type: 'multi', concept: 'manage-alerts',
        prompt: 'You want to receive an email when the **daily fraud-flag count** goes above 50, using Power BI data alerts on a **dashboard**. Which dashboard tile types support data alerts? (Select all that apply.)',
        choices: ['Card', 'KPI', 'Gauge', 'Table', 'Map'],
        answers: [0, 1, 2],
        explanation: '**Manage: configure subscriptions and data alerts.** Classic data alerts work on dashboard tiles that show a **single number**: cards, KPIs and gauges. Tables and maps show many values, so there\'s no single threshold to compare. (A **subscription** emails a snapshot on a schedule. It doesn\'t trigger on a threshold.)',
      },
      {
        id: 'pbi-25-q30', type: 'mcq', concept: 'manage-endorsement',
        prompt: 'Your organization wants one **official** patient-encounters semantic model that analysts across departments recognize as the authoritative source. Only data governance reviewers should be able to apply this designation. What should you do?',
        choices: [
          'Promote the semantic model',
          'Certify the semantic model (by a reviewer authorized in the admin settings)',
          'Apply a "Confidential" sensitivity label',
          'Add the semantic model to a workspace app',
        ],
        answer: 1,
        explanation: '**Manage: promote or certify Power BI content.** **Certified** is the highest endorsement, and only reviewers authorized by a Power BI/Fabric admin can apply it. **Promoted** can be set by anyone with write permission, so it signals "ready to use" but isn\'t restricted to reviewers. Sensitivity labels classify and protect data and don\'t mark it as authoritative. An app distributes content but doesn\'t endorse it.',
      },
    ],
    takeaways: [
      'Most wrong options are real features used in the wrong situation. Match each requirement word ("must", "minimize", "only") to a feature.',
      'CALCULATE boolean filters replace filters on the same column; ALL(column) removes only that column\'s filter.',
      'RLS applies to Viewers (and app/share audiences), not to workspace Admins, Members or Contributors.',
      'On-premises sources need a gateway for scheduled refresh; cloud sources like SharePoint Online don\'t.',
    ],
    tips: [
      'Sort your misses by area: if one area is below ~70%, re-study its lessons (see the pbi-27 checklist) before Practice exam 2.',
    ],
    reflection: 'Pick the question you were most confident about but got wrong. Explain what you believed, what is actually true, and how you will recognize that trap next time.',
  },
  // ------------------------------------------------------------------
  {
    id: 'pbi-26',
    title: 'Practice exam 2',
    minutes: 70,
    timedMinutes: 50,
    objectives: [
      'Answer 30 new exam-style questions in 50 minutes, weighted like the PL-300 outline',
      'Handle the 2026 outline additions: Copilot, calculation groups, visual calculations and DAX query view',
      'Work through a fintech case study with security, refresh and distribution requirements',
      'Compare your score by area with Practice exam 1 to see what improved',
    ],
    body: `
## Instructions

Same format as Practice exam 1: **30 questions, 50 minutes**, all new.

| Area | Questions |
|---|---|
| Prepare the data | 8 |
| Model the data | 8 (including calculation groups, visual calculations, DAX query view) |
| Visualize and analyze | 8 (including Copilot) |
| Manage and secure | 6 |

The **case study** is about *Bluebonnet Pay*, a fictional Austin fintech. Its four questions are spread across the exam, and each one restates the scenario.

### About Copilot questions

Copilot in Power BI needs a paid capacity (Fabric F-SKU or Premium), so you may not be able to try it with free Power BI Desktop. The exam tests **what Copilot can do, what it needs, and how you verify its output**, and those questions are answerable from lesson pbi-19.

### After you finish

- Compare each area with Practice exam 1. An area that is still under ~75% is where your remaining study time should go.
- Then go to **pbi-27 (Final review)** and work through its checklist.
`,
    resources: [
      studyGuide,
      msSearch('Copilot Power BI overview requirements', 'Copilot in Power BI requirements'),
      yt('PL-300 calculation groups visual calculations DAX query view', 'Calculation groups, visual calculations and DAX query view'),
    ],
    practice: [
      {
        id: 'pbi-26-p1', type: 'mcq', concept: 'model-calculation-groups',
        prompt: 'Which DAX function, used inside a calculation item, stands for "whatever measure is currently in the visual"?',
        choices: ['`SELECTEDVALUE()`', '`SELECTEDMEASURE()`', '`ISINSCOPE()`', '`CURRENTGROUP()`'],
        answer: 1,
        explanation: '**Model: create calculation groups.** `SELECTEDMEASURE()` is replaced by the measure being evaluated, so one item like `CALCULATE(SELECTEDMEASURE(), DATESYTD(\'Date\'[Date]))` works for every measure. SELECTEDVALUE returns a column\'s single value, ISINSCOPE tests the grouping level, and CURRENTGROUP is used with GROUPBY.',
      },
      {
        id: 'pbi-26-p2', type: 'mcq', concept: 'model-dax-query-view',
        prompt: 'Which statement starts every DAX query that returns a table in DAX query view?',
        choices: ['`SELECT`', '`EVALUATE`', '`RETURN`', '`DEFINE` (on its own)'],
        answer: 1,
        explanation: '**Model: use DAX query view.** A DAX query needs at least one `EVALUATE <table expression>`. `DEFINE` is an optional block before it for query-scoped measures and variables. `RETURN` closes a VAR block inside an expression. SELECT is SQL.',
      },
      {
        id: 'pbi-26-p3', type: 'mcq', concept: 'visualize-copilot',
        prompt: 'Copilot writes a narrative that says "Readmissions rose 18% in Q3." What should you do before sharing the report?',
        choices: [
          'Nothing; Copilot reads the model, so it is always correct',
          'Check the number against a measure or visual you trust (same filters and period), and edit or regenerate the narrative if it differs',
          'Delete the narrative visual; AI output can never be used',
          'Ask Copilot whether it is sure',
        ],
        answer: 1,
        explanation: '**Visualize: create a narrative visual with Copilot.** Copilot output can be wrong or ambiguous (which period? which filter?). Verify it against a trusted measure, then keep, edit or regenerate it. Banning it outright wastes a useful drafting tool, and asking the AI to confirm itself isn\'t verification.',
      },
    ],
    quiz: [
      // ---------------- Prepare (8) ----------------
      {
        id: 'pbi-26-q1', type: 'mcq', concept: 'prepare-privacy-levels',
        prompt: 'A query combines a local Excel file of patient IDs with a **public web API** of drug prices. Refresh fails with a **Formula.Firewall** error saying the query references other queries or steps and may not directly access a data source. What should you do first?',
        choices: [
          'Set the correct privacy level for each data source (e.g. Excel = Private or Organizational, web API = Public) in Data source settings',
          'Switch both sources to DirectQuery',
          'Clear Enable load for the Excel query',
          'Change the data type of the patient ID column to Text',
        ],
        answer: 0,
        explanation: '**Prepare: change data source settings, including credentials and privacy levels.** The firewall stops data from a more private source being sent to another source while their privacy levels are unknown or incompatible. Setting the levels correctly (in **File → Options and settings → Data source settings → Edit permissions**) tells Power Query what it may combine. Excel and web sources don\'t support DirectQuery. Disabling load or changing types doesn\'t affect the firewall. (Ignoring privacy levels is possible, but it risks leaking private data, so it\'s not the first choice.)',
      },
      {
        id: 'pbi-26-q2', type: 'mcq', concept: 'prepare-data-types',
        prompt: 'A CSV from a London clinic has dates like **31/12/2025** (day/month/year). Your Power BI Desktop uses English (United States). Changing the column to Date produces errors for days above 12. What should you do?',
        choices: [
          'Change type → **Using Locale…** → Date with locale English (United Kingdom)',
          'Remove rows with errors',
          'Keep the column as Text',
          'Change the Windows regional settings to UK permanently',
        ],
        answer: 0,
        explanation: '**Prepare: select appropriate column data types.** *Using Locale* tells Power Query how to read the text (dd/MM/yyyy) for that step only, so the conversion is correct on any computer. Removing error rows deletes real data, and the rows that did convert (days 1–12) may be read with day and month swapped. Text breaks date relationships and time intelligence. Changing Windows settings affects only your computer, not the Service or colleagues.',
      },
      {
        id: 'pbi-26-q3', type: 'mcq', concept: 'prepare-semi-structured',
        prompt: 'A payments API returns **JSON**. After connecting, Power Query shows a single **List** of **Record** values. You need one row per payment with columns like id, amount and merchant. What should you do?',
        choices: [
          'Convert the list To Table, then expand the Record column (the ↔ icon) and choose the fields',
          'Transpose the list',
          'Use Unpivot Other Columns',
          'Change the column type to Text',
        ],
        answer: 0,
        explanation: '**Prepare: convert semi-structured data to a table.** **To Table** turns the list into a one-column table of records. **Expand** then turns record fields into columns (nested records or lists can be expanded again). Transpose and Unpivot work on tables that already have columns. Changing the type to Text gives "[Record]" strings.',
      },
      {
        id: 'pbi-26-q4', type: 'mcq', concept: 'prepare-keys',
        prompt: 'After acquiring another clinic group, you **append** two patient tables. Both systems used integer patient_id values starting at 1, so the same id now refers to two different people. You need a key for relationships to the appended encounters table. What should you do?',
        choices: [
          'Add a SourceSystem column to each table before appending, and create a key that combines SourceSystem and patient_id (in both patients and encounters)',
          'Remove duplicates on patient_id',
          'Set the relationship to many-to-many',
          'Use the patient\'s last name as the key',
        ],
        answer: 0,
        explanation: '**Prepare: identify and create appropriate keys for relationships.** A **composite key** such as "A-1001" vs "B-1001" (built the same way in both the dimension and the fact) makes each patient unique. Removing duplicates would **delete** real patients. A many-to-many relationship would mix two people\'s encounters. Names aren\'t unique and can change.',
      },
      {
        id: 'pbi-26-q5', type: 'mcq', concept: 'prepare-data-quality',
        prompt: 'A lab results column contains numbers and the text **"N/A"**. After changing the type to Decimal Number, the N/A cells show **Error**. Analysts want those values treated as missing, without losing the rest of each row. What should you do?',
        choices: [
          'Replace "N/A" with null before the type change (or use Replace Errors with null after it)',
          'Remove rows with errors',
          'Keep the column as Text',
          'Use Keep Errors',
        ],
        answer: 0,
        explanation: '**Prepare: resolve inconsistencies, unexpected or null values, and data quality issues; resolve data import errors.** Replacing N/A with **null** keeps the row and makes the value blank, which DAX aggregations ignore. **Remove Errors** drops the whole row (losing the other columns). Text makes the column impossible to average. **Keep Errors** keeps *only* the error rows, which is useful for investigating but the opposite of what you need.',
      },
      {
        id: 'pbi-26-q6', type: 'mcq', concept: 'prepare-custom-columns',
        prompt: `Your transactions table has an **amount** column (spend is negative, deposits are positive). You add this custom column:

\`\`\`m
= Table.AddColumn(Source, "Flow", each if [amount] < 0 then "Spend" else "Deposit", type text)
\`\`\`

What is **Flow** for a row where amount = **0**?`,
        choices: ['"Spend"', '"Deposit"', 'null', 'Error'],
        answer: 1,
        explanation: '**Prepare: create and transform columns.** `0 < 0` is false, so the `else` branch runs and returns "Deposit". That\'s a boundary bug worth checking in real work: a zero-amount reversal would be labeled Deposit. null would require an explicit `null` branch, and there is no error because 0 is a valid number. (A null amount would also return "Deposit", since `null < 0` evaluates to null, which isn\'t true.)',
      },
      {
        id: 'pbi-26-q7', type: 'mcq', concept: 'prepare-append',
        prompt: 'You append **Claims2025** and **Claims2026**. In 2026, the source system renamed the column **paid_amount** to **PaidAmount**; all other columns match. What is the result of the append?',
        choices: [
          'Power Query matches columns by position, so the values line up correctly',
          'Both paid_amount and PaidAmount appear as separate columns, with nulls where each table had no such column',
          'The append fails with an error',
          'Power Query automatically renames PaidAmount to paid_amount',
        ],
        answer: 1,
        explanation: '**Prepare: merge and append queries.** Append matches columns **by name**. Columns that exist in only one table are kept, and the other table\'s rows get **null**. The fix is to rename the column in one query before appending. It isn\'t positional (unlike SQL `UNION`), there\'s no error, and nothing is renamed automatically.',
      },
      {
        id: 'pbi-26-q8', type: 'mcq', concept: 'prepare-storage-mode',
        prompt: `**Case study: Bluebonnet Pay.** Bluebonnet Pay is an Austin fintech with a payments app. Its **Transactions** fact table (3 billion rows) is in a cloud data warehouse and must stay in **DirectQuery**. The **Customers** and **Region** dimension tables are small. Regional managers must see only their own region. 200 analysts will use the reports through one distribution point. Daily balance history (5 years) is imported and refreshes slowly.

Slicers on Customers are slow, but visuals that combine Customers with Transactions must still return current data. Which storage mode should you set for the **Customers** table?`,
        choices: ['Import', 'DirectQuery', 'Dual', 'Live connection'],
        answer: 2,
        explanation: '**Prepare: choose between DirectQuery and Import (storage modes in composite models).** **Dual** tables act as Import when queried alone (fast slicers) and as DirectQuery when combined with a DirectQuery fact, so the source does the join and results stay current. **Import** dims related to a DQ fact create limited (cross-source-group) relationships, which can be slower and are less efficient. **DirectQuery** keeps slicers slow. "Live connection" is for connecting to a whole published semantic model or Analysis Services, not a table storage mode.',
      },
      // ---------------- Model (8) ----------------
      {
        id: 'pbi-26-q9', type: 'mcq', concept: 'model-calculation-groups',
        prompt: 'A product analytics model has 15 measures (Active Users, Revenue, Conversion, …). Stakeholders want **Current, YTD, Prior Year and YoY %** for each one. You need to **minimize the number of measures** to maintain. What should you create?',
        choices: [
          'A calculation group named Time Intelligence with four calculation items that use SELECTEDMEASURE()',
          '60 measures (15 × 4)',
          'A calculated column for each period',
          'Four bookmarks',
        ],
        answer: 0,
        explanation: '**Model: create calculation groups.** One calculation group with four items applies to **all** measures: `SELECTEDMEASURE()` is replaced by whichever measure is in the visual. Writing 60 measures is exactly what you were asked to avoid. Calculated columns are row-level and can\'t do time intelligence over filter context. Bookmarks save view state and don\'t calculate anything. Note: creating a calculation group turns on **Discourage implicit measures**, so you must use explicit measures.',
      },
      {
        id: 'pbi-26-q10', type: 'mcq', concept: 'model-calculation-groups',
        prompt: `A calculation group has this item:

\`\`\`dax
PY = CALCULATE(SELECTEDMEASURE(), SAMEPERIODLASTYEAR('Date'[Date]))
\`\`\`

A matrix shows **Date[Year]** on rows, the measure **[Revenue]** in values, and the calculation group column filtered to **PY**. What does the 2026 row show?`,
        choices: [
          'Revenue for 2026',
          'Revenue for 2025',
          'The difference between 2026 and 2025 revenue',
          'An error, because SELECTEDMEASURE needs a measure name argument',
        ],
        answer: 1,
        explanation: '**Model: create calculation groups; implement time intelligence measures.** SELECTEDMEASURE() becomes [Revenue], and SAMEPERIODLASTYEAR shifts the 2026 filter back one year, giving **2025 revenue**. "Revenue for 2026" ignores the item. A difference would need a separate YoY item (`SELECTEDMEASURE() - CALCULATE(SELECTEDMEASURE(), SAMEPERIODLASTYEAR(…))`). SELECTEDMEASURE takes **no** arguments. This needs a marked date table with contiguous dates.',
      },
      {
        id: 'pbi-26-q11', type: 'multi', concept: 'model-visual-calculations',
        prompt: 'Which statements about **visual calculations** are true? (Select all that apply.)',
        choices: [
          'They are defined on a specific visual and are calculated on the data in that visual',
          'They can use functions such as RUNNINGSUM, MOVINGAVERAGE and PREVIOUS',
          'They are stored in the semantic model and can be reused in any other visual',
          'They can reference fields and measures that are in the visual',
          'They replace the need for a semantic model',
        ],
        answers: [0, 1, 3],
        explanation: '**Model: create visual calculations by using DAX.** Visual calculations live **in the visual** (New calculation on the visual) and operate on the visual\'s matrix of data, with helpers like RUNNINGSUM, MOVINGAVERAGE, PREVIOUS, FIRST and COLLAPSE. They are **not** model measures, so they can\'t be reused in other visuals, and they don\'t replace a well-designed semantic model; they simplify "relative to the visual" math such as running totals and percent of parent.',
      },
      {
        id: 'pbi-26-q12', type: 'mcq', concept: 'model-visual-calculations',
        prompt: `A matrix has **Month** (January–December 2025) on rows and the measure **[New Users]**. You add the visual calculation:

\`\`\`dax
Cumulative Users = RUNNINGSUM([New Users])
\`\`\`

What does the **March** row show?`,
        choices: [
          'New users in March only',
          'New users in January + February + March',
          'New users for all of 2025',
          'The average of January to March',
        ],
        answer: 1,
        explanation: '**Model: create visual calculations by using DAX.** RUNNINGSUM adds the current row to all previous rows along the visual\'s axis (rows by default), so March = Jan + Feb + Mar. March alone is the base measure, the full year is the grand total, and an average would be MOVINGAVERAGE. In a model measure you would need a date table plus `DATESYTD` or a FILTER pattern; the visual calculation needs neither.',
      },
      {
        id: 'pbi-26-q13', type: 'mcq', concept: 'model-dax-query-view',
        prompt: 'You wrote a new measure **[Approval Rate]** and want to quickly check its value **by year** as a table of results, without building a visual. What should you do?',
        choices: [
          "In DAX query view, run `EVALUATE SUMMARIZECOLUMNS('Date'[Year], \"Approval Rate\", [Approval Rate])`",
          'Create a calculated column with the measure in the Date table',
          'Open Performance Analyzer and click Start recording',
          'Open Power Query and add a custom column',
        ],
        answer: 0,
        explanation: '**Model: use DAX query view.** DAX query view runs `EVALUATE` queries against the model and shows a results grid. SUMMARIZECOLUMNS groups by Year and evaluates the measure for each year. A calculated column would store the measure\'s value for each row of the Date table (wrong grain and adds model size). Performance Analyzer records timings of **visuals** that already exist. Power Query can\'t see DAX measures.',
      },
      {
        id: 'pbi-26-q14', type: 'mcq', concept: 'model-calculate',
        prompt: `A table visual shows **subscriptions[plan]** (Basic, Pro, Team) on rows with:

\`\`\`dax
Pro MRR = CALCULATE([Total MRR], KEEPFILTERS(subscriptions[plan] = "Pro"))
\`\`\`

What does the **Basic** row show?`,
        choices: [
          'Pro MRR (the same value as the Pro row)',
          'Blank',
          'Basic MRR',
          'Total MRR for all plans',
        ],
        answer: 1,
        explanation: '**Model: use CALCULATE to manipulate filters.** **KEEPFILTERS** intersects the new filter with the existing one: plan = Basic AND plan = Pro → no rows → **blank**. Without KEEPFILTERS, the "Pro" filter would **replace** the row\'s Basic filter, and every row would show Pro MRR. Basic MRR would need no filter argument, and the total for all plans would need ALL/REMOVEFILTERS.',
      },
      {
        id: 'pbi-26-q15', type: 'mcq', concept: 'model-time-intelligence',
        prompt: `A matrix shows **Date[Year]** and **Date[Month]** on rows with:

\`\`\`dax
Charges YTD = TOTALYTD([Total Charges], 'Date'[Date])
\`\`\`

Date is a marked date table related to encounters. What does the row **2025 → March** show?`,
        choices: [
          'Charges for March 2025 only',
          'Charges from January 1 to March 31, 2025',
          'Charges from March 2024 to March 2025',
          'Charges for all of 2025',
        ],
        answer: 1,
        explanation: '**Model: implement time intelligence measures.** TOTALYTD accumulates from the **start of the year** to the last date in the current filter context (March 31, 2025). March alone is the base measure. A rolling 12 months would need DATESINPERIOD. The whole year appears only on the December or year total row. TOTALYTD needs a proper date table; with only Auto date/time or a fact date column, results can be wrong.',
      },
      {
        id: 'pbi-26-q16', type: 'mcq', concept: 'model-performance',
        prompt: 'A report page takes 9 seconds to load. You need to find **which visual** is slow and whether the time is spent in the **DAX query** or in **rendering the visual**. What should you use?',
        choices: [
          'Performance Analyzer (View → Performance Analyzer → Start recording → Refresh visuals)',
          'Column quality in Power Query',
          'The Selection pane',
          'Manage relationships',
        ],
        answer: 0,
        explanation: '**Model: identify poorly performing measures, relationships and visuals by using Performance Analyzer.** Performance Analyzer lists each visual with **DAX query**, **Visual display** and **Other** durations. You can **copy the query** into DAX query view to test and tune the measure. Column quality profiles data in Power Query. The Selection pane manages visibility and layering. Manage relationships edits relationships but doesn\'t time anything.',
      },
      // ---------------- Visualize and analyze (8) ----------------
      {
        id: 'pbi-26-q17', type: 'mcq', concept: 'visualize-copilot',
        prompt: 'You open a report in Power BI Desktop, but the **Copilot** button is unavailable. Your organization has Power BI **Pro** licenses only. What is required to use Copilot in Power BI?',
        choices: [
          'Access to a workspace on a paid Fabric capacity (F2 or higher) or Premium capacity, with Copilot enabled in the tenant admin settings',
          'Installing the Copilot add-in from AppSource',
          'Saving the report as a paginated report',
          'Turning on Auto date/time',
        ],
        answer: 0,
        explanation: '**Visualize: Copilot in Power BI (requirements).** Copilot runs on **capacity**: the content (or, in Desktop, the workspace you select for Copilot) must be on a paid **Fabric F-SKU or Premium P-SKU**, and a tenant admin must allow Copilot. A Pro license alone isn\'t enough. There is no AppSource add-in for it, and paginated reports and Auto date/time are unrelated. Check the current requirements on Microsoft Learn, because capacity rules have changed over time.',
      },
      {
        id: 'pbi-26-q18', type: 'multi', concept: 'visualize-copilot',
        prompt: 'Your team will use **Copilot to create report pages** and answer questions about the model. Which changes to the **semantic model** most improve Copilot\'s results? (Select all that apply.)',
        choices: [
          'Use clear, business-friendly table, column and measure names (e.g. "Readmission Rate", not "msr_rr2")',
          'Add descriptions to key measures and tables',
          'Hide technical columns that report users don\'t need (keys, staging columns)',
          'Replace measures with calculated columns',
          'Make every relationship bidirectional',
        ],
        answers: [0, 1, 2],
        explanation: '**Visualize: create a report page with Copilot; summarize the semantic model with Copilot.** Copilot reads model **metadata**. Clear names, descriptions and a clean star schema with hidden technical fields lead to better pages and answers. Calculated columns don\'t help it understand business logic and they enlarge the model. Bidirectional relationships add ambiguity, which makes generated queries less reliable.',
      },
      {
        id: 'pbi-26-q19', type: 'mcq', concept: 'visualize-copilot',
        prompt: 'A narrative visual with Copilot says "Fraud losses fell 22% month over month." Your **Fraud Losses** card for the same filters shows a 12% decrease. What is the best response?',
        choices: [
          'Trust the narrative because AI reads all the data',
          'Investigate the difference (which months, filters and measure the narrative used), then correct the prompt or edit the text so it matches the validated measure',
          'Delete the card so the report isn\'t contradictory',
          'Publish both and let users decide',
        ],
        answer: 1,
        explanation: '**Visualize: create a narrative visual with Copilot (and verify AI output).** AI summaries can use a different period, measure or aggregation, or simply be wrong. Your validated measure is the source of truth. Trace the difference, then fix the prompt or the text. Deleting the measure hides the problem, and publishing contradictory numbers destroys trust.',
      },
      {
        id: 'pbi-26-q20', type: 'mcq', concept: 'visualize-conditional-formatting',
        prompt: 'In a table of hospitals, the **Readmission Rate** cell must be **red when ≥ 15%**, amber from 10% to under 15%, and green below 10%. What should you configure?',
        choices: [
          'Conditional formatting → Background color → Format style **Rules** with three ranges',
          'A theme JSON file with three colors',
          'Data bars',
          'Three bookmarks',
        ],
        answer: 0,
        explanation: '**Visualize: apply conditional formatting.** **Rules** let you set explicit thresholds and colors (you could also use Field value with a measure that returns a color). A theme sets default colors and doesn\'t apply thresholds per value. Data bars show magnitude, not thresholds. Bookmarks save view state.',
      },
      {
        id: 'pbi-26-q21', type: 'mcq', concept: 'visualize-mobile',
        prompt: 'Executives mostly open the report on their phones in the Power BI mobile app. You need a portrait layout that shows only the four KPI cards and one trend chart. What should you do?',
        choices: [
          'View → **Mobile layout**, then drag the cards and chart onto the phone canvas',
          'Create a separate report for mobile',
          'Change the page size to Letter',
          'Publish a paginated report',
        ],
        answer: 0,
        explanation: '**Visualize: design and configure Power BI reports for mobile devices.** Mobile layout is a per-page phone view built from the **same** visuals, and the mobile app uses it automatically in portrait. A separate report doubles maintenance. Letter size is for printing. Paginated reports aren\'t built for interactive phone use.',
      },
      {
        id: 'pbi-26-q22', type: 'mcq', concept: 'visualize-grouping-binning',
        prompt: 'You need a histogram of **transaction amounts** in buckets of $50 (0–50, 50–100, …) without writing DAX. What should you do?',
        choices: [
          'Right-click amount → **New group** → Group type **Bin**, bin size 50, then use the bin column on the axis',
          'Use a calculation group',
          'Create a hierarchy',
          'Use the Key influencers visual',
        ],
        answer: 0,
        explanation: '**Visualize: use grouping, binning, and clustering.** Binning a numeric column by size creates a new bin column you can put on a column chart axis. Calculation groups modify measures, hierarchies define drill levels, and Key influencers explains outcomes. None of them create buckets.',
      },
      {
        id: 'pbi-26-q23', type: 'mcq', concept: 'visualize-ai-visuals',
        prompt: 'A product manager wants to break **monthly churned revenue** down by plan, then region, then signup channel, in whatever order she chooses, and to have Power BI suggest the next split with the **highest value**. Which visual fits?',
        choices: ['Decomposition tree', 'Key influencers', 'Waterfall chart', 'Ribbon chart'],
        answer: 0,
        explanation: '**Visualize: use the AI visuals.** The **decomposition tree** drills a measure across dimensions in any order and offers **AI splits** (high value / low value) to pick the next dimension. Key influencers ranks factors behind an outcome but doesn\'t provide this drill path. Waterfall shows a running total of changes. Ribbon shows how rankings change over time.',
      },
      {
        id: 'pbi-26-q24', type: 'mcq', concept: 'visualize-export',
        prompt: 'Compliance requires that users can export **summarized** data from visuals but **never the underlying row-level** patient data. What should you configure?',
        choices: [
          'The report\'s **Export data** setting to allow summarized data only',
          'A sensitivity label',
          'Row-level security',
          'Remove the table visual from the report',
        ],
        answer: 0,
        explanation: '**Visualize: configure export settings for report content.** The report setting (File → Options and settings → Options → Current file → Report settings, and in the Service) controls whether users can export **summarized**, **underlying**, or **no** data. (Tenant admins can also restrict it.) Sensitivity labels classify and protect exported files but don\'t limit which data is exported. RLS controls **which rows** a user sees, not export. Removing one visual doesn\'t stop export from others.',
      },
      // ---------------- Manage and secure (6) ----------------
      {
        id: 'pbi-26-q25', type: 'mcq', concept: 'manage-rls-membership',
        prompt: `**Case study: Bluebonnet Pay.** Bluebonnet Pay is an Austin fintech. The model has an RLS role **RegionalManager** that filters the Region table with \`[ManagerEmail] = USERPRINCIPALNAME()\`. All regional managers are in a Microsoft Entra ID security group named **SG-Regional-Managers**, and managers change often. The report is published.

How should you assign people to the role so that new managers get access with the least ongoing effort?`,
        choices: [
          'In the Power BI Service, open the semantic model → **Security**, and add **SG-Regional-Managers** to the RegionalManager role',
          'In Power BI Desktop, add each manager\'s email under Modeling → Manage roles and re-publish',
          'Make each manager a workspace Member',
          'Create one role per manager',
        ],
        answer: 0,
        explanation: '**Manage: configure row-level security group membership.** Role **membership** is managed in the **Service** (semantic model → Security), and adding a **security group** means IT just updates the group. Desktop defines roles and filters but **can\'t** assign members. Workspace **Members** bypass RLS entirely. One role per manager is unnecessary with dynamic RLS and creates heavy maintenance.',
      },
      {
        id: 'pbi-26-q26', type: 'multi', concept: 'manage-incremental-refresh',
        prompt: `**Case study: Bluebonnet Pay.** Bluebonnet Pay is an Austin fintech. An imported **DailyBalances** table holds 5 years of history from the cloud data warehouse, and a full refresh takes 3 hours. Only the last 10 days of data ever change. You plan to configure **incremental refresh**.

Which steps are required? (Select all that apply.)`,
        choices: [
          'Create two Date/Time parameters named exactly **RangeStart** and **RangeEnd**',
          'Filter the table\'s date column in Power Query using RangeStart and RangeEnd',
          'Define the incremental refresh policy on the table (store 5 years, refresh the last 10 days) and publish',
          'Switch the table to DirectQuery',
          'Install a personal-mode gateway',
        ],
        answers: [0, 1, 2],
        explanation: '**Manage: configure a semantic model scheduled refresh (incremental refresh).** Incremental refresh requires the reserved, case-sensitive **RangeStart/RangeEnd** Date/Time parameters, a filter that uses them (ideally one that folds to the source), and a policy defined in Desktop. The partitions are created after you **publish** and refresh in the Service. It\'s an Import feature, so DirectQuery isn\'t required. A cloud warehouse doesn\'t need a gateway, and personal-mode gateways can\'t be shared.',
      },
      {
        id: 'pbi-26-q27', type: 'mcq', concept: 'manage-apps',
        prompt: `**Case study: Bluebonnet Pay.** Bluebonnet Pay is an Austin fintech. 200 analysts need read-only access to a set of reports in one place. Risk analysts should see the fraud reports, and marketing analysts the growth reports. Report authors keep working on changes in the workspace, and analysts must only see changes after they are reviewed.

What should you do?`,
        choices: [
          'Publish a workspace **app** with two **audiences** (Risk, Marketing), and update the app after changes are reviewed',
          'Add all 200 analysts to the workspace as Viewers',
          'Share each report individually by email',
          'Export the reports to PDF weekly',
        ],
        answer: 0,
        explanation: '**Manage: configure and update a workspace app; choose a distribution method.** An app packages content for consumers. **Audiences** show different content to different groups, and changes reach users only when you **update the app**, which gives a review gate. Workspace Viewers see work in progress as soon as it\'s saved, and everyone sees everything. Sharing reports one by one is hard to manage at 200 users. PDFs lose interactivity and security.',
      },
      {
        id: 'pbi-26-q28', type: 'mcq', concept: 'manage-gateway',
        prompt: 'Several report authors need scheduled refresh for semantic models that use an **on-premises Oracle database**, and one model uses **DirectQuery** to it. The gateway must be shared and centrally managed. Which gateway should you install?',
        choices: [
          'On-premises data gateway (standard mode) on an always-on server',
          'On-premises data gateway (personal mode) on each author\'s laptop',
          'No gateway; the Power BI Service connects directly to on-premises sources',
          'A virtual network data gateway for every on-premises source',
        ],
        answer: 0,
        explanation: '**Manage: identify when a gateway is required.** **Standard mode** is shared, centrally administered, and supports **both** scheduled refresh and DirectQuery. **Personal mode** is for one user, supports only Import refresh, and runs on a machine that may be off. The Service can\'t reach on-premises sources without a gateway. Virtual network data gateways are for sources inside Azure virtual networks, not on-premises servers.',
      },
      {
        id: 'pbi-26-q29', type: 'mcq', concept: 'manage-sensitivity-labels',
        prompt: 'A report with patient data must be marked **Highly Confidential**, and that protection must **stay with the data** when a user exports it to Excel. What should you apply?',
        choices: [
          'A Microsoft Purview **sensitivity label**',
          'Row-level security',
          'Certified endorsement',
          'A workspace description that says "Confidential"',
        ],
        answer: 0,
        explanation: '**Manage: apply sensitivity labels to workspace content.** Sensitivity labels (from Microsoft Purview Information Protection) classify content, and supported exports such as Excel, PowerPoint and PDF **inherit** the label and its protection. RLS filters rows but doesn\'t label files. Certification signals quality, not confidentiality. A description has no enforcement.',
      },
      {
        id: 'pbi-26-q30', type: 'mcq', concept: 'manage-semantic-model-access',
        prompt: 'Analysts in a **different** workspace must build their own reports on top of your certified semantic model, but must **not** edit the model itself. Which permission should you grant on the semantic model?',
        choices: ['Build', 'Write', 'Workspace Admin', 'Reshare only'],
        answer: 0,
        explanation: '**Manage: configure access to semantic models.** **Build** permission lets users create new reports (and Analyze in Excel) on a shared semantic model without editing it. **Write** allows changing the model. Admin is far more than needed. **Reshare** only lets users share the item onward and doesn\'t allow building reports.',
      },
    ],
    takeaways: [
      'Calculation groups use SELECTEDMEASURE() to apply one pattern (YTD, PY, YoY) to every measure.',
      'Visual calculations live inside one visual (RUNNINGSUM, MOVINGAVERAGE); DAX query view runs EVALUATE queries to test measures.',
      'Copilot needs paid capacity and tenant enablement. Always verify its output against a trusted measure.',
      'RLS membership is assigned in the Service (use security groups). Apps with audiences distribute reviewed content to consumers.',
    ],
    tips: [
      'If you missed the Copilot or calculation-group questions, re-read pbi-19 and pbi-12. These are new in the 2026 outline, so older practice material won\'t cover them.',
    ],
    reflection: 'Compare your Practice exam 1 and 2 results by area. Which area improved most, which is still weakest, and what will you do this week about the weakest one?',
  },
  // ------------------------------------------------------------------
  {
    id: 'pbi-27',
    title: 'Final review of weak areas',
    minutes: 60,
    objectives: [
      'Check every PL-300 skill against the lesson that teaches it and rate yourself honestly',
      'Use the dashboard\'s Weak spots and the Mistake journal to choose what to re-study',
      'Fix the most commonly missed topics: filter direction, CALCULATE, RLS, storage modes, gateways, incremental refresh, reference vs duplicate, semi-additive measures',
      'Decide when you are ready to book the exam',
    ],
    body: `
## How to use this lesson

1. Open the **Dashboard → Weak spots**. Concepts in this track are tagged by PL-300 area (\`prepare-…\`, \`model-…\`, \`visualize-…\`, \`manage-…\`), so a weak tag points straight to a row in the checklist below.
2. Open the **Mistake journal** and filter mentally for Power BI questions. Re-answer each one **without** looking at the explanation, then mark it resolved only when you can explain *why* every wrong option is wrong.
3. Go through the checklist. Rate each skill **✓ (can do / explain it)**, **~ (shaky)** or **✗ (no idea)**. Re-study every ~ and ✗ in the listed lesson, and redo its practice.
4. Take the 12-question quiz below; it targets the topics candidates miss most.
5. Do 10–15 minutes of **Review** every day until exam day.

> Skills below follow the official study guide (skills measured as of April 20, 2026), paraphrased. Check the [study guide](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300) and its change log for the exact wording before your exam.

## Skill checklist

### Prepare the data (25–30%)

| Skill | Lesson | ✓ ~ ✗ |
|---|---|---|
| Identify and connect to data sources or a shared semantic model | pbi-1, pbi-2 | |
| Change data source settings: credentials and privacy levels | pbi-2 | |
| Choose between DirectQuery and Import (and Dual in composite models) | pbi-2 | |
| Create and modify parameters | pbi-2 | |
| Evaluate data: column statistics, quality, distribution, profile | pbi-3 | |
| Resolve inconsistencies, unexpected or null values, data quality issues | pbi-3 | |
| Resolve data import errors | pbi-3 | |
| Select appropriate column data types (incl. locale) | pbi-4 | |
| Create and transform columns | pbi-4 | |
| Group and aggregate rows | pbi-4 | |
| Pivot, unpivot and transpose | pbi-4 | |
| Convert semi-structured data (JSON, lists, records) to a table | pbi-4 | |
| Create fact tables and dimension tables | pbi-5 | |
| Reference vs duplicate queries, and the impact | pbi-5 | |
| Merge and append queries | pbi-6 | |
| Identify and create keys for relationships | pbi-5, pbi-6 | |
| Configure data loading for queries (Enable load) | pbi-6 | |

### Model the data (25–30%)

| Skill | Lesson | ✓ ~ ✗ |
|---|---|---|
| Configure table and column properties (formatting, sort by column, categories, hide) | pbi-7 | |
| Implement role-playing dimensions (inactive relationships, USERELATIONSHIP) | pbi-7 | |
| Create a common date table and mark it | pbi-7 | |
| Define relationship cardinality and cross-filter direction | pbi-8 | |
| Measures vs calculated columns vs calculated tables | pbi-9 | |
| Single aggregation measures; quick measures | pbi-9 | |
| Basic statistical functions (AVERAGE, MEDIAN, COUNT, DISTINCTCOUNT, MIN/MAX) | pbi-9 | |
| Use CALCULATE to manipulate filters (ALL, REMOVEFILTERS, KEEPFILTERS) | pbi-10 | |
| Time intelligence measures (TOTALYTD, SAMEPERIODLASTYEAR, DATEADD) | pbi-11 | |
| Semi-additive measures (balances, LASTNONBLANK) | pbi-11 | |
| Calculation groups (SELECTEDMEASURE) | pbi-12 | |
| Visual calculations (RUNNINGSUM, MOVINGAVERAGE, PREVIOUS) | pbi-12 | |
| Remove unnecessary rows/columns; reduce granularity and cardinality | pbi-13 | |
| Performance Analyzer and DAX query view | pbi-13 | |

### Visualize and analyze the data (25–30%)

| Skill | Lesson | ✓ ~ ✗ |
|---|---|---|
| Select an appropriate visual; format and configure visuals | pbi-14 | |
| Apply and customize a theme; conditional formatting | pbi-14 | |
| Apply slicing and filtering; configure the report page | pbi-14, pbi-15 | |
| Bookmarks, custom tooltips, edit interactions, Selection pane | pbi-15 | |
| Drillthrough, sync slicers, sorting, navigation | pbi-15, pbi-16 | |
| Design for mobile devices and accessibility | pbi-16 | |
| Grouping, binning, clustering | pbi-17 | |
| Reference lines, error bars, forecasting, outliers and anomalies | pbi-17 | |
| AI visuals (Key influencers, Decomposition tree) | pbi-17 | |
| Choose when to use a paginated report; Analyze in Excel; export settings | pbi-18 | |
| Copilot: narrative visual, create a report page, summarize the semantic model, and verifying output | pbi-19 | |

### Manage and secure Power BI (15–20%)

| Skill | Lesson | ✓ ~ ✗ |
|---|---|---|
| Create and configure a workspace; assign workspace roles | pbi-20 | |
| Publish, import or update items; configure and update a workspace app | pbi-20 | |
| Choose a distribution method | pbi-20, pbi-21 | |
| Create dashboards; configure subscriptions and data alerts | pbi-21 | |
| Promote or certify content | pbi-21 | |
| Identify when a gateway is required | pbi-22 | |
| Configure scheduled refresh (and incremental refresh) | pbi-22 | |
| Configure item-level access and access to semantic models (Build) | pbi-23 | |
| Implement RLS roles and configure RLS group membership; test roles | pbi-23 | |
| Apply sensitivity labels | pbi-23 | |

## The eight most-missed topics (one-line reminders)

| Topic | The rule |
|---|---|
| Cross-filter direction | Filters flow **one → many** by default. Use Both only when needed (e.g. bridge tables); it can cause ambiguity and slow queries. |
| CALCULATE filter context | A filter argument **replaces** the existing filter on that column; **KEEPFILTERS** intersects; **ALL(col)** removes only that column's filter. |
| RLS testing | Desktop: **Modeling → View as** (choose a role, and *Other user* for USERPRINCIPALNAME). Service: semantic model → **Security → Test as role**. RLS applies to **Viewers**, not Admin/Member/Contributor. |
| Storage modes | Import = fast, needs refresh. DirectQuery = current, depends on the source. **Dual** = dimension that acts as either, for composite models. |
| Gateways | Needed for **on-premises** sources (refresh *and* DirectQuery). Not for cloud sources like SharePoint Online or Azure SQL Database. Standard mode = shared. |
| Incremental refresh | **RangeStart/RangeEnd** Date/Time parameters + filter + policy in Desktop → takes effect after publishing. Import only. |
| Reference vs duplicate | **Reference** = follows the original's output (changes flow through). **Duplicate** = independent copy of the steps. |
| Semi-additive | Balances and inventory: sum across accounts, but take the **last (non-blank) date** across time. |

## When to book

Book when **all** of these are true:
- Both practice exams ≥ 80% (retake them after a week; you should know *why*, not remember the letter).
- Microsoft Learn's free practice assessment ≥ 80% on two separate attempts.
- No checklist row still marked ✗, and no Weak spot tag left in the Power BI track.
`,
    resources: [
      studyGuide,
      msSearch('row-level security Power BI test role', 'Row-level security in Power BI'),
      yt('CALCULATE filter context explained Power BI', 'CALCULATE and filter context explained'),
    ],
    practice: [
      {
        id: 'pbi-27-p1', type: 'mcq', concept: 'model-relationships',
        prompt: 'In a star schema with single-direction relationships, which way do filters flow by default?',
        choices: ['From the fact table (many side) to the dimension (one side)', 'From the dimension (one side) to the fact table (many side)', 'Both ways always', 'They don\'t flow; each visual filters only its own table'],
        answer: 1,
        explanation: '**Model: define cross-filter direction.** Dimensions filter facts (one → many). That\'s why slicers are built from dimension columns. Both directions has to be turned on deliberately.',
      },
      {
        id: 'pbi-27-p2', type: 'mcq', concept: 'prepare-reference-duplicate',
        prompt: 'Which statement is true about a **Duplicate** query?',
        choices: [
          'It updates automatically when the original query changes',
          'It is an independent copy of all of the original\'s steps',
          'It never re-reads the data source',
          'It can only be created for Excel sources',
        ],
        answer: 1,
        explanation: '**Prepare: reference vs duplicate.** Duplicate copies every step into a new independent query, and later edits to the original don\'t affect it. Both duplicate and reference queries read their sources when refreshed. It works for any source.',
      },
      {
        id: 'pbi-27-p3', type: 'mcq', concept: 'manage-gateway',
        prompt: 'Which source needs an on-premises data gateway for scheduled refresh in the Power BI Service?',
        choices: ['An Excel file in SharePoint Online', 'An Azure SQL Database', 'A CSV file on a file server in the office network', 'A public web page'],
        answer: 2,
        explanation: '**Manage: identify when a gateway is required.** A network share is on-premises, so the cloud Service can only reach it through a gateway. SharePoint Online, Azure SQL Database (reachable from Azure) and public web pages are cloud sources.',
      },
    ],
    quiz: [
      {
        id: 'pbi-27-q1', type: 'mcq', concept: 'model-relationships',
        prompt: 'A model has **customers → transactions ← merchants** (one-to-many). Someone sets **both** relationships to cross-filter direction **Both** so that a merchant slicer will filter the customer list. What is the main risk of this design?',
        choices: [
          'Relationships with Both direction cannot be used in measures',
          'Filters can propagate through the fact table in unexpected ways, which can cause ambiguous paths, slower queries and surprising totals as the model grows',
          'The model will no longer refresh',
          'Both direction is not supported on one-to-many relationships',
        ],
        answer: 1,
        explanation: '**Model: define a relationship\'s cardinality and cross-filter direction.** Bidirectional filters spread filters *through* fact tables, which can create ambiguity (Power BI may refuse to create another relationship), cost performance, and confuse users. Better options: a measure-based filter (e.g. a visual-level filter on `[Transaction Count] > 0`) or `CROSSFILTER` inside one specific measure. Both direction is allowed on one-to-many, works with measures and doesn\'t block refresh.',
      },
      {
        id: 'pbi-27-q2', type: 'mcq', concept: 'model-calculate',
        prompt: `A table shows **providers[specialty]** on rows with:

\`\`\`dax
Cardiology Charges = CALCULATE([Total Charges], providers[specialty] = "Cardiology")
\`\`\`

What does the **Oncology** row show?`,
        choices: ['Blank', 'Oncology charges', 'Cardiology charges', 'Total charges for all specialties'],
        answer: 2,
        explanation: '**Model: use CALCULATE to manipulate filters.** The filter argument **replaces** the row\'s specialty filter (Oncology) with Cardiology, so every row shows Cardiology charges. Blank would require `KEEPFILTERS`. Oncology charges is just [Total Charges]. A total for all specialties needs `ALL(providers[specialty])`.',
      },
      {
        id: 'pbi-27-q3', type: 'multi', concept: 'manage-rls',
        prompt: 'You built a dynamic RLS role that uses `USERPRINCIPALNAME()`. How can you **test** that a specific manager sees only their own rows? (Select all that apply.)',
        choices: [
          'In Power BI Desktop: Modeling → **View as**, select the role, and enter the manager\'s email under **Other user**',
          'In the Service: semantic model → **Security** → the role\'s **Test as role** option',
          'Open the report yourself as a workspace Admin; RLS applies to you too',
          'Look at the role\'s DAX in Manage roles; if it saves, it works',
        ],
        answers: [0, 1],
        explanation: '**Manage: implement row-level security roles.** *View as* (with *Other user* for dynamic rules) and the Service\'s *Test as role* both show the report as a specific user would see it. Admins, Members and Contributors **bypass** RLS, so viewing as yourself proves nothing. Valid DAX syntax doesn\'t prove the filter is correct, because the email values might not match.',
      },
      {
        id: 'pbi-27-q4', type: 'mcq', concept: 'model-semi-additive',
        prompt: 'An inventory table records **units on hand** per product per day. In a matrix by **month**, which result should the "Units on hand" measure show for each month?',
        choices: [
          'The sum of daily units for all days in the month',
          'The units on hand on the last date in the month that has data (summed across products)',
          'The maximum daily value in the month',
          'The count of days with stock',
        ],
        answer: 1,
        explanation: '**Model: create semi-additive measures.** Stock levels, like account balances, are snapshots. They add across products but **not across time**, so the month shows the last available snapshot, e.g. `CALCULATE(SUM(Inventory[units]), LASTNONBLANK(\'Date\'[Date], CALCULATE(SUM(Inventory[units]))))`. Summing days counts the same units 30 times. The maximum or a count of days answers different questions.',
      },
      {
        id: 'pbi-27-q5', type: 'mcq', concept: 'prepare-storage-mode',
        prompt: 'You switch a large fact table from Import to **DirectQuery**. Which statement is **true**?',
        choices: [
          'Visuals reflect changes in the source without a scheduled data refresh, but performance depends on the source system',
          'The model file becomes larger because the data is cached twice',
          'All Power Query transformations remain available without limitations',
          'Scheduled refresh is now required every 15 minutes',
        ],
        answer: 0,
        explanation: '**Prepare: choose between DirectQuery and Import.** DirectQuery queries the source at view time, so data is current, but every interaction depends on source speed. The .pbix gets **smaller** (no data stored). Some transformations aren\'t supported because they must translate (fold) to the source query. There\'s no data refresh to schedule, though dashboard tiles and caches update on their own schedule.',
      },
      {
        id: 'pbi-27-q6', type: 'multi', concept: 'manage-gateway',
        prompt: 'Which published semantic models need an **on-premises data gateway**? (Select all that apply.)',
        choices: [
          'Import from a SQL Server in the company\'s own data center, with scheduled refresh',
          'DirectQuery to a SQL Server in the company\'s own data center',
          'Import from an Excel file in SharePoint Online',
          'Import from Azure SQL Database',
        ],
        answers: [0, 1],
        explanation: '**Manage: identify when a gateway is required.** Any **on-premises** source needs a gateway, for both scheduled Import refresh and DirectQuery. SharePoint Online and Azure SQL Database are cloud services that the Service reaches directly (unless they are locked inside a private network, which is a different scenario).',
      },
      {
        id: 'pbi-27-q7', type: 'mcq', concept: 'manage-incremental-refresh',
        prompt: 'You defined an incremental refresh policy in Power BI Desktop for a 4-year encounters table. In Desktop, the table shows only a few days of data. What is happening?',
        choices: [
          'The policy failed; remove it and do a full refresh',
          'In Desktop, the data is filtered by the current RangeStart/RangeEnd parameter values. The partitions for the full history are created when the model is published and refreshed in the Service',
          'Incremental refresh deletes history older than the refresh window',
          'You must switch the table to DirectQuery to see all data',
        ],
        answer: 1,
        explanation: '**Manage: configure a semantic model scheduled refresh (incremental refresh).** Desktop only loads what the RangeStart/RangeEnd values allow (keep them small for fast development). The policy is applied in the **Service** after publishing: the first refresh loads the full stored period, and later refreshes only the recent window. History in the "store" period is kept, not deleted. DirectQuery isn\'t involved.',
      },
      {
        id: 'pbi-27-q8', type: 'mcq', concept: 'prepare-reference-duplicate',
        prompt: 'Query **B** was created with **Reference** from query **A**. Later you add a step to A that removes canceled subscriptions. What happens to B?',
        choices: [
          'Nothing; B kept a copy of A\'s original steps',
          'B also excludes canceled subscriptions at the next refresh/preview, because it starts from A\'s output',
          'B is deleted',
          'B gets an error because A changed',
        ],
        answer: 1,
        explanation: '**Prepare: identify when to use reference or duplicate queries and the resulting impact.** A referencing query\'s Source step is `= A`, so it always starts from A\'s **current** output. "Kept a copy" describes **Duplicate**. Changing A doesn\'t delete B, and adding a filter doesn\'t cause errors (removing a column B uses would).',
      },
      {
        id: 'pbi-27-q9', type: 'mcq', concept: 'model-calculate',
        prompt: 'Which measure returns total charges **ignoring every filter on the encounters table** (for a "% of grand total" denominator)?',
        choices: [
          '`CALCULATE([Total Charges], REMOVEFILTERS(encounters))`',
          '`CALCULATE([Total Charges], KEEPFILTERS(encounters))`',
          '`CALCULATE([Total Charges], encounters[encounter_id] <> BLANK())`',
          '`SUMX(encounters, [Total Charges])`',
        ],
        answer: 0,
        explanation: '**Model: use CALCULATE to manipulate filters.** `REMOVEFILTERS(table)` (the same as `ALL(table)` used as a filter) clears filters on all columns of encounters. Note that filters coming from **dimension** tables flow in through the relationships, so to ignore those too you remove filters on those dimensions as well. KEEPFILTERS keeps filters. The non-blank condition adds a filter rather than removing one. SUMX iterates in the current filter context.',
      },
      {
        id: 'pbi-27-q10', type: 'mcq', concept: 'model-role-playing',
        prompt: 'In Model view, the relationship between Date[Date] and transactions[posted_date] is drawn with a **dashed line**. What does it mean, and how do you use it?',
        choices: [
          'It is broken; delete and recreate it',
          'It is inactive; use it inside a measure with USERELATIONSHIP',
          'It is bidirectional; use CROSSFILTER to make it single',
          'It is a many-to-many relationship; add a bridge table',
        ],
        answer: 1,
        explanation: '**Model: implement role-playing dimensions.** A dashed line marks an **inactive** relationship. Only one relationship between two tables can be active. Activate it per calculation with `CALCULATE([Measure], USERELATIONSHIP(\'Date\'[Date], transactions[posted_date]))`. Bidirectional relationships show arrows in both directions, and many-to-many shows `*` on both ends. Inactive doesn\'t mean broken.',
      },
      {
        id: 'pbi-27-q11', type: 'mcq', concept: 'manage-rls',
        prompt: 'A finance director is a **Member** of the workspace and also assigned to an RLS role limited to the Midwest region. When she opens the report in the workspace, she sees all regions. Why?',
        choices: [
          'The RLS filter is written incorrectly',
          'RLS only applies to users with Viewer permissions; workspace Admins, Members and Contributors see all data',
          'RLS only works in Power BI Desktop',
          'She needs a Premium license for RLS to apply',
        ],
        answer: 1,
        explanation: '**Manage: implement row-level security roles.** Users who can **edit** the semantic model (workspace Admin, Member, Contributor) aren\'t restricted by RLS. Give her Viewer access or app access if she must be restricted. The filter may be perfectly correct. RLS is enforced in the Service (and testable in Desktop), and it works with Pro licenses.',
      },
      {
        id: 'pbi-27-q12', type: 'mcq', concept: 'model-date-table',
        prompt: 'Your time intelligence measures (TOTALYTD, SAMEPERIODLASTYEAR) return odd results. The model uses the date columns of the fact table directly with **Auto date/time** on. What is the best-practice fix?',
        choices: [
          'Create a dedicated Date table with contiguous dates, mark it as a date table, relate it to the fact date columns, and use its Date column in time intelligence',
          'Use the fact table\'s date column with bidirectional filtering',
          'Change the date columns to Text',
          'Use a calculation group instead of a date table',
        ],
        answer: 0,
        explanation: '**Model: create a common date table.** Time intelligence functions need a **contiguous** date column. Fact dates have gaps (days with no encounters), and Auto date/time builds a hidden table per column that can\'t be shared across facts. A marked Date table fixes both issues and gives you one place for Year, Month and fiscal columns. Bidirectional filters and Text dates don\'t help. Calculation groups still need a proper date table underneath.',
      },
    ],
    takeaways: [
      'Use the checklist plus Weak spots and the Mistake journal to aim study time where it moves your score.',
      'Most misses come from a few rules: one→many filtering, CALCULATE replacing filters, RLS only for Viewers, gateways only for on-premises sources.',
      'Reference follows the original; Duplicate copies it. Incremental refresh needs RangeStart/RangeEnd and takes effect after publishing.',
      'Book the exam when both practice exams and the Microsoft practice assessment are consistently 80%+ with no ✗ left on the checklist.',
    ],
    tips: [
      'The day before the exam, don\'t learn new topics. Re-read the eight one-line rules above and your Mistake journal, then sleep.',
      'After passing, set a reminder for the free renewal assessment, and add "Microsoft Certified: Power BI Data Analyst Associate" to LinkedIn and your resume with the date.',
    ],
    reflection: 'Name your three weakest PL-300 skills from the checklist, the lesson you will redo for each, and how you will know you have fixed them.',
  },
];

// The exam questions were written with the correct option often listed first.
// Shuffle choices deterministically (seeded by question id) so answer positions are balanced
// and stable between visits (the Mistake journal stores answer text, so ids and text stay unchanged).
function seededOrder(id: string, n: number): number[] {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const j = h % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

const SALT = '#11';
function shuffleChoices(q: Question): Question {
  if (q.type !== 'mcq' && q.type !== 'multi') return q;
  const order = seededOrder(q.id + SALT, q.choices.length); // order[newIndex] = oldIndex
  const choices = order.map((old) => q.choices[old]);
  const newIndex = (old: number) => order.indexOf(old);
  return q.type === 'mcq'
    ? { ...q, choices, answer: newIndex(q.answer) }
    : { ...q, choices, answers: q.answers.map(newIndex).sort((a, b) => a - b) };
}

export const pbiExamLessons: Lesson[] = lessons.map((l) => ({
  ...l,
  practice: l.practice.map(shuffleChoices),
  quiz: l.quiz.map(shuffleChoices),
}));
