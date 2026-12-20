import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const cms = { title: 'CMS data portal (data.cms.gov)', url: 'https://data.cms.gov/', kind: 'docs' as const, note: 'Search for "Hospital Readmissions Reduction Program" and hospital quality datasets' };
const kaggleData = { title: 'Kaggle Datasets', url: 'https://www.kaggle.com/datasets', kind: 'practice' as const, note: 'Free public datasets; check each dataset\'s license and documentation' };
const uci = { title: 'UCI Machine Learning Repository', url: 'https://archive.ics.uci.edu/', kind: 'docs' as const, note: 'Classic public datasets with documentation' };
const ghDocs = { title: 'GitHub Docs (official)', url: 'https://docs.github.com/', kind: 'docs' as const };
const blsOoh = { title: 'BLS Occupational Outlook Handbook', url: 'https://www.bls.gov/ooh/', kind: 'reading' as const, note: 'Official pay ranges and outlook by occupation' };
const blsOes = { title: 'BLS Occupational Employment and Wage Statistics (metro-area wages)', url: 'https://www.bls.gov/oes/', kind: 'reading' as const };
const hhsHipaa = { title: 'HHS: HIPAA for professionals', url: 'https://www.hhs.gov/hipaa/', kind: 'reading' as const, note: 'Includes the de-identification guidance (Safe Harbor and Expert Determination)' };

// Shared setup for the churn project (career-5): pre-subscription behaviour of each subscriber.
const CHURN_SETUP = `import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.metrics import roc_auc_score

ev = pd.read_csv('events.csv')
subs = pd.read_csv('subscriptions.csv')
ev = ev.drop_duplicates(subset=['user_id', 'event_name', 'event_time'])
ev = ev.merge(subs[['user_id', 'start_date']], on='user_id')
pre = ev[ev['event_time'] < ev['start_date']]          # only behaviour BEFORE the subscription started
counts = pre.pivot_table(index='user_id', columns='event_name', values='event_id', aggfunc='count', fill_value=0)
feat = counts[['session_start', 'create_project', 'share_project']].reset_index()
df = subs.merge(feat, on='user_id', how='left')
df[['session_start', 'create_project', 'share_project']] = df[['session_start', 'create_project', 'share_project']].fillna(0)
df['churned'] = (df['status'] == 'canceled').astype(int)
FEATURES = ['session_start', 'create_project', 'share_project']
X_train, X_test, y_train, y_test = train_test_split(df[FEATURES], df['churned'], test_size=0.3, random_state=42, stratify=df['churned'])
`;

