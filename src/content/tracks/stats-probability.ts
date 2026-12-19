import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const khan = (q: string, title: string) => ({ title: `Khan Academy: ${title}`, url: `https://www.khanacademy.org/search?page_search_query=${encodeURIComponent(q)}`, kind: 'practice' as const, note: 'Search results: pick the lesson or exercise set' });
const openIntro = (chapter: string) => ({ title: `OpenIntro Statistics (free textbook): ${chapter}`, url: 'https://www.openintro.org/book/os/', kind: 'reading' as const });
const seeingTheory = (chapter: string) => ({ title: `Seeing Theory (interactive): ${chapter}`, url: 'https://seeing-theory.brown.edu/', kind: 'practice' as const });

export const statsProbabilityLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'stats-6',
    title: 'Sample spaces, events and probability rules',
    minutes: 55,
    downloads: ['encounters'],
    objectives: [
      'Define an experiment, its sample space and events, and state the three rules every probability must follow',
      'Use the complement rule and the general addition rule (and know when the overlap term is zero)',
      'Tell mutually exclusive events apart from independent events',
      'Estimate probabilities from data as relative frequencies in SQL and Excel, choosing the right unit of analysis',
    ],
    body: `
## Why probability, and why now

Everything later in this track (p-values, confidence intervals, A/B tests, regression, every ML classifier) is built on probability. Interviewers know this: "probability brain teasers" are a standard part of data science screens, and analyst screens love "what's the chance that…" questions about real metrics. This module gives you the language. The intuition comes first, then the formula, then the same idea computed on the practice data.

## The vocabulary

| Term | Meaning | Example (pick one encounter at random) |
|---|---|---|
| **Experiment** | a process with an uncertain outcome | draw one row from \`encounters\` |
| **Outcome** | one possible result | encounter #1234 |
| **Sample space (S)** | the set of *all* possible outcomes | all 3,000 encounters |
| **Event** | a subset of outcomes you care about | "the encounter is an Emergency visit" |
| **P(A)** | a number from 0 to 1 measuring how likely event A is | P(Emergency) |

When we only care about one attribute, we can describe the sample space by its categories: for encounter type, S = {Outpatient, Telehealth, Emergency, Inpatient}. The categories are **exhaustive** (every encounter has one) and **mutually exclusive** (no encounter has two).

## The three rules (axioms)

Every valid probability assignment satisfies:

\`\`\`text
1. 0 ≤ P(A) ≤ 1                      for every event A
2. P(S) = 1                          something in the sample space happens
3. P(A or B) = P(A) + P(B)           if A and B cannot happen together
\`\`\`

Everything else in this lesson follows from these three.

## Where do probabilities come from?

| Approach | Idea | Example |
|---|---|---|
| **Classical** (equally likely) | favorable outcomes ÷ total outcomes | P(die shows 6) = 1/6 |
| **Relative frequency** (empirical) | share of times it happened in data | P(Emergency) = 544 / 3,000 |
| **Subjective** | a calibrated belief | "70% chance the vendor ships on time" |

As an analyst you will mostly use **relative frequency**: the probability of an event is estimated by the share of rows where it happens. The **law of large numbers** says this share settles toward the true probability as the number of rows grows. With 30 rows your estimate wobbles a lot; with 30,000 it barely moves.

> **Key idea:** the average of a 0/1 flag *is* a probability estimate. \`AVG(is_fraud)\` = P(fraud). \`AVG(readmitted_30d)\` among inpatient stays = P(readmitted). You already did this in SQL. Now it has a name.

## Worked example: probabilities from the encounters table

\`\`\`sql
SELECT encounter_type,
       COUNT(*) AS n,
       ROUND(1.0 * COUNT(*) / (SELECT COUNT(*) FROM encounters), 4) AS p
FROM encounters
GROUP BY encounter_type;
\`\`\`

In our data:

| encounter_type | n | P(type) |
|---|---|---|
| Outpatient | 1,656 | 0.5520 |
| Emergency | 544 | 0.1813 |
| Telehealth | 436 | 0.1453 |
| Inpatient | 364 | 0.1213 |
| **Total** | **3,000** | **1.0000** |

The probabilities sum to 1 because the categories are exhaustive and mutually exclusive. That is a great sanity check for any distribution you compute: **if your shares don't add to 100%, you have NULLs, duplicates or overlapping categories.**

Use \`1.0 *\` or \`100.0 *\` before dividing: in SQLite (and SQL Server, PostgreSQL) integer ÷ integer is integer division, so \`544 / 3000\` returns 0.

## Rule 1: the complement

The **complement** of A ("not A", written Aᶜ) is everything in S that is not in A.

\`\`\`text
P(not A) = 1 − P(A)
\`\`\`

P(not Outpatient) = 1 − 0.552 = 0.448. The complement is the single most useful trick in probability: whenever "the event" is messy (at least one, any of, not all), the complement is usually simple. You will use it constantly in the counting lesson.

## Rule 2: the addition rule (OR)

For "A or B" (A, B or both), add the two probabilities and **subtract the overlap**, because rows in both events were counted twice:

\`\`\`text
P(A or B) = P(A) + P(B) − P(A and B)
\`\`\`

**Worked example (encounter level).** Let A = "patient is on Medicaid" and B = "the visit is an Emergency visit". In our data, 591 encounters are Medicaid, 544 are Emergency, and 110 are both.

\`\`\`text
P(Medicaid or Emergency) = 591/3000 + 544/3000 − 110/3000
                         = 1025 / 3000 ≈ 0.3417
\`\`\`

If you forget to subtract the 110, you get 0.3783 and overstate the event. This is the probability version of the "double counting after a join" bug from the SQL track.

### Mutually exclusive: the overlap is zero

Two events are **mutually exclusive** (disjoint) if they can't both happen: P(A and B) = 0. Then the addition rule simplifies to P(A) + P(B).

\`\`\`text
P(Emergency or Inpatient) for ONE encounter = 0.1813 + 0.1213 = 0.3027
\`\`\`

An encounter has one type, so no overlap.

## Unit of analysis changes everything

Now ask a different question: what is the chance that a **patient** had an ER visit or an inpatient stay during 2024–2025? A patient can have both, so these events are **not** mutually exclusive at the patient level.

| Patient-level event | Patients (of 500) | P |
|---|---|---|
| had an ER visit | 345 | 0.690 |
| had an inpatient stay | 255 | 0.510 |
| had both | 168 | 0.336 |
| had either | 345 + 255 − 168 = 432 | 0.864 |

Same table, different "experiment" (pick a random encounter vs pick a random patient), different answers: 18% of encounters are ER visits, but 69% of patients had at least one. **Always say what one "trial" is** before computing a probability. Stakeholders mix these up all the time ("69% of our volume is ER!" is wrong).

## Mutually exclusive vs independent (the classic confusion)

| | Mutually exclusive | Independent |
|---|---|---|
| Meaning | can't happen together | knowing one tells you nothing about the other |
| Test | P(A and B) = 0 | P(A and B) = P(A) · P(B) |
| Example | one encounter being both ER and Inpatient | two separate coin flips |

They are almost opposites. If A and B are mutually exclusive and both have positive probability, they are **dependent**: learning that A happened tells you B definitely did *not*.

Patient level check: P(ER) · P(Inpatient) = 0.69 × 0.51 = 0.352, and the observed P(both) = 0.336. Close, so in our data these two look roughly independent at the patient level. (Whether "close" is close enough is a question for the inference module: the chi-square test.)

For independent events the **multiplication rule** is:

\`\`\`text
P(A and B) = P(A) · P(B)       only if A and B are independent
\`\`\`

The general version, which always works, needs conditional probability (stats-8).

## Probabilities in Excel

In **encounters.csv** (E = encounter_type, K = readmitted_30d):

\`\`\`text
=COUNTIF(E2:E3001,"Emergency")/COUNTA(E2:E3001)                 P(Emergency)
=1-COUNTIF(E2:E3001,"Outpatient")/COUNTA(E2:E3001)              P(not Outpatient)
=COUNTIFS(E2:E3001,"Inpatient",K2:K3001,1)/COUNTA(E2:E3001)     P(Inpatient and readmitted)
\`\`\`

COUNTIFS gives you "AND" directly. For "OR" use the addition rule, or a helper column with \`=OR(...)\` returning 1/0 and AVERAGE it.

> **On the job:** *Healthcare:* "What share of members had an ER visit this year?" is a patient-level question; "what share of visits were ER?" is encounter-level. *Finance:* the fraud rate per transaction (1.03% in our data) is very different from the share of customers who experienced fraud. *Product:* "conversion rate" can mean per session, per user or per signup: write down the denominator.

> **Interview tip:** When you get a probability question, say the sample space out loud ("each trial is one transaction…"), then decide whether events overlap. Interviewers reward the structure as much as the number.

### AI in practice
An AI assistant will happily write \`COUNT(*) / COUNT(*)\` style ratios for you. Check two things it often gets wrong: integer division (missing \`1.0 *\`), and the denominator (all rows vs a filtered subset vs distinct patients). Ask it "what is one trial in this calculation?" and verify that the shares of an exhaustive breakdown add to 100%.
`,
    resources: [
      yt('probability basics addition rule complement mutually exclusive', 'Probability rules: complement and addition'),
      khan('addition rule for probability', 'Addition rule and Venn diagrams'),
      seeingTheory('Basic Probability chapter (chance events, expectation)'),
    ],
    practice: [
      {
        id: 'stats-6-p1', type: 'sql', concept: 'relative-frequency',
        prompt: 'Estimate **P(Emergency)**: the probability that a randomly chosen encounter is an Emergency visit. Return one column `pct_emergency`: the percentage of all encounters with `encounter_type = \'Emergency\'`, rounded to 2 decimals.',
        starter: 'SELECT\nFROM encounters\n',
        solution: "SELECT ROUND(100.0 * SUM(encounter_type = 'Emergency') / COUNT(*), 2) AS pct_emergency FROM encounters",
        hint: 'In SQLite a comparison returns 1 or 0, so SUM(encounter_type = \'Emergency\') counts matches. Multiply by 100.0 to avoid integer division.',
        explanation: '`ROUND(100.0 * SUM(encounter_type = \'Emergency\') / COUNT(*), 2)` gives 18.13 (544 of 3,000). Equivalent: `AVG(CASE WHEN encounter_type = \'Emergency\' THEN 1.0 ELSE 0 END) * 100`. The mean of a 0/1 flag is a probability estimate.',
      },
      {
        id: 'stats-6-p2', type: 'sql', concept: 'joint-probability',
        prompt: 'Estimate **P(Inpatient AND Medicare)**: the probability that a random encounter is an Inpatient stay for a patient whose `insurance_type` is Medicare. Join `encounters` to `patients`. Use **all encounters** as the denominator. Return one column `pct_inpatient_medicare`, as a percentage rounded to 2 decimals.',
        solution: "SELECT ROUND(100.0 * SUM(e.encounter_type = 'Inpatient' AND p.insurance_type = 'Medicare') / COUNT(*), 2) AS pct_inpatient_medicare FROM encounters e JOIN patients p ON p.patient_id = e.patient_id",
        hint: 'JOIN patients p ON p.patient_id = e.patient_id, then count rows where both conditions are true and divide by COUNT(*).',
        explanation: '87 of 3,000 encounters → **2.90%**. "AND" means both conditions on the same row. The insurance type lives in another table, so the join brings it onto each encounter. Every encounter has a matching patient, so the join keeps all 3,000 rows (check that: a join that drops rows silently changes your denominator).',
      },
      {
        id: 'stats-6-p3', type: 'numeric', concept: 'addition-rule',
        prompt: 'At the **patient** level: 345 of 500 patients had at least one Emergency visit, 255 had at least one Inpatient stay, and 168 had both. What is P(a random patient had an ER visit **or** an inpatient stay)? Give a decimal to 3 places.',
        answer: 0.864, tolerance: 0.001,
        hint: 'P(A or B) = P(A) + P(B) − P(A and B).',
        explanation: '(345 + 255 − 168) / 500 = 432 / 500 = **0.864**. Adding 0.69 + 0.51 = 1.20 is impossible (greater than 1): a sure sign you double counted the overlap.',
      },
      {
        id: 'stats-6-p4', type: 'sql', concept: 'unit-of-analysis',
        prompt: 'Verify the numbers in the previous problem. Build one row per patient with two flags (had any Emergency encounter, had any Inpatient encounter), then return four columns, each a **percentage of patients rounded to 2 decimals**: `pct_er`, `pct_inpatient`, `pct_both`, `pct_either`.',
        starter: "WITH pt AS (\n  SELECT patient_id,\n         MAX(encounter_type = 'Emergency') AS er,\n         MAX(encounter_type = 'Inpatient') AS ip\n  FROM encounters\n  GROUP BY patient_id\n)\nSELECT ...\nFROM pt\n",
        solution: "WITH pt AS (SELECT patient_id, MAX(encounter_type = 'Emergency') AS er, MAX(encounter_type = 'Inpatient') AS ip FROM encounters GROUP BY patient_id) SELECT ROUND(100.0 * AVG(er), 2) AS pct_er, ROUND(100.0 * AVG(ip), 2) AS pct_inpatient, ROUND(100.0 * AVG(er * ip), 2) AS pct_both, ROUND(100.0 * AVG(MAX(er, ip)), 2) AS pct_either FROM pt",
        hint: 'MAX(condition) per patient is 1 if any of their encounters match. "Both" is er * ip; "either" is the larger of the two flags (SQLite\'s two-argument MAX(er, ip)), or er + ip − er * ip.',
        explanation: 'Results: 69.00, 51.00, 33.60, 86.40, and 69 + 51 − 33.6 = 86.4, so the addition rule checks out. Compare with the encounter level, where only 18.13% of rows are ER: the unit of analysis (patient vs encounter) changes the answer completely. Every patient has at least one encounter, so the CTE contains all 500 patients.',
      },
      {
        id: 'stats-6-p5', type: 'mcq', concept: 'exclusive-vs-independent',
        prompt: 'For a single randomly chosen encounter, let A = "it is an Emergency visit" and B = "it is an Inpatient stay". P(A) = 0.18 and P(B) = 0.12. Which statement is correct?',
        choices: [
          'A and B are independent, because one does not cause the other',
          'A and B are mutually exclusive and therefore dependent: P(A and B) = 0, not 0.18 × 0.12',
          'A and B are both mutually exclusive and independent',
          'P(A or B) = 0.18 + 0.12 − 0.18 × 0.12',
        ],
        answer: 1,
        explanation: 'An encounter has exactly one type, so P(A and B) = 0 (mutually exclusive). Independence would require P(A and B) = 0.18 × 0.12 = 0.0216 ≠ 0, so they are dependent: knowing it is an ER visit tells you for sure it is not inpatient. "No causal link" is not the definition of independence, and subtracting P(A)·P(B) would only be right for independent events; here the overlap is 0, so P(A or B) = 0.30.',
      },
    ],
    quiz: [
      {
        id: 'stats-6-q1', type: 'mcq', concept: 'sample-space',
        prompt: 'You pick one transaction at random from `transactions` and record its `category`. Which is the best description of the sample space?',
        choices: [
          'The 62 fraudulent transactions',
          'The set of all categories a transaction can have: Deposit, Dining, Entertainment, Groceries, Healthcare, Shopping, Travel, Utilities',
          'The single category you observed',
          'All numbers between 0 and 1',
        ],
        answer: 1,
        explanation: 'The sample space is the set of all possible outcomes of the experiment. Recording the category gives 8 possible outcomes. The fraudulent transactions form an *event* (a subset); the observed category is one *outcome*; numbers between 0 and 1 are probabilities, not outcomes.',
      },
      {
        id: 'stats-6-q2', type: 'numeric', concept: 'addition-rule',
        prompt: 'Of 6,000 transactions, 733 are Travel, 62 are fraud, and 8 are Travel **and** fraud. What is P(Travel or fraud) for a random transaction? Give a decimal to 4 places.',
        answer: 0.1312, tolerance: 0.0005,
        explanation: '(733 + 62 − 8) / 6000 = 787 / 6000 = **0.1312**. The 8 Travel-fraud transactions are in both counts, so subtract them once.',
      },
      {
        id: 'stats-6-q3', type: 'sql', concept: 'addition-rule',
        prompt: 'Estimate **P(Medicaid OR Emergency)** across all encounters: the share of encounters where the patient\'s `insurance_type` is Medicaid **or** the `encounter_type` is Emergency (or both). Return one column `pct_medicaid_or_er`, as a percentage of all encounters rounded to 2 decimals.',
        solution: "SELECT ROUND(100.0 * SUM(p.insurance_type = 'Medicaid' OR e.encounter_type = 'Emergency') / COUNT(*), 2) AS pct_medicaid_or_er FROM encounters e JOIN patients p ON p.patient_id = e.patient_id",
        explanation: '1,025 of 3,000 → **34.17%**. Check with the addition rule: 591 Medicaid + 544 Emergency − 110 both = 1,025. A row-level OR counts each encounter once, so SQL handles the overlap for you. NULL insurance with a non-ER visit gives NULL, which SUM skips (correct: it is not in the event).',
      },
      {
        id: 'stats-6-q4', type: 'mcq', concept: 'exclusive-vs-independent',
        prompt: 'Events A and B both have positive probability and are **independent**. What can you conclude?',
        choices: [
          'They are also mutually exclusive',
          'They cannot be mutually exclusive, because P(A and B) = P(A)·P(B) > 0',
          'P(A or B) = P(A) + P(B)',
          'P(A and B) = 0',
        ],
        answer: 1,
        explanation: 'Independence means P(A and B) = P(A)·P(B), which is positive when both are positive, so they can happen together: not mutually exclusive. The simple sum P(A) + P(B) and P(A and B) = 0 apply only to mutually exclusive events.',
      },
      {
        id: 'stats-6-q5', type: 'multi', concept: 'probability-axioms',
        prompt: 'An analyst reports these numbers for one month of app users. Select **every** statement that must contain an error.',
        choices: [
          'P(user is on iOS) = 0.45, P(Android) = 0.34, P(Web) = 0.31, where each user has exactly one device',
          'P(user upgraded) = 0.20 and P(user upgraded or canceled) = 0.15',
          'P(user churned) = −0.02 after a bug fix',
          'P(user shared a project) = 0.46 and P(user created a project) = 0.64',
        ],
        answers: [0, 1, 2],
        explanation: 'Exhaustive, mutually exclusive device shares must sum to 1 (these sum to 1.10). P(A or B) can never be smaller than P(A) (0.15 < 0.20 is impossible). Probabilities are never negative. The last one is fine: sharing and creating can overlap and need not add to 1.',
      },
      {
        id: 'stats-6-q6', type: 'computed', concept: 'joint-probability',
        prompt: 'In **encounters.csv**, use COUNTIFS to estimate **P(Inpatient AND readmitted within 30 days)** for a random encounter: (encounters with `encounter_type` = Inpatient and `readmitted_30d` = 1) ÷ (all encounters). Enter it as a **percentage** rounded to 2 decimals (e.g. 5.25 for 5.25%).',
        query: "SELECT ROUND(100.0 * SUM(encounter_type = 'Inpatient' AND readmitted_30d = 1) / COUNT(*), 2) FROM encounters",
        tolerance: 0.01,
        hint: '=COUNTIFS(E2:E3001,"Inpatient",K2:K3001,1)/COUNTA(A2:A3001), then multiply by 100.',
        explanation: '62 / 3,000 = **2.07%**. Note the denominator: this is P(Inpatient and readmitted) among *all* encounters, not the readmission rate among inpatient stays (17.03%). That second number is a *conditional* probability, the topic of stats-8.',
      },
      {
        id: 'stats-6-q7', type: 'mcq', concept: 'unit-of-analysis',
        prompt: 'A manager sees "18% of encounters are ER visits" and "69% of patients had an ER visit" and says the numbers contradict each other. What is the best response?',
        choices: [
          'One of the queries has a bug; they should match',
          'They answer different experiments: picking a random encounter vs picking a random patient. Patients with many non-ER visits pull the encounter share down',
          'The 69% must include duplicates',
          'Probabilities above 50% are unreliable with 500 patients',
        ],
        answer: 1,
        explanation: 'Different sample spaces give different probabilities. Each patient has several encounters, so "at least one ER visit per patient" is far more common than "this particular encounter is ER". Always name the unit of analysis.',
      },
      {
        id: 'stats-6-q8', type: 'numeric', concept: 'independence-check',
        prompt: 'P(A) = 0.4, P(B) = 0.5 and P(A or B) = 0.7. What is P(A and B)? (If it equals P(A)·P(B), the events are independent.) Give a decimal.',
        answer: 0.2, tolerance: 0.001,
        explanation: 'Rearrange the addition rule: P(A and B) = P(A) + P(B) − P(A or B) = 0.4 + 0.5 − 0.7 = **0.2**. And 0.4 × 0.5 = 0.2, so A and B are independent.',
      },
    ],
    takeaways: [
      'A probability needs a sample space: say what one trial is (an encounter, a patient, a transaction, a user).',
      'Complement: P(not A) = 1 − P(A). Addition: P(A or B) = P(A) + P(B) − P(A and B).',
      'Mutually exclusive (can\'t co-occur) is not independent (no information about each other); with positive probabilities they are close to opposites.',
      'From data, a probability is a relative frequency: the AVG of a 0/1 flag. Watch integer division and the denominator.',
    ],
    tips: [
      'Sanity-check every breakdown: shares of exhaustive, non-overlapping categories must add to 100%.',
      'Before presenting a rate, write the denominator in the chart title ("% of encounters" vs "% of patients").',
    ],
    reflection: 'Explain to a hospital manager why "18% of encounters are ER visits" and "69% of patients had an ER visit" are both true, and which one they should use to staff the ER.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-7',
    title: 'Counting: permutations and combinations',
    minutes: 60,
    downloads: ['providers'],
    objectives: [
      'Count outcomes with the multiplication principle, factorials, permutations and combinations',
      'Decide whether order matters and whether sampling is with or without replacement',
      'Solve "at least one" problems with the complement, including the birthday problem and multiple testing',
      'Compute counting-based probabilities (sampling for audits) and use FACT, PERMUT and COMBIN in Excel',
    ],
    body: `
## Why counting matters for a data career

When outcomes are equally likely, P(event) = (number of favorable outcomes) ÷ (number of possible outcomes). Counting is how you get those numbers without listing everything. It shows up in:

- **Interviews:** cards, dice, committees, "how many handshakes", the birthday problem.
- **Experimentation:** "we tested 20 metrics; what is the chance at least one is a false positive?"
- **Audits and QA:** "we sample 5 claims out of 20; what is the chance we catch at least one bad one?"
- **ML:** the number of feature combinations or hyperparameter grids grows explosively.

## 1. The multiplication principle

If a task has step 1 with *a* options and step 2 with *b* options, there are **a × b** ways to do both.

Example from our data: users have 3 devices × 5 acquisition channels × 3 plans = **45** possible profiles. (You will check in SQL how many of the 45 actually occur.)

## 2. Factorials: arranging everything

The number of ways to put n distinct items in order is

\`\`\`text
n! = n × (n − 1) × … × 2 × 1          (and 0! = 1)
\`\`\`

5 dashboards can be ordered in 5! = 120 ways. Factorials explode: 10! = 3,628,800 and 20! ≈ 2.4 × 10¹⁸. Excel: \`=FACT(5)\`.

## 3. Permutations: order matters

Choose r items out of n **and order them** (ranks, roles, sequences):

\`\`\`text
nPr = n! / (n − r)!  = n × (n − 1) × … × (n − r + 1)       (r factors)
\`\`\`

**Example.** The Cardiology department has 5 providers. How many ways to assign a primary, a backup and a consult on-call role (3 different roles)?
5 × 4 × 3 = **60**. Excel: \`=PERMUT(5,3)\`.

## 4. Combinations: order doesn't matter

Choose r items out of n as a **group**:

\`\`\`text
nCr = C(n, r) = n! / ( r! (n − r)! )   = nPr / r!
\`\`\`

Dividing by r! removes the duplicate orderings of the same group. Choosing 3 of the 5 cardiologists for a committee: 60 / 3! = **10**. Excel: \`=COMBIN(5,3)\`.

Handy facts: C(n, 0) = C(n, n) = 1, C(n, 1) = n, C(n, r) = C(n, n − r), and **C(n, 2) = n(n − 1)/2** (pairs, handshakes, pairwise comparisons).

### Does order matter? A quick test

Ask: "if I swap two of the chosen items, is it a different outcome?"

| Situation | Order matters? | Count |
|---|---|---|
| Top-3 merchants by fraud, ranked | yes | permutation |
| 3 merchants picked for an audit | no | combination |
| A 4-digit PIN | yes (and repeats allowed) | 10⁴ |
| Pairs of providers to compare | no | C(n, 2) |

## 5. With vs without replacement

| | With replacement (repeats allowed) | Without replacement |
|---|---|---|
| Ordered | nʳ | nPr |
| Unordered | C(n + r − 1, r) | C(n, r) |

A 4-digit PIN: 10⁴ = 10,000 (digits can repeat). A PIN with no repeated digit: 10 × 9 × 8 × 7 = 5,040. Excel: \`=PERMUTATIONA(10,4)\` and \`=PERMUT(10,4)\`.

**Repeated letters.** Arrangements of a word with repeated letters: n! divided by the factorial of each repeat count. "DATA" has 4 letters with A twice: 4!/2! = 12.

## 6. Counting in SQL: self-joins

A self-join with \`a.id < b.id\` lists each **unordered pair** exactly once; \`a.id <> b.id\` lists **ordered pairs** (twice as many).

\`\`\`sql
-- unordered pairs of distinct providers in the same specialty
SELECT COUNT(*) AS pairs
FROM providers a
JOIN providers b
  ON a.specialty = b.specialty
 AND a.provider_id < b.provider_id;
\`\`\`

Each of the 8 specialties has 5 providers, so the answer should be 8 × C(5, 2) = 8 × 10 = 80. Counting formulas are great for checking that a join returned the number of rows you expected.

## 7. "At least one": use the complement

"At least one" means 1, 2, 3, … : many cases. Its complement, "none", is one case:

\`\`\`text
P(at least one) = 1 − P(none)
\`\`\`

**Multiple testing (an interview favorite).** You check 20 independent metrics in an A/B test where nothing really changed, each at a 5% false-positive rate (α = 0.05).

\`\`\`text
P(no false positives)        = 0.95²⁰ ≈ 0.358
P(at least one false positive) = 1 − 0.358 ≈ 0.642
\`\`\`

So with 20 metrics, a "significant" result somewhere is more likely than not even when the change does nothing. This is why experiment teams pre-register a primary metric and correct for multiple comparisons.

**Audit sampling (without replacement).** 20 claims, 2 of them fraudulent. You audit 5 at random. P(you catch at least one)?

\`\`\`text
P(none) = C(18, 5) / C(20, 5) = 8,568 / 15,504 ≈ 0.553
P(at least one) ≈ 0.447
\`\`\`

C(18, 5) counts audit samples drawn only from the 18 clean claims. (This is the **hypergeometric** distribution, which you will meet again in the distributions module.)

## 8. The birthday problem

How many people do you need in a room for a better-than-even chance that two share a birthday (365 equally likely days)? Use the complement: everyone different.

\`\`\`text
P(all different, n people) = (365/365) × (364/365) × … × ((365 − n + 1)/365)
P(at least one shared)     = 1 − that product
\`\`\`

| n | P(shared birthday) |
|---|---|
| 10 | 0.117 |
| 23 | **0.507** |
| 30 | 0.706 |
| 57 | 0.990 |

Why so few? With 23 people there are C(23, 2) = 253 *pairs*, and each pair is a chance for a match. The pair count grows like n², so collisions arrive fast.

> **On the job:** *Healthcare:* short random IDs collide surprisingly often (a 4-digit ID with 50 patients already has about a 12% chance of a duplicate), which is why record linkage needs more than one field. *Finance:* audit sample sizes are chosen with exactly the "at least one" math above. *Product:* testing many variants or metrics at once inflates false positives through the same "at least one" math.

> **Interview tip:** Say which model you are using before computing: "order doesn't matter, without replacement, so it's a combination". If a problem says "at least", immediately reach for 1 − P(none). If you are stuck, solve a tiny version by listing outcomes, then generalize.

### AI in practice
AI assistants are good at writing a quick Python simulation (\`random.sample\` in a loop) to check a counting answer, and that is a smart way to use them: **simulate to verify your formula, don't trust either alone.** They do make classic slips such as using a permutation when order doesn't matter, or assuming independence when sampling without replacement. If the simulation and the formula disagree, find out why.
`,
    resources: [
      yt('permutations and combinations explained statistics', 'Permutations vs combinations'),
      yt('birthday problem probability explained', 'The birthday problem'),
      khan('combinations and permutations probability', 'Counting, permutations and combinations'),
    ],
    practice: [
      {
        id: 'stats-7-p1', type: 'numeric', concept: 'permutations',
        prompt: 'Cardiology has 5 providers. How many ways can you assign **three different on-call roles** (primary, backup, consult) to three different providers?',
        answer: 60, tolerance: 0,
        hint: 'Order matters because the roles are different: 5 choices for primary, then 4, then 3.',
        explanation: '5P3 = 5 × 4 × 3 = **60**. In Excel: `=PERMUT(5,3)`. If the three were just a committee with no roles, it would be C(5,3) = 10.',
      },
      {
        id: 'stats-7-p2', type: 'sql', concept: 'counting-pairs',
        prompt: 'Peer review pairs up two providers **of the same specialty**. Count the number of distinct **unordered** pairs of different providers who share a specialty (pair A–B is the same as B–A). Return one column `same_specialty_pairs`.',
        starter: 'SELECT COUNT(*) AS same_specialty_pairs\nFROM providers a\nJOIN providers b\n  ON ...\n',
        solution: 'SELECT COUNT(*) AS same_specialty_pairs FROM providers a JOIN providers b ON a.specialty = b.specialty AND a.provider_id < b.provider_id',
        hint: 'Self-join on specialty and keep only a.provider_id < b.provider_id so each pair appears once and nobody is paired with themselves.',
        explanation: 'Result: **80**. Each of the 8 specialties has 5 providers, and C(5,2) = 10 pairs per specialty. With `<>` instead of `<` you would get 160 ordered pairs; with no condition you would also pair each provider with themselves (200 rows).',
      },
      {
        id: 'stats-7-p3', type: 'numeric', concept: 'at-least-one',
        prompt: 'An A/B test tracks **20 independent metrics**, and the change truly has no effect on any of them. Each metric has a 5% chance of a false-positive "significant" result. What is the probability that **at least one** metric looks significant? Give a decimal to 3 places.',
        answer: 0.642, tolerance: 0.001,
        hint: 'P(at least one) = 1 − P(none). P(none) = 0.95 multiplied by itself 20 times.',
        explanation: '1 − 0.95²⁰ = 1 − 0.3585 = **0.642**. This is the multiple-comparisons problem: test enough things and something will "win" by chance.',
      },
      {
        id: 'stats-7-p4', type: 'numeric', concept: 'birthday-problem',
        prompt: 'A team of **30** people. Assuming 365 equally likely birthdays (ignore leap years), what is the probability that at least two share a birthday? Give a decimal to 3 places.',
        answer: 0.706, tolerance: 0.001,
        hint: 'P(all different) = 365/365 × 364/365 × … × 336/365. In Excel: =1-PERMUT(365,30)/365^30.',
        explanation: '1 − (365 × 364 × … × 336)/365³⁰ ≈ **0.706**. Excel shortcut: `=1-PERMUT(365,30)/365^30`. The intuition: 30 people form C(30,2) = 435 pairs.',
      },
      {
        id: 'stats-7-p5', type: 'computed', concept: 'combinations',
        prompt: 'Open **providers.csv**. A quality committee of **3 providers** is chosen from all providers (no roles, so order does not matter). Use `=COMBIN(COUNTA(A2:A1000), 3)` (or count the rows yourself) to find how many different committees are possible.',
        query: 'SELECT COUNT(*) * (COUNT(*) - 1) * (COUNT(*) - 2) / 6 FROM providers',
        tolerance: 0,
        hint: 'There are 40 providers. C(40,3) = 40 × 39 × 38 / 3!.',
        explanation: '`=COMBIN(40,3)` = **9,880**. Compare `=PERMUT(40,3)` = 59,280: six times as many, because each committee can be ordered in 3! = 6 ways.',
      },
    ],
    quiz: [
      {
        id: 'stats-7-q1', type: 'mcq', concept: 'order-matters',
        prompt: 'Which situation calls for a **combination** rather than a permutation?',
        choices: [
          'Ranking the top 3 merchants by fraud losses',
          'Choosing 3 merchants for a compliance audit',
          'Assigning gold, silver and bronze badges to 3 of 10 analysts',
          'Creating a 3-step ordered onboarding sequence from 8 possible steps',
        ],
        answer: 1,
        explanation: 'An audit picks a *set*: swapping two merchants gives the same audit. Rankings, badges and sequences all depend on order, so they are permutations.',
      },
      {
        id: 'stats-7-q2', type: 'numeric', concept: 'permutations',
        prompt: 'How many 4-digit PINs (digits 0–9) have **no repeated digit**?',
        answer: 5040, tolerance: 0,
        explanation: '10 × 9 × 8 × 7 = **5,040** = `PERMUT(10,4)`. With repeats allowed it would be 10⁴ = 10,000, so about half of all PINs have at least one repeated digit.',
      },
      {
        id: 'stats-7-q3', type: 'numeric', concept: 'hypergeometric-counting',
        prompt: 'A batch of **20** insurance claims contains **2** fraudulent ones. You audit **5** claims chosen at random (without replacement). What is the probability that your audit contains **at least one** fraudulent claim? Give a decimal to 3 places.',
        answer: 0.447, tolerance: 0.001,
        hint: 'P(none) = C(18,5) / C(20,5).',
        explanation: 'P(none) = C(18,5)/C(20,5) = 8,568 / 15,504 = 0.553, so P(at least one) = **0.447**. Without replacement, the draws are not independent, so 1 − 0.9⁵ (= 0.410) is close but wrong.',
      },
      {
        id: 'stats-7-q4', type: 'numeric', concept: 'birthday-problem',
        prompt: 'A clinic assigns each new patient a random **4-digit** ID from 0000–9999 (10,000 equally likely values, assigned independently). **50** patients register today. What is the probability that at least two get the same ID? Give a decimal to 3 places.',
        answer: 0.115, tolerance: 0.002,
        hint: 'Birthday problem with 10,000 "days": 1 − (10000/10000 × 9999/10000 × … × 9951/10000).',
        explanation: '1 − Π(k=0..49) (10000 − k)/10000 ≈ **0.115**. A quick approximation: 1 − exp(−C(50,2)/10000) = 1 − exp(−0.1225) ≈ 0.115. With only 50 of 10,000 IDs used, a collision already has more than a 1-in-9 chance. That is why real systems use long IDs and match records on several fields.',
      },
      {
        id: 'stats-7-q5', type: 'sql', concept: 'multiplication-principle',
        prompt: 'Users can be described by (`device`, `acquisition_channel`, `current_plan`). Return two columns: `possible_combos` = the number of distinct devices × distinct channels × distinct plans (multiplication principle), and `observed_combos` = how many distinct (device, acquisition_channel, current_plan) combinations actually appear in `users`.',
        solution: 'SELECT (SELECT COUNT(DISTINCT device) FROM users) * (SELECT COUNT(DISTINCT acquisition_channel) FROM users) * (SELECT COUNT(DISTINCT current_plan) FROM users) AS possible_combos, (SELECT COUNT(*) FROM (SELECT DISTINCT device, acquisition_channel, current_plan FROM users)) AS observed_combos',
        explanation: '3 × 5 × 3 = **45** possible; **43** observed. Two combinations never occur. Segments get sparse quickly as you add dimensions, which is why slicing by many attributes at once produces tiny, noisy groups.',
      },
      {
        id: 'stats-7-q6', type: 'numeric', concept: 'combinations',
        prompt: 'A team has 8 analysts: 5 on healthcare and 3 on finance. You pick 3 at random for a project. What is the probability that **exactly 2** are healthcare analysts? Give a decimal to 3 places.',
        answer: 0.536, tolerance: 0.001,
        explanation: 'Favorable: C(5,2) × C(3,1) = 10 × 3 = 30. Total: C(8,3) = 56. P = 30/56 = **0.536**. Multiply the counts for each group, then divide by the total number of groups.',
      },
      {
        id: 'stats-7-q7', type: 'numeric', concept: 'arrangements-repeats',
        prompt: 'How many distinct arrangements are there of the letters in the word **DATA**?',
        answer: 12, tolerance: 0,
        explanation: '4! / 2! = 24 / 2 = **12**. The two A\'s are identical, so each arrangement was counted twice by 4!.',
      },
      {
        id: 'stats-7-q8', type: 'multi', concept: 'at-least-one',
        prompt: 'Select **every** correct statement.',
        choices: [
          'P(at least one success in n independent tries, each with probability p) = 1 − (1 − p)ⁿ',
          'P(at least one success in 3 tries with p = 0.5) = 0.5 × 3 = 1.5',
          'C(n, 2) = n(n − 1)/2 counts unordered pairs',
          'Sampling without replacement makes successive draws independent',
        ],
        answers: [0, 2],
        explanation: 'The complement formula is right, and C(n,2) counts pairs. Adding probabilities (0.5 × 3) is wrong because the events overlap, and a probability can\'t exceed 1: the right answer is 1 − 0.5³ = 0.875. Without replacement, each draw changes what remains, so draws are *dependent*.',
      },
    ],
    takeaways: [
      'Multiply options across steps. n! orders everything; nPr when order matters, C(n, r) = nPr / r! when it doesn\'t.',
      'Decide two things first: does order matter, and is it with or without replacement?',
      '"At least one" = 1 − P(none). It explains the birthday problem, ID collisions and multiple-testing false positives.',
      'Excel has FACT, PERMUT, COMBIN, PERMUTATIONA and COMBINA; in SQL a self-join with a.id < b.id counts unordered pairs.',
    ],
    tips: [
      'Stuck on a counting problem? Shrink it (3 items instead of 40), list every outcome by hand, and check your formula on the small case.',
      'Verify tricky answers with a quick simulation once you reach the Python track: a few lines of code catch most counting mistakes.',
    ],
    reflection: 'Explain to a product manager, without formulas, why checking 20 metrics in one A/B test makes a "significant" result likely even if the feature does nothing.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-8',
    title: 'Conditional probability and independence',
    minutes: 60,
    downloads: ['transactions', 'encounters'],
    objectives: [
      'Compute P(A|B) as "restrict to B, then take the share that is A" from a contingency table in SQL or an Excel pivot',
      'Explain why P(A|B) and P(B|A) are different numbers',
      'Use the multiplication rule, tree diagrams and the law of total probability',
      'Test independence empirically by comparing P(A|B) with P(A), and express the difference as lift / relative risk',
    ],
    body: `
## The idea: zoom in, then count

**Conditional probability** answers "how likely is A, *given that* we know B happened?". Intuitively: throw away every row where B is false, and compute the share of A among what is left.

\`\`\`text
P(A | B) = P(A and B) / P(B)          (read "probability of A given B")
\`\`\`

The bar "|" means "given". Dividing by P(B) rescales so that B becomes the new sample space.

You have computed conditional probabilities many times already: every \`WHERE\` clause followed by \`AVG(flag)\` is one. "Readmission rate among inpatient stays" is P(readmitted | Inpatient).

## Worked example: readmission by insurance

In SQL, a \`GROUP BY\` on the condition gives P(A | each group) in one query:

\`\`\`sql
SELECT p.insurance_type,
       COUNT(*)                                AS stays,
       SUM(e.readmitted_30d)                   AS readmits,
       ROUND(100.0 * AVG(e.readmitted_30d), 2) AS readmit_pct
FROM encounters e
JOIN patients p ON p.patient_id = e.patient_id
WHERE e.encounter_type = 'Inpatient'
  AND p.insurance_type IS NOT NULL
GROUP BY p.insurance_type;
\`\`\`

In our data (inpatient stays only):

| insurance_type | stays | readmitted | P(readmit \\| insurance) |
|---|---|---|---|
| Commercial | 143 | 21 | 14.69% |
| Medicaid | 81 | 17 | **20.99%** |
| Medicare | 87 | 14 | 16.09% |
| Self-pay | 45 | 8 | 17.78% |
| *All inpatient stays (incl. unknown insurance)* | *364* | *62* | *17.03%* |

**Is readmission independent of insurance?** If it were, every row would show the overall rate: P(readmit | Medicaid) = P(readmit). Medicaid is 21% vs 17% overall, so in our data Medicaid stays are readmitted somewhat more often. Two cautions:
1. **Sample size.** 17 readmissions out of 81 is a small sample; a 4-point gap could be noise. The chi-square test (inference module) tells you whether the gap is bigger than chance.
2. **Correlation is not causation.** Insurance type is tied to age, income and diagnosis. "Medicaid causes readmissions" is not what this table says.

## Contingency tables: joint, marginal and conditional

A **contingency table** (a pivot table of counts) holds everything. Fraud vs transaction size in our data, where "large" means amount < −$500 (spending over $500):

| | Fraud | Not fraud | **Total** |
|---|---|---|---|
| Large (< −$500) | 26 | 634 | **660** |
| Other | 36 | 5,304 | **5,340** |
| **Total** | **62** | **5,938** | **6,000** |

- **Joint** probability (a cell ÷ grand total): P(large and fraud) = 26 / 6,000 = 0.43%
- **Marginal** probability (a total ÷ grand total): P(fraud) = 62 / 6,000 = 1.03%
- **Conditional** probability (a cell ÷ its row or column total):
  - P(fraud | large) = 26 / 660 = **3.94%** (divide by the *row* total)
  - P(large | fraud) = 26 / 62 = **41.94%** (divide by the *column* total)

### P(A|B) is not P(B|A)

Those last two numbers differ by a factor of ten. "42% of frauds are large transactions" is **not** "42% of large transactions are fraud" (only 3.9% are). Confusing the two is called the **inverse fallacy** (or "prosecutor's fallacy") and is one of the most common reasoning errors in business. Bayes' theorem, next lesson, is the formula that converts one into the other.

### In Excel: a pivot with "% of row total"

In **transactions.csv**: Insert → PivotTable → category in Rows, is_fraud in Columns, txn_id (Count) in Values. Then *Value Field Settings → Show Values As → % of Row Total* gives P(fraud | category); *% of Column Total* gives P(category | fraud). Changing the "Show Values As" option switches which event you condition on.

## Lift (relative risk): how much does B change A?

\`\`\`text
lift = P(A | B) / P(A)
\`\`\`

P(fraud | large) / P(fraud) = 3.94% / 1.03% ≈ **3.8**. A large transaction is about 3.8 times as likely to be fraud as an average one. In healthcare this ratio is called **relative risk** (P(readmit | Medicaid) / P(readmit | not Medicaid)); in marketing and recommendation systems it is called **lift**. A lift of 1 means independence.

## Independence, formally

A and B are **independent** if knowing B does not change the probability of A:

\`\`\`text
P(A | B) = P(A)     ⇔     P(A and B) = P(A) · P(B)
\`\`\`

In real data you never see *exact* equality; you ask whether the gap is small relative to the noise. Look at fraud by customer segment in our data: Mass 1.02%, Affluent 1.07%, Private 1.03%. These are practically identical, so fraud looks independent of segment. Compare that with size, where the lift is 3.8.

## The multiplication rule (always true)

Rearranging the definition:

\`\`\`text
P(A and B) = P(A | B) · P(B) = P(B | A) · P(A)
\`\`\`

For independent events this reduces to P(A)·P(B). For dependent events you **must** use the conditional version.

**Example: drawing without replacement.** Pick 2 different inpatient stays at random from the 364. P(both readmitted)?

\`\`\`text
P(1st readmitted) = 62/364
P(2nd readmitted | 1st readmitted) = 61/363      (one readmitted stay is gone)
P(both) = 62/364 × 61/363 ≈ 0.0286
\`\`\`

## Tree diagrams and the law of total probability

A **tree** splits on one variable, then the next; multiply along branches, add across the branches you want.

**Example (product).** 40% of signups come from paid ads, 60% organic. Paid signups convert to a paid plan 5% of the time, organic ones 8%.

\`\`\`text
             ┌─ convert 0.05 ──► 0.40 × 0.05 = 0.020
 paid 0.40 ──┤
             └─ no      0.95 ──► 0.40 × 0.95 = 0.380
             ┌─ convert 0.08 ──► 0.60 × 0.08 = 0.048
organic 0.60 ┤
             └─ no      0.92 ──► 0.60 × 0.92 = 0.552
\`\`\`

Overall conversion is the sum of the "convert" leaves:

\`\`\`text
P(convert) = P(convert | paid)·P(paid) + P(convert | organic)·P(organic)
           = 0.020 + 0.048 = 0.068
\`\`\`

This is the **law of total probability**: an overall rate is a *weighted average* of the group rates, weighted by group size. It explains mix effects: if the share of paid signups grows, overall conversion falls even if neither channel changed. (Taken to the extreme, this is Simpson's paradox.)

And reversing the tree: P(paid | convert) = 0.020 / 0.068 ≈ 0.294. Only 29% of converters came from paid ads even though paid is 40% of signups. That reversal is Bayes' theorem, next lesson.

> **On the job:** *Healthcare:* readmission rates by diagnosis, payer, or discharge disposition are all P(readmit | group). CMS penalty programs compare these to expected rates. *Finance:* fraud teams look for features with high lift (P(fraud | feature) ≫ P(fraud)) to build rules. *Product:* funnel steps are chained conditional probabilities: P(paid) = P(onboard) × P(create | onboard) × P(upgrade | create).

> **Interview tip:** When asked "is X related to Y?", answer with the comparison P(Y | X) vs P(Y | not X), the lift, and a note on sample size and confounders. Also watch for the direction trap: "most fraud happens at night" does not mean "most night transactions are fraud".

### AI in practice
When you ask an AI tool "what share of fraud is large transactions?" it may compute the opposite direction (share of large transactions that are fraud). Read the generated SQL and check the **denominator**: the condition after "given" or "among" is what goes in the WHERE clause or GROUP BY.
`,
    resources: [
      yt('conditional probability contingency table explained', 'Conditional probability from a two-way table'),
      khan('conditional probability and independence', 'Conditional probability and independence'),
      openIntro('Chapter 3, Probability (conditional probability, tree diagrams)'),
    ],
    practice: [
      {
        id: 'stats-8-p1', type: 'sql', concept: 'conditional-probability',
        prompt: 'Compute **P(readmitted | insurance type)** for inpatient stays. Join `encounters` to `patients`, keep only `encounter_type = \'Inpatient\'` and non-NULL `insurance_type`. Return `insurance_type`, `inpatient_stays` (count), `readmissions` (sum of `readmitted_30d`) and `readmit_pct` (percentage, rounded to 2 decimals), one row per insurance type.',
        solution: "SELECT p.insurance_type, COUNT(*) AS inpatient_stays, SUM(e.readmitted_30d) AS readmissions, ROUND(100.0 * AVG(e.readmitted_30d), 2) AS readmit_pct FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE e.encounter_type = 'Inpatient' AND p.insurance_type IS NOT NULL GROUP BY p.insurance_type",
        hint: 'The condition ("given Inpatient", "given insurance type") goes in WHERE and GROUP BY; the event (readmitted) goes inside AVG.',
        explanation: 'Commercial 14.69%, Medicaid 20.99%, Medicare 16.09%, Self-pay 17.78%. Each row is a conditional probability: the WHERE clause plus GROUP BY restricts the sample space to one group. Compared with the overall 17.03%, Medicaid stands out, but with only 81 stays the gap needs a significance test before anyone acts on it.',
      },
      {
        id: 'stats-8-p2', type: 'sql', concept: 'independence-check',
        prompt: 'Is fraud independent of transaction size? Label each transaction `\'large\'` if `amount < -500`, otherwise `\'other\'`. Return `size_bucket`, `txns` (count) and `fraud_pct` (percentage of that bucket that is fraud, rounded to 2 decimals), one row per bucket.',
        solution: "SELECT CASE WHEN amount < -500 THEN 'large' ELSE 'other' END AS size_bucket, COUNT(*) AS txns, ROUND(100.0 * AVG(is_fraud), 2) AS fraud_pct FROM transactions GROUP BY 1",
        hint: 'GROUP BY a CASE expression, and AVG(is_fraud) gives the fraud probability within each bucket.',
        explanation: 'large: 660 txns, **3.94%**; other: 5,340, **0.67%**. Overall P(fraud) = 1.03%. P(fraud | large) is almost 4× P(fraud), so fraud and size are clearly **dependent** in our data. That is exactly what makes amount useful in a fraud rule or model.',
      },
      {
        id: 'stats-8-p3', type: 'computed', concept: 'inverse-conditional',
        prompt: 'Open **transactions.csv** and build a PivotTable: `category` in Rows, `is_fraud` in Columns, Count of `txn_id` in Values. Using **% of Column Total**, find **P(Entertainment | fraud)**: of all fraudulent transactions, what percentage are Entertainment? Enter the percentage rounded to 2 decimals.',
        query: "SELECT ROUND(100.0 * SUM(category = 'Entertainment' AND is_fraud = 1) / SUM(is_fraud), 2) FROM transactions",
        tolerance: 0.01,
        hint: 'Condition on fraud → divide by the fraud column total (62). Or use =COUNTIFS(E:E,"Entertainment",G:G,1)/COUNTIF(G:G,1).',
        explanation: '15 / 62 = **24.19%**. Compare the other direction, P(fraud | Entertainment) = 15 / 752 = 1.99% (% of Row Total). Same cell, different denominator, completely different meaning.',
      },
      {
        id: 'stats-8-p4', type: 'numeric', concept: 'total-probability',
        prompt: '40% of signups come from paid ads and 60% are organic. Paid signups convert to a paid plan with probability 0.05, organic signups with probability 0.08. What is the **overall** conversion probability? Give a decimal to 3 places.',
        answer: 0.068, tolerance: 0.001,
        hint: 'Law of total probability: weight each group\'s rate by the group\'s share.',
        explanation: '0.40 × 0.05 + 0.60 × 0.08 = 0.020 + 0.048 = **0.068**. The overall rate is a weighted average of the group rates, so it always lies between them.',
      },
      {
        id: 'stats-8-p5', type: 'mcq', concept: 'independence-check',
        prompt: 'In our data P(readmit | Medicaid) = 20.99% (81 stays) and P(readmit) = 17.03% (364 stays). What is the most accurate conclusion?',
        choices: [
          'Readmission and Medicaid are independent because the numbers are within 5 points',
          'Medicaid coverage causes a 4-point increase in readmissions',
          'In this sample the events look positively associated (lift ≈ 1.23), but the gap may be noise given 81 stays, and insurance type is confounded with other factors',
          'P(Medicaid | readmit) must also be 20.99%',
        ],
        answer: 2,
        explanation: 'Lift = 20.99 / 17.03 ≈ 1.23: an association in the sample. Whether it is real needs a test (chi-square), and causation would need far more (age, diagnosis, social factors). "Within 5 points" is not a definition of independence, and P(Medicaid | readmit) = 17/62 = 27.4% is a different number.',
      },
    ],
    quiz: [
      {
        id: 'stats-8-q1', type: 'numeric', concept: 'conditional-probability',
        prompt: 'There are 83 Team-plan subscriptions, and 17 of them are canceled. What is P(canceled | Team plan)? Give a decimal to 3 places.',
        answer: 0.205, tolerance: 0.001,
        explanation: '17 / 83 = **0.205**. Condition on Team, so the Team total (83) is the denominator.',
      },
      {
        id: 'stats-8-q2', type: 'sql', concept: 'conditional-probability',
        prompt: 'Compute **P(canceled | device)** for subscribers. Join `subscriptions` to `users`. Return `device`, `subscribers` (count of subscriptions) and `cancel_pct` (percentage with `status = \'canceled\'`, rounded to 2 decimals), one row per device.',
        solution: "SELECT u.device, COUNT(*) AS subscribers, ROUND(100.0 * AVG(s.status = 'canceled'), 2) AS cancel_pct FROM subscriptions s JOIN users u ON u.user_id = s.user_id GROUP BY u.device",
        explanation: 'Android 82 / 20.73%, Web 79 / 18.99%, iOS 134 / 23.88%. Note the denominator: subscribers, not all users. P(canceled | device, user never subscribed) makes no sense, so the join to subscriptions defines the sample space.',
      },
      {
        id: 'stats-8-q3', type: 'mcq', concept: 'inverse-conditional',
        prompt: 'A report says: "42% of fraudulent transactions were over $500." A stakeholder concludes: "So a transaction over $500 has a 42% chance of being fraud." What is wrong?',
        choices: [
          'Nothing; the two statements are equivalent',
          'They confused P(large | fraud) with P(fraud | large). In our data P(fraud | large) is only about 3.9%, because large legitimate transactions vastly outnumber frauds',
          'The 42% should be divided by 2',
          'Fraud is independent of amount, so both numbers are meaningless',
        ],
        answer: 1,
        explanation: 'This is the inverse fallacy. P(large | fraud) = 26/62 = 42%; P(fraud | large) = 26/660 = 3.9%. Converting between the two needs the base rate of fraud (Bayes\' theorem). And fraud is clearly *not* independent of amount here (lift ≈ 3.8).',
      },
      {
        id: 'stats-8-q4', type: 'numeric', concept: 'multiplication-rule',
        prompt: 'There are 364 inpatient stays, 62 of them readmitted. You pick **2 different** stays at random (without replacement). What is the probability that **both** were readmitted? Give a decimal to 4 places.',
        answer: 0.0286, tolerance: 0.0003,
        hint: 'P(A and B) = P(A) · P(B | A). After the first readmitted stay is removed, 61 of 363 remain.',
        explanation: '(62/364) × (61/363) = **0.0286**. With replacement (independent draws) it would be (62/364)² = 0.0290: very close, because the population is large relative to the sample. Without replacement matters most for small populations.',
      },
      {
        id: 'stats-8-q5', type: 'numeric', concept: 'total-probability',
        prompt: '30% of a hospital\'s inpatient stays are Medicare patients with a 22% readmission rate; the other 70% have a 14% readmission rate. What is the overall readmission rate? Give a decimal to 3 places.',
        answer: 0.164, tolerance: 0.001,
        explanation: '0.30 × 0.22 + 0.70 × 0.14 = 0.066 + 0.098 = **0.164**. If the Medicare share rose to 50% with the same group rates, the overall rate would rise to 0.18 without any change in quality of care: a mix effect.',
      },
      {
        id: 'stats-8-q6', type: 'computed', concept: 'conditional-probability',
        prompt: 'In **encounters.csv**, find **P(readmitted | Inpatient stay with diagnosis Heart failure)**: among encounters with `encounter_type` = Inpatient and `diagnosis` = Heart failure, the percentage with `readmitted_30d` = 1. Enter it rounded to 2 decimals.',
        query: "SELECT ROUND(100.0 * SUM(readmitted_30d) / COUNT(*), 2) FROM encounters WHERE encounter_type = 'Inpatient' AND diagnosis = 'Heart failure'",
        tolerance: 0.01,
        hint: '=COUNTIFS(E2:E3001,"Inpatient",G2:G3001,"Heart failure",K2:K3001,1) / COUNTIFS(E2:E3001,"Inpatient",G2:G3001,"Heart failure"). Or AVERAGEIFS on column K.',
        explanation: '10 / 41 = **24.39%**, versus 17.03% for all inpatient stays (lift ≈ 1.4). `=AVERAGEIFS(K2:K3001,E2:E3001,"Inpatient",G2:G3001,"Heart failure")` does it in one step, because the average of a 0/1 flag is a probability.',
      },
      {
        id: 'stats-8-q7', type: 'multi', concept: 'independence-check',
        prompt: 'Which of these, if true in a large dataset, show that A and B are **dependent**? Select all that apply.',
        choices: [
          'P(A | B) = 0.30 and P(A) = 0.10',
          'P(A and B) = 0.06, P(A) = 0.2, P(B) = 0.3',
          'A and B are mutually exclusive, P(A) = 0.2, P(B) = 0.3',
          'P(A | B) = P(A | not B) = 0.25',
        ],
        answers: [0, 2],
        explanation: '(1) Knowing B triples the probability of A: dependent. (2) 0.2 × 0.3 = 0.06 = P(A and B): independent. (3) Mutually exclusive with positive probabilities: P(A and B) = 0 ≠ 0.06, so dependent. (4) A has the same probability whether or not B happened: independent.',
      },
      {
        id: 'stats-8-q8', type: 'numeric', concept: 'lift',
        prompt: 'In our data P(fraud | large transaction) = 26/660 and P(fraud) = 62/6000. What is the **lift** of "large" for fraud, P(fraud | large) / P(fraud)? Give 2 decimals.',
        answer: 3.81, tolerance: 0.01,
        explanation: '(26/660) / (62/6000) = 0.03939 / 0.01033 = **3.81**. A lift of 1 would mean independence; 3.81 means large transactions are about 3.8 times as likely to be fraud as a random transaction.',
      },
    ],
    takeaways: [
      'P(A | B) = P(A and B) / P(B): restrict to rows where B is true, then take the share that is A. In SQL: WHERE / GROUP BY for B, AVG(flag) for A.',
      'P(A | B) ≠ P(B | A). Check the denominator: the "given" part is what you divide by.',
      'Multiplication rule: P(A and B) = P(A | B)·P(B). Law of total probability: an overall rate is a size-weighted average of group rates.',
      'Independence means P(A | B) = P(A). In data, compare the rates (lift / relative risk) and remember sample size and confounders.',
    ],
    tips: [
      'In an Excel pivot, "% of Row Total" and "% of Column Total" are the two conditional directions. Label which one a chart shows.',
      'When an overall metric moves, check the group mix first (law of total probability) before concluding that behavior changed.',
    ],
    reflection: 'Using the fraud × size table, explain the difference between "42% of fraud is large transactions" and "4% of large transactions are fraud", and which one a fraud-review team should use to decide how many reviewers they need.',
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-9',
    title: "Bayes' theorem and base rates: screening tests and fraud alerts",
    minutes: 60,
    downloads: ['transactions'],
    widgets: ['bayes-box'],
    objectives: [
      "Derive and apply Bayes' theorem to flip P(B|A) into P(A|B)",
      'Use natural frequencies (out of 1,000 or 10,000) to solve Bayes problems without the formula',
      'Define sensitivity, specificity, PPV and NPV and connect them to precision, recall and the confusion matrix',
      'Recognize the base-rate fallacy and explain why rare events produce mostly false alarms',
    ],
    body: `
## The puzzle

A disease affects **1%** of people screened. A test catches **90%** of people who have it (sensitivity) and correctly clears **91%** of people who don't (specificity). Your test is positive. What is the chance you have the disease?

Most people (including many doctors in published surveys) say around 90%. The real answer is about **9%**. This lesson explains why, and why the same math decides how useful a fraud model is.

## Natural frequencies: the intuitive way

Imagine **1,000** people.

\`\`\`text
1,000 people
├── 10 have the disease (1%)
│     ├── 9 test positive   (90% sensitivity)  ← true positives
│     └── 1 tests negative                      ← false negative
└── 990 don't
      ├── 89 test positive  (9% of 990)         ← false positives
      └── 901 test negative (91% specificity)   ← true negatives
\`\`\`

Positives: 9 + 89 = 98. Of those, 9 are real: **9 / 98 ≈ 9.2%**.

The test is good, but healthy people outnumber sick people 99 to 1, so even a small false-positive *rate* on a huge group produces more false positives than there are true cases. **The base rate (prevalence) dominates.**

## Bayes' theorem

From the multiplication rule, P(A and B) = P(B | A)·P(A) = P(A | B)·P(B). Divide by P(B):

\`\`\`text
P(A | B) = P(B | A) · P(A) / P(B)

with the law of total probability in the denominator:

P(B) = P(B | A)·P(A) + P(B | not A)·P(not A)
\`\`\`

Names you will hear:

| Term | Meaning | In the puzzle |
|---|---|---|
| **Prior** P(A) | belief before the evidence (the base rate) | P(disease) = 0.01 |
| **Likelihood** P(B \\| A) | how likely the evidence is if A is true | P(positive \\| disease) = 0.90 |
| **Evidence** P(B) | how likely the evidence is overall | P(positive) = 0.098 |
| **Posterior** P(A \\| B) | updated belief after the evidence | P(disease \\| positive) = 0.092 |

\`\`\`text
P(disease | +) = 0.90 × 0.01 / (0.90 × 0.01 + 0.09 × 0.99)
               = 0.009 / (0.009 + 0.0891) = 0.009 / 0.0981 ≈ 0.092
\`\`\`

## Screening vocabulary = classification vocabulary

The same 2×2 table appears in medicine, fraud and ML under different names.

| | Actually positive (disease / fraud) | Actually negative |
|---|---|---|
| **Flagged / test +** | True positive (TP) | False positive (FP) |
| **Not flagged / test −** | False negative (FN) | True negative (TN) |

| Medical name | ML name | Formula | Conditional probability |
|---|---|---|---|
| **Sensitivity** | **Recall**, true positive rate | TP / (TP + FN) | P(flag \\| actual +) |
| **Specificity** | true negative rate | TN / (TN + FP) | P(no flag \\| actual −) |
| False positive rate | FPR (x-axis of a ROC curve) | FP / (FP + TN) = 1 − specificity | P(flag \\| actual −) |
| **PPV** | **Precision** | TP / (TP + FP) | P(actual + \\| flag) |
| **NPV** | | TN / (TN + FN) | P(actual − \\| no flag) |
| **Prevalence** | base rate, class balance | (TP + FN) / total | P(actual +) |

Key insight: **sensitivity and specificity are properties of the test**; **PPV and NPV depend on the population** you use it on. The same test has a different PPV in a high-risk clinic than in a general population screening. That is Bayes' theorem in a sentence.

## Worked example on our data: a simple fraud rule

Rule: flag any transaction with amount < −$500 (spending over $500). Build the confusion matrix in SQL:

\`\`\`sql
SELECT SUM(amount <  -500 AND is_fraud = 1) AS tp,
       SUM(amount <  -500 AND is_fraud = 0) AS fp,
       SUM(amount >= -500 AND is_fraud = 1) AS fn,
       SUM(amount >= -500 AND is_fraud = 0) AS tn
FROM transactions;
\`\`\`

| | Fraud | Not fraud |
|---|---|---|
| Flagged | TP = 26 | FP = 634 |
| Not flagged | FN = 36 | TN = 5,304 |

- Recall (sensitivity) = 26 / 62 = **41.9%**: the rule catches 42% of fraud.
- Specificity = 5,304 / 5,938 = **89.3%**.
- Precision (PPV) = 26 / 660 = **3.9%**: only 1 in 25 alerts is real fraud.
- NPV = 5,304 / 5,340 = 99.3%.

A 3.9% precision might still be worth it if reviewing an alert is cheap and fraud is expensive. You will quantify that with expected value in the next lesson.

## Why rare events are hard: the base-rate fallacy

The **base-rate fallacy** is ignoring P(A) and judging only by how "accurate" the test sounds. Effects of the base rate on PPV, holding sensitivity = specificity = 95%:

| Base rate | PPV (precision) |
|---|---|
| 50% | 95.0% |
| 10% | 67.9% |
| 1% | 16.1% |
| 0.5% | 8.7% |
| 0.1% | 1.9% |

Ways to raise PPV in practice:
1. **Raise the base rate**: test a higher-risk group (screen people with symptoms or risk factors; score only card-not-present transactions).
2. **Raise specificity**: fewer false positives matter most when negatives dominate.
3. **Confirm with a second, independent test**: the posterior from test 1 becomes the prior for test 2. That is why positive screens are followed by a confirmatory test.

This is also why **accuracy is a terrible metric for rare events**: a model that says "never fraud" is 99% accurate on our data and catches nothing.

## The odds form (fast mental math)

\`\`\`text
posterior odds = prior odds × likelihood ratio
LR+ = sensitivity / (1 − specificity)
\`\`\`

Prior 1% → odds 1 : 99. With sensitivity 90% and specificity 90%, LR+ = 0.9 / 0.1 = 9. Posterior odds = 9 : 99 → probability 9 / 108 ≈ 8.3%. Interviewers like this version because it is quick to do in your head.

## Try it in the Bayes box

Use the **Bayes box** below. Start with the fraud example: keep sensitivity and specificity at 95% and drag the base rate from 10% down to 0.5%. Watch the false-positive squares swamp the true positives, and the PPV fall below 10%. Then switch to *Healthcare screening* and find the specificity needed to make the PPV exceed 50% at a 2% prevalence.

> **On the job:** *Healthcare:* screening programs (mammography, newborn screening, sepsis alerts in the EHR) all face low base rates; alert fatigue among nurses is the false-positive problem in human form. *Finance:* fraud and AML alert queues are sized by precision; regulators ask about false-positive rates. *Product:* spam and abuse classifiers, and "is this lead likely to convert?" scores, all live on the precision/recall trade-off.

> **Interview tip:** Expect a version of "a test is 99% accurate, the disease affects 1 in 1,000, you test positive: what's the chance you're sick?" Answer with natural frequencies out loud: "Of 100,000 people, 100 are sick and 99 test positive; of 99,900 healthy people, about 999 test positive; so about 99 / 1,098 ≈ 9%." Then add one sentence on what it means: confirm with a second test.

### AI in practice
AI risk models (sepsis prediction, fraud scoring, LLM-based content moderation) are all classifiers, so everything here applies: a vendor quoting "95% accuracy" tells you little until you know the base rate, precision and recall **in your population**. When you evaluate an AI tool, ask for the confusion matrix on data like yours.
`,
    resources: [
      yt("bayes theorem explained medical test 3blue1brown", "Bayes' theorem, the geometry of changing beliefs"),
      yt('statquest sensitivity specificity', 'Sensitivity and specificity'),
      seeingTheory('Bayesian Inference chapter'),
    ],
    practice: [
      {
        id: 'stats-9-p1', type: 'numeric', concept: 'bayes-ppv',
        prompt: 'A screening test for a condition with **2%** prevalence has **90%** sensitivity and **93%** specificity. A patient tests positive. What is the probability they have the condition (PPV)? Give a decimal to 3 places.',
        answer: 0.208, tolerance: 0.001,
        hint: 'Out of 1,000 people: 20 have it, 18 of them test positive. Of 980 without it, 7% (68.6) test positive.',
        explanation: 'PPV = 0.90×0.02 / (0.90×0.02 + 0.07×0.98) = 0.018 / (0.018 + 0.0686) = **0.208**. Natural frequencies: 18 true positives vs 68.6 false positives per 1,000 screened. Only about 1 in 5 positives is real.',
      },
      {
        id: 'stats-9-p2', type: 'sql', concept: 'confusion-matrix',
        prompt: 'Evaluate the fraud rule "flag if `amount < -500`". Return one row with four columns in this order: `tp` (flagged and fraud), `fp` (flagged, not fraud), `fn` (not flagged, fraud), `tn` (not flagged, not fraud).',
        solution: 'SELECT SUM(amount < -500 AND is_fraud = 1) AS tp, SUM(amount < -500 AND is_fraud = 0) AS fp, SUM(amount >= -500 AND is_fraud = 1) AS fn, SUM(amount >= -500 AND is_fraud = 0) AS tn FROM transactions',
        hint: 'Each cell is SUM(condition AND condition). "Not flagged" is amount >= -500.',
        explanation: 'tp = 26, fp = 634, fn = 36, tn = 5,304 (they add to 6,000). This 2×2 table is the starting point for precision, recall, specificity and every other classification metric.',
      },
      {
        id: 'stats-9-p3', type: 'sql', concept: 'precision-recall',
        prompt: 'For the same rule (`amount < -500`), return `precision_pct` = P(fraud | flagged) and `recall_pct` = P(flagged | fraud), both as percentages rounded to 2 decimals.',
        solution: 'SELECT ROUND(100.0 * SUM(amount < -500 AND is_fraud = 1) / SUM(amount < -500), 2) AS precision_pct, ROUND(100.0 * SUM(amount < -500 AND is_fraud = 1) / SUM(is_fraud), 2) AS recall_pct FROM transactions',
        hint: 'Same numerator (true positives) for both. Precision divides by everything flagged; recall divides by all actual fraud.',
        explanation: 'precision = 26/660 = **3.94%**, recall = 26/62 = **41.94%**. The two differ only in the denominator, which is the same "which way does the conditional go?" question from the last lesson.',
      },
      {
        id: 'stats-9-p4', type: 'numeric', concept: 'bayes-npv',
        prompt: 'Same test as problem 1 (2% prevalence, 90% sensitivity, 93% specificity). A patient tests **negative**. What is the probability they truly do **not** have the condition (NPV)? Give a decimal to 3 places.',
        answer: 0.998, tolerance: 0.001,
        explanation: 'NPV = 0.93×0.98 / (0.93×0.98 + 0.10×0.02) = 0.9114 / 0.9134 = **0.998**. With a rare condition, a negative result is very reassuring even though a positive one is not. This is why screening tests are good at ruling a condition *out*.',
      },
      {
        id: 'stats-9-p5', type: 'numeric', concept: 'bayesian-updating',
        prompt: 'The patient from problem 1 (posterior ≈ 0.208 after one positive test) takes a **second, independent** test with the same 90% sensitivity and 93% specificity, and it is also positive. What is the probability they have the condition now? Use 0.2079 as the new prior. Give a decimal to 3 places.',
        answer: 0.771, tolerance: 0.002,
        hint: 'Yesterday\'s posterior is today\'s prior: 0.9×0.2079 / (0.9×0.2079 + 0.07×0.7921).',
        explanation: '0.1871 / (0.1871 + 0.0554) = **0.771**. One positive took the probability from 2% to 21%; a second independent positive takes it to 77%. This is why medicine confirms screens with a second test, and why fraud teams combine independent signals.',
      },
    ],
    quiz: [
      {
        id: 'stats-9-q1', type: 'numeric', concept: 'bayes-ppv',
        prompt: 'A fraud model has **95%** sensitivity and **95%** specificity. **0.5%** of transactions are fraudulent. What fraction of flagged transactions are actually fraud (precision)? Give a decimal to 3 places.',
        answer: 0.087, tolerance: 0.001,
        explanation: '0.95×0.005 / (0.95×0.005 + 0.05×0.995) = 0.00475 / 0.0545 = **0.087**. Per 10,000 transactions: 47.5 true alerts vs 497.5 false alarms. A "95% accurate" model can still mean 11 of 12 alerts are wrong.',
      },
      {
        id: 'stats-9-q2', type: 'mcq', concept: 'base-rate-fallacy',
        prompt: 'A vendor says their sepsis-alert model has 92% sensitivity and 92% specificity, "so when it fires, it\'s right 92% of the time." What is the main problem with that claim?',
        choices: [
          'Sensitivity and specificity cannot be equal',
          'It ignores the base rate: the share of alerts that are real (PPV) depends on how common sepsis is among monitored patients, and is far below 92% when sepsis is rare',
          'Specificity should be higher than sensitivity',
          'There is no problem; accuracy, sensitivity and PPV are the same thing',
        ],
        answer: 1,
        explanation: 'That is the base-rate fallacy. "Right when it fires" is PPV = P(sepsis | alert), which by Bayes depends on prevalence. At 2% prevalence, PPV = 0.92×0.02 / (0.92×0.02 + 0.08×0.98) ≈ 19%. Sensitivity and specificity can be equal or anything else; they are properties of the test, PPV is not.',
      },
      {
        id: 'stats-9-q3', type: 'mcq', concept: 'precision-recall',
        prompt: 'In ML terms, **precision** for a fraud classifier is which conditional probability?',
        choices: ['P(flagged | fraud)', 'P(fraud | flagged)', 'P(not flagged | not fraud)', 'P(fraud)'],
        answer: 1,
        explanation: 'Precision = TP / (TP + FP) = P(fraud | flagged), the same as PPV. P(flagged | fraud) is recall (sensitivity), P(not flagged | not fraud) is specificity, and P(fraud) is the base rate.',
      },
      {
        id: 'stats-9-q4', type: 'numeric', concept: 'natural-frequencies',
        prompt: 'Of **10,000** people screened, 1% have the condition. The test has 80% sensitivity and 95% specificity. How many **false positives** do you expect?',
        answer: 495, tolerance: 0,
        explanation: '9,900 people do not have the condition; 5% of them test positive: **495**. True positives: 80% of 100 = 80. So PPV = 80 / 575 ≈ 13.9%.',
      },
      {
        id: 'stats-9-q5', type: 'sql', concept: 'precision-recall',
        prompt: 'Try a stricter rule: flag transactions with `amount < -1000`. Return `flagged` (number of flagged transactions), `precision_pct` and `recall_pct` (percentages rounded to 2 decimals).',
        solution: 'SELECT SUM(amount < -1000) AS flagged, ROUND(100.0 * SUM(amount < -1000 AND is_fraud = 1) / SUM(amount < -1000), 2) AS precision_pct, ROUND(100.0 * SUM(amount < -1000 AND is_fraud = 1) / SUM(is_fraud), 2) AS recall_pct FROM transactions',
        explanation: 'flagged = 275, precision = 16/275 = **5.82%**, recall = 16/62 = **25.81%**. Compared with the −$500 rule (3.94% precision, 41.94% recall): a stricter threshold raises precision and lowers recall. Choosing the threshold is a business decision about the cost of misses vs false alarms.',
      },
      {
        id: 'stats-9-q6', type: 'numeric', concept: 'bayes-odds',
        prompt: 'Prior probability of disease is 1%. A test has sensitivity 90% and specificity 90%. Using the odds form (posterior odds = prior odds × likelihood ratio), what is P(disease | positive)? Give a decimal to 3 places.',
        answer: 0.083, tolerance: 0.001,
        explanation: 'Prior odds = 1 : 99. LR+ = 0.90 / 0.10 = 9. Posterior odds = 9 : 99, so P = 9 / 108 = **0.083**. Same answer as the full formula, with simpler arithmetic.',
      },
      {
        id: 'stats-9-q7', type: 'multi', concept: 'base-rate-fallacy',
        prompt: 'Holding the other quantities fixed, which changes **increase** a test\'s PPV (precision)? Select all that apply.',
        choices: [
          'Using it on a higher-risk population (higher base rate)',
          'Increasing specificity',
          'Increasing sensitivity',
          'Screening a broader, lower-risk population',
          'Lowering the alert threshold so many more cases are flagged (specificity drops)',
        ],
        answers: [0, 1, 2],
        explanation: 'PPV = sens·p / (sens·p + (1 − spec)(1 − p)). It rises with base rate p, with specificity (fewer false positives) and, more weakly, with sensitivity (more true positives). A broader low-risk population lowers p; a looser threshold lowers specificity and usually lowers PPV.',
      },
      {
        id: 'stats-9-q8', type: 'computed', concept: 'specificity',
        prompt: 'In **transactions.csv**, compute the **specificity** of the rule "flag if amount < −500": among non-fraud transactions (`is_fraud` = 0), the percentage that are **not** flagged (amount ≥ −500). Enter it rounded to 2 decimals.',
        query: 'SELECT ROUND(100.0 * SUM(amount >= -500 AND is_fraud = 0) / SUM(is_fraud = 0), 2) FROM transactions',
        tolerance: 0.01,
        hint: '=COUNTIFS(G2:G6001,0,D2:D6001,">=-500") / COUNTIF(G2:G6001,0)',
        explanation: '5,304 / 5,938 = **89.32%**. So the false positive rate is 10.68%. It sounds small, but 10.68% of 5,938 legitimate transactions is 634 false alarms vs only 26 real ones.',
      },
    ],
    takeaways: [
      "Bayes: P(A|B) = P(B|A)·P(A) / P(B). It converts the probability you know (test given disease) into the one you want (disease given test).",
      'Natural frequencies (out of 1,000) make Bayes problems easy to solve and to explain to stakeholders.',
      'Sensitivity/specificity describe the test; PPV/NPV depend on the base rate. Precision = PPV, recall = sensitivity.',
      'For rare events most positives are false. Raise PPV with a higher-risk population, higher specificity, or a second independent test.',
    ],
    tips: [
      'In any classification discussion (fraud, readmission risk, churn), ask for the base rate first. It sets what "good" precision looks like.',
      'Practice the 1,000-people tree until you can draw it from memory. It solves nearly every Bayes interview question.',
    ],
    reflection: "Explain to a hospital administrator why a sepsis alert with 92% sensitivity and specificity still produces mostly false alarms, using a 1,000-patient example, and suggest one way to make alerts more trustworthy.",
  },
  // ------------------------------------------------------------------
  {
    id: 'stats-10',
    title: 'Random variables, expected value and variance',
    minutes: 60,
    downloads: ['encounters'],
    objectives: [
      'Describe a discrete random variable with a probability table (PMF) and compute E[X], Var(X) and SD',
      'Use linearity of expectation, including for sums of dependent variables and indicator (0/1) variables',
      'Apply the rules for Var(aX + b) and the variance of sums of independent variables',
      'Make decisions with expected value: fraud-review cost vs loss, expected revenue per user',
    ],
    body: `
## Random variables

A **random variable** (RV) is a number attached to each outcome of an experiment. Pick a random inpatient stay: its length of stay X is a random variable. Pick a random transaction: its fraud flag is a random variable taking the values 0 or 1.

- **Discrete** RVs take countable values (days of stay, number of events, 0/1 flags).
- **Continuous** RVs take any value in a range (charge amounts, time on site). Next module.

A discrete RV is described by its **probability mass function (PMF)**: a table of each value and its probability, summing to 1.

## Worked example: length of stay

\`\`\`sql
SELECT length_of_stay,
       COUNT(*) AS stays,
       ROUND(1.0 * COUNT(*) / (SELECT COUNT(*) FROM encounters
                               WHERE encounter_type = 'Inpatient'), 4) AS p
FROM encounters
WHERE encounter_type = 'Inpatient'
GROUP BY length_of_stay
ORDER BY length_of_stay;
\`\`\`

In our data, length of stay runs from 1 to 9 days with probabilities between about 0.09 and 0.15 each (4 days is the most common, at 0.154). That table *is* the PMF of X = LOS of a random inpatient stay.

## Expected value: the long-run average

\`\`\`text
E[X] = μ = Σ x · P(X = x)
\`\`\`

Multiply each value by its probability and add. It is the **probability-weighted average**: what you would get on average over many repetitions. For LOS in our data, E[X] ≈ **4.98 days**. Computing it from the PMF gives exactly the same as \`AVG(length_of_stay)\`, because the AVG of a column is the expected value of a randomly chosen row.

In Excel, with values in A2:A10 and probabilities in B2:B10: \`=SUMPRODUCT(A2:A10, B2:B10)\`.

**Small example.** Support tickets per day: P(0) = 0.5, P(1) = 0.3, P(2) = 0.15, P(3) = 0.05.
E[X] = 0×0.5 + 1×0.3 + 2×0.15 + 3×0.05 = **0.75** tickets per day. The expected value need not be a value X can actually take.

## Variance and standard deviation

Variance measures the spread around the mean: the expected squared distance.

\`\`\`text
Var(X) = σ² = E[(X − μ)²] = Σ (x − μ)² · P(X = x)
shortcut:  Var(X) = E[X²] − (E[X])²
SD(X)  = σ = √Var(X)
\`\`\`

Tickets example: E[X²] = 0×0.5 + 1×0.3 + 4×0.15 + 9×0.05 = 1.35, so Var = 1.35 − 0.75² = **0.7875** and SD ≈ 0.89.

The shortcut is exactly what we use in SQL, which has no variance function in SQLite: \`AVG(x*x) − AVG(x)*AVG(x)\` is the population variance. For LOS in our data: Var ≈ **6.31**, SD ≈ **2.51** days. (This matches Excel's \`STDEV.P\`. The sample version STDEV.S divides by n − 1 and is covered in the descriptive statistics lessons.)

## Indicator variables: probabilities are expected values

An **indicator** (Bernoulli) variable is 1 if an event happens, else 0. With P(event) = p:

\`\`\`text
E[I] = 1·p + 0·(1 − p) = p
Var(I) = p(1 − p)
\`\`\`

That is why \`AVG(is_fraud)\` is P(fraud): the mean of an indicator is the probability. The variance p(1 − p) is largest at p = 0.5 and tiny for rare events. You will use p(1 − p) for confidence intervals on rates and A/B test sample sizes.

## Linearity of expectation (the superpower)

\`\`\`text
E[aX + b]  = a·E[X] + b
E[X + Y]   = E[X] + E[Y]        ALWAYS, even if X and Y are dependent
\`\`\`

**Example: expected number of fraud cases in a batch.** For 1,000 transactions, each with P(fraud) ≈ 0.0103, the count is a sum of 1,000 indicators, so E[count] = 1,000 × 0.0103 ≈ 10.3. No need to know the distribution of the count.

**Interview classic: the hat-check problem.** n people throw their hats in a pile and each takes one at random. Expected number who get their own hat? Each person has probability 1/n, there are n people, so by linearity the answer is **1**, for any n, even though the events are dependent.

## Variance rules (careful!)

\`\`\`text
Var(aX + b) = a² · Var(X)          adding a constant doesn't change spread
SD(aX + b)  = |a| · SD(X)
Var(X + Y)  = Var(X) + Var(Y)                 only if X, Y independent
Var(X + Y)  = Var(X) + Var(Y) + 2·Cov(X, Y)   in general
\`\`\`

Consequences you will use constantly:

- **SDs don't add, variances do.** The total of 100 independent claims, each with SD $50, has Var = 100 × 50² so SD = √100 × 50 = **$500**, not $5,000. Risk grows like √n, which is why insurers and banks pool many independent risks.
- **Averages get less noisy.** The mean of n independent values has Var = σ²/n and SD = σ/√n: the **standard error**. That one line is the foundation of confidence intervals and the Central Limit Theorem (next modules).
- **Correlated risks don't diversify.** If loan defaults move together in a recession, Cov > 0 and the portfolio variance is much larger than the independent formula says (a lesson of 2008).

## Expected value of a decision

Expected value turns probabilities into dollars. A decision is worth taking if its **expected benefit exceeds its expected cost**.

**Fraud review (finance).** The −$500 rule from the last lesson has precision 3.9%: each flagged transaction is fraud with probability ≈ 0.039. In our data the average fraudulent transaction is about $878. Suppose a manual review costs $15 and stops the fraud if there is one.

\`\`\`text
E[benefit of reviewing one alert] = P(fraud | flagged) × loss avoided − review cost
                                  = 0.039 × 878 − 15 ≈ 34 − 15 = +$19
\`\`\`

Positive, so reviewing is worth it on average, even though 96% of alerts are false alarms. If the review cost $40, it would not be: the threshold is where P(fraud | flagged) × loss = cost. This is how risk teams choose alert thresholds.

**Expected revenue per user (product).** In our data 1,500 users signed up; 165 have an active Pro plan ($12/month) and 66 an active Team plan ($29/month):

\`\`\`text
E[monthly revenue per signup] = 12 × 165/1500 + 29 × 66/1500 + 0 × (rest)
                              = 1.32 + 1.276 ≈ $2.60
\`\`\`

That number (ARPU) tells marketing the most they can pay per signup before considering retention and costs.

**Healthcare.** Expected cost of a care-management program: if outreach costs $200 per patient and lowers readmission probability from 0.21 to 0.16 for patients whose readmission costs $15,000, the expected savings are 0.05 × 15,000 = $750 per patient, so the program pays off on average.

### Expected value is not everything

Expected value ignores **risk**. Two options with the same EV can have very different variance: a startup bet and a savings account. Finance uses SD (volatility) alongside EV; insurance exists because people pay to reduce variance. Always report both.

> **On the job:** *Finance:* expected loss = probability of default × loss given default × exposure is the core formula in credit risk (Basel). *Healthcare:* expected cost per member per month (PMPM) drives insurance pricing. *Product:* expected lifetime value (LTV) = ARPU × expected lifetime; experiment decisions compare expected revenue per user between variants.

> **Interview tip:** For "what's the expected number of…" questions, look for a way to write the count as a **sum of indicators**, then use linearity. For "is this bet worth it?" compute EV, then mention variance or risk tolerance in one sentence.

### AI in practice
AI forecasting and pricing tools output expected values (a point forecast) far more often than uncertainty. When an AI tool gives you a single number ("expected churn next month: 4.2%"), ask for the spread too (an interval or SD). A decision that looks good on the expected value can still be too risky.
`,
    resources: [
      yt('expected value and variance of discrete random variable', 'Expected value and variance'),
      khan('expected value discrete random variable', 'Random variables and expected value'),
      seeingTheory('Basic Probability chapter: expectation and variance'),
    ],
    practice: [
      {
        id: 'stats-10-p1', type: 'sql', concept: 'pmf',
        prompt: 'Build the **PMF** of X = length of stay for a random inpatient stay. Return `length_of_stay`, `stays` (count) and `pct` (percentage of all inpatient stays, rounded to 2 decimals), one row per value, ordered by `length_of_stay`.',
        solution: "SELECT length_of_stay, COUNT(*) AS stays, ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM encounters WHERE encounter_type = 'Inpatient'), 2) AS pct FROM encounters WHERE encounter_type = 'Inpatient' GROUP BY length_of_stay ORDER BY length_of_stay",
        orderMatters: true,
        hint: 'Divide each group count by the total number of inpatient stays (a scalar subquery) and multiply by 100.0.',
        explanation: '9 rows (LOS 1–9), with 4 days the most likely (56 stays, 15.38%). The percentages add to 100%. That is the check that you have a valid probability distribution.',
      },
      {
        id: 'stats-10-p2', type: 'sql', concept: 'expected-value',
        prompt: 'For X = length of stay of a random **inpatient** stay, return `expected_los` = E[X] and `var_los` = the **population** variance E[X²] − (E[X])², both rounded to 2 decimals.',
        solution: "SELECT ROUND(AVG(length_of_stay), 2) AS expected_los, ROUND(AVG(length_of_stay * length_of_stay) - AVG(length_of_stay) * AVG(length_of_stay), 2) AS var_los FROM encounters WHERE encounter_type = 'Inpatient'",
        hint: 'E[X] is AVG(x); E[X²] is AVG(x * x).',
        explanation: 'E[X] = **4.98** days, Var(X) = **6.31** days². The shortcut formula is the easiest way to get a variance in SQLite, which has no built-in variance function. Its square root (2.51 days) is the SD in the original units.',
      },
      {
        id: 'stats-10-p3', type: 'computed', concept: 'variance',
        prompt: 'In **encounters.csv**, filter `encounter_type` to Inpatient (or use a helper column) and compute the **population** standard deviation of `length_of_stay` (column J) for inpatient stays with `STDEV.P`. Enter it rounded to 2 decimals.',
        query: "SELECT ROUND(sqrt(AVG(length_of_stay * length_of_stay) - AVG(length_of_stay) * AVG(length_of_stay)), 2) FROM encounters WHERE encounter_type = 'Inpatient'",
        tolerance: 0.01,
        hint: 'Filtering hides rows but STDEV.P still sees them. Copy the visible inpatient LOS values to a new sheet, or use =STDEV.P(IF(E2:E3001="Inpatient",J2:J3001)) (a dynamic array formula in Excel 365).',
        explanation: '√6.31 ≈ **2.51** days. `STDEV.P` divides by N (the whole group as the population); `STDEV.S` divides by n − 1 and gives a slightly larger value (2.515 vs 2.511), which still rounds to 2.51 with 364 stays.',
      },
      {
        id: 'stats-10-p4', type: 'numeric', concept: 'expected-value-decision',
        prompt: 'A flagged transaction is fraud with probability **0.04**. If it is fraud and you review it, you prevent an average loss of **$800**. A review costs **$15**. What is the expected net benefit (in dollars) of reviewing one flagged transaction?',
        answer: 17, tolerance: 0.01,
        hint: 'E[benefit] = P(fraud) × loss avoided − cost.',
        explanation: '0.04 × 800 − 15 = 32 − 15 = **$17** per review. Positive EV, so review. Break-even precision is 15 / 800 = 1.9%: below that, reviewing loses money on average.',
      },
      {
        id: 'stats-10-p5', type: 'sql', concept: 'expected-value',
        prompt: 'Compute the **expected monthly revenue per signed-up user** (ARPU): the total `monthly_price` of **active** subscriptions divided by the total number of users in `users` (users without a subscription contribute $0). Return one column `arpu`, rounded to 2 decimals.',
        solution: "SELECT ROUND(SUM(monthly_price) / (SELECT COUNT(*) FROM users), 2) AS arpu FROM subscriptions WHERE status = 'active'",
        hint: 'Numerator: SUM(monthly_price) WHERE status = \'active\'. Denominator: a scalar subquery counting users.',
        explanation: '(165 × $12 + 66 × $29) / 1,500 = $3,894 / 1,500 = **$2.60**. That is E[X] where X = a random signup\'s monthly revenue: mostly 0, sometimes 12 or 29. Dividing by subscribers instead (231) would give revenue per *paying* user, a different random variable.',
      },
    ],
    quiz: [
      {
        id: 'stats-10-q1', type: 'numeric', concept: 'expected-value',
        prompt: 'Support tickets per day: P(0) = 0.5, P(1) = 0.3, P(2) = 0.15, P(3) = 0.05. What is the expected number of tickets per day?',
        answer: 0.75, tolerance: 0.001,
        explanation: '0×0.5 + 1×0.3 + 2×0.15 + 3×0.05 = 0 + 0.3 + 0.3 + 0.15 = **0.75**.',
      },
      {
        id: 'stats-10-q2', type: 'numeric', concept: 'variance',
        prompt: 'For the same ticket distribution (P(0) = 0.5, P(1) = 0.3, P(2) = 0.15, P(3) = 0.05), what is Var(X)? Give 4 decimals.',
        answer: 0.7875, tolerance: 0.0005,
        hint: 'Var(X) = E[X²] − (E[X])². E[X²] = 0²×0.5 + 1²×0.3 + 2²×0.15 + 3²×0.05.',
        explanation: 'E[X²] = 0.3 + 0.6 + 0.45 = 1.35; Var = 1.35 − 0.75² = 1.35 − 0.5625 = **0.7875**.',
      },
      {
        id: 'stats-10-q3', type: 'numeric', concept: 'variance-of-sums',
        prompt: 'An insurer holds **100 independent** policies. Each policy\'s annual claim cost has SD **$50**. What is the SD (in dollars) of the **total** annual claim cost?',
        answer: 500, tolerance: 0.01,
        explanation: 'Variances add for independent variables: Var(total) = 100 × 50² = 250,000, so SD = √250,000 = **$500**. Adding SDs (100 × 50 = $5,000) is the classic mistake. Risk grows like √n, which is why pooling independent risks works.',
      },
      {
        id: 'stats-10-q4', type: 'mcq', concept: 'linearity-of-expectation',
        prompt: 'X = revenue from a user\'s first order, Y = revenue from their second order, and X and Y are positively correlated. Which statement is correct?',
        choices: [
          'E[X + Y] = E[X] + E[Y], but Var(X + Y) > Var(X) + Var(Y)',
          'E[X + Y] = E[X] + E[Y] only if X and Y are independent',
          'Var(X + Y) = Var(X) + Var(Y) always',
          'E[X + Y] > E[X] + E[Y] because they are correlated',
        ],
        answer: 0,
        explanation: 'Linearity of expectation holds **always**, dependent or not. Variances add only for independent (more precisely, uncorrelated) variables. With positive covariance, Var(X + Y) = Var(X) + Var(Y) + 2Cov(X, Y), which is larger.',
      },
      {
        id: 'stats-10-q5', type: 'numeric', concept: 'bernoulli',
        prompt: 'Let I = 1 if a random inpatient stay is readmitted within 30 days, else 0, with P(I = 1) = 0.17. What is Var(I)? Give 4 decimals.',
        answer: 0.1411, tolerance: 0.0005,
        explanation: 'For an indicator, Var = p(1 − p) = 0.17 × 0.83 = **0.1411**. And E[I] = p = 0.17: the mean of a 0/1 flag is the probability.',
      },
      {
        id: 'stats-10-q6', type: 'sql', concept: 'expected-value',
        prompt: 'What is the **expected fraud loss per transaction**? Treat each transaction\'s loss as `-amount` if `is_fraud = 1` and 0 otherwise, and average over **all** transactions. Return one column `expected_fraud_loss`, rounded to 2 decimals.',
        solution: 'SELECT ROUND(AVG(CASE WHEN is_fraud = 1 THEN -amount ELSE 0 END), 2) AS expected_fraud_loss FROM transactions',
        explanation: 'About **$9.07** per transaction. That equals P(fraud) × E[loss | fraud] = 0.01033 × $878.18: the expected value of (loss × indicator) splits into probability × conditional mean. `AVG(-amount) WHERE is_fraud = 1` alone would give E[loss | fraud], a different quantity.',
      },
      {
        id: 'stats-10-q7', type: 'numeric', concept: 'linearity-of-expectation',
        prompt: 'A batch contains 2,000 transactions, each fraudulent with probability 0.0103 (fraud flags may not be independent). What is the expected number of fraudulent transactions in the batch? Give 1 decimal.',
        answer: 20.6, tolerance: 0.05,
        explanation: 'The count is a sum of 2,000 indicators, and by linearity E[count] = 2,000 × 0.0103 = **20.6**. Linearity needs no independence; you would need independence (or the covariances) to get the *variance* of the count.',
      },
      {
        id: 'stats-10-q8', type: 'numeric', concept: 'linear-transform',
        prompt: 'Monthly revenue per store X has mean $100k and SD $20k. Next year, revenue is projected as Y = 1.1X − 5 (in $k: 10% growth minus a fixed $5k fee). What is SD(Y) in $k?',
        answer: 22, tolerance: 0.01,
        explanation: 'SD(aX + b) = |a|·SD(X) = 1.1 × 20 = **22** ($k). The −5 shifts the mean (E[Y] = 1.1×100 − 5 = 105) but does not change the spread.',
      },
    ],
    takeaways: [
      'A discrete random variable is a PMF table; E[X] = Σ x·P(x) is the long-run average, and AVG of a column is the expected value of a random row.',
      'Var(X) = E[X²] − (E[X])²; in SQLite that is AVG(x*x) − AVG(x)*AVG(x). For a 0/1 indicator, E = p and Var = p(1 − p).',
      'Linearity: E[X + Y] = E[X] + E[Y] always. Variances (not SDs) add only for independent variables; SD of the mean is σ/√n.',
      'Decide with expected value (P × payoff − cost), and report the spread too: same EV can mean very different risk.',
    ],
    tips: [
      'To find "expected number of X", write the count as a sum of 0/1 indicators and add up their probabilities.',
      'When someone adds standard deviations, stop and convert to variances first.',
    ],
    reflection: 'Using the fraud-review example, explain to a risk manager how expected value decides whether reviewing an alert is worth $15, and what the break-even precision is.',
  },
];
