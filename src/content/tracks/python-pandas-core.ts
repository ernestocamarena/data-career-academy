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

> **pandas 3.0 vs 2.x:** in pandas 3.0 (what runs here) text columns get the dedicated **\`str\`** dtype. In pandas 2.x, which many employers still run, the same columns show as **\`object\`**. Same data, different label: if a tutorial or a colleague's notebook says \`object\`, read it as "text". Code like \`df.select_dtypes('object')\` written for 2.x may find nothing in 3.0; \`select_dtypes(include=['object', 'str'])\` works in both.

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
];
