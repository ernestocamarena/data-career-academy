import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const msLearn = (terms: string, title: string) => ({ title: `Microsoft Learn search: ${title}`, url: `https://learn.microsoft.com/en-us/search/?terms=${encodeURIComponent(terms)}`, kind: 'docs' as const });
const daxGuide = (fn: string, title: string) => ({ title: `DAX Guide: ${title}`, url: `https://dax.guide/${fn}/`, kind: 'docs' as const });

// Shared SQL fragments that mirror DAX measures used across the module.
// [Spend] = CALCULATE(-SUM(transactions[amount]), KEEPFILTERS(transactions[category] <> "Deposit")) (same definition as the Visualize module)
const SPEND = '-SUM(amount)';
// Join encounters to patients (insurance_type lives on patients)
const ENC_PAT = 'encounters e JOIN patients p ON p.patient_id = e.patient_id';

export const pbiModelLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'pbi-7',
    title: 'Star schema design, date tables and role-playing dimensions',
    minutes: 55,
    downloads: ['patients', 'providers', 'encounters', 'users', 'subscriptions'],
    objectives: [
      'Sort tables into facts and dimensions and sketch a star schema for a business question',
      'Turn off auto date/time and build a date table with CALENDAR, then mark it as a date table',
      'Add Year, Quarter, Month and weekday columns to the date table',
      'Handle a role-playing date (start vs end date) with an inactive relationship and USERELATIONSHIP',
    ],
    body: `
## Why the model matters

In SQL you wrote a JOIN in every query. In Power BI you define the joins **once**, as relationships in the **semantic model**, and every visual reuses them. A well-shaped model makes DAX short and reports fast. A messy one makes every measure a fight.

PL-300 skill area: **Model the data → Design and implement a data model** (star schema, relationships, date table, role-playing dimensions).

## Facts and dimensions

| | Fact table | Dimension table |
|---|---|---|
| What a row is | an **event** or measurement (a visit, a transaction, a subscription) | a **thing** you slice by (a patient, a provider, a date) |
| Shape | long and narrow; grows every day | short and wide; changes slowly |
| Columns | foreign keys + numbers you aggregate | a key + descriptive text |
| Our data | \`encounters\`, \`transactions\`, \`subscriptions\` | \`patients\`, \`providers\`, \`customers\`, \`accounts\`, \`users\`, **Date** |

A **star schema** puts one fact in the middle with dimensions around it, each joined **one (dimension) → many (fact)**:

\`\`\`
   patients          providers
       \\ 1           1 /
        *           *
         encounters
             *
             | 1
           Date
\`\`\`

Why star and not one giant flat table? Smaller files (text such as diagnosis or specialty is stored once per dimension row), simpler DAX, and slicers that filter **every** fact that shares a dimension. Microsoft's guidance (and the exam) treats the star schema as the default design.

A **snowflake** is a dimension that joins to another dimension (\`customers → accounts → transactions\`). It works, but each extra hop costs a little performance and clarity. In Power Query you could merge \`customers\` into \`accounts\` to flatten it.

## Step 1: turn off auto date/time

By default Power BI creates a **hidden date table for every date column** (encounter_date, birth_date, signup_date…). That's what gives you the automatic Year/Quarter/Month/Day hierarchy. It's handy for a 5-minute demo but bad for real models:

- it bloats the file (the patients birth_date alone spans 1940 to 2003),
- each hidden table is separate, so one date slicer can't filter two facts,
- you can't add fiscal years, weekday flags or holidays.

Turn it off: **File → Options and settings → Options → CURRENT FILE → Data Load → Time intelligence → uncheck Auto date/time**. (Also turn it off under GLOBAL → Data Load so new files start clean.)

## Step 2: build a date table

Load the CSVs (**Home → Get data → Text/CSV**, one at a time, then **Load**). Then **Modeling → New table**:

\`\`\`dax
Date =
CALENDAR ( DATE ( 2024, 1, 1 ), DATE ( 2025, 12, 31 ) )
\`\`\`

CALENDAR returns one column named \`Date\` with **one row per day** between the two dates. Always cover **whole years**, even if data starts mid-year; time intelligence functions expect it.

| Function | What it does | Watch out |
|---|---|---|
| \`CALENDAR(start, end)\` | every day from start to end | you choose the range explicitly (best for learning and control) |
| \`CALENDARAUTO()\` | scans **every** date column in the model and covers full years from the earliest to the latest | birth dates from 1940 would make an 86-year table |

Now add columns (**Table tools → New column**, one at a time):

\`\`\`dax
Year = YEAR ( 'Date'[Date] )
Quarter = "Q" & QUARTER ( 'Date'[Date] )
Month Number = MONTH ( 'Date'[Date] )
Month = FORMAT ( 'Date'[Date], "MMM" )
Year-Month = FORMAT ( 'Date'[Date], "YYYY-MM" )
Weekday Number = WEEKDAY ( 'Date'[Date], 2 )      -- 1 = Monday … 7 = Sunday
Is Weekend = 'Date'[Weekday Number] >= 6
\`\`\`

Select the **Month** column → **Column tools → Sort by column → Month Number**, or months sort alphabetically (Apr, Aug, Dec…).

> **Tip:** Building the date table in Power Query (a List.Dates query) is equally valid. DAX is quicker to type; Power Query is easier to reuse across files. The exam accepts both.

## Step 3: mark as date table

Select the Date table → **Table tools → Mark as date table** → choose the \`Date\` column. Power BI validates that the column is a Date type, has **no blanks**, **unique values**, and **no gaps**. Marking it tells time intelligence functions (next lessons) which table is the calendar, and it removes the auto date hierarchy for that table.

## Step 4: relate it

Go to **Model view** (the third icon on the left). Drag \`Date[Date]\` onto \`encounters[encounter_date]\`. Power BI creates a **one-to-many** relationship (one date, many encounters). Now use \`'Date'[Year]\` and \`'Date'[Quarter]\` in visuals, **not** the encounter_date column itself.

> **Exam tip:** "You need to analyze sales by fiscal quarter and week, and filter two fact tables with one date slicer. What should you do?" → create a dedicated date table, mark it as a date table, relate it to both facts, and disable auto date/time.

## Role-playing dimensions

\`subscriptions\` has **two** dates: \`start_date\` and \`end_date\`. The Date dimension "plays two roles". But Power BI allows only **one active relationship** between two tables (more on that next lesson).

For the product data, create a second date table that covers its range:

\`\`\`dax
Product Date = CALENDAR ( DATE ( 2025, 1, 1 ), DATE ( 2026, 12, 31 ) )
\`\`\`

Add a \`Year\` and a \`Quarter\` column the same way, and mark it as a date table. Then in Model view:

1. Drag \`'Product Date'[Date]\` → \`subscriptions[start_date]\`. This one is **active** (solid line).
2. Drag \`'Product Date'[Date]\` → \`subscriptions[end_date]\`. Power BI makes it **inactive** (dashed line) automatically.

Measures:

\`\`\`dax
New Subscriptions = COUNTROWS ( subscriptions )          -- uses the active start_date path

Cancellations =
CALCULATE (
    COUNTROWS ( subscriptions ),
    USERELATIONSHIP ( 'Product Date'[Date], subscriptions[end_date] )
)
\`\`\`

USERELATIONSHIP switches on the dashed relationship **just for this measure**. Put both measures in a matrix by \`'Product Date'[Year]\` and \`[Quarter]\` and you see new and canceled subscriptions side by side on the same calendar.

The alternative is to **duplicate** the date table (Start Date, End Date) with each one active. Choose that when users need two **separate** slicers (e.g. "started in Q1 and ended in Q3"). Choose USERELATIONSHIP when one calendar should drive both measures.

## SQL ↔ Power BI

| SQL | Power BI |
|---|---|
| \`JOIN patients p ON p.patient_id = e.patient_id\` in each query | one relationship in Model view, reused by every visual |
| \`GROUP BY strftime('%Y', encounter_date)\` | drop \`'Date'[Year]\` into a visual |
| joining a calendar table to fill missing days | the marked date table (it has every day, even days without data) |
| \`JOIN dates d ON d.date = s.end_date\` in one query | \`USERELATIONSHIP\` inside one measure |
`,
    resources: [
      msLearn('power bi star schema guidance', 'Understand star schema and the importance for Power BI'),
      msLearn('power bi date tables mark as date table', 'Create date tables in Power BI Desktop'),
      yt('power bi star schema date table role playing dimension userelationship', 'Star schema, date tables and role-playing dates'),
    ],
    practice: [
      {
        id: 'pbi-7-p1', type: 'computed', concept: 'date-table',
        prompt: 'Turn off **Auto date/time** for the file, then create `Date = CALENDAR(DATE(2024,1,1), DATE(2025,12,31))` and mark it as a date table. Switch to **Table view** and look at the row count in the status bar at the bottom. How many rows does the Date table have?',
        query: "SELECT CAST(julianday('2025-12-31') - julianday('2024-01-01') + 1 AS INTEGER)",
        tolerance: 0,
        hint: 'One row per day. 2024 is a leap year.',
        explanation: '365 + 366 = **731** rows. A date table has one row per calendar day, including days with no encounters. That contiguity is what Mark as date table checks for.',
      },
      {
        id: 'pbi-7-p2', type: 'computed', concept: 'date-table',
        prompt: 'Add `Year` and `Quarter` columns to the Date table (see the lesson), relate `Date[Date]` to `encounters[encounter_date]`, and create the measure `Encounters = COUNTROWS(encounters)`. In a **matrix** with `Date[Year]` then `Date[Quarter]` on Rows, what is **Encounters** for **2025 Q1**?',
        query: "SELECT COUNT(*) FROM encounters WHERE encounter_date BETWEEN '2025-01-01' AND '2025-03-31'",
        tolerance: 0,
        hint: '`Quarter = "Q" & QUARTER(\'Date\'[Date])`. Expand 2025 in the matrix with the + icon (or drill down).',
        explanation: 'The filter on `Date[Year] = 2025` and `Date[Quarter] = "Q1"` flows across the one-to-many relationship into encounters. SQL equivalent: `SELECT COUNT(*) FROM encounters WHERE encounter_date BETWEEN \'2025-01-01\' AND \'2025-03-31\'`.',
      },
      {
        id: 'pbi-7-p3', type: 'computed', concept: 'date-table',
        prompt: 'Add `Weekday Number = WEEKDAY(\'Date\'[Date], 2)` and `Is Weekend = \'Date\'[Weekday Number] >= 6` to the Date table. Use a **card** showing `Encounters`, with filters `Date[Year] = 2025` and `Date[Is Weekend] = True` (Filters pane → this visual). How many weekend encounters were there in 2025?',
        query: "SELECT COUNT(*) FROM encounters WHERE encounter_date LIKE '2025%' AND strftime('%w', encounter_date) IN ('0', '6')",
        tolerance: 0,
        hint: 'WEEKDAY with return type 2 numbers Monday = 1 through Sunday = 7, so Saturday and Sunday are 6 and 7.',
        explanation: 'Weekend flags are a classic healthcare staffing question (ED volume on weekends). Putting the flag in the **date table** means every fact related to Date can use it. Auto date/time could never give you this.',
      },
      {
        id: 'pbi-7-p4', type: 'computed', concept: 'role-playing-dimensions',
        prompt: 'Create the `Product Date` table (2025-01-01 to 2026-12-31) with a `Year` column, mark it, and relate it to `subscriptions[start_date]` (active) **and** `subscriptions[end_date]` (inactive). Create the `Cancellations` measure with **USERELATIONSHIP** from the lesson. In a table by `\'Product Date\'[Year]`, what is **Cancellations** for **2025**?',
        query: "SELECT COUNT(*) FROM subscriptions WHERE end_date >= '2025-01-01' AND end_date < '2026-01-01'",
        tolerance: 0,
        hint: 'The second relationship appears as a dashed line. USERELATIONSHIP(\'Product Date\'[Date], subscriptions[end_date]) activates it inside CALCULATE.',
        explanation: '`Cancellations = CALCULATE(COUNTROWS(subscriptions), USERELATIONSHIP(\'Product Date\'[Date], subscriptions[end_date]))`. Without USERELATIONSHIP, the measure would follow the active start_date path and count subscriptions that **started** in 2025, a very different number. Active subscriptions have a blank end_date, so they never match a calendar date in this measure.',
      },
    ],
    quiz: [
      {
        id: 'pbi-7-q1', type: 'mcq', concept: 'star-schema',
        prompt: 'You import a hospital extract: `encounters` (3,000 rows, one per visit, with charges), `patients` (500 rows) and `providers` (40 rows). How should you classify the tables in a star schema?',
        choices: [
          '`encounters` is a fact table; `patients` and `providers` are dimension tables',
          '`patients` is the fact table because it is the main entity; the others are dimensions',
          'All three are fact tables because each has an ID column',
          '`providers` is a fact table because it is the smallest',
        ],
        answer: 0,
        explanation: 'Facts record **events** with numbers to aggregate (visits with charges). Dimensions describe **who/what/where/when** you slice by. Being the "main entity" or having an ID doesn\'t make a table a fact; patients is descriptive (sex, city, insurance). Size alone doesn\'t decide either, though facts are usually the longest tables.',
      },
      {
        id: 'pbi-7-q2', type: 'multi', concept: 'date-table',
        prompt: 'You try to **Mark as date table** and Power BI rejects your Date column. Which conditions must the column meet? (Select all that apply.)',
        choices: [
          'It contains no blank values',
          'It contains unique values',
          'It has no gaps between the first and last date',
          'It is a Date (or Date/time) data type',
          'It must start on January 1, 2000',
          'It must be created with CALENDARAUTO',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'The date column must be a date type, unique, non-blank and contiguous. There is no fixed start date, and it can come from CALENDAR, CALENDARAUTO, Power Query or a source database. Covering whole years is a best practice, not a validation rule.',
      },
      {
        id: 'pbi-7-q3', type: 'mcq', concept: 'auto-date-time',
        prompt: 'Your model has `encounters[encounter_date]`, `patients[birth_date]` and `transactions[txn_date]`. The .pbix is large, and a single date slicer does not filter both encounters and transactions. What should you do first?',
        choices: [
          'Disable Auto date/time, create one date table, mark it, and relate it to both fact tables',
          'Keep Auto date/time and add a slicer for each date column',
          'Use CALENDARAUTO without disabling Auto date/time',
          'Convert the date columns to text so no hidden tables are created',
        ],
        answer: 0,
        explanation: 'Auto date/time creates a **separate hidden table per date column**, which bloats the file and can\'t filter across facts. One shared, marked date table fixes both problems. Multiple slicers is a workaround, not a fix. CALENDARAUTO alone leaves the hidden tables in place (and would span back to the 1940 birth dates). Text dates break sorting and time intelligence.',
      },
      {
        id: 'pbi-7-q4', type: 'computed', concept: 'role-playing-dimensions',
        prompt: 'Using the `Product Date` setup from practice, add `Quarter = "Q" & QUARTER(\'Product Date\'[Date])`. In a matrix with `\'Product Date\'[Year]` and `[Quarter]` on Rows, what is **Cancellations** (the USERELATIONSHIP measure) for **2025 Q4**?',
        query: "SELECT COUNT(*) FROM subscriptions WHERE end_date >= '2025-10-01' AND end_date < '2026-01-01'",
        tolerance: 0,
        hint: 'Cancellations follow the end_date relationship, activated by USERELATIONSHIP.',
        explanation: 'Q4 2025 = October 1 to December 31, filtered on **end_date** via the inactive relationship. If you got the number of subscriptions **started** in Q4, the measure is missing USERELATIONSHIP.',
      },
      {
        id: 'pbi-7-q5', type: 'computed', concept: 'role-playing-dimensions',
        prompt: 'Same matrix. What is **New Subscriptions** (`COUNTROWS(subscriptions)`, active start_date relationship) for **2025 Q4**?',
        query: "SELECT COUNT(*) FROM subscriptions WHERE start_date >= '2025-10-01' AND start_date < '2026-01-01'",
        tolerance: 0,
        explanation: 'The plain COUNTROWS measure uses the **active** relationship (start_date). One date table, two roles: start_date for new subscriptions, end_date for cancellations.',
      },
      {
        id: 'pbi-7-q6', type: 'mcq', concept: 'role-playing-dimensions',
        prompt: 'A finance report must let users pick an **order date range** and, separately, a **ship date range** with two different slicers on the same page. Both dates are in the `orders` fact. What should you do?',
        choices: [
          'Create two date tables (Order Date and Ship Date), each with an active relationship to its column',
          'Use one date table with an inactive ship-date relationship and USERELATIONSHIP in every measure',
          'Enable Auto date/time and use the hidden tables',
          'Create a many-to-many relationship between the date table and orders',
        ],
        answer: 0,
        explanation: 'Two **independent slicers** need two dimension tables, each actively related. USERELATIONSHIP is great when one calendar drives different measures, but one slicer on one date table can\'t filter order date and ship date separately. Auto date/time tables can\'t be shared or customized, and many-to-many is unnecessary here.',
      },
      {
        id: 'pbi-7-q7', type: 'mcq', concept: 'date-table',
        prompt: 'You create `Date = CALENDARAUTO()` in a model that contains `patients[birth_date]` (1940–2003) and `encounters[encounter_date]` (2024–2025). What happens?',
        choices: [
          'The table runs from January 1, 1940 to December 31, 2025, because CALENDARAUTO covers every date column in the model',
          'The table covers only 2024–2025 because encounters is the largest table',
          'CALENDARAUTO fails because there are two date columns',
          'The table covers only the dates that appear in the data, with gaps',
        ],
        answer: 0,
        explanation: 'CALENDARAUTO scans all date columns (except calculated columns/tables) and returns **full, contiguous years** from the earliest to the latest. Birth dates stretch it to 86 years. Use `CALENDAR` with explicit dates, or pass a fiscal-year-end month and filter, to control the range.',
      },
    ],
    takeaways: [
      'Facts hold events and numbers; dimensions hold the things you slice by. A star schema relates each dimension one-to-many to the fact.',
      'Turn off Auto date/time, build one date table (CALENDAR over whole years), add Year/Quarter/Month columns, and mark it as a date table.',
      'Only one relationship between two tables can be active. Use USERELATIONSHIP in a measure for a role-playing date, or duplicate the date table when users need separate slicers.',
    ],
    tips: [
      'Hide the fact table\'s raw date and key columns (right-click → Hide in report view) so report authors always slice by the Date table.',
    ],
    reflection: 'Explain to a teammate why the subscription model needs USERELATIONSHIP to count cancellations by month, and what number they would see without it.',
  },

  // ------------------------------------------------------------------
  {
    id: 'pbi-8',
    title: 'Relationships: cardinality, cross-filter direction and active vs inactive',
    minutes: 55,
    downloads: ['patients', 'providers', 'encounters', 'customers', 'accounts', 'transactions', 'users', 'subscriptions'],
    objectives: [
      'Choose the right cardinality (one-to-many, one-to-one, many-to-many) for each relationship',
      'Explain how filters flow from the one side to the many side, and why "Both" direction is risky',
      'Use CROSSFILTER in a single measure instead of a bidirectional relationship',
      'Model the healthcare, finance and product tables and check the result in Model view',
    ],
    body: `
## A relationship is a filter path

In SQL a JOIN combines rows. In Power BI a relationship mostly does something else: it **carries filters** from one table to another. When you click **Medicare** in a slicer on \`patients[insurance_type]\`, the filter travels along the relationship and keeps only Medicare patients' rows in \`encounters\`. Every measure on the page then sees only those rows.

Open **Model view** and double-click a relationship line to open **Edit relationship**:

| Setting | Options | What it means |
|---|---|---|
| **Cardinality** | Many to one (\\*:1), One to one (1:1), One to many (1:\\*), Many to many (\\*:\\*) | how many rows on each side share a key value |
| **Cross filter direction** | Single, Both | which way filters travel |
| **Make this relationship active** | on/off | only one active path between two tables |
| **Apply security filter in both directions** | on/off | for row-level security over bidirectional relationships (module 4) |

## Cardinality

- **One-to-many (1:\\*)**: the normal dimension → fact relationship. \`patients[patient_id]\` is unique; \`encounters[patient_id]\` repeats. ~95% of your relationships.
- **One-to-one (1:1)**: both columns unique. Our \`users\` → \`subscriptions\` data has **at most one subscription per user**, so Power BI may auto-detect 1:1. One-to-one relationships always filter **in both directions**. Usually the better design is to merge the two tables in Power Query, or to set the relationship to one-to-many (users is the "one", subscriptions the "many") so it behaves like every other dimension → fact path and still works if a user ever gets a second subscription.
- **Many-to-many (\\*:\\*)**: neither column is unique. Typical case: a **budget table** at month + category grain related to a transactions fact at day grain, or two facts that share a non-unique key. It works, but results can surprise you, and totals may not equal the sum of rows. Prefer a **bridge** dimension (a table of unique categories) between them.

## Cross-filter direction

**Single** (the default for 1:\\*): filters flow **from the one side to the many side**. Dimension filters fact. Never fact filters dimension.

That's why this happens in the finance model:

\`\`\`
customers 1 ──► * accounts 1 ──► * transactions
\`\`\`

- A slicer on \`customers[segment]\` filters accounts, which filters transactions. ✔
- A slicer on \`transactions[is_fraud]\` does **not** filter customers, so a "number of customers" card ignores it. ✘

**Both** makes filters flow both ways. It's tempting, but:

- **Ambiguity**: with several bidirectional paths, Power BI may find two routes between tables and refuse the relationship, or pick one silently.
- **Performance**: bidirectional filters are more expensive to compute.
- **Surprises**: slicers start filtering each other in ways report users don't expect.

Best practice: keep relationships **Single** and turn on bidirectional behavior **only inside the one measure that needs it** with CROSSFILTER:

\`\`\`dax
Customers With Fraud =
CALCULATE (
    COUNTROWS ( customers ),
    transactions[is_fraud] = 1,
    CROSSFILTER ( transactions[account_id], accounts[account_id], BOTH ),
    CROSSFILTER ( accounts[customer_id], customers[customer_id], BOTH )
)
\`\`\`

(The other common exception: a bridge table in a many-to-many design sometimes needs Both on one side.)

## Active vs inactive

Only **one active** path may exist between any two tables. Extra relationships are **inactive** (dashed lines). Activate one in a measure with \`USERELATIONSHIP\` (last lesson). Power BI also deactivates relationships that would create an **ambiguous** loop, for example Date → encounters and Date → patients[first_visit] → encounters.

## Model all three domains

1. **Turn off autodetect surprises**: after loading, open Model view and check every line. Autodetect matches columns by name and may miss or invent relationships. Delete anything you didn't intend.
2. **Healthcare** (star): \`patients[patient_id]\` 1 → \\* \`encounters[patient_id]\`; \`providers[provider_id]\` 1 → \\* \`encounters[provider_id]\`. Do **not** relate \`patients[city]\` to \`providers[city]\` (neither is unique, and a shared city is not a business link).
3. **Finance** (snowflake chain): \`customers[customer_id]\` 1 → \\* \`accounts[customer_id]\`; \`accounts[account_id]\` 1 → \\* \`transactions[account_id]\`.
4. **Product**: \`users[user_id]\` → \`subscriptions[user_id]\`. Set it to **One to many**, Single direction.

To create one manually: **Home → Manage relationships → New**, or drag one column onto the other in Model view.

> **Exam tip:** Questions often describe a slicer "not filtering" a visual. Check the direction: filters go from the **one** side to the **many** side. The exam's preferred fix is usually a measure-level CROSSFILTER or a model change, not setting every relationship to Both.

## SQL ↔ Power BI

| SQL | Power BI |
|---|---|
| \`INNER JOIN\` / \`LEFT JOIN\` | a relationship (visuals behave like a left join from the dimension, showing "(Blank)" for fact rows with no match) |
| \`WHERE c.segment = 'Private'\` with joins to transactions | slicer on customers[segment]; filter flows down the chain |
| \`SELECT COUNT(DISTINCT customer_id) … JOIN … WHERE is_fraud = 1\` | CROSSFILTER(…, BOTH) inside CALCULATE |
| a key that isn't unique on either side → row explosion | many-to-many cardinality warning |
`,
    resources: [
      msLearn('power bi model relationships cardinality cross filter direction', 'Model relationships in Power BI Desktop'),
      daxGuide('crossfilter', 'CROSSFILTER'),
      yt('power bi relationships cardinality cross filter direction both explained', 'Relationships, cardinality and cross-filter direction'),
    ],
    practice: [
      {
        id: 'pbi-8-p1', type: 'computed', concept: 'relationships',
        prompt: 'Build the healthcare star: `patients` 1→\\* `encounters` and `providers` 1→\\* `encounters`, both Single direction. Create `Total Charges = SUM(encounters[total_charge])`. Add a slicer on `providers[specialty]` = **Cardiology** and a slicer on `patients[insurance_type]` = **Medicare**. What does a card with **Total Charges** show? Round to 2 decimals.',
        query: `SELECT SUM(e.total_charge) FROM encounters e JOIN providers pr ON pr.provider_id = e.provider_id JOIN patients p ON p.patient_id = e.patient_id WHERE pr.specialty = 'Cardiology' AND p.insurance_type = 'Medicare'`,
        tolerance: 0.01,
        hint: 'Both dimensions filter the same fact. The two filters combine with AND.',
        explanation: 'Each slicer filters its dimension, and both filters flow one → many into `encounters`. Only rows matching **both** survive, exactly like `WHERE specialty = \'Cardiology\' AND insurance_type = \'Medicare\'` after two joins.',
      },
      {
        id: 'pbi-8-p2', type: 'computed', concept: 'relationships',
        prompt: 'Build the finance chain `customers` 1→\\* `accounts` 1→\\* `transactions` (Single). Create `Deposits = CALCULATE(SUM(transactions[amount]), transactions[category] = "Deposit")`. With a slicer on `customers[segment]` = **Private**, what is **Deposits**? Round to 2 decimals.',
        query: `SELECT SUM(t.amount) FROM transactions t JOIN accounts a ON a.account_id = t.account_id JOIN customers c ON c.customer_id = a.customer_id WHERE c.segment = 'Private' AND t.category = 'Deposit'`,
        tolerance: 0.01,
        hint: 'The segment filter travels customers → accounts → transactions, two hops, both one-to-many.',
        explanation: 'Filters chain across a snowflake as long as each hop goes from the one side to the many side. SQL needs two joins; Power BI reuses the relationships.',
      },
      {
        id: 'pbi-8-p3', type: 'computed', concept: 'cardinality',
        prompt: 'Relate `users[user_id]` → `subscriptions[user_id]`. If Power BI detected **One to one**, change it to **One to many** (users on the one side), Single direction. Create `Paid Subscriptions = COUNTROWS(subscriptions)`. With a slicer on `users[acquisition_channel]` = **Referral**, what is **Paid Subscriptions**?',
        query: `SELECT COUNT(*) FROM subscriptions s JOIN users u ON u.user_id = s.user_id WHERE u.acquisition_channel = 'Referral'`,
        tolerance: 0,
        hint: 'Double-click the relationship line to edit cardinality and direction.',
        explanation: 'Today each user has at most one subscription, so 1:1 is technically valid. But 1:1 forces Both-direction filtering, and the model breaks the day a user re-subscribes. One-to-many is the robust choice and returns the same count.',
      },
      {
        id: 'pbi-8-p4', type: 'computed', concept: 'cross-filter-direction',
        prompt: 'Keep all finance relationships **Single**. Put a card with `COUNTROWS(customers)` on the page and a slicer on `transactions[is_fraud]` set to **1**. Notice the card still shows 400. Now create the `Customers With Fraud` measure from the lesson (CALCULATE with two **CROSSFILTER(…, BOTH)** arguments). What does it return?',
        query: `SELECT COUNT(DISTINCT a.customer_id) FROM transactions t JOIN accounts a ON a.account_id = t.account_id WHERE t.is_fraud = 1`,
        tolerance: 0,
        hint: 'CROSSFILTER needs the two columns of an existing relationship, plus the direction BOTH.',
        explanation: 'With Single direction, the transactions filter can\'t travel "up" to customers. CROSSFILTER makes both hops bidirectional **only while this measure is evaluated**, so the rest of the model keeps safe, predictable filtering. SQL: `COUNT(DISTINCT a.customer_id)` over fraud transactions.',
      },
    ],
    quiz: [
      {
        id: 'pbi-8-q1', type: 'mcq', concept: 'cross-filter-direction',
        prompt: 'In a model with `customers` 1→\\* `accounts` 1→\\* `transactions` (all Single), a slicer on `transactions[merchant]` changes the transaction totals but **not** a card that counts customers. Why?',
        choices: [
          'Filters flow from the one side to the many side only, so a transactions filter cannot reach customers',
          'Slicers only work on dimension tables',
          'The relationships are inactive',
          'COUNTROWS ignores all filters',
        ],
        answer: 0,
        explanation: 'Single direction means dimension → fact. Slicers on fact columns are allowed (they filter that fact), and the relationships are active (transaction totals respond to customer slicers). COUNTROWS respects filters that reach its table; this one simply never arrives.',
      },
      {
        id: 'pbi-8-q2', type: 'mcq', concept: 'cross-filter-direction',
        prompt: 'A product analyst wants one visual to show "number of users who canceled" when a slicer on `subscriptions[status]` is used. All other visuals must keep the current behavior. What should you do?',
        choices: [
          'Write a measure that uses CALCULATE with CROSSFILTER(subscriptions[user_id], users[user_id], BOTH)',
          'Set the users–subscriptions relationship to Both for the whole model',
          'Create a many-to-many relationship between users and subscriptions',
          'Delete the relationship and use a slicer on users instead',
        ],
        answer: 0,
        explanation: 'CROSSFILTER changes direction for **one calculation**, leaving other visuals untouched. A model-wide Both affects every visual and can cause ambiguity. Many-to-many is wrong because user_id is unique in users. Deleting the relationship breaks everything else.',
      },
      {
        id: 'pbi-8-q3', type: 'mcq', concept: 'cardinality',
        prompt: 'You import a `budget` table with one row per **month and category**, and you need to compare it with `transactions` (one row per transaction, many per category). What is the recommended design?',
        choices: [
          'Create a Category dimension (unique categories) and relate it 1→* to both budget and transactions; relate Date to both as well (budget at month level)',
          'Relate budget[category] directly to transactions[category] as many-to-many with Both direction',
          'Merge budget into transactions in Power Query',
          'Use one-to-one between budget and transactions',
        ],
        answer: 0,
        explanation: 'A shared, conformed **dimension** lets one slicer filter both facts with ordinary one-to-many relationships. Direct many-to-many works but is harder to reason about. Merging duplicates budget numbers onto every transaction (totals inflate). One-to-one is impossible since neither key is unique.',
      },
      {
        id: 'pbi-8-q4', type: 'multi', concept: 'cross-filter-direction',
        prompt: 'Why does Microsoft recommend avoiding **Both** cross-filter direction as a default? (Select all that apply.)',
        choices: [
          'It can create ambiguous filter paths between tables',
          'It can slow down queries',
          'Slicers may filter each other in ways users don\'t expect',
          'Bidirectional relationships cannot be used in DAX measures',
          'It deletes inactive relationships',
        ],
        answers: [0, 1, 2],
        explanation: 'Ambiguity, performance and surprising slicer interactions are the real risks. Measures work fine over Both relationships, and direction has nothing to do with inactive relationships.',
      },
      {
        id: 'pbi-8-q5', type: 'mcq', concept: 'active-relationships',
        prompt: 'You drag `Date[Date]` onto `encounters[encounter_date]`, and then onto a new `encounters[discharge_date]` column. The second relationship appears as a dashed line. What does this mean?',
        choices: [
          'It is inactive: only one active relationship can exist between two tables; use USERELATIONSHIP to use it in a measure',
          'It is broken because the data types don\'t match',
          'It is a many-to-many relationship',
          'It filters in both directions',
        ],
        answer: 0,
        explanation: 'A dashed line = **inactive**. Power BI keeps a single active path to avoid ambiguity. A type mismatch would stop the relationship from being created at all, and cardinality/direction are shown with the 1, \\* and arrow markers, not dashes.',
      },
      {
        id: 'pbi-8-q6', type: 'computed', concept: 'relationships',
        prompt: 'Using the finance model, put a card with `Accounts = COUNTROWS(accounts)` on the page. Slicers: `customers[city]` = **Austin** and `accounts[account_type]` = **Credit Card**. What does the card show?',
        query: `SELECT COUNT(*) FROM accounts a JOIN customers c ON c.customer_id = a.customer_id WHERE c.city = 'Austin' AND a.account_type = 'Credit Card'`,
        tolerance: 0,
        explanation: 'The city filter flows customers → accounts; the account_type filter is directly on accounts. Both apply to the rows counted.',
      },
      {
        id: 'pbi-8-q7', type: 'computed', concept: 'relationships',
        prompt: 'In the healthcare model, create `Avg Charge = AVERAGE(encounters[total_charge])`. Filter `providers[specialty]` = **Pediatrics** and `encounters[encounter_type]` = **Emergency**. What is **Avg Charge**, rounded to 2 decimals?',
        query: `SELECT AVG(e.total_charge) FROM encounters e JOIN providers pr ON pr.provider_id = e.provider_id WHERE pr.specialty = 'Pediatrics' AND e.encounter_type = 'Emergency'`,
        tolerance: 0.01,
        explanation: 'A dimension filter (specialty) and a fact filter (encounter_type) combine. SQL: `AVG(total_charge)` after joining providers, with both conditions in WHERE.',
      },
    ],
    takeaways: [
      'A relationship is a filter path: by default filters flow from the one side (dimension) to the many side (fact).',
      'Use one-to-many for dimension → fact. One-to-one forces Both direction; many-to-many usually means a missing dimension or bridge.',
      'Keep relationships Single; use CROSSFILTER inside the one measure that needs bidirectional filtering.',
      'Only one active relationship between two tables; the rest are inactive (dashed) and used via USERELATIONSHIP.',
    ],
    tips: [
      'After every data load, spend one minute in Model view checking each relationship\'s 1/\\* markers and arrows. Most "wrong number" bugs in Power BI are model bugs, not DAX bugs.',
    ],
    reflection: 'Describe, in your own words, why a fraud slicer did not change the customer count, and two different ways to fix it with their trade-offs.',
  },

  // ------------------------------------------------------------------
  {
    id: 'pbi-9',
    title: 'DAX basics: measures, calculated columns and iterators',
    minutes: 60,
    downloads: ['patients', 'encounters', 'accounts', 'transactions', 'subscriptions'],
    objectives: [
      'Choose between a measure, a calculated column and a calculated table for a requirement',
      'Write explicit measures with SUM, AVERAGE, COUNT, COUNTROWS, DISTINCTCOUNT and DIVIDE',
      'Explain row context vs filter context in plain words',
      'Use an iterator (SUMX) to calculate row by row, and handle blanks correctly',
    ],
    body: `
## Three kinds of DAX calculation

| | Calculated column | Measure | Calculated table |
|---|---|---|---|
| Created with | **Table tools → New column** | **Home → New measure** | **Modeling → New table** |
| Computed | at **refresh**, once per row, stored in the model | at **query time**, for each cell of a visual | at refresh, stored as a table |
| Responds to slicers? | no (value is fixed per row) | **yes** | no |
| Uses memory? | yes | no | yes |
| Use for | a value you'll **slice or filter by** (age band, weekend flag) | any **number you aggregate** (totals, rates, averages) | date tables, small helper tables |
| Excel analogy | a formula column in a Table | a PivotTable value field | a new sheet |

Rule of thumb: **if it goes on an axis or a slicer → column. If it goes in the Values well → measure.**

## Implicit vs explicit measures

Drag \`total_charge\` into a visual and Power BI makes an **implicit** measure ("Sum of total_charge"). Quick, but you can't reuse it in other DAX, calculation groups ignore it, and someone can switch it to Average by accident.

Write **explicit** measures instead. Keep them in one place: **Home → Enter data** → create a one-column table called \`_Measures\`, then set each measure's **Home table** to it (Measure tools → Home table).

\`\`\`dax
Total Charges = SUM ( encounters[total_charge] )
Total Paid = SUM ( encounters[paid_amount] )            -- SUM ignores blanks (pending claims)
Encounters = COUNTROWS ( encounters )                   -- counts rows
Paid Claims = COUNT ( encounters[paid_amount] )         -- counts non-blank values only
Patients Seen = DISTINCTCOUNT ( encounters[patient_id] )
Avg Charge = AVERAGE ( encounters[total_charge] )
Collection Rate = DIVIDE ( [Total Paid], [Total Charges] )
\`\`\`

Set the format: select the measure → **Measure tools → Format** (Currency, Percentage, decimals).

**DIVIDE vs /**: \`DIVIDE(a, b)\` returns **blank** when b is 0 or blank, instead of an error or infinity. Blank rows simply disappear from visuals. Always use DIVIDE for ratios.

| SQL | DAX |
|---|---|
| \`SUM(total_charge)\` | \`SUM(encounters[total_charge])\` |
| \`COUNT(*)\` | \`COUNTROWS(encounters)\` |
| \`COUNT(paid_amount)\` (skips NULL) | \`COUNT(encounters[paid_amount])\` (skips blank) |
| \`COUNT(DISTINCT patient_id)\` | \`DISTINCTCOUNT(encounters[patient_id])\` |
| \`1.0 * a / NULLIF(b, 0)\` | \`DIVIDE(a, b)\` |

## Row context vs filter context

These two ideas explain 90% of DAX:

- **Filter context** = the set of filters active for a calculation: the row/column of a matrix, slicers, page and report filters. A measure in the "Medicaid" row of a matrix sees only Medicaid patients' encounters. Measures live in filter context.
- **Row context** = "the current row" while DAX walks through a table. Calculated columns have a row context automatically, so \`encounters[total_charge] - encounters[paid_amount]\` means "this row's charge minus this row's payment".

A classic trap: the calculated column \`Test = SUM(encounters[total_charge])\` shows the **grand total on every row**. SUM is an aggregation; a row context alone doesn't filter it. (CALCULATE changes that; next lesson.)

## Iterators: SUMX and friends

\`SUM\` adds up one column. When you need **an expression per row** first, use an X-function (an **iterator**): it creates a row context over a table, evaluates the expression for each row, then aggregates.

\`\`\`dax
Balance Due =
SUMX ( encounters, encounters[total_charge] - encounters[paid_amount] )

MRR =
SUMX (
    FILTER ( subscriptions, subscriptions[status] = "active" ),
    subscriptions[monthly_price]
)
\`\`\`

In DAX arithmetic, a **blank counts as 0**, so a pending claim (blank paid_amount) contributes its full charge to Balance Due, just like Excel (and unlike SQL, where \`x - NULL\` is NULL).

Other iterators: \`AVERAGEX\`, \`COUNTX\`, \`MINX\`, \`MAXX\`, \`RANKX\`. Iterators let you **avoid calculated columns**: Balance Due as a SUMX measure uses no extra memory.

> **Exam tip:** "You need a value that changes with slicers" → measure. "You need to group or filter visuals by the value" → calculated column (or, better, a column added in Power Query). "Sum of quantity × price" → SUMX, because SUM(qty) × SUM(price) multiplies totals, not rows.

## Calculated tables

\`Modeling → New table\` lets DAX return a table. You already built one (the Date table). Others: \`DISTINCT(transactions[category])\` for a category dimension, or a small parameter table. Avoid copying big fact tables with DAX; reshape in Power Query instead.

## AI in practice

Copilot in Power BI (paid Fabric/Premium capacity) can suggest measures and write DAX in **DAX query view**. Treat it like an AI SQL assistant: read the DAX, check which **context** it relies on, and test it against a number you can verify (like the SQL queries in this course). AI tools often use SUM where DISTINCTCOUNT is needed or forget DIVIDE.
`,
    resources: [
      msLearn('power bi calculated columns vs measures', 'Calculated columns and measures in Power BI'),
      daxGuide('sumx', 'SUMX'),
      yt('DAX measures vs calculated columns row context filter context SUMX beginner', 'DAX basics: measures, columns, row and filter context'),
    ],
    practice: [
      {
        id: 'pbi-9-p1', type: 'computed', concept: 'dax-measures',
        prompt: 'With `patients` 1→\\* `encounters`, create `Total Charges`, `Total Paid` and `Collection Rate = DIVIDE([Total Paid], [Total Charges])` (format as Percentage). In a matrix by `patients[insurance_type]`, what is the **Collection Rate** for **Medicaid**? Enter as a percentage with 1 decimal, e.g. 12.3.',
        query: `SELECT 100.0 * SUM(e.paid_amount) / SUM(e.total_charge) FROM ${ENC_PAT} WHERE p.insurance_type = 'Medicaid'`,
        tolerance: 0.05,
        hint: 'SUM(paid_amount) ignores pending claims (blank), but their charges are still in Total Charges.',
        explanation: 'Each matrix row sets a filter context (insurance_type = Medicaid). Both measures are evaluated in that context, then divided. Pending claims lower the rate because their charges count but nothing was paid yet.',
      },
      {
        id: 'pbi-9-p2', type: 'computed', concept: 'dax-measures',
        prompt: 'Create `Patients Seen = DISTINCTCOUNT(encounters[patient_id])`. Filter the card to `encounters[encounter_type]` = **Emergency** and the year **2025** (use `\'Date\'[Year]` if your Date table is related, or filter `encounter_date` to 1/1/2025–12/31/2025). How many distinct patients had an Emergency encounter in 2025?',
        query: `SELECT COUNT(DISTINCT patient_id) FROM encounters WHERE encounter_type = 'Emergency' AND encounter_date LIKE '2025%'`,
        tolerance: 0,
        hint: 'COUNTROWS would count visits; DISTINCTCOUNT counts people.',
        explanation: 'Visits vs patients is a classic healthcare distinction (utilization vs reach). SQL: `COUNT(DISTINCT patient_id)`.',
      },
      {
        id: 'pbi-9-p3', type: 'computed', concept: 'dax-measures',
        prompt: 'Create `Encounters = COUNTROWS(encounters)` and `Paid Claims = COUNT(encounters[paid_amount])`. Then `Pending Claims = [Encounters] - [Paid Claims]`. What does **Pending Claims** return for the whole table?',
        query: 'SELECT COUNT(*) FROM encounters WHERE paid_amount IS NULL',
        tolerance: 0,
        hint: 'COUNT skips blanks; COUNTROWS counts every row.',
        explanation: 'COUNTROWS counts rows; COUNT counts non-blank values in one column. The difference is the number of blank paid_amount values (claims still pending). `COUNTBLANK(encounters[paid_amount])` gives the same answer.',
      },
      {
        id: 'pbi-9-p4', type: 'computed', concept: 'iterators',
        prompt: 'Create `MRR = SUMX(FILTER(subscriptions, subscriptions[status] = "active"), subscriptions[monthly_price])`. What does a card with **MRR** show?',
        query: "SELECT SUM(monthly_price) FROM subscriptions WHERE status = 'active'",
        tolerance: 0.01,
        hint: 'FILTER returns only active rows; SUMX adds monthly_price over them.',
        explanation: 'Monthly recurring revenue = sum of current prices of active subscriptions. Same as `SELECT SUM(monthly_price) FROM subscriptions WHERE status = \'active\'`. You could also write `CALCULATE(SUM(subscriptions[monthly_price]), subscriptions[status] = "active")`; both are correct.',
      },
    ],
    quiz: [
      {
        id: 'pbi-9-q1', type: 'mcq', concept: 'measures-vs-columns',
        prompt: 'Analysts need a slicer for patient **age band** (0–17, 18–64, 65+) and a card showing the **average charge** that responds to that slicer. What should you create?',
        choices: [
          'A calculated column for age band and a measure for average charge',
          'A measure for age band and a calculated column for average charge',
          'Two measures',
          'Two calculated columns',
        ],
        answer: 0,
        explanation: 'Slicers and axes need **columns** (stored values per row). Aggregates that react to filters must be **measures**. A measure can\'t be placed in a slicer, and a calculated column for the average would be fixed at refresh time.',
      },
      {
        id: 'pbi-9-q2', type: 'mcq', concept: 'implicit-measures',
        prompt: 'Your team plans to add calculation groups later and wants consistent, reusable calculations. Report authors currently drag numeric columns directly into visuals. What should you do?',
        choices: [
          'Create explicit measures (e.g. Total Charges = SUM(...)) and hide the raw numeric columns',
          'Keep implicit measures and change their summarization to Sum',
          'Convert all numeric columns to text',
          'Create calculated columns that repeat the totals',
        ],
        answer: 0,
        explanation: 'Explicit measures are reusable, named and formatted once, and are required for calculation groups (which turn on "discourage implicit measures"). Changing the default summarization still leaves implicit measures. Text columns can\'t be aggregated, and total-repeating columns waste memory.',
      },
      {
        id: 'pbi-9-q3', type: 'mcq', concept: 'dax-measures',
        prompt: 'A finance measure `Avg Spend per Account = SUM(transactions[amount]) / DISTINCTCOUNT(transactions[account_id])` shows an error/infinity for some filter combinations with no transactions. What should you change?',
        choices: [
          'Use DIVIDE(SUM(...), DISTINCTCOUNT(...)) so the result is blank when the denominator is 0 or blank',
          'Use COUNT instead of DISTINCTCOUNT',
          'Wrap the measure in IFERROR',
          'Convert it to a calculated column',
        ],
        answer: 0,
        explanation: 'DIVIDE handles zero/blank denominators and returns blank, which hides empty rows. COUNT changes the meaning. IFERROR works but is slower and hides other errors. A calculated column wouldn\'t respond to filters.',
      },
      {
        id: 'pbi-9-q4', type: 'computed', concept: 'dax-measures',
        prompt: 'Create `Outflow = -SUM(transactions[amount])` (a quick version; the track\'s official `[Spend]` measure comes in the next lesson) and `Avg Spend per Account = DIVIDE([Outflow], DISTINCTCOUNT(transactions[account_id]))`. Filter `transactions[category]` = **Dining**. What is **Avg Spend per Account**, rounded to 2 decimals?',
        query: "SELECT -SUM(amount) / COUNT(DISTINCT account_id) FROM transactions WHERE category = 'Dining'",
        tolerance: 0.01,
        explanation: 'Dining spend divided by the number of distinct accounts with a Dining transaction. Spending amounts are negative in the data, so the measure flips the sign.',
      },
      {
        id: 'pbi-9-q5', type: 'computed', concept: 'iterators',
        prompt: 'Create `Balance Due = SUMX(encounters, encounters[total_charge] - encounters[paid_amount])`. In a matrix by `patients[insurance_type]`, what is **Balance Due** for **Self-pay**, rounded to 2 decimals?',
        query: `SELECT SUM(e.total_charge - COALESCE(e.paid_amount, 0)) FROM ${ENC_PAT} WHERE p.insurance_type = 'Self-pay'`,
        tolerance: 0.01,
        hint: 'In DAX arithmetic, a blank paid_amount acts like 0.',
        explanation: 'SUMX evaluates charge − paid **per row**, then sums. Blank − number arithmetic treats blank as 0, so pending claims count in full. SQL needs `COALESCE(paid_amount, 0)` to match.',
      },
      {
        id: 'pbi-9-q6', type: 'mcq', concept: 'row-context',
        prompt: 'You add the calculated column `Charge Check = SUM(encounters[total_charge])` to `encounters`. What value appears in each row?',
        choices: [
          'The grand total of total_charge for the whole table, repeated in every row',
          'That row\'s own total_charge',
          'A running total',
          'An error, because SUM cannot be used in a calculated column',
        ],
        answer: 0,
        explanation: 'A calculated column has a **row context**, but SUM aggregates the column in the current **filter context**, which is unfiltered. To get the row\'s own value, just reference `encounters[total_charge]`. To make the row act as a filter, wrap it in CALCULATE (context transition, next lesson).',
      },
      {
        id: 'pbi-9-q7', type: 'mcq', concept: 'iterators',
        prompt: 'An order lines table has `quantity` and `unit_price`. You need total revenue that is correct at every level of a matrix. Which measure should you use?',
        choices: [
          'SUMX(order_lines, order_lines[quantity] * order_lines[unit_price])',
          'SUM(order_lines[quantity]) * SUM(order_lines[unit_price])',
          'AVERAGE(order_lines[unit_price]) * COUNTROWS(order_lines)',
          'SUM(order_lines[unit_price])',
        ],
        answer: 0,
        explanation: 'Revenue must be multiplied **per row** before adding up, which is what SUMX does. Multiplying two sums gives a meaningless number (it multiplies totals). Average price × row count ignores quantities, and summing prices ignores quantities entirely.',
      },
    ],
    takeaways: [
      'Columns are for slicing and filtering (computed at refresh); measures are for aggregating (computed per visual cell, respond to filters).',
      'Write explicit measures, keep them in a measures table, format them once, and always use DIVIDE for ratios.',
      'Filter context = the filters on a calculation; row context = the current row. SUM ignores row context; iterators like SUMX create one.',
      'In DAX arithmetic, blank behaves like 0; COUNT skips blanks; COUNTROWS counts rows; DISTINCTCOUNT counts unique values.',
    ],
    tips: [
      'Name measures the way a stakeholder would say them ("Collection Rate", not "Measure 3"), and add a description in the Properties pane. Hiring managers notice clean models in portfolio .pbix files.',
    ],
    reflection: 'Explain to a non-technical manager why "Collection Rate" must be a measure, not a calculated column, using the insurance-type matrix as the example.',
  },
  // ------------------------------------------------------------------
  {
    id: 'pbi-10',
    title: 'CALCULATE and filter context',
    minutes: 60,
    downloads: ['patients', 'encounters', 'customers', 'accounts', 'transactions'],
    objectives: [
      'Use CALCULATE with filter arguments to change the filter context of a measure',
      'Remove filters with ALL, ALLEXCEPT and REMOVEFILTERS to build % of total measures',
      'Recognize when a filter argument overwrites an existing filter, and use KEEPFILTERS to intersect instead',
      'Explain context transition: CALCULATE turns a row context into a filter context',
    ],
    body: `
## The most important function in DAX

\`CALCULATE(<expression>, <filter1>, <filter2>, …)\` evaluates an expression in a **modified filter context**. Every "X for only Y" or "X as % of all" measure uses it.

\`\`\`dax
Inpatient Charges =
CALCULATE ( [Total Charges], encounters[encounter_type] = "Inpatient" )
\`\`\`

How CALCULATE works, step by step:

1. Start with the filter context of the cell (matrix row, slicers, filters pane).
2. Apply each filter argument. A filter on a column **replaces** any existing filter **on that same column**. Filters on other columns stay.
3. Multiple filter arguments combine with **AND**.
4. Evaluate the expression in the new context.

In a matrix by \`patients[insurance_type]\`, the Medicare row keeps its insurance filter and adds encounter_type = Inpatient. Like SQL \`SUM(CASE WHEN encounter_type = 'Inpatient' THEN total_charge END)\` inside a \`GROUP BY insurance_type\`.

| SQL | DAX |
|---|---|
| \`SUM(CASE WHEN type = 'Inpatient' THEN charge END)\` | \`CALCULATE([Total Charges], encounters[encounter_type] = "Inpatient")\` |
| \`SUM(x) / SUM(SUM(x)) OVER ()\` | \`DIVIDE([X], CALCULATE([X], ALL(table)))\` |
| \`SUM(x) / SUM(SUM(x)) OVER (PARTITION BY type)\` | \`DIVIDE([X], CALCULATE([X], ALLEXCEPT(table, table[type])))\` |
| Excel \`SUMIFS\` | \`CALCULATE(SUM(...), filters…)\` |

## Removing filters: % of total

| Function | Removes | Typical use |
|---|---|---|
| \`ALL(table)\` or \`ALL(table[col])\` | all filters on the table / column | grand total denominator |
| \`REMOVEFILTERS(...)\` | same as ALL, but only usable as a CALCULATE modifier (clearer name) | same, more readable |
| \`ALLEXCEPT(table, table[col])\` | all filters on the table **except** the listed columns | subtotal denominator (% within group) |
| \`ALLSELECTED(...)\` | filters from the visual's rows/columns, but **keeps slicers/outer filters** | "% of what's currently selected" |

\`\`\`dax
% of All Charges =
DIVIDE (
    [Total Charges],
    CALCULATE ( [Total Charges], ALL ( patients[insurance_type] ) )
)

% of Type Charges =
DIVIDE (
    [Total Charges],
    CALCULATE ( [Total Charges], ALLEXCEPT ( encounters, encounters[encounter_type] ) )
)
\`\`\`

In a matrix with encounter_type on rows and diagnosis on columns, **% of Type Charges** shows each diagnosis's share **within** its encounter type (each row adds up to 100%). Note: ALLEXCEPT(encounters, …) only removes filters **on encounters columns**. A slicer on \`patients[insurance_type]\` still applies.

## The overwrite trap and KEEPFILTERS

\`\`\`dax
Spend (buggy) =
CALCULATE ( -SUM ( transactions[amount] ), transactions[category] <> "Deposit" )
\`\`\`

Put it in a table by \`transactions[category]\`. **Every row shows the same number**: total spending for all categories. Why? The filter argument is on \`category\`, so it **replaces** the row's own filter (category = "Dining") with "category ≠ Deposit".

Two fixes:

\`\`\`dax
-- 1) intersect with the existing filter instead of replacing it
Spend =
CALCULATE ( -SUM ( transactions[amount] ), KEEPFILTERS ( transactions[category] <> "Deposit" ) )

-- 2) filter a different column that means the same thing
Spend =
CALCULATE ( -SUM ( transactions[amount] ), transactions[amount] < 0 )
\`\`\`

Both return the same numbers here (spending rows are exactly the non-deposit rows, and all have negative amounts). **The rest of this track uses version 1, the KEEPFILTERS version**, so a category slicer or row always narrows Spend; the Visualize module uses the same definition.

## Context transition

Inside a **row context** (a calculated column, or an iterator like SUMX), wrapping an expression in CALCULATE turns **the current row into a filter**. That's called **context transition**.

\`\`\`dax
-- calculated column on customers
Txn Count = CALCULATE ( COUNTROWS ( transactions ) )
\`\`\`

For each customer row, CALCULATE filters customers to that customer, the filter flows customers → accounts → transactions, and you get that customer's transaction count. Without CALCULATE, every row would show 6,000. Measures referenced inside an iterator get an **automatic** CALCULATE, which is why \`SUMX(customers, [Spend])\` works per customer.

> **Exam tip:** PL-300 asks you to pick the right modifier: grand total → ALL/REMOVEFILTERS; total within a group → ALLEXCEPT (or REMOVEFILTERS on the inner column); "respect the slicer but ignore the visual's rows" → ALLSELECTED. When a filtered measure shows the same value in every row, suspect a filter argument overwriting the row filter.

## AI in practice

When an AI assistant writes a % of total measure, check **which** filters it removes. \`ALL(transactions)\` also removes a category slicer, which may or may not be what the stakeholder meant. Test it: change a slicer and see whether the denominator should move.
`,
    resources: [
      daxGuide('calculate', 'CALCULATE'),
      msLearn('power bi DAX CALCULATE filter context', 'Filter context and CALCULATE in DAX'),
      yt('DAX CALCULATE ALL ALLEXCEPT REMOVEFILTERS percent of total power bi', 'CALCULATE, ALL, ALLEXCEPT and % of total'),
    ],
    practice: [
      {
        id: 'pbi-10-p1', type: 'computed', concept: 'calculate',
        prompt: 'Create `Inpatient Charges = CALCULATE([Total Charges], encounters[encounter_type] = "Inpatient")`. In a matrix with `patients[insurance_type]` on Rows, what is **Inpatient Charges** for **Medicare**? Round to 2 decimals.',
        query: `SELECT SUM(e.total_charge) FROM ${ENC_PAT} WHERE p.insurance_type = 'Medicare' AND e.encounter_type = 'Inpatient'`,
        tolerance: 0.01,
        hint: 'The row filter (Medicare) stays; CALCULATE adds encounter_type = Inpatient.',
        explanation: 'The filter argument is on a different column than the row filter, so both apply (AND). SQL: `SUM(total_charge) … WHERE insurance_type = \'Medicare\' AND encounter_type = \'Inpatient\'`.',
      },
      {
        id: 'pbi-10-p2', type: 'computed', concept: 'remove-filters',
        prompt: 'Create `% of All Charges = DIVIDE([Total Charges], CALCULATE([Total Charges], ALL(patients[insurance_type])))`, formatted as a percentage. In the same matrix by `patients[insurance_type]`, what is the value for **Medicaid**? Enter as a percentage with 1 decimal.',
        query: `SELECT 100.0 * (SELECT SUM(e.total_charge) FROM ${ENC_PAT} WHERE p.insurance_type = 'Medicaid') / (SELECT SUM(total_charge) FROM encounters)`,
        tolerance: 0.05,
        hint: 'The denominator ignores the insurance_type filter, so it is the total for all encounters (including patients with blank insurance).',
        explanation: 'ALL(patients[insurance_type]) removes the row filter in the denominator only, so it returns the grand total. The column of percentages adds to 100% (including the "(Blank)" row for unknown insurance).',
      },
      {
        id: 'pbi-10-p3', type: 'computed', concept: 'remove-filters',
        prompt: 'Create `% of Type Charges = DIVIDE([Total Charges], CALCULATE([Total Charges], ALLEXCEPT(encounters, encounters[encounter_type])))`. In a matrix with `encounters[encounter_type]` on Rows and `encounters[diagnosis]` on Columns, what is the value for **Inpatient / Pneumonia**? Percentage with 1 decimal.',
        query: "SELECT 100.0 * (SELECT SUM(total_charge) FROM encounters WHERE encounter_type = 'Inpatient' AND diagnosis = 'Pneumonia') / (SELECT SUM(total_charge) FROM encounters WHERE encounter_type = 'Inpatient')",
        tolerance: 0.05,
        hint: 'ALLEXCEPT keeps the encounter_type filter and removes the diagnosis filter in the denominator.',
        explanation: 'The denominator is total **Inpatient** charges, so each row sums to 100%. SQL: `SUM(x) / SUM(SUM(x)) OVER (PARTITION BY encounter_type)`.',
      },
      {
        id: 'pbi-10-p4', type: 'computed', concept: 'keepfilters',
        prompt: 'Create the **buggy** measure `Spend (buggy) = CALCULATE(-SUM(transactions[amount]), transactions[category] <> "Deposit")`. Put it in a table visual with `transactions[category]`. What value does it show on the **Dining** row? Round to 2 decimals.',
        query: `SELECT ${SPEND} FROM transactions WHERE category <> 'Deposit'`,
        tolerance: 0.01,
        hint: 'Look at every row. Are they all the same?',
        explanation: 'The filter argument on `category` **replaces** the row\'s "Dining" filter, so every non-deposit row shows total spending across all categories. Fix with `KEEPFILTERS(transactions[category] <> "Deposit")` or by filtering `transactions[amount] < 0` instead.',
      },
      {
        id: 'pbi-10-p5', type: 'computed', concept: 'context-transition',
        prompt: 'With `customers` 1→\\* `accounts` 1→\\* `transactions`, add a **calculated column** to `customers`: `Txn Count = CALCULATE(COUNTROWS(transactions))`. In Table view, sort it descending. What is the **highest** Txn Count of any customer?',
        query: 'SELECT MAX(n) FROM (SELECT a.customer_id, COUNT(*) AS n FROM transactions t JOIN accounts a ON a.account_id = t.account_id GROUP BY a.customer_id)',
        tolerance: 0,
        hint: 'CALCULATE turns each customer row into a filter, which flows through accounts into transactions.',
        explanation: 'Context transition: the current customer becomes a filter. Without CALCULATE, `COUNTROWS(transactions)` would return 6,000 in every row because a row context doesn\'t filter other tables.',
      },
    ],
    quiz: [
      {
        id: 'pbi-10-q1', type: 'mcq', concept: 'calculate',
        prompt: 'A matrix shows `transactions[category]` on rows. The measure `Travel Spend = CALCULATE([Spend], transactions[category] = "Travel")` shows the Travel amount on **every** row. Why?',
        choices: [
          'A CALCULATE filter on a column replaces the existing filter on that same column',
          'CALCULATE ignores all filters from the visual',
          'The relationship between Date and transactions is inactive',
          'Spend is a calculated column',
        ],
        answer: 0,
        explanation: 'The filter argument overwrites the row\'s category filter with category = "Travel". Filters on **other** columns (date, segment) would still apply, so it doesn\'t ignore all filters. Wrap it in KEEPFILTERS if you want Travel only on the Travel row.',
      },
      {
        id: 'pbi-10-q2', type: 'mcq', concept: 'remove-filters',
        prompt: 'A report has a slicer on `customers[city]`. A table by `customers[segment]` must show each segment\'s share of customers **within the cities selected in the slicer**, adding up to 100%. Which denominator should you use?',
        choices: [
          'CALCULATE(COUNTROWS(customers), REMOVEFILTERS(customers[segment]))',
          'CALCULATE(COUNTROWS(customers), ALL(customers))',
          'CALCULATE(COUNTROWS(customers), REMOVEFILTERS(customers[city]))',
          'COUNTROWS(ALL(customers))',
        ],
        answer: 0,
        explanation: 'Removing only the **segment** filter keeps the city slicer, so the denominator is "all customers in the selected cities". ALL(customers) and COUNTROWS(ALL(customers)) also drop the city slicer (share of all 400). Removing the city filter does the opposite of what\'s asked. ALLSELECTED(customers[segment]) would also work.',
      },
      {
        id: 'pbi-10-q3', type: 'computed', concept: 'remove-filters',
        prompt: 'Build that measure: `% of Customers = DIVIDE(COUNTROWS(customers), CALCULATE(COUNTROWS(customers), REMOVEFILTERS(customers[segment])))`. Set the slicer `customers[city]` = **Chicago**. What is the value for the **Private** segment? Percentage with 1 decimal.',
        query: "SELECT 100.0 * SUM(segment = 'Private') / COUNT(*) FROM customers WHERE city = 'Chicago'",
        tolerance: 0.05,
        explanation: 'Numerator: Private customers in Chicago. Denominator: all Chicago customers (city slicer kept, segment filter removed).',
      },
      {
        id: 'pbi-10-q4', type: 'computed', concept: 'keepfilters',
        prompt: 'Fix the buggy measure with KEEPFILTERS: `Spend (fixed) = CALCULATE(-SUM(transactions[amount]), KEEPFILTERS(transactions[category] <> "Deposit"))`. In the table by category, what is the value on the **Dining** row? Round to 2 decimals.',
        query: `SELECT ${SPEND} FROM transactions WHERE category = 'Dining'`,
        tolerance: 0.01,
        explanation: 'KEEPFILTERS **intersects** the new filter with the existing one (Dining AND not Deposit = Dining). The Deposit row now shows blank.',
      },
      {
        id: 'pbi-10-q5', type: 'computed', concept: 'calculate',
        prompt: 'Create `Readmission Rate = DIVIDE(SUM(encounters[readmitted_30d]), CALCULATE(COUNTROWS(encounters), encounters[encounter_type] = "Inpatient"))`. In a matrix by `patients[insurance_type]`, what is the value for **Medicaid**? Percentage with 1 decimal.',
        query: `SELECT 100.0 * SUM(e.readmitted_30d) / SUM(e.encounter_type = 'Inpatient') FROM ${ENC_PAT} WHERE p.insurance_type = 'Medicaid'`,
        tolerance: 0.05,
        explanation: 'Readmissions only exist on inpatient stays, so the denominator counts inpatient encounters only (CALCULATE adds that filter; the Medicaid row filter stays). This 30-day readmission rate is a core CMS quality metric in hospital analytics.',
      },
      {
        id: 'pbi-10-q6', type: 'mcq', concept: 'context-transition',
        prompt: 'In a calculated column on `providers`, `Visits = COUNTROWS(encounters)` returns 3,000 for every provider. What change returns each provider\'s own number of encounters?',
        choices: [
          'Wrap it in CALCULATE: CALCULATE(COUNTROWS(encounters)), so the current row becomes a filter (context transition)',
          'Use COUNT instead of COUNTROWS',
          'Make the providers–encounters relationship bidirectional',
          'Change it to a measure and put it in the same column',
        ],
        answer: 0,
        explanation: 'A row context doesn\'t filter other tables. CALCULATE performs **context transition**, turning the provider row into a filter that flows into encounters. COUNT has the same problem, the direction is already correct (providers → encounters), and a measure can\'t be stored as a column.',
      },
      {
        id: 'pbi-10-q7', type: 'multi', concept: 'remove-filters',
        prompt: 'Which expressions, used as a CALCULATE filter argument, remove the filter on `encounters[diagnosis]` coming from a matrix row? (Select all that apply.)',
        choices: [
          'ALL(encounters[diagnosis])',
          'REMOVEFILTERS(encounters[diagnosis])',
          'ALLEXCEPT(encounters, encounters[encounter_type])',
          'KEEPFILTERS(encounters[diagnosis] = "Pneumonia")',
          'VALUES(encounters[diagnosis])',
        ],
        answers: [0, 1, 2],
        explanation: 'ALL and REMOVEFILTERS on the column remove it directly; ALLEXCEPT removes every encounters filter except encounter_type, so diagnosis goes too. KEEPFILTERS **adds** an intersecting filter, and VALUES returns the currently visible diagnoses (it keeps the filter).',
      },
    ],
    takeaways: [
      'CALCULATE modifies filter context: each filter argument replaces filters on the same column; arguments combine with AND.',
      'Build % of total with DIVIDE([X], CALCULATE([X], <remover>)): ALL/REMOVEFILTERS for grand totals, ALLEXCEPT for within-group, ALLSELECTED to respect slicers.',
      'If a filtered measure shows the same value on every row, a filter argument is overwriting the row filter: use KEEPFILTERS or filter another column.',
      'Context transition: CALCULATE inside a row context turns the current row into a filter.',
    ],
    tips: [
      'Debug filter context by putting the measure next to simple ones (COUNTROWS, a MIN/MAX of the filtered column) in a table visual. Seeing which rows exist explains most surprises.',
    ],
    reflection: 'Explain why `Spend (buggy)` showed the same number on every category row and the two ways you fixed it.',
  },

  // ------------------------------------------------------------------
  {
    id: 'pbi-11',
    title: 'Time intelligence and semi-additive measures',
    minutes: 65,
    downloads: ['encounters', 'accounts', 'transactions'],
    objectives: [
      'Write year-to-date, prior-year and year-over-year measures with TOTALYTD, SAMEPERIODLASTYEAR and DATEADD',
      'Calculate month-over-month % change and a rolling 3-month total with DATESINPERIOD',
      'Explain semi-additive measures (balances) and build closing-balance and last-non-blank measures',
      'Use statistical DAX functions such as MEDIAN and PERCENTILE.INC',
    ],
    body: `
## Setup for this lesson

Load \`encounters\`, \`accounts\` and \`transactions\`. Build (or reuse) the marked **Date** table from lesson 1 (2024-01-01 to 2025-12-31) with \`Year\`, \`Quarter\`, \`Month Number\`, \`Month\` (sorted by Month Number) and \`Year-Month\` columns. Relate:

- \`Date[Date]\` 1→\\* \`encounters[encounter_date]\`
- \`Date[Date]\` 1→\\* \`transactions[txn_date]\`
- \`accounts[account_id]\` 1→\\* \`transactions[account_id]\`

One Date table filters **both** facts. Base measures:

\`\`\`dax
Encounters = COUNTROWS ( encounters )
Total Charges = SUM ( encounters[total_charge] )
Spend = CALCULATE ( -SUM ( transactions[amount] ), KEEPFILTERS ( transactions[category] <> "Deposit" ) )
Deposits = CALCULATE ( SUM ( transactions[amount] ), transactions[category] = "Deposit" )
\`\`\`

Time intelligence functions **only work reliably with a marked, contiguous date table**, and you must slice by the **Date table's** columns, not the fact's date column. Marking matters for another reason: when CALCULATE filters the marked \`'Date'[Date]\` column, DAX automatically removes the filters on the other Date columns (Year, Month…) too. Without that, a Year = 2025 row filter would still apply to a "last year" date list and the result would be blank.

## Period-to-date

\`\`\`dax
Spend YTD = TOTALYTD ( [Spend], 'Date'[Date] )
-- same as: CALCULATE ( [Spend], DATESYTD ( 'Date'[Date] ) )

Spend FYTD = TOTALYTD ( [Spend], 'Date'[Date], "6/30" )   -- fiscal year ending June 30
\`\`\`

TOTALQTD and TOTALMTD work the same way. In a matrix by Year and Month, the June 2025 row shows January–June 2025.

## Comparing periods

\`\`\`dax
Spend LY = CALCULATE ( [Spend], SAMEPERIODLASTYEAR ( 'Date'[Date] ) )
Spend YoY % = DIVIDE ( [Spend] - [Spend LY], [Spend LY] )

Encounters PM = CALCULATE ( [Encounters], DATEADD ( 'Date'[Date], -1, MONTH ) )
Encounters MoM % = DIVIDE ( [Encounters] - [Encounters PM], [Encounters PM] )
\`\`\`

| Function | Shifts the current dates… |
|---|---|
| \`SAMEPERIODLASTYEAR(dates)\` | back one year (shortcut for DATEADD −1 YEAR) |
| \`DATEADD(dates, n, DAY/MONTH/QUARTER/YEAR)\` | by any interval |
| \`PARALLELPERIOD(dates, n, interval)\` | to the **whole** shifted period (full previous month, quarter or year) |
| \`PREVIOUSMONTH / PREVIOUSYEAR\` | to the whole previous month/year |

## Rolling windows

\`\`\`dax
Charges Rolling 3M =
CALCULATE (
    [Total Charges],
    DATESINPERIOD ( 'Date'[Date], MAX ( 'Date'[Date] ), -3, MONTH )
)
\`\`\`

At the December 2025 row, MAX('Date'[Date]) = Dec 31, and DATESINPERIOD returns Oct 1 – Dec 31. Rolling windows smooth out noisy monthly numbers, which is common for ED volume or claims.

SQL comparison: in SQL you wrote \`LAG()\` and \`SUM() OVER (ORDER BY month ROWS 2 PRECEDING)\`. DAX instead **shifts the date filter** and recalculates the measure.

## Semi-additive measures

Some numbers **can't be added over time**. Summing a bank balance across 12 months gives nonsense; you want the balance **at the end** of the period. These are **semi-additive**: additive across customers or accounts, not across dates. Inventory levels, headcount and active subscribers behave the same way.

Our \`accounts[balance]\` is a single snapshot, so let's build a balance-over-time from the transaction flows:

\`\`\`dax
Net Flow = SUM ( transactions[amount] )

Cumulative Net Flow =            -- "closing balance" pattern
CALCULATE (
    [Net Flow],
    FILTER ( ALL ( 'Date' ), 'Date'[Date] <= MAX ( 'Date'[Date] ) )
)
\`\`\`

In a matrix by Year and Quarter, the Q2 2025 row shows the cumulative value **as of June 30, 2025**, not the sum of three monthly values. If you had a daily balance snapshot table, the built-in functions are:

\`\`\`dax
Closing Balance = CALCULATE ( SUM ( snapshot[balance] ), LASTDATE ( 'Date'[Date] ) )
-- or CLOSINGBALANCEMONTH / CLOSINGBALANCEQUARTER / CLOSINGBALANCEYEAR

Last Reported Balance =          -- for snapshots that skip weekends/holidays
CALCULATE ( SUM ( snapshot[balance] ), LASTNONBLANK ( 'Date'[Date], CALCULATE ( SUM ( snapshot[balance] ) ) ) )
\`\`\`

LASTDATE returns the last calendar date, which might have no data (a Sunday). **LASTNONBLANK** returns the last date where the expression isn't blank. Example with our data:

\`\`\`dax
Last Day Deposits =
CALCULATE ( [Deposits], LASTNONBLANK ( 'Date'[Date], [Deposits] ) )
\`\`\`

## Statistical functions

Averages hide skew. Healthcare charges are very skewed (a few huge inpatient stays), so analysts report the **median** and percentiles too:

\`\`\`dax
Median Charge = MEDIAN ( encounters[total_charge] )
P90 Charge = PERCENTILE.INC ( encounters[total_charge], 0.9 )
\`\`\`

PERCENTILE.INC interpolates between values exactly like Excel's PERCENTILE.INC. Also available: \`MEDIANX\`, \`PERCENTILEX.INC\`, \`STDEV.S\`, \`VAR.S\`.

> **Exam tip:** Expect "You need year-over-year growth… which DAX function?" (SAMEPERIODLASTYEAR or DATEADD), "fiscal year ends June 30" (TOTALYTD with "6/30"), and "account balances are being summed across months" (semi-additive: use LASTDATE/LASTNONBLANK/CLOSINGBALANCE*). These are listed under "Create measures by using DAX" and "Implement time intelligence measures" in the PL-300 study guide.

## AI in practice

In finance, forecasting tools and Copilot can project next quarter's spend, but the inputs are still these measures. If YTD or prior-year logic is wrong (fact date used instead of the Date table, missing fiscal year-end), every AI forecast built on top inherits the error.
`,
    resources: [
      msLearn('power bi DAX time intelligence functions', 'Time intelligence functions (DAX)'),
      daxGuide('sameperiodlastyear', 'SAMEPERIODLASTYEAR'),
      yt('power bi time intelligence TOTALYTD SAMEPERIODLASTYEAR DATESINPERIOD rolling semi additive', 'Time intelligence and semi-additive measures'),
    ],
    practice: [
      {
        id: 'pbi-11-p1', type: 'computed', concept: 'time-intelligence',
        prompt: 'Create `Spend` and `Spend YTD = TOTALYTD([Spend], \'Date\'[Date])`. In a matrix with `Date[Year]` and `Date[Month]` on Rows, what is **Spend YTD** on the **June 2025** row? Round to 2 decimals.',
        query: `SELECT ${SPEND} FROM transactions WHERE category <> 'Deposit' AND txn_date BETWEEN '2025-01-01' AND '2025-06-30'`,
        tolerance: 0.01,
        hint: 'YTD at June = January 1 through June 30 of the same year.',
        explanation: 'TOTALYTD takes the last date in the current filter (June 30, 2025) and sums from January 1, 2025. SQL: `-SUM(amount) WHERE category <> \'Deposit\' AND txn_date BETWEEN \'2025-01-01\' AND \'2025-06-30\'`.',
      },
      {
        id: 'pbi-11-p2', type: 'computed', concept: 'time-intelligence',
        prompt: 'Create `Spend LY = CALCULATE([Spend], SAMEPERIODLASTYEAR(\'Date\'[Date]))` and `Spend YoY % = DIVIDE([Spend] - [Spend LY], [Spend LY])`. In a matrix with `Date[Year]` on Rows and a slicer `transactions[category]` = **Dining**, what is **Spend YoY %** for **2025**? Percentage with 1 decimal (it may be negative, e.g. -4.2).',
        query: `SELECT 100.0 * ((SELECT ${SPEND} FROM transactions WHERE category = 'Dining' AND txn_date LIKE '2025%') - (SELECT ${SPEND} FROM transactions WHERE category = 'Dining' AND txn_date LIKE '2024%')) / (SELECT ${SPEND} FROM transactions WHERE category = 'Dining' AND txn_date LIKE '2024%')`,
        tolerance: 0.05,
        hint: 'For 2024 the measure is blank, because there is no 2023 data and DIVIDE returns blank.',
        explanation: 'Dining spending fell year over year. The 2024 row is blank: Spend LY has no 2023 data, so DIVIDE returns blank instead of an error.',
      },
      {
        id: 'pbi-11-p3', type: 'computed', concept: 'time-intelligence',
        prompt: 'Create `Encounters PM = CALCULATE([Encounters], DATEADD(\'Date\'[Date], -1, MONTH))` and `Encounters MoM % = DIVIDE([Encounters] - [Encounters PM], [Encounters PM])`. In the Year/Month matrix, what is **Encounters MoM %** for **March 2025**? Percentage with 1 decimal.',
        query: "SELECT 100.0 * ((SELECT COUNT(*) FROM encounters WHERE encounter_date LIKE '2025-03%') - (SELECT COUNT(*) FROM encounters WHERE encounter_date LIKE '2025-02%')) / (SELECT COUNT(*) FROM encounters WHERE encounter_date LIKE '2025-02%')",
        tolerance: 0.05,
        explanation: 'March encounters vs February encounters. Be careful when interpreting: February is shorter, so part of a MoM increase is just calendar length. Analysts often compare encounters **per day** for that reason.',
      },
      {
        id: 'pbi-11-p4', type: 'computed', concept: 'time-intelligence',
        prompt: 'Create `Charges Rolling 3M` with DATESINPERIOD (see lesson). In the Year/Month matrix, what is its value on the **December 2025** row? Round to 2 decimals.',
        query: "SELECT SUM(total_charge) FROM encounters WHERE encounter_date BETWEEN '2025-10-01' AND '2025-12-31'",
        tolerance: 0.01,
        hint: 'MAX(\'Date\'[Date]) at December 2025 is December 31; go back 3 months.',
        explanation: 'October + November + December 2025 charges. SQL: `SUM(total_charge) WHERE encounter_date BETWEEN \'2025-10-01\' AND \'2025-12-31\'`.',
      },
      {
        id: 'pbi-11-p5', type: 'computed', concept: 'statistical-functions',
        prompt: 'Create `Median Charge = MEDIAN(encounters[total_charge])`. Filter to `encounters[encounter_type]` = **Inpatient**. What is the median charge? Round to 2 decimals. Compare it with the average charge for the same filter.',
        query: "WITH o AS (SELECT total_charge AS v, ROW_NUMBER() OVER (ORDER BY total_charge) AS rn, COUNT(*) OVER () AS n FROM encounters WHERE encounter_type = 'Inpatient') SELECT AVG(v) FROM o WHERE rn IN ((n + 1) / 2, (n + 2) / 2)",
        tolerance: 0.01,
        explanation: 'With an even number of rows, MEDIAN averages the two middle values. The inpatient **average** is more than twice the median: a few very expensive stays (heart failure, cancer) pull the mean up. Report both in skewed healthcare data.',
      },
    ],
    quiz: [
      {
        id: 'pbi-11-q1', type: 'computed', concept: 'semi-additive',
        prompt: 'Create `Net Flow = SUM(transactions[amount])` and the `Cumulative Net Flow` measure from the lesson (FILTER over `ALL(\'Date\')` with `\'Date\'[Date] <= MAX(\'Date\'[Date])`). In a matrix with `Date[Year]` and `Date[Quarter]` on Rows, what is the value on the **2025 Q2** row? Round to 2 decimals.',
        query: "SELECT SUM(amount) FROM transactions WHERE txn_date <= '2025-06-30'",
        tolerance: 0.01,
        hint: 'Closing value as of the last date of the quarter, counting all flows since the start of the data.',
        explanation: 'A closing-balance measure shows the value **at the end** of each period, so the quarter row equals the value at June 30, 2025, not the sum of its months.',
      },
      {
        id: 'pbi-11-q2', type: 'computed', concept: 'semi-additive',
        prompt: 'Create `Last Day Deposits = CALCULATE([Deposits], LASTNONBLANK(\'Date\'[Date], [Deposits]))`. In the Year/Month matrix, what does it show for **December 2025**? Round to 2 decimals.',
        query: "SELECT SUM(amount) FROM transactions WHERE category = 'Deposit' AND txn_date = (SELECT MAX(txn_date) FROM transactions WHERE category = 'Deposit' AND txn_date LIKE '2025-12%')",
        tolerance: 0.01,
        hint: 'December 31 has no deposits, so LASTDATE would return blank. LASTNONBLANK finds the last day that has some.',
        explanation: 'LASTNONBLANK scans December\'s dates backward for the last one where [Deposits] is not blank (December 30 here), and CALCULATE evaluates Deposits on that day. That\'s the pattern for snapshot data that skips days.',
      },
      {
        id: 'pbi-11-q3', type: 'computed', concept: 'statistical-functions',
        prompt: 'Create `P90 Charge = PERCENTILE.INC(encounters[total_charge], 0.9)`. Filter to **Inpatient** encounters. What is the 90th percentile charge? Round to 2 decimals.',
        query: "WITH o AS (SELECT total_charge AS v, ROW_NUMBER() OVER (ORDER BY total_charge) - 1 AS r FROM encounters WHERE encounter_type = 'Inpatient'), k AS (SELECT (COUNT(*) - 1) * 0.9 AS k FROM o) SELECT lo.v + (k.k - CAST(k.k AS INTEGER)) * (hi.v - lo.v) FROM k JOIN o lo ON lo.r = CAST(k.k AS INTEGER) JOIN o hi ON hi.r = CAST(k.k AS INTEGER) + 1",
        tolerance: 0.01,
        explanation: 'PERCENTILE.INC finds position (n − 1) × 0.9 in the sorted list and interpolates between the two neighbors, the same as Excel. 10% of inpatient stays cost more than this, which is useful for spotting high-cost outliers.',
      },
      {
        id: 'pbi-11-q4', type: 'mcq', concept: 'semi-additive',
        prompt: 'A bank\'s `daily_balances` table has one row per account per business day. A matrix by month shows **Sum of balance**, and the January total is about 21× the real balance. What should you do?',
        choices: [
          'Create a semi-additive measure that returns the balance on the last date with data in the period, e.g. CALCULATE(SUM(...), LASTNONBLANK(\'Date\'[Date], ...))',
          'Change the aggregation to Average',
          'Divide the sum by the number of days in the month',
          'Remove the Date table from the visual',
        ],
        answer: 0,
        explanation: 'Balances are **semi-additive**: sum across accounts, but take the closing value over time. Average balance is a different metric (sometimes useful, not "the balance"). Dividing by days approximates the average, not the closing balance. Removing the date doesn\'t fix the total.',
      },
      {
        id: 'pbi-11-q5', type: 'mcq', concept: 'time-intelligence',
        prompt: 'A health system\'s fiscal year runs **July 1 to June 30**. You need a fiscal year-to-date charges measure. What should you use?',
        choices: [
          'TOTALYTD([Total Charges], \'Date\'[Date], "6/30")',
          'TOTALYTD([Total Charges], \'Date\'[Date])',
          'TOTALQTD([Total Charges], \'Date\'[Date])',
          'SAMEPERIODLASTYEAR(\'Date\'[Date])',
        ],
        answer: 0,
        explanation: 'The optional year-end date argument shifts the YTD reset to July 1. Without it, YTD resets on January 1. TOTALQTD is quarter-to-date, and SAMEPERIODLASTYEAR returns a table of dates, not a YTD total.',
      },
      {
        id: 'pbi-11-q6', type: 'mcq', concept: 'time-intelligence',
        prompt: 'Your `Spend LY` measure returns blank everywhere. The visual uses `transactions[txn_date]` on the axis, and a Date table exists but isn\'t related. What is the most likely fix?',
        choices: [
          'Relate the Date table to transactions[txn_date], mark it as a date table, and use Date columns in the visual',
          'Replace SAMEPERIODLASTYEAR with DATEADD',
          'Convert txn_date to text',
          'Set the relationship to many-to-many',
        ],
        answer: 0,
        explanation: 'Time intelligence shifts the filter on the **Date table**. If the visual filters the fact date and the Date table isn\'t related, there\'s nothing to shift. DATEADD has the same requirement; text dates and many-to-many make it worse.',
      },
      {
        id: 'pbi-11-q7', type: 'mcq', concept: 'time-intelligence',
        prompt: 'In a matrix by month, you need each row to show the **entire previous quarter\'s** encounters (e.g. every month in Q2 shows all of Q1). Which function fits best?',
        choices: [
          'PARALLELPERIOD(\'Date\'[Date], -1, QUARTER)',
          'DATEADD(\'Date\'[Date], -1, QUARTER)',
          'SAMEPERIODLASTYEAR(\'Date\'[Date])',
          'DATESINPERIOD(\'Date\'[Date], MAX(\'Date\'[Date]), -1, QUARTER)',
        ],
        answer: 0,
        explanation: 'PARALLELPERIOD returns the **full** shifted period. DATEADD shifts the current dates only (April → January, not all of Q1). SAMEPERIODLASTYEAR goes back a year. DATESINPERIOD gives a rolling window ending at the current date.',
      },
    ],
    takeaways: [
      'Time intelligence needs a marked, contiguous Date table, and visuals must use its columns.',
      'TOTALYTD for year-to-date (add "6/30" for fiscal years); SAMEPERIODLASTYEAR or DATEADD for prior periods; DATESINPERIOD for rolling windows; DIVIDE for % change.',
      'Balances and other snapshots are semi-additive: take the closing value (LASTDATE, LASTNONBLANK, CLOSINGBALANCE*) instead of summing over time.',
      'Report MEDIAN and percentiles alongside averages for skewed data like healthcare charges.',
    ],
    tips: [
      'Build every time-intelligence measure on top of a simple base measure ([Spend], [Encounters]). Then a calculation group (next lesson) can generate all the variants for you.',
    ],
    reflection: 'Explain to a finance stakeholder why summing account balances across months is wrong, and what your closing-balance measure shows instead.',
  },
  // ------------------------------------------------------------------
  {
    id: 'pbi-12',
    title: 'Calculation groups and visual calculations',
    minutes: 55,
    downloads: ['encounters', 'transactions'],
    objectives: [
      'Explain what calculation groups solve (measure explosion) and create one in Model view',
      'Write calculation items with SELECTEDMEASURE and give them dynamic format strings',
      'Add visual calculations such as RUNNINGSUM, MOVINGAVERAGE, PREVIOUS and COLLAPSEALL to a visual',
      'Choose between a model measure, a calculation group and a visual calculation for a requirement',
    ],
    body: `
## The problem: measure explosion

You have 6 base measures (Spend, Deposits, Encounters, Total Charges, Paid, Patients Seen). Stakeholders want each as **Current, PY, YoY %, YTD**. That's 24 measures, all copy-pasted, all needing the same fix when the logic changes.

A **calculation group** defines the variants **once** and applies them to **any** measure. A **visual calculation** handles one-off math that only one visual needs. Both are new PL-300 skills (April 2026 skills list).

## Calculation groups

Setup: use the Date table (2024–2025, marked) related to \`encounters[encounter_date]\` and \`transactions[txn_date]\`, with the base measures \`[Encounters]\`, \`[Total Charges]\` and \`[Deposits]\` from the last lesson.

1. Go to **Model view → Home → Calculation group**. Power BI may warn that **Discourage implicit measures** will be turned on. Accept: calculation groups only work with **explicit** measures.
2. In the Data pane, under **Semantic model → Calculation groups**, rename the group to \`Time Calc\` and its column to \`Time Calc\`.
3. Select the first item and rename it/edit its DAX. Add more items with right-click → **New calculation item**:

\`\`\`dax
Current = SELECTEDMEASURE ()

PY = CALCULATE ( SELECTEDMEASURE (), SAMEPERIODLASTYEAR ( 'Date'[Date] ) )

YTD = CALCULATE ( SELECTEDMEASURE (), DATESYTD ( 'Date'[Date] ) )

YoY % =
VAR Cur = SELECTEDMEASURE ()
VAR Prev = CALCULATE ( SELECTEDMEASURE (), SAMEPERIODLASTYEAR ( 'Date'[Date] ) )
RETURN DIVIDE ( Cur - Prev, Prev )
\`\`\`

4. For **YoY %**, set **Dynamic format string** in the Properties pane to \`"0.0%"\`, otherwise it inherits the measure's format and shows 0.03 instead of 3.0%. Set **Ordinal** to control the column order.
5. Use it: a matrix with \`'Date'[Year]\` on Rows, the \`Time Calc\` column on **Columns**, and one or more measures in Values. A slicer on \`Time Calc\` works too.

\`SELECTEDMEASURE()\` is a placeholder for "whatever measure is in the visual". One group, every measure gets PY/YTD/YoY.

Notes for the exam:
- If two calculation groups apply at once, **Precedence** (a group property) decides which one wraps the other.
- Calculation groups don't apply to implicit measures (that's why they're discouraged).
- Before 2024 you needed the external **Tabular Editor** tool; now Desktop does it in Model view.

## Visual calculations

A **visual calculation** is DAX that runs **on the visual's own result grid** (the "visual matrix"), after the visual's data is computed. It's like a formula next to a pivot table in Excel.

1. Select a table or matrix visual → **Home → New visual calculation** (or right-click a visual → **New calculation**). If you don't see it, check **File → Options → Preview features** in older versions.
2. An editor opens with the visual's data and a formula bar. Use a **template** (Running sum, Moving average, Percent of grand total, Versus previous…) or type:

\`\`\`dax
Running Charges = RUNNINGSUM ( [Total Charges] )
3-Month Avg = MOVINGAVERAGE ( [Total Charges], 3 )
vs Prev Month = [Encounters] - PREVIOUS ( [Encounters] )
% of Total = DIVIDE ( [Total Charges], COLLAPSEALL ( [Total Charges], ROWS ) )
\`\`\`

- \`RUNNINGSUM\` and \`MOVINGAVERAGE\` walk along the visual's rows (the ROWS axis by default). MOVINGAVERAGE includes the current row by default.
- \`PREVIOUS\` / \`NEXT\` / \`FIRST\` / \`LAST\` reference neighboring rows.
- \`COLLAPSEALL(expr, ROWS)\` evaluates at the grand-total level; \`COLLAPSE\` goes up one level (percent of parent).
- You can **hide** a field in the visual (e.g. the base measure) and still use it in a visual calculation.

Compare with SQL: visual calculations feel like window functions (\`SUM() OVER (ORDER BY month)\`, \`LAG()\`) over the result set.

## Which should I use?

| Need | Use |
|---|---|
| A reusable business metric (Readmission Rate) | **Model measure** |
| The same variant (PY, YTD, YoY) for many measures | **Calculation group** |
| Running total / moving average / % of total for **one visual** | **Visual calculation** |
| A value to slice or filter by | **Calculated column** (or Power Query) |

Visual calculations are simpler to write (no CALCULATE, no ALL), but they live only in that visual: other visuals and other reports can't reuse them.

> **Exam tip:** "You have 15 measures and need YTD and PY for each with minimal maintenance" → calculation group. "A single table must show a running total of monthly charges with the least effort" → visual calculation. "Report authors must reuse the measure in other reports" → model measure.

## AI in practice

Copilot can create measures and suggest visual calculations, but it doesn't know your fiscal calendar or which totals your stakeholders expect. A calculation group is also a great "AI guardrail": once PY and YTD are defined centrally, nobody (human or AI) re-writes them inconsistently.
`,
    resources: [
      msLearn('power bi calculation groups desktop model view', 'Create calculation groups in Power BI'),
      msLearn('power bi visual calculations overview', 'Using visual calculations in Power BI Desktop'),
      yt('power bi calculation groups model view selectedmeasure visual calculations runningsum', 'Calculation groups and visual calculations'),
    ],
    practice: [
      {
        id: 'pbi-12-p1', type: 'computed', concept: 'visual-calculations',
        prompt: 'Make a **table** visual with `\'Date\'[Month Number]` and `[Total Charges]`, and add a visual-level filter `\'Date\'[Year]` = **2025**. Add the visual calculation `Running Charges = RUNNINGSUM([Total Charges])`. What does it show on the row for **month 5** (May)? Round to 2 decimals.',
        query: "SELECT SUM(total_charge) FROM encounters WHERE encounter_date BETWEEN '2025-01-01' AND '2025-05-31'",
        tolerance: 0.01,
        hint: 'Select the visual → Home → New visual calculation, then use the Running sum template or type the formula.',
        explanation: 'RUNNINGSUM adds the visual\'s rows in order: January through May 2025. The year filter keeps the running sum from spanning 2024 too. SQL: `SUM(SUM(total_charge)) OVER (ORDER BY month)`.',
      },
      {
        id: 'pbi-12-p2', type: 'computed', concept: 'visual-calculations',
        prompt: 'In the same table visual, add `3-Month Avg = MOVINGAVERAGE([Total Charges], 3)`. What does it show for **month 12**? Round to 2 decimals.',
        query: "SELECT SUM(total_charge) / 3.0 FROM encounters WHERE encounter_date BETWEEN '2025-10-01' AND '2025-12-31'",
        tolerance: 0.01,
        hint: 'A window of 3 that includes the current row: October, November and December.',
        explanation: 'MOVINGAVERAGE averages the current row and the two before it: (Oct + Nov + Dec) / 3. Compare with the rolling **sum** measure from the last lesson; same window, but this one is local to the visual and needed no CALCULATE.',
      },
      {
        id: 'pbi-12-p3', type: 'computed', concept: 'calculation-groups',
        prompt: 'Create the `Time Calc` calculation group with items **Current**, **PY**, **YTD** and **YoY %** (see the lesson). Build a matrix with `\'Date\'[Year]` on Rows, `Time Calc` on Columns and `[Deposits]` in Values. What is the **PY** value on the **2025** row? Round to 2 decimals.',
        query: "SELECT SUM(amount) FROM transactions WHERE category = 'Deposit' AND txn_date LIKE '2024%'",
        tolerance: 0.01,
        hint: 'PY on the 2025 row = Deposits for 2024.',
        explanation: 'The PY item wraps SELECTEDMEASURE() (here [Deposits]) in CALCULATE with SAMEPERIODLASTYEAR. Swap [Deposits] for [Encounters] and the same item works with no new DAX.',
      },
      {
        id: 'pbi-12-p4', type: 'computed', concept: 'calculation-groups',
        prompt: 'Replace `[Deposits]` with `[Encounters]` in the same matrix. What is the **YoY %** value on the **2025** row? Percentage with 1 decimal. (If it shows a decimal like 0.05, set the item\'s dynamic format string to "0.0%".)',
        query: "SELECT 100.0 * ((SELECT COUNT(*) FROM encounters WHERE encounter_date LIKE '2025%') - (SELECT COUNT(*) FROM encounters WHERE encounter_date LIKE '2024%')) / (SELECT COUNT(*) FROM encounters WHERE encounter_date LIKE '2024%')",
        tolerance: 0.05,
        explanation: '(Encounters 2025 − Encounters 2024) / Encounters 2024, computed by one calculation item for any measure. Without a format string expression, the item inherits the Encounters measure\'s whole-number format and the result looks like 0.',
      },
    ],
    quiz: [
      {
        id: 'pbi-12-q1', type: 'computed', concept: 'visual-calculations',
        prompt: 'Make a table visual with `encounters[encounter_type]` and `[Total Charges]`. Add the visual calculation `% of Total = DIVIDE([Total Charges], COLLAPSEALL([Total Charges], ROWS))`. What is the value for **Inpatient**? Percentage with 1 decimal.',
        query: "SELECT 100.0 * (SELECT SUM(total_charge) FROM encounters WHERE encounter_type = 'Inpatient') / (SELECT SUM(total_charge) FROM encounters)",
        tolerance: 0.05,
        explanation: 'COLLAPSEALL evaluates [Total Charges] at the grand-total level of the ROWS axis. Inpatient is only ~12% of encounters but almost a third of charges, which is exactly why hospitals focus on inpatient cost.',
      },
      {
        id: 'pbi-12-q2', type: 'computed', concept: 'visual-calculations',
        prompt: 'In a table visual with `\'Date\'[Month Number]` and `[Encounters]`, filtered to `\'Date\'[Year]` = 2025, add `vs Prev Month = [Encounters] - PREVIOUS([Encounters])`. What is the value for **month 3**?',
        query: "SELECT (SELECT COUNT(*) FROM encounters WHERE encounter_date LIKE '2025-03%') - (SELECT COUNT(*) FROM encounters WHERE encounter_date LIKE '2025-02%')",
        tolerance: 0,
        explanation: 'PREVIOUS returns the value from the previous row of the visual (February). It\'s the visual-calculation version of SQL\'s `LAG()`.',
      },
      {
        id: 'pbi-12-q3', type: 'mcq', concept: 'calculation-groups',
        prompt: 'Your finance model has 12 measures. Stakeholders want **YTD, PY and YoY %** for each, and the fiscal logic changes every few years. You need to minimize maintenance. What should you do?',
        choices: [
          'Create a calculation group with YTD, PY and YoY % items that use SELECTEDMEASURE()',
          'Create 36 additional measures',
          'Add visual calculations to every visual',
          'Create calculated columns for each variant',
        ],
        answer: 0,
        explanation: 'A calculation group defines each variant once and applies it to all 12 measures. 36 measures triple maintenance. Visual calculations would have to be repeated per visual and can\'t be reused. Calculated columns are static and can\'t do time intelligence by slicer.',
      },
      {
        id: 'pbi-12-q4', type: 'mcq', concept: 'calculation-groups',
        prompt: 'After you add a calculation group, report authors complain they can no longer drag `encounters[total_charge]` into a visual and get "Sum of total_charge". Why?',
        choices: [
          'Creating a calculation group turns on "Discourage implicit measures"; authors must use explicit measures',
          'Calculation groups delete numeric columns',
          'The relationships were set to inactive',
          'Visual calculations replaced the column',
        ],
        answer: 0,
        explanation: 'Calculation groups only apply to explicit measures, so the model property **Discourage implicit measures** is enabled. Create `Total Charges = SUM(encounters[total_charge])` instead. Nothing is deleted or deactivated.',
      },
      {
        id: 'pbi-12-q5', type: 'mcq', concept: 'visual-calculations',
        prompt: 'A product manager wants a running total of new subscriptions in **one** table visual. Other reports don\'t need it. What is the simplest solution?',
        choices: [
          'Add a visual calculation with RUNNINGSUM in that visual',
          'Create a calculation group',
          'Create a calculated column with a running total in subscriptions',
          'Build a new date table',
        ],
        answer: 0,
        explanation: 'Visual calculations are designed for this: one visual, no CALCULATE or filter logic. A calculation group is overkill for one visual. A calculated column wouldn\'t respond to filters, and the date table already exists.',
      },
      {
        id: 'pbi-12-q6', type: 'multi', concept: 'visual-calculations',
        prompt: 'Which statements about visual calculations are true? (Select all that apply.)',
        choices: [
          'They are evaluated over the data already in the visual (the visual matrix)',
          'They can reference fields that are hidden in the visual',
          'They can be reused by other visuals and other reports through the semantic model',
          'Functions like RUNNINGSUM, MOVINGAVERAGE and PREVIOUS operate along an axis such as ROWS',
          'They are stored as calculated columns in the fact table',
        ],
        answers: [0, 1, 3],
        explanation: 'Visual calculations live **in the visual**: they use its result grid, can use hidden fields, and navigate axes. They are not stored in the model (not reusable elsewhere) and are not calculated columns.',
      },
      {
        id: 'pbi-12-q7', type: 'mcq', concept: 'calculation-groups',
        prompt: 'Inside a calculation item, what does `SELECTEDMEASURE()` return?',
        choices: [
          'The measure currently being evaluated in the visual (e.g. [Spend] or [Encounters])',
          'The first measure alphabetically in the model',
          'The measure selected in the Fields pane by the report author',
          'A table of all measures',
        ],
        answer: 0,
        explanation: 'SELECTEDMEASURE is a placeholder for whichever measure the calculation item is applied to in that cell. That\'s what lets one item serve every measure.',
      },
    ],
    takeaways: [
      'Calculation groups define variants (PY, YTD, YoY %) once with SELECTEDMEASURE() and apply them to every explicit measure.',
      'Creating a calculation group discourages implicit measures; use dynamic format strings for % items and Precedence when groups combine.',
      'Visual calculations run on a visual\'s result grid (RUNNINGSUM, MOVINGAVERAGE, PREVIOUS, COLLAPSEALL): easy, but not reusable.',
      'Reusable metric → measure; same variant for many measures → calculation group; one-visual math → visual calculation.',
    ],
    tips: [
      'In a portfolio project, a small "Time Calc" calculation group shows employers you know modern Power BI modeling, and it keeps your measure list short.',
    ],
    reflection: 'A stakeholder asks for prior-year and YTD versions of every KPI on the dashboard, plus a running total in one table. Explain what you would build for each and why.',
  },

  // ------------------------------------------------------------------
  {
    id: 'pbi-13',
    title: 'Performance Analyzer and DAX query view',
    minutes: 55,
    downloads: ['providers', 'encounters', 'accounts', 'transactions'],
    objectives: [
      'Use Performance Analyzer to find slow visuals and read DAX query, visual display and other times',
      'Reduce model size: remove unneeded columns and rows, lower cardinality, summarize data',
      'Use variables (VAR/RETURN) to make measures faster and easier to read',
      'Write and run EVALUATE queries in DAX query view to test measures and inspect data',
    ],
    body: `
## How Power BI stores data (why size matters)

Import mode compresses each **column** separately (the VertiPaq engine). A column with few distinct values (\`category\`: 8 values) compresses to almost nothing. A column with a different value in nearly every row (\`txn_id\`, \`amount\`, a datetime to the second) barely compresses. So:

- **Fewer columns** beats fewer rows. Remove columns no report uses.
- **Lower cardinality** (fewer distinct values) beats clever DAX.
- Smaller model = faster refresh, faster visuals, smaller .pbix.

## Optimize the model

| Technique | Example | Where |
|---|---|---|
| Remove unneeded columns | drop \`merchant\` if no report uses it; drop free-text notes | Power Query → **Choose columns** |
| Remove unneeded rows | keep only the last 3 years; filter out test accounts | Power Query → filter rows |
| Reduce cardinality | split a datetime into a Date column and a Time column (or drop time); round amounts to 2 decimals; use whole-number keys instead of text keys | Power Query |
| Summarize (pre-aggregate) | Group By month + category when reports never need individual transactions | Power Query → **Group By** |
| Disable Auto date/time | removes a hidden table per date column | Options → Data Load |
| Prefer measures over calculated columns | SUMX measure instead of a stored column | DAX |
| Avoid unnecessary bidirectional relationships | keep Single, CROSSFILTER per measure | Model view |

Summarizing \`transactions\` (6,000 rows) by year, month and category gives a table with a small fraction of the rows. That's the idea behind **aggregation tables** in large models.

## Performance Analyzer

1. **Optimize → Performance analyzer** (on the ribbon of Report view).
2. Click **Start recording**, then **Refresh visuals** (or interact with a slicer).
3. Each visual shows its total time, broken down into:

| Part | Means | If it's slow… |
|---|---|---|
| **DAX query** | time for the engine to run the visual's query | optimize the measure or the model |
| **Visual display** | time to draw the visual | too many data points, heavy custom visual, too many visuals |
| **Other** | waiting for other visuals, background work | too many visuals on the page; consolidate |

4. Expand a visual and click **Copy query**, then paste it in **DAX query view** (newer versions offer **Run in DAX query view** directly) to test and tune it.

## Variables in DAX

\`\`\`dax
Fraud Txns = SUM ( transactions[is_fraud] )

Fraud YoY % =
VAR CurrentFraud = [Fraud Txns]
VAR PriorFraud = CALCULATE ( [Fraud Txns], SAMEPERIODLASTYEAR ( 'Date'[Date] ) )
RETURN
    DIVIDE ( CurrentFraud - PriorFraud, PriorFraud )
\`\`\`

Variables are calculated **once** and reused, so a value referenced twice (PriorFraud) isn't computed twice. They also make long measures readable and easy to debug: temporarily \`RETURN PriorFraud\` to check an intermediate value. Note: a variable is evaluated where it's **defined**, so a VAR defined outside CALCULATE isn't affected by that CALCULATE's filters.

## DAX query view

The fourth icon on the left rail (after Report, Table and Model). It runs DAX **queries** (that return tables), like a SQL editor for your model.

\`\`\`dax
EVALUATE
SUMMARIZECOLUMNS (
    providers[specialty],
    "Encounters", COUNTROWS ( encounters ),
    "Avg Charge", AVERAGE ( encounters[total_charge] )
)
ORDER BY [Encounters] DESC
\`\`\`

Press **F5** (or **Run**). Useful patterns:

\`\`\`dax
-- a single value
EVALUATE ROW ( "Distinct amounts", DISTINCTCOUNT ( transactions[amount] ) )

-- top N
EVALUATE TOPN ( 5, SUMMARIZECOLUMNS ( transactions[merchant], "Fraud", SUM ( transactions[is_fraud] ) ), [Fraud], DESC )

-- test a measure before adding it to the model
DEFINE
    MEASURE transactions[Fraud Txns] = SUM ( transactions[is_fraud] )
EVALUATE
SUMMARIZECOLUMNS ( 'Date'[Year], "Fraud Txns", [Fraud Txns] )
\`\`\`

After a \`DEFINE MEASURE\`, a clickable **Update model: Add new measure** link appears above it to save it to the model. Right-click a table in the Data pane → **Quick queries** for "Show top 100 rows", "Show column statistics" (min, max, distinct count per column) and "Define all measures".

| SQL | DAX query |
|---|---|
| \`SELECT specialty, COUNT(*) … GROUP BY specialty\` | \`EVALUATE SUMMARIZECOLUMNS(providers[specialty], "Encounters", COUNTROWS(encounters))\` |
| \`ORDER BY n DESC LIMIT 5\` | \`TOPN(5, …, [n], DESC)\` or \`ORDER BY\` |
| \`SELECT COUNT(DISTINCT amount)\` | \`EVALUATE ROW("n", DISTINCTCOUNT(transactions[amount]))\` |
| a CTE | \`DEFINE VAR\` / \`DEFINE MEASURE\` |

> **Exam tip:** "Identify which visual causes a slow page" → Performance Analyzer. "Reduce model size" → remove columns, reduce cardinality, summarize, disable auto date/time. "Test a DAX measure without changing the model" → DAX query view with DEFINE MEASURE. Copilot in DAX query view can also write queries (paid capacity), but you must still read and check them.

## AI in practice

Copilot in DAX query view can explain a query or write one from a description. Use it like the SQL assistants you practiced with: ask it, then **verify** with a simple query you trust (a COUNTROWS, a known total) before reusing its DAX in a measure.
`,
    resources: [
      msLearn('power bi performance analyzer', 'Use Performance Analyzer to examine report element performance'),
      msLearn('power bi DAX query view', 'Work with DAX query view'),
      yt('power bi performance analyzer DAX query view optimize data model cardinality', 'Performance Analyzer, DAX query view and model optimization'),
    ],
    practice: [
      {
        id: 'pbi-13-p1', type: 'computed', concept: 'dax-query-view',
        prompt: 'With `providers` 1→\\* `encounters`, open **DAX query view** and run the SUMMARIZECOLUMNS query from the lesson (specialty, Encounters, Avg Charge, ORDER BY Encounters DESC). How many encounters does the **top** specialty have?',
        query: 'SELECT MAX(n) FROM (SELECT pr.specialty, COUNT(*) AS n FROM encounters e JOIN providers pr ON pr.provider_id = e.provider_id GROUP BY pr.specialty)',
        tolerance: 0,
        hint: 'Press F5 to run. The first row of the result grid is the top specialty.',
        explanation: 'SUMMARIZECOLUMNS groups by specialty (via the relationship) and evaluates the expressions per group, the DAX equivalent of `SELECT specialty, COUNT(*) … GROUP BY specialty ORDER BY 2 DESC`.',
      },
      {
        id: 'pbi-13-p2', type: 'computed', concept: 'cardinality',
        prompt: 'In DAX query view, run `EVALUATE ROW("Distinct amounts", DISTINCTCOUNT(transactions[amount]))` (or use **Quick queries → Show column statistics** on transactions). How many distinct values does `transactions[amount]` have?',
        query: 'SELECT COUNT(DISTINCT amount) FROM transactions',
        tolerance: 0,
        explanation: 'Almost every one of the 6,000 rows has a unique amount, so this column compresses poorly, while `category` has just 8 values. High-cardinality columns are the first place to look when a model is too big.',
      },
      {
        id: 'pbi-13-p3', type: 'computed', concept: 'optimize-model',
        prompt: 'Relate the Date table (with `Year` and `Month Number`) to `transactions[txn_date]`. To estimate an aggregated table, run `EVALUATE ROW("Rows", COUNTROWS(SUMMARIZE(transactions, \'Date\'[Year], \'Date\'[Month Number], transactions[category])))`. How many rows would a month × category summary have?',
        query: "SELECT COUNT(*) FROM (SELECT DISTINCT substr(txn_date, 1, 7), category FROM transactions)",
        tolerance: 0,
        hint: '24 months × up to 8 categories.',
        explanation: '6,000 transactions shrink to under 200 rows. If reports only show monthly spending by category, a Group By in Power Query (or an aggregation table) gives the same visuals from a much smaller table.',
      },
      {
        id: 'pbi-13-p4', type: 'computed', concept: 'dax-variables',
        prompt: 'In DAX query view, use DEFINE to test both measures from the lesson (`Fraud Txns` and the VAR-based `Fraud YoY %`) and EVALUATE them with SUMMARIZECOLUMNS by `\'Date\'[Year]`. What is **Fraud YoY %** for **2025**? The grid shows a decimal (0.1234 = 12.34%); enter it as a percentage with 1 decimal.',
        query: "SELECT 100.0 * ((SELECT SUM(is_fraud) FROM transactions WHERE txn_date LIKE '2025%') - (SELECT SUM(is_fraud) FROM transactions WHERE txn_date LIKE '2024%')) / (SELECT SUM(is_fraud) FROM transactions WHERE txn_date LIKE '2024%')",
        tolerance: 0.05,
        hint: 'DEFINE MEASURE transactions[Fraud Txns] = … then MEASURE transactions[Fraud YoY %] = VAR … RETURN …, then EVALUATE SUMMARIZECOLUMNS(\'Date\'[Year], "Fraud YoY %", [Fraud YoY %]).',
        explanation: 'Confirmed fraud fell slightly from 2024 to 2025. The VAR version computes PriorFraud once and reads like a sentence. Once the query looks right, click **Update model: Add new measure** to save it.',
      },
    ],
    quiz: [
      {
        id: 'pbi-13-q1', type: 'mcq', concept: 'performance-analyzer',
        prompt: 'Performance Analyzer shows a table visual taking 4,200 ms: **DAX query** 3,900 ms, **Visual display** 150 ms, **Other** 150 ms. What should you investigate first?',
        choices: [
          'The measures and model behind the visual (DAX logic, cardinality, relationships)',
          'The number of visuals on the page',
          'The visual\'s colors and formatting',
          'The browser cache',
        ],
        answer: 0,
        explanation: 'Most of the time is **DAX query**: the engine is slow computing the data. Too many visuals shows up as **Other** (waiting); formatting and rendering show up as **Visual display**.',
      },
      {
        id: 'pbi-13-q2', type: 'mcq', concept: 'performance-analyzer',
        prompt: 'A report page has 35 visuals. Each visual\'s DAX query is fast, but most visuals have a large **Other** time. What should you do?',
        choices: [
          'Reduce the number of visuals on the page (combine cards into a multi-row card or table, move details to another page)',
          'Rewrite all measures with variables',
          'Make all relationships bidirectional',
          'Turn on Auto date/time',
        ],
        answer: 0,
        explanation: '**Other** is mostly time spent waiting for other visuals to finish. Fewer visuals per page fixes it. The DAX is already fast, Both direction usually slows things down, and Auto date/time adds hidden tables.',
      },
      {
        id: 'pbi-13-q3', type: 'multi', concept: 'optimize-model',
        prompt: 'An import model of card transactions is too large. Reports show daily and monthly spending by category and merchant. Which actions reduce model size **without losing anything the reports need**? (Select all that apply.)',
        choices: [
          'Remove columns no visual or measure uses (e.g. free-text descriptions)',
          'Split the transaction datetime column into a date column and drop the time',
          'Disable Auto date/time',
          'Add a calculated column that repeats the category name in upper case',
          'Change every relationship to Both direction',
        ],
        answers: [0, 1, 2],
        explanation: 'Removing unused columns, reducing cardinality (time-of-day isn\'t needed for daily reports) and dropping the hidden auto date tables all shrink the model. An extra calculated column adds size, and Both direction doesn\'t reduce size (it can slow queries).',
      },
      {
        id: 'pbi-13-q4', type: 'mcq', concept: 'dax-variables',
        prompt: 'A measure calls `CALCULATE([Spend], SAMEPERIODLASTYEAR(\'Date\'[Date]))` three times in one expression. What is the best way to improve readability and performance?',
        choices: [
          'Store it in a variable (VAR SpendLY = …) and reference the variable',
          'Move the expression into a calculated column',
          'Replace it with an implicit measure',
          'Use a visual calculation in every visual',
        ],
        answer: 0,
        explanation: 'A VAR is evaluated once and reused, and the name documents the intent. Calculated columns are static and use memory, implicit measures can\'t express this, and visual calculations don\'t reuse model logic.',
      },
      {
        id: 'pbi-13-q5', type: 'mcq', concept: 'dax-query-view',
        prompt: 'You want to try a new `Net Revenue` measure on real data and compare it with an existing measure, **without** changing the semantic model yet. What should you use?',
        choices: [
          'DAX query view with DEFINE MEASURE … EVALUATE SUMMARIZECOLUMNS(…)',
          'Performance Analyzer',
          'A calculated table',
          'Manage relationships',
        ],
        answer: 0,
        explanation: 'A query-scoped measure (DEFINE MEASURE) exists only for that query. When it\'s right, you can add it to the model with one click. Performance Analyzer measures speed; a calculated table would change the model.',
      },
      {
        id: 'pbi-13-q6', type: 'computed', concept: 'dax-query-view',
        prompt: 'Run `EVALUATE TOPN(1, SUMMARIZECOLUMNS(transactions[merchant], "Fraud", SUM(transactions[is_fraud])), [Fraud], DESC)` in DAX query view. What is the **Fraud** value for the top merchant?',
        query: 'SELECT MAX(f) FROM (SELECT merchant, SUM(is_fraud) AS f FROM transactions GROUP BY merchant)',
        tolerance: 0,
        explanation: 'TOPN(1, …, [Fraud], DESC) is the DAX version of `ORDER BY fraud DESC LIMIT 1`. (If several merchants tied for first, TOPN would return all of them.)',
      },
      {
        id: 'pbi-13-q7', type: 'computed', concept: 'cardinality',
        prompt: 'Use **Quick queries → Show column statistics** on `encounters` (or `EVALUATE ROW("n", DISTINCTCOUNT(encounters[total_charge]))`). How many distinct values does `encounters[total_charge]` have?',
        query: 'SELECT COUNT(DISTINCT total_charge) FROM encounters',
        tolerance: 0,
        explanation: 'Nearly unique across 3,000 rows. Compare `encounter_type` with 4 values. If reports only need whole dollars, rounding in Power Query would lower this column\'s cardinality.',
      },
    ],
    takeaways: [
      'Import models compress by column: remove unused columns, lower cardinality and summarize before tuning DAX.',
      'Performance Analyzer splits each visual into DAX query, visual display and other; each points to a different fix.',
      'Variables (VAR/RETURN) evaluate once, read clearly and make debugging easy.',
      'DAX query view is your SQL editor for the model: EVALUATE, SUMMARIZECOLUMNS, TOPN, DEFINE MEASURE, Quick queries.',
    ],
    tips: [
      'Before sharing a portfolio .pbix, run Performance Analyzer once and mention the result in your README ("all visuals under 300 ms"). It shows you think about the end user.',
    ],
    reflection: 'A stakeholder says the claims dashboard is slow. Walk through, step by step, how you would find the cause and three fixes you might apply.',
  },
];
