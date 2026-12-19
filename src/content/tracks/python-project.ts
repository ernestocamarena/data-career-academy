import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const pandasGuide = { title: 'pandas user guide (official)', url: 'https://pandas.pydata.org/docs/user_guide/index.html', kind: 'docs' as const };
const kagglePandas = { title: 'Kaggle Learn: Pandas (free course)', url: 'https://www.kaggle.com/learn/pandas', kind: 'practice' as const };

/** Shared plot check: the learner's last figure (captured only after `check` runs). */
const FIG = `import matplotlib.pyplot as plt
assert plt.get_fignums(), "No figure found: create a chart (for example fig, ax = plt.subplots())."
fig = plt.gcf()
assert fig.axes, "The figure has no axes: draw something on it."
ax = fig.axes[0]
`;

/** A fake paginated payments API (3 pages, 8 payments), shaped like many real payment APIs. */
const PAY_API = `API_PAGES_JSON = """
{
  "first": {"object": "list", "has_more": true, "next_cursor": "pay_003", "data": [
    {"id": "pay_001", "amount": 12500, "currency": "usd", "status": "succeeded", "created": 1735828200,
     "customer": {"id": "cus_17", "segment": "Mass"}, "payment_method": {"type": "card", "card": {"brand": "visa", "last4": "4242"}}},
    {"id": "pay_002", "amount": 4999, "currency": "usd", "status": "failed", "created": 1735841100,
     "customer": {"id": "cus_17", "segment": "Mass"}, "payment_method": {"type": "card", "card": {"brand": "visa", "last4": "4242"}}},
    {"id": "pay_003", "amount": 250000, "currency": "usd", "status": "succeeded", "created": 1735895700,
     "customer": {"id": "cus_88", "segment": "Private"}, "payment_method": {"type": "wire"}}]},
  "pay_003": {"object": "list", "has_more": true, "next_cursor": "pay_006", "data": [
    {"id": "pay_004", "amount": 1899, "currency": "usd", "status": "succeeded", "created": 1735948200,
     "customer": {"id": "cus_05", "segment": "Mass"}, "payment_method": {"type": "card", "card": {"brand": "mastercard", "last4": "5454"}}},
    {"id": "pay_005", "amount": 7350, "currency": "usd", "status": "refunded", "created": 1735984800,
     "customer": {"id": "cus_42", "segment": "Affluent"}, "payment_method": {"type": "card", "card": {"brand": "amex", "last4": "0005"}}},
    {"id": "pay_006", "amount": 64000, "currency": "usd", "status": "succeeded", "created": 1736007600,
     "customer": {"id": "cus_42", "segment": "Affluent"}, "payment_method": {"type": "ach"}}]},
  "pay_006": {"object": "list", "has_more": false, "next_cursor": null, "data": [
    {"id": "pay_007", "amount": 3200, "currency": "usd", "status": "succeeded", "created": 1736066700,
     "customer": {"id": "cus_17", "segment": "Mass"}, "payment_method": {"type": "card", "card": {"brand": "visa", "last4": "4242"}}},
    {"id": "pay_008", "amount": 15000, "currency": "usd", "status": "failed", "created": 1736079000,
     "customer": {"id": "cus_88", "segment": "Private"}, "payment_method": {"type": "card", "card": {"brand": "visa", "last4": "1881"}}}]}
}
"""

def fake_get(cursor=None):
    """Stands in for requests.get(...).json(): returns one page of results."""
    pages = json.loads(API_PAGES_JSON)
    return pages['first' if cursor is None else cursor]
`;

/** A simplified FHIR-style search result (Bundle of Encounter resources). */
const FHIR_BUNDLE = `bundle_json = """
{
  "resourceType": "Bundle",
  "type": "searchset",
  "total": 4,
  "entry": [
    {"resource": {"resourceType": "Encounter", "id": "enc-101", "status": "finished",
      "class": {"code": "IMP", "display": "inpatient encounter"},
      "subject": {"reference": "Patient/12"},
      "period": {"start": "2025-03-02", "end": "2025-03-06"},
      "diagnosis": [{"condition": {"display": "Heart failure"}, "rank": 1},
                    {"condition": {"display": "Essential hypertension"}, "rank": 2}]}},
    {"resource": {"resourceType": "Encounter", "id": "enc-102", "status": "finished",
      "class": {"code": "AMB", "display": "ambulatory"},
      "subject": {"reference": "Patient/40"},
      "period": {"start": "2025-03-03", "end": "2025-03-03"},
      "diagnosis": [{"condition": {"display": "Type 2 diabetes"}, "rank": 1}]}},
    {"resource": {"resourceType": "Encounter", "id": "enc-103", "status": "finished",
      "class": {"code": "EMER", "display": "emergency"},
      "subject": {"reference": "Patient/12"},
      "period": {"start": "2025-03-20", "end": "2025-03-20"},
      "diagnosis": [{"condition": {"display": "Chest pain"}, "rank": 1},
                    {"condition": {"display": "Heart failure"}, "rank": 2}]}},
    {"resource": {"resourceType": "Encounter", "id": "enc-104", "status": "in-progress",
      "class": {"code": "VR", "display": "virtual"},
      "subject": {"reference": "Patient/77"},
      "period": {"start": "2025-04-01"}}}
  ]
}
"""
`;

/** A product-analytics export in JSON Lines format (one JSON object per line). */
const EVENTS_JSONL = `export_text = """{"event": "signup", "user_id": 201, "ts": "2025-06-01T09:00:00Z", "properties": {"device": "iOS", "channel": "Referral"}}
{"event": "signup", "user_id": 202, "ts": "2025-06-01T10:12:00Z", "properties": {"device": "Web", "channel": "Paid Search"}}
{"event": "signup", "user_id": 203, "ts": "2025-06-02T08:30:00Z", "properties": {"device": "Android", "channel": "Organic"}}
{"event": "signup", "user_id": 204, "ts": "2025-06-02T11:45:00Z", "properties": {"device": "Web", "channel": "Referral"}}
{"event": "signup", "user_id": 205, "ts": "2025-06-03T15:05:00Z", "properties": {"device": "iOS", "channel": "Organic"}}
{"event": "create_project", "user_id": 201, "ts": "2025-06-01T09:20:00Z", "properties": {"device": "iOS", "template": "Kanban"}}
{"event": "create_project", "user_id": 204, "ts": "2025-06-02T12:00:00Z", "properties": {"device": "Web", "template": "Gantt"}}
{"event": "session_start", "user_id": 202, "ts": "2025-06-05T09:00:00Z", "properties": {"device": "Web"}}
{"event": "create_project", "user_id": 205, "ts": "2025-06-04T09:00:00Z", "properties": {"device": "iOS", "template": "Kanban"}}
{"event": "upgrade", "user_id": 201, "ts": "2025-06-10T18:00:00Z", "properties": {"device": "iOS", "plan": "Pro", "price": 12}}
{"event": "upgrade", "user_id": 204, "ts": "2025-06-12T14:30:00Z", "properties": {"device": "Web", "plan": "Team", "price": 29}}
{"event": "upgrade", "user_id": 205, "ts": "2025-06-20T07:15:00Z", "properties": {"device": "iOS", "plan": "Pro", "price": 12}}
"""
`;

/** Shared setup for the take-home cells: cleaned tables and a one-row-per-user table `u`. */
const BUILD = `import pandas as pd

users = pd.read_csv('users.csv')
events = pd.read_csv('events.csv').drop_duplicates(subset=['user_id', 'event_name', 'event_time'])
subs = pd.read_csv('subscriptions.csv')

# One row per user: did they ever subscribe, and are they paying now?
u = users.merge(subs[['user_id', 'plan', 'monthly_price', 'status']], on='user_id', how='left', validate='one_to_one')
u['upgraded'] = u['status'].notna()
u['paying_now'] = u['status'].eq('active')
`;

