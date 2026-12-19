import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const datalemur = { title: 'DataLemur: SQL interview questions', url: 'https://datalemur.com/questions', kind: 'practice' as const, note: 'Free real interview questions (filter by company and difficulty)' };
const leetcode = { title: 'LeetCode: Top SQL 50 study plan', url: 'https://leetcode.com/studyplan/top-sql-50/', kind: 'practice' as const, note: 'Classic screen-style problems' };

// Reused SQL fragments (kept as plain strings so solutions stay readable)
const FUNNEL_FLAGS = `SELECT user_id,
       MAX(CASE WHEN event_name = 'signup' THEN 1 ELSE 0 END) AS signed_up,
       MAX(CASE WHEN event_name = 'onboarding_complete' THEN 1 ELSE 0 END) AS onboarded,
       MAX(CASE WHEN event_name = 'create_project' THEN 1 ELSE 0 END) AS created,
       MAX(CASE WHEN event_name = 'upgrade' THEN 1 ELSE 0 END) AS upgraded
FROM events
GROUP BY user_id`;

const MONTH_INDEX = (col: string) => `(CAST(strftime('%Y', ${col}) AS INTEGER) * 12 + CAST(strftime('%m', ${col}) AS INTEGER))`;

const COHORT_ACTIVITY = `SELECT DISTINCT e.user_id,
       strftime('%Y-%m', u.signup_date) AS cohort,
       ${MONTH_INDEX('e.event_time')} - ${MONTH_INDEX('u.signup_date')} AS month_n
FROM events e
JOIN users u ON e.user_id = u.user_id
WHERE e.event_name = 'session_start'`;

