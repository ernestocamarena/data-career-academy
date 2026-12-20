import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const exceljet = (fn: string, title: string) => ({ title: `Exceljet: ${title}`, url: `https://exceljet.net/functions/${fn}-function`, kind: 'docs' as const });
const msSupport = (terms: string, title: string) => ({ title: `Microsoft Support: ${title}`, url: `https://support.microsoft.com/en-us/search/results?query=${encodeURIComponent(terms)}`, kind: 'docs' as const });
const msLearn = (terms: string, title: string) => ({ title: `Microsoft Learn search: ${title}`, url: `https://learn.microsoft.com/en-us/search/?terms=${encodeURIComponent(terms)}`, kind: 'docs' as const });

// Paid conversion rate per acquisition channel (a user converted if they have a subscriptions row, any status).
const CONV_BY_CHANNEL = 'SELECT u.acquisition_channel AS ch, 1.0 * COUNT(s.subscription_id) / COUNT(*) AS conv FROM users u LEFT JOIN subscriptions s ON s.user_id = u.user_id GROUP BY u.acquisition_channel';
// Solver plan for the marketing model (cost per signup, optimal budget); optimality verified by brute force.
const solverPlan = (alloc: [number, number, number, number]) =>
  `WITH c AS (${CONV_BY_CHANNEL}), p(ch, cost, alloc) AS (VALUES ('Email', 6, ${alloc[0]}), ('Social', 7, ${alloc[1]}), ('Referral', 12, ${alloc[2]}), ('Paid Search', 9, ${alloc[3]})) SELECT SUM(p.alloc * 1.0 / p.cost * c.conv) FROM p JOIN c ON c.ch = p.ch`;