export const careerPortfolioLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'career-1',
    title: 'Project 1: Hospital readmissions analysis (SQL + Power BI)',
    minutes: 60,
    objectives: [
      'Frame a readmissions question the way a hospital quality team would',
      'Compute a 30-day readmission rate with the correct denominator and segment it',
      'Plan the milestones, deliverables and Power BI report for a public-data version of the project',
      'Grade your own work with a rubric and turn it into resume bullets',
    ],
    body: `
## Why this project

Hospital readmissions are one of the most common analyst topics in US healthcare. Under the Medicare **Hospital Readmissions Reduction Program (HRRP)**, CMS reduces payments to hospitals with more readmissions than expected for certain conditions (heart failure and pneumonia are among them). So quality, finance and population-health teams all track readmission rates, and a project on them shows a healthcare hiring manager that you speak their language.

This guide is a real project spec. You do the core metric on the practice data here, then repeat it on public data and publish it (career-6 shows how).

## 1. Problem framing

A good framing names a **decision**, a **metric** and a **population**:

> *"Which inpatient populations have the highest 30-day readmission rates, and where should a care-transitions program (follow-up calls, medication review) focus first?"*

- **Metric:** 30-day readmission rate = readmitted stays ÷ **eligible index stays**. In our data \`readmitted_30d\` is only recorded for **Inpatient** encounters, so the denominator is inpatient stays, not all encounters (the structural-zero trap from the EDA lesson).
- **Population:** inpatient stays, cut by insurance, diagnosis, year.
- **Out of scope** (say so): causal claims ("Medicaid *causes* readmissions") and risk adjustment. Official CMS measures are **risk-adjusted** for patient mix; your unadjusted rates are descriptive.

## 2. Worked example on the practice data

\`\`\`sql
SELECT COALESCE(p.insurance_type, 'Unknown') AS insurance_type,
       COUNT(*) AS stays,
       SUM(e.readmitted_30d) AS readmissions,
       ROUND(100.0 * AVG(e.readmitted_30d), 1) AS readmit_rate_pct
FROM encounters e
JOIN patients p ON p.patient_id = e.patient_id
WHERE e.encounter_type = 'Inpatient'
GROUP BY 1
ORDER BY readmit_rate_pct DESC;
\`\`\`

In our data: 364 inpatient stays, 62 readmissions, **17.0%** overall. Medicaid is highest (21.0% on 81 stays) and Commercial lowest (14.7% on 143). "Unknown" shows 25% but on only **8 stays**: report it, flag the tiny n, and don't rank it.

## 3. Public data sources

Use stable entry points and search inside them (dataset pages move):

- **CMS data** (https://data.cms.gov/): search "Hospital Readmissions Reduction Program" for hospital-level excess readmission ratios, and the hospital quality datasets for readmission measures by hospital. These are **aggregated** (no patient rows), which is good: no PHI.
- **UCI Machine Learning Repository** (https://archive.ics.uci.edu/): the widely used "Diabetes 130-US hospitals" dataset has de-identified encounter-level rows with a readmission label. Read its documentation for how "<30" is defined.
- **Kaggle Datasets** (https://www.kaggle.com/datasets) and **Data.gov** (https://data.gov/): search "hospital readmissions". Check the license and the source of anything you use.

## 4. Milestones

1. **Scope (1 session).** Write the framing above in your own words, pick one dataset, read its data dictionary. Write down the metric definition before touching data.
2. **Load and profile (1–2 sessions).** Load into SQLite, PostgreSQL or Power BI. Row counts, nulls, date range, one row = what?
3. **Core SQL (2 sessions).** Overall rate; rate by payer, condition, year/quarter, hospital or region. Every rate shows its **n**.
4. **Validate.** Recompute the headline rate a second way (e.g. in Power BI or Excel). Check that segment counts add up to the total.
5. **Power BI report (2–3 sessions).** A one-page report: KPI card (rate + stays), bar chart by condition, trend line by quarter, slicers for payer and year. Measures such as \`Readmit Rate = DIVIDE(SUM(encounters[readmitted_30d]), COUNTROWS(encounters))\` with the visual filtered to Inpatient (or a \`CALCULATE\` filter inside the measure).
6. **Write-up (1 session).** Three findings, each with a number and a caveat; two recommendations; limitations.
7. **Publish** on GitHub (career-6) with screenshots of the report.

## 5. Deliverables

- \`queries/\` folder with commented SQL
- the \`.pbix\` (or screenshots plus a PDF export if the file is large)
- a README with framing, data source + license, method, findings, limitations, an "AI use" note
- a one-page summary a nurse manager could read in two minutes

## 6. Rubric

| Criterion | Needs work | Solid | Strong |
|---|---|---|---|
| Framing | No decision named | Clear question | Decision, metric, population and scope stated |
| Metric correctness | Wrong denominator | Correct rate | Correct rate, n shown, definition documented |
| Analysis depth | One overall number | 2–3 segments | Segments + trend + small-n handling |
| Validation | None | Totals reconcile | Independent recomputation documented |
| Communication | Chart dump | Clear report | Findings → caveats → recommendations |
| Reproducibility | Can't rerun | Queries saved | Anyone can rerun from the README |

## 7. On your resume

Use the bullet formula from career-7: *action + what + tool + result/impact*. Public-data projects cannot claim business impact, so the "result" is the **finding**:

- *Analyzed 364 inpatient stays in SQL to compute 30-day readmission rates by payer and diagnosis; identified heart failure (24%) and Medicaid stays (21%) as the highest-risk groups for a care-transitions program.*
- *Built a one-page Power BI report (KPI, trend, payer and diagnosis slicers) with documented DAX measures and reconciled totals.*

(Replace the numbers with your public-data results.)

## Common mistakes

- Dividing by **all** encounters (gives ~2%, wrong).
- Ranking groups with 8 stays next to groups with 143.
- Saying "Medicaid patients are readmitted more **because**…". You showed an association.
- Comparing your unadjusted rates to CMS's risk-adjusted ones as if they were the same measure.

> **Interview tip:** Expect "how did you define a readmission?" Answer with the numerator, the denominator, the 30-day window, and what you excluded. That one answer signals more healthcare fluency than any chart.

> **On the job:** Real readmission logic uses an index-stay table, excludes planned readmissions and transfers, and follows CMS measure specifications. Say you know these exist even though your project simplifies them.

> **AI in practice:** An assistant will happily write "readmission rate" as \`AVG(readmitted_30d)\` over the whole table. Always check the denominator yourself.
`,
    resources: [
      cms,
      uci,
      yt('hospital readmissions analysis power bi project', 'Healthcare readmissions dashboard projects'),
    ],
    downloads: ['encounters', 'patients'],
    practice: [
      {
        id: 'career-1-p1', type: 'sql', concept: 'readmission-rate',
        prompt: 'Compute the project\'s headline metric. Return one row with `inpatient_stays`, `readmissions` and `readmit_rate_pct` (readmissions ÷ inpatient stays × 100, rounded to 2 decimals).',
        solution: `SELECT COUNT(*) AS inpatient_stays,
       SUM(readmitted_30d) AS readmissions,
       ROUND(100.0 * AVG(readmitted_30d), 2) AS readmit_rate_pct
FROM encounters
WHERE encounter_type = 'Inpatient'`,
        hint: 'Filter to `encounter_type = \'Inpatient\'` first. `AVG` of a 0/1 column is the rate.',
        explanation: '364 stays, 62 readmissions, **17.03%**. Without the Inpatient filter the "rate" is 62 / 3,000 ≈ 2.07%, because the 2,636 non-inpatient rows can never be readmissions.',
      },
      {
        id: 'career-1-p2', type: 'sql', concept: 'readmission-segments',
        prompt: 'Readmission rate **by insurance type** for inpatient stays. Patients with no insurance on file go in a group called `Unknown`. Return `insurance_type`, `stays`, `readmissions`, `readmit_rate_pct` (rounded to 1 decimal).',
        solution: `SELECT COALESCE(p.insurance_type, 'Unknown') AS insurance_type,
       COUNT(*) AS stays,
       SUM(e.readmitted_30d) AS readmissions,
       ROUND(100.0 * AVG(e.readmitted_30d), 1) AS readmit_rate_pct
FROM encounters e
JOIN patients p ON p.patient_id = e.patient_id
WHERE e.encounter_type = 'Inpatient'
GROUP BY COALESCE(p.insurance_type, 'Unknown')`,
        hint: 'Join encounters to patients on `patient_id`; use `COALESCE(p.insurance_type, \'Unknown\')` in both SELECT and GROUP BY.',
        explanation: 'Medicaid 21.0% (81 stays), Self-pay 17.8% (45), Medicare 16.1% (87), Commercial 14.7% (143), Unknown 25.0% (**8** stays). The Unknown group belongs in the table, so totals reconcile to 364, but not in a "highest risk" headline: 2 readmissions out of 8 is noise.',
      },
      {
        id: 'career-1-p3', type: 'computed', concept: 'power-bi-measure',
        prompt: 'In **Power BI Desktop**, load `encounters.csv` and `patients.csv` (downloads below), relate them on `patient_id`, and create a measure for the readmission rate of **Inpatient** stays. Put it on a card and filter (slicer or filter pane) to `insurance_type = Medicaid`. What does the card show, as a **percentage with 2 decimals**?',
        query: `SELECT ROUND(100.0 * AVG(e.readmitted_30d), 2) FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE e.encounter_type = 'Inpatient' AND p.insurance_type = 'Medicaid'`,
        tolerance: 0.01,
        hint: '`Readmit Rate = CALCULATE(DIVIDE(SUM(encounters[readmitted_30d]), COUNTROWS(encounters)), encounters[encounter_type] = "Inpatient")`, formatted as a percentage. The relationship patients (1) → encounters (many) lets the patients slicer filter encounters.',
        explanation: '17 readmissions ÷ 81 Medicaid inpatient stays = **20.99%**. Putting the Inpatient filter **inside** the measure with `CALCULATE` means the number stays correct on any page, even where nobody remembered to add a visual-level filter.',
      },
      {
        id: 'career-1-p4', type: 'sql', concept: 'small-n',
        prompt: 'Readmission rate **by diagnosis** for inpatient stays, keeping only diagnoses with **at least 35 stays**. Return `diagnosis`, `stays`, `readmit_rate_pct` (1 decimal).',
        solution: `SELECT diagnosis,
       COUNT(*) AS stays,
       ROUND(100.0 * AVG(readmitted_30d), 1) AS readmit_rate_pct
FROM encounters
WHERE encounter_type = 'Inpatient'
GROUP BY diagnosis
HAVING COUNT(*) >= 35`,
        hint: 'Filter rows with WHERE, filter groups with HAVING COUNT(*) >= 35.',
        explanation: 'Five diagnoses qualify: Heart failure 24.4% (41), Major depressive disorder 22.7% (44), Pneumonia 20.5% (39), Low back pain 15.4% (39), Upper respiratory infection 12.8% (39). A minimum-n rule is a simple, defensible way to avoid headlining tiny groups; state the threshold in your README.',
      },
      {
        id: 'career-1-p5', type: 'mcq', concept: 'problem-framing',
        prompt: 'Which framing makes the strongest portfolio project?',
        choices: [
          '"Explore hospital data and find interesting insights."',
          '"Which inpatient groups have the highest 30-day readmission rates, so a care-transitions program knows where to focus first?"',
          '"Prove that Medicaid causes higher readmissions."',
          '"Build the most accurate readmission prediction model possible."',
        ],
        answer: 1,
        explanation: 'It names a decision (where to focus a program), a metric and a population. "Find insights" has no decision, so nothing tells you when you are done. "Prove causation" is not possible with observational data and no risk adjustment. "Most accurate model" is a different (ML) project and skips the descriptive analysis an analyst role expects first.',
      },
    ],
    quiz: [
      {
        id: 'career-1-q1', type: 'sql', concept: 'readmission-trend',
        prompt: 'Readmission rate **by year** (from `encounter_date`) for inpatient stays. Return `year` (text like `2024`), `stays`, `readmit_rate_pct` (1 decimal).',
        solution: `SELECT substr(encounter_date, 1, 4) AS year,
       COUNT(*) AS stays,
       ROUND(100.0 * AVG(readmitted_30d), 1) AS readmit_rate_pct
FROM encounters
WHERE encounter_type = 'Inpatient'
GROUP BY substr(encounter_date, 1, 4)`,
        explanation: '2024: 15.8% on 165 stays; 2025: 18.1% on 199 stays.',
      },
      {
        id: 'career-1-q2', type: 'mcq', concept: 'noise-vs-trend',
        prompt: 'The rate went from 15.8% (165 stays) in 2024 to 18.1% (199 stays) in 2025. A two-proportion z-test gives p ≈ 0.56. What do you write in the findings?',
        choices: [
          '"Readmissions rose 2.3 points year over year; the program is failing."',
          '"The rate was 15.8% in 2024 and 18.1% in 2025; with fewer than 200 stays per year this difference is consistent with random variation, so we cannot call it a trend yet."',
          '"Readmissions rose 15% (relative) and should be escalated."',
          'Leave the comparison out because it is not significant.',
        ],
        answer: 1,
        explanation: 'Report both numbers with their n and say plainly that the change is within noise (as in the hypothesis-testing lessons, p ≈ 0.56 is far from evidence of a change). Calling it a failure or escalating a relative change overstates it. Hiding it is also wrong: stakeholders will see the numbers anyway, and "no evidence of change" is a finding.',
      },
      {
        id: 'career-1-q3', type: 'sql', concept: 'readmission-segments',
        prompt: 'Is length of stay different for readmitted stays? For inpatient encounters, return `readmitted_30d`, `stays` and `avg_los` (average `length_of_stay`, 2 decimals).',
        solution: `SELECT readmitted_30d,
       COUNT(*) AS stays,
       ROUND(AVG(length_of_stay), 2) AS avg_los
FROM encounters
WHERE encounter_type = 'Inpatient'
GROUP BY readmitted_30d`,
        explanation: 'Not readmitted: 4.99 days (302 stays). Readmitted: 4.97 days (62). Practically no difference in our data. A "no difference" result is still worth one sentence in the write-up: it rules out an obvious hypothesis (short stays → readmissions).',
      },
      {
        id: 'career-1-q4', type: 'computed', concept: 'power-bi-measure',
        prompt: 'In your Power BI report, clear the insurance filter and filter the card to `diagnosis = Heart failure`. What readmission rate does it show (percentage, 2 decimals)?',
        query: `SELECT ROUND(100.0 * AVG(readmitted_30d), 2) FROM encounters WHERE encounter_type = 'Inpatient' AND diagnosis = 'Heart failure'`,
        tolerance: 0.01,
        explanation: '10 ÷ 41 = **24.39%**. Heart failure is one of the HRRP conditions, which makes it a natural headline for a healthcare audience.',
      },
      {
        id: 'career-1-q5', type: 'mcq', concept: 'small-n',
        prompt: 'Your table shows the "Unknown" insurance group with a 25.0% readmission rate on 8 stays, the highest of any group. How do you handle it?',
        choices: [
          'Headline it: unknown-insurance patients are the highest-risk group.',
          'Delete the rows so they don\'t distort the chart.',
          'Keep it in the table so totals reconcile, mark the small n, and exclude it from rankings and headlines.',
          'Impute Commercial for the missing values and recompute.',
        ],
        answer: 2,
        explanation: 'Two readmissions out of eight is noise. Keeping the row preserves reconciliation (segments sum to 364); a minimum-n rule keeps it out of the headline. Deleting rows silently breaks totals, and imputing a payer invents data.',
      },
      {
        id: 'career-1-q6', type: 'multi', concept: 'deliverables',
        prompt: 'Which belong in the published deliverables for this project? Select all that apply.',
        choices: [
          'Commented SQL for every number in the report',
          'A README stating the metric definition, data source and license, and limitations',
          'A note that rates are unadjusted and not comparable to CMS risk-adjusted measures',
          'A patient-level extract with names and birth dates so others can reproduce it',
          'Screenshots or a PDF export of the Power BI page',
        ],
        answers: [0, 1, 2, 4],
        explanation: 'Queries, a documented README, an honest limitation about risk adjustment, and visuals make the project reproducible and credible. A patient-level extract with identifiers must never be published, even if you found it somewhere; aggregated public data or the dataset\'s own download link is how others reproduce your work.',
      },
      {
        id: 'career-1-q7', type: 'mcq', concept: 'resume-bullet',
        prompt: 'Which resume bullet best represents this project?',
        choices: [
          'Responsible for analyzing hospital data using SQL and Power BI.',
          'Reduced hospital readmissions by 18% with a Power BI dashboard.',
          'Computed 30-day readmission rates for 364 inpatient stays in SQL and built a Power BI report; identified heart failure (24%) and Medicaid stays (21%) as top priorities for follow-up outreach.',
          'Expert in healthcare analytics, SQL, Power BI, DAX, Excel, Python and storytelling.',
        ],
        answer: 2,
        explanation: 'It has an action, the scale, the tools and a concrete finding. "Responsible for" describes a duty, not an outcome. "Reduced readmissions by 18%" claims an impact a portfolio project cannot have; an interviewer will ask how, and the answer ends the conversation. A list of skills belongs in the skills section, not a bullet.',
      },
    ],
    takeaways: [
      'Frame every project as decision + metric + population, and write the metric definition before you query.',
      'Readmission rate = readmitted stays ÷ eligible inpatient stays; show n next to every rate.',
      'Public-data projects report findings, not business impact; say what is unadjusted and descriptive.',
      'A rubric (framing, correctness, depth, validation, communication, reproducibility) tells you when you are done.',
    ],
    tips: [
      'Timebox the project to about 3 weeks at your pace (~10 h/week). A finished, documented project beats an ambitious unfinished one.',
      'Before you build the Power BI page, sketch it on paper: KPI, one bar chart, one trend, two slicers.',
    ],
    reflection: 'In three sentences, explain to a nurse manager what your readmission rate measures, what it does not account for, and which group you would focus on first and why.',
  },
  // ------------------------------------------------------------------
  {
    id: 'career-2',
    title: 'Project 2: Bank fraud and customer analysis (SQL + Excel)',
    minutes: 60,
    objectives: [
      'Frame a fraud-monitoring and customer-segment question for a retail bank',
      'Compute fraud rates by count and by dollars, and explain why they differ',
      'Build an Excel deliverable (PivotTables, lookups, one chart) that a finance stakeholder can use',
      'Evaluate the project with a rubric and write finance-ready resume bullets',
    ],
    body: `
## Why this project

Banks, card issuers and fintechs all hire analysts to monitor fraud, losses and customer behavior, and **Excel is still everywhere in finance**. A project that combines SQL (pull and aggregate) with a clean Excel workbook (the format finance teams actually pass around) is a strong signal for Chicago's banking and trading firms and for fintech roles in Austin and LA.

## 1. Problem framing

> *"Where is confirmed fraud concentrated (by category, merchant and account type), by count and by dollars, and how does customer spending differ by segment?"*

The decision: where a fraud team should tune rules or add review, and which segments a product team should target. Two metrics, both needed:

- **Fraud rate by count** = fraud transactions ÷ spending transactions
- **Fraud share by dollars** = fraud dollars ÷ spending dollars

In our data, spending is **negative** (\`amount < 0\`) and deposits are positive with category \`'Deposit'\`; deposits can't be card fraud here, so the population is \`category <> 'Deposit'\`.

## 2. Worked example on the practice data

\`\`\`sql
SELECT COUNT(*) AS txns,
       SUM(is_fraud) AS fraud_txns,
       ROUND(100.0 * AVG(is_fraud), 2) AS fraud_rate_pct,
       ROUND(100.0 * SUM(CASE WHEN is_fraud = 1 THEN -amount ELSE 0 END) / SUM(-amount), 2) AS fraud_dollar_pct
FROM transactions
WHERE category <> 'Deposit';
\`\`\`

In our data: 5,029 spending transactions, 62 confirmed fraud: **1.23% by count but 4.34% by dollars**. Fraud transactions are much larger than normal ones. Then break both down by category: Entertainment has the highest *rate* (1.99%), but Travel and Shopping together hold about two thirds of fraud *dollars*. Which matters more depends on the decision: losses (dollars) or customer friction and review workload (count).

## 3. Public data sources

- **Kaggle Datasets** (https://www.kaggle.com/datasets): search "credit card fraud". The best-known one has anonymized (PCA-transformed) features and very few fraud cases: good for imbalance, weak for business storytelling. Synthetic transaction datasets exist too; say so in your README when you use one.
- **Consumer Financial Protection Bureau** (https://www.consumerfinance.gov/): its Consumer Complaint Database (search on the site) has real complaints by product, issue, company and state. Good for a customer-side analysis ("which products and issues drive complaints in Illinois, Texas and California?").
- **FRED** (https://fred.stlouisfed.org/) for macro context (rates, delinquency series), and **FDIC** (https://www.fdic.gov/) for bank-level data.

## 4. Milestones

1. **Scope.** Pick fraud (Kaggle) or complaints (CFPB) as your main dataset; write the framing and the two metric definitions.
2. **SQL layer.** Rates by count and dollars by category, merchant, account type, month. Customer spend by segment.
3. **Excel workbook.** One sheet per question: a PivotTable, a chart, a short "what this shows" text box. Use \`XLOOKUP\` to bring segment onto transactions (transaction → account → customer), as in the Excel lessons.
4. **Validate.** The PivotTable grand totals must match your SQL totals exactly. Note the check in the README.
5. **Memo.** One page: three findings with numbers, what you'd monitor next, limitations (confirmed fraud labels lag; false negatives exist).
6. **Publish** (career-6).

## 5. Deliverables

- SQL file(s); an Excel workbook with a "README" tab (sources, definitions, last refresh); a one-page memo (PDF); repository README.

## 6. Rubric

| Criterion | Needs work | Solid | Strong |
|---|---|---|---|
| Metrics | Count only | Count and dollars | Both, with the reason they differ explained |
| Population | Includes deposits | Spending only | Population and sign convention documented |
| Excel craft | Hard-coded numbers | PivotTables + chart | Lookups, consistent formats, README tab, totals reconcile with SQL |
| Insight | Restates the table | Names top categories | Ties findings to a decision (rules, review queue, segment targeting) |
| Limitations | None | Mentions data is public/synthetic | Label lag, imbalance, what data you'd want next |

## 7. On your resume

- *Analyzed 5,000+ card transactions in SQL to profile confirmed fraud by category and account type; showed fraud was 1.2% of transactions but 4.3% of dollars, concentrated in travel and shopping.*
- *Built an Excel workbook (PivotTables, XLOOKUP joins, charts) reconciling to SQL totals, used as a one-page fraud summary.*

## Common mistakes

- Summing negative amounts and reporting "−$54,447 of fraud" (flip the sign and say "spend").
- Reporting **accuracy** for anything fraud-related: with ~1% fraud, "never fraud" is 98.8% accurate.
- Mixing deposits into spending averages.
- Mixing customers and accounts: a customer can have up to 3 accounts, so count customers with \`COUNT(DISTINCT customer_id)\`.

> **Interview tip:** Finance interviewers love "why do the count and dollar views disagree?" Have a crisp answer: fraud transactions are larger on average, so they are a bigger share of dollars than of count.

> **On the job:** Fraud teams care about **loss dollars**, **false-positive rate** (good customers declined) and **review queue capacity**. Mention the trade-off between catching more fraud and annoying more customers.

> **AI in practice:** Ask an assistant to draft the Excel formulas, then check one row by hand and check that PivotTable totals match SQL. Sign conventions are where AI-written finance logic most often goes wrong.
`,
    resources: [
      kaggleData,
      { title: 'Consumer Financial Protection Bureau (search: Consumer Complaint Database)', url: 'https://www.consumerfinance.gov/', kind: 'docs' as const },
      yt('excel pivot table fraud analysis project', 'Excel fraud and finance analysis projects'),
    ],
    downloads: ['transactions', 'accounts', 'customers'],
    practice: [
      {
        id: 'career-2-p1', type: 'sql', concept: 'fraud-rate',
        prompt: 'Fraud rate **by category** for spending transactions (exclude `Deposit`). Return `category`, `txns`, `fraud_txns` and `fraud_rate_pct` (fraud ÷ txns × 100, 2 decimals).',
        solution: `SELECT category,
       COUNT(*) AS txns,
       SUM(is_fraud) AS fraud_txns,
       ROUND(100.0 * AVG(is_fraud), 2) AS fraud_rate_pct
FROM transactions
WHERE category <> 'Deposit'
GROUP BY category`,
        hint: 'WHERE category <> \'Deposit\', GROUP BY category, and AVG(is_fraud) for the rate.',
        explanation: 'Entertainment is highest at 1.99% (15 of 752), Healthcare lowest at 0.54% (4 of 742). With only 4–15 fraud cases per category, rank differences of a few tenths of a point are fragile; say so.',
      },
      {
        id: 'career-2-p2', type: 'computed', concept: 'excel-pivot',
        prompt: 'In **Excel**, open `transactions.csv`. Filter out `Deposit` rows (or use a PivotTable with a category filter) and compute the **overall fraud rate** of spending transactions: fraud count ÷ transaction count, as a **percentage with 2 decimals**.',
        query: `SELECT ROUND(100.0 * AVG(is_fraud), 2) FROM transactions WHERE category <> 'Deposit'`,
        tolerance: 0.01,
        hint: '`=AVERAGEIFS(G:G, E:E, "<>Deposit")` gives the fraction (is_fraud is column G, category column E). Multiply by 100.',
        explanation: '62 ÷ 5,029 = **1.23%**. In a PivotTable: category in Filters (uncheck Deposit), is_fraud in Values as **Average**.',
      },
      {
        id: 'career-2-p3', type: 'sql', concept: 'fraud-dollars',
        prompt: 'Where are the fraud **dollars**? For confirmed fraud only, return `category`, `fraud_usd` (total fraud spend as a **positive** number, 2 decimals) and `pct_of_fraud_usd` (share of all fraud dollars × 100, 1 decimal).',
        solution: `SELECT category,
       ROUND(-SUM(amount), 2) AS fraud_usd,
       ROUND(100.0 * SUM(amount) / (SELECT SUM(amount) FROM transactions WHERE is_fraud = 1), 1) AS pct_of_fraud_usd
FROM transactions
WHERE is_fraud = 1
GROUP BY category`,
        hint: 'Filter `is_fraud = 1`. Flip the sign with `-SUM(amount)`. For the share, divide by a scalar subquery of all fraud dollars (the signs cancel).',
        explanation: 'Travel holds $24,157.64 (44.4%) and Shopping $11,905.24 (21.9%): about **66%** of fraud dollars from two categories, even though Entertainment has the highest fraud *rate*. Rate and dollar views answer different questions.',
      },
      {
        id: 'career-2-p4', type: 'mcq', concept: 'imbalance',
        prompt: 'A classmate\'s fraud project reports "my rule is 98.8% accurate". Fraud is 1.2% of spending transactions. What is your first question?',
        choices: [
          '"Which Excel version did you use?"',
          '"How does it compare with flagging nothing? And what are its precision and recall on the fraud cases?"',
          '"Can you get it to 99.9%?"',
          '"Did you include deposits?"',
        ],
        answer: 1,
        explanation: 'Predicting "never fraud" is already 98.8% accurate, so accuracy says nothing here. Precision (of flagged transactions, how many are fraud) and recall (of fraud, how much is caught) are what fraud teams use. Pushing accuracy higher is the wrong target; the deposit question is reasonable but secondary.',
      },
      {
        id: 'career-2-p5', type: 'computed', concept: 'excel-lookup',
        prompt: 'In **Excel**, bring `segment` onto each transaction: transactions → accounts (`account_id` → `customer_id`) → customers (`customer_id` → `segment`) with `XLOOKUP`. Then compute **average spending per customer in the Mass segment**: total spend (spending rows only, as a positive number) ÷ number of distinct Mass customers with spending. Answer in dollars, 2 decimals.',
        query: `SELECT ROUND(-SUM(t.amount) / COUNT(DISTINCT c.customer_id), 2) FROM customers c JOIN accounts a ON a.customer_id = c.customer_id JOIN transactions t ON t.account_id = a.account_id WHERE t.category <> 'Deposit' AND c.segment = 'Mass'`,
        tolerance: 0.01,
        hint: 'Two helper columns: `=XLOOKUP(B2, accounts!A:A, accounts!B:B)` for customer_id, then `=XLOOKUP(H2, customers!A:A, customers!G:G)` for segment. Distinct customers: a PivotTable with "Add this data to the Data Model" offers Distinct Count, or use `=COUNTA(UNIQUE(FILTER(...)))`.',
        explanation: 'Mass customers spent **$3,255.94** each on average (259 customers). Dividing by the number of *transactions* or *accounts* instead of distinct customers is the classic mistake here: a customer can hold up to three accounts.',
      },
    ],
    quiz: [
      {
        id: 'career-2-q1', type: 'sql', concept: 'fraud-rate',
        prompt: 'Fraud rate **by account type** for spending transactions. Return `account_type`, `txns`, `fraud_txns`, `fraud_rate_pct` (2 decimals).',
        solution: `SELECT a.account_type,
       COUNT(*) AS txns,
       SUM(t.is_fraud) AS fraud_txns,
       ROUND(100.0 * AVG(t.is_fraud), 2) AS fraud_rate_pct
FROM transactions t
JOIN accounts a ON a.account_id = t.account_id
WHERE t.category <> 'Deposit'
GROUP BY a.account_type`,
        explanation: 'Checking 1.22% (36 of 2,941), Savings 1.38% (21 of 1,526), Credit Card 0.89% (5 of 562). With 5 credit-card fraud cases, do not conclude that credit cards are "safer".',
      },
      {
        id: 'career-2-q2', type: 'mcq', concept: 'fraud-dollars',
        prompt: 'Fraud is 1.23% of spending transactions but 4.34% of spending dollars. What is the best explanation to give a stakeholder?',
        choices: [
          'The SQL must have a bug; the two numbers should match.',
          'Fraudulent transactions are larger on average than normal ones, so they make up a bigger share of dollars than of count.',
          'Deposits were included in the dollar figure.',
          'Fraud is rising over time.',
        ],
        answer: 1,
        explanation: 'If shares differ by count and by dollars, the average size differs. (In our synthetic data fraud amounts are about four times normal.) There is no bug and deposits were excluded; neither number says anything about a trend over time.',
      },
      {
        id: 'career-2-q3', type: 'computed', concept: 'fraud-dollars',
        prompt: 'In your Excel workbook, compute the **share of spending dollars that is confirmed fraud**: fraud spend ÷ all spend (spending rows only), as a percentage with 2 decimals.',
        query: `SELECT ROUND(100.0 * SUM(CASE WHEN is_fraud = 1 THEN amount ELSE 0 END) / SUM(amount), 2) FROM transactions WHERE category <> 'Deposit'`,
        tolerance: 0.01,
        explanation: '`=SUMIFS(D:D, G:G, 1, E:E, "<>Deposit") / SUMIFS(D:D, E:E, "<>Deposit")` = **4.34%**. Both sums are negative, so the ratio is positive.',
      },
      {
        id: 'career-2-q4', type: 'sql', concept: 'customer-segments',
        prompt: 'Customer view: for each `segment`, return `segment`, `customers` (distinct customers with at least one spending transaction) and `spend_per_customer` (total spend as a positive number ÷ customers, 2 decimals).',
        solution: `SELECT c.segment,
       COUNT(DISTINCT c.customer_id) AS customers,
       ROUND(-SUM(t.amount) / COUNT(DISTINCT c.customer_id), 2) AS spend_per_customer
FROM customers c
JOIN accounts a ON a.customer_id = c.customer_id
JOIN transactions t ON t.account_id = a.account_id
WHERE t.category <> 'Deposit'
GROUP BY c.segment`,
        explanation: 'Mass $3,255.94 (259), Affluent $2,968.08 (106), Private $2,746.40 (35). In our synthetic data, transactions are spread at random across accounts, so wealthier segments don\'t spend more here; on real data you would expect a different pattern. Say "in our data".',
      },
      {
        id: 'career-2-q5', type: 'mcq', concept: 'problem-framing',
        prompt: 'A fraud manager asks: "Should we add manual review for Entertainment or for Travel?" Entertainment has the higher fraud **rate**; Travel has far more fraud **dollars**. What is the best response?',
        choices: [
          'Entertainment, because rate is the only valid fraud metric.',
          'Travel, because dollars are the only valid fraud metric.',
          'It depends on the goal: if it is limiting losses, Travel; if review capacity is per transaction, compare expected dollars caught per review. Show both and the trade-off.',
          'Neither: the sample is too small to say anything.',
        ],
        answer: 2,
        explanation: 'Manual review costs time per transaction and saves fraud dollars, so the right comparison is dollars caught per review hour. Picking one metric by rule ignores the decision. The samples are small, which is worth a caveat, but the dollar gap is large enough to inform a decision.',
      },
      {
        id: 'career-2-q6', type: 'multi', concept: 'rubric',
        prompt: 'Which of these move the Excel deliverable from "Solid" to "Strong" on the rubric? Select all that apply.',
        choices: [
          'A README tab with sources, definitions and the sign convention',
          'PivotTable grand totals that match the SQL totals, with the check noted',
          'Hard-coding the final numbers so they never change',
          'Findings tied to a decision such as rule tuning or review capacity',
          'Using as many chart types as possible',
        ],
        answers: [0, 1, 3],
        explanation: 'Documentation, reconciliation and decision-linked insight are what a finance reviewer looks for. Hard-coded numbers break the audit trail, and chart variety adds clutter, not credibility.',
      },
      {
        id: 'career-2-q7', type: 'mcq', concept: 'resume-bullet',
        prompt: 'Which bullet is strongest for a finance analyst application?',
        choices: [
          'Used SQL and Excel to look at fraud data.',
          'Profiled 5,000+ card transactions in SQL and Excel; showed confirmed fraud was 1.2% of transactions but 4.3% of dollars, with two categories holding two thirds of fraud losses.',
          'Saved the bank $2M by detecting fraud.',
          'Passionate about fraud analytics and financial crime prevention.',
        ],
        answer: 1,
        explanation: 'Scale, tools and a specific finding in one line. "Looked at" has no result. "Saved $2M" is an impact a portfolio project cannot have. Passion statements belong (if anywhere) in a summary, not a bullet.',
      },
    ],
    takeaways: [
      'Report fraud by count and by dollars; explain the gap with average transaction size.',
      'Define the population (spending only) and the sign convention in writing.',
      'In finance, an Excel deliverable that reconciles to SQL and documents itself is worth more than a flashy chart.',
      'Accuracy is meaningless for rare events; talk about precision, recall and losses.',
    ],
    tips: [
      'Add a "Checks" sheet to every finance workbook: SQL total, Pivot total, difference (should be 0).',
      'If you use the CFPB complaint data, filter to Illinois, Texas and California to connect the project to your target cities.',
    ],
    reflection: 'Explain to a fraud manager, in plain words, why Entertainment can have the highest fraud rate while Travel has the most fraud dollars, and which you would prioritize.',
  },
  // ------------------------------------------------------------------
  {
    id: 'career-3',
    title: 'Project 3: Product funnel and retention (SQL + Python)',
    minutes: 65,
    objectives: [
      'Frame a funnel and retention question for a subscription product',
      'Build a user-level funnel with COUNT(DISTINCT) and handle duplicate events',
      'Compute week-1 retention overall and by cohort in SQL and pandas',
      'Package the analysis as a notebook with a rubric and resume bullets',
    ],
    body: `
## Why this project

Product analyst roles (common in Austin and LA tech, and in health-tech and fintech product teams everywhere) ask the same questions again and again: *where do users drop off, which channels bring users who convert, and do they come back?* A funnel + retention project shows you can work with **event data**, which looks nothing like a tidy claims table.

## 1. Problem framing

> *"Where in the journey from signup to paid do we lose the most users, which acquisition channels convert best, and what share of new users come back in their first week?"*

Metrics, defined before querying:

- **Funnel step reach** = distinct users who ever did the step ÷ users who signed up
- **Upgrade rate** = users with a subscription ÷ users
- **Week-1 retention** = users with a \`session_start\` on days 1–7 after their signup date ÷ users (day 0 = signup day, excluded)

## 2. Worked example on the practice data

\`\`\`sql
SELECT COUNT(DISTINCT CASE WHEN event_name = 'signup' THEN user_id END) AS signed_up,
       COUNT(DISTINCT CASE WHEN event_name = 'onboarding_complete' THEN user_id END) AS onboarded,
       COUNT(DISTINCT CASE WHEN event_name = 'session_start' THEN user_id END) AS started_session,
       COUNT(DISTINCT CASE WHEN event_name = 'create_project' THEN user_id END) AS created_project,
       COUNT(DISTINCT CASE WHEN event_name = 'upgrade' THEN user_id END) AS upgraded
FROM events;
\`\`\`

In our data: 1,500 → 1,255 → 1,112 → 961 → 295. The biggest *relative* drop is from creating a project to upgrading (961 → 295). Always count **distinct users**: the events table has **4 exact duplicate events** (same user, event and time, different \`event_id\`), the kind of logging glitch every real event pipeline has.

The same retention metric in pandas:

\`\`\`pyrun
import pandas as pd

users = pd.read_csv('users.csv')
ev = pd.read_csv('events.csv')
s = ev[ev['event_name'] == 'session_start'].merge(users[['user_id', 'signup_date']], on='user_id')
s['day'] = (pd.to_datetime(s['event_time']).dt.normalize() - pd.to_datetime(s['signup_date'])).dt.days
retained = s.loc[s['day'].between(1, 7), 'user_id'].unique()
print('week-1 retention:', round(users['user_id'].isin(retained).mean(), 3))
\`\`\`

About **30.4%** of users had a session in days 1–7.

## 3. Public data sources

- **Google BigQuery public datasets** (https://cloud.google.com/bigquery): search for the Google Analytics 4 obfuscated sample e-commerce dataset. Real event-style data; BigQuery has a free tier (check current limits on Google's site).
- **Kaggle Datasets** (https://www.kaggle.com/datasets): search "e-commerce events", "app user events" or "customer retention". Many are synthetic; say so.
- If no public dataset fits your question, a well-documented analysis of the practice data here is acceptable for one project, as long as you say it is synthetic.

## 4. Milestones

1. **Scope.** Write the three metric definitions. Decide the retention window and whether day 0 counts.
2. **Data checks.** Duplicates, event names, time zone and date range; users with events before signup.
3. **SQL.** Funnel counts; upgrade rate by channel and device; retention by signup-month cohort.
4. **Python notebook.** Reproduce the key numbers in pandas (cross-check against SQL), plot the funnel (bar chart) and the cohort retention (line or heatmap).
5. **Interpretation.** Which drop-off is largest; which channel converts best *and* on how many users; one experiment you'd propose (that becomes Project 4).
6. **Publish** the notebook with outputs (career-6).

## 5. Deliverables

- \`sql/\` with funnel and cohort queries; \`analysis.ipynb\` that runs top to bottom; 2–3 charts; README with definitions, findings, limitations and an AI-use note.

## 6. Rubric

| Criterion | Needs work | Solid | Strong |
|---|---|---|---|
| Definitions | Implicit | Written down | Written, with edge cases (day 0, duplicates, timezone) |
| Funnel | Event counts | Distinct-user counts | Distinct users + step conversion + biggest drop called out |
| Retention | One number | By cohort | By cohort with cohort sizes, explained variation |
| Cross-checks | None | SQL vs pandas match | Plus data-quality checks documented |
| Recommendation | None | "Improve onboarding" | Specific, testable hypothesis with a metric |

## 7. On your resume

- *Built a signup-to-paid funnel for 1,500 users from 20K events (SQL, pandas); found the largest drop between project creation and upgrade (961 → 295 users) and proposed a paywall-timing experiment.*
- *Computed week-1 retention by monthly cohort (23–39%) and upgrade rate by channel (Referral 26% vs Paid Search 16%).*

## Common mistakes

- Counting events instead of users (duplicates inflate every step).
- Retention denominators that include users who signed up too recently to have a full week.
- Ranking channels without showing users per channel (Email has only 113).
- Treating channel differences as causal: Referral users may differ in many ways.

> **Interview tip:** "Define retention" is one of the most common product-analyst questions. Give the event, the window, day 0 handling and the denominator.

> **On the job:** Product teams usually have a metrics layer or dashboard definitions. Your first week's job is often to find where your number and the dashboard's number disagree, and why.

> **AI in practice:** When an assistant writes funnel SQL, check whether it used \`COUNT(*)\` or \`COUNT(DISTINCT user_id)\` and whether it enforces step order (did the user upgrade *after* onboarding?).
`,
    resources: [
      kaggleData,
      { title: 'Google BigQuery (public datasets, free tier)', url: 'https://cloud.google.com/bigquery', kind: 'docs' as const },
      yt('product analytics funnel retention cohort analysis sql python', 'Funnel and cohort retention analysis'),
    ],
    practice: [
      {
        id: 'career-3-p1', type: 'sql', concept: 'funnel',
        prompt: 'Build the funnel in one row: return `signed_up`, `onboarded`, `started_session`, `created_project`, `upgraded`: the number of **distinct users** with at least one `signup`, `onboarding_complete`, `session_start`, `create_project` and `upgrade` event respectively.',
        solution: `SELECT COUNT(DISTINCT CASE WHEN event_name = 'signup' THEN user_id END) AS signed_up,
       COUNT(DISTINCT CASE WHEN event_name = 'onboarding_complete' THEN user_id END) AS onboarded,
       COUNT(DISTINCT CASE WHEN event_name = 'session_start' THEN user_id END) AS started_session,
       COUNT(DISTINCT CASE WHEN event_name = 'create_project' THEN user_id END) AS created_project,
       COUNT(DISTINCT CASE WHEN event_name = 'upgrade' THEN user_id END) AS upgraded
FROM events`,
        hint: '`COUNT(DISTINCT CASE WHEN event_name = \'...\' THEN user_id END)` once per step.',
        explanation: '1,500 → 1,255 → 1,112 → 961 → 295. Step conversion: 84%, 89%, 86%, then **31%** from creating a project to upgrading: that is where a product team would look first.',
      },
      {
        id: 'career-3-p2', type: 'python', concept: 'conversion-by-segment',
        prompt: 'Upgrade rate **by acquisition channel** in pandas. A user "upgraded" if they have a row in `subscriptions`. `result` must have one row per `acquisition_channel` with `users`, `upgraded` (count) and `upgrade_rate` (fraction, unrounded). The channel can be the index or a column.',
        starter: `import pandas as pd

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')

result = None  # your code here
`,
        solution: `import pandas as pd

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')
users['upgraded'] = users['user_id'].isin(subs['user_id']).astype(int)
result = users.groupby('acquisition_channel').agg(users=('user_id', 'count'), upgraded=('upgraded', 'sum'), upgrade_rate=('upgraded', 'mean'))`,
        hint: '`users[\'user_id\'].isin(subs[\'user_id\'])` gives a True/False flag. Then `groupby(\'acquisition_channel\').agg(...)` with named aggregations (count, sum, mean).',
        explanation: 'Referral 26.0% (181 users), Email 23.0% (113), Organic 20.3% (536), Social 18.2% (297), Paid Search 15.8% (373). This is a LEFT JOIN + GROUP BY in SQL. Don\'t use `current_plan != \'Free\'` as the flag without checking: in our data canceled users still show a paid plan.',
      },
      {
        id: 'career-3-p3', type: 'python', concept: 'retention',
        prompt: 'Overall **week-1 retention**: the fraction of all users with at least one `session_start` on **days 1–7** after their `signup_date` (day = event date minus signup date, in whole days). Store the unrounded fraction in `result`.',
        starter: `import pandas as pd

users = pd.read_csv('users.csv')
ev = pd.read_csv('events.csv')

result = None  # your code here
`,
        solution: `import pandas as pd

users = pd.read_csv('users.csv')
ev = pd.read_csv('events.csv')
s = ev[ev['event_name'] == 'session_start'].merge(users[['user_id', 'signup_date']], on='user_id')
s['day'] = (pd.to_datetime(s['event_time']).dt.normalize() - pd.to_datetime(s['signup_date'])).dt.days
retained = s.loc[s['day'].between(1, 7), 'user_id'].unique()
result = users['user_id'].isin(retained).mean()`,
        hint: 'Filter session_start events, merge in signup_date, compute `(event date − signup date).dt.days` (use `.dt.normalize()` to drop the time), keep days 1–7, then check which users appear.',
        explanation: '456 of 1,500 users = **0.304**. The denominator is **all** users, including those who never started a session; dividing by users with any session would inflate the rate.',
      },
      {
        id: 'career-3-p4', type: 'sql', concept: 'cohort-retention',
        prompt: 'Week-1 retention **by signup-month cohort**. Return `cohort` (`YYYY-MM` of `signup_date`), `users`, and `retained_pct` (users with a `session_start` on days 1–7 after signup ÷ users × 100, 1 decimal). Use `julianday(date(event_time)) - julianday(signup_date)` for the day number.',
        solution: `WITH retained AS (
  SELECT DISTINCT e.user_id
  FROM events e
  JOIN users u ON u.user_id = e.user_id
  WHERE e.event_name = 'session_start'
    AND julianday(date(e.event_time)) - julianday(u.signup_date) BETWEEN 1 AND 7
)
SELECT substr(u.signup_date, 1, 7) AS cohort,
       COUNT(*) AS users,
       ROUND(100.0 * COUNT(r.user_id) / COUNT(*), 1) AS retained_pct
FROM users u
LEFT JOIN retained r ON r.user_id = u.user_id
GROUP BY substr(u.signup_date, 1, 7)`,
        hint: 'A CTE of distinct retained user_ids, then LEFT JOIN users to it so non-retained users stay in the denominator. `COUNT(r.user_id)` counts only matches.',
        explanation: 'Cohorts range from 23.0% (2025-11) to 38.9% (2025-01) on 98–148 users each. With cohorts this small, swings of several points are expected noise; show cohort sizes on the chart.',
      },
      {
        id: 'career-3-p5', type: 'mcq', concept: 'event-data-quality',
        prompt: 'The events table has 20,220 rows but only 20,216 distinct (user, event, time) combinations. What does this mean for your funnel?',
        choices: [
          'Nothing; event_id is unique, so there are no duplicates.',
          'There are 4 duplicate events (logging glitches); counting distinct users per step makes the funnel immune to them, but any event-count metric needs deduplication.',
          'Four users must be deleted from the analysis.',
          'The table is corrupt and the project should switch datasets.',
        ],
        answer: 1,
        explanation: 'Duplicates with different surrogate ids are classic double-logging. Distinct-user metrics are unaffected; event counts (sessions per user) need `drop_duplicates` on the business key. Deleting users or abandoning the data overreacts to 4 rows out of 20K; document the check instead.',
      },
    ],
    quiz: [
      {
        id: 'career-3-q1', type: 'sql', concept: 'conversion-by-segment',
        prompt: 'Upgrade rate **by device**. Return `device`, `users`, `upgraded` (users with a subscription) and `upgrade_rate_pct` (1 decimal).',
        solution: `SELECT u.device,
       COUNT(*) AS users,
       COUNT(s.user_id) AS upgraded,
       ROUND(100.0 * COUNT(s.user_id) / COUNT(*), 1) AS upgrade_rate_pct
FROM users u
LEFT JOIN subscriptions s ON s.user_id = u.user_id
GROUP BY u.device`,
        explanation: 'Web 24.9% (317 users), iOS 19.8% (677), Android 16.2% (506). The LEFT JOIN keeps users without subscriptions; there is at most one subscription per user, so no row multiplication.',
      },
      {
        id: 'career-3-q2', type: 'python', concept: 'event-data-quality',
        prompt: 'How many rows in `events.csv` are **duplicates** of an earlier row on (`user_id`, `event_name`, `event_time`)? Store the count (an integer) in `result`.',
        starter: `import pandas as pd

ev = pd.read_csv('events.csv')
result = ev.duplicated().sum()   # does this catch them?
`,
        solution: `import pandas as pd

ev = pd.read_csv('events.csv')
result = int(ev.duplicated(subset=['user_id', 'event_name', 'event_time']).sum())`,
        hint: 'Each duplicate has its own `event_id`, so whole-row `duplicated()` finds none. Use `subset=`.',
        explanation: '**4** duplicates. `ev.duplicated()` returns 0 because the surrogate key `event_id` differs. Deduplicate on the business key, never on the surrogate id.',
      },
      {
        id: 'career-3-q3', type: 'python', concept: 'retention',
        prompt: 'Week-1 retention **by device** (same definition as before: a `session_start` on days 1–7 after signup; denominator = all users of that device). `result`: one row per `device` with the unrounded retention fraction (device as index or column).',
        starter: `import pandas as pd

users = pd.read_csv('users.csv')
ev = pd.read_csv('events.csv')

result = None  # your code here
`,
        solution: `import pandas as pd

users = pd.read_csv('users.csv')
ev = pd.read_csv('events.csv')
s = ev[ev['event_name'] == 'session_start'].merge(users[['user_id', 'signup_date']], on='user_id')
s['day'] = (pd.to_datetime(s['event_time']).dt.normalize() - pd.to_datetime(s['signup_date'])).dt.days
retained = s.loc[s['day'].between(1, 7), 'user_id'].unique()
users['retained'] = users['user_id'].isin(retained)
result = users.groupby('device')['retained'].mean()`,
        explanation: 'Web 35.6%, iOS 29.4%, Android 28.5%. Web also has the highest upgrade rate; a natural follow-up is whether web users differ in channel mix before concluding anything about the platform.',
      },
      {
        id: 'career-3-q4', type: 'mcq', concept: 'causal-claims',
        prompt: 'Referral users upgrade at 26% vs 15.8% for Paid Search. The marketing lead asks: "So if we move budget from Paid Search to referral bonuses, upgrades will go up?" Best answer?',
        choices: [
          'Yes, referral users convert 65% better, so upgrades will rise by 65%.',
          'Not necessarily: referred users may differ (more engaged, invited by teammates). The comparison shows association; a test of the referral bonus (or at least comparing similar users) would estimate the effect. Also, referral volume may not scale with budget.',
          'No, the difference is not real because Email has fewer users.',
          'Yes, because the data is from 2025.',
        ],
        answer: 1,
        explanation: 'Channel is not randomly assigned, so the gap mixes channel effect with user differences (selection). Scaling a channel also changes who comes through it. The 65% relative claim assumes causation; the Email remark is irrelevant to this comparison.',
      },
      {
        id: 'career-3-q5', type: 'mcq', concept: 'retention',
        prompt: 'Your notebook computes week-1 retention for **all** users, including users who signed up in the last 3 days before the data ends. What is the problem?',
        choices: [
          'None; more users means more precision.',
          'Those users have not had 7 days yet, so they can only count as "not retained": the metric is biased down. Exclude cohorts without a full window (or mark them incomplete).',
          'They should be counted as retained by default.',
          'Retention should use calendar weeks instead.',
        ],
        answer: 1,
        explanation: 'Incomplete windows are a classic retention bug (right-censoring). Our practice data has events well past the last signup, so it is safe here, but always check the data end date against the window. Counting them as retained is equally wrong; calendar weeks don\'t fix the censoring.',
      },
      {
        id: 'career-3-q6', type: 'multi', concept: 'deliverables',
        prompt: 'Which items would move this project to "Strong" on the rubric? Select all that apply.',
        choices: [
          'Metric definitions with edge cases (day 0, duplicates, time zone)',
          'Cohort chart labelled with cohort sizes',
          'SQL and pandas results cross-checked and matching',
          'A specific, testable hypothesis for the largest drop-off (e.g. show pricing earlier), with a success metric',
          'Event counts per step instead of distinct users, to make the funnel bigger',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'Clear definitions, sized cohorts, cross-checks and a testable recommendation are what separate strong product work. Event counts inflate the funnel with repeat events and duplicates.',
      },
      {
        id: 'career-3-q7', type: 'mcq', concept: 'resume-bullet',
        prompt: 'Which bullet best fits a product analyst resume?',
        choices: [
          'Built a signup-to-paid funnel for 1,500 users from 20K events (SQL, pandas); found the largest drop between project creation and upgrade (961 → 295) and proposed a paywall-timing A/B test.',
          'Increased conversion by 40% through funnel optimization.',
          'Did funnel analysis.',
          'Created 15 charts in Python showing user behavior.',
        ],
        answer: 0,
        explanation: 'It shows scale, tools, a specific finding and a next step. The "increased conversion" bullet claims impact that did not happen. "Did funnel analysis" has no content, and chart counts measure effort, not insight.',
      },
    ],
    takeaways: [
      'Event data needs distinct-user metrics and deduplication on the business key.',
      'Define retention precisely: event, window, day 0, denominator, incomplete cohorts.',
      'Show segment and cohort sizes next to every rate, and don\'t read channel differences as causal.',
      'A strong product project ends with a testable hypothesis, which leads straight into an A/B test.',
    ],
    tips: [
      'Cross-check one number between SQL and pandas before writing anything; if they disagree, you have found a definition question.',
    ],
    reflection: 'Explain your week-1 retention definition to a product manager, including what happens to users who signed up yesterday and why you count distinct users.',
  },
  // ------------------------------------------------------------------
  {
    id: 'career-4',
    title: 'Project 4: A/B test analysis (Python + stats)',
    minutes: 65,
    objectives: [
      'Frame an experiment readout: hypothesis, primary metric, guardrails and decision rule',
      'Run a sample-ratio-mismatch check before reading results',
      'Compute a two-proportion z-test, a confidence interval for the lift and a sample size in Python',
      'Write an honest readout and resume bullets for an experiment project',
    ],
    body: `
## Why this project

Experimentation is central to product analyst and product data scientist roles, and increasingly common in fintech and digital health. An A/B test readout shows the stats you learned in the experiments lessons applied end to end: **design → checks → test → decision**.

## 1. Problem framing

From Project 3: the biggest drop is between creating a project and upgrading. A testable hypothesis:

> *"Showing the upgrade prompt after a user's first project (instead of in settings) will increase the 30-day upgrade rate, without increasing cancellations."*

- **Primary metric:** upgrade rate within 30 days of assignment (one per user)
- **Guardrail metrics:** cancellation rate, support tickets, app crashes
- **Decision rule (written before looking):** ship if the lift is significant at α = 0.05 *and* the lower end of the 95% CI is above zero; otherwise iterate.

## 2. The analysis steps (with Python)

**Step 1: sample ratio mismatch (SRM).** With a 50/50 split of 10,000 users you expect 5,000 each. Observing 5,120 vs 4,880 gives χ² = 5.76, p ≈ 0.016: suspicious. SRM usually means broken assignment or logging, and it invalidates the comparison until explained.

\`\`\`pyrun
from scipy.stats import chisquare
print(chisquare([5120, 4880]))   # expected counts default to equal
\`\`\`

**Step 2: the test.** Suppose the split is fine: control converts 480 of 4,000 (12.0%), treatment 540 of 4,000 (13.5%).

\`\`\`pyrun
from statsmodels.stats.proportion import proportions_ztest, confint_proportions_2indep
z, p = proportions_ztest([540, 480], [4000, 4000])
low, high = confint_proportions_2indep(540, 4000, 480, 4000, method='wald')
print(f'z = {z:.2f}, p = {p:.4f}; diff 95% CI = [{low:.4f}, {high:.4f}]')
\`\`\`

p ≈ 0.044, lift +1.5 points (12.5% relative), CI ≈ [+0.04, +2.96] points. Significant, but the CI says the true lift could be almost nothing: a "ship, and keep monitoring" decision, not a triumph.

**Step 3: was it powered?** To detect 12% → 13.5% with 80% power at α = 0.05:

\`\`\`pyrun
from statsmodels.stats.power import NormalIndPower
from statsmodels.stats.proportion import proportion_effectsize
h = proportion_effectsize(0.135, 0.12)
print(round(NormalIndPower().solve_power(effect_size=h, alpha=0.05, power=0.8)))
\`\`\`

About **7,755 users per arm**. Our 4,000 per arm was under-powered for this effect size, which is one more reason to treat the borderline result cautiously.

**Step 4: an A/A sanity check on real data.** Split the practice \`users\` by even vs odd \`user_id\` (no treatment at all) and compare upgrade rates: 166/750 vs 129/750, **p ≈ 0.016**. Nothing was tested, yet p < 0.05. That is what a 5% false-positive rate looks like: about one A/A comparison in twenty "wins". It is why you pre-register one primary metric and don't go hunting through segments.

## 3. Public data sources

- **Kaggle Datasets** (https://www.kaggle.com/datasets): search "A/B test". Several real or realistic experiment datasets exist (e.g. mobile-game and landing-page tests); read how assignment worked.
- You can also **simulate** an experiment with \`np.random.default_rng(seed)\` and a known true effect, and show your analysis recovers it. Say clearly that it is simulated.

## 4. Milestones

1. Write the experiment brief: hypothesis, metrics, decision rule, sample size.
2. Load data, check assignment (SRM), check for users in both groups and pre-period balance.
3. Primary test + CI; guardrails; one pre-registered segment at most.
4. Readout: decision, effect with CI, risks, next test.
5. Publish notebook + one-page readout.

## 5. Deliverables

- \`experiment_brief.md\` (written *before* analysis), \`analysis.ipynb\`, a one-page readout, README.

## 6. Rubric

| Criterion | Needs work | Solid | Strong |
|---|---|---|---|
| Design | No hypothesis | Hypothesis + primary metric | Plus guardrails, decision rule and power calc written first |
| Validity checks | None | SRM checked | SRM, duplicates/cross-over, pre-period balance |
| Statistics | p-value only | Test + CI | Test, CI, relative and absolute lift, power context |
| Decision | "Significant!" | Ship / don't ship | Decision tied to CI and guardrails, with risks |
| Honesty | Segment fishing | One primary metric | States limitations and what would change the decision |

## 7. On your resume

- *Analyzed a 2-arm A/B test (8,000 users) in Python: SRM check, two-proportion z-test and 95% CI; recommended a cautious ship (+1.5 pt lift, CI +0.04 to +3.0 pts) and a powered follow-up test (~7.8K users/arm).*

## Common mistakes

- Reading results before the SRM check.
- **Peeking**: checking daily and stopping the first time p < 0.05 inflates false positives.
- Reporting only relative lift ("+12.5%!") without the absolute change and CI.
- Testing ten segments and reporting the one that "worked".

> **Interview tip:** Product DS and analyst interviews often include "the test was significant, would you ship?" A strong answer mentions the CI, guardrails, practical significance, novelty effects and whether the test was powered.

> **On the job:** Most companies use an experimentation platform that computes the stats. The analyst's value is in design, checks (SRM, logging), interpretation and the decision memo.

> **AI in practice:** Assistants often pick the wrong test (e.g. an independent t-test on paired data) or forget \`equal_var=False\`. Ask it to state its assumptions, then check them yourself.
`,
    resources: [
      kaggleData,
      { title: 'statsmodels documentation', url: 'https://www.statsmodels.org/stable/index.html', kind: 'docs' as const },
      yt('A/B test analysis python statsmodels sample ratio mismatch', 'A/B test analysis in Python'),
    ],
    practice: [
      {
        id: 'career-4-p1', type: 'python', concept: 'two-proportion-test',
        prompt: 'Control: 480 upgrades out of 4,000 users. Treatment: 540 out of 4,000. Run a **two-sided two-proportion z-test** and store the **p-value** (unrounded) in `result`.',
        starter: `from statsmodels.stats.proportion import proportions_ztest

result = None  # your code here
`,
        solution: `from statsmodels.stats.proportion import proportions_ztest

z, p = proportions_ztest([540, 480], [4000, 4000])
result = p`,
        hint: '`proportions_ztest(count=[...], nobs=[...])` returns `(z, p)`.',
        explanation: 'p ≈ **0.0443** (z ≈ 2.01). Order of the groups changes the sign of z, not the two-sided p-value. It uses the pooled proportion under H₀, as in the stats track.',
      },
      {
        id: 'career-4-p2', type: 'python', concept: 'confidence-interval',
        prompt: 'For the same test, compute the **lower bound** of the 95% Wald confidence interval for the difference in proportions (treatment − control), using the unpooled standard error √(p₁(1−p₁)/n₁ + p₂(1−p₂)/n₂) and z = 1.959964. Store the lower bound (a fraction, unrounded) in `result`.',
        starter: `import math

result = None  # your code here
`,
        solution: `import math

p1, n1 = 540 / 4000, 4000
p2, n2 = 480 / 4000, 4000
se = math.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)
result = (p1 - p2) - 1.959964 * se`,
        tolerance: 0.00001,
        hint: 'diff = 0.135 − 0.12 = 0.015; lower = diff − 1.959964 × se.',
        explanation: 'Lower ≈ **0.00039** and upper ≈ 0.0296, so the CI for the lift is about +0.04 to +2.96 percentage points. The test is significant, yet the plausible lift ranges from negligible to meaningful. That range belongs in the readout. (`confint_proportions_2indep(..., method=\'wald\')` gives the same.)',
      },
      {
        id: 'career-4-p3', type: 'numeric', concept: 'srm',
        prompt: 'An experiment meant to split 50/50 assigned 5,120 users to control and 4,880 to treatment. Compute the **chi-square statistic** for a sample-ratio-mismatch check: Σ (observed − expected)² / expected, with 5,000 expected in each group.',
        answer: 5.76, tolerance: 0.01,
        hint: 'Each group is off by 120: 120² / 5,000, twice.',
        explanation: '2 × 14,400 / 5,000 = **5.76**, which with 1 degree of freedom gives p ≈ 0.016. A 51.2/48.8 split sounds small, but at this sample size it is unlikely to be chance. Investigate assignment and logging before reading any outcome.',
      },
      {
        id: 'career-4-p4', type: 'python', concept: 'sample-size',
        prompt: 'How many users **per arm** do you need to detect an upgrade-rate change from 12% to 13.5% with 80% power at α = 0.05 (two-sided)? Use `proportion_effectsize(0.135, 0.12)` and `NormalIndPower().solve_power(...)`. Store the unrounded number in `result`.',
        starter: `from statsmodels.stats.power import NormalIndPower
from statsmodels.stats.proportion import proportion_effectsize

result = None  # your code here
`,
        solution: `from statsmodels.stats.power import NormalIndPower
from statsmodels.stats.proportion import proportion_effectsize

h = proportion_effectsize(0.135, 0.12)
result = NormalIndPower().solve_power(effect_size=h, alpha=0.05, power=0.8, ratio=1)`,
        tolerance: 1,
        hint: '`solve_power(effect_size=h, alpha=0.05, power=0.8, ratio=1)` solves for `nobs1`.',
        explanation: 'About **7,755** per arm. Small absolute lifts on low base rates need large samples. The 4,000-per-arm test above had well under 80% power for this effect.',
      },
      {
        id: 'career-4-p5', type: 'python', concept: 'aa-test',
        prompt: 'A/A check on the practice data: split `users` into even and odd `user_id`. "Converted" = has a row in `subscriptions`. Run a two-proportion z-test of conversion between the two halves and store the **p-value** in `result`.',
        starter: `import pandas as pd
from statsmodels.stats.proportion import proportions_ztest

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')

result = None  # your code here
`,
        solution: `import pandas as pd
from statsmodels.stats.proportion import proportions_ztest

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')
users['converted'] = users['user_id'].isin(subs['user_id']).astype(int)
users['half'] = users['user_id'] % 2
g = users.groupby('half')['converted'].agg(['sum', 'count'])
z, p = proportions_ztest(g['sum'].to_numpy(), g['count'].to_numpy())
result = p`,
        hint: 'Flag conversion with `isin`, make `half = user_id % 2`, aggregate sum and count per half, pass both arrays to `proportions_ztest`.',
        explanation: 'Odd ids: 166/750 (22.1%), even ids: 129/750 (17.2%), p ≈ **0.016**. No treatment exists, so this is a false positive, which happens about 5% of the time at α = 0.05. Lesson: one "significant" comparison is weak evidence; pre-register the primary metric and don\'t fish.',
      },
    ],
    quiz: [
      {
        id: 'career-4-q1', type: 'python', concept: 'two-proportion-test',
        prompt: 'A larger test: control 1,200 / 10,000, treatment 1,290 / 10,000. Store the two-sided p-value of the two-proportion z-test in `result`.',
        starter: `from statsmodels.stats.proportion import proportions_ztest

result = None
`,
        solution: `from statsmodels.stats.proportion import proportions_ztest

z, p = proportions_ztest([1290, 1200], [10000, 10000])
result = p`,
        explanation: 'p ≈ **0.054**: a +0.9 point lift that misses α = 0.05. Don\'t report "no effect"; report "inconclusive: the CI includes zero and small positive effects".',
      },
      {
        id: 'career-4-q2', type: 'mcq', concept: 'decision',
        prompt: 'Your test shows +1.5 points (p = 0.044), 95% CI +0.04 to +2.96 points, guardrails flat, and it was under-powered for this effect. What do you recommend?',
        choices: [
          'Ship and announce a 12.5% conversion improvement.',
          'Don\'t ship: the CI is too wide, so the test failed.',
          'Ship with monitoring (low risk, guardrails flat), report the lift with its CI, and note the true effect may be small; a follow-up or holdout can confirm it.',
          'Rerun the test until p < 0.01.',
        ],
        answer: 2,
        explanation: 'Evidence favors a positive effect and the downside looks limited, so a cautious ship with honest uncertainty is reasonable. Announcing the point estimate as certain oversells it. Rejecting a significant, low-risk result is overly conservative. Rerunning until a smaller p appears is p-hacking.',
      },
      {
        id: 'career-4-q3', type: 'mcq', concept: 'srm',
        prompt: 'Before reading results you find an SRM (p = 0.016 on a 50/50 design). What do you do?',
        choices: [
          'Ignore it; the outcome metric is what matters.',
          'Reweight the groups to 50/50 and proceed.',
          'Pause the readout and investigate assignment and logging (bots, redirects, app versions dropping events); only analyze once the cause is understood.',
          'Report the result with a footnote.',
        ],
        answer: 2,
        explanation: 'SRM means the groups may differ in ways besides the treatment (e.g. one arm lost some users\' events). Reweighting doesn\'t fix a biased sample, and a footnote doesn\'t either. Find the cause first.',
      },
      {
        id: 'career-4-q4', type: 'mcq', concept: 'peeking',
        prompt: 'A PM checks the dashboard every morning and wants to stop the test the first day p < 0.05. Why is this a problem?',
        choices: [
          'It isn\'t; earlier decisions are always better.',
          'Repeated looks give the noise many chances to cross the threshold, so the real false-positive rate ends up well above 5%.',
          'p-values can only be computed once per test.',
          'Dashboards round p-values incorrectly.',
        ],
        answer: 1,
        explanation: 'Each look is another chance for a false positive. Fix the sample size in advance, or use a method designed for continuous monitoring (sequential tests). There is nothing wrong with computing p-values often; the problem is stopping on them.',
      },
      {
        id: 'career-4-q5', type: 'multi', concept: 'guardrails',
        prompt: 'For "show the upgrade prompt after the first project", which are sensible **guardrail** metrics? Select all that apply.',
        choices: [
          'Cancellation rate of new subscribers',
          'Week-1 retention (does the prompt annoy free users?)',
          'Upgrade rate within 30 days',
          'App crash rate / page load time',
          'Number of A/B tests run this quarter',
        ],
        answers: [0, 1, 3],
        explanation: 'Guardrails catch harm: low-quality upgrades that cancel, users driven away, performance problems. The 30-day upgrade rate is the **primary** metric, not a guardrail. Number of tests run is a team metric unrelated to this experiment.',
      },
      {
        id: 'career-4-q6', type: 'mcq', concept: 'aa-test',
        prompt: 'Your A/A split of the practice users (even vs odd id) gives p ≈ 0.016. What is the correct interpretation?',
        choices: [
          'User ids cause conversion differences.',
          'With no treatment, this is a false positive; at α = 0.05 about 1 in 20 A/A comparisons will look significant. If repeated A/A tests failed much more often than 5%, the pipeline would be suspect.',
          'The z-test is invalid for 750 users.',
          'The data must contain an error.',
        ],
        answer: 1,
        explanation: 'α is exactly the rate at which true-null comparisons come out significant. Companies run many A/A tests and check that roughly 5% fail; a single failure is expected occasionally. 750 per group is plenty for a z-test on ~20% rates.',
      },
      {
        id: 'career-4-q7', type: 'numeric', concept: 'lift',
        prompt: 'Control 12.0%, treatment 13.5%. What is the **relative** lift, in percent?',
        answer: 12.5, tolerance: 0.05,
        explanation: '(13.5 − 12.0) / 12.0 = **12.5%** relative, which is 1.5 percentage points absolute. Always report both; "12.5% lift" alone sounds much bigger than "+1.5 points".',
      },
    ],
    takeaways: [
      'Write hypothesis, primary metric, guardrails, decision rule and sample size before the data arrives.',
      'Check SRM before reading outcomes.',
      'Report absolute and relative lift with a CI, and say whether the test was powered.',
      'An A/A "win" at p ≈ 0.016 is a reminder of what α means: pre-register, don\'t fish.',
    ],
    tips: [
      'Keep the experiment brief in the repo with a date before the analysis commit; it shows you didn\'t move the goalposts.',
    ],
    reflection: 'Explain to a product manager why a significant result with a CI of +0.04 to +2.96 points is good news but not a guarantee, and what you would do next.',
  },
  // ------------------------------------------------------------------
  {
    id: 'career-5',
    title: 'Project 5: Churn prediction model (ML)',
    minutes: 70,
    objectives: [
      'Frame churn prediction around a decision, a prediction time and a label',
      'Build leakage-free features from behavior before the prediction time',
      'Compare a model with a baseline using AUC and accuracy, and recognize leakage',
      'Report a weak model honestly and present the project on a resume',
    ],
    body: `
## Why this project

Churn (customers leaving) matters to subscription products, banks (closed accounts) and health plans (member disenrollment). A churn model project shows the ML lessons applied with the discipline employers want: **clear prediction time, no leakage, a baseline, honest evaluation**.

## 1. Problem framing

> *"At the moment a user starts a paid subscription, can we predict who will cancel, so customer success can reach out early?"*

- **Unit:** one subscriber (295 in our data)
- **Prediction time:** the subscription start date
- **Label:** \`churned\` = subscription status is \`canceled\`
- **Features:** only behavior **before** the start date (sessions, projects, shares)
- **Decision:** customer success can call maybe the top 10–20% riskiest users, so ranking quality (AUC, precision at the top) matters more than accuracy.

## 2. Worked example on the practice data

\`\`\`pyrun
${CHURN_SETUP}
model = make_pipeline(StandardScaler(), LogisticRegression()).fit(X_train, y_train)
print('churn rate:', round(df['churned'].mean(), 3))
print('baseline accuracy (predict "no churn"):', round((y_test == 0).mean(), 3))
print('model AUC:', round(roc_auc_score(y_test, model.predict_proba(X_test)[:, 1]), 3))
\`\`\`

Churn rate is 21.7%. The model's AUC is about **0.49**: no better than random ranking. In our synthetic data, cancellation was generated independently of behavior, so there is no signal to find. **That is a legitimate result.** In a real project you would say so, check for bugs, and propose better features (support tickets, usage trend, billing failures).

Now the trap. Add \`tenure_days\` (start date to end date, or to the data end for active users):

- Canceled users have, by construction, a recorded end date, so their tenure is shorter on average than active users' tenure up to today.
- AUC jumps to about **0.75**. It looks like a breakthrough; it is **leakage**: tenure is only known *after* the outcome. A count of \`cancel\` events gives AUC = 1.0 for the same reason.

When a model suddenly gets much better, suspect leakage first.

## 3. Public data sources

- **Kaggle Datasets** (https://www.kaggle.com/datasets): search "telco customer churn" (a widely used telecom dataset) or "bank customer churn". Read the column descriptions and flag columns that are only known after churn.
- **UCI Machine Learning Repository** (https://archive.ics.uci.edu/): search "churn" and also look for "bank marketing" for a related classification task.

## 4. Milestones

1. **Frame:** unit, prediction time, label, decision, capacity (how many can be contacted).
2. **Build the feature table** with a strict cutoff; write one sentence per feature on why it is known at prediction time.
3. **Baselines:** majority class; a simple rule (e.g. "few sessions").
4. **Model:** logistic regression first (interpretable), then one tree-based model; stratified split or, better, a **time-based** split.
5. **Evaluate:** AUC, precision and recall at the contact capacity, calibration plot; compare with baselines.
6. **Explain:** coefficients or feature importance; two example users.
7. **Write-up** with limitations and a monitoring plan; publish.

## 5. Deliverables

- Notebook (features → model → evaluation), a feature dictionary with "known at prediction time?" column, a one-page summary for customer success, README.

## 6. Rubric

| Criterion | Needs work | Solid | Strong |
|---|---|---|---|
| Framing | "Predict churn" | Label + features | Prediction time, label, decision and capacity |
| Leakage control | Post-outcome features | Cutoff stated | Feature dictionary with timing, leakage test documented |
| Evaluation | Accuracy only | AUC vs baseline | AUC, precision/recall at capacity, calibration, time split |
| Honesty | Overclaims | Reports metrics | Reports weak results plainly with next steps |
| Communication | Code only | Summary | Action-oriented summary for the business owner |

## 7. On your resume

- *Built a churn model (scikit-learn logistic regression) on 295 subscribers with leakage-free pre-subscription features; showed it did not beat a baseline (AUC 0.49) and identified a tenure leak that had inflated AUC to 0.75.*

That bullet is stronger than a fake "95% accuracy": it shows judgment, which is what interviewers probe.

## Common mistakes

- Using accuracy on imbalanced data (78.7% accuracy by predicting "no churn" for everyone).
- Features computed over the whole history, including after cancellation.
- Random splits when the business will predict the future: prefer training on older periods and testing on newer ones.
- Hiding a weak model instead of explaining it.

> **Interview tip:** "How would you know your model has leakage?" Good answers: suspiciously high performance, one dominant feature, a feature only known after the outcome, a big drop on a time-based holdout.

> **On the job:** A churn model is only useful if someone acts on it. Ask "how many users can the team contact per week?" and evaluate precision at that number.

> **AI in practice:** Assistants will gladly engineer features from the full table. Ask "is every feature available at prediction time?" for each one; that question catches most leakage.
`,
    resources: [
      kaggleData,
      { title: 'scikit-learn user guide', url: 'https://scikit-learn.org/stable/user_guide.html', kind: 'docs' as const },
      yt('customer churn prediction project data leakage', 'Churn prediction projects and data leakage'),
    ],
    practice: [
      {
        id: 'career-5-p1', type: 'python', concept: 'label-definition',
        prompt: 'Define the label: among **subscribers** (`subscriptions.csv`), what fraction have `status == \'canceled\'`? Store the unrounded fraction in `result`.',
        starter: `import pandas as pd

subs = pd.read_csv('subscriptions.csv')
result = None  # your code here
`,
        solution: `import pandas as pd

subs = pd.read_csv('subscriptions.csv')
result = (subs['status'] == 'canceled').mean()`,
        hint: 'The mean of a boolean column is the share of True values.',
        explanation: '64 of 295 = **0.217**. The denominator is subscribers, not all 1,500 users: free users cannot cancel a subscription they never had.',
      },
      {
        id: 'career-5-p2', type: 'python', concept: 'feature-engineering',
        prompt: 'Build the leakage-free feature table. Deduplicate events on (`user_id`, `event_name`, `event_time`), keep only events **before** each subscriber\'s `start_date` (compare the text columns: `event_time < start_date`), and count `session_start`, `create_project` and `share_project` per subscriber. `result`: one row per subscriber with `user_id`, `session_start`, `create_project`, `share_project` (0 when none) and `churned` (1 if canceled, else 0), in that column order.',
        starter: `import pandas as pd

ev = pd.read_csv('events.csv')
subs = pd.read_csv('subscriptions.csv')

result = None  # your code here
`,
        solution: `import pandas as pd

ev = pd.read_csv('events.csv')
subs = pd.read_csv('subscriptions.csv')
ev = ev.drop_duplicates(subset=['user_id', 'event_name', 'event_time'])
ev = ev.merge(subs[['user_id', 'start_date']], on='user_id')
pre = ev[ev['event_time'] < ev['start_date']]
counts = pre.pivot_table(index='user_id', columns='event_name', values='event_id', aggfunc='count', fill_value=0)
feat = counts[['session_start', 'create_project', 'share_project']].reset_index()
df = subs.merge(feat, on='user_id', how='left')
df[['session_start', 'create_project', 'share_project']] = df[['session_start', 'create_project', 'share_project']].fillna(0)
df['churned'] = (df['status'] == 'canceled').astype(int)
result = df[['user_id', 'session_start', 'create_project', 'share_project', 'churned']]`,
        hint: 'Merge `start_date` onto events, filter `event_time < start_date` ("YYYY-MM-DD HH:MM:SS" vs "YYYY-MM-DD" compares correctly as text), then `pivot_table(..., aggfunc=\'count\', fill_value=0)`. Left-merge onto subscriptions so every subscriber stays.',
        explanation: '295 rows. Subscribers average about 2.8 sessions, 1.3 projects and 0.45 shares before subscribing. The cutoff is the whole point: every feature is known on the day the prediction would be made.',
      },
      {
        id: 'career-5-p3', type: 'python', concept: 'baseline',
        prompt: 'The setup code builds the features and a stratified 70/30 split (`random_state=42`). What **accuracy** does the baseline "predict no churn for everyone" get on `y_test`? Store it in `result`.',
        starter: CHURN_SETUP + `
result = None  # your code here
`,
        solution: CHURN_SETUP + `
result = (y_test == 0).mean()`,
        hint: 'Predicting 0 for everyone is correct exactly when y_test is 0.',
        explanation: '**0.787** (70 of 89 test users did not churn). Any model must beat this to be worth anything, and accuracy will barely move even for a useful model, which is why we use AUC and precision/recall.',
      },
      {
        id: 'career-5-p4', type: 'python', concept: 'model-evaluation',
        prompt: 'Fit `make_pipeline(StandardScaler(), LogisticRegression())` on `X_train, y_train` and store the **test AUC** (`roc_auc_score` on predicted probabilities of class 1) in `result`.',
        starter: CHURN_SETUP + `
result = None  # your code here
`,
        solution: CHURN_SETUP + `
model = make_pipeline(StandardScaler(), LogisticRegression()).fit(X_train, y_train)
result = roc_auc_score(y_test, model.predict_proba(X_test)[:, 1])`,
        tolerance: 0.001,
        hint: '`model.predict_proba(X_test)[:, 1]` gives the churn probabilities.',
        explanation: 'AUC ≈ **0.49**: no ranking ability. Churn in our synthetic data was generated independently of these behaviors. On a real project, report this plainly, double-check the pipeline, and list the features you would add next.',
      },
      {
        id: 'career-5-p5', type: 'multi', concept: 'leakage',
        prompt: 'Prediction time = subscription start. Which features would **leak** the label? Select all that apply.',
        choices: [
          'Number of `cancel` events for the user',
          'Days from subscription start to end date (or to today if active)',
          'Sessions in the 30 days before subscribing',
          'Acquisition channel at signup',
          'Number of support tickets filed in the month after cancellation',
        ],
        answers: [0, 1, 4],
        explanation: 'Cancel events, tenure up to the end date and post-cancellation tickets are only known after the outcome. Pre-subscription sessions and signup channel are known at prediction time and are legitimate.',
      },
    ],
    quiz: [
      {
        id: 'career-5-q1', type: 'python', concept: 'leakage',
        prompt: 'Demonstrate the tenure leak. Add `tenure_days` = days from `start_date` to `end_date` (use `2026-01-31` for active users with no end date) as a fourth feature, refit the same pipeline on a fresh split with the same settings, and store the test AUC in `result`.',
        starter: CHURN_SETUP + `
result = None  # your code here
`,
        solution: CHURN_SETUP + `
end = pd.to_datetime(df['end_date']).fillna(pd.Timestamp('2026-01-31'))
df['tenure_days'] = (end - pd.to_datetime(df['start_date'])).dt.days
F2 = FEATURES + ['tenure_days']
X_train, X_test, y_train, y_test = train_test_split(df[F2], df['churned'], test_size=0.3, random_state=42, stratify=df['churned'])
model = make_pipeline(StandardScaler(), LogisticRegression()).fit(X_train, y_train)
result = roc_auc_score(y_test, model.predict_proba(X_test)[:, 1])`,
        tolerance: 0.001,
        explanation: 'AUC ≈ **0.75**, up from 0.49, from a feature that is only known once the subscription has ended. This is how leakage usually looks: a big, too-good jump from one feature. It would collapse in production.',
      },
      {
        id: 'career-5-q2', type: 'mcq', concept: 'honest-reporting',
        prompt: 'Your leakage-free model has AUC 0.49. What goes in the README?',
        choices: [
          'Nothing about the AUC; show the 0.75 model instead.',
          'The 0.49 result, the baseline, the checks you ran, why the available features may not carry signal, and what data you would add next.',
          'Delete the project; it failed.',
          'Report accuracy (0.787) instead, which sounds better.',
        ],
        answer: 1,
        explanation: 'Showing that you found and rejected a leak, and that you report weak results honestly, is exactly the judgment interviewers look for. Showing the leaky model is misleading, and reporting accuracy that equals the baseline hides the truth.',
      },
      {
        id: 'career-5-q3', type: 'mcq', concept: 'precision-at-capacity',
        prompt: 'Customer success can contact 30 subscribers per month. Which evaluation is most useful to them?',
        choices: [
          'Overall accuracy',
          'Precision among the 30 highest-risk users (how many of them would actually churn) and how many churners that catches',
          'R²',
          'Number of features in the model',
        ],
        answer: 1,
        explanation: 'The decision is "whom do we call", so evaluate the top of the ranking at the team\'s capacity. Accuracy is dominated by the majority class, R² is for regression, and feature count says nothing about usefulness.',
      },
      {
        id: 'career-5-q4', type: 'numeric', concept: 'precision-at-capacity',
        prompt: 'The model flags 40 users as highest risk. 14 of them actually cancel. What is the precision of the flagged list (as a decimal)?',
        answer: 0.35, tolerance: 0.001,
        explanation: '14 / 40 = **0.35**. Compare it with the base rate (about 0.22): the list is 1.6 times richer in churners than random calls would be.',
      },
      {
        id: 'career-5-q5', type: 'mcq', concept: 'time-split',
        prompt: 'The business will score new subscribers each month. Which validation split best matches that use?',
        choices: [
          'Random 70/30 split of all subscribers',
          'Train on subscribers who started before a cutoff date and test on those who started after',
          'Test on the training data',
          'Split by user_id parity',
        ],
        answer: 1,
        explanation: 'A time-based split mimics predicting the future from the past and exposes drift and subtle leakage. A random split is acceptable for a first pass but optimistic. Testing on training data measures memorization; parity splits are just another random split.',
      },
      {
        id: 'career-5-q6', type: 'mcq', concept: 'resume-bullet',
        prompt: 'Which bullet presents this project best?',
        choices: [
          'Built a 95% accurate churn model.',
          'Built a churn model on 295 subscribers with leakage-free pre-subscription features; benchmarked against a majority baseline, found and removed a tenure leak that inflated AUC from 0.49 to 0.75.',
          'Used machine learning, AI and big data to predict churn.',
          'Applied logistic regression.',
        ],
        answer: 1,
        explanation: 'It shows scale, rigor (baseline, leakage) and judgment. "95% accurate" is false here and would collapse at the first follow-up question. Buzzwords and a bare method name say nothing about what you did or found.',
      },
    ],
    takeaways: [
      'Fix the prediction time first; every feature must be known at that time.',
      'Always compare with a baseline; on imbalanced labels, use AUC and precision/recall at capacity.',
      'A sudden jump in performance from one feature is a leakage alarm.',
      'Reporting a weak model honestly, with next steps, is a strength in a portfolio.',
    ],
    tips: [
      'Add a "known at prediction time?" column to your feature dictionary. It takes five minutes and prevents most leakage.',
    ],
    reflection: 'Explain to a customer success manager why the model that scored 0.75 can\'t be used and what the 0.49 model tells you.',
  },
  // ------------------------------------------------------------------
  {
    id: 'career-6',
    title: 'Publishing projects on GitHub',
    minutes: 50,
    objectives: [
      'Structure a project repository and README that a hiring manager can scan in two minutes',
      'Write an honest "AI use" note',
      'Keep repos clean: .gitignore, no secrets, no large raw data, reproducible environment',
      'Never publish PHI or PII: apply de-identification and small-cell suppression',
    ],
    body: `
## What a reviewer does with your repo

A hiring manager or recruiter usually spends a few minutes on a portfolio link. They read the **README**, glance at one chart and maybe open one query or notebook. So the README is the product; the code is the evidence.

## Repository structure

\`\`\`
readmissions-analysis/
├── README.md
├── data/
│   └── README.md          # where to download the data + license (raw files not committed)
├── sql/
│   ├── 01_profile.sql
│   └── 02_readmission_rates.sql
├── notebooks/
│   └── analysis.ipynb     # runs top to bottom
├── reports/
│   ├── dashboard.png
│   └── summary.pdf
├── requirements.txt       # e.g. pandas, matplotlib (pin versions)
└── .gitignore
\`\`\`

## README structure (in this order)

1. **Title + one-line summary**: "30-day readmission rates by payer and diagnosis (SQL, Power BI)".
2. **Key findings**: 3 bullets with numbers, and one chart image.
3. **Question and decision**: the framing from the project guide.
4. **Data**: source with link, license/terms, date pulled, row counts, what one row is.
5. **Method**: metric definitions, steps, validation checks.
6. **Limitations**: unadjusted, small n, public/synthetic data.
7. **How to reproduce**: download steps, \`pip install -r requirements.txt\`, run order.
8. **AI use** (see below).
9. **About me / contact**: one line and LinkedIn.

## The "AI use" note

Employers know candidates use AI tools. What they want to know is whether *you* understand and verified the work. A short, specific note builds trust:

> **AI use.** I used an AI assistant to draft initial SQL for the cohort query and to suggest chart formatting. I verified every query by checking row counts and recomputing the headline rate in Power BI; I rewrote the readmission denominator, which the draft got wrong. All findings and wording are my own.

Keep it factual: what you used it for, how you verified, what you changed. Don't hide it, and don't let it dominate. (career-10 covers talking about this in interviews.)

## Repo hygiene

- **.gitignore**: data files, \`.env\`, \`__pycache__/\`, \`.ipynb_checkpoints/\`, large \`.pbix\` versions, OS files.
- **No secrets.** API keys go in environment variables or a \`.env\` file that is ignored. If you ever commit a key, **revoke/rotate it** immediately: deleting it in a new commit leaves it in the history.
- **Large files.** GitHub blocks files over 100 MiB (and warns above 50 MiB; check GitHub Docs for current limits). Link to the source instead of committing big raw data.
- **Notebooks.** Restart and run all before committing, so outputs match the code. Clear outputs that print raw rows.
- **Commits.** Small, descriptive messages ("Add payer breakdown and minimum-n rule"), not "update".
- **Pin 3–6 repos** on your GitHub profile and add a profile README linking to them.

## No PHI, ever

Even for practice, act as if you handle real patient data. Under HIPAA, the **Safe Harbor** de-identification method removes 18 types of identifiers, including names, geographic units smaller than a state (with a limited ZIP-code exception), all date elements except the year, phone numbers, emails, medical record and account numbers, and full-face photos. See the HHS guidance for the full list. Practical rules for a portfolio:

- Use **aggregated public data** or synthetic data, and say which.
- Publish **aggregates**, not patient rows.
- Apply **small-cell suppression**: hide counts below a threshold. CMS, for example, generally does not allow publishing cells with counts from 1 to 10. Check the rules of whatever data you use.
- Never paste real patient or customer data into AI tools or public repos. In a job, follow your employer's policy.

Small-cell suppression in SQL on the practice data:

\`\`\`sql
SELECT city, insurance_type,
       CASE WHEN COUNT(*) < 11 THEN NULL ELSE COUNT(*) END AS patients_shown
FROM patients
WHERE insurance_type IS NOT NULL
GROUP BY city, insurance_type;
\`\`\`

In our data, 11 of the 32 city × insurance cells are suppressed. Watch out for **complementary disclosure**: if you publish a row total, a single suppressed cell can be recovered by subtraction.

> **Interview tip:** If asked "how did you handle sensitive data?", mention aggregation, suppression and the AI/PHI rule. Healthcare employers listen for this.

> **On the job:** Health systems, insurers and banks have data-governance rules about what leaves the building. Your portfolio habits show you'll follow them.

> **AI in practice:** An assistant can draft a README from your notebook. Edit it so the findings and limitations are yours, and delete any invented claims.
`,
    resources: [
      ghDocs,
      hhsHipaa,
      yt('data analyst portfolio github readme', 'Data analyst GitHub portfolio and README'),
    ],
    practice: [
      {
        id: 'career-6-p1', type: 'sql', concept: 'small-cell-suppression',
        prompt: 'Prepare a publishable table: patients by `city` and `insurance_type` (exclude NULL insurance). Return `city`, `insurance_type` and `patients_shown`: the patient count, or **NULL** when the count is below 11.',
        solution: `SELECT city, insurance_type,
       CASE WHEN COUNT(*) < 11 THEN NULL ELSE COUNT(*) END AS patients_shown
FROM patients
WHERE insurance_type IS NOT NULL
GROUP BY city, insurance_type`,
        hint: '`CASE WHEN COUNT(*) < 11 THEN NULL ELSE COUNT(*) END`.',
        explanation: '32 cells, 11 suppressed (mostly Self-pay and some Medicaid cells). Suppression protects small groups from re-identification. If you also publish city totals, check whether a suppressed cell could be recovered by subtraction.',
      },
      {
        id: 'career-6-p2', type: 'python', concept: 'de-identification',
        prompt: 'Make a Safe-Harbor-style extract of `patients.csv` for a demo: drop `patient_id`, `first_name`, `last_name` and `city` (smaller than a state), and replace `birth_date` with `birth_year` (integer). `result`: a DataFrame with columns `sex`, `birth_year`, `state`, `insurance_type`, in that order, one row per patient.',
        starter: `import pandas as pd

patients = pd.read_csv('patients.csv')
result = None  # your code here
`,
        solution: `import pandas as pd

patients = pd.read_csv('patients.csv')
out = patients.copy()
out['birth_year'] = pd.to_datetime(out['birth_date']).dt.year
result = out[['sex', 'birth_year', 'state', 'insurance_type']]`,
        hint: '`pd.to_datetime(...).dt.year` gives the year. Select the four columns in order.',
        explanation: 'Names, the record id, city and full dates are gone; year and state remain. Real Safe Harbor also requires aggregating ages over 89 and having no actual knowledge that the rest could identify someone. Our data is synthetic, so the point is the habit.',
      },
      {
        id: 'career-6-p3', type: 'multi', concept: 'gitignore',
        prompt: 'Which should normally be in a portfolio repo\'s `.gitignore`? Select all that apply.',
        choices: ['`.env`', '`data/raw/`', '`.ipynb_checkpoints/`', '`README.md`', '`requirements.txt`'],
        answers: [0, 1, 2],
        explanation: 'Secrets, raw data (link to the source instead) and notebook checkpoint folders stay out. The README and requirements file are what make the project understandable and reproducible.',
      },
      {
        id: 'career-6-p4', type: 'mcq', concept: 'secrets',
        prompt: 'You notice you committed and pushed an API key two commits ago. What do you do first?',
        choices: [
          'Delete the line and commit again; it\'s gone.',
          'Revoke or rotate the key at the provider, then remove it from the code (and consider rewriting history); move it to an ignored `.env`.',
          'Make the repo private for a day.',
          'Nothing; nobody reads old commits.',
        ],
        answer: 1,
        explanation: 'Once pushed, the key is in the history and may already have been copied (automated scanners look for keys in public repos). Rotating it is the only real fix. A new commit doesn\'t remove history, and making the repo private later doesn\'t undo exposure.',
      },
    ],
    quiz: [
      {
        id: 'career-6-q1', type: 'mcq', concept: 'readme',
        prompt: 'A recruiter opens your repo. What should they see first in the README?',
        choices: [
          'Installation instructions',
          'A title, a one-line summary, and 3 key findings with numbers and one chart',
          'Your full code listing',
          'A list of every library you used',
        ],
        answer: 1,
        explanation: 'Lead with the outcome. Reproduction steps and libraries belong lower down, for the technical reviewer who keeps reading.',
      },
      {
        id: 'career-6-q2', type: 'multi', concept: 'ai-use-note',
        prompt: 'Which belong in a good "AI use" note? Select all that apply.',
        choices: [
          'What you used the assistant for (e.g. first-draft SQL, chart styling)',
          'How you verified the output (row counts, recomputing the headline number)',
          'An example of something you corrected',
          'A claim that you used no tools at all, when you did',
          'The full chat transcript pasted into the README',
        ],
        answers: [0, 1, 2],
        explanation: 'Specific use, verification and a correction show judgment. A false "no AI" claim is a credibility risk, and a full transcript buries the README; link to it if you really want to share it.',
      },
      {
        id: 'career-6-q3', type: 'mcq', concept: 'phi',
        prompt: 'You found a hospital dataset online with patient names and dates of service. It would make a great project. What do you do?',
        choices: [
          'Use it, since it is already public.',
          'Use it, but only show the names in screenshots.',
          'Don\'t use or redistribute it; choose an aggregated or properly de-identified dataset instead.',
          'Use it and add a disclaimer.',
        ],
        answer: 2,
        explanation: 'Data that looks leaked or improperly shared is not yours to analyze or republish, and a healthcare hiring manager would see it as a red flag. A disclaimer doesn\'t fix it. Plenty of good aggregated and de-identified data exists.',
      },
      {
        id: 'career-6-q4', type: 'mcq', concept: 'complementary-disclosure',
        prompt: 'Your table suppresses Dallas × Self-pay (3 patients) but also publishes the Dallas total and the other Dallas cells. What is the problem?',
        choices: [
          'None; the cell is suppressed.',
          'The suppressed value can be recovered by subtracting the published cells from the total, so a second cell (or the total) must also be suppressed.',
          'Totals are never allowed.',
          'Suppression only applies to Medicaid.',
        ],
        answer: 1,
        explanation: 'This is complementary disclosure. Statistical agencies suppress a second cell or round totals to prevent it. Totals are fine when they can\'t be used to back out a hidden cell.',
      },
      {
        id: 'career-6-q5', type: 'mcq', concept: 'repo-hygiene',
        prompt: 'Your 300 MB raw CSV fails to push. Best fix?',
        choices: [
          'Split the CSV into 3 parts and commit them all.',
          'Commit a small sample or none at all, and document in `data/README.md` how to download the full file from its source.',
          'Zip it and commit the zip.',
          'Paste it into the README.',
        ],
        answer: 1,
        explanation: 'Repos are for code and documentation. Linking to the source keeps the repo small and respects the data license. Splitting or zipping bloats the history; tools like Git LFS exist, but you rarely need them for a portfolio.',
      },
      {
        id: 'career-6-q6', type: 'multi', concept: 'reproducibility',
        prompt: 'Which make a notebook project reproducible for a reviewer? Select all that apply.',
        choices: [
          'A `requirements.txt` with pinned versions',
          'Restart-and-run-all before committing, so outputs match the code',
          'Relative paths like `data/encounters.csv` rather than `C:\\Users\\me\\Desktop\\...`',
          'Cells that must be run in a specific undocumented order',
          'Run-order instructions in the README',
        ],
        answers: [0, 1, 2, 4],
        explanation: 'Pinned environments, clean top-to-bottom runs, portable paths and instructions let anyone rerun the work. Hidden cell order is the most common reason a notebook breaks for someone else.',
      },
    ],
    takeaways: [
      'The README is the product: findings first, then question, data, method, limitations, reproduction, AI use.',
      'An AI-use note states what you used, how you verified it and what you corrected.',
      'Ignore secrets and raw data; rotate any key you ever pushed.',
      'Publish aggregates with small-cell suppression; never publish PHI or PII.',
    ],
    tips: [
      'Read your README on your phone. If the findings aren\'t visible without scrolling, move them up.',
      'Use the same README skeleton for all five projects so your profile looks consistent.',
    ],
    reflection: 'Write the "AI use" note for one of your projects in three sentences: what you used, how you checked it, and one thing you corrected.',
  },
];

