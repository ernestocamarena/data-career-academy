import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const learn = (q: string, title: string) => ({ title: `Microsoft Learn search: ${title}`, url: `https://learn.microsoft.com/en-us/search/?terms=${encodeURIComponent(q)}`, kind: 'docs' as const });
const STUDY_GUIDE = { title: 'PL-300 official study guide (skills measured)', url: 'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300', kind: 'reading' as const };

export const pbiPrepareLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'pbi-1',
    title: 'Power BI Desktop tour',
    minutes: 45,
    downloads: ['encounters'],
    objectives: [
      'Install Power BI Desktop and find the Report, Table, Model and DAX query views',
      'Open the Power Query Editor and read the Applied Steps of a query',
      'Describe the Power BI workflow: get → transform → model → visualize → publish',
      'Build a first card and bar chart, and avoid the "implicit Sum of an ID" trap',
    ],
    body: `
## What you are installing

**Power BI Desktop** is a free Windows app for building reports. It is where nearly all PL-300 work happens. The **Power BI service** (app.powerbi.com, now part of **Microsoft Fabric**) is where you publish and share them.

Install it from the **Microsoft Store** (search "Power BI Desktop"). The Store version updates itself every month, and new features (and exam topics) ship monthly.

> **Good news:** you already know two of its engines. **Power Query** is the same tool as Excel's **Data → Get & Transform**, and the **model** is the same idea as Excel's Data Model / Power Pivot. DAX is new, but it will feel like a mix of Excel formulas and SQL aggregates.

## The workflow (and the exam)

| Step | Where in Desktop | PL-300 domain | You already know it as |
|---|---|---|---|
| **Get** data | Home → Get data | Prepare the data (25–30%) | Excel Get Data, SQL \`FROM\` |
| **Transform** (clean, shape) | Home → **Transform data** (Power Query Editor) | Prepare the data | Excel Power Query, SQL \`WHERE\`/\`CASE\`/\`JOIN\` |
| **Model** (relationships, DAX measures) | Model view, Table view | Model the data (25–30%) | SQL joins + aggregates, Power Pivot |
| **Visualize** (report pages) | Report view | Visualize and analyze (25–30%) | Excel PivotCharts and dashboards |
| **Publish** and secure | Home → Publish, then the service | Manage and secure (15–20%) | Emailing a workbook, but governed |

This module covers the first two steps.

## The four views (left rail icons)

| View | What it is for |
|---|---|
| **Report** | The canvas where you build visuals. Panes on the right: **Visualizations**, **Data** (your tables and fields), **Filters**. |
| **Table** | Read-only grid of a loaded table. The status bar shows **row counts**. Add calculated columns here. |
| **Model** | The diagram of tables and **relationships**. Set storage modes and properties here. |
| **DAX query** | Write \`EVALUATE\` queries to inspect data and test measures without building a visual, like a SQL console. It is on the PL-300 skills list. |

Newer builds also have a **TMDL view** (a script view of the model). You only need awareness of it.

## The Power Query Editor

Open it with **Home → Transform data**. It looks like Excel's Power Query:

- **Queries** pane on the left: one query per table.
- **Preview grid** in the middle: up to the first 1,000 rows.
- **Query Settings → Applied Steps** on the right. Every click is recorded as a step, written in the **M** language. You can click a step to "time travel", or delete it.
- **Formula bar**: turn it on with **View → Formula bar**. It shows the M code of the selected step.
- **Home → Close & Apply** loads the result into the model.

## Hands-on: your first report

1. Download **encounters.csv** (button above). Open Power BI Desktop → **Blank report**.
2. **Home → Get data → Text/CSV** → pick encounters.csv. The preview dialog appears.
3. Click **Transform data** (not Load) so you can see what Power BI did. In Applied Steps you'll see **Source → Promoted Headers → Changed Type**. Click **Changed Type** and look at the icons in the column headers: \`1²³\` whole number, \`1.2\` decimal, a calendar for date, \`ABC\` text.
4. **Home → Close & Apply**.
5. In Report view, click a **Card** visual and drag \`encounter_id\` into it.

### The implicit-measure trap

The card shows **4,501,500**, not 3,000. Power BI saw a number column and **summed it**, so it added up the IDs. This is an *implicit measure*. You can fix it with the field's drop-down in the visual (**▼ → Count**), but the professional habit is an **explicit measure**:

1. Select the \`encounters\` table in the Data pane → **Home → New measure**.
2. Type:

\`\`\`dax
Encounters = COUNTROWS(encounters)
\`\`\`

3. Drag the new **Encounters** measure into the card.

To prevent the trap, select ID columns in Table view and set **Column tools → Summarization → Don't summarize**.

### A bar chart

Add a **Clustered bar chart**: \`encounter_type\` in the **Y-axis**, \`total_charge\` in the **X-axis** (it becomes *Sum of total_charge*). Hover a bar to see its value.

Cards and data labels abbreviate big numbers (e.g. **15.41M**). To read exact values, either:

- set **Format → Callout value (or Data labels) → Display units → None**, or
- add a **Table** visual with the same fields. A table shows full precision, which makes it the analyst's "trust but verify" visual.

### DAX query view

Click the **DAX query** view icon and run (**Ctrl+Enter** or **Run**):

\`\`\`dax
EVALUATE
SUMMARIZECOLUMNS(
    encounters[encounter_type],
    "Encounters", COUNTROWS(encounters),
    "Total charge", SUM(encounters[total_charge])
)
\`\`\`

That is the DAX version of \`SELECT encounter_type, COUNT(*), SUM(total_charge) FROM encounters GROUP BY encounter_type\`.

### How to check row counts quickly

- **Table view**: select the table; the status bar at the bottom says *Table: encounters (3,000 rows)*.
- **Power Query**: the status bar shows the row count only when it is below 1,000 ("999+ rows" otherwise). For an exact count, use **Transform → Count Rows**, read the number, then delete that step.

Save as **File → Save as → .pbix**. (Teams that use Git save as a **Power BI Project (.pbip)** instead, which stores the report and model as text files.)

## SQL / Excel ↔ Power BI

| SQL / Excel | Power BI |
|---|---|
| \`SELECT COUNT(*) FROM encounters\` | measure \`COUNTROWS(encounters)\` |
| \`GROUP BY encounter_type\` | put \`encounter_type\` on an axis or rows |
| Excel PivotTable value field "Sum of" | implicit measure (avoid), explicit DAX measure (prefer) |
| A saved \`.sql\` script | Applied Steps (M) in Power Query |

> **Exam tip:** PL-300 expects you to know **which view does what**: Power Query Editor for cleaning, Model view for relationships and storage modes, Table view for checking data and calculated columns, **DAX query view** for running and testing DAX queries. Scenario questions often hide the answer in "without creating a visual" (DAX query view) or "before the data is loaded" (Power Query).

> **AI in practice:** Desktop has a **Copilot** pane, but it only works when the report is linked to a workspace on paid **Fabric (F2 or higher) or Premium capacity**. You can study for the exam without it. Treat whatever Copilot builds like a junior colleague's draft: check every number against a Table visual or a DAX query, exactly like you are doing in this lesson.
`,
    resources: [
      yt('Power BI Desktop beginner tutorial full walkthrough', 'Power BI Desktop for beginners'),
      learn('get started with Power BI Desktop', 'Get started with Power BI Desktop'),
      STUDY_GUIDE,
    ],
    practice: [
      {
        id: 'pbi-1-p1', type: 'computed', concept: 'desktop-views',
        prompt: 'Load **encounters.csv**, create the measure `Encounters = COUNTROWS(encounters)` and put it in a **Card**. What number does the card show? (This confirms your install and import work.)',
        query: 'SELECT COUNT(*) FROM encounters',
        tolerance: 0,
        hint: 'Home → Get data → Text/CSV → Load. Then select the encounters table → Home → New measure.',
        explanation: '`COUNTROWS(encounters)` counts every row of the table, like `SELECT COUNT(*) FROM encounters`. If your card shows 4,501,500 you dragged `encounter_id` in and got an implicit **Sum** of the IDs.',
      },
      {
        id: 'pbi-1-p2', type: 'computed', concept: 'first-visual',
        prompt: 'Build a **Clustered bar chart** with `encounter_type` on the Y-axis and **Sum of total_charge** on the X-axis. What is the total charge for **Inpatient**? Enter it **rounded to 2 decimals** (hover the bar, or add a Table visual to see the full value).',
        query: "SELECT ROUND(SUM(total_charge), 2) FROM encounters WHERE encounter_type = 'Inpatient'",
        tolerance: 0.01,
        hint: 'Data labels abbreviate to "4.87M". Use a Table visual with encounter_type and total_charge, or set Display units to None.',
        explanation: 'The bar chart groups by `encounter_type` and sums `total_charge`: `SELECT encounter_type, SUM(total_charge) … GROUP BY encounter_type`. As a measure: `Total Charge = SUM(encounters[total_charge])`.',
      },
      {
        id: 'pbi-1-p3', type: 'computed', concept: 'dax-query-view',
        prompt: 'In **DAX query view**, run:\n\n```dax\nEVALUATE\nSUMMARIZECOLUMNS(\n    encounters[encounter_type],\n    "Avg LOS", AVERAGE(encounters[length_of_stay])\n)\n```\n\nWhat is the average length of stay for **Inpatient**, **rounded to 2 decimals**?',
        query: "SELECT ROUND(AVG(length_of_stay), 2) FROM encounters WHERE encounter_type = 'Inpatient'",
        tolerance: 0.01,
        hint: 'The DAX query view is the icon below Model view on the left rail. Press Ctrl+Enter to run.',
        explanation: '`SUMMARIZECOLUMNS` groups by the listed column and evaluates each named expression per group, the same as `SELECT encounter_type, AVG(length_of_stay) FROM encounters GROUP BY encounter_type`. Only Inpatient stays have a non-zero length of stay.',
      },
      {
        id: 'pbi-1-p4', type: 'mcq', concept: 'implicit-measures',
        prompt: 'A colleague drags `patient_id` from `encounters` into a card to show "number of patients" and gets 748,422. What is the best fix?',
        choices: [
          'Change the card to a Table visual',
          'Create an explicit measure such as `Patients = DISTINCTCOUNT(encounters[patient_id])` and set `patient_id` to Don\'t summarize',
          'Change the data type of patient_id to Decimal Number',
          'Sort the column ascending',
        ],
        answer: 1,
        explanation: 'Power BI summed the ID column (an implicit measure). An explicit measure says exactly what you mean, can be reused and formatted, and works with features like calculation groups. Changing the visual or the data type still leaves a meaningless Sum, and sorting has no effect on aggregation.',
      },
    ],
    quiz: [
      {
        id: 'pbi-1-q1', type: 'mcq', concept: 'desktop-views',
        prompt: 'You need to check the result of a new DAX measure for each encounter type **without adding a visual to the report**. Which Power BI Desktop view should you use?',
        choices: ['Report view', 'Model view', 'DAX query view', 'Power Query Editor'],
        answer: 2,
        explanation: 'DAX query view runs `EVALUATE` queries and shows the result grid without changing the report. Report view would need a visual. Model view is for relationships and properties. Power Query uses M, not DAX, and runs before the model exists.',
      },
      {
        id: 'pbi-1-q2', type: 'mcq', concept: 'power-query-editor',
        prompt: 'A coworker asks where the cleaning done on a table (removed columns, changed types) is recorded so they can review it. Where do you send them?',
        choices: ['Model view → Properties pane', 'Power Query Editor → Query Settings → Applied Steps', 'Table view → Column tools', 'Report view → Filters pane'],
        answer: 1,
        explanation: 'Every Power Query action is saved as a named step in **Applied Steps**, written in M. You can select, rename, reorder or delete steps. The other panes describe the model or the visuals, not the transformation history.',
      },
      {
        id: 'pbi-1-q3', type: 'computed', concept: 'first-visual',
        prompt: 'Using your report, how many **Telehealth** encounters are there? (Put the `Encounters` measure on the bar chart, or click the Telehealth bar while the card is on the page.)',
        query: "SELECT COUNT(*) FROM encounters WHERE encounter_type = 'Telehealth'",
        tolerance: 0,
        explanation: 'Clicking a bar **cross-filters** the other visuals on the page, so the card shows `COUNTROWS(encounters)` for Telehealth only, which is the same as `WHERE encounter_type = \'Telehealth\'`.',
      },
      {
        id: 'pbi-1-q4', type: 'computed', concept: 'first-visual',
        prompt: 'What is the total `total_charge` for **Emergency** encounters, **rounded to 2 decimals**?',
        query: "SELECT ROUND(SUM(total_charge), 2) FROM encounters WHERE encounter_type = 'Emergency'",
        tolerance: 0.01,
        explanation: 'Read it from a Table visual with `encounter_type` and Sum of `total_charge`, or run `EVALUATE SUMMARIZECOLUMNS(encounters[encounter_type], "Total", SUM(encounters[total_charge]))` in DAX query view.',
      },
      {
        id: 'pbi-1-q5', type: 'mcq', concept: 'display-units',
        prompt: 'A finance manager says your card shows "15.41M" but they need the exact dollar amount for reconciliation. What should you do?',
        choices: [
          'Change the column data type to Fixed decimal number',
          'In the card\'s format settings, set Display units to None (or show the value in a Table visual)',
          'Round the column in Power Query',
          'Change the measure to AVERAGE',
        ],
        answer: 1,
        explanation: 'The card abbreviates with **Display units = Auto**. Setting it to None (and choosing the decimal places) shows the full value. Changing types or rounding in Power Query changes the data, not how it is displayed, and AVERAGE answers a different question.',
      },
      {
        id: 'pbi-1-q6', type: 'multi', concept: 'workflow',
        prompt: 'Which of these tasks happen in **Power BI Desktop** (before publishing)? Select all that apply.',
        choices: [
          'Cleaning data in the Power Query Editor',
          'Creating relationships in Model view',
          'Writing DAX measures',
          'Sharing a workspace app with 200 coworkers',
        ],
        answers: [0, 1, 2],
        explanation: 'Get, transform, model and visualize all happen in Desktop. Sharing to coworkers (workspaces, apps, permissions) happens in the **Power BI service** after you publish. That part is the "Manage and secure" domain.',
      },
    ],
    takeaways: [
      'Workflow: get → transform (Power Query) → model (relationships + DAX) → visualize → publish to the service.',
      'Report, Table, Model and DAX query views each have a job; Power Query Editor is opened with Home → Transform data.',
      'Dragging a numeric ID creates an implicit Sum; write explicit measures like COUNTROWS(table) instead.',
      'Verify numbers with a Table visual or a DAX query before you trust a chart or a Copilot answer.',
    ],
    tips: [
      'Turn on the formula bar in Power Query (View → Formula bar) from day one. Reading M as you click is the fastest way to learn it.',
      'Your SQL habit of checking row counts after every step transfers directly: Table view status bar and Transform → Count Rows are your COUNT(*).',
    ],
    reflection: 'Explain to a friend who knows Excel what each part of Power BI Desktop does (Power Query Editor, Model view, Report view, DAX query view), and why the card showed 4,501,500 instead of 3,000.',
  },
  // ------------------------------------------------------------------
  {
    id: 'pbi-2',
    title: 'Connecting to data: sources, credentials, storage modes and parameters',
    minutes: 55,
    downloads: ['customers', 'accounts'],
    objectives: [
      'Connect to files, databases and a shared semantic model, and know when to use each',
      'Change data source settings: credentials, privacy levels and the file path',
      'Choose between Import, DirectQuery and Dual (and recognize Direct Lake)',
      'Create a parameter and use it in a file path and in a filter',
    ],
    body: `
## Where data comes from at work

**Home → Get data → More…** lists 100+ connectors. The groups you'll meet as an analyst:

| Group | Examples | Typical use |
|---|---|---|
| **File** | Text/CSV, Excel, **Folder**, JSON, PDF, SharePoint folder | exports, budgets, monthly drops |
| **Database** | SQL Server, PostgreSQL, Oracle, **Snowflake**, **Databricks**, Google BigQuery | the data warehouse |
| **Power Platform** | **Power BI semantic models**, Dataflows, Dataverse | reuse what your BI team already built |
| **Microsoft Fabric / Azure** | Lakehouse, Warehouse, Azure SQL | modern Microsoft stacks |
| **Other** | Web, OData, **Blank Query** | APIs, hand-written M |

Industry flavor: a hospital's reporting often sits in SQL Server (for example, Epic's Clarity/Caboodle databases). Banks and fintechs run on SQL Server, Oracle or Snowflake. Product companies usually keep event data in BigQuery, Snowflake or Databricks.

## Credentials and data source settings

The first time you connect, Power BI asks **how to sign in**:

- **Windows**: your Windows login (on-premises SQL Server).
- **Database**: a database username and password.
- **Microsoft account / Organizational account**: Entra ID (Azure AD) single sign-on.
- **Anonymous**: public web data. **Basic** / **API key**: for web APIs.

Credentials are saved **on your computer, per data source**, never inside the .pbix. To change them, go to **File → Options and settings → Data source settings** (also under **Home → Transform data ▼ → Data source settings**):

- **Change Source…**: point to a new file path or server (for example, after a file moves).
- **Edit Permissions…**: update credentials after a password change, or set the **privacy level**.
- **Clear Permissions**: forget saved credentials.

After you publish, the service needs its own credentials (**semantic model settings → Data source credentials**) and, for on-premises sources, a **gateway**. That belongs to the Manage module.

## Privacy levels

Privacy levels stop Power Query from leaking data between sources. For example, it won't send values from a private patient file into a query sent to a public web API.

| Level | Meaning |
|---|---|
| **Private** | Sensitive or confidential. Isolated from all other sources. (Patient data, account balances.) |
| **Organizational** | Can be combined with other organizational sources inside your company. |
| **Public** | Anyone could see it (open government data, a public website). |
| **None** | Not set. |

If you combine sources with conflicting levels, you'll see an error like *Formula.Firewall: Query 'X' references other queries or steps, so it may not directly access a data source*. The right fix is to **set correct privacy levels** (Data source settings → Edit Permissions). Restructuring queries can also help. There is an **Ignore privacy levels** option (Options → Current File → Privacy), but use it only when you are sure no sensitive data is involved.

## Storage modes: Import, DirectQuery, Dual (and Direct Lake)

| | **Import** | **DirectQuery** | **Dual** | **Direct Lake** (Fabric) |
|---|---|---|---|---|
| Where the data lives | Copied and compressed in the model (VertiPaq) | Stays in the source; each visual sends a query | Both: acts as Import or DirectQuery depending on the query | Delta tables in OneLake, loaded into memory on demand |
| Freshness | As of the last **refresh** (Pro: up to 8/day, Premium/Fabric: up to 48/day) | Near real-time | Mixed | Near real-time, no import refresh copy |
| Speed | Fastest | Depends on the source | Fast for dims | Close to Import |
| Power Query and DAX | Everything | Limited (transforms must fold to the source; some DAX limits; 1 million row limit per query result) | | Fabric only |
| Size | Pro: 1 GB per model (compressed) | Source size | | Capacity-based |

Rules of thumb (and exam logic):

- **Default to Import.** It is fastest and supports every feature.
- Use **DirectQuery** when data must be **near real-time** (a fraud-alert board), when it is **too large to import**, or when policy says data **must not leave** the source.
- **Dual** is for **dimension tables in a composite model**. A Dual \`Date\` table can answer import queries from memory and also join to DirectQuery facts at the source.
- **Direct Lake** exists only in **Fabric**, over Lakehouse/Warehouse Delta tables. Know what it is; you won't configure it in Desktop for the exam.

Set the mode in **Model view → select table → Properties → Advanced → Storage mode**. You can switch DirectQuery → Import, but **not Import → DirectQuery**.

## Shared semantic models (live connection)

Often your BI team already publishes a **certified** semantic model (for example, "Claims – Certified"). Instead of re-importing the raw data:

**Home → Get data → Power BI semantic models** (or the **OneLake catalog**) → pick the model.

- This creates a **live connection**. There is no Power Query and no copy of the data, and you get the same numbers as everyone else (one source of truth).
- You can still add **report-level measures**.
- To add your own table (say, a budget file), choose **Make changes to this model**. This creates a **composite model** using DirectQuery for Power BI semantic models, connected to your local data.

## Parameters

A **parameter** is a named value that queries can use, like a variable. Uses: file paths, server names (Dev vs Prod), filter thresholds, and the \`RangeStart\`/\`RangeEnd\` parameters behind **incremental refresh**.

Create one in **Power Query → Home → Manage Parameters → New Parameter**: give it a Name, Type (Text, Decimal Number, Date…), Suggested values, and a Current value.

### Use a parameter in a file path (Advanced Editor)

Open a query and go to **Home → Advanced Editor**. The first line looks like this:

\`\`\`m
Source = Csv.Document(File.Contents("C:\\Users\\you\\Downloads\\customers.csv"), [Delimiter=",", Columns=7, Encoding=65001, QuoteStyle=QuoteStyle.None]),
\`\`\`

Replace the hard-coded path with the parameter:

\`\`\`m
Source = Csv.Document(File.Contents(DataFolder & "customers.csv"), [Delimiter=",", Columns=7, Encoding=65001, QuoteStyle=QuoteStyle.None]),
\`\`\`

Now, when the files move (or you hand the report to a coworker), you change **one value**: in Report view, **Home → Transform data ▼ → Edit parameters**.

### Use a parameter in a filter

In the **Filter Rows** dialog, the value box has a drop-down to the left of it where you can switch from a typed value to **Parameter**. A threshold like \`MinCreditScore\` can then be changed without editing any steps.

## Hands-on setup

1. Download **customers.csv** and **accounts.csv** into one folder, e.g. \`C:\\Data\\academy\\\`.
2. Load both with **Get data → Text/CSV** (Transform data, then Close & Apply).
3. **Transform data → Manage Parameters → New**: \`DataFolder\`, Type **Text**, Current value = your folder path **with a trailing backslash**.
4. In the Advanced Editor of each query, replace the path as shown above. Click **Done**: the preview should still load.
5. New parameter \`MinCreditScore\`, Type **Decimal Number**, Current value **700**.
6. Right-click **customers → Reference**. Rename the new query \`Customers Filtered\`. Filter \`credit_score\` → **Number Filters → Greater Than Or Equal To** → switch the value to **Parameter** → \`MinCreditScore\`.

> **Exam tip:** The "Get or connect to data" skills are: identify and connect to sources or a **shared semantic model**; change data source settings including **credentials and privacy levels**; choose between **DirectQuery and Import**; create and modify **parameters**. Scenario wording to watch: "near real-time" or "data must remain in the source" → DirectQuery. "Best performance, and refreshing a few times a day is OK" → Import. "Dimension used by both Import and DirectQuery tables" → Dual. "Reuse the certified model without duplicating data" → live connection to a Power BI semantic model.
`,
    resources: [
      yt('Power BI import vs directquery vs dual storage mode explained', 'Import vs DirectQuery vs Dual'),
      yt('Power BI parameters file path power query', 'Power Query parameters for file paths'),
      learn('power bi storage mode directquery import dual', 'Storage modes in Power BI Desktop'),
    ],
    practice: [
      {
        id: 'pbi-2-p1', type: 'computed', concept: 'connect-to-data',
        prompt: 'Load **customers.csv** and **accounts.csv**. In **Table view**, select `accounts`. How many rows does the status bar report?',
        query: 'SELECT COUNT(*) FROM accounts',
        tolerance: 0,
        hint: 'Table view is the grid icon on the left rail. The row count is at the bottom-left.',
        explanation: 'Checking the loaded row count against the source (here 663 account rows, 1 to 3 per customer) is the first quality check after any import, the same as `SELECT COUNT(*) FROM accounts`.',
      },
      {
        id: 'pbi-2-p2', type: 'computed', concept: 'parameters',
        prompt: 'Create the Decimal Number parameter `MinCreditScore` = **700**. Reference `customers` as `Customers Filtered` and filter `credit_score` **≥ MinCreditScore** using the Parameter option in the filter dialog. How many rows remain?',
        query: 'SELECT COUNT(*) FROM customers WHERE credit_score >= 700',
        tolerance: 0,
        hint: 'In Filter Rows, the small drop-down left of the value box switches between a typed value and a Parameter. The Power Query status bar shows the row count.',
        explanation: 'The step becomes `Table.SelectRows(Source, each [credit_score] >= MinCreditScore)`. Customers with no score (null) are dropped because null ≥ 700 is not true, the same as SQL `WHERE credit_score >= 700`.',
      },
      {
        id: 'pbi-2-p3', type: 'computed', concept: 'parameters',
        prompt: 'Now go back to Report view and use **Home → Transform data ▼ → Edit parameters** to change `MinCreditScore` to **750**. Apply the changes. How many rows does `Customers Filtered` have now?',
        query: 'SELECT COUNT(*) FROM customers WHERE credit_score >= 750',
        tolerance: 0,
        hint: 'After Edit parameters, Power BI shows a yellow "There are pending changes" bar. Click Apply changes, then check Table view.',
        explanation: 'Changing a parameter re-runs every query that uses it. No step had to be edited by hand. This is how analysts switch thresholds, file locations or Dev/Prod servers.',
      },
      {
        id: 'pbi-2-p4', type: 'mcq', concept: 'privacy-levels',
        prompt: 'You merge a **Private** Excel file of patient IDs with a **Public** web table of ZIP-code demographics, and Power Query shows a *Formula.Firewall* error. What should you do first?',
        choices: [
          'Turn on "Ignore the privacy levels" for all files',
          'Review and set the correct privacy level for each source in Data source settings → Edit Permissions',
          'Change both sources to Anonymous credentials',
          'Switch the tables to DirectQuery',
        ],
        answer: 1,
        explanation: 'The firewall protects private data from being sent to other sources. Set each source\'s level correctly, and restructure the queries if needed. Ignoring privacy levels risks leaking patient data. Credentials are about authentication, not isolation, and storage mode has nothing to do with the firewall.',
      },
    ],
    quiz: [
      {
        id: 'pbi-2-q1', type: 'computed', concept: 'parameters',
        prompt: 'Set `MinCreditScore` to **650** and apply. How many rows are in `Customers Filtered`?',
        query: 'SELECT COUNT(*) FROM customers WHERE credit_score >= 650',
        tolerance: 0,
        explanation: 'Same query, new parameter value: `credit_score >= 650`. Null scores are still excluded.',
      },
      {
        id: 'pbi-2-q2', type: 'computed', concept: 'connect-to-data',
        prompt: 'Add a **Table** visual with `accounts[account_type]` and **Sum of balance**. What is the total balance of **Savings** accounts, **rounded to 2 decimals**?',
        query: "SELECT ROUND(SUM(balance), 2) FROM accounts WHERE account_type = 'Savings'",
        tolerance: 0.01,
        explanation: '`SUM(accounts[balance])` grouped by `account_type`. Checking one known total against the source system is how you prove the connection and types are right before building anything else.',
      },
      {
        id: 'pbi-2-q3', type: 'mcq', concept: 'storage-modes',
        prompt: 'A bank\'s fraud team needs a report on card transactions in Azure SQL Database. Data must be **no more than a few minutes old**, and compliance requires that transaction data **is not copied** into Power BI. Which storage mode should you use for the transactions table?',
        choices: ['Import', 'DirectQuery', 'Dual', 'Import with a scheduled refresh every 30 minutes'],
        answer: 1,
        explanation: 'DirectQuery leaves data in the source and queries it live, so it meets both the freshness and the "no copy" requirement. Import copies data and is only as fresh as the last refresh (and 30-minute refreshes are not possible on Pro). Dual also stores an imported copy.',
      },
      {
        id: 'pbi-2-q4', type: 'mcq', concept: 'storage-modes',
        prompt: 'Your composite model has a **DirectQuery** fact table `Claims` and an **Import** fact table `Budget`. Both relate to the `Date` dimension. You need visuals that use either fact to perform well. What storage mode should `Date` use?',
        choices: ['Import', 'DirectQuery', 'Dual', 'Direct Lake'],
        answer: 2,
        explanation: 'Dual lets `Date` behave as Import when filtering Budget and as DirectQuery when joining to Claims at the source. That avoids slow cross-source joins. Direct Lake is a Fabric mode for OneLake Delta tables, not for this case.',
      },
      {
        id: 'pbi-2-q5', type: 'mcq', concept: 'shared-semantic-model',
        prompt: 'Your company publishes a **certified** Product Analytics semantic model. You need a new report from it with one extra measure, and you must **not duplicate the data**. What should you do?',
        choices: [
          'Export the underlying tables to CSV and import them',
          'Connect to the semantic model with Get data → Power BI semantic models and create a report-level measure',
          'Copy the .pbix file and edit the model',
          'Use DirectQuery to the original database',
        ],
        answer: 1,
        explanation: 'A live connection reuses the certified model (one source of truth, no data copy), and you can still add report-level measures. Exporting or copying creates unmanaged duplicates. Going around the model to the database ignores the business logic already built and certified.',
      },
      {
        id: 'pbi-2-q6', type: 'multi', concept: 'parameters',
        prompt: 'Which are good uses of **Power Query parameters**? Select all that apply.',
        choices: [
          'Switching a report between a Dev and a Prod database server',
          'Storing the folder path of monthly CSV files',
          'Defining RangeStart/RangeEnd for incremental refresh',
          'Hiding rows from users based on their region (row-level security)',
        ],
        answers: [0, 1, 2],
        explanation: 'Parameters hold values that queries use: server names, paths, thresholds, and the RangeStart/RangeEnd pair that incremental refresh needs. Row-level security is done with **roles and DAX filters** in the model, not with Power Query parameters.',
      },
      {
        id: 'pbi-2-q7', type: 'mcq', concept: 'data-source-settings',
        prompt: 'Your database password changed and refresh in Desktop now fails with an authentication error. Where do you fix it?',
        choices: [
          'Delete and rebuild every query',
          'File → Options and settings → Data source settings → select the source → Edit Permissions → Edit credentials',
          'Model view → Properties → Storage mode',
          'Power Query → Manage Parameters',
        ],
        answer: 1,
        explanation: 'Credentials are stored per data source on your machine and edited in **Data source settings**. Rebuilding queries is unnecessary, and storage mode and parameters don\'t hold credentials.',
      },
      {
        id: 'pbi-2-q8', type: 'mcq', concept: 'storage-modes',
        prompt: 'Which statement about **Direct Lake** is correct?',
        choices: [
          'It is available for any CSV source in Power BI Desktop',
          'It reads Delta tables in Microsoft Fabric OneLake without a scheduled import copy, with performance close to Import',
          'It is another name for DirectQuery',
          'It requires an on-premises data gateway',
        ],
        answer: 1,
        explanation: 'Direct Lake is a Fabric storage mode over Lakehouse/Warehouse Delta tables. It loads column data into memory on demand, so you don\'t schedule import refreshes. It is not available for files on your PC and does not use a gateway.',
      },
    ],
    takeaways: [
      'Credentials and privacy levels are set per data source in Data source settings; Change Source re-points a query.',
      'Import is the default (fast, full features). DirectQuery is for near real-time or data that must stay at the source. Dual is for shared dimensions in composite models. Direct Lake is Fabric-only.',
      'A live connection to a shared (certified) semantic model reuses one source of truth; "Make changes to this model" makes it composite.',
      'Parameters turn hard-coded paths, servers and thresholds into one editable value.',
    ],
    tips: [
      'From now on, put every file path in a DataFolder parameter. When you share a portfolio .pbix, reviewers can repoint it in one step.',
    ],
    reflection: 'A hospital analytics manager asks whether the new readmissions dashboard should use Import or DirectQuery. Explain the trade-offs and what questions you would ask before deciding.',
  },
  // ------------------------------------------------------------------
  {
    id: 'pbi-3',
    title: 'Profiling data quality',
    minutes: 50,
    downloads: ['encounters', 'customers', 'transactions'],
    objectives: [
      'Turn on Column quality, Column distribution and Column profile, and profile the entire dataset instead of the top 1,000 rows',
      'Read distinct vs unique counts, empty and error percentages, and column statistics',
      'Find nulls, errors and unexpected values, and decide how to handle each',
      'Diagnose step-level and cell-level import errors and resolve them',
    ],
    body: `
## Profile before you build

Before any chart, ask whether the data can be trusted. In the Power Query Editor, open the **View** tab and tick the three **Data Preview** boxes:

| Feature | What it shows under each header |
|---|---|
| **Column quality** | % **Valid**, % **Error**, % **Empty** (null or empty) |
| **Column distribution** | a mini histogram plus **distinct** and **unique** counts |
| **Column profile** | for the selected column, a panel with **Column statistics** and **Value distribution** |

### The top-1,000-rows trap

The status bar says **Column profiling based on top 1000 rows**. Click it and choose **Column profiling based on entire data set**. Until you do, every percentage and count describes only the first 1,000 rows. A null rate of 0% might mean "no nulls in the first 1,000". The setting is saved per file.

### Distinct vs unique

- **Distinct** = how many different values exist (SQL \`COUNT(DISTINCT col)\`).
- **Unique** = how many values appear **exactly once** (SQL \`… GROUP BY col HAVING COUNT(*) = 1\`).

For a **key** column in a dimension table, distinct = unique = row count. If not, you have duplicates, and the relationship will fail or come out many-to-many.

### Column statistics

Select a column with **Column profile** on. For numbers you get Count, **Error**, **Empty**, Distinct, Unique, NaN, **Zero**, **Min**, **Max**, **Average**, Standard deviation, Odd, Even. For text you get Count, Error, Empty, Distinct, Unique, Empty string, Min and Max (alphabetical). The **Value distribution** chart can be grouped by value or, for text, by text length (handy for spotting bad codes).

## Finding problems

| Symptom | Where you see it | Typical cause |
|---|---|---|
| **Empty** % above 0 | Column quality | Missing data, or **meaningful** nulls (a pending claim) |
| **Error** % above 0 | Column quality (red bar) | A type conversion failed (text "N/A" in a number column) |
| Distinct count too low or too high | Column distribution | Duplicates, inconsistent spelling ("Chicago", "chicago ", "CHI") |
| Weird Min/Max | Column statistics | Outliers, negative values, 1900-01-01 placeholder dates |
| Value list shows near-duplicates | Filter drop-down (click **Load more** if it says *List may be incomplete*) | Casing and whitespace |

## Fixing problems (and when **not** to)

| Fix | Where |
|---|---|
| Replace values (e.g. "N/A" → null) | Transform → Replace Values |
| Trim, Clean, lowercase, Capitalize Each Word | Transform → Format |
| Fill down (blank cells under a group header) | Transform → Fill → Down |
| Remove duplicates | Home → Remove Rows → Remove Duplicates (**case-sensitive**: Trim and lowercase first) |
| Remove blank rows / remove errors | Home → Remove Rows |
| Replace errors (with null or a default) | Transform → Replace Values ▼ → Replace Errors |
| Keep errors (to inspect them) | Home → Keep Rows → Keep Errors |

Think before you "clean":

- **Healthcare:** \`paid_amount\` is null when a claim is **pending**. Replacing it with 0 would make average reimbursement look terrible. Keep it null. DAX \`AVERAGE\` ignores blanks, just like SQL \`AVG\` ignores NULL.
- **Finance:** negative \`amount\` values are **spending by convention**, not errors. But the extreme minimums are worth a look: they may be fraud.
- **Product:** a country code like "UK" vs "GB" is an inconsistency to standardize, with a mapping table if needed.

The best fix is often **upstream** (ask the data owner). Document anything you change in Power Query step names. Right-click a step → **Rename**, e.g. "Replace N/A with null".

## Import errors: two kinds

**1. Step-level errors.** The whole query fails, and a yellow banner shows the error:

- *DataSource.Error: Could not find file …*: the file moved. Fix it with **Data source settings → Change Source** (or your DataFolder parameter).
- *Expression.Error: The column 'Paid Amount' of the table wasn't found*: someone renamed a column at the source. Fix the step that names the old column, often the auto-generated **Changed Type** or **Renamed Columns** step.

**2. Cell-level errors.** The query works, but some cells show **Error**:

- *DataFormat.Error: We couldn't convert to Number*: text in a numeric column. Find it with **Keep Errors**, then fix the source value, replace the error, or choose the right type.
- **Dates in another locale.** "31/12/2025" fails in a US-locale file. Use **right-click header → Change Type → Using Locale… → Date, English (United Kingdom)**.
- **Type detection** looks at the first 1,000 rows only (File → Options → Data Load → Type detection). A column that is numeric for 1,000 rows and then has "N/A" will error after load.

After **Close & Apply**, rows with errors still load, but those cells are **blank** and Power BI says *N rows loaded, X errors*. Click **View errors** to get an "Errors in …" query that lists them.

### Try it: break something on purpose

In \`encounters\`, select \`diagnosis_code\`, then **Transform → Data Type → Whole Number** (choose *Add new step*). Column quality turns 100% red. Click any **Error** cell and you'll see *DataFormat.Error: We couldn't convert to Number. Details: I10*. ICD-10 codes contain letters, so they **must be Text**. Delete that step.

> **Exam tip:** The skills here are: evaluate data (data statistics and column properties); resolve inconsistencies, unexpected or null values and data quality issues; resolve data import errors. Expect questions like "the column distribution shows 1,000 distinct values but the table has 50,000 rows" (profiling is based on the top 1,000 rows) and "dates fail to convert from a UK supplier" (Change Type → Using Locale).

> **AI in practice:** AI tools happily "clean" data by filling every null with 0 or the average. Before accepting a suggestion like that, ask what the null *means* in the business (pending, not applicable, unknown). Profiling shows you that a problem exists. Deciding the fix takes domain knowledge.
`,
    resources: [
      yt('Power Query column quality column distribution column profile', 'Data profiling in Power Query'),
      learn('power query data profiling tools', 'Data profiling tools in Power Query'),
      learn('power query dealing with errors', 'Dealing with errors in Power Query'),
    ],
    practice: [
      {
        id: 'pbi-3-p1', type: 'computed', concept: 'data-profiling',
        prompt: 'Open **encounters** in the Power Query Editor and turn on **Column distribution**. Leave profiling at the default **top 1000 rows**. How many **distinct** `patient_id` values does it report?',
        query: 'SELECT COUNT(DISTINCT patient_id) FROM encounters WHERE encounter_id <= 1000',
        tolerance: 0,
        hint: 'View tab → tick Column distribution. The counts appear under the header: "N distinct, M unique".',
        explanation: 'With the default setting, Power Query profiles only the first 1,000 rows (here, encounters 1–1000), the same as `COUNT(DISTINCT patient_id) … WHERE encounter_id <= 1000`. That is why the number is below the 500 patients you know exist.',
      },
      {
        id: 'pbi-3-p2', type: 'computed', concept: 'data-profiling',
        prompt: 'Click **Column profiling based on top 1000 rows** in the status bar and switch to the **entire data set**. Now how many **unique** `patient_id` values are there (patients who appear exactly once)?',
        query: 'SELECT COUNT(*) FROM (SELECT patient_id FROM encounters GROUP BY patient_id HAVING COUNT(*) = 1)',
        tolerance: 0,
        hint: 'Unique ≠ distinct. Unique counts values that occur exactly once.',
        explanation: 'Over all 3,000 rows there are 500 distinct patients, and only a few of them have a single encounter. SQL: `SELECT COUNT(*) FROM (SELECT patient_id FROM encounters GROUP BY patient_id HAVING COUNT(*) = 1)`. In a fact table, a low unique count for a foreign key is normal.',
      },
      {
        id: 'pbi-3-p3', type: 'computed', concept: 'null-values',
        prompt: 'With **Column profile** on (entire data set), select `paid_amount`. How many **Empty** values does Column statistics show?',
        query: 'SELECT COUNT(*) FROM encounters WHERE paid_amount IS NULL',
        tolerance: 0,
        hint: 'View → Column profile, then click the paid_amount header. Column statistics is the left panel at the bottom.',
        explanation: 'Empty cells in a number column become **null**. These are pending claims, so they should stay null rather than being replaced with 0. SQL: `COUNT(*) WHERE paid_amount IS NULL`.',
      },
      {
        id: 'pbi-3-p4', type: 'computed', concept: 'unexpected-values',
        prompt: 'Load **transactions** and profile `amount` (entire data set). What is the **Min** value? Enter it **with its sign, to 2 decimals**.',
        query: 'SELECT ROUND(MIN(amount), 2) FROM transactions',
        tolerance: 0.01,
        hint: 'Spending is stored as negative numbers, so the minimum is the largest purchase.',
        explanation: 'The minimum is far below the normal range for its category (Travel tops out around -1,500). Filter `amount` to values below -1500 and look at `is_fraud`: every one is flagged. Profiling stats like Min and Max are how analysts spot outliers before they distort averages.',
      },
    ],
    quiz: [
      {
        id: 'pbi-3-q1', type: 'computed', concept: 'data-profiling',
        prompt: 'Profile `length_of_stay` in **encounters** over the **entire data set**. How many **Zero** values does Column statistics report?',
        query: 'SELECT COUNT(*) FROM encounters WHERE length_of_stay = 0',
        tolerance: 0,
        explanation: 'Only Inpatient stays have a length of stay. Every other encounter type is 0, which is expected, not a quality issue. Knowing *why* a zero exists matters before you average the column.',
      },
      {
        id: 'pbi-3-q2', type: 'computed', concept: 'null-values',
        prompt: 'Profile `credit_score` in **customers**. How many values are **Empty**?',
        query: 'SELECT COUNT(*) FROM customers WHERE credit_score IS NULL',
        tolerance: 0,
        explanation: 'These customers have no score on file. A credit-risk measure should show them separately ("No score") instead of treating them as 0, which would drag the average down.',
      },
      {
        id: 'pbi-3-q3', type: 'computed', concept: 'unexpected-values',
        prompt: 'In **transactions**, filter `amount` to **less than -1500**. How many rows remain?',
        query: 'SELECT COUNT(*) FROM transactions WHERE amount < -1500',
        tolerance: 0,
        explanation: 'No legitimate category goes below about -1,500, so these rows are outliers. They are all confirmed fraud (`is_fraud = 1`). Use a Number Filter, then read the row count in the status bar.',
      },
      {
        id: 'pbi-3-q4', type: 'mcq', concept: 'data-profiling',
        prompt: 'A table has 250,000 rows. Column distribution for `member_id` shows **1,000 distinct, 1,000 unique**, so a colleague concludes the column is a perfect key. What should you do?',
        choices: [
          'Agree; distinct = unique means no duplicates',
          'Switch to Column profiling based on entire data set and check again',
          'Remove duplicates to be safe',
          'Change the column type to Text',
        ],
        answer: 1,
        explanation: 'By default, profiling covers only the top 1,000 rows, so the numbers say nothing about the other 249,000. Profile the entire dataset first. Removing duplicates blindly could delete real rows, and the data type is not the issue.',
      },
      {
        id: 'pbi-3-q5', type: 'mcq', concept: 'import-errors',
        prompt: 'A UK supplier\'s file has `visit_date` values like 31/12/2025. In your US-locale file the column shows errors after Changed Type. What should you do?',
        choices: [
          'Replace errors with null',
          'Change the column type using Change Type → Using Locale, with Date and English (United Kingdom)',
          'Keep the column as Text',
          'Split the column by "/" and rebuild the date in DAX',
        ],
        answer: 1,
        explanation: 'Using Locale tells Power Query how to read day/month order for that column only. Replacing errors loses real dates. Keeping text breaks date logic, and splitting works but is a workaround the exam won\'t reward.',
      },
      {
        id: 'pbi-3-q6', type: 'mcq', concept: 'import-errors',
        prompt: 'Refresh fails with *Expression.Error: The column \'Paid Amount\' of the table wasn\'t found*. The source now calls it `paid_amt`. What is the most likely fix?',
        choices: [
          'Edit the Data source settings credentials',
          'Update the step that references "Paid Amount" (often Changed Type or Renamed Columns) to use the new name, or rename it back early in the query',
          'Switch to DirectQuery',
          'Turn on Column quality',
        ],
        answer: 1,
        explanation: 'This is a step-level error: a hard-coded column name no longer exists. Fix the step that names it, or add a Rename step right after Source so later steps keep working. Credentials, storage mode and profiling don\'t change column names.',
      },
      {
        id: 'pbi-3-q7', type: 'mcq', concept: 'null-values',
        prompt: 'Claims with a null `paid_amount` are still pending. A stakeholder asks for **average paid amount per claim**. How should you treat the nulls?',
        choices: [
          'Replace null with 0 in Power Query so every claim counts',
          'Leave them null so the average only includes adjudicated claims, and report the pending count separately',
          'Remove the rows from the model',
          'Replace null with the column average',
        ],
        answer: 1,
        explanation: 'Null means "not known yet". DAX AVERAGE (like SQL AVG) skips blanks, giving the average of paid claims. Replacing with 0 understates it, removing rows loses the charge data, and imputing the average invents money that was never received.',
      },
      {
        id: 'pbi-3-q8', type: 'mcq', concept: 'data-quality',
        prompt: 'A city column contains "Chicago", "chicago" and "Chicago " (trailing space). You need one row per city in a dimension table. What should you do before **Remove Duplicates**?',
        choices: [
          'Nothing: Remove Duplicates ignores case and spaces',
          'Apply Transform → Format → Trim, then Capitalize Each Word (or lowercase)',
          'Sort the column',
          'Change the type to Whole Number',
        ],
        answer: 1,
        explanation: 'Power Query comparisons are **case-sensitive** and treat spaces as characters, so all three would survive Remove Duplicates. Standardize first with Trim and a consistent case.',
      },
    ],
    takeaways: [
      'Turn on Column quality, distribution and profile, and switch profiling to the entire data set.',
      'Distinct = number of different values; unique = values that appear exactly once. Key columns need distinct = unique = rows.',
      'Fix nulls based on their business meaning; pending or unknown is often better left null.',
      'Step-level errors break the query (missing file or column); cell-level errors show as Error values (type or locale issues).',
    ],
    tips: [
      'Rename every cleaning step to say why, e.g. "Trim city names". Interviewers and teammates read Applied Steps like documentation.',
    ],
    reflection: 'Describe how you would profile a new claims extract before building a dashboard: which three profiling features you turn on, the setting you change, and what you would do with null paid amounts.',
  },
  // ------------------------------------------------------------------
  {
    id: 'pbi-4',
    title: 'Shaping tables: types, columns, grouping, pivoting and JSON',
    minutes: 60,
    downloads: ['encounters', 'providers'],
    objectives: [
      'Choose the right data type for IDs, codes, money and dates',
      'Add columns with Conditional Column, Column From Examples, Custom Column and Split Column',
      'Group and aggregate rows with Group By (basic and advanced)',
      'Pivot, unpivot and transpose, and convert semi-structured JSON into a table',
    ],
    body: `
## Data types are decisions

Power Query guesses types in the **Changed Type** step, based on the first 1,000 rows. Check every column. The header icon shows the type; click it to change it.

| Type | Use for | Watch out |
|---|---|---|
| **Whole Number** | counts, integer IDs, flags (0/1) | Codes with leading zeros (ZIP "02139") lose the zero, so use Text |
| **Decimal Number** | measurements, rates | Floating point, so tiny rounding differences can appear |
| **Fixed Decimal Number** (currency) | **money** | 4 fixed decimal places, so totals reconcile exactly |
| **Date** / **Date/Time** | dates, timestamps | Use Date when time is not needed: smaller model, simpler relationships to a Date table |
| **Text** | names, **codes** (ICD-10 "E11.9", MCC, SKU, ZIP) | Comparisons are case-sensitive |
| **True/False** | booleans | |

Rule: **if you would never do math on it, it is Text** (patient IDs can stay Whole Number because they join faster, but ZIP codes and diagnosis codes are Text).

## Transform tab vs Add Column tab

The two ribbons have many of the same buttons. **Transform** changes a column **in place**. **Add Column** keeps the original and adds a **new** column. For example, **Add Column → Date → Year** gives you a Year column and keeps \`encounter_date\`.

### Conditional Column (the CASE WHEN of Power Query)

**Add Column → Conditional Column**:

| | Column | Operator | Value | Output |
|---|---|---|---|---|
| If | total_charge | is greater than or equal to | 10000 | High |
| Else If | total_charge | is greater than or equal to | 1000 | Medium |
| Else | | | | Low |

The M it writes:

\`\`\`m
= Table.AddColumn(#"Changed Type", "charge_band",
    each if [total_charge] >= 10000 then "High"
    else if [total_charge] >= 1000 then "Medium"
    else "Low", type text)
\`\`\`

SQL: \`CASE WHEN total_charge >= 10000 THEN 'High' WHEN total_charge >= 1000 THEN 'Medium' ELSE 'Low' END\`. The dialog creates a column of type *any*, so set it to Text afterwards (or add \`type text\` as above).

### Column From Examples

**Add Column → Column From Examples → From Selection**. Type the result you want in the first one or two rows (e.g. type **2024** next to 2024-03-15), and Power Query **infers the transformation** and shows the M it chose (here \`Date.Year([encounter_date])\`). Always read the formula at the top of the pane before clicking OK.

### Custom Column

**Add Column → Custom Column** takes any M expression, e.g. \`[total_charge] - ([paid_amount] ?? 0)\`. (\`??\` means "if null, use this instead", like SQL \`COALESCE\`.)

### Split, Merge, Extract

- **Split Column → By Delimiter** (e.g. split "Dr. Maria Smith" at each space), by number of characters, by positions, or **into rows**.
- **Merge Columns** joins columns with a separator (useful for building a composite key, next lesson).
- **Extract** pulls text before or after a delimiter, first N characters, or a range.

## Group By

**Home (or Transform) → Group By**. **Basic** groups by one column with one aggregation. **Advanced** groups by several columns with several aggregations:

\`\`\`m
= Table.Group(Source, {"diagnosis"}, {
    {"Encounters", each Table.RowCount(_), Int64.Type},
    {"Total charge", each List.Sum([total_charge]), type nullable number},
    {"Avg charge", each List.Average([total_charge]), type nullable number}
  })
\`\`\`

Operations: Sum, Average, Median, Min, Max, **Count Rows**, **Count Distinct Rows**, **All Rows** (keeps a nested table per group).

> **Group in Power Query or in DAX?** Grouping in Power Query **changes the grain** of the table, and the detail is gone. Do it when you only ever need the summary, e.g. to shrink a huge table. Usually you load the detail and aggregate with **measures**, which can be sliced any way.

## Pivot, Unpivot, Transpose

| Operation | Before → after | Example |
|---|---|---|
| **Unpivot Columns** | wide → long (columns become attribute/value rows) | A budget sheet with Jan, Feb, Mar… columns → \`Month\`, \`Amount\` rows |
| **Pivot Column** | long → wide (values of one column become headers) | One row per patient with a column per encounter type |
| **Transpose** | rows ↔ columns, everything flips | A sheet with field names down column A |

Power BI wants **long** data, so unpivot is the one you'll use most. Select the ID columns and use **Unpivot Other Columns**: new month columns added next year are then picked up automatically. Note that **Unpivot drops null cells**.

In **Pivot Column → Advanced options**, the aggregation can be Count, Sum, etc., or **Don't Aggregate** (use it when each cell has at most one value). Missing combinations become null.

## Semi-structured data (JSON) to a table

APIs return nested **records** \`{ }\` and **lists** \`[ ]\`. Power Query shows them as clickable *Record* and *List* cells, and you flatten them step by step:

1. Click the **List** cell → **List Tools → Transform → To Table** (delimiter: None).
2. Click the **expand** icon (⇔) on the column header → choose fields and untick **Use original column name as prefix**.
3. For a column that holds **lists**, choose **Expand to New Rows**. For **records**, choose the fields.
4. Set the data types.

Practice file: copy this text into Notepad and save it as **signups.json** (Save as type: *All files*):

\`\`\`json
{
  "report": "weekly_signups",
  "generated": "2026-01-05",
  "weeks": [
    { "week": "2025-12-01", "channels": [ { "name": "Organic", "signups": 41 }, { "name": "Paid Search", "signups": 28 } ] },
    { "week": "2025-12-08", "channels": [ { "name": "Organic", "signups": 37 }, { "name": "Paid Search", "signups": 31 }, { "name": "Referral", "signups": 12 } ] },
    { "week": "2025-12-15", "channels": [ { "name": "Organic", "signups": 45 }, { "name": "Referral", "signups": 9 } ] }
  ]
}
\`\`\`

Then use **Get data → JSON**. You'll land on a Record. Click the **List** next to *weeks* → To Table → expand \`Column1\` (week, channels) → expand \`channels\` **to new rows** → expand \`name\`, \`signups\`.

## The Advanced Editor

**Home → Advanced Editor** shows the whole query as one \`let … in\` M expression. Each Applied Step is one line: \`StepName = function(PreviousStep, …)\`. You'll use it to paste code (like a date table), swap a hard-coded value for a parameter, or rename steps in bulk. Edit carefully: the comma at the end of each line matters.

> **Exam tip:** These skills appear as: select appropriate column **data types**; **create and transform columns**; **group and aggregate rows**; **pivot, unpivot, and transpose** data; **convert semi-structured data to a table**; use the **Advanced Editor** to modify M code. Classic scenario: a sheet has one column per month and you need a monthly trend → select the non-month columns → **Unpivot Other Columns**.

> **AI in practice:** Column From Examples is pattern-inference AI, and **Copilot in Fabric Dataflow Gen2** can write M steps from a sentence. In both cases, the check is the same: read the generated formula, then confirm a count or total against a known value, like you do in every exercise here.
`,
    resources: [
      yt('Power Query pivot unpivot group by tutorial', 'Pivot, unpivot and Group By in Power Query'),
      yt('Power Query JSON expand records lists to table', 'Convert JSON to a table in Power Query'),
      learn('power query unpivot columns', 'Unpivot columns (Power Query)'),
    ],
    practice: [
      {
        id: 'pbi-4-p1', type: 'computed', concept: 'conditional-column',
        prompt: 'In **encounters**, add a **Conditional Column** `charge_band`: **High** if `total_charge` ≥ 10000, else **Medium** if ≥ 1000, else **Low**. How many encounters are **High**?',
        query: 'SELECT COUNT(*) FROM encounters WHERE total_charge >= 10000',
        tolerance: 0,
        hint: 'Add Column → Conditional Column. To count, use the filter drop-down on charge_band (High only) and read the status bar, or Group By charge_band with Count Rows.',
        explanation: 'The conditional column is SQL `CASE WHEN total_charge >= 10000 THEN \'High\' …`. Order matters: the first true condition wins, so test the highest threshold first.',
      },
      {
        id: 'pbi-4-p2', type: 'computed', concept: 'column-from-examples',
        prompt: 'Use **Column From Examples** (From Selection, with `encounter_date` selected) to create a `year` column by typing the year of the first row. Then **Group By** `year` with **Count Rows**. How many encounters are in **2025**?',
        query: "SELECT COUNT(*) FROM encounters WHERE strftime('%Y', encounter_date) = '2025'",
        tolerance: 0,
        hint: 'After you type 2024 (or whatever the first date\'s year is), check that the formula at the top says Date.Year([encounter_date]).',
        explanation: 'Column From Examples inferred `Date.Year([encounter_date])`, which is the same as **Add Column → Date → Year → Year**. SQL: `GROUP BY strftime(\'%Y\', encounter_date)`.',
      },
      {
        id: 'pbi-4-p3', type: 'computed', concept: 'group-by',
        prompt: 'Right-click **encounters → Reference**, name it `Diagnosis Summary`. Use **Group By → Advanced**: group by `diagnosis`, with Count Rows, Sum of `total_charge` and **Average** of `total_charge`. What is the average charge for **Heart failure**, **rounded to 2 decimals**?',
        query: "SELECT ROUND(AVG(total_charge), 2) FROM encounters WHERE diagnosis = 'Heart failure'",
        tolerance: 0.01,
        hint: 'In Advanced mode, click "Add aggregation" for each new column.',
        explanation: '`Table.Group(Source, {"diagnosis"}, {{"Avg charge", each List.Average([total_charge])}, …})` is `SELECT diagnosis, AVG(total_charge) … GROUP BY diagnosis`. The result has 10 rows, one per diagnosis.',
      },
      {
        id: 'pbi-4-p4', type: 'computed', concept: 'pivot-unpivot',
        prompt: 'Reference **encounters** again as `Patient Mix`. **Group By (Advanced)** on `patient_id` **and** `encounter_type` with Count Rows named `visits`. Then select `encounter_type` → **Transform → Pivot Column**, Values column `visits`, Advanced → **Don\'t Aggregate**. How many patients have **null** in the `Inpatient` column (no inpatient stays)?',
        query: "SELECT (SELECT COUNT(*) FROM patients) - COUNT(DISTINCT patient_id) FROM encounters WHERE encounter_type = 'Inpatient'",
        tolerance: 0,
        hint: 'After pivoting you have one row per patient (500). Filter Inpatient to "null" and read the status bar.',
        explanation: 'Pivoting turns the four encounter types into columns. A patient with no inpatient rows has no value to put in that cell, so it is null. SQL equivalent: patients minus `COUNT(DISTINCT patient_id) WHERE encounter_type = \'Inpatient\'`.',
      },
      {
        id: 'pbi-4-p5', type: 'numeric', concept: 'semi-structured-data',
        prompt: 'Create **signups.json** from the lesson text and load it with **Get data → JSON**. Convert the `weeks` list to a table and expand it fully (channels → **Expand to New Rows** → name, signups). What is the **total of `signups`** across all rows?',
        answer: 203,
        tolerance: 0,
        hint: 'You should end with 7 rows (week, name, signups). Set signups to Whole Number, then Group By or check with a Table visual after loading.',
        explanation: 'Flattening goes: Record → List → To Table → expand records → expand nested lists to new rows → expand records again. Rows: 2 + 3 + 2 = 7 week–channel pairs; signups 41 + 28 + 37 + 31 + 12 + 45 + 9 = 203.',
      },
    ],
    quiz: [
      {
        id: 'pbi-4-q1', type: 'computed', concept: 'conditional-column',
        prompt: 'Using your `charge_band` column, how many encounters are **Low** (under 1,000)?',
        query: 'SELECT COUNT(*) FROM encounters WHERE total_charge < 1000',
        tolerance: 0,
        explanation: 'Low is the Else branch: everything that failed both "≥ 10000" and "≥ 1000", so `total_charge < 1000`. (Low is above 1,000 rows, so use Group By or Transform → Count Rows rather than the status bar.)',
      },
      {
        id: 'pbi-4-q2', type: 'computed', concept: 'pivot-unpivot',
        prompt: 'In `Patient Mix`, select `patient_id` and choose **Transform → Unpivot Other Columns**. How many rows does the result have? (Use **Transform → Count Rows** to read it, then delete that step.)',
        query: 'SELECT COUNT(*) FROM (SELECT DISTINCT patient_id, encounter_type FROM encounters)',
        tolerance: 0,
        explanation: 'Unpivot turns each non-null cell back into a row and **drops nulls**, so you get one row per patient–encounter type pair that actually occurred. That is the same row count as the Group By step before the pivot.',
      },
      {
        id: 'pbi-4-q3', type: 'computed', concept: 'split-column',
        prompt: 'Reference **providers**. Split `provider_name` **by delimiter: Space, each occurrence**. Keep only the third column (the last name) and **Remove Duplicates**. How many distinct last names remain?',
        query: "SELECT COUNT(DISTINCT substr(provider_name, instr(substr(provider_name, 5), ' ') + 5)) FROM providers",
        tolerance: 0,
        explanation: '"Dr. Maria Smith" splits into "Dr.", "Maria" and "Smith". Remove Duplicates on the last-name column is `SELECT DISTINCT last_name`. Several providers share a surname, so the count is below 40.',
      },
      {
        id: 'pbi-4-q4', type: 'mcq', concept: 'pivot-unpivot',
        prompt: 'A finance budget workbook has columns `Department`, `Account`, `Jan`, `Feb`, … `Dec`. You need a line chart of budget by month, and next year\'s file may add columns. What should you do in Power Query?',
        choices: [
          'Select the month columns and choose Unpivot Columns',
          'Select Department and Account and choose Unpivot Other Columns',
          'Transpose the table',
          'Pivot the Account column',
        ],
        answer: 1,
        explanation: '**Unpivot Other Columns** on the fixed ID columns writes M that unpivots "everything except these", so new month columns are included automatically. Unpivot Columns on selected months hard-codes their names. Transpose flips the whole table, and pivoting makes it wider, not longer.',
      },
      {
        id: 'pbi-4-q5', type: 'mcq', concept: 'data-types',
        prompt: 'A healthcare extract has `zip_code` values like 02139 and `diagnosis_code` values like E11.9. Which data types should you use?',
        choices: ['Whole Number for both', 'Text for both', 'Whole Number for ZIP, Text for diagnosis', 'Decimal Number for diagnosis'],
        answer: 1,
        explanation: 'Neither is used for math. A numeric ZIP loses its leading zero (02139 → 2139), and ICD-10 codes contain letters, so converting them would produce errors.',
      },
      {
        id: 'pbi-4-q6', type: 'mcq', concept: 'data-types',
        prompt: 'Monthly revenue totals in your report differ from the general ledger by a few cents because of floating-point rounding. Which data type should you use for the amount column?',
        choices: ['Decimal Number', 'Fixed Decimal Number', 'Text', 'Whole Number'],
        answer: 1,
        explanation: 'Fixed Decimal Number (shown as a currency icon) stores exactly 4 decimal places, so sums reconcile. Decimal Number is floating point. Text can\'t be summed, and Whole Number drops the cents.',
      },
      {
        id: 'pbi-4-q7', type: 'mcq', concept: 'semi-structured-data',
        prompt: 'After converting an API response to a table, a column `items` shows **List** in every row. You need one row per item. What should you do?',
        choices: [
          'Click the expand icon and choose Expand to New Rows',
          'Choose Extract Values with a comma delimiter',
          'Transpose the table',
          'Change the column type to Text',
        ],
        answer: 0,
        explanation: 'Expand to New Rows creates one row per list element (the other columns repeat). Extract Values concatenates the items into one text cell. Transpose and type changes don\'t unnest anything.',
      },
      {
        id: 'pbi-4-q8', type: 'mcq', concept: 'group-by',
        prompt: 'A product events table has 400 million rows, but every report only needs **daily active users by country**. You need to reduce the model size. What should you do?',
        choices: [
          'Group By date and country in Power Query with Count Distinct Rows of user_id, and load only the summary',
          'Load all rows and write a DISTINCTCOUNT measure',
          'Turn off Column profiling',
          'Use Transpose',
        ],
        answer: 0,
        explanation: 'When the detail is never needed, aggregating in Power Query changes the grain to one row per day and country, so the model stays tiny. Loading all rows and using a DISTINCTCOUNT measure works but keeps the 400M-row table. Profiling settings and Transpose don\'t affect model size.',
      },
    ],
    takeaways: [
      'Types are decisions: Text for codes, Fixed Decimal for money, Date for dates without time.',
      'Conditional Column = CASE WHEN; Column From Examples infers M you should read; Add Column keeps the original, Transform changes it in place.',
      'Group By changes the grain; prefer measures unless you only ever need the summary.',
      'Unpivot Other Columns turns wide sheets into long tables (and drops nulls); JSON is flattened by To Table plus expand steps.',
    ],
    tips: [
      'When a spreadsheet has dates or months as column headers, the answer is almost always Unpivot Other Columns. This pattern shows up in real finance work and on the exam.',
    ],
    reflection: 'Explain the difference between Pivot and Unpivot using the Patient Mix example, and why the unpivoted table had fewer rows than 500 patients × 4 types.',
  },
  // ------------------------------------------------------------------
  {
    id: 'pbi-5',
    title: 'Building fact and dimension tables',
    minutes: 60,
    downloads: ['encounters', 'patients', 'providers', 'transactions'],
    objectives: [
      'Classify tables and columns as facts or dimensions and state a fact table\'s grain',
      'Use Reference vs Duplicate correctly, with a staging query',
      'Create a dimension from a fact table and verify its key is unique',
      'Build a Date dimension in Power Query covering complete years',
    ],
    body: `
## Star schema in one picture

\`\`\`
              Dim Patient
                   |
Dim Provider — Fact Encounters — Dim Date
                   |
             Dim Diagnosis
\`\`\`

- A **fact table** records **events or measurements**: one row per encounter, transaction or subscription. It is long and narrow: **foreign keys** + **numeric values** (charges, amounts, days).
- A **dimension table** describes the **who / what / where / when**: patients, providers, diagnoses, dates. It is short and wide: one row per **key**, with descriptive columns used to filter and group.
- The **grain** is what one fact row means ("one row per encounter"). State it before you build anything.

Power BI's engine and DAX are designed for this shape. Filters flow from the **one** side (dimension) to the **many** side (fact). Star schemas give simpler DAX, faster visuals and fewer ambiguous relationships. Microsoft's guidance and PL-300 both assume it.

## Our practice data, classified

| Domain | Facts (events) | Dimensions (descriptions) |
|---|---|---|
| Healthcare | \`encounters\` (grain: one visit or stay) | \`patients\`, \`providers\`, diagnosis (hidden inside encounters), Date |
| Finance | \`transactions\` (grain: one transaction) | \`accounts\` → \`customers\`, merchant/category (inside transactions), Date |
| Product | \`events\` (one event), \`subscriptions\` (one subscription) | \`users\`, plan, Date |

Notice the diagnosis: \`diagnosis_code\` and \`diagnosis\` repeat on 3,000 fact rows. Pulling them into a small **Dim Diagnosis** is the textbook "create dimension tables" task.

\`accounts → customers\` is a **snowflake** (a dimension of a dimension). A common fix is to **merge** customer attributes into a single account dimension (next lesson).

## Reference vs Duplicate

| | **Duplicate** | **Reference** |
|---|---|---|
| What it creates | A copy of **all the steps** | A new query whose Source **is the output of the original** |
| Later changes to the original | Not inherited | **Inherited** |
| Use for | Trying an alternative version | Building several tables **from one cleaned base** |

The professional pattern is a **staging query**:

\`\`\`
stg_encounters  (source + type fixes; load disabled)
   ├── Reference → Fact Encounters  (drop descriptive text columns)
   └── Reference → Dim Diagnosis    (keep code + name, remove duplicates)
\`\`\`

Why not reference \`encounters\` directly and also delete \`diagnosis\` from it? Because Dim Diagnosis would then reference a query that no longer has the diagnosis column, and it would break. Reference the staging query, not a sibling.

## Keys

- A dimension key must be **unique and non-null**. Check it with Column distribution on the **entire data set**: distinct = unique = row count.
- **Natural keys** come from the business (diagnosis_code, NPI, account number). **Surrogate keys** are integers you create (**Add Column → Index Column → From 1**) when no clean natural key exists. Then merge them back into the fact.
- Power BI relationships use **one column** on each side. If uniqueness needs two columns (e.g. \`store_id\` + \`product_id\`), create a **composite key** with **Merge Columns** (e.g. "12|A55") in **both** tables.
- **Nulls in a dimension attribute** (e.g. unknown insurance) are best replaced with a visible "Unknown" label so they don't show up as a confusing (Blank).

## A Date dimension

Time intelligence (YTD, prior year) needs a proper **Date table**: one row per day, **no gaps**, covering **complete years**, with a unique Date column.

**Home → New Source → Blank Query → Advanced Editor**, paste, and name the query \`Dim Date\`:

\`\`\`m
let
    StartDate = #date(2024, 1, 1),
    EndDate   = #date(2025, 12, 31),
    Dates     = List.Dates(StartDate, Duration.Days(EndDate - StartDate) + 1, #duration(1, 0, 0, 0)),
    AsTable   = Table.FromList(Dates, Splitter.SplitByNothing(), {"Date"}),
    Typed     = Table.TransformColumnTypes(AsTable, {{"Date", type date}}),
    AddYear   = Table.AddColumn(Typed, "Year", each Date.Year([Date]), Int64.Type),
    AddMonthNo = Table.AddColumn(AddYear, "Month Number", each Date.Month([Date]), Int64.Type),
    AddMonth  = Table.AddColumn(AddMonthNo, "Month", each Date.ToText([Date], [Format = "MMM", Culture = "en-US"]), type text),
    AddDow    = Table.AddColumn(AddMonth, "Weekday Number", each Date.DayOfWeek([Date], Day.Monday) + 1, Int64.Type),
    AddWeekend = Table.AddColumn(AddDow, "Is Weekend", each if Date.DayOfWeek([Date], Day.Monday) >= 5 then 1 else 0, Int64.Type)
in
    AddWeekend
\`\`\`

To make the range follow the data, use \`StartDate = Date.StartOfYear(List.Min(stg_encounters[encounter_date]))\` and \`Date.EndOfYear(List.Max(...))\`. A DAX alternative, \`CALENDAR()\` / \`CALENDARAUTO()\`, comes in the Model module, along with **Mark as date table** and turning off **Auto date/time** (File → Options → Data Load).

## Hands-on: build the healthcare star

1. Load **patients**, **providers**, **encounters** with **Transform data**.
2. Rename \`encounters\` → \`stg_encounters\`. Right-click it → **Reference** → rename \`Fact Encounters\`. Reference it again → \`Dim Diagnosis\`.
3. **Dim Diagnosis**: select \`diagnosis_code\` and \`diagnosis\` → right-click → **Remove Other Columns** → **Home → Remove Rows → Remove Duplicates**.
4. **Fact Encounters**: remove the \`diagnosis\` text column (keep \`diagnosis_code\` as the key).
5. Right-click \`stg_encounters\` → untick **Enable load** (its name turns *italic*).
6. Create **Dim Date** with the M above. **Close & Apply**.
7. **Model view**: check that relationships exist from \`Fact Encounters\` to patients (\`patient_id\`), providers (\`provider_id\`) and Dim Diagnosis (\`diagnosis_code\`). Power BI auto-detects matching column names. Drag \`Fact Encounters[encounter_date]\` onto \`Dim Date[Date]\`. Every relationship should be **one-to-many (1 → many)** with the 1 on the dimension.

> **Exam tip:** Skills covered: **create fact tables and dimension tables**; **reference queries and duplicate queries**; **identify and create appropriate keys for relationships**. Scenario clues: "changes to the base query must flow to the new table" → Reference. "Independent copy to experiment" → Duplicate. "Relationship needs two columns" → merge into a single key column. "Relationship comes out many-to-many" → the dimension key isn't unique.

> **AI in practice:** If you ask an AI assistant to "design a star schema for my tables", it will produce a reasonable diagram. Your job is to check the **grain** and the **key uniqueness** with profiling, because an assistant can't see that \`diagnosis\` repeats or that a key has duplicates.
`,
    resources: [
      yt('Power BI star schema fact dimension tables power query', 'Star schema: facts and dimensions'),
      yt('Power Query reference vs duplicate query', 'Reference vs Duplicate queries'),
      learn('power bi star schema guidance', 'Understand star schema and its importance for Power BI'),
    ],
    practice: [
      {
        id: 'pbi-5-p1', type: 'computed', concept: 'dimension-tables',
        prompt: 'Build **Dim Diagnosis** as a Reference of `stg_encounters` (keep `diagnosis_code`, `diagnosis`, then Remove Duplicates). How many rows does it have?',
        query: 'SELECT COUNT(*) FROM (SELECT DISTINCT diagnosis_code, diagnosis FROM encounters)',
        tolerance: 0,
        hint: 'Select both columns with Ctrl+click → right-click → Remove Other Columns → Home → Remove Rows → Remove Duplicates.',
        explanation: 'SQL: `SELECT DISTINCT diagnosis_code, diagnosis FROM encounters`. Confirm the key with Column distribution: `diagnosis_code` should show distinct = unique = row count.',
      },
      {
        id: 'pbi-5-p2', type: 'computed', concept: 'date-dimension',
        prompt: 'Create **Dim Date** with the lesson\'s M code (complete years covering every encounter date). How many rows does it have?',
        query: "SELECT CAST(julianday(strftime('%Y', MAX(encounter_date)) || '-12-31') - julianday(strftime('%Y', MIN(encounter_date)) || '-01-01') + 1 AS INTEGER) FROM encounters",
        tolerance: 0,
        hint: 'Encounters run from early 2024 to late 2025. Complete years means 1 Jan of the first year to 31 Dec of the last. 2024 is a leap year.',
        explanation: '366 days (2024) + 365 days (2025). `List.Dates(StartDate, Duration.Days(EndDate - StartDate) + 1, #duration(1,0,0,0))`: the +1 includes the end date.',
      },
      {
        id: 'pbi-5-p3', type: 'computed', concept: 'date-dimension',
        prompt: 'After loading **Dim Date**, put **Sum of `Is Weekend`** in a card (or filter it in Power Query). How many weekend days are in the table?',
        query: "WITH RECURSIVE d(x) AS (SELECT date('2024-01-01') UNION ALL SELECT date(x, '+1 day') FROM d WHERE x < '2025-12-31') SELECT SUM(CASE WHEN strftime('%w', x) IN ('0', '6') THEN 1 ELSE 0 END) FROM d",
        tolerance: 0,
        hint: 'Date.DayOfWeek([Date], Day.Monday) returns 0 for Monday … 6 for Sunday, so 5 and 6 are Saturday and Sunday.',
        explanation: 'A 0/1 flag summed is a count. Weekday columns are useful in healthcare staffing (weekend ED volume) and product analytics (weekday vs weekend usage).',
      },
      {
        id: 'pbi-5-p4', type: 'computed', concept: 'star-schema',
        prompt: 'In Model view, confirm `Fact Encounters[provider_id]` → `providers[provider_id]` is one-to-many. Build a **Table** visual with `providers[specialty]` and **Sum of `Fact Encounters[total_charge]`**. What is the total for **Cardiology**, **rounded to 2 decimals**?',
        query: "SELECT ROUND(SUM(e.total_charge), 2) FROM encounters e JOIN providers p ON p.provider_id = e.provider_id WHERE p.specialty = 'Cardiology'",
        tolerance: 0.01,
        hint: 'If the totals are identical for every specialty, the relationship is missing. Drag provider_id from the fact onto providers in Model view.',
        explanation: 'The filter on `specialty` flows from the dimension (one side) to the fact (many side), the DAX equivalent of `JOIN providers … WHERE specialty = \'Cardiology\'`. Repeating totals on every row is the classic sign of a missing or inactive relationship.',
      },
      {
        id: 'pbi-5-p5', type: 'mcq', concept: 'reference-vs-duplicate',
        prompt: 'You will add a new cleaning step (trim city names) to `stg_customers` next month, and both `Dim Customer` and `Customer Segments` must pick it up automatically. How should those two queries be created?',
        choices: ['Duplicate stg_customers twice', 'Reference stg_customers twice', 'Copy and paste the M code into two blank queries', 'Append stg_customers to itself'],
        answer: 1,
        explanation: 'A referenced query starts from the original\'s output, so upstream changes flow down. Duplicates and pasted copies are independent snapshots of the steps, and each would need the fix added by hand. Append stacks rows, which is unrelated.',
      },
    ],
    quiz: [
      {
        id: 'pbi-5-q1', type: 'computed', concept: 'dimension-tables',
        prompt: 'Load **transactions** and create **Dim Merchant** by referencing it: keep `category` and `merchant`, then Remove Duplicates. How many rows does Dim Merchant have?',
        query: 'SELECT COUNT(*) FROM (SELECT DISTINCT category, merchant FROM transactions)',
        tolerance: 0,
        explanation: '`SELECT DISTINCT category, merchant FROM transactions`. Each merchant belongs to exactly one category (deposits use the merchant "Payroll"), so `merchant` is a valid natural key for this dimension.',
      },
      {
        id: 'pbi-5-q2', type: 'computed', concept: 'dimension-tables',
        prompt: 'Reference **patients** as `Dim Insurance`: keep only `insurance_type` and Remove Duplicates. How many rows remain (count the blank/unknown row too)?',
        query: 'SELECT COUNT(*) FROM (SELECT DISTINCT insurance_type FROM patients)',
        tolerance: 0,
        explanation: 'Four payer types plus one row for the missing value. Remove Duplicates keeps one blank row, just like `SELECT DISTINCT` keeps one NULL. Replace it with "Unknown" so report users see a label instead of (Blank).',
      },
      {
        id: 'pbi-5-q3', type: 'mcq', concept: 'fact-vs-dimension',
        prompt: 'A subscription app has `users` (one row per user: country, device, channel) and `events` (one row per in-app action with a timestamp). Which statement is correct?',
        choices: [
          'Both are dimension tables',
          '`events` is a fact table at the grain of one action; `users` is a dimension',
          '`users` is the fact table because it has more columns',
          'They should be merged into one table before loading',
        ],
        answer: 1,
        explanation: 'Facts record events at a stated grain and hold the foreign key (user_id). Dimensions describe the entities you filter by. Column count doesn\'t decide it. Merging user attributes onto 20k+ events would bloat the model and break the star shape.',
      },
      {
        id: 'pbi-5-q4', type: 'mcq', concept: 'keys',
        prompt: 'A `Store Product Prices` dimension is unique only on the combination of `store_id` and `product_id`. You need a relationship to the `Sales` fact. What should you do?',
        choices: [
          'Create two relationships, one per column',
          'Merge store_id and product_id into a single key column in both tables and relate on that column',
          'Set the relationship to many-to-many',
          'Remove duplicates on store_id',
        ],
        answer: 1,
        explanation: 'Power BI relationships use one column per side. A concatenated composite key (e.g. "12|A55") built with Merge Columns in both tables makes the dimension key unique. Two relationships would make one inactive, many-to-many hides the real problem, and removing duplicates on store_id deletes valid prices.',
      },
      {
        id: 'pbi-5-q5', type: 'multi', concept: 'date-dimension',
        prompt: 'Which properties should a Date table have for time intelligence? Select all that apply.',
        choices: [
          'One row per day with no gaps',
          'A unique Date column',
          'Complete years covering all fact dates',
          'Only the dates that appear in the fact table',
        ],
        answers: [0, 1, 2],
        explanation: 'DAX time-intelligence functions need a contiguous, unique date column spanning full years. Using only dates that occur in the facts leaves gaps (weekends with no transactions, for example) and breaks functions like SAMEPERIODLASTYEAR.',
      },
      {
        id: 'pbi-5-q6', type: 'mcq', concept: 'star-schema',
        prompt: 'After you load a product dimension, the relationship to `Sales` is created as **many-to-many**. What is the most likely cause?',
        choices: [
          'The product key has duplicate values in the dimension',
          'Auto date/time is on',
          'The dimension uses Import mode',
          'The fact table has too many rows',
        ],
        answer: 0,
        explanation: 'Power BI picks one-to-many only when the column on the "one" side is unique. Profile the key (distinct vs unique on the entire data set) and remove or fix duplicates. The other options don\'t affect cardinality detection.',
      },
      {
        id: 'pbi-5-q7', type: 'mcq', concept: 'reference-vs-duplicate',
        prompt: 'You want to test a completely different cleaning approach on `encounters` without any risk to the current query or the queries that depend on it. What should you do?',
        choices: ['Reference encounters', 'Duplicate encounters', 'Disable load on encounters', 'Rename encounters'],
        answer: 1,
        explanation: 'Duplicate makes an independent copy of all steps, so you can experiment freely. A Reference depends on the original, so it doesn\'t isolate the original from your changes upstream. Disabling load or renaming doesn\'t create a sandbox.',
      },
    ],
    takeaways: [
      'Facts = events at a stated grain with keys and numbers; dimensions = one row per key with descriptive attributes.',
      'Use a staging query (load disabled) and Reference it to build facts and dimensions; Duplicate for independent experiments.',
      'A dimension key must be unique and non-null; use a merged composite key or an index surrogate key when needed.',
      'A Date dimension is contiguous, unique and spans complete years.',
    ],
    tips: [
      'For portfolio projects, include a screenshot of your Model view star schema in the README. Hiring managers for analyst roles look for it.',
    ],
    reflection: 'Explain to an interviewer how you turned a flat encounters export into a star schema: which tables became dimensions, what the fact grain is, and why you used Reference with a staging query.',
  },
  // ------------------------------------------------------------------
  {
    id: 'pbi-6',
    title: 'Combining queries: merge, append and load settings',
    minutes: 55,
    downloads: ['patients', 'encounters', 'customers', 'accounts', 'transactions', 'users', 'subscriptions'],
    objectives: [
      'Merge queries with the right join kind and expand only the needed columns',
      'Explain why merges multiply rows or return no matches (keys, types, case)',
      'Append queries (and folders of files), knowing columns match by name',
      'Configure data loading: Enable load, Include in report refresh, query dependencies',
    ],
    body: `
## Merge = JOIN, Append = UNION ALL

You already know both from SQL:

| Power Query | SQL | Result |
|---|---|---|
| **Merge Queries** | \`JOIN\` | adds **columns** from another table by matching keys |
| **Append Queries** | \`UNION ALL\` | adds **rows** from another table with the same columns |

## Merge step by step

1. Select the left query → **Home → Merge Queries ▼**: **Merge Queries** (adds a step to this query) or **Merge Queries as New** (creates a new query, which is usually cleaner).
2. Top table: click the key column. Bottom table: pick the second query and click its key. (**Ctrl+click** several columns for a multi-column match, in the same order on both sides.)
3. Choose the **Join Kind**. The dialog shows *The selection matches X of Y rows*, which is your first sanity check.
4. A new column of nested **Table** values appears. Click its expand icon (⇔) → tick **only the columns you need** → untick *Use original column name as prefix*. (Or choose **Aggregate** to bring back, say, a Sum instead of rows.)

### Join kinds

| Join Kind | Keeps | SQL equivalent |
|---|---|---|
| **Left outer** (default) | all rows of the first table + matches | \`LEFT JOIN\` |
| **Right outer** | all rows of the second table + matches | \`RIGHT JOIN\` |
| **Full outer** | all rows from both | \`FULL OUTER JOIN\` |
| **Inner** | only matching rows | \`INNER JOIN\` |
| **Left anti** | rows of the first table with **no** match | \`LEFT JOIN … WHERE b.key IS NULL\` |
| **Right anti** | rows of the second table with **no** match | the reverse |

Anti joins answer "who is missing?": patients with no visits, accounts with no transactions, users who never subscribed.

### Why merges go wrong

- **Type mismatch**: a Text "101" never matches a Whole Number 101. You get 0 matches and all nulls. Set both key columns to the same type first.
- **Case and spaces**: exact matching is case-sensitive, so "chicago " ≠ "Chicago". Trim and standardize case. (**Fuzzy matching** in the merge dialog, with a similarity threshold and an ignore-case option, handles messy names, but check the results.)
- **Row multiplication**: if the **second** table has duplicate keys, each left row repeats once per match, exactly like SQL. Customers merged to accounts gives one row per account, not per customer.

### Merge or relationship?

For dimension lookups, prefer **relationships in the model** (star schema). Merge in Power Query when you are **flattening a snowflake** (e.g. putting customer segment on the account dimension), filtering at load time, or bringing a column into a table that has no relationship path.

## Append step by step

**Home → Append Queries ▼ → Append Queries as New** → **Two tables** or **Three or more tables**.

- Columns are matched **by name**, not position. A column that exists in only one table is filled with **null** for the other table's rows. Misspelled headers ("Amount" vs "amount") create two half-empty columns.
- Append keeps duplicates (UNION ALL). Add **Remove Duplicates** if you need SQL \`UNION\`.
- Monthly files in one folder? Use **Get data → Folder → Combine & Transform**. Power BI builds a *Sample File* query, a *Transform Sample File* query and a function, then appends every file automatically. New files dropped in the folder are picked up on refresh.

## Configure data loading

Right-click a query in the Queries pane:

| Option | When to untick it |
|---|---|
| **Enable load** | Staging and helper queries that other queries reference but report users never need. The name turns *italic*, and the query still runs when needed. |
| **Include in report refresh** | Static tables that never change (a hand-made mapping table) or a very slow source you refresh deliberately. |

Other tools:

- **View → Query dependencies** shows the lineage diagram (source → staging → fact/dim).
- Right-click → **Move to group** organizes queries into folders such as *Staging*, *Facts* and *Dimensions*.
- Fewer loaded columns and rows means a faster, smaller model. Remove columns you won't use **before** loading.

## Hands-on

Load all the downloads above (Transform data), then:

1. **Encounters + insurance**: select \`encounters\` → **Merge Queries as New** → encounters.\`patient_id\` ↔ patients.\`patient_id\`, **Left outer** → expand only \`insurance_type\` → **Group By** \`insurance_type\`, Sum of \`total_charge\`.
2. **Never subscribed**: \`users\` → Merge as New with \`subscriptions\` on \`user_id\`, **Left anti**.
3. **Row multiplication**: \`customers\` → Merge as New with \`accounts\` on \`customer_id\`, Left outer → expand \`account_id\`, \`account_type\`.
4. **Location list**: Reference \`patients\` and \`customers\`, keep \`city\` and \`state\` in each → **Append Queries as New** → Remove Duplicates.
5. Untick **Enable load** on the helper queries from step 4 and check **View → Query dependencies**.

> **Exam tip:** Skills covered: **merge and append queries**; **identify and create appropriate keys for relationships**; **configure data loading for queries**. Scenario keys: "rows from table A that have no match in B" → Left anti. "Combine 12 monthly files with the same columns" → Folder connector or Append. "The query is only used by other queries and must not appear in the model" → disable Enable load. "A merge returns only nulls" → check that the key data types match.

> **AI in practice:** When an AI assistant writes a join for you (in SQL or M), always check the **row count** before and after. An unexpected increase means duplicate keys on the right side, and the assistant won't notice. This is the most common silent error in analyst work.
`,
    resources: [
      yt('Power Query merge queries join kinds left anti explained', 'Merge queries and join kinds'),
      yt('Power BI combine files from folder append queries', 'Append queries and the Folder connector'),
      learn('power query merge queries overview join kinds', 'Merge queries overview (Power Query)'),
    ],
    practice: [
      {
        id: 'pbi-6-p1', type: 'computed', concept: 'merge-queries',
        prompt: 'Merge **encounters** (left) with **patients** on `patient_id` (**Left outer**), expand `insurance_type`, then **Group By** `insurance_type` with Sum of `total_charge`. What is the total charge for **Medicare** patients, **rounded to 2 decimals**?',
        query: "SELECT ROUND(SUM(e.total_charge), 2) FROM encounters e LEFT JOIN patients p ON p.patient_id = e.patient_id WHERE p.insurance_type = 'Medicare'",
        tolerance: 0.01,
        hint: 'Merge Queries as New → choose patient_id in both grids → Left outer. Expand only insurance_type (untick the prefix option).',
        explanation: '`SELECT p.insurance_type, SUM(e.total_charge) FROM encounters e LEFT JOIN patients p … GROUP BY p.insurance_type`. Left outer keeps all 3,000 encounters. Patients with unknown insurance form their own blank group.',
      },
      {
        id: 'pbi-6-p2', type: 'computed', concept: 'merge-queries',
        prompt: 'Merge **users** (first) with **subscriptions** on `user_id` using **Left anti**. How many users never subscribed? (Use **Transform → Count Rows**, because the result is above 1,000 rows.)',
        query: 'SELECT COUNT(*) FROM users u WHERE NOT EXISTS (SELECT 1 FROM subscriptions s WHERE s.user_id = u.user_id)',
        tolerance: 0,
        hint: 'Left anti keeps rows of the first table that have no match in the second.',
        explanation: 'Left anti is `SELECT … FROM users u LEFT JOIN subscriptions s ON … WHERE s.user_id IS NULL`. In product analytics this is the "never converted" audience, often the target for an upgrade campaign.',
      },
      {
        id: 'pbi-6-p3', type: 'computed', concept: 'merge-keys',
        prompt: 'Merge **customers** (first) with **accounts** on `customer_id` (Left outer) and expand `account_id` and `account_type`. How many rows does the result have?',
        query: 'SELECT COUNT(*) FROM customers c LEFT JOIN accounts a ON a.customer_id = c.customer_id',
        tolerance: 0,
        hint: 'Customers has 400 rows. Customers with several accounts repeat once per account.',
        explanation: 'The key is unique in customers but **not** in accounts, so the merge multiplies rows, just like a SQL join. The new table\'s grain is one row per account. Always compare row counts before and after a merge.',
      },
      {
        id: 'pbi-6-p4', type: 'computed', concept: 'append-queries',
        prompt: 'Reference **patients** and **customers**, keep only `city` and `state` in each, then **Append Queries as New** and **Remove Duplicates**. How many rows are in the location list?',
        query: 'SELECT COUNT(*) FROM (SELECT city, state FROM patients UNION SELECT city, state FROM customers)',
        tolerance: 0,
        hint: 'Both queries must use identical column names (city, state) or the append will create extra null-filled columns.',
        explanation: 'Append + Remove Duplicates is SQL `UNION` (Append alone is `UNION ALL`). Both datasets use the same cities, so the result is a small shared location dimension.',
      },
    ],
    quiz: [
      {
        id: 'pbi-6-q1', type: 'computed', concept: 'merge-queries',
        prompt: 'Merge **transactions** (first) with **accounts** on `account_id` using **Inner**, expand `account_type`, and Group By `account_type` with Sum of `amount`. What is the total for **Credit Card**, **with its sign, rounded to 2 decimals**?',
        query: "SELECT ROUND(SUM(t.amount), 2) FROM transactions t JOIN accounts a ON a.account_id = t.account_id WHERE a.account_type = 'Credit Card'",
        tolerance: 0.01,
        explanation: '`SELECT a.account_type, SUM(t.amount) FROM transactions t INNER JOIN accounts a … GROUP BY a.account_type`. Credit card activity has no deposits, so the total is negative spending.',
      },
      {
        id: 'pbi-6-q2', type: 'computed', concept: 'merge-queries',
        prompt: 'Using your Left anti result (users who never subscribed), how many of them came from **Paid Search** (`acquisition_channel`)?',
        query: "SELECT COUNT(*) FROM users u WHERE u.acquisition_channel = 'Paid Search' AND NOT EXISTS (SELECT 1 FROM subscriptions s WHERE s.user_id = u.user_id)",
        tolerance: 0,
        explanation: 'Filter the anti-join result on `acquisition_channel`. A marketing analyst would compare this against Paid Search spend to judge whether that channel brings users who convert.',
      },
      {
        id: 'pbi-6-q3', type: 'mcq', concept: 'merge-keys',
        prompt: 'You merge `Claims[member_id]` with `Members[member_id]`. The dialog says *The selection matches 0 of 48,210 rows*, though you know the IDs exist in both. What is the most likely cause?',
        choices: [
          'The join kind should be Full outer',
          'The key columns have different data types (e.g. Text vs Whole Number)',
          'Members has privacy level Organizational',
          'Column profiling is based on the top 1,000 rows',
        ],
        answer: 1,
        explanation: 'Power Query only matches equal values of the same type, and "1001" (text) ≠ 1001 (number). Set both keys to the same type before merging. Changing the join kind wouldn\'t create matches, privacy levels raise a firewall error rather than 0 matches, and profiling doesn\'t affect merges.',
      },
      {
        id: 'pbi-6-q4', type: 'mcq', concept: 'append-queries',
        prompt: 'Finance receives one CSV of card transactions per month in a SharePoint folder, all with the same columns. The report must include new months automatically. What should you do?',
        choices: [
          'Import each file separately and merge them',
          'Use the SharePoint folder (or Folder) connector and Combine files, which appends them',
          'Use DirectQuery on the CSV files',
          'Transpose each file',
        ],
        answer: 1,
        explanation: 'The Folder / SharePoint folder connectors append every file through a generated function, and new files are included on refresh. Merging adds columns, not rows. DirectQuery doesn\'t support CSV, and Transpose is unrelated.',
      },
      {
        id: 'pbi-6-q5', type: 'mcq', concept: 'configure-data-loading',
        prompt: 'Query `stg_claims` is referenced by `Fact Claims` and `Dim Payer` but should **not** appear as a table in the model. What should you do?',
        choices: [
          'Delete stg_claims',
          'Right-click stg_claims and clear Enable load',
          'Clear Include in report refresh on stg_claims',
          'Hide stg_claims in Report view',
        ],
        answer: 1,
        explanation: 'Disabling load keeps the query available to its references but doesn\'t load it into the model. Deleting it breaks the references. Clearing "Include in report refresh" still loads a (stale) table, and hiding still stores the data and uses memory.',
      },
      {
        id: 'pbi-6-q6', type: 'mcq', concept: 'configure-data-loading',
        prompt: 'A large ICD-10 reference table from a slow web source changes once a year. You want the daily refresh to skip it while keeping it in the model. What should you configure?',
        choices: [
          'Clear Enable load',
          'Clear Include in report refresh for that query',
          'Set its storage mode to DirectQuery',
          'Append it to the fact table',
        ],
        answer: 1,
        explanation: '"Include in report refresh" off means the loaded table keeps its last data during refreshes, which suits rarely changing reference data. Clearing Enable load would remove it from the model, DirectQuery would query the slow source on every visual, and appending makes no sense for a lookup.',
      },
      {
        id: 'pbi-6-q7', type: 'multi', concept: 'merge-queries',
        prompt: 'You need the list of **patients who have no encounters**. Which merges return it? Select all that apply.',
        choices: [
          'patients (first) merged with encounters, Left anti',
          'encounters (first) merged with patients, Right anti',
          'patients (first) merged with encounters, Inner',
          'encounters (first) merged with patients, Left outer',
        ],
        answers: [0, 1],
        explanation: 'Anti joins return non-matching rows of one side: Left anti returns the first table\'s unmatched rows, and Right anti returns the second table\'s. Inner returns only patients *with* encounters, and Left outer from encounters keeps encounters, not missing patients.',
      },
      {
        id: 'pbi-6-q8', type: 'mcq', concept: 'merge-vs-relationship',
        prompt: 'Your model has `Fact Transactions` → `Dim Account` → `Dim Customer` (a snowflake). Report users mostly filter by customer segment. What does Microsoft\'s star schema guidance suggest?',
        choices: [
          'Merge the customer attributes (e.g. segment) into Dim Account in Power Query, making one denormalized dimension',
          'Merge all customer and account columns into Fact Transactions',
          'Append Dim Customer to Dim Account',
          'Keep the snowflake and set all relationships to both directions',
        ],
        answer: 0,
        explanation: 'Flattening a snowflaked dimension into one dimension with a merge gives a clean star. Pushing attributes into the fact bloats it. Append stacks unrelated rows, and bi-directional filters add ambiguity and slow performance.',
      },
    ],
    takeaways: [
      'Merge = JOIN (add columns); Append = UNION ALL (add rows, matched by column name).',
      'Pick the join kind deliberately; anti joins find what is missing.',
      'Key types must match, case and spaces matter, and duplicate keys on the right multiply rows. Check row counts.',
      'Disable load for staging queries; turn off Include in report refresh only for static data.',
    ],
    tips: [
      'Write the expected row count before every merge (e.g. "should stay 3,000"), then compare. This one habit catches most join bugs in SQL and Power Query alike.',
      'Use Merge Queries as New while learning: the original queries stay untouched and the lineage in Query dependencies is easier to read.',
    ],
    reflection: 'Explain to a teammate the difference between merging and appending, give one healthcare, finance or product example of each, and describe how you would catch a merge that silently duplicated rows.',
  },
];