export const excelAdvancedLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'excel-11',
    title: 'Dynamic arrays: FILTER, SORTBY, UNIQUE, SEQUENCE and friends',
    minutes: 75,
    downloads: ['encounters', 'patients', 'users', 'accounts', 'events'],
    objectives: [
      'Explain how a formula spills, reference a spill range with # and fix #SPILL! errors',
      'Combine FILTER, SORT, SORTBY, UNIQUE and TAKE into one-cell "queries" (WHERE, ORDER BY, LIMIT)',
      'Use boolean array math (* for AND, + for OR) and XLOOKUP with an array of keys',
      'Generate calendars with SEQUENCE and reshape results with CHOOSECOLS, DROP and VSTACK',
      'Summarize with GROUPBY and PIVOTBY where available, and fall back to UNIQUE + SUMIFS where not',
    ],
    body: `
## One formula, many cells

In lesson 5 you met \`UNIQUE\` and \`FILTER\`. Here is what is actually happening. In Microsoft 365, a formula can return an **array**, and Excel **spills** it into as many cells as it needs. You type the formula once, in the top-left cell. The other cells show a faint border and gray formula text: they are results, not formulas.

| You want (SQL) | Dynamic-array formula |
|---|---|
| \`SELECT DISTINCT\` | \`=UNIQUE(range)\` |
| \`WHERE\` | \`=FILTER(range, condition, [if_empty])\` |
| \`ORDER BY\` a column of the result | \`=SORT(range, [col_index], [1 or -1])\` |
| \`ORDER BY\` something else | \`=SORTBY(range, by_range, [1 or -1], …)\` |
| \`LIMIT n\` | \`=TAKE(range, n)\` (and \`DROP(range, n)\` to skip n rows) |
| pick columns | \`=CHOOSECOLS(range, 1, 8)\` |
| \`UNION ALL\` | \`=VSTACK(range1, range2)\` |
| \`GROUP BY\` | \`=GROUPBY(…)\` / \`=PIVOTBY(…)\`, or \`UNIQUE\` + \`SUMIFS\` |
| \`generate_series\` | \`=SEQUENCE(rows, [cols], [start], [step])\` |

> **Availability:** FILTER, SORT, SORTBY, UNIQUE and SEQUENCE work in Microsoft 365 and Excel 2021+. TAKE, DROP, CHOOSECOLS, VSTACK and HSTACK arrived later (Microsoft 365 and Excel 2024). **GROUPBY and PIVOTBY** were rolled out to Microsoft 365 more recently; if you type \`=GROUPBY(\` and Excel doesn't recognize it, your build doesn't have it yet. Check Microsoft Support for the current status, and use the UNIQUE + SUMIFS pattern below instead.

## The spill range and the # reference

Open **encounters.csv** (A encounter_id … H total_charge, I paid_amount … K readmitted_30d; data in rows 2-3001). In **N2** type:

\`\`\`text
=SORT(UNIQUE(G2:G3001))
\`\`\`

Ten diagnoses spill into N2:N11. Now in **O2**:

\`\`\`text
=SUMIFS(I2:I3001, G2:G3001, N2#)
\`\`\`

\`N2#\` means "the whole spill range that starts at N2". Because N2# is an array, SUMIFS returns an array too, and it spills next to the names. Add a diagnosis to the data and both columns grow. This is a self-updating GROUP BY.

### #SPILL! and other spill errors

| Error | Cause | Fix |
|---|---|---|
| \`#SPILL!\` | something is in the way (even a space) | clear the cells the formula needs; click the warning icon → Select Obstructing Cells |
| \`#SPILL!\` | the formula is inside an **Excel Table** | Tables don't allow spills: put dynamic arrays next to the table, not in it |
| \`#CALC!\` | FILTER found nothing and had no \`if_empty\` | add a third argument: \`FILTER(…, …, "none")\` |

If an older workbook shows \`=@A2:A10\`, the **@** is the implicit-intersection operator: the pre-365 behavior of returning one value. You rarely type it yourself.

## FILTER with several conditions: array math

Inside FILTER (and SUM, SUMPRODUCT…), conditions are arrays of TRUE/FALSE. Multiply them for **AND**, add them for **OR**:

\`\`\`text
AND:  =FILTER(A2:K3001, (E2:E3001="Inpatient") * (J2:J3001>=7))
OR:   =FILTER(A2:K3001, (E2:E3001="Emergency") + (E2:E3001="Inpatient"))
Both: =FILTER(A2:K3001, ((E2:E3001="Emergency") + (E2:E3001="Inpatient")) * (H2:H3001>20000))
Count the result:  =ROWS(FILTER(…))      Distinct values: =COUNTA(UNIQUE(FILTER(…)))
\`\`\`

TRUE × TRUE = 1, TRUE × FALSE = 0, and TRUE + FALSE = 1. The parentheses matter exactly as in SQL's \`WHERE (a OR b) AND c\`.

## SORTBY + TAKE: top-N in one cell

\`\`\`text
Top 5 encounters by charge, all columns:
=TAKE(SORTBY(A2:K3001, H2:H3001, -1), 5)

Top 5 Emergency charges, just id and charge:
=TAKE(SORT(CHOOSECOLS(FILTER(A2:K3001, E2:E3001="Emergency"), 1, 8), 2, -1), 5)
\`\`\`

Read inside-out: FILTER (WHERE) → CHOOSECOLS (SELECT encounter_id, total_charge) → SORT by column 2 descending (ORDER BY … DESC) → TAKE 5 (LIMIT 5). Wrap the whole thing in \`SUM(CHOOSECOLS(…, 2))\` to total the charges. SORTBY is different from SORT because it sorts by a range you name, which doesn't have to be in the output.

\`VSTACK\` stacks results vertically (UNION ALL) and \`HSTACK\` side by side. \`DROP(range, 1)\` removes the first row, handy for dropping a header.

## XLOOKUP with an array of keys

Give XLOOKUP a whole column of keys and it returns a whole column of answers. In **encounters**, with **patients.csv** pasted into a sheet named \`patients\`:

\`\`\`text
=XLOOKUP(B2:B3001, patients!A2:A501, patients!H2:H501)     insurance for every encounter, spilled
\`\`\`

You can then use that array directly in array math, with no helper column:

\`\`\`text
=SUM((E2:E3001="Inpatient") * (XLOOKUP(B2:B3001, patients!A2:A501, patients!H2:H501)="Medicare"))
\`\`\`

That's \`SELECT COUNT(*) FROM encounters e JOIN patients p … WHERE e.encounter_type = 'Inpatient' AND p.insurance_type = 'Medicare'\` in one cell.

## SEQUENCE: build the calendar yourself

\`\`\`text
P2: =DATE(2025, SEQUENCE(12), 1)                         the 12 month starts of 2025 (format as dates)
Q2: =COUNTIFS(users!B2:B1501, ">="&P2#, users!B2:B1501, "<"&EDATE(P2#, 1))   signups per month
\`\`\`

A calendar you generate has **every** month, including months with zero rows, which a pivot of the raw data would silently skip. The same idea as the date spine in SQL.

## GROUPBY and PIVOTBY (if you have them)

\`\`\`text
=GROUPBY(accounts!C2:C664, accounts!E2:E664, AVERAGE)              average balance by account type
=PIVOTBY(encounters!G2:G3001, encounters!E2:E3001, encounters!H2:H3001, SUM)   diagnosis × type
\`\`\`

GROUPBY is a pivot table as a formula: no Refresh button needed, and it can feed other formulas. Fallback that works everywhere with dynamic arrays: \`UNIQUE\` for the keys + \`SUMIFS\`/\`AVERAGEIFS\` with the \`#\` reference.

## On the job

- **Healthcare:** a "top 20 highest-cost claims this month" panel that updates the moment the extract is pasted in: \`TAKE(SORTBY(FILTER(…)))\`.
- **Finance:** a reconciliation sheet that lists only the exceptions with FILTER (amount mismatches, missing account ids), so reviewers don't scroll 6,000 rows.
- **Product:** a weekly signup table built from \`SEQUENCE\` so the chart never skips a week with zero signups.

> **Interview tip:** Excel tests for analyst roles increasingly allow Microsoft 365. Saying "I'd do this with one FILTER + SORTBY formula, or a pivot if the team is on older Excel" shows you know both the modern and the compatible way.

> **AI in practice:** assistants are good at writing nested dynamic-array formulas, and also good at mixing up argument order (SORT's sort index vs SORTBY's by-array). Paste the formula, then **verify with a second method**: a pivot or a COUNTIFS on the same filter should give the same count.

## Common mistakes

- Typing values or formulas inside a spill range (instant #SPILL!).
- Using \`N2\` instead of \`N2#\`: you get only the first item.
- Using \`AND()\`/\`OR()\` inside FILTER: they collapse the whole array to a single TRUE/FALSE. Use \`*\` and \`+\`.
- Sharing a workbook full of GROUPBY or VSTACK with someone on Excel 2019: they'll see \`#NAME?\`.
`,
    resources: [
      exceljet('filter', 'FILTER function'),
      exceljet('sortby', 'SORTBY function'),
      yt('Excel dynamic arrays FILTER SORTBY TAKE VSTACK GROUPBY tutorial', 'Dynamic array functions'),
    ],
    practice: [
      {
        id: 'excel-11-p1', type: 'computed', concept: 'filter-unique',
        prompt: 'In **encounters**, how many **distinct patients** had at least one **Emergency** encounter? Use one formula with FILTER and UNIQUE.',
        query: "SELECT COUNT(DISTINCT patient_id) FROM encounters WHERE encounter_type = 'Emergency'",
        tolerance: 0,
        hint: '=COUNTA(UNIQUE(FILTER(B2:B3001, E2:E3001="Emergency")))',
        explanation: '`=COUNTA(UNIQUE(FILTER(B2:B3001, E2:E3001="Emergency")))`, the Excel version of `COUNT(DISTINCT patient_id) … WHERE encounter_type = \'Emergency\'`. Many patients have several ER visits, so this is well below the number of Emergency encounters.',
      },
      {
        id: 'excel-11-p2', type: 'computed', concept: 'sortby-take',
        prompt: 'What is the **sum of the 5 highest `total_charge` values among Emergency encounters**? Build it with FILTER, SORT (or SORTBY) and TAKE. Round to 2 decimals.',
        query: "SELECT ROUND(SUM(total_charge), 2) FROM (SELECT total_charge FROM encounters WHERE encounter_type = 'Emergency' ORDER BY total_charge DESC LIMIT 5)",
        tolerance: 0.01,
        hint: '=SUM(TAKE(SORT(FILTER(H2:H3001, E2:E3001="Emergency"), , -1), 5))',
        explanation: '`=SUM(TAKE(SORT(FILTER(H2:H3001, E2:E3001="Emergency"), , -1), 5))`. Leaving the sort index empty sorts by the first (only) column; -1 means descending. SQL: `ORDER BY total_charge DESC LIMIT 5`. (LARGE(…, {1,2,3,4,5}) would also work.)',
      },
      {
        id: 'excel-11-p3', type: 'computed', concept: 'spill-reference',
        prompt: 'Build a self-updating summary: in N2 `=UNIQUE(G2:G3001)` (diagnoses), in O2 a SUMIFS of **paid_amount** using `N2#`. Then sort the two columns together, descending by paid, with SORTBY (or HSTACK + SORT). What is the total paid for the diagnosis in **3rd place**? Round to 2 decimals.',
        query: 'SELECT ROUND(s, 2) FROM (SELECT diagnosis, SUM(paid_amount) AS s FROM encounters GROUP BY diagnosis ORDER BY s DESC LIMIT 1 OFFSET 2)',
        tolerance: 0.01,
        hint: 'In Q2: =SORTBY(HSTACK(N2#, O2#), O2#, -1). The third row of the result is 3rd place. Or =INDEX(SORT(O2#, , -1), 3).',
        explanation: '`=SORTBY(HSTACK(N2#, O2#), O2#, -1)` sorts names and totals together by the totals. `O2#` refers to the spilled SUMIFS results. SQL: `GROUP BY diagnosis ORDER BY SUM(paid_amount) DESC LIMIT 1 OFFSET 2`.',
      },
      {
        id: 'excel-11-p4', type: 'computed', concept: 'xlookup-arrays',
        prompt: 'Put **patients.csv** on a sheet named `patients` in the encounters workbook. With **one formula** (no helper column), count **Inpatient** encounters for patients whose `insurance_type` is **Medicare**.',
        query: "SELECT COUNT(*) FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE e.encounter_type = 'Inpatient' AND p.insurance_type = 'Medicare'",
        tolerance: 0,
        hint: '=SUM((E2:E3001="Inpatient") * (XLOOKUP(B2:B3001, patients!A2:A501, patients!H2:H501)="Medicare"))',
        explanation: 'XLOOKUP with an array of 3,000 keys returns 3,000 insurance types. Comparing to "Medicare" gives TRUE/FALSE; multiplying by the Inpatient test is AND; SUM counts the 1s. That\'s a JOIN + WHERE + COUNT in one cell.',
      },
      {
        id: 'excel-11-p5', type: 'computed', concept: 'sequence',
        prompt: 'Open **users.csv** (B = `signup_date`). In P2 generate the 12 month starts of 2025 with `=DATE(2025, SEQUENCE(12), 1)`, then count signups per month with COUNTIFS referencing `P2#`. What is the **smallest** monthly signup count?',
        query: "SELECT MIN(n) FROM (SELECT COUNT(*) AS n FROM users GROUP BY strftime('%Y-%m', signup_date))",
        tolerance: 0,
        hint: 'Q2: =COUNTIFS(B2:B1501, ">="&P2#, B2:B1501, "<"&EDATE(P2#, 1)), then =MIN(Q2#).',
        explanation: '`=MIN(COUNTIFS(B2:B1501, ">="&P2#, B2:B1501, "<"&EDATE(P2#,1)))`. The lowest month is February. Before calling it a dip, remember February has only 28 days: compare **signups per day** when months differ in length.',
      },
    ],
    quiz: [
      {
        id: 'excel-11-q1', type: 'mcq', concept: 'spill-errors',
        prompt: 'You type `=UNIQUE(E2:E3001)` in N2 and get **#SPILL!**. What is the most likely cause?',
        choices: [
          'UNIQUE does not work on text',
          'A cell somewhere in the range below N2 already contains something, or N2 is inside an Excel Table',
          'The range E2:E3001 has blanks',
          'You need to press Ctrl+Shift+Enter',
        ],
        answer: 1,
        explanation: 'Spills need empty cells and can\'t happen inside a Table. UNIQUE handles text fine; blanks just appear as a 0 result; Ctrl+Shift+Enter was the old array-formula method and is not needed in Microsoft 365.',
      },
      {
        id: 'excel-11-q2', type: 'mcq', concept: 'spill-reference',
        prompt: 'N2 holds `=SORT(UNIQUE(G2:G3001))`. What does `=COUNTIFS(G2:G3001, N2#)` return?',
        choices: [
          'The count for the first diagnosis only',
          'An array of counts, one per diagnosis in the spill range, spilled next to it',
          '#REF!, because # is not valid in COUNTIFS',
          'The total number of rows',
        ],
        answer: 1,
        explanation: '`N2#` refers to the whole spill range, so COUNTIFS runs once per item and spills the results. `N2` without # would return just the first count.',
      },
      {
        id: 'excel-11-q3', type: 'computed', concept: 'array-boolean-logic',
        prompt: 'In **encounters**, how many encounters are **(Emergency OR Inpatient) AND total_charge > 20,000**? Use ROWS(FILTER(…)) with array math.',
        query: "SELECT COUNT(*) FROM encounters WHERE encounter_type IN ('Emergency','Inpatient') AND total_charge > 20000",
        tolerance: 0,
        explanation: '`=ROWS(FILTER(A2:A3001, ((E2:E3001="Emergency")+(E2:E3001="Inpatient"))*(H2:H3001>20000)))`. `+` is OR, `*` is AND, and the parentheses enforce (a OR b) AND c.',
      },
      {
        id: 'excel-11-q4', type: 'computed', concept: 'vstack',
        prompt: 'Use VSTACK to stack the **top 3 Inpatient** charges and the **top 3 Emergency** charges (6 values), then SUM the stack. Round to 2 decimals.',
        query: "SELECT ROUND((SELECT SUM(total_charge) FROM (SELECT total_charge FROM encounters WHERE encounter_type = 'Inpatient' ORDER BY total_charge DESC LIMIT 3)) + (SELECT SUM(total_charge) FROM (SELECT total_charge FROM encounters WHERE encounter_type = 'Emergency' ORDER BY total_charge DESC LIMIT 3)), 2)",
        tolerance: 0.01,
        explanation: '`=SUM(VSTACK(TAKE(SORT(FILTER(H2:H3001,E2:E3001="Inpatient"),,-1),3), TAKE(SORT(FILTER(H2:H3001,E2:E3001="Emergency"),,-1),3)))`. VSTACK is UNION ALL: duplicates are kept.',
      },
      {
        id: 'excel-11-q5', type: 'computed', concept: 'groupby',
        prompt: 'Open **accounts.csv** (C = `account_type`, E = `balance`). Using GROUPBY (or UNIQUE + AVERAGEIFS), what is the **average balance of Checking accounts**? Round to 2 decimals.',
        query: "SELECT ROUND(AVG(balance), 2) FROM accounts WHERE account_type = 'Checking'",
        tolerance: 0.01,
        explanation: '`=GROUPBY(C2:C664, E2:E664, AVERAGE)` returns one row per account type (plus a total row by default); or `=AVERAGEIFS(E2:E664, C2:C664, "Checking")`. SQL: `SELECT account_type, AVG(balance) FROM accounts GROUP BY account_type`. Credit Card averages are negative because those balances are owed.',
      },
      {
        id: 'excel-11-q6', type: 'computed', concept: 'filter-unique',
        prompt: 'Open **events.csv** (B = `user_id`, C = `event_name`). How many **distinct users** have at least one `share_project` event?',
        query: "SELECT COUNT(DISTINCT user_id) FROM events WHERE event_name = 'share_project'",
        tolerance: 0,
        explanation: '`=COUNTA(UNIQUE(FILTER(B2:B20221, C2:C20221="share_project")))`. On 20,000 rows this is instant, and it is a common product metric: the number of users who reached a key action.',
      },
      {
        id: 'excel-11-q7', type: 'mcq', concept: 'sortby-take',
        prompt: 'Which formula returns the **10 encounter rows with the highest charges**, with all columns?',
        choices: [
          '=TAKE(SORTBY(A2:K3001, H2:H3001, -1), 10)',
          '=SORT(A2:K3001, 8, 1)',
          '=FILTER(A2:K3001, H2:H3001=MAX(H2:H3001))',
          '=TAKE(A2:K3001, 10)',
        ],
        answer: 0,
        explanation: 'SORTBY by the charge column descending, then TAKE 10 (ORDER BY … DESC LIMIT 10). `SORT(…, 8, 1)` sorts ascending and returns every row; the MAX filter returns only the single top row; TAKE without sorting returns the first 10 rows of the file.',
      },
      {
        id: 'excel-11-q8', type: 'mcq', concept: 'compatibility',
        prompt: 'You build a report with GROUPBY and VSTACK and email it to a client on Excel 2019. What will they most likely see?',
        choices: [
          'The same results, recalculated',
          '#NAME? errors (or frozen values) where the newer functions are',
          'A prompt to install an add-in',
          'The formulas converted to pivot tables',
        ],
        answer: 1,
        explanation: 'Older versions don\'t know these functions. Before sending, check the recipient\'s version, or paste values / use a pivot for compatibility.',
      },
    ],
    takeaways: [
      'Dynamic arrays spill; refer to the whole result with the # reference (N2#) so summaries grow with the data.',
      'FILTER + SORTBY + TAKE + CHOOSECOLS is WHERE + ORDER BY + LIMIT + SELECT in one cell; * means AND and + means OR.',
      'XLOOKUP accepts an array of keys, which lets you join and count without helper columns.',
      'GROUPBY/PIVOTBY and the newest functions may not exist in every Excel version; UNIQUE + SUMIFS is the portable fallback.',
    ],
    tips: [
      'Read nested formulas inside-out and build them one layer at a time: check FILTER alone, then wrap SORT, then TAKE.',
      'Keep dynamic-array outputs on their own "Calc" sheet with nothing below them, so they always have room to spill.',
    ],
    reflection: 'Explain to a coworker how you would build a self-updating "top 5 Emergency charges" panel with dynamic arrays, and what would break it.',
  },
  // ------------------------------------------------------------------
  {
    id: 'excel-12',
    title: 'LET, LAMBDA and formula auditing',
    minutes: 70,
    downloads: ['encounters', 'patients', 'subscriptions', 'transactions'],
    objectives: [
      'Rewrite long formulas with LET so each step has a name and is calculated once',
      'Create a reusable custom function with LAMBDA and the Name Manager, and apply it with MAP or BYROW',
      'Trace precedents and dependents, step through a formula with Evaluate Formula and monitor cells with the Watch Window',
      'Recognize when IFERROR hides a real problem, and use error checking instead',
    ],
    body: `
## LET: name the pieces of a formula

Long formulas are hard to read and often compute the same thing twice. **LET** assigns names to intermediate results:

\`\`\`text
=LET(name1, value1, [name2, value2, …], calculation)
\`\`\`

**Collection rate on adjudicated claims** (paid ÷ charges, but only for claims that have been paid, since pending claims would distort it). Without LET:

\`\`\`text
=SUM(I2:I3001) / SUMIFS(H2:H3001, I2:I3001, "<>")
\`\`\`

With LET:

\`\`\`text
=LET(
   paid,    SUM(I2:I3001),
   billed,  SUMIFS(H2:H3001, I2:I3001, "<>"),
   paid / billed)
\`\`\`

(\`"<>"\` as a criterion means "not blank".) Press **Alt+Enter** inside the formula bar for line breaks and widen the bar with Ctrl+Shift+U. Benefits:
- **Readable**: a reviewer sees \`paid / billed\`, not two nested ranges.
- **Faster**: a named value is calculated once even if you use it five times.
- **Safer**: change a range in one place.

It's the Excel version of a SQL CTE: name a step, then use it.

## LAMBDA: your own functions

\`\`\`text
=LAMBDA(parameter1, [parameter2, …], calculation)
\`\`\`

A LAMBDA typed in a cell needs its arguments right after it (\`=LAMBDA(x, x*2)(5)\` returns 10). That's for testing. The real use is to **save it in the Name Manager**:

1. **Formulas → Name Manager → New**.
2. Name: \`AGE_AT\`. Refers to: \`=LAMBDA(birth, asof, DATEDIF(birth, asof, "y"))\`. Add a comment describing it.
3. Now any cell can use \`=AGE_AT(E2, DATE(2025,12,31))\`, like a built-in function.

Good LAMBDA candidates are business rules that appear in many workbooks: an age-band rule, a fiscal-quarter rule, a "spend" rule (\`=LAMBDA(amt, cat, IF(cat="Deposit", 0, -amt))\`). One definition, no copy-paste drift.

### MAP, BYROW and friends

These helper functions apply a LAMBDA to arrays:

| Function | Does | Example |
|---|---|---|
| \`MAP(array, LAMBDA(x, …))\` | runs the LAMBDA on each element | \`=MAP(E2:E501, LAMBDA(b, AGE_AT(b, DATE(2025,12,31))))\` → 500 ages |
| \`BYROW(array, LAMBDA(row, …))\` | one result per row | \`=BYROW(H2:I3001, LAMBDA(r, MAX(r)))\` |
| \`BYCOL\` | one result per column | totals for each column |
| \`REDUCE\`, \`SCAN\`, \`MAKEARRAY\` | running totals, building arrays | less common for analysts |

The LAMBDA inside BYROW/BYCOL must return **one value** per row or column.

> **Availability:** LET works in Microsoft 365 and Excel 2021+. LAMBDA and the helper functions are in Microsoft 365 and Excel 2024. Saved LAMBDAs live in the workbook, so share the workbook, not just a formula.

## Formula auditing: find out why a number is wrong

All on **Formulas → Formula Auditing**:

| Tool | Answers |
|---|---|
| **Trace Precedents** | "Which cells feed this cell?" (blue arrows; a dashed arrow to a sheet icon means another sheet) |
| **Trace Dependents** | "What breaks if I change or delete this cell?" Use it **before deleting** anything |
| **Remove Arrows** | clears the arrows |
| **Show Formulas** (Ctrl+\`) | shows every formula at once: spot the one hard-coded value in a column of formulas |
| **Error Checking** | walks through cells with errors; the green triangle in a cell's corner flags things like "formula omits adjacent cells" or "number stored as text" |
| **Evaluate Formula** | steps through a formula one calculation at a time, showing each intermediate value |
| **Watch Window** | keeps chosen cells visible (with their values) while you work on other sheets |

Two keyboard tricks: **Ctrl+[** jumps to a formula's precedents, and in the formula bar you can select part of a formula and press **F9** to see its value (then **Esc**, or the part is replaced by the value permanently).

### A debugging routine

1. **Reproduce it**: which cell, what value, what did you expect?
2. **Trace Precedents** back to the inputs. Is a range too short (\`H2:H2900\` when data goes to 3001)? Is one input hard-coded?
3. **Evaluate Formula** (or F9 on pieces) to find the step where the value goes wrong.
4. **Cross-check** with a different method (a pivot, a COUNTIFS) before calling it fixed.

## IFERROR misuse

IFERROR catches **every** error, including the ones you need to see:

\`\`\`text
=IFERROR(H2/J2, 0)
\`\`\`

This replaces #DIV/0! with **0**. Then \`=AVERAGE(L2:L3001)\` averages thousands of fake zeros in with the real values, and the result is far too low, with no error to warn you. Better:

\`\`\`text
=IF(J2=0, "", H2/J2)          test the known cause; "" is ignored by AVERAGE
=IFNA(XLOOKUP(…), "Not found") catch only #N/A, the one error a lookup is expected to produce
\`\`\`

Rule of thumb: handle the **expected** error by its cause (\`IF\`, \`IFNA\`, XLOOKUP's \`if_not_found\` argument) and let unexpected errors show.

> **On the job:** in finance and healthcare, workbooks get **reviewed** (model review, internal audit, a manager's sign-off). Reviewers use exactly these tools. Formulas written with LET, named LAMBDAs and no blanket IFERROR pass review faster, and you'll be the one fixing a broken model with Trace Precedents someday.

> **Interview tip:** "A number in a report looks wrong. How do you find out why?" Walk through the routine above: reproduce, trace inputs, evaluate step by step, cross-check. That beats "I'd recheck the formula".

> **AI in practice:** paste a monster nested formula into an assistant and ask it to rewrite it with LET and explain each name. Then test the rewrite on a few rows where you know the answer: the AI can quietly change logic (a \`>\` becomes \`>=\`).
`,
    resources: [
      exceljet('let', 'LET function'),
      exceljet('lambda', 'LAMBDA function'),
      yt('Excel Trace Precedents Evaluate Formula Watch Window tutorial', 'Formula auditing tools'),
    ],
    practice: [
      {
        id: 'excel-12-p1', type: 'computed', concept: 'let',
        prompt: 'In **encounters**, write the **collection rate on adjudicated claims** with LET: `paid` = SUM of paid_amount, `billed` = SUM of total_charge **only where paid_amount is not blank**, result = paid / billed. Enter it as a percentage with 2 decimals (e.g. 54.32).',
        query: 'SELECT ROUND(100.0 * SUM(paid_amount) / SUM(CASE WHEN paid_amount IS NOT NULL THEN total_charge END), 2) FROM encounters',
        tolerance: 0.01,
        hint: '=LET(paid, SUM(I2:I3001), billed, SUMIFS(H2:H3001, I2:I3001, "<>"), paid/billed)',
        explanation: '`=LET(paid, SUM(I2:I3001), billed, SUMIFS(H2:H3001, I2:I3001, "<>"), paid/billed)`. Dividing by **all** charges would include pending claims that have no payment yet and understate the rate: a definition choice worth writing next to the number.',
      },
      {
        id: 'excel-12-p2', type: 'computed', concept: 'lambda',
        prompt: 'Open **patients.csv** (E = `birth_date`). In the Name Manager create `AGE_AT = LAMBDA(birth, asof, DATEDIF(birth, asof, "y"))`. Use it with MAP to compute every patient\'s age on **2025-12-31**, and count how many patients are **65 or older** on that date.',
        query: "SELECT COUNT(*) FROM patients WHERE CAST(strftime('%Y', '2025-12-31') AS INTEGER) - CAST(strftime('%Y', birth_date) AS INTEGER) >= 65",
        tolerance: 0,
        hint: '=SUM(--(MAP(E2:E501, LAMBDA(b, AGE_AT(b, DATE(2025,12,31))))>=65)). The -- turns TRUE/FALSE into 1/0.',
        explanation: 'MAP runs your LAMBDA on each birth date. Because the as-of date is December 31, everyone has had their birthday that year, so age = 2025 minus birth year (that\'s why the SQL check is so simple). The 65+ count matters in healthcare: it is roughly the Medicare-eligible population.',
      },
      {
        id: 'excel-12-p3', type: 'computed', concept: 'iferror-misuse',
        prompt: 'In **encounters**, compute charge per day two ways: column L `=IFERROR(H2/J2, 0)` (the misuse) and column M `=IF(J2=0, "", H2/J2)` (the fix). By how much is `AVERAGE(L2:L3001)` **lower** than `AVERAGE(M2:M3001)`? Round to 2 decimals.',
        query: 'SELECT ROUND(AVG(total_charge * 1.0 / length_of_stay) - SUM(total_charge * 1.0 / length_of_stay) / 3000.0, 2) FROM encounters WHERE length_of_stay > 0',
        tolerance: 0.01,
        hint: 'Subtract: =AVERAGE(M2:M3001)-AVERAGE(L2:L3001).',
        explanation: 'Column L puts a 0 in every non-inpatient row, so its average divides the same total by 3,000 rows instead of only the inpatient rows. No error appears; the number is just badly wrong. That is why blanket IFERROR is dangerous.',
      },
      {
        id: 'excel-12-p4', type: 'mcq', concept: 'auditing-tools',
        prompt: 'A KPI on your Summary sheet changed unexpectedly after a colleague edited the Data sheet. You want to keep an eye on the KPI\'s value **while you click around the Data sheet** to test fixes. Which tool fits?',
        choices: ['Watch Window', 'Trace Dependents', 'Show Formulas', 'Remove Arrows'],
        answer: 0,
        explanation: 'The Watch Window shows chosen cells and their live values from any sheet. Trace Dependents shows what a cell feeds (useful, but it doesn\'t display values on another sheet); Show Formulas and Remove Arrows don\'t monitor anything.',
      },
      {
        id: 'excel-12-p5', type: 'mcq', concept: 'evaluate-formula',
        prompt: 'A nested formula returns 0 but you expected about 4,000. You want to see the result of **each step** inside the formula. What do you use?',
        choices: [
          'Formulas → Evaluate Formula (or select parts in the formula bar and press F9)',
          'Ctrl+T',
          'Data → Refresh All',
          'Wrap the formula in IFERROR',
        ],
        answer: 0,
        explanation: 'Evaluate Formula steps through the calculation and shows each intermediate value; F9 on a selected piece does the same for one part (press Esc afterwards). IFERROR would only hide problems, and Ctrl+T / Refresh are unrelated.',
      },
    ],
    quiz: [
      {
        id: 'excel-12-q1', type: 'mcq', concept: 'let',
        prompt: 'What does `=LET(x, SUM(A2:A10), y, COUNT(A2:A10), x / y)` return?',
        choices: ['The average of A2:A10', 'An error: LET needs a LAMBDA', 'The sum of A2:A10', 'A spilled array of x and y'],
        answer: 0,
        explanation: 'LET names x (the sum) and y (the count) and returns the last argument, x / y: the average of the numeric cells.',
      },
      {
        id: 'excel-12-q2', type: 'computed', concept: 'let',
        prompt: 'Open **subscriptions.csv** (G = `status`). With LET, name `total` = number of subscriptions and `canceled` = number with status canceled, and return the **cancellation rate** as a percentage with 2 decimals.',
        query: "SELECT ROUND(100.0 * SUM(CASE WHEN status = 'canceled' THEN 1 ELSE 0 END) / COUNT(*), 2) FROM subscriptions",
        tolerance: 0.01,
        explanation: '`=LET(total, COUNTA(G2:G296), canceled, COUNTIF(G2:G296, "canceled"), canceled/total)`, formatted as %. Note this is "share of all subscriptions ever started that were canceled", not a monthly churn rate: name your metric precisely.',
      },
      {
        id: 'excel-12-q3', type: 'mcq', concept: 'lambda',
        prompt: 'You want every analyst on the team to use the same "spend" rule (0 for deposits, otherwise the negated amount) in a shared workbook. What is the best approach?',
        choices: [
          'Define `SPEND = LAMBDA(amt, cat, IF(cat="Deposit", 0, -amt))` in the Name Manager and use =SPEND(D2, E2)',
          'Paste the IF formula into each analyst\'s email',
          'Type the spend values by hand',
          'Use IFERROR(-D2, 0)',
        ],
        answer: 0,
        explanation: 'A named LAMBDA defines the rule once, inside the workbook, so every use is identical and a change happens in one place. Hand-typed values and emailed formulas drift; IFERROR doesn\'t implement the rule at all.',
      },
      {
        id: 'excel-12-q4', type: 'mcq', concept: 'auditing-tools',
        prompt: 'Before deleting a column of "old" assumptions, which tool tells you whether any formulas still use those cells?',
        choices: ['Trace Dependents', 'Trace Precedents', 'Evaluate Formula', 'Flash Fill'],
        answer: 0,
        explanation: 'Dependents are the cells that use the selected cell. If arrows appear, deleting would create #REF! errors. Precedents go the other way (what feeds the selected cell).',
      },
      {
        id: 'excel-12-q5', type: 'mcq', concept: 'iferror-misuse',
        prompt: '`=IFERROR(XLOOKUP(B2, patients!A:A, patients!H:H), "")` returns blank for 40 encounters. What is the main risk?',
        choices: [
          'None; blanks are always fine',
          'It hides why they failed: a missing patient id (#N/A) and a broken range (#REF!) look identical, and both disappear from counts',
          'XLOOKUP cannot be inside IFERROR',
          'It makes the workbook slower than VLOOKUP',
        ],
        answer: 1,
        explanation: 'IFERROR swallows every error type. Use XLOOKUP\'s own `if_not_found` argument (or IFNA) so only "not found" is handled, and count those cases explicitly: 40 orphan encounters is a data-quality finding to report.',
      },
      {
        id: 'excel-12-q6', type: 'multi', concept: 'auditing-tools',
        prompt: 'A total on your report is $50,000 lower than finance\'s number. Which steps are good debugging practice? (Select all that apply.)',
        choices: [
          'Trace Precedents to check the range covers all data rows',
          'Use Show Formulas (Ctrl+`) to look for a hard-coded number in a column of formulas',
          'Cross-check the total with a pivot table on the same data',
          'Wrap the total in IFERROR so it can\'t show an error',
          'Overwrite your total with finance\'s number',
        ],
        answers: [0, 1, 2],
        explanation: 'Tracing inputs, spotting hard-coded values and cross-checking with a second method find the cause. IFERROR hides problems, and overwriting the number destroys the audit trail.',
      },
      {
        id: 'excel-12-q7', type: 'computed', concept: 'lambda',
        prompt: 'Open **transactions.csv** (D = `amount`, E = `category`). Define `SPEND = LAMBDA(amt, cat, IF(cat="Deposit", 0, -amt))` in the Name Manager, apply it to every row with MAP (two arrays) or a helper column, and enter the **total spend** across both years, rounded to 2 decimals.',
        query: "SELECT ROUND(-SUM(amount), 2) FROM transactions WHERE category <> 'Deposit'",
        tolerance: 0.01,
        explanation: '`=SUM(MAP(D2:D6001, E2:E6001, LAMBDA(a, c, SPEND(a, c))))`: MAP accepts several arrays and passes one element of each to the LAMBDA. Same result as `=-SUMIFS(D2:D6001, E2:E6001, "<>Deposit")`.',
      },
    ],
    takeaways: [
      'LET names intermediate steps (like a CTE): more readable, calculated once, edited in one place.',
      'LAMBDA + Name Manager turns a business rule into a reusable function; MAP and BYROW apply it to arrays.',
      'Trace Precedents/Dependents, Evaluate Formula, F9, Show Formulas and the Watch Window are the debugging toolkit.',
      'Handle expected errors by their cause (IF, IFNA, if_not_found); blanket IFERROR silently corrupts averages and counts.',
    ],
    tips: [
      'Run Trace Dependents before deleting any row, column or sheet in a workbook someone else built.',
      'Give every saved LAMBDA a comment in the Name Manager: future you will not remember what AGE_AT2 does.',
    ],
    reflection: 'A teammate wraps every formula in IFERROR "to keep the report clean". Explain the risk with the charge-per-day example, and what they should do instead.',
  },
  // ------------------------------------------------------------------
  {
    id: 'excel-13',
    title: 'What-if analysis: Goal Seek, scenarios, data tables and Solver',
    minutes: 80,
    downloads: ['subscriptions', 'users', 'encounters'],
    objectives: [
      'Build a small model with input cells and a formula output, ready for what-if analysis',
      'Use Goal Seek to solve for one input (break-even, target price)',
      'Compare named cases with Scenario Manager and sweep inputs with one- and two-variable data tables',
      'Enable Solver and optimize a decision with constraints (budget allocation)',
    ],
    body: `
## First, a model

What-if tools need a **model**: input cells, and an output cell whose formula depends on them. Open **subscriptions.csv** (F = \`monthly_price\`, G = \`status\`) and add a sheet **Model**:

| Cell | Label | Formula / value |
|---|---|---|
| B1 | Active Pro subscriptions | \`=COUNTIFS(subscriptions!C2:C296, "Pro", subscriptions!G2:G296, "active")\` |
| B2 | Active Team subscriptions | \`=COUNTIFS(subscriptions!C2:C296, "Team", subscriptions!G2:G296, "active")\` |
| B3 | Pro price | \`12\` (input) |
| B4 | Team price | \`29\` (input) |
| B5 | Monthly churn | \`5%\` (input) |
| B6 | **MRR** (monthly recurring revenue) | \`=B1*B3 + B2*B4\` |
| B7 | **Projected MRR next month** | \`=B6*(1-B5)\` |

Inputs in their own cells, colored (say, blue font) and referenced by formulas: the same habit as the assumption cell in lesson 1. Every tool below lives under **Data → What-If Analysis** (Forecast group), except Solver.

## Goal Seek: "what input gets me this output?"

"What Pro price gets MRR to $4,500, holding Team at $29?"

**Data → What-If Analysis → Goal Seek**: *Set cell* = B6, *To value* = 4500, *By changing cell* = B3 → OK. Excel iterates until B6 hits 4,500 and writes the answer into B3.

Rules: the *set cell* must contain a **formula**; the *changing cell* must be a **constant** (not a formula); and there is exactly **one** changing cell. Goal Seek overwrites your input, so note the original value (or Cancel on the result dialog to restore it).

**Break-even** is the classic Goal Seek use: profit = volume × (price - variable cost) - fixed cost; set profit to 0 by changing volume. (For a formula this simple you can solve by algebra too: volume = fixed ÷ (price - variable cost). Goal Seek shines when the model is many cells deep.)

## Scenario Manager: named sets of inputs

Leadership wants Worst / Base / Best cases. **What-If Analysis → Scenario Manager → Add**:

| Scenario | Pro price (B3) | Team price (B4) | Churn (B5) |
|---|---|---|---|
| Worst | 12 | 29 | 8% |
| Base | 12 | 29 | 5% |
| Best | 14 | 32 | 3% |

**Show** switches the inputs to a scenario. **Summary** (result cells B6, B7) creates a new sheet comparing all scenarios side by side. Tip: **name** the input cells first (select B3 → Name Box → \`ProPrice\`) and the summary will show names instead of \`$B$3\`.

## Data tables: sweep inputs

A **one-variable data table** shows the output for a list of input values:

1. In D2:D8 list Pro prices 10, 11, …, 16.
2. In E1 (one row above, one column right) type \`=B7\`.
3. Select D1:E8 → **What-If Analysis → Data Table** → *Column input cell* = B3 → OK.

A **two-variable data table** varies two inputs: Pro prices down column D (D2:D8), churn rates across row 1 (E1:G1 = 3%, 5%, 7%), and the output formula \`=B7\` in the corner cell **D1**. Select D1:G8 → Data Table → *Row input cell* = B5 (values across the top row), *Column input cell* = B3 (values down the column).

The cells contain \`{=TABLE(B5,B3)}\`, which you can't edit individually. Big data tables slow recalculation; **Formulas → Calculation Options → Automatic Except for Data Tables** helps (press F9 to recalc them).

## Solver: optimize with constraints

Goal Seek hits a target with one input. **Solver** finds the **best** values of **several** inputs subject to **constraints**.

**Enable it once:** File → Options → Add-ins → *Manage: Excel Add-ins* → Go → tick **Solver Add-in** → OK. It appears as **Data → Analyze → Solver**.

**Scenario (product marketing):** you have **$10,000** to split across four acquisition channels. From **users.csv** and **subscriptions.csv** you can measure each channel's paid conversion rate (users with a subscription ÷ users). Marketing gives you the cost per signup:

| Channel | Cost per signup | Budget limits |
|---|---|---|
| Email | $6 | $500 to $1,500 (the list is small) |
| Social | $7 | $500 to $4,000 |
| Referral | $12 | $500 to $4,000 |
| Paid Search | $9 | $500 to $4,000 |

Model: budget cells (inputs), signups = budget ÷ cost, expected paid subscribers = signups × conversion rate, total = SUM. Then **Solver**:

- *Set Objective*: total expected subscribers → **Max**
- *By Changing Variable Cells*: the four budget cells
- *Subject to the Constraints*: total budget = 10000; each budget ≥ 500; Email ≤ 1500; others ≤ 4000
- *Solving Method*: **Simplex LP** (the model is linear: every budget is multiplied by a constant and added)

Solver fills the budget cells with the optimum and offers an **Answer report**. The intuition: money goes first to the channel with the most subscribers **per dollar** (conversion ÷ cost), up to its limit, then the next.

| Solving method | Use for |
|---|---|
| **Simplex LP** | linear models (sums of inputs × constants): fast, guaranteed optimum |
| **GRG Nonlinear** | smooth nonlinear models (prices × volumes that depend on price) |
| **Evolutionary** | non-smooth models (IF, lookups, rounding); slow, approximate |

Integer constraints ("int") are available for things like whole staff members.

## On the job

- **Healthcare:** staffing models (nurses per shift to meet patient-ratio constraints at minimum cost), break-even volume for a new telehealth service.
- **Finance:** loan pricing (Goal Seek the rate that hits a target margin), budget scenarios for the annual plan.
- **Product:** pricing what-ifs, the marketing-mix allocation above.

> **Interview tip:** finance and FP&A interviews often ask "what would revenue be if churn rose 2 points?". Building the model with separate input cells and showing a data table or scenario summary is exactly what they want to see.

> **AI in practice:** an assistant can help you set up a Solver model ("what are my decision variables, objective and constraints?"). Check its constraints against the business rules one by one: a missing "≥ 0" or a wrong total lets Solver find absurd "optimal" answers.

## Common mistakes

- Hard-coding an input inside a formula: what-if tools can only change cells.
- Running Goal Seek and forgetting it overwrote the input.
- Putting the data-table input cell on a different sheet (it must be on the same sheet as the table).
- Trusting a Solver answer without checking it against the constraints and common sense.
`,
    resources: [
      msSupport('introduction to what-if analysis', 'Introduction to What-If Analysis'),
      msSupport('define and solve a problem by using Solver', 'Define and solve a problem with Solver'),
      yt('Excel Goal Seek Scenario Manager Data Table Solver tutorial', 'What-if analysis and Solver'),
    ],
    practice: [
      {
        id: 'excel-13-p1', type: 'computed', concept: 'what-if-model',
        prompt: 'Build the **Model** sheet from the lesson. With Pro at $12 and Team at $29, what is current **MRR** (cell B6)? (Equivalently: the sum of `monthly_price` for **active** subscriptions.)',
        query: "SELECT ROUND(SUM(monthly_price), 2) FROM subscriptions WHERE status = 'active'",
        tolerance: 0.01,
        hint: 'B1 and B2 are COUNTIFS on plan and status; B6 = B1*B3 + B2*B4. Cross-check with =SUMIFS(F2:F296, G2:G296, "active").',
        explanation: 'MRR = active Pro × $12 + active Team × $29. The SUMIFS cross-check should match exactly. A model is only useful if its base case reproduces the actual number.',
      },
      {
        id: 'excel-13-p2', type: 'computed', concept: 'goal-seek',
        prompt: 'Use **Goal Seek**: what **Pro price** (B3) makes MRR (B6) equal **$4,500**, with Team held at $29? Round to 2 decimals.',
        query: "SELECT ROUND((4500 - 29.0 * SUM(CASE WHEN plan = 'Team' AND status = 'active' THEN 1 ELSE 0 END)) / SUM(CASE WHEN plan = 'Pro' AND status = 'active' THEN 1 ELSE 0 END), 2) FROM subscriptions",
        tolerance: 0.01,
        hint: 'Data → What-If Analysis → Goal Seek. Set cell B6, To value 4500, By changing cell B3.',
        explanation: 'Goal Seek solves B1×B3 + B2×29 = 4500 for B3, i.e. (4500 − 29 × active Team) ÷ active Pro. With one formula you could do the algebra; Goal Seek does it for models of any depth.',
      },
      {
        id: 'excel-13-p3', type: 'computed', concept: 'data-tables',
        prompt: 'Build the **two-variable data table**: Pro prices 10-16 down column D, churn 3%, 5%, 7% across E1:G1, `=B7` in D1, row input B5, column input B3. What **projected MRR next month** does the table show for **Pro = $14 and churn = 5%**? Round to 2 decimals.',
        query: "SELECT ROUND((14.0 * SUM(CASE WHEN plan = 'Pro' AND status = 'active' THEN 1 ELSE 0 END) + 29.0 * SUM(CASE WHEN plan = 'Team' AND status = 'active' THEN 1 ELSE 0 END)) * 0.95, 2) FROM subscriptions",
        tolerance: 0.01,
        hint: 'Row input cell = the cell whose values run across the top row (churn, B5). Column input cell = the cell whose values run down the column (Pro price, B3).',
        explanation: 'The cell at row "14" and column "5%" holds (active Pro × 14 + active Team × 29) × (1 − 0.05). If your table shows the same number in every cell, you probably swapped or omitted an input cell, or calculation is set to "Automatic Except for Data Tables" (press F9).',
      },
      {
        id: 'excel-13-p4', type: 'computed', concept: 'solver',
        prompt: 'Build the marketing model from the lesson. First compute each channel\'s **paid conversion rate** = users (from **users.csv**) with a row in **subscriptions.csv** ÷ users in that channel. Then run **Solver** (Simplex LP) with a **$10,000** budget and the limits in the table. What is the **maximum total expected paid subscribers**? Round to 2 decimals; don\'t round the conversion rates.',
        query: solverPlan([1500, 4000, 4000, 500]),
        tolerance: 0.1,
        hint: 'In users add a 0/1 column =IF(COUNTIF(subscriptions!B$2:B$296, A2)>0, 1, 0), then AVERAGEIFS by channel. Expected subscribers per channel = budget / cost * conversion.',
        explanation: 'Solver puts Email at its $1,500 cap and Social and Referral at $4,000 each, leaving Paid Search at its $500 minimum: subscribers per dollar (conversion ÷ cost) is highest for Email, then Social, then Referral, and lowest for Paid Search. Sanity-check any Solver answer this way: does the ranking make sense?',
      },
      {
        id: 'excel-13-p5', type: 'mcq', concept: 'what-if-tools',
        prompt: 'Your manager asks: "Show me projected MRR for every combination of Pro price $10-$16 and churn 3%-7%, on one page." Which tool fits best?',
        choices: ['A two-variable data table', 'Goal Seek', 'Solver', 'Scenario Manager with 21 scenarios'],
        answer: 0,
        explanation: 'A grid of outputs over two inputs is exactly a two-variable data table. Goal Seek finds one input for one target; Solver optimizes; Scenario Manager is for a handful of named cases.',
      },
    ],
    quiz: [
      {
        id: 'excel-13-q1', type: 'mcq', concept: 'goal-seek',
        prompt: 'Goal Seek stops with an error saying the cell must contain a formula. What went wrong?',
        choices: [
          'You picked an input (constant) cell as the Set cell instead of the output formula cell',
          'Solver is not enabled',
          'The changing cell contains a formula',
          'Goal Seek only works on Tables',
        ],
        answer: 0,
        explanation: 'The Set cell is the output you want to hit, so it must be a formula that depends on the changing cell. (A formula in the *changing* cell causes a different error: it must be a constant.)',
      },
      {
        id: 'excel-13-q2', type: 'computed', concept: 'break-even',
        prompt: 'A health system considers expanding **Telehealth**. Assume fixed costs of **$250,000** per year and a variable cost of **$60** per visit; revenue per visit = the **average `paid_amount` of Telehealth encounters** in **encounters.csv** (pending claims excluded). Use Goal Seek (profit = 0) to find break-even visits, then **round up** to a whole visit.',
        query: "SELECT CEIL(250000.0 / (AVG(paid_amount) - 60)) FROM encounters WHERE encounter_type = 'Telehealth'",
        tolerance: 0,
        explanation: 'Profit = visits × (avg paid − 60) − 250,000. Goal Seek gives a fractional number of visits; you need the next whole visit to break even, so `=ROUNDUP(…, 0)`. Algebra check: 250,000 ÷ (avg paid − 60).',
      },
      {
        id: 'excel-13-q3', type: 'mcq', concept: 'data-tables',
        prompt: 'In a two-variable data table, churn rates run across the **top row** and prices run **down the first column**. Which setup is correct?',
        choices: [
          'Row input cell = churn input; Column input cell = price input',
          'Row input cell = price input; Column input cell = churn input',
          'Both input cells = the output formula',
          'Leave both empty; Excel detects them',
        ],
        answer: 0,
        explanation: 'The "row input cell" receives the values from the input **row** (across the top), the "column input cell" receives the values from the input **column**. Swapping them gives a table of plausible-looking but wrong numbers.',
      },
      {
        id: 'excel-13-q4', type: 'mcq', concept: 'scenario-manager',
        prompt: 'Your CFO wants Worst / Base / Best cases (each changing price, churn and volume together) compared side by side on one sheet. What do you use?',
        choices: [
          'Scenario Manager → Summary',
          'A one-variable data table',
          'Goal Seek three times',
          'Conditional formatting',
        ],
        answer: 0,
        explanation: 'Scenarios store named sets of several inputs; the Summary report compares chosen outputs across them. A one-variable data table varies only one input; Goal Seek solves for a target.',
      },
      {
        id: 'excel-13-q5', type: 'computed', concept: 'solver',
        prompt: 'Rerun your Solver marketing model with a **$8,000** total budget (same costs and limits). What is the new maximum of total expected paid subscribers? Round to 2 decimals.',
        query: solverPlan([1500, 4000, 2000, 500]),
        tolerance: 0.1,
        explanation: 'With less money, the lowest-value channels lose budget first: Email and Social stay at their caps, Paid Search stays at its $500 minimum, and Referral drops to $2,000. Changing the budget constraint and re-solving is a quick way to see the marginal value of extra budget.',
      },
      {
        id: 'excel-13-q6', type: 'mcq', concept: 'solver',
        prompt: 'Your Solver model multiplies each budget cell by a constant and adds them up. Which solving method should you choose?',
        choices: ['Simplex LP', 'GRG Nonlinear', 'Evolutionary', 'Goal Seek'],
        answer: 0,
        explanation: 'Linear objective and constraints → Simplex LP, which is fast and finds the true optimum. GRG Nonlinear is for smooth nonlinear models, Evolutionary for non-smooth ones (IF, lookups); Goal Seek is not a Solver method.',
      },
      {
        id: 'excel-13-q7', type: 'mcq', concept: 'solver',
        prompt: 'You can\'t find Solver on the Data tab. What do you do?',
        choices: [
          'File → Options → Add-ins → Manage: Excel Add-ins → Go → tick Solver Add-in',
          'Buy a separate license',
          'Use Data → Refresh All',
          'Solver only exists in Power BI',
        ],
        answer: 0,
        explanation: 'Solver ships with desktop Excel as an add-in that is off by default. Once enabled it appears in Data → Analyze.',
      },
    ],
    takeaways: [
      'What-if tools need a model: inputs in their own cells, outputs as formulas that depend on them.',
      'Goal Seek: one input, one target value. Scenario Manager: a few named input sets. Data tables: grids of outputs over one or two inputs.',
      'Solver optimizes an objective over several inputs with constraints; use Simplex LP for linear models.',
      'Always sanity-check results against the base case and simple reasoning (e.g. subscribers per dollar).',
    ],
    tips: [
      'Color input cells (e.g. blue font) and keep them together at the top of the model: it is a widely used modeling convention in finance.',
      'Save a copy before Goal Seek or Solver: both overwrite your inputs.',
    ],
    reflection: 'Explain to a product manager how you would decide how to split a marketing budget across channels using Solver, and which numbers they should challenge before trusting the answer.',
  },
  // ------------------------------------------------------------------
  {
    id: 'excel-14',
    title: 'The Data Model and Power Pivot (bridge to Power BI)',
    minutes: 75,
    downloads: ['encounters', 'patients', 'providers', 'transactions', 'accounts', 'customers', 'users', 'subscriptions'],
    objectives: [
      'Load several tables into the Excel Data Model and create relationships instead of lookup columns',
      'Build a PivotTable from the Data Model that combines fields from related tables',
      'Use Distinct Count and write simple DAX measures in Excel',
      'Decide when the Data Model beats XLOOKUP, and how this carries over to Power BI',
    ],
    body: `
## Why a Data Model?

So far, to analyze encounters by insurance type you **copied** insurance onto every encounter (XLOOKUP or a Power Query merge). That works, but with five or six tables you end up with wide, duplicated sheets and lookups everywhere.

The **Data Model** stores tables inside the workbook (compressed, in the same engine as Power BI) and connects them with **relationships**, like foreign keys in SQL. A single PivotTable can then use fields from all of them.

| Lookups (XLOOKUP / merge) | Data Model |
|---|---|
| copy columns into one big table | keep tables separate, connected by keys |
| limited by the 1,048,576-row sheet limit | can hold far more rows (limited by memory) |
| Count only; no Distinct Count in normal pivots | **Distinct Count** and DAX **measures** |
| simple for one or two lookups | better for several tables, repeated reporting |

## Load the tables

For each of **encounters, patients, providers**:
1. Open the CSV, select the data, **Ctrl+T**, name the table (\`tblEncounters\`, \`tblPatients\`, \`tblProviders\`).
2. **Insert → PivotTable** → **From Table/Range** → tick **Add this data to the Data Model**. (Or with Power Query: Close & Load To… → **Only Create Connection** + **Add this data to the Data Model**.)

## Create relationships

**Data → Relationships** (Data Tools group) → **New**:

| Table (many side) | Column (foreign) | Related table (one side) | Related column (primary) |
|---|---|---|---|
| tblEncounters | patient_id | tblPatients | patient_id |
| tblEncounters | provider_id | tblProviders | provider_id |

Or open the **Diagram View** in Power Pivot and drag a key from one table onto the other.

Rules you will meet again in Power BI:
- Relationships are usually **one-to-many**: the "one" side (patients) has unique keys; the "many" side (encounters) repeats them.
- Filters flow **from the one side to the many side**: putting \`insurance_type\` (patients) in Rows filters encounters. The reverse doesn't happen automatically.
- Keys must have matching data types (a number stored as text won't match).

## A PivotTable from the Data Model

**Insert → PivotTable → From Data Model**. The field list shows all tables (switch to the **All** tab). Drag:
- **Rows:** tblPatients[insurance_type]
- **Values:** tblEncounters[total_charge] (Sum), and tblEncounters[patient_id] → Value Field Settings → **Distinct Count**

That's \`SELECT p.insurance_type, SUM(e.total_charge), COUNT(DISTINCT e.patient_id) FROM encounters e JOIN patients p … GROUP BY p.insurance_type\`, with no lookup column. Patients with a blank insurance type appear as **(blank)**.

If the field list says **"Relationships between tables may be needed"**, a field you used isn't connected; click **Create** or fix it in Data → Relationships.

## DAX measures in Excel

A **measure** is a named calculation evaluated in the pivot's current filter context. In the PivotTable Fields list, right-click a table → **Add Measure…**, or use **Power Pivot → Measures → New Measure** (if Add Measure isn't offered in your version, enable Power Pivot as described below):

\`\`\`text
Total Charge := SUM(tblEncounters[total_charge])
Patients := DISTINCTCOUNT(tblEncounters[patient_id])
Charge per Patient := DIVIDE([Total Charge], [Patients])
Inpatient Charge := CALCULATE([Total Charge], tblEncounters[encounter_type] = "Inpatient")
\`\`\`

Drop \`Charge per Patient\` in Values with insurance_type in Rows and each row is computed correctly: a ratio of sums for that group, not an average of per-row ratios. DIVIDE returns blank instead of an error when the denominator is 0.

**Measures vs calculated columns:** a calculated column is computed per row and stored (like a column in Power Query); a measure is computed at query time for whatever cells the pivot shows. Rule: **aggregations and ratios → measures**.

## Power Pivot

**Power Pivot** is the add-in that gives a full editor for the Data Model (grid view, Diagram View, calculated columns, KPIs, date tables). Enable it: **File → Options → Add-ins → Manage: COM Add-ins → Go → Microsoft Power Pivot for Excel**. It is included in Windows desktop Excel in Microsoft 365 and recent versions, but availability has varied by edition in the past: check Microsoft Support if the add-in isn't listed. Loading tables into the Data Model, relationships and Distinct Count work without opening Power Pivot.

## When to use what

- **One or two lookups, a quick answer:** XLOOKUP. Simple and transparent.
- **Repeatable cleanup and merges:** Power Query.
- **Several related tables, distinct counts, ratios across groups, big data:** Data Model + measures.
- **Interactive sharing, scheduled refresh, row-level security:** Power BI. And here's the good news: the Excel Data Model **is** the Power BI model engine. Tables, relationships, one-to-many filter flow and DAX measures all carry over. You can even import an Excel Data Model workbook into Power BI Desktop (File → Import → Power Query, Power Pivot, Power View).

> **On the job:** healthcare analytics teams often keep monthly quality workbooks in the Data Model (encounters + patients + providers + a date table) because distinct-patient counts are everywhere: patients seen, patients readmitted, patients due for screening. Finance teams use it for transaction volumes too big for a sheet.

> **Interview tip:** "What's the difference between COUNT and COUNT DISTINCT, and how do you get distinct counts in Excel?" Answer: Data Model PivotTable → Distinct Count, or \`COUNTA(UNIQUE(…))\` in 365, and mention why it matters (patients vs visits).

## Common mistakes

- Forgetting the **Add this data to the Data Model** checkbox: then Distinct Count is missing from Value Field Settings.
- A relationship in the wrong direction (patients as the many side), or keys with mismatched types.
- Averaging a per-row ratio instead of writing a ratio-of-sums measure.
- Dragging a field from an unrelated table: every row shows the same total.
`,
    resources: [
      msSupport('create a data model in excel', 'Create a Data Model in Excel'),
      msSupport('start the power pivot add-in for excel', 'Start the Power Pivot add-in'),
      yt('Excel data model relationships Power Pivot DAX measures distinct count tutorial', 'Data Model, relationships and measures'),
    ],
    practice: [
      {
        id: 'excel-14-p1', type: 'computed', concept: 'distinct-count',
        prompt: 'Load **encounters** and **patients** into the Data Model, relate them on `patient_id`, and build a PivotTable with `insurance_type` in Rows and **Distinct Count** of encounters\' `patient_id` in Values. How many distinct **Medicare** patients had encounters?',
        query: "SELECT COUNT(DISTINCT e.patient_id) FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE p.insurance_type = 'Medicare'",
        tolerance: 0,
        hint: 'Distinct Count is only offered in Value Field Settings when the pivot is built on the Data Model.',
        explanation: 'Distinct Count of encounters[patient_id] filtered by patients[insurance_type] (the filter flows from the one side to the many side). A plain Count would give the number of **visits**, several times larger.',
      },
      {
        id: 'excel-14-p2', type: 'computed', concept: 'relationships',
        prompt: 'Add **providers** to the Data Model and relate encounters `provider_id` → providers `provider_id`. In a Data Model pivot with **specialty** in Rows and Sum of `total_charge`, what is the total charge for **Orthopedics**? Round to 2 decimals.',
        query: "SELECT ROUND(SUM(e.total_charge), 2) FROM encounters e JOIN providers p ON p.provider_id = e.provider_id WHERE p.specialty = 'Orthopedics'",
        tolerance: 0.01,
        hint: 'Data → Relationships → New: Table tblEncounters, Column provider_id, Related Table tblProviders, Related Column provider_id.',
        explanation: 'No XLOOKUP column needed: the relationship lets specialty (from providers) filter encounters. If every specialty shows the same total, the relationship is missing.',
      },
      {
        id: 'excel-14-p3', type: 'computed', concept: 'dax-measures',
        prompt: 'Create the measures `Total Charge := SUM(tblEncounters[total_charge])`, `Patients := DISTINCTCOUNT(tblEncounters[patient_id])` and `Charge per Patient := DIVIDE([Total Charge], [Patients])`. With `insurance_type` in Rows, what is **Charge per Patient for Medicaid**? Round to 2 decimals.',
        query: "SELECT ROUND(SUM(e.total_charge) / COUNT(DISTINCT e.patient_id), 2) FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE p.insurance_type = 'Medicaid'",
        tolerance: 0.01,
        hint: 'PivotTable Fields → right-click tblEncounters → Add Measure. Build the two base measures first, then the ratio.',
        explanation: 'For the Medicaid row, the measure divides Medicaid\'s total charges by Medicaid\'s distinct patients. That\'s a ratio of sums evaluated in each row\'s filter context, exactly how measures behave in Power BI.',
      },
      {
        id: 'excel-14-p4', type: 'computed', concept: 'relationships',
        prompt: '**Finance:** load **transactions**, **accounts** and **customers**; relate transactions → accounts on `account_id` and accounts → customers on `customer_id`. In a Data Model pivot with **segment** in Rows, filter `is_fraud` = 1 and show **Distinct Count of transactions[account_id]**. How many distinct **Mass**-segment accounts had fraud?',
        query: "SELECT COUNT(DISTINCT t.account_id) FROM transactions t JOIN accounts a ON a.account_id = t.account_id JOIN customers c ON c.customer_id = a.customer_id WHERE t.is_fraud = 1 AND c.segment = 'Mass'",
        tolerance: 0,
        hint: 'Filters flow customers → accounts → transactions (one → many → many), so segment can filter transactions through two relationships.',
        explanation: 'A chain of one-to-many relationships lets segment filter transactions. Counting distinct accounts (not transactions) answers "how many accounts were affected?", which is what a fraud-operations team needs for outreach.',
      },
    ],
    quiz: [
      {
        id: 'excel-14-q1', type: 'mcq', concept: 'relationships',
        prompt: 'In the relationship between **patients** and **encounters**, which is the "one" side and which way do filters flow by default?',
        choices: [
          'patients is the one side; filters flow from patients to encounters',
          'encounters is the one side; filters flow from encounters to patients',
          'Both are "many"; filters flow both ways',
          'There is no direction in Excel relationships',
        ],
        answer: 0,
        explanation: 'Each patient appears once in patients and many times in encounters. Filters on patient attributes (insurance, city) flow to encounters. That is why insurance_type in Rows correctly splits encounter totals.',
      },
      {
        id: 'excel-14-q2', type: 'mcq', concept: 'distinct-count',
        prompt: 'You open Value Field Settings but **Distinct Count** isn\'t in the list. Why?',
        choices: [
          'The PivotTable was not built on the Data Model (the "Add this data to the Data Model" box wasn\'t ticked)',
          'Distinct Count only works on numbers',
          'You need to sort the data first',
          'It is only available in Power BI',
        ],
        answer: 0,
        explanation: 'Distinct Count is a Data Model feature. Rebuild the pivot with the Data Model box ticked (or use COUNTA(UNIQUE(…)) as a formula).',
      },
      {
        id: 'excel-14-q3', type: 'computed', concept: 'relationships',
        prompt: '**Product:** load **users** and **subscriptions** into the Data Model (relate subscriptions `user_id` → users `user_id`). With **device** in Rows and a filter `status` = active, how many active subscriptions come from **iOS** users?',
        query: "SELECT COUNT(*) FROM subscriptions s JOIN users u ON u.user_id = s.user_id WHERE s.status = 'active' AND u.device = 'iOS'",
        tolerance: 0,
        explanation: 'users is the one side (one row per user), subscriptions the many side. device filters subscriptions through the relationship; Count of subscription_id gives the answer.',
      },
      {
        id: 'excel-14-q4', type: 'computed', concept: 'relationships',
        prompt: 'In your healthcare Data Model, what is the total `total_charge` for encounters of patients who **live in Chicago** (patients `city`)? Round to 2 decimals.',
        query: "SELECT ROUND(SUM(e.total_charge), 2) FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE p.city = 'Chicago'",
        tolerance: 0.01,
        explanation: 'Use **patients[city]** in Rows or as a filter, not providers[city]: the question is about where patients live, not where they were seen. Picking the right table for an attribute is a classic modeling trap (both tables have a city column).',
      },
      {
        id: 'excel-14-q5', type: 'mcq', concept: 'measures-vs-columns',
        prompt: 'You need "average charge per patient" that is correct for any combination of rows and filters in the pivot. What do you build?',
        choices: [
          'A measure: DIVIDE(SUM(total_charge), DISTINCTCOUNT(patient_id))',
          'A calculated column with total_charge / 1 on each row, then Average',
          'An XLOOKUP column',
          'A static value typed above the pivot',
        ],
        answer: 0,
        explanation: 'Measures are evaluated for each pivot cell\'s filter context, so the ratio is recomputed for every group. A calculated column is fixed per row and averaging it gives the average per **encounter**, not per patient.',
      },
      {
        id: 'excel-14-q6', type: 'mcq', concept: 'data-model-vs-lookups',
        prompt: 'Which situation most clearly calls for the Data Model instead of XLOOKUP columns?',
        choices: [
          'A monthly report combining five related tables, needing distinct patient counts by provider and insurance',
          'Adding one product name to a 200-row order list once',
          'Formatting a chart title',
          'Splitting a full name into first and last',
        ],
        answer: 0,
        explanation: 'Several tables, repeated reporting and distinct counts are exactly what relationships and measures are for. One small lookup is simpler with XLOOKUP; the other two tasks are unrelated.',
      },
      {
        id: 'excel-14-q7', type: 'mcq', concept: 'power-bi-bridge',
        prompt: 'What carries over directly from the Excel Data Model to Power BI?',
        choices: [
          'Tables, one-to-many relationships, filter direction and DAX measures',
          'Only cell formatting',
          'Nothing; Power BI uses a different language',
          'Only charts',
        ],
        answer: 0,
        explanation: 'Power Pivot and Power BI share the same model engine and DAX. Power BI Desktop can even import an Excel workbook\'s Data Model.',
      },
    ],
    takeaways: [
      'The Data Model keeps tables separate and connects them with one-to-many relationships; filters flow from the one side to the many side.',
      'Data Model pivots unlock Distinct Count and DAX measures (ratios computed correctly for every group).',
      'Use XLOOKUP for a quick single lookup, Power Query for repeatable merges, the Data Model for multi-table reporting.',
      'Everything here (relationships, filter flow, DAX) is the foundation of Power BI.',
    ],
    tips: [
      'Open Power Pivot\'s Diagram View after creating relationships: a quick visual check that every fact table connects to its lookup tables.',
    ],
    reflection: 'Explain to a coworker why "number of patients" and "number of encounters" differ, and how you would show both, by insurance type, in one Excel PivotTable.',
  },
  // ------------------------------------------------------------------
  {
    id: 'excel-15',
    title: 'Financial functions: loans, NPV and IRR',
    minutes: 75,
    downloads: ['accounts'],
    objectives: [
      'Use PMT, IPMT, PPMT, FV, PV and RATE with consistent periods and Excel\'s sign convention',
      'Build a loan amortization schedule and check it',
      'Compute NPV correctly (avoiding the period-1 trap) and know when to use XNPV',
      'Compute IRR and XIRR and interpret them',
    ],
    body: `
## The time-value-of-money functions

Five functions share the same arguments:

| Function | Returns | Syntax |
|---|---|---|
| \`PMT\` | the payment per period | \`PMT(rate, nper, pv, [fv], [type])\` |
| \`FV\` | future value | \`FV(rate, nper, pmt, [pv], [type])\` |
| \`PV\` | present value | \`PV(rate, nper, pmt, [fv], [type])\` |
| \`RATE\` | the rate per period | \`RATE(nper, pmt, pv, [fv], [type], [guess])\` |
| \`NPER\` | number of periods | \`NPER(rate, pmt, pv, [fv], [type])\` |

- **rate** is per period, **nper** is the number of periods: for monthly payments use \`annual_rate/12\` and \`years*12\`. Mixing an annual rate with monthly periods is the #1 mistake.
- **type**: 0 (default) = payments at the **end** of each period; 1 = at the beginning.

### Sign convention: money in vs money out

Excel looks at cash flows from **your** point of view: money you receive is **positive**, money you pay is **negative**.

\`\`\`text
=PMT(6.5%/12, 60, 28000)       → -547.85   you borrowed +28,000, so payments are negative
=FV(4.5%/12, 36, -200, -5000)  → positive  you deposit (negative) and later withdraw (positive)
\`\`\`

If a result has the "wrong" sign, it's not wrong: flip it with a minus in front for display.

## Loan schedules

For a $28,000 auto loan at 6.5% APR over 60 months:

\`\`\`text
B1 principal 28000     B2 APR 6.5%     B3 months 60
B4 payment   =-PMT(B2/12, B3, B1)

Schedule (row 8 = month 1):
A8  month        1, 2, … 60            (=SEQUENCE(B3) works too)
B8  interest     =-IPMT($B$2/12, A8, $B$3, $B$1)
C8  principal    =-PPMT($B$2/12, A8, $B$3, $B$1)
D8  balance      =$B$1 - SUM($C$8:C8)
\`\`\`

**Checks a reviewer will look for:** interest + principal = payment every month; the balance ends at **0** in month 60; total interest = payment × 60 − principal (or \`=-CUMIPMT(rate, nper, pv, 1, 60, 0)\`; note **CUMIPMT requires a positive pv and an explicit type**, otherwise #NUM!).

Interest is front-loaded: early payments are mostly interest, late ones mostly principal. That's why paying extra early saves the most.

> **On the job (finance):** banks and fintechs in Chicago and Austin use exactly these schedules for loan pricing, payoff quotes and "what if the customer pays $100 more" analyses. Credit card balances in our \`accounts\` data are negative (owed), so a payoff plan uses the **absolute** balance as pv.

## NPV and the period-1 trap

**NPV** discounts future cash flows to today: NPV = Σ CF_t ÷ (1 + r)^t.

Excel's \`NPV(rate, value1, …)\` assumes the **first value is one period from now** (t = 1). An initial investment happens **today** (t = 0) and must not be discounted:

\`\`\`text
Year 0: -50,000   Years 1-4: 15,000, 18,000, 20,000, 12,000   rate 9%

Wrong: =NPV(9%, B1:B5)          discounts the -50,000 by one year, too
Right: =NPV(9%, B2:B5) + B1     discount years 1-4 only, then add the year-0 cash flow
\`\`\`

The wrong version understates (or overstates) value by a whole year of discounting on the biggest number: a classic interview and exam trap.

### XNPV: real dates

Cash flows rarely arrive exactly a year apart. \`XNPV(rate, values, dates)\` discounts each cash flow by its actual date, relative to the **first** date, using a 365-day year: Σ CF_i ÷ (1 + r)^((d_i − d_1)/365). The first cash flow is not discounted, so no trap here.

## IRR and XIRR

**IRR** is the discount rate at which NPV = 0, the project's "own" rate of return:

\`\`\`text
=IRR(B1:B5)                    periodic (equally spaced) cash flows, first one at t = 0
=XIRR(values, dates)           irregular dates; returns an annual rate
\`\`\`

Note the asymmetry: IRR **does** treat the first value as t = 0 (unlike NPV). Decision rule: a project with IRR above your required return (hurdle rate) has positive NPV at that rate. Caveats: cash flows that change sign more than once can have several IRRs, and IRR ignores the project's size: when comparing projects, NPV is the more reliable guide.

## RATE: the hidden interest rate

"A dealer offers $15,000 financing at $320/month for 60 months. What's the APR?"

\`\`\`text
=RATE(60, -320, 15000) * 12
\`\`\`

RATE returns the **monthly** rate, so multiply by 12 for the APR (nominal annual rate).

> **Interview tip:** for finance analyst roles, expect "Why doesn't =NPV(rate, all cash flows) give the right answer?" and "NPV or IRR when comparing two projects?". Answer: NPV starts at period 1; NPV, because IRR ignores scale and can have multiple solutions.

> **AI in practice:** assistants often get sign conventions and the NPV trap wrong. Ask for the formula, then verify with a quick independent check (e.g. in a small schedule: does the balance reach 0? does NPV at the IRR equal 0?).

## Common mistakes

- Annual rate with monthly periods (or vice versa).
- In RATE or NPER, giving pv and pmt the same sign: Excel returns #NUM! because no rate makes "receive and receive" balance.
- \`NPV\` over a range that includes the time-0 investment.
- Reporting RATE's monthly result as an annual rate.
`,
    resources: [
      exceljet('pmt', 'PMT function'),
      exceljet('xnpv', 'XNPV function'),
      yt('Excel PMT IPMT PPMT loan amortization schedule NPV IRR XIRR tutorial', 'Loan schedules, NPV and IRR in Excel'),
    ],
    practice: [
      {
        id: 'excel-15-p1', type: 'computed', concept: 'pmt',
        prompt: 'Open **accounts.csv** (C = `account_type`, E = `balance`; credit card balances are negative = owed). Find the **largest amount owed** on a Credit Card account. What **monthly payment** clears it in **24 months at 24% APR**? Enter a positive number, 2 decimals.',
        query: "SELECT ROUND(0.02 * -MIN(balance) / (1 - POWER(1.02, -24)), 2) FROM accounts WHERE account_type = 'Credit Card'",
        tolerance: 0.01,
        hint: 'Owed = -MINIFS(E2:E664, C2:C664, "Credit Card"). Then =-PMT(24%/12, 24, owed).',
        explanation: '`=-PMT(24%/12, 24, -MINIFS(E2:E664, C2:C664, "Credit Card"))`. Rate per month = 2%, 24 periods, pv = the (positive) balance owed. PMT is negative (you pay), so a minus displays it as positive.',
      },
      {
        id: 'excel-15-p2', type: 'numeric', concept: 'ipmt-ppmt',
        prompt: 'Build the schedule for a **$28,000** auto loan at **6.5% APR**, **60 monthly** payments. How much **interest** is paid in **month 12**? Positive, 2 decimals.',
        answer: 127.41,
        tolerance: 0.01,
        hint: '=-IPMT(6.5%/12, 12, 60, 28000)',
        explanation: '`=-IPMT(6.5%/12, 12, 60, 28000)` ≈ 127.41. The payment is 547.85, so principal that month is ≈ 420.44 (`-PPMT(…)`). Check: interest + principal = payment.',
      },
      {
        id: 'excel-15-p3', type: 'numeric', concept: 'npv-trap',
        prompt: 'A clinic upgrade costs **$50,000 today** and returns **15,000, 18,000, 20,000, 12,000** at the end of years 1-4. At a **9%** discount rate, what is the **correct NPV**? 2 decimals.',
        answer: 2856.48,
        tolerance: 0.01,
        hint: '=NPV(9%, 15000, 18000, 20000, 12000) - 50000',
        explanation: '`=NPV(9%, B2:B5) + B1` = 2,856.48. The wrong version `=NPV(9%, B1:B5)` returns 2,620.62, because it discounts the $50,000 by a year as if it were spent at the end of year 1.',
      },
      {
        id: 'excel-15-p4', type: 'numeric', concept: 'irr',
        prompt: 'For the same cash flows (−50,000; 15,000; 18,000; 20,000; 12,000), what is the **IRR**? Enter as a percentage with 2 decimals (e.g. 10.25).',
        answer: 11.62,
        tolerance: 0.01,
        hint: '=IRR(B1:B5), formatted as %.',
        explanation: '`=IRR(B1:B5)` ≈ 11.62%. It is above the 9% hurdle, consistent with the positive NPV at 9%. Check: `=NPV(IRR(B1:B5), B2:B5) + B1` returns (almost exactly) 0.',
      },
      {
        id: 'excel-15-p5', type: 'computed', concept: 'fv',
        prompt: 'In **accounts.csv**, take the **largest Savings balance**. If the customer adds **$200 at the end of every month** for **3 years** at **4.5% APR** compounded monthly, what will the balance be? 2 decimals.',
        query: "SELECT ROUND(MAX(balance) * POWER(1 + 0.045/12, 36) + 200 * (POWER(1 + 0.045/12, 36) - 1) / (0.045/12), 2) FROM accounts WHERE account_type = 'Savings'",
        tolerance: 0.01,
        hint: '=FV(4.5%/12, 36, -200, -MAXIFS(E2:E664, C2:C664, "Savings"))',
        explanation: '`=FV(4.5%/12, 36, -200, -balance)`: deposits and the starting balance are money you put in (negative), so FV is positive. Forgetting to negate pv makes Excel treat the balance as a loan you received.',
      },
    ],
    quiz: [
      {
        id: 'excel-15-q1', type: 'mcq', concept: 'sign-convention',
        prompt: '`=PMT(6.5%/12, 360, 350000)` returns **-2,212.24**. What does the negative sign mean?',
        choices: [
          'The payment is money you pay out; you received the +350,000 loan',
          'The formula is wrong',
          'The interest rate is negative',
          'The loan is overpaid',
        ],
        answer: 0,
        explanation: 'Excel\'s convention: inflows positive, outflows negative. You received the principal (+) and pay it back (−). Use `=-PMT(…)` to display a positive payment.',
      },
      {
        id: 'excel-15-q2', type: 'numeric', concept: 'fv',
        prompt: 'You save **$400 at the end of every month** for **5 years** at **4.2% APR**, compounded monthly, starting from $0. What is the future value? 2 decimals.',
        answer: 26654.38,
        tolerance: 0.01,
        explanation: '`=FV(4.2%/12, 60, -400)` ≈ 26,654.38. You put in 24,000; the rest is interest.',
      },
      {
        id: 'excel-15-q3', type: 'mcq', concept: 'npv-trap',
        prompt: 'B1 = −100,000 (invested today), B2:B6 = cash inflows in years 1-5, rate in E1. Which formula gives the correct NPV?',
        choices: ['=NPV(E1, B2:B6) + B1', '=NPV(E1, B1:B6)', '=NPV(E1, B2:B6)', '=IRR(B1:B6)'],
        answer: 0,
        explanation: 'NPV treats its first value as one period away, so discount only years 1-5 and add the undiscounted time-0 flow. Including B1 inside NPV discounts it by a year; leaving it out ignores the investment; IRR is a rate, not a value.',
      },
      {
        id: 'excel-15-q4', type: 'numeric', concept: 'xirr',
        prompt: 'An investment pays out on irregular dates: **2025-01-01: −10,000**; **2025-04-15: +2,500**; **2025-11-30: +4,000**; **2026-06-30: +5,000**. What is the **XIRR**? Percentage with 2 decimals.',
        answer: 14.79,
        tolerance: 0.02,
        explanation: '`=XIRR(B1:B4, A1:A4)` ≈ 14.79% (an annual rate). XIRR uses the actual day counts, so it differs from IRR on the same numbers, which would assume equal spacing.',
      },
      {
        id: 'excel-15-q5', type: 'numeric', concept: 'rate',
        prompt: 'A dealer finances **$15,000** with **60 monthly payments of $320**. What is the **APR**? Percentage with 2 decimals.',
        answer: 10.18,
        tolerance: 0.02,
        explanation: '`=RATE(60, -320, 15000) * 12` ≈ 10.18%. RATE returns the monthly rate (≈ 0.848%); multiply by 12. Note the signs: −320 paid, +15,000 received.',
      },
      {
        id: 'excel-15-q6', type: 'computed', concept: 'cumipmt',
        prompt: 'In **accounts.csv**, total all **Credit Card** balances owed (as a positive number). If that whole portfolio amortized over **36 months at 21% APR**, how much **total interest** would be paid? 2 decimals.',
        query: "WITH b AS (SELECT -SUM(balance) AS p FROM accounts WHERE account_type = 'Credit Card') SELECT ROUND(36 * (0.21/12) * p / (1 - POWER(1 + 0.21/12, -36)) - p, 2) FROM b",
        tolerance: 0.01,
        explanation: 'Owed = `=-SUMIFS(E2:E664, C2:C664, "Credit Card")`. Total interest = `=-CUMIPMT(21%/12, 36, owed, 1, 36, 0)`, or payment × 36 − owed. CUMIPMT needs a positive pv and an explicit type.',
      },
      {
        id: 'excel-15-q7', type: 'mcq', concept: 'npv-vs-irr',
        prompt: 'Project A: NPV $40,000, IRR 18%. Project B: NPV $90,000, IRR 14%. Same risk, you can only fund one, hurdle rate 10%. Which is usually the better choice, and why?',
        choices: [
          'B: it adds more value (higher NPV); IRR ignores the size of the project',
          'A: a higher IRR always wins',
          'Neither: both IRRs are above 10%',
          'A: lower NPV means lower risk',
        ],
        answer: 0,
        explanation: 'For mutually exclusive projects, NPV measures value added in dollars. IRR is a rate and can favor small projects. Both projects pass the hurdle, but you can only pick one.',
      },
      {
        id: 'excel-15-q8', type: 'mcq', concept: 'periods',
        prompt: 'A colleague computes a 30-year mortgage payment with `=PMT(6.5%, 360, 350000)`. What\'s wrong?',
        choices: [
          'The rate is annual but the periods are monthly; it should be 6.5%/12',
          'nper should be 30',
          'pv should be negative',
          'Nothing',
        ],
        answer: 0,
        explanation: 'Rate and nper must use the same period. With 360 monthly periods the rate must be monthly (6.5%/12). Using 30 periods with 6.5% would give an *annual* payment, a different question.',
      },
    ],
    takeaways: [
      'Match rate and nper to the payment period (annual/12 and years×12 for monthly).',
      'Sign convention: money received is positive, money paid is negative; flip with a minus for display.',
      'NPV starts at period 1: use =NPV(rate, future flows) + time-0 flow. XNPV/XIRR handle real dates.',
      'Check loan schedules (balance ends at 0) and IRR (NPV at the IRR is 0) before trusting them.',
    ],
    tips: [
      'Keep a tiny "sanity" block next to every financial model: total payments − principal = total interest, and NPV at IRR = 0.',
    ],
    reflection: 'Explain the NPV period-1 trap to a coworker using the clinic-upgrade example, and how you would catch it in a workbook review.',
  },
  // ------------------------------------------------------------------
  {
    id: 'excel-16',
    title: 'Data validation, protection and workbook hygiene',
    minutes: 60,
    downloads: ['customers', 'encounters', 'events', 'transactions'],
    objectives: [
      'Add drop-down lists, input messages and error alerts with Data Validation, and find existing bad values with Circle Invalid Data',
      'Flag problems with conditional formatting rules and check cells',
      'Explain what sheet and workbook protection do and do not protect, and how sensitive data (PHI) should be handled',
      'Apply hygiene habits: an inputs/calcs/outputs layout, a documentation tab, names, versioning and no hard-coded numbers',
    ],
    body: `
## Data Validation: stop bad inputs

Select the input cells → **Data → Data Tools → Data Validation**. Three tabs:

| Tab | What you set |
|---|---|
| **Settings** | Allow: Whole number, Decimal, **List**, Date, Text length, **Custom** (a formula); plus min/max |
| **Input Message** | a tooltip shown when the cell is selected ("Enter a score 300-850") |
| **Error Alert** | **Stop** (blocks the entry), **Warning** (asks "continue?"), **Information** (just tells) |

### Drop-down lists that update themselves

1. On a **Lists** sheet, A2: \`=SORT(UNIQUE(encounters!G2:G3001))\`.
2. Select the input cell → Data Validation → Allow: **List** → Source: \`=Lists!$A$2#\`.

The \`#\` makes the list grow with the data. (Older approach: a named range or a Table column.) Drop-downs remove typos like "Heart Failure " that break SUMIFS.

### Custom rules

Allow: **Custom**, with a formula that must be TRUE for the entry to be valid (written for the first selected cell):

\`\`\`text
=AND(ISNUMBER(F2), F2>=300, F2<=850)           a valid credit score
=OR(E2="Inpatient", J2=0)                      length of stay only for inpatients
=COUNTIF($A$2:$A$401, A2)=1                    no duplicate ids
\`\`\`

### Circle Invalid Data: audit existing values

Validation only checks **new typing**; values already there, or **pasted** in, aren't checked. To audit them: set the rule, then **Data Validation ▾ → Circle Invalid Data**. Red circles mark violations (up to 255 at a time; **Clear Validation Circles** removes them). With **Ignore blank** ticked, blanks are not circled.

## Conditional formatting as a checker

**Home → Conditional Formatting → New Rule → Use a formula**:

\`\`\`text
=COUNTIFS($B$2:$B$20221, $B2, $C$2:$C$20221, $C2, $D$2:$D$20221, $D2) > 1     duplicate rows (events)
=AND($I2<>"", $I2>$H2)                                                     paid more than charged
\`\`\`

Plus **check cells**: a cell that should be 0 or TRUE when everything ties out, formatted red otherwise:

\`\`\`text
=ROUND(SUM(tblTxn[spend]) - GETPIVOTDATA("Sum of spend", Report!$A$3), 2) = 0
\`\`\`

## Protection: what it is and what it isn't

| Feature | Where | What it does |
|---|---|---|
| **Locked cells + Protect Sheet** | Format Cells → Protection (all cells are Locked by default) → **Review → Protect Sheet** | stops edits to locked cells. Unlock input cells first so users can still type in them |
| **Protect Workbook** (structure) | Review → Protect Workbook | stops adding, deleting, renaming, hiding sheets |
| **Encrypt with Password** | File → Info → Protect Workbook → Encrypt with Password | encrypts the file: it can't be opened without the password |

Sheet and structure protection are **guardrails against accidents**, not security: their passwords are not designed to stop a determined person, and anyone who can open the file can read every value (including hidden sheets). Encryption does protect the file contents, but a lost password can't be recovered.

> **On the job (healthcare):** spreadsheets containing **PHI** (protected health information: names, birth dates, record numbers tied to care) fall under HIPAA and your employer's policies. Hiding a sheet or protecting it does **not** make it safe to email. Follow your organization's rules: approved storage locations, sensitivity labels, minimum necessary data, de-identified extracts where possible. Finance has similar rules for customer data (PII). When in doubt, ask your privacy or compliance team before sharing.

## Workbook hygiene

Habits that make a workbook trustworthy:

- **Layout:** separate **Inputs** (assumptions, colored), **Data** (raw, untouched), **Calc** and **Output** sheets. Flow left to right.
- **A README / Documentation tab:** purpose, owner, data sources and extract dates, refresh steps, metric definitions, change log.
- **Names:** \`tblEncounters\`, \`ProPrice\`, \`HurdleRate\` instead of \`Sheet3!$B$7\`.
- **No hard-coded numbers in formulas** (\`=H2*1.07\`): put 7% in an input cell. Hard-coded numbers are the #1 smell reviewers look for, along with formulas overwritten by values in the middle of a column (Show Formulas, Ctrl+\`, reveals them).
- **Consistent formulas** down each column; Excel's green triangle flags "inconsistent formula".
- **Versioning:** OneDrive/SharePoint version history, or dated file names (\`2026-01-15_readmissions_v2.xlsx\`), never \`final_FINAL2.xlsx\`.
- **Checks:** row counts and control totals that reconcile to the source.

> **Interview tip:** "How do you make sure your spreadsheet is right before you send it?" is a common behavioral question. Mention validation, check cells that reconcile to the source, a second method for key numbers, and a documentation tab.

> **AI in practice:** never paste PHI or customer data into an AI tool your organization hasn't approved. For help with a validation formula, describe the columns and rule with fake values instead.
`,
    resources: [
      msSupport('apply data validation to cells', 'Apply data validation to cells'),
      msSupport('protection and security in excel', 'Protection and security in Excel'),
      yt('Excel data validation drop down list circle invalid data tutorial', 'Data validation and Circle Invalid Data'),
    ],
    practice: [
      {
        id: 'excel-16-p1', type: 'computed', concept: 'circle-invalid',
        prompt: 'Open **customers.csv** (F = `credit_score`, blank = not on file). The bank\'s policy says scores on file must be **whole numbers from 580 to 850**. Apply that Data Validation rule to F2:F401 (keep **Ignore blank** ticked), then **Circle Invalid Data**. How many cells are circled?',
        query: 'SELECT COUNT(*) FROM customers WHERE credit_score IS NOT NULL AND (credit_score < 580 OR credit_score > 850)',
        tolerance: 0,
        hint: 'Data Validation → Allow: Whole number, between 580 and 850. Then Data Validation ▾ → Circle Invalid Data. Cross-check: =COUNTIFS(F2:F401, "<580") + COUNTIFS(F2:F401, ">850").',
        explanation: 'Validation doesn\'t touch values already in the sheet; Circle Invalid Data audits them. Blanks aren\'t circled because Ignore blank is on. A COUNTIFS cross-check gives the same count without the 255-circle limit.',
      },
      {
        id: 'excel-16-p2', type: 'computed', concept: 'duplicate-check',
        prompt: 'Open **events.csv** (B user_id, C event_name, D event_time). Add a conditional-formatting rule (Use a formula) that highlights rows where the **same user, event name and time** appear more than once. How many **rows** are highlighted?',
        query: 'SELECT SUM(n) FROM (SELECT COUNT(*) AS n FROM events GROUP BY user_id, event_name, event_time HAVING COUNT(*) > 1)',
        tolerance: 0,
        hint: 'Rule for A2:D20221: =COUNTIFS($B$2:$B$20221,$B2,$C$2:$C$20221,$C2,$D$2:$D$20221,$D2)>1. To count, put the same COUNTIFS>1 in a helper column and COUNTIF it for TRUE.',
        explanation: 'Each duplicated event appears twice, so both copies are highlighted. event_id differs, so a "Remove Duplicates" on all columns would find nothing: define a duplicate by the business key, not the surrogate id. Same lesson as the duplicate checks in SQL.',
      },
      {
        id: 'excel-16-p3', type: 'computed', concept: 'dropdown-lists',
        prompt: 'In the **encounters** workbook, build a Lists sheet with `=SORT(UNIQUE(encounters!G2:G3001))` and a drop-down input cell using `=Lists!$A$2#`. Next to it, compute the **30-day readmission rate among Inpatient encounters** for the selected diagnosis. Select **Heart failure**: what is the rate, as a percentage with 2 decimals?',
        query: "SELECT ROUND(100.0 * AVG(readmitted_30d), 2) FROM encounters WHERE encounter_type = 'Inpatient' AND diagnosis = 'Heart failure'",
        tolerance: 0.01,
        hint: '=AVERAGEIFS(encounters!K2:K3001, encounters!G2:G3001, B1, encounters!E2:E3001, "Inpatient"), where B1 is the drop-down cell.',
        explanation: 'The drop-down guarantees the criterion exactly matches a real diagnosis, so the AVERAGEIFS can\'t silently return #DIV/0! because of a typo. Heart failure readmissions are a real CMS-tracked quality measure, so this mini-tool is realistic.',
      },
      {
        id: 'excel-16-p4', type: 'mcq', concept: 'protection',
        prompt: 'You protect a sheet so users can only type in the blue input cells. After protecting, users can\'t type anywhere. What did you forget?',
        choices: [
          'To unlock the input cells (Format Cells → Protection → untick Locked) before protecting the sheet',
          'To encrypt the workbook',
          'To protect the workbook structure',
          'To add data validation',
        ],
        answer: 0,
        explanation: 'Every cell is Locked by default; Locked only takes effect once the sheet is protected. Unlock the inputs first, then Protect Sheet.',
      },
    ],
    quiz: [
      {
        id: 'excel-16-q1', type: 'mcq', concept: 'protection',
        prompt: 'A coworker says: "The sheet with patient names is hidden and the workbook structure is password-protected, so it\'s safe to email to the vendor." What\'s the best response?',
        choices: [
          'Structure protection only prevents accidental changes; hidden data is still in the file. PHI must be shared only under the organization\'s approved process (minimum necessary, approved channel, agreements in place)',
          'It is safe because of the password',
          'It is safe if the sheet is "very hidden"',
          'Convert it to CSV first; then it is safe',
        ],
        answer: 0,
        explanation: 'Protection is a guardrail, not security, and every format still contains the data. Sharing PHI follows HIPAA and your organization\'s policies, not Excel settings.',
      },
      {
        id: 'excel-16-q2', type: 'computed', concept: 'circle-invalid',
        prompt: 'Open **transactions.csv** (D = `amount`). Risk wants every amount to be a decimal **between −2,000 and 5,000**. Apply that validation rule to D2:D6001 and Circle Invalid Data. How many cells are circled?',
        query: 'SELECT COUNT(*) FROM transactions WHERE amount < -2000 OR amount > 5000',
        tolerance: 0,
        explanation: 'Data Validation → Decimal, between −2000 and 5000 → Circle Invalid Data. Cross-check with `=COUNTIFS(D2:D6001,"<-2000")+COUNTIFS(D2:D6001,">5000")`. Outliers aren\'t automatically errors: they\'re rows to **review**.',
      },
      {
        id: 'excel-16-q3', type: 'mcq', concept: 'data-validation',
        prompt: 'You added a Stop-style validation rule to a column, but a colleague **pasted** 300 rows with invalid values into it. What happened?',
        choices: [
          'Pasting bypasses (and can overwrite) validation, so invalid values got in; use Circle Invalid Data or a check column to find them',
          'Excel blocked the paste',
          'Excel corrected the values',
          'Validation turned into conditional formatting',
        ],
        answer: 0,
        explanation: 'Validation checks typed entries. A normal paste replaces the cells, including their validation. Audit with Circle Invalid Data, and consider protecting the sheet or using a form for inputs.',
      },
      {
        id: 'excel-16-q4', type: 'mcq', concept: 'hard-coded-numbers',
        prompt: 'Reviewing a forecast, you see `=C14*1.035` copied down a column. What\'s the issue and the fix?',
        choices: [
          'A hard-coded assumption: move 3.5% to a labeled input cell and reference it absolutely',
          'Nothing; 1.035 is correct',
          'Use IFERROR around it',
          'Replace the formulas with values',
        ],
        answer: 0,
        explanation: 'Hidden constants can\'t be seen, changed consistently or used by what-if tools. An input cell (e.g. `=C14*(1+$B$2)` with B2 = 3.5%, labeled "growth rate") fixes all three.',
      },
      {
        id: 'excel-16-q5', type: 'multi', concept: 'workbook-hygiene',
        prompt: 'Which items belong on a workbook\'s **README / Documentation** tab? (Select all that apply.)',
        choices: [
          'Purpose and owner',
          'Data sources with extract dates',
          'Metric definitions (e.g. "readmission = inpatient stay within 30 days of discharge")',
          'Refresh steps and a change log',
          'The patients\' names for reference',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'Documentation explains what, where from, how and what changed. Personal data does not belong there (minimum necessary).',
      },
      {
        id: 'excel-16-q6', type: 'mcq', concept: 'data-validation',
        prompt: 'Which Data Validation **Custom** formula (applied to A2:A401) prevents entering a customer_id that already exists in the column?',
        choices: [
          '=COUNTIF($A$2:$A$401, A2)=1',
          '=COUNTIF(A2:A401, A2)>1',
          '=ISNUMBER(A2)',
          '=A2<>""',
        ],
        answer: 0,
        explanation: 'The rule must be TRUE for valid entries: the value appears exactly once. The range must be absolute so it doesn\'t shift. `>1` is the opposite (TRUE for duplicates); the other two don\'t check uniqueness.',
      },
      {
        id: 'excel-16-q7', type: 'mcq', concept: 'versioning',
        prompt: 'Which versioning practice is best for a monthly report shared with your team?',
        choices: [
          'Keep it on OneDrive/SharePoint (version history) or use dated names like 2026-01-15_report_v2.xlsx, and log changes on the README tab',
          'Save over the same file on your desktop every month',
          'Name files report_final, report_final2, report_FINAL_really',
          'Email a copy to yourself each time',
        ],
        answer: 0,
        explanation: 'Version history or dated names let you recover and compare old versions; the change log explains what changed. The others lose history or create confusion.',
      },
    ],
    takeaways: [
      'Data Validation (lists, ranges, custom formulas) prevents bad typing; Circle Invalid Data audits what is already there, including pasted values.',
      'Use conditional-formatting rules and check cells that reconcile to the source to catch problems automatically.',
      'Sheet/workbook protection prevents accidents, not access. PHI and PII follow your organization\'s policies, whatever the Excel settings.',
      'Hygiene: inputs/data/calc/output separation, a README tab, names, versioning, no hard-coded numbers.',
    ],
    tips: [
      'Start every serious workbook from a template that already has README, Inputs and Checks tabs.',
      'Before sending anything, run Show Formulas (Ctrl+`) once and scan for numbers where formulas should be.',
    ],
    reflection: 'Describe how you would make a monthly readmissions workbook safe to hand over to a new analyst: what validation, checks, documentation and protection would you add, and what would you never put in it?',
  },
  // ------------------------------------------------------------------
  {
    id: 'excel-17',
    title: 'Macros awareness: record, read and know the alternatives',
    minutes: 50,
    downloads: ['encounters', 'transactions'],
    objectives: [
      'Record a simple macro, with absolute or relative references, and run it',
      'Open the VBA editor and read what a recorded macro does',
      'Explain .xlsm files and macro security warnings',
      'Choose between macros, Power Query, Office Scripts, Copilot and Python in Excel for automation',
    ],
    body: `
## Do analysts need VBA?

Less than they used to. Most repetitive **data preparation** is now done better with Power Query (lesson 8), and formulas with dynamic arrays and LAMBDA cover much of the rest. But many finance and healthcare teams still run workbooks full of **macros**, and an analyst who can **record one, read one and spot what it does** is useful. That's the goal here: awareness, not becoming a VBA developer. This lesson is optional for most analyst roles; skim it if your target postings don't mention VBA.

## Turn on the Developer tab

**File → Options → Customize Ribbon** → tick **Developer** (right-hand list). The Developer tab has **Record Macro**, **Macros**, **Visual Basic** and **Use Relative References**. (Record Macro is also under View → Macros.)

## Record a macro

Open **transactions.csv**, save it as a **.xlsm** file (Excel Macro-Enabled Workbook), then:

1. **Developer → Record Macro**. Name: \`AddSpendColumn\` (no spaces). Store in: This Workbook. OK.
2. Click **H1**, type \`spend\`, Enter.
3. In **H2** type \`=IF(E2="Deposit",0,-D2)\`, Enter.
4. Select H2 and double-click the fill handle.
5. **Developer → Stop Recording**.

Run it on a fresh copy: **Developer → Macros → AddSpendColumn → Run** (or Alt+F8).

## Read the recorded code

**Developer → Visual Basic** (Alt+F11) → Modules → Module1:

\`\`\`text
Sub AddSpendColumn()
'
' AddSpendColumn Macro
'
    Range("H1").Select
    ActiveCell.FormulaR1C1 = "spend"
    Range("H2").Select
    ActiveCell.FormulaR1C1 = "=IF(RC[-3]=""Deposit"",0,-RC[-4])"
    Range("H2").Select
    Selection.AutoFill Destination:=Range("H2:H6001")
    Range("H2:H6001").Select
End Sub
\`\`\`

How to read it:
- \`Sub … End Sub\` is one macro; lines starting with \`'\` are comments.
- \`Range("H2").Select\` then \`ActiveCell…\`: the recorder captures every click. Real VBA skips the selecting: \`Range("H2").Formula = …\`.
- **R1C1 notation:** \`RC[-3]\` means "same row, 3 columns to the left". From H, that is E (category); \`RC[-4]\` is D (amount). Doubled quotes \`""\` are a literal quote inside a VBA string.
- **The hard-coded range:** \`Range("H2:H6001")\`. Next month's file with 6,500 rows will only get formulas down to row 6001. This is the most common recorded-macro bug. (Converting the data to a Table first avoids it: calculated columns fill automatically.)

## Absolute vs relative recording

By default the recorder stores **absolute** addresses (\`Range("H2")\`): the macro always acts on H2. With **Use Relative References** on, it records **offsets from the active cell** (\`ActiveCell.Offset(1, 0).Range("A1").Select\` = "one row down"). Relative recording is for macros that should work wherever you start them, e.g. "format the current row as a total row".

## .xlsm and macro security

- **.xlsx can't store macros.** Saving as .xlsx drops them (Excel warns you). Use **.xlsm**, or the Personal Macro Workbook for your own utilities.
- Macros can do anything your user account can (delete files, send data). That's why Excel disables them by default and shows a **Security Warning** bar. Microsoft also blocks macros in files downloaded from the internet or received by email (the "Mark of the Web") by default; you'd have to unblock the file in its Properties.
- **Only enable macros in files from a trusted source**, and follow your IT policy (Trust Center settings and trusted locations are often managed centrally). Macro-laden email attachments are a classic malware route.

## Alternatives (choose the right tool)

| Need | Better tool |
|---|---|
| Repeatable import, cleaning, merging | **Power Query**: recorded steps, refresh, no security prompts, same as Power BI |
| Calculations and business rules | **Formulas**, LET, LAMBDA |
| Automation in Excel on the web, run on a schedule or from Power Automate | **Office Scripts** (Automate tab, TypeScript-based). Availability depends on your Microsoft 365 business/education plan and admin settings |
| Complex desktop automation, legacy workbooks, interacting with other Office apps | **VBA** macros |
| Statistics, ML, advanced charts inside the grid | **Python in Excel** (\`=PY(\`): Python runs in Microsoft's cloud, not on your PC; availability and included compute vary by plan and are still changing |
| "Write me a formula / summarize this table" | **Copilot in Excel**: availability depends on license; always verify its output with a second method |

Check Microsoft Support for the current status of Office Scripts, Python in Excel and Copilot: these features change often.

> **On the job:** you'll likely inherit a macro someone left behind. Read it before running it, test it on a copy, and look for hard-coded ranges, sheet names and file paths. If it just imports and cleans data, consider rebuilding it in Power Query, which is easier for the next person to maintain.

> **Interview tip:** if asked "Do you know VBA?", an honest strong answer is: "I can record and read macros and fix things like hard-coded ranges; for data prep I use Power Query because it's refreshable and easier to maintain."

> **AI in practice:** assistants write VBA quickly, but generated code can delete data or loop over a million rows. Read it line by line, run it on a **copy**, and never paste in code you can't explain. Python in Excel and Copilot send data to cloud services: check your organization's policy before using them on PHI or customer data.
`,
    resources: [
      msSupport('quick start create a macro', 'Quick start: Create a macro'),
      msLearn('office scripts excel', 'Office Scripts in Excel'),
      yt('Excel record macro relative references VBA editor beginners', 'Recording and reading macros'),
    ],
    practice: [
      {
        id: 'excel-17-p1', type: 'computed', concept: 'record-macro',
        prompt: 'Follow the lesson: save **transactions.csv** as .xlsm, record `AddSpendColumn` (header `spend` in H1, `=IF(E2="Deposit",0,-D2)` in H2, fill down), then run it on a **fresh copy** of the data. What is the **sum of column H**? 2 decimals.',
        query: "SELECT ROUND(-SUM(amount), 2) FROM transactions WHERE category <> 'Deposit'",
        tolerance: 0.01,
        hint: 'Developer → Record Macro … Stop Recording. Run with Alt+F8. Then =SUM(H2:H6001).',
        explanation: 'The macro reproduces the "spend" rule: deposits 0, spending negated to positive. If the sum is too small on a bigger file, check the hard-coded `Range("H2:H6001")` in the recorded code.',
      },
      {
        id: 'excel-17-p2', type: 'mcq', concept: 'read-vba',
        prompt: 'A recorded macro contains `Range("L2").Select` then `ActiveCell.FormulaR1C1 = "=RC[-4]-RC[-3]"` in the **encounters** sheet (H total_charge, I paid_amount). What formula ends up in L2?',
        choices: ['=H2-I2', '=L2-4', '=D2-C2', '=H1-I1'],
        answer: 0,
        explanation: 'R1C1: `RC[-4]` = same row, 4 columns left of L = H; `RC[-3]` = I. So L2 gets =H2-I2 (balance due).',
      },
      {
        id: 'excel-17-p3', type: 'mcq', concept: 'relative-references',
        prompt: 'You want a macro that bolds and adds a top border to **whatever row you are on** when you run it. How should you record it?',
        choices: [
          'Turn on Use Relative References before recording',
          'Record with absolute references (the default)',
          'Save as .xlsx',
          'Use Goal Seek',
        ],
        answer: 0,
        explanation: 'Relative recording stores offsets from the active cell, so the macro acts wherever you start it. Absolute recording would always format the same row you used while recording.',
      },
      {
        id: 'excel-17-p4', type: 'mcq', concept: 'macro-alternatives',
        prompt: 'Every month you import 3 CSVs, remove duplicates, merge them and load a table for pivots. A teammate offers a VBA macro. What do you recommend?',
        choices: [
          'Power Query: the steps are recorded, refresh with one click, no macro security prompts, and the skills carry to Power BI',
          'VBA, because it is always faster',
          'Doing it by hand each month',
          'Python in Excel, because it runs locally',
        ],
        answer: 0,
        explanation: 'Import-clean-merge is exactly Power Query\'s job. (Python in Excel runs in Microsoft\'s cloud, not locally, and isn\'t the natural tool for this.)',
      },
    ],
    quiz: [
      {
        id: 'excel-17-q1', type: 'mcq', concept: 'read-vba',
        prompt: 'A recorded macro ends with `Selection.AutoFill Destination:=Range("H2:H6001")`. Next month\'s file has 6,800 rows. What happens?',
        choices: [
          'Only rows 2-6001 get the formula; rows 6002-6800 are silently left empty',
          'Excel extends the range automatically',
          'The macro errors out',
          'All 6,800 rows are filled',
        ],
        answer: 0,
        explanation: 'Recorded addresses are hard-coded. Totals will be wrong with no error. Fix by using a Table (calculated column) or by editing the code to find the last row.',
      },
      {
        id: 'excel-17-q2', type: 'mcq', concept: 'file-formats',
        prompt: 'You record a macro and press Ctrl+S on **report.xlsx**. What should you do?',
        choices: [
          'Save as Excel Macro-Enabled Workbook (.xlsm); .xlsx cannot store macros',
          'Nothing; .xlsx keeps macros',
          'Save as CSV',
          'Protect the sheet',
        ],
        answer: 0,
        explanation: 'Excel warns that the VB project can\'t be saved in a macro-free workbook. Use .xlsm (or .xlsb).',
      },
      {
        id: 'excel-17-q3', type: 'mcq', concept: 'macro-security',
        prompt: 'An email from an unknown sender has an attached .xlsm invoice with a yellow bar: "Macros have been disabled. Enable Content". What do you do?',
        choices: [
          'Don\'t enable macros; report it to IT/security. Macros can run arbitrary code',
          'Enable content to see the invoice',
          'Save as .xlsx and then enable',
          'Forward it to coworkers to check',
        ],
        answer: 0,
        explanation: 'Macro-enabled attachments from unknown senders are a classic malware route. Only enable macros in files from trusted sources, per your IT policy.',
      },
      {
        id: 'excel-17-q4', type: 'mcq', concept: 'macro-alternatives',
        prompt: 'Your team wants a workbook in Excel **on the web** to be updated automatically every morning by a cloud flow. Which tool fits best (if your plan supports it)?',
        choices: ['Office Scripts with Power Automate', 'A VBA macro', 'Goal Seek', 'Data Validation'],
        answer: 0,
        explanation: 'Office Scripts run in Excel on the web and can be triggered by Power Automate. VBA doesn\'t run in Excel on the web. Availability depends on your Microsoft 365 plan and admin settings.',
      },
      {
        id: 'excel-17-q5', type: 'mcq', concept: 'python-in-excel',
        prompt: 'Which statement about **Python in Excel** is accurate?',
        choices: [
          'Python code entered with =PY runs in Microsoft\'s cloud, so data governance policies apply; availability varies by plan',
          'It runs on your local Python installation',
          'It replaces VBA in every Excel version',
          'It works offline in Excel 2016',
        ],
        answer: 0,
        explanation: 'Python in Excel sends the referenced data to a Microsoft cloud container to run. That is why it needs a connection and why your organization\'s policies matter. It is not a VBA replacement and not available in older versions.',
      },
      {
        id: 'excel-17-q6', type: 'multi', concept: 'inherited-macros',
        prompt: 'You inherit a workbook with a macro called `MonthlyUpdate`. Which steps are good practice before relying on it? (Select all that apply.)',
        choices: [
          'Read the code in the VBA editor first',
          'Run it on a copy of the workbook',
          'Look for hard-coded ranges, sheet names and file paths',
          'Run it on the live file right away to see what it does',
          'Consider whether Power Query or formulas could replace it',
        ],
        answers: [0, 1, 2, 4],
        explanation: 'Read, test on a copy, check for brittle hard-coding, and consider a more maintainable tool. Running unknown code on the live file risks irreversible changes (macros can\'t be undone with Ctrl+Z).',
      },
    ],
    takeaways: [
      'The recorder writes VBA for every click; read it in the VBA editor (Alt+F11) and watch for hard-coded ranges.',
      'Absolute recording repeats exact cells; Use Relative References records offsets from the active cell.',
      'Macros need .xlsm and can run arbitrary code: enable only from trusted sources.',
      'For data prep prefer Power Query; Office Scripts for web/cloud automation; Copilot and Python in Excel are cloud features to use within policy and verify.',
    ],
    tips: [
      'Macros cannot be undone with Ctrl+Z: always test on a copy.',
    ],
    reflection: 'Explain to a manager why you would rebuild an inherited "import and clean" macro in Power Query, and what you would check before running it one more time.',
  },
];