export const careerHiredLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'career-7',
    title: 'The analyst resume and LinkedIn',
    minutes: 50,
    objectives: [
      'Write resume bullets with the action + what + tool + result formula',
      'Present a career change: projects first, transferable experience reframed',
      'Understand what applicant tracking systems do (and don\'t do) and format for them',
      'Tailor a resume and LinkedIn profile to a specific posting honestly',
    ],
    body: `
## What a resume has to do

A resume gets a short first read, often from a recruiter who is not an analyst. It has to answer three questions fast: **Can this person do the job's core tasks (SQL, Excel, BI)? Have they done it on something real? Do they fit this domain and location?**

## Structure for a career changer

1. **Header:** name, city and state (e.g. "Chicago, IL"), email, phone, LinkedIn URL, GitHub/portfolio URL.
2. **Summary (optional, 2 lines):** "Data analyst with a background in [previous field]; SQL, Power BI, Excel and Python; portfolio in healthcare readmissions and fraud analytics."
3. **Skills (grouped):** *Analysis:* SQL (joins, window functions, CTEs), Excel (PivotTables, XLOOKUP), Python (pandas, scikit-learn); *BI:* Power BI (DAX, data modeling); *Methods:* A/B testing, regression, cohort analysis.
4. **Projects:** your 3–4 strongest, each with 2 bullets and a link. For a career changer this section goes **above** experience.
5. **Experience:** previous jobs, reframed toward data, numbers and process.
6. **Education and certifications:** list a certification once earned; "in progress, expected [month year]" is acceptable if true.

One page is the norm for early-career analyst resumes. Use a simple single-column layout.

## The bullet formula

> **Action verb + what you did + tool/method + scale + result or finding**

| Weak | Strong |
|---|---|
| Responsible for reports | Automated a weekly sales report in Excel (Power Query, PivotTables), cutting prep time from 3 hours to 20 minutes |
| Worked on fraud data | Profiled 5,000+ card transactions in SQL; showed fraud was 1.2% of transactions but 4.3% of dollars, concentrated in two categories |
| Did an A/B test | Analyzed a 2-arm A/B test (8,000 users) in Python; recommended a cautious ship (+1.5 pt lift, 95% CI +0.04 to +3.0 pts) |

Rules: start with a verb, put a number in most bullets, and never claim impact that did not happen. For portfolio projects the "result" is the **finding**; for past jobs it can be real impact (time saved, errors reduced, revenue, customers served). Estimate honestly ("about 3 hours a week") and be ready to explain how you know.

**Reframing past experience.** A store manager "managed inventory" becomes "tracked weekly inventory for 2,000 SKUs in Excel and flagged shrinkage trends to the district manager". A nurse "documented patient care" becomes "entered and audited EHR documentation for 20+ patients per shift; led a unit audit that reduced missing fields". Your domain knowledge is an asset: a former nurse in a healthcare analytics interview or a former bank teller in a fraud team interview starts with credibility.

## Applicant tracking systems: what is actually known

An **applicant tracking system (ATS)** (Workday, Greenhouse, Lever, iCIMS and others) is mainly a database and workflow tool: it stores applications, runs knockout questions ("Are you authorized to work in the US?"), and lets recruiters **search and filter**. How much automatic ranking or filtering happens varies by employer and product, and changes as vendors add AI features. Claims like "most resumes are rejected by robots" are widely repeated but not well supported by public evidence, so don't design your whole strategy around them.

What is reasonable to do anyway:

- Use **standard section headings** (Experience, Projects, Skills, Education).
- Avoid text inside images, text boxes, headers/footers and complex tables: some parsers misread them.
- Submit **.docx or text-based PDF** as the posting requests.
- Use the posting's **exact terms where they are true for you** ("Power BI", "SQL", "A/B testing"), because recruiters search for them.

## Tailoring

For each application you care about (10–15 minutes):

1. Highlight the posting's must-haves; check each is visible on your resume in its words.
2. Reorder projects: healthcare project first for a hospital, fraud project first for a bank.
3. Adjust the summary line and the top skills.
4. Never add a skill you can't discuss for 5 minutes. Tableau listed with only Power BI experience will come up in the interview.

## LinkedIn

- **Headline:** "Data Analyst | SQL · Power BI · Python | Healthcare & Finance Analytics" rather than "Aspiring…" or your old title.
- **Location:** set to your target metro; if open to relocation, say so in About. LinkedIn's "Open to Work" setting lets you choose who sees it (check current options).
- **About:** 3–5 sentences: who you are, what you do with data, your domains, a link to the portfolio.
- **Featured:** pin 2–3 project READMEs or a dashboard screenshot.
- **Activity:** an occasional short post about a project finding gives recruiters something to see.

> **Interview tip:** Every line on your resume is a question you may be asked. Before applying, practice a 60-second explanation of each bullet.

> **On the job:** Hiring managers forward resumes with a one-line comment. Make the line easy: "SQL + Power BI, built a readmissions project, ex-nurse."

> **AI in practice:** An assistant can tighten bullets and match them to a posting. Check that every number is yours and true, remove inflated claims, and keep your own voice: recruiters see many identical AI-generated bullets.
`,
    resources: [
      yt('data analyst resume bullet points career changer', 'Data analyst resumes for career changers'),
      yt('linkedin profile tips data analyst', 'LinkedIn profiles for data analysts'),
      blsOoh,
    ],
    practice: [
      {
        id: 'career-7-p1', type: 'sql', concept: 'quantified-bullet',
        prompt: 'Get the number for your fraud-project bullet: what **percentage of confirmed fraud dollars** falls in the `Travel` and `Shopping` categories combined? Return one column, `pct_travel_shopping`, rounded to 1 decimal.',
        solution: `SELECT ROUND(100.0 * SUM(CASE WHEN category IN ('Travel', 'Shopping') THEN amount ELSE 0 END) / SUM(amount), 1) AS pct_travel_shopping
FROM transactions
WHERE is_fraud = 1`,
        hint: 'Filter `is_fraud = 1`; numerator = SUM of amount for the two categories (CASE WHEN … IN (...)), denominator = SUM of all fraud amounts.',
        explanation: '**66.2%**, so the bullet can say "two categories held two thirds of fraud dollars". Every number on a resume should come from a query you can rerun.',
      },
      {
        id: 'career-7-p2', type: 'mcq', concept: 'bullet-formula',
        prompt: 'Which rewrite of "Responsible for monthly reporting" is strongest (assume every fact is true)?',
        choices: [
          'Responsible for monthly reporting using Excel.',
          'Rebuilt the monthly operations report in Excel (Power Query, PivotTables), cutting preparation from 2 days to 3 hours and eliminating manual copy-paste errors.',
          'Excellent reporting skills and attention to detail.',
          'Revolutionized reporting across the entire company with cutting-edge analytics.',
        ],
        answer: 1,
        explanation: 'Verb, what, tools and a measurable result. The first just adds a tool to a duty. The third is a self-description. The fourth is vague and inflated, which invites skepticism.',
      },
      {
        id: 'career-7-p3', type: 'mcq', concept: 'career-change',
        prompt: 'You worked 6 years as a pharmacy technician and are applying for healthcare data analyst roles. Where do your portfolio projects go?',
        choices: [
          'Below education, at the end.',
          'Above experience, right after skills, with the healthcare project first; the pharmacy job stays, reframed toward data and process.',
          'Remove the pharmacy job so the resume looks "more technical".',
          'On a separate second page.',
        ],
        answer: 1,
        explanation: 'Projects are your evidence of analyst skills, so they go high. The pharmacy experience is domain knowledge (medications, claims, workflows) that healthcare employers value; reframe it, don\'t delete it.',
      },
      {
        id: 'career-7-p4', type: 'multi', concept: 'ats',
        prompt: 'Which formatting choices are safest for applicant tracking systems and recruiters? Select all that apply.',
        choices: [
          'Standard headings: Experience, Projects, Skills, Education',
          'Skills shown only as star-rating graphics',
          'A single-column layout with text (not images)',
          'Contact details only inside the document header area',
          'Using the posting\'s exact tool names where they are true for you',
        ],
        answers: [0, 2, 4],
        explanation: 'Standard headings, plain single-column text and exact terms parse reliably and match recruiter searches. Rating graphics carry no searchable text (and "4 stars in SQL" means nothing), and some parsers skip document headers.',
      },
      {
        id: 'career-7-p5', type: 'mcq', concept: 'tailoring',
        prompt: 'A posting asks for "Tableau". You know Power BI well and have only watched a Tableau intro video. What do you do?',
        choices: [
          'List Tableau under skills; you can learn it if hired.',
          'List Power BI and write "BI tools (Power BI; learning Tableau)", and build a small Tableau Public dashboard before the interview if you can.',
          'Don\'t apply.',
          'Replace "Power BI" with "Tableau" everywhere.',
        ],
        answer: 1,
        explanation: 'BI skills transfer, and honest framing plus a quick Tableau Public project turns a gap into a talking point. Claiming a skill you don\'t have is the fastest way to fail a technical screen. Many postings list tools as nice-to-haves, so skipping the application is unnecessary.',
      },
    ],
    quiz: [
      {
        id: 'career-7-q1', type: 'mcq', concept: 'bullet-formula',
        prompt: 'Which bullet follows the formula best for a portfolio project?',
        choices: [
          'Readmissions project (SQL, Power BI).',
          'Computed 30-day readmission rates for 364 inpatient stays in SQL and built a Power BI report; identified heart failure (24%) as the highest-risk diagnosis.',
          'Lowered readmissions by 10% for a hospital.',
          'Highly motivated analyst passionate about healthcare.',
        ],
        answer: 1,
        explanation: 'Action, scale, tools and a finding. The first is a title, not a bullet; the third claims impact a portfolio project can\'t have; the fourth contains no evidence.',
      },
      {
        id: 'career-7-q2', type: 'multi', concept: 'ats',
        prompt: 'Which statements about applicant tracking systems are reasonable? Select all that apply.',
        choices: [
          'They store applications and let recruiters search and filter them.',
          'Knockout questions (e.g. work authorization) can screen applications out automatically.',
          'It is proven that about 75% of resumes are rejected automatically by every ATS.',
          'Unusual layouts (images, text boxes, complex tables) can be parsed badly.',
          'How much automated ranking happens varies by employer and product.',
        ],
        answers: [0, 1, 3, 4],
        explanation: 'Search, knockout questions, parsing problems and variation between systems are well documented. A precise universal rejection percentage is not supported by public evidence; treat such numbers as marketing.',
      },
      {
        id: 'career-7-q3', type: 'mcq', concept: 'certifications',
        prompt: 'You are studying for PL-300 and plan to take the exam in two months. How do you list it?',
        choices: [
          '"Microsoft Certified: Power BI Data Analyst Associate"',
          '"Microsoft PL-300 (Power BI Data Analyst), in progress, expected [month year]", or leave it off until you pass',
          'Don\'t mention Power BI at all until certified',
          '"PL-300 certified (pending)"',
        ],
        answer: 1,
        explanation: 'Clearly marking it as in progress is honest and still signals the skill. Listing it as earned (or "certified, pending") misrepresents a credential that employers can verify. Your Power BI skills and projects can be listed regardless of the exam.',
      },
      {
        id: 'career-7-q4', type: 'mcq', concept: 'linkedin',
        prompt: 'Which LinkedIn headline is strongest for your search?',
        choices: [
          'Aspiring data analyst looking for opportunities',
          'Data Analyst | SQL · Power BI · Python | Healthcare & Finance Analytics',
          'Former retail manager',
          'Open to work!!!',
        ],
        answer: 1,
        explanation: 'Recruiters search titles and skills; this headline contains both plus your domains. "Aspiring" and "looking" undersell, the old title points the wrong way, and "Open to work" is better handled by the profile setting.',
      },
      {
        id: 'career-7-q5', type: 'mcq', concept: 'tailoring',
        prompt: 'You apply to a Chicago health insurer and an Austin fintech in the same week. What changes between the two resumes?',
        choices: [
          'Nothing; one resume for all jobs saves time.',
          'Project order (healthcare first vs fraud first), the summary line, the top skills to match each posting\'s terms, and possibly the location line if you\'re relocating.',
          'Your job titles, to match their job titles.',
          'Your dates, to hide gaps.',
        ],
        answer: 1,
        explanation: 'Tailoring means reordering and rewording true content. Changing past job titles or dates is misrepresentation and can be checked in background screens.',
      },
      {
        id: 'career-7-q6', type: 'mcq', concept: 'ai-resume',
        prompt: 'An AI assistant rewrote your bullets; one now says "Drove a 30% increase in data-driven decisions across the organization". What do you do?',
        choices: [
          'Keep it; it sounds impressive.',
          'Delete or rewrite it: the number is invented and the claim is unmeasurable. Replace it with something true and specific.',
          'Change 30% to 20% to be safe.',
          'Keep it but avoid that topic in interviews.',
        ],
        answer: 1,
        explanation: 'Interviewers ask "how did you measure that?" A made-up number fails instantly and damages everything else on the page. Shrinking a fabricated number is still fabrication.',
      },
    ],
    takeaways: [
      'Bullet = action + what + tool + scale + result/finding, with numbers you can defend.',
      'Career changers put projects above experience and reframe past jobs toward data and process.',
      'ATS: simple layout, standard headings, posting terms where true; ignore precise "robot rejection" statistics.',
      'Tailor order and wording, never facts; make your LinkedIn headline searchable.',
    ],
    tips: [
      'Keep a "master resume" with every bullet you have ever written, and copy the best 12–15 into each tailored version.',
      'Ask someone outside data to read your resume for 30 seconds and say what you do. If they can\'t, simplify.',
    ],
    reflection: 'Rewrite one bullet from your previous career using the formula, and explain what number you used and how you would defend it in an interview.',
  },
  // ------------------------------------------------------------------
  {
    id: 'career-8',
    title: 'Entry-level, contract and internship paths',
    minutes: 45,
    objectives: [
      'Know which entry routes are realistic for a career changer (and why many internships are not)',
      'Evaluate contract and temp-to-hire roles',
      'Search beyond the "Data Analyst" title with adjacent roles',
      'Research the Chicago, Austin and Los Angeles markets and pay using official sources',
    ],
    body: `
## Internships: check eligibility first

Many corporate internships are designed for current students: postings often say "must be enrolled in a degree program" or "returning to school after the internship". If you are not enrolled, most of those are closed to you; read the eligibility line before spending time on an application. Exceptions to look for:

- **Apprenticeships** and **career-changer programs**, sometimes with a nonprofit or training partner.
- **Returnships**, aimed at people returning after a career break (eligibility varies).
- **Fellowships** in civic tech or public health (often for specific backgrounds; read the criteria).

## Entry-level titles to search

"Data Analyst" is only one title. Search these too, and read the duties rather than the title:

- **Reporting Analyst**, **BI Analyst / BI Developer (junior)**, **Business Analyst** (varies: some are data-heavy, some are requirements-gathering)
- **Healthcare:** Healthcare Data Analyst, Quality (Improvement) Analyst, Clinical Data Analyst, Revenue Cycle Analyst, Claims Analyst, Population Health Analyst
- **Finance:** Financial Analyst (Excel-heavy), Credit/Risk Analyst, Fraud Analyst, Operations Analyst, FP&A Analyst
- **Product/tech:** Product Analyst, Marketing Analyst, Growth Analyst, Customer Insights Analyst (product analyst roles more often ask for some experience; apply anyway when your projects fit)

## Adjacent roles (a foot in the door)

Roles that touch data daily and lead to analyst jobs: data coordinator, reporting specialist, operations coordinator with reporting duties, EHR/report writer in a hospital, revenue-cycle specialist, fraud investigator, CRM or marketing-operations specialist. Combine one of these with your portfolio and an **internal transfer** after a year is a common path. In healthcare, some EHR analyst roles come with vendor certification that is typically sponsored by the employer.

Your **current industry** is also an adjacent role: a nurse moving into the analytics team of a health system, or a bank employee moving to fraud analytics, competes with domain knowledge outsiders lack.

## Contract and temp-to-hire

Staffing agencies fill many analyst roles on contract (e.g. 3–12 months), sometimes "temp-to-hire". They can be easier to land because the employer takes less risk. Questions to ask:

- **How am I paid?** W-2 through the agency (taxes withheld; ask about benefits and paid time off) vs 1099 / corp-to-corp (you handle taxes and insurance yourself).
- **Length and conversion:** how long, and how often do contractors convert to employees on this team?
- **Hourly rate vs salary:** compare like with like, including unpaid holidays and benefits.
- **Equipment and access:** will you get the tools (SQL access, Power BI license) to do real work?

A contract role with real SQL and BI work is often a better next step than waiting months for a "perfect" full-time job: it gives you current experience and references.

## Public sector

City, county and state governments and public health departments hire analysts, often with structured pay scales and clear eligibility. Federal jobs are on **USAJOBS** (https://www.usajobs.gov/); state and local jobs are on each government's official careers site. Applications can be slower and more formal (detailed questionnaires, exact matching to minimum qualifications), so read instructions carefully.

## Your three markets (broad patterns, check current postings)

- **Chicago:** a large concentration of health systems and health insurers, banks, trading and insurance firms, consulting, and consumer-goods companies. Healthcare and finance projects fit well.
- **Austin:** a strong tech and startup scene with product and growth analytics roles, plus Texas state government agencies (Austin is the state capital) and healthcare organizations.
- **Los Angeles:** entertainment, media and streaming, large health systems, aerospace, e-commerce and a big public sector (city and county). Product analytics and healthcare projects both fit.

Hybrid and remote arrangements vary by company and change over time; postings usually state them. Remote roles attract applicants nationally, so local and hybrid roles can be less crowded.

## Pay: use official sources, not rumors

This app does not quote salary figures, because they change and vary widely by city, industry and level. For hedged, official ranges:

- **BLS Occupational Outlook Handbook** (https://www.bls.gov/ooh/): pay and outlook for related occupations (for example, data scientists, operations research analysts, market research analysts, financial analysts, management analysts). There is no single "data analyst" occupation in its list, so read the closest ones.
- **BLS Occupational Employment and Wage Statistics** (https://www.bls.gov/oes/): wages by metro area, which you can use to compare Chicago, Austin and Los Angeles.
- Some states, including California and Illinois, have pay-transparency laws that require salary ranges in many postings; check the current rules and read the ranges in real postings.

## Avoid job scams

Real employers don't ask you to pay for training or equipment, send you a check to deposit and forward, or interview only by text chat. Verify the company and recruiter independently, and never give bank details before a verified offer. The FTC (https://www.ftc.gov/) publishes guidance on job scams.

> **Interview tip:** If asked "why contract?" or "why this adjacent role?", tie it to a plan: "I want daily SQL and reporting work on real data; this role gives me that and a path into the analytics team."

> **On the job:** Many analysts' first data job came from an internal move. Tell your manager about your goal and volunteer for reporting work.

> **AI in practice:** AI tools can summarize postings and draft cover letters quickly. Verify company details yourself, and be wary of postings that look auto-generated or too good to be true.
`,
    resources: [
      blsOoh,
      blsOes,
      { title: 'USAJOBS (federal jobs)', url: 'https://www.usajobs.gov/', kind: 'reading' as const },
    ],
    practice: [
      {
        id: 'career-8-p1', type: 'mcq', concept: 'internships',
        prompt: 'A posting for a "Data Analytics Intern, Summer" says "candidates must be pursuing a bachelor\'s or master\'s degree and returning to school in the fall". You finished your degree years ago and are not enrolled. Best move?',
        choices: [
          'Apply anyway and hope they don\'t check.',
          'Skip it and spend the time on entry-level, contract and adjacent roles, plus any apprenticeship or career-changer programs whose eligibility you meet.',
          'Enroll in any course to technically qualify.',
          'Email the CEO to ask for an exception.',
        ],
        answer: 1,
        explanation: 'The eligibility line is a hard requirement for most student internships. Your time is better spent on roles you qualify for. Enrolling just to qualify is costly and often still doesn\'t meet "returning to school" conditions.',
      },
      {
        id: 'career-8-p2', type: 'multi', concept: 'job-titles',
        prompt: 'You want healthcare analytics work. Which titles are worth searching (reading the duties for each)? Select all that apply.',
        choices: ['Quality Improvement Analyst', 'Revenue Cycle Analyst', 'Population Health Analyst', 'Clinical Data Analyst', 'Registered Nurse'],
        answers: [0, 1, 2, 3],
        explanation: 'All four analyst titles commonly involve SQL, Excel and reporting on clinical or billing data. Registered Nurse is a clinical role, not an analyst role (though a nurse moving into analytics is a strong story).',
      },
      {
        id: 'career-8-p3', type: 'mcq', concept: 'contract-roles',
        prompt: 'A staffing agency offers a 6-month contract-to-hire Reporting Analyst role (SQL + Power BI) at an hourly rate. What is the most important set of questions to ask?',
        choices: [
          'Only the hourly rate.',
          'W-2 or 1099, benefits and paid time off, contract length, how often contractors on this team convert, and whether you\'ll have SQL and Power BI access.',
          'Whether you can start without an interview.',
          'Nothing; contracts are always worse than full-time roles.',
        ],
        answer: 1,
        explanation: 'Pay structure, benefits, conversion odds and access to real tools decide whether the contract is a good step. The rate alone is misleading (taxes and unpaid time off differ), and a contract with real work is often a strong entry route.',
      },
      {
        id: 'career-8-p4', type: 'mcq', concept: 'salary-research',
        prompt: 'You want a defensible pay range for analyst roles in Austin vs Chicago. Which source is most reliable?',
        choices: [
          'A social media post claiming "entry-level analysts make $120K everywhere"',
          'BLS occupation pages (OOH) for related occupations, plus BLS metro-area wage data (OEWS), cross-checked against ranges in current postings',
          'An AI chatbot\'s answer with no sources',
          'Whatever the first recruiter says',
        ],
        answer: 1,
        explanation: 'Official statistics by occupation and metro, plus real posted ranges, give a defensible picture. Viral posts and unsourced chatbot answers are unreliable, and a recruiter\'s number is one data point with its own incentives.',
      },
    ],
    quiz: [
      {
        id: 'career-8-q1', type: 'mcq', concept: 'adjacent-roles',
        prompt: 'You are a bank teller with SQL and Power BI projects. Your bank posts a "Fraud Operations Specialist" role that reviews alerts and writes weekly reports. Is it worth it?',
        choices: [
          'No; it is not titled "Data Analyst".',
          'Yes: it is data-adjacent, builds fraud domain knowledge, uses reports, and puts you near the fraud analytics team for an internal move.',
          'Only if it pays more than an analyst role.',
          'No; adjacent roles never lead to analyst jobs.',
        ],
        answer: 1,
        explanation: 'Adjacent roles plus visible data skills are a common route to an analyst job, especially internally. Title-matching alone misses many good entry points.',
      },
      {
        id: 'career-8-q2', type: 'mcq', concept: 'contract-roles',
        prompt: 'Contract A: W-2 through an agency with health insurance. Contract B: 1099 at a higher hourly rate, no benefits. What should you remember when comparing?',
        choices: [
          'B is always better because the rate is higher.',
          'Under 1099 you typically pay both halves of payroll taxes and your own insurance, so compare the rates after those costs.',
          'They are identical.',
          'W-2 contracts are illegal.',
        ],
        answer: 1,
        explanation: 'A 1099 contractor usually covers self-employment taxes, insurance and unpaid time off, so a higher rate can be worth less. Check the details with a tax professional if unsure.',
      },
      {
        id: 'career-8-q3', type: 'mcq', concept: 'markets',
        prompt: 'Which pairing of market and project emphasis is most sensible?',
        choices: [
          'Austin: only healthcare projects, because it has no tech sector.',
          'Chicago: lead with healthcare and finance projects; Austin: product/funnel and A/B projects plus state-government data roles; LA: product and healthcare projects.',
          'Los Angeles: only finance projects.',
          'All three markets want exactly the same portfolio.',
        ],
        answer: 1,
        explanation: 'Each market has a broad mix, but these emphases match their well-known employer bases. Austin has a large tech scene, and every market rewards a portfolio that fits the employer in front of you.',
      },
      {
        id: 'career-8-q4', type: 'multi', concept: 'job-scams',
        prompt: 'Which are red flags for a job scam? Select all that apply.',
        choices: [
          'They send you a check to buy equipment from their "approved vendor"',
          'The interview happens only through a text chat app, followed by an immediate offer',
          'They ask you to pay for mandatory training',
          'The posting lists a salary range',
          'The recruiter\'s email domain matches the company\'s website and you can verify them on LinkedIn',
        ],
        answers: [0, 1, 2],
        explanation: 'Check-and-forward schemes, chat-only interviews with instant offers, and pay-to-work requests are classic scams. A posted salary range is normal (and required by law in some states), and a verifiable recruiter is a good sign.',
      },
      {
        id: 'career-8-q5', type: 'mcq', concept: 'salary-research',
        prompt: 'Why does this course not give you an "entry-level data analyst salary in Chicago" number?',
        choices: [
          'Because pay is secret.',
          'Because pay varies by employer, industry, level and year, and there is no single official "data analyst" category; official sources (BLS OOH and metro wage data) and posted ranges give better, current evidence.',
          'Because all analysts earn the same.',
          'Because salary is not important.',
        ],
        answer: 1,
        explanation: 'A single number would be outdated or misleading. Using official, current sources and real postings is the habit to build, and it also makes salary negotiation more credible.',
      },
      {
        id: 'career-8-q6', type: 'mcq', concept: 'public-sector',
        prompt: 'You apply to a county public health department analyst job. Its application asks you to describe experience for each minimum qualification. What matters most?',
        choices: [
          'A creative, visual resume.',
          'Answering each qualification explicitly with dates, tools and duties, because public-sector screening often checks qualifications one by one.',
          'Keeping answers to one word.',
          'Skipping the questionnaire and attaching a resume.',
        ],
        answer: 1,
        explanation: 'Public-sector hiring is usually formal and criteria-based. Clear, explicit answers mapped to each requirement keep you from being screened out; skipping parts often disqualifies the application.',
      },
    ],
    takeaways: [
      'Most corporate internships require student status; focus on entry-level, contract, adjacent and career-changer programs.',
      'Search many titles and read the duties; adjacent roles plus a portfolio often lead to internal moves.',
      'Evaluate contracts on pay structure, benefits, conversion odds and real tool access.',
      'Use BLS (OOH and metro-area wages) and posted ranges for pay; never rely on rumors.',
    ],
    tips: [
      'Save searches for 6–8 titles in each target city and review them twice a week instead of daily.',
      'Track applications in a simple sheet: company, role, date, source, status, contact, next step.',
    ],
    reflection: 'List three non-internship paths you will pursue this month, one for each target city, and say why each fits your background.',
  },
  // ------------------------------------------------------------------
  {
    id: 'career-9',
    title: 'Behavioral interviews with STAR',
    minutes: 45,
    objectives: [
      'Structure answers with STAR (Situation, Task, Action, Result)',
      'Build a story bank that covers the common behavioral themes',
      'Answer "tell me about yourself" and "why data" as a career changer',
      'Avoid the most common behavioral-answer mistakes',
    ],
    body: `
## Why behavioral questions matter

Analyst interviews almost always include behavioral questions ("Tell me about a time…"). Interviewers use past behavior as evidence of how you'll handle stakeholders, ambiguity, mistakes and deadlines. For a career changer, they are also where your previous career becomes an advantage.

## STAR

- **Situation** (1–2 sentences): context. Where, when, what was going on.
- **Task** (1 sentence): your responsibility or goal.
- **Action** (most of the answer): what **you** did, step by step. Say "I", not "we".
- **Result** (1–2 sentences): the outcome, with a number if possible, plus what you learned.

Aim for **about 2 minutes**. The Action should be roughly half.

### Worked example: "Tell me about a time you found an error in data."

- **S:** "In my readmissions project, my first readmission rate was 2.1%, far below what I'd read is typical for hospitals."
- **T:** "Before building the dashboard, I needed to confirm the metric was right."
- **A:** "I checked the definition: \`readmitted_30d\` was only recorded for inpatient stays, but I was dividing by all 3,000 encounters. I recomputed with inpatient stays as the denominator, recalculated the rate a second way in Power BI, and added a check that segment counts sum to 364."
- **R:** "The correct rate was 17%. I added the metric definition to the README, and now I write definitions down before querying."

## Your story bank

Prepare 6–8 stories and map each to several themes:

| Theme | Example questions |
|---|---|
| Data quality / mistake | "Tell me about a mistake you made." "A time you found an error." |
| Stakeholder conflict | "A time you disagreed with your manager." |
| Ambiguity | "A time requirements were unclear." |
| Influence | "A time you convinced someone without authority." |
| Deadline / prioritization | "A time you had too much to do." |
| Explaining technical work | "Explain something complex to a non-technical person." |
| Learning fast | "A time you learned a new tool quickly." (your career change!) |
| Customer focus | "A time you went beyond what was asked." |

Use stories from **projects and previous jobs**. A nurse handling a shift-change handoff error or a store manager redoing a staffing schedule from sales data are excellent stories.

## Two openers you will always get

**"Tell me about yourself"** (60–90 seconds): **present → past → future**.
- *Present:* "I'm a data analyst focused on healthcare and finance; I've built projects in SQL, Power BI and Python."
- *Past:* "Before that I spent six years as [role], where I [data-related work] and saw how [problem] affected [people]."
- *Future:* "I'm looking for an analyst role where I can [the job's work], which is why this position interests me."

**"Why data / why change careers?"**: a genuine, specific trigger plus evidence of commitment (projects, certification progress), not "data is the future".

## Common mistakes

- No result, or a result with no number or learning.
- "We" all the way through: the interviewer can't tell what you did.
- Stories that are 5 minutes long or start with too much context.
- "Weakness" answers that are disguised strengths ("I work too hard").
- Blaming others in conflict stories.
- Inventing stories; follow-up questions expose them quickly.

> **Interview tip:** End each answer by checking in: "Would you like more detail on the analysis?" It keeps the answer short and lets the interviewer steer.

> **On the job:** The same structure works for status updates to managers: situation, what you're doing, result so far, what you need.

> **AI in practice:** An assistant can play interviewer and ask follow-ups on your stories. Practice out loud; don't memorize generated answers, and don't let it invent details.
`,
    resources: [
      yt('STAR method behavioral interview data analyst', 'STAR method for analyst interviews'),
      yt('tell me about yourself career change interview', '"Tell me about yourself" for career changers'),
    ],
    practice: [
      {
        id: 'career-9-p1', type: 'mcq', concept: 'star',
        prompt: 'Which part of a STAR answer should take the most time?',
        choices: ['Situation', 'Task', 'Action', 'Result'],
        answer: 2,
        explanation: 'The Action shows how you think and work, which is what the interviewer is assessing. Long Situations are the most common reason answers run over.',
      },
      {
        id: 'career-9-p2', type: 'mcq', concept: 'star',
        prompt: 'A candidate answers: "Our team had a big dashboard project with a tight deadline. We split up the work, we built the queries, and we delivered on time." What is the biggest weakness?',
        choices: [
          'It is too short.',
          'It never says what the candidate personally did, and the result has no specifics.',
          'It mentions a deadline.',
          'Dashboards are not a good topic.',
        ],
        answer: 1,
        explanation: '"We" hides the individual contribution, and "delivered on time" is vague. A fix: "I wrote the revenue queries and set up a daily check against finance\'s totals; we shipped two days early and finance adopted it as the monthly source."',
      },
      {
        id: 'career-9-p3', type: 'multi', concept: 'story-bank',
        prompt: 'Your story about catching the readmission denominator error could answer which questions? Select all that apply.',
        choices: [
          '"Tell me about a mistake you made."',
          '"Tell me about a time you ensured data quality."',
          '"How do you validate your analysis?"',
          '"Tell me about a time you managed a team of ten."',
        ],
        answers: [0, 1, 2],
        explanation: 'One good story covers several themes: mistakes, data quality and validation. It has nothing to do with managing a team, so don\'t stretch it.',
      },
      {
        id: 'career-9-p4', type: 'mcq', concept: 'tell-me-about-yourself',
        prompt: 'Which "tell me about yourself" opening works best for a career changer?',
        choices: [
          'Walking through your life story starting with high school.',
          '"I\'m a data analyst focused on healthcare. I\'ve built SQL and Power BI projects on readmissions; before that I was a pharmacy technician for six years, which is why I care about medication and claims data. I\'m looking for a role like this one where I can…"',
          '"I\'m not really a data person yet, but I\'m trying."',
          'Reading your resume line by line.',
        ],
        answer: 1,
        explanation: 'Present → past → future in under 90 seconds, connecting the previous career to the target role. Life stories and resume recitals waste time; underselling invites the interviewer to agree.',
      },
    ],
    quiz: [
      {
        id: 'career-9-q1', type: 'mcq', concept: 'star',
        prompt: 'What does the R in STAR stand for, and what should it include?',
        choices: [
          'Reason: why the situation happened.',
          'Result: the outcome (ideally measurable) and what you learned.',
          'Role: your job title.',
          'Request: what you asked your manager.',
        ],
        answer: 1,
        explanation: 'Result. Add a number where honest ("cut prep from 3 hours to 20 minutes") and a short lesson, which shows reflection.',
      },
      {
        id: 'career-9-q2', type: 'mcq', concept: 'conflict',
        prompt: '"Tell me about a disagreement with a stakeholder." Which answer approach is strongest?',
        choices: [
          'Explain how the stakeholder was wrong and you were right.',
          'Describe the disagreement neutrally, how you used data and listened to their concern, how you reached a decision, and what the relationship looked like afterwards.',
          'Say you never disagree with anyone.',
          'Describe a disagreement with a friend instead.',
        ],
        answer: 1,
        explanation: 'Interviewers want evidence that you handle disagreement constructively and with data. Blaming the other person is a red flag; "never disagree" sounds evasive; a personal story misses the point.',
      },
      {
        id: 'career-9-q3', type: 'mcq', concept: 'weakness',
        prompt: '"What is a weakness of yours?" Which answer is best?',
        choices: [
          '"I\'m a perfectionist and work too hard."',
          '"I don\'t have any."',
          '"My Python was weaker than my SQL, so I\'ve been doing a pandas project each month and now use it for my cohort analyses; I still look up some plotting syntax."',
          '"I struggle with SQL, which is the main skill for this job."',
        ],
        answer: 2,
        explanation: 'A real, job-relevant but not disqualifying weakness, plus concrete steps and honest progress. Disguised strengths and "none" sound rehearsed; naming the job\'s core skill as your weakness undermines the application.',
      },
      {
        id: 'career-9-q4', type: 'mcq', concept: 'star',
        prompt: 'Your STAR answer is running past 4 minutes. Where do you most likely need to cut?',
        choices: [
          'The Result.',
          'The Situation and Task: trim background to a sentence or two.',
          'The Action.',
          'Nowhere; longer is more thorough.',
        ],
        answer: 1,
        explanation: 'Long setups are the usual problem. Keep context minimal and let the interviewer ask for more.',
      },
      {
        id: 'career-9-q5', type: 'multi', concept: 'questions-to-ask',
        prompt: 'Which are good questions to ask the interviewer at the end? Select all that apply.',
        choices: [
          '"What would success look like in the first 90 days?"',
          '"What data sources and tools does the team use day to day?"',
          '"How do analysts here work with stakeholders: requests, embedded, or both?"',
          '"What does this company do?"',
          '"How soon can I take vacation?"',
        ],
        answers: [0, 1, 2],
        explanation: 'Questions about success, tools and ways of working show genuine interest and help you evaluate the role. Asking what the company does shows no preparation; leave time-off questions for the offer stage.',
      },
      {
        id: 'career-9-q6', type: 'mcq', concept: 'career-change',
        prompt: '"Why are you leaving teaching for data analytics?" Which answer is strongest?',
        choices: [
          '"Teaching doesn\'t pay enough."',
          '"I used our school\'s assessment data to regroup students each term and saw how much better decisions became; I wanted to do that full-time, so I learned SQL, Power BI and Python and built three projects."',
          '"Data is the future."',
          '"I was burned out."',
        ],
        answer: 1,
        explanation: 'A specific trigger connected to data work, followed by evidence of commitment. Pay and burnout may be true but don\'t say why you\'d be good at this job; "data is the future" is generic.',
      },
    ],
    takeaways: [
      'STAR: short Situation and Task, detailed Action in "I", measurable Result plus a lesson; about 2 minutes.',
      'Build 6–8 stories from projects and your previous career; map each to several themes.',
      '"Tell me about yourself" = present → past → future in 60–90 seconds.',
      'Be honest: real weaknesses with progress, real stories that survive follow-up questions.',
    ],
    tips: [
      'Record yourself answering two questions on your phone; listen for "we", filler and missing results.',
    ],
    reflection: 'Write a STAR answer from your previous career to "Tell me about a time you used data to make a decision" and time it out loud.',
  },
  // ------------------------------------------------------------------
  {
    id: 'career-10',
    title: 'Talking about AI use in interviews',
    minutes: 40,
    objectives: [
      'Describe how you use AI tools with a tool → task → verification → limits structure',
      'Know when AI use is and isn\'t allowed in interviews and take-homes',
      'Show verification habits by catching AI errors in SQL',
      'Address data privacy and the "will AI replace analysts?" question',
    ],
    body: `
## What interviewers are listening for

Many hiring managers now ask some version of "How do you use AI tools?" They are not checking whether you use them. They are checking **judgment**: do you know where AI helps, where it fails, how you verify its output, and what data must never go into it?

## A structure for your answer

> **Tool → task → verification → limits**

*"I use an AI assistant mainly to draft SQL and pandas code and to explain unfamiliar functions. I never trust a draft as is: I check row counts after every join, recompute the key number a second way, and test edge cases like NULLs. In my readmissions project it used all encounters as the denominator; I caught it because the rate was far too low. I don't put real patient or customer data into tools my employer hasn't approved."*

That answer shows productivity, skepticism, a concrete example and privacy awareness in 30 seconds.

## Rules of the room

- **Live coding:** many interviews don't allow AI tools; some do. If unsure, **ask**: "Are AI assistants or documentation allowed?" Using one secretly when it isn't allowed can end the process.
- **Take-homes:** follow the stated policy. If AI is allowed, add a short AI-use note (as in your READMEs). If the policy is silent, ask, or disclose briefly.
- **Online assessments:** follow the platform rules; assume no outside help unless told otherwise.

## Privacy and policy

- Never paste PHI, PII or confidential company data into unapproved tools. In healthcare this involves HIPAA; in finance, customer data and confidentiality rules.
- Many companies provide approved enterprise AI tools with data protections; use those, and follow the policy.
- Synthetic or public data (like this app's) is fine for practice.

## Common AI errors to mention (and catch)

- **Wrong denominators** (rates over the wrong population)
- **Join row multiplication** (joining a one-to-many table before counting or averaging)
- **NULL handling** (NULLs treated as 0 or silently dropped)
- **Plausible but non-existent functions or parameters**
- **Overconfident interpretation** (calling correlations causal)

## "Will AI replace analysts?"

A balanced answer: *"It's automating routine parts like first-draft queries and simple charts, which raises the bar. The valuable parts are framing the right question, knowing the data's quirks, checking results and helping people make decisions. I'm building those skills and using AI to go faster."* Avoid both dismissing AI and claiming it does everything.

> **Interview tip:** Bring one concrete example of an AI error you caught. Specifics are far more convincing than "I always double-check."

> **On the job:** Teams increasingly have written AI-use guidelines. Read them in your first week, and ask which tools are approved for which data.

> **AI in practice:** This whole lesson is AI in practice: use it for speed, own the correctness.
`,
    resources: [
      yt('how to talk about using AI in data analyst interview', 'Talking about AI tools in interviews'),
      hhsHipaa,
    ],
    practice: [
      {
        id: 'career-10-p1', type: 'sql', concept: 'verify-ai-sql',
        prompt: 'An AI assistant wrote this "30-day readmission rate":\n\n```sql\nSELECT ROUND(100.0 * AVG(readmitted_30d), 2) AS readmit_rate_pct FROM encounters;\n```\n\nIt returns 2.07. Write the corrected query: same single column `readmit_rate_pct` (2 decimals), with the right denominator.',
        starter: 'SELECT ROUND(100.0 * AVG(readmitted_30d), 2) AS readmit_rate_pct\nFROM encounters\n',
        solution: `SELECT ROUND(100.0 * AVG(readmitted_30d), 2) AS readmit_rate_pct
FROM encounters
WHERE encounter_type = 'Inpatient'`,
        hint: 'Readmissions are only recorded for one encounter type.',
        explanation: 'The correct rate is **17.03%**. This is a perfect interview example: "the AI draft ran without errors and gave a plausible-looking number; I caught it because I knew the outcome only applies to inpatient stays."',
      },
      {
        id: 'career-10-p2', type: 'sql', concept: 'verify-ai-sql',
        prompt: 'An assistant wrote this query for "number of accounts per customer segment":\n\n```sql\nSELECT c.segment, COUNT(a.account_id) AS accounts\nFROM customers c\nJOIN accounts a ON a.customer_id = c.customer_id\nJOIN transactions t ON t.account_id = a.account_id\nGROUP BY c.segment;\n```\n\nFix it. Return `segment` and `accounts` (the true number of accounts held by customers in each segment).',
        solution: `SELECT c.segment, COUNT(a.account_id) AS accounts
FROM customers c
JOIN accounts a ON a.customer_id = c.customer_id
GROUP BY c.segment`,
        hint: 'Which join multiplies rows? Each account has many transactions.',
        explanation: 'The transactions join repeats each account once per transaction, so the draft counts transactions (and drops accounts with none). Removing the unneeded join gives the true account counts. Checking `COUNT(*)` before and after each join catches this in seconds.',
      },
      {
        id: 'career-10-p3', type: 'mcq', concept: 'interview-rules',
        prompt: 'At the start of a live SQL interview in a shared editor, you\'re unsure whether you may use an AI assistant. What do you do?',
        choices: [
          'Use it quietly in another window.',
          'Ask: "Are AI assistants or documentation allowed in this exercise?" and follow the answer.',
          'Refuse to do the exercise without AI.',
          'Assume it is allowed because everyone uses AI.',
        ],
        answer: 1,
        explanation: 'Asking is professional and costs nothing. Secret use when it isn\'t allowed is an integrity problem, and the exercise usually measures your own reasoning.',
      },
      {
        id: 'career-10-p4', type: 'mcq', concept: 'ai-answer-structure',
        prompt: '"How do you use AI in your work?" Which answer is strongest?',
        choices: [
          '"I don\'t use AI; I prefer to do everything myself."',
          '"AI writes all my code now, so I can focus on dashboards."',
          '"I use it to draft SQL and explain unfamiliar functions, then verify: row counts after joins, recomputing key numbers another way. It once used the wrong denominator for a readmission rate and I caught it. I never put real patient data into unapproved tools."',
          '"I use whatever is fastest."',
        ],
        answer: 2,
        explanation: 'Tool, task, verification, a concrete error and a privacy boundary. Refusing AI can sound out of date, depending on AI for everything raises correctness concerns, and "whatever is fastest" says nothing about judgment.',
      },
    ],
    quiz: [
      {
        id: 'career-10-q1', type: 'mcq', concept: 'privacy',
        prompt: 'In a healthcare analyst job, a colleague pastes a patient-level extract with names into a free public chatbot to "clean it faster". What is the issue and what do you do?',
        choices: [
          'No issue if the chatbot is popular.',
          'It may expose PHI to an unapproved service; stop, and follow the organization\'s policy (approved tools, and reporting the incident if required).',
          'Only an issue if the chatbot gets the cleaning wrong.',
          'Delete the chat history and move on.',
        ],
        answer: 1,
        explanation: 'Sharing PHI with an unapproved service can be a privacy violation regardless of how the output turns out. Organizations have procedures for this; deleting history doesn\'t undo the disclosure.',
      },
      {
        id: 'career-10-q2', type: 'multi', concept: 'ai-errors',
        prompt: 'Which are common errors in AI-written analysis code that you should check for? Select all that apply.',
        choices: [
          'Rates computed over the wrong population (wrong denominator)',
          'Joins to one-to-many tables that multiply rows before aggregation',
          'NULLs treated as zero or silently dropped',
          'Functions or parameters that don\'t exist',
          'Code that is formatted too neatly',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'Denominators, join fan-out, NULL handling and invented APIs are the classic failures. Neat formatting is not a problem, though it can make wrong code look trustworthy.',
      },
      {
        id: 'career-10-q3', type: 'mcq', concept: 'take-home-policy',
        prompt: 'A take-home says nothing about AI. You used an assistant to draft some pandas code. What do you do?',
        choices: [
          'Hide it.',
          'Ask the recruiter about the policy, or include a short AI-use note: what you used it for and how you verified it.',
          'Say you used no tools.',
          'Submit the AI\'s explanation of the code as your write-up.',
        ],
        answer: 1,
        explanation: 'Transparency builds trust, and in the follow-up interview you must be able to explain every line anyway. Hiding or denying use is risky; submitting the AI\'s explanation as your own write-up misrepresents the work.',
      },
      {
        id: 'career-10-q4', type: 'mcq', concept: 'ai-future',
        prompt: '"Do you think AI will replace data analysts?" Best answer?',
        choices: [
          '"No, AI is just hype."',
          '"Yes, probably within a year."',
          '"It\'s automating routine parts like first-draft queries, which raises the bar. The value moves to framing questions, knowing the data, verifying results and driving decisions, and that\'s what I\'m building, using AI to go faster."',
          '"I try not to think about it."',
        ],
        answer: 2,
        explanation: 'Balanced, specific and tied to your own development. Dismissing AI or predicting doom both suggest weak judgment, and avoiding the question misses a chance to show how you think.',
      },
      {
        id: 'career-10-q5', type: 'sql', concept: 'verify-ai-sql',
        prompt: 'An assistant claims Medicaid inpatient stays have a 30-day readmission rate of "about 21%". Verify it: return `stays`, `readmissions` and `readmit_rate_pct` (1 decimal) for Medicaid patients\' inpatient encounters.',
        solution: `SELECT COUNT(*) AS stays,
       SUM(e.readmitted_30d) AS readmissions,
       ROUND(100.0 * AVG(e.readmitted_30d), 1) AS readmit_rate_pct
FROM encounters e
JOIN patients p ON p.patient_id = e.patient_id
WHERE e.encounter_type = 'Inpatient' AND p.insurance_type = 'Medicaid'`,
        explanation: '81 stays, 17 readmissions, **21.0%**: the claim checks out. Verifying claims that are correct is part of the habit; "I verified it" is only meaningful if you actually rerun the number.',
      },
      {
        id: 'career-10-q6', type: 'mcq', concept: 'verification',
        prompt: 'In an interview you say "I always verify AI output." The interviewer asks "How, specifically?" Which answer is best?',
        choices: [
          '"I read it carefully."',
          '"I check row counts before and after joins, recompute the headline number a second way (e.g. in Excel or Power BI), test edge cases like NULLs and ties, and compare against a known total."',
          '"I ask the AI whether it is correct."',
          '"I run it and see if it errors."',
        ],
        answer: 1,
        explanation: 'Concrete, independent checks. Reading alone misses logic errors, asking the model to grade itself is not independent, and "no error" says nothing about whether the result is right (the readmission query ran fine).',
      },
    ],
    takeaways: [
      'Answer AI questions with tool → task → verification → limits, plus one real error you caught.',
      'Ask whether AI is allowed in live interviews; follow and disclose in take-homes.',
      'Never put PHI, PII or confidential data into unapproved tools.',
      'Know the classic AI errors: denominators, join fan-out, NULLs, invented functions, causal overreach.',
    ],
    tips: [
      'Keep a short log of AI errors you catch while doing these projects; it becomes your interview examples.',
    ],
    reflection: 'Write your 30-second answer to "How do you use AI in your work?" including one specific error you caught.',
  },
  // ------------------------------------------------------------------
  {
    id: 'career-11',
    title: 'Technical interview strategy',
    minutes: 55,
    objectives: [
      'Know the common technical formats: live SQL, online assessments, case interviews and take-homes',
      'Use a clarify → plan → build → test routine and think aloud in live coding',
      'Ask the clarifying questions that change the answer (grain, ties, NULLs, dates)',
      'Structure a metric-drop case and a time-boxed take-home',
    ],
    body: `
## The formats

- **Live SQL** in a shared editor, sometimes without running the code. 2–3 questions in 30–45 minutes, growing in difficulty (aggregation → joins → window functions).
- **Online assessments**: timed SQL/Python problems auto-graded on hidden tests.
- **Case / product sense**: "Signups dropped 10% yesterday, what do you do?" or "How would you measure the success of feature X?"
- **Take-home**: a dataset and a question, typically a few hours to a few days; graded on correctness, clarity and judgment.
- **Tool checks**: Excel tasks for finance roles; Power BI/Tableau walkthroughs of your own work.

## Live coding routine: clarify → plan → build → test

1. **Clarify** (1–2 minutes). Restate the question and ask what changes the answer:
   - *Grain:* "One row per customer, or per account?"
   - *Ties:* "If two encounters share the top charge, return both?"
   - *NULLs:* "Should pending claims (NULL \`paid_amount\`) count as 0 or be excluded?"
   - *Duplicates:* "Can events be logged twice?"
   - *Dates:* "Calendar month or trailing 30 days? Which time zone?"
   - *Output:* "Which columns, sorted how?"
2. **Plan** aloud: "I'll aggregate per month in a CTE, then use LAG to compare with the previous month."
3. **Build** incrementally: CTEs with clear names; check each step mentally.
4. **Test**: walk through a tiny example, check edge cases (ties, NULLs, empty months), state assumptions.

**Thinking aloud** lets the interviewer give partial credit and hints. Silence for five minutes gives them nothing to grade. If stuck: say what you know, write the simpler version first ("let me get per-category totals, then rank"), and ask whether a simplification is acceptable.

### Example: ties change the answer

"Return the most expensive encounter per diagnosis." Ask about ties, then choose \`RANK()\` (keeps ties) or \`ROW_NUMBER()\` (exactly one, needs a tie-break):

\`\`\`sql
WITH ranked AS (
  SELECT diagnosis, encounter_id, total_charge,
         RANK() OVER (PARTITION BY diagnosis ORDER BY total_charge DESC) AS rk
  FROM encounters
)
SELECT diagnosis, encounter_id, total_charge
FROM ranked
WHERE rk = 1;
\`\`\`

## Case interviews: a metric dropped

1. **Is it real?** Data delay, tracking change, definition change, partial day?
2. **How big and since when?** Compare to the same weekday last week; seasonality.
3. **Segment**: platform, app version, country, channel, new vs returning. A drop concentrated in one segment points at the cause.
4. **Internal vs external**: releases, experiments, marketing changes vs holidays, competitors, outages.
5. **Hypothesis → check → recommend**, and say what you'd monitor.

For "how would you measure feature X?", name a **primary metric** tied to the feature's goal, **guardrails**, and how you'd establish causality (an A/B test, as in Project 4).

## Take-homes

- **Timebox** to the suggested time; over-building is a common failure.
- Lead with an **executive summary**: answer, key numbers, recommendation.
- State **assumptions** and **data issues** you found and how you handled them.
- Clean, runnable code; 2–4 clear charts; limitations and next steps.
- Expect a follow-up where you walk through it, so understand every line.

> **Interview tip:** Before writing any SQL, say the output's grain out loud: "one row per diagnosis". Most wrong answers are grain errors.

> **On the job:** The clarifying questions you ask in interviews are exactly the questions that prevent wrong dashboards at work.

> **AI in practice:** For take-homes where AI is allowed, the same verification rules apply, and you must be able to explain every line in the follow-up.
`,
    resources: [
      yt('SQL live coding interview tips think aloud', 'SQL live coding interview strategy'),
      yt('product analyst case interview metric drop', 'Metric-drop case interviews'),
    ],
    practice: [
      {
        id: 'career-11-p1', type: 'sql', concept: 'ties',
        prompt: 'Live-coding question: "Return the most expensive encounter for each diagnosis; if several share the top charge, return all of them." Return `diagnosis`, `encounter_id`, `total_charge`.',
        solution: `WITH ranked AS (
  SELECT diagnosis, encounter_id, total_charge,
         RANK() OVER (PARTITION BY diagnosis ORDER BY total_charge DESC) AS rk
  FROM encounters
)
SELECT diagnosis, encounter_id, total_charge
FROM ranked
WHERE rk = 1`,
        hint: '`RANK() OVER (PARTITION BY diagnosis ORDER BY total_charge DESC)` and keep rank 1.',
        explanation: '10 rows (no ties at the top in our data), led by Breast cancer at $61,708.50. RANK keeps ties if they ever appear; ROW_NUMBER would silently drop one. Saying that distinction aloud earns credit.',
      },
      {
        id: 'career-11-p2', type: 'sql', concept: 'second-highest',
        prompt: 'Classic: "For each spending category (exclude `Deposit`), return the **second-highest distinct** spend amount." Return `category` and `spend` (as a positive number, 2 decimals).',
        solution: `WITH ranked AS (
  SELECT category, -amount AS spend,
         DENSE_RANK() OVER (PARTITION BY category ORDER BY -amount DESC) AS rk
  FROM transactions
  WHERE category <> 'Deposit'
)
SELECT DISTINCT category, ROUND(spend, 2) AS spend
FROM ranked
WHERE rk = 2`,
        hint: 'DENSE_RANK on spend (−amount) descending; keep rank 2. DISTINCT protects against two transactions with the same second-highest amount.',
        explanation: 'For example, Travel $5,388.08 and Shopping $2,271.52. "Second highest **distinct** value" means DENSE_RANK; if the interviewer meant "second row", ROW_NUMBER with a tie-break. That is exactly the clarifying question to ask.',
      },
      {
        id: 'career-11-p3', type: 'multi', concept: 'clarifying-questions',
        prompt: '"What is the average paid amount per encounter by insurance type?" Which clarifying questions could change the answer? Select all that apply.',
        choices: [
          'Should pending claims (NULL `paid_amount`) be excluded or counted as 0?',
          'What about patients with no insurance on file: separate group or excluded?',
          'Per encounter or per patient?',
          'Which font should the output use?',
          'Any date range?',
        ],
        answers: [0, 1, 2, 4],
        explanation: 'NULL handling, the unknown group, grain and date range all change the numbers. Formatting doesn\'t. In SQL, `AVG` ignores NULLs; `AVG(COALESCE(paid_amount, 0))` would treat pending as 0 and lower the average.',
      },
      {
        id: 'career-11-p4', type: 'mcq', concept: 'stuck',
        prompt: 'Ten minutes into a live SQL question you are stuck on the window function. Best move?',
        choices: [
          'Stay silent until you figure it out.',
          'Say what you have and where you\'re stuck, write the simpler intermediate step (e.g. per-group totals in a CTE), and ask whether that is a good direction.',
          'Start over with a completely different approach without explaining.',
          'Tell the interviewer the question is unfair.',
        ],
        answer: 1,
        explanation: 'Visible progress and reasoning earn partial credit and often a hint. Silence and unexplained restarts give the interviewer nothing to assess.',
      },
    ],
    quiz: [
      {
        id: 'career-11-q1', type: 'mcq', concept: 'metric-drop',
        prompt: 'Case: "Daily signups dropped 15% yesterday." What do you check first?',
        choices: [
          'Launch a marketing campaign.',
          'Whether the drop is real: data pipeline delays, tracking or definition changes, a partial day, and the same weekday last week.',
          'Fire the growth team.',
          'Build a churn model.',
        ],
        answer: 1,
        explanation: 'Many "drops" are data issues or normal weekday patterns. Confirm it\'s real before segmenting and hypothesizing; jumping to action or models skips diagnosis.',
      },
      {
        id: 'career-11-q2', type: 'mcq', concept: 'metric-drop',
        prompt: 'The drop is real and concentrated in Android users on the newest app version; iOS and Web are flat. Most likely next step?',
        choices: [
          'Conclude that the market is shrinking.',
          'Check the latest Android release (signup flow bugs, crashes, tracking changes) with the engineering team.',
          'Look at Web traffic sources.',
          'Wait a month to see if it recovers.',
        ],
        answer: 1,
        explanation: 'A drop isolated to one platform and version points to that release. Market-wide explanations would affect all platforms; waiting a month on a likely bug is costly.',
      },
      {
        id: 'career-11-q3', type: 'sql', concept: 'lag',
        prompt: 'Live coding: monthly encounter counts for **2025** and the change from the previous month. Return `month` (`YYYY-MM`), `encounters`, `change_vs_prev` (NULL for the first month), ordered by month.',
        solution: `WITH m AS (
  SELECT substr(encounter_date, 1, 7) AS month, COUNT(*) AS encounters
  FROM encounters
  WHERE encounter_date >= '2025-01-01' AND encounter_date < '2026-01-01'
  GROUP BY substr(encounter_date, 1, 7)
)
SELECT month, encounters,
       encounters - LAG(encounters) OVER (ORDER BY month) AS change_vs_prev
FROM m
ORDER BY month`,
        orderMatters: true,
        explanation: 'January 143 (NULL change), February 104 (−39), … December 121 (−15). Clarify first: "Should January compare with December 2024?" Here the spec says NULL, so the filter goes inside the CTE before LAG.',
      },
      {
        id: 'career-11-q4', type: 'mcq', concept: 'take-home',
        prompt: 'A take-home suggests "about 3 hours". What is the best plan?',
        choices: [
          'Spend 20 hours and build a full web app to stand out.',
          'Stay near 3 hours: an executive summary up front, clear assumptions, clean code, 2–4 charts, limitations and next steps.',
          'Submit only code, no write-up.',
          'Submit only the write-up, no code.',
        ],
        answer: 1,
        explanation: 'Reviewers grade clarity, correctness and judgment within scope. Massive over-building is a common failure and can signal poor prioritization. Code and write-up are both expected.',
      },
      {
        id: 'career-11-q5', type: 'mcq', concept: 'feature-metrics',
        prompt: '"How would you measure the success of a new \'share project\' button?" Best answer outline?',
        choices: [
          '"Count clicks on the button."',
          'Primary metric tied to the goal (e.g. share rate among active users, and invites that become new active users), guardrails (retention, performance), and an A/B test to attribute the change to the feature.',
          '"Check whether revenue went up this quarter."',
          '"Survey ten users."',
        ],
        answer: 1,
        explanation: 'A goal-linked primary metric, guardrails and a causal design. Clicks measure curiosity, not value; quarterly revenue moves for many reasons; ten surveys are useful color but not measurement.',
      },
      {
        id: 'career-11-q6', type: 'mcq', concept: 'grain',
        prompt: 'An interviewer asks: "Average balance per customer by segment." You start joining customers, accounts and transactions. What should you say first?',
        choices: [
          'Nothing; just write it.',
          'Confirm the grain: one balance per account, averaged how? Average of each customer\'s total balance, or average account balance? And transactions aren\'t needed: joining them would repeat each account once per transaction.',
          'Ask for a different question.',
          'Ask which SQL dialect they prefer, then use transactions anyway.',
        ],
        answer: 1,
        explanation: 'Clarifying the grain and avoiding an unnecessary one-to-many join prevents the two most common SQL interview errors at once.',
      },
    ],
    takeaways: [
      'Live coding: clarify → plan → build → test, thinking aloud throughout.',
      'Clarifying questions on grain, ties, NULLs, duplicates and dates change the answer, so ask them.',
      'Metric-drop cases: is it real → size and timing → segment → internal vs external → hypothesis and recommendation.',
      'Take-homes: timebox, lead with the answer, state assumptions, be ready to explain every line.',
    ],
    tips: [
      'Practice SQL questions out loud with a timer, explaining as you type. It feels awkward at first, which is why practicing matters.',
    ],
    reflection: 'Pick one SQL question from this track and write the three clarifying questions you would ask before solving it, and how each answer would change your query.',
  },
  // ------------------------------------------------------------------
  {
    id: 'career-12',
    title: 'Mock interview loop (timed)',
    minutes: 60,
    timedMinutes: 45,
    objectives: [
      'Practice a mixed analyst interview loop under time pressure',
      'Switch between SQL, Python, statistics and product sense quickly',
      'Debrief your performance and plan targeted review',
    ],
    body: `
## How this mock works

Real analyst loops mix formats: a SQL screen, a Python or stats round, and a product or business case. The quiz below is a **45-minute timed loop** with 8 questions:

- 2 SQL (ranking within groups, running totals)
- 2 Python / pandas
- 2 statistics
- 2 product sense

**Before you start:**

1. Do the practice questions first as a warm-up.
2. Set up as you would for a real interview: quiet space, no notes, the Datasets page open (that's allowed, like a schema in a real interview).
3. For each SQL or Python question, take 30 seconds to clarify for yourself: grain, columns, NULLs, ties.
4. Budget about 5 minutes per question; if stuck after 7, move on and come back.

## Debrief (after the quiz)

Write down, for each miss:

- **Type of error:** concept gap, misread prompt, syntax, time pressure, or careless check.
- **What would have caught it:** a clarifying question, a row-count check, reading the column list.
- **Review plan:** one lesson to revisit (the Mistakes and Review pages queue these automatically).

Retake the loop after a week of review. Real loops vary by company: some lean heavier on SQL (most analyst roles), some on Excel (finance), some on product cases (tech). Adjust your practice to the jobs you're applying for.

> **Interview tip:** In real loops, each interviewer usually scores separately. A weak round can be balanced by strong ones, so reset mentally between questions.

> **On the job:** The same mix (quick SQL, a pandas check, a stats judgment, a product question) is what a normal analyst week looks like.

> **AI in practice:** After the debrief, you can ask an assistant to generate similar practice questions on your weak areas. Verify its answers against the practice database.
`,
    resources: [
      yt('data analyst mock interview SQL', 'Data analyst mock interviews'),
      yt('product sense interview data analyst', 'Product sense interviews'),
    ],
    practice: [
      {
        id: 'career-12-p1', type: 'sql', concept: 'conditional-aggregation',
        prompt: 'Warm-up: for each `acquisition_channel`, return `users` and `onboarded_pct`: the percentage of users with an `onboarding_complete` event (1 decimal).',
        solution: `SELECT u.acquisition_channel,
       COUNT(*) AS users,
       ROUND(100.0 * SUM(CASE WHEN o.user_id IS NOT NULL THEN 1 ELSE 0 END) / COUNT(*), 1) AS onboarded_pct
FROM users u
LEFT JOIN (SELECT DISTINCT user_id FROM events WHERE event_name = 'onboarding_complete') o
  ON o.user_id = u.user_id
GROUP BY u.acquisition_channel`,
        hint: 'LEFT JOIN users to the distinct onboarded user_ids, then count matches.',
        explanation: 'Paid Search 85.3%, Organic and Social 84.5%, Referral 81.2%, Email 76.1%. The DISTINCT subquery keeps duplicate events from inflating the join.',
      },
      {
        id: 'career-12-p2', type: 'python', concept: 'groupby',
        prompt: 'Warm-up: average number of encounters **per patient** by `insurance_type` (exclude patients with missing insurance). `result`: one row per insurance type with the unrounded average (insurance type as index or column).',
        starter: `import pandas as pd

patients = pd.read_csv('patients.csv')
enc = pd.read_csv('encounters.csv')

result = None  # your code here
`,
        solution: `import pandas as pd

patients = pd.read_csv('patients.csv')
enc = pd.read_csv('encounters.csv')
per_patient = enc.groupby('patient_id').size().rename('n').reset_index()
df = patients.merge(per_patient, on='patient_id', how='left').fillna({'n': 0})
result = df.dropna(subset=['insurance_type']).groupby('insurance_type')['n'].mean()`,
        hint: 'Count encounters per patient first (`groupby(\'patient_id\').size()`), merge onto patients, then average by insurance type.',
        explanation: 'About 5.9–6.2 encounters per patient for every payer (Self-pay 6.19, Medicare 6.07, Commercial 5.96, Medicaid 5.91). Two-step aggregation (per patient, then per group) is a very common interview pattern.',
      },
      {
        id: 'career-12-p3', type: 'numeric', concept: 'bayes',
        prompt: 'Warm-up: 1% of transactions are fraud. A rule flags 90% of fraud and 5% of legitimate transactions. A transaction is flagged. What is the probability it is fraud? (decimal, 3 places)',
        answer: 0.154, tolerance: 0.002,
        hint: 'P(fraud | flag) = 0.01 × 0.9 / (0.01 × 0.9 + 0.99 × 0.05).',
        explanation: '0.009 / (0.009 + 0.0495) = **0.154**. Most flags are false alarms because fraud is rare: the base-rate effect from the probability lessons, and the reason fraud teams care about precision.',
      },
      {
        id: 'career-12-p4', type: 'mcq', concept: 'product-sense',
        prompt: 'Warm-up: "Average session length went up 20% after a redesign. Good news?" Best first response?',
        choices: [
          '"Yes, users love it."',
          '"Maybe. Longer sessions could mean engagement, or that tasks now take longer. I\'d check task completion, sessions per user and retention, and whether the change came from a subset of users."',
          '"No, longer sessions are always bad."',
          '"Only if revenue also went up 20%."',
        ],
        answer: 1,
        explanation: 'Metrics need interpretation against the product\'s goal. A productivity tool may want shorter time-to-done. Checking companion metrics and segments is the product-sense answer.',
      },
    ],
    quiz: [
      {
        id: 'career-12-q1', type: 'sql', concept: 'top-per-group',
        prompt: '**SQL 1.** For each provider `specialty`, return the provider(s) with the **most encounters** (include ties). Columns: `specialty`, `provider_name`, `encounters`.',
        solution: `WITH counts AS (
  SELECT p.specialty, p.provider_id, p.provider_name, COUNT(*) AS encounters
  FROM providers p
  JOIN encounters e ON e.provider_id = p.provider_id
  GROUP BY p.specialty, p.provider_id, p.provider_name
),
ranked AS (
  SELECT *, RANK() OVER (PARTITION BY specialty ORDER BY encounters DESC) AS rk
  FROM counts
)
SELECT specialty, provider_name, encounters
FROM ranked
WHERE rk = 1`,
        explanation: 'Aggregate per provider, then RANK within specialty and keep rank 1: 8 rows, e.g. Orthopedics, Dr. Darnell Thomas, 94 encounters. Group by `provider_id` as well as the name, because two providers could share a name.',
      },
      {
        id: 'career-12-q2', type: 'sql', concept: 'running-total',
        prompt: '**SQL 2.** New subscriptions per month in **2025** (by `start_date`) and the running total. Return `month` (`YYYY-MM`), `new_subs`, `cumulative_subs`, ordered by month.',
        solution: `WITH m AS (
  SELECT substr(start_date, 1, 7) AS month, COUNT(*) AS new_subs
  FROM subscriptions
  WHERE start_date >= '2025-01-01' AND start_date < '2026-01-01'
  GROUP BY substr(start_date, 1, 7)
)
SELECT month, new_subs,
       SUM(new_subs) OVER (ORDER BY month) AS cumulative_subs
FROM m
ORDER BY month`,
        orderMatters: true,
        explanation: 'Aggregate per month first, then `SUM(...) OVER (ORDER BY month)`: 4 in January up to 277 by December. A few subscriptions start in early 2026, so the date filter matters.',
      },
      {
        id: 'career-12-q3', type: 'python', concept: 'dates',
        prompt: '**Python 1.** For subscribers, compute the **median number of days from `signup_date` (users) to subscription `start_date`**. Store the number in `result`.',
        starter: `import pandas as pd

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')

result = None
`,
        solution: `import pandas as pd

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')
df = subs.merge(users[['user_id', 'signup_date']], on='user_id')
days = (pd.to_datetime(df['start_date']) - pd.to_datetime(df['signup_date'])).dt.days
result = days.median()`,
        explanation: 'Merge, convert both to datetimes, subtract, take `.dt.days`, then the median. Median is the usual choice for time-to-event summaries because they are skewed.',
      },
      {
        id: 'career-12-q4', type: 'python', concept: 'groupby-filter',
        prompt: '**Python 2.** Among **spending** transactions (`category != \'Deposit\'`), which **merchant** has the highest **total spend** (as a positive number)? Store the merchant name (a string) in `result`.',
        starter: `import pandas as pd

tx = pd.read_csv('transactions.csv')
result = None
`,
        solution: `import pandas as pd

tx = pd.read_csv('transactions.csv')
sp = tx[tx['category'] != 'Deposit']
result = (-sp['amount']).groupby(sp['merchant']).sum().idxmax()`,
        explanation: 'Filter, flip the sign, group by merchant, sum, and `idxmax()` returns the label of the largest total. Forgetting the sign flip returns the merchant with the *smallest* spend.',
      },
      {
        id: 'career-12-q5', type: 'numeric', concept: 'confidence-interval',
        prompt: '**Stats 1.** In a survey of 400 users, 20% say they would pay for a feature. What is the **margin of error** of a 95% confidence interval for the proportion? Use 1.96. (decimal, 3 places)',
        answer: 0.039, tolerance: 0.001,
        explanation: '1.96 × √(0.2 × 0.8 / 400) = 1.96 × 0.02 = **0.039**, so the CI is about 16.1% to 23.9%.',
      },
      {
        id: 'career-12-q6', type: 'mcq', concept: 'p-value',
        prompt: '**Stats 2.** A test of upgrade rate gives p = 0.03. Which statement is correct?',
        choices: [
          'There is a 3% chance the null hypothesis is true.',
          'If there were truly no difference, a difference at least this large would occur about 3% of the time.',
          'The treatment improves upgrades by 3%.',
          'There is a 97% chance the treatment works.',
        ],
        answer: 1,
        explanation: 'The p-value is computed assuming the null is true. It is not the probability that the null is true or that the treatment works, and it says nothing about effect size.',
      },
      {
        id: 'career-12-q7', type: 'mcq', concept: 'product-sense',
        prompt: '**Product 1.** Weekly active users are flat, but new signups doubled after a marketing campaign. What is the most likely explanation and what do you check?',
        choices: [
          'The campaign failed; stop it.',
          'New users are arriving but not sticking (or existing users are leaving at the same rate). Check retention of the campaign cohort vs earlier cohorts, and churn of existing users.',
          'WAU is calculated wrongly; ignore it.',
          'Signups don\'t matter.',
        ],
        answer: 1,
        explanation: 'Flat WAU with more signups means the extra users don\'t stay active, or others leave. Cohort retention by source separates the two. Calling the campaign a failure (or dismissing the metric) skips the diagnosis.',
      },
      {
        id: 'career-12-q8', type: 'mcq', concept: 'product-sense',
        prompt: '**Product 2.** A health app wants to know whether a new medication-reminder feature improves adherence. Which plan is best?',
        choices: [
          'Compare adherence of users who turned reminders on vs those who didn\'t.',
          'Randomize eligible users to get the feature or not, measure adherence (e.g. share of doses logged) over a fixed period, with guardrails like notification opt-outs, and handle health data under the app\'s privacy rules.',
          'Ask the product manager whether they like it.',
          'Look at total app downloads.',
        ],
        answer: 1,
        explanation: 'Self-selected users who enable reminders are likely more adherent anyway, so comparing them is biased. Randomization isolates the feature\'s effect; guardrails and privacy are part of a complete answer. Opinions and downloads don\'t measure adherence.',
      },
    ],
    takeaways: [
      'Real loops mix SQL, Python, stats and product sense; practice switching between them under time pressure.',
      'Clarify grain, NULLs and ties for 30 seconds before coding; it saves minutes later.',
      'Debrief every miss by error type and schedule targeted review; retake after a week.',
    ],
    tips: [
      'Don\'t use notes during the timed quiz. The point is to find out what you know under pressure.',
    ],
    reflection: 'After the loop, list your misses by error type (concept, misread, syntax, time, check) and name the one habit that would have prevented most of them.',
  },
];
