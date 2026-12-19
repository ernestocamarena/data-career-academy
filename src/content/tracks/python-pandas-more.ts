import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const pandasGuide = (title: string, note: string) => ({ title: `pandas User Guide: ${title}`, url: 'https://pandas.pydata.org/docs/user_guide/index.html', kind: 'docs' as const, note });
const kagglePandas = { title: 'Kaggle Learn: Pandas (free course)', url: 'https://www.kaggle.com/learn/pandas', kind: 'practice' as const, note: 'Short exercises; good extra reps' };

export const pyPandasMoreLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'py-12',
    title: 'Reshaping: pivot_table, melt, crosstab and stack',
    minutes: 55,
    objectives: [
      'Build Excel-style PivotTables with pivot_table (aggfunc, margins, fill_value)',
      'Choose between pivot and pivot_table, and explain the "duplicate entries" error',
      'Convert wide tables to long with melt, and compute rates with crosstab(normalize=…)',
      'Move index levels to columns and back with unstack / stack',
      'Read, select from and flatten MultiIndex columns',
    ],
    body: `
## Long vs wide

The same numbers can be laid out two ways:

| Shape | Looks like | Good for |
|---|---|---|
| **Long** (tidy) | one row per *observation*: \`encounter_type, year, charges\` | groupby, merges, plotting with seaborn, storing in a database |
| **Wide** | one row per *thing*, one column per *category*: \`encounter_type, 2024, 2025\` | reading by humans, reports, Excel, a heatmap |

Databases and pandas prefer **long**; stakeholders prefer **wide**. Reshaping is moving between the two. Everything in this lesson is one of two directions:

- long → wide: \`pivot_table\`, \`pivot\`, \`crosstab\`, \`unstack\`
- wide → long: \`melt\`, \`stack\`

## pivot_table: the PivotTable you already know

An Excel PivotTable has **Rows**, **Columns**, **Values** and a **summary function**. \`pivot_table\` has the same four parts:

\`\`\`pyrun
import pandas as pd
enc = pd.read_csv('encounters.csv')
enc['year'] = enc['encounter_date'].str[:4]     # dates are text 'YYYY-MM-DD'

pt = enc.pivot_table(
    index='encounter_type',      # Rows
    columns='year',              # Columns
    values='total_charge',       # Values
    aggfunc='sum',               # Summarize values by…
    margins=True,                # Grand totals (row and column)
    margins_name='Total',
)
pt.round(0)
\`\`\`

- **\`aggfunc\`**: \`'sum'\`, \`'mean'\`, \`'count'\`, \`'median'\`, \`'nunique'\`, a list (\`['sum', 'mean']\`) or a dict per column (\`{'total_charge': 'sum', 'paid_amount': 'mean'}\`). The default is **mean**, not sum (Excel's default is Sum). Always pass it explicitly.
- **\`margins=True\`** adds the grand-total row and column, computed from the raw rows (so a margin of means is the overall mean, not the mean of the means).
- **\`fill_value=0\`** replaces empty combinations (no rows) with 0. Only do that for counts and sums, where "no rows" really means zero. For a mean, an empty cell means "no data", not 0.

It's GROUP BY with two keys, spread out. In SQL you would write conditional aggregation:

\`\`\`sql
SELECT encounter_type,
       SUM(CASE WHEN substr(encounter_date, 1, 4) = '2024' THEN total_charge END) AS "2024",
       SUM(CASE WHEN substr(encounter_date, 1, 4) = '2025' THEN total_charge END) AS "2025"
FROM encounters
GROUP BY encounter_type;
\`\`\`

pandas writes one column per distinct value for you, which SQL can't do without listing them.

### Several values and functions: MultiIndex columns

\`\`\`pyrun
import pandas as pd
enc = pd.read_csv('encounters.csv')
enc['year'] = enc['encounter_date'].str[:4]

pt = enc.pivot_table(index='encounter_type', columns='year',
                     values=['total_charge', 'paid_amount'], aggfunc='sum')
print(pt.columns.tolist())          # pairs: (value, year)

# Select the top level like a column, then do math across whole tables
collection_rate = pt['paid_amount'] / pt['total_charge']
collection_rate.round(3)
\`\`\`

The columns are now a **MultiIndex**: each column name is a tuple such as \`('paid_amount', '2024')\`. You can select the top level (\`pt['paid_amount']\`) or one exact column (\`pt[('paid_amount', '2024')]\`). Note that \`sum\` skips NaN, so the pending claims (NaN \`paid_amount\`) add nothing to the paid sum but their charges still count. We'll fix that properly in the cleaning lesson.

Most tools downstream (CSV readers, Excel, \`to_sql\`, plotting libraries) want **flat** string column names. Flatten them:

\`\`\`python
pt.columns = [f'{value}_{year}' for value, year in pt.columns]   # 'paid_amount_2024', …
pt = pt.reset_index()                                          # encounter_type back to a column
\`\`\`

## pivot vs pivot_table

\`pivot(index=, columns=, values=)\` only **rearranges**. It never aggregates, so every (index, column) pair must appear **once**. On raw data it usually fails:

\`\`\`pyrun
import pandas as pd
enc = pd.read_csv('encounters.csv')
try:
    enc.pivot(index='encounter_type', columns='diagnosis', values='total_charge')
except ValueError as e:
    print('ValueError:', e)

# Fix: say how to combine the duplicates
enc.pivot_table(index='encounter_type', columns='diagnosis', values='total_charge', aggfunc='count').iloc[:, :4]
\`\`\`

Use \`pivot\` when the data is already one row per pair (for example the output of a groupby). Use \`pivot_table\` on raw rows. If \`pivot\` fails with *"Index contains duplicate entries"*, that is useful information: your data has more grain than you thought.

## crosstab: counts and rates between two categories

\`pd.crosstab(rows, cols)\` counts rows for each combination (a COUNT PivotTable). Its superpower is **\`normalize\`**:

| \`normalize=\` | Each cell is divided by… | Answers |
|---|---|---|
| \`'index'\` | its **row** total | "Within each device, what share is on each plan?" |
| \`'columns'\` | its **column** total | "Among Pro users, what share uses each device?" |
| \`True\` / \`'all'\` | the grand total | "What share of all users is iOS + Pro?" |

\`\`\`pyrun
import pandas as pd
users = pd.read_csv('users.csv')
pd.crosstab(users['device'], users['current_plan'], normalize='index').round(3)
\`\`\`

Each row sums to 1, so the **Pro** and **Team** columns are paid-plan rates by device. Choosing the normalization **is** choosing the denominator, the same decision you made for rates in the stats track.

## melt: wide → long

Finance and ops teams love spreadsheets with one column per month. To analyze them in pandas (or load them into a database), melt them:

\`\`\`pyrun
import pandas as pd
# A typical "report" layout: one column per quarter
budget = pd.DataFrame({
    'department': ['Cardiology', 'Oncology', 'Pediatrics'],
    'Q1': [120, 200, 80], 'Q2': [130, 210, 75], 'Q3': [125, 190, 90], 'Q4': [140, 220, 85],
})
long = budget.melt(id_vars='department',          # columns to keep as-is
                   var_name='quarter',             # name for the old column headers
                   value_name='budget_k')          # name for the cell values
long.head(6)
\`\`\`

\`melt\` is the inverse of \`pivot\`: 3 rows × 4 quarter columns became 12 rows. That's Power Query's **Unpivot Columns**. Pass \`value_vars=[…]\` to melt only some columns.

## unstack and stack: moving index levels

A groupby with two keys returns a Series with a two-level index. \`unstack()\` moves the **inner** level to the columns (long → wide); \`stack()\` moves the columns back into the index (wide → long):

\`\`\`pyrun
import pandas as pd
txn = pd.read_csv('transactions.csv')
counts = txn.groupby(['category', 'is_fraud']).size()   # MultiIndex Series
wide = counts.unstack(fill_value=0)                       # is_fraud values become columns
print(wide)
wide.stack().head(4)                                      # back to one row per pair
\`\`\`

- \`unstack(level='category')\` picks which level moves (default: the last one).
- Combinations with no rows become NaN after \`unstack\` unless you pass \`fill_value\`.
- **pandas 3 note:** \`stack()\` now keeps NaN cells (it used to drop them by default in pandas 2.x). If you need the old behavior, add \`.dropna()\`.

\`groupby([...]).agg(...).unstack()\` and \`pivot_table\` usually give the same table: use whichever reads better.

## Common mistakes

- Forgetting \`aggfunc\` and getting **means** when you wanted sums.
- \`fill_value=0\` on a table of averages or rates (invents data).
- Normalizing in the wrong direction (\`'columns'\` when the question is "within each row").
- Leaving MultiIndex columns and then failing on \`df['paid_amount_2024']\`, or exporting tuple headers to CSV.
- Comparing totals from a pivot with margins and forgetting the "Total" row is in the table (it gets summed again).

> **Interview tip:** "Pivot this result so each month is a column" is a common follow-up in pandas screens. Say the grain out loud: "One row per encounter type, one column per year, values are total charges, summed." Then write \`pivot_table\` with every argument named.

> **On the job:** Payer mix reports in healthcare (insurance × service line), spend-by-category-by-month in finance, and plan-by-device conversion in product are all \`pivot_table\` or \`crosstab\` calls. Keep the long table as your source of truth and pivot only at the end, for the reader.

> **AI in practice:** Assistants often write \`pivot\` where \`pivot_table\` is needed, or omit \`aggfunc\`. Check the grain: if you can't say "one row per X", count rows before and after and compare a cell or two with a quick \`groupby\`.
`,
    resources: [
      pandasGuide('Reshaping and pivot tables', 'Open "Reshaping and pivot tables" in the guide (pivot, pivot_table, melt, stack, crosstab)'),
      yt('pandas pivot_table melt crosstab tutorial', 'pandas pivot_table, melt and crosstab'),
      kagglePandas,
    ],
    practice: [
      {
        id: 'py-12-p1', type: 'python', concept: 'pivot-table',
        prompt: 'Build a **spend by category × year** table from `transactions`. Exclude deposits (`category == "Deposit"`), turn spending into positive dollars (`spend = -amount`), and pivot with `category` as the index, the year (first 4 characters of `txn_date`) as the columns and the **sum** of `spend` as values. Round to 2 decimals. `result` = the pivot table (index `category`, columns `2024` and `2025`).',
        starter: "import pandas as pd\ntxn = pd.read_csv('transactions.csv')\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\ntxn = pd.read_csv('transactions.csv')\nspend = txn[txn['category'] != 'Deposit'].copy()\nspend['spend'] = -spend['amount']\nspend['year'] = spend['txn_date'].str[:4]\nresult = spend.pivot_table(index='category', columns='year', values='spend', aggfunc='sum').round(2)\nresult",
        tolerance: 0.006,
        hint: "Filter first, then create `spend` and `year` columns, then `pivot_table(index='category', columns='year', values='spend', aggfunc='sum')`.",
        explanation: "```python\nspend = txn[txn['category'] != 'Deposit'].copy()\nspend['spend'] = -spend['amount']\nspend['year'] = spend['txn_date'].str[:4]\nresult = spend.pivot_table(index='category', columns='year', values='spend', aggfunc='sum').round(2)\n```\nThe `.copy()` makes it explicit that `spend` is a new table you're allowed to add columns to. Without `aggfunc='sum'` you'd get the **mean** transaction, a very different number.",
      },
      {
        id: 'py-12-p2', type: 'python', concept: 'crosstab',
        prompt: 'Using `users`, build a crosstab of `device` (rows) × `current_plan` (columns) where each cell is the **share of that device\'s users** on that plan (each row sums to 1). `result` = that DataFrame, unrounded.',
        starter: "import pandas as pd\nusers = pd.read_csv('users.csv')\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\nusers = pd.read_csv('users.csv')\nresult = pd.crosstab(users['device'], users['current_plan'], normalize='index')\nresult",
        hint: "`pd.crosstab(rows, cols, normalize=...)`. Which normalization divides by the row total?",
        explanation: "`pd.crosstab(users['device'], users['current_plan'], normalize='index')`. `'index'` divides each cell by its row total, so you read it as \"among Web users, X% are on Pro\". `normalize='columns'` would answer the reverse question (\"among Pro users, what share is on Web?\").",
      },
      {
        id: 'py-12-p3', type: 'python', concept: 'melt',
        prompt: 'The starter builds `wide`: one row per encounter type with a column per year holding the number of encounters (a typical report layout). **Melt** it back to long form with columns `encounter_type`, `year`, `encounters` (in that order). `result` = the long DataFrame (8 rows).',
        starter: "import pandas as pd\nenc = pd.read_csv('encounters.csv')\nenc['year'] = enc['encounter_date'].str[:4]\nwide = enc.pivot_table(index='encounter_type', columns='year', values='encounter_id', aggfunc='count').reset_index()\nwide.columns.name = None\nprint(wide)\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\nenc = pd.read_csv('encounters.csv')\nenc['year'] = enc['encounter_date'].str[:4]\nwide = enc.pivot_table(index='encounter_type', columns='year', values='encounter_id', aggfunc='count').reset_index()\nwide.columns.name = None\nresult = wide.melt(id_vars='encounter_type', var_name='year', value_name='encounters')\nresult",
        hint: "`wide.melt(id_vars='encounter_type', var_name=..., value_name=...)`",
        explanation: "`wide.melt(id_vars='encounter_type', var_name='year', value_name='encounters')`. `id_vars` stay as they are; every other column becomes a (year, value) pair. Without `var_name`/`value_name` you'd get the generic names `variable` and `value`.",
      },
      {
        id: 'py-12-p4', type: 'python', concept: 'unstack',
        prompt: 'Count `transactions` by `category` and `is_fraud` with a two-key groupby, then **unstack** `is_fraud` into columns, filling missing combinations with 0. `result` = a DataFrame indexed by `category` with columns `0` and `1` (counts).',
        starter: "import pandas as pd\ntxn = pd.read_csv('transactions.csv')\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\ntxn = pd.read_csv('transactions.csv')\nresult = txn.groupby(['category', 'is_fraud']).size().unstack(fill_value=0)\nresult",
        hint: "`.groupby([...]).size()` gives a MultiIndex Series; `.unstack(fill_value=0)` moves the last level to the columns.",
        explanation: "`txn.groupby(['category', 'is_fraud']).size().unstack(fill_value=0)`. Deposits never have fraud, so without `fill_value=0` the Deposit row would show NaN in column `1`. Here a missing combination really means zero transactions, so 0 is honest.",
      },
      {
        id: 'py-12-p5', type: 'python', concept: 'multiindex',
        prompt: 'Build a pivot of `encounters` with index `encounter_type`, columns = year, values `total_charge` and `aggfunc=[\'count\', \'mean\']`. That gives MultiIndex columns like `(\'count\', \'2024\')`. **Flatten** them to `count_2024`, `count_2025`, `mean_2024`, `mean_2025` (same order) and move `encounter_type` back to a regular column with `reset_index()`. `result` = the flat DataFrame (5 columns, `encounter_type` first).',
        starter: "import pandas as pd\nenc = pd.read_csv('encounters.csv')\nenc['year'] = enc['encounter_date'].str[:4]\npt = enc.pivot_table(index='encounter_type', columns='year', values='total_charge', aggfunc=['count', 'mean'])\nprint(pt.columns.tolist())\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\nenc = pd.read_csv('encounters.csv')\nenc['year'] = enc['encounter_date'].str[:4]\npt = enc.pivot_table(index='encounter_type', columns='year', values='total_charge', aggfunc=['count', 'mean'])\npt.columns = [f'{func}_{year}' for func, year in pt.columns]\nresult = pt.reset_index()\nresult",
        check: "assert list(result.columns) == ['encounter_type', 'count_2024', 'count_2025', 'mean_2024', 'mean_2025'], f'Columns should be flat strings in this order; got {list(result.columns)}'",
        hint: "Each column name is a tuple `(func, year)`. Build new names with a list comprehension: `[f'{a}_{b}' for a, b in pt.columns]`.",
        explanation: "```python\npt.columns = [f'{func}_{year}' for func, year in pt.columns]\nresult = pt.reset_index()\n```\nAn alternative is `pt.columns = pt.columns.map('_'.join)`, which works when every level is already a string.",
      },
    ],
    quiz: [
      {
        id: 'py-12-q1', type: 'mcq', concept: 'pivot-vs-pivot-table',
        prompt: "`enc.pivot(index='provider_id', columns='encounter_type', values='total_charge')` raises `ValueError: Index contains duplicate entries, cannot reshape`. What's the right fix to get total charges per provider and type?",
        choices: [
          "`enc.pivot_table(index='provider_id', columns='encounter_type', values='total_charge', aggfunc='sum')`",
          "`enc.drop_duplicates().pivot(index='provider_id', columns='encounter_type', values='total_charge')`",
          "`enc.pivot(index='provider_id', columns='encounter_type', values='total_charge', aggfunc='sum')`",
          "`enc.T.pivot(index='provider_id', columns='encounter_type', values='total_charge')`",
        ],
        answer: 0,
        explanation: "Each provider has many encounters of each type, so the data must be **aggregated**, which is what `pivot_table` does. `drop_duplicates()` removes only fully identical rows (there are none here), `pivot` has no `aggfunc` argument, and transposing makes no sense.",
      },
      {
        id: 'py-12-q2', type: 'python', concept: 'crosstab',
        prompt: 'Fraud rate by category: among **non-deposit** transactions, what share of each `category` has `is_fraud == 1`? Use `pd.crosstab(..., normalize=\'index\')` and keep the column for `1`. `result` = a Series indexed by `category`, unrounded.',
        starter: "import pandas as pd\ntxn = pd.read_csv('transactions.csv')\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\ntxn = pd.read_csv('transactions.csv')\nspend = txn[txn['category'] != 'Deposit']\nresult = pd.crosstab(spend['category'], spend['is_fraud'], normalize='index')[1]\nresult",
        explanation: "```python\nspend = txn[txn['category'] != 'Deposit']\nresult = pd.crosstab(spend['category'], spend['is_fraud'], normalize='index')[1]\n```\nRow-normalizing makes each cell a share of its category. Equivalent: `spend.groupby('category')['is_fraud'].mean()` (the mean of a 0/1 column is a rate). SQL: `SELECT category, AVG(is_fraud) FROM transactions WHERE category <> 'Deposit' GROUP BY category`.",
      },
      {
        id: 'py-12-q3', type: 'mcq', concept: 'pivot-table',
        prompt: "What does `margins=True` add to `enc.pivot_table(index='encounter_type', columns='year', values='total_charge', aggfunc='mean', margins=True)`?",
        choices: [
          "An 'All' row and column with the mean computed over all the underlying rows",
          "An 'All' row and column holding the mean of the cell means",
          "A column with each row's sum",
          "Blank padding between rows for readability",
        ],
        answer: 0,
        explanation: "Margins are computed from the raw rows with the same `aggfunc`. For means that's the overall (weighted) mean, which generally differs from the average of the cell means when group sizes differ. It's only a sum when `aggfunc='sum'`.",
      },
      {
        id: 'py-12-q4', type: 'python', concept: 'pivot-table',
        prompt: "Count `users` by `acquisition_channel` (rows) and `device` (columns) with `pivot_table` (`values='user_id'`, `aggfunc='count'`), including grand totals named `'All'` (`margins=True, margins_name='All'`). `result` = the table (6 rows including All; columns Android, Web, iOS, All).",
        starter: "import pandas as pd\nusers = pd.read_csv('users.csv')\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\nusers = pd.read_csv('users.csv')\nresult = users.pivot_table(index='acquisition_channel', columns='device', values='user_id', aggfunc='count', margins=True, margins_name='All')\nresult",
        explanation: "`users.pivot_table(index='acquisition_channel', columns='device', values='user_id', aggfunc='count', margins=True, margins_name='All')`. The bottom-right cell is the total number of users (1500), a quick sanity check. `pd.crosstab(users['acquisition_channel'], users['device'], margins=True)` gives the same counts.",
      },
      {
        id: 'py-12-q5', type: 'mcq', concept: 'melt',
        prompt: "A finance spreadsheet has columns `account_id, Jan, Feb, Mar, …, Dec` (balances). You need one row per account per month to join with transactions. Which call?",
        choices: [
          "`df.melt(id_vars='account_id', var_name='month', value_name='balance')`",
          "`df.pivot_table(index='account_id', columns='month', values='balance')`",
          "`df.unstack('account_id')`",
          "`pd.crosstab(df['account_id'], df['month'])`",
        ],
        answer: 0,
        explanation: "Wide → long is `melt` (Unpivot in Power Query). `pivot_table` and `crosstab` go the other way (long → wide) and there is no `month` column yet. `unstack` works on index levels, not on regular columns.",
      },
      {
        id: 'py-12-q6', type: 'multi', concept: 'stack-unstack',
        prompt: "`s = enc.groupby(['encounter_type', 'readmitted_30d']).size()`. Select **all** true statements.",
        choices: [
          "`s.unstack()` puts `readmitted_30d` values (0, 1) as columns",
          "`s.unstack()` shows NaN for encounter types with no readmissions unless you pass `fill_value=0`",
          "`s.unstack().stack()` brings back a Series with a two-level index",
          "`s.unstack('encounter_type')` makes encounter types the columns",
          "`s` is a DataFrame with two columns",
        ],
        answers: [0, 1, 2, 3],
        explanation: "`unstack()` moves the last index level to columns by default, or the level you name. Missing combinations become NaN (only Inpatient stays have readmissions). `stack()` reverses it (in pandas 3 it keeps the NaN rows). `size()` on a groupby returns a **Series** with a MultiIndex, not a DataFrame.",
      },
      {
        id: 'py-12-q7', type: 'python', concept: 'multiindex',
        prompt: "Collection rate by encounter type and year: pivot `encounters` with index `encounter_type`, columns = year, `values=['total_charge', 'paid_amount']`, `aggfunc='sum'`. Then divide the `paid_amount` block by the `total_charge` block. `result` = a DataFrame indexed by `encounter_type` with columns `2024`, `2025` (unrounded).",
        starter: "import pandas as pd\nenc = pd.read_csv('encounters.csv')\nenc['year'] = enc['encounter_date'].str[:4]\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\nenc = pd.read_csv('encounters.csv')\nenc['year'] = enc['encounter_date'].str[:4]\npt = enc.pivot_table(index='encounter_type', columns='year', values=['total_charge', 'paid_amount'], aggfunc='sum')\nresult = pt['paid_amount'] / pt['total_charge']\nresult",
        explanation: "```python\npt = enc.pivot_table(index='encounter_type', columns='year', values=['total_charge', 'paid_amount'], aggfunc='sum')\nresult = pt['paid_amount'] / pt['total_charge']\n```\nSelecting the top level of the MultiIndex gives a normal year-column table, and the two tables divide cell by cell because their index and columns line up. (This rate still counts pending claims' charges in the denominator. The cleaning lesson shows the honest version.)",
      },
    ],
    takeaways: [
      'pivot_table = PivotTable: index (Rows), columns, values, aggfunc (always set it; the default is mean), margins, fill_value.',
      'pivot only rearranges; "duplicate entries" means you need pivot_table with an aggfunc.',
      'crosstab(normalize=…) gives rates; the normalization you choose is the denominator.',
      'melt and stack go wide → long; unstack goes long → wide. Flatten MultiIndex columns before exporting.',
    ],
    tips: [
      'Keep data long while you analyze and pivot only for the final table someone will read.',
      'After any reshape, check one cell by hand with a filter + sum. It catches wrong aggfuncs and wrong normalizations.',
    ],
    reflection: 'Explain to a teammate who only uses Excel how pivot_table, melt and crosstab map to PivotTables and Unpivot, and when you would use normalize="index" vs "columns".',
  },
  // ------------------------------------------------------------------
  {
    id: 'py-13',
    title: 'Cleaning data: missing values, types, duplicates and strings',
    minutes: 60,
    objectives: [
      'Profile missing values and decide honestly between dropna, fillna and leaving NaN',
      'Find and remove duplicates with duplicated / drop_duplicates (subset, keep)',
      'Fix types with astype and pd.to_numeric(errors="coerce")',
      'Clean text with the .str accessor (strip, lower, replace with regex, extract) and use the category dtype',
      'Package cleaning steps into a reusable, validated clean() function',
    ],
    body: `
## Real data is messy

The practice CSVs are fairly clean. Real exports are not: money stored as text with \`$\` and commas, the same status typed three ways, stray spaces, duplicate rows from a re-run job, "n/a" instead of an empty cell. Here's a deliberately messy claims extract, built in code so you can see every problem:

\`\`\`pyrun
import pandas as pd
claims = pd.DataFrame({
    'claim_id': [101, 102, 103, 103, 104, 105, 106],
    'patient':  ['  ana lopez', 'BEN KIM ', 'Cara Diaz', 'Cara Diaz', 'dev patel', None, 'Eli  Moore'],
    'status':   ['Paid', ' paid', 'PENDING', 'PENDING', 'Denied ', 'paid', 'Pending'],
    'amount':   ['$1,200.50', '300', 'n/a', 'n/a', '$85', '', '1,050.00'],
    'zip':      ['60601', '02115', '73301', '73301', '90012', '60614', '78701'],
})
print(claims.dtypes)
claims
\`\`\`

Everything is text (\`str\`, the pandas 3 default string dtype; pandas 2.x shows \`object\`). Before any analysis: **profile, fix types, standardize text, handle missing, dedupe, validate**.

## Missing values

\`\`\`pyrun
import pandas as pd
enc = pd.read_csv('encounters.csv')
print(enc.isna().sum())                      # count of missing per column
print('share pending:', enc['paid_amount'].isna().mean().round(4))
enc[enc['paid_amount'].isna()].head(3)       # look at the rows, not only the counts
\`\`\`

- \`isna()\` / \`notna()\` give True/False masks. \`.sum()\` counts, \`.mean()\` gives the share (the 0/1 trick from stats).
- \`read_csv\` turns empty cells into NaN. It does **not** turn \`'n/a'\`, \`'-'\` or \`''\` inside a DataFrame you build yourself into NaN: an empty string is a real value. Use \`pd.read_csv(..., na_values=['n/a', '-'])\` or \`.replace({'': None})\`.
- In SQL, NaN is NULL: \`isna()\` ↔ \`IS NULL\`, and \`sum\`/\`mean\` skip NaN just like \`SUM\`/\`AVG\` skip NULL.

### dropna vs fillna: which is honest?

There's no universal answer: ask **what does missing mean here?**

| Situation | Honest choice | Dishonest choice |
|---|---|---|
| \`paid_amount\` NULL = **claim pending** | Leave NaN; compute payment rates over **adjudicated** claims only, and report pending separately | \`fillna(0)\`: pretends pending claims were paid $0 and understates collections |
| \`insurance_type\` NULL = unknown | \`fillna('Unknown')\` so the group stays visible in reports | \`dropna()\`: silently removes those patients' encounters |
| \`credit_score\` not on file | Keep NaN, report "n with score", maybe add a \`has_score\` flag | fill with the mean (shrinks variance, hides the gap) |
| A required key (\`patient_id\`) is missing | Drop those rows **and count them** in your notes | Drop without telling anyone |

\`\`\`pyrun
import pandas as pd
enc = pd.read_csv('encounters.csv')
wrong = enc['paid_amount'].fillna(0).sum() / enc['total_charge'].sum()
adjudicated = enc[enc['paid_amount'].notna()]
honest = adjudicated['paid_amount'].sum() / adjudicated['total_charge'].sum()
print(f'fillna(0): {wrong:.1%}   adjudicated only: {honest:.1%}   pending claims: {enc["paid_amount"].isna().sum()}')
\`\`\`

A gap of more than 3 points in a collection rate is the kind of number that changes a revenue-cycle decision. \`dropna()\` with no arguments drops a row if **any** column is NaN: always pass \`subset=[...]\`.

## Duplicates

\`\`\`pyrun
import pandas as pd
events = pd.read_csv('events.csv')
key = ['user_id', 'event_name', 'event_time']
print('exact duplicate rows:', events.duplicated().sum())          # 0: event_id differs
print('duplicates on the business key:', events.duplicated(subset=key).sum())
events[events.duplicated(subset=key, keep=False)].head(4)           # keep=False marks every copy
\`\`\`

- \`duplicated(subset=..., keep='first')\` marks the 2nd, 3rd… copies; \`keep='last'\` marks all but the last; \`keep=False\` marks every copy (use it to **look** at them).
- \`drop_duplicates(subset=..., keep=...)\` removes them. Sort first if "which copy to keep" matters (e.g. keep the most recent record per customer: \`sort_values('updated_at').drop_duplicates('customer_id', keep='last')\`).
- Surrogate ids (\`event_id\`) hide duplicates: here the logging system gave each copy a new id. Always dedupe on the **business key**.
- SQL equivalent: \`ROW_NUMBER() OVER (PARTITION BY user_id, event_name, event_time ORDER BY event_id) = 1\`.

## Types

\`\`\`pyrun
import pandas as pd
amount = pd.Series(['$1,200.50', '300', 'n/a', '$85', '', '1,050.00'])
num = pd.to_numeric(amount.str.replace(r'[$,]', '', regex=True), errors='coerce')
print(num.tolist())
print('could not parse:', amount[num.isna()].tolist())    # always look at what failed
\`\`\`

- \`astype('int64')\`, \`astype(float)\`, \`astype(str)\` convert when **every** value is convertible; otherwise they raise. That's good when you expect clean data.
- \`pd.to_numeric(s, errors='coerce')\` turns anything unparseable into NaN. Powerful and dangerous: **count and inspect** what became NaN, or you've silently dropped data.
- IDs and ZIP codes are labels: keep them as strings (\`dtype={'zip': str}\` in \`read_csv\`), or Boston's 02115 becomes 2115.
- **Nullable integers:** an int column with a NaN becomes float (\`credit_score\` reads as 727.0). \`astype('Int64')\` (capital I) keeps integers with \`<NA>\`.

## Text: the .str accessor

String methods work element-wise on a whole column and skip NaN:

| Method | Does | Excel |
|---|---|---|
| \`.str.strip()\` | trims spaces at both ends | TRIM (partly) |
| \`.str.lower()\` / \`.upper()\` / \`.title()\` | change case | LOWER / UPPER / PROPER |
| \`.str.replace(pat, repl, regex=True)\` | replace a pattern | SUBSTITUTE (no regex) |
| \`.str.contains('cancer', case=False)\` | True/False mask | ISNUMBER(SEARCH()) |
| \`.str.extract(r'(\\d{5})')\` | pull a captured group into a column | MID + FIND gymnastics |
| \`.str[:4]\`, \`.str.len()\`, \`.str.split(',')\` | slice, length, split | LEFT, LEN, TEXTSPLIT |

> **pandas 2+/3 trap:** \`str.replace\` treats the pattern as **literal text** by default (\`regex=False\`). \`s.str.replace('[$,]', '')\` looks for the literal characters "[$,]" and changes nothing. Pass \`regex=True\` when you mean a pattern. Older tutorials (pandas < 2) assumed regex.

\`\`\`pyrun
import pandas as pd
enc = pd.read_csv('encounters.csv')
# ICD-10 chapter = first letter of the code (E = endocrine, I = circulatory, ...)
enc['chapter'] = enc['diagnosis_code'].str.extract(r'^([A-Z])', expand=False)
status = pd.Series(['Paid', ' paid', 'PENDING', 'Denied '])
print(status.str.strip().str.lower().tolist())
enc['chapter'].value_counts().head()
\`\`\`

\`extract\` returns the first capture group \`( … )\`; \`expand=False\` gives a Series when there's one group. (The \`r'…'\` raw-string prefix keeps backslashes in regex patterns as typed.)

## category dtype

A text column with few distinct values (\`encounter_type\`, \`segment\`, \`plan\`) can be stored as **category**: less memory, faster groupby, and **orderable**:

\`\`\`pyrun
import pandas as pd
cust = pd.read_csv('customers.csv')
cust['segment'] = pd.Categorical(cust['segment'], categories=['Mass', 'Affluent', 'Private'], ordered=True)
print(cust['segment'].dtype)
print((cust['segment'] >= 'Affluent').mean().round(3))        # comparisons follow your order
cust.groupby('segment')['credit_score'].mean().round(1)        # rows come out in business order
\`\`\`

Note: when you group by a categorical, pandas 3 shows only categories that appear in the data (\`observed=True\` is now the default; pandas 2.x showed all categories and warned).

## Validate with asserts

Cleaning code should **fail loudly** when its assumptions break. \`assert condition, "message"\` stops the script with your message:

\`\`\`python
assert df['claim_id'].is_unique, 'claim_id should be unique after dedup'
assert df['amount'].ge(0).all(), 'negative claim amounts'                # NaN-safe: NaN >= 0 is False, so check NaN separately
assert df['status'].isin(['paid', 'pending', 'denied']).all(), 'unexpected status value'
assert len(df) == n_before - n_dupes, 'row count changed unexpectedly'
\`\`\`

## A reusable clean() function

Put the steps in one function, so the same cleaning runs on next month's file and you can test it:

\`\`\`pyrun
import pandas as pd

def clean_claims(raw):
    df = raw.copy()                                            # never modify the caller's data
    df['patient'] = df['patient'].str.strip().str.replace(r'\\s+', ' ', regex=True).str.title()
    df['status'] = df['status'].str.strip().str.lower()
    df['amount'] = pd.to_numeric(df['amount'].str.replace(r'[$,]', '', regex=True), errors='coerce')
    df = df.drop_duplicates()
    assert df['claim_id'].is_unique, 'duplicate claim_id with different values: investigate'
    assert df['status'].isin(['paid', 'pending', 'denied']).all(), f"unexpected status: {set(df['status'])}"
    return df

claims = pd.DataFrame({
    'claim_id': [101, 102, 103, 103, 104, 105, 106],
    'patient':  ['  ana lopez', 'BEN KIM ', 'Cara Diaz', 'Cara Diaz', 'dev patel', None, 'Eli  Moore'],
    'status':   ['Paid', ' paid', 'PENDING', 'PENDING', 'Denied ', 'paid', 'Pending'],
    'amount':   ['$1,200.50', '300', 'n/a', 'n/a', '$85', '', '1,050.00'],
})
clean_claims(claims)
\`\`\`

Notice the result still has NaN amounts for the pending claims and a missing patient name: the function makes them **consistent**, it doesn't invent values. (\`\\s+\` means "one or more whitespace characters"; it collapses "Eli  Moore".) In a pipeline you can chain it: \`raw.pipe(clean_claims).groupby('status')['amount'].sum()\`.

## Common mistakes

- \`fillna(0)\` on amounts where missing means "not yet known".
- \`dropna()\` with no \`subset\` (drops rows for an unrelated empty column).
- \`errors='coerce'\` without checking what turned into NaN.
- Deduping on all columns when a surrogate id differs on each copy.
- Forgetting \`regex=True\` in \`str.replace\`.

> **Interview tip:** When asked "how would you clean this?", talk through the order: profile (shape, dtypes, \`isna().sum()\`, \`duplicated().sum()\`), fix types, standardize text, decide on missing values **based on what they mean**, dedupe on the business key, then validate with asserts and row counts. Mention that you'd document every row you drop.

> **On the job:** In healthcare, pending claims and unknown payers are normal states, not errors: report them. In finance, amounts often arrive as text with currency symbols and parentheses for negatives. In product analytics, duplicate events from client retries inflate engagement metrics until someone dedupes on (user, event, timestamp).

> **AI in practice:** Ask an assistant for a cleaning function and it will often \`dropna()\` or \`fillna(0)\` without asking what missing means. Read every line that removes or fills data, and add an assert after it.
`,
    resources: [
      pandasGuide('Working with missing data / Working with text data / Duplicate labels', 'Open the "Working with missing data" and "Working with text data" pages'),
      yt('pandas data cleaning tutorial missing values duplicates str methods', 'Data cleaning in pandas'),
      kagglePandas,
    ],
    practice: [
      {
        id: 'py-13-p1', type: 'python', concept: 'missing-values',
        prompt: 'Profile missingness in `encounters`: `result` = a Series with the **share** of missing values in every column (index = column names, values between 0 and 1, all 11 columns, unrounded).',
        starter: "import pandas as pd\nenc = pd.read_csv('encounters.csv')\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\nenc = pd.read_csv('encounters.csv')\nresult = enc.isna().mean()\nresult",
        hint: "`isna()` gives True/False; the mean of True/False is the share of True.",
        explanation: "`enc.isna().mean()`. Only `paid_amount` has missing values (pending claims, about 5%). Use `.sum()` for counts and `.mean()` for shares; add `.sort_values(ascending=False)` on wide tables.",
      },
      {
        id: 'py-13-p2', type: 'python', concept: 'missing-values',
        prompt: 'Compute the **honest collection rate**: total `paid_amount` divided by total `total_charge`, using only **adjudicated** claims (rows where `paid_amount` is not missing). `result` = the rate as a float, unrounded.',
        starter: "import pandas as pd\nenc = pd.read_csv('encounters.csv')\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\nenc = pd.read_csv('encounters.csv')\nadj = enc[enc['paid_amount'].notna()]\nresult = adj['paid_amount'].sum() / adj['total_charge'].sum()\nresult",
        hint: "Filter with `enc['paid_amount'].notna()` first, then divide the two sums **from the same rows**.",
        explanation: "```python\nadj = enc[enc['paid_amount'].notna()]\nresult = adj['paid_amount'].sum() / adj['total_charge'].sum()\n```\nNumerator and denominator must come from the same rows. `enc['paid_amount'].sum() / enc['total_charge'].sum()` gives the same (wrong) answer as `fillna(0)`: the sum skips NaN in the numerator, but the denominator still includes pending charges.",
      },
      {
        id: 'py-13-p3', type: 'python', concept: 'to-numeric',
        prompt: 'The starter has `amount`, money stored as text. Convert it to numbers: remove `$` and `,` with a regex replace, then `pd.to_numeric(..., errors=\'coerce\')` so values like `n/a` become NaN. `result` = the numeric Series (same length, 7 values).',
        starter: "import pandas as pd\namount = pd.Series(['$1,200.50', '300', 'n/a', ' $85 ', '', '1,050.00', '$12,000'])\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\namount = pd.Series(['$1,200.50', '300', 'n/a', ' $85 ', '', '1,050.00', '$12,000'])\nresult = pd.to_numeric(amount.str.replace(r'[$,]', '', regex=True).str.strip(), errors='coerce')\nresult",
        hint: "`amount.str.replace(r'[$,]', '', regex=True)` removes both characters. `to_numeric` tolerates surrounding spaces, but `.str.strip()` doesn't hurt.",
        explanation: "```python\nresult = pd.to_numeric(amount.str.replace(r'[$,]', '', regex=True).str.strip(), errors='coerce')\n```\n`[$,]` is a character class: \"either $ or ,\". Without `regex=True`, pandas 2+/3 looks for the literal text `[$,]` and replaces nothing. Then check what failed: `amount[result.isna()]` shows `'n/a'` and `''`, both legitimately missing.",
      },
      {
        id: 'py-13-p4', type: 'python', concept: 'duplicates',
        prompt: '`events` has no fully identical rows because each copy got a new `event_id`. Count the duplicate events on the business key (`user_id`, `event_name`, `event_time`), counting only the **extra** copies. `result` = that count (an int).',
        starter: "import pandas as pd\nevents = pd.read_csv('events.csv')\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\nevents = pd.read_csv('events.csv')\nresult = int(events.duplicated(subset=['user_id', 'event_name', 'event_time']).sum())\nresult",
        hint: "`duplicated(subset=[...])` with the default `keep='first'` marks only the extra copies.",
        explanation: "`events.duplicated(subset=['user_id', 'event_name', 'event_time']).sum()` gives 4. `keep=False` would mark both copies of each pair (8). Then `drop_duplicates(subset=...)` removes them before you count sessions or projects.",
      },
      {
        id: 'py-13-p5', type: 'python', concept: 'clean-function', resultVar: '',
        prompt: "Write a function `clean(raw)` for a customer-list export with columns `customer_id`, `name`, `segment`, `credit_score` (all text). It must return a **new** DataFrame where:\n\n1. `name` is stripped and in Title Case (`'  ana LOPEZ '` → `'Ana Lopez'`)\n2. `segment` is stripped and Title Case (`'mass'` → `'Mass'`)\n3. `credit_score` is numeric; anything unparseable becomes NaN\n4. rows that are exact duplicates **after** the cleaning above are removed (keep the first)\n5. the original `raw` DataFrame is **not modified**\n\nThe check runs your function on a messy sample.",
        starter: "import pandas as pd\n\ndef clean(raw):\n    df = raw\n    # your code here\n    return df\n\nsample = pd.DataFrame({\n    'customer_id': ['1', '2', '2', '3'],\n    'name': ['  ana LOPEZ ', 'ben kim', 'Ben Kim ', 'cara diaz'],\n    'segment': ['mass', ' Affluent', 'affluent', 'PRIVATE'],\n    'credit_score': ['712', '650', '650', 'unknown'],\n})\nclean(sample)",
        solution: "import pandas as pd\n\ndef clean(raw):\n    df = raw.copy()\n    df['name'] = df['name'].str.strip().str.title()\n    df['segment'] = df['segment'].str.strip().str.title()\n    df['credit_score'] = pd.to_numeric(df['credit_score'], errors='coerce')\n    df = df.drop_duplicates()\n    return df\n\nsample = pd.DataFrame({\n    'customer_id': ['1', '2', '2', '3'],\n    'name': ['  ana LOPEZ ', 'ben kim', 'Ben Kim ', 'cara diaz'],\n    'segment': ['mass', ' Affluent', 'affluent', 'PRIVATE'],\n    'credit_score': ['712', '650', '650', 'unknown'],\n})\nclean(sample)",
        check: "import pandas as pd\nraw = pd.DataFrame({'customer_id': ['1', '2', '2', '3', '4'], 'name': ['  ana LOPEZ ', 'ben kim', 'Ben Kim ', 'cara diaz', 'Dev Patel'], 'segment': ['mass', ' Affluent', 'affluent', 'PRIVATE', 'Mass '], 'credit_score': ['712', '650', '650', 'unknown', '']})\nsnapshot = raw.copy()\nout = clean(raw)\nassert isinstance(out, pd.DataFrame), 'clean() should return a DataFrame'\nassert raw.equals(snapshot), 'clean() modified the input DataFrame: start with df = raw.copy()'\nassert len(out) == 4, f'Expected 4 rows after removing the duplicate customer 2; got {len(out)}. Dedupe AFTER cleaning the text.'\nassert out['name'].tolist() == ['Ana Lopez', 'Ben Kim', 'Cara Diaz', 'Dev Patel'], f\"name not cleaned: {out['name'].tolist()}\"\nassert out['segment'].tolist() == ['Mass', 'Affluent', 'Private', 'Mass'], f\"segment not cleaned: {out['segment'].tolist()}\"\nassert pd.api.types.is_numeric_dtype(out['credit_score']), 'credit_score should be numeric'\nassert out['credit_score'].isna().sum() == 2, 'unknown and empty scores should become NaN'",
        hint: "Start with `df = raw.copy()`. Clean `name` and `segment` with `.str.strip().str.title()`, convert `credit_score` with `pd.to_numeric(..., errors='coerce')`, and only then `drop_duplicates()`.",
        explanation: "```python\ndef clean(raw):\n    df = raw.copy()\n    df['name'] = df['name'].str.strip().str.title()\n    df['segment'] = df['segment'].str.strip().str.title()\n    df['credit_score'] = pd.to_numeric(df['credit_score'], errors='coerce')\n    return df.drop_duplicates()\n```\nOrder matters: `'ben kim'` and `'Ben Kim '` only become duplicates after standardizing. `raw.copy()` keeps the function free of side effects, which makes it safe to rerun.",
      },
    ],
    quiz: [
      {
        id: 'py-13-q1', type: 'mcq', concept: 'missing-values',
        prompt: "A dashboard computes average payment per claim as `enc['paid_amount'].fillna(0).mean()`. About 5% of claims are pending (NaN). What's the problem?",
        choices: [
          "It counts pending claims as paid $0, biasing the average down; pending claims should be excluded and reported separately",
          "Nothing: fillna(0) is the standard way to handle NaN before a mean",
          "mean() fails on NaN, so fillna is required, but it should be fillna(1)",
          "It biases the average up because zeros are ignored by mean()",
        ],
        answer: 0,
        explanation: "`mean()` already skips NaN, so `enc['paid_amount'].mean()` averages adjudicated claims. `fillna(0)` adds fake zeros and drags the average down. Missing means \"not yet known\", not zero.",
      },
      {
        id: 'py-13-q2', type: 'python', concept: 'fillna',
        prompt: "Patient mix for a report: replace missing `insurance_type` in `patients` with `'Unknown'`, then count patients per type. `result` = a Series indexed by insurance type (5 values including Unknown) with counts.",
        starter: "import pandas as pd\npatients = pd.read_csv('patients.csv')\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\npatients = pd.read_csv('patients.csv')\nresult = patients['insurance_type'].fillna('Unknown').value_counts()\nresult",
        explanation: "`patients['insurance_type'].fillna('Unknown').value_counts()`. Here filling is honest: \"Unknown\" is a real reporting category, and the counts still add to 500. Without it, `value_counts()` drops NaN by default (`dropna=True`) and 15 patients vanish from the report.",
      },
      {
        id: 'py-13-q3', type: 'mcq', concept: 'str-replace',
        prompt: "In pandas 3, `s = pd.Series(['$1,200', '$85'])`. What does `s.str.replace('[$,]', '')` return?",
        choices: [
          "`['$1,200', '$85']`: unchanged, because the pattern is treated as literal text by default",
          "`['1200', '85']`",
          "`['1,200', '85']`: only the $ is removed",
          "An error: regex patterns are not allowed in str.replace",
        ],
        answer: 0,
        explanation: "Since pandas 2.0, `str.replace` defaults to `regex=False`, so it looks for the literal 4-character text `[$,]`, which isn't there. `s.str.replace(r'[$,]', '', regex=True)` gives `['1200', '85']`.",
      },
      {
        id: 'py-13-q4', type: 'python', concept: 'drop-duplicates',
        prompt: "Latest event per user: sort `events` by `user_id`, `event_time` and `event_id` (all ascending), then keep **one row per user**, the **last** one. `result` = a DataFrame with columns `user_id`, `event_name`, `event_time` (one row per user).",
        starter: "import pandas as pd\nevents = pd.read_csv('events.csv')\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\nevents = pd.read_csv('events.csv')\nlast = events.sort_values(['user_id', 'event_time', 'event_id']).drop_duplicates(subset='user_id', keep='last')\nresult = last[['user_id', 'event_name', 'event_time']]\nresult",
        explanation: "```python\nlast = events.sort_values(['user_id', 'event_time', 'event_id']).drop_duplicates(subset='user_id', keep='last')\nresult = last[['user_id', 'event_name', 'event_time']]\n```\n`event_id` breaks ties when two events share a timestamp, so the answer is deterministic. The ISO text timestamps sort correctly as strings. SQL: `ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY event_time DESC, event_id DESC) = 1`.",
      },
      {
        id: 'py-13-q5', type: 'multi', concept: 'validation',
        prompt: "After cleaning a claims table `df`, which asserts are **correct checks** of what their message says? Select all.",
        choices: [
          "`assert df['claim_id'].is_unique, 'claim_id must be unique'`",
          "`assert df['status'].isin(['paid', 'pending', 'denied']).all(), 'unexpected status'`",
          "`assert df['amount'].notna().all(), 'all claims must have an amount'`",
          "`assert df['amount'] >= 0, 'amounts must be non-negative'`",
          "`assert len(df) > 0, 'no rows left after cleaning'`",
        ],
        answers: [0, 1, 2, 4],
        explanation: "`df['amount'] >= 0` is a whole Series of True/False; `assert` on a Series raises *\"The truth value of a Series is ambiguous\"*. Reduce it first: `(df['amount'] >= 0).all()`. The other four each reduce to a single True/False.",
      },
      {
        id: 'py-13-q6', type: 'python', concept: 'str-extract',
        prompt: "Count encounters by **ICD-10 chapter letter** (the first letter of `diagnosis_code`). Use `.str.extract` with a capture group. `result` = a Series indexed by letter with encounter counts.",
        starter: "import pandas as pd\nenc = pd.read_csv('encounters.csv')\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\nenc = pd.read_csv('encounters.csv')\nresult = enc['diagnosis_code'].str.extract(r'^([A-Z])', expand=False).value_counts()\nresult",
        explanation: "`enc['diagnosis_code'].str.extract(r'^([A-Z])', expand=False).value_counts()`. `^` anchors at the start and `([A-Z])` captures one capital letter. `enc['diagnosis_code'].str[0]` gives the same here, but `extract` generalizes (for example `r'(\\d{5})'` pulls a ZIP code out of a free-text address).",
      },
      {
        id: 'py-13-q7', type: 'mcq', concept: 'category-dtype',
        prompt: "Why convert `segment` to `pd.Categorical(..., categories=['Mass', 'Affluent', 'Private'], ordered=True)`?",
        choices: [
          "Sorting, comparisons like `>= 'Affluent'` and groupby output follow the business order, and it uses less memory",
          "It's required before you can groupby a text column",
          "It makes value_counts include missing values",
          "It converts the segments to numbers 1–3 that you can average",
        ],
        answer: 0,
        explanation: "Ordered categoricals carry the business order (alphabetical would be Affluent, Mass, Private) and store each value once. You can group by plain strings too. The codes are internal: averaging an ordinal label is still not meaningful.",
      },
      {
        id: 'py-13-q8', type: 'python', concept: 'to-numeric',
        prompt: "A lab-results export has `value` stored as text. Convert with `pd.to_numeric(..., errors='coerce')` and count how many **non-missing** original entries failed to parse (the original was not NaN but the converted value is NaN). `result` = that count (an int).",
        starter: "import pandas as pd\nimport numpy as np\nvalue = pd.Series(['5.4', '6.1', '<0.5', 'pending', np.nan, '7', 'H 9.8', '6.0'])\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\nimport numpy as np\nvalue = pd.Series(['5.4', '6.1', '<0.5', 'pending', np.nan, '7', 'H 9.8', '6.0'])\nnum = pd.to_numeric(value, errors='coerce')\nresult = int((value.notna() & num.isna()).sum())\nresult",
        explanation: "```python\nnum = pd.to_numeric(value, errors='coerce')\nresult = int((value.notna() & num.isna()).sum())\n```\nThree real entries failed: `'<0.5'`, `'pending'` and `'H 9.8'`. Two of them carry clinical meaning (below detection limit, flagged high), so in real work you'd handle them, not silently NaN them. That's exactly why you count coercion failures.",
      },
    ],
    takeaways: [
      'Profile first: dtypes, isna().sum(), duplicated().sum(), and look at the actual bad rows.',
      'Decide on missing values by what they mean: pending is not $0, unknown is a category, and every dropped row is counted.',
      'to_numeric(errors="coerce") and str.replace(..., regex=True) are the money-cleaning workhorses; always inspect what failed.',
      'Dedupe on the business key, sort before keep="first"/"last", and wrap the steps in a clean() function with asserts.',
    ],
    tips: [
      'Write a one-line "data notes" comment for every row you drop or value you fill; reviewers will ask.',
      'Run your clean() function on a tiny hand-made DataFrame where you know the right answer before trusting it on the real file.',
    ],
    reflection: 'A stakeholder asks why your collection rate differs from last quarter\'s deck, which used fillna(0). Explain the difference and which number is right, and why.',
  },
  // ------------------------------------------------------------------
  {
    id: 'py-14',
    title: 'Dates and time series',
    minutes: 60,
    objectives: [
      'Parse text dates with pd.to_datetime / parse_dates and use .dt accessors (year, month, day_name, to_period)',
      'Do date arithmetic with Timedelta and filter date ranges safely',
      'Aggregate over time with resample (daily, weekly, monthly) and smooth with rolling means',
      'Compute MoM and YoY changes with shift / pct_change',
      'Build signup-month cohorts and a retention rate',
    ],
    body: `
## Text dates are not dates

In the CSVs, dates are text (\`'2025-03-14'\`). Text sorts correctly in ISO format, and \`.str[:7]\` gets you a month, but you can't subtract two strings or ask for the weekday. Convert them:

\`\`\`pyrun
import pandas as pd
enc = pd.read_csv('encounters.csv', parse_dates=['encounter_date'])   # convert while reading
events = pd.read_csv('events.csv')
events['event_time'] = pd.to_datetime(events['event_time'])           # or convert afterwards
print(enc['encounter_date'].dtype, events['event_time'].dtype)
print(enc['encounter_date'].min(), '→', enc['encounter_date'].max())
\`\`\`

- \`pd.to_datetime(s, format='%Y-%m-%d')\`: give the format when you know it. It's faster and stops pandas from guessing between US \`03/04/2025\` and European day-first dates.
- \`errors='coerce'\` turns unparseable dates into **NaT** (the datetime NaN). As with numbers: count what failed.
- **pandas 3 note:** parsed datetimes default to **microsecond** resolution (\`datetime64[us]\`); pandas 2.x used nanoseconds (\`[ns]\`). It rarely matters for analysis, but you'll see both in the wild.

## The .dt accessor

Like \`.str\` for text, \`.dt\` exposes date parts for a whole column:

\`\`\`pyrun
import pandas as pd
enc = pd.read_csv('encounters.csv', parse_dates=['encounter_date'])
d = enc['encounter_date']
parts = pd.DataFrame({
    'date': d, 'year': d.dt.year, 'month': d.dt.month, 'quarter': d.dt.quarter,
    'weekday': d.dt.day_name(), 'is_weekend': d.dt.dayofweek >= 5,    # Monday = 0 … Sunday = 6
    'month_period': d.dt.to_period('M'),                               # 2025-03 as a "month" value
})
parts.head()
\`\`\`

\`to_period('M')\` is the clean way to say "the month this date falls in" (like \`DATE_TRUNC('month', d)\` in Postgres/Snowflake or \`strftime('%Y-%m', d)\` in SQLite). Grouping by it gives one row per calendar month. \`d.dt.strftime('%Y-%m')\` gives the same thing as text, handy for labels.

## Date arithmetic and Timedelta

Subtracting two datetimes gives a **Timedelta**; adding a Timedelta (or \`pd.DateOffset\`) to a date moves it:

\`\`\`pyrun
import pandas as pd
subs = pd.read_csv('subscriptions.csv', parse_dates=['start_date', 'end_date'])
subs['tenure'] = subs['end_date'] - subs['start_date']          # Timedelta (NaT while active)
subs['tenure_days'] = subs['tenure'].dt.days                     # whole days as a number
subs['renewal_check'] = subs['start_date'] + pd.Timedelta(days=30)
subs['next_year'] = subs['start_date'] + pd.DateOffset(years=1)  # calendar-aware
print('median tenure of canceled subs (days):', subs['tenure_days'].median())
subs[['start_date', 'end_date', 'tenure_days', 'renewal_check', 'next_year']].head(3)
\`\`\`

- \`.dt.days\` is whole days (truncated); \`.dt.total_seconds() / 86400\` gives fractional days when timestamps have times.
- \`pd.Timedelta(days=30)\` is exactly 30 days; \`pd.DateOffset(months=1)\` is "same day next month". "Within 30 days" (readmissions) is a Timedelta; "next month" is an offset.
- \`pd.Timestamp('today')\` exists, but don't use it in analysis: results change every day. Pin an "as of" date instead.

## Filtering date ranges

Use **\`>=\` start and \`<\` the day after the end**, exactly as in SQL. pandas accepts strings on the right side:

\`\`\`pyrun
import pandas as pd
events = pd.read_csv('events.csv', parse_dates=['event_time'])
jan = events[(events['event_time'] >= '2025-01-01') & (events['event_time'] < '2025-02-01')]
print(len(jan), jan['event_time'].min(), jan['event_time'].max())
# Trap: '<= 2025-01-31' means midnight at the START of Jan 31, so it drops that whole day's events
print(len(events[(events['event_time'] >= '2025-01-01') & (events['event_time'] <= '2025-01-31')]))
\`\`\`

\`Series.between('2025-01-01', '2025-01-31')\` has the same trap for timestamps with times.

## resample: GROUP BY time bucket

\`resample(rule)\` groups by **time buckets**, including empty buckets (a groupby by month would just skip a month with no rows). It needs a DatetimeIndex, or \`on='column'\`:

\`\`\`pyrun
import pandas as pd
enc = pd.read_csv('encounters.csv', parse_dates=['encounter_date'])
monthly = enc.resample('MS', on='encounter_date').agg(encounters=('encounter_id', 'count'),
                                                         charges=('total_charge', 'sum'))
monthly['charges_3mo_avg'] = monthly['charges'].rolling(3).mean()   # smooth the noise
monthly.head(5).round(0)
\`\`\`

| Rule | Bucket | Label |
|---|---|---|
| \`'D'\` | day | the day |
| \`'W'\` | week ending Sunday (\`'W-MON'\` etc. to change) | the week's last day |
| \`'MS'\` / \`'ME'\` | calendar month | month start / month end |
| \`'QS'\` / \`'QE'\`, \`'YS'\` / \`'YE'\` | quarter, year | start / end |

> **pandas 3 change:** the old aliases \`'M'\`, \`'Q'\` and \`'Y'\` now raise *"Invalid frequency"*. Use \`'ME'\`/\`'MS'\` etc. Many tutorials (and AI assistants) still write \`resample('M')\`.

**Rolling windows:** \`.rolling(3).mean()\` is the average of the current and previous 2 rows (the first 2 results are NaN). On a monthly series that's a 3-month moving average; on a daily series, \`rolling(7)\` is the classic 7-day average for DAU charts. \`rolling('7D', on=...)\` uses a time-based window when days might be missing.

## Period-over-period: shift, diff, pct_change

On a series sorted by time:

- \`s.shift(1)\`: last period's value on this row (SQL \`LAG(x, 1)\`)
- \`s.diff()\`: \`s - s.shift(1)\` (absolute change)
- \`s.pct_change()\`: \`s / s.shift(1) - 1\` (**MoM growth** on monthly data)
- \`s.pct_change(12)\`: vs 12 rows ago (**YoY** on monthly data, which removes seasonality)

\`\`\`pyrun
import pandas as pd
txn = pd.read_csv('transactions.csv', parse_dates=['txn_date'])
spend = txn[txn['category'] != 'Deposit'].assign(spend=lambda d: -d['amount'])
monthly = spend.resample('MS', on='txn_date')['spend'].sum().to_frame()
monthly['mom'] = monthly['spend'].pct_change()
monthly['yoy'] = monthly['spend'].pct_change(12)
monthly.tail(4).round(3)
\`\`\`

These all work by **position**, so the series must be sorted and have no missing months (\`resample\` guarantees both). For per-group changes, use \`groupby('account_id')['x'].shift()\` / \`.pct_change()\`.

## Cohorts and retention

A **cohort** is a group of users who started in the same period. Retention asks: of the users who signed up in month *m*, what share was active *k* months later?

\`\`\`pyrun
import pandas as pd
users = pd.read_csv('users.csv', parse_dates=['signup_date'])
events = pd.read_csv('events.csv', parse_dates=['event_time'])
sessions = events[events['event_name'] == 'session_start'].merge(users[['user_id', 'signup_date']], on='user_id')

# Months since signup, by calendar month (0 = signup month)
sessions['month_number'] = ((sessions['event_time'].dt.year - sessions['signup_date'].dt.year) * 12
                            + (sessions['event_time'].dt.month - sessions['signup_date'].dt.month))
sessions['cohort'] = sessions['signup_date'].dt.to_period('M')

active = sessions.groupby(['cohort', 'month_number'])['user_id'].nunique().unstack()
cohort_size = users.groupby(users['signup_date'].dt.to_period('M'))['user_id'].nunique()
retention = active.div(cohort_size, axis=0)        # divide each row by its cohort size
retention.iloc[:6, :4].round(2)
\`\`\`

The denominator is **all users who signed up** in the month (from \`users\`), not only users who had a session; otherwise inactive users disappear and retention looks better than it is. Recent cohorts have fewer months of history, so their right-hand cells are empty, not zero. The year × 12 + month formula is a robust way to count calendar months between dates.

## Common mistakes

- Doing math on text dates (\`'2025-03-01' - '2025-01-01'\` fails; \`.str\` comparisons work only for ISO format).
- \`<= '2025-01-31'\` on timestamps (drops most of the last day).
- \`pct_change()\` on unsorted data, or with missing months (compares to the wrong period).
- \`resample('M')\` in pandas 3 (use \`'ME'\` or \`'MS'\`).
- Retention denominators that only include active users.

> **Interview tip:** For "month-over-month growth" say: "aggregate to one row per month first (resample), sort, then pct_change. That's LAG in SQL." For retention, define the cohort, the activity event and the denominator **before** coding.

> **On the job:** Healthcare: monthly encounter volume and 30-day readmission windows (Timedelta). Finance: monthly spend, YoY to remove holiday seasonality, days-past-due. Product: DAU/WAU/MAU, 7-day rolling averages on dashboards, and signup-cohort retention curves.

> **AI in practice:** If an assistant gives you \`resample('M')\`, \`fillna(method='ffill')\` or \`df.append\`, its pandas knowledge predates pandas 2/3. Run it, read the error, and check the docs for the current spelling (\`'ME'\`, \`.ffill()\`, \`pd.concat\`).
`,
    resources: [
      pandasGuide('Time series / date functionality', 'Open "Time series / date functionality" (resample, offsets) and "Windowing operations" (rolling)'),
      yt('pandas time series resample rolling pct_change tutorial', 'pandas time series: resample, rolling, pct_change'),
      yt('cohort retention analysis python pandas', 'Cohort retention analysis in pandas'),
    ],
    practice: [
      {
        id: 'py-14-p1', type: 'python', concept: 'resample',
        prompt: 'Monthly encounter volume: parse `encounter_date` and count encounters per calendar month with `resample(\'MS\', on=\'encounter_date\')`. `result` = a Series indexed by month start (24 rows, Jan 2024 – Dec 2025) with counts.',
        starter: "import pandas as pd\nenc = pd.read_csv('encounters.csv')\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\nenc = pd.read_csv('encounters.csv', parse_dates=['encounter_date'])\nresult = enc.resample('MS', on='encounter_date').size()\nresult",
        hint: "Convert first (`parse_dates=['encounter_date']` or `pd.to_datetime`). Then `.resample('MS', on='encounter_date').size()`.",
        explanation: "```python\nenc = pd.read_csv('encounters.csv', parse_dates=['encounter_date'])\nresult = enc.resample('MS', on='encounter_date').size()\n```\n`'MS'` labels each bucket with the first day of the month. `'ME'` would give the same counts labeled with month-end dates (a different index, so it would not match here). SQL: `GROUP BY substr(encounter_date, 1, 7)`.",
      },
      {
        id: 'py-14-p2', type: 'python', concept: 'dt-accessor',
        prompt: 'Daily active users (DAU) for **January 2025**: among `session_start` events with `event_time` in January 2025 (`>= \'2025-01-01\'` and `< \'2025-02-01\'`), count **distinct users per day**. Group by `event_time.dt.normalize()` (midnight of each day). `result` = a Series indexed by day (only days with at least one session).',
        starter: "import pandas as pd\nevents = pd.read_csv('events.csv', parse_dates=['event_time'])\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\nevents = pd.read_csv('events.csv', parse_dates=['event_time'])\ns = events[events['event_name'] == 'session_start']\njan = s[(s['event_time'] >= '2025-01-01') & (s['event_time'] < '2025-02-01')]\nresult = jan.groupby(jan['event_time'].dt.normalize())['user_id'].nunique()\nresult",
        hint: "Filter the event name and the date range, then `groupby(df['event_time'].dt.normalize())['user_id'].nunique()`.",
        explanation: "```python\ns = events[events['event_name'] == 'session_start']\njan = s[(s['event_time'] >= '2025-01-01') & (s['event_time'] < '2025-02-01')]\nresult = jan.groupby(jan['event_time'].dt.normalize())['user_id'].nunique()\n```\n`nunique` (not `count`) because one user can start several sessions a day. `.dt.normalize()` keeps a datetime at midnight. `.dt.date` gives Python `date` objects instead, which don't play as well with resample, merges on datetime columns and plotting (and won't match this checker). SQL: `COUNT(DISTINCT user_id) … GROUP BY date(event_time)`.",
      },
      {
        id: 'py-14-p3', type: 'python', concept: 'pct-change',
        prompt: 'Month-over-month growth in card spend: exclude deposits, use `spend = -amount`, sum spend per calendar month with `resample(\'MS\', on=\'txn_date\')`, then `pct_change()`. `result` = the MoM growth Series (24 rows; the first is NaN), unrounded.',
        starter: "import pandas as pd\ntxn = pd.read_csv('transactions.csv', parse_dates=['txn_date'])\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\ntxn = pd.read_csv('transactions.csv', parse_dates=['txn_date'])\nspend = txn[txn['category'] != 'Deposit'].copy()\nspend['spend'] = -spend['amount']\nmonthly = spend.resample('MS', on='txn_date')['spend'].sum()\nresult = monthly.pct_change()\nresult",
        hint: "Build the monthly totals first (one row per month), then call `.pct_change()` on that Series.",
        explanation: "```python\nspend = txn[txn['category'] != 'Deposit'].copy()\nspend['spend'] = -spend['amount']\nmonthly = spend.resample('MS', on='txn_date')['spend'].sum()\nresult = monthly.pct_change()\n```\nSQL equivalent: `spend / LAG(spend) OVER (ORDER BY month) - 1` on a monthly CTE. Calling `pct_change()` on raw transactions would compare each transaction to the previous one, which is meaningless.",
      },
      {
        id: 'py-14-p4', type: 'python', concept: 'rolling',
        prompt: 'Smooth the monthly encounter counts: count encounters per month (`resample(\'MS\', ...)`) and take a **3-month rolling mean**. `result` = the rolling-mean Series (24 rows; the first two are NaN).',
        starter: "import pandas as pd\nenc = pd.read_csv('encounters.csv', parse_dates=['encounter_date'])\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\nenc = pd.read_csv('encounters.csv', parse_dates=['encounter_date'])\nresult = enc.resample('MS', on='encounter_date').size().rolling(3).mean()\nresult",
        hint: "`.size()` after resample, then `.rolling(3).mean()`.",
        explanation: "`enc.resample('MS', on='encounter_date').size().rolling(3).mean()`. Each value averages the current and two previous months. SQL: `AVG(n) OVER (ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)`, except that SQL returns partial averages for the first two rows where pandas returns NaN (use `rolling(3, min_periods=1)` to match SQL).",
      },
      {
        id: 'py-14-p5', type: 'python', concept: 'timedelta',
        prompt: 'Time to upgrade: for every user with an `upgrade` event, take their **first** upgrade time and subtract their `signup_date` (from `users`). Convert to **fractional days** with `.dt.total_seconds() / 86400`. `result` = the **median** number of days (a float, unrounded).',
        starter: "import pandas as pd\nevents = pd.read_csv('events.csv', parse_dates=['event_time'])\nusers = pd.read_csv('users.csv', parse_dates=['signup_date'])\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\nevents = pd.read_csv('events.csv', parse_dates=['event_time'])\nusers = pd.read_csv('users.csv', parse_dates=['signup_date'])\nfirst_up = events[events['event_name'] == 'upgrade'].groupby('user_id', as_index=False)['event_time'].min()\nfirst_up = first_up.merge(users[['user_id', 'signup_date']], on='user_id', how='left')\ndays = (first_up['event_time'] - first_up['signup_date']).dt.total_seconds() / 86400\nresult = days.median()\nresult",
        hint: "Filter upgrades → `groupby('user_id')['event_time'].min()` → merge `signup_date` → subtract → `.dt.total_seconds() / 86400` → `.median()`.",
        explanation: "```python\nfirst_up = events[events['event_name'] == 'upgrade'].groupby('user_id', as_index=False)['event_time'].min()\nfirst_up = first_up.merge(users[['user_id', 'signup_date']], on='user_id', how='left')\ndays = (first_up['event_time'] - first_up['signup_date']).dt.total_seconds() / 86400\nresult = days.median()\n```\nAbout 22.5 days. Use the median for time-to-event data: it's right-skewed. `.dt.days` would truncate to whole days and give a slightly different answer.",
      },
    ],
    quiz: [
      {
        id: 'py-14-q1', type: 'mcq', concept: 'resample',
        prompt: "An AI assistant suggests `df.resample('M', on='txn_date')['amount'].sum()`. In pandas 3 what happens?",
        choices: [
          "It raises ValueError (invalid frequency): use 'ME' (month end) or 'MS' (month start)",
          "It works and labels months by their start date",
          "It resamples by minute",
          "It silently returns daily totals",
        ],
        answer: 0,
        explanation: "The single-letter aliases `'M'`, `'Q'`, `'Y'` were deprecated in pandas 2.2 and removed in 3.0. `'ME'`/`'MS'` make the label explicit. (Minutes are `'min'`.)",
      },
      {
        id: 'py-14-q2', type: 'python', concept: 'dt-accessor',
        prompt: "How many encounters happened on a **weekend** (Saturday or Sunday)? Use `.dt.dayofweek` (Monday = 0 … Sunday = 6). `result` = the count (an int).",
        starter: "import pandas as pd\nenc = pd.read_csv('encounters.csv')\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\nenc = pd.read_csv('encounters.csv', parse_dates=['encounter_date'])\nresult = int((enc['encounter_date'].dt.dayofweek >= 5).sum())\nresult",
        explanation: "```python\nenc = pd.read_csv('encounters.csv', parse_dates=['encounter_date'])\nresult = int((enc['encounter_date'].dt.dayofweek >= 5).sum())\n```\nAlternatively `.dt.day_name().isin(['Saturday', 'Sunday'])`. Summing a True/False mask counts the Trues.",
      },
      {
        id: 'py-14-q3', type: 'python', concept: 'pct-change',
        prompt: "Year-over-year growth in total charges by month: sum `total_charge` per month (`resample('MS', on='encounter_date')`), compute `pct_change(12)` and keep only the 2025 months. `result` = a Series of 12 YoY growth rates indexed by month start (2025-01-01 … 2025-12-01), unrounded.",
        starter: "import pandas as pd\nenc = pd.read_csv('encounters.csv', parse_dates=['encounter_date'])\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\nenc = pd.read_csv('encounters.csv', parse_dates=['encounter_date'])\nmonthly = enc.resample('MS', on='encounter_date')['total_charge'].sum()\nresult = monthly.pct_change(12).loc['2025']\nresult",
        explanation: "```python\nmonthly = enc.resample('MS', on='encounter_date')['total_charge'].sum()\nresult = monthly.pct_change(12).loc['2025']\n```\n`pct_change(12)` compares each month with the same month a year earlier (12 rows back). `.loc['2025']` uses partial-string indexing on a DatetimeIndex (`.tail(12)` or `.dropna()` work too). SQL: `LAG(charges, 12) OVER (ORDER BY month)`.",
      },
      {
        id: 'py-14-q4', type: 'mcq', concept: 'date-filter',
        prompt: "`event_time` is a datetime with times (e.g. `2025-01-31 14:05`). Which filter returns **all** January 2025 events?",
        choices: [
          "`(df['event_time'] >= '2025-01-01') & (df['event_time'] < '2025-02-01')`",
          "`df['event_time'].between('2025-01-01', '2025-01-31')`",
          "`(df['event_time'] >= '2025-01-01') & (df['event_time'] <= '2025-01-31')`",
          "`df['event_time'] == '2025-01'`",
        ],
        answer: 0,
        explanation: "The string `'2025-01-31'` means midnight at the start of Jan 31, so both `between` and `<=` miss nearly all of Jan 31. A half-open range (`>=` first day, `<` first day of next month) is always right. `df['event_time'].dt.to_period('M') == '2025-01'` also works.",
      },
      {
        id: 'py-14-q5', type: 'python', concept: 'cohort-retention',
        prompt: "Month-1 retention by signup cohort. For each user, the cohort is `signup_date.dt.to_period('M')`. A user is **retained in month 1** if they have at least one `session_start` in the calendar month right after their signup month (months between = `(event year − signup year) × 12 + (event month − signup month)` equals 1). `result` = a Series indexed by cohort (12 Periods, 2025-01 … 2025-12) with the share of **all** users in that cohort who were retained (unrounded).",
        starter: "import pandas as pd\nusers = pd.read_csv('users.csv', parse_dates=['signup_date'])\nevents = pd.read_csv('events.csv', parse_dates=['event_time'])\n\nresult = None  # your code here\nresult",
        solution: "import pandas as pd\nusers = pd.read_csv('users.csv', parse_dates=['signup_date'])\nevents = pd.read_csv('events.csv', parse_dates=['event_time'])\ns = events[events['event_name'] == 'session_start'].merge(users[['user_id', 'signup_date']], on='user_id')\ns['month_number'] = (s['event_time'].dt.year - s['signup_date'].dt.year) * 12 + (s['event_time'].dt.month - s['signup_date'].dt.month)\nretained_ids = s.loc[s['month_number'] == 1, 'user_id'].unique()\nusers['retained_m1'] = users['user_id'].isin(retained_ids)\nresult = users.groupby(users['signup_date'].dt.to_period('M'))['retained_m1'].mean()\nresult",
        explanation: "```python\ns = events[events['event_name'] == 'session_start'].merge(users[['user_id', 'signup_date']], on='user_id')\ns['month_number'] = (s['event_time'].dt.year - s['signup_date'].dt.year) * 12 + (s['event_time'].dt.month - s['signup_date'].dt.month)\nretained_ids = s.loc[s['month_number'] == 1, 'user_id'].unique()\nusers['retained_m1'] = users['user_id'].isin(retained_ids)\nresult = users.groupby(users['signup_date'].dt.to_period('M'))['retained_m1'].mean()\n```\nThe flag lives on `users`, so users with **no** sessions count as not retained (the honest denominator). Taking `nunique()` of retained users divided by cohort size gives the same numbers.",
      },
      {
        id: 'py-14-q6', type: 'mcq', concept: 'timedelta',
        prompt: "`delta = pd.Timestamp('2025-03-02 18:00') - pd.Timestamp('2025-03-01 09:00')`. What are `delta.days` and `delta.total_seconds() / 86400`?",
        choices: ["1 and 1.375", "2 and 1.375", "1 and 1.0", "1.375 and 1.375"],
        answer: 0,
        explanation: "The difference is 1 day 9 hours. `.days` is the whole-day component (1); `total_seconds() / 86400` is the exact fractional days (33 h / 24 = 1.375). Pick the one your metric's definition calls for and say which.",
      },
      {
        id: 'py-14-q7', type: 'multi', concept: 'shift',
        prompt: "`m` is a monthly revenue Series sorted by month with no gaps. Select **all** true statements.",
        choices: [
          "`m.shift(1)` puts last month's value on each row (like SQL `LAG`)",
          "`m.pct_change()` equals `m / m.shift(1) - 1`",
          "`m.diff()` equals `m - m.shift(1)`",
          "`m.pct_change(12)` is year-over-year growth",
          "`m.shift(-1)` is last month's value",
        ],
        answers: [0, 1, 2, 3],
        explanation: "`shift(-1)` pulls the **next** row's value up (like `LEAD`). The others are exact identities. They all work by position, which is why the series must be sorted and gap-free (resample handles both).",
      },
    ],
    takeaways: [
      'Convert text dates with parse_dates / pd.to_datetime (give a format), then use .dt for parts and to_period("M") for months.',
      'Filter ranges as >= start and < next period; Timedelta for fixed windows, DateOffset for calendar moves.',
      'resample = GROUP BY time bucket (use "MS"/"ME" in pandas 3); rolling smooths; shift/diff/pct_change = LAG-based changes.',
      'Retention = active users in month k ÷ all users in the cohort; define cohort, activity and denominator first.',
    ],
    tips: [
      'Always aggregate to one row per period before pct_change or rolling, and check there are no missing periods.',
      'Pin an "as of" date for any recency or tenure metric so results don\'t change every day you rerun.',
    ],
    reflection: 'Walk through how you would build a monthly signup-cohort retention table from users and events, naming the denominator and why recent cohorts have empty cells.',
  },
  // ------------------------------------------------------------------
  {
    id: 'py-15',
    title: 'SQL from Python',
    minutes: 45,
    objectives: [
      'Connect to a database with sqlite3 and load query results with pd.read_sql_query',
      'Pass user input safely with query parameters (and explain SQL injection)',
      'Write results back to a scratch table with to_sql',
      'Decide which work belongs in SQL and which in pandas',
      'Build a small query → transform → summary pipeline',
    ],
    body: `
## Why run SQL from Python?

On the job, data lives in a database (Postgres, SQL Server, Snowflake, BigQuery…), not in CSVs. The usual analyst workflow is: **SQL to fetch and shrink the data, pandas to reshape, model and chart it**. You already know SQL from the SQL track; this lesson is the glue.

Your working folder has \`academy.db\`, a SQLite file with the same nine tables you used in the SQL track.

## Connect and query

\`\`\`pyrun
import sqlite3
import pandas as pd

con = sqlite3.connect('academy.db')       # opens (or creates!) the file
df = pd.read_sql_query("""
    SELECT encounter_type,
           COUNT(*)                 AS encounters,
           ROUND(AVG(total_charge), 2) AS avg_charge
    FROM encounters
    GROUP BY encounter_type
    ORDER BY encounters DESC
""", con)
con.close()
df
\`\`\`

- \`sqlite3\` is in Python's standard library. For other databases you'd use a driver (\`psycopg\` for Postgres, \`pyodbc\` for SQL Server, \`snowflake-connector-python\`) usually through **SQLAlchemy**: \`engine = create_engine(url)\` and then \`pd.read_sql_query(sql, engine)\`. The pandas side is identical.
- Triple-quoted strings (\`"""…"""\`) keep multi-line SQL readable.
- \`sqlite3.connect\` on a misspelled path silently **creates a new empty database**, and then your query fails with *"no such table"*. Check the path first if you see that error.
- \`pd.read_sql_query(..., parse_dates=['encounter_date'])\` converts date columns on the way in.
- Close connections when done (\`con.close()\`). Careful: \`with sqlite3.connect(...) as con:\` commits or rolls back a transaction at the end but does **not** close the connection.

## Parameters: never build SQL with f-strings

Say a dashboard lets the user pick an insurance type. The tempting code:

\`\`\`python
ins = input('Insurance type: ')
sql = f"SELECT * FROM patients WHERE insurance_type = '{ins}'"     # DON'T
\`\`\`

If someone types \`x' OR '1'='1\`, the query becomes \`… WHERE insurance_type = 'x' OR '1'='1'\` and returns **every patient**. With a \`'; DROP TABLE …\` payload it could do worse. That's **SQL injection**, one of the most common security holes, and in healthcare or finance it means a data breach. It also breaks on honest input like \`O'Brien\`.

Instead, use **placeholders** and pass the values separately. The driver sends them as data, never as SQL:

\`\`\`pyrun
import sqlite3
import pandas as pd

con = sqlite3.connect('academy.db')
ins = "x' OR '1'='1"                       # a malicious value is now just a strange string
attack = pd.read_sql_query('SELECT COUNT(*) AS n FROM patients WHERE insurance_type = ?', con, params=(ins,))
safe = pd.read_sql_query(
    'SELECT COUNT(*) AS n FROM encounters WHERE encounter_type = ? AND encounter_date >= ?',
    con, params=('Inpatient', '2025-01-01'))
con.close()
print('rows matched by the injection attempt:', attack['n'].iloc[0])
safe
\`\`\`

- \`params\` is a tuple/list in placeholder order. A one-item tuple needs the trailing comma: \`(ins,)\`.
- Placeholder style depends on the driver: \`?\` for sqlite3 and pyodbc, \`%s\` for psycopg, \`:name\` with SQLAlchemy \`text()\` (and sqlite3 also accepts \`:name\` with a dict).
- Placeholders replace **values only**. Table and column names can't be parameters; if those must vary, choose from a fixed allow-list in code.

**IN lists:** build one \`?\` per value and pass the list:

\`\`\`python
cats = ['Dining', 'Travel', 'Groceries']
marks = ', '.join(['?'] * len(cats))                     # '?, ?, ?': only placeholders go in the string
sql = f'SELECT category, SUM(-amount) AS spend FROM transactions WHERE category IN ({marks}) GROUP BY category'
df = pd.read_sql_query(sql, con, params=cats)
\`\`\`

The f-string there is safe because it only inserts question marks you generated; the values still travel as parameters.

## Write results back: to_sql

\`\`\`pyrun
import sqlite3
import pandas as pd

con = sqlite3.connect('academy.db')
enc = pd.read_sql_query('SELECT provider_id, total_charge, paid_amount FROM encounters', con)
summary = (enc.groupby('provider_id')
              .agg(encounters=('total_charge', 'size'), charges=('total_charge', 'sum'))
              .reset_index())
n = summary.to_sql('scratch_provider_summary', con, if_exists='replace', index=False)
check = pd.read_sql_query('SELECT COUNT(*) AS n FROM scratch_provider_summary', con)
con.close()
print('rows written:', n)
check
\`\`\`

- \`if_exists='fail'\` (default) raises if the table exists; \`'replace'\` drops and recreates it; \`'append'\` adds rows (rerunning a script with append **duplicates data**).
- \`index=False\` unless you want the index stored as a column.
- Write to a **scratch/sandbox schema** you own, with a clear prefix. Never overwrite production tables from a notebook. (Here, keep the nine practice tables intact: your later exercises use them.)

## SQL or pandas?

| Do it in **SQL** (the database) | Do it in **pandas** |
|---|---|
| Filtering rows and choosing columns (\`WHERE\`, \`SELECT\`) | Reshaping for reports (\`pivot_table\`, \`melt\`) |
| Joins and aggregations over big tables | Statistics, models, plots |
| Anything that turns millions of rows into thousands | Iterative exploration of an already-small result |
| Logic that must match the official dashboard (reuse the team's SQL) | Steps SQL makes painful (complex string parsing, row-wise Python logic) |

**Push filtering and aggregation down to the database.** \`pd.read_sql_query('SELECT * FROM events', con)\` on a 2-billion-row table will exhaust your laptop's memory; \`SELECT date(event_time) AS day, COUNT(DISTINCT user_id) … GROUP BY day\` returns 365 rows. Databases are built for exactly this, and it's cheaper on cloud warehouses that bill by data scanned.

## A mini pipeline: query → transform → summary

\`\`\`pyrun
import sqlite3
import pandas as pd

con = sqlite3.connect('academy.db')
# 1) SQL: join + aggregate in the database (one row per customer per month)
monthly = pd.read_sql_query("""
    SELECT c.segment, a.customer_id, substr(t.txn_date, 1, 7) AS month, SUM(-t.amount) AS spend
    FROM transactions t
    JOIN accounts a  ON a.account_id = t.account_id
    JOIN customers c ON c.customer_id = a.customer_id
    WHERE t.category <> 'Deposit' AND t.txn_date >= ?
    GROUP BY c.segment, a.customer_id, month
""", con, params=('2025-01-01',))
con.close()

# 2) pandas: per-customer averages, then a segment summary with percentiles
per_cust = monthly.groupby(['segment', 'customer_id'])['spend'].mean().reset_index()
summary = per_cust.groupby('segment')['spend'].describe()[['count', '25%', '50%', '75%']]
summary.round(0)
\`\`\`

SQL shrank 6,000 transactions to customer-months; pandas did the part SQL is clumsy at (percentiles by group with one call). In a real job the last step is often \`to_sql\` into a reporting table or a chart.

## Common mistakes

- f-strings or \`+\` to put values into SQL (injection, and breaks on quotes).
- \`params=('Inpatient')\` without the comma: that's a string, not a tuple, and it fails ("Incorrect number of bindings").
- \`SELECT *\` of a huge table, then filtering in pandas.
- \`to_sql(..., if_exists='append')\` in a script you rerun.
- Hard-coding passwords in notebooks. Use environment variables or your company's secrets manager, and never commit credentials to Git.

> **Interview tip:** "How would you get this data into Python?" Answer: a parameterized query through the company's driver/SQLAlchemy, with filtering and aggregation in SQL, then pandas for the analysis. Mentioning SQL injection and pushing work to the database signals production awareness.

> **On the job:** Healthcare analysts often query a SQL Server or Epic Clarity/Caboodle reporting database; finance teams use SQL Server, Oracle or Snowflake; product teams use BigQuery, Snowflake or Databricks. The Python side (\`read_sql_query\` + params) barely changes.

> **AI in practice:** Assistants frequently write f-string SQL (\`f"... WHERE id = {user_id}"\`). Rewrite it with placeholders every time, even for "internal" scripts: they get reused.
`,
    resources: [
      { title: 'Python docs: sqlite3 (DB-API 2.0 interface for SQLite)', url: 'https://docs.python.org/3/library/sqlite3.html', kind: 'docs' as const, note: 'See "How to use placeholders to bind values in SQL queries"' },
      pandasGuide('IO tools: SQL queries', 'Open "IO tools (text, CSV, HDF5, …)" and jump to the "SQL queries" section (read_sql_query, to_sql)'),
      yt('pandas read_sql_query sqlite3 tutorial parameters SQL injection', 'pandas + SQL: read_sql_query and parameters'),
    ],
    practice: [
      {
        id: 'py-15-p1', type: 'python', concept: 'read-sql',
        prompt: "Connect to `academy.db` and use `pd.read_sql_query` to return, for each `specialty` in `providers`, the number of providers, with columns `specialty`, `n_providers`, ordered by `specialty`. `result` = the DataFrame (8 rows).",
        starter: "import sqlite3\nimport pandas as pd\ncon = sqlite3.connect('academy.db')\n\nresult = None  # your code here\ncon.close()\nresult",
        solution: "import sqlite3\nimport pandas as pd\ncon = sqlite3.connect('academy.db')\nresult = pd.read_sql_query('SELECT specialty, COUNT(*) AS n_providers FROM providers GROUP BY specialty ORDER BY specialty', con)\ncon.close()\nresult",
        orderMatters: true,
        hint: "Write the SQL you'd write in the SQL track, as a string, and pass it with `con` to `pd.read_sql_query`.",
        explanation: "```python\nresult = pd.read_sql_query('SELECT specialty, COUNT(*) AS n_providers FROM providers GROUP BY specialty ORDER BY specialty', con)\n```\nThe result is a normal DataFrame with the SQL aliases as column names. The aggregation ran inside SQLite; only 8 rows came back to Python.",
      },
      {
        id: 'py-15-p2', type: 'python', concept: 'sql-params',
        prompt: "The variables `start` and `end` hold a date range chosen by a user. With **placeholders** (`?`) and `params=`, query the total card **spend** (`SUM(-amount)`, excluding `'Deposit'`) for transactions with `txn_date >= start` and `txn_date < end`. `result` = the total as a float.",
        starter: "import sqlite3\nimport pandas as pd\nstart, end = '2025-04-01', '2025-07-01'\ncon = sqlite3.connect('academy.db')\n\nresult = None  # your code here\ncon.close()\nresult",
        solution: "import sqlite3\nimport pandas as pd\nstart, end = '2025-04-01', '2025-07-01'\ncon = sqlite3.connect('academy.db')\nsql = \"SELECT SUM(-amount) AS spend FROM transactions WHERE category <> 'Deposit' AND txn_date >= ? AND txn_date < ?\"\nresult = float(pd.read_sql_query(sql, con, params=(start, end))['spend'].iloc[0])\ncon.close()\nresult",
        hint: "Two `?` in the SQL, and `params=(start, end)` in the same order. Get the single value with `['spend'].iloc[0]`.",
        explanation: "```python\nsql = \"SELECT SUM(-amount) AS spend FROM transactions WHERE category <> 'Deposit' AND txn_date >= ? AND txn_date < ?\"\nresult = float(pd.read_sql_query(sql, con, params=(start, end))['spend'].iloc[0])\n```\nThe ISO text dates compare correctly in SQLite. Even though these dates came from your own code, using parameters is a habit: the same function will later receive values from a form or another system.",
      },
      {
        id: 'py-15-p3', type: 'python', concept: 'sql-params',
        prompt: "`cats` is a list of categories picked in a dashboard. Build one `?` placeholder per item and query spend per category (`SUM(-amount)` as `spend`) for those categories only, with columns `category`, `spend`. `result` = the DataFrame (3 rows).",
        starter: "import sqlite3\nimport pandas as pd\ncats = ['Dining', 'Travel', 'Groceries']\ncon = sqlite3.connect('academy.db')\n\nresult = None  # your code here\ncon.close()\nresult",
        solution: "import sqlite3\nimport pandas as pd\ncats = ['Dining', 'Travel', 'Groceries']\ncon = sqlite3.connect('academy.db')\nmarks = ', '.join(['?'] * len(cats))\nsql = f'SELECT category, SUM(-amount) AS spend FROM transactions WHERE category IN ({marks}) GROUP BY category'\nresult = pd.read_sql_query(sql, con, params=cats)\ncon.close()\nresult",
        hint: "`marks = ', '.join(['?'] * len(cats))` gives `'?, ?, ?'`. Put it inside `IN (...)` and pass `params=cats`.",
        explanation: "```python\nmarks = ', '.join(['?'] * len(cats))\nsql = f'SELECT category, SUM(-amount) AS spend FROM transactions WHERE category IN ({marks}) GROUP BY category'\nresult = pd.read_sql_query(sql, con, params=cats)\n```\nThe f-string inserts only question marks you generated, so it can't be injected; the category values still go through `params`. This scales to any list length.",
      },
      {
        id: 'py-15-p4', type: 'python', concept: 'sql-pipeline',
        prompt: "Mini pipeline. **SQL:** join `users` to `events` and count `session_start` events per user, returning `device` and `sessions` for **every** user (users with no sessions must appear with 0: use a LEFT JOIN with the event filter in the ON clause, and `COUNT(e.event_id)`). **pandas:** compute the **mean and median** sessions per `device` with `.agg(['mean', 'median'])`. `result` = a DataFrame indexed by `device` with columns `mean`, `median` (3 rows, unrounded).",
        starter: "import sqlite3\nimport pandas as pd\ncon = sqlite3.connect('academy.db')\n\nresult = None  # your code here\ncon.close()\nresult",
        solution: "import sqlite3\nimport pandas as pd\ncon = sqlite3.connect('academy.db')\nper_user = pd.read_sql_query(\"\"\"\n    SELECT u.user_id, u.device, COUNT(e.event_id) AS sessions\n    FROM users u\n    LEFT JOIN events e ON e.user_id = u.user_id AND e.event_name = 'session_start'\n    GROUP BY u.user_id, u.device\n\"\"\", con)\ncon.close()\nresult = per_user.groupby('device')['sessions'].agg(['mean', 'median'])\nresult",
        hint: "Putting `e.event_name = 'session_start'` in the WHERE clause would turn the LEFT JOIN into an inner join and drop zero-session users.",
        explanation: "```python\nper_user = pd.read_sql_query(\"\"\"\n    SELECT u.user_id, u.device, COUNT(e.event_id) AS sessions\n    FROM users u\n    LEFT JOIN events e ON e.user_id = u.user_id AND e.event_name = 'session_start'\n    GROUP BY u.user_id, u.device\n\"\"\", con)\nresult = per_user.groupby('device')['sessions'].agg(['mean', 'median'])\n```\nSQL does the heavy join and count (20,000 events → 1,500 rows); pandas adds the median, which SQLite has no built-in function for. Including zero-session users pulls the means down a lot: they're real, unengaged users, and an inner join would hide them.",
      },
      {
        id: 'py-15-p5', type: 'python', concept: 'to-sql',
        prompt: "Write a summary back to the database. Compute encounters per `encounter_type` in pandas (columns `encounter_type`, `encounters`), save it with `to_sql` as the table **`scratch_type_volume`** (`if_exists='replace'`, `index=False`), then read it back with `SELECT * FROM scratch_type_volume ORDER BY encounter_type`. `result` = the DataFrame you read back.",
        starter: "import sqlite3\nimport pandas as pd\ncon = sqlite3.connect('academy.db')\nenc = pd.read_sql_query('SELECT encounter_id, encounter_type FROM encounters', con)\n\nresult = None  # your code here\ncon.close()\nresult",
        solution: "import sqlite3\nimport pandas as pd\ncon = sqlite3.connect('academy.db')\nenc = pd.read_sql_query('SELECT encounter_id, encounter_type FROM encounters', con)\nvol = enc.groupby('encounter_type').size().reset_index(name='encounters')\nvol.to_sql('scratch_type_volume', con, if_exists='replace', index=False)\nresult = pd.read_sql_query('SELECT * FROM scratch_type_volume ORDER BY encounter_type', con)\ncon.close()\nresult",
        check: "import sqlite3 as _sq\nimport pandas as _pd\n_c = _sq.connect('academy.db')\n_cols = _pd.read_sql_query('PRAGMA table_info(scratch_type_volume)', _c)['name'].tolist()\n_n = _pd.read_sql_query('SELECT COUNT(*) AS n FROM encounters', _c)['n'].iloc[0]\n_c.close()\nassert _cols == ['encounter_type', 'encounters'], f'scratch_type_volume should have exactly the columns encounter_type, encounters (use index=False); found {_cols}'\nassert _n == 3000, 'The encounters table was modified: only write to scratch_ tables'",
        hint: "`groupby(...).size().reset_index(name='encounters')`, then `.to_sql('scratch_type_volume', con, if_exists='replace', index=False)`.",
        explanation: "```python\nvol = enc.groupby('encounter_type').size().reset_index(name='encounters')\nvol.to_sql('scratch_type_volume', con, if_exists='replace', index=False)\nresult = pd.read_sql_query('SELECT * FROM scratch_type_volume ORDER BY encounter_type', con)\n```\nReading back what you wrote is a cheap verification step. Without `index=False`, the table would get an extra `index` column.",
      },
    ],
    quiz: [
      {
        id: 'py-15-q1', type: 'mcq', concept: 'sql-injection',
        prompt: "`member_id` comes from a web form. Which line is safe?",
        choices: [
          "`pd.read_sql_query('SELECT * FROM claims WHERE member_id = ?', con, params=(member_id,))`",
          "`pd.read_sql_query(f\"SELECT * FROM claims WHERE member_id = '{member_id}'\", con)`",
          "`pd.read_sql_query(\"SELECT * FROM claims WHERE member_id = '\" + member_id + \"'\", con)`",
          "`pd.read_sql_query(\"SELECT * FROM claims WHERE member_id = '%s'\" % member_id, con)`",
        ],
        answer: 0,
        explanation: "Only the placeholder version sends the value separately from the SQL text. The f-string, concatenation and `%` formatting all paste user input into the SQL, so input like `x' OR '1'='1` changes the query (SQL injection).",
      },
      {
        id: 'py-15-q2', type: 'python', concept: 'sql-params',
        prompt: "`provider` and `since` are inputs. With placeholders, count encounters for that `provider_id` with `encounter_date >= since`. `result` = the count as an int.",
        starter: "import sqlite3\nimport pandas as pd\nprovider, since = 7, '2025-01-01'\ncon = sqlite3.connect('academy.db')\n\nresult = None  # your code here\ncon.close()\nresult",
        solution: "import sqlite3\nimport pandas as pd\nprovider, since = 7, '2025-01-01'\ncon = sqlite3.connect('academy.db')\nq = 'SELECT COUNT(*) AS n FROM encounters WHERE provider_id = ? AND encounter_date >= ?'\nresult = int(pd.read_sql_query(q, con, params=(provider, since))['n'].iloc[0])\ncon.close()\nresult",
        explanation: "```python\nq = 'SELECT COUNT(*) AS n FROM encounters WHERE provider_id = ? AND encounter_date >= ?'\nresult = int(pd.read_sql_query(q, con, params=(provider, since))['n'].iloc[0])\n```\nParameters keep their Python types (the int 7 is bound as an integer), so you don't fiddle with quotes either.",
      },
      {
        id: 'py-15-q3', type: 'mcq', concept: 'sql-vs-pandas',
        prompt: "The `events` table in your company's warehouse has 3 billion rows. You need daily active users for the last 90 days, charted in Python. Best approach?",
        choices: [
          "Aggregate in SQL (`COUNT(DISTINCT user_id) … WHERE event_time >= ? GROUP BY day`) and load the ~90 rows into pandas",
          "`pd.read_sql_query('SELECT * FROM events', con)`, then filter and group in pandas",
          "Export the table to CSV and open it in Excel",
          "Load the last 90 days of raw events and use `drop_duplicates` to count users",
        ],
        answer: 0,
        explanation: "Push filtering and aggregation down to the database: it's built for it, and you transfer 90 rows instead of billions. Loading raw rows into pandas runs out of memory (and costs money on warehouses that bill by data scanned).",
      },
      {
        id: 'py-15-q4', type: 'python', concept: 'sql-pipeline',
        prompt: "Query `transactions` for **non-deposit** rows, returning `month` (`substr(txn_date, 1, 7)`) and `is_fraud`. Then, in pandas, compute the **fraud rate per month** (mean of `is_fraud`). `result` = a Series indexed by month text (`'2024-01'` …, 24 rows), unrounded.",
        starter: "import sqlite3\nimport pandas as pd\ncon = sqlite3.connect('academy.db')\n\nresult = None  # your code here\ncon.close()\nresult",
        solution: "import sqlite3\nimport pandas as pd\ncon = sqlite3.connect('academy.db')\ndf = pd.read_sql_query(\"SELECT substr(txn_date, 1, 7) AS month, is_fraud FROM transactions WHERE category <> 'Deposit'\", con)\ncon.close()\nresult = df.groupby('month')['is_fraud'].mean()\nresult",
        explanation: "```python\ndf = pd.read_sql_query(\"SELECT substr(txn_date, 1, 7) AS month, is_fraud FROM transactions WHERE category <> 'Deposit'\", con)\nresult = df.groupby('month')['is_fraud'].mean()\n```\nYou could do the whole thing in SQL (`AVG(is_fraud) … GROUP BY month`), which is better on big data. Splitting it like this is fine when the transferred data is small, and it's the shape of most notebooks: filter in SQL, analyze in pandas.",
      },
      {
        id: 'py-15-q5', type: 'multi', concept: 'to-sql',
        prompt: "About `df.to_sql('scratch_summary', con, ...)`, select **all** true statements.",
        choices: [
          "`if_exists='replace'` drops and recreates the table",
          "Rerunning a script that uses `if_exists='append'` adds the rows again (duplicates)",
          "With the default `index=True`, the DataFrame index is written as an extra column",
          "The default `if_exists='fail'` raises an error if the table already exists",
          "`to_sql` automatically de-duplicates rows that already exist in the table",
        ],
        answers: [0, 1, 2, 3],
        explanation: "`to_sql` doesn't know your keys, so it never de-duplicates. For idempotent scripts use `'replace'` on scratch tables, or delete the period you're reloading before appending.",
      },
      {
        id: 'py-15-q6', type: 'mcq', concept: 'sql-params',
        prompt: "`pd.read_sql_query('SELECT * FROM patients WHERE state = ?', con, params=('IL'))` raises *\"Incorrect number of bindings supplied\"*. Why?",
        choices: [
          "`('IL')` is just the string 'IL' (2 characters = 2 bindings); a one-item tuple needs a comma: `('IL',)`",
          "sqlite3 does not support the `?` placeholder",
          "State codes must be passed in lowercase",
          "params must always be a dict",
        ],
        answer: 0,
        explanation: "Parentheses alone don't make a tuple; the comma does. A string is a sequence of characters, so the driver sees two values for one `?`. `params=['IL']` also works.",
      },
      {
        id: 'py-15-q7', type: 'python', concept: 'read-sql',
        prompt: "Average subscription length for **canceled** subscriptions: query `subscriptions` (status `'canceled'`) with `parse_dates=['start_date', 'end_date']`, compute `(end_date - start_date).dt.days`, and take the mean **per plan**. `result` = a Series indexed by `plan` (Pro, Team), unrounded.",
        starter: "import sqlite3\nimport pandas as pd\ncon = sqlite3.connect('academy.db')\n\nresult = None  # your code here\ncon.close()\nresult",
        solution: "import sqlite3\nimport pandas as pd\ncon = sqlite3.connect('academy.db')\nsubs = pd.read_sql_query(\"SELECT plan, start_date, end_date FROM subscriptions WHERE status = ?\", con, params=('canceled',), parse_dates=['start_date', 'end_date'])\ncon.close()\nsubs['days'] = (subs['end_date'] - subs['start_date']).dt.days\nresult = subs.groupby('plan')['days'].mean()\nresult",
        explanation: "```python\nsubs = pd.read_sql_query(\"SELECT plan, start_date, end_date FROM subscriptions WHERE status = ?\", con, params=('canceled',), parse_dates=['start_date', 'end_date'])\nsubs['days'] = (subs['end_date'] - subs['start_date']).dt.days\nresult = subs.groupby('plan')['days'].mean()\n```\nSQLite stores dates as text, so `parse_dates` is what turns them into datetimes. (In SQL you could use `julianday(end_date) - julianday(start_date)`.) Note this is the tenure of churned subscriptions only, not expected lifetime, because active subscriptions are excluded (survivorship).",
      },
    ],
    takeaways: [
      'sqlite3.connect + pd.read_sql_query(sql, con, params=...) is the pattern; other databases only change the connection (usually SQLAlchemy).',
      'Never paste values into SQL with f-strings: use placeholders (? for sqlite3) for every user-supplied value.',
      'to_sql writes results back: index=False, if_exists="replace" for scratch tables, and beware "append" on reruns.',
      'Filter and aggregate in the database; use pandas for reshaping, statistics and charts on the smaller result.',
    ],
    tips: [
      'Keep long SQL in triple-quoted strings (or .sql files) and test it in your SQL editor first, then paste it into Python.',
      'Store connection strings and passwords in environment variables, never in a notebook you might share or commit.',
    ],
    reflection: 'Explain SQL injection to a non-technical manager using a "search patients by insurance" example, and how parameters prevent it.',
  },
];
