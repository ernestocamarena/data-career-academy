import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const site = (title: string, url: string, note: string) => ({ title, url, kind: 'docs' as const, note });

// Shared SQL (used in the lesson body and in questions)
const DERIVED_READMIT = `WITH stays AS (
  SELECT encounter_id, patient_id, encounter_date AS admit_date,
         date(encounter_date, '+' || length_of_stay || ' days') AS discharge_date
  FROM encounters
  WHERE encounter_type = 'Inpatient'
)
SELECT COUNT(*) AS index_stays,
       SUM(EXISTS (
         SELECT 1 FROM stays r
         WHERE r.patient_id = s.patient_id
           AND r.encounter_id <> s.encounter_id
           AND r.admit_date > s.discharge_date
           AND r.admit_date <= date(s.discharge_date, '+30 days')
       )) AS readmissions,
       ROUND(100.0 * SUM(EXISTS (
         SELECT 1 FROM stays r
         WHERE r.patient_id = s.patient_id
           AND r.encounter_id <> s.encounter_id
           AND r.admit_date > s.discharge_date
           AND r.admit_date <= date(s.discharge_date, '+30 days')
       )) / COUNT(*), 2) AS readmit_rate_pct
FROM stays s`;

const EXPECTED_LOSS = `WITH cards AS (
  SELECT CASE WHEN c.credit_score IS NULL THEN 'No score'
              WHEN c.credit_score < 620 THEN 'Below 620'
              WHEN c.credit_score < 700 THEN '620-699'
              ELSE '700+' END AS score_band,
         -a.balance AS ead
  FROM accounts a
  JOIN customers c ON c.customer_id = a.customer_id
  WHERE a.account_type = 'Credit Card'
)
SELECT score_band,
       COUNT(*) AS accounts,
       ROUND(SUM(ead), 2) AS exposure,
       ROUND(SUM(ead * CASE score_band WHEN 'No score' THEN 0.10 WHEN 'Below 620' THEN 0.08
                                       WHEN '620-699' THEN 0.04 ELSE 0.015 END * 0.85), 2) AS expected_loss
FROM cards
GROUP BY score_band`;

