import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });

export const pyAiLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'py-23',
    title: 'AI in practice: coding with an assistant (and debugging what it writes)',
    minutes: 65,
    objectives: [
      'Recognize the pandas mistakes AI assistants make most: outdated or invented methods, Copy-on-Write, merge fan-out, wrong denominators, NaN as 0, silent row drops',
      'Verify AI-written code with row counts, asserts, a SQL cross-check and a tiny hand-checked case',
      'Keep PHI and PII out of unapproved AI tools and share schemas or synthetic rows instead',
      'Debug a realistic AI-written cleaning and aggregation script until its checks pass',
    ],
    body: `
## The deal: the assistant types, you are accountable

AI assistants (ChatGPT, Claude, Copilot, Gemini, the one built into your notebook) are genuinely useful for pandas: boilerplate, syntax you've forgotten, a first draft of a function, explaining an error. Most analyst teams now expect you to use them. But the code they write **runs without errors and is wrong** often enough that "the AI wrote it" is never an excuse. The number in your deck is yours.

The good news: their mistakes are predictable. This lesson shows the six you'll meet most, a checklist that catches them, and then you debug an AI-written script.

## 1. Outdated or invented methods

Assistants learned from years of tutorials, most written for pandas 0.x–1.x. They also sometimes produce a method that **sounds** right but never existed. In pandas 3, all of these fail:

\`\`\`pyrun
import pandas as pd
enc = pd.read_csv('encounters.csv', parse_dates=['encounter_date'])
attempts = {
    "df.append(other)":            lambda: enc.append(enc.head(1)),
    "resample('M')":               lambda: enc.resample('M', on='encounter_date').size(),
    "fillna(method='ffill')":      lambda: enc['paid_amount'].fillna(method='ffill'),
    "df.applymap(f)":              lambda: enc[['total_charge']].applymap(round),
    "groupby(...).top_n(2)":       lambda: enc.groupby('encounter_type').top_n(2),   # never existed
}
for name, run in attempts.items():
    try:
        run()
        print('works ', name)
    except Exception as e:
        print('FAILS ', name, '->', type(e).__name__)
\`\`\`

Current spellings: \`pd.concat([a, b])\`, \`'ME'\`/\`'MS'\`, \`.ffill()\`, \`df.map(f)\`, and \`sort_values(...).groupby(...).head(2)\`. These are the **easy** bugs: the code crashes and you look it up. Tell the assistant your version up front ("pandas 3.0, Copy-on-Write on") and check unfamiliar methods in the official docs, not in another chat answer.

## 2. Copy-on-Write: assignments that silently do nothing

Older code (and assistants trained on it) writes **chained assignment**: select rows, then set a column on the result. In pandas 3 the selection is always a copy, so the original never changes:

\`\`\`pyrun
import pandas as pd
enc = pd.read_csv('encounters.csv')
# AI intent: readmission only applies to Inpatient stays, so blank it elsewhere
enc[enc['encounter_type'] != 'Inpatient']['readmitted_30d'] = None      # chained: changes a copy
print('after chained assignment, mean =', round(enc['readmitted_30d'].mean(), 4))

enc.loc[enc['encounter_type'] != 'Inpatient', 'readmitted_30d'] = None  # one step with .loc
print('after .loc,                mean =', round(enc['readmitted_30d'].mean(), 4))
\`\`\`

pandas prints a \`ChainedAssignmentError\` **warning** (not an error), and the script keeps going with the wrong data. In pandas 2.x the same line sometimes worked and showed a \`SettingWithCopyWarning\`, which is why old answers look fine to the assistant. Rule: **one \`.loc[rows, col] = value\` per assignment**, and treat every warning as a bug until proven otherwise.

## 3. Merges that multiply rows

An assistant joins on the key it sees, not on the key that matches the grain. Here customers have one to three accounts, and joining transactions to a per-**account** table by \`customer_id\` copies each transaction once per account:

\`\`\`pyrun
import pandas as pd
txn = pd.read_csv('transactions.csv')
acc = pd.read_csv('accounts.csv')
cust = pd.read_csv('customers.csv')
spend = txn[txn['category'] != 'Deposit'].merge(acc[['account_id', 'customer_id']], on='account_id')
cust_accounts = cust.merge(acc, on='customer_id')                     # one row per ACCOUNT
bad = spend.merge(cust_accounts[['customer_id', 'segment']], on='customer_id')
good = spend.merge(cust[['customer_id', 'segment']], on='customer_id', validate='many_to_one')
print('rows:', len(spend), '-> bad join:', len(bad), '| good join:', len(good))
pd.DataFrame({'bad': -bad.groupby('segment')['amount'].sum(), 'good': -good.groupby('segment')['amount'].sum()})
\`\`\`

Spend doubles, and nothing crashes. Two defenses: **compare row counts before and after every merge**, and pass \`validate='many_to_one'\` (or \`'one_to_one'\`), which raises a \`MergeError\` when the right side isn't unique on the key. It's the pandas version of checking for fan-out with \`COUNT(*)\` after a JOIN in SQL.

## 4. Wrong denominators and NaN treated as 0

These produce clean, plausible, wrong rates:

\`\`\`pyrun
import pandas as pd
enc = pd.read_csv('encounters.csv')
# Readmission is only defined for Inpatient stays
print('AI: readmission rate over ALL encounters:', round(enc['readmitted_30d'].mean(), 4))
inp = enc[enc['encounter_type'] == 'Inpatient']
print('Correct: over Inpatient stays only:      ', round(inp['readmitted_30d'].mean(), 4))

# paid_amount is NaN while a claim is pending, not $0
ai = enc['paid_amount'].fillna(0).sum() / enc['total_charge'].sum()
adj = enc[enc['paid_amount'].notna()]
print('AI collection rate (pending = $0):', round(ai, 4), '| adjudicated only:', round(adj['paid_amount'].sum() / adj['total_charge'].sum(), 4))
\`\`\`

2% vs 17% is the difference between "nothing to see" and "a number the quality team needs this week". Assistants don't know your business definitions; **you** state the denominator ("of inpatient stays", "of adjudicated claims", "of all users who signed up") in the prompt and check it in the code.

## 5. Silent row drops

Rows vanish without an error in three common ways: \`dropna()\` with no \`subset\`, inner joins (including **implicit** join keys), and \`groupby\` dropping NaN keys:

\`\`\`pyrun
import pandas as pd
enc = pd.read_csv('encounters.csv')
patients = pd.read_csv('patients.csv')
providers = pd.read_csv('providers.csv')

print('patients:', len(patients), '-> after dropna():', len(patients.dropna()))   # 15 unknown-insurance patients gone

# merge() without on= joins on EVERY shared column: here provider_id AND city
implicit = enc.merge(patients, on='patient_id').merge(providers)
print('encounters:', len(enc), '-> after implicit-key merge:', len(implicit))

# groupby drops NaN keys by default
by_ins = enc.merge(patients, on='patient_id').groupby('insurance_type')['total_charge'].sum()
print('charges by insurance add up to', round(by_ins.sum()), 'of', round(enc['total_charge'].sum()))
\`\`\`

The implicit merge kept only encounters where the patient and the provider live in the same city: 363 of 3,000 rows, with no warning. Always write \`on=\`, and print \`len()\` after every step that can remove rows.

## 6. Confident explanations

Assistants also explain results ("charges rose because of seasonality") with no evidence. Treat explanations as **hypotheses**, exactly as in the statistics track's AI lesson: what data would show it?

## The verification checklist

Run this on any AI-written analysis before you share a number:

1. **Read every line** that filters, fills, drops, merges or divides. Can you say what it does in one sentence?
2. **Row counts:** print \`len()\` (or \`shape\`) after each step. Merges: \`validate=\` plus a before/after count.
3. **Asserts** for the facts you know: keys unique, totals preserved, rates between 0 and 1, no unexpected NaN.
4. **Cross-check** one key number another way: SQL on the same data, a pivot in Excel, or a different pandas route.
5. **Tiny known case:** run the function on 3–5 hand-made rows (including a NaN, a duplicate and a tie) where you know the answer.
6. **Warnings** are bugs until proven otherwise (\`ChainedAssignmentError\`, \`FutureWarning\`, \`DtypeWarning\`).
7. **Definitions:** grain, denominator, date range and how missing values are treated are written down, by you.

Cross-checking against SQL takes three lines when the data lives in a database:

\`\`\`pyrun
import sqlite3
import pandas as pd
enc = pd.read_csv('encounters.csv')
inp = enc[enc['encounter_type'] == 'Inpatient']
pandas_rate = inp['readmitted_30d'].mean()

con = sqlite3.connect('academy.db')
sql_rate = pd.read_sql_query(
    "SELECT AVG(readmitted_30d) AS r FROM encounters WHERE encounter_type = 'Inpatient'", con)['r'].iloc[0]
con.close()
assert abs(pandas_rate - sql_rate) < 1e-9, f'pandas {pandas_rate} vs SQL {sql_rate}'
print('pandas and SQL agree:', round(pandas_rate, 4))
\`\`\`

## Privacy: never paste PHI or PII into an unapproved tool

Whatever you paste into a chat may be stored, logged or reviewed outside your company's control.

- **Healthcare:** patient names, dates of birth, addresses, MRNs, phone numbers and the other HIPAA identifiers are **PHI**. Use only tools your organization has approved for PHI (typically under a business associate agreement). A personal chatbot account is not approved.
- **Finance:** account numbers, SSNs, balances tied to a person and card data are protected too (bank policy, GLBA, PCI rules).
- **Product:** emails, device IDs and IP addresses are personal data under GDPR/CCPA-style laws.

What to share instead: the **code**, the **error message**, \`df.dtypes\` and column names, and a few **synthetic** rows you made up with the same shape (\`pd.DataFrame({'patient_id': [1, 2], 'insurance_type': ['Medicaid', None]})\`). That is usually all an assistant needs. When unsure, check your company's AI policy or ask your manager first: it's a career-ending mistake that is easy to avoid.

## How to prompt for better pandas

- State the environment and definitions: "pandas 3.0 with Copy-on-Write. One row per encounter. Collection rate = paid ÷ charges over adjudicated claims only (paid_amount not null)."
- Ask for small steps with \`print(df.shape)\` after each, and for asserts on the assumptions.
- Ask it to list the edge cases it handled (NaN, duplicates, ties), then **test** those yourself.
- Paste the error and the line, not the whole dataset.

## Common mistakes

- Trusting code because it ran without errors.
- Ignoring a warning in the output.
- Letting the assistant choose the denominator or how NaN is handled.
- Merging without \`on=\`, \`validate=\` or a row count.
- Pasting real patient, customer or user rows into a chat window.

> **Interview tip:** "How do you use AI tools?" is now a common question. A strong answer: "For drafts and syntax. I give it the schema and definitions, never real customer data, and I verify with row counts, asserts and a cross-check in SQL before anything goes in a report." Then give one example of a bug you caught.

> **On the job:** Reviewers in healthcare and finance will ask where each number came from. Keep the verification cells (counts, asserts, the SQL cross-check) in the notebook you hand over: they are your audit trail.

> **AI in practice:** The fastest debugging loop is: run the code, read the output and warnings, find the first step where a row count or a known number is wrong, fix that step, rerun. Don't ask the assistant to "fix it" without saying what is wrong: it will often change something else.
`,
    resources: [
      { title: 'pandas User Guide: Copy-on-Write', url: 'https://pandas.pydata.org/docs/user_guide/copy_on_write.html', kind: 'docs', note: 'Why chained assignment never works in pandas 3' },
      { title: 'HHS: Guidance on de-identification of PHI (HIPAA)', url: 'https://www.hhs.gov/hipaa/for-professionals/privacy/special-topics/de-identification/index.html', kind: 'reading', note: 'The list of identifiers that make data PHI' },
      yt('verify AI generated python pandas code data analyst', 'Verifying AI-generated pandas code'),
    ],
    practice: [
      {
        id: 'py-23-p1', type: 'python', concept: 'debug-ai-script', resultVar: '',
        prompt: "**Debug an AI-written payer report.** An assistant wrote this script for: *\"Per insurance type: number of encounters, collection rate (paid ÷ charges over **adjudicated** claims, i.e. `paid_amount` not missing) and 30-day readmission rate (over **Inpatient** stays only). Patients with no insurance on file must appear as `'Unknown'`.\"*\n\nIt runs, but it contains **several** planted bugs (some lines are fine). Fix it so that:\n\n- `visits` has one row per encounter (all 3,000) with the patient's `insurance_type` and the provider's `specialty`\n- `summary` is indexed by insurance type (5 rows, including `Unknown`) with columns `encounters`, `collection_rate`, `readmission_rate` (unrounded)\n\nRun it, read the output (and the warning), and fix one problem at a time. The check tells you which number is still wrong.",
        starter: "import pandas as pd\npatients = pd.read_csv('patients.csv')\nenc = pd.read_csv('encounters.csv')\nproviders = pd.read_csv('providers.csv')\n\n# --- cleaning (AI-generated) ---\npatients = patients.dropna()\npatients['insurance_type'] = patients['insurance_type'].str.strip()\nenc['paid_amount'] = enc['paid_amount'].fillna(0)\nenc[enc['encounter_type'] != 'Inpatient']['readmitted_30d'] = None\n\n# --- analysis table ---\nvisits = enc.merge(patients).merge(providers)\nprint('visits:', visits.shape)\n\n# --- report ---\nsummary = visits.groupby('insurance_type').agg(\n    encounters=('encounter_id', 'count'),\n    paid=('paid_amount', 'sum'),\n    charges=('total_charge', 'sum'),\n    readmission_rate=('readmitted_30d', 'mean'),\n)\nsummary['collection_rate'] = summary['paid'] / summary['charges']\nsummary = summary[['encounters', 'collection_rate', 'readmission_rate']]\nsummary",
        solution: "import pandas as pd\npatients = pd.read_csv('patients.csv')\nenc = pd.read_csv('encounters.csv')\nproviders = pd.read_csv('providers.csv')\n\n# --- cleaning ---\npatients['insurance_type'] = patients['insurance_type'].str.strip().fillna('Unknown')\nenc.loc[enc['encounter_type'] != 'Inpatient', 'readmitted_30d'] = None\n\n# --- analysis table ---\nvisits = (enc.merge(patients, on='patient_id', how='left', validate='many_to_one')\n             .merge(providers, on='provider_id', how='left', validate='many_to_one',\n                    suffixes=('_patient', '_provider')))\nprint('visits:', visits.shape)\n\n# --- report ---\nvisits['adjudicated_charge'] = visits['total_charge'].where(visits['paid_amount'].notna())\nsummary = visits.groupby('insurance_type').agg(\n    encounters=('encounter_id', 'count'),\n    paid=('paid_amount', 'sum'),\n    charges=('adjudicated_charge', 'sum'),\n    readmission_rate=('readmitted_30d', 'mean'),\n)\nsummary['collection_rate'] = summary['paid'] / summary['charges']\nsummary = summary[['encounters', 'collection_rate', 'readmission_rate']]\nsummary",
        check: "import pandas as _pd\n_e = _pd.read_csv('encounters.csv')\n_p = _pd.read_csv('patients.csv')\n_p['insurance_type'] = _p['insurance_type'].fillna('Unknown')\n_m = _e.merge(_p[['patient_id', 'insurance_type']], on='patient_id')\nassert isinstance(visits, _pd.DataFrame) and len(visits) == 3000, f'visits has {len(visits)} rows but there are 3,000 encounters: a step is dropping rows. Check every dropna() and merge() (what columns does a merge without on= join on?).'\nassert 'specialty' in visits.columns and visits['specialty'].notna().all(), 'visits should keep the provider specialty for every encounter'\nassert isinstance(summary, _pd.DataFrame), 'summary should be a DataFrame'\nassert list(summary.columns) == ['encounters', 'collection_rate', 'readmission_rate'], f'summary columns should be encounters, collection_rate, readmission_rate; got {list(summary.columns)}'\nassert 'Unknown' in summary.index, \"No 'Unknown' row: patients with missing insurance_type are being dropped instead of labeled\"\nassert len(summary) == 5 and summary['encounters'].sum() == 3000, f\"summary should have 5 insurance types covering 3,000 encounters; got {len(summary)} rows and {summary['encounters'].sum()} encounters\"\n_adj = _m[_m['paid_amount'].notna()]\n_cr = _adj.groupby('insurance_type')['paid_amount'].sum() / _adj.groupby('insurance_type')['total_charge'].sum()\n_zero = _m['paid_amount'].fillna(0).groupby(_m['insurance_type']).sum() / _m.groupby('insurance_type')['total_charge'].sum()\n_k = 'Commercial'\nassert abs(summary.loc[_k, 'collection_rate'] - _zero[_k]) > 1e-9, 'collection_rate still counts pending claims (NaN paid_amount) as paid $0 in the denominator: use adjudicated claims only, for both paid and charges'\nassert all(abs(summary.loc[k, 'collection_rate'] - _cr[k]) < 1e-9 for k in _cr.index), 'collection_rate should be paid / charges over adjudicated claims only (paid_amount not missing), in numerator AND denominator'\n_rr = _m[_m['encounter_type'] == 'Inpatient'].groupby('insurance_type')['readmitted_30d'].mean()\nassert all(abs(summary.loc[k, 'readmission_rate'] - _rr[k]) < 1e-9 for k in _rr.index), 'readmission_rate should be over Inpatient stays only. Did the line that blanks non-inpatient rows actually change enc? (Read the warning.)'",
        hint: "Four problems: (1) `dropna()` removes patients with unknown insurance: fill instead. (2) `fillna(0)` makes pending claims look like $0 payments, and the denominator must exclude pending charges too. (3) The readmission line is chained assignment: use one `.loc[...]`. (4) `merge(providers)` without `on=` also joins on `city`.",
        explanation: "```python\npatients['insurance_type'] = patients['insurance_type'].str.strip().fillna('Unknown')\nenc.loc[enc['encounter_type'] != 'Inpatient', 'readmitted_30d'] = None\nvisits = (enc.merge(patients, on='patient_id', how='left', validate='many_to_one')\n             .merge(providers, on='provider_id', how='left', validate='many_to_one',\n                    suffixes=('_patient', '_provider')))\nvisits['adjudicated_charge'] = visits['total_charge'].where(visits['paid_amount'].notna())\n# ...then sum adjudicated_charge as the denominator\n```\nThe bugs and their symptoms:\n\n1. **`patients.dropna()`** silently removed 15 patients (and their 89 encounters), so there was no `Unknown` row. Fill the label instead.\n2. **`fillna(0)` on `paid_amount`** counted pending claims as paid $0. Keep them NaN; `sum` skips NaN in the numerator, and `.where(paid_amount.notna())` removes their charges from the denominator.\n3. **Chained assignment** (`enc[mask]['readmitted_30d'] = None`) changed a copy under Copy-on-Write, so readmission rates were averaged over all encounter types (a few percent instead of 15–25%). pandas printed a `ChainedAssignmentError` warning.\n4. **`merge(providers)` without `on=`** joined on `provider_id` **and** `city`, keeping only the encounters where patient and provider live in the same city (357 of 3,000 after the `dropna`).\n\n`str.strip()` was harmless. `validate=` and explicit suffixes make the joins fail loudly next time instead of silently.",
      },
      {
        id: 'py-23-p2', type: 'python', concept: 'merge-fanout',
        prompt: "An assistant wrote this to report **total card spend per customer segment** (positive dollars, all years, deposits excluded). The total looks about twice too big. Fix the join so each transaction is counted **once**, and add `validate='many_to_one'` to the merge that attaches `segment` so this can't happen silently again. `result` = a Series indexed by `segment` with total spend (unrounded).",
        starter: "import pandas as pd\ntxn = pd.read_csv('transactions.csv')\nacc = pd.read_csv('accounts.csv')\ncust = pd.read_csv('customers.csv')\n\n# AI-generated\nspend = txn[txn['category'] != 'Deposit'].merge(acc[['account_id', 'customer_id']], on='account_id')\ncust_accounts = cust.merge(acc, on='customer_id')          # adds account details\nspend = spend.merge(cust_accounts[['customer_id', 'segment']], on='customer_id')\nprint('rows:', len(spend))\nresult = -spend.groupby('segment')['amount'].sum()\nresult",
        solution: "import pandas as pd\ntxn = pd.read_csv('transactions.csv')\nacc = pd.read_csv('accounts.csv')\ncust = pd.read_csv('customers.csv')\n\nspend = txn[txn['category'] != 'Deposit'].merge(acc[['account_id', 'customer_id']], on='account_id', validate='many_to_one')\nn_before = len(spend)\nspend = spend.merge(cust[['customer_id', 'segment']], on='customer_id', validate='many_to_one')\nassert len(spend) == n_before, 'the segment join changed the row count'\nresult = -spend.groupby('segment')['amount'].sum()\nresult",
        hint: "`cust_accounts` has one row per **account**, so a customer with 3 accounts matches each transaction 3 times. Join `segment` from `cust` (one row per customer) instead, and compare `len()` before and after.",
        explanation: "```python\nspend = txn[txn['category'] != 'Deposit'].merge(acc[['account_id', 'customer_id']], on='account_id', validate='many_to_one')\nn_before = len(spend)\nspend = spend.merge(cust[['customer_id', 'segment']], on='customer_id', validate='many_to_one')\nassert len(spend) == n_before\nresult = -spend.groupby('segment')['amount'].sum()\n```\nThe AI version had 10,075 rows instead of 5,029. With `validate='many_to_one'`, the bad join raises `MergeError: Merge keys are not unique in right dataset`, which is exactly what you want. SQL analogue: joining to a table that isn't unique on the join key, then `SUM` over the fanned-out rows.",
      },
      {
        id: 'py-23-p3', type: 'python', concept: 'tiny-test-case', resultVar: '',
        prompt: "**Test with a tiny known case.** `ai_collection_rate` (given) treats pending claims as $0. Do three things:\n\n1. Write `collection_rate(df)`: paid ÷ charges over **adjudicated** claims only (rows where `paid_amount` is not missing).\n2. Replace `tiny` with 3–4 hand-made claims that include at least one **pending** claim (`paid_amount` = `None`), so the AI version gives a different answer.\n3. Set `expected_tiny` to the answer you computed **by hand** for `tiny` (as a fraction such as `150 / 250`).\n\nThe check runs your function on `tiny` and on the real `encounters` file.",
        starter: "import pandas as pd\n\ndef ai_collection_rate(df):\n    return df['paid_amount'].fillna(0).sum() / df['total_charge'].sum()\n\ndef collection_rate(df):\n    pass  # your code here\n\ntiny = pd.DataFrame({'total_charge': [100.0, 200.0], 'paid_amount': [80.0, 150.0]})\nexpected_tiny = 0.0  # your hand-computed answer\n\nprint('AI:', ai_collection_rate(tiny), '| yours:', collection_rate(tiny), '| by hand:', expected_tiny)",
        solution: "import pandas as pd\n\ndef ai_collection_rate(df):\n    return df['paid_amount'].fillna(0).sum() / df['total_charge'].sum()\n\ndef collection_rate(df):\n    adj = df[df['paid_amount'].notna()]\n    return adj['paid_amount'].sum() / adj['total_charge'].sum()\n\ntiny = pd.DataFrame({'total_charge': [100.0, 200.0, 50.0], 'paid_amount': [80.0, 150.0, None]})\nexpected_tiny = (80 + 150) / (100 + 200)\n\nprint('AI:', ai_collection_rate(tiny), '| yours:', collection_rate(tiny), '| by hand:', expected_tiny)",
        check: "import pandas as _pd\nassert collection_rate(tiny) is not None, 'collection_rate() returns None: write the function'\nassert {'total_charge', 'paid_amount'} <= set(tiny.columns), 'tiny needs total_charge and paid_amount columns'\nassert tiny['paid_amount'].isna().any() and tiny['paid_amount'].notna().any(), 'tiny should include at least one pending claim (paid_amount None) and at least one paid claim'\nassert abs(collection_rate(tiny) - expected_tiny) < 1e-9, f'collection_rate(tiny) = {collection_rate(tiny)} but your hand-computed expected_tiny = {expected_tiny}: one of them is wrong'\nassert abs(ai_collection_rate(tiny) - collection_rate(tiny)) > 1e-9, 'With a pending claim in tiny, the AI version should give a different answer from yours'\n_e = _pd.read_csv('encounters.csv')\nassert abs(collection_rate(_e) - 0.6793630514154515) < 1e-9, f'On the real encounters file the adjudicated collection rate should be about 0.6794; got {collection_rate(_e)}'",
        hint: "Filter to `df['paid_amount'].notna()` and divide the two sums from those rows. In `tiny`, add a third claim with `paid_amount` = `None`; then `expected_tiny` = (sum of paid) / (sum of charges of the paid rows only).",
        explanation: "```python\ndef collection_rate(df):\n    adj = df[df['paid_amount'].notna()]\n    return adj['paid_amount'].sum() / adj['total_charge'].sum()\n\ntiny = pd.DataFrame({'total_charge': [100.0, 200.0, 50.0], 'paid_amount': [80.0, 150.0, None]})\nexpected_tiny = (80 + 150) / (100 + 200)   # 0.7667; the AI version says 230 / 350 = 0.657\n```\nA test case only helps if it contains the situation that breaks the code (here, a pending claim). The starter's `tiny` had no NaN, so both versions agreed and the bug was invisible. Good tiny cases include a NaN, a duplicate, a tie and an empty group.",
      },
      {
        id: 'py-23-p4', type: 'python', concept: 'outdated-api',
        prompt: "This AI-written monthly report was written for an old pandas and crashes on pandas 3. Fix it **without changing what it computes**: monthly encounter counts labeled by **month end** (the meaning of the old `'M'`), followed by a `Total` row. `result` = the report DataFrame (25 rows: 24 months + `Total`, one column `encounters`).",
        starter: "import pandas as pd\nenc = pd.read_csv('encounters.csv', parse_dates=['encounter_date'])\n\n# AI-generated (old pandas)\nmonthly = enc.resample('M', on='encounter_date').size()\nreport = monthly.to_frame('encounters')\nreport = report.append(pd.DataFrame({'encounters': [monthly.sum()]}, index=['Total']))\nresult = report\nresult",
        solution: "import pandas as pd\nenc = pd.read_csv('encounters.csv', parse_dates=['encounter_date'])\n\nmonthly = enc.resample('ME', on='encounter_date').size()\nreport = monthly.to_frame('encounters')\nreport = pd.concat([report, pd.DataFrame({'encounters': [monthly.sum()]}, index=['Total'])])\nresult = report\nresult",
        hint: "Two removed APIs: the `'M'` alias (now `'ME'` for month end) and `DataFrame.append` (now `pd.concat([a, b])`). Fix the first error, rerun, then fix the next.",
        explanation: "```python\nmonthly = enc.resample('ME', on='encounter_date').size()\nreport = monthly.to_frame('encounters')\nreport = pd.concat([report, pd.DataFrame({'encounters': [monthly.sum()]}, index=['Total'])])\n```\n`'M'` was split into `'ME'` (month end) and `'MS'` (month start) and removed in pandas 3; `DataFrame.append` was removed in pandas 2.0. Using `'MS'` would \"work\" but change the labels, so read what the old code meant before you modernize it. A Total row is fine for a printed report, but keep it out of any table you'll aggregate again.",
      },
    ],
    quiz: [
      {
        id: 'py-23-q1', type: 'multi', concept: 'outdated-api',
        prompt: "You're reviewing assistant-written code for a pandas 3 project. Which lines are signs it was written for an **older pandas** and will fail or silently misbehave? Select all.",
        choices: [
          "`df.resample('M', on='date').sum()`",
          "`df['paid'] = df['paid'].fillna(method='ffill')`",
          "`df[df['type'] == 'Inpatient']['los'] = 0`",
          "`report = report.append(total_row)`",
          "`df.loc[df['type'] == 'Inpatient', 'los'] = 0`",
          "`pd.concat([df_2024, df_2025], ignore_index=True)`",
        ],
        answers: [0, 1, 2, 3],
        explanation: "`'M'` raises *Invalid frequency* (use `'ME'`/`'MS'`), `fillna(method=…)` raises a TypeError (use `.ffill()`), `append` no longer exists (use `pd.concat`), and the chained assignment runs but changes a copy (only a `ChainedAssignmentError` warning). The `.loc` assignment and `pd.concat` are the current, correct forms.",
      },
      {
        id: 'py-23-q2', type: 'python', concept: 'denominator',
        prompt: "An assistant reported the hospital's 30-day readmission rate with the starter code. Readmission is only defined for **Inpatient** stays. Fix it. `result` = the correct rate as a float (unrounded).",
        starter: "import pandas as pd\nenc = pd.read_csv('encounters.csv')\n\n# AI-generated\nresult = enc['readmitted_30d'].mean()\nresult",
        solution: "import pandas as pd\nenc = pd.read_csv('encounters.csv')\nresult = enc.loc[enc['encounter_type'] == 'Inpatient', 'readmitted_30d'].mean()\nresult",
        explanation: "```python\nresult = enc.loc[enc['encounter_type'] == 'Inpatient', 'readmitted_30d'].mean()\n```\n62 readmissions ÷ 364 inpatient stays ≈ 17.0%. The AI version divides by all 3,000 encounters (≈ 2.1%), because outpatient and telehealth visits carry `readmitted_30d = 0`. Code that runs, a plausible-looking number, and an eightfold error: always state the denominator. SQL: `AVG(readmitted_30d) … WHERE encounter_type = 'Inpatient'`.",
      },
      {
        id: 'py-23-q3', type: 'mcq', concept: 'copy-on-write',
        prompt: "In pandas 3, what happens when this line runs?\n\n```python\nenc[enc['encounter_type'] == 'Inpatient']['length_of_stay'] = 0\n```",
        choices: [
          "`enc` is unchanged; pandas shows a ChainedAssignmentError warning and the script continues",
          "Inpatient rows of `enc` get `length_of_stay = 0`",
          "It raises an exception and stops the script",
          "Every row of `enc` gets `length_of_stay = 0`",
        ],
        answer: 0,
        explanation: "Under Copy-on-Write the boolean selection is a new object, so the assignment changes that temporary copy and `enc` is untouched. pandas warns but doesn't stop, which is why this bug survives into reports. Write `enc.loc[enc['encounter_type'] == 'Inpatient', 'length_of_stay'] = 0`.",
      },
      {
        id: 'py-23-q4', type: 'python', concept: 'silent-row-drop',
        prompt: "The starter (AI-written) reports total charges by patient insurance type, but its total is about $400k short of the encounters total. Fix it so patients with missing insurance appear as **`'Unknown'`** and every encounter is counted. `result` = a Series indexed by insurance type (5 values) with summed `total_charge` (unrounded).",
        starter: "import pandas as pd\nenc = pd.read_csv('encounters.csv')\npatients = pd.read_csv('patients.csv')\n\n# AI-generated\ndf = enc.merge(patients, on='patient_id')\nresult = df.groupby('insurance_type')['total_charge'].sum()\nprint(result.sum(), 'vs', enc['total_charge'].sum())\nresult",
        solution: "import pandas as pd\nenc = pd.read_csv('encounters.csv')\npatients = pd.read_csv('patients.csv')\n\ndf = enc.merge(patients, on='patient_id', how='left', validate='many_to_one')\ndf['insurance_type'] = df['insurance_type'].fillna('Unknown')\nresult = df.groupby('insurance_type')['total_charge'].sum()\nassert abs(result.sum() - enc['total_charge'].sum()) < 0.01\nresult",
        explanation: "```python\ndf = enc.merge(patients, on='patient_id', how='left', validate='many_to_one')\ndf['insurance_type'] = df['insurance_type'].fillna('Unknown')\nresult = df.groupby('insurance_type')['total_charge'].sum()\nassert abs(result.sum() - enc['total_charge'].sum()) < 0.01\n```\n`groupby` drops NaN keys by default, so the 89 encounters of unknown-insurance patients (about $396k) vanished. `groupby('insurance_type', dropna=False)` also keeps them, under a NaN label. The final assert, \"the parts add up to the whole\", is the check that catches this whole class of bug.",
      },
      {
        id: 'py-23-q5', type: 'mcq', concept: 'privacy',
        prompt: "Your script that processes patient encounters crashes with a KeyError. Your company hasn't approved any AI tool for patient data, but you have a personal chatbot account. What should you do?",
        choices: [
          "Paste the code, the full error message and `df.dtypes`, plus 3 made-up rows with the same columns, or ask a colleague",
          "Paste the first 20 real rows so the assistant can see the exact data",
          "Paste the real rows after deleting the name column",
          "Paste everything: the chatbot doesn't store conversations if you ask it not to",
        ],
        answer: 0,
        explanation: "Code, error messages, column names and synthetic rows are almost always enough to debug, and they contain no PHI. Real rows are PHI even without names: dates of birth, cities, dates of service and IDs can still identify a patient (HIPAA lists 18 identifier types). Promises in a chat window are not a data agreement; only tools your organization approved for PHI qualify.",
      },
      {
        id: 'py-23-q6', type: 'multi', concept: 'verification',
        prompt: "An AI-written script joins `transactions` to an accounts table, then sums spend by segment. Which checks would **catch** a join that silently duplicated rows? Select all.",
        choices: [
          "Compare `len(df)` before and after the merge",
          "Pass `validate='many_to_one'` to the merge",
          "Assert the joined total spend equals the total spend before the join",
          "Check that the right table is unique on the key: `right['customer_id'].is_unique`",
          "Look at `df.head()` and confirm the columns look right",
          "Confirm the script ran without errors",
        ],
        answers: [0, 1, 2, 3],
        explanation: "Duplicated rows look perfectly normal in `head()` and raise no error, so those two checks prove nothing. Row counts, `validate=`, key-uniqueness checks and \"total before = total after\" asserts all detect fan-out directly.",
      },
      {
        id: 'py-23-q7', type: 'python', concept: 'nan-as-zero',
        prompt: "The starter (AI-written) computes the average credit score per customer segment, but `credit_score` is missing for customers with no score on file. Fix it so missing scores are **excluded**, not treated as 0. `result` = a Series indexed by `segment` with the mean credit score (unrounded).",
        starter: "import pandas as pd\ncust = pd.read_csv('customers.csv')\n\n# AI-generated\ncust['credit_score'] = cust['credit_score'].fillna(0)\nresult = cust.groupby('segment')['credit_score'].mean()\nresult",
        solution: "import pandas as pd\ncust = pd.read_csv('customers.csv')\nresult = cust.groupby('segment')['credit_score'].mean()\nresult",
        explanation: "```python\nresult = cust.groupby('segment')['credit_score'].mean()\n```\n`mean()` already skips NaN, so deleting the `fillna(0)` line is the fix. The zeros dragged each segment's average down by 13–32 points (Mass: 660 instead of 692). Report the number of missing scores alongside (`cust['credit_score'].isna().groupby(cust['segment']).sum()`), since a mean over customers **with** a score is a different population.",
      },
    ],
    takeaways: [
      'AI-written pandas often runs and is still wrong: outdated or invented methods, chained assignment, merge fan-out, wrong denominators, NaN as 0, silent row drops.',
      'Verify every analysis: row counts after each step, validate= on merges, asserts (parts add up to the whole), a SQL or second-route cross-check, and a tiny hand-checked case.',
      'You own the definitions: tell the assistant the pandas version, the grain, the denominator and how missing values are handled.',
      'Never paste PHI or PII into an unapproved tool: share code, errors, dtypes and synthetic rows instead.',
    ],
    tips: [
      'Keep a personal "AI bug log": each time you catch an assistant mistake, note the pattern. After a month you will know exactly what to check first.',
      'When you ask for code, also ask for the asserts that would prove it right, then read both.',
    ],
    reflection: 'Describe the bugs you fixed in the payer-report script, how each one showed up (or failed to show up) in the output, and which checklist step would have caught each one.',
  },
];
