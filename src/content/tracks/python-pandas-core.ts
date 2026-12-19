import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const pandasGuide = { title: 'pandas User Guide (official)', url: 'https://pandas.pydata.org/docs/user_guide/index.html', kind: 'docs' as const, note: 'Pick the chapter named in this lesson' };
const kagglePandas = { title: 'Kaggle Learn: Pandas (free course)', url: 'https://www.kaggle.com/learn/pandas', kind: 'practice' as const, note: 'Short notebooks with exercises' };

export const pyPandasCoreLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'py-7',
    title: 'DataFrames and Series: loading and inspecting data',
    minutes: 50,
    objectives: [
      'Load a CSV with `pd.read_csv`, including `parse_dates` and `dtype`',
      'Inspect a new table with `shape`, `head`, `sample`, `info`, `dtypes` and `describe`',
      'Profile categorical columns with `value_counts` (incl. `normalize` and `dropna=False`) and `nunique`',
      'Count missing values with `isna().sum()` and explain what they mean in the data',
      'Tell a Series from a DataFrame and explain what the index is',
    ],
    body: `
## pandas in one sentence

**pandas** gives Python a table type, the **DataFrame**, plus hundreds of methods that do what you already do in SQL and Excel: filter, sort, join, group, pivot. If SQL is "ask the database a question" and Excel is "click on a grid", pandas is "write the steps as code you can re-run".

| pandas | SQL | Excel |
|---|---|---|
| **DataFrame** | a table / a query result | a sheet (or an Excel Table) |
| **Series** | one column | one column |
| **index** | (roughly) the row key | row numbers on the left |
| \`df.columns\` | the column list | the header row |

Everyone imports it the same way: \`import pandas as pd\`. Use that alias; interviewers and AI assistants will.

## Loading a CSV

Your working folder has one CSV per practice table (\`encounters.csv\`, \`transactions.csv\`, \`users.csv\`, …): the same data as the SQL lessons. Run the cell, then edit it and run it again.

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
print(enc.shape)          # (rows, columns): a tuple, no parentheses after shape
enc.head()                # first 5 rows; the last line of a cell is displayed
\`\`\`

\`head(n)\` / \`tail(n)\` show the first / last n rows (default 5). \`sample(n, random_state=42)\` shows n **random** rows: better than \`head\` for spotting problems, because files are often sorted and the first rows are not typical. Fix \`random_state\` so you (and your reviewer) see the same rows each time.

## Data types: the first thing to check

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
enc.info()     # columns, non-null counts, dtypes, memory
\`\`\`

Read \`info()\` like a checklist:

- **Non-Null Count** below the row count means missing values (\`paid_amount\` has 2,841 of 3,000: 159 pending claims).
- **Dtype** per column. The common ones: \`int64\` (whole numbers), \`float64\` (decimals, **and any numeric column with missing values**, since NaN is a float), \`str\` (text), \`datetime64\` (dates), \`bool\`, \`category\`.

> **pandas 3.0 vs 2.x:** in pandas 3.0 (what runs here) text columns get the dedicated **\`str\`** dtype. In pandas 2.x, which many employers still run, the same columns show as **\`object\`**. Same data, different label: if a tutorial or a colleague's notebook says \`object\`, read it as "text". Code written for 2.x that checks \`df[col].dtype == object\` is False for text in 3.0. \`df.select_dtypes('object')\` still picks up text columns in 3.0, but with a deprecation warning; \`select_dtypes(include=['object', 'string'])\` works in both versions without one.

### parse_dates and dtype

A CSV has no types; pandas guesses. Two guesses you often override:

- **Dates arrive as text.** \`encounter_date\` is \`str\`, so you can't subtract dates or group by month. Pass \`parse_dates=['encounter_date']\` to get \`datetime64\`.
- **Codes and IDs that look numeric.** A ZIP code like 02115 read as a number becomes 2115. Force text with \`dtype={'zip': 'str'}\`. (Same lesson as Excel stripping leading zeros.)

\`\`\`pyrun
import pandas as pd

pat = pd.read_csv('patients.csv',
                  parse_dates=['birth_date'],
                  dtype={'patient_id': 'str'})   # IDs are labels, not quantities
print(pat.dtypes)
print('Oldest birth date:', pat['birth_date'].min())
\`\`\`

## describe: summary statistics in one call

\`describe()\` gives count, mean, std, min, quartiles and max for numeric columns: the five-number summary from the statistics track, for every column at once. \`describe(include='all')\` adds text columns (count, **unique**, **top** = most common value, **freq** = its count).

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
enc[['total_charge', 'paid_amount', 'length_of_stay']].describe().round(1)
\`\`\`

Read it like an analyst: \`total_charge\` has a mean (~5,100) far above its median (50%, ~1,700) and a max of 61,708: **right-skewed**, as charges always are, so report medians. \`describe\` on an ID column gives a "mean patient_id": meaningless, ignore it.

## Profiling categories: value_counts, nunique, isna

\`\`\`pyrun
import pandas as pd

pat = pd.read_csv('patients.csv')
print(pat['insurance_type'].value_counts(dropna=False))        # counts, NaN included
print(pat['insurance_type'].value_counts(normalize=True).round(3))  # shares (NaN excluded)
print('Distinct cities:', pat['city'].nunique())
pat.isna().sum()                                                # missing values per column
\`\`\`

- \`value_counts()\` is \`SELECT col, COUNT(*) … GROUP BY col ORDER BY 2 DESC\` and an Excel PivotTable with the field in Rows and Count in Values. **It drops missing values by default**: 15 patients with unknown insurance vanish unless you pass \`dropna=False\`. Always check with \`dropna=False\` first.
- \`normalize=True\` returns proportions instead of counts (they sum to 1 over the non-missing values).
- \`nunique()\` is \`COUNT(DISTINCT col)\` (it ignores NaN, like SQL).
- \`isna().sum()\`: \`isna()\` turns every cell into True/False, and summing booleans counts the Trues. \`isna().mean()\` gives the **share** missing. Same trick as "the mean of a 0/1 column is a proportion".

## Series vs DataFrame, and the index

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
s = enc['total_charge']                 # one name   -> Series (one column)
d = enc[['total_charge']]               # a list     -> DataFrame (a table with one column)
print(type(s).__name__, s.shape, '|', type(d).__name__, d.shape)

by_id = enc.set_index('encounter_id')   # use a column as the row labels
by_id.loc[5, ['encounter_type', 'diagnosis', 'total_charge']]
\`\`\`

- A **Series** is a single column **plus an index**. A DataFrame is several Series sharing one index.
- The **index** labels rows. \`read_csv\` gives a default 0, 1, 2, … (a \`RangeIndex\`). \`set_index('encounter_id')\` makes a column the label, so \`.loc[5]\` means "encounter 5", not "the sixth row". \`reset_index()\` turns the index back into a normal column: you will use it constantly after \`groupby\` (lesson py-10).
- Rule of thumb: **one bracket → Series, two brackets (a list) → DataFrame.**

## Cheat sheet: first look at any table

| Task | pandas | SQL | Excel |
|---|---|---|---|
| Load | \`pd.read_csv('t.csv')\` | (table exists) | Data → From Text/CSV |
| Preview | \`df.head()\`, \`df.sample(5, random_state=1)\` | \`SELECT * … LIMIT 5\` | scroll |
| Size | \`df.shape\` | \`SELECT COUNT(*)\` | Ctrl+↓ / status bar count |
| Types | \`df.info()\`, \`df.dtypes\` | schema / \`PRAGMA table_info\` | Number Format |
| Summary stats | \`df.describe()\` | \`MIN/MAX/AVG\` per column | Analysis ToolPak → Descriptive Statistics |
| Frequency table | \`s.value_counts(dropna=False)\` | \`GROUP BY col\` + \`COUNT(*)\` | PivotTable (Rows + Count) |
| Distinct count | \`s.nunique()\` | \`COUNT(DISTINCT col)\` | \`=COUNTA(UNIQUE(range))\` |
| Missing values | \`df.isna().sum()\` | \`SUM(CASE WHEN col IS NULL THEN 1 ELSE 0 END)\` | \`=COUNTBLANK(range)\` |

## Common mistakes

- \`df.shape()\` → TypeError: \`shape\` is an attribute, not a method. Same for \`df.columns\` and \`df.dtypes\`.
- Trusting \`value_counts()\` without \`dropna=False\`: the missing group is often the story (unknown insurance, no credit score).
- Doing date math on a \`str\` column. Check \`dtypes\` first; use \`parse_dates\`.
- Averaging IDs or codes because \`describe\` printed them.

> **Interview tip:** in a live pandas screen or take-home, narrate a first look before any analysis: "\`shape\` is 3,000 × 11, \`info\` shows \`paid_amount\` has 159 nulls (pending claims), dates are text so I'll parse them, \`value_counts\` on the type column…". Interviewers grade the habit of checking the data as much as the final number.

> **On the job:** healthcare extracts often arrive as CSV from an EHR or claims system. Before anything else, analysts check row counts against the source (did the export truncate?), null rates on key fields (insurance, payer, discharge date) and the date range. A 10-line "profile" cell like the ones above is the first thing in most professional notebooks.

> **AI in practice:** an assistant will happily write \`df.describe()\` and move on. Ask it (or yourself) the follow-ups it skips: which columns have nulls and why, which numeric columns are really IDs or codes, and whether any column needs \`parse_dates\` or \`dtype\`. If AI-written code says \`dtype == object\` for text, it was written for pandas 2.x.
`,
    resources: [
      yt('pandas read_csv info describe value_counts tutorial', 'Loading and exploring data with pandas'),
      pandasGuide,
      kagglePandas,
    ],
    practice: [
      {
        id: 'py-7-p1', type: 'python', concept: 'read-csv',
        prompt: 'Load `transactions.csv` and set `result` to the **number of rows** (an integer).',
        starter: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\nresult = tx.shape[0]\n",
        hint: '`tx.shape` is a tuple `(rows, columns)`; take element `[0]`. `len(tx)` also works.',
        explanation: '`tx.shape[0]` (or `len(tx)`) gives 6,000 rows. This is `SELECT COUNT(*) FROM transactions`.',
      },
      {
        id: 'py-7-p2', type: 'python', concept: 'value-counts',
        prompt: 'In `patients.csv`, count patients per `insurance_type`, **including** patients whose insurance is missing. Set `result` to that Series (one row per insurance type plus one for missing).',
        starter: "import pandas as pd\n\npat = pd.read_csv('patients.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\npat = pd.read_csv('patients.csv')\nresult = pat['insurance_type'].value_counts(dropna=False)\n",
        hint: '`value_counts` drops NaN unless you pass `dropna=False`.',
        explanation: '`pat["insurance_type"].value_counts(dropna=False)`: Commercial 207, Medicare 124, Medicaid 100, Self-pay 54 and **15 missing**. Without `dropna=False` the 15 unknowns silently disappear.',
      },
      {
        id: 'py-7-p3', type: 'python', concept: 'value-counts',
        prompt: 'What **share** of encounters is each `encounter_type`? Set `result` to a Series of proportions (summing to 1), indexed by encounter type. Do not round.',
        starter: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nresult = enc['encounter_type'].value_counts(normalize=True)\n",
        hint: '`value_counts(normalize=True)`.',
        explanation: 'Outpatient 55.2%, Emergency 18.1%, Telehealth 14.5%, Inpatient 12.1%. In SQL: `COUNT(*) * 1.0 / (SELECT COUNT(*) FROM encounters)` per group.',
      },
      {
        id: 'py-7-p4', type: 'python', concept: 'missing-values',
        prompt: 'In `customers.csv`, what **fraction** of customers have no `credit_score` on file? Set `result` to that proportion (a float between 0 and 1, unrounded).',
        starter: "import pandas as pd\n\ncust = pd.read_csv('customers.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\ncust = pd.read_csv('customers.csv')\nresult = cust['credit_score'].isna().mean()\n",
        hint: '`isna()` gives True/False per row; the mean of booleans is the share of True.',
        explanation: '`cust["credit_score"].isna().mean()` = 15 / 400 = 0.0375. `.sum()` would give the count (15).',
      },
      {
        id: 'py-7-p5', type: 'mcq', concept: 'dtypes',
        prompt: "In pandas 3.0, you run `pat = pd.read_csv('patients.csv')` with no extra arguments. What is `pat['birth_date'].dtype`?",
        choices: ['`str`', '`datetime64`', '`object`', '`int64`'],
        answer: 0,
        explanation: 'CSV dates arrive as text, and pandas 3.0 labels text columns `str`. You get `datetime64` only with `parse_dates=["birth_date"]` (or `pd.to_datetime` later). `object` is what pandas **2.x** would show for the same text column.',
      },
    ],
    quiz: [
      {
        id: 'py-7-q1', type: 'python', concept: 'nunique',
        prompt: 'How many **distinct merchants** appear in `transactions.csv`? Set `result` to that integer.',
        starter: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\nresult = tx['merchant'].nunique()\n",
        explanation: '`tx["merchant"].nunique()` = 21. SQL: `SELECT COUNT(DISTINCT merchant) FROM transactions`.',
      },
      {
        id: 'py-7-q2', type: 'mcq', concept: 'series-vs-dataframe',
        prompt: "`enc` is a DataFrame. What do `enc['diagnosis']` and `enc[['diagnosis']]` return?",
        choices: [
          'A Series, then a one-column DataFrame',
          'Both return a Series',
          'A one-column DataFrame, then a Series',
          'A Python list, then a Series',
        ],
        answer: 0,
        explanation: 'One label in brackets selects a single column as a **Series**. A **list** of labels (even with one item) returns a **DataFrame**. The difference matters: many methods (e.g. `merge`) need a DataFrame, and some output (e.g. `value_counts`) is a Series.',
      },
      {
        id: 'py-7-q3', type: 'python', concept: 'missing-values',
        prompt: 'Claims are **pending** when `paid_amount` is missing. Set `result` to the **number** of pending encounters in `encounters.csv`.',
        starter: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nresult = int(enc['paid_amount'].isna().sum())\n",
        explanation: '`enc["paid_amount"].isna().sum()` = 159. SQL: `SELECT COUNT(*) FROM encounters WHERE paid_amount IS NULL`. Note that `enc["paid_amount"].count()` counts the **non-missing** values (2,841).',
      },
      {
        id: 'py-7-q4', type: 'mcq', concept: 'value-counts',
        prompt: "`pat['insurance_type'].value_counts()` returns Commercial 207, Medicare 124, Medicaid 100, Self-pay 54. The table has 500 patients. What happened to the other 15?",
        choices: [
          'They have a missing insurance_type, and value_counts drops NaN by default',
          'value_counts only shows the top 4 categories',
          'They are duplicates that value_counts removes',
          'read_csv skipped those rows because of an error',
        ],
        answer: 0,
        explanation: 'Missing values are excluded unless you pass `dropna=False`. value_counts shows **all** categories (no top-N cut) and never removes duplicates (it counts them).',
      },
      {
        id: 'py-7-q5', type: 'python', concept: 'parse-dates',
        prompt: 'Load `users.csv` so that `signup_date` is a real date column. Set `result` to the **number of days** between the earliest and the latest signup (an integer).',
        starter: "import pandas as pd\n\nusers = pd.read_csv('users.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nusers = pd.read_csv('users.csv', parse_dates=['signup_date'])\nresult = (users['signup_date'].max() - users['signup_date'].min()).days\n",
        hint: 'Use `parse_dates=["signup_date"]`. Subtracting two dates gives a Timedelta; `.days` gives the integer.',
        explanation: 'With `parse_dates`, `max() - min()` is a Timedelta and `.days` is an integer (all signups are in 2025). On a `str` column, subtraction raises a TypeError: text has no arithmetic.',
      },
      {
        id: 'py-7-q6', type: 'multi', concept: 'inspect',
        prompt: 'Which statements are true? (Select all that apply.)',
        choices: [
          '`df.info()` shows each column\'s non-null count and dtype',
          '`df.describe()` summarizes only numeric columns unless you pass `include=\'all\'`',
          '`df.shape()` returns (rows, columns)',
          'A numeric column with any missing values is usually stored as `float64`',
          '`df.head()` is a reliable random sample of the data',
        ],
        answers: [0, 1, 3],
        explanation: '`shape` is an attribute (`df.shape`, no parentheses). NaN is a float, so integer columns with gaps become `float64` (like `credit_score`). `head()` shows the **first** rows, which are often not typical (files are sorted); use `sample(n, random_state=…)`.',
      },
      {
        id: 'py-7-q7', type: 'python', concept: 'describe',
        prompt: 'Using `encounters.csv`, set `result` to the **median** `total_charge` of all encounters (unrounded float). Then compare it with the mean in your head: what does the gap tell you?',
        starter: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nresult = enc['total_charge'].median()\n",
        explanation: 'The median is about 1,739 while the mean is about 5,135: charges are strongly **right-skewed** (a few big inpatient stays), so the median is the better "typical" value. `describe()` shows it as the 50% row.',
      },
    ],
    takeaways: [
      'A DataFrame is a table; a Series is one column plus an index. One bracket → Series, a list → DataFrame.',
      'First look at any table: `shape`, `head`/`sample`, `info`, `describe`, `value_counts(dropna=False)`, `isna().sum()`.',
      'Fix types at load time: `parse_dates` for dates, `dtype={"code": "str"}` for IDs and codes. pandas 3.0 labels text `str` (2.x: `object`).',
      '`value_counts` hides missing values unless `dropna=False`; `isna().mean()` gives the share missing.',
    ],
    tips: [
      'Keep a "first look" cell you paste at the top of every new notebook: shape, info, sample, describe, null counts, value_counts on each low-cardinality text column.',
    ],
    reflection: 'You receive a new CSV of claims. Walk through the first five things you would run in pandas, and what each one could reveal that would change your analysis.',
  },
  // ------------------------------------------------------------------
  {
    id: 'py-8',
    title: 'Selecting and filtering rows and columns',
    minutes: 55,
    objectives: [
      'Select columns, and rows by label (`loc`) or by position (`iloc`)',
      'Filter rows with boolean masks combined with `&`, `|`, `~` and parentheses',
      'Use `isin`, `between`, `str.contains` and `query()` for readable filters',
      'Sort with `sort_values` (several keys, mixed directions) and get top-N rows with `nlargest` / `nsmallest`',
      'Explain Copy-on-Write in pandas 3.0 and update values safely with `.loc[mask, col] = value`',
    ],
    body: `
## Columns: SELECT

\`df['col']\` gives one column (a Series); \`df[['a', 'b']]\` gives a DataFrame with those columns, in that order. That is your \`SELECT a, b\`.

## loc vs iloc

| | \`loc\` | \`iloc\` |
|---|---|---|
| Selects by | **labels** (index labels, column names) or a boolean mask | **integer positions** (0, 1, 2, …) |
| Slice end | **included** (\`loc[10:12]\` → 3 rows) | **excluded** (\`iloc[0:3]\` → 3 rows, like Python) |
| Typical use | \`df.loc[mask, ['col1', 'col2']]\` | \`df.iloc[:5, [0, 4]]\` (first 5 rows, 1st and 5th columns) |

Both take \`[rows, columns]\`. With the default 0, 1, 2, … index, labels and positions look the same, which hides the difference until you sort or filter. In analyst work you will use \`loc\` with a mask 95% of the time.

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
print(enc.iloc[:3, [0, 4, 7]])                          # positions: rows 0-2, columns 0, 4, 7
print(enc.loc[10:12, 'encounter_type':'diagnosis'])     # labels: rows 10-12 INCLUDED, a column range
enc.loc[enc['readmitted_30d'] == 1, ['patient_id', 'diagnosis']].head()
\`\`\`

## Boolean masks: WHERE

A comparison on a column gives a **mask**: a Series of True/False, one per row. Putting a mask inside \`[]\` or \`.loc[]\` keeps the True rows.

Combine masks with **\`&\`** (AND), **\`|\`** (OR) and **\`~\`** (NOT), and **wrap each condition in parentheses**. Python's \`and\` / \`or\` / \`not\` do not work on Series.

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
inpatient = enc['encounter_type'] == 'Inpatient'
expensive = enc['total_charge'] > 20000
print('Inpatient AND > $20k:', (inpatient & expensive).sum())
print('Inpatient OR  > $20k:', (inpatient | expensive).sum())
print('Not inpatient       :', (~inpatient).sum())

enc[(enc['encounter_type'] == 'Inpatient') & (enc['readmitted_30d'] == 1)].head()
\`\`\`

Why the parentheses? \`&\` binds **tighter** than \`>\` and \`==\`, so \`enc['total_charge'] > 1000 & enc['readmitted_30d'] == 1\` is read as \`enc['total_charge'] > (1000 & enc['readmitted_30d']) == 1\` and fails with "The truth value of a Series is ambiguous" (the same error you get if you use \`and\`). Naming masks, as above, also makes filters readable and testable.

## isin, between, str.contains

\`\`\`pyrun
import pandas as pd

tx = pd.read_csv('transactions.csv')
q1_trips_and_food = tx[
    tx['category'].isin(['Dining', 'Travel'])                 # IN ('Dining', 'Travel')
    & tx['txn_date'].between('2025-01-01', '2025-03-31')      # BETWEEN, both ends included
]
print(len(q1_trips_and_food))

marts = tx[tx['merchant'].str.contains('mart', case=False)]  # LIKE '%mart%' (case-insensitive)
marts['merchant'].value_counts()
\`\`\`

- \`isin(list)\` is SQL \`IN\`; \`~s.isin(list)\` is \`NOT IN\`.
- \`between(a, b)\` includes both ends, like SQL. Here it works on **text** dates because ISO dates (YYYY-MM-DD) sort correctly as text, exactly as in the SQL lessons. With real datetimes it works the same.
- \`str.contains('x', case=False)\` is \`LIKE '%x%'\`; \`str.startswith\` / \`str.endswith\` are \`LIKE 'x%'\` / \`'%x'\`. \`str.contains\` uses **regular expressions** by default: pass \`regex=False\` to search for a literal \`.\` or \`(\`.
- **Missing text:** with pandas 3.0's \`str\` dtype, \`str.contains\` returns False for missing values, so filtering just works. In pandas 2.x (\`object\` dtype) it returned NaN and the filter raised an error; that is why you will see \`na=False\` in older code. Adding \`na=False\` is harmless and makes code portable.

## query(): filters that read like SQL

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
min_charge = 20000
enc.query("encounter_type == 'Inpatient' and total_charge > @min_charge")[['encounter_id', 'diagnosis', 'total_charge']].head()
\`\`\`

Inside \`query\` you **may** write \`and\` / \`or\` / \`not\`, and \`@name\` refers to a Python variable. It is shorter for long filters; masks are more common in production code and easier to debug. Know both.

## Sorting and top-N

\`\`\`pyrun
import pandas as pd

users = pd.read_csv('users.csv')
(users
   .sort_values(['acquisition_channel', 'signup_date'], ascending=[True, False])   # ORDER BY channel ASC, signup_date DESC
   [['acquisition_channel', 'signup_date', 'user_id']]
   .head())
\`\`\`

- \`sort_values('col', ascending=False)\` is \`ORDER BY col DESC\`. With several keys, pass a **list** of columns and a matching list of directions.
- Missing values go **last** by default (\`na_position='first'\` to change).
- \`df.nlargest(5, 'total_charge')\` / \`df.nsmallest(5, 'amount')\` are \`ORDER BY … LIMIT 5\` in one call. Spending is negative in our transactions, so the **biggest purchases** are \`nsmallest(n, 'amount')\`.
- Add a tie-breaker key when order matters (\`['signup_date', 'user_id']\`), just as in SQL window functions.

## Copy-on-Write: why chained assignment does nothing in pandas 3.0

You want to cap \`length_of_stay\` at 7 days for a billing rule. This looks right but **does not change \`enc\`**:

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
enc[enc['length_of_stay'] > 7]['length_of_stay'] = 7      # chained assignment: two [] in a row
print('Max after chained assignment:', enc['length_of_stay'].max())   # still 9!

enc.loc[enc['length_of_stay'] > 7, 'length_of_stay'] = 7    # one .loc call: rows AND column
print('Max after .loc assignment   :', enc['length_of_stay'].max())   # 7
\`\`\`

\`enc[mask]\` creates a **new** object; \`['length_of_stay'] = 7\` then modifies that temporary object, which is thrown away. In pandas 3.0 **Copy-on-Write (CoW)** is always on: every filtered result behaves as an independent copy, so chained assignment **never** updates the original. pandas warns (\`ChainedAssignmentError\`), but the warning is easy to miss in a long notebook.

The fix is one rule: **to change values in a DataFrame, use one \`.loc[row_mask, column] = value\`** (or create a whole column with \`df['new'] = …\` / \`assign\`).

Related consequences of CoW:

- \`sub = enc[enc['encounter_type'] == 'Inpatient']\` followed by \`sub['flag'] = 1\` changes \`sub\` only, never \`enc\`, with no warning. That is what you want. (In pandas 2.x the same line raised the famous \`SettingWithCopyWarning\`, and sometimes did modify the original. Old Stack Overflow answers add \`.copy()\` everywhere for that reason; under CoW it is no longer needed, but harmless.)
- \`inplace=True\` is discouraged: write \`df = df.sort_values(…)\` instead.

## Cheat sheet

| Task | pandas | SQL | Excel |
|---|---|---|---|
| Pick columns | \`df[['a', 'b']]\` | \`SELECT a, b\` | hide / delete columns |
| Filter | \`df[(df.a > 1) & (df.b == 'x')]\` | \`WHERE a > 1 AND b = 'x'\` | AutoFilter, \`=FILTER()\` |
| In a list | \`df.a.isin([...])\` | \`IN (...)\` | Filter checkboxes |
| Range | \`df.a.between(lo, hi)\` | \`BETWEEN lo AND hi\` | Number Filters → Between |
| Text match | \`df.a.str.contains('x', case=False)\` | \`LIKE '%x%'\` | Text Filters → Contains |
| Sort | \`df.sort_values(['a', 'b'], ascending=[True, False])\` | \`ORDER BY a, b DESC\` | Sort (levels) |
| Top N | \`df.nlargest(5, 'a')\` | \`ORDER BY a DESC LIMIT 5\` | \`=TAKE(SORT(range, col, -1), 5)\` / Top 10 filter |
| Update rows | \`df.loc[mask, 'a'] = v\` | \`UPDATE … SET a = v WHERE …\` | filter, then fill down |

## Common mistakes

- \`and\` / \`or\` between masks, or missing parentheses around each condition → "truth value of a Series is ambiguous".
- \`df[df.a > 0]['b'] = 1\` (chained assignment) → silently no change in pandas 3.0.
- \`loc[0:5]\` vs \`iloc[0:5]\`: 6 rows vs 5 rows.
- Comparing to \`None\` with \`==\` (\`df.a == None\` is always False). Use \`df.a.isna()\`, the pandas version of \`IS NULL\`.

> **Interview tip:** "Filter to X, then sort by Y and return the top N" is the most common pandas screen task. Write the mask with parentheses, use \`sort_values\` with a tie-breaker (or \`nlargest\`), select only the asked-for columns, and say out loud how you handle ties and missing values. Expect a question on \`SettingWithCopyWarning\` / chained assignment: "use a single \`.loc\`, and in pandas 3.0 Copy-on-Write makes chained assignment never work" is a strong answer.

> **On the job:** fraud and risk teams filter constantly: "card-not-present transactions over $1,000 at new merchants in the last 7 days". Product analysts filter event logs to one feature and one platform. Writing named masks (\`is_large = …\`, \`is_new_merchant = …\`) and printing \`mask.sum()\` after each makes the funnel of filters auditable when someone asks "why only 37 rows?".

> **AI in practice:** AI assistants trained on older code often produce \`df[cond]['col'] = value\` or sprinkle \`.copy()\` and \`inplace=True\`. When reviewing AI-written pandas, search for \`][\` followed by \`=\` on the same line: that is chained assignment and will not do what it says in pandas 3.0.
`,
    resources: [
      yt('pandas loc iloc boolean indexing filter rows tutorial', 'Selecting and filtering in pandas'),
      { title: 'pandas User Guide: Indexing and selecting data', url: 'https://pandas.pydata.org/docs/user_guide/indexing.html', kind: 'docs' },
      { title: 'pandas User Guide: Copy-on-Write', url: 'https://pandas.pydata.org/docs/user_guide/copy_on_write.html', kind: 'docs', note: 'Why chained assignment fails in pandas 3.0' },
    ],
    practice: [
      {
        id: 'py-8-p1', type: 'python', concept: 'boolean-mask',
        prompt: 'From `encounters.csv`, keep **Inpatient** encounters with `total_charge` **above 20,000**. Set `result` to a DataFrame with exactly the columns `encounter_id`, `patient_id`, `total_charge` (in that order).',
        starter: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nmask = (enc['encounter_type'] == 'Inpatient') & (enc['total_charge'] > 20000)\nresult = enc.loc[mask, ['encounter_id', 'patient_id', 'total_charge']]\n",
        hint: 'Two conditions, each in parentheses, joined with `&`. Then `.loc[mask, [list of columns]]`.',
        explanation: '`enc.loc[(enc.encounter_type == "Inpatient") & (enc.total_charge > 20000), ["encounter_id", "patient_id", "total_charge"]]` returns 101 rows. SQL: `SELECT encounter_id, patient_id, total_charge FROM encounters WHERE encounter_type = \'Inpatient\' AND total_charge > 20000`.',
      },
      {
        id: 'py-8-p2', type: 'python', concept: 'isin-between',
        prompt: 'How many transactions are in the **Dining** or **Travel** category with a `txn_date` from **2025-01-01 to 2025-03-31** (both included)? Set `result` to that integer.',
        starter: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\nmask = tx['category'].isin(['Dining', 'Travel']) & tx['txn_date'].between('2025-01-01', '2025-03-31')\nresult = int(mask.sum())\n",
        hint: '`isin([...])` for the categories, `between(start, end)` for the dates (ISO text dates compare correctly). Summing a mask counts the True rows.',
        explanation: '180 transactions. `mask.sum()` counts rows without building the filtered DataFrame; `len(tx[mask])` works too.',
      },
      {
        id: 'py-8-p3', type: 'python', concept: 'top-n',
        prompt: 'Find the **5 largest purchases** (spending is negative, so the most negative `amount`). Set `result` to a DataFrame with columns `txn_id`, `merchant`, `amount`, ordered from the largest purchase down.',
        starter: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\nresult = tx.nsmallest(5, 'amount')[['txn_id', 'merchant', 'amount']]\n",
        orderMatters: true,
        hint: 'The most negative amounts are the smallest numbers: `nsmallest(5, "amount")` (or `sort_values("amount").head(5)`).',
        explanation: '`tx.nsmallest(5, "amount")` → three SkyWays Air flights, a Roadtrip Rentals booking and a MegaMart purchase. A classic sign trap: `nlargest` would return the biggest **deposits**.',
      },
      {
        id: 'py-8-p4', type: 'python', concept: 'copy-on-write',
        prompt: 'A billing rule caps `length_of_stay` at **7** days. The starter tries to apply it with chained assignment, which does nothing in pandas 3.0. Fix the update line so `enc` itself is changed. Keep `result = enc` (the whole DataFrame).',
        starter: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nenc[enc['length_of_stay'] > 7]['length_of_stay'] = 7   # fix this line\nresult = enc\n",
        solution: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nenc.loc[enc['length_of_stay'] > 7, 'length_of_stay'] = 7\nresult = enc\n",
        hint: 'One `.loc` call with both the row mask and the column name: `enc.loc[mask, "length_of_stay"] = 7`.',
        explanation: '`enc.loc[enc["length_of_stay"] > 7, "length_of_stay"] = 7`. The chained version modifies a temporary copy that is immediately discarded (pandas 3.0 Copy-on-Write); `.loc` with row and column in one call modifies `enc`. (`enc["length_of_stay"] = enc["length_of_stay"].clip(upper=7)` also works.)',
      },
      {
        id: 'py-8-p5', type: 'python', concept: 'sort-values',
        prompt: 'List **US** users on **iOS** who came from the **Referral** channel, newest signup first; when two users signed up on the same day, the smaller `user_id` comes first. Set `result` to a DataFrame with columns `user_id`, `signup_date` in that order.',
        starter: "import pandas as pd\n\nusers = pd.read_csv('users.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nusers = pd.read_csv('users.csv')\nmask = (users['country'] == 'US') & (users['device'] == 'iOS') & (users['acquisition_channel'] == 'Referral')\nresult = (users[mask]\n          .sort_values(['signup_date', 'user_id'], ascending=[False, True])\n          [['user_id', 'signup_date']])\n",
        orderMatters: true,
        hint: 'Filter with three conditions, then `sort_values(["signup_date", "user_id"], ascending=[False, True])`.',
        explanation: '50 users; the newest signed up on 2025-12-10. The second sort key is the tie-breaker, as in `ORDER BY signup_date DESC, user_id ASC`.',
      },
    ],
    quiz: [
      {
        id: 'py-8-q1', type: 'mcq', concept: 'loc-iloc',
        prompt: '`enc` has the default 0, 1, 2, … index. How many rows do `enc.loc[0:4]` and `enc.iloc[0:4]` return?',
        choices: ['5 and 4', '4 and 4', '5 and 5', '4 and 5'],
        answer: 0,
        explanation: '`loc` slices by **label** and includes the end label (0–4 → 5 rows). `iloc` slices by **position** like Python lists and excludes the end (0–3 → 4 rows).',
      },
      {
        id: 'py-8-q2', type: 'mcq', concept: 'boolean-mask',
        prompt: "Why does `enc[enc['total_charge'] > 1000 & enc['readmitted_30d'] == 1]` raise an error?",
        choices: [
          '`&` is evaluated before `>` and `==`, so each condition must be wrapped in parentheses',
          'You must use the word `and` instead of `&` between conditions',
          'Boolean filters only work inside `.loc`',
          '`readmitted_30d` is an integer column and cannot be compared with `==`',
        ],
        answer: 0,
        explanation: 'Operator precedence: `&` binds tighter than comparisons, so Python computes `1000 & enc["readmitted_30d"]` first. Write `(enc.total_charge > 1000) & (enc.readmitted_30d == 1)`. `and` fails too (ambiguous truth value); `[]` accepts masks without `.loc`.',
      },
      {
        id: 'py-8-q3', type: 'python', concept: 'isin-between',
        prompt: 'How many **Affluent** customers have a `credit_score` from **700 to 750** (both included)? Set `result` to that integer.',
        starter: "import pandas as pd\n\ncust = pd.read_csv('customers.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\ncust = pd.read_csv('customers.csv')\nmask = cust['credit_score'].between(700, 750) & (cust['segment'] == 'Affluent')\nresult = int(mask.sum())\n",
        explanation: '20 customers. `between` includes both ends; customers with a missing score are simply False (NaN comparisons are False), like SQL dropping NULLs in WHERE.',
      },
      {
        id: 'py-8-q4', type: 'python', concept: 'str-contains',
        prompt: 'How many transactions have a `merchant` name containing **"mart"** in any capitalization (e.g. "MegaMart", "FreshMart")? Set `result` to that integer.',
        starter: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\nresult = int(tx['merchant'].str.contains('mart', case=False).sum())\n",
        explanation: '`tx["merchant"].str.contains("mart", case=False).sum()` = 493 (FreshMart 254 + MegaMart 239). Without `case=False` you get 0: "Mart" ≠ "mart". SQLite\'s `LIKE` is case-insensitive for ASCII, but PostgreSQL\'s is not (it has `ILIKE`); pandas is case-sensitive unless told otherwise.',
      },
      {
        id: 'py-8-q5', type: 'mcq', concept: 'copy-on-write',
        prompt: "In pandas 3.0, which line actually sets `paid_amount` to 0 for Telehealth encounters **in `enc`**?",
        choices: [
          "`enc.loc[enc['encounter_type'] == 'Telehealth', 'paid_amount'] = 0`",
          "`enc[enc['encounter_type'] == 'Telehealth']['paid_amount'] = 0`",
          "`tele = enc[enc['encounter_type'] == 'Telehealth']; tele['paid_amount'] = 0`",
          "`enc['paid_amount'][enc['encounter_type'] == 'Telehealth'] = 0`",
        ],
        answer: 0,
        explanation: 'Only a single `.loc[rows, column]` assignment changes `enc`. Both chained forms (`enc[mask][col] = …` and `enc[col][mask] = …`) modify a temporary object and trigger a `ChainedAssignmentError` warning. The `tele` version changes `tele` only: under Copy-on-Write a filtered result is independent of its parent.',
      },
      {
        id: 'py-8-q6', type: 'python', concept: 'top-n',
        prompt: 'Return the **3 most expensive Emergency encounters**. Set `result` to a DataFrame with columns `encounter_id`, `total_charge`, highest charge first.',
        starter: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nresult = enc[enc['encounter_type'] == 'Emergency'].nlargest(3, 'total_charge')[['encounter_id', 'total_charge']]\n",
        orderMatters: true,
        explanation: 'Filter first, then `nlargest(3, "total_charge")`: encounters 254, 2664 and 2119 (about $31k each). Calling `nlargest` before filtering would return the top 3 of **all** encounters (inpatient stays) and then possibly no Emergency rows at all.',
      },
      {
        id: 'py-8-q7', type: 'python', concept: 'query',
        prompt: "Using `events.csv`, how many **distinct users** have at least one `upgrade` or `cancel` event? Use `query()` or a mask, your choice. Set `result` to that integer.",
        starter: "import pandas as pd\n\nevents = pd.read_csv('events.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nevents = pd.read_csv('events.csv')\nresult = events.query(\"event_name in ['upgrade', 'cancel']\")['user_id'].nunique()\n",
        explanation: '295 users: every canceler upgraded first, so the cancel events add no new users. `query("event_name in [...]")` is the same as `events[events.event_name.isin([...])]`. Count **distinct** users with `nunique()`, not rows.',
      },
      {
        id: 'py-8-q8', type: 'mcq', concept: 'missing-values',
        prompt: "You want customers with no credit score. Which filter is correct?",
        choices: [
          "`cust[cust['credit_score'].isna()]`",
          "`cust[cust['credit_score'] == None]`",
          "`cust[cust['credit_score'] == 'NaN']`",
          "`cust.query('credit_score is null')`",
        ],
        answer: 0,
        explanation: '`isna()` is the pandas `IS NULL`. Comparing with `== None` is always False for NaN (NaN is not equal to anything, even itself), the string "NaN" is not a missing value, and `query` does not understand SQL\'s `is null` (inside query you would write `credit_score.isna()`).',
      },
    ],
    takeaways: [
      '`loc` = labels (slice end included) or masks; `iloc` = positions (end excluded). Use `df.loc[mask, cols]` for most selections.',
      'Combine masks with `&`, `|`, `~` and wrap every condition in parentheses; `isin`, `between`, `str.contains` mirror IN, BETWEEN and LIKE.',
      '`sort_values([keys], ascending=[...])` = ORDER BY; add a tie-breaker. `nlargest` / `nsmallest` = ORDER BY … LIMIT n.',
      'pandas 3.0 Copy-on-Write: chained assignment (`df[mask][col] = v`) never changes `df`. Use one `df.loc[mask, col] = v`.',
    ],
    tips: [
      'Name your masks (`is_inpatient`, `is_large`) and print `mask.sum()` as you go: you will catch empty or suspicious filters immediately.',
      'When spending is stored as negative numbers, say the sign convention out loud before any top-N question.',
    ],
    reflection: 'Explain to a colleague who learned pandas 2.x why `df[df.amount < 0]["flag"] = 1` does not work in pandas 3.0, and what to write instead.',
  },
  // ------------------------------------------------------------------
  {
    id: 'py-9',
    title: 'Creating and transforming columns',
    minutes: 55,
    objectives: [
      'Create columns with vectorized arithmetic and chain steps with `assign`',
      'Write CASE WHEN logic with `np.where` (two outcomes) and `np.select` (several)',
      'Recode values with `map` and a dict, and bin numbers with `pd.cut` / `pd.qcut`',
      'Explain why vectorized code beats `apply(axis=1)`, and when `apply` is acceptable',
      'Fix types with `astype` (incl. nullable `Int64`), and tidy with `rename` and `drop`',
    ],
    body: `
## Vectorized arithmetic: one line for the whole column

In Excel you write a formula in the first row and fill it down. In pandas you write it **once for the whole column**: the operation runs on every row at once ("vectorized").

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
enc['outstanding'] = enc['total_charge'] - enc['paid_amount']        # column minus column
enc['collection_rate'] = enc['paid_amount'] / enc['total_charge']
enc['charge_k'] = enc['total_charge'] / 1000                         # column and a scalar
enc[['total_charge', 'paid_amount', 'outstanding', 'collection_rate']].head(8)
\`\`\`

**Missing values propagate**: when \`paid_amount\` is NaN (a pending claim), \`outstanding\` is NaN too, exactly like NULL arithmetic in SQL. Aggregations then **skip** NaN (\`.sum()\`, \`.mean()\` ignore them), again like SQL. Decide deliberately whether pending should count as 0 (\`fillna(0)\`, covered in the cleaning lesson) or be excluded.

## assign: add several columns in one readable chain

\`df.assign(new=expression)\` returns a **new** DataFrame with the column added (it does not modify \`df\`). Inside, \`lambda d: …\` refers to the DataFrame **at that step**, so later columns can use earlier ones:

\`\`\`pyrun
import pandas as pd

tx = pd.read_csv('transactions.csv')
out = (tx
       .assign(is_spend=lambda d: d['category'] != 'Deposit',
               spend=lambda d: (-d['amount']).where(d['is_spend'], 0), # positive spend, 0 for deposits
               month=lambda d: d['txn_date'].str[:7])                  # 'YYYY-MM' from a text date
       [['txn_date', 'category', 'amount', 'is_spend', 'spend', 'month']])
out.head()
\`\`\`

\`s.where(cond, other)\` keeps values where \`cond\` is True and uses \`other\` elsewhere. Method chains like this read top to bottom, like a SQL query, and are the style many teams prefer.

## CASE WHEN: np.where and np.select

\`\`\`pyrun
import numpy as np
import pandas as pd

enc = pd.read_csv('encounters.csv')
# Two outcomes: CASE WHEN … THEN … ELSE … END
enc['claim_status'] = np.where(enc['paid_amount'].isna(), 'pending', 'paid')

# Several outcomes: conditions are checked IN ORDER, first True wins (like CASE WHEN)
conditions = [enc['total_charge'] >= 10000, enc['total_charge'] >= 1000]
choices = ['High', 'Medium']
enc['cost_tier'] = np.select(conditions, choices, default='Low')

print(enc['claim_status'].value_counts())
enc['cost_tier'].value_counts()
\`\`\`

- \`np.where(cond, a, b)\` = \`CASE WHEN cond THEN a ELSE b END\` = Excel \`=IF(cond, a, b)\`.
- \`np.select(conditions, choices, default=…)\` = a multi-branch \`CASE WHEN\` = Excel \`=IFS(…)\`. Order matters: put the most specific condition first (≥ 10,000 before ≥ 1,000).
- Missing values: a comparison with NaN is **False**, so NaN rows fall to the ELSE / default branch. \`np.where(cust['credit_score'] >= 700, 'prime', 'subprime')\` labels customers **with no score** as "subprime". Handle missing explicitly with an \`isna()\` condition first.

## map: recode with a lookup dict

\`\`\`pyrun
import pandas as pd

users = pd.read_csv('users.csv')
price = {'Free': 0, 'Pro': 12, 'Team': 29}                 # a tiny lookup table
users['list_price'] = users['current_plan'].map(price)
print(users[['user_id', 'current_plan', 'list_price']].head())
print('Naive MRR from current_plan:', users['list_price'].sum())
\`\`\`

\`map(dict)\` is a mini VLOOKUP / XLOOKUP, or a join to a 2-column lookup table. **Values missing from the dict become NaN**, so check \`users['list_price'].isna().sum()\` after mapping. (Here the naive MRR is too high: 64 canceled users still show a paid \`current_plan\`, a data quirk you met in SQL. Always reconcile against the source of truth, \`subscriptions\`.)

## Binning: pd.cut and pd.qcut

\`\`\`pyrun
import pandas as pd

pat = pd.read_csv('patients.csv', parse_dates=['birth_date'])
as_of = pd.Timestamp('2025-12-31')
pat['age'] = ((as_of - pat['birth_date']).dt.days // 365.25).astype(int)    # completed years (approx.)

pat['age_band'] = pd.cut(pat['age'], bins=[18, 35, 50, 65, 120], right=False,
                         labels=['18-34', '35-49', '50-64', '65+'])
print(pat['age_band'].value_counts(sort=False))

charge_quartile = pd.qcut(pd.read_csv('encounters.csv')['total_charge'], q=4, labels=['Q1', 'Q2', 'Q3', 'Q4'])
charge_quartile.value_counts(sort=False)
\`\`\`

- \`pd.cut\` uses **edges you choose** (age bands, credit-score tiers). \`right=False\` makes bins \`[18, 35)\`, i.e. 18 included and 35 excluded: say which convention you use, since "is 35 in 18-34 or 35-49?" is a real reporting question.
- \`pd.qcut\` uses **quantiles**: equal-sized groups (quartiles, deciles). Great for "top decile of spenders".
- Both return a \`category\` dtype whose order follows the bins, so charts and \`value_counts(sort=False)\` keep the natural order.
- A fixed \`as_of\` date makes the result reproducible (\`pd.Timestamp.today()\` changes every day). Dividing days by 365.25 is a good approximation; exact birthdays need comparing month and day.

## apply: flexible but slow

\`df.apply(func, axis=1)\` calls a Python function **once per row**. It works for anything, but it is a Python loop in disguise:

\`\`\`pyrun
import time
import numpy as np
import pandas as pd

tx = pd.read_csv('transactions.csv')

t0 = time.perf_counter()
slow = tx.apply(lambda r: -r['amount'] if r['category'] != 'Deposit' else 0, axis=1)
t1 = time.perf_counter()
fast = np.where(tx['category'] != 'Deposit', -tx['amount'], 0)
t2 = time.perf_counter()

print(f'apply: {t1 - t0:.4f}s   vectorized: {t2 - t1:.4f}s   same result: {(slow.values == fast).all()}')
\`\`\`

On 6,000 rows both feel instant; on 6 million the vectorized version is typically 10 to 100+ times faster. **Reach for vectorized operations, \`np.where\`/\`np.select\`, \`map\`, \`.str\` and \`.dt\` methods first**; use \`apply\` for genuinely custom logic (calling a parser, a complex rule) and say so.

## Types, names and dropping columns

\`\`\`pyrun
import pandas as pd

cust = pd.read_csv('customers.csv')
cust['credit_score'] = cust['credit_score'].astype('Int64')   # nullable integer: keeps <NA>
cust['customer_id'] = cust['customer_id'].astype('str')        # an ID is a label
tidy = (cust
        .rename(columns={'full_name': 'customer_name', 'segment': 'tier'})
        .drop(columns=['state']))
print(tidy.dtypes)
tidy.head(3)
\`\`\`

- \`astype(int)\` **fails** on a column with NaN ("Cannot convert non-finite values"). Use pandas' nullable \`'Int64'\` (capital I), or fill missing values first.
- \`rename(columns={old: new})\` = \`AS\` aliases. \`drop(columns=[...])\` removes columns (SQL: just don't select them).
- Both return a new DataFrame: assign the result (\`df = df.drop(...)\`) rather than using \`inplace=True\`.

## Cheat sheet

| Task | pandas | SQL | Excel |
|---|---|---|---|
| Calculated column | \`df['net'] = df.a - df.b\` | \`a - b AS net\` | \`=A2-B2\`, fill down |
| Several new columns | \`df.assign(x=..., y=lambda d: ...)\` | several expressions in SELECT | helper columns |
| If / else | \`np.where(cond, a, b)\` | \`CASE WHEN … ELSE … END\` | \`=IF()\` |
| Many branches | \`np.select(conds, choices, default)\` | \`CASE WHEN … WHEN … END\` | \`=IFS()\` |
| Lookup recode | \`s.map({'a': 1, 'b': 2})\` | join to a lookup table / CASE | \`=XLOOKUP()\` |
| Bins | \`pd.cut(s, bins, labels)\`, \`pd.qcut(s, 4)\` | \`CASE WHEN x < 35 …\`, \`NTILE(4)\` | \`=XLOOKUP(x, edges, labels, , -1)\` |
| Convert type | \`s.astype('Int64')\` | \`CAST(x AS INTEGER)\` | Number Format / \`=VALUE()\` |
| Rename / drop | \`rename(columns=…)\`, \`drop(columns=…)\` | \`AS\`, omit column | edit header / delete column |

## Common mistakes

- \`np.select\` with conditions in the wrong order (≥ 1,000 before ≥ 10,000 → nothing is ever "High").
- Forgetting that NaN fails every comparison and lands in the ELSE branch.
- \`map\` with a dict missing a key → silent NaN. Check \`isna().sum()\` after.
- \`df.assign(...)\` without saving the result: \`assign\` returns a new DataFrame.
- \`astype(int)\` on a column with missing values → error; use \`'Int64'\`.

> **Interview tip:** "Create a column that flags X" is a warm-up in almost every pandas screen. Use \`np.where\` / \`np.select\` rather than \`apply\`, and mention why (vectorized, faster, easier to test). If asked to bucket a numeric column, ask whether the edges are fixed (\`cut\`) or quantiles (\`qcut\`), and which side is inclusive.

> **On the job:** in finance, transaction tables usually store signed amounts, and nearly every analysis starts by deriving \`spend\`, \`is_large_txn\` (e.g. ≥ $500) and a merchant-category group. In healthcare, age bands (often 18–34, 35–49, 50–64, 65+ to line up with Medicare eligibility at 65) and cost tiers are standard report dimensions. Product teams bin users by activity (power / casual / dormant) with \`np.select\`.

> **AI in practice:** assistants default to \`df.apply(lambda row: …, axis=1)\` for anything conditional. Ask for a vectorized rewrite with \`np.where\` / \`np.select\`, then verify both versions give identical results on your data (\`(old == new).all()\`) before swapping. That check is also how you catch an AI's off-by-one bin edges.
`,
    resources: [
      yt('pandas np.where np.select apply vectorization new column', 'Creating columns in pandas: np.where, np.select, apply'),
      pandasGuide,
      kagglePandas,
    ],
    practice: [
      {
        id: 'py-9-p1', type: 'python', concept: 'np-where',
        prompt: 'In `transactions.csv`, spending is negative and deposits (`category` "Deposit") are positive. Create a `spend` column equal to `-amount` for non-Deposit rows and `0` for deposits. Set `result` to the **total spend** (sum of `spend`, unrounded).',
        starter: "import numpy as np\nimport pandas as pd\n\ntx = pd.read_csv('transactions.csv')\ntx['spend'] = None  # your code here\nresult = None\n",
        solution: "import numpy as np\nimport pandas as pd\n\ntx = pd.read_csv('transactions.csv')\ntx['spend'] = np.where(tx['category'] != 'Deposit', -tx['amount'], 0)\nresult = tx['spend'].sum()\n",
        hint: "`np.where(tx['category'] != 'Deposit', -tx['amount'], 0)`, then `.sum()`.",
        explanation: 'SQL equivalent: `SUM(CASE WHEN category <> \'Deposit\' THEN -amount ELSE 0 END)`. The result is positive because you flipped the sign of the spending rows.',
      },
      {
        id: 'py-9-p2', type: 'python', concept: 'np-select',
        prompt: 'Label each encounter\'s `cost_tier`: **"High"** if `total_charge` ≥ 10,000, **"Medium"** if ≥ 1,000, otherwise **"Low"**. Set `result` to the count of encounters per tier (a Series indexed by tier, e.g. from `value_counts()`).',
        starter: "import numpy as np\nimport pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nresult = None  # your code here\n",
        solution: "import numpy as np\nimport pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nenc['cost_tier'] = np.select(\n    [enc['total_charge'] >= 10000, enc['total_charge'] >= 1000],\n    ['High', 'Medium'],\n    default='Low',\n)\nresult = enc['cost_tier'].value_counts()\n",
        hint: '`np.select([cond_high, cond_medium], ["High", "Medium"], default="Low")`: highest threshold first.',
        explanation: 'Conditions are checked in order and the first True wins, exactly like `CASE WHEN total_charge >= 10000 THEN \'High\' WHEN total_charge >= 1000 THEN \'Medium\' ELSE \'Low\' END`.',
      },
      {
        id: 'py-9-p3', type: 'python', concept: 'cut',
        prompt: 'Compute each patient\'s age on **2025-12-31** as `(as_of - birth_date).dt.days // 365.25` (as an integer), then bin it with `pd.cut` into **18-34, 35-49, 50-64, 65+** using edges `[18, 35, 50, 65, 120]` and `right=False`. Set `result` to the number of patients per band (a Series indexed by band).',
        starter: "import pandas as pd\n\npat = pd.read_csv('patients.csv', parse_dates=['birth_date'])\nas_of = pd.Timestamp('2025-12-31')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\npat = pd.read_csv('patients.csv', parse_dates=['birth_date'])\nas_of = pd.Timestamp('2025-12-31')\npat['age'] = ((as_of - pat['birth_date']).dt.days // 365.25).astype(int)\npat['age_band'] = pd.cut(pat['age'], bins=[18, 35, 50, 65, 120], right=False,\n                         labels=['18-34', '35-49', '50-64', '65+'])\nresult = pat['age_band'].value_counts()\n",
        hint: 'Subtracting dates gives a Timedelta column; `.dt.days` turns it into integers. Then `pd.cut(..., bins=[18, 35, 50, 65, 120], right=False, labels=[...])`.',
        explanation: '`right=False` makes each bin include its left edge: 35 goes to 35-49, 65 to 65+. The 65+ band is the largest (174 patients), as you would expect in a health system with many Medicare members.',
      },
      {
        id: 'py-9-p4', type: 'python', concept: 'map',
        prompt: 'Map each user\'s `current_plan` to a monthly list price with the dict `{"Free": 0, "Pro": 12, "Team": 29}`. Set `result` to the **sum** of those prices over all users (the "naive MRR").',
        starter: "import pandas as pd\n\nusers = pd.read_csv('users.csv')\nprice = {'Free': 0, 'Pro': 12, 'Team': 29}\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nusers = pd.read_csv('users.csv')\nprice = {'Free': 0, 'Pro': 12, 'Team': 29}\nusers['list_price'] = users['current_plan'].map(price)\nresult = users['list_price'].sum()\n",
        hint: "`users['current_plan'].map(price)` returns the price per row.",
        explanation: '212 Pro × 12 + 83 Team × 29 = 4,951. It is "naive" because 64 canceled users still show a paid plan in `users`; the active subscriptions in `subscriptions` give the true MRR (you will reconcile them in the merge lesson).',
      },
      {
        id: 'py-9-p5', type: 'python', concept: 'flags',
        prompt: 'Flag `is_large_txn` = spending transactions (category not "Deposit") with `amount` **≤ -500**. Among those large spending transactions, what share is fraud (`is_fraud` = 1)? Set `result` to that proportion (unrounded).',
        starter: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\ntx['is_large_txn'] = (tx['category'] != 'Deposit') & (tx['amount'] <= -500)\nresult = tx.loc[tx['is_large_txn'], 'is_fraud'].mean()\n",
        hint: 'Build the boolean flag with `&`, then take the mean of `is_fraud` on the flagged rows.',
        explanation: 'A boolean column is a perfect flag: `tx.loc[flag, "is_fraud"].mean()` is the fraud rate among flagged rows (the mean of a 0/1 column is a proportion). Compare with the overall fraud rate (`tx.is_fraud.mean()`, about 1%) to see whether large purchases are riskier.',
      },
    ],
    quiz: [
      {
        id: 'py-9-q1', type: 'mcq', concept: 'vectorization',
        prompt: 'Why is `np.where(df.category != "Deposit", -df.amount, 0)` usually preferred over `df.apply(lambda r: -r.amount if r.category != "Deposit" else 0, axis=1)`?',
        choices: [
          'It operates on whole arrays in compiled code instead of calling a Python function once per row, so it is much faster on large data',
          'apply(axis=1) gives wrong answers when the column contains negative numbers',
          'np.where modifies the DataFrame in place, which saves memory',
          'apply cannot return numbers, only strings',
        ],
        answer: 0,
        explanation: 'Both give the same result; the difference is speed (and readability). `apply(axis=1)` is a Python loop over rows. `np.where` returns a new array; it does not modify anything in place.',
      },
      {
        id: 'py-9-q2', type: 'python', concept: 'vectorized-arithmetic',
        prompt: 'Add `collection_rate = paid_amount / total_charge` to the encounters. Set `result` to the **mean** collection rate (pending claims, where `paid_amount` is missing, are skipped automatically). Do not round.',
        starter: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nenc['collection_rate'] = enc['paid_amount'] / enc['total_charge']\nresult = enc['collection_rate'].mean()\n",
        explanation: 'NaN / number = NaN for pending claims, and `.mean()` skips NaN (like SQL `AVG` skipping NULL). Note this is the average of per-encounter rates; `paid_amount.sum() / total_charge.sum()` (over paid claims) is the dollar-weighted rate, a different number. Say which one you report.',
      },
      {
        id: 'py-9-q3', type: 'mcq', concept: 'np-where',
        prompt: "`cust['tier'] = np.where(cust['credit_score'] >= 700, 'prime', 'subprime')`. 15 customers have no credit score. What tier do they get?",
        choices: ["'subprime'", "'prime'", 'NaN', 'The line raises an error'],
        answer: 0,
        explanation: 'NaN >= 700 is False, so missing scores fall into the else branch: "subprime". That is a silent business error (unknown ≠ subprime). Add an explicit branch: `np.select([cust.credit_score.isna(), cust.credit_score >= 700], ["unknown", "prime"], default="subprime")`.',
      },
      {
        id: 'py-9-q4', type: 'python', concept: 'qcut',
        prompt: 'Split customers into credit-score **quartiles** with `pd.qcut(..., q=4, labels=["Q1", "Q2", "Q3", "Q4"])`. Set `result` to the number of customers per quartile (a Series indexed by quartile; customers with a missing score are excluded automatically).',
        starter: "import pandas as pd\n\ncust = pd.read_csv('customers.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\ncust = pd.read_csv('customers.csv')\ncust['score_q'] = pd.qcut(cust['credit_score'], q=4, labels=['Q1', 'Q2', 'Q3', 'Q4'])\nresult = cust['score_q'].value_counts()\n",
        explanation: 'About 96 per quartile (385 scored customers / 4); ties at the edges make the groups slightly unequal. `qcut` = SQL `NTILE(4)`. Use `cut` instead when the edges are business rules (e.g. 580/670/740/800 credit tiers).',
      },
      {
        id: 'py-9-q5', type: 'mcq', concept: 'astype',
        prompt: "`cust['credit_score'].astype(int)` raises `IntCastingNaNError`. What is the best fix if you want to keep customers without a score?",
        choices: [
          "`cust['credit_score'].astype('Int64')`",
          "`cust['credit_score'].astype(str)`",
          "`cust['credit_score'].fillna(0).astype(int)`",
          "`cust['credit_score'].dropna().astype(int)` assigned back to the column",
        ],
        answer: 0,
        explanation: "The nullable `Int64` dtype stores integers **and** missing values (`<NA>`). Filling with 0 invents a credit score of 0 that will wreck averages; converting to text breaks math; dropping NaN changes the row count.",
      },
      {
        id: 'py-9-q6', type: 'python', concept: 'assign',
        prompt: 'Using `assign`, add `signup_month` = the first 7 characters of `signup_date` (e.g. "2025-06"). Set `result` to the number of users who signed up in **2025-06**.',
        starter: "import pandas as pd\n\nusers = pd.read_csv('users.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nusers = pd.read_csv('users.csv')\nusers = users.assign(signup_month=lambda d: d['signup_date'].str[:7])\nresult = int((users['signup_month'] == '2025-06').sum())\n",
        hint: "`d['signup_date'].str[:7]` slices every string; remember to save the result of `assign`.",
        explanation: '`.str[:7]` is `SUBSTR(signup_date, 1, 7)` / Excel `=LEFT(A2, 7)`. `assign` returns a new DataFrame, so reassign it (`users = users.assign(...)`). With a datetime column you would use `dt.to_period("M")` (dates lesson).',
      },
      {
        id: 'py-9-q7', type: 'multi', concept: 'case-when',
        prompt: 'Which of these can implement SQL `CASE WHEN` logic in pandas? (Select all that apply.)',
        choices: [
          '`np.where(cond, a, b)`',
          '`np.select(conditions, choices, default=...)`',
          '`s.map({"Inpatient": "Hospital", "Emergency": "Hospital", ...})` for exact-value recodes',
          '`pd.cut(s, bins, labels)` for numeric ranges',
          '`df.sort_values(...)`',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'All four map conditions to labels: `np.where` (two branches), `np.select` (many), `map` (exact matches; unmapped values become NaN), `cut` (ranges). `sort_values` only reorders rows.',
      },
    ],
    takeaways: [
      'Write a formula once for the whole column; NaN propagates through arithmetic and is skipped by aggregations, like SQL NULL.',
      '`np.where` = IF / two-branch CASE; `np.select` = IFS / multi-branch CASE (first True wins, order matters). NaN fails every comparison.',
      '`map(dict)` recodes (unmapped → NaN); `pd.cut` = fixed edges, `pd.qcut` = quantiles (NTILE).',
      'Prefer vectorized methods over `apply(axis=1)`; use `astype("Int64")` for integers with missing values; `rename`/`drop`/`assign` return new DataFrames.',
    ],
    tips: [
      'After every new column, run one sanity check: `value_counts(dropna=False)` for labels, `describe()` for numbers. It catches wrong branch order and unmapped values in seconds.',
    ],
    reflection: 'Explain how you would build a `risk_tier` column for bank customers from credit_score, including what happens to customers with no score and why `np.select` is a good fit.',
  },
  // ------------------------------------------------------------------
  {
    id: 'py-10',
    title: 'groupby and aggregation',
    minutes: 60,
    objectives: [
      'Summarize by one or more keys with `groupby` + `agg` and named aggregation',
      'Control the output shape with `as_index=False` / `reset_index`, and tell `size` from `count`',
      'Add group-level columns with `transform` (share of total, z-score within group)',
      'Filter groups (HAVING) and rank rows within groups (ROW_NUMBER / RANK equivalents)',
      'Compute rates by segment (readmission, conversion, fraud) as means of 0/1 columns',
    ],
    body: `
## Split, apply, combine

\`groupby\` does what \`GROUP BY\` does: **split** the rows into groups by a key, **apply** an aggregate to each group, **combine** the results into one row per group. It is also what an Excel **PivotTable** does when you drop a field in Rows and another in Values.

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
enc.groupby('encounter_type')['total_charge'].mean()     # one column, one function -> a Series
\`\`\`

## Named aggregation: several metrics at once

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
summary = enc.groupby('encounter_type').agg(
    n_encounters=('encounter_id', 'count'),     # new_name=(column, function)
    avg_charge=('total_charge', 'mean'),
    median_charge=('total_charge', 'median'),
    total_paid=('paid_amount', 'sum'),
    readmit_rate=('readmitted_30d', 'mean'),     # mean of a 0/1 column = a rate
)
summary.sort_values('avg_charge', ascending=False).round(2)
\`\`\`

This is the pandas version of:

\`\`\`sql
SELECT encounter_type,
       COUNT(encounter_id) AS n_encounters,
       AVG(total_charge)   AS avg_charge,
       -- median: no built-in aggregate in SQLite (PERCENTILE_CONT in PostgreSQL)
       SUM(paid_amount)    AS total_paid,
       AVG(readmitted_30d) AS readmit_rate
FROM encounters
GROUP BY encounter_type
ORDER BY avg_charge DESC;
\`\`\`

Named aggregation (\`new_name=(column, function)\`) gives clean column names in one step; prefer it over \`agg({'col': ['mean', 'sum']})\`, which produces two-level column headers. Functions can be strings (\`'sum'\`, \`'mean'\`, \`'median'\`, \`'min'\`, \`'max'\`, \`'count'\`, \`'size'\`, \`'nunique'\`, \`'std'\`) or your own function.

## Index or columns? as_index and reset_index

By default the group keys become the **index** of the result. That is handy for lookups (\`summary.loc['Inpatient']\`), but merges, charts and exports usually want ordinary columns. Two equivalent fixes: \`groupby('key', as_index=False)\`, or \`.reset_index()\` at the end.

\`\`\`pyrun
import pandas as pd

tx = pd.read_csv('transactions.csv')
spend = tx[tx['category'] != 'Deposit'].assign(spend=lambda d: -d['amount'])
by_cat_merchant = (spend
                   .groupby(['category', 'merchant'], as_index=False)    # two keys
                   .agg(n_txns=('txn_id', 'count'), total_spend=('spend', 'sum')))
by_cat_merchant.head(8)
\`\`\`

## size vs count

- \`size()\` counts **rows** per group, missing values included: \`COUNT(*)\`.
- \`count()\` counts **non-missing values** of a column: \`COUNT(column)\`.

\`enc.groupby('encounter_type').size()\` gives 364 Inpatient stays; \`enc.groupby('encounter_type')['paid_amount'].count()\` gives 343, because 21 inpatient claims are pending. Same distinction as in SQL, same interview question.

## Rates by segment: the mean of a 0/1 column

Most analyst KPIs are rates: readmission rate, conversion rate, fraud rate, churn rate. If the outcome is a 0/1 (or True/False) column, **the group mean is the rate**:

\`\`\`pyrun
import pandas as pd

users = pd.read_csv('users.csv')
events = pd.read_csv('events.csv')
upgraded = events.loc[events['event_name'] == 'upgrade', 'user_id']
users['converted'] = users['user_id'].isin(upgraded).astype(int)        # 1 if the user ever upgraded

(users.groupby('acquisition_channel')
      .agg(users=('user_id', 'count'), conversion_rate=('converted', 'mean'))
      .sort_values('conversion_rate', ascending=False)
      .round(3))
\`\`\`

Always show the **denominator** (\`users\`) next to a rate: a 26% conversion on 181 users is noisier than 20% on 536 (the stats track's standard errors and confidence intervals are how you quantify that).

## transform: group values on every row

\`agg\` returns **one row per group**. \`transform\` returns **one value per original row**: the group result broadcast back, like a window function \`SUM(x) OVER (PARTITION BY g)\`.

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
grp = enc.groupby('encounter_type')['total_charge']
enc['type_total'] = grp.transform('sum')
enc['share_of_type'] = enc['total_charge'] / enc['type_total']                  # share of category total
enc['z_in_type'] = (enc['total_charge'] - grp.transform('mean')) / grp.transform('std')   # z-score within group

enc[['encounter_type', 'total_charge', 'share_of_type', 'z_in_type']].sort_values('z_in_type', ascending=False).head()
\`\`\`

A z-score **within** the encounter type compares an ER visit with other ER visits, not with inpatient stays: a $30k ER visit is extreme (z > 3) even though it is a normal inpatient charge. That is the stats track's z-score, computed per segment: a standard first pass at outlier and fraud screening.

## filter: HAVING

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
# Option 1: aggregate, then filter the summary (most common)
per_provider = enc.groupby('provider_id').agg(n=('encounter_id', 'size'), avg_charge=('total_charge', 'mean'))
print(per_provider[(per_provider['n'] > 80) & (per_provider['avg_charge'] > 5000)])

# Option 2: keep the ORIGINAL ROWS of groups that pass (groupby().filter)
busy = enc.groupby('provider_id').filter(lambda d: len(d) > 80 and d['total_charge'].mean() > 5000)
print(busy.shape, sorted(busy['provider_id'].unique().tolist()))
\`\`\`

Option 1 is \`GROUP BY … HAVING\`. Option 2 returns the detailed encounters of qualifying providers, the pandas way of writing \`WHERE provider_id IN (SELECT … HAVING …)\`. Inside \`filter\`, \`d\` is each group's sub-DataFrame and the function must return one True/False.

## Ranking and running totals within groups

\`\`\`pyrun
import pandas as pd

tx = pd.read_csv('transactions.csv').sort_values(['account_id', 'txn_date', 'txn_id'])
tx['txn_number'] = tx.groupby('account_id').cumcount() + 1                 # ROW_NUMBER() OVER (PARTITION BY account ORDER BY date)
tx['running_balance_change'] = tx.groupby('account_id')['amount'].cumsum() # SUM(amount) OVER (... ROWS UNBOUNDED PRECEDING)
tx['amount_rank'] = (tx.groupby('account_id')['amount']
                       .rank(method='dense', ascending=True))             # DENSE_RANK() by amount (most negative = 1)
tx[['account_id', 'txn_date', 'amount', 'txn_number', 'running_balance_change', 'amount_rank']].head(8)
\`\`\`

| SQL window function | pandas |
|---|---|
| \`ROW_NUMBER()\` | \`groupby(g).cumcount() + 1\` after sorting, or \`rank(method='first')\` |
| \`RANK()\` | \`groupby(g)[col].rank(method='min')\` |
| \`DENSE_RANK()\` | \`groupby(g)[col].rank(method='dense')\` |
| \`SUM(x) OVER (PARTITION BY g ORDER BY t)\` | sort by t, then \`groupby(g)[x].cumsum()\` |
| \`SUM(x) OVER (PARTITION BY g)\` | \`groupby(g)[x].transform('sum')\` |
| "top 1 per group" (\`… WHERE rn = 1\`) | sort, then \`groupby(g).head(1)\`; or \`rank(...) == 1\` |

\`rank\` sorts **ascending** by default (smallest = 1): pass \`ascending=False\` for "biggest first". \`cumsum\` and \`cumcount\` follow the **current row order**, so sort first, with a tie-breaker.

## Cheat sheet

| Task | pandas | SQL | Excel |
|---|---|---|---|
| Group + one metric | \`df.groupby('g')['x'].sum()\` | \`SELECT g, SUM(x) … GROUP BY g\` | PivotTable / \`=SUMIFS()\` |
| Many metrics | \`.agg(n=('id','count'), avg=('x','mean'))\` | several aggregates | PivotTable with several Values |
| Several keys | \`groupby(['g1', 'g2'])\` | \`GROUP BY g1, g2\` | Rows + Columns fields |
| Keys as columns | \`as_index=False\` / \`.reset_index()\` | (always columns) | "Show in Tabular Form" |
| Rows vs non-null | \`size()\` vs \`count()\` | \`COUNT(*)\` vs \`COUNT(col)\` | \`=ROWS()\` vs \`=COUNTA()\` |
| Group value per row | \`transform('sum')\` | \`SUM(x) OVER (PARTITION BY g)\` | \`=SUMIFS()\` on each row |
| Filter groups | filter the summary, or \`groupby().filter(func)\` | \`HAVING\` | filter the PivotTable |
| Rank in group | \`groupby(g)[x].rank(method=...)\` | \`RANK() OVER (...)\` | \`=RANK.EQ()\` + \`COUNTIFS\` |
| Running total | sort, then \`groupby(g)[x].cumsum()\` | \`SUM(x) OVER (PARTITION BY g ORDER BY t)\` | \`=SUM($B$2:B2)\` |

## Common mistakes

- Using \`count\` when you mean rows (\`size\`), or \`count\` on a column with NaN and reporting it as "number of encounters".
- \`groupby\` drops rows whose key is NaN by default (15 patients with unknown insurance disappear). Pass \`dropna=False\` to keep a NaN group, as you did with \`value_counts\`.
- Forgetting \`reset_index()\` and then failing to merge or plot the result.
- Averaging pre-computed rates across groups (an average of averages) instead of recomputing from the rows.
- Ranking or running totals without sorting first (results depend on file order).

> **Interview tip:** the classic product-DS pandas question is "conversion rate by channel (or device), sorted, with counts". Build a 0/1 flag, \`groupby(...).agg(users=..., rate=(flag, 'mean'))\`, sort, and comment on small groups. Second most common: "top N per group", answered with sort + \`groupby().head(n)\` or \`rank\`, and a word about ties.

> **On the job:** hospital quality teams report **30-day readmission rates** by diagnosis, payer and provider every month (CMS penalizes excess readmissions for conditions like heart failure and pneumonia). Banks monitor fraud rate by merchant category; product teams track conversion by acquisition channel. All three are a \`groupby\` + mean of a flag, plus the denominator.

> **AI in practice:** when an assistant writes a \`groupby\`, check three things before you trust the numbers: is it \`size\` or \`count\` (and is that what you meant), are NaN keys being dropped, and is a "rate" computed from rows or averaged from averages. Recompute one group by hand with a filter (\`enc[enc.encounter_type == 'Inpatient'].readmitted_30d.mean()\`) and compare.
`,
    resources: [
      yt('pandas groupby agg transform tutorial', 'pandas groupby, agg and transform'),
      { title: 'pandas User Guide: Group by (split-apply-combine)', url: 'https://pandas.pydata.org/docs/user_guide/groupby.html', kind: 'docs' },
      kagglePandas,
    ],
    practice: [
      {
        id: 'py-10-p1', type: 'python', concept: 'named-aggregation',
        prompt: 'Summarize encounters by `encounter_type` with three columns, in this order: `n_encounters` (number of rows), `avg_charge` (mean `total_charge`) and `total_paid` (sum of `paid_amount`). Keep `encounter_type` as the index (the default). Do not round.',
        starter: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nresult = enc.groupby('encounter_type').agg(\n    n_encounters=('encounter_id', 'size'),\n    avg_charge=('total_charge', 'mean'),\n    total_paid=('paid_amount', 'sum'),\n)\n",
        hint: "`.agg(n_encounters=('encounter_id', 'size'), avg_charge=('total_charge', 'mean'), total_paid=('paid_amount', 'sum'))`.",
        explanation: 'Named aggregation gives one row per type and clean column names. `encounter_id` has no missing values, so `count` and `size` agree here; on `paid_amount` they would not.',
      },
      {
        id: 'py-10-p2', type: 'python', concept: 'group-rates',
        prompt: 'Among **Inpatient** encounters only, compute the 30-day readmission rate (mean of `readmitted_30d`) **by `diagnosis`**. Set `result` to that Series (indexed by diagnosis, unrounded).',
        starter: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\ninpatient = enc[enc['encounter_type'] == 'Inpatient']\nresult = inpatient.groupby('diagnosis')['readmitted_30d'].mean()\n",
        hint: 'Filter first (readmissions are only tracked for inpatient stays), then `groupby("diagnosis")["readmitted_30d"].mean()`.',
        explanation: 'Filtering first matters: including outpatient visits (always 0) would dilute every rate. SQL: `SELECT diagnosis, AVG(readmitted_30d) FROM encounters WHERE encounter_type = \'Inpatient\' GROUP BY diagnosis`. Group sizes are only 31 to 44 stays, so differences between diagnoses are noisy.',
      },
      {
        id: 'py-10-p3', type: 'python', concept: 'group-rates',
        prompt: 'A user **converted** if they have at least one `upgrade` event in `events.csv`. Set `result` to the conversion rate **by `acquisition_channel`** (a Series indexed by channel, unrounded).',
        starter: "import pandas as pd\n\nusers = pd.read_csv('users.csv')\nevents = pd.read_csv('events.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nusers = pd.read_csv('users.csv')\nevents = pd.read_csv('events.csv')\nupgraded = events.loc[events['event_name'] == 'upgrade', 'user_id']\nusers['converted'] = users['user_id'].isin(upgraded).astype(int)\nresult = users.groupby('acquisition_channel')['converted'].mean()\n",
        hint: 'Get the user_ids with an upgrade event, flag users with `isin`, then group by channel and take the mean of the flag.',
        explanation: 'Referral converts best (about 26%), Paid Search worst (about 16%). The denominator is **all users** in each channel, which is why you start from `users`, not from `events` (grouping events would only see users who did something).',
      },
      {
        id: 'py-10-p4', type: 'python', concept: 'transform',
        prompt: 'Compute each encounter\'s **z-score of `total_charge` within its `encounter_type`**: (charge − type mean) / type standard deviation (pandas default `std`, i.e. sample SD). Set `result` to the **number of encounters** with |z| > 3.',
        starter: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\ngrp = enc.groupby('encounter_type')['total_charge']\nenc['z'] = (enc['total_charge'] - grp.transform('mean')) / grp.transform('std')\nresult = int((enc['z'].abs() > 3).sum())\n",
        hint: "`grp = enc.groupby('encounter_type')['total_charge']`; `grp.transform('mean')` and `grp.transform('std')` give one value per row.",
        explanation: '45 encounters. `transform` keeps the original 3,000 rows, so the arithmetic lines up row by row. Charges are right-skewed, so a z-score flags more high outliers than a normal distribution would predict: a reason analysts often use z-scores of log(charge) or IQR rules instead.',
      },
      {
        id: 'py-10-p5', type: 'python', concept: 'having',
        prompt: 'Which providers have **more than 80 encounters** **and** an average `total_charge` **above 5,000**? Set `result` to a **sorted list** of their `provider_id`s (ascending, plain Python ints).',
        starter: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nper = enc.groupby('provider_id').agg(n=('encounter_id', 'size'), avg_charge=('total_charge', 'mean'))\nkeep = per[(per['n'] > 80) & (per['avg_charge'] > 5000)]\nresult = sorted(int(p) for p in keep.index)\n",
        hint: 'Aggregate per provider, filter the summary with two conditions, then turn the index into a sorted list.',
        explanation: 'Providers 5, 6, 9, 34, 36 and 39. This is `GROUP BY provider_id HAVING COUNT(*) > 80 AND AVG(total_charge) > 5000`. Provider 4 has 90 encounters but a lower average, so it is excluded.',
      },
    ],
    quiz: [
      {
        id: 'py-10-q1', type: 'mcq', concept: 'size-vs-count',
        prompt: "`enc.groupby('encounter_type').size()` shows 364 for Inpatient, but `enc.groupby('encounter_type')['paid_amount'].count()` shows 343. Why?",
        choices: [
          '`size` counts all rows; `count` counts only non-missing `paid_amount` values (21 inpatient claims are pending)',
          '`count` removes duplicate amounts',
          '`size` double-counts readmitted patients',
          '`count` only counts rows where paid_amount > 0',
        ],
        answer: 0,
        explanation: '`size` = `COUNT(*)`; `count` = `COUNT(column)`, which skips NULL/NaN. Neither de-duplicates (that would be `nunique`).',
      },
      {
        id: 'py-10-q2', type: 'python', concept: 'top-per-group',
        prompt: 'For each spending category (exclude "Deposit"), find the **merchant with the highest total spend** (spend = −amount). Set `result` to a **dict** `{category: merchant}`.',
        starter: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\nspend = tx[tx['category'] != 'Deposit'].assign(spend=lambda d: -d['amount'])\nby_m = spend.groupby(['category', 'merchant'], as_index=False)['spend'].sum()\ntop = by_m.sort_values(['category', 'spend'], ascending=[True, False]).groupby('category').head(1)\nresult = dict(zip(top['category'], top['merchant']))\n",
        hint: 'Group by category and merchant, sum spend, sort by category then spend descending, and keep `groupby("category").head(1)`. `dict(zip(keys, values))` builds the dict.',
        explanation: 'e.g. Travel → Roadtrip Rentals, Healthcare → Wellness Pharmacy. Sort + `groupby().head(1)` is "ROW_NUMBER() … WHERE rn = 1"; `rank(method="first", ascending=False) == 1` within category works too. Aggregate first: the top merchant by **total** spend is not the one with the single largest transaction.',
      },
      {
        id: 'py-10-q3', type: 'python', concept: 'cumcount',
        prompt: "Order each account's transactions by `txn_date` (ties broken by `txn_id`) and number them within the account with `cumcount`. Set `result` to the **number of accounts whose first transaction is a Deposit**.",
        starter: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv').sort_values(['account_id', 'txn_date', 'txn_id'])\ntx['n'] = tx.groupby('account_id').cumcount()\nfirst = tx[tx['n'] == 0]\nresult = int((first['category'] == 'Deposit').sum())\n",
        hint: 'Sort by `["account_id", "txn_date", "txn_id"]` first; `cumcount()` starts at 0, so the first transaction has n == 0.',
        explanation: '`cumcount() == 0` after sorting is `ROW_NUMBER() OVER (PARTITION BY account_id ORDER BY txn_date, txn_id) = 1`. Without sorting first, "first" would mean "first in the file", which is meaningless.',
      },
      {
        id: 'py-10-q4', type: 'mcq', concept: 'as-index',
        prompt: "You need the per-channel summary as a regular table (channel as a column) to merge it with a budget table. Which is correct?",
        choices: [
          "`users.groupby('acquisition_channel', as_index=False).agg(n=('user_id', 'count'))`",
          "`users.groupby('acquisition_channel').agg(n=('user_id', 'count')).set_index('acquisition_channel')`",
          "`users.groupby('acquisition_channel', dropna=False).agg(n=('user_id', 'count'))`",
          "`users.groupby('acquisition_channel').agg(n=('user_id', 'count')).T`",
        ],
        answer: 0,
        explanation: '`as_index=False` (or `.reset_index()` afterwards) keeps the key as a column. `set_index` does the opposite (and fails here, since the key is already the index), `dropna=False` only keeps a NaN group, and `.T` transposes rows and columns.',
      },
      {
        id: 'py-10-q5', type: 'python', concept: 'group-rates',
        prompt: 'Compute the fraud rate (mean of `is_fraud`) **by `category`**, sorted from **highest to lowest**. Set `result` to that Series (unrounded).',
        starter: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\nresult = tx.groupby('category')['is_fraud'].mean().sort_values(ascending=False)\n",
        orderMatters: true,
        explanation: 'Entertainment (about 2.0%) and Dining (1.6%) lead; deposits have no fraud. With roughly 700 transactions per category and ~1% rates, each rate rests on only 4 to 15 fraud cases: check significance before acting on the ranking.',
      },
      {
        id: 'py-10-q6', type: 'mcq', concept: 'transform',
        prompt: "`enc` has 3,000 rows and 4 encounter types. What are the lengths of `enc.groupby('encounter_type')['total_charge'].agg('sum')` and `enc.groupby('encounter_type')['total_charge'].transform('sum')`?",
        choices: ['4 and 3,000', '3,000 and 4', '4 and 4', '3,000 and 3,000'],
        answer: 0,
        explanation: '`agg` collapses to one value per group (GROUP BY). `transform` returns a value for every original row, aligned to the original index (a window function with PARTITION BY), so you can assign it as a new column.',
      },
      {
        id: 'py-10-q7', type: 'python', concept: 'named-aggregation',
        prompt: 'Using `subscriptions.csv`, compute current **MRR by plan**: the sum of `monthly_price` over **active** subscriptions only. Set `result` to a Series indexed by `plan`.',
        starter: "import pandas as pd\n\nsubs = pd.read_csv('subscriptions.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nsubs = pd.read_csv('subscriptions.csv')\nresult = subs[subs['status'] == 'active'].groupby('plan')['monthly_price'].sum()\n",
        explanation: 'Pro 1,980 and Team 1,914 (3,894 in total), versus the "naive MRR" of 4,951 from `users.current_plan` in the previous lesson: the difference is the 64 canceled subscriptions still showing a paid plan.',
      },
      {
        id: 'py-10-q8', type: 'mcq', concept: 'rank',
        prompt: 'Two transactions tie for the largest amount in an account. You want them to get **different** numbers 1 and 2 (like `ROW_NUMBER()`). Which `rank` method do you use?',
        choices: ["`method='first'`", "`method='min'`", "`method='dense'`", "`method='average'` (the default)"],
        answer: 0,
        explanation: "`first` breaks ties by order of appearance (sort first to make it deterministic) = ROW_NUMBER. `min` gives both 1 and then skips to 3 = RANK. `dense` gives both 1 and then 2 = DENSE_RANK. `average` gives both 1.5.",
      },
    ],
    takeaways: [
      '`groupby(key).agg(name=(col, func), ...)` = GROUP BY with aliased aggregates; keys become the index unless `as_index=False` / `reset_index()`.',
      '`size` = COUNT(*), `count` = COUNT(col). groupby drops NaN keys unless `dropna=False`.',
      'Rates = group mean of a 0/1 flag; always show the denominator. `transform` = window aggregate per row (shares, z-scores within group).',
      'HAVING = filter the summary (or `groupby().filter`); ROW_NUMBER/RANK/DENSE_RANK = `rank(method="first"/"min"/"dense")`; running totals = sort + `cumsum`.',
    ],
    tips: [
      'Verify one group by hand: filter to it and compute the metric directly. If it matches the groupby row, your grouping logic is right.',
      'Put the count column first in every rate table; stakeholders (and interviewers) look for small denominators.',
    ],
    reflection: 'A manager asks for "readmission rate by insurance type". Describe the pandas steps, which rows belong in the denominator, and two checks you would run before sending the table.',
  },
  // ------------------------------------------------------------------
  {
    id: 'py-11',
    title: 'Combining tables: merge, join and concat',
    minutes: 60,
    objectives: [
      'Join DataFrames with `merge` using `how` = inner / left / right / outer',
      'Join on differently named keys with `left_on` / `right_on`, and resolve clashing names with `suffixes`',
      'Guard joins with `validate=` and row-count checks, and explain row multiplication',
      'Find unmatched rows (anti-joins) with `indicator=True`',
      'Stack tables with `pd.concat`, and know when `join` (index-based) is handy',
    ],
    body: `
## merge = SQL JOIN = VLOOKUP / XLOOKUP

\`left.merge(right, on='key', how='left')\` matches rows on a key column, exactly like \`LEFT JOIN … ON\`. In Excel terms, a left merge of a lookup table is a VLOOKUP / XLOOKUP that brings **every** column across at once.

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')

enc_pat = enc.merge(pat, on='patient_id', how='left', validate='m:1')
print(enc.shape, '->', enc_pat.shape)      # same number of rows: each encounter found one patient
enc_pat[['encounter_id', 'patient_id', 'encounter_type', 'insurance_type', 'city']].head()
\`\`\`

## The four join types

\`\`\`pyrun
import pandas as pd

users = pd.read_csv('users.csv')            # 1,500 users
subs = pd.read_csv('subscriptions.csv')     # 295 subscriptions, at most one per user

for how in ['inner', 'left', 'right', 'outer']:
    print(f'{how:>5}: {len(users.merge(subs, on="user_id", how=how)):>5} rows')
\`\`\`

| \`how=\` | Keeps | SQL |
|---|---|---|
| \`'inner'\` (the default!) | only keys found in both | \`INNER JOIN\` |
| \`'left'\` | every left row; NaN where no match | \`LEFT JOIN\` |
| \`'right'\` | every right row | \`RIGHT JOIN\` |
| \`'outer'\` | everything from both sides | \`FULL OUTER JOIN\` |

\`merge\`'s default is **inner**, which silently drops unmatched rows. Analysts usually want \`how='left'\` from the table that defines the population (all users, all encounters), so write \`how=\` every time.

## Different key names, clashing column names

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
prov = pd.read_csv('providers.csv')

full = (enc
        .merge(pat, on='patient_id', how='left', validate='m:1')
        .merge(prov, on='provider_id', how='left', validate='m:1',
               suffixes=('_patient', '_provider')))          # both tables have a 'city' column
full['same_city'] = full['city_patient'] == full['city_provider']
print('Share of encounters with a provider in the patient\\'s city:', full['same_city'].mean().round(3))

price_list = pd.DataFrame({'plan_name': ['Free', 'Pro', 'Team'], 'list_price': [0, 12, 29]})
users = pd.read_csv('users.csv')
users.merge(price_list, left_on='current_plan', right_on='plan_name', how='left').head(3)
\`\`\`

- \`on='key'\` when both sides use the same name; \`left_on=\` / \`right_on=\` when they differ (you then get **both** key columns; drop one).
- When both tables have a non-key column with the same name (\`city\`), pandas adds suffixes. The default \`_x\` / \`_y\` is unreadable: set \`suffixes=('_patient', '_provider')\`.
- Keys must have the **same dtype**: merging an \`int64\` \`patient_id\` with a \`str\` one raises "You are trying to merge on int64 and str columns". Fix the type with \`astype\` first (IDs read as text in one file and numbers in another is a classic).

## Row multiplication: the #1 join bug

A join returns one row **per matching pair**. If the right table has several rows per key, left rows are **duplicated**, and anything you sum afterwards is inflated:

\`\`\`pyrun
import pandas as pd

cust = pd.read_csv('customers.csv')
acc = pd.read_csv('accounts.csv')
tx = pd.read_csv('transactions.csv')

acc_cust = acc.merge(cust[['customer_id', 'segment']], on='customer_id', how='left', validate='m:1')
right_way = acc_cust.loc[acc_cust['segment'] == 'Private', 'balance'].sum()

exploded = acc_cust.merge(tx[['account_id', 'txn_id']], on='account_id', how='left')   # one row per TRANSACTION now
wrong_way = exploded.loc[exploded['segment'] == 'Private', 'balance'].sum()

print(f'Private balances, correct : {right_way:,.0f}  ({len(acc_cust)} rows)')
print(f'Private balances, exploded: {wrong_way:,.0f}  ({len(exploded)} rows)')
\`\`\`

Each account's balance was repeated once per transaction, so the "total" is about 9 times too high. The defenses:

1. **Know the grain** of each table (one row per what?) before joining. Aggregate the many-side first (e.g. transactions per account) and then join one-to-one.
2. **\`validate=\`** makes pandas raise a \`MergeError\` if the keys are not what you claim: \`'1:1'\`, \`'1:m'\`, \`'m:1'\` (each left row matches **at most one** right row: the lookup case), \`'m:m'\`.
3. **Check row counts** before and after (\`len(left)\` vs \`len(merged)\`). A left \`m:1\` merge must keep the row count exactly.

## Anti-joins with indicator=True

"Who has **no** match?" (users who never subscribed, patients with no inpatient stay, customers without a credit card) is the SQL \`LEFT JOIN … WHERE right.key IS NULL\` pattern:

\`\`\`pyrun
import pandas as pd

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')

m = users.merge(subs[['user_id', 'plan', 'status']], on='user_id', how='left', indicator=True)
print(m['_merge'].value_counts())                     # both / left_only / right_only
never_subscribed = m[m['_merge'] == 'left_only']
print('Never subscribed:', len(never_subscribed))

# The same question without a merge:
print('Same with isin  :', (~users['user_id'].isin(subs['user_id'])).sum())
\`\`\`

\`indicator=True\` adds a \`_merge\` column: \`'left_only'\`, \`'right_only'\` or \`'both'\`. For a simple "not in" list, \`~isin\` is shorter; \`indicator\` shines when you also want to audit both sides of a reconciliation (e.g. claims in the billing extract but not in the EHR, and vice versa).

## concat: stacking tables (UNION ALL)

\`\`\`pyrun
import pandas as pd

tx = pd.read_csv('transactions.csv')
jan = tx[tx['txn_date'].str.startswith('2025-01')]       # pretend these came as monthly files
feb = tx[tx['txn_date'].str.startswith('2025-02')]

stacked = pd.concat([jan, feb], ignore_index=True)         # rows on top of rows; renumber the index
print(len(jan), '+', len(feb), '=', len(stacked))

cities = pd.concat([pd.read_csv('patients.csv')['city'], pd.read_csv('providers.csv')['city']])
print('Distinct cities across patients and providers:', cities.nunique())
\`\`\`

- \`pd.concat([df1, df2])\` = \`UNION ALL\` (it keeps duplicates; add \`.drop_duplicates()\` for \`UNION\`). Columns are matched **by name**; a column missing from one frame becomes NaN.
- \`ignore_index=True\` gives a clean 0…n-1 index. Without it, index labels repeat.
- Typical uses: monthly extract files, results of the same query per region, appending a new batch.
- \`pd.concat([...], axis=1)\` glues side by side **by index**: only when the rows are already aligned.

## join: merge on the index

\`df.join(other)\` is a left merge on the **index**. It is convenient after a \`groupby\`, whose result is indexed by the key:

\`\`\`python
n_enc = enc.groupby('patient_id').size().rename('n_encounters')
pat.set_index('patient_id').join(n_enc)          # adds n_encounters to each patient
\`\`\`

\`merge\` can do everything \`join\` does; use whichever reads better, but be consistent.

## Cheat sheet

| Task | pandas | SQL | Excel |
|---|---|---|---|
| Lookup columns | \`a.merge(b, on='k', how='left', validate='m:1')\` | \`LEFT JOIN b ON a.k = b.k\` | \`=XLOOKUP()\` / VLOOKUP, Power Query Merge |
| Only matches | \`how='inner'\` | \`INNER JOIN\` | Merge (Inner) |
| Everything | \`how='outer'\` | \`FULL OUTER JOIN\` | Merge (Full Outer) |
| Different key names | \`left_on='x', right_on='y'\` | \`ON a.x = b.y\` | choose columns in each table |
| Unmatched rows | \`indicator=True\` → \`_merge == 'left_only'\`, or \`~isin\` | \`LEFT JOIN … WHERE b.k IS NULL\` | \`=ISNA(XLOOKUP())\`, Merge (Left Anti) |
| Stack | \`pd.concat([a, b], ignore_index=True)\` | \`UNION ALL\` | paste below, Power Query Append |
| Join on index | \`a.join(b)\` | join on the key | |

## Common mistakes

- Relying on the default \`how='inner'\` and silently losing rows.
- Joining a "many" table and then summing a column from the "one" side (balances repeated per transaction).
- Keys with different dtypes (\`int64\` vs \`str\`) or stray whitespace/case ("chicago " vs "Chicago").
- Not checking \`len()\` before and after, or forgetting \`validate=\`.
- Leaving \`_x\` / \`_y\` columns in a deliverable.

> **Interview tip:** expect "which users never did X?" (anti-join) and "why did my total go up after the join?" (row multiplication). Say the grain of each table, name the join type explicitly, and mention \`validate='m:1'\` plus a row-count check. That one sentence signals real-world experience.

> **On the job:** healthcare analysts join encounters to patients (demographics, payer) and providers (specialty) for almost every report; finance analysts chain transactions → accounts → customers to report by segment; product analysts join users to subscriptions and events. Reconciliations ("which claims are in billing but not in the EHR?") are outer merges with \`indicator=True\`.

> **AI in practice:** AI-written merges often omit \`how=\` (so inner) and \`validate=\`, and they rarely check row counts. Before trusting the numbers, add \`validate=\` with the relationship you expect and print \`len()\` before and after: if the assistant's join was many-to-many, pandas will tell you.
`,
    resources: [
      yt('pandas merge join concat tutorial left join anti join', 'pandas merge, join and concat'),
      { title: 'pandas User Guide: Merge, join, concatenate and compare', url: 'https://pandas.pydata.org/docs/user_guide/merging.html', kind: 'docs' },
      kagglePandas,
    ],
    practice: [
      {
        id: 'py-11-p1', type: 'python', concept: 'merge',
        prompt: 'Join **Inpatient** encounters to `patients.csv` to get each stay\'s `insurance_type`, then compute the 30-day readmission rate (mean of `readmitted_30d`) **by `insurance_type`**. Patients with unknown insurance drop out of the groupby by default; that is fine. Set `result` to the Series (indexed by insurance type, unrounded).',
        starter: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\npat = pd.read_csv('patients.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\npat = pd.read_csv('patients.csv')\ninpatient = enc[enc['encounter_type'] == 'Inpatient']\nm = inpatient.merge(pat[['patient_id', 'insurance_type']], on='patient_id', how='left', validate='m:1')\nresult = m.groupby('insurance_type')['readmitted_30d'].mean()\n",
        hint: "Filter to Inpatient, `merge(pat[['patient_id', 'insurance_type']], on='patient_id', how='left')`, then group by insurance_type.",
        explanation: 'Medicaid has the highest rate (about 21%) and Commercial the lowest (about 15%), a pattern often seen in real data (social risk factors). Selecting only the needed columns from `pat` before merging keeps the result small and avoids name clashes (both tables could have a `city`).',
      },
      {
        id: 'py-11-p2', type: 'python', concept: 'merge-chain',
        prompt: 'Chain **transactions → accounts → customers** to report total **spend** (−amount, excluding "Deposit") **by customer `segment`**. Set `result` to a Series indexed by segment (positive numbers, unrounded).',
        starter: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\nacc = pd.read_csv('accounts.csv')\ncust = pd.read_csv('customers.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\ntx = pd.read_csv('transactions.csv')\nacc = pd.read_csv('accounts.csv')\ncust = pd.read_csv('customers.csv')\nm = (tx.merge(acc[['account_id', 'customer_id']], on='account_id', how='left', validate='m:1')\n       .merge(cust[['customer_id', 'segment']], on='customer_id', how='left', validate='m:1'))\nspend = m[m['category'] != 'Deposit'].assign(spend=lambda d: -d['amount'])\nresult = spend.groupby('segment')['spend'].sum()\n",
        hint: 'Transactions know `account_id`; accounts know `customer_id`; customers know `segment`. Two `m:1` merges, then filter and group.',
        explanation: 'Mass about $843k, Affluent $315k, Private $96k. Each merge is many-to-one (many transactions per account, many accounts per customer), so the row count stays 6,000: nothing is double-counted. Private customers spend least in total simply because there are only 35 of them; per-customer spend is the fairer comparison.',
      },
      {
        id: 'py-11-p3', type: 'python', concept: 'anti-join',
        prompt: 'How many patients have **never had an Inpatient stay**? Use a left merge with `indicator=True` (or `~isin`). Set `result` to that integer.',
        starter: "import pandas as pd\n\npat = pd.read_csv('patients.csv')\nenc = pd.read_csv('encounters.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\npat = pd.read_csv('patients.csv')\nenc = pd.read_csv('encounters.csv')\ninpatients = enc.loc[enc['encounter_type'] == 'Inpatient', ['patient_id']].drop_duplicates()\nm = pat.merge(inpatients, on='patient_id', how='left', indicator=True)\nresult = int((m['_merge'] == 'left_only').sum())\n",
        hint: 'Build the distinct list of patient_ids with an inpatient encounter, left-merge patients onto it with `indicator=True`, count `left_only`.',
        explanation: '245 of 500 patients. `drop_duplicates()` on the right side matters: patients with several stays would otherwise multiply rows (harmless for `left_only` counts, but a bad habit). SQL: `SELECT COUNT(*) FROM patients p LEFT JOIN (SELECT DISTINCT patient_id FROM encounters WHERE encounter_type = \'Inpatient\') i ON p.patient_id = i.patient_id WHERE i.patient_id IS NULL`.',
      },
      {
        id: 'py-11-p4', type: 'python', concept: 'suffixes',
        prompt: 'Join encounters to patients and to providers (both have a `city` column; use `suffixes` or rename). What **share of encounters** were with a provider in the **same city** as the patient? Set `result` to that proportion (unrounded).',
        starter: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\npat = pd.read_csv('patients.csv')\nprov = pd.read_csv('providers.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\npat = pd.read_csv('patients.csv')\nprov = pd.read_csv('providers.csv')\nm = (enc.merge(pat[['patient_id', 'city']], on='patient_id', how='left', validate='m:1')\n        .merge(prov[['provider_id', 'city']], on='provider_id', how='left', validate='m:1',\n               suffixes=('_patient', '_provider')))\nresult = (m['city_patient'] == m['city_provider']).mean()\n",
        hint: "After the second merge, `suffixes=('_patient', '_provider')` gives `city_patient` and `city_provider`. The mean of the boolean comparison is the share.",
        explanation: 'About 12%: in this synthetic data patients and providers are spread randomly across 8 cities (1/8 = 12.5%). In real data, a low "in-network, local" share would be a finding about access to care or network adequacy.',
      },
      {
        id: 'py-11-p5', type: 'mcq', concept: 'validate',
        prompt: "`enc.merge(pat, on='patient_id', how='left', validate='m:1')` raises `MergeError: Merge keys are not unique in right dataset; not a many-to-one merge`. What does it tell you?",
        choices: [
          'Some patient_id appears more than once in `pat`, so the merge would duplicate encounter rows',
          'Some encounters have no matching patient',
          'The two patient_id columns have different dtypes',
          'A left merge cannot be validated; only inner merges can',
        ],
        answer: 0,
        explanation: '`m:1` promises each left row matches **at most one** right row; a duplicated key on the right breaks that promise and would silently multiply rows. Unmatched rows are allowed in a left merge (they get NaN), and a dtype mismatch raises a different error.',
      },
    ],
    quiz: [
      {
        id: 'py-11-q1', type: 'mcq', concept: 'join-types',
        prompt: '`users` has 1,500 rows; `subs` has 295 rows with at most one per user, all for existing users. How many rows does `users.merge(subs, on="user_id")` return, with no `how=` argument?',
        choices: ['295', '1,500', '1,795', '442,500'],
        answer: 0,
        explanation: 'The default is `how="inner"`: only users with a subscription (295). `how="left"` would return 1,500 (the 1,205 users without a subscription get NaN). Always write `how=` explicitly.',
      },
      {
        id: 'py-11-q2', type: 'python', concept: 'row-multiplication',
        prompt: 'What is the **total account balance** of customers in the **Private** segment? Join only what you need (watch the grain: one row per account). Set `result` to that number (unrounded).',
        starter: "import pandas as pd\n\nacc = pd.read_csv('accounts.csv')\ncust = pd.read_csv('customers.csv')\ntx = pd.read_csv('transactions.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nacc = pd.read_csv('accounts.csv')\ncust = pd.read_csv('customers.csv')\nm = acc.merge(cust[['customer_id', 'segment']], on='customer_id', how='left', validate='m:1')\nresult = m.loc[m['segment'] == 'Private', 'balance'].sum()\n",
        hint: 'Accounts + customers is enough. Do not bring in transactions: they would repeat each balance once per transaction.',
        explanation: 'About $2.60M. Joining transactions first would give about $23M, roughly 9× too high, because each balance would be repeated for each of the account\'s transactions. Balance lives at the account grain, so sum it at that grain.',
      },
      {
        id: 'py-11-q3', type: 'mcq', concept: 'validate',
        prompt: 'Which `validate=` value should you pass when you left-merge `transactions` (many rows per account) with `accounts` (one row per account)?',
        choices: ["`'m:1'`", "`'1:m'`", "`'1:1'`", "`'m:m'`"],
        answer: 0,
        explanation: 'Many transactions on the left map to one account on the right: many-to-one. `1:m` would claim transaction keys are unique (they are not as join keys), `1:1` is stricter still, and `m:m` checks nothing.',
      },
      {
        id: 'py-11-q4', type: 'python', concept: 'concat',
        prompt: 'Stack the `city` columns of **patients**, **providers** and **customers** with `pd.concat` and set `result` to the **sorted list** of distinct cities (a plain Python list of strings).',
        starter: "import pandas as pd\n\npat = pd.read_csv('patients.csv')\nprov = pd.read_csv('providers.csv')\ncust = pd.read_csv('customers.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\npat = pd.read_csv('patients.csv')\nprov = pd.read_csv('providers.csv')\ncust = pd.read_csv('customers.csv')\ncities = pd.concat([pat['city'], prov['city'], cust['city']], ignore_index=True)\nresult = sorted(cities.unique().tolist())\n",
        explanation: 'The same 8 cities appear in all three tables. `concat` is UNION ALL; `.unique()` (or `drop_duplicates()`) makes it a UNION. `sorted(... .tolist())` gives a plain list.',
      },
      {
        id: 'py-11-q5', type: 'python', concept: 'merge',
        prompt: 'For each provider `specialty`, how many **distinct patients** were seen? Set `result` to a Series indexed by specialty.',
        starter: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nprov = pd.read_csv('providers.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nprov = pd.read_csv('providers.csv')\nm = enc.merge(prov[['provider_id', 'specialty']], on='provider_id', how='left', validate='m:1')\nresult = m.groupby('specialty')['patient_id'].nunique()\n",
        explanation: '`nunique` = `COUNT(DISTINCT patient_id)`. A patient seen by two cardiologists counts once for Cardiology; a patient seen in several specialties counts once in each, so the Series sums to more than 500.',
      },
      {
        id: 'py-11-q6', type: 'mcq', concept: 'anti-join',
        prompt: "After `m = users.merge(subs, on='user_id', how='left', indicator=True)`, which rows are users who **never** subscribed?",
        choices: [
          "`m[m['_merge'] == 'left_only']`",
          "`m[m['_merge'] == 'right_only']`",
          "`m[m['_merge'] == 'both']`",
          "`m[m['status'] == 'canceled']`",
        ],
        answer: 0,
        explanation: '`left_only` = found only in the left table (users) = no subscription row. `right_only` cannot occur in a left merge. Canceled users **did** subscribe; they are a different population.',
      },
      {
        id: 'py-11-q7', type: 'multi', concept: 'row-multiplication',
        prompt: 'A left merge returned **more** rows than the left table had. Which explanations are possible? (Select all that apply.)',
        choices: [
          'The right table has duplicate keys (several rows per key)',
          'You joined to a "many" table, e.g. accounts to transactions',
          'Some left rows had no match on the right',
          'The keys have missing values on both sides (NaN keys match each other in pandas)',
        ],
        answers: [0, 1, 3],
        explanation: 'Extra rows come from multiple matches per left row. Unmatched rows do not add rows in a left merge (they get NaN). Unlike SQL, where NULL never equals NULL, pandas `merge` **does** match NaN keys to each other, which can multiply rows unexpectedly: drop or fill missing keys first.',
      },
      {
        id: 'py-11-q8', type: 'python', concept: 'reconciliation',
        prompt: 'Reconcile `users` with `subscriptions`: how many users have a **canceled** subscription but a `current_plan` that is **not "Free"**? Set `result` to that integer.',
        starter: "import pandas as pd\n\nusers = pd.read_csv('users.csv')\nsubs = pd.read_csv('subscriptions.csv')\nresult = None  # your code here\n",
        solution: "import pandas as pd\n\nusers = pd.read_csv('users.csv')\nsubs = pd.read_csv('subscriptions.csv')\nm = users.merge(subs[['user_id', 'status']], on='user_id', how='left', validate='1:1')\nresult = int(((m['status'] == 'canceled') & (m['current_plan'] != 'Free')).sum())\n",
        explanation: '64 users: every canceled subscriber still shows a paid plan. This is the data-quality issue behind the inflated "naive MRR" (4,951 vs 3,894 from active subscriptions). Finding such mismatches between two sources of truth is a typical first-week task for a product analyst.',
      },
    ],
    takeaways: [
      '`merge(on=, how=)` = SQL JOIN; the default is inner, so always write `how=` (usually `left` from the population table).',
      'Know each table\'s grain; joining a "many" table repeats rows and inflates sums. Use `validate="m:1"` and compare `len()` before and after.',
      '`indicator=True` + `_merge == "left_only"` (or `~isin`) = anti-join; `suffixes=` and `left_on`/`right_on` handle naming differences; key dtypes must match.',
      '`pd.concat([...], ignore_index=True)` = UNION ALL (stacking); `join` = merge on the index.',
    ],
    tips: [
      'Write every merge as `a.merge(b, on=..., how=..., validate=...)` with all three arguments, even when the defaults would work: it documents your assumptions and catches broken ones.',
    ],
    reflection: 'Explain, with the accounts and transactions tables, why a total went up after a join, and the two habits that prevent it.',
  },
];