export const bizDomainLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'biz-5',
    title: 'Healthcare primer: claims, codes, readmissions and quality',
    minutes: 65,
    downloads: ['patients', 'encounters'],
    objectives: [
      'Explain who the payer, provider and patient are, and how claims data differs from EHR data',
      'Tell ICD-10-CM, CPT/HCPCS and DRGs apart and say what each is used for',
      'Compute length of stay, a 30-day readmission rate, a collection rate and a HEDIS-style rate in SQL, and state their limitations',
      'Describe HRRP, HEDIS, Star Ratings and value-based care at the level an analyst interview expects',
      'Apply HIPAA basics (PHI, minimum necessary, de-identification) to everyday analyst work',
    ],
    body: `
## The three parties

US healthcare money and data flow between three parties:

| Party | Who | Examples of analyst employers |
|---|---|---|
| **Provider** | delivers care | hospital systems, physician groups, clinics, labs (e.g. the big academic and community systems in Chicago, Austin and LA) |
| **Payer** | pays for care | commercial insurers, Medicare (federal, mostly 65+), Medicaid (state + federal, low income), Medicare Advantage plans run by private insurers |
| **Patient / member** | receives care | the same person is a "patient" to a provider and a "member" to a payer |

Plus a ring of others: pharmacy benefit managers, health IT vendors, consultancies, digital health startups, and government (CMS, the Centers for Medicare & Medicaid Services, is the single biggest payer and rule-setter).

**Payer mix** is the share of a provider's patients (or revenue) by payer type. It matters because payers pay very different amounts for the same service. In our data, \`patients.insurance_type\` is the payer type.

## Two kinds of data: claims vs EHR

| | **Claims data** | **EHR (clinical) data** |
|---|---|---|
| What it is | bills sent from provider to payer | the medical record: notes, vitals, labs, meds, orders |
| Who has it | payers have claims from *every* provider a member visits; providers have their own | each provider has only its own patients' records |
| Strengths | standardized codes, complete for paid services, great for cost and utilization | clinical detail (lab values, blood pressure), near real time |
| Weaknesses | lag (weeks to months), no lab results, coding reflects billing incentives | messy, free text, varies by site, misses care elsewhere |
| Standards you'll hear | 837 claim, 835 remittance (payment) files; UB-04 (institutional) and CMS-1500 (professional) forms | HL7, FHIR APIs |

> **Interview tip:** "Would you use claims or EHR data to measure diabetes control?" Claims tell you an HbA1c test was *billed*; only the EHR (or lab feed) tells you the *result*. Many quality programs use both ("hybrid" measures).

**Claims lag** is a classic trap: the most recent months always look cheap because claims haven't arrived yet (actuaries call the gap IBNR, incurred but not reported). Never compare the last 2–3 months of claims to earlier months without adjusting or waiting.

## The code sets

| Code set | Describes | Example | Maintained by |
|---|---|---|---|
| **ICD-10-CM** | diagnoses (*why* the patient was seen) | E11.9 type 2 diabetes without complications | CDC's National Center for Health Statistics (US version of WHO's ICD-10) |
| **ICD-10-PCS** | inpatient hospital procedures | a hip replacement on the inpatient claim | CMS |
| **CPT** (= HCPCS Level I) | procedures and services (*what* was done), mostly professional and outpatient | 99213 is an established-patient office visit | American Medical Association |
| **HCPCS Level II** | supplies, drugs, equipment, ambulance and services not in CPT | J-codes for injectable drugs | CMS |
| **DRG** (MS-DRG for Medicare) | groups a whole inpatient stay for payment, based on diagnoses, procedures and complications | heart failure with or without major complications falls into different DRGs | CMS (other groupers, such as APR-DRG, are used by some payers) |

Our \`encounters.diagnosis_code\` holds ICD-10 codes (I50.9 heart failure, J18.9 pneumonia…). Real claims carry several diagnosis codes per encounter (a principal one plus secondary ones) and many procedure lines.

> **On the job:** codes change every year (new ICD-10-CM codes each October, new CPT codes each January). Any analysis that filters on a list of codes needs a maintained **value set**, not codes typed from memory.

## Encounters, length of stay and readmissions

An **encounter** is one interaction: an office visit, a telehealth call, an ED visit, an inpatient stay. For inpatient stays, **length of stay (LOS)** = discharge date − admission date, and **ALOS** is its average. LOS drives cost and bed capacity, so hospitals watch it daily.

A **30-day readmission** is a new inpatient admission within 30 days of discharge from an earlier ("index") stay. Our data has a ready-made flag, \`readmitted_30d\`, only on Inpatient rows (see the Datasets page), so the flag rate is easy:

\`\`\`sql
SELECT ROUND(100.0 * AVG(readmitted_30d), 1) AS readmit_rate_pct
FROM encounters
WHERE encounter_type = 'Inpatient';   -- 17.0
\`\`\`

The denominator is **index inpatient stays**, not all encounters (dividing by all 3,000 encounters would give about 2%, a very common mistake).

In real jobs you often **derive** readmissions from dates instead. Practice question p2 does that and gets a very different number (8 readmissions instead of 62) because in our synthetic data the flag was generated independently of the visit dates. In real life a gap like that would send you straight to whoever owns the flag: which definition, which data, which exclusions?

### What CMS actually measures (HRRP)

The **Hospital Readmissions Reduction Program (HRRP)** reduces Medicare payments to hospitals whose readmissions are higher than expected, for a short list of conditions and procedures (historically heart attack, heart failure, pneumonia, COPD, CABG surgery and elective hip/knee replacement). Its measures are **risk-adjusted** (sicker patients are expected to readmit more), count **unplanned** readmissions to *any* hospital, exclude things like planned readmissions and transfers, and are calculated by CMS from Medicare claims. Penalty caps, conditions and specifications are set by rule and can change: check the HRRP pages on **cms.gov** before quoting details.

So "our readmission rate" in a hospital usually means an **internal, unadjusted approximation** used to manage, while the CMS number arrives later and is adjusted. Say which one you mean.

## Revenue cycle in one minute

Charge → claim → payer adjudication → **paid, partially paid, or denied** → appeal or write-off. Terms you'll hear:

- **Gross charges**: the list price (\`total_charge\`). Almost nobody pays it.
- **Contractual adjustment**: the discount the payer's contract requires.
- **Collection rate**: payments ÷ charges (gross) or payments ÷ expected (net) payments after contractual adjustments. Net collection rate is the one revenue cycle teams target; ours is a gross rate because we have no contract data.
- **Denial rate**: denied claims ÷ submitted claims. Denials carry reason codes (CARCs) that analysts group into fixable buckets (eligibility, authorization, coding, timely filing).
- **A/R days**: how long money owed sits uncollected.

In our data, \`paid_amount\` NULL means the claim is still pending. Exclude pending claims *and their charges* from a collection rate, otherwise you count unpaid bills as zero payments (practice p3).

## Quality measures and value-based care

- **HEDIS** (from NCQA) is the measure set health plans report: screening, chronic care, utilization and follow-up measures. Each has a precise spec: an eligible population (**denominator**), what counts as meeting the measure (**numerator**), **exclusions**, a measurement year and allowed code value sets. Specs are revised every year, so the official NCQA spec is the only source of truth.
- **CMS Star Ratings** rate Medicare Advantage and Part D plans from 1 to 5 stars using HEDIS, patient surveys (CAHPS) and other data; higher stars bring quality bonus payments, so plans invest heavily in "Stars analytics". (Hospitals have separate star ratings on CMS Care Compare.)
- **Value-based care** pays for outcomes and cost, not volume: accountable care organizations (ACOs) sharing savings with Medicare, bundled payments for an episode such as a joint replacement, capitation (a fixed amount per member per month, PMPM). Analysts measure attributed populations, cost PMPM, quality gaps and risk scores.

A HEDIS-*style* rate in SQL (quiz q3 asks you to write it) looks like this pattern: build the denominator set, then flag who meets the numerator.

\`\`\`sql
WITH denom AS (          -- who is eligible
  SELECT DISTINCT patient_id FROM encounters
  WHERE diagnosis_code = 'E11.9' AND encounter_date BETWEEN '2025-01-01' AND '2025-12-31'
)
SELECT COUNT(*) AS denominator, ... AS numerator
FROM denom;
\`\`\`

## Epic, Clarity and Caboodle (concept level)

Many large US health systems run **Epic** as their EHR. As commonly described:

- **Chronicles**: the live operational database clinicians use. Analysts don't query it directly.
- **Clarity**: a relational reporting database extracted from Chronicles (typically refreshed nightly), queried with SQL. Thousands of tables; knowing the key ones (patients, encounters, orders, results, billing) is valued in job postings.
- **Caboodle**: a dimensional data warehouse (star schemas) built from Clarity and other sources, closer to what you built in Power BI.
- Self-service tools (such as SlicerDicer) and the Cogito analytics umbrella sit on top.

Architecture details vary by organization and Epic's documentation is behind its customer login, so treat this as vocabulary, not a spec. Other EHRs (Oracle Health, formerly Cerner; MEDITECH) have their own equivalents. Epic certifications are usually sponsored by an employer.

## HIPAA for analysts

- **PHI** is individually identifiable health information held by a **covered entity** (providers who bill electronically, health plans, clearinghouses) or their **business associates** (vendors working for them).
- The **minimum necessary** standard: use only the PHI you need. Don't pull names into a dataset that only needs counts.
- **De-identification** (HHS guidance): **Safe Harbor** removes 18 identifier types, including names, geography smaller than a state (the first 3 ZIP digits are allowed for areas over 20,000 people), all date elements except the year, ages over 89, phone numbers, emails, SSNs, medical record numbers, account numbers, device IDs, IP addresses and full-face photos; or **Expert Determination**, where a qualified expert certifies that the re-identification risk is very small. A **limited data set** keeps some dates and geography but needs a data use agreement.
- Never paste PHI into an AI tool your organization hasn't approved (see the AI lesson in this module).

The official explanations are on **hhs.gov/hipaa**; your compliance office has the final word for your organization.

## Typical analyst questions in a health system

- "Why did ALOS for heart failure go up last quarter?" (case mix, discharge delays, a new unit)
- "Which clinics have the most no-shows, and does reminder texting help?"
- "What is our denial rate by payer and reason, and which denials are preventable?"
- "Are we closing care gaps for diabetic members before the measurement year ends?" (payer)
- "What is ED boarding time by hour of day?" (operations)

## Common mistakes

- Using all encounters as the denominator for an inpatient metric.
- Comparing recent claims months without allowing for claims lag.
- Calling an unadjusted internal readmission rate "our CMS readmission rate".
- Treating pending or denied claims as zero payments.
- Joining on patient name or birthdate instead of a proper ID (and pulling PHI you didn't need).
`,
    resources: [
      site('CMS (Centers for Medicare & Medicaid Services)', 'https://www.cms.gov/', 'Official source for HRRP, Star Ratings, MS-DRGs and coding updates; search the site for each program'),
      site('NCQA: HEDIS', 'https://www.ncqa.org/hedis/', 'What HEDIS is and how measures are specified (full specs are licensed)'),
      site('HHS: HIPAA for professionals', 'https://www.hhs.gov/hipaa/index.html', 'Privacy Rule, Security Rule and the de-identification guidance'),
      yt('healthcare data analytics claims data vs EHR data explained', 'Claims vs EHR data'),
    ],
    practice: [
      {
        id: 'biz-5-p1', type: 'sql', concept: 'readmission-rate',
        prompt: 'Using the `readmitted_30d` flag, compute the 30-day readmission rate of **inpatient** stays by payer type. Exclude patients with unknown (NULL) insurance. Return `insurance_type`, `index_stays` (number of inpatient encounters), `readmissions` (sum of the flag) and `readmit_rate_pct` (100 × readmissions / index_stays, rounded to 1 decimal).',
        starter: 'SELECT p.insurance_type,\n       \nFROM encounters e\nJOIN patients p ON p.patient_id = e.patient_id\nWHERE ',
        solution: `SELECT p.insurance_type, COUNT(*) AS index_stays, SUM(e.readmitted_30d) AS readmissions,
       ROUND(100.0 * SUM(e.readmitted_30d) / COUNT(*), 1) AS readmit_rate_pct
FROM encounters e JOIN patients p ON p.patient_id = e.patient_id
WHERE e.encounter_type = 'Inpatient' AND p.insurance_type IS NOT NULL
GROUP BY p.insurance_type`,
        hint: "Filter `encounter_type = 'Inpatient'` so the denominator is index stays; use 100.0 to avoid integer division.",
        explanation: 'Medicaid has the highest rate in our data (21.0%) and Commercial the lowest (14.7%). On the job you would not rank hospitals or payers on these raw rates: Medicaid and Medicare populations differ in age and illness, which is why CMS **risk-adjusts**. With 45–143 stays per group, the intervals are also wide (see the confidence-interval lessons).',
      },
      {
        id: 'biz-5-p2', type: 'sql', concept: 'readmission-derived',
        prompt: `Derive readmissions from dates instead of the flag. For each **inpatient** stay, discharge date = \`date(encounter_date, '+' || length_of_stay || ' days')\`. A stay counts as readmitted if the **same patient** has a **different inpatient** encounter whose \`encounter_date\` is **after** the discharge date and **no more than 30 days** after it. Return one row: \`index_stays\`, \`readmissions\`, \`readmit_rate_pct\` (rounded to 2 decimals).`,
        starter: `WITH stays AS (
  SELECT encounter_id, patient_id, encounter_date AS admit_date,
         date(encounter_date, '+' || length_of_stay || ' days') AS discharge_date
  FROM encounters
  WHERE encounter_type = 'Inpatient'
)
SELECT ...
FROM stays s`,
        solution: DERIVED_READMIT,
        hint: 'Use `EXISTS (SELECT 1 FROM stays r WHERE r.patient_id = s.patient_id AND r.encounter_id <> s.encounter_id AND r.admit_date > s.discharge_date AND r.admit_date <= date(s.discharge_date, \'+30 days\'))`. EXISTS returns 1 or 0, so you can SUM it.',
        explanation: `Result: 364 index stays, 8 readmissions, 2.20%, far from the flag's 17.0%. In our synthetic data the flag was generated independently of the dates, but the lesson is real: two "readmission rates" from the same warehouse can disagree because of definitions. Questions to ask: does a readmission to *another* hospital count (we can't see those; CMS can, from claims)? Are planned readmissions excluded? What about stays discharged in the last 30 days of the data, which haven't had a full 30 days to be readmitted (a **run-out** problem)? Document your definition next to the number.`,
      },
      {
        id: 'biz-5-p3', type: 'sql', concept: 'collection-rate',
        prompt: 'Compute the gross **collection rate** by payer type for **adjudicated** claims only (exclude encounters where `paid_amount` is NULL, which are pending). Show NULL insurance as `\'Unknown\'`. Return `payer`, `claims` (count), `collection_rate_pct` (100 × total paid / total charges of those same claims, rounded to 1 decimal).',
        solution: `SELECT COALESCE(p.insurance_type, 'Unknown') AS payer, COUNT(*) AS claims,
       ROUND(100.0 * SUM(e.paid_amount) / SUM(e.total_charge), 1) AS collection_rate_pct
FROM encounters e JOIN patients p ON p.patient_id = e.patient_id
WHERE e.paid_amount IS NOT NULL
GROUP BY COALESCE(p.insurance_type, 'Unknown')`,
        hint: 'Filter `paid_amount IS NOT NULL` in WHERE so pending claims leave both the numerator and the denominator.',
        explanation: 'Commercial collects the most per dollar charged and Self-pay the least, which is why **payer mix** shifts revenue even when volume is flat. If you had kept pending claims, their charges would sit in the denominator with no payment and every rate would look worse. Real revenue cycle teams also track the **net** collection rate (against contractually expected payment), which needs contract data we don\'t have.',
      },
      {
        id: 'biz-5-p4', type: 'mcq', concept: 'code-sets',
        prompt: 'A patient with type 2 diabetes has an established-patient office visit and gets an HbA1c lab test. Which pairing correctly describes how the professional claim records this?',
        choices: [
          'ICD-10-CM code for the diagnosis (why); CPT codes for the visit and the lab test (what was done)',
          'CPT code for the diagnosis; ICD-10-CM codes for the visit and the test',
          'A DRG for the visit; HCPCS Level II for the diagnosis',
          'ICD-10-PCS for everything, because it is the newest code set',
        ],
        answer: 0,
        explanation: 'ICD-10-CM answers *why* (diagnosis); CPT (HCPCS Level I) answers *what* for professional and outpatient services. DRGs group **inpatient stays** for payment, not office visits. HCPCS Level II covers supplies, drugs and services not in CPT, not diagnoses. ICD-10-PCS is for **inpatient hospital procedures** only.',
      },
      {
        id: 'biz-5-p5', type: 'multi', concept: 'hipaa-deidentification',
        prompt: 'You are preparing an extract for a research partner under the HIPAA **Safe Harbor** method. Which fields must be removed or generalized? Select all that apply.',
        choices: [
          'Full admission date (2025-03-14)',
          'Five-digit ZIP code',
          'Medical record number',
          'ICD-10 diagnosis code',
          'Age of a 93-year-old patient (as 93)',
          'Year of admission (2025)',
        ],
        answers: [0, 1, 2, 4],
        explanation: 'Safe Harbor removes all date elements except the **year** (so the year of admission may stay), geography smaller than a state (at most the first 3 ZIP digits, and only for areas over 20,000 people), record numbers such as the MRN, and ages over 89 (group them as 90+). Diagnosis codes are not among the 18 identifiers, though rare diagnoses can still raise re-identification risk, which is one reason Expert Determination exists.',
      },
    ],
    quiz: [
      {
        id: 'biz-5-q1', type: 'sql', concept: 'length-of-stay',
        prompt: 'Average length of stay (ALOS) by diagnosis for **inpatient** encounters. Return `diagnosis`, `stays` (count) and `alos` (average `length_of_stay`, rounded to 2 decimals), sorted by `alos` descending.',
        solution: `SELECT diagnosis, COUNT(*) AS stays, ROUND(AVG(length_of_stay), 2) AS alos
FROM encounters
WHERE encounter_type = 'Inpatient'
GROUP BY diagnosis
ORDER BY alos DESC`,
        orderMatters: true,
        explanation: 'Filtering to Inpatient matters: every other encounter type has LOS 0 and would drag the averages down. In our data ALOS ranges only from about 4.5 to 5.5 days because LOS was generated uniformly; in real data heart failure and pneumonia stays are compared against the expected LOS for their DRG (the "geometric mean LOS" CMS publishes).',
      },
      {
        id: 'biz-5-q2', type: 'sql', concept: 'claims-pending',
        prompt: 'Revenue cycle wants to know how many claims are still pending by encounter type. Return `encounter_type`, `encounters` (count), `pending` (encounters with NULL `paid_amount`) and `pending_pct` (100 × pending / encounters, rounded to 1 decimal).',
        solution: `SELECT encounter_type, COUNT(*) AS encounters,
       SUM(CASE WHEN paid_amount IS NULL THEN 1 ELSE 0 END) AS pending,
       ROUND(100.0 * SUM(CASE WHEN paid_amount IS NULL THEN 1 ELSE 0 END) / COUNT(*), 1) AS pending_pct
FROM encounters
GROUP BY encounter_type`,
        explanation: 'About 4–6% of claims are pending in each type. On the job you would add **age** (days since the encounter), because a claim pending for 10 days is normal and one pending for 120 days is likely denied or lost and needs follow-up.',
      },
      {
        id: 'biz-5-q3', type: 'sql', concept: 'quality-measure',
        prompt: `Compute a HEDIS-**style** measure (not an official NCQA spec). **Denominator:** distinct patients with at least one encounter coded \`E11.9\` (type 2 diabetes) dated in 2025. **Numerator:** denominator patients with **2 or more** Outpatient or Telehealth encounters (any diagnosis) dated in 2025. Return one row: \`denominator\`, \`numerator\`, \`rate_pct\` (rounded to 1 decimal).`,
        solution: `WITH denom AS (
  SELECT DISTINCT patient_id FROM encounters
  WHERE diagnosis_code = 'E11.9' AND encounter_date BETWEEN '2025-01-01' AND '2025-12-31'
), visits AS (
  SELECT d.patient_id,
         (SELECT COUNT(*) FROM encounters e
          WHERE e.patient_id = d.patient_id
            AND e.encounter_type IN ('Outpatient', 'Telehealth')
            AND e.encounter_date BETWEEN '2025-01-01' AND '2025-12-31') AS n_visits
  FROM denom d
)
SELECT COUNT(*) AS denominator,
       SUM(CASE WHEN n_visits >= 2 THEN 1 ELSE 0 END) AS numerator,
       ROUND(100.0 * SUM(CASE WHEN n_visits >= 2 THEN 1 ELSE 0 END) / COUNT(*), 1) AS rate_pct
FROM visits`,
        hint: 'Build the denominator as a CTE of DISTINCT patient_ids, then count each patient\'s 2025 Outpatient/Telehealth visits with a correlated subquery or a LEFT JOIN + GROUP BY.',
        explanation: 'Result: 141 patients, 113 meet the numerator, 80.1%. Real HEDIS measures add continuous-enrollment rules, exclusions (e.g. hospice), specific value sets and age ranges. The pattern you just wrote (eligible population → numerator flag → rate) is the core of every "care gap" report; the patients *not* in the numerator are the outreach list.',
      },
      {
        id: 'biz-5-q4', type: 'mcq', concept: 'claims-vs-ehr',
        prompt: 'A health plan (payer) wants to know how much its members spent on ED visits at **all** hospitals last year. Which data source fits best?',
        choices: [
          'Its own claims data',
          'One partner hospital\'s Epic Clarity database',
          'A member satisfaction survey',
          'HL7 lab result feeds',
        ],
        answer: 0,
        explanation: 'A payer receives a claim from every provider its members use, so claims are the complete source for cost and utilization (allowing for claims lag). A single hospital\'s EHR misses visits elsewhere; surveys are self-reported and incomplete; lab feeds carry results, not ED costs.',
      },
      {
        id: 'biz-5-q5', type: 'mcq', concept: 'hrrp',
        prompt: 'Your CFO asks why the hospital\'s internally computed heart-failure readmission rate (19%) differs from the figure in CMS\'s Hospital Readmissions Reduction Program report. Which explanation is **most** likely?',
        choices: [
          'CMS\'s measure is risk-adjusted, uses Medicare claims (including readmissions to other hospitals), excludes planned readmissions and covers a different time period',
          'CMS counts every encounter type, including outpatient visits, as a readmission',
          'CMS uses a 90-day window for all conditions',
          'The internal number must be wrong, because CMS and hospitals use identical definitions',
        ],
        answer: 0,
        explanation: 'The HRRP measures are risk-adjusted, built from Medicare claims (so they see readmissions to any hospital), apply exclusions and use multi-year periods. Outpatient visits are not readmissions; the standard HRRP window is 30 days; and internal and CMS definitions are routinely different, which is why you label which one you report.',
      },
      {
        id: 'biz-5-q6', type: 'multi', concept: 'value-based-care',
        prompt: 'Which statements about quality programs and value-based care are accurate? Select all that apply.',
        choices: [
          'HEDIS measures are maintained by NCQA and reported mainly by health plans',
          'CMS Star Ratings for Medicare Advantage plans affect bonus payments, so plans invest in closing care gaps',
          'Under capitation, a provider is paid a fixed amount per member per month regardless of how many services are delivered',
          'Value-based contracts pay more when a provider bills more procedures',
          'HEDIS specifications are fixed and never change, so last year\'s SQL can be reused unchanged',
        ],
        answers: [0, 1, 2],
        explanation: 'NCQA owns HEDIS; Stars drive quality bonus payments; capitation is a fixed per-member payment that rewards keeping people healthy. Paying more for more procedures is **fee-for-service**, the model value-based care tries to move away from. HEDIS specs are revised every measurement year, so measure code must be reviewed against the current spec.',
      },
      {
        id: 'biz-5-q7', type: 'mcq', concept: 'epic-data',
        prompt: 'A job posting at a hospital system asks for "experience with Epic Clarity". What would you be doing?',
        choices: [
          'Writing SQL against a relational reporting database extracted from Epic\'s operational system, typically refreshed daily',
          'Entering clinical notes into the live medical record',
          'Configuring payer contracts in a claims adjudication system',
          'Building star schemas that already sit in Epic\'s dimensional warehouse, with no SQL',
        ],
        answer: 0,
        explanation: 'Clarity is the SQL reporting database extracted from Chronicles (the live system clinicians use). Clinical documentation happens in the live EHR; claims adjudication is a payer function; Caboodle is the dimensional warehouse (and working with it still involves SQL).',
      },
      {
        id: 'biz-5-q8', type: 'mcq', concept: 'hipaa-minimum-necessary',
        prompt: 'A clinic manager asks you for "no-show counts by clinic and month". You have access to a table with patient names, MRNs, appointment dates and clinic. What should you deliver?',
        choices: [
          'Aggregated counts by clinic and month, with no patient-level identifiers',
          'The full patient-level table so the manager can check your counts',
          'The table with names removed but MRNs kept, emailed as an attachment',
          'Nothing; analysts may never use PHI',
        ],
        answer: 0,
        explanation: 'HIPAA\'s **minimum necessary** standard: use and share only what the purpose needs, which here is aggregate counts. Sharing the patient-level table exceeds the need; an MRN is still an identifier. Analysts at covered entities do use PHI for operations, within policy and access controls.',
      },
    ],
    takeaways: [
      'Payers pay, providers deliver care; claims show what was billed across all providers, EHR data shows clinical detail at one provider.',
      'ICD-10-CM = diagnosis (why), CPT/HCPCS = service (what), DRG = payment group for an inpatient stay.',
      'Every healthcare rate needs an explicit denominator, window and exclusions; internal readmission rates are not CMS\'s risk-adjusted HRRP measures.',
      'HIPAA: minimum necessary, and Safe Harbor de-identification removes 18 identifier types, including all date parts except the year.',
    ],
    tips: [
      'Before a healthcare interview, look up the employer: provider or payer, which EHR they use (job posts often say), and whether they are in ACOs or Medicare Advantage. Then use their vocabulary.',
      'Keep a one-page glossary of the code sets and quality programs from this lesson; interviewers often test terms in passing.',
    ],
    reflection: 'Explain to a non-healthcare friend why a hospital\'s own readmission rate and CMS\'s number can differ, and how you would compute an internal 30-day readmission rate from encounter data.',
  },
  // ------------------------------------------------------------------
  {
    id: 'biz-6',
    title: 'Finance primer: banking P&L, credit risk, fraud/AML and controls',
    minutes: 65,
    downloads: ['customers', 'accounts', 'transactions'],
    objectives: [
      'Explain how a bank makes money (net interest margin, fee income) and loses it (provisions, charge-offs, fraud)',
      'Use PD, LGD, EAD, delinquency buckets and vintage analysis to talk about credit risk',
      'Measure fraud rates and alert performance (precision, false positive rate, recall) in SQL',
      'Describe AML, SARs, SOX, SR 11-7 and BCBS 239 at the level an analyst interview expects',
      'Contrast how fintechs and traditional banks earn revenue and use data',
    ],
    body: `
## How a bank makes money

A bank borrows cheaply (deposits) and lends at higher rates (cards, mortgages, auto, business loans).

| Line | What it is |
|---|---|
| **Net interest income (NII)** | interest earned on loans and securities − interest paid on deposits and borrowings |
| **Net interest margin (NIM)** | NII ÷ average earning assets. A NIM of 3% means each $100 of loans and securities earns $3 net per year |
| **Non-interest (fee) income** | card interchange, account and overdraft fees, wealth management, mortgage servicing |
| **Provision for credit losses** | money set aside for loans expected to go bad. Under the US CECL standard, banks estimate **lifetime expected losses** when a loan is made |
| **Net charge-offs** | loans written off as uncollectable, minus later recoveries. US regulatory policy generally has banks charge off credit cards at 180 days past due and closed-end installment loans at 120 days (check the FFIEC retail classification policy for specifics) |
| **Efficiency ratio** | non-interest expense ÷ revenue; lower is better |

> **Interview tip:** if rates rise, NIM can go up (loan yields reset) or down (deposit costs catch up). Saying "it depends on how quickly assets and deposits reprice" shows you understand the P&L.

## Credit risk vocabulary

- **PD**, probability of default: chance a borrower defaults within a horizon (often 12 months).
- **LGD**, loss given default: share of the exposure lost after recoveries (collateral makes it lower: mortgages have much lower LGD than unsecured cards).
- **EAD**, exposure at default: how much is owed when default happens. For a credit card this includes part of the **unused** credit line, because people draw down before defaulting.
- **Expected loss = PD × LGD × EAD.** Example: PD 2%, LGD 60%, EAD $50,000 → $600.
- **Delinquency buckets**: current, 1–29, 30–59, 60–89, 90+ days past due (DPD). **Roll rates** are the share of balances moving to the next bucket each month; they forecast charge-offs.
- **Vintage analysis**: group loans by origination month (the vintage) and plot cumulative losses by **months on book**. If the 2025 Q2 vintage is losing faster than older vintages at the same age, underwriting changed or the customer mix shifted. It is cohort analysis (as in the retention lessons) applied to credit.

Our data has no due dates, so we can't compute real delinquency. We can compute **exposure** (card balances owed) and an **expected loss** with assumed PDs, as in practice p3:

\`\`\`sql
${EXPECTED_LOSS}
\`\`\`

> **On the job:** credit risk analysts at banks (and at card issuers in Chicago and fintechs in Austin and LA) build these tables monthly: balances by risk band, delinquency rates, roll rates, vintage curves, and charge-off forecasts that feed the provision.

## Fraud vs AML

| | **Fraud** | **Anti-money laundering (AML)** |
|---|---|---|
| Who is harmed | the bank or the customer loses money (stolen cards, account takeover, scams) | the financial system: criminals move illicit money through the bank |
| Detection | real-time scoring and rules that block or challenge transactions | transaction monitoring rules and models that create **alerts** for investigators |
| Output | blocked transactions, chargebacks, losses | investigation cases; when warranted, a **Suspicious Activity Report (SAR)** filed with FinCEN |
| Key law | card network rules, consumer protection (Reg E/Reg Z) | the Bank Secrecy Act (BSA) and its regulations |

SAR concepts worth knowing: banks file SARs with **FinCEN** for suspicious activity above set thresholds, generally within a set number of days after detection, and must **not** tell the customer a SAR was filed (no "tipping off"). Large cash transactions (over $10,000) trigger a separate Currency Transaction Report. Thresholds and deadlines are in the regulations; check **fincen.gov** rather than quoting from memory.

### Measuring alerts

Fraud and AML teams live on these metrics (the same confusion matrix as in the statistics lessons):

- **Fraud rate** by count (fraud transactions ÷ transactions) and by **value** (fraud $ ÷ spend $, often in basis points). Our data: 62 of 5,029 spend transactions, about 1.23% by count.
- **Alert precision** (true positive rate of alerts) = confirmed fraud alerts ÷ alerts.
- **False positive rate**, as AML teams use the term, usually means the share of alerts that turn out *not* suspicious (= 1 − precision). Note this is **not** the statistician's FPR (false positives ÷ all negatives). Ask which one someone means.
- **Detection rate (recall)** = fraud caught ÷ all fraud.

Transaction monitoring programs are widely reported to generate mostly false positives, which is why "reduce false positives without missing true cases" is a constant analytics project. Practice p2 evaluates a simple rule on our data.

## Data governance and controls

Banks are heavily regulated, so analysts work inside controls:

- **SOX** (Sarbanes-Oxley Act, 2002) requires public companies to maintain and test internal controls over financial reporting. If your report feeds the financial statements, expect documented logic, access controls, reconciliations and sign-offs.
- **Model risk management (SR 11-7)**: Federal Reserve / OCC guidance (2011) defining a "model" broadly, and requiring sound development, independent **validation**, ongoing monitoring and governance (a model inventory). An Excel tool that estimates losses can count as a model. Supervisory guidance gets revised, so check the current version on **federalreserve.gov** or **occ.gov**.
- **BCBS 239**: Basel Committee principles (2013) for risk data aggregation and reporting at large banks: accuracy, completeness, timeliness, adaptability, clear data ownership and lineage. In practice it means data dictionaries, lineage, reconciliation and data quality checks.
- **Fair lending**: credit decisions must not discriminate on protected characteristics (ECOA/Reg B), and applicants who are denied must get specific reasons (adverse action notices). This matters a lot for AI underwriting (see the next-but-one lesson).

## Regulatory reporting

Banks file standardized reports: the **Call Report** (FFIEC; balance sheet, income, loan quality), holding-company reports to the Federal Reserve (FR Y-9C), stress-testing data for the largest banks (FR Y-14), and HMDA mortgage data to the CFPB. Analysts in "regulatory reporting" teams reconcile these numbers to the general ledger every quarter. Accuracy and an audit trail beat cleverness.

## Fintechs are different (and similar)

- Many fintechs are not banks: they partner with a chartered bank (banking-as-a-service) for deposits and cards. Revenue often comes from **interchange** on debit cards (smaller partner banks are exempt from the debit interchange cap that applies to large banks), lending, subscriptions or payments fees.
- Their analytics look like **product analytics** (funnels, activation, retention, A/B tests) plus credit and fraud risk, often with faster iteration and less legacy infrastructure.
- Regulation still reaches them through bank partners and consumer protection law (CFPB), so controls matter there too.

## Typical analyst questions in finance

- "Which merchant categories drive our fraud losses, and what would a new rule cost in false declines?"
- "Is the newest card vintage performing worse than prior vintages at the same months on book?"
- "Why did deposit balances fall in Q3?" (rate-seeking customers, seasonality, one large client)
- "Reconcile this report to the general ledger before it goes to the regulator."

## Common mistakes

- Mixing up count-based and value-based fraud rates.
- Using the statistical FPR when the AML team means "share of alerts that were not productive" (or vice versa).
- Comparing loss rates of young and old vintages without aligning **months on book**.
- Changing a governed report's logic without the change-control process.
`,
    resources: [
      site('Federal Reserve: supervision and regulation', 'https://www.federalreserve.gov/supervisionreg.htm', 'SR letters (including model risk management guidance) and stress testing'),
      site('FinCEN', 'https://www.fincen.gov/', 'Bank Secrecy Act, SAR and CTR requirements'),
      site('FFIEC', 'https://www.ffiec.gov/', 'Call Reports and interagency policies; the BSA/AML examination manual'),
      yt('bank net interest margin explained credit risk PD LGD EAD', 'NIM and PD/LGD/EAD'),
    ],
    practice: [
      {
        id: 'biz-6-p1', type: 'sql', concept: 'fraud-rate',
        prompt: "Fraud rate by spending category. Exclude deposits (`category = 'Deposit'`). Return `category`, `txns` (count), `fraud_txns` (sum of `is_fraud`) and `fraud_rate_pct` (100 × fraud_txns / txns, rounded to 2 decimals), sorted by `fraud_rate_pct` descending.",
        solution: `SELECT category, COUNT(*) AS txns, SUM(is_fraud) AS fraud_txns,
       ROUND(100.0 * SUM(is_fraud) / COUNT(*), 2) AS fraud_rate_pct
FROM transactions
WHERE category <> 'Deposit'
GROUP BY category
ORDER BY fraud_rate_pct DESC`,
        orderMatters: true,
        explanation: 'Entertainment (1.99%) and Dining (1.58%) lead by count; Healthcare is lowest (0.54%). With 4–15 fraud cases per category these differences are noisy (a chi-square test from the statistics track would be the next step). Fraud teams would also look at the rate by **value**, because a few large fraudulent travel bookings can matter more than many small ones.',
      },
      {
        id: 'biz-6-p2', type: 'sql', concept: 'alert-precision',
        prompt: 'A proposed fraud rule raises an **alert** on any spend transaction of **$1,000 or more** (`amount <= -1000`). On non-deposit transactions, return one row: `alerts`, `true_positives` (alerts where `is_fraud = 1`), `precision_pct` (100 × true_positives / alerts) and `recall_pct` (100 × true_positives / all fraud transactions), both rounded to 1 decimal.',
        solution: `SELECT SUM(CASE WHEN amount <= -1000 THEN 1 ELSE 0 END) AS alerts,
       SUM(CASE WHEN amount <= -1000 AND is_fraud = 1 THEN 1 ELSE 0 END) AS true_positives,
       ROUND(100.0 * SUM(CASE WHEN amount <= -1000 AND is_fraud = 1 THEN 1 ELSE 0 END)
             / SUM(CASE WHEN amount <= -1000 THEN 1 ELSE 0 END), 1) AS precision_pct,
       ROUND(100.0 * SUM(CASE WHEN amount <= -1000 AND is_fraud = 1 THEN 1 ELSE 0 END)
             / SUM(is_fraud), 1) AS recall_pct
FROM transactions
WHERE category <> 'Deposit'`,
        hint: 'Spending is negative, so "$1,000 or more" is `amount <= -1000`. Use conditional SUMs for each count.',
        explanation: 'The rule fires 275 times, catches 16 frauds: precision 5.8% (so about 94% of alerts are "false positives" in AML language) and recall 25.8%. Most alerts would be legitimate travel purchases, annoying customers and investigators, while three quarters of fraud is missed. A better rule would combine amount with category, merchant, velocity or customer history, and you would report the trade-off at several thresholds.',
      },
      {
        id: 'biz-6-p3', type: 'sql', concept: 'expected-loss',
        prompt: `Expected loss on credit cards. For each \`'Credit Card'\` account, EAD = the amount owed = \`-balance\`. Assign a score band from the customer's \`credit_score\`: NULL → \`'No score'\`, below 620 → \`'Below 620'\`, 620–699 → \`'620-699'\`, 700 and above → \`'700+'\`. Assume PD = 10%, 8%, 4% and 1.5% for those bands and LGD = 85%. Return \`score_band\`, \`accounts\`, \`exposure\` (sum of EAD) and \`expected_loss\` (sum of PD × LGD × EAD), both rounded to 2 decimals.`,
        solution: EXPECTED_LOSS,
        hint: 'Compute the band and EAD in a CTE, then use a CASE on the band to pick the PD inside SUM(...).',
        explanation: 'The 700+ band holds the most exposure but the Below 620 band carries far more expected loss per dollar. Simplifications to name in an interview: real EAD for cards includes part of the unused credit line (via a credit conversion factor), PDs come from a validated model rather than assumptions, and CECL needs **lifetime** losses, not a 12-month view.',
      },
      {
        id: 'biz-6-p4', type: 'numeric', concept: 'net-interest-margin',
        prompt: 'A regional bank earned **$5.2 billion** of interest income and paid **$2.0 billion** of interest expense last year, with **$100 billion** of average earning assets. What was its net interest margin, in percent?',
        answer: 3.2, tolerance: 0.01,
        explanation: 'NIM = (5.2 − 2.0) / 100 = 3.2%. Fee income is **not** in NIM; it is non-interest income.',
      },
      {
        id: 'biz-6-p5', type: 'mcq', concept: 'delinquency',
        prompt: 'A card portfolio report shows: current 95.0%, 30–59 DPD 2.0%, 60–89 DPD 1.2%, 90+ DPD 1.8%. Last month 60% of the 60–89 balances rolled to 90+. What is the most useful next step for forecasting charge-offs?',
        choices: [
          'Track roll rates between buckets over several months and apply them to current bucket balances to project what reaches charge-off',
          'Add the 30–59 and 90+ shares (3.8%) and report that as next month\'s charge-off rate',
          'Ignore the 30–59 bucket, because only 90+ balances can ever be charged off',
          'Average the four percentages',
        ],
        answer: 0,
        explanation: 'Roll-rate (flow) models push today\'s bucket balances forward using observed transition rates, which is how many card charge-off forecasts start. Adding buckets ignores that most early-delinquent customers cure; the 30–59 bucket feeds the later buckets, so it matters for the forecast; averaging percentages has no meaning here.',
      },
    ],
    quiz: [
      {
        id: 'biz-6-q1', type: 'sql', concept: 'vintage-analysis',
        prompt: 'A simplified vintage view: group non-deposit transactions by the **year the account was opened** (`substr(open_date, 1, 4)` from `accounts`). Return `vintage_year`, `txns`, `fraud_txns` and `fraud_rate_pct` (rounded to 2 decimals), sorted by `vintage_year`.',
        solution: `SELECT substr(a.open_date, 1, 4) AS vintage_year, COUNT(*) AS txns, SUM(t.is_fraud) AS fraud_txns,
       ROUND(100.0 * SUM(t.is_fraud) / COUNT(*), 2) AS fraud_rate_pct
FROM transactions t JOIN accounts a ON a.account_id = t.account_id
WHERE t.category <> 'Deposit'
GROUP BY vintage_year
ORDER BY vintage_year`,
        orderMatters: true,
        explanation: 'Rates range from about 0.9% to 1.7% with no trend, which is expected in synthetic data. A real vintage analysis would track **losses by months on book** for each origination cohort, so that a young vintage is compared with older vintages at the same age.',
      },
      {
        id: 'biz-6-q2', type: 'sql', concept: 'fraud-value',
        prompt: 'Fraud by **value** on non-deposit transactions. Return one row: `fraud_dollars` (total fraud spend as a positive number), `spend_dollars` (total spend as a positive number), both rounded to 2 decimals, and `fraud_bps` (10000 × fraud_dollars / spend_dollars, rounded to 1 decimal).',
        solution: `SELECT ROUND(-SUM(CASE WHEN is_fraud = 1 THEN amount ELSE 0 END), 2) AS fraud_dollars,
       ROUND(-SUM(amount), 2) AS spend_dollars,
       ROUND(10000.0 * SUM(CASE WHEN is_fraud = 1 THEN amount ELSE 0 END) / SUM(amount), 1) AS fraud_bps
FROM transactions
WHERE category <> 'Deposit'`,
        explanation: 'Fraud is about 1.2% of transactions but about 434 bps (4.3%) of spend dollars, because fraudulent amounts in our data are larger. Card industry fraud is usually quoted in basis points of volume, and real portfolios run far lower than this synthetic one.',
      },
      {
        id: 'biz-6-q3', type: 'numeric', concept: 'expected-loss',
        prompt: 'A small-business loan has PD = 2%, LGD = 60% and EAD = $50,000. What is its expected loss in dollars?',
        answer: 600, tolerance: 0.5,
        explanation: 'EL = 0.02 × 0.60 × 50,000 = $600. Halving LGD (e.g. with collateral) halves EL; PD and LGD multiply.',
      },
      {
        id: 'biz-6-q4', type: 'mcq', concept: 'aml-sar',
        prompt: 'An AML investigator decides a customer\'s activity is suspicious and the bank files a SAR. The customer calls asking why their transfers were reviewed. What may the bank tell them about the SAR?',
        choices: [
          'Nothing about the SAR: disclosing that a SAR was filed is prohibited',
          'That a SAR was filed, so the customer can respond to FinCEN',
          'The SAR\'s contents but not the investigator\'s name',
          'Whatever the customer asks, because it is their data',
        ],
        answer: 0,
        explanation: 'SAR confidentiality bars disclosing a SAR or information that would reveal its existence (no "tipping off"). For analysts, this is why SAR data sits in tightly restricted systems and never goes in general dashboards.',
      },
      {
        id: 'biz-6-q5', type: 'mcq', concept: 'model-risk',
        prompt: 'You built an Excel workbook that estimates expected credit losses, and the finance team now uses it to set part of the quarterly provision. Under model risk management guidance such as SR 11-7, what should happen?',
        choices: [
          'It is likely a model: register it in the model inventory, document it, and have it independently validated and monitored',
          'Nothing, because spreadsheets are never models',
          'Email it to the regulator directly',
          'Replace it with a dashboard, because dashboards are exempt',
        ],
        answer: 0,
        explanation: 'SR 11-7 defines models broadly (quantitative methods that turn inputs into estimates), whatever the tool. Material models need documentation, effective challenge by independent validators, and ongoing monitoring. Regulators review the bank\'s model risk program; you don\'t send them files. Changing the tool does not change what the calculation does.',
      },
      {
        id: 'biz-6-q6', type: 'multi', concept: 'data-governance',
        prompt: 'A large bank is improving its risk reporting in line with BCBS 239 principles. Which practices fit? Select all that apply.',
        choices: [
          'Documenting data lineage from source systems to each risk report',
          'Reconciling report totals to the general ledger and logging breaks',
          'Assigning a data owner for each critical data element',
          'Letting each team define "exposure" differently to stay flexible',
          'Automated data quality checks with thresholds and escalation',
        ],
        answers: [0, 1, 2, 4],
        explanation: 'BCBS 239 is about accurate, complete, timely and traceable risk data: lineage, reconciliation, clear ownership and data quality controls. Inconsistent definitions of key terms are exactly what it aims to remove.',
      },
      {
        id: 'biz-6-q7', type: 'mcq', concept: 'fintech',
        prompt: 'A fintech offers a free debit card and checking account through a partner bank. Which revenue source is most typical for this model?',
        choices: [
          'Interchange fees paid by merchants\' banks when customers use the debit card',
          'Net interest margin on a large mortgage book',
          'Fees for filing SARs',
          'Charge-off recoveries',
        ],
        answer: 0,
        explanation: 'Interchange is the classic fintech debit revenue, and partner banks below the size threshold of the US debit interchange cap can earn more per swipe. A large mortgage book is a traditional bank business; SARs earn nothing; recoveries reduce losses rather than being a business model.',
      },
      {
        id: 'biz-6-q8', type: 'mcq', concept: 'alert-metrics',
        prompt: 'An AML manager says "our false positive rate is 95%". In their usage, what does that most likely mean?',
        choices: [
          '95% of alerts were closed as not suspicious after review',
          '95% of all legitimate transactions triggered an alert',
          'The model misses 95% of money laundering',
          'The model is 95% accurate',
        ],
        answer: 0,
        explanation: 'In AML operations, "false positive rate" usually means unproductive alerts ÷ alerts (1 − precision). The statistical FPR (alerts on legitimate transactions ÷ all legitimate transactions) would be tiny, because few transactions alert at all. A miss rate is about recall; accuracy is a different (and misleading) metric for rare events.',
      },
    ],
    takeaways: [
      'Banks earn NII (tracked as NIM) and fees; they lose money through provisions, charge-offs and fraud.',
      'Expected loss = PD × LGD × EAD; delinquency buckets, roll rates and vintage curves aligned by months on book track credit health.',
      'Fraud and AML are measured with the confusion matrix: rate by count and by value, alert precision, recall; "false positive rate" in AML usually means 1 − precision.',
      'Controls (SOX, SR 11-7, BCBS 239) shape analyst work: documentation, validation, lineage and reconciliation.',
    ],
    tips: [
      'For bank interviews, read the target bank\'s latest earnings release: NIM, provision and charge-off trends give you three informed things to say.',
      'When you present any fraud or alert metric, state the denominator out loud: transactions, dollars, alerts or fraud cases.',
    ],
    reflection: 'Explain PD, LGD and EAD with a credit card example, and describe how a vintage analysis would show that a new underwriting policy is working or failing.',
  },
  // ------------------------------------------------------------------
  {
    id: 'biz-7',
    title: 'Product analytics primer: events, engagement, activation and experiments',
    minutes: 60,
    downloads: ['users', 'events', 'subscriptions'],
    objectives: [
      'Design a tracking plan: event names, properties and identity',
      'Compute MAU, DAU/MAU stickiness, an L28 histogram and an activation rate in SQL',
      'Distinguish activation, retention and monetization metrics and when each matters',
      'Describe what Amplitude, Mixpanel and GA4 do and how analysts use them alongside SQL',
      'Work effectively with product managers and engineers on metric questions',
    ],
    body: `
## Event data

Product analytics runs on **events**: one row per thing a user did, with a timestamp and properties. Our \`events\` table is a tiny example (\`signup\`, \`session_start\`, \`create_project\`, \`share_project\`, \`upgrade\`, \`cancel\`). Real apps log hundreds of event types and billions of rows.

### Tracking plans

A **tracking plan** is the contract between product, engineering and analytics: which events exist, what they mean and which properties they carry.

| Event | Fired when | Properties | Source |
|---|---|---|---|
| \`project_created\` | server confirms the project was saved | project_id, template, team_id | server |
| \`project_shared\` | share link generated or invite sent | project_id, share_method, invitee_count | server |
| \`upgrade_completed\` | payment succeeded | plan, price, billing_period | server (payment system) |

Good practices:

- **One naming convention** (e.g. object_action in past tense: \`project_created\`). Mixed styles (\`CreateProject\`, \`create-project\`, \`projectCreate\`) multiply in every query.
- **Properties instead of new events**: \`project_created\` with \`template = 'kanban'\`, not a separate \`kanban_project_created\`.
- **Fire money and key outcomes from the server**: client-side events are lost to ad blockers, bad connections and app versions; revenue must reconcile with the billing system.
- **Identity**: users act anonymously before signup (an anonymous or device ID), then get a user ID. Tools stitch the two; if stitching fails, one person looks like two users and funnels break.
- **Version and owner** for every event, and QA when it ships. Most "the metric dropped" panics are tracking bugs (our data has 4 exact duplicate events, a mini version of this).

## Engagement metrics

- **DAU / WAU / MAU**: distinct users active in a day, week, month. "Active" must be defined (here: has a \`session_start\`). Opening a push notification may or may not count; decide and write it down.
- **Stickiness = average DAU ÷ MAU**: the share of the month the typical user shows up. About 0.33 ≈ 10 days a month. Daily-use social and messaging apps aim much higher than a weekly-use work tool; for B2B tools, **WAU/MAU** or weekday-only DAU often fits better.
- **L28** (popularized at Facebook): a histogram of how many of the last 28 days each user was active (L1 … L28). A "smile" with a bump at the high end means a core of power users; a curve that only declines means mostly casual use. Quiz q2 builds one.

Stickiness for September 2025 in our data:

\`\`\`sql
SELECT COUNT(DISTINCT user_id || '|' || date(event_time)) / 30.0 AS avg_dau,
       COUNT(DISTINCT user_id) AS mau
FROM events
WHERE event_name = 'session_start'
  AND event_time >= '2025-09-01' AND event_time < '2025-10-01';
-- avg_dau ≈ 30.33, mau = 304 → stickiness ≈ 10%
\`\`\`

## Activation, retention, monetization

| Stage | Question | Example metric |
|---|---|---|
| **Acquisition** | are the right people signing up? | signups by channel, cost per signup |
| **Activation** | do new users reach first value quickly? | % of signups who create a project within 7 days |
| **Engagement** | do they keep using it? | WAU, stickiness, L28 |
| **Retention** | are they still here later? | % of a signup cohort active in week 4, week 8… |
| **Monetization** | do they pay? | free-to-paid conversion, ARPU, MRR, churn |

- **Activation** events are chosen because they **predict retention** (the "aha moment"), not because they are easy to count. Analysts test candidates: users who did X in week 1, how much better did they retain? That is correlation, so the final proof is an experiment that increases X.
- **Retention** comes in flavors: N-day (active exactly on day N), unbounded/rolling (active on day N or later), and bracket (active within week N). Cohort curves that **flatten** mean the product keeps a loyal base; curves that slide to zero mean a leaky bucket (as in the cohort lessons in SQL).
- **Monetization**: conversion rate, ARPU (revenue ÷ all users), ARPPU (÷ paying users), MRR, churn and LTV. The metrics lessons earlier in this track define these in depth.

## Experimentation culture

Product teams ship changes behind **A/B tests** (the experiments lessons in the statistics track): a primary metric decided in advance, **guardrail metrics** that must not get worse (crash rate, page load, unsubscribes, revenue), a pre-computed sample size, no peeking, and a written readout. Analysts are often the ones who say "this test can't detect the effect you care about with our traffic" before launch, which saves weeks.

## Tools (concept level)

- **Amplitude** and **Mixpanel**: event analytics tools with point-and-click funnels, retention, cohorts, user paths and experiment readouts. PMs self-serve with them; analysts set up definitions, check them against SQL, and handle what the tools can't (complex joins with billing or CRM data).
- **Google Analytics 4 (GA4)**: event-based web and app analytics, strong for marketing and acquisition; it can export raw events to BigQuery, where analysts query them with SQL.
- Many companies also land events in a warehouse (Snowflake, BigQuery, Databricks) via a collection layer (e.g. Segment or the tools' own SDKs) and model them with dbt.

Features and pricing change often; each vendor's docs are the source of truth. In interviews, show that you know the concepts (funnels, cohorts, identity, event taxonomy); tool-specific skills transfer in a few weeks.

## Working with PMs and engineers

- Turn vague asks into metric definitions: "engagement went down" → which metric, which users, which dates, compared with what?
- Agree on definitions **before** the launch (activation, active user, success metric), and put them in the tracking plan.
- Engineers implement the tracking: give them a precise spec and test in staging; thank them when it works.
- Lead with the answer and the decision it implies; keep the SQL in the appendix.

Typical product analyst questions: "Why did signups drop last week?", "Which onboarding step loses the most users?", "Did the new template gallery increase activation?", "Which features do retained Team-plan users use that churned users don't?", "What should our north-star metric be?"

## Common mistakes

- Counting events instead of distinct users for DAU/MAU.
- Comparing cohorts with different amounts of elapsed time (a cohort that signed up last week can't have week-4 retention yet).
- Trusting a sudden metric change before checking for a tracking or release change.
- Treating a correlation between a feature and retention as causal.
`,
    resources: [
      site('Amplitude documentation', 'https://amplitude.com/docs', 'Event taxonomy, funnels, retention and cohorts as one major tool implements them'),
      site('Mixpanel documentation', 'https://docs.mixpanel.com/', 'Tracking plans, identity management and reports'),
      yt('product analytics DAU MAU stickiness activation retention explained', 'Product analytics metrics'),
    ],
    practice: [
      {
        id: 'biz-7-p1', type: 'sql', concept: 'mau',
        prompt: "Monthly active users (MAU) for each month of **2025**, where active = at least one `session_start` event in the month. Return `month` (`'YYYY-MM'`, from `substr(event_time, 1, 7)`) and `mau` (distinct users).",
        solution: `SELECT substr(event_time, 1, 7) AS month, COUNT(DISTINCT user_id) AS mau
FROM events
WHERE event_name = 'session_start' AND event_time >= '2025-01-01' AND event_time < '2026-01-01'
GROUP BY month`,
        hint: 'COUNT(DISTINCT user_id), not COUNT(*): MAU counts people, not events.',
        explanation: 'MAU rises from 55 in January to about 300 in September as more signup cohorts accumulate, then eases. COUNT(*) would count sessions, a very different (and inflated) number.',
      },
      {
        id: 'biz-7-p2', type: 'sql', concept: 'stickiness',
        prompt: 'Stickiness for **September 2025** (30 days), active = `session_start`. Return one row: `avg_dau` (distinct user-days in September ÷ 30, rounded to 2 decimals), `mau` (distinct users active in September) and `stickiness_pct` (100 × avg_dau / mau, rounded to 1 decimal).',
        solution: `WITH sep AS (
  SELECT user_id, date(event_time) AS d
  FROM events
  WHERE event_name = 'session_start' AND event_time >= '2025-09-01' AND event_time < '2025-10-01'
)
SELECT ROUND(COUNT(DISTINCT user_id || '|' || d) / 30.0, 2) AS avg_dau,
       COUNT(DISTINCT user_id) AS mau,
       ROUND(100.0 * COUNT(DISTINCT user_id || '|' || d) / 30.0 / COUNT(DISTINCT user_id), 1) AS stickiness_pct
FROM sep`,
        hint: 'A user-day is a distinct (user_id, date) pair; concatenating them inside COUNT(DISTINCT ...) counts the pairs.',
        explanation: 'Avg DAU ≈ 30.33, MAU = 304, stickiness ≈ 10.0%: the typical monthly user is active about 3 days a month. For a project-management tool that is low; a PM would ask whether weekly use (WAU/MAU) is the better target, and which users are the power users (the L28 histogram).',
      },
      {
        id: 'biz-7-p3', type: 'sql', concept: 'activation',
        prompt: "Activation rate: the share of all users who fired `create_project` within **7 days of signup**, meaning `date(event_time) < date(signup_date, '+7 days')`. Return one row: `signups` (all users), `activated` and `activation_rate_pct` (rounded to 1 decimal).",
        solution: `SELECT COUNT(*) AS signups,
       SUM(EXISTS (SELECT 1 FROM events e
                   WHERE e.user_id = u.user_id AND e.event_name = 'create_project'
                     AND date(e.event_time) < date(u.signup_date, '+7 days'))) AS activated,
       ROUND(100.0 * SUM(EXISTS (SELECT 1 FROM events e
                   WHERE e.user_id = u.user_id AND e.event_name = 'create_project'
                     AND date(e.event_time) < date(u.signup_date, '+7 days'))) / COUNT(*), 1) AS activation_rate_pct
FROM users u`,
        hint: 'Start from `users` (every signup is in the denominator) and use EXISTS for "did at least one create_project in the window".',
        explanation: '289 of 1,500 signups (19.3%) activate within 7 days. Starting from `users` keeps never-activated users in the denominator; starting from events would silently drop them. Users who signed up in late December 2025 still have a full 7-day window because events run into 2026.',
      },
      {
        id: 'biz-7-p4', type: 'mcq', concept: 'tracking-plan',
        prompt: 'Engineering proposes three new events: `kanbanProjectCreated`, `list_project_created` and `Create-Calendar-Project`. What should the tracking plan specify instead?',
        choices: [
          'One event, `project_created`, with a `template` property (kanban, list, calendar) and a consistent naming convention',
          'Keep all three; more events give more detail',
          'Log nothing and compute project creation from database tables later',
          'One event per user, overwritten each time',
        ],
        answer: 0,
        explanation: 'A single event with a property is easier to query, extends to new templates without new events, and a single naming convention prevents mismatched names. Three inconsistent event names fragment every funnel. Database tables can complement events but usually lack the behavioral context; overwriting events destroys history.',
      },
      {
        id: 'biz-7-p5', type: 'multi', concept: 'event-data-quality',
        prompt: 'Weekly active users dropped 18% overnight after Tuesday\'s app release. Which checks should come **before** telling leadership engagement fell? Select all that apply.',
        choices: [
          'Compare the drop by platform and app version (e.g. only the new iOS version)',
          'Check whether the `session_start` event definition or SDK changed in the release',
          'Check server-side metrics (logins, API calls) that don\'t depend on client tracking',
          'Check for duplicate or missing event loads in the pipeline that day',
          'Immediately roll back the release',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'A sudden overnight step change right after a release is often instrumentation, not behavior. Segmenting by version, checking the event spec, cross-checking with server-side data and checking the pipeline separate a tracking bug from a real drop. Rolling back is an engineering decision that should follow evidence, not precede it.',
      },
    ],
    quiz: [
      {
        id: 'biz-7-q1', type: 'sql', concept: 'activation',
        prompt: "Activation rate by acquisition channel, with the same definition as before (`create_project` with `date(event_time) < date(signup_date, '+7 days')`). Return `acquisition_channel`, `signups`, `activated` and `activation_rate_pct` (rounded to 1 decimal).",
        solution: `SELECT acquisition_channel, COUNT(*) AS signups,
       SUM(EXISTS (SELECT 1 FROM events e
                   WHERE e.user_id = u.user_id AND e.event_name = 'create_project'
                     AND date(e.event_time) < date(u.signup_date, '+7 days'))) AS activated,
       ROUND(100.0 * SUM(EXISTS (SELECT 1 FROM events e
                   WHERE e.user_id = u.user_id AND e.event_name = 'create_project'
                     AND date(e.event_time) < date(u.signup_date, '+7 days'))) / COUNT(*), 1) AS activation_rate_pct
FROM users u
GROUP BY acquisition_channel`,
        explanation: 'Referral users activate most (about 28%) and Email least (about 14%). Before shifting budget, check sample sizes, cost per activated user and longer-term retention by channel.',
      },
      {
        id: 'biz-7-q2', type: 'sql', concept: 'l28',
        prompt: "Build an L28 histogram for the 28 days **2025-12-04 to 2025-12-31** (inclusive). For each user with at least one `session_start` in the window, count their distinct active days (`date(event_time)`). Return `days_active` and `users` (number of users with that many active days), sorted by `days_active`.",
        solution: `WITH per_user AS (
  SELECT user_id, COUNT(DISTINCT date(event_time)) AS days_active
  FROM events
  WHERE event_name = 'session_start' AND date(event_time) BETWEEN '2025-12-04' AND '2025-12-31'
  GROUP BY user_id
)
SELECT days_active, COUNT(*) AS users
FROM per_user
GROUP BY days_active
ORDER BY days_active`,
        orderMatters: true,
        explanation: 'The histogram declines steadily from 80 users at 1 day to 2 users at 9 days, with no bump at the high end: no core of daily power users. For a work tool, the follow-up is whether this is weekly-cadence use (fine) or drift toward churn.',
      },
      {
        id: 'biz-7-q3', type: 'sql', concept: 'conversion',
        prompt: 'Free-to-paid conversion by device: a user converted if they have a row in `subscriptions`. Return `device`, `users`, `paid_users` and `conversion_pct` (100 × paid_users / users, rounded to 1 decimal).',
        solution: `SELECT u.device, COUNT(*) AS users, COUNT(s.user_id) AS paid_users,
       ROUND(100.0 * COUNT(s.user_id) / COUNT(*), 1) AS conversion_pct
FROM users u LEFT JOIN subscriptions s ON s.user_id = u.user_id
GROUP BY u.device`,
        hint: 'LEFT JOIN keeps users without a subscription; COUNT(s.user_id) counts only matches. (Each user has at most one subscription in our data.)',
        explanation: 'Web converts best (24.9%) vs iOS 19.8% and Android 16.2%. Don\'t use `users.current_plan` for this: 64 canceled users still show a paid plan (a known data quirk), and it says nothing about users who paid and left.',
      },
      {
        id: 'biz-7-q4', type: 'mcq', concept: 'stickiness',
        prompt: 'A B2B scheduling tool used mainly on weekdays has DAU/MAU of 0.35. The CEO compares it with a social app\'s 0.60 and calls the product "unsticky". Best response?',
        choices: [
          'For a weekday work tool, compare WAU/MAU or weekday DAU against similar B2B products; 0.35 may be healthy',
          'Agree; any product below 0.5 is failing',
          'Switch the definition of "active" to include email opens so the number rises',
          'Stickiness cannot be computed for B2B products',
        ],
        answer: 0,
        explanation: 'Stickiness benchmarks depend on the natural usage frequency of the product. A weekday tool can never reach daily-social levels. Inflating "active" to move a number destroys its meaning; and stickiness can be computed for any product.',
      },
      {
        id: 'biz-7-q5', type: 'mcq', concept: 'analytics-tools',
        prompt: 'Your company uses Amplitude for product analytics. A PM asks for the revenue impact of an onboarding change, which requires joining events with billing and CRM tables. What is the most sensible approach?',
        choices: [
          'Use the warehouse (SQL) where events, billing and CRM data can be joined, and cross-check event counts with Amplitude',
          'Only use Amplitude charts, because analysts should never use SQL when a tool exists',
          'Ask engineering to log revenue as a client-side event and trust that instead of billing',
          'Estimate revenue from the number of `upgrade` button clicks',
        ],
        answer: 0,
        explanation: 'Event tools excel at funnels and retention on events; complex joins with billing or CRM data belong in the warehouse. Client-side revenue events miss and duplicate; button clicks are not payments. Cross-checking both sources builds trust in each.',
      },
      {
        id: 'biz-7-q6', type: 'mcq', concept: 'activation-metric',
        prompt: 'A PM wants to make "user invited a teammate in week 1" the activation metric because those users retain 3× better. What should you say?',
        choices: [
          'It\'s a promising candidate, but the 3× is correlational; check it holds within channels and plans, then test whether nudging invites actually improves retention',
          'Adopt it; 3× proves inviting causes retention',
          'Reject it; activation metrics must be about revenue',
          'Use signups instead, because every user has one',
        ],
        answer: 0,
        explanation: 'Users who invite teammates may already be more committed (selection). Check the pattern across segments, then run an experiment that increases invites and see if retention follows. Activation is about first value, not revenue; signups can\'t distinguish activated users.',
      },
      {
        id: 'biz-7-q7', type: 'multi', concept: 'retention',
        prompt: 'Weekly retention curves for January and June signup cohorts: January falls to 12% by week 8 and keeps falling; June falls to 20% by week 8 and is flat from week 5. Which conclusions are reasonable? Select all that apply.',
        choices: [
          'The June cohort shows signs of a retained core (the curve flattens)',
          'Something changed between cohorts (product, onboarding, channel mix) that is worth investigating',
          'June is definitely better because of a product change; no further analysis needed',
          'Comparing week 8 for both cohorts is fair only if both have had at least 8 weeks since signup',
        ],
        answers: [0, 1, 3],
        explanation: 'A flattening curve means a stable retained base; a cohort difference prompts a look at what changed (including channel mix, seasonality). The cause is not proven by the curves alone. Cohorts must have had equal elapsed time to compare at the same week.',
      },
      {
        id: 'biz-7-q8', type: 'mcq', concept: 'tracking-plan',
        prompt: 'Finance says the analytics tool shows 4% fewer upgrades than the billing system each month. The upgrade event fires from the mobile app when the user taps "Confirm". What is the best fix?',
        choices: [
          'Fire `upgrade_completed` server-side when payment succeeds, and reconcile counts with billing regularly',
          'Multiply analytics upgrades by 1.04',
          'Treat the analytics tool as the source of truth for revenue',
          'Remove the upgrade event from tracking',
        ],
        answer: 0,
        explanation: 'Client events are lost (connectivity, ad blockers, app kills) and fire before payment succeeds. Server-side events tied to the payment system reconcile with billing. A fudge factor hides a moving error; billing, not analytics, is the revenue source of truth; removing the event loses funnel analysis.',
      },
    ],
    takeaways: [
      'A tracking plan (consistent names, properties, identity, server-side key events) decides whether product metrics can be trusted.',
      'MAU and DAU count distinct users; stickiness = avg DAU ÷ MAU; L28 shows the shape of engagement.',
      'Activation should predict retention, and is ultimately proven with experiments; retention is read from cohort curves with equal elapsed time.',
      'Amplitude/Mixpanel/GA4 handle event analysis; SQL in the warehouse handles joins with billing and CRM, and checks the tools.',
    ],
    tips: [
      'In product interviews, answer "how would you measure X?" with: goal → primary metric (with exact definition) → guardrails → segments → how you\'d test it.',
      'When a metric moves suddenly, check tracking and releases first, then the business.',
    ],
    reflection: 'Explain DAU/MAU stickiness and an L28 histogram to a PM, using the September and December numbers from our data, and say which you would watch for this product and why.',
  },
  // ------------------------------------------------------------------
  {
    id: 'biz-8',
    title: 'AI in practice across healthcare, finance and product: evidence vs hype',
    minutes: 55,
    downloads: ['encounters', 'transactions'],
    objectives: [
      'Describe real uses of AI in healthcare, finance and product, and who uses them',
      'Evaluate an AI claim by asking what was measured, against what baseline, on which population',
      'Compute baseline accuracy, precision, recall and subgroup performance in SQL to check claims',
      'Name the main risks (bias, privacy, explainability, regulation) and the official sources for each domain',
      'Explain how AI changes the analyst job and which skills become more valuable',
    ],
    body: `
## Where AI is actually used

| Domain | Use | What it does | Who measures it |
|---|---|---|---|
| Healthcare | **Ambient clinical documentation** | listens to the visit (with consent) and drafts the clinical note for the clinician to edit | operations and clinical informatics analysts: note time, after-hours EHR time, clinician burnout surveys |
| Healthcare | **Prior authorization** | payers and providers automate parts of approval requests; regulators require faster decisions and electronic APIs (see CMS's interoperability and prior authorization rule; requirements phase in over several years) | utilization management analytics |
| Healthcare | **Coding assistance** | suggests ICD-10/CPT codes from documentation for coders to confirm | revenue cycle: coder productivity, denial rates, audit accuracy |
| Healthcare | **Risk prediction** | readmission, sepsis or deterioration scores in the EHR | clinical quality analysts |
| Finance | **Fraud detection** | machine-learning scores on every card transaction (in use for decades) | fraud strategy: fraud bps, false decline rate, alert precision |
| Finance | **Underwriting** | credit models, sometimes with alternative data such as cash flow | credit risk and model validation teams |
| Finance / all | **Customer support** | chatbots and agent-assist tools | contact-center analytics: resolution rate, escalations, CSAT, repeat contacts |
| Product | **Personalization** | recommendations, ranking, notifications | experimentation: A/B tests on engagement and revenue |
| All | **Analytics copilots** | text-to-SQL, AI in BI tools (e.g. Copilot in Power BI), notebook assistants | you: every output needs verification |

## Evidence vs hype: what was measured, and how?

Ask five questions of any AI claim:

1. **Compared with what?** A fraud model that is "98% accurate" is worse than useless if 98.8% of transactions are legitimate: predicting "never fraud" scores higher (practice p1).
2. **Which metric, at which threshold?** For rare events, report precision and recall (or AUC plus a chosen operating point), not accuracy. Also **calibration**: do predicted 20% risks happen 20% of the time?
3. **On whose data?** Vendor results from other hospitals or banks may not transfer. A widely deployed sepsis prediction model performed considerably worse in an independent external validation (published in JAMA Internal Medicine, 2021) than its developer's figures suggested.
4. **For which subgroups?** Overall performance can hide a group the model serves badly (quiz q1). A well-known 2019 study in *Science* (Obermeyer et al.) found that a care-management algorithm used **healthcare cost as a proxy for health need**, which under-identified Black patients because less money had historically been spent on their care at the same level of illness. The bias came from the **label**, not from a race variable.
5. **Did outcomes change?** Time saved per note, denials avoided, fraud dollars prevented, retention lifted, measured with a pilot, a staggered rollout or an A/B test, not a vendor survey of satisfied users.

A rough evidence ladder, weakest to strongest: vendor anecdote → internal retrospective accuracy → external validation on other data → prospective pilot with a comparison group → randomized trial / A/B test with outcome metrics.

> **On the job:** companies have publicized AI customer-support results (e.g. "the bot does the work of hundreds of agents") and later quietly rebalanced toward human agents when quality slipped. Contact-center analysts look at **repeat contacts, escalations and CSAT** next to "deflection rate", because a deflected customer who calls back angry is not a success.

## Risks

- **Bias and fairness**: proxy labels, unrepresentative training data, different error rates by group. In lending, US fair lending law (ECOA/Reg B) applies whatever the model type, and the CFPB has said creditors must give **specific** reasons when denying credit, even with complex algorithms (see consumerfinance.gov).
- **Privacy**: PHI and customer financial data must stay in approved tools under HIPAA and bank policy; don't paste them into a public chatbot.
- **Explainability**: clinicians, credit applicants and regulators need reasons. Model risk management (SR 11-7) applies to AI models at banks: validation, monitoring, documentation.
- **Regulation**: rules are evolving and differ by domain and jurisdiction. Examples: FDA oversight of some AI as a medical device (FDA publishes a list of AI-enabled devices), HHS/ONC transparency requirements for decision support in certified EHRs, the EU AI Act treating credit scoring as high-risk, and US state laws. Check the official source (fda.gov, hhs.gov, consumerfinance.gov, federalreserve.gov) for the current state before you quote a rule.
- **Automation of consequential decisions**: lawsuits and regulators have scrutinized algorithm-driven insurance denials. The safe pattern is AI-assisted, human-decided, with audit trails and monitoring.

## What it means for your job as an analyst

- Routine query writing, chart building and first-draft summaries get faster. **Definitions, verification and judgment** get more valuable: knowing that a readmission rate needs index stays as the denominator, that pending claims aren't zero payments, that DAU counts distinct users.
- New work appears: evaluating AI tools (pilots, A/B tests, subgroup audits), monitoring models in production (drift, alert volumes), and building the data that AI features use.
- You'll be asked "should we buy this AI tool?" Answer with the five questions above and a measurement plan.
- Interviews increasingly ask how you use AI and how you check it. A strong answer: "I use it for drafts and syntax; I verify with row counts, a hand-checked case and a second method."

## Common mistakes

- Accepting accuracy on imbalanced data.
- Evaluating only overall performance, not by subgroup.
- Measuring an AI rollout with a satisfaction survey instead of outcome metrics and a comparison group.
- Trusting AI-written SQL because it runs (quiz q2).
`,
    resources: [
      site('NIST AI Risk Management Framework', 'https://www.nist.gov/itl/ai-risk-management-framework', 'Voluntary framework for identifying and managing AI risks'),
      site('FDA: Artificial intelligence and medical devices', 'https://www.fda.gov/medical-devices', 'Search "AI-enabled medical devices" for the current list and guidance'),
      site('CFPB (Consumer Financial Protection Bureau)', 'https://www.consumerfinance.gov/', 'Guidance on adverse action notices and algorithms in lending'),
    ],
    practice: [
      {
        id: 'biz-8-p1', type: 'sql', concept: 'baseline-accuracy',
        prompt: 'A vendor says its fraud model is "98% accurate". On our non-deposit transactions, compute the accuracy of a trivial model that **always predicts "not fraud"**. Return one row: `txns`, `fraud_txns` and `baseline_accuracy_pct` (100 × non-fraud / txns, rounded to 2 decimals).',
        solution: `SELECT COUNT(*) AS txns, SUM(is_fraud) AS fraud_txns,
       ROUND(100.0 * (COUNT(*) - SUM(is_fraud)) / COUNT(*), 2) AS baseline_accuracy_pct
FROM transactions
WHERE category <> 'Deposit'`,
        explanation: 'The do-nothing model is 98.77% accurate while catching zero fraud. So "98% accurate" on data like ours is worse than doing nothing. Ask the vendor for precision and recall (or fraud dollars caught and false declines) at their recommended threshold, measured on data like yours.',
      },
      {
        id: 'biz-8-p2', type: 'sql', concept: 'confusion-matrix',
        prompt: 'Evaluate a simple fraud "model" that flags any spend of **$500 or more** (`amount <= -500`) on non-deposit transactions. Return one row: `tp`, `fp`, `fn`, `tn` (counts), then `precision_pct` and `recall_pct` (rounded to 1 decimal).',
        solution: `WITH scored AS (
  SELECT CASE WHEN amount <= -500 THEN 1 ELSE 0 END AS flagged, is_fraud
  FROM transactions WHERE category <> 'Deposit'
)
SELECT SUM(flagged = 1 AND is_fraud = 1) AS tp,
       SUM(flagged = 1 AND is_fraud = 0) AS fp,
       SUM(flagged = 0 AND is_fraud = 1) AS fn,
       SUM(flagged = 0 AND is_fraud = 0) AS tn,
       ROUND(100.0 * SUM(flagged = 1 AND is_fraud = 1) / SUM(flagged), 1) AS precision_pct,
       ROUND(100.0 * SUM(flagged = 1 AND is_fraud = 1) / SUM(is_fraud), 1) AS recall_pct
FROM scored`,
        hint: 'In SQLite a comparison returns 1 or 0, so SUM(flagged = 1 AND is_fraud = 1) counts true positives.',
        explanation: 'TP 26, FP 634, FN 36, TN 4,333: precision 3.9%, recall 41.9%. Its accuracy is about 86.7%, *lower* than the do-nothing baseline (98.77%), yet it catches 42% of fraud. Accuracy is the wrong lens; the business question is whether catching those 26 frauds is worth reviewing or declining 634 legitimate transactions.',
      },
      {
        id: 'biz-8-p3', type: 'mcq', concept: 'evidence-ladder',
        prompt: 'A health system is deciding whether to expand an ambient documentation tool. Which evidence is strongest?',
        choices: [
          'A staggered rollout where some clinics started earlier, comparing EHR after-hours time and note quality audits against clinics not yet using it',
          'A vendor case study from another health system reporting "clinicians love it"',
          'A survey of the 20 volunteer early adopters',
          'The number of notes the tool generated last month',
        ],
        answer: 0,
        explanation: 'A comparison group with objective outcomes (EHR log time, quality audits) is the strongest of these. Vendor case studies are selected success stories; volunteer early adopters are enthusiasts (selection bias); usage volume shows adoption, not benefit.',
      },
      {
        id: 'biz-8-p4', type: 'multi', concept: 'ai-underwriting-risk',
        prompt: 'A fintech wants to use a machine-learning model with alternative data (bank cash-flow data) to approve personal loans. Which concerns are legitimate? Select all that apply.',
        choices: [
          'Denied applicants must receive specific reasons, which the model must be able to support',
          'Features can act as proxies for protected characteristics and create disparate impact',
          'The model needs validation and ongoing monitoring (performance and drift)',
          'Using machine learning exempts the lender from fair lending law',
          'Customer financial data must be handled under privacy and security controls',
        ],
        answers: [0, 1, 2, 4],
        explanation: 'Adverse action reasons, proxy discrimination, model validation/monitoring and data protection all apply. There is no machine-learning exemption: fair lending law applies to the decision whatever method produces it.',
      },
      {
        id: 'biz-8-p5', type: 'mcq', concept: 'proxy-label',
        prompt: 'A care-management program ranks patients by an AI score trained to predict **next year\'s healthcare costs**, and enrolls the top 3%. What is the key risk?',
        choices: [
          'Cost is a proxy for need; groups who historically received less care at the same illness level will be under-ranked',
          'Cost data is always too noisy to model',
          'Predicting costs is illegal under HIPAA',
          'The top 3% is too small a group to ever help',
        ],
        answer: 0,
        explanation: 'This is the mechanism documented by Obermeyer et al. (2019): the label (cost) encoded unequal access to care. The fix was to predict health need more directly. Cost modeling is common and lawful; the issue is the mismatch between the label and the goal.',
      },
    ],
    quiz: [
      {
        id: 'biz-8-q1', type: 'sql', concept: 'subgroup-audit',
        prompt: "Audit a readmission \"risk flag\" that marks **inpatient** stays with diagnosis `'Heart failure'` or `'Pneumonia'` as high risk. For each `insurance_type` (exclude NULL), return `insurance_type`, `readmissions` (sum of `readmitted_30d`), `flagged_readmissions` (readmitted stays that were flagged) and `recall_pct` (100 × flagged_readmissions / readmissions, rounded to 1 decimal).",
        solution: `SELECT p.insurance_type,
       SUM(e.readmitted_30d) AS readmissions,
       SUM(CASE WHEN e.readmitted_30d = 1 AND e.diagnosis IN ('Heart failure', 'Pneumonia') THEN 1 ELSE 0 END) AS flagged_readmissions,
       ROUND(100.0 * SUM(CASE WHEN e.readmitted_30d = 1 AND e.diagnosis IN ('Heart failure', 'Pneumonia') THEN 1 ELSE 0 END)
             / SUM(e.readmitted_30d), 1) AS recall_pct
FROM encounters e JOIN patients p ON p.patient_id = e.patient_id
WHERE e.encounter_type = 'Inpatient' AND p.insurance_type IS NOT NULL
GROUP BY p.insurance_type`,
        explanation: 'Recall ranges from 14.3% (Commercial) to 41.2% (Medicaid): the same flag finds a very different share of each group\'s readmissions. With 8–21 readmissions per group this is noisy, but it is exactly the subgroup table to ask for before deploying any risk score.',
      },
      {
        id: 'biz-8-q2', type: 'sql', concept: 'verify-ai-sql',
        prompt: `An analytics copilot answered "What is our collection rate?" with:

\`\`\`sql
SELECT ROUND(100.0 * SUM(COALESCE(paid_amount, 0)) / SUM(total_charge), 2) FROM encounters
\`\`\`

It returns 64.49, but it treats **pending** claims (NULL \`paid_amount\`) as unpaid while keeping their charges. Write the corrected query: one column \`collection_rate_pct\`, computed only on encounters with a non-NULL \`paid_amount\`, rounded to 2 decimals.`,
        solution: `SELECT ROUND(100.0 * SUM(paid_amount) / SUM(total_charge), 2) AS collection_rate_pct
FROM encounters
WHERE paid_amount IS NOT NULL`,
        explanation: 'The correct rate is 67.94%, 3.45 points higher. The copilot\'s query runs and looks plausible; the bug is in the definition (denominator). This is the most common class of AI SQL error: valid syntax, wrong business logic.',
      },
      {
        id: 'biz-8-q3', type: 'numeric', concept: 'base-rate',
        prompt: 'A fraud model has **90% recall** (sensitivity) and **95% specificity**. Fraud prevalence is **1%**. What share of flagged transactions are actually fraud (precision), in percent? Round to 1 decimal.',
        answer: 15.4, tolerance: 0.1,
        explanation: 'Per 10,000 transactions: 100 fraud → 90 flagged; 9,900 legitimate → 5% = 495 flagged. Precision = 90 / (90 + 495) = 15.4%. Rare events make even good-sounding models produce mostly false alarms (Bayes\' rule from the probability lessons).',
      },
      {
        id: 'biz-8-q4', type: 'mcq', concept: 'prior-auth-ai',
        prompt: 'A health plan proposes using an AI model to automatically **deny** prior authorization requests it predicts are not medically necessary. Which design is most defensible?',
        choices: [
          'Use AI to auto-approve clear cases and route the rest to clinical reviewers who make denial decisions, with audit trails and monitoring of overturn rates on appeal',
          'Auto-deny whatever the model scores below 0.5, to cut costs fastest',
          'Use the model without measuring appeal outcomes, since appeals are rare',
          'Keep the model\'s use confidential from regulators',
        ],
        answer: 0,
        explanation: 'Human clinical review of adverse decisions, audit trails and monitoring of appeal overturn rates are the responsible pattern, and algorithm-driven denials have drawn lawsuits and regulatory attention. Auto-denial without review and without outcome monitoring creates patient harm and legal risk; hiding use from regulators is never acceptable.',
      },
      {
        id: 'biz-8-q5', type: 'multi', concept: 'evaluate-ai-claim',
        prompt: 'A vendor pitches an AI readmission-risk model: "AUC 0.85, deployed at 50 hospitals." Which follow-up questions matter most? Select all that apply.',
        choices: [
          'Was the AUC measured on hospitals other than the ones it was trained on, and how does it perform on our data?',
          'How does performance (recall, precision, calibration) differ by age, sex, race/ethnicity and payer?',
          'At the threshold we would use, how many patients are flagged per day, and can care managers handle that volume?',
          'Did readmissions actually fall where it was deployed, compared with similar hospitals?',
          'What color is the dashboard?',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'External validity, subgroup performance and calibration, operational fit at a real threshold, and outcome evidence all decide whether the model helps. "Deployed at 50 hospitals" is adoption, not evidence. Dashboard styling is irrelevant to whether it works.',
      },
      {
        id: 'biz-8-q6', type: 'mcq', concept: 'analyst-job',
        prompt: 'Your team adopts an AI assistant that writes SQL and drafts charts. Which skill becomes **more** valuable for you as an analyst?',
        choices: [
          'Knowing the business definitions and verifying outputs (denominators, filters, edge cases) before numbers reach decision-makers',
          'Memorizing SQL syntax for rarely used functions',
          'Producing as many charts per day as possible',
          'Avoiding the assistant entirely so your work is "pure"',
        ],
        answer: 0,
        explanation: 'Assistants make syntax and drafting cheap; correct definitions and verification are where analysts add value. Memorizing rare syntax matters less; chart volume is not impact; refusing useful tools makes you slower without making you more accurate.',
      },
      {
        id: 'biz-8-q7', type: 'mcq', concept: 'measure-ai-support',
        prompt: 'A bank\'s chatbot launch report says "70% of chats resolved without an agent". What metric would you add **first** to test whether this is real success?',
        choices: [
          'Repeat contact rate: the share of "resolved" customers who contact the bank again about the same issue within, say, 7 days',
          'Number of chatbot conversations',
          'Average chatbot reply length',
          'The chatbot\'s model size',
        ],
        answer: 0,
        explanation: 'If "resolved" customers come back through another channel, the deflection was not a resolution. Volume, reply length and model size describe the bot, not whether customers\' problems were solved.',
      },
      {
        id: 'biz-8-q8', type: 'mcq', concept: 'ai-privacy',
        prompt: 'You want an AI assistant to help debug a SQL query over a table of patient encounters. Your organization has not approved any AI tool for PHI. What should you do?',
        choices: [
          'Share only the schema (table and column names) and a few made-up rows, never real patient data',
          'Paste 50 real rows; they are needed to reproduce the bug',
          'Paste real rows but remove the names',
          'Use a personal AI account at home instead',
        ],
        answer: 0,
        explanation: 'A schema plus synthetic rows is enough for most SQL help and contains no PHI. Real rows are PHI even without names (dates, MRNs, ZIPs); a personal account at home is still an unapproved disclosure.',
      },
    ],
    takeaways: [
      'Real AI uses: documentation, prior auth, coding assistance, fraud, underwriting, support, personalization and analytics copilots.',
      'Judge AI claims by baseline, metric and threshold, external data, subgroups and outcome evidence; accuracy on rare events is misleading.',
      'Risks are bias (often via proxy labels), privacy, explainability and evolving regulation; check official sources for current rules.',
      'AI makes drafting cheap; definitions, verification and measurement plans are the analyst\'s value.',
    ],
    tips: [
      'Keep the five evidence questions (compared with what, which metric, whose data, which subgroups, did outcomes change) as a checklist for vendor demos and interview case questions.',
      'When you use AI for SQL, re-derive one number by a different method before sharing it.',
    ],
    reflection: 'A vendor tells your manager its fraud model is "98% accurate". Explain why that may be meaningless, and what you would compute on your own data to evaluate it.',
  },
];