export const pyProjectLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'py-20',
    title: 'Exploratory data analysis workflow',
    minutes: 65,
    objectives: [
      'Run a repeatable EDA checklist: question → shape/types → missingness → univariate → bivariate → segments → outliers → data quality → findings',
      'Explain why values are missing before deciding what to do with them',
      'Flag outliers within the right segment, and decide whether they are errors or real',
      'Write down findings with caveats ("in our data", sample sizes, what was not checked)',
    ],
    body: `
## EDA is a checklist, not a mood

Exploratory data analysis (EDA) is the first hour with a new dataset: you learn what the rows mean, what's broken, and what's worth testing. Beginners open a notebook and make random charts. Analysts follow the **same checklist every time**, so nothing important gets skipped and the notes double as documentation.

| Step | Question you answer | pandas tools |
|---|---|---|
| 0. Question | What decision will this help? What is one row? | (a sentence in markdown) |
| 1. Shape and types | How many rows? Is the key unique? Are dates text? | \`shape\`, \`dtypes\`, \`head\`, \`is_unique\`, \`merge(validate=...)\` |
| 2. Missingness | What's missing, how much, and **why**? | \`isna().sum()\`, \`isna().mean()\` |
| 3. Univariate | What does each column look like on its own? | \`describe\`, \`value_counts\`, histograms, \`skew\` |
| 4. Bivariate | How do columns relate to the target metric? | \`groupby().agg\`, \`corr\`, \`crosstab\`, box plots |
| 5. Segments | Does the story change by group? | \`groupby\` on 1–2 dimensions, \`pivot_table\` |
| 6. Outliers | Which values are extreme, and are they real? | IQR rule, \`quantile\`, group-wise \`transform\` |
| 7. Data quality | Do business rules hold? | \`assert\`, cross-checks against SQL counts |
| 8. Findings | What did we learn, how sure are we? | short bullets with caveats |

It's the same list you used in SQL (\`COUNT(*)\`, \`COUNT(col)\`, \`GROUP BY\`) and in the descriptive-statistics lessons (center, spread, shape, IQR outliers). pandas just makes each step one line.

Below, we run the whole checklist on the **healthcare** tables. Our question (step 0):

> *"Operations wants to understand what drives billed charges and how much of each bill we actually collect, by payer."* One row of \`encounters\` = one visit or stay.

## Step 1: shape, types and keys

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
print('encounters:', enc.shape, ' patients:', pat.shape)

# Keys first: a duplicated key silently multiplies rows in every join
assert enc['encounter_id'].is_unique
assert pat['patient_id'].is_unique

# LEFT JOIN encounters → patients; validate= raises if patients had duplicate ids
df = enc.merge(pat, on='patient_id', how='left', validate='many_to_one')
assert len(df) == len(enc), 'the join changed the row count'
print(df.dtypes)
df.head(3)
\`\`\`

- Dates are **text** (\`str\` dtype in pandas 3; \`object\` in pandas 2.x). Convert only the ones you need with \`pd.to_datetime\`.
- \`validate='many_to_one'\` is a cheap insurance policy: many encounters per patient, one patient per id. If someone had loaded a patient twice, the merge would fail loudly instead of inflating every total.

## Step 2: missingness, and why

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id', how='left', validate='many_to_one')

miss = pd.DataFrame({'n_missing': df.isna().sum(), 'pct_missing': df.isna().mean()})
print(miss[miss['n_missing'] > 0].sort_values('n_missing', ascending=False).round(3))

# Is "pending" concentrated anywhere? Compare the missing rate across groups
pending = df['paid_amount'].isna()
print(pending.groupby(df['encounter_date'].str[:4]).mean().round(3))
pending.groupby(df['encounter_type']).mean().round(3)
\`\`\`

Two columns have gaps, for two different reasons:

- \`paid_amount\` (159 rows, 5.3%): **the claim is still pending**. It's *not* zero. Filling it with 0 would make collections look worse; dropping it is fine for "collection rate" as long as you say so.
- \`insurance_type\` (15 patients → 89 encounters, 3.0%): **unknown payer**. Keep these rows as their own group (\`fillna('Unknown')\`) instead of letting \`groupby\` drop them silently.

The pending rate is about 5% in both 2024 and 2025 and similar across visit types. In real billing data, pending claims pile up in the most recent months (claims take weeks to settle). Two-year-old pending claims are a question for the billing team: **in our data** missingness looks random, which is convenient but unusual.

## Step 3: one column at a time

\`\`\`pyrun
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

enc = pd.read_csv('encounters.csv')
print(enc['total_charge'].describe().round(0))
print('skew:', round(enc['total_charge'].skew(), 2))
print(enc['encounter_type'].value_counts(normalize=True).round(3))

fig, axes = plt.subplots(1, 2, figsize=(10, 3.5), layout='constrained')
axes[0].hist(enc['total_charge'], bins=40)
axes[0].set_title('Billed charge ($): a long right tail')
bins = np.logspace(np.log10(50), np.log10(70000), 40)
axes[1].hist(enc['total_charge'], bins=bins)
axes[1].set_xscale('log')
axes[1].set_title('Same data, log scale')
plt.show()
\`\`\`

- Mean $5,135 vs median $1,739, skew ≈ 3.1: charges are **right-skewed** (a few very expensive stays). Report medians, or show the distribution; a mean alone misleads.
- On a log axis the distribution looks much more symmetric: useful for plots and later for regression (log of the charge).
- Categorical columns get \`value_counts(normalize=True)\`: 55% outpatient, 12% inpatient.

## Step 4: relationships with the metric

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id', how='left', validate='many_to_one')
df['age'] = (pd.to_datetime(df['encounter_date']) - pd.to_datetime(df['birth_date'])).dt.days / 365.25

print(df.groupby('encounter_type')['total_charge'].agg(['count', 'median']).round(0).sort_values('median'))
print(df.groupby('diagnosis')['total_charge'].median().round(0).sort_values().tail(4))

inpatient = df[df['encounter_type'] == 'Inpatient']
print('corr(age, charge):           ', round(df['age'].corr(df['total_charge']), 3))
print('corr(stay length, charge) IP:', round(inpatient['length_of_stay'].corr(inpatient['total_charge']), 3))
print('Spearman (rank) version:     ', round(inpatient['length_of_stay'].corr(inpatient['total_charge'], method='spearman'), 3))
\`\`\`

- **Diagnosis and visit type drive charges**: median inpatient stay ≈ $5,100 vs telehealth ≈ $570; breast cancer, heart failure and pneumonia are the expensive diagnoses.
- **Age barely matters in our data** (r ≈ 0.00), and **among inpatient stays, length of stay barely relates to the charge** (r ≈ 0.02). In real hospital data longer stays cost more; this is synthetic data, so we report what *this* data shows and flag that it contradicts domain knowledge. That flag is a finding, not a failure.
- Use **Spearman** (correlation of ranks) next to Pearson when data are skewed: it isn't dominated by a few huge values.
- Remember the regression lessons: correlation ≈ 0 means no *linear* relationship. Check a scatter or a groupby before concluding "no relationship at all".

## Step 5: segments, where most insights live

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id', how='left', validate='many_to_one')
df['payer'] = df['insurance_type'].fillna('Unknown')

settled = df.dropna(subset=['paid_amount'])          # pending claims excluded (say so!)
settled = settled.assign(collection_rate=settled['paid_amount'] / settled['total_charge'])
summary = settled.groupby('payer').agg(
    encounters=('encounter_id', 'count'),
    median_rate=('collection_rate', 'median'),
    billed=('total_charge', 'sum'),
    collected=('paid_amount', 'sum'),
)
summary['dollar_rate'] = summary['collected'] / summary['billed']
summary.sort_values('median_rate', ascending=False).round(3)
\`\`\`

- Commercial ≈ 82% collected, Medicare ≈ 71%, Medicaid ≈ 58%, Self-pay ≈ 35%. Payer mix is the main lever on collections.
- **Unknown payer collects ≈ 35%, like Self-pay.** That's worth a sentence: either these patients really are uninsured, or registration failed to capture their insurance (a fixable front-desk process).
- Two kinds of rate: the **median of row rates** (typical encounter) and **collected ÷ billed** (dollar-weighted). They answer different questions; the ratio-of-sums is what finance reports. Same idea as "average of ratios vs ratio of sums" in SQL.

## Step 6: outliers, within the right segment

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
q1, q3 = enc['total_charge'].quantile([0.25, 0.75])
upper = q3 + 1.5 * (q3 - q1)
is_out = enc['total_charge'] > upper
print(f'upper fence: {upper:,.0f}   outliers: {is_out.sum()} of {len(enc)}')
pd.crosstab(enc.loc[is_out, 'diagnosis'], enc.loc[is_out, 'encounter_type'])
\`\`\`

247 encounters sit above the IQR fence (≈ $15,800). They are breast cancer, heart failure and pneumonia (plus a few long fracture stays), about half of them inpatient: **real, expensive care, not errors**. Dropping them would erase most of the revenue. The rule of thumb:

- **Error** (impossible value: negative age, paid > billed, a date in 2099): fix or exclude, and document it.
- **Real but extreme**: keep it; use medians, log scales or robust methods; maybe analyze separately.
- **Compare within a segment.** A $3,000 charge is normal for a fracture and extreme for a sore throat. Group-wise fences (\`groupby(...).transform('quantile', ...)\`) catch what a global fence misses. You'll see in practice that within-category outliers in the bank data are almost all fraud, while a global fence mostly flags ordinary travel purchases.

## Step 7: data-quality rules as asserts

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')

# Business rules that must hold: the notebook stops if one breaks
assert enc['encounter_date'].between('2024-01-01', '2025-12-31').all(), 'date out of range'
assert (enc['paid_amount'].dropna() <= enc.loc[enc['paid_amount'].notna(), 'total_charge']).all(), 'paid > billed'
assert (enc.loc[enc['encounter_type'] != 'Inpatient', 'length_of_stay'] == 0).all(), 'stay length outside inpatient'
assert enc['readmitted_30d'].isin([0, 1]).all()
print('All rules pass.')

# Rules that "should" hold in the real world: count, don't assert
pat['age'] = (pd.Timestamp('2025-12-31') - pd.to_datetime(pat['birth_date'])).dt.days / 365.25
medicare = pat[pat['insurance_type'] == 'Medicare']
print(f'Medicare patients under 65: {(medicare["age"] < 65).sum()} of {len(medicare)}')
\`\`\`

Text dates in \`YYYY-MM-DD\` format compare correctly as strings, so \`between\` works without converting.

The last line is a **plausibility check**: Medicare is mostly for people 65+ (plus some younger people with disabilities), yet 85 of 124 Medicare patients here are under 65. In a real job you'd ask the data owner before trusting payer labels. Here it's a reminder that our data is synthetic. Also note a **structural zero**: \`readmitted_30d\` is only meaningful for inpatient stays, so the readmission rate's denominator is the 364 inpatient encounters, not all 3,000.

## Step 8: findings with caveats

End every EDA with 4–6 bullets a manager could read in 30 seconds:

> 1. Charges are driven by diagnosis and visit type; median inpatient stay ≈ $5.1k vs ≈ $570 for telehealth. Charges are right-skewed, so we report medians.
> 2. Collections depend mainly on payer: ≈ 82% of billed dollars for Commercial vs ≈ 35% for Self-pay.
> 3. Patients with unknown insurance pay like Self-pay (≈ 35%): worth checking registration.
> 4. In our data, age and length of stay show almost no relationship with charges, which contradicts clinical intuition; treat cost-driver conclusions as limited to diagnosis and visit type.
> 5. Caveats: 5.3% of claims are pending and excluded from collection rates; Medicare labels look implausible for many patients under 65.

Notice the pattern: **number + comparison + so-what**, then explicit caveats. Each caveat tells the reader what *not* to conclude.

## Common mistakes

- Charting before checking keys, so a duplicated join inflates everything.
- \`fillna(0)\` on a column where missing means "unknown" or "pending".
- Dropping "outliers" that are the most important rows.
- Reporting a mean of a skewed variable without the median.
- Using the wrong denominator (readmissions over all encounters).
- Thirty charts with no findings. EDA output is **decisions and questions**, not plots.

> **Interview tip:** In case interviews and take-homes, say the checklist out loud: "First I'd check the grain and the keys, then missingness and why, then distributions, then the metric by segment, then outliers and data-quality rules." Interviewers grade structure as much as the answer.

> **On the job:** *Healthcare*: missingness often has a process behind it (pending claims, unfinished charting); ask before imputing. *Finance*: outliers are frequently the point (fraud, data-entry errors in amounts); flag them within merchant or category. *Product*: check event logs for duplicates and bot traffic before computing any funnel.

> **AI in practice:** An assistant can write a full EDA notebook in seconds, but check what it assumed: did it \`dropna()\` the whole frame (silently losing rows with *any* missing column)? Fill NaN with 0? Use a global outlier rule? Compare its row counts against yours at every step. Automated profiling packages (for example ydata-profiling) give a quick first look, but they don't know your business rules.
`,
    resources: [
      yt('exploratory data analysis pandas python tutorial', 'EDA in pandas'),
      pandasGuide,
      kagglePandas,
    ],
    practice: [
      {
        id: 'py-20-p1', type: 'python', concept: 'missingness',
        prompt: 'Build a **missingness table** for encounters LEFT-joined to patients (`on=\'patient_id\'`). `result` must be a DataFrame **indexed by column name**, with two columns: `n_missing` (count) and `pct_missing` (fraction of rows, unrounded), keeping **only columns with at least one missing value**.',
        starter: `import pandas as pd

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id', how='left')

result = None  # your code here
`,
        solution: `import pandas as pd

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id', how='left')

miss = pd.DataFrame({'n_missing': df.isna().sum(), 'pct_missing': df.isna().mean()})
result = miss[miss['n_missing'] > 0]`,
        hint: '`df.isna().sum()` counts per column and `df.isna().mean()` gives the fraction (True = 1). Put both in a `pd.DataFrame({...})`, then filter rows where `n_missing > 0`.',
        explanation: 'Two columns: `paid_amount` (159, 5.3%, pending claims) and `insurance_type` (89 encounters, 3.0%, unknown payer). `isna().mean()` works because booleans average as 0/1, like `AVG(CASE WHEN col IS NULL THEN 1 ELSE 0 END)` in SQL.',
      },
      {
        id: 'py-20-p2', type: 'python', concept: 'structural-zero',
        prompt: 'What is the **30-day readmission rate**? Use the correct denominator: `readmitted_30d` is only recorded for **Inpatient** encounters. Store the rate as an unrounded fraction in `result`.',
        starter: `import pandas as pd

enc = pd.read_csv('encounters.csv')
result = enc['readmitted_30d'].mean()   # is this the right denominator?
`,
        solution: `import pandas as pd

enc = pd.read_csv('encounters.csv')
result = enc.loc[enc['encounter_type'] == 'Inpatient', 'readmitted_30d'].mean()`,
        hint: 'Filter to `encounter_type == \'Inpatient\'` before taking the mean.',
        explanation: '62 readmissions ÷ 364 inpatient stays ≈ 17.0%. Averaging over all 3,000 encounters gives 2.1%, because the 2,636 non-inpatient rows are **structural zeros** (the outcome can\'t happen), not "not readmitted".',
      },
      {
        id: 'py-20-p3', type: 'python', concept: 'segment-outliers',
        prompt: 'Flag unusually large **card spending** transactions **within their own category**. Keep only spending rows (`category != \'Deposit\'`), make `spend = -amount`, and for each category compute the IQR fence `Q3 + 1.5 × (Q3 − Q1)` of `spend`. `result` = the **number** of spending transactions above their category\'s fence.',
        starter: `import pandas as pd

tx = pd.read_csv('transactions.csv')
sp = tx[tx['category'] != 'Deposit'].copy()
sp['spend'] = -sp['amount']

result = None  # your code here
`,
        solution: `import pandas as pd

tx = pd.read_csv('transactions.csv')
sp = tx[tx['category'] != 'Deposit'].copy()
sp['spend'] = -sp['amount']

g = sp.groupby('category')['spend']
q1 = g.transform(lambda s: s.quantile(0.25))
q3 = g.transform(lambda s: s.quantile(0.75))
sp['outlier'] = sp['spend'] > q3 + 1.5 * (q3 - q1)
result = int(sp['outlier'].sum())`,
        hint: '`groupby(\'category\')[\'spend\'].transform(lambda s: s.quantile(0.75))` returns each row\'s category Q3, aligned to the rows. Do the same for Q1, then compare.',
        explanation: '47 transactions, and **all 47 are confirmed fraud** (check with `sp.loc[sp[\'outlier\'], \'is_fraud\'].mean()`). A single global fence flags 501 rows, nearly all ordinary Travel purchases, and catches only 24 frauds. Segment first, then look for outliers: `transform` is the pandas version of a window function `PARTITION BY category`.',
      },
      {
        id: 'py-20-p4', type: 'python', concept: 'data-quality',
        prompt: 'Data-quality check on the product tables: how many users have a **paid `current_plan`** (not `Free`) but a subscription whose `status` is **canceled**? Store the count in `result`.',
        starter: `import pandas as pd

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')

result = None  # your code here
`,
        solution: `import pandas as pd

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')

m = users.merge(subs[['user_id', 'status']], on='user_id', how='left', validate='one_to_one')
result = int(((m['current_plan'] != 'Free') & (m['status'] == 'canceled')).sum())`,
        hint: 'LEFT-join `subscriptions[[\'user_id\', \'status\']]` onto users, then count rows where `current_plan != \'Free\'` and `status == \'canceled\'`.',
        explanation: '64 users still show Pro or Team although they canceled: `current_plan` is stale. Any "paid users" metric built on it would be inflated (295 instead of 231 active). This is exactly the kind of rule you write as a check in step 7.',
      },
      {
        id: 'py-20-p5', type: 'python', concept: 'iqr-function',
        prompt: 'Write a reusable function `iqr_outliers(s)` that takes a numeric Series and returns a **boolean Series** (same index) that is `True` where a value is below `Q1 − 1.5·IQR` or above `Q3 + 1.5·IQR`. Missing values must come back as `False`. (Graded by tests on several Series.)',
        starter: `import pandas as pd

def iqr_outliers(s):
    pass  # your code here
`,
        solution: `import pandas as pd

def iqr_outliers(s):
    q1, q3 = s.quantile([0.25, 0.75])
    iqr = q3 - q1
    return (s < q1 - 1.5 * iqr) | (s > q3 + 1.5 * iqr)`,
        resultVar: '',
        check: `import pandas as pd
s = pd.Series([1, 2, 3, 4, 100])
r = iqr_outliers(s)
assert isinstance(r, pd.Series), "Return a pandas Series of True/False."
assert r.tolist() == [False, False, False, False, True], f"For [1, 2, 3, 4, 100] expected only 100 flagged, got {r.tolist()}."
low = iqr_outliers(pd.Series([-50, 10, 11, 12, 13]))
assert low.tolist() == [True, False, False, False, False], "Values far BELOW Q1 are outliers too."
n = iqr_outliers(pd.Series([1.0, 2.0, None, 3.0, 50.0]))
assert n.tolist() == [False, False, False, False, True], f"NaN should be False (got {n.tolist()})."
idx = iqr_outliers(pd.Series([5, 6, 7, 70], index=[10, 20, 30, 40]))
assert list(idx.index) == [10, 20, 30, 40], "Keep the input's index so the mask lines up with the data."`,
        hint: '`q1, q3 = s.quantile([0.25, 0.75])`, then combine two comparisons with `|`. Comparisons with NaN are already False.',
        explanation: 'Comparisons with NaN return False, so missing values are never flagged, and the result keeps the input index, so you can use it directly as `df[iqr_outliers(df[\'x\'])]` or inside `groupby(...).transform(iqr_outliers)` for per-segment flags.',
      },
    ],
    quiz: [
      {
        id: 'py-20-q1', type: 'mcq', concept: 'eda-order',
        prompt: 'You receive a new claims extract. What should you check **before** making any chart?',
        choices: [
          'What one row represents, whether the key is unique, and whether joins keep the row count',
          'The correlation matrix of every numeric column',
          'A histogram of every column',
          'Whether a regression on the target is significant',
        ],
        answer: 0,
        explanation: 'Grain and keys come first: if a claim appears twice or a join multiplies rows, every later chart and statistic is wrong. Correlations, histograms and models come after the structure is trusted.',
      },
      {
        id: 'py-20-q2', type: 'python', concept: 'segments',
        prompt: 'Collections by payer, **dollar-weighted**: for settled encounters only (drop rows with missing `paid_amount`), compute `sum(paid_amount) / sum(total_charge)` per payer, with missing `insurance_type` labeled **`Unknown`**. `result` = a Series indexed by payer (5 rows), unrounded.',
        starter: `import pandas as pd

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id', how='left')

result = None  # your code here
`,
        solution: `import pandas as pd

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id', how='left')

df['payer'] = df['insurance_type'].fillna('Unknown')
settled = df.dropna(subset=['paid_amount'])
g = settled.groupby('payer')[['paid_amount', 'total_charge']].sum()
result = g['paid_amount'] / g['total_charge']`,
        explanation: 'Commercial ≈ 0.82, Medicare ≈ 0.71, Medicaid ≈ 0.58, Self-pay ≈ 0.35 and Unknown ≈ 0.35. Without `fillna(\'Unknown\')`, `groupby` silently drops the 83 settled encounters with no payer (pandas excludes NaN keys by default, `dropna=True`).',
      },
      {
        id: 'py-20-q3', type: 'mcq', concept: 'skew',
        prompt: 'Billed charges have mean $5,135, median $1,739 and skew ≈ 3.1. A director asks for "the typical charge". What do you report?',
        choices: [
          'The median ($1,739), noting a long right tail of expensive stays pulls the mean up',
          'The mean ($5,135), because it uses every value',
          'The mean after deleting all IQR outliers',
          'The mode',
        ],
        answer: 0,
        explanation: 'For right-skewed money data the median describes a typical encounter; the mean is pulled up by a few large stays (it\'s still the right number for **totals and budgets**). Deleting real outliers changes the question, and the mode of a continuous variable is meaningless.',
      },
      {
        id: 'py-20-q4', type: 'python', concept: 'bivariate',
        prompt: 'Among **Inpatient** encounters only, compute the **Pearson correlation** between `length_of_stay` and `total_charge`. Store it (unrounded) in `result`.',
        starter: `import pandas as pd

enc = pd.read_csv('encounters.csv')
result = None  # your code here
`,
        solution: `import pandas as pd

enc = pd.read_csv('encounters.csv')
ip = enc[enc['encounter_type'] == 'Inpatient']
result = ip['length_of_stay'].corr(ip['total_charge'])`,
        explanation: 'r ≈ 0.015: essentially no linear relationship **in our data**. Across all encounters the correlation is ≈ 0.35, but only because non-inpatient rows all have stay length 0 and lower charges (a group effect, not a stay-length effect). Real hospital data would show a clear positive link, so this is a finding to flag, not to "fix".',
      },
      {
        id: 'py-20-q5', type: 'multi', concept: 'data-quality',
        prompt: 'Which of these are **data-quality red flags** worth raising before you analyze? (Select all that apply.)',
        choices: [
          'Many Medicare patients are under 65',
          'Claims from two years ago are still marked pending',
          'Patients with unknown insurance collect at the Self-pay rate',
          'Inpatient stays cost more than telehealth visits',
          'Charges are right-skewed',
        ],
        answers: [0, 1, 2],
        explanation: 'The first three contradict how the process normally works (Medicare is mostly 65+, claims settle within months, unknown payer may be a registration gap): ask the data owner. Inpatient costing more than telehealth and skewed charges are expected patterns, not problems.',
      },
      {
        id: 'py-20-q6', type: 'python', concept: 'duplicates',
        prompt: 'Event logs often contain duplicates from retries. How many rows of `events` are **exact duplicates of an earlier row when you ignore `event_id`** (same user, event name and time)? Store the count in `result`.',
        starter: `import pandas as pd

events = pd.read_csv('events.csv')
result = int(events.duplicated().sum())   # does this see them?
`,
        solution: `import pandas as pd

events = pd.read_csv('events.csv')
result = int(events.duplicated(subset=['user_id', 'event_name', 'event_time']).sum())`,
        explanation: '4 duplicates. `events.duplicated()` on all columns finds 0, because every row has a unique `event_id`. Surrogate keys hide duplicates: compare on the business columns (`subset=`, or `events.drop(columns=\'event_id\').duplicated()`). `duplicated()` marks the 2nd, 3rd… copy, so the count is the number of rows to remove.',
      },
      {
        id: 'py-20-q7', type: 'mcq', concept: 'outliers',
        prompt: '247 encounters exceed the IQR upper fence for `total_charge`. Nearly all are breast cancer, heart failure and pneumonia, about half of them inpatient stays. What do you do?',
        choices: [
          'Keep them: they are real, expensive care. Use medians or log scales, and consider segmenting by diagnosis',
          'Drop them so the mean becomes more representative',
          'Cap them at the fence (winsorize) before computing total revenue',
          'Replace them with the median charge',
        ],
        answer: 0,
        explanation: 'Outliers that are plausible and explained by the data are signal. Dropping, capping or replacing them would understate revenue and hide the most costly patients. Exclude values only when they\'re errors (impossible values), and document it.',
      },
      {
        id: 'py-20-q8', type: 'mcq', concept: 'correlation',
        prompt: 'In our data, `age` and `total_charge` have a correlation of about 0.00. Which conclusion is justified?',
        choices: [
          'There is no linear relationship between age and charge in this dataset; a nonlinear or within-group pattern is still possible, so check a groupby or scatter',
          'Age has no effect on healthcare costs in general',
          'Age and charge are independent, so age can be dropped from every model',
          'The correlation must be a bug, because older patients always cost more',
        ],
        answer: 0,
        explanation: 'A correlation summarizes only linear association in *this* data. It doesn\'t generalize to all healthcare (this data is synthetic), doesn\'t prove independence, and isn\'t automatically a bug, although a result that contradicts domain knowledge is worth flagging.',
      },
    ],
    takeaways: [
      'Use one checklist every time: question → shape/keys → missingness → univariate → bivariate → segments → outliers → data quality → findings.',
      'Ask why a value is missing before filling or dropping; keep unknown groups visible with fillna(\'Unknown\').',
      'Flag outliers within the right segment (groupby + transform); keep real extremes, fix errors, document both.',
      'Write findings as number + comparison + so-what, followed by explicit caveats ("in our data", what was excluded).',
    ],
    tips: [
      'Save your checklist as a notebook template with empty sections, and start every new dataset by duplicating it.',
      'Encode business rules as `assert` lines near the top of the notebook: when next month\'s extract breaks a rule, you find out immediately.',
    ],
    reflection: 'Walk through the EDA checklist for a dataset you know (any domain). For each step, name one concrete thing you would check and what you would do if it failed.',
  },
  // ------------------------------------------------------------------
  {
    id: 'py-21',
    title: 'Working with APIs and JSON',
    minutes: 60,
    objectives: [
      'Convert between JSON text and Python objects with the json module, and navigate nested data safely',
      'Flatten nested records into DataFrames with pd.json_normalize (record_path, meta, errors)',
      'Explain REST basics: GET, query parameters, status codes, authentication, rate limits and pagination',
      'Write a pagination loop and keep API keys out of code, notebooks and Git',
    ],
    body: `
## Why analysts touch APIs

Not all data sits in a warehouse you can query with SQL. Analysts regularly pull from **APIs**: a payment processor's transactions, an EHR's FHIR endpoint, a product-analytics export, a CRM, a government open-data portal. Nearly all of them return **JSON**. The job is always the same: *request → parse JSON → flatten into a table → check it → analyze*.

> In this app Python has **no internet access**, so code that calls a real API is shown as static blocks. Every runnable cell parses JSON text that looks exactly like what an API would return, so the parsing skills are fully hands-on.

## JSON in 60 seconds

JSON is text. The \`json\` module turns it into Python objects (\`json.loads\` = load **s**tring) and back (\`json.dumps\` = dump **s**tring):

| JSON | Python |
|---|---|
| object \`{"a": 1}\` | \`dict\` |
| array \`[1, 2]\` | \`list\` |
| string \`"x"\` | \`str\` |
| number \`1\`, \`1.5\` | \`int\`, \`float\` |
| \`true\` / \`false\` | \`True\` / \`False\` |
| \`null\` | \`None\` |

\`\`\`pyrun
import json

text = '{"patient_id": 12, "active": true, "insurance": null, "codes": ["I10", "E11.9"], "address": {"city": "Chicago", "state": "IL"}}'
rec = json.loads(text)
print(type(rec), rec['codes'][0], rec['address']['city'])

# Optional fields: .get() returns a default instead of raising KeyError
print(rec.get('insurance'), rec.get('email', 'not provided'))

# And back to text: indent for humans, default for compact transfer
print(json.dumps(rec, indent=2)[:120])
\`\`\`

- Nested objects are dicts inside dicts: chain the keys (\`rec['address']['city']\`).
- APIs often **omit** a key rather than sending \`null\`. Use \`.get(key, default)\` for anything optional.
- \`json.load(f)\` / \`json.dump(obj, f)\` (no **s**) read and write **files**. Save the raw response before you transform it: it makes your analysis reproducible.
- Gotcha: \`json.dumps(float('nan'))\` writes \`NaN\`, which is **not valid JSON**; other systems may reject it. Convert NaN to \`None\` before sending data out.

## REST basics

A REST API is a set of URLs (**endpoints**) you call with HTTP **methods**:

- **GET** reads data (\`GET /v1/payments?limit=100\`). Analysts mostly use GET.
- **POST** creates something or submits a query (some analytics APIs use POST for big report requests). PUT/PATCH update, DELETE deletes.
- **Query parameters** filter and page: \`?created_gte=2025-01-01&limit=100\`.
- **Headers** carry metadata, especially **authentication**: an API key or an OAuth access token, usually \`Authorization: Bearer <token>\`.

| Status | Meaning | What you do |
|---|---|---|
| 200 OK | success, body has the data | parse it |
| 201 Created / 204 No Content | success (created / nothing to return) | continue |
| 400 Bad Request | your parameters are wrong | read the error body, fix the request |
| 401 Unauthorized | missing or invalid credentials | check the key/token (expired?) |
| 403 Forbidden | authenticated, but not allowed | ask for the right scope/role |
| 404 Not Found | wrong URL or id | check the endpoint path |
| 429 Too Many Requests | rate limit hit | wait (\`Retry-After\` header), back off, retry |
| 500 / 502 / 503 | server problem | retry a few times with backoff, then alert |

Here is what a real call looks like with the \`requests\` library (static: it needs the internet):

\`\`\`python
import os
import requests

BASE = 'https://api.example.com/v1'
headers = {'Authorization': f"Bearer {os.environ['PAYMENTS_API_KEY']}"}   # key from the environment, never typed in code

resp = requests.get(f'{BASE}/payments',
                    params={'limit': 100, 'created_gte': '2025-01-01'},   # requests builds ?limit=100&created_gte=...
                    headers=headers,
                    timeout=30)                                            # never wait forever
resp.raise_for_status()        # turns a 4xx/5xx into an exception instead of parsing an error page
page = resp.json()             # same as json.loads(resp.text)
\`\`\`

## Flattening nested JSON: \`pd.json_normalize\`

\`pd.DataFrame(list_of_dicts)\` works for flat records. Real API records are nested, and \`json_normalize\` flattens them into dotted column names. Here is a simplified **FHIR** (the healthcare interoperability standard) search result: a *Bundle* of *Encounter* resources.

\`\`\`pyrun
import json
import pandas as pd

${FHIR_BUNDLE}
bundle = json.loads(bundle_json)
print(bundle['resourceType'], bundle['total'], 'entries')

enc = pd.json_normalize(bundle['entry'])          # one row per entry, nested keys → "resource.class.code"
enc = enc[['resource.id', 'resource.subject.reference', 'resource.class.code', 'resource.period.start', 'resource.period.end']]
enc.columns = ['encounter_id', 'patient_ref', 'class_code', 'start', 'end']
enc['patient_id'] = enc['patient_ref'].str.split('/').str[1].astype(int)   # "Patient/12" → 12
enc
\`\`\`

- Nested **objects** become dotted columns automatically.
- Missing keys become NaN (enc-104 is still in progress, so it has no \`end\`).
- References like \`"Patient/12"\` are strings; split them to get a key you can join to your patients table.
- **Lists** inside a record (here, \`diagnosis\`) stay as a Python list in one cell. That's what \`record_path\` is for.

### One row per list item: \`record_path\` and \`meta\`

\`record_path\` says "make one row per element of this list"; \`meta\` says "and copy these parent fields onto each row" (like a JOIN back to the parent). Insurance claims with line items are the classic case:

\`\`\`pyrun
import json
import pandas as pd

claims_json = """[
  {"claim_id": "CLM-1", "patient": {"id": 12, "plan": "Commercial"}, "status": "paid",
   "lines": [{"cpt": "99213", "charge": 150.0}, {"cpt": "85025", "charge": 40.0}]},
  {"claim_id": "CLM-2", "patient": {"id": 40}, "status": "pending",
   "lines": [{"cpt": "99284", "charge": 900.0}, {"cpt": "71046", "charge": 210.0}, {"cpt": "93010", "charge": 60.0}]},
  {"claim_id": "CLM-3", "patient": {"id": 77, "plan": "Medicaid"}, "status": "denied",
   "lines": []}
]"""
claims = json.loads(claims_json)

lines = pd.json_normalize(
    claims,
    record_path='lines',                                     # one row per line item
    meta=['claim_id', 'status', ['patient', 'id'], ['patient', 'plan']],   # nested meta = a list of keys
    errors='ignore',                                         # CLM-2 has no patient.plan → NaN instead of KeyError
)
print(lines)
print('claims in:', len(claims), ' claims out:', lines['claim_id'].nunique())
\`\`\`

Two traps you just saw:

- Without \`errors='ignore'\`, a missing **meta** key (\`patient.plan\` on CLM-2) raises \`KeyError\`. A missing **record_path** key raises \`KeyError\` regardless, so give records an empty list first (\`rec.setdefault('lines', [])\`).
- **CLM-3 has an empty \`lines\` list, so it vanished.** Three claims in, two out: a silent row drop, the JSON version of an INNER JOIN. If denied claims with no lines matter, count them separately from the parent table (\`pd.json_normalize(claims)\`).

An alternative that keeps every parent: normalize the parent, then \`explode\` the list column (one row per element, NaN for empty lists), then normalize the exploded dicts. Use whichever reads more clearly; always compare counts before and after.

## Pagination: getting *all* the data

APIs return results in **pages** (often 100 records). The response tells you whether more exists:

- **Cursor-based** (common for payments and events): \`"has_more": true\` plus a cursor/next id to pass back (\`starting_after=pay_003\`).
- **Page/offset-based**: \`?page=2\` or \`?offset=200\`, stop when a page comes back empty.
- **Link-based**: a \`next\` URL in the body or the \`Link\` header; follow it until it's missing.

The cell below defines \`fake_get(cursor)\`, which returns the same JSON a real payments API would (3 pages). The loop is exactly what you'd write against the real thing:

\`\`\`pyrun
import json
import pandas as pd

${PAY_API}
rows, cursor, calls = [], None, 0
while True:
    page = fake_get(cursor)          # real code: requests.get(url, params={'starting_after': cursor}, ...).json()
    calls += 1
    rows.extend(page['data'])
    if not page['has_more']:
        break
    cursor = page['next_cursor']

pay = pd.json_normalize(rows)
pay['amount_usd'] = pay['amount'] / 100                                # APIs often send money in cents (integers)
pay['created_at'] = pd.to_datetime(pay['created'], unit='s', utc=True)  # Unix seconds → timestamp (UTC)
print(f'{calls} calls, {len(pay)} payments')
pay[['id', 'status', 'amount_usd', 'created_at', 'customer.segment', 'payment_method.type']]
\`\`\`

Three habits from this cell:

- **Money in cents.** Many payment APIs send integer cents (\`12500\` = $125.00) to avoid floating-point rounding. Divide by 100 once, in one place, and name the column with its unit.
- **Unix timestamps are UTC.** \`pd.to_datetime(..., unit='s', utc=True)\`, then convert with \`.dt.tz_convert('America/Chicago')\` if the business reports in local time (a payment at 1 a.m. UTC belongs to the previous day in Chicago).
- **Reconcile.** Count rows (and sum amounts) against the source's own dashboard or a \`total\` field before trusting the pull.

In production you'd add **rate-limit handling**: on 429 or 5xx, sleep and retry with exponential backoff.

\`\`\`python
import time

def get_with_retry(session, url, params, max_retries=5):
    for attempt in range(max_retries):
        resp = session.get(url, params=params, timeout=30)
        if resp.status_code == 429 or resp.status_code >= 500:
            wait = int(resp.headers.get('Retry-After', 2 ** attempt))   # server's hint (seconds), else 1, 2, 4, 8…
            time.sleep(wait)
            continue
        resp.raise_for_status()        # other 4xx: a bug in our request, don't retry
        return resp.json()
    raise RuntimeError(f'Gave up after {max_retries} attempts: {url}')
\`\`\`

## Analytics exports: JSON Lines

Event exports (product analytics tools, logs) are often **JSON Lines**: one JSON object per line, so huge files can be streamed. pandas reads them with \`lines=True\`:

\`\`\`pyrun
import json
from io import StringIO
import pandas as pd

${EVENTS_JSONL}
# Option 1: pandas reads JSON Lines directly. In pandas 3, wrap literal text in StringIO
raw = pd.read_json(StringIO(export_text), lines=True)
print(raw.columns.tolist())           # 'properties' is still a column of dicts

# Option 2: parse each line, then flatten the nested properties
events = pd.json_normalize([json.loads(line) for line in export_text.splitlines()])
events['ts'] = pd.to_datetime(events['ts'])
events.head()
\`\`\`

- **pandas 3 change:** \`pd.read_json(some_text)\` treats a string as a **file path** (you get \`FileNotFoundError\`). Wrap literal JSON in \`io.StringIO\`. pandas 2.x only warned about this.
- Different events carry different properties (\`plan\` only on upgrades), so the flattened table is wide and sparse. That's normal: filter by \`event\` before using event-specific columns.
- From here it's the pandas you know: \`groupby('event').size()\` is \`SELECT event, COUNT(*) ... GROUP BY event\`.

## Secrets hygiene

API keys are passwords. Leaked keys are one of the most common security incidents, and notebooks make leaks easy.

- **Never hard-code a key** in a script or notebook cell, and never \`print\` it. Read it from an environment variable: \`os.environ['PAYMENTS_API_KEY']\`.
- For local work, keep keys in a \`.env\` file loaded with the \`python-dotenv\` package (\`load_dotenv()\`), and add \`.env\` to \`.gitignore\` **before** the first commit.
- **Notebook outputs are saved in the file.** If a cell displayed a token, a full response with personal data, or an error message containing the URL with \`?api_key=...\`, it's in the \`.ipynb\`. Clear outputs before committing.
- If a key is ever committed, **rotate it** (revoke and create a new one). Deleting the file doesn't remove it from Git history.
- Ask for **least privilege**: read-only keys, scoped to the data you need.
- *Healthcare*: patient data over FHIR is PHI. Use only approved systems and your organization's process; never move it to personal laptops, personal repos or unapproved AI tools.

## Common mistakes

- Pulling only the first page (100 rows) and analyzing it as if it were everything.
- Treating cents as dollars, or Unix seconds as milliseconds (dates in 1970 or year 57,000 are the giveaway).
- Not handling missing keys: one record without a field crashes the whole job.
- Retrying 4xx errors forever (fix the request instead), or retrying 429s instantly (you'll get blocked).
- Calling an API inside a loop over thousands of ids when a bulk or filtered endpoint exists.

> **Interview tip:** A common screen gives you a nested JSON response and asks for a table: say "I'll \`json_normalize\` with \`record_path\` for the list, \`meta\` for the parent fields, then check row counts against the parent". Know what 401 vs 403 vs 429 mean and how you'd paginate.

> **On the job:** *Healthcare*: EHR vendors expose FHIR APIs; resources link by references (\`Patient/12\`), so most work is flattening and joining. *Finance*: payment and banking APIs send amounts in minor units and times in UTC; daily totals must use the business's time zone to match accounting. *Product*: analytics tools export JSON Lines events whose property sets differ per event; agree on an event dictionary with engineering.

> **AI in practice:** Assistants often invent endpoints, parameters or response fields for APIs they half-remember. Treat AI-written API code as a draft: check every endpoint and parameter against the provider's documentation, print one raw response and compare it to the parsing code, and make sure it doesn't paste your key into the code.
`,
    resources: [
      yt('python requests api json tutorial pandas json_normalize', 'APIs and JSON with Python'),
      { title: 'Python docs: json module', url: 'https://docs.python.org/3/library/json.html', kind: 'docs' },
      { title: 'Requests: HTTP for Humans (documentation)', url: 'https://requests.readthedocs.io/en/latest/', kind: 'docs' },
    ],
    practice: [
      {
        id: 'py-21-p1', type: 'python', concept: 'json-navigate',
        prompt: 'Parse this FHIR-style **Patient** resource and build `result` = a dict with exactly these keys:\n\n- `\'id\'`: the resource id (string)\n- `\'family\'`: the family name of the name whose `use` is `\'official\'`\n- `\'first_given\'`: the first given name of that official name\n- `\'phone\'`: the `value` of the telecom entry whose `system` is `\'phone\'`\n- `\'email\'`: the email value, or `None` if there is no email entry',
        starter: `import json

patient_json = """{
  "resourceType": "Patient", "id": "12",
  "name": [{"use": "nickname", "given": ["Nate"]},
           {"use": "official", "family": "Garcia", "given": ["Noah", "James"]}],
  "telecom": [{"system": "phone", "value": "312-555-0142", "use": "mobile"}],
  "birthDate": "1987-04-26"
}"""
p = json.loads(patient_json)

result = None  # your code here
`,
        solution: `import json

patient_json = """{
  "resourceType": "Patient", "id": "12",
  "name": [{"use": "nickname", "given": ["Nate"]},
           {"use": "official", "family": "Garcia", "given": ["Noah", "James"]}],
  "telecom": [{"system": "phone", "value": "312-555-0142", "use": "mobile"}],
  "birthDate": "1987-04-26"
}"""
p = json.loads(patient_json)

official = next(n for n in p['name'] if n.get('use') == 'official')
phones = [t['value'] for t in p.get('telecom', []) if t.get('system') == 'phone']
emails = [t['value'] for t in p.get('telecom', []) if t.get('system') == 'email']
result = {
    'id': p['id'],
    'family': official['family'],
    'first_given': official['given'][0],
    'phone': phones[0] if phones else None,
    'email': emails[0] if emails else None,
}`,
        hint: 'Find the official name with a loop or `next(n for n in p[\'name\'] if n.get(\'use\') == \'official\')`. For telecom, filter the list by `system`; if the filtered list is empty, use `None`.',
        explanation: '`{\'id\': \'12\', \'family\': \'Garcia\', \'first_given\': \'Noah\', \'phone\': \'312-555-0142\', \'email\': None}`. Don\'t index by position (`p[\'name\'][0]` is the nickname); select list items by a field. Optional entries need a default instead of a crash.',
      },
      {
        id: 'py-21-p2', type: 'python', concept: 'json-normalize',
        prompt: 'Flatten the claims to **one row per line item** with `pd.json_normalize` (`record_path` + `meta`), then compute the **total line charge per claim**. `result` = a Series indexed by `claim_id`.',
        starter: `import json
import pandas as pd

claims = json.loads("""[
  {"claim_id": "CLM-1", "patient": {"id": 12}, "lines": [{"cpt": "99213", "charge": 150.0}, {"cpt": "85025", "charge": 40.0}]},
  {"claim_id": "CLM-2", "patient": {"id": 40}, "lines": [{"cpt": "99284", "charge": 900.0}, {"cpt": "71046", "charge": 210.0}, {"cpt": "93010", "charge": 60.0}]},
  {"claim_id": "CLM-4", "patient": {"id": 12}, "lines": [{"cpt": "99214", "charge": 220.0}]}
]""")

result = None  # your code here
`,
        solution: `import json
import pandas as pd

claims = json.loads("""[
  {"claim_id": "CLM-1", "patient": {"id": 12}, "lines": [{"cpt": "99213", "charge": 150.0}, {"cpt": "85025", "charge": 40.0}]},
  {"claim_id": "CLM-2", "patient": {"id": 40}, "lines": [{"cpt": "99284", "charge": 900.0}, {"cpt": "71046", "charge": 210.0}, {"cpt": "93010", "charge": 60.0}]},
  {"claim_id": "CLM-4", "patient": {"id": 12}, "lines": [{"cpt": "99214", "charge": 220.0}]}
]""")

lines = pd.json_normalize(claims, record_path='lines', meta=['claim_id', ['patient', 'id']])
result = lines.groupby('claim_id')['charge'].sum()`,
        hint: '`pd.json_normalize(claims, record_path=\'lines\', meta=[\'claim_id\'])` gives columns `cpt`, `charge`, `claim_id`. Then `groupby(\'claim_id\')[\'charge\'].sum()`.',
        explanation: 'CLM-1 = 190, CLM-2 = 1,170, CLM-4 = 220. `record_path` explodes the list into rows; `meta` copies the parent id onto each, like joining claim lines to the claim header and then `GROUP BY claim_id`.',
      },
      {
        id: 'py-21-p3', type: 'python', concept: 'pagination',
        prompt: '`fake_get(cursor)` behaves like a paginated payments API: call it with `None` for the first page, then with the page\'s `next_cursor` while `has_more` is true. Collect **all** payments and set `result` = the total **succeeded** amount in **dollars** (amounts are in cents).',
        starter: `import json
import pandas as pd

${PAY_API}
first = fake_get(None)
print(first['has_more'], first['next_cursor'], len(first['data']))

result = None  # your code here (all pages, succeeded only, in dollars)
`,
        solution: `import json
import pandas as pd

${PAY_API}
rows, cursor = [], None
while True:
    page = fake_get(cursor)
    rows.extend(page['data'])
    if not page['has_more']:
        break
    cursor = page['next_cursor']

pay = pd.DataFrame(rows)
result = pay.loc[pay['status'] == 'succeeded', 'amount'].sum() / 100`,
        hint: 'Loop: `page = fake_get(cursor)`, `rows.extend(page[\'data\'])`, stop when `page[\'has_more\']` is False, otherwise `cursor = page[\'next_cursor\']`. Then filter `status == \'succeeded\'` and divide the cents by 100.',
        explanation: '$3,315.99 across 5 succeeded payments on 3 pages. Using only the first page gives $2,625.00, a classic silent under-count. Failed and refunded payments are excluded because they didn\'t move money (a refund report would treat them separately).',
      },
      {
        id: 'py-21-p4', type: 'python', concept: 'json-lines',
        prompt: 'From the JSON Lines analytics export, compute the **upgrade rate by signup channel**: for each `properties.channel` on `signup` events, the share of those users who have an `upgrade` event. `result` = a Series indexed by channel (3 rows), unrounded.',
        starter: `import json
import pandas as pd

${EVENTS_JSONL}
events = pd.json_normalize([json.loads(line) for line in export_text.splitlines()])

result = None  # your code here
`,
        solution: `import json
import pandas as pd

${EVENTS_JSONL}
events = pd.json_normalize([json.loads(line) for line in export_text.splitlines()])

signups = events.loc[events['event'] == 'signup', ['user_id', 'properties.channel']]
upgraders = events.loc[events['event'] == 'upgrade', 'user_id']
signups['upgraded'] = signups['user_id'].isin(upgraders)
result = signups.groupby('properties.channel')['upgraded'].mean()`,
        hint: 'Take signup rows (user_id + `properties.channel`), mark `user_id.isin(...)` of the upgrade rows\' user ids, then `groupby(channel).mean()`.',
        explanation: 'Referral 1.0 (2 of 2), Organic 0.5, Paid Search 0.0. The channel lives on the **signup** event only, so you attach it to users first and then look up upgrades. With 5 users these rates mean nothing statistically; the pattern (user-level table first, then rate by segment) is what you\'ll reuse in the take-home.',
      },
      {
        id: 'py-21-p5', type: 'mcq', concept: 'rate-limits',
        prompt: 'Your pull loop starts getting **HTTP 429** responses with a `Retry-After: 30` header. What should the code do?',
        choices: [
          'Wait 30 seconds, then retry the same request; keep exponential backoff and a maximum number of retries',
          'Retry immediately in a tight loop until it succeeds',
          'Skip that page and continue with the next cursor',
          'Treat it as a credentials problem and request a new API key',
        ],
        answer: 0,
        explanation: '429 means "too many requests": you are rate-limited, not wrong. Respect `Retry-After`, back off, and cap retries. Hammering the API can get the key blocked; skipping pages silently loses data; 429 is unrelated to credentials (that\'s 401/403).',
      },
    ],
    quiz: [
      {
        id: 'py-21-q1', type: 'mcq', concept: 'json-types',
        prompt: 'What does this return?\n\n```python\njson.loads(\'{"paid": null, "active": true, "codes": ["I10"]}\')\n```',
        choices: [
          "{'paid': None, 'active': True, 'codes': ['I10']}",
          "{'paid': 'null', 'active': 'true', 'codes': ['I10']}",
          "{'paid': nan, 'active': 1, 'codes': 'I10'}",
          'A pandas DataFrame with one row',
        ],
        answer: 0,
        explanation: 'JSON `null` → `None`, `true` → `True`, arrays → lists, objects → dicts. The values are real Python objects, not strings; pandas turns `None` into NaN only once the data is in a DataFrame.',
      },
      {
        id: 'py-21-q2', type: 'python', concept: 'json-normalize',
        prompt: 'Using the FHIR bundle, build **one row per diagnosis** with three columns in this order: `encounter_id` (e.g. `enc-101`), `patient_id` (an **int**, from `"Patient/12"`), `diagnosis` (the condition\'s `display`). Encounters without a `diagnosis` list should simply not appear. Store it in `result`.',
        starter: `import json
import pandas as pd

${FHIR_BUNDLE}
bundle = json.loads(bundle_json)
resources = [e['resource'] for e in bundle['entry']]

result = None  # your code here
`,
        solution: `import json
import pandas as pd

${FHIR_BUNDLE}
bundle = json.loads(bundle_json)
resources = [e['resource'] for e in bundle['entry']]

for r in resources:
    r.setdefault('diagnosis', [])          # record_path must exist in every record
dx = pd.json_normalize(resources, record_path='diagnosis', meta=['id', ['subject', 'reference']])
result = pd.DataFrame({
    'encounter_id': dx['id'],
    'patient_id': dx['subject.reference'].str.split('/').str[1].astype(int),
    'diagnosis': dx['condition.display'],
})`,
        explanation: '5 rows: enc-101 (Heart failure, Essential hypertension), enc-102 (Type 2 diabetes), enc-103 (Chest pain, Heart failure). enc-104 has no `diagnosis` key, so `json_normalize` with `record_path=\'diagnosis\'` would raise `KeyError` unless you add an empty list first (or skip such records). A list comprehension over `r.get(\'diagnosis\', [])` works too.',
      },
      {
        id: 'py-21-q3', type: 'mcq', concept: 'status-codes',
        prompt: 'Your token is valid, but requests to `/v1/payouts` return **403**, while `/v1/payments` works. What is the most likely cause?',
        choices: [
          'The key is authenticated but lacks permission (scope/role) for payouts',
          'The token is missing from the request',
          'You are sending requests too fast',
          'The server is down',
        ],
        answer: 0,
        explanation: '403 Forbidden = "I know who you are, but you may not do this": ask for the right scope. A missing or invalid token is 401, rate limiting is 429, and server problems are 5xx (and /payments works, so the server is up).',
      },
      {
        id: 'py-21-q4', type: 'python', concept: 'pagination',
        prompt: 'Write a function `fetch_all(get_page)` that returns a **list of all records** from a cursor-paginated API. `get_page(cursor)` returns a dict with `data` (list), `has_more` (bool) and `next_cursor`. Start with `cursor=None`. (Graded by tests with several fake APIs, including one with a single empty page.)',
        starter: `def fetch_all(get_page):
    pass  # your code here
`,
        solution: `def fetch_all(get_page):
    records, cursor = [], None
    while True:
        page = get_page(cursor)
        records.extend(page['data'])
        if not page['has_more']:
            return records
        cursor = page['next_cursor']`,
        resultVar: '',
        check: `calls = []
pages = {None: {'data': [1, 2], 'has_more': True, 'next_cursor': 'a'},
         'a': {'data': [3], 'has_more': True, 'next_cursor': 'b'},
         'b': {'data': [4, 5], 'has_more': False, 'next_cursor': None}}
def api(cursor):
    calls.append(cursor)
    return pages[cursor]
out = fetch_all(api)
assert out == [1, 2, 3, 4, 5], f"Expected all 5 records in order, got {out!r}."
assert calls == [None, 'a', 'b'], f"Call the API with None first, then each next_cursor. Your calls: {calls!r}."
single = fetch_all(lambda c: {'data': ['x'], 'has_more': False, 'next_cursor': None})
assert single == ['x'], "A single page (has_more False) should return its records."
empty = fetch_all(lambda c: {'data': [], 'has_more': False, 'next_cursor': None})
assert empty == [], "An empty first page should return an empty list."`,
        explanation: 'Accumulate each page\'s `data`, stop when `has_more` is False, otherwise pass `next_cursor` back. Passing the API call in as a function (`get_page`) also makes the loop testable without a network, exactly how this check works.',
      },
      {
        id: 'py-21-q5', type: 'multi', concept: 'secrets',
        prompt: 'Which practices keep API keys safe? (Select all that apply.)',
        choices: [
          'Read the key from an environment variable or a git-ignored .env file',
          'Clear notebook outputs before committing, in case a cell displayed a key or sensitive response',
          'If a key was committed, rotate it (revoke and replace)',
          'Put the key in a private GitHub repo, since nobody else can see it',
          'Delete the file containing the key in a new commit, which removes it from history',
        ],
        answers: [0, 1, 2],
        explanation: 'Environment variables / .env + .gitignore, clean outputs and rotation are the core habits. Private repos get shared, forked or made public later (the key goes with them), and a new commit doesn\'t erase the key from earlier commits in Git history.',
      },
      {
        id: 'py-21-q6', type: 'mcq', concept: 'pandas3-read-json',
        prompt: 'In pandas 3, `pd.read_json(export_text, lines=True)` where `export_text` holds JSON Lines **text** raises `FileNotFoundError`. Why, and what is the fix?',
        choices: [
          'pandas 3 treats a plain string as a file path; wrap the text in io.StringIO(export_text)',
          'JSON Lines is not supported by pandas; use json.loads on the whole text',
          'lines=True only works with URLs',
          'The text must be converted to bytes with .encode() first',
        ],
        answer: 0,
        explanation: 'Passing literal JSON to `read_json` was deprecated in pandas 2.1 and pandas 3 interprets strings as paths/URLs. `StringIO` makes the text look like a file. `json.loads` on the whole JSON Lines text would fail (it\'s many objects, not one).',
      },
      {
        id: 'py-21-q7', type: 'python', concept: 'cents-timestamps',
        prompt: 'Pull all pages from `fake_get`, then compute **succeeded** payment totals in **dollars per UTC calendar day**. `result` = a Series whose index is the date as text `YYYY-MM-DD` and whose values are dollars (unrounded).',
        starter: `import json
import pandas as pd

${PAY_API}
result = None  # your code here
`,
        solution: `import json
import pandas as pd

${PAY_API}
rows, cursor = [], None
while True:
    page = fake_get(cursor)
    rows.extend(page['data'])
    if not page['has_more']:
        break
    cursor = page['next_cursor']

pay = pd.json_normalize(rows)
pay = pay[pay['status'] == 'succeeded']
day = pd.to_datetime(pay['created'], unit='s', utc=True).dt.strftime('%Y-%m-%d')
result = (pay['amount'] / 100).groupby(day).sum()`,
        explanation: '2025-01-02: $125.00, 2025-01-03: $2,518.99, 2025-01-04: $640.00, 2025-01-05: $32.00. `unit=\'s\'` reads Unix seconds (use `unit=\'ms\'` for milliseconds). Grouping by UTC day vs local day can move late-evening payments between days, so state which one you used.',
      },
      {
        id: 'py-21-q8', type: 'numeric', concept: 'rate-limits',
        prompt: 'You need 25,000 records. The API returns at most 100 per page and allows **60 requests per minute**. What is the minimum time, in **minutes**, to pull everything? (2 decimals)',
        answer: 4.17,
        tolerance: 0.01,
        explanation: '25,000 / 100 = 250 requests; 250 / 60 ≈ 4.17 minutes. Back-of-the-envelope math like this tells you whether to run a pull in a notebook or schedule it as a job, and why a bulk export endpoint is worth asking for.',
      },
    ],
    takeaways: [
      'json.loads / json.dumps convert text ↔ dicts and lists; use .get(key, default) for optional fields.',
      'pd.json_normalize flattens nested objects; record_path makes one row per list item and meta copies parent fields. Watch for records with empty lists silently disappearing.',
      'Status codes tell you what to fix: 401 credentials, 403 permissions, 404 path, 429 slow down, 5xx retry with backoff. Always paginate until has_more is false.',
      'Keys live in environment variables or a git-ignored .env, never in code or notebook outputs; rotate any key that leaks.',
    ],
    tips: [
      'Save the raw JSON of every pull (json.dump to a dated file) before transforming it; when numbers look wrong later, you can re-parse instead of re-calling the API.',
      'Print one raw record with json.dumps(record, indent=2) before writing any parsing code: you will see the real nesting, not the one in the docs.',
    ],
    reflection: 'Explain to a teammate how you would turn a paginated API of nested claim records into a one-row-per-line-item DataFrame, including how you would check that no claims were lost.',
  },
  // ------------------------------------------------------------------
  {
    id: 'py-22',
    title: 'Take-home project: an end-to-end notebook',
    minutes: 120,
    objectives: [
      'Explain how take-home assignments are graded and plan a time-boxed notebook around that rubric',
      'Frame a business question as a precise metric, then clean and validate the data with documented checks',
      'Run the analysis end to end: segment rates, one appropriate statistical test with an effect size, and 2–3 clear charts',
      'Write recommendations with caveats, and publish the notebook as a reproducible GitHub portfolio project',
    ],
    body: `
## What a take-home is, and how it's graded

Many analyst and product data science hiring loops include a **take-home**: a dataset, a business question and a deadline (often a few hours of work, sometimes a few days to submit). You return a notebook or short report, and later you may present it. Graders are usually the analysts you'd work with. They read a lot of these, quickly, and look for the same things:

| What they check | What "strong" looks like | Common ways to lose points |
|---|---|---|
| **Framing** | The question restated as a metric, with assumptions written down | Jumping into code; answering a different question |
| **Data handling** | Keys, duplicates, missing values and stale fields checked and documented | Silent row drops; trusting a field without checking it |
| **Correctness** | Numbers that reconcile (counts add up, joins keep rows) | Wrong denominator, double counting after a join |
| **Rigor** | A suitable test, an effect size with an interval, sample sizes shown | p-value worship; testing ten things and reporting the best one |
| **Communication** | Summary first; 2–3 charts with takeaway titles; plain language | 30 charts, no conclusion; jargon for a business audience |
| **Judgment** | Recommendations tied to evidence, caveats, next steps | Causal claims from observational data; ignoring business cost |
| **Reproducibility** | Runs top to bottom; clean, commented code | Cells that only work in a certain order; hard-coded paths |

Two rules decide most outcomes: **put the answer first**, and **respect the time box**. A focused notebook that answers the question with honest caveats beats an ambitious one that runs out of time. If the instructions say "about 3–4 hours", spend that, and list what you'd do next with more time.

### A notebook outline that works

1. **Summary** (written last, read first): the answer in 3–5 bullets, with numbers.
2. **Question and assumptions**: metric definitions, data window, anything you had to decide.
3. **Data and cleaning**: checks, issues found, what you changed.
4. **Analysis**: the main cuts, then the deeper one.
5. **Statistical test**: what you tested, why that test, result with an effect size.
6. **Recommendations and caveats**, then **next steps**.
7. **Appendix**: extra cuts that didn't make the main story.

Below is a full guided project on the practice data. You can run every step here, and the same code runs in Jupyter on your computer (CSV downloads for the three tables are on this page).

## The prompt

> *You are a product analyst at a project-management app. The Head of Growth writes: "We want more paying customers from our 2025 signups. Which signup segments convert to paid, and where should we focus product and marketing effort? Please send a notebook with your analysis and recommendations." Data: \`users\`, \`events\`, \`subscriptions\`.*

## Step 1: frame the question

Turn the vague ask into definitions *before* writing analysis code:

- **Unit:** one user (1,500 users who signed up in 2025).
- **Conversion:** the user **ever started a paid subscription** (has a row in \`subscriptions\`). Not \`current_plan\`, which we'll check in step 2.
- **Segments:** \`device\` and \`acquisition_channel\` (known at signup, so they can't be caused by upgrading), plus early engagement as a leading indicator.
- **Secondary:** paying now (status \`active\`), and revenue (monthly price of active subscriptions).
- **Out of scope / not in data:** marketing cost per channel, so we can't compute return on spend.

## Step 2: load, validate and clean

\`\`\`pyrun
import pandas as pd

users = pd.read_csv('users.csv')
events = pd.read_csv('events.csv')
subs = pd.read_csv('subscriptions.csv')
print('raw shapes:', users.shape, events.shape, subs.shape)

# Keys and grain
assert users['user_id'].is_unique
assert subs['user_id'].is_unique, 'expected at most one subscription per user'
assert subs['user_id'].isin(users['user_id']).all(), 'subscription for an unknown user'

# Duplicate events: same user, event and time (event_id differs, so compare business columns)
dups = events.duplicated(subset=['user_id', 'event_name', 'event_time'])
print('duplicate events removed:', dups.sum())
events = events[~dups]

# Is current_plan trustworthy? Compare it with subscription status
check = users.merge(subs[['user_id', 'status']], on='user_id', how='left', validate='one_to_one')
print(pd.crosstab(check['current_plan'], check['status'].fillna('never subscribed')))

# Data window: did every 2025 signup have time to convert?
up = events[events['event_name'] == 'upgrade'].merge(users[['user_id', 'signup_date']], on='user_id')
days_to_upgrade = (pd.to_datetime(up['event_time']) - pd.to_datetime(up['signup_date'])).dt.days
print('max days signup → upgrade:', days_to_upgrade.max(), '| last event in log:', events['event_time'].max())
\`\`\`

What the checks found, written the way you'd write them in the notebook:

- **4 duplicate events** removed (same user, event and timestamp).
- **\`current_plan\` is stale:** 64 users who canceled still show Pro or Team. "Paid users" from \`current_plan\` would be 295; truly paying now is 231. We use \`subscriptions\` instead.
- **Window:** in our data every upgrade happens within 45 days of signup, and the event log runs to March 2026, so even December signups had a full window. (In a real take-home, recent signups often haven't had time to convert. Compare cohorts with equal follow-up, such as "converted within 30 days".)

## Step 3: the user-level table and segment rates

Every later step uses one tidy table with **one row per user**. Building it once, with a \`validate\`d join, avoids most errors. (Each cell here repeats these setup lines because cells run independently; in Jupyter you'd run them once at the top.)

\`\`\`pyrun
${BUILD}
print(f"Users: {len(u):,}  converted: {u['upgraded'].sum()} ({u['upgraded'].mean():.1%})  paying now: {u['paying_now'].sum()}")

def rate_by(col):
    t = u.groupby(col)['upgraded'].agg(users='size', converted='sum', rate='mean')
    return t.sort_values('rate', ascending=False)

print(rate_by('device').round(3))
rate_by('acquisition_channel').round(3)
\`\`\`

- Overall conversion is **19.7%** (295 of 1,500).
- **Device:** Web 24.9% vs iOS 19.8% vs Android 16.2%.
- **Channel:** Referral 26.0% and Email 23.0% lead; Paid Search is lowest at 15.8%. Note the sizes: Email has only 113 users, so its rate is uncertain.
- Always show **n** next to a rate. A rate without its denominator can't be judged.

## Step 4: early engagement as a leading indicator

\`\`\`pyrun
${BUILD}
ev = events.copy()
ev['event_time'] = pd.to_datetime(ev['event_time'])
signup_time = ev[ev['event_name'] == 'signup'].set_index('user_id')['event_time']   # one signup per user

sessions = ev[ev['event_name'] == 'session_start'].copy()
sessions['days_since_signup'] = (sessions['event_time'] - sessions['user_id'].map(signup_time)).dt.days
week1_users = sessions.loc[sessions['days_since_signup'] < 7, 'user_id'].unique()
u['active_week1'] = u['user_id'].isin(week1_users)

print(u.groupby('active_week1')['upgraded'].agg(users='size', rate='mean').round(3))
u.groupby('acquisition_channel')['active_week1'].mean().sort_values(ascending=False).round(3)
\`\`\`

Users with at least one session in their first 7 days convert at **34%** vs **13%** for the rest. Referral users are the most likely to be active in week 1 (46%). Two caveats a grader will look for:

- This is **correlation**: engaged users both return early and upgrade. It suggests onboarding experiments; it doesn't prove that pushing sessions causes upgrades.
- Check for **leakage**: some week-1 sessions could happen *after* the upgrade (upgrades start on day 3). Counting only sessions before the upgrade gives nearly the same split (33% vs 13%), so the pattern holds.

## Step 5: one statistical test, with an effect size

The cleanest claim is about **device** (3 groups, decent sample sizes). Test it, then size the main difference:

\`\`\`pyrun
${BUILD}
from scipy import stats
from statsmodels.stats.proportion import proportions_ztest, confint_proportions_2indep

# 1) Does conversion differ across devices at all? (chi-square test of independence)
table = pd.crosstab(u['device'], u['upgraded'])
chi2, p, dof, expected = stats.chi2_contingency(table)
print(f'device × converted: chi2 = {chi2:.2f}, dof = {dof}, p = {p:.4f}, smallest expected count = {expected.min():.0f}')

# 2) The comparison that matters for a decision: Web vs Android
c = u.groupby('device')['upgraded'].agg(['sum', 'size'])
z, p_wa = proportions_ztest(c.loc[['Web', 'Android'], 'sum'], c.loc[['Web', 'Android'], 'size'])
lo, hi = confint_proportions_2indep(c.loc['Web', 'sum'], c.loc['Web', 'size'], c.loc['Android', 'sum'], c.loc['Android', 'size'])
diff = c.loc['Web', 'sum'] / c.loc['Web', 'size'] - c.loc['Android', 'sum'] / c.loc['Android', 'size']
print(f'Web − Android: {diff:+.1%} (95% CI {lo:+.1%} to {hi:+.1%}), z = {z:.2f}, p = {p_wa:.4f}')

# 3) Channel, for comparison
chi2_ch, p_ch, dof_ch, _ = stats.chi2_contingency(pd.crosstab(u['acquisition_channel'], u['upgraded']))
print(f'channel × converted: chi2 = {chi2_ch:.2f}, dof = {dof_ch}, p = {p_ch:.3f}')
\`\`\`

How to read this (the stats track, applied):

- **Device:** χ² p ≈ 0.009, so conversion differs by device. Web converts **8.7 points** more than Android (95% CI ≈ +3.1 to +14.6 points, p ≈ 0.002). The interval is what a manager needs: even the low end is a meaningful gap.
- **Channel:** p ≈ 0.052. Suggestive, not conclusive at the 5% level. Don't round it down to "significant". And don't hunt through all 10 channel pairs for the smallest p-value; if you report a pairwise result (Referral vs Paid Search), say it was chosen after looking and correct for multiple comparisons (Bonferroni: 0.05 / 10 = 0.005).
- Expected counts are all well above 5, so the chi-square approximation is fine.

**Both at once.** Device and channel could be tangled (what if Web users mostly come from Referral?). A logistic regression (previewed at the end of py-19) estimates each while holding the other fixed:

\`\`\`pyrun
${BUILD}
import numpy as np
import statsmodels.formula.api as smf

u['converted'] = u['upgraded'].astype(int)
model = smf.logit("converted ~ C(device, Treatment('Android')) + C(acquisition_channel, Treatment('Paid Search'))", data=u).fit(disp=0)
out = pd.DataFrame({'odds_ratio': np.exp(model.params), 'p_value': model.pvalues}).round(3)
out.index = out.index.str.replace(r"C\\((\\w+), Treatment\\('[^']+'\\)\\)\\[T\\.", '', regex=True).str.rstrip(']')
out
\`\`\`

Web's odds of converting are ≈ 1.7× Android's (p ≈ 0.004) **after accounting for channel**, and Referral ≈ 1.8× Paid Search (p ≈ 0.007) after accounting for device. Use this as a robustness check; in the summary, keep the plain rates and the difference with its CI.

## Step 6: charts that carry the story

Two or three charts are enough. Each gets a title that states the takeaway, a percent axis, and uncertainty where it matters.

\`\`\`pyrun
${BUILD}
import matplotlib.pyplot as plt
import matplotlib.ticker as mtick
from statsmodels.stats.proportion import proportion_confint

def rate_table(col):
    t = u.groupby(col)['upgraded'].agg(converted='sum', users='size')
    t['rate'] = t['converted'] / t['users']
    t['lo'], t['hi'] = proportion_confint(t['converted'], t['users'], method='wilson')
    return t.sort_values('rate')

fig, axes = plt.subplots(1, 2, figsize=(11, 3.8), layout='constrained')
for ax, col, title in [(axes[0], 'device', 'Web users convert most, Android least'),
                       (axes[1], 'acquisition_channel', 'Referral leads; channel gaps are less certain')]:
    t = rate_table(col)
    ax.barh(t.index, t['rate'], xerr=[t['rate'] - t['lo'], t['hi'] - t['rate']], capsize=3, color='#4C72B0')
    ax.axvline(u['upgraded'].mean(), color='gray', linestyle='--', linewidth=1)
    ax.xaxis.set_major_formatter(mtick.PercentFormatter(xmax=1.0))
    ax.set_title(title)
    ax.set_xlabel('Converted to paid (95% CI); dashed = overall 19.7%')
plt.show()
\`\`\`

- Horizontal bars, sorted: easy to read and the labels fit.
- **Error bars** (Wilson 95% intervals) show at a glance why the device story is firmer than the channel story: Email's interval is wide because it has only 113 users.
- The dashed reference line (overall rate) answers "compared with what?".

A third chart for the engagement finding:

\`\`\`pyrun
${BUILD}
import matplotlib.pyplot as plt
import matplotlib.ticker as mtick

ev = events.copy()
ev['event_time'] = pd.to_datetime(ev['event_time'])
signup_time = ev[ev['event_name'] == 'signup'].set_index('user_id')['event_time']
s = ev[ev['event_name'] == 'session_start']
first_week = s.loc[(s['event_time'] - s['user_id'].map(signup_time)).dt.days < 7, 'user_id'].unique()
u['week1'] = u['user_id'].isin(first_week).map({True: 'Active in week 1', False: 'Not active in week 1'})

rates = u.groupby('week1')['upgraded'].mean()
fig, ax = plt.subplots(figsize=(6, 3))
ax.bar(rates.index, rates.values, color=['#C44E52', '#4C72B0'])
ax.yaxis.set_major_formatter(mtick.PercentFormatter(xmax=1.0))
for i, v in enumerate(rates.values):
    ax.text(i, v + 0.01, f'{v:.0%}', ha='center')
ax.set_title('Users active in their first week convert ~2.7× as often')
ax.set_ylim(0, 0.42)
plt.show()
\`\`\`

## Step 7: revenue and retention, a quick sanity check

Conversion isn't the only thing Growth cares about. Two quick cuts protect you from a recommendation that backfires:

\`\`\`pyrun
${BUILD}
from scipy import stats

by_ch = u.groupby('acquisition_channel').agg(
    signups=('user_id', 'size'),
    subscribers=('upgraded', 'sum'),
    active_mrr=('monthly_price', lambda s: s[u.loc[s.index, 'paying_now']].sum()),
)
by_ch['mrr_per_signup'] = by_ch['active_mrr'] / by_ch['signups']

subscribed = u[u['upgraded']]
by_ch['churn_rate'] = subscribed.groupby('acquisition_channel')['status'].apply(lambda s: (s == 'canceled').mean())
p_churn = stats.chi2_contingency(pd.crosstab(subscribed['acquisition_channel'], subscribed['status']))[1]
print(f'churn differs by channel? p = {p_churn:.2f}')
by_ch.sort_values('mrr_per_signup', ascending=False).round(2)
\`\`\`

- **MRR per signup** (monthly recurring revenue from active subscriptions ÷ signups): Referral ≈ $3.35 vs Paid Search ≈ $2.22. Without **cost** per signup we can't say which channel is more profitable: say so explicitly.
- **Churn among subscribers doesn't differ detectably by channel** (p ≈ 0.69). Channel matters for *getting* subscribers, not (in our data) for keeping them.

## Step 8: recommendations with caveats

This is what goes in the summary cell at the top:

> **Summary.** 19.7% of 2025 signups converted to paid (295 of 1,500); 231 are paying now.
> 1. **Device is the clearest lever.** Web converts at 24.9% vs 16.2% on Android (+8.7 points, 95% CI +3.1 to +14.6). *Recommend:* investigate the Android upgrade flow (pricing page, paywall, payment method) and test prompts that move engaged mobile users to the web app.
> 2. **Early engagement predicts conversion.** Users active in their first week convert at 34% vs 13%. *Recommend:* an onboarding experiment (A/B test) aimed at a second session in week 1. Correlation only, which is why we propose a test, not a rollout.
> 3. **Referral looks like the best channel** (26.0% conversion, highest MRR per signup), but the overall channel difference is borderline (p ≈ 0.052). *Recommend:* keep investing in referral, and get cost-per-signup data before moving Paid Search budget.
>
> **Caveats.** Observational data: device and channel describe *who* users are, not causes. No marketing cost data. \`current_plan\` is stale (64 canceled users still show a paid plan); we used subscriptions. Data are from one year of signups.
> **Next steps.** Cost per channel → ROI; Android funnel step-by-step; design the onboarding A/B test (sample size from the experiments lessons).

Notice each recommendation is **evidence → action → how sure we are**.

## Grade yourself: the rubric

| Area (points) | Full marks when… |
|---|---|
| Framing (2) | Question restated, metric and unit defined, assumptions listed |
| Data checks (3) | Keys, duplicates, missing values, stale fields and the data window checked, with results written down |
| Correctness (3) | Counts reconcile (1,500 users, 295 converted, 231 paying); joins validated |
| Statistics (3) | Suitable test, effect size with CI, sample sizes shown, no p-hacking |
| Charts (3) | 2–3 charts, sorted, labeled, percent axes, takeaway titles, uncertainty shown |
| Recommendations (4) | Tied to evidence, actionable, caveated, with next steps |
| Reproducibility (2) | Restart & Run All works; no hard-coded paths; tidy code with comments |

16+ of 20 is a strong submission. Score your own notebook honestly, or swap with a friend.

## Publish it as a portfolio project

A take-home-style notebook on public or synthetic data is one of the best portfolio pieces for analyst roles, because it shows exactly what the job is. Structure the repo like this:

\`\`\`text
signup-conversion-analysis/
├── README.md                 ← question, answer (3 bullets), 1–2 charts, how to run
├── conversion_analysis.ipynb
├── requirements.txt          ← pandas, matplotlib, scipy, statsmodels (with versions)
├── data/                     ← small public or synthetic CSVs only
└── .gitignore                ← .env, .ipynb_checkpoints/, large raw files
\`\`\`

- **Restart & Run All** before every commit, so the saved outputs match the code.
- GitHub displays \`.ipynb\` files in the browser; if a large notebook doesn't render, link an HTML export (\`jupyter nbconvert --to html conversion_analysis.ipynb\`) or nbviewer.
- The **README is the cover letter**: most visitors read only that. Lead with the business question and the answer.
- **Never publish a company's take-home prompt or data** unless they say you may (many ask you not to). Rebuild the idea on public data (Kaggle, government open data) or on this app's synthetic tables, and say the data is synthetic.
- No secrets, no PHI or real customer data, no absolute paths like \`C:/Users/you/...\`.
- Pin versions in \`requirements.txt\` (this app runs pandas 3.0; many employers still run 2.x).

> **Interview tip:** Expect a follow-up call where you present the take-home in 10–15 minutes. Lead with the summary, show 2–3 charts, then invite questions. Prepare for "what would you do with more time?", "how confident are you?" and "what if the CFO says it's just noise?" (answer with the CI and the sample sizes).

> **On the job:** The same structure is a weekly deliverable. *Healthcare*: "which clinics have the highest no-show rate, and why?" *Finance*: "which customer segments drive fraud losses?" *Product*: "why did conversion drop last month?" Question → checks → segments → test → recommendation with caveats.

> **AI in practice:** Read the take-home rules: some companies allow AI assistants, some don't, and some ask you to disclose use. Where allowed, use it for boilerplate (plot formatting, docstrings), not for judgment calls. Re-derive every number it produces, and be ready to explain every line in the follow-up interview.
`,
    resources: [
      yt('data analyst take home assignment example walkthrough', 'Take-home assignment walkthroughs'),
      yt('data analyst portfolio project github jupyter notebook', 'Publishing a portfolio project on GitHub'),
      { title: 'Project Jupyter documentation', url: 'https://docs.jupyter.org/en/latest/', kind: 'docs' },
    ],
    downloads: ['users', 'events', 'subscriptions'],
    practice: [
      {
        id: 'py-22-p1', type: 'python', concept: 'metric-definition',
        prompt: 'How many users are **paying right now**? Use `subscriptions` (status `active`), not the stale `current_plan` field. Store the count in `result`.',
        starter: `import pandas as pd

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')

result = int((users['current_plan'] != 'Free').sum())   # trustworthy?
`,
        solution: `import pandas as pd

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')

result = int((subs['status'] == 'active').sum())`,
        hint: 'Count rows of `subs` where `status == \'active\'` (there is at most one subscription per user).',
        explanation: '231 users pay now. `current_plan` says 295, because 64 canceled users still show Pro or Team. 295 is the right number for "ever converted", 231 for "paying now": define the metric before computing it.',
      },
      {
        id: 'py-22-p2', type: 'python', concept: 'segment-rates',
        prompt: 'Build the user-level table (users LEFT-joined to subscriptions; `upgraded` = the user has a subscription) and compute the **conversion rate by `device`**. `result` = a Series indexed by device (3 rows), unrounded.',
        starter: `import pandas as pd

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')

result = None  # your code here
`,
        solution: `import pandas as pd

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')

u = users.merge(subs[['user_id', 'status']], on='user_id', how='left', validate='one_to_one')
u['upgraded'] = u['status'].notna()
result = u.groupby('device')['upgraded'].mean()`,
        hint: 'After the left join, users without a subscription have NaN `status`, so `u[\'status\'].notna()` marks converters. Or use `users[\'user_id\'].isin(subs[\'user_id\'])`. Then `groupby(\'device\')` and `.mean()`.',
        explanation: 'Web 0.249, iOS 0.198, Android 0.162. The mean of a True/False column is a rate. In SQL: `AVG(CASE WHEN s.user_id IS NOT NULL THEN 1.0 ELSE 0 END) ... GROUP BY device` after a LEFT JOIN.',
      },
      {
        id: 'py-22-p3', type: 'python', concept: 'leading-indicator',
        prompt: 'Early engagement: a user is **active in week 1** if they have at least one `session_start` event **less than 7 days** (`.dt.days < 7`) after their `signup` event. `result` = the conversion rate (ever subscribed) for **active-in-week-1 users minus not-active users**, unrounded.',
        starter: `import pandas as pd

users = pd.read_csv('users.csv')
events = pd.read_csv('events.csv')
subs = pd.read_csv('subscriptions.csv')
events['event_time'] = pd.to_datetime(events['event_time'])

result = None  # your code here
`,
        solution: `import pandas as pd

users = pd.read_csv('users.csv')
events = pd.read_csv('events.csv')
subs = pd.read_csv('subscriptions.csv')
events['event_time'] = pd.to_datetime(events['event_time'])

signup_time = events[events['event_name'] == 'signup'].set_index('user_id')['event_time']
s = events[events['event_name'] == 'session_start']
days = (s['event_time'] - s['user_id'].map(signup_time)).dt.days
week1 = s.loc[days < 7, 'user_id'].unique()

u = users.copy()
u['upgraded'] = u['user_id'].isin(subs['user_id'])
u['active_week1'] = u['user_id'].isin(week1)
rates = u.groupby('active_week1')['upgraded'].mean()
result = rates[True] - rates[False]`,
        hint: 'Get each user\'s signup time as a Series indexed by user_id, `.map` it onto the session rows, subtract, take `.dt.days`, keep users with a value < 7. Then `isin` on the users table and compare the two group rates.',
        explanation: 'About +21.4 points (34.2% vs 12.8%). `.map(signup_time)` is a lookup (like XLOOKUP/LEFT JOIN on user_id) and needs exactly one signup per user, which the data satisfies. Present this as a correlation and propose an experiment.',
      },
      {
        id: 'py-22-p4', type: 'python', concept: 'chi-square',
        prompt: 'Test whether conversion depends on **device**: run `scipy.stats.chi2_contingency` on the crosstab of `device` × converted (ever subscribed). Store the **p-value** (unrounded) in `result`.',
        starter: `import pandas as pd
from scipy import stats

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')
users['upgraded'] = users['user_id'].isin(subs['user_id'])

result = None  # your code here
`,
        solution: `import pandas as pd
from scipy import stats

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')
users['upgraded'] = users['user_id'].isin(subs['user_id'])

table = pd.crosstab(users['device'], users['upgraded'])
chi2, p, dof, expected = stats.chi2_contingency(table)
result = p`,
        hint: '`table = pd.crosstab(users[\'device\'], users[\'upgraded\'])`, then `chi2, p, dof, expected = stats.chi2_contingency(table)`.',
        explanation: 'p ≈ 0.0092 (χ² ≈ 9.38, 2 degrees of freedom): conversion differs by device. The test says *whether* rates differ; follow it with the size of the gap (Web − Android ≈ +8.7 points with its CI), which is what drives the decision.',
      },
      {
        id: 'py-22-p5', type: 'python', concept: 'take-home-chart',
        prompt: 'Make the channel chart for the report: a **bar chart (vertical or horizontal) of the conversion rate by `acquisition_channel`**, one bar per channel (5 bars), **sorted** by rate, with a **percent axis** and a title. Store the plotted rates (a Series indexed by channel) in `result`.',
        starter: `import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.ticker as mtick

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')
users['upgraded'] = users['user_id'].isin(subs['user_id'])

result = None  # your code here
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.ticker as mtick

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')
users['upgraded'] = users['user_id'].isin(subs['user_id'])

result = users.groupby('acquisition_channel')['upgraded'].mean().sort_values()
fig, ax = plt.subplots()
ax.barh(result.index, result.values)
ax.xaxis.set_major_formatter(mtick.PercentFormatter(xmax=1.0))
ax.set_title('Referral and Email signups convert most')`,
        check: FIG + `import numpy as np
bars = ax.patches
assert len(bars) == 5, f"Expected 5 bars (one per channel), found {len(bars)}."
horizontal = len({round(float(b.get_x()), 6) for b in bars}) == 1 and len({round(float(b.get_y()), 6) for b in bars}) == 5
vals = [float(b.get_width()) if horizontal else float(b.get_height()) for b in bars]
assert abs(max(vals) - 0.2596685) < 1e-3, "Bar lengths should be conversion rates (fractions); the top channel is about 0.26."
assert vals == sorted(vals) or vals == sorted(vals, reverse=True), "Sort the bars by conversion rate."
axis = ax.xaxis if horizontal else ax.yaxis
label = str(axis.get_major_formatter()(0.2, 0))
assert '%' in label and label.strip().startswith('20'), f"Format the value axis as percentages (0.2 → 20%); it shows {label!r}. Use PercentFormatter(xmax=1.0)."
assert ax.get_title().strip() != '', "Add a title that states the takeaway."`,
        hint: '`rates = users.groupby(\'acquisition_channel\')[\'upgraded\'].mean().sort_values()`, then `ax.barh(rates.index, rates.values)` and `ax.xaxis.set_major_formatter(mtick.PercentFormatter(xmax=1.0))`.',
        explanation: 'Referral 26.0%, Email 23.0%, Organic 20.3%, Social 18.2%, Paid Search 15.8%. Sorted horizontal bars with a percent axis and a takeaway title are the default chart for "rate by category" in a report. In the full version, add Wilson error bars to show that Email\'s rate is uncertain.',
      },
    ],
    quiz: [
      {
        id: 'py-22-q1', type: 'multi', concept: 'take-home-grading',
        prompt: 'Which of these typically **earn** points in a take-home review? (Select all that apply.)',
        choices: [
          'A summary with the answer and key numbers at the top of the notebook',
          'Documented data checks (duplicates, stale fields, join row counts)',
          'An effect size with a confidence interval next to the p-value',
          'Every chart you made during exploration, to show effort',
          'Testing all pairwise segment comparisons and reporting the one with the smallest p-value',
        ],
        answers: [0, 1, 2],
        explanation: 'Graders reward answer-first communication, visible data checks and honest statistics. Dumping every exploratory chart buries the story, and reporting the best of many tests is p-hacking: report all comparisons or correct for multiple testing.',
      },
      {
        id: 'py-22-q2', type: 'python', concept: 'revenue-metric',
        prompt: 'Compute **active MRR per signup** by acquisition channel: the sum of `monthly_price` over **active** subscriptions from that channel\'s users, divided by **all** users who signed up through that channel. `result` = a Series indexed by channel (5 rows), unrounded.',
        starter: `import pandas as pd

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')

result = None  # your code here
`,
        solution: `import pandas as pd

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')

active = subs[subs['status'] == 'active'].merge(users[['user_id', 'acquisition_channel']], on='user_id')
mrr = active.groupby('acquisition_channel')['monthly_price'].sum()
signups = users.groupby('acquisition_channel').size()
result = mrr / signups`,
        explanation: 'Referral ≈ $3.35, Email ≈ $2.98, Organic ≈ $2.55, Social ≈ $2.55, Paid Search ≈ $2.22. The denominator is **all signups** in the channel (not just subscribers), so the metric combines conversion and plan mix. Without cost per signup, it still can\'t tell you ROI.',
      },
      {
        id: 'py-22-q3', type: 'python', concept: 'two-proportion-test',
        prompt: 'Run a **two-sided two-proportion z-test** comparing conversion (ever subscribed) of **Web** vs **Android** users with `statsmodels.stats.proportion.proportions_ztest`. Store the **p-value** (unrounded) in `result`.',
        starter: `import pandas as pd
from statsmodels.stats.proportion import proportions_ztest

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')
users['upgraded'] = users['user_id'].isin(subs['user_id'])

result = None  # your code here
`,
        solution: `import pandas as pd
from statsmodels.stats.proportion import proportions_ztest

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')
users['upgraded'] = users['user_id'].isin(subs['user_id'])

c = users.groupby('device')['upgraded'].agg(['sum', 'size'])
z, result = proportions_ztest(c.loc[['Web', 'Android'], 'sum'], c.loc[['Web', 'Android'], 'size'])`,
        explanation: 'p ≈ 0.0022 (z ≈ 3.07): 79 of 317 Web users (24.9%) vs 82 of 506 Android users (16.2%). `proportions_ztest(count, nobs)` takes the number of successes and the group sizes, in the same order. Report it with the difference and its CI (+8.7 points, ≈ +3.1 to +14.6).',
      },
      {
        id: 'py-22-q4', type: 'mcq', concept: 'interpret-p',
        prompt: 'The chi-square test of acquisition channel × conversion gives **p ≈ 0.052**. How should the report describe it?',
        choices: [
          'Suggestive but not conclusive: Referral looks strongest, the overall channel difference is borderline, so gather more data (or cost data) before moving budget',
          'Channel has no effect on conversion, so marketing mix doesn\'t matter',
          'Significant, because 0.052 rounds to 0.05',
          'The test is invalid because p is close to 0.05',
        ],
        answer: 0,
        explanation: 'p = 0.052 is weak evidence against "no difference"; it doesn\'t prove no effect, and rounding it into significance is a red flag to graders. Describe the size of the gaps, the uncertainty, and what evidence would settle it.',
      },
      {
        id: 'py-22-q5', type: 'python', concept: 'churn-by-segment',
        prompt: 'Among users who **ever subscribed**, compute the **churn rate** (share with `status == \'canceled\'`) by `acquisition_channel`. `result` = a Series indexed by channel (5 rows), unrounded.',
        starter: `import pandas as pd

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')

result = None  # your code here
`,
        solution: `import pandas as pd

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')

s = subs.merge(users[['user_id', 'acquisition_channel']], on='user_id', validate='one_to_one')
result = s['status'].eq('canceled').groupby(s['acquisition_channel']).mean()`,
        explanation: 'Social 14.8%, Email 19.2%, Organic 22.9%, Paid Search 23.7%, Referral 25.5%. These look different, but a chi-square test gives p ≈ 0.69 with only 26–109 subscribers per channel: no detectable difference. The denominator is subscribers, not all users.',
      },
      {
        id: 'py-22-q6', type: 'mcq', concept: 'causal-language',
        prompt: 'Web users convert at 24.9% vs 16.2% on Android. Which recommendation is **best supported** by this observational data?',
        choices: [
          'Investigate the Android upgrade flow and test (A/B) changes or web prompts; device may stand in for user type, so don\'t assume moving users to Web would by itself lift conversion',
          'Force all new users onto the web app, which will raise conversion by 8.7 points',
          'Stop acquiring Android users',
          'Nothing: the difference could be chance, so no action is possible',
        ],
        answer: 0,
        explanation: 'Device describes *who* users are (desktop teams vs casual phone users) as much as the product experience, so the gap isn\'t a guaranteed causal effect. The strong answer turns the finding into a targeted investigation and a test. "Could be chance" ignores the CI that excludes zero.',
      },
      {
        id: 'py-22-q7', type: 'mcq', concept: 'reproducibility',
        prompt: 'Before pushing your take-home notebook to a public GitHub portfolio, which step matters most for reproducibility?',
        choices: [
          'Restart the kernel and run all cells top to bottom, then commit the notebook together with requirements.txt',
          'Delete all markdown cells to keep the notebook short',
          'Commit the employer\'s original dataset so others can rerun it',
          'Save outputs from your last interactive session without rerunning, because they are already correct',
        ],
        answer: 0,
        explanation: 'Restart & Run All proves the notebook works in order with no hidden state; requirements.txt pins the environment. Markdown is the story, and an employer\'s data or prompt usually must not be published: rebuild the project on public or synthetic data.',
      },
      {
        id: 'py-22-q8', type: 'mcq', concept: 'metric-definition',
        prompt: 'Why did the project define conversion from the `subscriptions` table instead of `users.current_plan`?',
        choices: [
          'current_plan is stale: 64 users who canceled still show a paid plan, so it mixes "ever converted" with "paying now"',
          'current_plan has many missing values',
          'subscriptions has more users than the users table',
          'current_plan is stored as text, so it can\'t be averaged',
        ],
        answer: 0,
        explanation: 'The data-quality check found canceled users still labeled Pro or Team. `current_plan` has no missing values, subscriptions covers only 295 users, and text can easily be turned into a flag; staleness is the real problem.',
      },
    ],
    takeaways: [
      'Graders reward the answer first, documented data checks, correct denominators, honest statistics and clear recommendations, all within the time box.',
      'Build one validated user-level table, then compute every rate from it and always show n next to a rate.',
      'Pair a test with an effect size and CI; treat borderline p-values and many pairwise comparisons with care; keep causal language out of observational findings.',
      'Publish as a reproducible repo (README with the answer, requirements.txt, Restart & Run All) on public or synthetic data only.',
    ],
    tips: [
      'Write the summary cell last but put it first; if you run out of time, a clear summary of partial results still scores well.',
      'Keep a "decisions" list while you work (every filter, exclusion and definition): it becomes your assumptions section and your talking points in the follow-up call.',
    ],
    reflection: 'In five sentences, present this project to the Head of Growth: the question, the two strongest findings with numbers, how confident you are, and what you recommend doing next.',
  },
];
