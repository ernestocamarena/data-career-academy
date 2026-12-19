import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const exceljet = (fn: string, title: string) => ({ title: `Exceljet: ${title}`, url: `https://exceljet.net/functions/${fn}-function`, kind: 'docs' as const });

export const excelEssentialsLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'excel-1',
    title: 'Cell references and formulas',
    minutes: 45,
    downloads: ['encounters', 'subscriptions'],
    objectives: [
      'Write formulas with operators, functions and ranges',
      'Choose relative, absolute ($A$1) or mixed ($A1, A$1) references and toggle them with F4',
      'Fill a formula down a whole column and predict how references shift',
      'Recognize and fix #DIV/0!, #N/A, #VALUE! and #REF! errors',
    ],
    body: `
## Formulas: the basics

Every formula starts with **\`=\`**. A formula can use numbers, cell references, operators and functions:

\`\`\`text
=H2-I2                 charge minus paid for this row
=SUM(H2:H3001)         add up a range
=AVERAGE(I:I)          whole column I (blanks are ignored)
=ROUND(H2*1.03, 2)     functions can be nested
\`\`\`

A **range** is written \`first:last\`: \`H2:H3001\` is one column, \`A1:K3001\` is a block, \`H:H\` is the entire column.

### Order of operations

Excel follows normal math order: **parentheses → \`^\` (power) → \`*\` and \`/\` → \`+\` and \`-\`**.

| Formula | Result | Why |
|---|---|---|
| \`=2+3*4\` | 14 | multiply first |
| \`=(2+3)*4\` | 20 | parentheses first |
| \`=2^3*2\` | 16 | power first |

When in doubt, add parentheses. They cost nothing and make formulas readable.

## Opening the practice files

Download **encounters.csv** above and double-click it. Excel opens it as a sheet named \`encounters\`. Columns for this lesson:

| Col | encounters | | Col | encounters |
|---|---|---|---|---|
| A | encounter_id | | G | diagnosis |
| B | patient_id | | H | total_charge |
| C | provider_id | | I | paid_amount (blank = claim pending) |
| D | encounter_date | | J | length_of_stay |
| E | encounter_type | | K | readmitted_30d |
| F | diagnosis_code | | | |

Data runs from row 2 to row 3001 (row 1 is the header). Before you do anything else: **File → Save As → Excel Workbook (.xlsx)**. CSV files can't keep formulas, formatting or extra sheets.

## Relative vs absolute vs mixed references

When you copy or fill a formula, Excel **shifts its references** by the same distance you moved. That's usually what you want, and sometimes exactly what you don't.

| Reference | Filled down | Filled right | Use for |
|---|---|---|---|
| \`A2\` (relative) | A3, A4… | B2, C2… | row-by-row calculations |
| \`$A$2\` (absolute) | stays $A$2 | stays $A$2 | a single input cell (rate, target, total) |
| \`$A2\` (mixed) | $A3, $A4… | stays $A2 | lock the **column** |
| \`A$2\` (mixed) | stays A$2 | B$2, C$2… | lock the **row** |

The \`$\` means "don't move this part". Read \`$A2\` as "always column A, row follows me".

**Example: a what-if price increase.** Put \`0.03\` in cell N1 (label it in M1). In L2:

\`\`\`text
=H2*(1+$N$1)
\`\`\`

Fill down: \`H2\` becomes \`H3\`, \`H4\`… but \`$N$1\` stays pinned. Change N1 to 0.05 and the whole column updates. That's how analysts build **assumption cells** instead of hard-coding numbers.

> **Tip:** Click inside a reference in the formula bar and press **F4** to cycle: \`A1\` → \`$A$1\` → \`A$1\` → \`$A1\` → \`A1\`.

### Filling down fast

- Double-click the **fill handle** (small square at the bottom-right of the selected cell): it fills down as far as the neighboring column has data. On 3,000 rows this beats dragging.
- Or select the cell, **Ctrl+Shift+↓** to extend the selection, then **Ctrl+D** to fill down.
- **Ctrl+\`** (grave accent) toggles showing formulas instead of results, great for checking your references.

## Errors you'll meet

| Error | Meaning | Typical cause |
|---|---|---|
| \`#DIV/0!\` | divided by zero or blank | \`=H2/J2\` when length_of_stay is 0 |
| \`#N/A\` | value not available | a lookup that found no match |
| \`#VALUE!\` | wrong type | \`="abc"*2\`, or text that looks like a number |
| \`#REF!\` | reference no longer exists | you deleted a row/column a formula used |
| \`#NAME?\` | Excel doesn't recognize a name | typo like \`=SUMM(…)\` |

Errors **spread**: \`=SUM(L:L)\` returns \`#DIV/0!\` if any cell in L is \`#DIV/0!\`. You'll learn to handle them with IFERROR in the next lesson.

## Blanks matter

\`paid_amount\` is blank for pending claims. Different functions treat blanks differently:

\`\`\`text
=COUNT(I2:I3001)        counts numbers only (claims that were paid)
=COUNTA(I2:I3001)       counts non-empty cells (numbers or text)
=COUNTBLANK(I2:I3001)   counts empty cells (pending claims)
=AVERAGE(I2:I3001)      ignores blanks, like SQL AVG ignores NULL
=H2-I2                  a blank is treated as 0 in arithmetic!
\`\`\`

## Preview: Excel Tables

Click anywhere in the data and press **Ctrl+T** → OK. You get an **Excel Table** with banding, filters and a name (Table Design → Table Name, e.g. \`Encounters\`). Formulas can then use **structured references**:

\`\`\`text
=SUM(Encounters[total_charge])
=[@total_charge]*(1+$N$1)      inside the table: "this row's total_charge"
\`\`\`

Tables grow automatically when you add rows, and formulas in a new column fill down by themselves. Most analysts convert raw data to a Table first.

## SQL ↔ Excel

| SQL | Excel |
|---|---|
| \`SELECT total_charge * 1.03 AS new_charge\` | a new column \`=H2*1.03\`, filled down |
| \`SUM(total_charge)\` | \`=SUM(H2:H3001)\` |
| \`AVG(paid_amount)\` (ignores NULL) | \`=AVERAGE(I2:I3001)\` (ignores blanks) |
| \`COUNT(paid_amount)\` | \`=COUNT(I2:I3001)\` |
`,
    resources: [
      yt('Excel absolute relative mixed cell references F4 tutorial', 'Absolute vs relative references'),
      yt('Excel formulas for beginners fill handle order of operations', 'Excel formula basics'),
      { title: 'Microsoft Support: Switch between relative, absolute and mixed references', url: 'https://support.microsoft.com/en-us/search/results?query=switch+between+relative+absolute+and+mixed+references', kind: 'docs' },
    ],
    practice: [
      {
        id: 'excel-1-p1', type: 'computed', concept: 'sum-basics',
        prompt: 'Open **encounters.csv**. In an empty cell, compute the **total of `total_charge`** (column H) for all encounters. Enter it rounded to 2 decimals.',
        query: 'SELECT ROUND(SUM(total_charge), 2) FROM encounters',
        tolerance: 0.01,
        hint: 'Use =SUM(H2:H3001) or =SUM(H:H). Format the cell with 2 decimals (or wrap in ROUND) before reading the value.',
        explanation: '`=SUM(H2:H3001)`. That is the total billed across all 3,000 encounters (about $15.4M).',
      },
      {
        id: 'excel-1-p2', type: 'computed', concept: 'absolute-refs',
        prompt: 'In **encounters**, type `0.03` in cell **N1** (a 3% price-increase assumption). In **L2** write a formula for the new charge that uses an **absolute** reference to N1, fill it down to row 3001, then **sum column L**. Enter the sum rounded to 2 decimals.',
        query: 'SELECT ROUND(SUM(total_charge) * 1.03, 2) FROM encounters',
        tolerance: 0.01,
        hint: 'In L2: =H2*(1+$N$1). Double-click the fill handle to fill down, then =SUM(L2:L3001).',
        explanation: '`L2: =H2*(1+$N$1)`, filled down, then `=SUM(L2:L3001)`. If you forgot the dollar signs, L3 would point to N2 (empty), and every row after the first would just repeat the old charge. That is the classic relative-reference bug.',
      },
      {
        id: 'excel-1-p3', type: 'computed', concept: 'blanks',
        prompt: 'How many encounters have a **pending claim**, i.e. a **blank** `paid_amount` (column I)?',
        query: 'SELECT COUNT(*) FROM encounters WHERE paid_amount IS NULL',
        tolerance: 0,
        hint: 'COUNTBLANK counts empty cells. Use a bounded range (I2:I3001), not I:I, or you will also count the million empty rows below the data.',
        explanation: '`=COUNTBLANK(I2:I3001)`. Equivalent: `=ROWS(I2:I3001)-COUNT(I2:I3001)`. In SQL: `WHERE paid_amount IS NULL`.',
      },
      {
        id: 'excel-1-p4', type: 'computed', concept: 'blanks',
        prompt: 'What is the **average `paid_amount`** across encounters (pending claims excluded, as Excel does by default)? Round to 2 decimals.',
        query: 'SELECT ROUND(AVG(paid_amount), 2) FROM encounters',
        tolerance: 0.01,
        hint: '=AVERAGE(I2:I3001). AVERAGE skips blank cells.',
        explanation: '`=AVERAGE(I2:I3001)` ignores blanks exactly like SQL `AVG(paid_amount)` ignores NULLs. If blanks were treated as 0, the average would be lower and wrong.',
      },
      {
        id: 'excel-1-p5', type: 'computed', concept: 'excel-errors',
        prompt: 'In an empty column of **encounters**, compute **charge per day of stay** with `=H2/J2` and fill it down. How many rows show **#DIV/0!**?',
        query: 'SELECT COUNT(*) FROM encounters WHERE length_of_stay = 0',
        tolerance: 0,
        hint: 'Count the errors with =COUNTIF(L2:L3001,"#DIV/0!"), or count the zeros that cause them: =COUNTIF(J2:J3001,0).',
        explanation: '`length_of_stay` is 0 for every non-Inpatient visit, so dividing by it fails. `=COUNTIF(J2:J3001,0)` gives the same count as the error count. You will fix this with IFERROR / IF in the next lesson.',
      },
    ],
    quiz: [
      {
        id: 'excel-1-q1', type: 'mcq', concept: 'absolute-refs',
        prompt: 'Cell C2 contains `=A2*$B$1`. You copy C2 down to **C5**. What formula is in C5?',
        choices: ['=A2*$B$1', '=A5*$B$1', '=A5*$B$4', '=A5*B4'],
        answer: 1,
        explanation: 'The relative part (A2) shifts down 3 rows to A5; the absolute part ($B$1) stays fixed.',
      },
      {
        id: 'excel-1-q2', type: 'mcq', concept: 'mixed-refs',
        prompt: 'What does the reference `$A2` lock?',
        choices: ['Both the column and the row', 'Only the column (A); the row changes when filled down', 'Only the row (2); the column changes when filled right', 'Nothing; the $ is ignored'],
        answer: 1,
        explanation: 'The $ sits in front of the part it locks. `$A2` = column locked, row relative. `A$2` would lock the row.',
      },
      {
        id: 'excel-1-q3', type: 'numeric', concept: 'order-of-operations',
        prompt: 'What does `=2+3*4^2` return?',
        answer: 50,
        explanation: 'Power first: 4^2 = 16. Then multiply: 3*16 = 48. Then add: 2+48 = 50.',
      },
      {
        id: 'excel-1-q4', type: 'mcq', concept: 'excel-errors',
        prompt: 'You delete column D, and a formula that used D2 now shows an error. Which one?',
        choices: ['#N/A', '#VALUE!', '#REF!', '#DIV/0!'],
        answer: 2,
        explanation: '#REF! means the referenced cell no longer exists. Ctrl+Z immediately, or rewrite the formula.',
      },
      {
        id: 'excel-1-q5', type: 'computed', concept: 'sum-basics',
        prompt: 'In **encounters**, what is the **total `paid_amount`** (column I) received across all encounters? Round to 2 decimals.',
        query: 'SELECT ROUND(SUM(paid_amount), 2) FROM encounters',
        tolerance: 0.01,
        explanation: '`=SUM(I2:I3001)`. SUM skips blanks, so pending claims simply add nothing.',
      },
      {
        id: 'excel-1-q6', type: 'computed', concept: 'sum-basics',
        prompt: 'In **encounters**, what is the **average `total_charge`** per encounter? Round to 2 decimals.',
        query: 'SELECT ROUND(AVG(total_charge), 2) FROM encounters',
        tolerance: 0.01,
        explanation: '`=AVERAGE(H2:H3001)`.',
      },
      {
        id: 'excel-1-q7', type: 'computed', concept: 'fill-down',
        prompt: 'Open **subscriptions.csv** (column F = `monthly_price`). Add a column `annual_price` = monthly price × 12, fill it down for every subscription, and enter the **sum of that column**.',
        query: 'SELECT SUM(monthly_price) * 12 FROM subscriptions',
        tolerance: 0.01,
        explanation: '`H2: =F2*12`, filled down to the last row (row 296), then `=SUM(H2:H296)`. (Same as `=SUM(F2:F296)*12`.)',
      },
    ],
    takeaways: [
      'Relative references move when you fill; $ locks the column, the row, or both. Toggle with F4.',
      'Put assumptions (rates, targets) in their own cell and reference it absolutely.',
      'Blanks are ignored by SUM/AVERAGE/COUNT but treated as 0 in arithmetic.',
      'Use bounded ranges (H2:H3001) or Tables when counting blanks; save CSVs as .xlsx before building formulas.',
    ],
    tips: [
      'Press Ctrl+` to show all formulas at once. It is the quickest way to spot a reference that should have been absolute.',
      'Save every practice file as .xlsx in a "data-career-academy" folder. Several later lessons reuse them.',
    ],
    reflection: 'Explain to a coworker the difference between A2, $A$2, $A2 and A$2, using the 3% price-increase example.',
  },
  // ------------------------------------------------------------------
  {
    id: 'excel-2',
    title: 'Logic: IF, IFS, AND/OR, IFERROR',
    minutes: 45,
    downloads: ['encounters', 'customers', 'transactions', 'subscriptions'],
    objectives: [
      'Write IF formulas that return labels or 1/0 flags',
      'Bucket values with nested IF or IFS (the Excel version of CASE WHEN)',
      'Combine conditions with AND, OR and NOT',
      'Handle blanks and errors with IF(…="") and IFERROR',
    ],
    body: `
## IF: one condition, two outcomes

\`\`\`text
=IF(logical_test, value_if_true, value_if_false)

=IF(H2>=10000, "High cost", "Normal")
=IF(E2="Inpatient", 1, 0)
\`\`\`

Comparison operators: \`=  <>  >  >=  <  <=\`. Text goes in double quotes and is **case-insensitive** (\`"inpatient"\` matches \`Inpatient\`).

### Flags: the analyst's favorite trick

Return **1/0 instead of text** and you can SUM or AVERAGE the column:

\`\`\`text
L2: =IF(H2>=10000, 1, 0)       high-cost flag
=SUM(L2:L3001)                  how many high-cost encounters
=AVERAGE(L2:L3001)              share of encounters that are high-cost
\`\`\`

The average of a 0/1 flag is a **rate**. Readmission rate, churn rate, fraud rate: all averages of flags.

## Buckets: nested IF vs IFS

SQL's \`CASE WHEN\` checks conditions top to bottom; so does Excel.

\`\`\`text
Nested IF:
=IF(H2>=10000, "High", IF(H2>=2000, "Medium", "Low"))

IFS (Excel 2019 / 365), easier to read:
=IFS(H2>=10000, "High", H2>=2000, "Medium", TRUE, "Low")
\`\`\`

- The **first** true condition wins, so order thresholds from highest to lowest.
- IFS has no "else": the final \`TRUE, "Low"\` acts as the ELSE. Without it, unmatched rows return **#N/A**.

| SQL | Excel |
|---|---|
| \`CASE WHEN x >= 10000 THEN 'High'\` | \`IFS(H2>=10000, "High",\` |
| \`WHEN x >= 2000 THEN 'Medium'\` | \`H2>=2000, "Medium",\` |
| \`ELSE 'Low' END\` | \`TRUE, "Low")\` |

## AND, OR, NOT

\`\`\`text
=AND(E2="Emergency", H2>=5000)            both must be TRUE
=OR(E2="Emergency", E2="Inpatient")       at least one TRUE
=NOT(E2="Telehealth")                     flips TRUE/FALSE

=IF(AND(OR(E2="Emergency", E2="Inpatient"), H2>=5000), 1, 0)
\`\`\`

Note Excel's syntax: the function comes **first** with conditions as arguments, unlike SQL's \`a AND b\`.

## Blanks: the silent trap

In a comparison, a blank cell acts like **0** (or empty text). In **customers**, \`credit_score\` (column F) is blank when not on file:

\`\`\`text
=IFS(F2>=740, "Excellent", F2>=670, "Good", TRUE, "Fair")
\`\`\`

A blank score lands in **"Fair"**. That's wrong: we don't know the score. Handle blanks first:

\`\`\`text
=IF(F2="", "Unknown", IFS(F2>=740, "Excellent", F2>=670, "Good", TRUE, "Fair"))
\`\`\`

SQL has the same trap from a different angle: \`NULL >= 740\` is unknown, so a NULL score also falls through to the ELSE. In both tools, decide explicitly where missing values go.

## IFERROR: replace errors with something useful

\`\`\`text
=IFERROR(H2/J2, "")       charge per day; blank instead of #DIV/0!
=IFERROR(XLOOKUP(…), "Not found")
\`\`\`

Use IFERROR on **expected** errors only. Wrapping everything hides real mistakes. A more precise alternative is to test the cause: \`=IF(J2=0, "", H2/J2)\`.

> **Tip:** AVERAGE ignores the empty text \`""\` that IFERROR returns, so \`=AVERAGE(L2:L3001)\` over that column gives the average for inpatient stays only.

## Counting your labels

Once a column has labels, count them with COUNTIF (more in the next lesson):

\`\`\`text
=COUNTIF(M2:M3001, "Medium")
\`\`\`

Or select the column and glance at the **status bar** (bottom right) for Count / Sum / Average.
`,
    resources: [
      exceljet('if', 'IF function'),
      exceljet('ifs', 'IFS function'),
      yt('Excel IF IFS AND OR IFERROR tutorial', 'IF, IFS, AND/OR in Excel'),
    ],
    practice: [
      {
        id: 'excel-2-p1', type: 'computed', concept: 'if-flags',
        prompt: 'In **encounters**, add a flag column `high_cost` that is **1 when `total_charge` (H) is 10,000 or more**, else 0. Enter the sum of the flag column.',
        query: 'SELECT COUNT(*) FROM encounters WHERE total_charge >= 10000',
        tolerance: 0,
        hint: 'L2: =IF(H2>=10000,1,0), fill down, then =SUM(L2:L3001).',
        explanation: '`=IF(H2>=10000,1,0)` filled down, then `=SUM(L2:L3001)`. Shortcut: `=COUNTIF(H2:H3001,">=10000")`. Note `>=`: a charge of exactly 10,000 counts.',
      },
      {
        id: 'excel-2-p2', type: 'computed', concept: 'ifs-buckets',
        prompt: 'In **encounters**, label each row with a `cost_band`: **"High"** if total_charge ≥ 10,000, **"Medium"** if ≥ 2,000, otherwise **"Low"**. How many encounters are **Medium**?',
        query: 'SELECT COUNT(*) FROM encounters WHERE total_charge >= 2000 AND total_charge < 10000',
        tolerance: 0,
        hint: '=IFS(H2>=10000,"High",H2>=2000,"Medium",TRUE,"Low"), then =COUNTIF(M2:M3001,"Medium").',
        explanation: '`=IFS(H2>=10000,"High",H2>=2000,"Medium",TRUE,"Low")` then `=COUNTIF(M2:M3001,"Medium")`. Because High is tested first, Medium only receives charges from 2,000 up to just under 10,000.',
      },
      {
        id: 'excel-2-p3', type: 'computed', concept: 'blanks-in-if',
        prompt: 'Open **customers.csv** (F = `credit_score`, blank = not on file). Create a `credit_tier`: **"Unknown"** if blank, **"Excellent"** ≥ 740, **"Good"** ≥ 670, else **"Fair"**. How many customers are **Fair**?',
        query: 'SELECT COUNT(*) FROM customers WHERE credit_score IS NOT NULL AND credit_score < 670',
        tolerance: 0,
        hint: 'Test for blank first: =IF(F2="","Unknown",IFS(F2>=740,"Excellent",F2>=670,"Good",TRUE,"Fair")).',
        explanation: '`=IF(F2="","Unknown",IFS(F2>=740,"Excellent",F2>=670,"Good",TRUE,"Fair"))`, then `=COUNTIF(H2:H401,"Fair")`. Without the blank check, the customers with no score would be wrongly counted as Fair (blank acts like 0).',
      },
      {
        id: 'excel-2-p4', type: 'computed', concept: 'and-or',
        prompt: 'In **encounters**, flag rows that are **(Emergency OR Inpatient) AND total_charge ≥ 5,000**. How many rows are flagged?',
        query: "SELECT COUNT(*) FROM encounters WHERE encounter_type IN ('Emergency','Inpatient') AND total_charge >= 5000",
        tolerance: 0,
        hint: '=IF(AND(OR(E2="Emergency",E2="Inpatient"),H2>=5000),1,0), then SUM.',
        explanation: '`=IF(AND(OR(E2="Emergency",E2="Inpatient"),H2>=5000),1,0)`. The OR is nested inside the AND, just like the parentheses in SQL: `WHERE (type = \'Emergency\' OR type = \'Inpatient\') AND total_charge >= 5000`.',
      },
      {
        id: 'excel-2-p5', type: 'computed', concept: 'iferror',
        prompt: 'In **encounters**, compute **charge per day** `=total_charge / length_of_stay`, but return an empty string instead of #DIV/0! when the stay is 0. What is the **average** of that column? Round to 2 decimals.',
        query: 'SELECT ROUND(AVG(total_charge * 1.0 / length_of_stay), 2) FROM encounters WHERE length_of_stay > 0',
        tolerance: 0.01,
        hint: '=IFERROR(H2/J2,"") filled down, then =AVERAGE(of that column). AVERAGE skips "" text.',
        explanation: '`=IFERROR(H2/J2,"")` (or `=IF(J2=0,"",H2/J2)`), then `=AVERAGE(L2:L3001)`. Only inpatient stays have a number, so this is the average charge per inpatient day.',
      },
    ],
    quiz: [
      {
        id: 'excel-2-q1', type: 'mcq', concept: 'ifs-buckets',
        prompt: 'A2 contains 75. What does `=IF(A2>100,"High",IF(A2>50,"Med","Low"))` return?',
        choices: ['High', 'Med', 'Low', '#N/A'],
        answer: 1,
        explanation: '75 > 100 is FALSE, so Excel evaluates the inner IF: 75 > 50 is TRUE → "Med".',
      },
      {
        id: 'excel-2-q2', type: 'mcq', concept: 'ifs-buckets',
        prompt: 'H2 contains 500. What does `=IFS(H2>=10000,"High",H2>=2000,"Medium")` return?',
        choices: ['"Low"', 'An empty cell', '#N/A', 'FALSE'],
        answer: 2,
        explanation: 'No condition is TRUE and there is no `TRUE, "Low"` fallback, so IFS returns #N/A. Always end IFS with a TRUE catch-all.',
      },
      {
        id: 'excel-2-q3', type: 'multi', concept: 'and-or',
        prompt: 'A1 contains 10. Which formulas return **TRUE**?',
        choices: ['=AND(A1>5, A1<20)', '=OR(A1>50, A1=10)', '=NOT(A1=10)', '=AND(A1>5, A1>20)'],
        answers: [0, 1],
        explanation: 'AND needs every condition TRUE (10>5 and 10<20 ✓). OR needs at least one (A1=10 ✓). NOT(TRUE) is FALSE. 10>20 fails the last AND.',
      },
      {
        id: 'excel-2-q4', type: 'computed', concept: 'if-flags',
        prompt: 'Open **transactions.csv** (D = `amount`, spending is negative). Flag **large purchases: amount of -500 or less** (i.e. spending of $500 or more). How many transactions are flagged?',
        query: 'SELECT COUNT(*) FROM transactions WHERE amount <= -500',
        tolerance: 0,
        explanation: '`=IF(D2<=-500,1,0)` filled down and summed, or `=COUNTIF(D2:D6001,"<=-500")`. With negative spending, "bigger purchase" means "more negative", so the comparison flips to <=.',
      },
      {
        id: 'excel-2-q5', type: 'computed', concept: 'rates',
        prompt: 'Open **subscriptions.csv** (G = `status`). Create a churn flag (1 if status is "canceled", else 0) and compute the **churn rate** as the average of the flag. Enter it as a decimal (e.g. 0.123), rounded to 3 decimals.',
        query: "SELECT ROUND(AVG(CASE WHEN status = 'canceled' THEN 1.0 ELSE 0 END), 3) FROM subscriptions",
        tolerance: 0.001,
        explanation: '`H2: =IF(G2="canceled",1,0)`, filled down, then `=AVERAGE(H2:H296)`. The average of a 0/1 flag is the share of rows where it is 1.',
      },
      {
        id: 'excel-2-q6', type: 'computed', concept: 'and-or',
        prompt: 'In **encounters**, flag rows where the patient was **readmitted within 30 days (K = 1) OR stayed 7+ days (J ≥ 7)**. How many rows are flagged?',
        query: 'SELECT COUNT(*) FROM encounters WHERE readmitted_30d = 1 OR length_of_stay >= 7',
        tolerance: 0,
        explanation: '`=IF(OR(K2=1,J2>=7),1,0)` then SUM. A row meeting both conditions is still counted once, which a simple COUNTIF + COUNTIF would double count.',
      },
      {
        id: 'excel-2-q7', type: 'mcq', concept: 'blanks-in-if',
        prompt: 'F2 is **blank**. What does `=IF(F2>=670,"Good","Fair")` return?',
        choices: ['"Good"', '"Fair"', '#VALUE!', 'An empty string'],
        answer: 1,
        explanation: 'A blank cell acts like 0 in a numeric comparison, and 0 >= 670 is FALSE → "Fair". Test `F2=""` first if missing values should be labeled separately.',
      },
    ],
    takeaways: [
      'IF returns one of two values; return 1/0 flags so you can SUM (count) or AVERAGE (rate) them.',
      'IFS = CASE WHEN: first TRUE wins, order thresholds high to low, end with TRUE as the ELSE.',
      'Blank cells act like 0 in comparisons: test F2="" first when missing data should be its own category.',
      'IFERROR is for expected errors; prefer testing the cause (IF(J2=0,…)) when you can.',
    ],
    tips: [
      'Build long formulas in steps: get the inner IFS working in one column, then wrap it with IF(F2="",…) once it is correct.',
    ],
    reflection: 'Explain why the average of a 0/1 flag column equals a rate, and give one healthcare, one finance and one product example.',
  },
  // ------------------------------------------------------------------
  {
    id: 'excel-3',
    title: 'Conditional aggregation: SUMIFS, COUNTIFS, AVERAGEIFS',
    minutes: 50,
    downloads: ['encounters', 'transactions', 'patients', 'subscriptions'],
    objectives: [
      'Sum, count and average with one or more conditions using SUMIFS, COUNTIFS and AVERAGEIFS',
      'Write criteria correctly: operators in quotes, cell references with &, wildcards, "<>" and ""',
      'Filter by date range with ">="&DATE(…)',
      'Find conditional extremes with MAXIFS and MINIFS',
      'Translate SQL WHERE + GROUP BY into an Excel summary table',
    ],
    body: `
## The *IFS family

| Function | Syntax | SQL equivalent |
|---|---|---|
| SUMIFS | \`=SUMIFS(sum_range, crit_range1, crit1, …)\` | \`SUM(x) WHERE …\` |
| COUNTIFS | \`=COUNTIFS(crit_range1, crit1, …)\` | \`COUNT(*) WHERE …\` |
| AVERAGEIFS | \`=AVERAGEIFS(avg_range, crit_range1, crit1, …)\` | \`AVG(x) WHERE …\` |
| MAXIFS / MINIFS | \`=MAXIFS(max_range, crit_range1, crit1, …)\` | \`MAX(x) WHERE …\` |

All conditions are combined with **AND**. All ranges must be the **same size** (\`H:H\` with \`E:E\` is fine; \`H2:H3001\` with \`E2:E100\` gives #VALUE!).

\`\`\`text
=SUMIFS(H:H, E:E, "Inpatient")                         total inpatient charges
=COUNTIFS(E:E, "Emergency", G:G, "Chest pain")          ER chest-pain visits
=AVERAGEIFS(I:I, E:E, "Outpatient")                     avg paid, outpatient (blanks ignored)
=MAXIFS(J:J, E:E, "Inpatient")                          longest inpatient stay
\`\`\`

> The older SUMIF / COUNTIF / AVERAGEIF (no S) handle one condition, and SUMIF puts the sum range **last**. Just use the IFS versions: they work for one condition too, and the argument order is consistent.

## Writing criteria

| Criterion | Meaning |
|---|---|
| \`"Inpatient"\` | equals (case-insensitive) |
| \`">5000"\` | greater than 5000; the operator goes **inside the quotes** |
| \`"<>Medicare"\` | not equal to Medicare (**includes blanks!**) |
| \`"<>"\` | not blank |
| \`""\` | blank |
| \`"*pain*"\` | contains "pain"; \`*\` = any characters, \`?\` = one character |
| \`">="&N1\` | compare to a cell: operator in quotes, joined with \`&\` |
| \`">="&DATE(2025,1,1)\` | on or after Jan 1, 2025 |

### Blanks behave differently from SQL

\`\`\`text
=COUNTIFS(H2:H501, "<>Medicare")     counts blank insurance too
\`\`\`

SQL's \`WHERE insurance_type <> 'Medicare'\` **drops** NULL rows. Excel's \`"<>Medicare"\` **keeps** blank cells. When counting blanks or "not equal", use a bounded range (\`H2:H501\`) or a Table column; with \`H:H\` you'd also count the million empty rows below the data.

## Date ranges

Dates are numbers underneath, so date criteria use comparison operators:

\`\`\`text
=COUNTIFS(E:E, "Emergency", D:D, ">="&DATE(2025,1,1), D:D, "<"&DATE(2026,1,1))
\`\`\`

Same pattern as SQL: **\`>= start AND < next period\`**. Notice you can repeat the same criteria range (\`D:D\`) twice.

> **Tip:** Put the start and end dates in cells (e.g. N1 and N2) and write \`">="&$N$1\`. Now one input changes the whole report.

## Building a summary table (WHERE + GROUP BY)

SQL:

\`\`\`sql
SELECT encounter_type, COUNT(*), SUM(total_charge)
FROM encounters
WHERE encounter_date >= '2025-01-01'
GROUP BY encounter_type;
\`\`\`

Excel: type the group labels in a column (or generate them with \`=UNIQUE(E2:E3001)\`), then:

\`\`\`text
     N              O                                              P
1                    Count                                          Charges
2  Outpatient     =COUNTIFS($E:$E,$N2,$D:$D,">="&DATE(2025,1,1))  =SUMIFS($H:$H,$E:$E,$N2,$D:$D,">="&DATE(2025,1,1))
3  Telehealth     (fill down)                                       (fill down)
\`\`\`

The mixed reference \`$N2\` keeps pointing at the label column as you fill, and \`$E:$E\` stays put if you copy the formula sideways. This "labels + *IFS formulas" layout is the backbone of most Excel reports, and the PivotTables in the next module do the same thing with clicks.

## Negative amounts (finance data)

In **transactions**, spending is negative. The **largest purchase** is the **minimum** amount:

\`\`\`text
=MINIFS(D:D, E:E, "Travel")      most negative = biggest Travel purchase
=-MINIFS(D:D, E:E, "Travel")     as a positive number
\`\`\`
`,
    resources: [
      exceljet('sumifs', 'SUMIFS function'),
      exceljet('countifs', 'COUNTIFS function'),
      yt('Excel SUMIFS COUNTIFS AVERAGEIFS multiple criteria dates tutorial', 'SUMIFS / COUNTIFS with multiple criteria'),
    ],
    practice: [
      {
        id: 'excel-3-p1', type: 'computed', concept: 'sumifs',
        prompt: 'In **encounters**, what is the **total `total_charge` for Inpatient encounters**? Round to 2 decimals.',
        query: "SELECT ROUND(SUM(total_charge), 2) FROM encounters WHERE encounter_type = 'Inpatient'",
        tolerance: 0.01,
        hint: '=SUMIFS(sum_range, criteria_range, criteria): sum column H where column E is "Inpatient".',
        explanation: '`=SUMIFS(H:H,E:E,"Inpatient")`. SQL: `SELECT SUM(total_charge) FROM encounters WHERE encounter_type = \'Inpatient\'`.',
      },
      {
        id: 'excel-3-p2', type: 'computed', concept: 'date-criteria',
        prompt: 'How many **Emergency** encounters happened in **calendar year 2025** (encounter_date from 2025-01-01 through 2025-12-31)?',
        query: "SELECT COUNT(*) FROM encounters WHERE encounter_type = 'Emergency' AND encounter_date >= '2025-01-01' AND encounter_date < '2026-01-01'",
        tolerance: 0,
        hint: 'COUNTIFS with three conditions: E:E = "Emergency", D:D ">="&DATE(2025,1,1), and D:D "<"&DATE(2026,1,1).',
        explanation: '`=COUNTIFS(E:E,"Emergency",D:D,">="&DATE(2025,1,1),D:D,"<"&DATE(2026,1,1))`. The operator stays inside quotes and the date is attached with &.',
      },
      {
        id: 'excel-3-p3', type: 'computed', concept: 'averageifs',
        prompt: 'What is the **average `paid_amount`** for **Outpatient** encounters with diagnosis **"Type 2 diabetes"** (pending/blank claims excluded)? Round to 2 decimals.',
        query: "SELECT ROUND(AVG(paid_amount), 2) FROM encounters WHERE encounter_type = 'Outpatient' AND diagnosis = 'Type 2 diabetes'",
        tolerance: 0.01,
        hint: '=AVERAGEIFS(I:I, E:E, "Outpatient", G:G, "Type 2 diabetes"). AVERAGEIFS ignores blank cells in the average range.',
        explanation: '`=AVERAGEIFS(I:I,E:E,"Outpatient",G:G,"Type 2 diabetes")`. Blank paid_amounts are skipped, matching SQL `AVG(paid_amount)`, which skips NULLs.',
      },
      {
        id: 'excel-3-p4', type: 'computed', concept: 'sumifs',
        prompt: 'Open **transactions.csv** (C = txn_date, D = amount, E = category). What was the **total Dining amount in 2025**? Enter it **as Excel shows it** (a negative number), rounded to 2 decimals.',
        query: "SELECT ROUND(SUM(amount), 2) FROM transactions WHERE category = 'Dining' AND txn_date >= '2025-01-01' AND txn_date < '2026-01-01'",
        tolerance: 0.01,
        hint: '=SUMIFS(D:D, E:E, "Dining", C:C, ">="&DATE(2025,1,1), C:C, "<"&DATE(2026,1,1))',
        explanation: '`=SUMIFS(D:D,E:E,"Dining",C:C,">="&DATE(2025,1,1),C:C,"<"&DATE(2026,1,1))`. The result is negative because spending is stored as negative amounts.',
      },
      {
        id: 'excel-3-p5', type: 'computed', concept: 'maxifs-minifs',
        prompt: 'In **transactions**, what is the **largest single Travel purchase**? Enter it as a **positive** dollar amount, rounded to 2 decimals.',
        query: "SELECT ROUND(-MIN(amount), 2) FROM transactions WHERE category = 'Travel'",
        tolerance: 0.01,
        hint: 'Purchases are negative, so the biggest purchase is the MINIMUM amount. Try MINIFS and flip the sign.',
        explanation: '`=-MINIFS(D:D,E:E,"Travel")`. MAXIFS would return the smallest purchase (closest to zero). Unusually large values like this are worth checking for fraud: compare with `=COUNTIFS(E:E,"Travel",G:G,1)`.',
      },
    ],
    quiz: [
      {
        id: 'excel-3-q1', type: 'mcq', concept: 'sumifs',
        prompt: 'In the encounters sheet, what does `=SUMIFS(H:H,E:E,"Inpatient")` return?',
        choices: ['The number of Inpatient encounters', 'The total charge of Inpatient encounters', 'The average charge of Inpatient encounters', 'The total charge of all encounters except Inpatient'],
        answer: 1,
        explanation: 'SUMIFS adds the first range (H = total_charge) for rows where E = "Inpatient". Counting would be COUNTIFS(E:E,"Inpatient").',
      },
      {
        id: 'excel-3-q2', type: 'computed', concept: 'countifs',
        prompt: 'In **encounters**, how many **Inpatient** stays had a **30-day readmission** (`readmitted_30d` = 1, column K)?',
        query: "SELECT COUNT(*) FROM encounters WHERE encounter_type = 'Inpatient' AND readmitted_30d = 1",
        tolerance: 0,
        explanation: '`=COUNTIFS(E:E,"Inpatient",K:K,1)`. Divide by `=COUNTIFS(E:E,"Inpatient")` to get the readmission rate.',
      },
      {
        id: 'excel-3-q3', type: 'computed', concept: 'sumifs',
        prompt: 'Open **subscriptions.csv**. Monthly recurring revenue (**MRR**) = the sum of `monthly_price` (F) for subscriptions whose `status` (G) is **active**. What is the MRR?',
        query: "SELECT SUM(monthly_price) FROM subscriptions WHERE status = 'active'",
        tolerance: 0.01,
        explanation: '`=SUMIFS(F:F,G:G,"active")`. MRR is a core metric for any subscription product.',
      },
      {
        id: 'excel-3-q4', type: 'computed', concept: 'wildcards',
        prompt: 'In **encounters**, how many encounters have a `diagnosis` (column G) that **contains the word "pain"** anywhere?',
        query: "SELECT COUNT(*) FROM encounters WHERE diagnosis LIKE '%pain%'",
        tolerance: 0,
        explanation: '`=COUNTIFS(G:G,"*pain*")`. The `*` wildcard is Excel\'s version of SQL\'s `%` in LIKE. It matches "Low back pain" and "Chest pain".',
      },
      {
        id: 'excel-3-q5', type: 'computed', concept: 'not-equal-blanks',
        prompt: 'Open **patients.csv** (H = `insurance_type`, data in rows 2 to 501). What does `=COUNTIFS(H2:H501,"<>Medicare")` return? (Watch what happens to blank insurance.)',
        query: "SELECT COUNT(*) FROM patients WHERE insurance_type IS NULL OR insurance_type <> 'Medicare'",
        tolerance: 0,
        explanation: 'Excel\'s `"<>Medicare"` counts every cell that is not Medicare, **including blanks**. SQL\'s `WHERE insurance_type <> \'Medicare\'` would exclude the NULL rows and return a smaller number. Same English question, different answers. Always check how blanks are treated.',
      },
      {
        id: 'excel-3-q6', type: 'mcq', concept: 'criteria-syntax',
        prompt: 'Cell N1 holds the threshold 5000. Which formula correctly counts encounters with total_charge **above N1**?',
        choices: ['=COUNTIFS(H:H,">N1")', '=COUNTIFS(H:H,>N1)', '=COUNTIFS(H:H,">"&N1)', '=COUNTIFS(H:H,">5000"&N1)'],
        answer: 2,
        explanation: 'The operator goes in quotes and is joined to the cell reference with &. `">N1"` compares to the literal text "N1".',
      },
      {
        id: 'excel-3-q7', type: 'computed', concept: 'averageifs',
        prompt: 'In **encounters**, what is the **average `total_charge`** for **Emergency** encounters with diagnosis **"Chest pain"**? Round to 2 decimals.',
        query: "SELECT ROUND(AVG(total_charge), 2) FROM encounters WHERE encounter_type = 'Emergency' AND diagnosis = 'Chest pain'",
        tolerance: 0.01,
        explanation: '`=AVERAGEIFS(H:H,E:E,"Emergency",G:G,"Chest pain")`.',
      },
    ],
    takeaways: [
      'SUMIFS / COUNTIFS / AVERAGEIFS / MAXIFS / MINIFS = aggregate + WHERE; all conditions are ANDed.',
      'Criteria: operator inside quotes, cell or DATE() joined with &; * and ? are wildcards.',
      '"<>X" includes blanks in Excel but excludes NULLs in SQL; "" counts blanks.',
      'Labels + *IFS formulas with $-locked ranges = an Excel GROUP BY report.',
    ],
    tips: [
      'After writing a SUMIFS, sanity-check it: filter the data with Ctrl+Shift+L and read the Sum in the status bar. Interviewers love "how did you verify it?"',
      'Many healthcare and finance teams still live in Excel. Being fast with SUMIFS is often tested in take-home assignments.',
    ],
    reflection: 'Write the SQL query and the Excel formula for "total 2025 Dining spend", and explain each part of the Excel criteria.',
  },
  // ------------------------------------------------------------------
  {
    id: 'excel-4',
    title: 'Lookups: XLOOKUP and INDEX/MATCH',
    minutes: 55,
    downloads: ['encounters', 'patients', 'providers', 'customers', 'accounts', 'transactions', 'subscriptions', 'users'],
    objectives: [
      'Bring a column from one table into another with XLOOKUP (the Excel version of a JOIN)',
      'Handle missing matches and blank results with if_not_found and &""',
      'Use INDEX/MATCH and understand why VLOOKUP is fragile',
      'Assign values to bands with approximate-match lookups',
      'Combine lookups with SUMIFS/AVERAGEIFS to answer cross-table questions',
    ],
    body: `
## Why lookups?

Data lives in separate tables: \`encounters\` has \`patient_id\` but not insurance; \`patients\` has insurance. In SQL you'd JOIN. In Excel you **look up** the value for each row and add it as a new column.

## Step 1: get both tables in one workbook

Lookups across workbooks work but are fragile (the formula breaks if the other file moves). Put them together instead:

1. Open **encounters.csv** and save it as **encounters.xlsx**.
2. Open **patients.csv**, right-click its sheet tab → **Move or Copy…** → To book: *encounters.xlsx* → tick **Create a copy** → OK.
3. Now \`encounters.xlsx\` has two sheets: \`encounters\` and \`patients\`.

## XLOOKUP (Excel 365 / 2021)

\`\`\`text
=XLOOKUP(lookup_value, lookup_array, return_array, [if_not_found], [match_mode], [search_mode])
\`\`\`

In the \`encounters\` sheet, cell L2 (header \`insurance_type\`):

\`\`\`text
=XLOOKUP(B2, patients!A:A, patients!H:H, "Not found")
\`\`\`

"Find this row's patient_id (B2) in the patients' id column (A), return the matching insurance (H)." Fill down and every encounter gets its patient's insurance.

| SQL | Excel |
|---|---|
| \`FROM encounters e LEFT JOIN patients p\` | formula lives in the encounters sheet |
| \`ON e.patient_id = p.patient_id\` | \`B2\` looked up in \`patients!A:A\` |
| \`SELECT p.insurance_type\` | return array \`patients!H:H\` |
| no match → NULL | no match → \`if_not_found\` (else #N/A) |

XLOOKUP is a **many-to-one** lookup: it returns the **first** match. That's perfect for looking up a key in a dimension table (patients, providers, customers). If the lookup table had duplicate keys you'd silently get only the first.

### Gotcha: blank results become 0

If the patient's insurance cell is **blank**, XLOOKUP returns **0**, not blank. Fix by appending empty text:

\`\`\`text
=XLOOKUP(B2, patients!A:A, patients!H:H, "Not found") & ""
\`\`\`

Now missing insurance shows as an empty cell, and \`=COUNTIFS(L2:L3001,"")\` counts it.

### Returning multiple columns

Make the return array several columns wide and XLOOKUP **spills** them into neighboring cells:

\`\`\`text
=XLOOKUP(C2, providers!A:A, providers!B:D)     name, specialty, city in 3 columns
\`\`\`

(Leave the cells to the right empty or you get #SPILL!.)

> **Tip:** After filling a lookup column down, **copy it → Paste Special → Values** (Ctrl+Alt+V, V) if you're about to sort, delete sheets or send the file. Thousands of live lookups also slow big workbooks down.

## Then aggregate

Once the looked-up column exists, the *IFS functions from the last lesson do the rest:

\`\`\`text
=SUMIFS(I:I, L:L, "Medicaid")                          paid amount, Medicaid patients
=AVERAGEIFS(K:K, E:E, "Inpatient", L:L, "Medicaid")    Medicaid readmission rate
\`\`\`

That's \`JOIN\` + \`WHERE\` + \`GROUP BY\` in two steps.

## INDEX/MATCH: the classic

Before XLOOKUP, analysts used INDEX/MATCH. You'll still see it in older workbooks and interviews:

\`\`\`text
=INDEX(patients!H:H, MATCH(B2, patients!A:A, 0))
\`\`\`

- \`MATCH(B2, patients!A:A, 0)\` → the **position** of B2 in column A (\`0\` = exact match)
- \`INDEX(patients!H:H, n)\` → the n-th value of column H

## VLOOKUP and why it's fragile

\`\`\`text
=VLOOKUP(B2, patients!A:H, 8, FALSE)
\`\`\`

- The return column is a **hard-coded number** (8). Insert a column in \`patients\` and it silently returns the wrong field.
- It can only look **to the right** of the key column.
- Forget \`FALSE\` and it defaults to **approximate** match, returning wrong values without any error.

Know how to read VLOOKUP (it's everywhere); write XLOOKUP.

## Approximate match: bands and tiers

Make a small band table (sorted ascending) in cells N1:O6 of the customers sheet:

| N (min score) | O (band) |
|---|---|
| 0 | Poor |
| 580 | Fair |
| 670 | Good |
| 740 | Very good |
| 800 | Exceptional |

\`\`\`text
=IF(F2="", "Unknown", XLOOKUP(F2, $N$2:$N$6, $O$2:$O$6, , -1))
\`\`\`

\`match_mode -1\` = "exact match, or else the **next smaller** value". A score of 702 finds 670 → "Good". This replaces a long IFS and is easy to update: tax brackets, commission tiers, age bands. (VLOOKUP with \`TRUE\` does the same but requires the table sorted ascending.) Note the **absolute references** to the band table so it doesn't shift as you fill down.
`,
    resources: [
      exceljet('xlookup', 'XLOOKUP function'),
      exceljet('index', 'INDEX function'),
      yt('Excel XLOOKUP vs VLOOKUP vs INDEX MATCH tutorial', 'XLOOKUP vs VLOOKUP vs INDEX/MATCH'),
    ],
    practice: [
      {
        id: 'excel-4-p1', type: 'computed', concept: 'xlookup',
        prompt: 'Copy the **providers** sheet into your encounters workbook. In **encounters**, add a `specialty` column with XLOOKUP on `provider_id` (column C). What is the **total `total_charge` for Cardiology** encounters? Round to 2 decimals.',
        query: "SELECT ROUND(SUM(e.total_charge), 2) FROM encounters e JOIN providers p ON p.provider_id = e.provider_id WHERE p.specialty = 'Cardiology'",
        tolerance: 0.01,
        hint: 'L2: =XLOOKUP(C2,providers!A:A,providers!C:C). Fill down, then =SUMIFS(H:H,L:L,"Cardiology").',
        explanation: '`=XLOOKUP(C2,providers!A:A,providers!C:C)` then `=SUMIFS(H:H,L:L,"Cardiology")`. SQL: `JOIN providers p ON p.provider_id = e.provider_id WHERE p.specialty = \'Cardiology\'`.',
      },
      {
        id: 'excel-4-p2', type: 'computed', concept: 'xlookup',
        prompt: 'Copy the **patients** sheet into the encounters workbook and look up each encounter\'s `insurance_type` by `patient_id` (column B). What is the **total `paid_amount`** for encounters of **Medicaid** patients? Round to 2 decimals.',
        query: "SELECT ROUND(SUM(e.paid_amount), 2) FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE p.insurance_type = 'Medicaid'",
        tolerance: 0.01,
        hint: 'M2: =XLOOKUP(B2,patients!A:A,patients!H:H,"Not found")&"". Then =SUMIFS(I:I,M:M,"Medicaid").',
        explanation: '`=XLOOKUP(B2,patients!A:A,patients!H:H,"Not found")&""`, filled down, then `=SUMIFS(I:I,M:M,"Medicaid")`. This is the Excel version of joining patient insurance onto encounters.',
      },
      {
        id: 'excel-4-p3', type: 'computed', concept: 'lookup-then-aggregate',
        prompt: 'Using your looked-up insurance column: what is the **30-day readmission rate for Inpatient encounters of Medicaid patients**? Enter it as a decimal (e.g. 0.123), rounded to 3 decimals.',
        query: "SELECT ROUND(AVG(e.readmitted_30d * 1.0), 3) FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE p.insurance_type = 'Medicaid' AND e.encounter_type = 'Inpatient'",
        tolerance: 0.001,
        hint: 'The readmitted_30d column is a 0/1 flag, so its average is the rate: AVERAGEIFS(K:K, E:E, "Inpatient", <insurance column>, "Medicaid").',
        explanation: '`=AVERAGEIFS(K:K,E:E,"Inpatient",M:M,"Medicaid")`. Compare with Commercial (`"Commercial"` instead): Medicaid patients are readmitted noticeably more often, which is the kind of finding a healthcare analyst would flag.',
      },
      {
        id: 'excel-4-p4', type: 'computed', concept: 'lookup-blanks',
        prompt: 'Some patients have **blank** insurance. Using the lookup with `&""` from above, how many **encounters** belong to patients whose insurance is blank?',
        query: 'SELECT COUNT(*) FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE p.insurance_type IS NULL',
        tolerance: 0,
        hint: 'With &"" the missing ones are empty text. Count them with =COUNTIFS(M2:M3001,"") on a bounded range.',
        explanation: 'Without `&""`, XLOOKUP returns **0** for a blank source cell, and you would need `=COUNTIFS(M2:M3001,0)`. With `&""`: `=COUNTIFS(M2:M3001,"")`. Knowing how many rows have missing data is part of every honest analysis.',
      },
      {
        id: 'excel-4-p5', type: 'computed', concept: 'approximate-match',
        prompt: 'Open **customers.csv** and build the credit band table from the lesson (0 Poor, 580 Fair, 670 Good, 740 Very good, 800 Exceptional). Assign each customer a band with an **approximate-match XLOOKUP** (blank score → "Unknown"). How many customers are **Good**?',
        query: 'SELECT COUNT(*) FROM customers WHERE credit_score >= 670 AND credit_score < 740',
        tolerance: 0,
        hint: '=IF(F2="","Unknown",XLOOKUP(F2,$N$2:$N$6,$O$2:$O$6,,-1)) then COUNTIF the band column for "Good".',
        explanation: '`=IF(F2="","Unknown",XLOOKUP(F2,$N$2:$N$6,$O$2:$O$6,,-1))`, then `=COUNTIF(H2:H401,"Good")`. match_mode -1 returns the band whose minimum is the largest value ≤ the score.',
      },
    ],
    quiz: [
      {
        id: 'excel-4-q1', type: 'mcq', concept: 'vlookup',
        prompt: 'A workbook uses `=VLOOKUP(B2, patients!A:H, 8, FALSE)`. Someone inserts a new column between B and C in `patients`. What happens?',
        choices: ['Excel adjusts the 8 to 9 automatically', 'The formula now returns the wrong column (state instead of insurance) with no error', 'The formula returns #REF!', 'The formula returns #N/A'],
        answer: 1,
        explanation: 'The range A:H expands to A:I, but the hard-coded 8 still points to the 8th column, which is now `state`. XLOOKUP and INDEX/MATCH reference the return column directly, so they don\'t break this way.',
      },
      {
        id: 'excel-4-q2', type: 'mcq', concept: 'xlookup',
        prompt: 'What does the 4th argument of `=XLOOKUP(B2, patients!A:A, patients!H:H, "Not found")` do?',
        choices: ['Sets the match mode', 'Is returned when B2 is not found in patients!A:A, instead of #N/A', 'Is returned when the insurance cell is blank', 'Names the output column'],
        answer: 1,
        explanation: 'if_not_found replaces #N/A for missing keys. A found key with a blank value still returns 0 (use &"" for that).',
      },
      {
        id: 'excel-4-q3', type: 'mcq', concept: 'index-match',
        prompt: 'What does `=INDEX(C:C, MATCH(1001, A:A, 0))` return?',
        choices: ['The row number where 1001 appears in column A', 'The value in column C on the same row as the first exact 1001 in column A', 'The 1001st value of column C', 'TRUE if 1001 exists in column A'],
        answer: 1,
        explanation: 'MATCH finds the position of 1001 in A (0 = exact); INDEX returns the value at that position in C.',
      },
      {
        id: 'excel-4-q4', type: 'computed', concept: 'lookup-then-aggregate',
        prompt: 'Put **transactions** and **accounts** in one workbook. Look up each transaction\'s `account_type` (accounts column C) by `account_id`. What is the **total `amount` of transactions on Credit Card accounts**? Enter it as Excel shows it (negative), rounded to 2 decimals.',
        query: "SELECT ROUND(SUM(t.amount), 2) FROM transactions t JOIN accounts a ON a.account_id = t.account_id WHERE a.account_type = 'Credit Card'",
        tolerance: 0.01,
        explanation: 'In transactions: `H2: =XLOOKUP(B2,accounts!A:A,accounts!C:C)`, fill down, then `=SUMIFS(D:D,H:H,"Credit Card")`.',
      },
      {
        id: 'excel-4-q5', type: 'computed', concept: 'xlookup',
        prompt: 'Put **accounts** and **customers** in one workbook. Look up each account\'s customer `segment` (customers column G) by `customer_id`. What is the **total `balance` of Checking accounts owned by Private-segment customers**? Round to 2 decimals.',
        query: "SELECT ROUND(SUM(a.balance), 2) FROM accounts a JOIN customers c ON c.customer_id = a.customer_id WHERE c.segment = 'Private' AND a.account_type = 'Checking'",
        tolerance: 0.01,
        explanation: 'In accounts: `F2: =XLOOKUP(B2,customers!A:A,customers!G:G)`, fill down, then `=SUMIFS(E:E,F:F,"Private",C:C,"Checking")`.',
      },
      {
        id: 'excel-4-q6', type: 'computed', concept: 'lookup-then-aggregate',
        prompt: 'Put **subscriptions** and **users** in one workbook. Look up each subscription\'s `acquisition_channel` (users column E) by `user_id`. What is the **MRR (sum of monthly_price) of active subscriptions from Paid Search users**?',
        query: "SELECT SUM(s.monthly_price) FROM subscriptions s JOIN users u ON u.user_id = s.user_id WHERE s.status = 'active' AND u.acquisition_channel = 'Paid Search'",
        tolerance: 0.01,
        explanation: 'In subscriptions: `H2: =XLOOKUP(B2,users!A:A,users!E:E)`, then `=SUMIFS(F:F,G:G,"active",H:H,"Paid Search")`. Revenue by acquisition channel is how product and growth teams judge marketing spend.',
      },
      {
        id: 'excel-4-q7', type: 'mcq', concept: 'approximate-match',
        prompt: 'Band table: 0 → Poor, 580 → Fair, 670 → Good, 740 → Very good. What does `XLOOKUP(739, mins, bands, , -1)` return?',
        choices: ['Poor', 'Fair', 'Good', 'Very good'],
        answer: 2,
        explanation: 'match_mode -1 takes an exact match or the next smaller value: the largest minimum ≤ 739 is 670 → Good.',
      },
    ],
    takeaways: [
      'XLOOKUP(key, key column, return column, "Not found") = a LEFT JOIN that brings one column across.',
      'Look up into a new column, then aggregate with SUMIFS/AVERAGEIFS: JOIN + WHERE + GROUP BY in two steps.',
      'Blank results come back as 0; append &"" to keep them blank.',
      'VLOOKUP breaks when columns move; prefer XLOOKUP or INDEX/MATCH. Use match_mode -1 for bands.',
    ],
    tips: [
      'Before looking up, check the key is unique in the lookup table: =COUNTIF(patients!A:A,A2) should be 1 for every row. Duplicate keys are the Excel version of a fan-out join.',
      'Interviewers still ask "VLOOKUP vs INDEX/MATCH vs XLOOKUP?". Have a 30-second answer ready.',
    ],
    reflection: 'Explain how you would answer "readmission rate by insurance type" in Excel, step by step, and how that compares to the SQL JOIN you would write.',
  },
  // ------------------------------------------------------------------
  {
    id: 'excel-5',
    title: 'Text and date functions',
    minutes: 50,
    downloads: ['patients', 'customers', 'users', 'subscriptions', 'transactions', 'encounters'],
    objectives: [
      'Clean and reshape text with TRIM, PROPER/UPPER, LEFT/RIGHT/MID, LEN, FIND and TEXTJOIN/&',
      'Build and decompose dates with DATE, YEAR, MONTH, EOMONTH and WEEKDAY',
      'Compute durations and ages with date subtraction, DATEDIF and NETWORKDAYS',
      'Format dates as labels with TEXT',
      'Use dynamic arrays (UNIQUE, FILTER, SORT) in Excel 365',
    ],
    body: `
## Text functions

| Function | Example | Result |
|---|---|---|
| \`TRIM\` | \`=TRIM("  Deep Dish Co ")\` | \`Deep Dish Co\` (extra spaces removed) |
| \`UPPER / LOWER / PROPER\` | \`=PROPER("maria GARCIA")\` | \`Maria Garcia\` |
| \`LEFT / RIGHT\` | \`=LEFT("E11.9", 3)\` | \`E11\` |
| \`MID\` | \`=MID("2025-03-07", 6, 2)\` | \`03\` |
| \`LEN\` | \`=LEN("I10")\` | \`3\` |
| \`FIND\` | \`=FIND(" ", "Maria Garcia")\` | \`6\` (position of the space) |
| \`&\` | \`=B2 & " " & C2\` | \`Maria Garcia\` |
| \`TEXTJOIN\` | \`=TEXTJOIN(", ", TRUE, F2:G2)\` | \`Chicago, IL\` (TRUE skips blanks) |

### Splitting a full name

\`customers.full_name\` (column B) holds "First Last". Classic approach:

\`\`\`text
First: =LEFT(B2, FIND(" ", B2) - 1)
Last:  =MID(B2, FIND(" ", B2) + 1, 100)
\`\`\`

Excel 365 shortcut: \`=TEXTBEFORE(B2, " ")\` and \`=TEXTAFTER(B2, " ")\`. Also try **Data → Text to Columns** or **Ctrl+E (Flash Fill)**: type the first result by hand and Excel guesses the pattern.

> **Tip:** Messy data from exports often has trailing spaces, so \`"Chicago "\` ≠ \`"Chicago"\` and your COUNTIFS mysteriously miss rows. \`=TRIM()\` the column first. SQL equivalent: \`TRIM(city)\`.

## Dates are numbers

Excel stores a date as a serial number of days (1 = Jan 1, 1900). That's why you can subtract dates and compare them with \`>=\`. When you open our CSVs, Excel converts \`2025-03-07\` text into real dates automatically.

\`\`\`text
=DATE(2025, 3, 7)          build a date from parts
=YEAR(D2), =MONTH(D2), =DAY(D2)
=EOMONTH(D2, 0)            last day of D2's month (0 = same month, -1 = previous)
=EOMONTH(D2, -1) + 1       first day of D2's month
=WEEKDAY(D2, 2)            1 = Monday … 7 = Sunday (return_type 2)
=TODAY()                   today's date (recalculates daily)
\`\`\`

### Durations and ages

\`\`\`text
=E2 - D2                              days between two dates
=DATEDIF(E2, DATE(2025,12,31), "y")   complete years (age as of Dec 31, 2025)
=DATEDIF(D2, E2, "m")                 complete months
=NETWORKDAYS(D2, E2)                  working days (Mon–Fri), both ends included
\`\`\`

DATEDIF is a hidden "legacy" function: Excel won't autocomplete it, but it works. NETWORKDAYS can take a third argument: a range of holiday dates.

### Monthly reporting with EOMONTH

Add a helper column \`month_end = EOMONTH(C2, 0)\` and every date in March becomes 2025-03-31. Then:

\`\`\`text
=SUMIFS(D:D, E:E, "Groceries", H:H, DATE(2025,3,31))
\`\`\`

That's \`GROUP BY strftime('%Y-%m', txn_date)\` in Excel form, and it's how PivotTables group dates too.

### TEXT: dates as labels

\`\`\`text
=TEXT(D2, "yyyy-mm")       2025-03       (sortable month label)
=TEXT(D2, "mmm yyyy")      Mar 2025
=TEXT(D2, "ddd")           Fri
=TEXT(H2, "$#,##0.00")     $1,234.50
\`\`\`

TEXT returns **text**, so use it for labels, not for further math.

## Bonus: dynamic arrays (Excel 365)

One formula returns a whole range that **spills** into neighboring cells:

\`\`\`text
=UNIQUE(patients!F2:F501)                          distinct cities   (SELECT DISTINCT)
=COUNTA(UNIQUE(F2:F501))                            number of distinct cities (COUNT(DISTINCT))
=FILTER(A2:K3001, E2:E3001="Inpatient")             rows that match   (WHERE)
=SORT(UNIQUE(E2:E3001))                             sorted distinct   (ORDER BY)
=SUM(FILTER(H2:H3001, (E2:E3001="Inpatient")*(J2:J3001>=7)))   AND inside FILTER uses *
\`\`\`

Combine with the *IFS functions: \`=UNIQUE(E2:E3001)\` in N2 and \`=COUNTIFS(E:E, N2#)\` in O2 gives a self-updating GROUP BY. (\`N2#\` means "the whole spilled range starting at N2".)

## SQL ↔ Excel

| SQL | Excel |
|---|---|
| \`TRIM(x)\`, \`UPPER(x)\` | \`=TRIM(A2)\`, \`=UPPER(A2)\` |
| \`SUBSTR(x, 1, 3)\` | \`=LEFT(A2, 3)\` or \`=MID(A2, 1, 3)\` |
| \`a \\|\\| ' ' \\|\\| b\` | \`=A2 & " " & B2\` |
| \`strftime('%Y', d)\` | \`=YEAR(D2)\` |
| \`julianday(e) - julianday(s)\` | \`=E2 - D2\` |
| \`SELECT DISTINCT x\` | \`=UNIQUE(range)\` |
`,
    resources: [
      exceljet('eomonth', 'EOMONTH function'),
      exceljet('datedif', 'DATEDIF function'),
      yt('Excel text functions LEFT MID FIND TRIM TEXTJOIN date functions EOMONTH DATEDIF tutorial', 'Excel text and date functions'),
    ],
    practice: [
      {
        id: 'excel-5-p1', type: 'computed', concept: 'datedif',
        prompt: 'Open **patients.csv** (E = `birth_date`). Compute each patient\'s **age in complete years as of December 31, 2025**, then the **average age**. Round to 2 decimals.',
        query: 'SELECT ROUND(AVG(2025 - CAST(substr(birth_date, 1, 4) AS INTEGER)), 2) FROM patients',
        tolerance: 0.01,
        hint: 'I2: =DATEDIF(E2, DATE(2025,12,31), "y"), fill down, then =AVERAGE(I2:I501).',
        explanation: '`=DATEDIF(E2,DATE(2025,12,31),"y")` then `=AVERAGE(I2:I501)`. Because the as-of date is Dec 31, everyone has already had their 2025 birthday, so age = 2025 − birth year here. With any other as-of date you would need DATEDIF (or YEARFRAC) to handle birthdays correctly.',
      },
      {
        id: 'excel-5-p2', type: 'computed', concept: 'weekday',
        prompt: 'Open **users.csv** (B = `signup_date`). How many users signed up on a **weekend** (Saturday or Sunday)?',
        query: "SELECT COUNT(*) FROM users WHERE strftime('%w', signup_date) IN ('0', '6')",
        tolerance: 0,
        hint: 'G2: =WEEKDAY(B2,2) gives 1 (Mon) … 7 (Sun). Weekend = 6 or 7: =COUNTIF(G2:G1501,">5").',
        explanation: '`=WEEKDAY(B2,2)` filled down, then `=COUNTIF(G2:G1501,">5")`. Day-of-week patterns matter in product analytics (e.g. when to send onboarding emails).',
      },
      {
        id: 'excel-5-p3', type: 'computed', concept: 'date-math',
        prompt: 'Open **subscriptions.csv** (D = `start_date`, E = `end_date`, blank while active). For **canceled** subscriptions (end_date not blank), compute tenure in days = end − start. What is the **average tenure in days**? Round to 2 decimals.',
        query: 'SELECT ROUND(AVG(julianday(end_date) - julianday(start_date)), 2) FROM subscriptions WHERE end_date IS NOT NULL',
        tolerance: 0.01,
        hint: 'H2: =IF(E2="","",E2-D2). Format as a number (not a date!), then =AVERAGE(H2:H296).',
        explanation: '`=IF(E2="","",E2-D2)` then `=AVERAGE(H2:H296)`. If Excel shows the result as a date like 1900-04-27, change the cell format to General: it is a number of days.',
      },
      {
        id: 'excel-5-p4', type: 'computed', concept: 'eomonth',
        prompt: 'Open **transactions.csv**. Add a helper column `month_end = EOMONTH(txn_date, 0)`. Using it, what was the **total Groceries amount in March 2025**? Enter it as Excel shows it (negative), rounded to 2 decimals.',
        query: "SELECT ROUND(SUM(amount), 2) FROM transactions WHERE category = 'Groceries' AND txn_date >= '2025-03-01' AND txn_date <= '2025-03-31'",
        tolerance: 0.01,
        hint: 'H2: =EOMONTH(C2,0) (format as a date). Then =SUMIFS(D:D,E:E,"Groceries",H:H,DATE(2025,3,31)).',
        explanation: '`=EOMONTH(C2,0)` then `=SUMIFS(D:D,E:E,"Groceries",H:H,DATE(2025,3,31))`. Equivalent without the helper: `=SUMIFS(D:D,E:E,"Groceries",C:C,">="&DATE(2025,3,1),C:C,"<="&DATE(2025,3,31))`.',
      },
      {
        id: 'excel-5-p5', type: 'computed', concept: 'text-split',
        prompt: 'Open **customers.csv** (B = `full_name`, "First Last"). Extract the **last name** into a new column. How many customers have the last name **Garcia**?',
        query: "SELECT COUNT(*) FROM customers WHERE substr(full_name, instr(full_name, ' ') + 1) = 'Garcia'",
        tolerance: 0,
        hint: '=MID(B2,FIND(" ",B2)+1,100) or, in Excel 365, =TEXTAFTER(B2," "). Then COUNTIF for "Garcia".',
        explanation: '`H2: =MID(B2,FIND(" ",B2)+1,100)` (or `=TEXTAFTER(B2," ")`), then `=COUNTIF(H2:H401,"Garcia")`. Shortcut with a wildcard: `=COUNTIF(B2:B401,"* Garcia")`.',
      },
    ],
    quiz: [
      {
        id: 'excel-5-q1', type: 'mcq', concept: 'text-functions',
        prompt: 'G2 contains `Chest pain`. What does `=LEFT(G2, FIND(" ", G2) - 1)` return?',
        choices: ['Chest', 'Chest ', 'pain', '5'],
        answer: 0,
        explanation: 'FIND returns 6 (the space). LEFT takes 6 − 1 = 5 characters → "Chest".',
      },
      {
        id: 'excel-5-q2', type: 'numeric', concept: 'text-functions',
        prompt: 'What does `=LEN(TRIM("  Deep Dish Co  "))` return?',
        answer: 12,
        explanation: 'TRIM removes leading/trailing spaces (and collapses repeated inner spaces) → "Deep Dish Co", which is 12 characters including the two inner spaces.',
      },
      {
        id: 'excel-5-q3', type: 'mcq', concept: 'text-dates',
        prompt: 'What does `=TEXT(DATE(2025,3,7), "mmm yyyy")` return?',
        choices: ['03 2025', 'Mar 2025 (as text)', 'March 7, 2025', 'A date serial number'],
        answer: 1,
        explanation: '"mmm" is the 3-letter month and "yyyy" the 4-digit year. TEXT always returns text, useful for labels but not for math.',
      },
      {
        id: 'excel-5-q4', type: 'numeric', concept: 'networkdays',
        prompt: 'December 1, 2025 is a Monday. What does `=NETWORKDAYS(DATE(2025,12,1), DATE(2025,12,7))` return?',
        answer: 5,
        explanation: 'Dec 1–7 is Monday through Sunday. NETWORKDAYS counts Mon–Fri, including both endpoints: 5.',
      },
      {
        id: 'excel-5-q5', type: 'computed', concept: 'weekday',
        prompt: 'In **encounters** (D = encounter_date, E = encounter_type), how many **Inpatient** encounters started on a **weekend** (Saturday or Sunday)?',
        query: "SELECT COUNT(*) FROM encounters WHERE encounter_type = 'Inpatient' AND strftime('%w', encounter_date) IN ('0', '6')",
        tolerance: 0,
        explanation: '`L2: =WEEKDAY(D2,2)`, fill down, then `=COUNTIFS(E:E,"Inpatient",L:L,">5")`. Weekend admissions are a common hospital staffing metric.',
      },
      {
        id: 'excel-5-q6', type: 'computed', concept: 'year-month',
        prompt: 'In **patients** (E = birth_date), how many patients were **born in the 1970s** (1970 through 1979)?',
        query: "SELECT COUNT(*) FROM patients WHERE birth_date >= '1970-01-01' AND birth_date < '1980-01-01'",
        tolerance: 0,
        explanation: 'Helper `I2: =YEAR(E2)` then `=COUNTIFS(I2:I501,">=1970",I2:I501,"<=1979")`. Or directly: `=COUNTIFS(E:E,">="&DATE(1970,1,1),E:E,"<"&DATE(1980,1,1))`.',
      },
      {
        id: 'excel-5-q7', type: 'computed', concept: 'dynamic-arrays',
        prompt: 'In **transactions** (F = merchant), how many **distinct merchants** are there (including "Payroll")?',
        query: 'SELECT COUNT(DISTINCT merchant) FROM transactions',
        tolerance: 0,
        explanation: '`=COUNTA(UNIQUE(F2:F6001))`, the Excel 365 version of `COUNT(DISTINCT merchant)`. Use `=UNIQUE(F2:F6001)` on its own to see the list spill down.',
      },
    ],
    takeaways: [
      'TRIM before matching text; LEFT/MID/FIND (or TEXTBEFORE/TEXTAFTER) split strings; & or TEXTJOIN combine them.',
      'Dates are day numbers: subtract for durations, DATEDIF for whole years/months, NETWORKDAYS for business days.',
      'EOMONTH(date,0) and TEXT(date,"yyyy-mm") turn dates into monthly buckets for SUMIFS and reports.',
      'UNIQUE, FILTER and SORT are SELECT DISTINCT, WHERE and ORDER BY in a single formula (Excel 365).',
    ],
    tips: [
      'If a date subtraction shows a weird date like 1900-04-27, the math is right: change the number format to General.',
      'Flash Fill (Ctrl+E) is a huge time saver for one-off text cleanup. Use formulas when the cleanup must repeat every month.',
    ],
    reflection: 'Describe how you would build a "monthly spend by category" table for 2025 in Excel using EOMONTH (or TEXT) and SUMIFS, and how the same report looks in SQL.',
  },
];
