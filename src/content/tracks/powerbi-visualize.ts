import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const ms = (q: string, title: string) => ({ title: `Microsoft Learn search: ${title}`, url: `https://learn.microsoft.com/en-us/search/?terms=${encodeURIComponent(q)}`, kind: 'docs' as const });
const STUDY_GUIDE = { title: 'PL-300 study guide (skills measured)', url: 'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300', kind: 'reading' as const };

// Shared SQL fragments that mirror the Power BI model used in this module.
const ENC_PROV = 'encounters e JOIN providers pr ON pr.provider_id = e.provider_id';
const ENC_PAT = 'encounters e JOIN patients p ON p.patient_id = e.patient_id';
const TXN_CUST = 'transactions t JOIN accounts a ON a.account_id = t.account_id JOIN customers c ON c.customer_id = a.customer_id';

export const pbiVisualizeLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'pbi-14',
    title: 'Building report visuals, themes and conditional formatting',
    minutes: 75,
    downloads: ['encounters', 'patients', 'providers'],
    objectives: [
      'Pick the right visual for a question (trend, comparison, part-to-whole, distribution, single KPI)',
      'Format visuals and apply a report theme, including a custom JSON theme',
      'Apply conditional formatting with gradients, rules and field values, and avoid the "Percent" rule trap',
      'Sort visuals correctly and know when (and when not) to use custom visuals from AppSource',
      'Build the first page of a hospital operations report',
    ],
    body: `
## Where this fits in PL-300

"Visualize and analyze the data" is **25–30%** of the exam. This lesson covers the "Create reports" skills: *identify and implement appropriate visualizations, format and configure visuals, use a custom visual, apply and customize a theme, configure conditional formatting, apply sorting*. Keep the [study guide](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300) open and tick skills off as you go.

## Set up the hospital operations model

1. **Home → Get data → Text/CSV** and load **encounters.csv**, **patients.csv** and **providers.csv**.
2. Open **Model view** (left rail). Power BI usually auto-detects \`encounters[patient_id] → patients[patient_id]\` and \`encounters[provider_id] → providers[provider_id]\`, both **one-to-many**, single direction. If not, drag one column onto the other.
3. Delete any extra relationship it might guess (for example on \`city\`; encounters has no city, so you should not see one).
4. In **Report view**, select the encounters table in the Data pane and add measures with **Home → New measure**:

\`\`\`dax
Encounters = COUNTROWS(encounters)
Total Charges = SUM(encounters[total_charge])
Total Paid = SUM(encounters[paid_amount])            -- blanks (pending claims) are ignored
Collection Rate = DIVIDE([Total Paid], [Total Charges])
Avg LOS (Inpatient) =
    CALCULATE(AVERAGE(encounters[length_of_stay]), encounters[encounter_type] = "Inpatient")
\`\`\`

Set **Collection Rate** to Percentage format (Measure tools → % button) and the currency measures to Currency. Formatting the **measure** once means every visual shows it correctly.

## Choosing a visual

| Question the stakeholder asks | Visual | Avoid |
|---|---|---|
| "How did it change over time?" | **Line chart** (continuous date axis) | Pie, table |
| "Which is biggest?" (compare categories) | **Bar chart** (horizontal, sorted) or column chart | 3-D anything |
| "What's the one number?" | **Card** (or the newer card visual with several callouts) | A big table |
| "What makes up the whole?" (few parts) | **Stacked bar**, 100% stacked bar, donut only if ≤ 4 slices | Pie with 10 slices |
| "How are values distributed? Any outliers?" | Column chart of **bins**, **scatter chart** | Line chart |
| "Is A related to B?" | **Scatter chart** | Two separate charts |
| "Exact numbers for many rows" | **Table** or **Matrix** (matrix = pivot table) | A chart with 40 bars |
| "Where?" | **Map / Filled map / Azure Maps** (needs clean geography) | Map with 3 points |
| "Progress to target" | **KPI** or **Gauge** visual | Pie |

If you know Excel: **Matrix = PivotTable**, **Table = a filtered range**, **slicer = slicer**. If you know SQL: every visual is a \`GROUP BY\` of the fields in its axis/rows, and the measure is the aggregate.

## Formatting: the Format pane

Select a visual → **Visualizations pane → Format visual** (paintbrush). Two tabs:

- **Visual**: axes, data labels, markers, colors, legend, gridlines.
- **General**: title, subtitle, effects (background, border, shadow), **alt text**, header icons.

Good defaults for business reports: sorted bars, data labels instead of gridlines, short **action titles** ("Orthopedics bills the most"), and one accent color for the thing you want people to look at.

### Sorting

Click the visual's **More options (…) → Sort axis** → choose the field and Ascending/Descending. Month names sort alphabetically (April, August…) unless the text column has **Sort by column** set to a month-number column (Column tools → Sort by column). That modeling fix is what makes visuals sort chronologically.

## Report themes

A theme sets colors, fonts and visual defaults for the whole report.

- **View → Themes** → pick a built-in theme, **Customize current theme**, **Browse for themes** (import a \`.json\` file) or **Save current theme**.
- Companies often hand you a brand theme JSON. A minimal one looks like this:

\`\`\`json
{
  "name": "Lakeside Health",
  "dataColors": ["#1F4E79", "#2E86AB", "#A23B72", "#F18F01", "#6C757D"],
  "background": "#FFFFFF",
  "foreground": "#1B1B1B",
  "tableAccent": "#1F4E79",
  "good": "#2E7D32", "neutral": "#F9A825", "bad": "#C62828"
}
\`\`\`

Themes are the right answer whenever the exam asks how to apply **consistent** colors/fonts across reports with the least effort. Formatting each visual by hand is the wrong answer.

## Conditional formatting

Right-click a measure in a table/matrix's **Columns/Values** well → **Conditional formatting**, or in **Format visual → Cell elements**, turn on Background color / Font color / Data bars / Icons / Web URL and click **fx**. Three *format styles*:

| Format style | Use it when | Example |
|---|---|---|
| **Gradient** | a smooth scale is enough | low collection rate = light, high = dark |
| **Rules** | you have business thresholds | Collection Rate < 0.60 → red |
| **Field value** | a measure decides the color | a DAX measure returns \`"#C62828"\` or \`"#2E7D32"\` |

\`\`\`dax
Collection Color =
    IF([Collection Rate] < 0.6, "#C62828", "#2E7D32")
\`\`\`

> **Exam tip:** In **Rules**, each rule has a type: **Number** or **Percent**. *Percent* means "percent of the way between the lowest and highest value shown", **not** the measure's own percentage. For a measure formatted as %, choose **Number** and type the decimal (0.6). This trap shows up in practice and on the exam.

Conditional formatting isn't only for tables: bar/column colors, titles (via **fx → Field value**) and card values support it too.

## Custom visuals (AppSource)

**Visualizations pane → … (Get more visuals) → AppSource** or **Import a visual from a file** (\`.pbiviz\`).

- **Certified** visuals have passed Microsoft code review (for example, they don't send data to external services).
- Power BI admins can block uncertified visuals or publish approved **organizational visuals**.
- Prefer built-in visuals. Use a custom visual only when no built-in visual answers the question; each one is a dependency your company has to trust.

## Build: hospital operations page 1

Lay out one page, top to bottom:

1. **Cards**: Encounters, Total Charges, Total Paid, Collection Rate, Avg LOS (Inpatient).
2. **Line chart**: Encounters by \`encounter_date\` (Year → Month).
3. **Bar chart**: Total Charges by \`providers[specialty]\`, sorted descending.
4. **Matrix**: rows \`patients[insurance_type]\`, values Encounters, Total Charges, Collection Rate, with conditional formatting on Collection Rate.
5. A title text box and a short subtitle saying what period the data covers.

You'll add interactivity next lesson and storytelling the one after.
`,
    resources: [
      STUDY_GUIDE,
      ms('power bi conditional formatting tables', 'Conditional formatting in tables'),
      yt('power bi report themes json conditional formatting tutorial', 'Power BI themes and conditional formatting'),
    ],
    practice: [
      {
        id: 'pbi-14-p1', type: 'computed', concept: 'choose-visuals',
        prompt: 'Build a **clustered bar chart** with `providers[specialty]` on the Y-axis and your **Total Charges** measure on the X-axis. Sort it descending by Total Charges. What is the value of the **top bar**, rounded to **2 decimals**?',
        query: `SELECT MAX(s) FROM (SELECT SUM(e.total_charge) AS s FROM ${ENC_PROV} GROUP BY pr.specialty)`,
        tolerance: 0.01,
        hint: 'Check the relationship encounters[provider_id] → providers[provider_id] exists. Sort with More options (…) → Sort axis → Total Charges → Sort descending. Turn on data labels or hover for the exact value.',
        explanation: 'Specialty filters providers, and the one-to-many relationship passes that filter to encounters, so each bar is `SUM(encounters[total_charge])` for that specialty. SQL: `SELECT specialty, SUM(total_charge) FROM encounters JOIN providers … GROUP BY specialty ORDER BY 2 DESC`. Without the relationship every bar would show the same grand total, a classic sign of a missing or wrong relationship.',
      },
      {
        id: 'pbi-14-p2', type: 'computed', concept: 'conditional-formatting',
        prompt: 'Create a **matrix** with rows `patients[insurance_type]` and values **Collection Rate** (`DIVIDE([Total Paid], [Total Charges])`). Add conditional formatting: **Background color → Format style: Rules → If value < 0.6 (type: Number) then red**. Including the blank insurance row, **how many rows turn red**?',
        query: `SELECT COUNT(*) FROM (SELECT SUM(e.paid_amount) / SUM(e.total_charge) AS r FROM ${ENC_PAT} GROUP BY p.insurance_type) WHERE r < 0.6`,
        tolerance: 0,
        hint: 'Right-click Collection Rate in the Values well → Conditional formatting → Background color. Pick Rules, set "is less than", value 0.6, and change the type drop-down from Percent to Number.',
        explanation: 'Medicaid, Self-pay and the blank (unknown insurance) row are under 60%. If you left the rule type as **Percent**, Power BI would compare each value to 60% of the way between the lowest and highest value shown, and you would get a different set of red rows. Also notice that pending claims (blank `paid_amount`) count in charges but not in paid, which pulls every rate down slightly.',
      },
      {
        id: 'pbi-14-p3', type: 'computed', concept: 'format-visuals',
        prompt: 'In the same matrix, what is the **Collection Rate for Medicaid**? Enter it **as a percentage with 1 decimal**, e.g. 12.3.',
        query: `SELECT 100.0 * SUM(e.paid_amount) / SUM(e.total_charge) FROM ${ENC_PAT} WHERE p.insurance_type = 'Medicaid'`,
        tolerance: 0.05,
        hint: 'Format the measure as Percentage with 1 decimal place (Measure tools → Format → Percentage, decimal places 1).',
        explanation: '`Collection Rate = DIVIDE([Total Paid], [Total Charges])` evaluated for Medicaid patients. Formatting belongs on the measure, so every visual shows the same rounding.',
      },
      {
        id: 'pbi-14-p4', type: 'computed', concept: 'filters-top-n',
        prompt: 'Make a **table** visual with `providers[provider_name]` and **Total Charges**. In the **Filters pane**, on the provider_name filter for this visual, choose **Filter type: Top N → Show items: Top 5 → By value: Total Charges** and click Apply filter. What does the table\'s **Total** row show, rounded to 2 decimals?',
        query: `SELECT SUM(s) FROM (SELECT SUM(e.total_charge) AS s FROM ${ENC_PROV} GROUP BY pr.provider_name ORDER BY s DESC LIMIT 5)`,
        tolerance: 0.01,
        hint: 'Expand provider_name under "Filters on this visual". Drag Total Charges into the "By value" box.',
        explanation: 'A visual-level Top N filter removes the other providers from the visual, so the total is the sum of the five largest. SQL: `… GROUP BY provider_name ORDER BY SUM(total_charge) DESC LIMIT 5`, then sum. Totals in Power BI are recalculated over the filtered context, not added up from the rows you see (here they happen to match because SUM is additive).',
      },
    ],
    quiz: [
      {
        id: 'pbi-14-q1', type: 'mcq', concept: 'choose-visuals',
        prompt: 'A clinic director wants to see whether monthly emergency visits have been rising over the past 24 months. Which visual should you use?',
        choices: ['Pie chart of visits by month', 'Line chart with month on a continuous date axis', 'Matrix with months as columns', 'Card showing total visits'],
        answer: 1,
        explanation: 'Trends over time belong on a line chart. A pie with 24 slices is unreadable, a matrix makes the reader do the visual work, and a card hides the trend completely.',
      },
      {
        id: 'pbi-14-q2', type: 'mcq', concept: 'themes',
        prompt: 'Your bank\'s brand team gives you approved colors and fonts. You need all 12 of your Power BI reports to use them, with the least development effort. What should you do?',
        choices: ['Format each visual\'s colors manually', 'Create a JSON report theme and import it via View → Themes → Browse for themes in each report', 'Use conditional formatting with field values on every visual', 'Install a custom visual from AppSource'],
        answer: 1,
        explanation: 'A theme file is reusable and sets data colors, fonts and visual defaults in one step. Manual formatting does not scale and drifts. Conditional formatting is for data-driven colors, not branding. Custom visuals do not change report styling.',
      },
      {
        id: 'pbi-14-q3', type: 'mcq', concept: 'conditional-formatting',
        prompt: 'You add a Rules-based background color: "If value < 60 **Percent** then red" on a Collection Rate measure that ranges from 31% to 77%. Some rows above 60% turn red. Why?',
        choices: ['Power BI cannot format percentage measures', 'In Rules, "Percent" means a position within the min–max range of values shown, not the measure\'s own value', 'Conditional formatting ignores totals', 'The measure must be a calculated column'],
        answer: 1,
        explanation: 'With the Percent rule type, 60 means "60% of the way from the minimum to the maximum" (about 31% + 0.6 × 46 ≈ 58.6% here, and it moves whenever the data or filters change). Use type **Number** with 0.6 to compare the actual rate.',
      },
      {
        id: 'pbi-14-q4', type: 'multi', concept: 'conditional-formatting',
        prompt: 'Which **format styles** can you choose for conditional background color in a table visual? Select all that apply.',
        choices: ['Gradient', 'Rules', 'Field value', 'Bookmark', 'Bins'],
        answers: [0, 1, 2],
        explanation: 'Gradient, Rules and Field value are the three format styles. Bookmarks capture report state and bins group numeric values; neither is a conditional-formatting option.',
      },
      {
        id: 'pbi-14-q5', type: 'computed', concept: 'choose-visuals',
        prompt: 'Build a **column chart** of **Encounters** by `encounter_date` at the **Month** level, with a filter or slicer on **Year = 2025**. What is the value of the **tallest** column?',
        query: "SELECT MAX(n) FROM (SELECT COUNT(*) AS n FROM encounters WHERE encounter_date >= '2025-01-01' AND encounter_date < '2026-01-01' GROUP BY substr(encounter_date, 1, 7))",
        tolerance: 0,
        explanation: 'Drill to Month (or remove Year/Quarter/Day from the date hierarchy) with the year filtered to 2025, then sort by Encounters or hover. SQL: `GROUP BY substr(encounter_date,1,7)` for 2025, then take the max. The top two months differ by only one encounter, so check carefully.',
      },
      {
        id: 'pbi-14-q6', type: 'computed', concept: 'format-visuals',
        prompt: 'Add a **card** with **Total Paid** and filter the page to `providers[specialty]` = **Emergency Medicine**. What does the card show, rounded to 2 decimals? (Pending claims have a blank `paid_amount`.)',
        query: `SELECT SUM(e.paid_amount) FROM ${ENC_PROV} WHERE pr.specialty = 'Emergency Medicine'`,
        tolerance: 0.01,
        explanation: '`Total Paid = SUM(encounters[paid_amount])`; SUM ignores blanks just as SQL SUM ignores NULLs. The page filter on providers[specialty] flows to encounters through the relationship.',
      },
      {
        id: 'pbi-14-q7', type: 'mcq', concept: 'custom-visuals',
        prompt: 'Your hospital\'s Power BI admin allows only certified custom visuals. You need a visual that is not built in. What should you do first?',
        choices: ['Download any .pbiviz file from GitHub and import it', 'Check AppSource for a certified visual that meets the need, or ask the admin to add one as an organizational visual', 'Ask users to install it on their PCs', 'Rebuild the visual in Excel and paste a picture'],
        answer: 1,
        explanation: 'Certified visuals passed Microsoft\'s code review, and organizational visuals are admin-approved for everyone. Importing an unvetted file breaks policy (and may be blocked). Users do not install visuals locally, and a pasted picture loses interactivity.',
      },
      {
        id: 'pbi-14-q8', type: 'mcq', concept: 'sorting',
        prompt: 'Your column chart shows months in the order April, August, December… What is the best fix?',
        choices: ['Rename months with numbers like "01-Jan"', 'Set the month-name column\'s Sort by column to a month-number column, then sort the axis by month', 'Use a pie chart instead', 'Sort the visual by the measure descending'],
        answer: 1,
        explanation: 'Sort by column (Column tools) makes text months sort chronologically everywhere they are used. Renaming works but is clumsy, a pie does not fix order, and sorting by the measure answers a different question.',
      },
    ],
    takeaways: [
      'Pick the visual from the question: trend → line, compare → sorted bar, one number → card, exact rows → table/matrix.',
      'Format measures once (currency, %), and use a JSON theme for consistent branding across reports.',
      'Conditional formatting has Gradient, Rules and Field value styles. In Rules, use type Number for real thresholds.',
      'Prefer built-in visuals. Custom visuals should be certified or organizational.',
    ],
    tips: [
      'Write every chart title as the takeaway ("Medicaid collects 55% of charges"), not the field list ("Collection Rate by insurance_type"). Hiring managers notice.',
    ],
    reflection: 'A nurse manager asks for "a dashboard with everything". Explain how you would choose 4–5 visuals for her, and how you would use conditional formatting to point her eye at problems.',
  },
  // ------------------------------------------------------------------
  {
    id: 'pbi-15',
    title: 'Interactivity: slicers, interactions, drill, bookmarks and tooltips',
    minutes: 75,
    downloads: ['customers', 'accounts', 'transactions'],
    objectives: [
      'Use slicers (including sync slicers across pages) and the Filters pane at visual, page and report level',
      'Edit interactions between visuals: filter, highlight or none',
      'Set up drill-down on hierarchies and drill-through to a detail page',
      'Build bookmarks with buttons and the Selection pane, and add report-page tooltips',
    ],
    body: `
## PL-300 skills in this lesson

From "Enhance reports for usability and storytelling": *configure bookmarks, create custom tooltips, edit and configure interactions between visuals, configure sync slicers, group and layer visuals by using the Selection pane, drill down into data using interactive visuals*, plus "apply slicing and filtering" from Create reports.

## Set up the finance model

Load **customers.csv**, **accounts.csv**, **transactions.csv**. In Model view confirm:

- \`customers[customer_id]\` 1 → * \`accounts[customer_id]\`
- \`accounts[account_id]\` 1 → * \`transactions[account_id]\`

Measures (on transactions):

\`\`\`dax
Txn Count = COUNTROWS(transactions)
Spend =
    -CALCULATE(
        SUM(transactions[amount]),
        KEEPFILTERS(transactions[category] <> "Deposit")
    )
Fraud Count = SUM(transactions[is_fraud])
Avg Txn Amount = -AVERAGE(transactions[amount])
\`\`\`

Spending amounts are negative in the data, so \`Spend\` flips the sign. **KEEPFILTERS** matters: without it, the category filter inside CALCULATE would *replace* a category slicer selection instead of combining with it (module 2 covers this in depth).

## Filtering: slicers and the Filters pane

| Tool | Scope | Who sees it |
|---|---|---|
| **Slicer** visual | the page (and other pages if synced) | on the canvas, obvious to users |
| Filters pane: **visual** level | one visual | in the Filters pane |
| Filters pane: **page** level | every visual on the page | in the Filters pane |
| Filters pane: **all pages** (report) | the whole report | in the Filters pane |

SQL view: every filter adds to the \`WHERE\` clause of every query the affected visuals send.

Slicer styles: list, drop-down, tile/buttons, between (numbers and dates), relative date ("last 3 months"). In Format visual → Slicer settings you can turn on **Single select** or **Select all**.

### Sync slicers

**View → Sync slicers** opens a pane listing every page. For a slicer, tick **Sync** (the selection carries over) and **Visible** (the slicer appears on that page). Typical setup: a Segment slicer visible on the overview page but synced (hidden) on the detail pages, so the detail pages stay filtered.

## Edit interactions

By default, clicking a data point **cross-filters** or **cross-highlights** the other visuals on the page. Bar and column charts default to **highlight** (the rest of the bar fades but stays visible).

Select the *source* visual → **Format → Edit interactions**. Small icons appear on every other visual:

| Icon | Behavior |
|---|---|
| **Filter** (funnel) | target shows only the selected data |
| **Highlight** (chart with partial fill) | target shows the full data with the selected part highlighted |
| **None** (circle with a line) | target ignores clicks on the source |

Use **None** for "context" visuals that should always show the big picture, such as a company-wide KPI card. Note that *slicers* still filter it; edit interactions only controls click-selections from the source visual (and you can also set it from a slicer as the source).

## Drill-down vs drill-through

| | Drill-down | Drill-through |
|---|---|---|
| Where | same visual | jumps to another **page** |
| Needs | a **hierarchy** (date hierarchy or several fields in the axis) | a target page with a field in its **Drill through** well |
| Example | Year → Quarter → Month on a spend chart | right-click "Taco Lab" → *Merchant detail* page |

**Drill-down:** put \`txn_date\` (date hierarchy) on a column chart's X-axis. The visual header shows arrows: **Drill down** (turn on, then click a bar), **Go to the next level**, **Expand all down one level**, **Drill up**.

**Drill-through:**

1. Add a new page "Merchant detail". Drag \`transactions[merchant]\` into **Build visual → Drill through** on that page.
2. **Keep all filters** (on by default) passes *all* filters from the source visual, including slicers, to the target page. Turn it off to pass only the drilled value.
3. Power BI adds a **Back** button automatically.
4. On any page, right-click a merchant data point → **Drill through → Merchant detail**.

## Bookmarks, buttons and the Selection pane

- **View → Selection** lists every object on the page. Use it to **rename**, **hide/show**, **group** and change **layer order** and **tab order**.
- **View → Bookmarks → Add** captures the page state. In a bookmark's **…** menu: **Data** (filters, slicers, sort, drill state), **Display** (visibility, spotlight), **Current page**, and **All visuals / Selected visuals**. Uncheck **Data** if a bookmark should only show/hide things without resetting the user's slicer choices.
- **Insert → Buttons** gives buttons whose **Action** can be: Back, Bookmark, Drill through, Page navigation, Q&A, Web URL. In Desktop you Ctrl+click buttons; in the service a plain click works.

Classic pattern: a "Chart / Table" toggle. Put a chart and a table in the same place, create one bookmark with the table hidden and one with the chart hidden (Display only), and wire two buttons to them.

## Report-page tooltips

Default tooltips show the fields of the visual. A **report-page tooltip** shows a whole mini page when you hover:

1. New page → **Format page → Page information → Allow use as tooltip** = On; **Canvas settings → Type: Tooltip** (small size).
2. Put a few visuals/cards on it (e.g. Txn Count, Avg Txn Amount).
3. On the main visual: **Format visual → General → Tooltips → Type: Report page → Page: <your tooltip page>**.

The tooltip page is filtered by the data point you hover over.

> **Exam tip:** Questions often hide the answer in the scope words. "Only on this visual" → visual-level filter. "All pages" → report-level filter or sync slicers. "Clicking X should not change Y" → Edit interactions → None. "Show details on another page" → drill-through. "Switch between views" → bookmarks + buttons.
`,
    resources: [
      ms('power bi drillthrough report page', 'Drill-through in Power BI'),
      yt('power bi bookmarks buttons selection pane sync slicers tutorial', 'Bookmarks, buttons and sync slicers'),
      yt('power bi report page tooltip edit interactions tutorial', 'Report-page tooltips and edit interactions'),
    ],
    practice: [
      {
        id: 'pbi-15-p1', type: 'computed', concept: 'slicers',
        prompt: 'Add two slicers: `customers[segment]` set to **Private** and `transactions[category]` set to **Travel**. A card shows **Spend** (defined with KEEPFILTERS as in the lesson). What does the card show, rounded to 2 decimals?',
        query: `SELECT -SUM(t.amount) FROM ${TXN_CUST} WHERE c.segment = 'Private' AND t.category = 'Travel'`,
        tolerance: 0.01,
        hint: 'The segment slicer filters customers → accounts → transactions through the two relationships.',
        explanation: 'Both slicers act like `WHERE c.segment = \'Private\' AND t.category = \'Travel\'`. If your Spend measure used `CALCULATE(…, transactions[category] <> "Deposit")` without KEEPFILTERS, the category slicer would be overridden and you would see all Private spend instead.',
      },
      {
        id: 'pbi-15-p2', type: 'computed', concept: 'edit-interactions',
        prompt: 'Clear the slicers. Add a bar chart of **Spend by category** and a card with **Fraud Count**. Select the bar chart → **Format → Edit interactions** → set the card to **None**. Now set the segment slicer to **Affluent** and click the **Dining** bar. What does the card show?',
        query: `SELECT SUM(t.is_fraud) FROM ${TXN_CUST} WHERE c.segment = 'Affluent'`,
        tolerance: 0,
        hint: 'With None, clicks on the bar chart are ignored by the card. The slicer still applies.',
        explanation: 'Edit interactions only controls cross-filtering from the selected source visual. The card ignores the Dining click but is still filtered by the Affluent slicer, so it shows all Affluent fraud. Set the interaction to Filter and it would show Affluent Dining fraud only.',
      },
      {
        id: 'pbi-15-p3', type: 'computed', concept: 'drill-through',
        prompt: 'Create a page **Merchant detail** with `transactions[merchant]` in the **Drill through** well (leave **Keep all filters** On) and a card showing **Txn Count**. On the main page, set a `customers[state]` slicer to **TX**, then right-click **Taco Lab** in a Spend-by-merchant visual → **Drill through → Merchant detail**. What does the card show?',
        query: `SELECT COUNT(*) FROM ${TXN_CUST} WHERE t.merchant = 'Taco Lab' AND c.state = 'TX'`,
        tolerance: 0,
        hint: 'Keep all filters passes the slicer selection too, not only the merchant you right-clicked.',
        explanation: 'With Keep all filters On, the target page receives merchant = Taco Lab **and** state = TX. Turn it Off and the card would show all Taco Lab transactions. Check the Filters pane on the target page to see which filters arrived.',
      },
      {
        id: 'pbi-15-p4', type: 'computed', concept: 'drill-down',
        prompt: 'Clear the slicers. Build a column chart of **Spend** with `txn_date` (date hierarchy) on the X-axis. Turn on **Drill down**, click **2025**, then **Qtr 4**. What is the value for **December**, rounded to 2 decimals?',
        query: "SELECT -SUM(amount) FROM transactions WHERE category <> 'Deposit' AND txn_date >= '2025-12-01' AND txn_date < '2026-01-01'",
        tolerance: 0.01,
        hint: 'The drill arrow (down arrow in a circle) in the visual header turns on drill mode. Then click a column to go one level deeper for that value only.',
        explanation: 'Drill down filters to the clicked member and shows the next level. "Go to the next level" instead shows the next level for *all* members (all Decembers combined across years), which would give a different number. SQL: `WHERE txn_date >= \'2025-12-01\' AND txn_date < \'2026-01-01\'`.',
      },
    ],
    quiz: [
      {
        id: 'pbi-15-q1', type: 'mcq', concept: 'edit-interactions',
        prompt: 'A page has a "Fraud Count" card that must always show the total for the selected slicers, even when users click bars in the category chart. What should you do?',
        choices: ['Add a visual-level filter to the card', 'Select the category chart, choose Format → Edit interactions, and set the card to None', 'Turn off "Keep all filters"', 'Create a bookmark with Data unchecked'],
        answer: 1,
        explanation: 'Edit interactions → None stops clicks on the chart from affecting the card while slicers still apply. A visual-level filter fixes a value but doesn\'t stop cross-filtering. Keep all filters is a drill-through setting. Bookmarks do not change interactions.',
      },
      {
        id: 'pbi-15-q2', type: 'mcq', concept: 'sync-slicers',
        prompt: 'Your product report has five pages. A Country slicer on the Overview page must filter all five pages but should be visible only on Overview. What should you configure?',
        choices: ['A report-level filter in the Filters pane', 'Sync slicers: Sync on all five pages, Visible only on Overview', 'Copy the slicer to every page', 'Drill-through with Keep all filters'],
        answer: 1,
        explanation: 'Sync slicers lets the user pick the country once on Overview and carries the selection to all pages without showing the slicer there. A report-level filter would work technically, but users would have to change it in the Filters pane, not on the canvas. Copied slicers are independent unless you sync them.',
      },
      {
        id: 'pbi-15-q3', type: 'mcq', concept: 'bookmarks',
        prompt: 'You create bookmarks "Show chart" and "Show table" for a toggle. Users complain that clicking the toggle resets their segment slicer. What should you change?',
        choices: ['Delete the slicer', 'In each bookmark\'s options, clear Data so the bookmark only applies Display state', 'Use drill-through instead', 'Set the bookmarks to All visuals'],
        answer: 1,
        explanation: 'The Data option captures filters and slicer selections. Clearing it keeps the user\'s current filters while the bookmark still hides/shows visuals. All visuals makes the problem broader, not smaller.',
      },
      {
        id: 'pbi-15-q4', type: 'mcq', concept: 'report-page-tooltips',
        prompt: 'When users hover over a provider in a bar chart, they should see a small panel with that provider\'s encounter count, average length of stay and a mini trend line. What should you build?',
        choices: ['A drill-through page', 'A report page with "Allow use as tooltip" on and Canvas type Tooltip, then set the bar chart\'s Tooltips type to Report page', 'A bookmark', 'Add three fields to the Tooltips well'],
        answer: 1,
        explanation: 'Report-page tooltips can contain several visuals, including a trend line, and are filtered by the hovered data point. Fields in the Tooltips well only add text values. Drill-through needs a click and leaves the page.',
      },
      {
        id: 'pbi-15-q5', type: 'mcq', concept: 'selection-pane',
        prompt: 'Two visuals overlap and the one you need is hidden behind the other. You also need a screen reader to reach visuals in a logical order. Which tool handles both?',
        choices: ['Sync slicers pane', 'Selection pane (layer order and tab order)', 'Bookmarks pane', 'Performance analyzer'],
        answer: 1,
        explanation: 'The Selection pane controls layer order (which object is on top), visibility, grouping and tab order for keyboard and screen-reader users.',
      },
      {
        id: 'pbi-15-q6', type: 'computed', concept: 'report-page-tooltips',
        prompt: 'Build a report-page tooltip with a card showing **Avg Txn Amount** (`-AVERAGE(transactions[amount])`). Attach it to a bar chart of Spend by **merchant**. Hover over **Roadtrip Rentals**. What does the card show, rounded to 2 decimals?',
        query: "SELECT -AVG(amount) FROM transactions WHERE merchant = 'Roadtrip Rentals'",
        tolerance: 0.01,
        explanation: 'The tooltip page is filtered to the hovered merchant, so the card shows the average transaction for Roadtrip Rentals. SQL: `SELECT -AVG(amount) FROM transactions WHERE merchant = \'Roadtrip Rentals\'`.',
      },
      {
        id: 'pbi-15-q7', type: 'computed', concept: 'edit-interactions',
        prompt: 'Page has a column chart of **Spend by customers[segment]** and a bar chart of **Spend by category**, default interactions (highlight). Click the **Mass** column. In the category chart, what is the value of the **highlighted (dark) part of the Shopping bar**, rounded to 2 decimals?',
        query: `SELECT -SUM(t.amount) FROM ${TXN_CUST} WHERE c.segment = 'Mass' AND t.category = 'Shopping'`,
        tolerance: 0.01,
        explanation: 'Highlight keeps the full Shopping bar (all segments) faded and draws the Mass portion dark. Hover the bar to see both values. SQL for the dark part: `WHERE segment = \'Mass\' AND category = \'Shopping\'`.',
      },
      {
        id: 'pbi-15-q8', type: 'multi', concept: 'buttons',
        prompt: 'Which **actions** can you assign to a button in Power BI Desktop? Select all that apply.',
        choices: ['Bookmark', 'Page navigation', 'Drill through', 'Web URL', 'Refresh the data source', 'Publish to web'],
        answers: [0, 1, 2, 3],
        explanation: 'Button actions include Back, Bookmark, Drill through, Page navigation, Q&A and Web URL. Refreshing data and publishing are not button actions.',
      },
    ],
    takeaways: [
      'Filters have scope: visual, page, all pages, plus slicers (sync them to cover several pages).',
      'Edit interactions sets Filter, Highlight or None per target visual; slicers still apply.',
      'Drill-down moves through a hierarchy in the same visual; drill-through jumps to a detail page and (by default) keeps all filters.',
      'Bookmarks + buttons + Selection pane build toggles and guided views; report-page tooltips show mini pages on hover.',
    ],
    tips: [
      'Rename every visual in the Selection pane ("Card - Fraud Count"). Bookmarks, tab order and teammates all get easier.',
    ],
    reflection: 'Explain to a finance manager the difference between clicking a bar (cross-filter/highlight), drilling down, and drilling through, using a spend-by-merchant example.',
  },
  // ------------------------------------------------------------------
  {
    id: 'pbi-16',
    title: 'Usability: navigation, mobile, accessibility and storytelling',
    minutes: 60,
    downloads: ['users', 'subscriptions'],
    objectives: [
      'Add page navigation with a page navigator or buttons, and design a mobile layout',
      'Make reports accessible: alt text, tab order, contrast, markers and not relying on color alone',
      'Know report settings such as personalized visuals and automatic page refresh',
      'Structure a report as a story that ends in a recommendation',
    ],
    body: `
## PL-300 skills in this lesson

*Configure navigation for a report, design and configure Power BI reports for accessibility, design reports for mobile devices, enable personalized visuals, configure automatic page refresh*, plus the storytelling that interviewers care about most.

## Set up the product model

Load **users.csv** and **subscriptions.csv**. Relationship: \`users[user_id]\` → \`subscriptions[user_id]\`. Because each user has at most one subscription, Power BI may detect it as **one-to-one** (both directions). That is fine for this lesson.

\`\`\`dax
Users = COUNTROWS(users)
Subscribers = COUNTROWS(subscriptions)
Conversion % = DIVIDE([Subscribers], [Users])
Churned = CALCULATE(COUNTROWS(subscriptions), subscriptions[status] = "canceled")
Churn % = DIVIDE([Churned], [Subscribers])
Active MRR = CALCULATE(SUM(subscriptions[monthly_price]), subscriptions[status] = "active")
\`\`\`

## Navigation

- **Insert → Buttons → Navigator → Page navigator** creates one button per page and **updates itself** when you add, rename or hide pages.
- **Bookmark navigator** does the same for a group of bookmarks.
- Or use a single button with **Action → Page navigation** for a custom layout.
- Hide helper pages (tooltip pages, drill-through pages) by right-clicking the page tab → **Hide page**; they still work, but users don't land on them by accident.

## Mobile layout

**View → Mobile layout** opens a phone-shaped canvas. Drag visuals from the Page visuals pane onto it, resize, and optionally restyle them for mobile. Pages without a mobile layout still open on phones, just in landscape web view. Put the 3–4 KPIs a manager checks on the train at the top.

## Accessibility

| Practice | Where |
|---|---|
| **Alt text** on every visual (what it shows and the takeaway) | Format visual → General → Alt text (supports a measure via fx for dynamic text) |
| **Tab order** that follows reading order; hide decorative shapes from tab order | View → Selection → Tab order |
| **Titles and labels** on every visual | Format visual |
| **Contrast**: text at least 4.5:1 against its background | theme colors |
| **Don't rely on color alone**: add **markers** (different shapes) to lines, data labels, or icons | Format visual → Markers |
| Avoid red/green as the only signal (about 1 in 12 men has a color-vision deficiency) | theme / conditional formatting |
| Sort tables and keep the number of visuals per page manageable | report design |

Keyboard users press **Ctrl+F6** to move between page sections and **Tab** between visuals; screen readers read the alt text and title. "Show as a table" (Alt+Shift+F11) lets them read the data.

## Report settings worth knowing

- **Personalize visuals** (File → Options and settings → Options → Current file → Report settings): lets consumers in the service change a visual's type, fields or aggregation **for themselves** without edit rights. Good for self-service; their changes don't affect anyone else.
- **Automatic page refresh**: refreshes visuals on a timer or change detection. It works with **DirectQuery** (and some streaming sources), not Import, and admins can set minimum intervals.
- **Export data**, **filters pane visibility** and **cross-report drillthrough** are also per-report settings.

## Storytelling with a recommendation

Good analyst reports read like an argument, not a data dump:

1. **Headline**: the one finding, as the page title. "Referral users convert at 26%, Paid Search at 16%."
2. **Evidence**: 2–4 visuals that prove it (conversion by channel, trend, volume).
3. **So what**: size the opportunity (users × gap).
4. **Recommendation**: a concrete action with an owner and a metric to watch. "Shift 10% of Paid Search budget to the referral program; track conversion monthly."
5. **Caveats**: what the data can't tell you (correlation, small groups, date range).

Use a consistent layout (KPIs top-left, because people read in a Z pattern), white space, and the same color for the same thing on every page.

> **Exam tip:** "Pages are added often and navigation must stay current with minimal effort" → **page navigator**. "Users want to change chart types without edit permission" → **personalized visuals**. "Visuals must update every minute from a DirectQuery source" → **automatic page refresh**.
`,
    resources: [
      ms('power bi accessible reports', 'Designing accessible Power BI reports'),
      yt('power bi page navigator mobile layout tutorial', 'Page navigator and mobile layout'),
      yt('storytelling with data dashboard design tips', 'Storytelling with data'),
    ],
    practice: [
      {
        id: 'pbi-16-p1', type: 'computed', concept: 'storytelling',
        prompt: 'Build a bar chart of **Conversion %** by `users[acquisition_channel]`, sorted descending. What is the conversion rate of the **top** channel? Enter it **as a percentage with 1 decimal**, e.g. 12.3.',
        query: 'SELECT MAX(r) FROM (SELECT 100.0 * COUNT(s.subscription_id) / COUNT(*) AS r FROM users u LEFT JOIN subscriptions s ON s.user_id = u.user_id GROUP BY u.acquisition_channel)',
        tolerance: 0.05,
        hint: '`Conversion % = DIVIDE([Subscribers], [Users])`, formatted as a percentage with 1 decimal.',
        explanation: 'For each channel, users who have a subscription ÷ all users. SQL: `COUNT(s.subscription_id) / COUNT(*)` with a LEFT JOIN. This is the headline of your story: the best channel converts about 10 points better than the worst.',
      },
      {
        id: 'pbi-16-p2', type: 'computed', concept: 'storytelling',
        prompt: 'Add a column chart of **Churn %** by `users[device]`. What is churn for **Web**? Enter it **as a percentage with 1 decimal**.',
        query: "SELECT 100.0 * SUM(CASE WHEN s.status = 'canceled' THEN 1 ELSE 0 END) / COUNT(*) FROM subscriptions s JOIN users u ON u.user_id = s.user_id WHERE u.device = 'Web'",
        tolerance: 0.05,
        hint: '`Churn % = DIVIDE([Churned], [Subscribers])`, where Churned counts subscriptions with status "canceled".',
        explanation: 'Churn is a rate among **subscribers**, not among all users. Dividing by all users would make churn look tiny. Always say the denominator out loud when you present a rate.',
      },
      {
        id: 'pbi-16-p3', type: 'computed', concept: 'format-visuals',
        prompt: 'Add a KPI card for **Active MRR** (sum of `monthly_price` for active subscriptions). What does it show?',
        query: "SELECT SUM(monthly_price) FROM subscriptions WHERE status = 'active'",
        tolerance: 0.01,
        hint: '`Active MRR = CALCULATE(SUM(subscriptions[monthly_price]), subscriptions[status] = "active")`',
        explanation: 'MRR (monthly recurring revenue) counts only active subscriptions. Put it top-left: it is the number a product leader looks at first.',
      },
      {
        id: 'pbi-16-p4', type: 'mcq', concept: 'storytelling',
        prompt: 'Which page title best follows storytelling practice for the conversion chart?',
        choices: ['Conversion % by acquisition_channel', 'Channel Analysis', 'Referral users convert at ~26%, Paid Search at ~16%: shift budget toward referrals', 'Dashboard v3 FINAL'],
        answer: 2,
        explanation: 'An action title states the finding and implies the recommendation. Field-list titles make the reader do the analysis, and vague titles say nothing.',
      },
    ],
    quiz: [
      {
        id: 'pbi-16-q1', type: 'mcq', concept: 'mobile-layout',
        prompt: 'Sales managers open your report on their phones and must see three KPI cards stacked vertically. What should you do?',
        choices: ['Create a separate report for phones', 'Use View → Mobile layout and arrange the three cards on the phone canvas', 'Set the page size to Letter', 'Turn on personalized visuals'],
        answer: 1,
        explanation: 'The mobile layout is a phone-specific arrangement of the same report page. A separate report doubles maintenance; page size and personalization do not create a phone view.',
      },
      {
        id: 'pbi-16-q2', type: 'mcq', concept: 'accessibility',
        prompt: 'Screen-reader users report that pressing Tab jumps between visuals in a random order and stops on decorative shapes. What should you configure?',
        choices: ['Alt text on each visual', 'Tab order in the Selection pane, hiding decorative items from tab order', 'A high-contrast theme', 'Bookmarks'],
        answer: 1,
        explanation: 'Tab order (View → Selection → Tab order) controls keyboard navigation, and you can remove decorative items from it. Alt text is also important, but it does not fix the order.',
      },
      {
        id: 'pbi-16-q3', type: 'multi', concept: 'accessibility',
        prompt: 'A line chart compares readmission rates for four insurance types using four colors. Which changes improve accessibility? Select all that apply.',
        choices: ['Turn on markers with a different shape per line', 'Add alt text describing the takeaway', 'Use red and green as the main contrasting colors', 'Add data labels or a direct legend', 'Remove the title to save space'],
        answers: [0, 1, 3],
        explanation: 'Markers, alt text and labels mean color is not the only signal. Red/green is the most common color-vision problem, and removing the title hurts everyone.',
      },
      {
        id: 'pbi-16-q4', type: 'mcq', concept: 'navigation',
        prompt: 'You add a new page to a report almost every month. The navigation bar must always list all visible pages with the least maintenance. What should you use?',
        choices: ['One button per page with Page navigation actions', 'A page navigator (Insert → Buttons → Navigator → Page navigator)', 'Bookmarks for each page', 'Drill-through'],
        answer: 1,
        explanation: 'The page navigator updates automatically as pages are added, renamed or hidden. Individual buttons and bookmarks must be added by hand each time.',
      },
      {
        id: 'pbi-16-q5', type: 'mcq', concept: 'personalized-visuals',
        prompt: 'Analysts with view-only access want to swap a bar chart for a table and add a field, just for themselves, without changing the published report. What should you enable?',
        choices: ['Edit permission on the workspace', 'Personalize visuals in the report settings', 'Automatic page refresh', 'Sync slicers'],
        answer: 1,
        explanation: 'Personalized visuals let consumers change visuals for their own view only. Edit permission is too broad; the other options are unrelated.',
      },
      {
        id: 'pbi-16-q6', type: 'computed', concept: 'storytelling',
        prompt: 'In the Conversion % by channel chart, which channel is **lowest**? Enter its conversion rate **as a percentage with 1 decimal**.',
        query: 'SELECT MIN(r) FROM (SELECT 100.0 * COUNT(s.subscription_id) / COUNT(*) AS r FROM users u LEFT JOIN subscriptions s ON s.user_id = u.user_id GROUP BY u.acquisition_channel)',
        tolerance: 0.05,
        explanation: 'Paid Search converts worst. Together with the top channel this gives the gap your recommendation is built on. Note it also has many users, so the gap matters in absolute numbers too.',
      },
      {
        id: 'pbi-16-q7', type: 'mcq', concept: 'automatic-page-refresh',
        prompt: 'A hospital bed-occupancy page must update every minute. The model imports data from a CSV export every night. What must change before automatic page refresh can help?',
        choices: ['Nothing; turn it on for Import mode', 'Use a DirectQuery (or supported streaming) source for the data; automatic page refresh does not apply to Import', 'Add a refresh button', 'Publish to web'],
        answer: 1,
        explanation: 'Automatic page refresh re-queries the source, so it needs DirectQuery or a supported real-time source. Imported data only changes when the dataset is refreshed.',
      },
      {
        id: 'pbi-16-q8', type: 'mcq', concept: 'storytelling',
        prompt: 'You found that iOS subscribers churn more than Web subscribers. What is the strongest way to close the report page?',
        choices: ['End with the chart and no comment', 'Recommend a specific action (e.g. test an iOS onboarding fix), name the metric to watch, and note the caveat that the difference may not be causal', 'Say "iOS is bad"', 'Add five more charts by country'],
        answer: 1,
        explanation: 'A recommendation with a metric and an honest caveat is what stakeholders act on. More charts dilute the message, and a blunt claim overstates what correlational data shows.',
      },
    ],
    takeaways: [
      'Page navigators update automatically; hide tooltip and drill-through pages.',
      'Mobile layout is a phone view of the same page: put the key KPIs first.',
      'Accessibility = alt text, tab order, contrast, markers/labels so color is never the only signal.',
      'Stories go headline → evidence → so what → recommendation → caveats.',
    ],
    tips: [
      'In interviews, walk through a portfolio report in that order: the headline finding, the evidence, the recommendation. It shows business sense, not just tool skills.',
    ],
    reflection: 'Write the three-sentence story you would tell a product VP about conversion by channel: the finding, the size of the opportunity, and your recommendation with a caveat.',
  },
  // ------------------------------------------------------------------
  {
    id: 'pbi-17',
    title: 'Finding patterns: grouping, analytics, outliers and AI visuals',
    minutes: 75,
    downloads: ['encounters', 'customers', 'accounts', 'transactions'],
    objectives: [
      'Group categories and bin numeric values with the Groups feature',
      'Add reference, trend and forecast lines and error bars from the Analytics pane',
      'Find outliers and anomalies with scatter charts, clustering and anomaly detection',
      'Use the Analyze feature, key influencers and decomposition tree, and know where Q&A and Copilot fit',
    ],
    body: `
## PL-300 skills in this lesson

"Identify patterns and trends": *use the Analyze feature, use grouping, binning and clustering, incorporate the AI visuals, use reference lines, error bars and forecasting, detect outliers and anomalies*.

Load **encounters.csv** (healthcare) and **customers, accounts, transactions** (finance, same relationships and measures as lesson pbi-15). Add \`Total Charges = SUM(encounters[total_charge])\`.

## Groups and bins

Right-click a field in the Data pane → **New group**.

- **List** groups (text): select values → **Group**. Example: group Essential hypertension, Heart failure and Chest pain as **Cardiac**; tick **Include Other group** for the rest.
- **Bin** groups (numbers or dates): choose **Bin size** (e.g. 50) or **Number of bins**. With size 50, a credit score of 712 lands in the bin labeled **700** (700–749). Blank scores go into a **(Blank)** bin.

The new field is like a calculated column: SQL \`CASE WHEN diagnosis IN (…) THEN 'Cardiac' ELSE 'Other' END\`, or \`(credit_score / 50) * 50\` for bins. Excel equivalent: grouping in a PivotTable.

## The Analytics pane

Select a visual → **Visualizations → Analytics** (magnifying glass). Options depend on the visual:

| Line | What it does | Notes |
|---|---|---|
| Constant line | a fixed target (e.g. 15% readmission benchmark) | any value or a measure via fx |
| Min / Max / **Average** / Median / Percentile line | summary of the **data points in the visual** | average of the bars, not the row-level average |
| **Trend line** | linear trend | line/scatter charts with a continuous axis |
| **Forecast** | projects a line chart forward with a confidence band | needs a line chart with a **continuous date axis**, a single measure and no legend |
| **Error bars** | show a range (e.g. upper/lower bound measures) | line, bar, column, scatter charts |
| **Anomaly detection** | flags unexpected points with an expected range and lets you see possible explanations | line charts with a date axis, one measure |

> **Exam tip:** An average line on a column chart of Total Charges by diagnosis is the **average of the 10 bar values**, not the average charge per encounter. Know what the "data points" are.

## Outliers and clustering

- **Scatter chart**: put a category in **Values** (e.g. provider), one measure on X and one on Y. Points far from the crowd are outliers worth a question.
- **Clustering**: on a scatter chart, **More options (…) → Automatically find clusters**. Power BI creates a new *cluster* field (k-means-style) you can use in other visuals. Use it to find segments like "high-spend, low-transaction" customers.
- For a rule-based outlier flag, write a measure, e.g. charges more than 2 standard deviations above the average, and use it in conditional formatting.

## The Analyze feature

Right-click a data point → **Analyze → Explain the increase/decrease** (on a time series) or **Find where this distribution is different**. Power BI runs quick comparisons across other fields and suggests visuals you can add to the report. Treat them as **leads to check**, not conclusions.

## AI visuals

| Visual | Answers | Example |
|---|---|---|
| **Key influencers** | "What drives this outcome or metric up?" Also shows **Top segments** | What influences \`is_fraud\` = 1? (category, segment, amount) |
| **Decomposition tree** | "Where does this number come from?" Splits a measure by dimensions you choose, or by **AI splits** (High value / Low value) | Spend → segment → category |
| **Q&A** | type a question in plain English | Microsoft has announced that Q&A experiences are being retired in favor of **Copilot**; know it for the exam but don't build on it |
| **Narrative** (Copilot) | text summary of the page | see lesson pbi-19 |

Key influencers runs a statistical model (logistic regression for categories, linear regression for numbers) per field. Its output is association, **not causation**: "Entertainment transactions are more likely to be fraud" does not mean entertainment causes fraud.

### Decomposition tree tips

- Add a measure to **Analyze** and fields to **Explain by**.
- Click **+** on a node to choose the next split, or choose **High value** to let Power BI pick the field with the biggest value.
- **Lock** levels so consumers can't change them.

## Why this matters on the job

Healthcare: bin patient ages, add a 15% benchmark line on readmission rates, and look for anomalous weeks of ED volume. Finance: cluster customers by spend and transaction count, use key influencers on fraud flags. Product: decomposition trees on MRR by plan → country → device.
`,
    resources: [
      ms('power bi analytics pane forecast anomaly detection', 'Analytics pane, forecasting and anomaly detection'),
      yt('power bi key influencers decomposition tree tutorial', 'Key influencers and decomposition tree'),
      yt('power bi groups bins clustering scatter chart', 'Groups, bins and clustering'),
    ],
    practice: [
      {
        id: 'pbi-17-p1', type: 'computed', concept: 'binning',
        prompt: 'Right-click `customers[credit_score]` → **New group** → Group type **Bin**, Bin size **50**. Build a column chart of **Count of customer_id** by the new bins. How many customers are in the bin labeled **700**?',
        query: 'SELECT COUNT(*) FROM customers WHERE credit_score >= 700 AND credit_score < 750',
        tolerance: 0,
        hint: 'Drag customer_id into Values and set its aggregation to Count. The bin labeled 700 covers scores 700–749.',
        explanation: 'Bins round each value down to a multiple of the bin size, so 700 holds 700–749. SQL: `GROUP BY (credit_score / 50) * 50`. Customers with no score fall into a separate (Blank) bin.',
      },
      {
        id: 'pbi-17-p2', type: 'computed', concept: 'grouping',
        prompt: 'Right-click `encounters[diagnosis]` → **New group** (List). Group **Essential hypertension, Heart failure, Chest pain** as **Cardiac** and include an Other group. What is **Total Charges** for **Cardiac**, rounded to 2 decimals?',
        query: "SELECT SUM(total_charge) FROM encounters WHERE diagnosis IN ('Essential hypertension', 'Heart failure', 'Chest pain')",
        tolerance: 0.01,
        hint: 'Ctrl+click the three diagnoses in the Ungrouped values list, then click Group and rename it.',
        explanation: 'A list group is the GUI version of `CASE WHEN diagnosis IN (…) THEN \'Cardiac\' ELSE \'Other\' END`. Groups are saved in the model as a new column and can be reused on any visual.',
      },
      {
        id: 'pbi-17-p3', type: 'computed', concept: 'reference-lines',
        prompt: 'Build a column chart of **Total Charges by diagnosis**. In the **Analytics** pane, add an **Average line** and turn on its data label. What value does the line show, rounded to 2 decimals?',
        query: 'SELECT SUM(total_charge) / COUNT(DISTINCT diagnosis) FROM encounters',
        tolerance: 0.01,
        hint: 'The average line averages the bars (one per diagnosis), not individual encounters.',
        explanation: 'There are 10 diagnoses, so the line is the sum of the 10 bar values ÷ 10. The average charge per encounter (`AVERAGE(encounters[total_charge])`) is a much smaller number. Always ask "average of what?"',
      },
      {
        id: 'pbi-17-p4', type: 'computed', concept: 'decomposition-tree',
        prompt: 'Insert a **Decomposition tree**. Analyze: **Spend**; Explain by: `customers[segment]` and `transactions[category]`. Expand **Mass**, then choose **High value**. What is the value of the top node Power BI picks, rounded to 2 decimals?',
        query: `SELECT MAX(s) FROM (SELECT -SUM(t.amount) AS s FROM ${TXN_CUST} WHERE c.segment = 'Mass' AND t.category <> 'Deposit' GROUP BY t.category)`,
        tolerance: 0.01,
        hint: 'Click + next to the Mass node and pick High value. It splits by the remaining field and highlights the largest member.',
        explanation: 'High value picks the field and member with the largest value under Mass, which here is the top spending category. SQL: Mass spend grouped by category, take the max.',
      },
    ],
    quiz: [
      {
        id: 'pbi-17-q1', type: 'mcq', concept: 'forecasting',
        prompt: 'You need to show a 3-month projection of monthly ED visits with a confidence band. Which setup works?',
        choices: ['A column chart with a categorical month axis and a trend line', 'A line chart with a continuous date axis and a Forecast from the Analytics pane', 'A matrix with conditional formatting', 'A key influencers visual'],
        answer: 1,
        explanation: 'Forecast is available on line charts with a continuous date axis and a single measure. Trend lines do not project forward with a confidence band, and the other visuals cannot forecast.',
      },
      {
        id: 'pbi-17-q2', type: 'mcq', concept: 'key-influencers',
        prompt: 'The fraud team asks: "Which transaction attributes make fraud more likely?" Which visual should you use?',
        choices: ['Decomposition tree', 'Key influencers with is_fraud as the field to analyze', 'Scatter chart', 'Card'],
        answer: 1,
        explanation: 'Key influencers ranks factors associated with an outcome. A decomposition tree breaks a total down but does not rank drivers of a yes/no outcome.',
      },
      {
        id: 'pbi-17-q3', type: 'mcq', concept: 'analyze-feature',
        prompt: 'A line chart shows that monthly spend jumped in March. A manager asks why. What is the fastest built-in way to look for an explanation?',
        choices: ['Right-click the March point → Analyze → Explain the increase', 'Add a constant line', 'Create a bookmark', 'Export the data to CSV'],
        answer: 0,
        explanation: 'Analyze → Explain the increase compares the change across other fields and suggests visuals. You then verify the leads yourself.',
      },
      {
        id: 'pbi-17-q4', type: 'mcq', concept: 'clustering',
        prompt: 'You want to segment customers into natural groups based on total spend and number of transactions, then reuse those groups in other visuals. What should you do?',
        choices: ['Create bins on spend', 'Build a scatter chart and use Automatically find clusters', 'Use a decomposition tree', 'Add an average line'],
        answer: 1,
        explanation: 'Clustering on a scatter chart groups points using both measures and creates a reusable field. Bins use only one numeric field with fixed ranges.',
      },
      {
        id: 'pbi-17-q5', type: 'mcq', concept: 'anomaly-detection',
        prompt: 'A telehealth line chart of daily visits must automatically flag unusual days and show an expected range. What should you use?',
        choices: ['Anomaly detection in the Analytics pane', 'Error bars on a column chart', 'Key influencers', 'Conditional formatting by Rules'],
        answer: 0,
        explanation: 'Anomaly detection on a line chart with a date axis flags anomalies and draws the expected range. Rules need a threshold you set yourself.',
      },
      {
        id: 'pbi-17-q6', type: 'computed', concept: 'binning',
        prompt: 'Change the credit_score bin size to **100**. How many customers are in the bin labeled **600**?',
        query: 'SELECT COUNT(*) FROM customers WHERE credit_score >= 600 AND credit_score < 700',
        tolerance: 0,
        explanation: 'With size 100, the 600 bin holds 600–699. SQL: `WHERE credit_score >= 600 AND credit_score < 700`. Edit a bin via right-click on the group field → Edit group.',
      },
      {
        id: 'pbi-17-q7', type: 'computed', concept: 'decomposition-tree',
        prompt: 'Decomposition tree: Analyze **Fraud Count** (`SUM(transactions[is_fraud])`), Explain by `customers[segment]` and `transactions[category]`. Expand **Mass** → **High value**. What is the value of the top category node?',
        query: `SELECT MAX(n) FROM (SELECT SUM(t.is_fraud) AS n FROM ${TXN_CUST} WHERE c.segment = 'Mass' GROUP BY t.category)`,
        tolerance: 0,
        explanation: 'Among Mass customers, the category with the most confirmed fraud. A follow-up question for the fraud team: is it high because of volume, or because the fraud rate is higher? Check the rate before you claim a pattern.',
      },
      {
        id: 'pbi-17-q8', type: 'mcq', concept: 'qa-copilot',
        prompt: 'A stakeholder wants to type plain-English questions about a report. Microsoft has announced the retirement of the Q&A experiences. What is the most future-proof recommendation?',
        choices: ['Build the solution on the Q&A visual', 'Plan for Copilot in Power BI (on supported paid capacity), and prepare the model with clear names, descriptions and synonyms', 'Use a decomposition tree', 'Export to Excel'],
        answer: 1,
        explanation: 'Copilot is the replacement path for natural-language questions. A well-named, documented model helps both Q&A and Copilot give correct answers.',
      },
    ],
    takeaways: [
      'Groups (list) and bins (numeric/date) are GUI versions of CASE WHEN and bucketing, saved as model columns.',
      'Analytics-pane lines summarize the data points in the visual; forecast and anomaly detection need a line chart with a date axis.',
      'Scatter + clustering finds segments; Analyze, key influencers and decomposition tree point to drivers, which you then verify.',
      'AI visuals show association, not causation.',
    ],
    tips: [
      'When an AI visual suggests a driver, rebuild the check by hand (a simple bar of the rate by that field) before you present it.',
    ],
    reflection: 'Explain the difference between a decomposition tree and a key influencers visual, using a fraud example, and say how you would confirm what either one suggests.',
  },
  // ------------------------------------------------------------------
  {
    id: 'pbi-18',
    title: 'Paginated reports, Analyze in Excel and exporting',
    minutes: 50,
    downloads: ['customers', 'accounts', 'transactions'],
    objectives: [
      'Choose between an interactive Power BI report and a paginated report',
      'Know how paginated reports are built (Power BI Report Builder) and why finance and healthcare need them',
      'Use Analyze in Excel and export data from visuals, and know the difference between summarized and underlying data',
      'Recognize the governance settings that control exporting',
    ],
    body: `
## PL-300 skills in this lesson

*Choose when to use a paginated report* and *configure export of report content, and perform an export*, plus Analyze in Excel, which appears in the manage/distribute skills.

## Interactive vs paginated

| | Interactive report (.pbix) | Paginated report (.rdl) |
|---|---|---|
| Built in | Power BI Desktop | **Power BI Report Builder** (free, Windows) |
| Purpose | explore, filter, drill | **print/export pixel-perfect** documents |
| Data | fits one screen; scroll in visuals | tables that run across **many pages**, every row printed |
| Typical output | screen | PDF, Excel, Word, CSV, print |
| Parameters | slicers | report **parameters** (e.g. Account ID, Month) |

**When finance and healthcare need paginated reports:**

- **Finance**: monthly account statements, invoices, regulatory and audit reports, general-ledger detail where every transaction must appear, with headers/footers and page numbers.
- **Healthcare**: patient discharge summaries, claims lists for payers, quality-measure submissions, daily census lists printed for each unit.
- Anything that a regulator, auditor or patient receives as a **document**.

Paginated reports can connect to a Power BI semantic model, SQL Server, Azure SQL and other sources. Publishing them to the service requires a workspace that supports them (Pro, Premium Per User or capacity, depending on current licensing; check the docs). A **Paginated report visual** can embed one inside an interactive report.

## Analyze in Excel

In the Power BI service, open a semantic model or report → **Export → Analyze in Excel**. You get an Excel workbook with a **live connection**: a PivotTable using the model's measures and relationships. Finance teams love it: they get Excel flexibility with one governed definition of each measure.

- Needs a Power BI license and permission on the semantic model (build permission).
- The PivotTable runs DAX measures, so **implicit** aggregations you didn't create as measures may not be available; create explicit measures.
- The data stays in the model and refreshes; it is not a copy.

## Exporting from visuals

On a visual: **More options (…) → Export data**:

| Option | What you get |
|---|---|
| **Data with current layout** / **Summarized data** | the numbers the visual shows (one row per data point) |
| **Underlying data** | the rows behind it (needs permission and works for some visuals and aggregations) |

Formats: .xlsx (larger row limits) or .csv (smaller limits; check current docs for exact limits). A **table visual summarizes**: if two rows have identical values in all columns, it shows them once. Include a unique ID (like txn_id) to list every row.

Other exports: **File → Export → PDF** (Desktop), **Export to PowerPoint / PDF** in the service, and **Publish to web** (public, anyone can see it: never for healthcare or finance data).

### Governance

Power BI admins and report authors control exports: the tenant settings can disable export to Excel/CSV, and per report **File → Options → Report settings → Export data** sets what users may export. Sensitivity labels (Microsoft Purview) follow data into exported files. In healthcare, HIPAA means exports of patient data must be controlled and logged; in finance, the same applies to customer data.

> **Exam tip:** "Must be printed / every row / fixed layout / page headers and footers / invoices / statements" → **paginated report**. "Users want PivotTables on the published model's measures" → **Analyze in Excel**. "Prevent users from exporting underlying data" → **report or tenant export settings**.
`,
    resources: [
      ms('power bi paginated reports when to use', 'When to use paginated reports'),
      ms('analyze in excel power bi', 'Analyze in Excel'),
      yt('power bi report builder paginated report tutorial', 'Power BI Report Builder (paginated reports)'),
    ],
    practice: [
      {
        id: 'pbi-18-p1', type: 'computed', concept: 'export-data',
        prompt: 'Make a **table** visual with `transactions[merchant]` and **Spend**. Click **… → Export data → Data with current layout** (or Summarized data) to CSV. How many **data rows** (excluding the header) are in the file?',
        query: "SELECT COUNT(DISTINCT merchant) FROM transactions WHERE category <> 'Deposit'",
        tolerance: 0,
        hint: 'Rows where the measure is blank (the Payroll "merchant" has no spend) are not shown in the visual, so they are not exported.',
        explanation: 'Visuals drop rows whose measures are all blank, and the export contains what the visual shows. Payroll only has deposits, so its Spend is blank and it disappears. Knowing why a row is missing is half of debugging reports.',
      },
      {
        id: 'pbi-18-p2', type: 'computed', concept: 'export-data',
        prompt: 'Build a "fraud review list" table visual with `txn_id`, `txn_date`, `merchant` and `amount`. In the Values well, set **txn_id** to **Don\'t summarize** (numeric IDs default to Sum, which would collapse the table to one row); leave amount as **Sum** (each row is one transaction, so the sum is just its amount). Filter the visual to `is_fraud` = 1 and `txn_date` in **2025**. Export it. How many data rows are there?',
        query: "SELECT COUNT(*) FROM transactions WHERE is_fraud = 1 AND txn_date >= '2025-01-01' AND txn_date < '2026-01-01'",
        tolerance: 0,
        hint: 'Including txn_id guarantees one row per transaction. Without it, two identical-looking rows would be merged.',
        explanation: 'A list where every row must appear (with an ID) is exactly what paginated reports are built for. In an interactive report it works for small lists; for thousands of rows across printed pages, use Report Builder.',
      },
      {
        id: 'pbi-18-p3', type: 'computed', concept: 'export-data',
        prompt: 'Turn on the table\'s **Totals** for the fraud review list above. What is the **sum of amount** (it will be negative), rounded to 2 decimals?',
        query: "SELECT SUM(amount) FROM transactions WHERE is_fraud = 1 AND txn_date >= '2025-01-01' AND txn_date < '2026-01-01'",
        tolerance: 0.01,
        hint: 'Format visual → Visual → Totals. Totals only appear for summarized columns, which is why amount stays on Sum.',
        explanation: 'SQL: `SELECT SUM(amount) FROM transactions WHERE is_fraud = 1 AND …2025…`. Before sending a list like this to an auditor, check that the row count and the total match the source system.',
      },
    ],
    quiz: [
      {
        id: 'pbi-18-q1', type: 'mcq', concept: 'paginated-reports',
        prompt: 'A bank must send each customer a monthly statement PDF listing every transaction, with the bank logo, page numbers and a footer on every page. What should you build?',
        choices: ['An interactive report with a table visual', 'A paginated report in Power BI Report Builder with an account parameter', 'A dashboard tile', 'A report-page tooltip'],
        answer: 1,
        explanation: 'Pixel-perfect, multi-page, printable documents with headers/footers and parameters are what paginated reports are for. A table visual scrolls instead of paging and cannot guarantee print layout.',
      },
      {
        id: 'pbi-18-q2', type: 'mcq', concept: 'analyze-in-excel',
        prompt: 'Finance analysts want to build their own PivotTables in Excel using the certified "Revenue" and "Margin" measures from your published semantic model, with data that refreshes. What should you recommend?',
        choices: ['Export underlying data to CSV each month', 'Analyze in Excel', 'Publish to web', 'Copy the DAX into Excel formulas'],
        answer: 1,
        explanation: 'Analyze in Excel creates a live connection to the model, so analysts use the governed measures and the data stays current. CSV exports go stale and lose the measure logic; Publish to web makes data public.',
      },
      {
        id: 'pbi-18-q3', type: 'mcq', concept: 'export-settings',
        prompt: 'A healthcare report shows aggregated readmission rates. Users must not be able to export patient-level rows from it. What should you do?',
        choices: ['Hide the table visuals', 'In report settings, allow only summarized data export (or none); the tenant admin can also restrict export', 'Use a darker theme', 'Turn off the Filters pane'],
        answer: 1,
        explanation: 'Export settings control whether users can export summarized or underlying data. Hiding visuals does not stop exports from other visuals, and theme/filters pane are unrelated.',
      },
      {
        id: 'pbi-18-q4', type: 'mcq', concept: 'publish-to-web',
        prompt: 'A manager asks you to share a patient-volume report with an external partner quickly using "Publish to web". What is the correct response?',
        choices: ['Do it; the link is hard to guess', 'Decline: Publish to web makes the report public to anyone on the internet; use secure sharing (apps, sharing to licensed users, or B2B guests) instead', 'Publish to web, then delete the link later', 'Export to PowerPoint and post it publicly'],
        answer: 1,
        explanation: 'Publish to web has no authentication and is not appropriate for confidential or regulated data. Use secured sharing methods (covered in the Manage and secure module).',
      },
      {
        id: 'pbi-18-q5', type: 'computed', concept: 'export-data',
        prompt: 'In a bar chart of **Txn Count by merchant**, right-click the **Taco Lab** bar → **Show data point as a table** (or export underlying data). How many transaction rows are there for Taco Lab (no filters)?',
        query: "SELECT COUNT(*) FROM transactions WHERE merchant = 'Taco Lab'",
        tolerance: 0,
        explanation: 'Underlying data returns the source rows behind one data point. SQL: `SELECT COUNT(*) FROM transactions WHERE merchant = \'Taco Lab\'`.',
      },
      {
        id: 'pbi-18-q6', type: 'multi', concept: 'paginated-reports',
        prompt: 'Which requirements point to a **paginated** report rather than an interactive one? Select all that apply.',
        choices: ['Print a 40-page claims list with every row', 'Repeat column headers and page numbers on every page', 'Let users click a bar to filter other visuals', 'Render as a fixed-layout PDF for an auditor', 'Hover for a report-page tooltip'],
        answers: [0, 1, 3],
        explanation: 'Every-row printing, repeated headers and page numbers, and fixed-layout PDFs are paginated strengths. Cross-filtering and tooltips are interactive-report features.',
      },
    ],
    takeaways: [
      'Interactive reports are for exploring; paginated reports (Report Builder, .rdl) are for pixel-perfect, multi-page documents.',
      'Statements, invoices, claims lists and regulatory reports in finance and healthcare are paginated-report territory.',
      'Analyze in Excel = live PivotTables on the governed model; Export data = summarized or underlying rows.',
      'Exports are governed by report and tenant settings; never Publish to web with sensitive data.',
    ],
    tips: [
      'Mentioning "I\'d use a paginated report for the monthly statements and an interactive report for exploration" in an interview shows you understand how reporting works in banks and hospitals.',
    ],
    reflection: 'A hospital CFO asks for "the claims report" in Power BI. Explain which questions you\'d ask to decide between a paginated report, an interactive report, or Analyze in Excel.',
  },
  // ------------------------------------------------------------------
  {
    id: 'pbi-19',
    title: 'AI in practice: Copilot in Power BI, and verifying what it tells you',
    minutes: 60,
    downloads: ['encounters', 'patients'],
    objectives: [
      'Describe what Copilot in Power BI does: narrative visual, create report pages, summarize the semantic model, answer questions',
      'Explain the licensing reality (paid capacity) and the privacy/governance questions',
      'Make a semantic model "Copilot-ready" with a star schema, clear names, descriptions and synonyms',
      'Verify Copilot\'s numbers against your own DAX and find the mistake when they don\'t match',
    ],
    body: `
## Why this lesson exists

Copilot items are now on the PL-300 skills list (*create a narrative visual with Copilot, use Copilot to create a new report page, use Copilot to summarize the underlying semantic model*), and employers in healthcare, finance and product are adopting it. The skill they actually pay for is **knowing when the AI is wrong**. That's what you'll practice here.

## What Copilot in Power BI can do

| Feature | Where | What it does |
|---|---|---|
| **Create a report page** | Copilot pane in Desktop or the service → "Create a page that shows…" or suggested content | builds visuals from your model |
| **Narrative visual** (Copilot) | Visualizations pane → Narrative visual → Copilot | writes a text summary of the page/visuals that updates with filters (the older Smart narrative is being replaced) |
| **Summarize the semantic model** | Copilot pane | describes tables, measures and what the model can answer |
| **Answer questions about data** | Copilot pane / standalone Copilot experience | returns a number or visual for a plain-English question |
| **DAX help** | DAX query view | writes or explains DAX queries |
| **Measure descriptions** | Model view | drafts descriptions for measures |

### Licensing reality

Copilot in Power BI is **not** included with the free Power BI Desktop by itself. It needs a workspace on **paid Microsoft Fabric capacity (F2 or higher) or Power BI Premium (P1 or higher)**, enabled by the tenant admin; trial capacities have generally not been supported. Licensing changes often, so check current Microsoft docs. For your learning: understand the features and the verification process (the exam tests the concepts), and practice with free tools.

## Making a model Copilot-ready

Copilot reads your **model metadata**: table names, column names, measure names, descriptions, synonyms and relationships. Bad metadata = bad answers.

1. **Star schema**: facts (encounters) and dimensions (patients, providers, dates) with single-direction one-to-many relationships.
2. **Business names**: \`Readmission Rate\`, not \`Measure 7\` or \`rdm_r\`. Rename \`total_charge\` → **Total Charge** if users will ask about "charges".
3. **Descriptions** on tables, columns and measures (Model view → Properties → Description), including the denominator: "Readmissions ÷ inpatient encounters".
4. **Synonyms** (Model view → Q&A setup / linguistic schema): "payer" = insurance_type, "visits" = encounters.
5. **Explicit measures** for every important metric, so Copilot uses your definition instead of inventing one.
6. **Hide** technical columns (keys, helper columns) from report view.
7. Use Microsoft's **"Prep data for AI"** options where available (for example, AI instructions and a simplified AI data schema) to tell Copilot which fields and definitions to use.

## Verify, always

Copilot is a language model. It can choose the wrong column, the wrong denominator, the wrong date range, or round in misleading ways, and it says everything confidently. Your verification routine:

1. **Restate the claim precisely**: metric, filter, period, denominator.
2. **Find or write the measure** yourself in DAX.
3. **Recompute** in a card or table with the same filters.
4. **Compare** and explain any difference (definition? filter? blanks?).
5. **Fix the model** (description, synonym, explicit measure) so it doesn't happen again.

For readmissions the correct definition in this data is:

\`\`\`dax
Readmission Rate =
DIVIDE(
    SUM(encounters[readmitted_30d]),
    COUNTROWS(FILTER(encounters, encounters[encounter_type] = "Inpatient"))
)
\`\`\`

(\`readmitted_30d\` is only ever 1 on Inpatient encounters, and the denominator must be inpatient stays only.)

## Privacy and governance

- Copilot sends prompts and relevant metadata/data to Azure OpenAI services under Microsoft's enterprise terms. Admins choose whether data may be processed outside your geographic region.
- **Row-level security still applies**: Copilot can only see what the user can see.
- In **healthcare** (HIPAA) and **finance** (customer data, model risk management), organizations decide who can use Copilot and on which workspaces. Never paste patient or customer data into a public chatbot to "get help with DAX".
- Treat AI-written narratives as drafts that a human signs off on.

## How AI shows up in these industries

- **Healthcare**: AI-drafted clinical documentation, readmission and sepsis risk scores, claims coding assistance. Analysts monitor model performance and bias by patient group.
- **Finance**: fraud detection models, cash-flow forecasting, AI summaries of financial reports. Regulators expect explainability and documentation.
- **Product**: personalization, AI features in the app, AI-assisted analysis of feedback. Analysts measure whether AI features actually improve retention.

> **Exam tip:** Questions on Copilot test *which feature fits the need* (narrative visual vs report page vs model summary), *what's required* (paid capacity, admin enablement), and *how to improve results* (clear names, descriptions, synonyms, star schema).
`,
    resources: [
      ms('copilot power bi overview', 'Copilot in Power BI overview'),
      ms('power bi optimize semantic model for copilot', 'Optimize your semantic model for Copilot'),
      yt('copilot in power bi demo narrative visual report page', 'Copilot in Power BI demo'),
    ],
    practice: [
      {
        id: 'pbi-19-p1', type: 'computed', concept: 'verify-copilot',
        prompt: 'A colleague pastes this Copilot answer: *"In 2025, the 30-day readmission rate was **2.4%** (36 readmissions across 1,520 encounters), well below the ~15% benchmark."*\n\nVerify it. Create the **Readmission Rate** measure from the lesson, add a card, and filter `encounter_date` to **2025**. What is the true rate? Enter it **as a percentage with 1 decimal**.',
        query: "SELECT 100.0 * SUM(readmitted_30d) / SUM(CASE WHEN encounter_type = 'Inpatient' THEN 1 ELSE 0 END) FROM encounters WHERE encounter_date >= '2025-01-01' AND encounter_date < '2026-01-01'",
        tolerance: 0.05,
        hint: 'Use a slicer or filter on encounter_date (Year = 2025). The numerator matches the claim; check the denominator.',
        explanation: '`Readmission Rate = DIVIDE(SUM(encounters[readmitted_30d]), COUNTROWS(FILTER(encounters, encounters[encounter_type] = "Inpatient")))`. The 36 readmissions are right, but the denominator should be 2025 **inpatient** encounters, not all 1,520 encounters. The real rate is above the benchmark: the opposite conclusion.',
      },
      {
        id: 'pbi-19-p2', type: 'mcq', concept: 'verify-copilot',
        prompt: 'What went wrong in the Copilot claim above?',
        choices: ['The numerator counted the wrong readmissions', 'It divided by all encounter types instead of inpatient stays, which deflated the rate', 'It used the wrong year', 'Power BI rounds percentages incorrectly'],
        answer: 1,
        explanation: 'Readmissions only happen after inpatient stays, so outpatient, telehealth and ED visits do not belong in the denominator. The numerator and year were right. A wrong denominator is the most common error in rates, by humans and AI alike. Fix: an explicit `Readmission Rate` measure with a description stating the denominator.',
      },
      {
        id: 'pbi-19-p3', type: 'computed', concept: 'verify-copilot',
        prompt: 'Another Copilot answer: *"The average payment per encounter is **$3,311.53**."* Compute `Avg Paid = AVERAGE(encounters[paid_amount])` in a card (no filters). What does it show, rounded to 2 decimals?',
        query: 'SELECT AVG(paid_amount) FROM encounters',
        tolerance: 0.01,
        hint: 'AVERAGE in DAX ignores blank values, just like AVG in SQL ignores NULLs.',
        explanation: 'Copilot\'s figure divides total paid by **all** encounters, treating pending claims (blank paid_amount) as $0. `AVERAGE` averages only adjudicated claims. Which is right depends on the question ("expected payment per visit so far" vs "average paid claim"), so ask the stakeholder and put the definition in the measure description.',
      },
      {
        id: 'pbi-19-p4', type: 'mcq', concept: 'copilot-ready-model',
        prompt: 'Copilot keeps answering questions about "payer mix" incorrectly. The column is called `insurance_type` and has no description. What is the best fix?',
        choices: ['Tell users to stop asking about payer mix', 'Add "payer" and "payer mix" as synonyms for insurance_type and add a description; create an explicit measure for the payer-mix percentage', 'Rename the table to Table1', 'Turn off the relationships'],
        answer: 1,
        explanation: 'Copilot (and Q&A) map words to model metadata. Synonyms, descriptions and explicit measures give it the vocabulary and the definition. The other options make things worse.',
      },
    ],
    quiz: [
      {
        id: 'pbi-19-q1', type: 'mcq', concept: 'copilot-licensing',
        prompt: 'A small clinic uses free Power BI Desktop and wants to try Copilot. What do they need?',
        choices: ['Nothing; Copilot is built into free Desktop', 'A workspace on paid Fabric (F2+) or Premium (P1+) capacity with Copilot enabled by the admin', 'An Excel license', 'A custom visual from AppSource'],
        answer: 1,
        explanation: 'Copilot runs on paid capacity and must be enabled in tenant settings. Free Desktop alone is not enough. Check current Microsoft licensing because it changes.',
      },
      {
        id: 'pbi-19-q2', type: 'mcq', concept: 'copilot-narrative',
        prompt: 'Executives want a short text summary at the top of a finance report page that updates when they change the slicers. Which Copilot feature fits?',
        choices: ['Summarize the semantic model', 'The narrative visual with Copilot', 'Create a report page', 'DAX query view'],
        answer: 1,
        explanation: 'The narrative visual writes a summary of the page\'s visuals and refreshes with filters. A model summary describes the model\'s structure, not the current numbers; creating a page builds visuals.',
      },
      {
        id: 'pbi-19-q3', type: 'mcq', concept: 'copilot-summarize-model',
        prompt: 'You inherit an undocumented semantic model and need a quick overview of its tables, measures and what questions it can answer. Which Copilot capability helps most?',
        choices: ['Narrative visual', 'Use Copilot to summarize the semantic model', 'Analyze in Excel', 'Anomaly detection'],
        answer: 1,
        explanation: 'Summarizing the semantic model is designed for exactly this. Verify the summary against the model itself, since descriptions may be missing or wrong.',
      },
      {
        id: 'pbi-19-q4', type: 'computed', concept: 'verify-copilot',
        prompt: 'Copilot says: *"Medicaid patients have the highest 30-day readmission rate of any payer."* Check it. Put **Readmission Rate** in a table by `patients[insurance_type]` (all years). What is the **Medicaid** rate? Enter it **as a percentage with 1 decimal**.',
        query: `SELECT 100.0 * SUM(e.readmitted_30d) / SUM(CASE WHEN e.encounter_type = 'Inpatient' THEN 1 ELSE 0 END) FROM ${ENC_PAT} WHERE p.insurance_type = 'Medicaid'`,
        tolerance: 0.05,
        explanation: 'Medicaid is the highest among the four **known** payers, but look at the table: the blank (unknown insurance) row is higher still, based on very few inpatient stays. A careful analyst reports both: "Medicaid is highest among known payers; the unknown-insurance group is small and should be checked." AI summaries often skip blank or small groups.',
      },
      {
        id: 'pbi-19-q5', type: 'multi', concept: 'copilot-ready-model',
        prompt: 'Which actions make a semantic model more likely to get correct Copilot answers? Select all that apply.',
        choices: ['Use a star schema with clear one-to-many relationships', 'Give tables, columns and measures business-friendly names and descriptions', 'Add synonyms for common business terms', 'Keep all measures implicit so Copilot can choose aggregations', 'Hide technical key columns'],
        answers: [0, 1, 2, 4],
        explanation: 'Clean structure and metadata guide Copilot. Leaving metrics implicit invites Copilot to pick its own (possibly wrong) aggregation, as in the readmission example.',
      },
      {
        id: 'pbi-19-q6', type: 'mcq', concept: 'copilot-privacy',
        prompt: 'A hospital analyst wants to paste a table of patient names and diagnoses into a free public chatbot to get help writing DAX. What should they do instead?',
        choices: ['Paste it; chatbots don\'t store data', 'Use only approved tools (e.g. Copilot inside the organization\'s tenant) and share the schema or fake sample rows, never real patient data', 'Remove names but keep birth dates', 'Email it to a friend who knows DAX'],
        answer: 1,
        explanation: 'Patient data is protected (HIPAA). Use tools your organization approved, and to get help share only table/column names or synthetic rows. Removing names but keeping birth dates can still identify people.',
      },
      {
        id: 'pbi-19-q7', type: 'mcq', concept: 'verify-copilot',
        prompt: 'In an interview you\'re asked: "Do you use AI tools in your analysis?" Which answer is strongest?',
        choices: ['"No, I don\'t trust AI."', '"Yes, for drafting DAX and summaries, but I verify every number against my own measures and document metric definitions. For example, I caught an AI readmission rate that used the wrong denominator."', '"Yes, AI does most of my work."', '"Only for writing emails."'],
        answer: 1,
        explanation: 'Employers want people who use AI to go faster and who own the correctness of the result. A concrete example of catching an error is far more convincing than a general statement.',
      },
    ],
    takeaways: [
      'Copilot in Power BI: narrative visual, create report pages, summarize the semantic model, answer questions. It needs paid capacity and admin enablement.',
      'Copilot is only as good as your model: star schema, business names, descriptions, synonyms, explicit measures.',
      'Verify every AI number: restate the claim, recompute with your own DAX, explain differences (denominators, blanks, filters).',
      'Respect privacy: RLS still applies, and patient or customer data never goes into unapproved AI tools.',
    ],
    tips: [
      'Keep a "metric dictionary" (name, DAX, description, denominator) for every portfolio project. It makes your model Copilot-ready and is a great interview artifact.',
      'When an AI answer surprises you, check the denominator first, then blanks, then date filters. That order catches most errors.',
    ],
    reflection: 'Describe, step by step, how you would verify an AI-generated statement like "our 2025 readmission rate was 2.4%" before it reaches a hospital leadership meeting, and what you would change in the model afterwards.',
  },
];
