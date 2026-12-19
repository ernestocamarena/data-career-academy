import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });

// Shared SQL fragment for the case study: 2025 spending rows (amount < 0, category is not Deposit).
const SPEND_2025 = "category <> 'Deposit' AND txn_date >= '2025-01-01' AND txn_date < '2026-01-01'";
const SPEND_2025_T = "t.category <> 'Deposit' AND t.txn_date >= '2025-01-01' AND t.txn_date < '2026-01-01'";

export const excelAnalysisLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'excel-6',
    title: 'Excel Tables and structured references',
    minutes: 45,
    downloads: ['encounters', 'providers'],
    objectives: [
      'Turn a range into an Excel Table with Ctrl+T and give it a meaningful name',
      'Write calculated columns and formulas with structured references like [@total_charge]',
      'Use the Total Row and slicers to summarize filtered data',
      'Explain why Tables beat plain ranges for analysis that gets refreshed',
    ],
    body: `
## Why Tables?

A plain range is just cells. An **Excel Table** is a named, structured object, which is the closest thing Excel has to a database table:

| Plain range | Excel Table |
|---|---|
| Formulas use \`A2:A3001\`, which break when rows are added | Formulas use \`tblEncounters[total_charge]\`, which **grow automatically** |
| You copy formulas down by hand | **Calculated columns** fill the whole column instantly |
| Filters, banding and totals are set up manually | Filter buttons, banded rows and a **Total Row** come built in |
| Pivots and charts point at a fixed address | Pivots and charts point at the table name and pick up new rows on refresh |

In real jobs, the data you analyze gets **replaced every week or month**. Tables are what make a workbook "refreshable" instead of rebuilt by hand.

## Create one: Ctrl+T

1. Open **encounters.csv**. Click any cell in the data.
2. Press **Ctrl+T** (or **Insert → Table**). Check **My table has headers** → OK.
3. On the **Table Design** tab, in the **Table Name** box (far left), type \`tblEncounters\` and press Enter.

> **Tip:** Name every table with a prefix like \`tbl\`. When you type \`=tbl\` in a formula, Excel lists all your tables, and your formulas read like sentences.

Use **Ctrl+A** inside a table to select its data, and **Ctrl+Space** to select a whole column of the table.

## Structured references

Inside a table you refer to **columns by name**:

| You write | It means |
|---|---|
| \`tblEncounters[total_charge]\` | the entire total_charge column (data rows only) |
| \`[@total_charge]\` | total_charge **in this same row** (use it in calculated columns) |
| \`tblEncounters[#Headers]\` | the header row |
| \`tblEncounters[[#Totals],[total_charge]]\` | the Total Row cell for total_charge |

You don't type these by hand: click a cell or select a column while building the formula and Excel writes the reference for you.

### Calculated columns

Type a header in the first empty column to the right (e.g. \`balance_due\`). In the first data cell type:

\`\`\`
=[@total_charge]-[@paid_amount]
\`\`\`

Press Enter. The formula **fills all 3,000 rows automatically**, and new rows inherit it. Note that a blank \`paid_amount\` is treated as 0 in arithmetic, so a pending claim shows the full charge as due, which is what we want here.

### Formulas outside the table

The SUMIFS/COUNTIFS you learned last module become self-documenting:

\`\`\`
=SUMIFS(tblEncounters[total_charge], tblEncounters[encounter_type], "Emergency")
=AVERAGEIFS(tblEncounters[paid_amount], tblEncounters[diagnosis], "Pneumonia")
\`\`\`

Compare that with \`=SUMIFS(H2:H3001, E2:E3001, "Emergency")\`. Which one would a coworker understand?

## The Total Row

**Table Design → Total Row** (or **Ctrl+Shift+T**) adds a row under the table. Click any cell in it and pick **Sum, Average, Count, Max…** from the drop-down.

The Total Row uses \`SUBTOTAL\` (e.g. \`SUBTOTAL(109, …)\` for Sum), which **ignores rows hidden by a filter**. Filter to Inpatient and the totals show Inpatient only. That makes it a quick "what-if" tool.

## Slicers on tables

**Table Design → Insert Slicer** → tick \`diagnosis\` and \`encounter_type\`. Slicers are big clickable filter buttons:

- click one button to filter; **Ctrl+click** to choose several
- the funnel-with-X icon clears the slicer
- the Total Row updates as you click

Slicers are a mini dashboard and the same idea you'll use constantly in Power BI.

## SQL ↔ Excel

| SQL | Excel Table |
|---|---|
| table name | Table Name (\`tblEncounters\`) |
| \`SELECT …, total_charge - paid_amount AS balance_due\` | calculated column \`=[@total_charge]-[@paid_amount]\` |
| \`WHERE encounter_type = 'Inpatient'\` | filter button or slicer |
| \`SELECT AVG(length_of_stay) … WHERE …\` | Total Row → Average, with a filter applied |

One difference: in SQL, \`total_charge - NULL\` is NULL. In Excel, a blank cell in arithmetic counts as **0**.
`,
    resources: [
      { title: 'Microsoft Support: Overview of Excel tables', url: 'https://support.microsoft.com/en-us/search/results?query=overview+of+excel+tables', kind: 'docs' },
      yt('Excel tables structured references tutorial', 'Excel Tables and structured references'),
      yt('Excel table slicers total row tutorial', 'Table slicers and the Total Row'),
    ],
    practice: [
      {
        id: 'excel-6-p1', type: 'computed', concept: 'calculated-columns',
        prompt: 'Convert **encounters.csv** to a table named `tblEncounters`. Add a calculated column `balance_due` = `[@total_charge]-[@paid_amount]`. Turn on the Total Row and set it to **Sum** under balance_due. What is the total, **rounded to 2 decimals**?',
        query: 'SELECT SUM(total_charge - COALESCE(paid_amount, 0)) FROM encounters',
        tolerance: 0.01,
        hint: 'Ctrl+T, name the table on Table Design, type the header in column L, then the formula in L2. Ctrl+Shift+T toggles the Total Row.',
        explanation: 'The calculated column fills all rows at once. Blank `paid_amount` cells count as 0, so pending claims contribute their full charge. The Total Row cell holds `=SUBTOTAL(109,[balance_due])`. Make sure no filter is active, or the total will only cover visible rows.',
      },
      {
        id: 'excel-6-p2', type: 'computed', concept: 'total-row',
        prompt: 'In `tblEncounters`, filter `encounter_type` to **Inpatient** only. Set the Total Row under `length_of_stay` to **Average**. What is the average length of stay, **rounded to 2 decimals**?',
        query: "SELECT AVG(length_of_stay) FROM encounters WHERE encounter_type = 'Inpatient'",
        tolerance: 0.01,
        hint: 'Use the filter arrow on the encounter_type header (or a slicer). The Total Row respects filters.',
        explanation: 'The Total Row uses `SUBTOTAL(101, …)`, which averages only visible rows. SQL equivalent: `SELECT AVG(length_of_stay) FROM encounters WHERE encounter_type = \'Inpatient\'`.',
      },
      {
        id: 'excel-6-p3', type: 'computed', concept: 'slicers',
        prompt: 'Clear all filters. Insert a **slicer** on `diagnosis` and click **Heart failure**. Set the Total Row under `readmitted_30d` to **Sum**. How many Heart failure encounters had a 30-day readmission?',
        query: "SELECT SUM(readmitted_30d) FROM encounters WHERE diagnosis = 'Heart failure'",
        tolerance: 0,
        hint: 'Table Design → Insert Slicer → diagnosis. readmitted_30d is a 0/1 flag, so its Sum is a count.',
        explanation: 'Summing a 0/1 flag counts the 1s. It is the Excel version of `SUM(readmitted_30d)` in SQL. Slicers and the Total Row together give you a quick interactive summary.',
      },
      {
        id: 'excel-6-p4', type: 'computed', concept: 'structured-references',
        prompt: 'Clear the slicer. In a cell **outside** the table, write a SUMIFS with structured references to get the total `total_charge` for **Emergency** encounters. Enter the result **rounded to 2 decimals**.',
        query: "SELECT SUM(total_charge) FROM encounters WHERE encounter_type = 'Emergency'",
        tolerance: 0.01,
        hint: '=SUMIFS(tblEncounters[total_charge], tblEncounters[encounter_type], "Emergency")',
        explanation: '`=SUMIFS(tblEncounters[total_charge], tblEncounters[encounter_type], "Emergency")`. Unlike the Total Row, SUMIFS ignores filters and slicers; it always looks at every row.',
      },
    ],
    quiz: [
      {
        id: 'excel-6-q1', type: 'mcq', concept: 'tables',
        prompt: 'Next month you paste 250 new encounter rows directly under `tblEncounters`. What happens to `=SUM(tblEncounters[total_charge])`?',
        choices: ['Nothing; you must edit the formula', 'The table expands and the formula includes the new rows automatically', 'The formula returns #REF!', 'Only the Total Row updates'],
        answer: 1,
        explanation: 'Tables auto-expand when you add rows directly below or columns directly to the right, and every structured reference grows with them. That is the main reason to use tables.',
      },
      {
        id: 'excel-6-q2', type: 'mcq', concept: 'structured-references',
        prompt: 'In a calculated column, what does `[@paid_amount]` refer to?',
        choices: ['The whole paid_amount column', 'The paid_amount header cell', 'paid_amount in the same row as the formula', 'The Total Row value for paid_amount'],
        answer: 2,
        explanation: 'The `@` means "this row". `tblEncounters[paid_amount]` (no @) is the whole column.',
      },
      {
        id: 'excel-6-q3', type: 'mcq', concept: 'total-row',
        prompt: 'You filter a table to Telehealth and the Total Row Sum changes, but your `=SUM(tblEncounters[total_charge])` cell elsewhere does not. Why?',
        choices: ['The table is broken', 'The Total Row uses SUBTOTAL, which ignores hidden (filtered-out) rows; SUM includes all rows', 'SUM only works on ranges', 'Filters only apply to slicers'],
        answer: 1,
        explanation: 'SUBTOTAL(109,…) skips rows hidden by a filter. SUM, SUMIFS and COUNTIFS always use every row. Know which one you are looking at before you report a number.',
      },
      {
        id: 'excel-6-q4', type: 'computed', concept: 'calculated-columns',
        prompt: 'In `tblEncounters`, add a calculated column `high_cost` = `=IF([@total_charge]>=10000,1,0)`. Use the Total Row (no filters) to **Sum** it. How many high-cost encounters are there?',
        query: 'SELECT SUM(CASE WHEN total_charge >= 10000 THEN 1 ELSE 0 END) FROM encounters',
        tolerance: 0,
        explanation: 'A 0/1 flag column plus a Sum is the Excel version of `SUM(CASE WHEN total_charge >= 10000 THEN 1 ELSE 0 END)`.',
      },
      {
        id: 'excel-6-q5', type: 'computed', concept: 'structured-references',
        prompt: 'Using COUNTIFS with structured references, how many encounters are **Telehealth** with diagnosis **Major depressive disorder**?',
        query: "SELECT COUNT(*) FROM encounters WHERE encounter_type = 'Telehealth' AND diagnosis = 'Major depressive disorder'",
        tolerance: 0,
        explanation: '`=COUNTIFS(tblEncounters[encounter_type],"Telehealth", tblEncounters[diagnosis],"Major depressive disorder")`',
      },
      {
        id: 'excel-6-q6', type: 'computed', concept: 'structured-references',
        prompt: 'Use AVERAGEIFS with structured references to find the average `paid_amount` for **Pneumonia** encounters (blanks are pending claims). Round to **2 decimals**.',
        query: "SELECT AVG(paid_amount) FROM encounters WHERE diagnosis = 'Pneumonia'",
        tolerance: 0.01,
        explanation: '`=AVERAGEIFS(tblEncounters[paid_amount], tblEncounters[diagnosis], "Pneumonia")`. AVERAGEIFS skips blank cells, just like SQL AVG skips NULLs.',
      },
    ],
    takeaways: [
      'Ctrl+T turns a range into a Table: auto-expanding, named, with filters and banding.',
      'Structured references (tblX[col], [@col]) make formulas readable and refresh-proof.',
      'The Total Row uses SUBTOTAL and respects filters/slicers; SUM/SUMIFS elsewhere do not.',
    ],
    tips: [
      'Make "click in data → Ctrl+T → name it" a reflex for every dataset you open. Interviewers notice when your Excel test uses tables.',
    ],
    reflection: 'Explain to a coworker who uses plain ranges why a Table makes a monthly report easier to refresh. Mention structured references and the Total Row.',
  },
  // ------------------------------------------------------------------
  {
    id: 'excel-7',
    title: 'Pivot tables and pivot charts',
    minutes: 60,
    downloads: ['encounters', 'transactions', 'users'],
    objectives: [
      'Build a PivotTable using the Rows, Columns, Values and Filters areas',
      'Switch between Sum, Count and Average, and use Show Values As percentages',
      'Group dates by month/quarter/year and numbers into bins',
      'Create a PivotChart and refresh pivots when the data changes',
    ],
    body: `
## The pivot table is GROUP BY with a mouse

If SQL's \`GROUP BY\` made sense, pivots will too. A pivot table summarizes thousands of rows into a small grid in seconds, and it is the single most tested Excel skill in analyst interviews.

## Build one

1. Click inside your table (make it a Table first with **Ctrl+T**).
2. **Insert → PivotTable → From Table/Range** → **New Worksheet** → OK.
3. Drag fields from the field list into the four areas:

| Area | What it does | SQL equivalent |
|---|---|---|
| **Rows** | one row per value | \`GROUP BY\` |
| **Columns** | one column per value (a cross-tab) | \`GROUP BY\` a second column, spread sideways |
| **Values** | the number to calculate | \`SUM(…)\`, \`COUNT(…)\`, \`AVG(…)\` |
| **Filters** | filters the whole pivot | \`WHERE\` |

Example: diagnosis → **Rows**, total_charge → **Values** gives \`SELECT diagnosis, SUM(total_charge) … GROUP BY diagnosis\`.

## Summarize Values By

Numeric fields default to **Sum**, text fields to **Count**. To change it, right-click a value → **Summarize Values By → Average** (or Count, Max, Min…). Or use **Value Field Settings** (click the field in the Values area).

Things that match SQL:
- **Average** ignores blank cells (like \`AVG\` ignores NULL)
- **Count** counts **non-blank** cells (like \`COUNT(column)\`). Use an ID column for "number of rows".

Also set **Number Format** in Value Field Settings (e.g. Currency, 0 decimals) so the pivot looks report-ready.

## Show Values As: shares and mixes

Right-click a value → **Show Values As**:

| Option | Each cell becomes | Use it for |
|---|---|---|
| **% of Grand Total** | cell ÷ overall total | "What share of all encounters are Emergency?" |
| **% of Column Total** | cell ÷ its column total | mix within each column |
| **% of Row Total** | cell ÷ its row total | "What % of Referral users are on a paid plan?" |
| **Difference From / % Difference From** | change vs a base item | month-over-month change |
| **Running Total In** | cumulative sum | year-to-date |

> **Tip:** Drag the same field into Values **twice**: show one as Count and the other as % of Grand Total. You get "count and share" side by side, which is the most common table in any report.

## Grouping

### Dates
Drag a date field to Rows. Microsoft 365 often auto-groups into Years/Quarters/Months. To control it: right-click any date in the pivot → **Group** → select **Months** and **Years** (select both, or January 2024 and January 2025 get merged into one "Jan"!) → OK.

SQL equivalent: \`GROUP BY strftime('%Y-%m', encounter_date)\`.

### Numbers into bins
Drag total_charge to **Rows** (and encounter_id to Values as Count). Right-click a value in Rows → **Group** → Starting at \`0\`, Ending at \`65000\`, By \`5000\`. You get a histogram table: 0-4999, 5000-9999, …

SQL equivalent: \`CASE WHEN total_charge < 5000 THEN '0-4999' …\`.

To undo either: right-click → **Ungroup**.

## Filters and slicers

Drag a field to **Filters** for a drop-down above the pivot, or use **PivotTable Analyze → Insert Slicer** for buttons (and **Insert Timeline** for a date slider).

## Pivot charts

Click inside the pivot → **PivotTable Analyze → PivotChart** → pick a chart. The chart follows the pivot: change a filter and both update. Hide the field buttons for a cleaner look (**PivotChart Analyze → Field Buttons → Hide All**).

## Refresh!

Pivots **do not update automatically** when the source data changes. Use:
- **Alt+F5**: refresh this pivot
- **Ctrl+Alt+F5** (or **Data → Refresh All**): refresh everything

Because your source is a Table, new rows are included on refresh. With a plain range, they would be silently left out.

## GETPIVOTDATA

If you type \`=\` and click a cell inside a pivot, Excel writes \`=GETPIVOTDATA("total_charge", $A$3, "diagnosis", "Pneumonia")\` instead of \`=B7\`. It looks scary but it is useful: it keeps pointing at *Pneumonia* even if the pivot re-sorts. If you prefer plain references, turn it off: **PivotTable Analyze → Options (drop-down) → Generate GetPivotData**.
`,
    resources: [
      { title: 'Microsoft Support: Create a PivotTable to analyze worksheet data', url: 'https://support.microsoft.com/en-us/search/results?query=create+a+pivottable+to+analyze+worksheet+data', kind: 'docs' },
      yt('Excel pivot tables tutorial for beginners', 'Pivot tables for beginners'),
      yt('Excel pivot table show values as percent group dates', 'Show Values As and grouping dates'),
    ],
    practice: [
      {
        id: 'excel-7-p1', type: 'computed', concept: 'pivot-basics',
        prompt: 'From **encounters**, build a pivot with `diagnosis` in **Rows** and `total_charge` in **Values**, summarized as **Average**. What is the average for **Heart failure**, rounded to **2 decimals**?',
        query: "SELECT AVG(total_charge) FROM encounters WHERE diagnosis = 'Heart failure'",
        tolerance: 0.01,
        hint: 'Right-click any number in the pivot → Summarize Values By → Average.',
        explanation: 'Insert → PivotTable → diagnosis to Rows, total_charge to Values, then Summarize Values By → Average. SQL: `SELECT diagnosis, AVG(total_charge) FROM encounters GROUP BY diagnosis`.',
      },
      {
        id: 'excel-7-p2', type: 'computed', concept: 'show-values-as',
        prompt: 'New pivot: `encounter_type` in Rows, `encounter_id` in Values as **Count**, then **Show Values As → % of Grand Total**. What share of encounters are **Emergency**? Enter as a percentage with 1 decimal (e.g. 12.3).',
        query: "SELECT 100.0 * SUM(encounter_type = 'Emergency') / COUNT(*) FROM encounters",
        tolerance: 0.05,
        hint: 'encounter_id is numeric, so it defaults to Sum. Change it to Count first, then Show Values As.',
        explanation: 'Count of encounter_id = number of rows per type; % of Grand Total divides each by 3,000. SQL: `100.0 * COUNT(*) / (SELECT COUNT(*) FROM encounters)` per type.',
      },
      {
        id: 'excel-7-p3', type: 'computed', concept: 'group-dates',
        prompt: 'Pivot on encounters: `encounter_date` in Rows grouped by **Months and Years**, `total_charge` in Values as **Sum**. What is the total charge for **March 2025**, rounded to 2 decimals?',
        query: "SELECT SUM(total_charge) FROM encounters WHERE strftime('%Y-%m', encounter_date) = '2025-03'",
        tolerance: 0.01,
        hint: 'Right-click a date → Group → select both Months and Years. With Months alone, March 2024 and March 2025 are added together.',
        explanation: 'Grouping by Years + Months gives one row per calendar month. SQL: `GROUP BY strftime(\'%Y-%m\', encounter_date)`.',
      },
      {
        id: 'excel-7-p4', type: 'computed', concept: 'show-values-as',
        prompt: '**Product:** from **users**, put `acquisition_channel` in Rows, `current_plan` in Columns, `user_id` in Values as **Count**, and Show Values As **% of Row Total**. What % of **Paid Search** users are still on the **Free** plan? Enter with 1 decimal (e.g. 12.3).',
        query: "SELECT 100.0 * SUM(current_plan = 'Free') / COUNT(*) FROM users WHERE acquisition_channel = 'Paid Search'",
        tolerance: 0.05,
        hint: '% of Row Total makes each row add up to 100%.',
        explanation: 'Each row (channel) sums to 100%, so you read the plan mix *within* each channel. Compare Paid Search with Referral: that is a classic growth-analyst insight about channel quality.',
      },
      {
        id: 'excel-7-p5', type: 'computed', concept: 'group-numbers',
        prompt: 'Pivot on encounters: `total_charge` in **Rows**, `encounter_id` in Values as **Count**. Group the Rows field Starting at **0**, Ending at **65000**, By **5000**. How many encounters fall in the **0-4999** bin?',
        query: 'SELECT COUNT(*) FROM encounters WHERE total_charge < 5000',
        tolerance: 0,
        hint: 'Right-click a total_charge value in the pivot → Group. Uncheck the "Starting at" / "Ending at" auto boxes to type your own values.',
        explanation: 'Number grouping turns a pivot into a frequency table (a histogram). The first bin holds every charge from 0 up to (but not including) 5,000.',
      },
    ],
    quiz: [
      {
        id: 'excel-7-q1', type: 'mcq', concept: 'pivot-basics',
        prompt: 'Which pivot area acts like a SQL `WHERE` applied to the whole pivot?',
        choices: ['Rows', 'Columns', 'Values', 'Filters'],
        answer: 3,
        explanation: 'Filters (and slicers) restrict which rows feed the pivot. Rows/Columns are GROUP BY; Values are the aggregates.',
      },
      {
        id: 'excel-7-q2', type: 'mcq', concept: 'show-values-as',
        prompt: 'A pivot shows Count of encounters by diagnosis. You switch to **Show Values As → % of Grand Total**. What does each cell now show?',
        choices: ['Each diagnosis count divided by the total number of encounters', 'Each count divided by the largest diagnosis', 'The running total', 'The change from the previous row'],
        answer: 0,
        explanation: '% of Grand Total = cell ÷ grand total, so the column adds to 100%.',
      },
      {
        id: 'excel-7-q3', type: 'mcq', concept: 'refresh',
        prompt: 'You fixed some wrong amounts in the source table, but the pivot still shows old totals. What do you do?',
        choices: ['Rebuild the pivot', 'Press Alt+F5 (or Data → Refresh All)', 'Press F9 to recalculate', 'Nothing; it updates automatically'],
        answer: 1,
        explanation: 'Pivots cache the data and only update on refresh. F9 recalculates formulas but does not refresh pivots.',
      },
      {
        id: 'excel-7-q4', type: 'computed', concept: 'pivot-filters',
        prompt: 'From **transactions**: `category` in Rows, `txn_id` in Values as **Count**, and `is_fraud` in **Filters** set to **1**. How many confirmed fraud transactions are in **Entertainment**?',
        query: "SELECT COUNT(*) FROM transactions WHERE is_fraud = 1 AND category = 'Entertainment'",
        tolerance: 0,
        explanation: 'The Filters area works like `WHERE is_fraud = 1`. SQL: `SELECT category, COUNT(*) FROM transactions WHERE is_fraud = 1 GROUP BY category`.',
      },
      {
        id: 'excel-7-q5', type: 'computed', concept: 'group-dates',
        prompt: 'From **transactions**: `txn_date` in Rows grouped by **Years and Quarters**, `category` in Filters set to **Travel**, `amount` in Values as Sum. What is Travel\'s total amount in **Qtr3 2025**? Enter it as shown (it is negative), rounded to 2 decimals.',
        query: "SELECT SUM(amount) FROM transactions WHERE category = 'Travel' AND txn_date >= '2025-07-01' AND txn_date < '2025-10-01'",
        tolerance: 0.01,
        explanation: 'Qtr3 = July to September. Spending is stored as negative amounts, so the sum is negative.',
      },
      {
        id: 'excel-7-q6', type: 'computed', concept: 'show-values-as',
        prompt: 'From **transactions**: `category` in Rows, `amount` in Values as Sum, Filter out **Deposit** (category filter: uncheck Deposit), then **Show Values As → % of Grand Total**. What share of all spending is **Travel**? Enter with 1 decimal.',
        query: "SELECT 100.0 * SUM(CASE WHEN category = 'Travel' THEN amount END) / SUM(amount) FROM transactions WHERE category <> 'Deposit'",
        tolerance: 0.05,
        explanation: 'Excluding deposits matters: otherwise you would divide a negative number by a mostly-positive total. Always check what goes into the denominator of a percentage.',
      },
      {
        id: 'excel-7-q7', type: 'mcq', concept: 'getpivotdata',
        prompt: 'You type `=` and click a pivot cell, and Excel writes `=GETPIVOTDATA(...)`. What is the main advantage of keeping it?',
        choices: ['It calculates faster', 'It keeps returning the same item (e.g. Pneumonia) even if the pivot layout or sort changes', 'It refreshes the pivot automatically', 'It converts the pivot into formulas'],
        answer: 1,
        explanation: 'GETPIVOTDATA looks values up by field/item name, not cell position. You can turn it off under PivotTable Analyze → Options → Generate GetPivotData.',
      },
    ],
    takeaways: [
      'Rows/Columns = GROUP BY, Values = aggregate, Filters = WHERE.',
      'Show Values As turns counts into shares: % of Grand, Column or Row Total.',
      'Group dates by Years + Months (both!) and numbers into bins for histograms.',
      'Pivots only update on refresh (Alt+F5 / Ctrl+Alt+F5); build them on Tables so new rows are included.',
    ],
    tips: [
      'In interviews you may get a raw CSV and 20 minutes. "Ctrl+T, then Insert → PivotTable" answers most of the questions they will ask.',
      'Use an ID column for counts. Counting a column with blanks (like paid_amount) undercounts rows.',
    ],
    reflection: 'Translate one pivot you built into the equivalent SQL query, and explain what each pivot area corresponds to.',
  },
  // ------------------------------------------------------------------
  {
    id: 'excel-8',
    title: 'Data cleaning and Power Query intro',
    minutes: 60,
    downloads: ['encounters', 'patients', 'providers', 'transactions', 'accounts'],
    objectives: [
      'Import CSV files with Get & Transform (Power Query) and set data types',
      'Clean data with Remove Duplicates, Trim/Clean, Split Column, Replace Values, Fill Down and Unpivot',
      'Combine queries with Merge (a join) and Append (a union)',
      'Use quick in-grid tools: Remove Duplicates, Text to Columns and Flash Fill',
    ],
    body: `
## Why Power Query?

Analysts spend a big share of their time cleaning data. If you clean by hand (deleting rows, fixing cells), you must redo it every month. **Power Query** records each cleaning step and **replays them on refresh**. Clean once, refresh forever.

> **PL-300 bonus:** Power Query in Excel is the **same engine** (same editor, same M language) as Power BI's "Transform data". Everything here transfers directly to Power BI and the PL-300 exam's "Prepare the data" section.

## Import a CSV

1. In a blank workbook: **Data → From Text/CSV** (Get & Transform group) → pick **encounters.csv**.
2. In the preview, click **Transform Data** (not Load). The **Power Query Editor** opens.
3. Check the **data type icon** on each column header: \`123\` whole number, \`1.2\` decimal, \`ABC\` text, calendar = date. Click the icon to change a type.
4. **Home → Close & Load** puts the result on a sheet as a Table. **Close & Load To… → Only Create Connection** keeps it as a query you can merge with others.

Every action appears in **Applied Steps** on the right. Click a step to see the data at that point; click the ✕ to delete it.

## The cleaning toolkit

| Problem | Power Query (Editor) | Quick in-grid version |
|---|---|---|
| Duplicate rows | select key column(s) → **Home → Remove Rows → Remove Duplicates** | **Data → Remove Duplicates** |
| Extra spaces / non-printing characters | **Transform → Format → Trim / Clean** | \`=TRIM()\`, \`=CLEAN()\` |
| One column holds two things | **Transform → Split Column → By Delimiter / By Number of Characters** | **Data → Text to Columns** |
| Wrong or inconsistent labels | **Transform → Replace Values** | Ctrl+H |
| Value only on the first row of a block | **Transform → Fill → Down** | Go To Special → Blanks, \`=\` cell above, Ctrl+Enter |
| Months spread across columns | **Transform → Unpivot Columns** | (no easy equivalent) |
| Patterns like "Last, First" | Add Column → Column From Examples | **Flash Fill (Ctrl+E)** |
| Group and summarize | **Transform → Group By** | PivotTable |

### Unpivot: wide → long

Reports often arrive **wide** (one column per month). Analysis tools want **long** data (one row per item per month):

| region | Jan | Feb |
|---|---|---|
| North | 10 | 12 |

becomes

| region | Attribute | Value |
|---|---|---|
| North | Jan | 10 |
| North | Feb | 12 |

Select the ID column(s) → **Transform → Unpivot Other Columns**. Note: **Unpivot drops null values**, so blank cells do not produce rows.

### Fill Down

Exports from billing systems often show a provider's name only on the first of their rows. **Fill Down** copies the value into the blanks below until the next value. Without it, filters and pivots put those rows under "(blank)".

## Merge = JOIN, Append = UNION

| Power Query | SQL | Use it to |
|---|---|---|
| **Home → Merge Queries** | \`LEFT JOIN\` (default; other join kinds in the drop-down) | add columns from another table (insurance type onto encounters) |
| **Home → Append Queries** | \`UNION ALL\` | stack tables with the same columns (Jan file + Feb file) |

**Merge steps:**
1. Load \`patients\` as **Connection Only**.
2. Open the \`encounters\` query → **Home → Merge Queries**.
3. Pick \`patients\`, click \`patient_id\` in **both** tables, Join Kind: **Left Outer** → OK.
4. A new column of nested tables appears. Click its **expand icon** (↔ arrows), tick only \`insurance_type\`, untick "Use original column name as prefix" → OK.

That is \`SELECT e.*, p.insurance_type FROM encounters e LEFT JOIN patients p ON e.patient_id = p.patient_id\`. Merge is the Power Query alternative to writing thousands of XLOOKUPs.

## Refresh

When a new CSV arrives, replace the file (same name and location) and click **Data → Refresh All**. Every step replays. This is how analysts turn a monthly 3-hour cleanup into a 10-second refresh.

## In-grid quick fixes

For one-off jobs you don't need Power Query:
- **Data → Remove Duplicates**: pick the columns that define a duplicate. Excel tells you how many were removed. (Work on a copy; it deletes rows.)
- **Data → Text to Columns**: split by delimiter or fixed width.
- **Flash Fill (Ctrl+E)**: type the result you want for one or two rows (e.g. \`Smith, James\`), press Ctrl+E and Excel infers the pattern. It produces static values, so it will not update when the data changes.

> **Tip:** Our practice files are already fairly clean. In real jobs, start every dataset by checking: row count, duplicates on the key, blanks per column, data types, and odd category labels ("chicago" vs "Chicago "). Write down what you found; that list is your data-quality section in a portfolio project.
`,
    resources: [
      { title: 'Microsoft Support: About Power Query in Excel', url: 'https://support.microsoft.com/en-us/search/results?query=about+power+query+in+excel', kind: 'docs' },
      yt('Excel Power Query tutorial for beginners', 'Power Query for beginners'),
      yt('Power Query merge queries vs append queries', 'Merge vs Append in Power Query'),
    ],
    practice: [
      {
        id: 'excel-8-p1', type: 'computed', concept: 'replace-values',
        prompt: 'Import **patients.csv** with **Data → From Text/CSV → Transform Data**. Use **Replace Values** on `insurance_type` to turn missing values into `Unknown`, then **Close & Load**. Filter the loaded table: how many patients are `Unknown`?',
        query: 'SELECT COUNT(*) FROM patients WHERE insurance_type IS NULL',
        tolerance: 0,
        hint: 'Missing text from a CSV may show as an empty cell or as null. In Replace Values, leave "Value To Find" empty (or type null) and replace with Unknown.',
        explanation: 'Labeling missing values explicitly ("Unknown") makes them visible in pivots and charts instead of a confusing "(blank)" row. SQL equivalent: `COALESCE(insurance_type, \'Unknown\')`.',
      },
      {
        id: 'excel-8-p2', type: 'computed', concept: 'merge-queries',
        prompt: 'Load **patients** as Connection Only. Import **encounters**, then **Merge Queries** with patients on `patient_id` (Left Outer) and expand `insurance_type`. Close & Load, then count the encounters for **Medicaid** patients.',
        query: "SELECT COUNT(*) FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE p.insurance_type = 'Medicaid'",
        tolerance: 0,
        hint: 'Select patient_id in the top table AND in the bottom table before clicking OK. After loading, a COUNTIFS or a pivot gives the count.',
        explanation: 'Merge = LEFT JOIN. Each encounter picks up its patient\'s insurance. You could also use **Transform → Group By** on insurance_type inside Power Query to get counts before loading.',
      },
      {
        id: 'excel-8-p3', type: 'computed', concept: 'split-column',
        prompt: 'ICD-10 codes start with a letter that indicates the body system (I = circulatory). In the encounters query, duplicate `diagnosis_code` (**Add Column → Duplicate Column**), then **Split Column → By Number of Characters** = 1, **Once, as far left as possible**. How many encounters have the letter **I**?',
        query: "SELECT COUNT(*) FROM encounters WHERE substr(diagnosis_code, 1, 1) = 'I'",
        tolerance: 0,
        hint: 'After the split you get two columns; the first holds the letter. Filter it to I and read the row count at the bottom-left of the editor, or load and count.',
        explanation: 'Codes I10 (hypertension) and I50.9 (heart failure) are both circulatory. Splitting a code into parts is a common healthcare-analytics step. In the grid you could use `=LEFT([@diagnosis_code],1)` instead.',
      },
      {
        id: 'excel-8-p4', type: 'computed', concept: 'unpivot',
        prompt: 'New query on **encounters**: keep only `encounter_id`, `total_charge` and `paid_amount` (Choose Columns). Make sure the two money columns are **Decimal Number** (1.2 icon). Select `encounter_id` → **Transform → Unpivot Other Columns**. How many rows does the result have?',
        query: 'SELECT COUNT(total_charge) + COUNT(paid_amount) FROM encounters',
        tolerance: 0,
        hint: 'You start with 3,000 rows and two value columns. But what does Unpivot do with nulls?',
        explanation: 'Unpivot turns each (row, column) pair into a row, giving at most 6,000, but it **drops nulls**, so pending claims (blank paid_amount) produce no row. That is a classic "where did my rows go?" surprise.',
      },
      {
        id: 'excel-8-p5', type: 'computed', concept: 'remove-duplicates',
        prompt: 'In the grid: copy the `patient_id` column from **Inpatient** encounters only (filter first) into a new sheet, then use **Data → Remove Duplicates**. How many unique patients had an Inpatient stay?',
        query: "SELECT COUNT(DISTINCT patient_id) FROM encounters WHERE encounter_type = 'Inpatient'",
        tolerance: 0,
        hint: 'Excel tells you how many duplicates were removed and how many unique values remain.',
        explanation: 'Remove Duplicates on one column = `SELECT COUNT(DISTINCT patient_id)`. In Microsoft 365 you can also use `=COUNTA(UNIQUE(FILTER(...)))`.',
      },
    ],
    quiz: [
      {
        id: 'excel-8-q1', type: 'mcq', concept: 'merge-vs-append',
        prompt: 'You receive `claims_jan.csv` and `claims_feb.csv` with identical columns and want one table. Which operation?',
        choices: ['Merge Queries', 'Append Queries', 'Unpivot', 'Group By'],
        answer: 1,
        explanation: 'Append stacks rows (UNION ALL). Merge adds columns by matching keys (JOIN).',
      },
      {
        id: 'excel-8-q2', type: 'mcq', concept: 'unpivot',
        prompt: 'A budget file has columns `department, Jan, Feb, …, Dec`. What does **Unpivot Other Columns** (with department selected) produce?',
        choices: ['One row per department with a yearly total', 'Rows of department, month (Attribute) and amount (Value)', 'A pivot table', 'Twelve separate tables'],
        answer: 1,
        explanation: 'Unpivot converts wide data to long data: 12 rows per department. Long data is what pivots, Power BI and SQL expect.',
      },
      {
        id: 'excel-8-q3', type: 'multi', concept: 'power-query',
        prompt: 'Which statements about Power Query are true? (Select all that apply.)',
        choices: ['Cleaning steps are recorded and replay on refresh', 'It changes your original CSV file', 'It is the same engine used in Power BI', 'Merge Queries performs a join'],
        answers: [0, 2, 3],
        explanation: 'Power Query never edits the source file; it reads it and applies the steps. Same editor and M language as Power BI.',
      },
      {
        id: 'excel-8-q4', type: 'mcq', concept: 'fill-down',
        prompt: 'An export shows the provider name only on the first row of each provider\'s block; the rows below are blank. Which step fixes it?',
        choices: ['Trim', 'Fill Down', 'Remove Duplicates', 'Replace Values'],
        answer: 1,
        explanation: 'Fill Down copies each value into the blank cells below it until the next non-blank value.',
      },
      {
        id: 'excel-8-q5', type: 'computed', concept: 'merge-queries',
        prompt: 'Merge **encounters** with **providers** on `provider_id` and expand `specialty`. What is the total `total_charge` for encounters with **Oncology** providers? Round to 2 decimals.',
        query: "SELECT SUM(e.total_charge) FROM encounters e JOIN providers p ON p.provider_id = e.provider_id WHERE p.specialty = 'Oncology'",
        tolerance: 0.01,
        explanation: 'Merge (Left Outer) on provider_id, expand specialty, then filter or pivot. SQL: `JOIN providers USING (provider_id) WHERE specialty = \'Oncology\'`.',
      },
      {
        id: 'excel-8-q6', type: 'computed', concept: 'remove-duplicates',
        prompt: 'How many **distinct merchants** appear in **transactions** (deposits have the merchant "Payroll")? Use Remove Duplicates on a copy of the column, or Power Query.',
        query: 'SELECT COUNT(DISTINCT merchant) FROM transactions',
        tolerance: 0,
        explanation: 'Remove Duplicates on the merchant column = `COUNT(DISTINCT merchant)`. Checking distinct values per column is also how you spot misspelled categories.',
      },
      {
        id: 'excel-8-q7', type: 'computed', concept: 'merge-queries',
        prompt: 'Merge **transactions** with **accounts** on `account_id` and expand `account_type`. How many transactions are on **Credit Card** accounts?',
        query: "SELECT COUNT(*) FROM transactions t JOIN accounts a ON a.account_id = t.account_id WHERE a.account_type = 'Credit Card'",
        tolerance: 0,
        explanation: 'Credit card accounts only have spending (no deposits), so this count is a key input for card-fraud analysis in the case study.',
      },
    ],
    takeaways: [
      'Power Query records cleaning steps and replays them on refresh: clean once, refresh forever.',
      'Merge = JOIN (adds columns); Append = UNION ALL (adds rows); Unpivot = wide → long.',
      'Remove Duplicates, Text to Columns and Flash Fill are fine for quick one-off fixes.',
      'Power Query in Excel is the same tool as Power BI\'s Transform data, so this is PL-300 prep.',
    ],
    tips: [
      'Rename every query and applied step (right-click → Rename). Future you, and your interviewer, will thank you.',
    ],
    reflection: 'Describe a monthly cleaning process (import, fix types, merge, unpivot) and explain why doing it in Power Query beats doing it by hand.',
  },
  // ------------------------------------------------------------------
  {
    id: 'excel-9',
    title: 'Charts that communicate',
    minutes: 50,
    downloads: ['users', 'transactions', 'subscriptions', 'encounters'],
    objectives: [
      'Choose the right chart for trends, comparisons, composition and distribution',
      'Build combo charts and sparklines',
      'Use conditional formatting (rules, data bars, color scales) to highlight what matters',
      'Write chart titles that state the insight and remove clutter',
    ],
    body: `
## The question picks the chart

| Your question | Best chart | Avoid |
|---|---|---|
| How did it change **over time**? | **Line** (or column for few periods) | Pie, unsorted bars |
| How do categories **compare**? | **Bar** (horizontal), sorted largest → smallest | Pie with 7+ slices |
| What is the **mix / share**? | 100% stacked bar, or a simple bar of %s | 3-D pie |
| How are values **distributed**? | Histogram (pivot bins or **Insert → Statistic Chart → Histogram**) | Line |
| Two measures, different scales | **Combo** (columns + line on secondary axis) | Two charts with mismatched axes |
| Relationship between two numbers | Scatter | Line |

**Pie charts**: people compare angles poorly. Use a pie only for 2-3 slices that clearly differ, and never in 3-D. **3-D anything** distorts the values; just don't.

## Making a chart

1. Summarize first (a pivot or a small table). Charts of 6,000 raw rows are useless.
2. Select the summary → **Insert → Recommended Charts**, or press **Alt+F1** for a quick chart on the same sheet.
3. Use the **+** (Chart Elements) and brush (Chart Styles) buttons next to the chart, or **Chart Design / Format** tabs.
4. From a pivot, use **PivotTable Analyze → PivotChart**.

### Sort your bars
Sort the source (or pivot: **More Sort Options → Descending by Sum of amount**) so the biggest bar is on top. Unsorted bars force the reader to do the work.

## Combo charts

Example: new subscriptions per month (columns) and monthly revenue added (line). **Insert → Combo Chart → Clustered Column - Line on Secondary Axis**. Label both axes clearly, since dual axes can mislead if readers don't notice the scales.

## Sparklines: tiny trends in cells

Build a pivot of category (rows) × month (columns). Select the empty cells to the right → **Insert → Sparklines → Line** → Data Range = the monthly numbers → OK. Each row gets a word-sized trend line. Great for KPI tables.

## Conditional formatting

**Home → Conditional Formatting**:

| Rule | Use it for |
|---|---|
| **Highlight Cells Rules → Greater Than…** | flag values above a threshold (charges > $10,000) |
| **Top/Bottom Rules → Top 10 Items** | the biggest items |
| **Data Bars** | a bar chart inside the cells of a table |
| **Color Scales** | heat maps (e.g. month × category grid) |
| **Icon Sets** | status arrows on KPI tables (use sparingly) |
| **New Rule → Use a formula** | e.g. \`=$G2=1\` to color whole fraud rows |

After highlighting, the filter arrow offers **Filter by Color** to see just those rows. Manage or remove rules under **Conditional Formatting → Manage Rules / Clear Rules**.

## Titles that state the insight

| Weak title | Strong title |
|---|---|
| "Signups by Month" | "Signups peaked in September, then dipped in October" |
| "Spend by Category" | "Travel is half of all card spending" |

The title is the **takeaway**; the chart is the evidence. Busy managers read only the title.

## Declutter checklist

- Delete gridlines, the legend (if there is only one series) and chart borders
- Label data directly instead of making readers match colors to a legend
- Use **one highlight color** for the thing you want noticed and gray for the rest
- Start bar-chart axes at **zero** (lines may zoom in, bars may not)
- Format numbers: $1.2M, not 1,234,567.89
- Hide pivot field buttons on pivot charts

> **Tip:** Save a cleaned-up chart as a template: right-click → **Save as Template**. Next time choose **Insert → Recommended Charts → All Charts → Templates**.
`,
    resources: [
      yt('Excel charts tutorial choose right chart type', 'Choosing the right Excel chart'),
      yt('Excel conditional formatting data bars color scales tutorial', 'Conditional formatting, data bars and color scales'),
      yt('storytelling with data declutter chart Excel', 'Decluttering charts (storytelling with data)'),
    ],
    practice: [
      {
        id: 'excel-9-p1', type: 'computed', concept: 'line-chart',
        prompt: '**Product:** from **users**, build a pivot of `signup_date` grouped by **Months and Years** with Count of `user_id`, then a **line** PivotChart. What is the **highest** monthly signup count?',
        query: "SELECT MAX(n) FROM (SELECT COUNT(*) AS n FROM users GROUP BY strftime('%Y-%m', signup_date))",
        tolerance: 0,
        hint: 'All signups are in 2025, so you should see 12 points.',
        explanation: 'A line chart is the right choice for a trend over time. Write the title as the insight: "Signups peaked in [month]".',
      },
      {
        id: 'excel-9-p2', type: 'computed', concept: 'bar-chart',
        prompt: 'From **transactions** (exclude Deposit), pivot `category` × Sum of `amount`, and build a **bar chart** sorted from largest to smallest spend. What is the value of the **3rd-largest** spending category, as a **positive** number rounded to 2 decimals?',
        query: "SELECT -total FROM (SELECT SUM(amount) AS total FROM transactions WHERE category <> 'Deposit' GROUP BY category ORDER BY total ASC LIMIT 1 OFFSET 2)",
        tolerance: 0.01,
        hint: 'Spending is negative, so the "largest" spend is the most negative. Tip: add a calculated value or multiply by -1 so bars point right.',
        explanation: 'Sorted horizontal bars make ranking instant. To show spending as positive, add a helper column `=-[@amount]` in the table and chart that instead.',
      },
      {
        id: 'excel-9-p3', type: 'computed', concept: 'conditional-formatting',
        prompt: 'In **encounters**, select the `total_charge` column and apply **Conditional Formatting → Highlight Cells Rules → Greater Than… 10000**. Then use **Filter by Color**. How many rows are highlighted?',
        query: 'SELECT COUNT(*) FROM encounters WHERE total_charge > 10000',
        tolerance: 0,
        hint: 'The status bar (bottom right) shows "x of 3000 records found" after filtering.',
        explanation: 'Highlight rules flag outliers instantly. A COUNTIFS check (`=COUNTIFS(tblEncounters[total_charge],">10000")`) should match, which is a good habit: verify visual results with a formula.',
      },
      {
        id: 'excel-9-p4', type: 'computed', concept: 'combo-chart',
        prompt: '**Product:** from **subscriptions**, pivot `start_date` grouped by **Months and Years**, with Count of `subscription_id` and Sum of `monthly_price`. Make a **combo chart** (count as columns, price sum as a line on the secondary axis). How much new monthly revenue (Sum of monthly_price) started in **April 2025**?',
        query: "SELECT SUM(monthly_price) FROM subscriptions WHERE strftime('%Y-%m', start_date) = '2025-04'",
        tolerance: 0.01,
        hint: 'Insert → Combo Chart → Clustered Column - Line on Secondary Axis.',
        explanation: 'Count and revenue have different scales, so the line needs its own axis. Revenue can grow even when the count is flat if more users pick the $29 Team plan.',
      },
    ],
    quiz: [
      {
        id: 'excel-9-q1', type: 'mcq', concept: 'chart-choice',
        prompt: 'Your manager wants to see how monthly ER visits changed over the last 24 months. Which chart?',
        choices: ['Pie chart', 'Line chart', '3-D column chart', 'Scatter plot'],
        answer: 1,
        explanation: 'Trends over time → line chart.',
      },
      {
        id: 'excel-9-q2', type: 'mcq', concept: 'chart-choice',
        prompt: 'You need to compare total charges across 10 diagnoses. Which is clearest?',
        choices: ['Pie chart with 10 slices', 'Horizontal bar chart sorted largest to smallest', '3-D pie chart', 'Line chart with diagnoses on the x-axis'],
        answer: 1,
        explanation: 'Sorted bars make comparison and ranking easy; long category names fit on a horizontal axis. Lines imply an order that diagnoses do not have.',
      },
      {
        id: 'excel-9-q3', type: 'mcq', concept: 'chart-titles',
        prompt: 'Which chart title communicates best?',
        choices: ['Chart 1', 'Spending by Category 2024-2025', 'Travel drives half of all card spending', 'SUM of amount by category'],
        answer: 2,
        explanation: 'A title that states the insight tells the reader what to see. Descriptive labels can go in a subtitle.',
      },
      {
        id: 'excel-9-q4', type: 'multi', concept: 'declutter',
        prompt: 'Which changes usually make a chart **clearer**? (Select all that apply.)',
        choices: ['Removing gridlines and unneeded borders', 'Switching to 3-D', 'Labeling bars directly instead of using a legend', 'Using one accent color for the key bar and gray for others', 'Starting a bar chart axis at 50 to exaggerate differences'],
        answers: [0, 2, 3],
        explanation: '3-D distorts, and bar axes must start at zero; truncated bar axes exaggerate differences.',
      },
      {
        id: 'excel-9-q5', type: 'computed', concept: 'line-chart',
        prompt: 'From **encounters**, pivot `encounter_date` grouped by **Months and Years** with Count of `encounter_id`, and chart it as a line. What is the **lowest** monthly encounter count in the 24 months?',
        query: "SELECT MIN(n) FROM (SELECT COUNT(*) AS n FROM encounters GROUP BY strftime('%Y-%m', encounter_date))",
        tolerance: 0,
        explanation: 'Lows and highs on a trend line are what stakeholders ask about first ("what happened that month?").',
      },
      {
        id: 'excel-9-q6', type: 'computed', concept: 'conditional-formatting',
        prompt: 'In **transactions**, apply a formula-based rule to color rows where `is_fraud = 1`, then Filter by Color. How many rows are colored?',
        query: 'SELECT COUNT(*) FROM transactions WHERE is_fraud = 1',
        tolerance: 0,
        explanation: 'Select the data rows → Conditional Formatting → New Rule → "Use a formula…" → `=$G2=1` (G = is_fraud) → pick a fill. The `$` locks the column so the whole row is tested against is_fraud.',
      },
      {
        id: 'excel-9-q7', type: 'computed', concept: 'sparklines',
        prompt: 'Build a pivot with `category` in Rows (exclude Deposit), `txn_date` grouped by **Years** in Columns, Sum of `amount`. Add **line sparklines** if you like. What is the total **Healthcare** amount for **2025** (negative, as shown), rounded to 2 decimals?',
        query: "SELECT SUM(amount) FROM transactions WHERE category = 'Healthcare' AND txn_date >= '2025-01-01' AND txn_date < '2026-01-01'",
        tolerance: 0.01,
        explanation: 'A category × period grid is the base for sparklines and color-scale heat maps.',
      },
    ],
    takeaways: [
      'Line for trends, sorted bar for comparisons, combo for two scales; avoid pies with many slices and all 3-D.',
      'Conditional formatting (rules, data bars, color scales) turns tables into quick visuals.',
      'Make the title the insight, and remove everything that does not help the reader.',
    ],
    tips: [
      'Before making any chart, write the one sentence you want the reader to remember. Then choose the chart that proves that sentence.',
    ],
    reflection: 'Pick one chart you made in this lesson and rewrite its title as an insight. Explain why you chose that chart type over the alternatives.',
  },
  // ------------------------------------------------------------------
  {
    id: 'excel-10',
    title: 'Case study: finance monthly report',
    minutes: 120,
    downloads: ['transactions', 'accounts', 'customers'],
    objectives: [
      'Combine transactions, accounts and customers into one clean table with Power Query',
      'Build a monthly spending and fraud pivot report for 2025',
      'Create a KPI summary block with SUMIFS and COUNTIFS',
      'Present one chart and written insights a manager can act on',
    ],
    body: `
## The scenario

You are a junior analyst on the **Card & Deposit Analytics** team at a Chicago retail bank. Every month your manager forwards the transaction extract and expects a one-page **"Monthly Spend & Fraud Report"** by noon. This is the bread-and-butter work of finance analyst roles in Chicago (banks, card issuers, fintechs and insurers along the Loop all post it), and it is a great portfolio piece.

Your report must answer:
1. How much did customers spend in 2025, and how did it trend by month?
2. Which categories drive spending?
3. How much fraud did we see (count, dollars, rate), and where?
4. How does spending split by customer segment?

**Definitions** (write these on your report; analysts always define their metrics):
- **Spending** = transactions whose category is not \`Deposit\`. Amounts are negative in the data; report them as **positive** dollars.
- **2025** = txn_date from 2025-01-01 to 2025-12-31.
- **Fraud rate** = fraud spending transactions ÷ all spending transactions.

## Step 1: Import and model (Power Query)

1. **Data → From Text/CSV** → \`customers.csv\` → Transform Data → check types → **Close & Load To… → Only Create Connection**.
2. Same for \`accounts.csv\` (connection only).
3. Import \`transactions.csv\` → **Transform Data**. Make sure txn_date is a **Date** and amount is **Decimal Number**.
4. **Merge Queries** with accounts on \`account_id\` → expand \`customer_id\` and \`account_type\`.
5. **Merge Queries** with customers on \`customer_id\` → expand \`segment\` and \`state\`.
6. **Add Column → Custom Column** named \`spend\` = \`if [category] = "Deposit" then 0 else -[amount]\` → set type to Decimal Number. (Now spending is positive and deposits are 0.)
7. Rename the query \`Transactions_Clean\` → **Close & Load** (it lands as a Table). Rename the table \`tblTxn\`.

SQL equivalent of what you just built:

\`\`\`sql
SELECT t.*, a.customer_id, a.account_type, c.segment, c.state,
       CASE WHEN t.category = 'Deposit' THEN 0 ELSE -t.amount END AS spend
FROM transactions t
LEFT JOIN accounts a  ON a.account_id = t.account_id
LEFT JOIN customers c ON c.customer_id = a.customer_id;
\`\`\`

> **Sanity check:** the loaded table must still have **6,000 rows**. If a merge increases the row count, your key was not unique on the lookup side (a classic join fan-out).

## Step 2: Monthly pivot

New sheet **Report**. **Insert → PivotTable** from \`tblTxn\`:
- **Filters:** category → uncheck Deposit
- **Rows:** txn_date grouped by **Years and Months** (then filter Years to 2025, or use a Timeline)
- **Values:** Sum of spend (Currency, 0 decimals), Count of txn_id, Sum of is_fraud

Add a second pivot: **category** in Rows, Sum of spend, sorted descending, plus Sum of spend again shown as **% of Grand Total**.

## Step 3: KPI block

At the top of **Report**, build a small labeled block with formulas (not pivot copies) so it is easy to read and audit. Put the start date in a cell (e.g. \`B1\` = 1/1/2025) and the end in \`B2\` (= 1/1/2026), then:

| KPI | Formula |
|---|---|
| Total spend 2025 | \`=SUMIFS(tblTxn[spend], tblTxn[txn_date], ">="&B1, tblTxn[txn_date], "<"&B2)\` |
| Spending transactions | \`=COUNTIFS(tblTxn[category], "<>Deposit", tblTxn[txn_date], ">="&B1, tblTxn[txn_date], "<"&B2)\` |
| Avg spending transaction | total spend ÷ spending transactions |
| Fraud transactions | \`=COUNTIFS(tblTxn[is_fraud], 1, tblTxn[txn_date], ">="&B1, tblTxn[txn_date], "<"&B2)\` |
| Fraud dollars | \`=SUMIFS(tblTxn[spend], tblTxn[is_fraud], 1, tblTxn[txn_date], ">="&B1, tblTxn[txn_date], "<"&B2)\` |
| Fraud rate | fraud transactions ÷ spending transactions (format as %) |

Why formulas with date cells? Next month you change **B1/B2**, refresh, and the whole report updates. That is what "build it to be refreshed" means.

> **Tip:** Cross-check: the KPI total spend must equal the 2025 grand total of your monthly pivot. If two methods disagree, find out why before you send anything.

## Step 4: One chart

From the monthly pivot, insert a **line** (or column) PivotChart of spend by month. Title it with the insight, e.g. *"2025 spending peaked in [month]; fraud clustered in [month]"*, filled in with **your** numbers. Declutter: hide field buttons, remove gridlines, format the axis as $K.

Optional: a sorted bar chart of spend by category, with Travel highlighted.

## Step 5: Written insights (the part most candidates skip)

Under the chart write **3-5 bullets**, each with a number and a "so what":

- *"Customers spent $X in 2025 across N transactions (avg $Y per transaction)."*
- *"Travel was Z% of spending, by far the largest category, so travel-partner promotions have the biggest lever."*
- *"We confirmed F fraud transactions ($D, a rate of R%). M was the worst month; recommend reviewing alerts for that period."*
- *"Mass-segment customers drive S% of spend; Private customers spend the most per customer."*

End with **one recommendation** and **one caveat** (e.g. "fraud labels lag by 30-60 days, so December may be understated").

## Make it a portfolio piece

- Save as \`finance-monthly-report.xlsx\` in your GitHub portfolio repo with a short README: question, data, steps, 3 insights, screenshot.
- Recruiters for Chicago finance roles scan for exactly these words: **Power Query, PivotTables, SUMIFS, KPI, fraud rate, monthly reporting**.
`,
    resources: [
      yt('Excel monthly financial report pivot table dashboard tutorial', 'Building a monthly report in Excel'),
      yt('Excel KPI dashboard SUMIFS COUNTIFS tutorial', 'KPI blocks with SUMIFS/COUNTIFS'),
      yt('Power Query merge multiple tables Excel tutorial', 'Merging several tables with Power Query'),
    ],
    practice: [
      {
        id: 'excel-10-p1', type: 'computed', concept: 'data-modeling',
        prompt: '**Step 1 check.** After both merges, how many rows does `tblTxn` have?',
        query: 'SELECT COUNT(*) FROM transactions t LEFT JOIN accounts a ON a.account_id = t.account_id LEFT JOIN customers c ON c.customer_id = a.customer_id',
        tolerance: 0,
        hint: 'A left join on a unique key never changes the number of rows of the left table.',
        explanation: 'Still 6,000. account_id is unique in accounts and customer_id is unique in customers, so each transaction matches at most one row. If you ever see more rows after a merge, your lookup key has duplicates.',
      },
      {
        id: 'excel-10-p2', type: 'computed', concept: 'sumifs',
        prompt: '**Step 3.** What is **total spend in 2025** (positive dollars, deposits excluded)? Round to 2 decimals.',
        query: `SELECT -SUM(amount) FROM transactions WHERE ${SPEND_2025}`,
        tolerance: 0.01,
        hint: '=SUMIFS(tblTxn[spend], tblTxn[txn_date], ">="&B1, tblTxn[txn_date], "<"&B2), with B1 = 1/1/2025 and B2 = 1/1/2026.',
        explanation: 'Because the `spend` column is 0 for deposits, you do not need a category criterion. Without the helper column: `=-SUMIFS(tblTxn[amount], tblTxn[category], "<>Deposit", …dates…)`.',
      },
      {
        id: 'excel-10-p3', type: 'computed', concept: 'pivot-monthly',
        prompt: '**Step 2.** In your monthly pivot for 2025, which month has the **highest** spend? Enter that month\'s spend (positive), rounded to 2 decimals.',
        query: `SELECT MAX(s) FROM (SELECT -SUM(amount) AS s FROM transactions WHERE ${SPEND_2025} GROUP BY strftime('%m', txn_date))`,
        tolerance: 0.01,
        hint: 'Sort the pivot by Sum of spend (descending), or just scan the 12 rows.',
        explanation: 'Your chart title should name this month. A manager\'s first question will be "why was that month high?", so check which categories drove it (drag category into Columns).',
      },
      {
        id: 'excel-10-p4', type: 'computed', concept: 'countifs',
        prompt: '**Step 3.** How many **fraud** transactions were there in 2025?',
        query: "SELECT COUNT(*) FROM transactions WHERE is_fraud = 1 AND txn_date >= '2025-01-01' AND txn_date < '2026-01-01'",
        tolerance: 0,
        hint: '=COUNTIFS(tblTxn[is_fraud], 1, tblTxn[txn_date], ">="&B1, tblTxn[txn_date], "<"&B2)',
        explanation: 'Fraud only occurs on spending transactions in this data, so no category criterion is needed. Confirm it against the Sum of is_fraud column in your pivot.',
      },
      {
        id: 'excel-10-p5', type: 'computed', concept: 'kpi-rates',
        prompt: '**Step 3.** What is the 2025 **fraud rate** (fraud transactions ÷ spending transactions)? Enter as a percentage with **2 decimals** (e.g. 1.23).',
        query: `SELECT 100.0 * SUM(is_fraud) / COUNT(*) FROM transactions WHERE ${SPEND_2025}`,
        tolerance: 0.01,
        hint: 'Denominator: =COUNTIFS(tblTxn[category], "<>Deposit", …2025 dates…).',
        explanation: 'Rates need the right denominator: spending transactions only, since deposits can\'t be card fraud here. Including deposits would understate the rate.',
      },
      {
        id: 'excel-10-p6', type: 'computed', concept: 'segment-analysis',
        prompt: '**Step 5 input.** Using the `segment` column from the merge, what share of 2025 spend comes from the **Mass** segment? Enter as a percentage with 1 decimal.',
        query: `SELECT 100.0 * SUM(CASE WHEN c.segment = 'Mass' THEN -t.amount ELSE 0 END) / SUM(-t.amount) FROM transactions t JOIN accounts a ON a.account_id = t.account_id JOIN customers c ON c.customer_id = a.customer_id WHERE ${SPEND_2025_T}`,
        tolerance: 0.05,
        hint: 'Pivot: segment in Rows, Sum of spend in Values, Show Values As % of Grand Total, filtered to 2025.',
        explanation: 'Mass customers are the majority of customers, so they drive most of the spend. For the "per customer" view, divide by a distinct count of customer_id (check "Add this data to the Data Model" when creating the pivot to unlock **Distinct Count**).',
      },
    ],
    quiz: [
      {
        id: 'excel-10-q1', type: 'computed', concept: 'kpi-rates',
        prompt: 'What was the **average spending transaction** in 2025 (total spend ÷ number of spending transactions), in positive dollars rounded to 2 decimals?',
        query: `SELECT -AVG(amount) FROM transactions WHERE ${SPEND_2025}`,
        tolerance: 0.01,
        explanation: 'Total spend ÷ COUNTIFS of non-Deposit 2025 transactions. Or a pivot with Average of spend filtered to non-Deposit 2025 rows.',
      },
      {
        id: 'excel-10-q2', type: 'computed', concept: 'sumifs',
        prompt: 'What were total **fraud dollars** in 2025 (positive), rounded to 2 decimals?',
        query: "SELECT -SUM(amount) FROM transactions WHERE is_fraud = 1 AND txn_date >= '2025-01-01' AND txn_date < '2026-01-01'",
        tolerance: 0.01,
        explanation: '`=SUMIFS(tblTxn[spend], tblTxn[is_fraud], 1, tblTxn[txn_date], ">="&B1, tblTxn[txn_date], "<"&B2)`. Fraud amounts in this data are about 4× a normal purchase, a pattern worth calling out.',
      },
      {
        id: 'excel-10-q3', type: 'computed', concept: 'pivot-monthly',
        prompt: 'In which **2025 month number** (1-12) did the most fraud transactions occur?',
        query: "SELECT m FROM (SELECT CAST(strftime('%m', txn_date) AS INTEGER) AS m, SUM(is_fraud) AS f FROM transactions WHERE txn_date >= '2025-01-01' AND txn_date < '2026-01-01' GROUP BY m ORDER BY f DESC LIMIT 1)",
        tolerance: 0,
        explanation: 'Sum of is_fraud by month in your pivot (or sort descending). Add conditional-formatting data bars to that column to make the spike obvious.',
      },
      {
        id: 'excel-10-q4', type: 'computed', concept: 'segment-analysis',
        prompt: 'What was 2025 spend (positive, 2 decimals) by customers based in **Illinois** (`state` = IL, from the customers merge)?',
        query: `SELECT -SUM(t.amount) FROM transactions t JOIN accounts a ON a.account_id = t.account_id JOIN customers c ON c.customer_id = a.customer_id WHERE c.state = 'IL' AND ${SPEND_2025_T}`,
        tolerance: 0.01,
        explanation: '`=SUMIFS(tblTxn[spend], tblTxn[state], "IL", …2025 dates…)`. Chicago, Naperville and Evanston customers are all IL. Regional cuts like this are common requests at Chicago banks.',
      },
      {
        id: 'excel-10-q5', type: 'computed', concept: 'pivot-category',
        prompt: 'What share of 2025 spend was **Travel**? Enter as a percentage with 1 decimal.',
        query: `SELECT 100.0 * SUM(CASE WHEN category = 'Travel' THEN amount ELSE 0 END) / SUM(amount) FROM transactions WHERE ${SPEND_2025}`,
        tolerance: 0.05,
        explanation: 'Category pivot with Sum of spend shown as % of Grand Total, filtered to 2025 and excluding Deposit.',
      },
      {
        id: 'excel-10-q6', type: 'mcq', concept: 'insights',
        prompt: 'Which bullet is the best written insight for the report?',
        choices: [
          'Here is the fraud pivot table.',
          'Fraud went up and down during the year.',
          'Fraud was [rate]% of 2025 spending transactions and peaked in [month], so we recommend reviewing alert rules for that month.',
          'SUM of is_fraud = 30.',
        ],
        answer: 2,
        explanation: 'A good insight has a number, a comparison or pattern, and a "so what" (recommendation).',
      },
      {
        id: 'excel-10-q7', type: 'mcq', concept: 'refreshable-reports',
        prompt: 'Next month a new transactions file arrives. With the setup from this case study, what is the fastest correct way to update the report?',
        choices: [
          'Rebuild all pivots and formulas',
          'Replace the CSV (same name/location), Data → Refresh All, and update the date cells in the KPI block',
          'Copy and paste the new rows under the old pivot',
          'Email the CSV to your manager',
        ],
        answer: 1,
        explanation: 'Power Query replays the cleaning and merges, the Table feeds the pivots, and the KPI formulas read the date cells. That is a refreshable report.',
      },
    ],
    takeaways: [
      'Model first (merge into one clean table), then summarize (pivots + SUMIFS/COUNTIFS), then communicate (one chart + insights).',
      'Define every metric (spend, fraud rate) and cross-check totals two ways before sharing.',
      'Drive KPI formulas from date cells and Power Query so next month is just Refresh All.',
      'Insights = number + pattern + so what; end with a recommendation and a caveat.',
    ],
    tips: [
      'Put this report in your GitHub portfolio with screenshots and a README; it maps directly to Chicago bank and fintech analyst job descriptions.',
      'Practice rebuilding it from scratch in under 45 minutes. Timed Excel tests are common in finance analyst interviews.',
    ],
    reflection: 'Write the 3-bullet executive summary of your 2025 report (with your actual numbers), plus one recommendation and one caveat.',
  },
];