export const sqlInterviewLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'sql-19',
    title: 'Funnels and conversion',
    minutes: 60,
    objectives: [
      'Define a product funnel and its step and overall conversion rates',
      'Build one row per user with MAX(CASE …) step flags',
      'Compare conversion by acquisition channel and device',
      'Check step order with first-event timestamps',
    ],
    body: `
## The business question

"Where do we lose people between signing up and paying?" This is the most common product-analytics question there is, and a favorite in interviews at tech, fintech and health-tech companies.

Our app's funnel:

**signup → onboarding_complete → create_project → upgrade**

## Metric definitions (say these out loud in an interview)

- **Users at step k:** the number of **distinct users** who reached step k.
- **Step conversion:** users at step k ÷ users at step k−1 ("of the people who onboarded, how many created a project?").
- **Overall conversion:** users at step k ÷ users at the top of the funnel (signups).
- **Drop-off:** 1 − step conversion.

The denominator is the whole game. "Upgrade conversion is 30%" and "upgrade conversion is 20%" can both be true: one is from create_project, the other from signup. Always say which.

## Step 1: one row per user with step flags

The \`events\` table has one row per **event**: a user can have dozens of \`create_project\` rows. Collapse to **one row per user** first:

\`\`\`sql
SELECT user_id,
       MAX(CASE WHEN event_name = 'signup'              THEN 1 ELSE 0 END) AS signed_up,
       MAX(CASE WHEN event_name = 'onboarding_complete' THEN 1 ELSE 0 END) AS onboarded,
       MAX(CASE WHEN event_name = 'create_project'      THEN 1 ELSE 0 END) AS created,
       MAX(CASE WHEN event_name = 'upgrade'             THEN 1 ELSE 0 END) AS upgraded
FROM events
GROUP BY user_id;
\`\`\`

\`MAX(CASE …)\` asks "did this user ever do X?" (1 = yes). This is **conditional aggregation**, the same pivot pattern from the CASE lesson, now at the user grain.

## Step 2: sum the flags

\`\`\`sql
WITH flags AS ( /* query above */ )
SELECT SUM(signed_up) AS signups,
       SUM(onboarded) AS onboarded,
       SUM(created)   AS created_project,
       SUM(upgraded)  AS upgraded,
       ROUND(100.0 * SUM(created)  / SUM(onboarded), 2) AS onboard_to_project_pct,
       ROUND(100.0 * SUM(upgraded) / SUM(signed_up), 2) AS overall_upgrade_pct
FROM flags;
\`\`\`

Our data: 1,500 signups → 1,255 onboarded → 961 created a project → 295 upgraded.

## Step 3: slice it

Join the flags to \`users\` to break the funnel down by \`acquisition_channel\` or \`device\`:

\`\`\`sql
WITH flags AS ( … )
SELECT u.acquisition_channel,
       COUNT(*)            AS signups,
       SUM(f.upgraded)     AS upgraded,
       ROUND(100.0 * SUM(f.upgraded) / COUNT(*), 2) AS upgrade_pct
FROM flags f
JOIN users u ON f.user_id = u.user_id
GROUP BY u.acquisition_channel;
\`\`\`

Volume and quality are different things: Paid Search brings many signups but converts worst. That's the insight a hiring manager wants to hear you say.

## Strict funnels: did the steps happen in order?

"Ever did X" ignores order. Some users upgrade *before* creating a project. For a strict funnel, take the **first time** of each step and compare:

\`\`\`sql
SELECT user_id,
       MIN(CASE WHEN event_name = 'create_project' THEN event_time END) AS first_project,
       MIN(CASE WHEN event_name = 'upgrade'        THEN event_time END) AS first_upgrade
FROM events
GROUP BY user_id;
-- then: WHERE first_project < first_upgrade
\`\`\`

No ELSE here on purpose: \`MIN\` ignores NULLs, so users who never did the step get NULL. \`julianday(first_upgrade) - julianday(signup_time)\` gives **time to convert** in days.

## Common pitfalls

- **Counting events instead of users.** \`COUNT(*)\` of \`create_project\` is 5,170; the number of users is 961.
- **Integer division.** \`SUM(a) / SUM(b)\` on integers returns 0 in many databases. Multiply by \`100.0\` first.
- **Unclear denominator.** Step vs overall conversion.
- **Joining the event table to users before collapsing.** That multiplies rows (fan-out). Collapse to user grain *first*, then join.

> **Interview pattern:** "Build the funnel" = (1) one row per user with \`MAX(CASE …)\` flags in a CTE, (2) \`SUM\` the flags, (3) divide with \`100.0 *\`, (4) join to a dimension table to slice. State the denominator and whether order matters before you write a line.
`,
    resources: [
      yt('SQL funnel analysis conversion rate tutorial', 'Funnel analysis in SQL'),
      yt('product analytics funnel conversion metrics explained', 'Product funnels and conversion metrics'),
      datalemur,
    ],
    practice: [
      {
        id: 'sql-19-p1', type: 'sql', concept: 'funnel-flags',
        prompt: 'Return the funnel as **one row with 4 columns**: the number of distinct users who ever had a `signup`, an `onboarding_complete`, a `create_project`, and an `upgrade` event (in that order).',
        starter: `WITH flags AS (
  SELECT user_id,
         MAX(CASE WHEN event_name = 'signup' THEN 1 ELSE 0 END) AS signed_up
         -- add the other three flags
  FROM events
  GROUP BY user_id
)
SELECT
FROM flags
`,
        solution: `WITH flags AS (${FUNNEL_FLAGS})
SELECT SUM(signed_up), SUM(onboarded), SUM(created), SUM(upgraded) FROM flags`,
        hint: 'One MAX(CASE …) flag per step inside the CTE, then SUM each flag.',
        explanation: 'Flags at the user grain, then SUM. An equivalent is `COUNT(DISTINCT CASE WHEN event_name = … THEN user_id END)` for each step, straight from `events`.',
      },
      {
        id: 'sql-19-p2', type: 'sql', concept: 'funnel-by-segment',
        prompt: 'For each `acquisition_channel`, return the channel, the number of signups (users), the number who upgraded, and the **upgrade rate as a percentage of signups rounded to 2 decimals**.',
        solution: `WITH flags AS (${FUNNEL_FLAGS})
SELECT u.acquisition_channel, COUNT(*), SUM(f.upgraded), ROUND(100.0 * SUM(f.upgraded) / COUNT(*), 2)
FROM flags f JOIN users u ON f.user_id = u.user_id
GROUP BY u.acquisition_channel`,
        hint: 'Reuse the flags CTE, join to `users` on user_id, group by channel. Every user has a signup event, so COUNT(*) = signups.',
        explanation: 'Referral converts best (~26%) and Paid Search worst (~16%), even though Paid Search brings more signups. Volume ≠ quality.',
      },
      {
        id: 'sql-19-p3', type: 'sql', concept: 'step-conversion',
        prompt: 'Step conversion by `device`: return the device, the number of users who completed onboarding, and the **percentage of those onboarded users who created a project** (rounded to 2 decimals).',
        solution: `WITH flags AS (${FUNNEL_FLAGS})
SELECT u.device, SUM(f.onboarded), ROUND(100.0 * SUM(CASE WHEN f.onboarded = 1 AND f.created = 1 THEN 1 ELSE 0 END) / SUM(f.onboarded), 2)
FROM flags f JOIN users u ON f.user_id = u.user_id
GROUP BY u.device`,
        hint: 'The denominator is onboarded users, not signups. Count users with both flags = 1 in the numerator.',
        explanation: 'Requiring both flags keeps the numerator a true subset of the denominator. (In this data every project creator onboarded, but you should not assume that in an interview.)',
      },
    ],
    quiz: [
      {
        id: 'sql-19-q1', type: 'mcq', concept: 'funnel-grain',
        prompt: '`SELECT COUNT(*) FROM events WHERE event_name = \'create_project\'` returns 5,170, but only 961 users ever created a project. Which number belongs in a funnel?',
        choices: ['5,170, because more data is better', '961: funnel steps count distinct users, not events', 'Their average', 'Either, as long as you label it'],
        answer: 1,
        explanation: 'A funnel tracks people moving through steps. Repeat events from the same user would inflate a step and can even make a later step bigger than an earlier one.',
      },
      {
        id: 'sql-19-q2', type: 'sql', concept: 'overall-conversion',
        prompt: 'Return **one row, 3 columns**: the percentage of signed-up users who (1) completed onboarding, (2) created a project, (3) upgraded. Each is a percentage of signups, rounded to 2 decimals.',
        solution: `WITH flags AS (${FUNNEL_FLAGS})
SELECT ROUND(100.0 * SUM(onboarded) / SUM(signed_up), 2), ROUND(100.0 * SUM(created) / SUM(signed_up), 2), ROUND(100.0 * SUM(upgraded) / SUM(signed_up), 2)
FROM flags`,
        explanation: 'Overall conversion uses the top of the funnel as every denominator: about 83.7%, 64.1% and 19.7%.',
      },
      {
        id: 'sql-19-q3', type: 'sql', concept: 'step-conversion',
        prompt: 'Among users who **created a project**, what share upgraded? By `device`: return the device, the number of project creators, the number of project creators who upgraded, and the upgrade percentage (rounded to 2 decimals).',
        solution: `WITH flags AS (${FUNNEL_FLAGS})
SELECT u.device, SUM(f.created), SUM(CASE WHEN f.created = 1 AND f.upgraded = 1 THEN 1 ELSE 0 END),
       ROUND(100.0 * SUM(CASE WHEN f.created = 1 AND f.upgraded = 1 THEN 1 ELSE 0 END) / SUM(f.created), 2)
FROM flags f JOIN users u ON f.user_id = u.user_id
GROUP BY u.device`,
        hint: 'A few users upgraded without ever creating a project. They must not be in the numerator.',
        explanation: 'Nine users upgraded without creating a project. Counting `SUM(upgraded)` in the numerator would include them and break the "subset of the denominator" rule. Web converts best at this step.',
      },
      {
        id: 'sql-19-q4', type: 'sql', concept: 'ordered-funnel',
        prompt: 'Strict order check. Return **one row, 2 columns**: the number of users who upgraded, and the number of upgraders whose **first** `create_project` event happened **strictly before** their **first** `upgrade` event.',
        solution: `WITH firsts AS (
  SELECT user_id,
         MIN(CASE WHEN event_name = 'create_project' THEN event_time END) AS first_project,
         MIN(CASE WHEN event_name = 'upgrade' THEN event_time END) AS first_upgrade
  FROM events GROUP BY user_id
)
SELECT COUNT(first_upgrade), SUM(CASE WHEN first_project < first_upgrade THEN 1 ELSE 0 END) FROM firsts`,
        hint: 'MIN(CASE WHEN … THEN event_time END) per user, with no ELSE so non-doers get NULL. Text timestamps in YYYY-MM-DD HH:MM:SS compare correctly.',
        explanation: 'Only 186 of 295 upgraders created a project first. An "ever did it" funnel would overstate how often projects lead to upgrades. Ask the interviewer whether order matters.',
      },
      {
        id: 'sql-19-q5', type: 'sql', concept: 'time-to-convert',
        prompt: 'Time to convert: for each subscription `plan`, return the plan, the number of subscriptions, and the **average number of days from the user\'s `signup_date` to the subscription `start_date`**, rounded to 2 decimals.',
        solution: `SELECT s.plan, COUNT(*), ROUND(AVG(julianday(s.start_date) - julianday(u.signup_date)), 2)
FROM subscriptions s JOIN users u ON s.user_id = u.user_id
GROUP BY s.plan`,
        explanation: 'julianday() differences give days. Both plans average about 23 days, which tells product when to show upgrade prompts.',
      },
      {
        id: 'sql-19-q6', type: 'mcq', concept: 'conversion-denominator',
        prompt: 'A PM says "upgrade conversion is 30.7%". You computed 19.7%. Both queries are correct. What is the most likely explanation?',
        choices: ['One of you has a bug', 'Different denominators: 30.7% is upgraders ÷ project creators (step), 19.7% is upgraders ÷ signups (overall)', 'Rounding', 'Different databases'],
        answer: 1,
        explanation: 'Always state the denominator. Step conversion is from the previous step; overall conversion is from the top of the funnel.',
      },
    ],
    takeaways: [
      'Collapse events to one row per user with MAX(CASE …) flags, then SUM the flags.',
      'Step conversion divides by the previous step; overall conversion divides by signups.',
      'Use MIN(event_time) per step when order matters or to measure time to convert.',
      'Collapse to user grain before joining to dimensions to avoid fan-out.',
    ],
    tips: ['In an interview, say the funnel definition and denominator before writing SQL. Interviewers grade the thinking as much as the query.'],
    reflection: 'Explain how you would build a signup → upgrade funnel by channel from an event log, including how you handle repeat events and step order.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-20',
    title: 'Retention and cohorts',
    minutes: 60,
    objectives: [
      'Define cohorts and month-N / day-N retention',
      'Compute a month index from dates and build a cohort retention table',
      'Count active subscriptions at a point in time',
      'Compute churn rates from a subscriptions table',
    ],
    body: `
## The business question

"Do users stick around?" Acquisition is expensive; retention is what makes a product (or a health plan, or a bank) profitable. Interviewers love cohort questions because they combine dates, joins, conditional aggregation and careful definitions.

## Definitions

- **Cohort:** a group of users who started in the same period. Here: **signup month** (\`strftime('%Y-%m', signup_date)\`).
- **Active:** the user did a meaningful action. Here: a \`session_start\` event. (Signup itself doesn't count!)
- **Month-N retention:** of the users in a cohort, the share who were active in the calendar month N months after their signup month.
- **Day-N retention:** active on day N (or in a window like days 1–7) after signup.
- **Churn rate:** canceled ÷ total (simple), or cancellations in a month ÷ subscribers active at the start of that month (monthly churn).

## Step 1: a month index

To subtract months, turn a date into "months since year 0":

\`\`\`sql
CAST(strftime('%Y', d) AS INTEGER) * 12 + CAST(strftime('%m', d) AS INTEGER)
\`\`\`

Then \`month_n = month_index(event_time) - month_index(signup_date)\`. A user who signed up in 2025-03 and was active in 2025-05 has month_n = 2.

## Step 2: one row per user-cohort-month of activity

\`\`\`sql
WITH activity AS (
  SELECT DISTINCT e.user_id,
         strftime('%Y-%m', u.signup_date) AS cohort,
         (CAST(strftime('%Y', e.event_time) AS INTEGER) * 12 + CAST(strftime('%m', e.event_time) AS INTEGER))
       - (CAST(strftime('%Y', u.signup_date) AS INTEGER) * 12 + CAST(strftime('%m', u.signup_date) AS INTEGER)) AS month_n
  FROM events e
  JOIN users u ON e.user_id = u.user_id
  WHERE e.event_name = 'session_start'
)
\`\`\`

## Step 3: the cohort table

Cohort sizes come from \`users\` (everyone who signed up, active or not). LEFT JOIN activity to them and pivot with conditional aggregation:

\`\`\`sql
, sizes AS (
  SELECT strftime('%Y-%m', signup_date) AS cohort, COUNT(*) AS cohort_size
  FROM users GROUP BY 1
)
SELECT s.cohort, s.cohort_size,
       COUNT(DISTINCT CASE WHEN a.month_n = 1 THEN a.user_id END) AS m1,
       COUNT(DISTINCT CASE WHEN a.month_n = 2 THEN a.user_id END) AS m2,
       ROUND(100.0 * COUNT(DISTINCT CASE WHEN a.month_n = 1 THEN a.user_id END) / s.cohort_size, 2) AS m1_pct
FROM sizes s
LEFT JOIN activity a ON s.cohort = a.cohort
GROUP BY s.cohort, s.cohort_size
ORDER BY s.cohort;
\`\`\`

\`COUNT(DISTINCT CASE WHEN … THEN user_id END)\` counts each user once per column. Rows read across as "of 108 January signups, 67 came back in February".

## Day-N retention

\`\`\`sql
julianday(date(e.event_time)) - julianday(u.signup_date)   -- days since signup (0 = signup day)
\`\`\`

"Week-1 retention" is often defined as active on days 1–7. Define your window explicitly.

## Subscriptions: active at a point in time, and churn

A subscription is **active on date D** when \`start_date <= D AND (end_date IS NULL OR end_date > D)\`. The \`end_date IS NULL\` part is what people forget.

\`\`\`sql
SELECT plan,
       COUNT(*) AS subs,
       SUM(CASE WHEN status = 'canceled' THEN 1 ELSE 0 END) AS canceled,
       ROUND(100.0 * SUM(CASE WHEN status = 'canceled' THEN 1 ELSE 0 END) / COUNT(*), 2) AS churn_pct
FROM subscriptions
GROUP BY plan;
\`\`\`

## Common pitfalls

- **Wrong denominator:** retention divides by *cohort size*, not by users active in month 0.
- **Counting events, not users:** always \`COUNT(DISTINCT user_id)\`.
- **Right-censoring:** a recent cohort can't have month-6 data yet. Show it as missing, not as 0%.
- **Calendar month vs 30 days:** say which one you use.

> **Interview pattern:** cohort = \`strftime('%Y-%m', start)\`; age = month index difference (or julianday difference); table = cohort sizes LEFT JOIN activity, pivoted with \`COUNT(DISTINCT CASE WHEN age = N THEN user_id END)\`. Divide by cohort size.
`,
    resources: [
      yt('SQL cohort retention analysis tutorial', 'Cohort retention analysis in SQL'),
      yt('user retention churn metrics explained product analytics', 'Retention and churn metrics explained'),
      datalemur,
    ],
    practice: [
      {
        id: 'sql-20-p1', type: 'sql', concept: 'cohort-size',
        prompt: 'Return each signup-month cohort (`YYYY-MM`) and its number of users, **sorted by cohort**.',
        solution: `SELECT strftime('%Y-%m', signup_date) AS cohort, COUNT(*) FROM users GROUP BY cohort ORDER BY cohort`,
        orderMatters: true,
        hint: "strftime('%Y-%m', signup_date)",
        explanation: 'Cohort sizes are the denominators of every retention rate, so they come from `users`, not from activity.',
      },
      {
        id: 'sql-20-p2', type: 'sql', concept: 'day-n-retention',
        prompt: 'Week-1 retention: return **one row, 2 columns**: the number of users with at least one `session_start` on **days 1 through 7 after signup** (day 0 = the `signup_date`; use `date(event_time)`), and that number as a **percentage of all users**, rounded to 2 decimals.',
        solution: `SELECT COUNT(DISTINCT e.user_id), ROUND(100.0 * COUNT(DISTINCT e.user_id) / (SELECT COUNT(*) FROM users), 2)
FROM events e JOIN users u ON e.user_id = u.user_id
WHERE e.event_name = 'session_start'
  AND julianday(date(e.event_time)) - julianday(u.signup_date) BETWEEN 1 AND 7`,
        hint: 'julianday(date(e.event_time)) - julianday(u.signup_date) gives the day number. Divide by a scalar subquery for all users.',
        explanation: 'About 30% of users come back in their first week. The denominator is **all** users, including those who never had a session.',
      },
      {
        id: 'sql-20-p3', type: 'sql', concept: 'churn-rate',
        prompt: "For each subscription `plan`, return the plan, the number of subscriptions, the number with `status = 'canceled'`, and the churn percentage (canceled ÷ subscriptions, rounded to 2 decimals).",
        solution: `SELECT plan, COUNT(*), SUM(CASE WHEN status = 'canceled' THEN 1 ELSE 0 END), ROUND(100.0 * SUM(CASE WHEN status = 'canceled' THEN 1 ELSE 0 END) / COUNT(*), 2)
FROM subscriptions GROUP BY plan`,
        explanation: 'Simple (lifetime) churn. Monthly churn would divide cancellations in a month by subscribers active at the start of that month.',
      },
    ],
    quiz: [
      {
        id: 'sql-20-q1', type: 'sql', concept: 'cohort-retention',
        prompt: 'Month-1 retention by cohort: return the signup month (`YYYY-MM`), the cohort size, the number of users with a `session_start` in the **calendar month after** their signup month, and that as a percentage of the cohort (rounded to 2 decimals). **Sort by cohort.**',
        solution: `WITH activity AS (${COHORT_ACTIVITY}),
sizes AS (SELECT strftime('%Y-%m', signup_date) AS cohort, COUNT(*) AS n FROM users GROUP BY 1)
SELECT s.cohort, s.n, COUNT(DISTINCT CASE WHEN a.month_n = 1 THEN a.user_id END),
       ROUND(100.0 * COUNT(DISTINCT CASE WHEN a.month_n = 1 THEN a.user_id END) / s.n, 2)
FROM sizes s LEFT JOIN activity a ON s.cohort = a.cohort
GROUP BY s.cohort, s.n ORDER BY s.cohort`,
        orderMatters: true,
        hint: "Month index: CAST(strftime('%Y', d) AS INTEGER) * 12 + CAST(strftime('%m', d) AS INTEGER). Subtract the signup month index from the event month index.",
        explanation: 'Sizes from `users`, activity from `events`, LEFT JOIN, then COUNT(DISTINCT CASE …). Retention hovers around 52–65% for every cohort.',
      },
      {
        id: 'sql-20-q2', type: 'sql', concept: 'cohort-retention',
        prompt: 'Build the classic cohort table with **counts**: return the signup month, and the number of distinct users active (`session_start`) in month 1, month 2 and month 3 after signup (calendar months, as in the previous question). 4 columns, **sorted by cohort**.',
        solution: `WITH activity AS (${COHORT_ACTIVITY})
SELECT cohort,
       COUNT(DISTINCT CASE WHEN month_n = 1 THEN user_id END),
       COUNT(DISTINCT CASE WHEN month_n = 2 THEN user_id END),
       COUNT(DISTINCT CASE WHEN month_n = 3 THEN user_id END)
FROM activity GROUP BY cohort ORDER BY cohort`,
        orderMatters: true,
        explanation: 'One pivot column per month offset. In a dashboard you would show these as percentages of cohort size in a heat map.',
      },
      {
        id: 'sql-20-q3', type: 'sql', concept: 'point-in-time',
        prompt: 'How many subscriptions were **active on 2025-06-30**? A subscription is active on a date if it started on or before that date and either has no `end_date` or ends after that date. Return one number.',
        solution: `SELECT COUNT(*) FROM subscriptions WHERE start_date <= '2025-06-30' AND (end_date IS NULL OR end_date > '2025-06-30')`,
        hint: 'Parentheses around the OR!',
        explanation: 'Without `end_date IS NULL`, every still-active subscription is dropped. Without parentheses, AND/OR precedence silently changes the logic.',
      },
      {
        id: 'sql-20-q4', type: 'sql', concept: 'churn-revenue',
        prompt: 'For canceled subscriptions, return the month of `end_date` (`YYYY-MM`), the number of cancellations, and the **monthly revenue lost** (sum of `monthly_price`). **Sort by month.**',
        solution: `SELECT strftime('%Y-%m', end_date) AS m, COUNT(*), SUM(monthly_price) FROM subscriptions WHERE status = 'canceled' GROUP BY m ORDER BY m`,
        orderMatters: true,
        explanation: 'Churned MRR by month: a staple finance-for-product metric.',
      },
      {
        id: 'sql-20-q5', type: 'sql', concept: 'churn-by-segment',
        prompt: "Churn by `acquisition_channel`: return the channel, the number of subscriptions from users in that channel, and the churn percentage (canceled ÷ subscriptions, rounded to 2 decimals).",
        solution: `SELECT u.acquisition_channel, COUNT(*), ROUND(100.0 * SUM(CASE WHEN s.status = 'canceled' THEN 1 ELSE 0 END) / COUNT(*), 2)
FROM subscriptions s JOIN users u ON s.user_id = u.user_id
GROUP BY u.acquisition_channel`,
        explanation: 'Join the fact (subscriptions) to the dimension (users) and aggregate. Small groups like Email (26 subscriptions) give noisy rates: mention sample size.',
      },
      {
        id: 'sql-20-q6', type: 'mcq', concept: 'retention-denominator',
        prompt: 'The January cohort has 108 users; 67 were active in month 1. A teammate reports month-1 retention as 67 ÷ (users active in month 0). What is wrong?',
        choices: ['Nothing, that is the standard definition', 'Retention divides by cohort size (108), so users who never came back still count against it', 'It should divide by all 1,500 users', 'It should use COUNT(*) of events'],
        answer: 1,
        explanation: 'Dividing by active users hides everyone who dropped off immediately and makes retention look better than it is.',
      },
      {
        id: 'sql-20-q7', type: 'mcq', concept: 'right-censoring',
        prompt: 'Your data ends in March 2026. The December 2025 cohort shows **0%** month-6 retention. What should you do?',
        choices: ['Report 0%: they all churned', 'Treat it as not yet observable (blank / NULL), because month 6 for that cohort is June 2026', 'Drop the December cohort entirely', 'Average it with other cohorts'],
        answer: 1,
        explanation: 'Right-censoring: recent cohorts haven\'t had time to reach later months. Show missing, not zero.',
      },
    ],
    takeaways: [
      'Cohort = start period; month-N retention = active in month N ÷ cohort size.',
      'Build a month index (year × 12 + month) to subtract months.',
      'Cohort table = sizes LEFT JOIN activity, pivoted with COUNT(DISTINCT CASE …).',
      'Active on D: start <= D AND (end IS NULL OR end > D).',
    ],
    tips: ['Interviewers often follow up with "how would you define active?". Have an answer: a meaningful action, not just a login or a signup.'],
    reflection: 'Walk through how you would build a monthly cohort retention table from users and events, and name two mistakes that would make retention look too high.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-21',
    title: 'Deduplication and data quality',
    minutes: 55,
    objectives: [
      'State the grain of a table and test that its key is unique',
      'Find duplicates with GROUP BY … HAVING COUNT(*) > 1',
      'Keep one row per key (latest) with ROW_NUMBER',
      'Run sanity checks: nulls, orphans, ranges and consistency',
    ],
    body: `
## Why this matters

Real data is messy: pipelines load rows twice, apps fire the same event twice, a status column isn't updated. An analyst who checks the data before presenting is trusted; one who presents doubled revenue is not. Interviewers test this directly ("find the duplicates", "keep the latest record") and indirectly ("what would you check first?").

## Step 1: know the grain

The **grain** is what one row represents. \`encounters\`: one visit. \`events\`: one event. If you can't say the grain, you can't say what a duplicate is.

Test a key:

\`\`\`sql
SELECT COUNT(*) AS row_count, COUNT(DISTINCT encounter_id) AS distinct_ids
FROM encounters;          -- equal → encounter_id is unique
\`\`\`

## Step 2: find duplicates

\`\`\`sql
SELECT user_id, event_name, event_time, COUNT(*) AS copies
FROM events
GROUP BY user_id, event_name, event_time
HAVING COUNT(*) > 1;
\`\`\`

Our \`events\` table really does have a few of these: the same user, same event, same minute, logged twice. To see the full rows, use a window count:

\`\`\`sql
SELECT *
FROM (SELECT e.*, COUNT(*) OVER (PARTITION BY user_id, event_name, event_time) AS copies FROM events e)
WHERE copies > 1;
\`\`\`

## Step 3: remove duplicates

**Exact duplicates** (every column except the ID equal): \`SELECT DISTINCT\` on the meaningful columns.

**Keep one row per key** (e.g. the latest record per patient): \`ROW_NUMBER\`:

\`\`\`sql
WITH ranked AS (
  SELECT e.*,
         ROW_NUMBER() OVER (PARTITION BY patient_id
                            ORDER BY encounter_date DESC, encounter_id DESC) AS rn
  FROM encounters e
)
SELECT * FROM ranked WHERE rn = 1;      -- each patient's latest encounter
\`\`\`

- Use **ROW_NUMBER**, not RANK: RANK gives ties the same number, so you could keep two rows.
- Always add a **tie-breaker** (\`encounter_id DESC\`) so the result is deterministic.

## Step 4: sanity checks before analysis

Run these on any new table. They take five minutes and save you from embarrassing results.

| Check | Query shape |
|---|---|
| Row count and key uniqueness | \`COUNT(*)\` vs \`COUNT(DISTINCT key)\` |
| Nulls per column | \`SUM(CASE WHEN col IS NULL THEN 1 ELSE 0 END)\` |
| Ranges | \`MIN(date), MAX(date), MIN(amount), MAX(amount)\` |
| Orphans | \`LEFT JOIN parent … WHERE parent.key IS NULL\` |
| Impossible values | paid > charged, end_date < start_date, events before signup |
| Consistency across tables | \`users.current_plan\` vs \`subscriptions.status\` |

Try the last one on our data: some users have \`current_plan = 'Pro'\` even though their subscription is canceled. That's not something you "fix" in SQL; it's a question for the data owner ("is current_plan updated on cancel?"). Saying that in an interview scores points.

### Names are not keys

86 customer names appear more than once in \`customers\`. They're different people in different cities. Duplicates are defined by the **key and grain**, not by a column that merely looks identifying.

> **Interview pattern:** "Find duplicates" = \`GROUP BY key HAVING COUNT(*) > 1\`. "Keep the latest" = \`ROW_NUMBER() OVER (PARTITION BY key ORDER BY time DESC, id DESC)\` then \`WHERE rn = 1\`. And when asked "what would you check first?", list grain, nulls, ranges, orphans and consistency.
`,
    resources: [
      yt('SQL find and remove duplicates ROW_NUMBER tutorial', 'Finding and removing duplicates in SQL'),
      yt('data quality checks SQL data analyst', 'Data quality checks in SQL'),
      leetcode,
    ],
    practice: [
      {
        id: 'sql-21-p1', type: 'sql', concept: 'find-duplicates',
        prompt: 'Find exact duplicate events: return `user_id`, `event_name`, `event_time` and the number of copies, for every combination of those three columns that appears more than once.',
        solution: 'SELECT user_id, event_name, event_time, COUNT(*) FROM events GROUP BY user_id, event_name, event_time HAVING COUNT(*) > 1',
        hint: 'GROUP BY the three columns, HAVING COUNT(*) > 1.',
        explanation: 'Four combinations are logged twice. HAVING filters groups after aggregation; WHERE can\'t see COUNT(*).',
      },
      {
        id: 'sql-21-p2', type: 'sql', concept: 'distinct-dedup',
        prompt: 'How many events remain if you remove exact duplicates (same `user_id`, `event_name` and `event_time`)? Return one number.',
        solution: 'SELECT COUNT(*) FROM (SELECT DISTINCT user_id, event_name, event_time FROM events)',
        hint: 'SELECT DISTINCT the three columns in a subquery, then count.',
        explanation: '`event_id` differs between copies, so DISTINCT must exclude it. Deduplicate on the meaningful columns.',
      },
      {
        id: 'sql-21-p3', type: 'sql', concept: 'null-profile',
        prompt: 'Null profile across tables: return **one row, 3 columns**: the number of patients with NULL `insurance_type`, the number of customers with NULL `credit_score`, and the number of encounters with NULL `paid_amount`.',
        solution: `SELECT (SELECT COUNT(*) FROM patients WHERE insurance_type IS NULL),
       (SELECT COUNT(*) FROM customers WHERE credit_score IS NULL),
       (SELECT COUNT(*) FROM encounters WHERE paid_amount IS NULL)`,
        hint: 'Three scalar subqueries in one SELECT.',
        explanation: 'Knowing your NULLs up front tells you which metrics need COALESCE, an "Unknown" group, or an exclusion (pending claims).',
      },
      {
        id: 'sql-21-p4', type: 'sql', concept: 'keep-latest',
        prompt: "Each patient's **latest** encounter (latest `encounter_date`; break ties by the higher `encounter_id`): return the `encounter_type` and the number of patients whose latest encounter is of that type.",
        solution: `WITH ranked AS (
  SELECT patient_id, encounter_type,
         ROW_NUMBER() OVER (PARTITION BY patient_id ORDER BY encounter_date DESC, encounter_id DESC) AS rn
  FROM encounters
)
SELECT encounter_type, COUNT(*) FROM ranked WHERE rn = 1 GROUP BY encounter_type`,
        hint: 'ROW_NUMBER() OVER (PARTITION BY patient_id ORDER BY encounter_date DESC, encounter_id DESC), then keep rn = 1.',
        explanation: 'The tie-breaker matters: some patients have two encounters on the same date. Without it, the "latest" row could change between runs.',
      },
    ],
    quiz: [
      {
        id: 'sql-21-q1', type: 'sql', concept: 'find-duplicates',
        prompt: 'Find patients with **more than one encounter on the same date**: return `patient_id`, `encounter_date` and the number of encounters that day.',
        solution: 'SELECT patient_id, encounter_date, COUNT(*) FROM encounters GROUP BY patient_id, encounter_date HAVING COUNT(*) > 1',
        explanation: 'These may be legitimate (an ER visit that became an admission) or a data issue. Finding them is step one; asking is step two.',
      },
      {
        id: 'sql-21-q2', type: 'sql', concept: 'keep-latest',
        starter: `WITH raw AS (
  SELECT *, 1 AS load_id FROM transactions
  UNION ALL
  SELECT *, 2 AS load_id FROM transactions WHERE txn_id % 40 = 0
)
-- keep one row per txn_id (the highest load_id), then summarize
`,
        prompt: 'A buggy pipeline loaded some transactions twice. The starter code builds that table as `raw` (with a `load_id`). Deduplicate it by keeping, for each `txn_id`, only the row with the **highest `load_id`**, then return **one row, 2 columns**: the number of rows left and the total `amount` (rounded to 2 decimals).',
        solution: `WITH raw AS (
  SELECT *, 1 AS load_id FROM transactions
  UNION ALL
  SELECT *, 2 AS load_id FROM transactions WHERE txn_id % 40 = 0
),
ranked AS (SELECT r.*, ROW_NUMBER() OVER (PARTITION BY txn_id ORDER BY load_id DESC) AS rn FROM raw r)
SELECT COUNT(*), ROUND(SUM(amount), 2) FROM ranked WHERE rn = 1`,
        hint: 'ROW_NUMBER() OVER (PARTITION BY txn_id ORDER BY load_id DESC), keep rn = 1.',
        explanation: 'After deduplication you are back to 6,000 rows. Comparing to the known row count of the source is itself a sanity check.',
      },
      {
        id: 'sql-21-q3', type: 'sql', concept: 'consistency-check',
        prompt: "Consistency check: among users whose `current_plan` is **not** 'Free', how many have a subscription with `status = 'canceled'`? Return `current_plan` and that count.",
        solution: `SELECT u.current_plan, COUNT(*) FROM users u JOIN subscriptions s ON u.user_id = s.user_id
WHERE u.current_plan <> 'Free' AND s.status = 'canceled' GROUP BY u.current_plan`,
        explanation: '64 users still show a paid plan after canceling. In a real job you would flag this to the data owner and decide which source of truth to use for "paying users".',
      },
      {
        id: 'sql-21-q4', type: 'sql', concept: 'range-check',
        prompt: 'Range checks on `encounters`: return **one row, 5 columns**: the earliest and latest `encounter_date`, the smallest and largest `total_charge`, and the number of encounters where `paid_amount` is greater than `total_charge`.',
        solution: `SELECT MIN(encounter_date), MAX(encounter_date), MIN(total_charge), MAX(total_charge),
       SUM(CASE WHEN paid_amount > total_charge THEN 1 ELSE 0 END)
FROM encounters`,
        explanation: 'Dates cover 2024–2025, charges are positive, and no claim is overpaid. Running this before analysis takes seconds and catches load errors.',
      },
      {
        id: 'sql-21-q5', type: 'mcq', concept: 'row-number-vs-rank',
        prompt: 'You need exactly one row per patient (their latest encounter). Why use ROW_NUMBER rather than RANK?',
        choices: ['RANK is slower', 'RANK gives tied rows the same number, so two encounters on the same latest date would both be rank 1', 'ROW_NUMBER sorts ascending only', 'RANK cannot use PARTITION BY'],
        answer: 1,
        explanation: 'ROW_NUMBER always numbers 1, 2, 3… within a partition, so `rn = 1` is exactly one row. Add a tie-breaker to make it deterministic.',
      },
      {
        id: 'sql-21-q6', type: 'mcq', concept: 'grain',
        prompt: '86 `full_name` values appear more than once in `customers`. What should you conclude?',
        choices: ['86 duplicate customers must be deleted', 'Nothing yet: names are not a key. Check customer_id and other attributes (city, join date) before calling them duplicates', 'The customers table is corrupted', 'Use SELECT DISTINCT full_name for every analysis'],
        answer: 1,
        explanation: 'Many different people share a name. Duplicates are defined by the table\'s key and grain.',
      },
      {
        id: 'sql-21-q7', type: 'multi', concept: 'sanity-checks',
        prompt: 'Which are good sanity checks to run on a new table **before** analysis? (Select all that apply.)',
        choices: ['Compare COUNT(*) to COUNT(DISTINCT primary_key)', 'Count NULLs in the columns you will use', 'Check MIN/MAX of dates and amounts', 'Look for foreign keys with no matching parent row', 'Skip checks if the table comes from production'],
        answers: [0, 1, 2, 3],
        explanation: 'Production data is exactly where these issues live. Grain, nulls, ranges and orphans are the core checklist.',
      },
    ],
    takeaways: [
      'Know the grain; test the key with COUNT(*) vs COUNT(DISTINCT key).',
      'GROUP BY key HAVING COUNT(*) > 1 finds duplicates.',
      'ROW_NUMBER … ORDER BY time DESC, id DESC with rn = 1 keeps the latest row deterministically.',
      'Check nulls, ranges, orphans and cross-table consistency before analyzing.',
    ],
    tips: [
      'Keep a personal "sanity check" SQL snippet and run it on every new table. Mention it in interviews when asked how you ensure accuracy.',
      'When you find a data issue, write down the query and the count. "64 users show Pro after canceling" is a much better message than "the data looks off".',
    ],
    reflection: 'Describe your five-minute checklist for a new table, and explain how you would keep only the latest record per customer.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-22',
    title: 'Healthcare analytics: readmissions and utilization',
    minutes: 60,
    objectives: [
      'Compute 30-day readmission rates with the correct denominator',
      'Measure length of stay, ER utilization and monthly volumes',
      'Compute collection rates while handling pending claims',
      'Identify high utilizers with GROUP BY and HAVING',
    ],
    body: `
## The business questions

Healthcare analysts at hospital systems, insurers and health-tech companies (big employers in Chicago, Austin and LA) answer a recurring set of questions:

- Are we readmitting too many patients? (Hospitals are penalized for high readmissions.)
- How long do patients stay, and for which diagnoses?
- Who uses the ER most, and can care management help them?
- How much of what we bill do we actually collect?

## Metric glossary

| Metric | Definition | In our data |
|---|---|---|
| **30-day readmission rate** | readmitted inpatient stays ÷ inpatient stays | \`AVG(readmitted_30d)\` **where encounter_type = 'Inpatient'** |
| **ALOS** (average length of stay) | mean days per inpatient stay | \`AVG(length_of_stay)\` for Inpatient |
| **ER utilization** | ER visits (per patient, per 1,000 patients, or share of all visits) | \`encounter_type = 'Emergency'\` |
| **Collection rate** | paid ÷ charged, on **adjudicated** claims | exclude \`paid_amount IS NULL\` (pending) |
| **High utilizer** | patient above a visit threshold in a period | \`GROUP BY patient_id HAVING COUNT(*) >= n\` |

## Readmission rate: the denominator trap

\`readmitted_30d\` is only ever 1 on Inpatient rows. If you average it across **all** encounters, the 2,600+ non-inpatient visits drag the rate down to about 2%. The correct rate is about 17%:

\`\`\`sql
SELECT COALESCE(p.insurance_type, 'Unknown') AS insurance,
       COUNT(*)                     AS inpatient_stays,
       SUM(e.readmitted_30d)        AS readmissions,
       ROUND(100.0 * AVG(e.readmitted_30d), 2) AS readmit_pct
FROM encounters e
JOIN patients p ON e.patient_id = p.patient_id
WHERE e.encounter_type = 'Inpatient'
GROUP BY COALESCE(p.insurance_type, 'Unknown');
\`\`\`

Medicaid shows the highest rate, a pattern you also see in real data (social determinants of health).

## Collection rate and pending claims

A NULL \`paid_amount\` means "not paid **yet**". Including those charges in the denominator makes collections look worse than they are:

\`\`\`sql
SELECT ROUND(100.0 * SUM(paid_amount)
       / SUM(CASE WHEN paid_amount IS NOT NULL THEN total_charge END), 2) AS collection_pct
FROM encounters;
\`\`\`

(\`SUM\` ignores NULLs in the numerator automatically; the denominator needs the CASE.)

## Utilization and volumes

\`\`\`sql
-- monthly volume and ER share
SELECT strftime('%Y-%m', encounter_date) AS month,
       COUNT(*) AS encounters,
       SUM(CASE WHEN encounter_type = 'Emergency' THEN 1 ELSE 0 END) AS er_visits
FROM encounters
GROUP BY month
ORDER BY month;

-- high ER utilizers
SELECT patient_id, COUNT(*) AS er_visits
FROM encounters
WHERE encounter_type = 'Emergency'
GROUP BY patient_id
HAVING COUNT(*) >= 4;
\`\`\`

## Computing readmissions yourself

Many real datasets don't hand you a \`readmitted_30d\` flag. You derive it with \`LEAD\`: for each stay, find the patient's next encounter date and check whether it's within 30 days:

\`\`\`sql
LEAD(encounter_date) OVER (PARTITION BY patient_id ORDER BY encounter_date, encounter_id)
\`\`\`

Then \`julianday(next_date) - julianday(encounter_date) <= 30\`. Interviewers love this one.

## Pitfalls

- Wrong denominator for readmissions (all encounters instead of inpatient stays).
- Including pending claims in collection rates.
- Dropping patients with NULL insurance by grouping on a join that filters them; use \`COALESCE(…, 'Unknown')\`.
- Tiny groups: 8 inpatient stays with unknown insurance is not a trend.

> **Interview pattern:** say the metric definition first ("readmission rate = readmitted inpatient stays ÷ inpatient stays"), filter to the right population in WHERE, use \`AVG\` of a 0/1 flag for the rate, and \`COALESCE\` NULL categories so they stay visible.
`,
    resources: [
      yt('hospital readmission rate analysis SQL healthcare data analyst', 'Healthcare analytics with SQL'),
      yt('healthcare data analyst KPIs length of stay readmissions', 'Healthcare KPIs: readmissions, LOS'),
      datalemur,
    ],
    practice: [
      {
        id: 'sql-22-p1', type: 'sql', concept: 'readmission-rate',
        prompt: "Inpatient 30-day readmission rate by insurance type (show NULL as `'Unknown'`): return the insurance type, the number of inpatient stays, the number of readmissions, and the readmission percentage rounded to 2 decimals.",
        solution: `SELECT COALESCE(p.insurance_type, 'Unknown') AS ins, COUNT(*), SUM(e.readmitted_30d), ROUND(100.0 * AVG(e.readmitted_30d), 2)
FROM encounters e JOIN patients p ON e.patient_id = p.patient_id
WHERE e.encounter_type = 'Inpatient'
GROUP BY ins`,
        hint: "Filter to encounter_type = 'Inpatient' in WHERE; group by the COALESCE expression.",
        explanation: 'Medicaid has the highest rate (~21%). The Unknown group is tiny (8 stays), so its 25% is noise.',
      },
      {
        id: 'sql-22-p2', type: 'sql', concept: 'length-of-stay',
        prompt: 'Average length of stay (ALOS) for **Inpatient** encounters by `diagnosis`: return the diagnosis, the number of stays, and the ALOS rounded to 2 decimals.',
        solution: `SELECT diagnosis, COUNT(*), ROUND(AVG(length_of_stay), 2) FROM encounters WHERE encounter_type = 'Inpatient' GROUP BY diagnosis`,
        explanation: 'Non-inpatient rows have length_of_stay = 0, so filtering to Inpatient is essential, just like for readmissions.',
      },
      {
        id: 'sql-22-p3', type: 'sql', concept: 'collection-rate',
        prompt: "Collection rate by insurance type (NULL as `'Unknown'`), **excluding pending claims**: return the insurance type and `100 × SUM(paid_amount) ÷ SUM(total_charge)` over encounters whose `paid_amount` is not NULL, rounded to 2 decimals.",
        solution: `SELECT COALESCE(p.insurance_type, 'Unknown') AS ins, ROUND(100.0 * SUM(e.paid_amount) / SUM(e.total_charge), 2)
FROM encounters e JOIN patients p ON e.patient_id = p.patient_id
WHERE e.paid_amount IS NOT NULL
GROUP BY ins`,
        hint: 'Filter out pending claims with WHERE paid_amount IS NOT NULL so the denominator only includes adjudicated charges.',
        explanation: 'Commercial collects about 82% of charges, Self-pay about 35%. This is why payer mix matters so much to hospital finances.',
      },
    ],
    quiz: [
      {
        id: 'sql-22-q1', type: 'mcq', concept: 'readmission-denominator',
        prompt: '`SELECT AVG(readmitted_30d) FROM encounters` returns about 0.02. Why is that the wrong readmission rate?',
        choices: ['AVG ignores zeros', 'The denominator includes outpatient, telehealth and ER visits, which can never be readmissions; filter to Inpatient stays', 'readmitted_30d should be summed, not averaged', 'It needs ROUND'],
        answer: 1,
        explanation: 'Readmission rate is defined over index inpatient stays. Including other visit types dilutes it from ~17% to ~2%.',
      },
      {
        id: 'sql-22-q2', type: 'sql', concept: 'readmission-rate',
        prompt: 'Readmission rate by diagnosis, for diagnoses with **at least 35 inpatient stays**: return the diagnosis, the number of inpatient stays, and the readmission percentage (rounded to 2 decimals), **sorted by readmission percentage, highest first**.',
        solution: `SELECT diagnosis, COUNT(*), ROUND(100.0 * AVG(readmitted_30d), 2) AS pct
FROM encounters WHERE encounter_type = 'Inpatient'
GROUP BY diagnosis HAVING COUNT(*) >= 35 ORDER BY pct DESC`,
        orderMatters: true,
        explanation: 'WHERE picks the population, HAVING filters out small groups, ORDER BY ranks them. Heart failure leads, as it does in real hospital data.',
      },
      {
        id: 'sql-22-q3', type: 'sql', concept: 'high-utilizers',
        prompt: "High ER utilizers: return `patient_id`, insurance type (NULL as `'Unknown'`) and the number of Emergency encounters, for patients with **4 or more** Emergency encounters.",
        solution: `SELECT e.patient_id, COALESCE(p.insurance_type, 'Unknown'), COUNT(*)
FROM encounters e JOIN patients p ON e.patient_id = p.patient_id
WHERE e.encounter_type = 'Emergency'
GROUP BY e.patient_id, p.insurance_type
HAVING COUNT(*) >= 4`,
        explanation: 'Care-management teams use lists like this to reach out to frequent ER users. Group by the patient (and the attribute you display), filter groups with HAVING.',
      },
      {
        id: 'sql-22-q4', type: 'sql', concept: 'monthly-volume',
        prompt: 'Monthly volume for **2025**: return the month (`YYYY-MM`), the number of encounters, the number of Emergency encounters, and the ER share of encounters as a percentage rounded to 2 decimals. **Sort by month.**',
        solution: `SELECT strftime('%Y-%m', encounter_date) AS m, COUNT(*),
       SUM(CASE WHEN encounter_type = 'Emergency' THEN 1 ELSE 0 END),
       ROUND(100.0 * SUM(CASE WHEN encounter_type = 'Emergency' THEN 1 ELSE 0 END) / COUNT(*), 2)
FROM encounters
WHERE encounter_date >= '2025-01-01' AND encounter_date < '2026-01-01'
GROUP BY m ORDER BY m`,
        orderMatters: true,
        explanation: 'Date filter with >= / <, month bucket with strftime, conditional aggregation for the ER count. This is the query behind most operations dashboards.',
      },
      {
        id: 'sql-22-q5', type: 'sql', concept: 'percent-of-total',
        prompt: "Share of total billed charges by `encounter_type`: return the type, its total charges (rounded to 2 decimals), and its percentage of **all** charges (rounded to 2 decimals).",
        solution: `SELECT encounter_type, ROUND(SUM(total_charge), 2), ROUND(100.0 * SUM(total_charge) / SUM(SUM(total_charge)) OVER (), 2)
FROM encounters GROUP BY encounter_type`,
        hint: 'SUM(SUM(total_charge)) OVER () is the grand total across all groups. A scalar subquery works too.',
        explanation: 'Inpatient is only 12% of encounters but about 32% of charges: utilization and cost are different stories.',
      },
      {
        id: 'sql-22-q6', type: 'sql', concept: 'pending-claims',
        prompt: 'Pending-claim exposure: for each `encounter_type`, return the type, the number of pending claims (`paid_amount` IS NULL), and the total charges on those pending claims (rounded to 2 decimals).',
        solution: `SELECT encounter_type, COUNT(*), ROUND(SUM(total_charge), 2) FROM encounters WHERE paid_amount IS NULL GROUP BY encounter_type`,
        explanation: 'Revenue-cycle teams track this daily: charges billed but not yet paid.',
      },
      {
        id: 'sql-22-q7', type: 'sql', concept: 'derived-readmission',
        prompt: 'Derive revisits yourself. For each encounter, find the same patient\'s **next** encounter (order by `encounter_date`, then `encounter_id`). By `encounter_type`, return the type, the number of encounters, and the percentage followed by another encounter **within 30 days** (next date − this date ≤ 30; encounters with no next encounter count as not followed), rounded to 2 decimals.',
        solution: `WITH v AS (
  SELECT encounter_type, encounter_date,
         LEAD(encounter_date) OVER (PARTITION BY patient_id ORDER BY encounter_date, encounter_id) AS next_date
  FROM encounters
)
SELECT encounter_type, COUNT(*),
       ROUND(100.0 * SUM(CASE WHEN julianday(next_date) - julianday(encounter_date) <= 30 THEN 1 ELSE 0 END) / COUNT(*), 2)
FROM v GROUP BY encounter_type`,
        hint: 'LEAD(encounter_date) OVER (PARTITION BY patient_id ORDER BY encounter_date, encounter_id). A NULL next_date makes the comparison NULL, so the CASE falls to ELSE 0.',
        explanation: 'This "any revisit within 30 days" metric is broader than an inpatient readmission, which is why it is higher. Knowing how to derive the flag with LEAD is a common interview follow-up.',
      },
    ],
    takeaways: [
      'Readmission rate = readmitted inpatient stays ÷ inpatient stays; filter the population first.',
      'Exclude pending (NULL) claims from collection-rate denominators.',
      'COALESCE NULL categories to keep them visible; watch small groups.',
      'LEAD over patient history derives "next visit within N days" flags.',
    ],
    tips: ['Healthcare interviewers often ask what a metric means clinically or financially. Practice one sentence on why readmissions matter (quality of care and CMS penalties) and why collection rate varies by payer.'],
    reflection: 'Explain how you would compute a 30-day readmission rate by insurance type, including the denominator and how you treat unknown insurance.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-23',
    title: 'Finance analytics: fraud, spend and balances',
    minutes: 60,
    objectives: [
      'Compute fraud rates by count and by amount',
      'Measure spend per customer and segment with correct signs',
      'Build monthly inflow, outflow and net flow',
      'Flag outlier transactions against a category baseline with window functions',
    ],
    body: `
## The business questions

Banks, card issuers and fintechs (Chicago and Austin especially) hire analysts to answer:

- Where is fraud happening, and how much does it cost?
- How much do different customer segments spend, and on what?
- Is money flowing in or out each month?
- Which customers hold multiple products (cross-sell)?
- Which transactions look unusual?

## Know your sign convention

In \`transactions\`, **spending is negative** and **deposits are positive** (\`category = 'Deposit'\`). So:

- **Spend** = \`-SUM(amount)\` over \`amount < 0\` (a positive number for reports)
- **Inflows** = \`SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END)\`
- **Net flow** = \`SUM(amount)\`

Credit-card **balances** are negative (money owed). Summing all balances mixes assets and debt; split by \`account_type\` first.

## Fraud rate: by count or by amount?

\`\`\`sql
SELECT category,
       COUNT(*)                     AS txns,
       SUM(is_fraud)                AS fraud_txns,
       ROUND(100.0 * AVG(is_fraud), 2) AS fraud_rate_pct
FROM transactions
WHERE category <> 'Deposit'          -- deposits can't be card fraud here
GROUP BY category;
\`\`\`

A **count-based** rate says how often fraud happens; an **amount-based** rate (fraud $ ÷ total $) says how much it costs. Travel has few fraud cases but huge amounts. Say which you report.

## Spend per customer and segment

Three tables: transactions → accounts → customers.

\`\`\`sql
SELECT c.segment,
       COUNT(DISTINCT c.customer_id)          AS customers,
       ROUND(-SUM(t.amount), 2)               AS total_spend,
       ROUND(-SUM(t.amount) / COUNT(DISTINCT c.customer_id), 2) AS spend_per_customer
FROM transactions t
JOIN accounts  a ON t.account_id  = a.account_id
JOIN customers c ON a.customer_id = c.customer_id
WHERE t.amount < 0
GROUP BY c.segment;
\`\`\`

\`COUNT(DISTINCT customer_id)\` matters: after the join there is one row per *transaction*.

## Monthly net flow

\`\`\`sql
SELECT strftime('%Y-%m', txn_date) AS month,
       ROUND(SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END), 2)  AS inflow,
       ROUND(SUM(CASE WHEN amount < 0 THEN -amount ELSE 0 END), 2) AS outflow,
       ROUND(SUM(amount), 2)                                       AS net_flow
FROM transactions
GROUP BY month
ORDER BY month;
\`\`\`

## Products per customer

\`\`\`sql
SELECT products, COUNT(*) AS customers
FROM (SELECT customer_id, COUNT(*) AS products FROM accounts GROUP BY customer_id)
GROUP BY products;
\`\`\`

## Outliers: compare each row to its group

A $1,500 travel charge is normal; a $1,500 dining charge is not. Compare each transaction to its **category average** with a window function (no GROUP BY collapse):

\`\`\`sql
WITH spend AS (
  SELECT t.*, -amount AS spend,
         AVG(-amount) OVER (PARTITION BY category) AS category_avg
  FROM transactions t
  WHERE amount < 0
)
SELECT * FROM spend WHERE spend > 3 * category_avg;
\`\`\`

In our data, every transaction above 3× its category average is confirmed fraud. Real data is noisier, but this "row vs group baseline" pattern is the core of rule-based fraud detection.

## Pitfalls

- Sign errors: "top spenders" with \`ORDER BY SUM(amount) DESC\` returns the *smallest* spenders.
- Forgetting to exclude deposits from spend or fraud denominators.
- Fan-out when joining customers → accounts → transactions, then counting customers with \`COUNT(*)\`.
- Mixing credit-card (negative) balances with deposit balances.

> **Interview pattern:** state the sign convention and the population ("spend = negative amounts, excluding deposits"), join fact → dimension, aggregate with conditional sums, and use \`AVG(...) OVER (PARTITION BY group)\` to compare each row to its baseline.
`,
    resources: [
      yt('SQL fraud detection analysis banking data analyst', 'Fraud analytics with SQL'),
      yt('banking data analyst SQL interview questions transactions', 'Banking SQL interview questions'),
      datalemur,
    ],
    practice: [
      {
        id: 'sql-23-p1', type: 'sql', concept: 'fraud-rate',
        prompt: "Fraud rate by `category`, **excluding 'Deposit'**: return the category, the number of transactions, the number of fraud transactions, and the fraud rate as a percentage rounded to 2 decimals.",
        solution: `SELECT category, COUNT(*), SUM(is_fraud), ROUND(100.0 * AVG(is_fraud), 2) FROM transactions WHERE category <> 'Deposit' GROUP BY category`,
        explanation: 'AVG of a 0/1 flag is a rate. Entertainment has the highest count-based fraud rate (~2%).',
      },
      {
        id: 'sql-23-p2', type: 'sql', concept: 'net-flow',
        prompt: 'Monthly flows for **2025**: return the month (`YYYY-MM`), total inflows (positive amounts), total outflows (as a **positive** number), and net flow (sum of all amounts), each rounded to 2 decimals. **Sort by month.**',
        solution: `SELECT strftime('%Y-%m', txn_date) AS m,
       ROUND(SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END), 2),
       ROUND(SUM(CASE WHEN amount < 0 THEN -amount ELSE 0 END), 2),
       ROUND(SUM(amount), 2)
FROM transactions
WHERE txn_date >= '2025-01-01' AND txn_date < '2026-01-01'
GROUP BY m ORDER BY m`,
        orderMatters: true,
        hint: 'Two conditional sums plus a plain SUM. Flip the sign of outflows with -amount.',
        explanation: 'Inflow − outflow = net flow. Showing all three helps a stakeholder see *why* net flow moved.',
      },
      {
        id: 'sql-23-p3', type: 'sql', concept: 'products-per-customer',
        prompt: 'Return the number of accounts a customer holds and how many customers hold that many (2 columns).',
        solution: 'SELECT products, COUNT(*) FROM (SELECT customer_id, COUNT(*) AS products FROM accounts GROUP BY customer_id) GROUP BY products',
        hint: 'Aggregate twice: first per customer, then per product count.',
        explanation: 'A "histogram" query: group, then group the groups. About half of customers hold more than one product.',
      },
    ],
    quiz: [
      {
        id: 'sql-23-q1', type: 'sql', concept: 'spend-per-customer',
        prompt: 'Spend by customer `segment` (spend = negative amounts only, reported as a positive number): return the segment, the number of distinct customers with spend, total spend, and spend per customer (total ÷ those customers). Round money to 2 decimals.',
        solution: `SELECT c.segment, COUNT(DISTINCT c.customer_id), ROUND(-SUM(t.amount), 2), ROUND(-SUM(t.amount) / COUNT(DISTINCT c.customer_id), 2)
FROM transactions t
JOIN accounts a ON t.account_id = a.account_id
JOIN customers c ON a.customer_id = c.customer_id
WHERE t.amount < 0
GROUP BY c.segment`,
        explanation: 'COUNT(DISTINCT) avoids counting one customer once per transaction. Interesting finding: Private customers hold far larger balances but don\'t spend more per person here.',
      },
      {
        id: 'sql-23-q2', type: 'sql', concept: 'fraud-by-merchant',
        prompt: 'Merchants with **4 or more** fraud transactions: return the merchant, the number of fraud transactions, and the fraud amount as a positive number (rounded to 2 decimals). **Sort by fraud transactions descending, then merchant A→Z.**',
        solution: `SELECT merchant, COUNT(*) AS n, ROUND(-SUM(amount), 2) FROM transactions WHERE is_fraud = 1 GROUP BY merchant HAVING COUNT(*) >= 4 ORDER BY n DESC, merchant`,
        orderMatters: true,
        explanation: 'Note how SkyWays Air has 5 fraud cases but by far the largest fraud amount: count vs amount tell different stories.',
      },
      {
        id: 'sql-23-q3', type: 'sql', concept: 'outlier-detection',
        prompt: 'Outliers: among spend transactions (`amount < 0`), flag those whose spend (`-amount`) is **more than 3 times the average spend of their category**. By category, return the category, the number of flagged transactions, and how many of the flagged ones are fraud (`is_fraud = 1`).',
        solution: `WITH s AS (
  SELECT category, is_fraud, -amount AS spend, AVG(-amount) OVER (PARTITION BY category) AS cat_avg
  FROM transactions WHERE amount < 0
)
SELECT category, COUNT(*), SUM(is_fraud) FROM s WHERE spend > 3 * cat_avg GROUP BY category`,
        hint: 'Compute AVG(-amount) OVER (PARTITION BY category) in a CTE, then filter outside it. You can\'t use a window function in WHERE.',
        explanation: 'Every flagged transaction is fraud in this data: a simple rule with perfect precision (it misses some fraud, though: recall matters too).',
      },
      {
        id: 'sql-23-q4', type: 'sql', concept: 'cross-sell',
        prompt: 'Cross-sell by `segment`: return the segment, the number of customers, and the percentage of customers who hold **2 or more** accounts (rounded to 2 decimals).',
        solution: `WITH per AS (SELECT customer_id, COUNT(*) AS n FROM accounts GROUP BY customer_id)
SELECT c.segment, COUNT(*), ROUND(100.0 * SUM(CASE WHEN per.n >= 2 THEN 1 ELSE 0 END) / COUNT(*), 2)
FROM customers c JOIN per ON c.customer_id = per.customer_id
GROUP BY c.segment`,
        explanation: 'Aggregate accounts to the customer grain first, then join to customers. Joining first would count accounts, not customers.',
      },
      {
        id: 'sql-23-q5', type: 'sql', concept: 'top-n',
        prompt: 'Top 5 customers by **total balance across all their accounts** (credit-card balances are negative and reduce the total): return `customer_id`, `full_name` and total balance rounded to 2 decimals, **highest first**.',
        solution: `SELECT c.customer_id, c.full_name, ROUND(SUM(a.balance), 2) AS total
FROM accounts a JOIN customers c ON a.customer_id = c.customer_id
GROUP BY c.customer_id, c.full_name ORDER BY total DESC LIMIT 5`,
        orderMatters: true,
        explanation: 'Group by the key (customer_id), not the name: names aren\'t unique.',
      },
      {
        id: 'sql-23-q6', type: 'mcq', concept: 'fraud-metric',
        prompt: 'Travel has a lower fraud rate by **count** than Entertainment, but leadership asks which category costs the most in fraud. What do you report?',
        choices: ['Count-based fraud rate', 'Fraud dollars (and fraud $ ÷ total $), where Travel likely dominates because its transactions are large', 'Average credit score', 'Number of merchants'],
        answer: 1,
        explanation: '"Costs the most" is an amount question. Choose the metric that matches the business question.',
      },
      {
        id: 'sql-23-q7', type: 'mcq', concept: 'sign-convention',
        prompt: 'You want the top 10 spenders. Spending is stored as negative amounts. Which ORDER BY is correct after `SUM(amount) AS total` over spend rows?',
        choices: ['ORDER BY total DESC', 'ORDER BY total ASC (most negative first), or ORDER BY -total DESC', 'ORDER BY ABS(customer_id)', 'No ORDER BY needed with LIMIT'],
        answer: 1,
        explanation: 'The biggest spenders have the most negative totals. Flipping the sign (`-SUM(amount)`) and sorting DESC is the clearest option.',
      },
    ],
    takeaways: [
      'State the sign convention: spend is negative, deposits positive; flip signs for reporting.',
      'Fraud rate by count ≠ fraud rate by amount; match the metric to the question.',
      'Aggregate to the customer grain before joining, or use COUNT(DISTINCT).',
      'AVG(...) OVER (PARTITION BY group) compares each row to its group baseline (outliers).',
    ],
    tips: ['Finance interviewers care about precision. Round only at the end, and say out loud how you treat signs, deposits and credit-card balances.'],
    reflection: 'Explain how you would find unusual transactions using a category baseline, and why you would report both fraud counts and fraud dollars.',
  },
  // ------------------------------------------------------------------
  {
    id: 'sql-24',
    title: 'Timed mock SQL screen',
    minutes: 50,
    timedMinutes: 35,
    objectives: [
      'Use a repeatable framework for live SQL interviews',
      'Clarify requirements and state assumptions before coding',
      'Build queries incrementally with CTEs and check results',
      'Handle edge cases: NULLs, duplicates and ties',
    ],
    body: `
## What a live SQL screen looks like

Usually 30–45 minutes on a shared editor (CoderPad, HackerRank, or a Google Doc), 2–4 questions of increasing difficulty, with an interviewer watching. They grade:

1. **Correctness:** does the query answer the question?
2. **Communication:** can they follow your thinking?
3. **Judgment:** did you notice NULLs, duplicates, ties and ambiguous definitions?

Speed matters less than you think. A clear, correct answer at minute 12 beats a silent, buggy one at minute 6.

## The framework: C-A-B-C-E

**1. Clarify** (1–2 min). Restate the question. Ask about grain and definitions:
- "Is one row per user or per event?"
- "Does 'active' mean any event or a session?"
- "Should users with zero orders appear with 0?"
- "How should I break ties?"

**2. Assume out loud.** If there's no answer, choose and say it: "I'll treat NULL insurance as 'Unknown' and keep it visible."

**3. Build incrementally with CTEs.** One CTE per logical step, each one runnable:

\`\`\`sql
WITH user_spend AS (       -- step 1: one row per customer
  ...
),
ranked AS (                -- step 2: rank within state
  ...
)
SELECT ... FROM ranked WHERE rn = 1;   -- step 3: answer
\`\`\`

Run each CTE on its own (\`SELECT * FROM user_spend LIMIT 5\`) before stacking the next one. Narrate: "Now I have one row per customer with their 2025 spend."

**4. Check the result.** Does the row count make sense? Do rates fall between 0 and 100? Do totals match a quick independent query?

**5. Edge cases.** Mention them even if you don't have time to handle all:
- **NULLs:** in join keys, in \`WHERE col <> 'x'\`, in averages
- **Duplicates / fan-out:** after joins, count with \`COUNT(DISTINCT)\`
- **Ties:** \`ROW_NUMBER\` vs \`RANK\` vs \`DENSE_RANK\`, and a deterministic tie-breaker
- **Integer division:** \`100.0 *\`
- **Dates:** inclusive/exclusive ranges, time parts

## Pacing for this mock

The quiz below is **timed (35 minutes)** and has 7 questions that get harder. Rough budget: 3 minutes each for the first three, 5–6 minutes each for the last four. If you get stuck, write the CTE you *can* write, then move on and come back.

## After the mock

Review every miss in your **Mistakes** list. For each one, write down which part of the framework would have caught it: a clarifying question, an assumption, a check, or an edge case.

> **Interview pattern:** Clarify → Assume → Build with CTEs → Check → Edge cases. Say each step out loud. Interviewers hire people they can follow.
`,
    resources: [
      yt('mock SQL interview data analyst live coding', 'Mock SQL interviews (watch a few)'),
      datalemur,
      leetcode,
    ],
    practice: [
      {
        id: 'sql-24-p1', type: 'sql', concept: 'warmup-groupby',
        prompt: 'Warm-up: return each `device` and its number of users, **sorted by number of users, highest first**.',
        solution: 'SELECT device, COUNT(*) AS n FROM users GROUP BY device ORDER BY n DESC',
        orderMatters: true,
        explanation: 'Start every screen by getting a quick, easy win on the board.',
      },
      {
        id: 'sql-24-p2', type: 'sql', concept: 'warmup-join',
        prompt: 'Warm-up: for **Medicare** patients only, return each `encounter_type` and the average `total_charge` rounded to 2 decimals.',
        solution: `SELECT e.encounter_type, ROUND(AVG(e.total_charge), 2) FROM encounters e JOIN patients p ON e.patient_id = p.patient_id WHERE p.insurance_type = 'Medicare' GROUP BY e.encounter_type`,
        explanation: 'Join, filter, group, aggregate.',
      },
      {
        id: 'sql-24-p3', type: 'sql', concept: 'warmup-topn',
        prompt: 'Warm-up: for each spend `category` (exclude \'Deposit\'), return the category, the merchant with the **highest total spend** in that category, and that spend as a positive number rounded to 2 decimals. Break ties by merchant name A→Z.',
        solution: `WITH m AS (
  SELECT category, merchant, -SUM(amount) AS spend FROM transactions WHERE category <> 'Deposit' GROUP BY category, merchant
),
r AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY category ORDER BY spend DESC, merchant) AS rn FROM m)
SELECT category, merchant, ROUND(spend, 2) FROM r WHERE rn = 1`,
        hint: 'Aggregate per category + merchant in a CTE, then ROW_NUMBER partitioned by category.',
        explanation: 'Top-N per group: aggregate, rank, filter. This exact shape shows up in most screens.',
      },
    ],
    quiz: [
      {
        id: 'sql-24-q1', type: 'sql', concept: 'filter-group',
        prompt: '**Product (easy).** Return each `acquisition_channel` and the number of users who signed up in **Q4 2025** (October 1 – December 31), **sorted by number of users, highest first**.',
        solution: `SELECT acquisition_channel, COUNT(*) AS n FROM users WHERE signup_date >= '2025-10-01' AND signup_date < '2026-01-01' GROUP BY acquisition_channel ORDER BY n DESC`,
        orderMatters: true,
        explanation: 'Use >= start and < next-period-start for date ranges.',
      },
      {
        id: 'sql-24-q2', type: 'sql', concept: 'join-null',
        prompt: "**Healthcare (easy).** Return the insurance type (NULL as `'Unknown'`) and the number of **distinct patients** who had at least one Emergency encounter.",
        solution: `SELECT COALESCE(p.insurance_type, 'Unknown') AS ins, COUNT(DISTINCT e.patient_id)
FROM encounters e JOIN patients p ON e.patient_id = p.patient_id
WHERE e.encounter_type = 'Emergency' GROUP BY ins`,
        explanation: 'COUNT(DISTINCT patient_id), not COUNT(*): the question asks about patients, not visits. COALESCE keeps unknown insurance visible.',
      },
      {
        id: 'sql-24-q3', type: 'sql', concept: 'cte-having',
        prompt: '**Finance (medium).** Spend in 2025 = the positive total of negative amounts with `txn_date` in 2025, per customer (across all their accounts). By `segment`, return the segment and the number of customers whose 2025 spend is **greater than 3,000**.',
        solution: `WITH s AS (
  SELECT a.customer_id, -SUM(t.amount) AS spend
  FROM transactions t JOIN accounts a ON t.account_id = a.account_id
  WHERE t.amount < 0 AND t.txn_date >= '2025-01-01' AND t.txn_date < '2026-01-01'
  GROUP BY a.customer_id
)
SELECT c.segment, COUNT(*) FROM s JOIN customers c ON s.customer_id = c.customer_id WHERE s.spend > 3000 GROUP BY c.segment`,
        hint: 'CTE: one row per customer with 2025 spend. Then join to customers, filter, group.',
        explanation: 'Aggregate to the customer grain first, then filter and summarize. HAVING inside the CTE works as well.',
      },
      {
        id: 'sql-24-q4', type: 'sql', concept: 'conditional-agg',
        prompt: '**Product (medium).** By `device`, return the device, the number of users, the percentage of users who completed onboarding, and the percentage who upgraded (both as percentages of all users on that device, rounded to 2 decimals).',
        solution: `WITH f AS (
  SELECT u.user_id, u.device,
         MAX(CASE WHEN e.event_name = 'onboarding_complete' THEN 1 ELSE 0 END) AS onboarded,
         MAX(CASE WHEN e.event_name = 'upgrade' THEN 1 ELSE 0 END) AS upgraded
  FROM users u LEFT JOIN events e ON u.user_id = e.user_id
  GROUP BY u.user_id, u.device
)
SELECT device, COUNT(*), ROUND(100.0 * SUM(onboarded) / COUNT(*), 2), ROUND(100.0 * SUM(upgraded) / COUNT(*), 2) FROM f GROUP BY device`,
        explanation: 'Funnel flags at the user grain, then rates per device. Web users onboard and upgrade at the highest rates.',
      },
      {
        id: 'sql-24-q5', type: 'sql', concept: 'lag-dates',
        prompt: "**Healthcare (harder).** For every encounter, compute the days since the **same patient's previous encounter** (order by `encounter_date`, then `encounter_id`; first encounters have no gap and are excluded from the average). By insurance type (NULL as `'Unknown'`), return the insurance type and the average gap in days, rounded to 2 decimals.",
        solution: `WITH g AS (
  SELECT patient_id,
         julianday(encounter_date) - julianday(LAG(encounter_date) OVER (PARTITION BY patient_id ORDER BY encounter_date, encounter_id)) AS gap
  FROM encounters
)
SELECT COALESCE(p.insurance_type, 'Unknown') AS ins, ROUND(AVG(g.gap), 2)
FROM g JOIN patients p ON g.patient_id = p.patient_id
GROUP BY ins`,
        hint: 'LAG(encounter_date) OVER (PARTITION BY patient_id ORDER BY encounter_date, encounter_id). AVG ignores the NULL gaps automatically.',
        explanation: 'LAG + julianday gives the gap; AVG skips NULLs, so first encounters drop out on their own. Mention that behavior out loud: it is an edge case interviewers like to hear you notice.',
      },
      {
        id: 'sql-24-q6', type: 'sql', concept: 'top-n-per-group',
        prompt: "**Finance (harder).** For each customer `state`, return the **top 2 customers by 2025 spend** (spend = positive total of negative amounts in 2025, across all the customer's accounts). Return `state`, `customer_id` and spend rounded to 2 decimals. Break ties by the lower `customer_id`.",
        solution: `WITH s AS (
  SELECT c.state, c.customer_id, -SUM(t.amount) AS spend
  FROM transactions t
  JOIN accounts a ON t.account_id = a.account_id
  JOIN customers c ON a.customer_id = c.customer_id
  WHERE t.amount < 0 AND t.txn_date >= '2025-01-01' AND t.txn_date < '2026-01-01'
  GROUP BY c.state, c.customer_id
),
r AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY state ORDER BY spend DESC, customer_id) AS rn FROM s)
SELECT state, customer_id, ROUND(spend, 2) FROM r WHERE rn <= 2`,
        explanation: 'Aggregate → rank within partition → filter. The stated tie-breaker makes ROW_NUMBER deterministic.',
      },
      {
        id: 'sql-24-q7', type: 'sql', concept: 'mom-growth',
        prompt: '**Product (hardest).** New paid subscriptions per month in **2025** (by `start_date`): return the month (`YYYY-MM`), new subscriptions, the previous month\'s new subscriptions, and month-over-month growth as a percentage rounded to 2 decimals ((this − previous) ÷ previous × 100). The first month has NULL for the last two columns. **Sort by month.**',
        solution: `WITH m AS (
  SELECT strftime('%Y-%m', start_date) AS mon, COUNT(*) AS n
  FROM subscriptions WHERE start_date >= '2025-01-01' AND start_date < '2026-01-01'
  GROUP BY mon
)
SELECT mon, n, LAG(n) OVER (ORDER BY mon), ROUND(100.0 * (n - LAG(n) OVER (ORDER BY mon)) / LAG(n) OVER (ORDER BY mon), 2)
FROM m ORDER BY mon`,
        orderMatters: true,
        hint: 'Aggregate by month in a CTE, then LAG(n) OVER (ORDER BY mon). Multiply by 100.0 before dividing.',
        explanation: 'Aggregate first, then apply LAG to the monthly series. Growth swings wildly because monthly counts are small: worth saying when you present it. Also note: a month with zero subscriptions would be missing entirely, so LAG would compare to the wrong month (a gap edge case).',
      },
    ],
    takeaways: [
      'Clarify → Assume → Build with CTEs → Check → Edge cases, out loud.',
      'Collapse to the right grain before joining or ranking.',
      'Always state tie-breakers, NULL handling and date boundaries.',
      'A correct, explained answer beats a fast, silent one.',
    ],
    tips: [
      'Retake this mock after a week. Aim to finish in under 30 minutes while narrating each step out loud, as you would on a real call.',
      'For more timed practice, do 2–3 DataLemur or LeetCode SQL questions a week with a timer running.',
    ],
    reflection: 'Which question took you longest, and which step of the framework (clarify, assume, build, check, edge cases) would have saved you the most time?',
  },
];
