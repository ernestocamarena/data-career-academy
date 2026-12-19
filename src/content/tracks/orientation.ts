import type { Lesson } from '../../types';

export const orientationLessons: Lesson[] = [
  {
    id: 'orient-1',
    title: 'The data career landscape',
    minutes: 25,
    objectives: [
      'Tell apart the Data Analyst, BI Analyst, Data Scientist and Data Engineer roles',
      'Know which skills each role is hired for',
      'Understand why we go Analyst → Scientist',
    ],
    body: `
## Four roles that get confused

| Role | Core question | Main tools | Typical output |
|---|---|---|---|
| **Data Analyst** | *What happened, and why?* | SQL, Excel, Power BI/Tableau, some Python | Reports, dashboards, ad-hoc analyses, recommendations |
| **BI Analyst / Developer** | *How do we let everyone see the numbers?* | Power BI, SQL, data modeling, DAX | Self-serve dashboards, semantic models |
| **Data Scientist** | *What will happen, and what should we do?* | Python, statistics, ML, SQL | Models, experiments (A/B tests), forecasts |
| **Data Engineer** | *How does the data get here reliably?* | SQL, Python, cloud, pipelines | Data pipelines, warehouses |

The titles overlap a lot. A "Product Analyst" at a tech company often does A/B testing, which is data-science work. A "Data Scientist" at a bank may spend most of the week in SQL and dashboards. **Always read the job description, not just the title.**

## What employers actually hire analysts for

Across analyst postings, the same skills come up again and again:

1. **SQL.** Nearly always required, and nearly always tested in interviews.
2. **Excel.** Pivot tables, lookups, cleaning data.
3. **A BI tool.** Power BI is the most common in large enterprises, healthcare and finance.
4. **Statistics.** Averages, distributions, significance, A/B tests.
5. **Communication.** Turning numbers into a recommendation someone can act on.
6. **Python.** Increasingly "preferred", and required for data science roles.

## Why Analyst first, then Scientist

- Data science interviews *assume* analyst skills: SQL screens show up in most DS loops.
- Analyst jobs are more numerous and more open to career changers.
- Working as an analyst gives you domain knowledge and real data experience. That is what makes a data scientist valuable.

## Your target markets

- **Chicago:** finance and trading, insurance, healthcare systems and payers, consulting, consumer goods. Power BI and SQL are everywhere; finance roles value Excel heavily.
- **Austin:** tech and product companies, semiconductor and hardware, health tech, fintech. Product analytics (funnels, retention, A/B tests) and Python matter a lot.
- **Los Angeles:** entertainment and media, healthcare (large hospital networks and payers), e-commerce, aerospace. Expect marketing analytics, content analytics and healthcare reporting.

> **Tip:** Your three focus domains (healthcare, finance, product) map neatly onto all three cities. The practice datasets in this platform use exactly those domains, so your portfolio will speak the language of the jobs you apply to.
`,
    resources: [
      { title: 'BLS Occupational Outlook: Data Scientists', url: 'https://www.bls.gov/ooh/math/data-scientists.htm', kind: 'reading', note: 'Official job outlook and pay data' },
      { title: 'BLS Occupational Outlook: Operations Research / Analysts', url: 'https://www.bls.gov/ooh/math/operations-research-analysts.htm', kind: 'reading' },
      { title: 'Video search: "data analyst vs data scientist"', url: 'https://www.youtube.com/results?search_query=data+analyst+vs+data+scientist+vs+data+engineer', kind: 'video', note: 'Pick a recent video (2025+), around 10 minutes' },
    ],
    practice: [
      {
        id: 'orient-1-p1', type: 'mcq', concept: 'roles',
        prompt: 'A posting says: *"Build and maintain Power BI dashboards for hospital leadership; write SQL against our Epic Clarity warehouse."* Which role is this closest to?',
        choices: ['Data Engineer', 'BI / Data Analyst', 'Machine Learning Engineer', 'Data Scientist'],
        answer: 1,
        explanation: 'Dashboards plus SQL for leadership reporting is classic BI/Data Analyst work. Epic Clarity is a common healthcare reporting database, so this shows up a lot in hospital analyst roles.',
      },
    ],
    quiz: [
      {
        id: 'orient-1-q1', type: 'mcq', concept: 'roles',
        prompt: 'Which skill is most consistently *tested in interviews* for Data Analyst roles?',
        choices: ['Deep learning', 'SQL', 'Spark', 'R Shiny'],
        answer: 1,
        explanation: 'SQL is the single most tested analyst skill. Expect a live or take-home SQL exercise in most analyst interview loops.',
      },
      {
        id: 'orient-1-q2', type: 'mcq', concept: 'roles',
        prompt: 'The core question a Data Scientist answers (compared with an analyst) is best described as:',
        choices: ['What happened last quarter?', 'What will happen, and what should we do about it?', 'How does data move between systems?', 'Which dashboard colors to use?'],
        answer: 1,
        explanation: 'Analysts focus mostly on describing and diagnosing (what and why). Data scientists add prediction and causal experimentation (what will happen, and what works).',
      },
      {
        id: 'orient-1-q3', type: 'multi', concept: 'roles',
        prompt: 'Select **all** good reasons to aim for an Analyst role before a Data Scientist role.',
        choices: ['DS interviews also test SQL and analytics', 'Analyst roles are more numerous', 'Analysts never need statistics', 'Real-world domain experience makes data scientists more effective'],
        answers: [0, 1, 3],
        explanation: 'Analysts absolutely do need statistics. The other three are why the Analyst → Scientist path works.',
      },
      {
        id: 'orient-1-q4', type: 'mcq', concept: 'roles',
        prompt: 'Two jobs are both titled "Data Scientist". What should you do first?',
        choices: ['Assume they need the same skills', 'Read the responsibilities and required skills sections', 'Apply only if it says "Senior"', 'Check whether they mention AI'],
        answer: 1,
        explanation: 'Titles are inconsistent across companies. The responsibilities and requirements tell you what the job actually is.',
      },
      {
        id: 'orient-1-q5', type: 'mcq', concept: 'markets',
        prompt: 'In Austin product companies, which analytics skill set comes up most?',
        choices: ['Actuarial modeling', 'Funnels, retention and A/B testing', 'Clinical coding', 'Supply-chain optimization'],
        answer: 1,
        explanation: 'Product analytics (funnels, retention, experimentation) is the bread and butter of tech/product companies.',
      },
    ],
    takeaways: [
      'Analyst = what happened and why; Scientist = what will happen and what to do.',
      'SQL, Excel, a BI tool, statistics and communication are the core analyst stack; Python is the bridge to data science.',
      'Read the job description, not the title.',
    ],
    tips: ['Save 5 real job postings from Chicago, Austin or LA now. You will use them in lesson 3.'],
    reflection: 'In 3–4 sentences, explain to a friend the difference between a Data Analyst and a Data Scientist, and which you are aiming for first and why.',
  },
  {
    id: 'orient-2',
    title: 'How to learn with this platform',
    minutes: 15,
    objectives: ['Understand the learning loop each lesson follows', 'Use confidence ratings, reviews and the mistake journal well', 'Plan a sustainable 10-hour week'],
    body: `
## The learning loop

Every lesson follows the same five steps. Each step exists because research shows it makes learning stick:

1. **Learn.** Read the lesson and, optionally, watch the linked video. Keep this short.
2. **Practice.** Hands-on exercises with unlimited attempts, hints and solutions. *Struggling a little is the point*: effortful practice beats re-reading.
3. **Mastery quiz.** You need **80%** to master a lesson and unlock the next one. Already know it? You can **test out** of any lesson by taking its quiz first.
4. **Explain it back.** Write the idea in your own words. If you can't explain it simply, you don't understand it yet. This is the "Feynman technique".
5. **Review.** Every quiz question joins your **spaced-repetition** queue and comes back just before you're likely to forget it.

## Confidence ratings

Before you submit a quiz answer you rate how sure you are: **Guessing**, **Unsure** or **Sure**. This helps you in two ways:

- A **right guess** is treated as *not yet learned* and comes back sooner.
- A **confident wrong answer** is the most valuable signal there is: it's a misconception. These are flagged on your dashboard.

Your dashboard shows **calibration**: how often you're right when you say you're sure. Aim for 90%+.

## Interleaving

The **Review** page mixes questions from different tracks (SQL, then stats, then Python). That feels harder than doing one topic at a time, and that is why it works. It's also how interviews test you.

## A sample 10-hour week

| Day | Time | What |
|---|---|---|
| Mon | 1.5 h | New lesson: learn + practice |
| Tue | 1.5 h | Finish practice + quiz, explain it back |
| Wed | 1 h | Review queue + mistake journal |
| Thu | 1.5 h | New lesson |
| Fri | 1.5 h | Quiz + review |
| Sat | 2.5 h | Project work / sandbox exploration |
| Sun | 0.5 h | Look at the dashboard, plan next week |

> **Tip:** Do your **reviews first** each session. They're fast, and they keep old material alive while you learn new material.
`,
    resources: [
      { title: 'Video search: "retrieval practice spaced repetition how to study"', url: 'https://www.youtube.com/results?search_query=retrieval+practice+spaced+repetition+how+to+study', kind: 'video' },
      { title: 'Learning Scientists: six strategies for effective learning', url: 'https://www.learningscientists.org/downloadable-materials', kind: 'reading' },
    ],
    practice: [],
    quiz: [
      {
        id: 'orient-2-q1', type: 'mcq', concept: 'learning',
        prompt: 'You get a quiz question right but rated yourself "Guessing". What does the platform do?',
        choices: ['Treats it as fully learned', 'Shows it again sooner than a confident correct answer', 'Deletes the question', 'Marks it wrong'],
        answer: 1,
        explanation: 'A lucky guess is not knowledge, so the card is scheduled sooner.',
      },
      {
        id: 'orient-2-q2', type: 'mcq', concept: 'learning',
        prompt: 'Which study method gives the best long-term retention?',
        choices: ['Re-reading notes several times', 'Highlighting key passages', 'Testing yourself, spaced out over days', 'Watching the video twice in a row'],
        answer: 2,
        explanation: 'Retrieval practice spread out over time (spacing) is among the most robust findings in learning research.',
      },
      {
        id: 'orient-2-q3', type: 'numeric', concept: 'learning',
        prompt: 'What quiz score (as a percentage) do you need to master a lesson?',
        answer: 80,
        explanation: 'Mastery is 80%. Below that, review the practice exercises and retake the quiz.',
      },
      {
        id: 'orient-2-q4', type: 'mcq', concept: 'learning',
        prompt: 'Which kind of mistake is the most important to fix?',
        choices: ['A wrong answer you marked "Guessing"', 'A wrong answer you marked "Sure"', 'A typo', 'A question you skipped'],
        answer: 1,
        explanation: "A confident wrong answer means you hold a misconception, and misconceptions don't fix themselves.",
      },
    ],
    takeaways: ['Learn → Practice → Quiz (80%) → Explain → Review.', 'Rate your confidence honestly; it drives your review schedule.', 'Do reviews first in every session.'],
    reflection: 'Write your personal weekly study schedule: which days, how long, and what you will do in each session.',
  },
  {
    id: 'orient-3',
    title: 'Reading job postings like a hiring manager',
    minutes: 20,
    objectives: ['Separate must-have from nice-to-have requirements', 'Spot domain signals in healthcare, finance and product postings', 'Know when to apply even if you miss some requirements'],
    body: `
## Anatomy of a posting

Most postings have four parts. Read them in this order:

1. **Responsibilities.** What you'll actually do all day. This tells you the *real* job.
2. **Required qualifications.** The screen. Hitting about 70% of these is usually enough to apply.
3. **Preferred qualifications.** Tie-breakers. Nice to have, rarely deal-breakers.
4. **About the team / company.** Domain clues for your cover letter and interview prep.

## Decoding common phrases

| Phrase | What it usually means |
|---|---|
| "Advanced Excel" | Pivot tables, XLOOKUP/INDEX-MATCH, conditional logic. Rarely VBA. |
| "Strong SQL" | Joins, GROUP BY, subqueries/CTEs, **window functions** |
| "Experience with BI tools" | Power BI or Tableau dashboards, often with DAX or calculated fields |
| "Stakeholder management" | You'll present to non-technical people and push back politely |
| "Experimentation" | A/B testing: hypothesis tests, sample sizes |
| "Python (pandas)" | Cleaning and analyzing data in notebooks |

## Domain signals

- **Healthcare:** HIPAA, claims, EHR (Epic/Cerner), ICD-10, readmissions, quality measures (HEDIS), value-based care.
- **Finance:** risk, fraud, credit, regulatory reporting, forecasting, P&L, reconciliation, Excel-heavy work.
- **Product / tech:** funnels, retention, DAU/MAU, cohorts, A/B tests, event data, "product sense".

> **Tip:** Don't count years of experience too literally. "2+ years" often accepts strong projects and internships. A portfolio project built on *domain-relevant* data (like the healthcare and finance datasets here) helps make up the difference.

## Your exercise

Open the 5 postings you saved. For each, list:
- 3 required skills you **have** (even partly)
- 3 required skills you **don't have yet**
- the domain keywords

You'll see the same gaps repeat, and that tells you where to focus.
`,
    resources: [
      { title: 'Video search: "how to read a data analyst job description"', url: 'https://www.youtube.com/results?search_query=how+to+read+data+analyst+job+description', kind: 'video' },
    ],
    practice: [
      {
        id: 'orient-3-p1', type: 'multi', concept: 'postings',
        prompt: 'Which of these are **healthcare** domain signals in a posting?',
        choices: ['ICD-10', 'DAU/MAU', 'HEDIS', 'Readmission rates', 'Chargebacks'],
        answers: [0, 2, 3],
        explanation: 'DAU/MAU is a product metric, and chargebacks are a payments/finance term.',
      },
    ],
    quiz: [
      {
        id: 'orient-3-q1', type: 'mcq', concept: 'postings',
        prompt: 'Which section of a posting tells you the most about the real day-to-day job?',
        choices: ['Preferred qualifications', 'Responsibilities', 'Benefits', 'Equal opportunity statement'],
        answer: 1,
        explanation: 'Responsibilities describe the work itself.',
      },
      {
        id: 'orient-3-q2', type: 'mcq', concept: 'postings',
        prompt: '"Strong SQL" in an analyst posting most likely includes:',
        choices: ['Only SELECT *', 'Joins, aggregation, CTEs and window functions', 'Database administration', 'Writing stored procedures in C'],
        answer: 1,
        explanation: 'Window functions are the most common "advanced" SQL topic in analyst interviews.',
      },
      {
        id: 'orient-3-q3', type: 'mcq', concept: 'postings',
        prompt: '"Experience with experimentation" signals that the team runs:',
        choices: ['Lab experiments', 'A/B tests', 'Server load tests', 'Focus groups'],
        answer: 1,
        explanation: 'In product and marketing analytics, experimentation means A/B testing.',
      },
      {
        id: 'orient-3-q4', type: 'multi', concept: 'postings',
        prompt: 'Which are **finance** domain signals?',
        choices: ['Fraud detection', 'Reconciliation', 'Cohort retention', 'Credit risk', 'EHR'],
        answers: [0, 1, 3],
        explanation: 'Cohort retention is mainly a product term; EHR is healthcare.',
      },
      {
        id: 'orient-3-q5', type: 'mcq', concept: 'postings',
        prompt: 'You meet about 70% of the required qualifications and none of the preferred ones. You should:',
        choices: ['Not apply', 'Apply, and tailor your resume to the requirements you meet', 'Wait until you meet 100%', 'Apply only if a recruiter contacts you'],
        answer: 1,
        explanation: 'Requirements are often a wish list. About 70% is a reasonable bar for applying.',
      },
    ],
    takeaways: ['Responsibilities = the real job; Required = the screen; Preferred = tie-breakers.', 'Learn the domain vocabulary of healthcare, finance and product.', 'Your skill gaps across postings are your study priorities.'],
    reflection: 'From your 5 saved postings, list the 3 skills that appear most often that you do NOT have yet. These are your priorities.',
  },
];
