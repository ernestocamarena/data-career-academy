import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const swd = { title: 'Storytelling with Data (blog and resources by Cole Nussbaumer Knaflic)', url: 'https://www.storytellingwithdata.com/', kind: 'reading' as const };
const vizCatalogue = { title: 'The Data Visualisation Catalogue (chart types by function)', url: 'https://datavizcatalogue.com/', kind: 'reading' as const };
const colorBrewer = { title: 'ColorBrewer 2.0 (colorblind-safe and print-friendly palettes)', url: 'https://colorbrewer2.org/', kind: 'practice' as const };
const mplDocs = { title: 'Matplotlib tutorials (official)', url: 'https://matplotlib.org/stable/tutorials/index.html', kind: 'docs' as const };
const tabPublic = { title: 'Tableau Public (free download, gallery and Viz of the Day)', url: 'https://public.tableau.com/', kind: 'practice' as const };
const tabHelp = { title: 'Tableau Help (official documentation)', url: 'https://help.tableau.com/', kind: 'docs' as const, note: 'Product details change between versions: check here for your version.' };

/**
 * Plot checks: graded on the learner's figure (captured and closed only after `check` runs),
 * so `plt.gcf()` is the learner's last figure.
 */
const FIG = `import matplotlib.pyplot as plt
assert plt.get_fignums(), "No figure found: create a chart (for example fig, ax = plt.subplots())."
fig = plt.gcf()
assert fig.axes, "The figure has no axes: draw something on it."
ax = fig.axes[0]
`;

export const vizStoryLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'viz-1',
    title: 'Choosing the right chart',
    minutes: 55,
    objectives: [
      'Match the five question types (comparison, trend, distribution, composition, relationship) to a chart',
      'Explain why pie charts, 3-D charts and dual axes mislead, and what to use instead',
      'Decide when a table beats a chart',
      'Prepare chart-ready data (long vs wide) in SQL and pandas',
    ],
    body: `
## Start from the question, not the chart

You have already built charts in Excel, Power BI (lesson pbi-14) and matplotlib (py-17). This module is about the part no tool decides for you: **which picture answers the question, and how to make the answer obvious**.

Almost every business question is one of five types:

| Question type | Typical wording | Best default | Also good | Avoid |
|---|---|---|---|---|
| **Comparison** | "Which payer / channel / category is biggest?" | **Bar chart, sorted** (horizontal when labels are long) | Dot plot, table for exact values | Pie with many slices, unsorted bars |
| **Trend** | "How has it changed over time?" | **Line chart** with time on x | Column chart for few periods (≤ 12) | Pie, bars with 60 periods |
| **Distribution** | "What's typical? Any outliers?" | **Histogram**, **box plot** | Strip/jitter plot for small n | Bar chart of averages only |
| **Composition** | "What makes up the whole?" | **Stacked bar / 100% stacked bar** | Pie or donut only for 2–3 parts | 3-D pie, pie with 7+ slices |
| **Relationship** | "Do A and B move together?" | **Scatter plot** | Scatter with trend line, bubble chart | Two separate charts side by side |

Two shortcuts that cover most of real work: **time on the x-axis → line; categories → sorted bars.**

## Why pie charts fail (and when they don't)

People compare **lengths and positions** far more accurately than **angles and areas** (Cleveland & McGill's perception research, the basis of most chart guidance). A pie asks the reader to compare angles, and it gets worse with every slice. Run the cell: card spend by category in our data, as a pie and as sorted bars.

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt

tx = pd.read_csv('transactions.csv')
spend = (-tx.loc[tx['category'] != 'Deposit'].groupby('category')['amount'].sum()).sort_values()

fig, axes = plt.subplots(1, 2, figsize=(11, 4), layout='constrained')
axes[0].pie(spend.values, labels=spend.index)
axes[0].set_title('Before: is Dining bigger than Entertainment?')

bars = axes[1].barh(spend.index, spend.values, color='#4C72B0')
axes[1].bar_label(bars, labels=[f'\${v / 1000:,.0f}K' for v in spend.values], padding=3)
axes[1].set_title('After: sorted bars answer it at a glance')
axes[1].spines[['top', 'right']].set_visible(False)
spend.round(0)
\`\`\`

In the pie, Dining ($48K) and Entertainment ($39K) look almost the same; in the bars the gap and the order are instant. A pie is acceptable when there are **2–3 parts** and the message is "part of a whole" (e.g. "12% of encounters are inpatient stays"). Even then, a single number often says it better.

## A bar chart of averages hides the distribution

Distribution questions ("what does a typical inpatient charge look like?") need the **spread**, not just the mean. The stats track showed charges are right-skewed: a bar of averages hides that.

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt

enc = pd.read_csv('encounters.csv')
order = ['Telehealth', 'Outpatient', 'Emergency', 'Inpatient']
avg = enc.groupby('encounter_type')['total_charge'].mean().reindex(order)

fig, axes = plt.subplots(1, 2, figsize=(11, 4), layout='constrained')
axes[0].bar(avg.index, avg.values, color='#4C72B0')
axes[0].set_title('Averages only: looks tidy, hides the spread')
axes[1].boxplot([enc.loc[enc['encounter_type'] == t, 'total_charge'] for t in order], tick_labels=order)
axes[1].set_title('Box plot: medians, spread and outliers')
for a in axes:
    a.set_ylabel('Total charge ($)')
avg.round(0)
\`\`\`

## Dual axes: the chart that lets you draw any conclusion

A dual-axis chart puts two measures with different units on one plot, each with its own y-axis. The problem: **both scales are arbitrary**, so where the lines sit, whether they "cross" and how parallel they look are all choices the author made, not facts in the data.

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt

enc = pd.read_csv('encounters.csv')
enc['month'] = enc['encounter_date'].str[:7]
m = enc.groupby('month').agg(encounters=('encounter_id', 'count'), charges=('total_charge', 'sum'))

fig, axes = plt.subplots(1, 2, figsize=(12, 3.8), layout='constrained')
ax = axes[0]
ax2 = ax.twinx()
ax.plot(m.index, m['encounters'], color='#4C72B0')
ax2.plot(m.index, m['charges'], color='#DD8452')
ax2.set_ylim(0, 3_000_000)   # change this one number and the "story" changes
ax.set_title('Before: dual axes, arbitrary scales')

idx = m / m.iloc[0] * 100    # index both series to Jan 2024 = 100
axes[1].plot(idx.index, idx['encounters'], label='Encounters')
axes[1].plot(idx.index, idx['charges'], label='Billed charges')
axes[1].axhline(100, color='gray', linewidth=0.8)
axes[1].set_title('After: both indexed to Jan 2024 = 100')
axes[1].legend()
for a in axes:
    a.tick_params(axis='x', labelrotation=90, labelsize=7)
\`\`\`

Better options than dual axes: **index both series** to a common start (as above), plot a **ratio** (charges per encounter), or stack **two panels** that share the x-axis.

## Tables vs charts

Use a **table** when people need to **look up exact values** (a billing team checking specific claims), when rows have **different units** (a KPI list: encounters, $ charges, % readmitted), or when there are only a few numbers. Use a **chart** when the message is a **pattern**: a trend, a ranking, a gap, an outlier. A useful test: if the reader will read the numbers one by one, it's a table; if they should see a shape, it's a chart. Tables can still be designed: right-align numbers, consistent decimals, a highlight on the row that matters (conditional formatting, as in Excel and Power BI).

## Chart-ready data: long vs wide

Every chart is a \`GROUP BY\`. Before plotting, shape the data to the grain of the chart:

- **Long** (tidy): one row per (month, encounter type) with a count. This is what SQL returns, and what Power BI, Tableau and seaborn want: you drag \`encounter_type\` onto Color.
- **Wide**: one row per month, one column per encounter type. This is what pandas \`df.plot()\` and Excel charts want (one line per column).

\`\`\`sql
-- long: 24 months × 4 types = 96 rows
SELECT substr(encounter_date, 1, 7) AS month, encounter_type, COUNT(*) AS encounters
FROM encounters
GROUP BY month, encounter_type;
\`\`\`

In pandas, \`pivot_table(index='month', columns='encounter_type', values='encounter_id', aggfunc='count')\` turns long into wide; \`melt\` goes back.

## Common mistakes

- Choosing the chart before the question ("let's do a pie") instead of after.
- Connecting **categories** with a line (cities in alphabetical order have no "trend").
- Too many series: more than ~5 lines becomes spaghetti. Highlight one, gray the rest, or use small multiples (one small panel per category, same axes).
- 3-D effects, which distort length and area for no gain.
- Unsorted bars when the categories have no natural order.

> **Interview tip:** When asked "how would you visualize X?", name the question type first: "That's a trend question, so a line chart by month, with the target as a dashed reference line." It shows you reason from the question, not from habit.

> **On the job:**
> - **Healthcare:** payer mix (sorted bars, not a pie), length-of-stay distribution (histogram), monthly volumes (line).
> - **Finance:** spend by category (sorted bars), fraud rate over time (line of a rate, not two counts on dual axes), credit score vs balance (scatter).
> - **Product:** conversion by channel (sorted bars with the rate, not counts), retention curves (lines), feature usage vs retention (scatter).

> **AI in practice:** Ask an assistant "what chart should I use?" and it will usually suggest something reasonable, but it doesn't know your audience or the decision. Give it the question type and the audience, and check its suggestion against the table above. Never accept a pie with many slices or a dual-axis chart without asking "what would this look like as sorted bars or indexed lines?"
`,
    resources: [
      vizCatalogue,
      swd,
      yt('how to choose the right chart type data visualization', 'Choosing the right chart'),
    ],
    practice: [
      {
        id: 'viz-1-p1', type: 'mcq', concept: 'chart-choice',
        prompt: 'A nurse manager asks: "How long do our inpatients usually stay, and are there unusually long stays?" Which chart answers this best?',
        choices: [
          'A histogram of `length_of_stay` for inpatient encounters',
          'A line chart of average length of stay by month',
          'A pie chart of stays by number of days',
          'A bar chart of total length of stay by diagnosis',
        ],
        answer: 0,
        explanation: '"What is typical, and are there outliers?" is a **distribution** question: a histogram (or box plot) shows it. A monthly line of averages answers a trend question and hides the spread. A pie of 9 day-values asks the reader to compare angles. Total days by diagnosis is a comparison of sums, mixing volume with length.',
      },
      {
        id: 'viz-1-p2', type: 'sql', concept: 'chart-ready-data',
        prompt: 'Prepare a **long** (tidy) table for a multi-line chart of monthly volumes by encounter type. Return `month` (`YYYY-MM` text), `encounter_type`, `encounters` (count), one row per month and type.',
        starter: 'SELECT \nFROM encounters\n',
        solution: "SELECT substr(encounter_date, 1, 7) AS month, encounter_type, COUNT(*) AS encounters\nFROM encounters\nGROUP BY month, encounter_type",
        hint: '`substr(encounter_date, 1, 7)` gives `YYYY-MM`. Group by both month and type.',
        explanation: '96 rows: 24 months × 4 types. This long shape is what Power BI and Tableau want: month on the x-axis, `encounter_type` on Color (Legend), `encounters` on y.',
      },
      {
        id: 'viz-1-p3', type: 'python', concept: 'chart-ready-data',
        prompt: 'Make the **wide** version for pandas plotting: `result` must be a DataFrame with one row per month (index = `month`, `YYYY-MM` text, 24 rows) and one column per encounter type **in alphabetical order** (Emergency, Inpatient, Outpatient, Telehealth) holding encounter counts. Then draw it with `result.plot()` (one line per type).',
        starter: `import pandas as pd
import matplotlib.pyplot as plt

enc = pd.read_csv('encounters.csv')
enc['month'] = enc['encounter_date'].str[:7]

result = None  # your code here
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt

enc = pd.read_csv('encounters.csv')
enc['month'] = enc['encounter_date'].str[:7]
result = enc.pivot_table(index='month', columns='encounter_type', values='encounter_id', aggfunc='count')
ax = result.plot(figsize=(9, 3.5), title='Encounters per month by type')`,
        check: FIG + `assert len(ax.get_lines()) == 4, f"Draw one line per encounter type (4 lines); found {len(ax.get_lines())}. Call result.plot() on the wide table."`,
        hint: '`enc.pivot_table(index=\'month\', columns=\'encounter_type\', values=\'encounter_id\', aggfunc=\'count\')` (or `pd.crosstab(enc[\'month\'], enc[\'encounter_type\'])`). Columns come out alphabetical.',
        explanation: 'The pivot is the long table from the previous question turned sideways: rows = month, columns = type. `df.plot()` draws one line per column. The chart also shows why four lines with very different levels (Outpatient ≈ 70/month, the rest ≈ 15–25) can be hard to read: the next lesson fixes that with direct labels and emphasis.',
      },
      {
        id: 'viz-1-p4', type: 'python', concept: 'pie-alternative',
        prompt: 'A slide shows **payer mix** as a 5-slice pie. Replace it. Count `patients` by `insurance_type`, filling missing values with `\'Unknown\'`; store the counts in `result` (a Series indexed by insurance type). Then draw a **horizontal bar chart sorted so the largest group is on top**. No pie allowed. (Graded on `result` and on your figure: 5 bars, ascending from bottom to top, adding up to 500 patients.)',
        starter: `import pandas as pd
import matplotlib.pyplot as plt

patients = pd.read_csv('patients.csv')

result = None  # your code here
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt

patients = pd.read_csv('patients.csv')
result = patients['insurance_type'].fillna('Unknown').value_counts().sort_values()

fig, ax = plt.subplots(figsize=(7, 3.5))
bars = ax.barh(result.index, result.values, color='#4C72B0')
ax.bar_label(bars, padding=3)
ax.set_title('Commercial is the largest payer: 207 of 500 patients')
ax.spines[['top', 'right']].set_visible(False)`,
        check: FIG + `from matplotlib.patches import Wedge
assert not any(isinstance(p, Wedge) for p in ax.patches), "That's still a pie chart: use ax.barh(...)."
w = [float(p.get_width()) for p in ax.patches]
assert len(w) == 5, f"Expected 5 bars (4 payers + Unknown), found {len(w)}."
assert w == sorted(w), "Sort ascending before barh so the largest bar is on top."
assert abs(sum(w) - 500) < 1e-6, f"The bars should add up to 500 patients; they add up to {sum(w):g}."`,
        hint: '`patients[\'insurance_type\'].fillna(\'Unknown\').value_counts().sort_values()`, then `ax.barh(result.index, result.values)`.',
        explanation: 'Commercial 207, Medicare 124, Medicaid 100, Self-pay 54, Unknown 15. In a pie, Medicare and Medicaid (124 vs 100) are hard to tell apart; in sorted bars the ranking is obvious and the labels give exact values. Keeping "Unknown" visible is honest: dropping it would quietly change the shares.',
      },
      {
        id: 'viz-1-p5', type: 'multi', concept: 'table-vs-chart',
        prompt: 'In which situations is a **table** a better choice than a chart? Select all that apply.',
        choices: [
          'The billing team needs to look up the exact balance of 30 specific pending claims',
          'A one-page KPI summary with encounters (count), billed charges ($) and readmission rate (%) for this quarter vs last',
          'Showing whether monthly card spend rose or fell over 24 months',
          'Showing which of 7 spend categories is largest',
        ],
        answers: [0, 1],
        explanation: 'Tables win for **lookup of exact values** and for **few numbers with different units**. A 24-month trend is a shape (line chart), and a ranking of 7 categories is a shape too (sorted bars): in a table the reader has to build the pattern in their head.',
      },
    ],
    quiz: [
      {
        id: 'viz-1-q1', type: 'mcq', concept: 'composition',
        prompt: 'Leadership asks: "Did our **mix** of encounter types (Outpatient, Emergency, Inpatient, Telehealth) shift between 2024 and 2025?" Which chart answers this best?',
        choices: [
          'A 100% stacked bar: one bar per year, segments = encounter types, labeled with shares',
          'Two pie charts side by side, one per year',
          'A scatter plot of daily 2024 counts vs daily 2025 counts',
          'A histogram of total charges, colored by year',
        ],
        answer: 0,
        explanation: 'A change in **composition** across a few periods → 100% stacked bars (or side-by-side bars of shares). Two pies force the reader to compare angles across two circles, which people do badly. A scatter of daily counts answers a relationship question; a histogram of charges answers a distribution question.',
      },
      {
        id: 'viz-1-q2', type: 'mcq', concept: 'dual-axis',
        prompt: 'A slide plots **monthly fraud transactions** (left axis, 0–8) and **monthly card transactions** (right axis, 180–240) as two lines on one chart. The presenter says: "In September 2025 fraud crossed above volume, a red flag." What is the main problem?',
        choices: [
          'The crossing is an artifact of two arbitrary axis scales; plot the fraud **rate** (fraud per 1,000 transactions) on one axis instead',
          'Fraud should be on the right axis because it is the smaller number',
          'The chart needs gridlines for both axes so readers can line up the values',
          'Lines are wrong for monthly data; it should be a pie chart per month',
        ],
        answer: 0,
        explanation: 'With dual axes, where lines sit and whether they cross depends entirely on the ranges the author chose. "Fraud relative to volume" is a ratio: compute it and plot one line. Swapping sides or adding gridlines doesn\'t fix the arbitrariness; a pie per month would hide the trend.',
      },
      {
        id: 'viz-1-q3', type: 'mcq', concept: 'chart-choice',
        prompt: 'A risk analyst asks whether customers with higher credit scores hold higher total balances. Which chart?',
        choices: [
          'Scatter plot: one dot per customer, credit score on x, total balance on y',
          'Line chart of total balance by credit score, sorted by customer id',
          'Stacked bar of balance by segment',
          'Pie chart of balance by credit score band',
        ],
        answer: 0,
        explanation: '"Do A and B move together?" is a **relationship** question → scatter (optionally with a trend line, as in the regression lessons). A line connecting customers implies a sequence that doesn\'t exist; segments and pies answer composition questions.',
      },
      {
        id: 'viz-1-q4', type: 'sql', concept: 'chart-ready-data',
        prompt: 'Prepare the data for a **histogram** of inpatient length of stay. Return `length_of_stay` and `stays` (number of **Inpatient** encounters with that length), **ordered by `length_of_stay` ascending**.',
        solution: "SELECT length_of_stay, COUNT(*) AS stays\nFROM encounters\nWHERE encounter_type = 'Inpatient'\nGROUP BY length_of_stay\nORDER BY length_of_stay",
        orderMatters: true,
        explanation: 'A histogram of a whole-number variable is just a `GROUP BY` of the value: 9 bars for 1–9 days. For a continuous variable you would first bin it (e.g. `CAST(total_charge / 5000 AS INT) * 5000 AS bin`). In our data inpatient stays are spread fairly evenly over 1–9 days.',
      },
      {
        id: 'viz-1-q5', type: 'python', concept: 'chart-ready-data',
        prompt: 'For a bar chart of **upgrade rate by device**: a user "upgraded" if they have a row in `subscriptions`. Store in `result` a Series indexed by `device` with the share of users who upgraded (0–1, **unrounded**).',
        starter: `import pandas as pd

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')

result = None  # your code here
`,
        solution: `import pandas as pd

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')
users['upgraded'] = users['user_id'].isin(subs['user_id']).astype(int)
result = users.groupby('device')['upgraded'].mean()`,
        explanation: 'Flag with `isin` (a LEFT JOIN + "is not null" in SQL), then the mean of a 0/1 column is the rate. Web ≈ 24.9%, iOS ≈ 19.8%, Android ≈ 16.2%. Chart the **rate**, not the count of upgrades: iOS has the most users, so a count chart would mislead.',
      },
      {
        id: 'viz-1-q6', type: 'mcq', concept: 'pie-charts',
        prompt: 'When is a pie (or donut) chart a reasonable choice?',
        choices: [
          'Showing that 12% of encounters are inpatient stays and 88% are not',
          'Comparing card spend across 7 categories',
          'Showing monthly encounters over two years',
          'Comparing payer mix between four hospitals',
        ],
        answer: 0,
        explanation: 'Pies work only for **2–3 parts** of one whole, when "part of the whole" is the message. Seven categories need sorted bars; time needs a line; comparing compositions across four groups needs 100% stacked bars (four pies can\'t be compared accurately).',
      },
      {
        id: 'viz-1-q7', type: 'multi', concept: 'chart-choice',
        prompt: 'A draft dashboard has these four visuals. Which should be **redesigned**? Select all that apply.',
        choices: [
          'A 3-D pie of billed charges by the 10 diagnoses',
          'A line chart connecting encounter counts of the 8 provider cities in alphabetical order',
          'A line chart of monthly encounters, Jan 2024 – Dec 2025',
          'A horizontal bar chart of average charge by diagnosis, sorted from largest to smallest',
        ],
        answers: [0, 1],
        explanation: 'The 3-D pie distorts angles and has too many slices (use sorted bars). A line between cities implies a sequence or trend that doesn\'t exist (cities are categories: use bars). The monthly line and the sorted bar chart are the right defaults for their questions.',
      },
    ],
    takeaways: [
      'Name the question type first: comparison → sorted bars, trend → line, distribution → histogram/box plot, composition → stacked bars, relationship → scatter.',
      'Pies only for 2–3 parts; never 3-D; dual axes let the author draw any conclusion: index, use a ratio, or use two panels.',
      'Tables for looking up exact values and mixed units; charts for patterns.',
      'Shape the data to the chart\'s grain first: long for Power BI/Tableau/seaborn, wide for pandas df.plot() and Excel.',
    ],
    tips: [
      'Before building any chart, write the question it answers as a sentence. If you can\'t, you don\'t need the chart.',
    ],
    reflection: 'Pick one chart from a report or news article you saw recently. What question type does it answer, and would a different chart answer it better? Explain why.',
  },
  // ------------------------------------------------------------------
  {
    id: 'viz-2',
    title: 'Decluttering and emphasis',
    minutes: 55,
    objectives: [
      'Remove non-data ink (borders, heavy gridlines, redundant legends) without losing information',
      'Use preattentive attributes (color, position, size) to direct attention to the one thing that matters',
      'Choose sequential, diverging or categorical palettes, and keep them colorblind-safe',
      'Write titles that state the insight, label directly, and avoid truncated bar axes',
    ],
    body: `
## Every pixel should earn its place

Edward Tufte called it the **data-ink ratio**: the share of a chart's ink that shows data. Borders, heavy gridlines, background shading, 3-D effects and legends that repeat the axis labels add work for the reader and no information. Cole Nussbaumer Knaflic (*Storytelling with Data*) puts it as: **clutter is your enemy; focus attention where you want it**.

Decluttering checklist:

1. Remove chart borders and the top/right axis lines (spines).
2. Lighten or remove gridlines; if you label values directly, drop the value axis.
3. Replace the legend with **direct labels** next to the lines or bars.
4. Sort bars; use horizontal bars for long labels (no rotated text).
5. One accent color for the point of the chart, gray for everything else.
6. A **title that states the takeaway**, not the chart type.

## Before and after on our fraud data

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt

tx = pd.read_csv('transactions.csv')
spend = tx[tx['category'] != 'Deposit']
rate = spend.groupby('category')['is_fraud'].mean() * 100     # % of transactions confirmed as fraud

fig, axes = plt.subplots(1, 2, figsize=(12, 4.2), layout='constrained')
# Before: alphabetical, rainbow colors, heavy grid, legend, generic title
ax = axes[0]
ax.bar(rate.index, rate.values, color=plt.cm.tab10.colors[:len(rate)])
ax.legend(ax.patches, rate.index, fontsize=7)
ax.grid(True, linewidth=1)
ax.set_title('Fraud rate by category')
ax.tick_params(axis='x', labelrotation=45)

# After: sorted, gray + one accent, direct labels, insight title, no axis to decode
s = rate.sort_values()
ax = axes[1]
colors = ['#C44E52' if c == 'Entertainment' else '#BFBFBF' for c in s.index]
bars = ax.barh(s.index, s.values, color=colors)
ax.bar_label(bars, labels=[f'{v:.1f}%' for v in s.values], padding=3)
ax.set_title('Entertainment has the highest fraud rate:\\n2.0% of transactions, almost 4x Healthcare', loc='left')
ax.spines[['top', 'right', 'bottom']].set_visible(False)
ax.set_xticks([])
s.round(2)
\`\`\`

Same data, same size. The right chart can be read in two seconds because the eye goes straight to the one colored bar.

## Preattentive attributes

Some visual features are processed **before** conscious attention, in a fraction of a second: **color hue and intensity, position, size, length, orientation, enclosure**. Use them deliberately:

- **Color**: one accent hue against gray is the strongest tool you have. If everything is colored, nothing stands out.
- **Position and length**: the most **accurate** encodings for comparing values (that's why bars and dots beat pies and bubbles).
- **Size and boldness**: for the one number on a KPI card or the one line you're talking about.

Use emphasis **once per chart**. Highlighting three things highlights nothing.

## Color with a purpose

| Palette | Use when | Example |
|---|---|---|
| **Categorical** (distinct hues) | Unordered groups, ideally ≤ 5–6 | Encounter type, acquisition channel |
| **Sequential** (light → dark, one hue) | Ordered values from low to high | Heatmap of encounter counts, choropleth of fraud rate |
| **Diverging** (two hues, neutral middle) | Values above/below a meaningful midpoint | Budget variance vs target, change vs last year |
| **Highlight** (gray + one accent) | Most presentation charts | "Our clinic" vs other clinics |

**Accessibility:** roughly 1 in 12 men and 1 in 200 women have a color-vision deficiency, most often red–green. So:

- Don't encode meaning with **red vs green alone**: use blue/orange, add labels, icons or line styles.
- Use tested palettes: **Okabe–Ito**, **ColorBrewer** (has a "colorblind safe" filter), matplotlib's \`viridis\`/\`cividis\`, seaborn's \`'colorblind'\` palette, Tableau's "Color Blind" palette.
- Keep text contrast high (at least 4.5:1 for normal text, as in the Power BI accessibility lesson).
- Be consistent: the same category gets the same color on every chart of a report.

## Direct labels instead of legends

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt

enc = pd.read_csv('encounters.csv')
enc['quarter'] = pd.PeriodIndex(enc['encounter_date'], freq='Q').astype(str)
q = enc.pivot_table(index='quarter', columns='encounter_type', values='encounter_id', aggfunc='count')

okabe_ito = {'Outpatient': '#0072B2', 'Emergency': '#D55E00', 'Telehealth': '#009E73', 'Inpatient': '#CC79A7'}
# label positions: each line's last value, nudged so labels stay at least 14 apart
label_y, last = {}, -1e9
for name, v in q.iloc[-1].sort_values().items():
    last = max(v, last + 14)
    label_y[name] = last

fig, ax = plt.subplots(figsize=(9, 4))
for col, color in okabe_ito.items():
    ax.plot(q.index, q[col], color=color, linewidth=2)
    ax.text(len(q) - 1 + 0.15, label_y[col], col, color=color, va='center')   # label at the line's end
ax.set_title('Outpatient visits drive volume; the other types are stable', loc='left')
ax.set_ylabel('Encounters per quarter')
ax.set_ylim(bottom=0)
ax.set_xlim(right=len(q) + 0.8)    # room for the labels
ax.spines[['top', 'right']].set_visible(False)
q
\`\`\`

No legend to look up: each line carries its own name in its own color. The palette is Okabe–Ito, distinguishable for common color-vision deficiencies.

## Titles that state the insight

| Descriptive title (weak) | Insight title (strong) |
|---|---|
| Fraud rate by category | Entertainment has the highest fraud rate: 2.0%, almost 4x Healthcare |
| Upgrade rate by channel | Referral users upgrade at 26%, Paid Search at 16% |
| Readmissions by payer | Readmission rates differ by payer (15%–21%), but the gaps are within noise |

An insight title is a **full sentence with a number**, and the chart is the evidence for it. If you can't write one, you may not have a finding yet. (Keep the descriptive part in a subtitle when the chart will be reused.)

## Truncated axes

**Bars encode values by length, so bar axes must start at zero.** Starting at 14% makes a 15% vs 21% difference look like a 10× difference:

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.ticker as mtick

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
inp = enc[enc['encounter_type'] == 'Inpatient'].merge(pat[['patient_id', 'insurance_type']], on='patient_id')
rate = inp.dropna(subset=['insurance_type']).groupby('insurance_type')['readmitted_30d'].mean().sort_values()

fig, axes = plt.subplots(1, 2, figsize=(11, 3.8), layout='constrained')
for ax, bottom, title in [(axes[0], 0.14, 'Before: axis starts at 14%'), (axes[1], 0, 'After: axis starts at 0')]:
    ax.bar(rate.index, rate.values, color='#4C72B0')
    ax.set_ylim(bottom, 0.22)
    ax.yaxis.set_major_formatter(mtick.PercentFormatter(xmax=1.0))
    ax.set_title(title)
    ax.spines[['top', 'right']].set_visible(False)
rate.round(3)
\`\`\`

**Line charts** encode values by position and slope, so a non-zero baseline is acceptable (a credit-score trend between 690 and 700 would be a flat line at zero), as long as the axis is clearly labeled and you don't exaggerate a tiny change.

## Common mistakes

- Decluttering so far that values can't be read (no axis **and** no labels).
- Using a sequential palette for unordered categories, or a rainbow for ordered values.
- Red/green "good/bad" encodings with nothing else to tell them apart.
- Different colors for the same category on different pages.
- A highlight color that has no meaning ("I just liked orange").

> **Interview tip:** A classic take-home critique question: "What would you improve in this chart?" Answer in a fixed order: (1) does the chart type fit the question, (2) is the axis honest (zero baseline for bars), (3) clutter to remove, (4) what to emphasize and how, (5) a title that states the takeaway.

> **On the job:**
> - **Healthcare:** highlight your unit's readmission rate against gray peer units; use a diverging palette for variance vs the CMS benchmark.
> - **Finance:** highlight the one category with rising fraud; avoid red/green-only P&L coloring (add +/− signs).
> - **Product:** label the treatment line directly in an experiment readout; gray out the 20 features nobody asked about.

> **AI in practice:** If you ask an assistant to "make this chart look professional", it often adds things (gradients, legends, gridlines, rotated labels). Ask instead: "remove the legend and label lines directly, gray everything except X, start the y-axis at zero, and use this title: …". Specific instructions get decluttered charts.
`,
    resources: [
      colorBrewer,
      mplDocs,
      yt('storytelling with data declutter chart before after', 'Decluttering a chart, before and after'),
    ],
    practice: [
      {
        id: 'viz-2-p1', type: 'python', concept: 'declutter',
        prompt: 'Build the decluttered fraud chart yourself. Store in `result` the **fraud rate in percent** (`is_fraud` mean × 100, **unrounded**) per `category`, excluding `Deposit` (a Series indexed by category). Then draw a **horizontal bar chart** that is: sorted ascending (largest on top); **gray with exactly one accent color** for the top category; **value labels** on the bars (`ax.bar_label`); and the **top and right spines removed**.',
        starter: `import pandas as pd
import matplotlib.pyplot as plt

tx = pd.read_csv('transactions.csv')

result = None  # your code here
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt

tx = pd.read_csv('transactions.csv')
spend = tx[tx['category'] != 'Deposit']
result = (spend.groupby('category')['is_fraud'].mean() * 100).sort_values()

colors = ['#C44E52' if c == result.idxmax() else '#BFBFBF' for c in result.index]
fig, ax = plt.subplots(figsize=(7, 4))
bars = ax.barh(result.index, result.values, color=colors)
ax.bar_label(bars, labels=[f'{v:.1f}%' for v in result.values], padding=3)
ax.set_title('Entertainment has the highest fraud rate (2.0%)', loc='left')
ax.spines[['top', 'right']].set_visible(False)`,
        check: FIG + `from matplotlib.colors import to_hex
w = [float(p.get_width()) for p in ax.patches]
assert len(w) == 7, f"Expected 7 bars (one per spend category), found {len(w)}."
assert w == sorted(w), "Sort ascending so the largest bar is on top."
cols = [to_hex(p.get_facecolor()) for p in ax.patches]
assert len(set(cols)) == 2, f"Use gray for all bars except one accent color: found {len(set(cols))} distinct colors."
assert cols.count(cols[-1]) == 1, "The accent color should be on the top (largest) bar only."
assert len(ax.texts) >= 7, "Add value labels to the bars with ax.bar_label(...)."
assert not ax.spines['top'].get_visible() and not ax.spines['right'].get_visible(), "Remove the top and right spines: ax.spines[['top', 'right']].set_visible(False)."`,
        hint: 'Sort the rates ascending, build a color list with a list comprehension (`\'#C44E52\' if c == \'Entertainment\' else \'#BFBFBF\'`), then `ax.barh(...)`, `ax.bar_label(bars, padding=3)`, `ax.spines[[\'top\', \'right\']].set_visible(False)`.',
        explanation: 'Entertainment 1.99%, Dining 1.58%, Utilities 1.36%, Shopping 1.21%, Travel 1.09%, Groceries 0.84%, Healthcare 0.54%. The checks mirror the decluttering checklist: sorted, one accent, direct labels, no extra lines. Note the counts are small (15 fraud transactions in Entertainment), a caveat for the memo lesson.',
      },
      {
        id: 'viz-2-p2', type: 'mcq', concept: 'truncated-axis',
        prompt: 'A bar chart of inpatient readmission rate by payer has its y-axis starting at 14%. The Medicaid bar (21.0%) looks about **10× taller** than the Commercial bar (14.7%). What is the right fix?',
        choices: [
          'Start the y-axis at 0%: bar length must be proportional to the value',
          'Keep the axis but add a note saying "axis does not start at zero"',
          'Switch to a 3-D bar chart so the differences look more realistic',
          'Use a log scale so small rates are visible',
        ],
        answer: 0,
        explanation: 'Bars encode value by length, so a truncated baseline exaggerates differences (here 1.4× looks like 10×). A footnote doesn\'t undo the visual impression; 3-D makes length harder to judge; a log scale is for data spanning orders of magnitude, not 15% vs 21%. If you need to show small differences, use a dot plot or a line, which may have a non-zero baseline.',
      },
      {
        id: 'viz-2-p3', type: 'python', concept: 'direct-labels',
        prompt: 'Draw **quarterly** encounter counts by `encounter_type` as **4 lines** with **direct labels instead of a legend**: no legend on the axes, and at least 4 text labels placed with `ax.text(...)`. Add a title. (Graded on the figure.)',
        starter: `import pandas as pd
import matplotlib.pyplot as plt

enc = pd.read_csv('encounters.csv')
enc['quarter'] = pd.PeriodIndex(enc['encounter_date'], freq='Q').astype(str)
q = enc.pivot_table(index='quarter', columns='encounter_type', values='encounter_id', aggfunc='count')

fig, ax = plt.subplots(figsize=(9, 4))
q.plot(ax=ax)          # this adds a legend: replace it with direct labels
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt

enc = pd.read_csv('encounters.csv')
enc['quarter'] = pd.PeriodIndex(enc['encounter_date'], freq='Q').astype(str)
q = enc.pivot_table(index='quarter', columns='encounter_type', values='encounter_id', aggfunc='count')

fig, ax = plt.subplots(figsize=(9, 4))
for col in q.columns:
    line, = ax.plot(q.index, q[col], linewidth=2)
    ax.text(len(q) - 1 + 0.15, q[col].iloc[-1], col, color=line.get_color(), va='center')
ax.set_xlim(right=len(q) + 0.8)
ax.set_title('Outpatient visits drive volume; other types are stable', loc='left')
ax.spines[['top', 'right']].set_visible(False)`,
        resultVar: '',
        check: FIG + `assert len(ax.get_lines()) == 4, f"Expected 4 lines (one per encounter type), found {len(ax.get_lines())}."
assert ax.get_legend() is None, "Remove the legend (draw with ax.plot in a loop, or call ax.get_legend().remove())."
assert len(ax.texts) >= 4, f"Label each line directly with ax.text(...): found {len(ax.texts)} text labels."
assert ax.get_title(loc='left').strip() or ax.get_title().strip(), "Add a title that states the takeaway."`,
        hint: 'Loop over `q.columns`: `line, = ax.plot(q.index, q[col])`, then `ax.text(len(q) - 1 + 0.15, q[col].iloc[-1], col, color=line.get_color())`. Text x positions on a categorical axis are 0, 1, 2, …',
        explanation: 'With categorical (text) x values, matplotlib places them at positions 0…7, so `len(q) - 1` is the last quarter. Matching each label\'s color to its line removes the back-and-forth between legend and chart. If you keep `q.plot(ax=ax)`, call `ax.get_legend().remove()`.',
      },
      {
        id: 'viz-2-p4', type: 'multi', concept: 'accessible-color',
        prompt: 'A fraud dashboard marks "flagged" transactions in red and "cleared" ones in green, nothing else. Which changes make it accessible to readers with red–green color-vision deficiency? Select all that apply.',
        choices: [
          'Use a colorblind-safe pair such as orange and blue',
          'Add a second cue: an icon, a text label ("Flagged") or a different marker shape',
          'Make the red darker and the green lighter so they also differ in brightness',
          'Make the red and green more saturated',
        ],
        answers: [0, 1, 2],
        explanation: 'Safe hues, a redundant non-color cue, and a brightness (lightness) difference all help: a lightness contrast survives color-vision deficiency and grayscale printing. More saturation keeps the same red/green hues that are confused in the first place.',
      },
      {
        id: 'viz-2-p5', type: 'mcq', concept: 'insight-title',
        prompt: 'Which title is best for a slide comparing upgrade rates by acquisition channel, presented to the marketing director?',
        choices: [
          'Referral users upgrade at 26%, Paid Search users at 16%',
          'Upgrade rate by acquisition channel, 2025',
          'Bar chart of upgrades',
          'Channel analysis',
        ],
        answer: 0,
        explanation: 'An insight title is a sentence with the finding and the numbers: the director gets the message even if they only read the title. The descriptive title is fine as a subtitle; "Bar chart of upgrades" describes the format, and "Channel analysis" describes the topic, not the finding.',
      },
    ],
    quiz: [
      {
        id: 'viz-2-q1', type: 'mcq', concept: 'preattentive',
        prompt: 'According to perception research (Cleveland & McGill), which encoding lets readers compare quantities **most accurately**?',
        choices: ['Position along a common scale (e.g. dots or bar ends on the same axis)', 'Angle (pie slices)', 'Area (bubbles)', 'Color saturation'],
        answer: 0,
        explanation: 'Position on a common scale is judged most accurately, then length; angle, area and color intensity are much less precise. That\'s why sorted bars and dot plots beat pies and bubble charts for comparisons, and color is best used for emphasis, not precise values.',
      },
      {
        id: 'viz-2-q2', type: 'mcq', concept: 'data-ink',
        prompt: 'You decluttered a bar chart of spend by category. Which change **went too far**?',
        choices: [
          'Removed both the value axis and the data labels, so values can\'t be read at all',
          'Removed the chart border and the top/right spines',
          'Removed the legend because each bar is labeled on the axis',
          'Lightened the gridlines to pale gray',
        ],
        answer: 0,
        explanation: 'Decluttering removes **non-data** ink. If neither an axis nor labels remain, the data itself is gone. Borders, spines, redundant legends and heavy gridlines are classic clutter.',
      },
      {
        id: 'viz-2-q3', type: 'python', concept: 'honest-axis',
        prompt: 'Store in `result` the **30-day readmission rate** (0–1, unrounded) of **Inpatient** encounters by patient `insurance_type`, **excluding patients with unknown insurance** (a Series indexed by insurance type, 4 rows). Then draw a **vertical bar chart** whose y-axis **starts at 0** and is **formatted as percentages** (0.2 → 20%).',
        starter: `import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.ticker as mtick

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')

result = None  # your code here
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.ticker as mtick

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
inp = enc[enc['encounter_type'] == 'Inpatient'].merge(pat[['patient_id', 'insurance_type']], on='patient_id')
result = inp.dropna(subset=['insurance_type']).groupby('insurance_type')['readmitted_30d'].mean()

fig, ax = plt.subplots()
ax.bar(result.index, result.values)
ax.set_ylim(bottom=0)
ax.yaxis.set_major_formatter(mtick.PercentFormatter(xmax=1.0))
ax.set_title('Readmission rates range from 15% to 21% by payer')`,
        check: FIG + `assert len(ax.patches) == 4, f"Expected 4 bars, found {len(ax.patches)}."
assert ax.get_ylim()[0] == 0, f"Bars must start at zero: the y-axis starts at {ax.get_ylim()[0]:.3f}."
label = str(ax.yaxis.get_major_formatter()(0.2, 0))
assert '%' in label and '20' in label, f"Format the y-axis so 0.2 shows as 20% (PercentFormatter(xmax=1.0)); it shows {label!r}."`,
        explanation: 'Commercial 14.7%, Medicare 16.1%, Self-pay 17.8%, Medicaid 21.0%. With a zero baseline the differences look like what they are: a few percentage points. (The stats track\'s chi-square test found these differences are not statistically significant, p ≈ 0.68: a caveat the title shouldn\'t hide.)',
      },
      {
        id: 'viz-2-q4', type: 'mcq', concept: 'palettes',
        prompt: 'A map shows each clinic\'s **budget variance** (from −15% under budget to +20% over). Which palette fits?',
        choices: [
          'Diverging: two hues with a neutral color at 0%',
          'Sequential: light to dark blue from −15% to +20%',
          'Categorical: a different hue per clinic',
          'Rainbow: red through violet',
        ],
        answer: 0,
        explanation: 'Values above and below a meaningful midpoint (on budget) → diverging. A sequential palette hides where "on budget" is; categorical hues encode identity, not value; rainbows have no perceptual order and are not colorblind-safe.',
      },
      {
        id: 'viz-2-q5', type: 'mcq', concept: 'truncated-axis',
        prompt: 'A **line chart** shows average customer credit score by month; values range from 690 to 700. Must the y-axis start at zero?',
        choices: [
          'No: lines encode position and slope, so a labeled non-zero baseline is fine, as long as small changes aren\'t presented as dramatic',
          'Yes: every chart must start at zero',
          'Yes, but only for line charts with more than 12 points',
          'No: it should be converted to a bar chart starting at 690',
        ],
        answer: 0,
        explanation: 'The zero rule is for **bars** (length encodes value). On a line chart from 0 to 700 the series would be a flat line and the real variation invisible. A bar chart starting at 690 is exactly the truncated-bar mistake.',
      },
      {
        id: 'viz-2-q6', type: 'multi', concept: 'insight-title',
        prompt: 'Which are characteristics of a good insight title? Select all that apply.',
        choices: [
          'It is a full sentence stating the finding',
          'It includes the key number(s)',
          'It is consistent with what the chart actually shows (no claim the chart doesn\'t support)',
          'It names the chart type so readers know how to read it',
        ],
        answers: [0, 1, 2],
        explanation: 'Finding + numbers + supported by the evidence. The chart type is visible; naming it wastes the most-read line on the slide.',
      },
      {
        id: 'viz-2-q7', type: 'mcq', concept: 'emphasis',
        prompt: 'A slide compares the readmission rate of 12 hospital units. You will talk about **Cardiology**, which is the highest. Best design?',
        choices: [
          'Sorted bars, all gray except Cardiology in one accent color, with its value labeled',
          'Twelve different colors with a legend',
          'Sorted bars, each unit a different shade of blue from light to dark',
          'A pie chart with the Cardiology slice exploded',
        ],
        answer: 0,
        explanation: 'Gray + one accent uses color (a preattentive attribute) to point at the one bar you\'ll talk about. Twelve hues or a gradient give every bar equal weight; a 12-slice pie fails as a comparison chart.',
      },
      {
        id: 'viz-2-q8', type: 'numeric', concept: 'truncated-axis',
        prompt: 'In our data the inpatient readmission rate is 17/81 for Medicaid and 21/143 for Commercial. On a bar chart whose y-axis **starts at 14%** (0.14), how many times taller does the Medicaid bar **look** than the Commercial bar? (visible height = rate − 0.14; answer to 1 decimal)',
        answer: 10.2, tolerance: 0.1,
        explanation: 'Visible heights: 17/81 − 0.14 = 0.0699 and 21/143 − 0.14 = 0.0069, a ratio of about **10.2**. The real ratio of the rates is 0.2099 / 0.1469 ≈ 1.43. Tufte called this distortion the **lie factor** (shown effect ÷ real effect ≈ 7).',
      },
    ],
    takeaways: [
      'Remove non-data ink: borders, heavy grids, redundant legends, 3-D; keep what\'s needed to read values.',
      'Gray + one accent color: emphasis is a choice, used once per chart.',
      'Sequential for ordered values, diverging around a meaningful midpoint, categorical for ≤ 5–6 groups; never red/green alone.',
      'Titles state the insight with a number; bars start at zero, lines may not.',
    ],
    tips: [
      'Squint test: blur your eyes at the chart. The first thing you see should be the point of the chart.',
      'Keep a personal "house style" (fonts, gray, one accent, Okabe–Ito palette) and reuse it in matplotlib, Power BI and Tableau.',
    ],
    reflection: 'Take the "before" fraud chart from this lesson and list, in order, every change you would make and why each one helps the reader.',
  },
  // ------------------------------------------------------------------
  {
    id: 'viz-3',
    title: 'Dashboard design principles',
    minutes: 60,
    objectives: [
      'Start a dashboard from its audience and the decisions it supports',
      'Build a KPI hierarchy: headline numbers with comparisons, then drivers, then detail',
      'Lay out a one-screen dashboard (Z pattern), with sensible filters, consistency and performance',
      'Design hospital operations, fraud monitoring and product growth dashboards on paper, and write the queries behind their KPIs',
    ],
    body: `
## A dashboard is a decision tool, not a chart collection

You built Power BI report pages in the PL-300 lessons. The hardest part of a dashboard isn't the tool: it's deciding **what goes on it**. Start with questions, not visuals:

1. **Who** will use it? (executive, manager, analyst, frontline staff)
2. **What decisions** will they make with it, and **how often**? (daily staffing, weekly fraud review, quarterly budget)
3. **Which 3–5 metrics** tell them whether action is needed? Compared **to what**? (target, last period, benchmark)
4. What do they do **next** when a number looks bad? (that's your drill-down or detail page)

If a metric doesn't change a decision, it doesn't belong on the main page.

## Three kinds of dashboards

| Type | Audience | Refresh | Design |
|---|---|---|---|
| **Strategic** | Executives | Monthly/quarterly | Few KPIs vs targets, trends, very little interaction |
| **Operational** | Managers, frontline | Daily or near real-time | Current status, alerts, exceptions ("what needs attention now?") |
| **Analytical** | Analysts | On demand | Filters, drill-downs, segment comparisons for exploration |

Mixing them is the most common failure: an executive page with 14 slicers, or an operational page that only shows last quarter.

## The KPI hierarchy

Readers scan top-left first and move in a **Z pattern** (left to right, then diagonally down, then left to right again). Use that:

1. **Top row: KPI cards** ("BANs", big-ass numbers): 3–5 headline numbers, each with a **comparison** (vs target, vs prior period) and a direction. A number without context is just trivia: "17.0% readmitted" means nothing; "17.0%, up 2.1 pts vs last year, target 15%" is a status.
2. **Middle: drivers and trends**: what's moving the headline numbers (trend line, breakdown by unit/category/channel).
3. **Bottom: detail**: a table of exceptions, top-N lists, or a link to a drill-through page.

## Layout, filters and consistency

- **The one-screen rule**: the main page fits on one screen without scrolling. If it doesn't fit, split by audience or question, not by cramming.
- **Grid alignment and white space**: align visuals on a grid; group related visuals; leave space between groups.
- **Filters**: put global filters (date range, region) in one consistent place (top or left); set **sensible defaults** (e.g. last full month, not "all time"); show what's filtered ("Showing: Jan–Dec 2025, all facilities").
- **Consistency**: same color for the same thing on every page, same number formats (one decimal for percentages, $K for money), same date grain.
- **Definitions and freshness**: a footer or info icon with metric definitions ("Readmission = return inpatient stay within 30 days of discharge") and "Data as of …". Trust in a dashboard is lost the first time two people compute "active users" differently.

## Performance

A dashboard that takes 20 seconds to load won't be used. Common fixes (same ideas in Power BI and Tableau):

- Fewer visuals per page (each visual is at least one query).
- Pre-aggregate in SQL or the data model instead of loading row-level data you don't show.
- Import/extract instead of live queries when real-time isn't needed.
- Limit high-cardinality visuals (a table with 100,000 rows, a scatter with millions of points).
- Avoid complex row-by-row calculations evaluated at view time.

## Design on paper first: three examples

Sketch before you build. A wireframe on paper (or a slide with boxes) takes 15 minutes and catches the "what is this for?" problems before you spend days in a tool.

**1. Hospital operations (operational, daily, for the nursing director)**

\`\`\`text
┌──────────────┬──────────────┬──────────────┬──────────────┐
│ Encounters   │ Inpatient    │ Avg length   │ 30-day       │
│ this month   │ stays        │ of stay      │ readmit rate │
│ vs last month│ vs last month│ vs target    │ vs target    │
├──────────────┴──────────────┼──────────────┴──────────────┤
│ Encounters per day by type  │ Readmission rate by diagnosis│
│ (line, last 90 days)        │ (sorted bars, target line)   │
├─────────────────────────────┴─────────────────────────────┤
│ Exceptions: stays > 7 days, readmissions this week (table) │
└────────────────────────────────────────────────────────────┘
Filters (top right): facility, date range (default: last full month)
\`\`\`

**2. Fraud monitoring (operational, daily, for the fraud operations team)**

\`\`\`text
┌─────────────┬─────────────┬─────────────┬─────────────────┐
│ Fraud txns  │ Fraud rate  │ $ lost to   │ Open cases      │
│ last 7 days │ per 1,000   │ fraud (MTD) │ awaiting review │
├─────────────┴─────────────┼─────────────┴─────────────────┤
│ Fraud rate per 1,000 txns │ Fraud rate by category / merchant│
│ by week, with alert band  │ (sorted bars, top 10)            │
├───────────────────────────┴─────────────────────────────────┤
│ Queue: flagged transactions, newest first (table, drill to case)│
└─────────────────────────────────────────────────────────────────┘
\`\`\`

**3. Product growth (strategic, monthly, for the VP of Product)**

\`\`\`text
┌───────────┬───────────┬──────────────┬──────────────┐
│ Signups   │ Upgrade   │ Paid users   │ MRR          │
│ vs LM     │ rate      │ (active subs)│ vs target    │
├───────────┴───────────┼──────────────┴──────────────┤
│ Signups and upgrade   │ Upgrade rate by channel     │
│ rate by month (2 panels│ and device (sorted bars)   │
│ sharing the x-axis)   │                             │
├───────────────────────┴─────────────────────────────┤
│ Funnel: signup → onboarding → create project → upgrade │
└─────────────────────────────────────────────────────┘
\`\`\`

Notice: no pie charts, no dual axes, rates instead of raw counts where groups differ in size, and every KPI has a comparison.

## The queries behind the KPI cards

Every card is one aggregate. Writing them in SQL first makes the numbers testable and lets you reconcile the dashboard later:

\`\`\`sql
-- Hospital ops KPI row for 2025
SELECT COUNT(*) AS encounters,
       SUM(encounter_type = 'Inpatient') AS inpatient_stays,
       ROUND(AVG(CASE WHEN encounter_type = 'Inpatient' THEN length_of_stay END), 2) AS avg_los
FROM encounters
WHERE encounter_date >= '2025-01-01';
\`\`\`

(\`SUM(condition)\` counts rows where the condition is true, because SQLite evaluates a comparison to 1 or 0.)

## Common mistakes

- Starting from "what data do we have?" instead of "what decisions are made?".
- KPI cards with no comparison, or with the comparison in a different place than the number.
- Too many visuals (more than ~6–8 on a page), or a page that scrolls.
- Every filter on every page, with "All" as the default for date.
- Rates computed as averages of rates (as in the Power BI DAX lessons: divide sums, don't average ratios).
- No definitions: two teams computing "readmission rate" with different denominators.

> **Interview tip:** "Walk me through how you'd design a dashboard for X" is a common analyst interview question. Structure: audience and decisions → 3–5 KPIs with comparisons → layout (KPIs top, drivers middle, detail bottom) → filters and defaults → data refresh and definitions → how you'd check it's used (talk to users after two weeks).

> **On the job:**
> - **Healthcare:** CMS-style quality measures (readmissions, length of stay) are usually shown against targets and peer benchmarks, with exception lists for care managers.
> - **Finance:** fraud and risk dashboards are operational: alert thresholds, queues and drill-through to the transaction, plus strict access control.
> - **Product:** growth dashboards pair a North Star metric with its input metrics (signups, activation, conversion, retention) and segment them by channel and platform.

> **AI in practice:** AI dashboard builders (Copilot in Power BI, Tableau's AI features) can lay out a page from a prompt. They can't know who the audience is or what decision it supports: write the brief yourself (audience, decisions, KPIs, comparisons), give it to the tool, then review the result against this lesson's checklist.
`,
    resources: [
      yt('dashboard design best practices KPI layout', 'Dashboard design best practices'),
      swd,
      yt('how to wireframe a dashboard before building', 'Wireframing a dashboard'),
    ],
    practice: [
      {
        id: 'viz-3-p1', type: 'sql', concept: 'kpi-queries',
        prompt: 'Write the **KPI row** of the hospital operations dashboard for **2025** (`encounter_date` from `2025-01-01`). Return one row with: `encounters` (all encounters), `inpatient_stays`, `avg_los` (average `length_of_stay` of inpatient stays, rounded to 2 decimals), `readmit_rate_pct` (inpatient readmissions ÷ inpatient stays × 100, rounded to 2 decimals).',
        starter: "SELECT \nFROM encounters\nWHERE encounter_date >= '2025-01-01'\n",
        solution: "SELECT COUNT(*) AS encounters,\n       SUM(encounter_type = 'Inpatient') AS inpatient_stays,\n       ROUND(AVG(CASE WHEN encounter_type = 'Inpatient' THEN length_of_stay END), 2) AS avg_los,\n       ROUND(100.0 * SUM(readmitted_30d) / SUM(encounter_type = 'Inpatient'), 2) AS readmit_rate_pct\nFROM encounters\nWHERE encounter_date >= '2025-01-01'",
        hint: '`SUM(encounter_type = \'Inpatient\')` counts inpatient rows. For the average LOS use `AVG(CASE WHEN … THEN length_of_stay END)` so non-inpatient rows are NULL and ignored. Use `100.0 *` to avoid integer division.',
        explanation: 'One query, four cards. Note the denominators: average LOS and readmission rate are **per inpatient stay**, not per encounter. Averaging `length_of_stay` over all encounters (where outpatient = 0) would give a meaningless, much smaller number.',
      },
      {
        id: 'viz-3-p2', type: 'sql', concept: 'kpi-queries',
        prompt: 'Fraud monitoring trend for **2025**, card spend only (exclude `Deposit`). Return `month` (`YYYY-MM`), `transactions`, `fraud_txns` (sum of `is_fraud`) and `fraud_per_1000` (fraud transactions per 1,000 transactions, rounded to 2 decimals), **ordered by month**.',
        solution: "SELECT substr(txn_date, 1, 7) AS month,\n       COUNT(*) AS transactions,\n       SUM(is_fraud) AS fraud_txns,\n       ROUND(1000.0 * SUM(is_fraud) / COUNT(*), 2) AS fraud_per_1000\nFROM transactions\nWHERE category <> 'Deposit' AND txn_date >= '2025-01-01'\nGROUP BY month\nORDER BY month",
        orderMatters: true,
        hint: 'Filter `category <> \'Deposit\'` and the 2025 dates, group by `substr(txn_date, 1, 7)`, and compute `1000.0 * SUM(is_fraud) / COUNT(*)`.',
        explanation: 'A **rate per 1,000** is what goes on the trend chart: raw fraud counts rise and fall with volume. Monthly counts are small (0–7), so expect noise; an operational dashboard would add an alert band (e.g. above the 2024 average + 2 standard deviations) rather than react to every bump.',
      },
      {
        id: 'viz-3-p3', type: 'mcq', concept: 'audience-first',
        prompt: 'A manager asks you to "build a dashboard with all our encounter data." What should you do first?',
        choices: [
          'Ask who will use it, which decisions they make with it and how often, and which numbers would make them act',
          'Build a page with every column as a slicer so users can explore anything',
          'Start with the most visually impressive chart types to get buy-in',
          'Export the encounters table to Excel and share it',
        ],
        answer: 0,
        explanation: 'Audience and decisions determine the KPIs, comparisons, refresh and layout. "All the data" with every slicer is an analytical tool nobody asked for; impressive visuals without a purpose don\'t get used; a raw export isn\'t a dashboard.',
      },
      {
        id: 'viz-3-p4', type: 'multi', concept: 'kpi-hierarchy',
        prompt: 'Which belong in the **top row** of the VP of Product\'s monthly growth dashboard? Select all that apply.',
        choices: [
          'Signups this month vs last month',
          'Upgrade rate this month vs target',
          'Monthly recurring revenue (MRR) vs target',
          'A table of every user who signed up this month',
          'A slicer for each of the 7 event names',
        ],
        answers: [0, 1, 2],
        explanation: 'Headline KPIs with comparisons go at the top-left, where readers look first. A user-level table is detail (bottom or drill-through); seven event-name slicers are analyst controls, not executive information.',
      },
      {
        id: 'viz-3-p5', type: 'sql', concept: 'kpi-queries',
        prompt: 'Product growth by signup month. Return `signup_month` (`YYYY-MM`), `signups` (users), `upgraded` (users with a row in `subscriptions`) and `upgrade_rate_pct` (upgraded ÷ signups × 100, rounded to 2 decimals), **ordered by month**.',
        solution: "SELECT substr(u.signup_date, 1, 7) AS signup_month,\n       COUNT(*) AS signups,\n       COUNT(s.user_id) AS upgraded,\n       ROUND(100.0 * COUNT(s.user_id) / COUNT(*), 2) AS upgrade_rate_pct\nFROM users u\nLEFT JOIN subscriptions s ON s.user_id = u.user_id\nGROUP BY signup_month\nORDER BY signup_month",
        orderMatters: true,
        hint: 'LEFT JOIN `subscriptions` so users without a subscription stay in. `COUNT(s.user_id)` counts only matched rows. Each user has at most one subscription, so the join doesn\'t multiply rows.',
        explanation: '`COUNT(*)` vs `COUNT(s.user_id)` is the classic way to get "all" and "matched" in one pass. Later cohorts have had less time to upgrade, so their rates are naturally lower: a dashboard should say so (or compare cohorts at the same age, e.g. "upgraded within 30 days").',
      },
    ],
    quiz: [
      {
        id: 'viz-3-q1', type: 'mcq', concept: 'layout',
        prompt: 'Where should the most important KPI go on a dashboard designed for left-to-right readers?',
        choices: ['Top left', 'Bottom right', 'Center of the page, below the charts', 'In a tooltip'],
        answer: 0,
        explanation: 'Readers start at the top left and scan in a Z pattern. The bottom right is seen last (good for detail or notes); tooltips are seen only by those who hover.',
      },
      {
        id: 'viz-3-q2', type: 'mcq', concept: 'dashboard-types',
        prompt: 'The emergency department charge nurse needs to see, every few hours, how many patients are waiting and which ones exceed the wait-time target. What type of dashboard is this?',
        choices: ['Operational', 'Strategic', 'Analytical', 'A paginated monthly report'],
        answer: 0,
        explanation: 'Frequent refresh, current status and exceptions for frontline action = operational. Strategic dashboards are monthly/quarterly for executives; analytical ones are for exploration; a monthly paginated report is too slow for this decision.',
      },
      {
        id: 'viz-3-q3', type: 'sql', concept: 'kpi-queries',
        prompt: 'A KPI card shows encounters **2025 vs 2024**. Return one row: `encounters_2024`, `encounters_2025`, `pct_change` ((2025 − 2024) ÷ 2024 × 100, rounded to 2 decimals).',
        solution: "SELECT SUM(encounter_date < '2025-01-01') AS encounters_2024,\n       SUM(encounter_date >= '2025-01-01') AS encounters_2025,\n       ROUND(100.0 * (SUM(encounter_date >= '2025-01-01') - SUM(encounter_date < '2025-01-01')) / SUM(encounter_date < '2025-01-01'), 2) AS pct_change\nFROM encounters",
        explanation: 'Conditional sums give both years in one row: the shape a KPI card with a comparison needs. Volume was essentially flat (1,480 → 1,520 is +2.70%). A good card would show "1,520 (+2.7% vs 2024)".',
      },
      {
        id: 'viz-3-q4', type: 'mcq', concept: 'performance',
        prompt: 'An executive dashboard over 50 million transaction rows takes 25 seconds to load. It shows 4 KPI cards and 3 monthly trend charts. What is the most effective fix?',
        choices: [
          'Pre-aggregate to a monthly summary table (or extract) at the grain the visuals need',
          'Add more slicers so users filter the data down themselves',
          'Add a loading animation',
          'Switch every chart to a table',
        ],
        answer: 0,
        explanation: 'The visuals only need monthly totals: aggregate once upstream and the dashboard queries thousands of rows instead of millions. Slicers add queries; animations hide the problem; tables with row-level data are slower, not faster.',
      },
      {
        id: 'viz-3-q5', type: 'multi', concept: 'dashboard-design',
        prompt: 'Which choices are good for the **fraud operations** dashboard? Select all that apply.',
        choices: [
          'Show the fraud **rate** per 1,000 transactions, not only the fraud count',
          'Include a queue of flagged transactions with drill-through to the case',
          'Show an alert band or threshold on the trend so the team knows when to act',
          'Use red vs green as the only cue for flagged vs cleared',
          'Default the date filter to "all time" so nothing is hidden',
        ],
        answers: [0, 1, 2],
        explanation: 'Rates, an actionable queue and thresholds support daily decisions. Red/green alone fails colorblind users; an "all time" default buries this week\'s activity under two years of history.',
      },
      {
        id: 'viz-3-q6', type: 'mcq', concept: 'filters',
        prompt: 'Your monthly operations dashboard opens with the date slicer set to "All". Users complain the numbers "never change". Best fix?',
        choices: [
          'Default the date filter to the last full month and show the active filter in a subtitle',
          'Remove the date filter entirely',
          'Add a second date slicer on every visual',
          'Tell users to set the filter themselves each time',
        ],
        answer: 0,
        explanation: 'Defaults are design decisions: the most common question ("how did last month go?") should be answered without clicking, and the subtitle tells readers what they\'re seeing. Removing the filter or multiplying slicers makes it worse.',
      },
      {
        id: 'viz-3-q7', type: 'mcq', concept: 'kpi-hierarchy',
        prompt: 'A KPI card reads: **"Readmission rate: 17.0%"**. What is the most important thing missing?',
        choices: [
          'A comparison: vs target, vs last period or vs a benchmark, with a direction',
          'A larger font',
          'A pie chart of readmitted vs not readmitted next to it',
          'The number of decimal places increased to 3',
        ],
        answer: 0,
        explanation: 'A number without context can\'t trigger a decision: is 17.0% good or bad, better or worse? Add "vs target 15%" or "+2.1 pts vs last year". Font size, a pie, or more decimals don\'t answer that.',
      },
    ],
    takeaways: [
      'Audience → decisions → 3–5 KPIs with comparisons → layout. If a metric changes no decision, cut it.',
      'Strategic, operational and analytical dashboards differ in audience, refresh and interaction: don\'t mix them.',
      'KPIs top-left, drivers in the middle, detail at the bottom; one screen; sensible filter defaults; consistent colors and formats.',
      'Write KPI queries in SQL first so the numbers are testable; add definitions and "data as of" to build trust.',
    ],
    tips: [
      'Sketch every dashboard on paper and show it to one real user before building: 15 minutes of sketching saves days of rework.',
    ],
    reflection: 'Pick one of the three dashboards (hospital ops, fraud, product growth). Who uses it, what decision does each KPI support, and what would the user do when each KPI looks bad?',
  },
  // ------------------------------------------------------------------
  {
    id: 'viz-4',
    title: 'Structuring a recommendation',
    minutes: 60,
    objectives: [
      'Lead with the answer using the pyramid principle and SCQA',
      'Climb the "so what?" ladder from a finding to an implication to a recommendation',
      'Size the opportunity and state caveats and next steps honestly',
      'Write a one-page memo from real numbers in our data',
    ],
    body: `
## Answer first

Analysts are trained to work bottom-up: data → cleaning → analysis → findings → (finally) the answer. Busy stakeholders want it the other way round. Barbara Minto's **pyramid principle** (from her work at McKinsey) says: **start with the answer, then give the 2–4 arguments that support it, then the evidence for each.**

\`\`\`text
                 Recommendation (the answer)
            ┌──────────────┼──────────────┐
        Reason 1        Reason 2        Reason 3
        evidence        evidence        evidence
\`\`\`

The supporting points should be **MECE** (mutually exclusive, collectively exhaustive): they don't overlap and together they make the case.

## SCQA: the opening that sets up the answer

| | What it does | Fraud example (our data) |
|---|---|---|
| **S**ituation | Shared context nobody disputes | We confirmed 62 fraudulent card transactions in 2024–2025 (1.2% of 5,029), costing $54,447. |
| **C**omplication | What changed or what's wrong | Our review rules are tuned to catch the **most frequent** fraud, but frequent isn't expensive. |
| **Q**uestion | The question this raises (often implicit) | Where should the fraud team focus its limited review capacity? |
| **A**nswer | Your recommendation | Prioritize manual review of high-value Travel and Shopping transactions; keep Entertainment on automated rules. |

## The "so what?" ladder

A **finding** is a fact. An **implication** says why it matters. A **recommendation** says what to do. Keep asking "so what?" until you reach an action:

1. *Finding:* Entertainment has the highest fraud rate (2.0% vs 1.2% overall).
2. *So what?* ...but Entertainment fraud averages $186 per case, so it cost only $2,793 in two years.
3. *So what?* Travel fraud is rarer (1.1%) but averages $3,020 per case: **$24,158, 44% of all fraud losses**. Shopping adds $11,905 (22%).
4. *So what? →* **Recommendation:** focus manual review on high-value Travel and Shopping transactions.

Without step 2–3, the "obvious" conclusion from the fraud-rate chart (go after Entertainment) would point the team at the cheapest problem. Run the cell to see both views:

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt

tx = pd.read_csv('transactions.csv')
card = tx[tx['category'] != 'Deposit'].assign(spend=lambda d: -d['amount'])
summary = card.groupby('category').agg(
    txns=('txn_id', 'count'),
    fraud_txns=('is_fraud', 'sum'),
    fraud_dollars=('spend', lambda s: s[card.loc[s.index, 'is_fraud'] == 1].sum()),
)
summary['fraud_rate_pct'] = 100 * summary['fraud_txns'] / summary['txns']
summary['share_of_losses_pct'] = 100 * summary['fraud_dollars'] / summary['fraud_dollars'].sum()

fig, axes = plt.subplots(1, 2, figsize=(12, 4), layout='constrained')
r = summary['fraud_rate_pct'].sort_values()
axes[0].barh(r.index, r.values, color=['#C44E52' if c == 'Entertainment' else '#BFBFBF' for c in r.index])
axes[0].set_title('By rate, Entertainment looks worst', loc='left')
axes[0].set_xlabel('Fraud rate (% of transactions)')
d = summary['fraud_dollars'].sort_values()
axes[1].barh(d.index, d.values, color=['#C44E52' if c in ('Travel', 'Shopping') else '#BFBFBF' for c in d.index])
axes[1].set_title('By dollars, Travel and Shopping are 66% of losses', loc='left')
axes[1].set_xlabel('Fraud losses ($), 2024–2025')
for a in axes:
    a.spines[['top', 'right']].set_visible(False)
summary.round(2).sort_values('fraud_dollars', ascending=False)
\`\`\`

## From findings to a recommendation

A strong recommendation is:

- **Specific**: what, for whom, how much ("review Travel and Shopping transactions above a dollar threshold", not "look into fraud").
- **Sized**: what's at stake ("these two categories are $36K of $54K in losses").
- **Owned and measurable**: who does it, which metric shows whether it worked, when you'll check.
- **Honest about uncertainty**: caveats in plain language, proportional to the decision.

### Caveats that matter (and ones that don't)

Good caveats change how confident the reader should be **or** what they should do:

- **Small numbers**: 62 fraud cases split into 7 categories means 4–15 per category; rates will move a lot with a few cases. (As in the stats track: a 95% interval for a rate based on 15 events is wide.)
- **What the data can't see**: only **confirmed** fraud is labeled; undetected fraud is missing, and it may be concentrated where review is weakest.
- **Correlation vs causation**: in an observational comparison you can't say a category *causes* fraud.
- **Data quality and scope**: time period, missing values, definitions.

Avoid ritual caveats ("more data is always better") that don't help anyone decide.

### Next steps

Close with what happens next: a **test** (backtest a review threshold on 2024 data and measure it on 2025), a **decision** needed from the reader, and a **date** for the follow-up.

## The one-page memo

\`\`\`text
TO: Head of Fraud Operations        FROM: [you]        DATE: …
SUBJECT: Focus manual review on high-value Travel and Shopping transactions

RECOMMENDATION (2–3 sentences)
Prioritize manual review of Travel and Shopping card transactions above a value threshold,
and keep Entertainment and Dining on automated rules. These two categories account for 66%
of confirmed fraud losses ($36K of $54K in 2024–2025).

WHY (2–4 bullets, each with a number)
• Travel fraud is rare (1.1% of transactions) but expensive: $3,020 per case, $24,158 in total (44%).
• Shopping: 1.2% rate, $1,488 per case, $11,905 (22%).
• Entertainment has the highest rate (2.0%) but averages $186 per case: $2,793 in total (5%).

CAVEATS
• Only 62 confirmed cases: category rates are uncertain. Undetected fraud isn't in the data.

NEXT STEPS
• Backtest thresholds of $1,000 / $2,000 on 2024 data; measure caught $ vs reviews needed on 2025.
• Decision needed: approve a 4-week pilot. Results review on [date].

APPENDIX: method, definitions, query, full table.
\`\`\`

Everything a reader needs is in the first three lines; the rest is support. In a slide deck the same structure becomes: title slide with the answer → one slide per supporting reason (action titles) → caveats and next steps → appendix.

## Your turn: a readmissions memo

In the practice questions you'll compute the numbers for a second memo: **should the hospital launch a readmission-reduction program aimed at Medicaid patients?** You'll find Medicaid's inpatient readmission rate is the highest (21.0% vs 14.7% for Commercial), size the opportunity (about 5 readmissions over two years if Medicaid matched Commercial), and recall the stats track's chi-square test (p ≈ 0.68: the differences between payers are within random noise). A good memo here recommends **not** targeting by payer on this evidence, and points to a better next step (e.g. focus on diagnoses or discharge processes, gather more data, or test an intervention). "The data doesn't support the idea" is a valuable recommendation.

## Common mistakes

- Telling the story of your analysis in chronological order ("first I cleaned the data…").
- Findings without implications: a list of facts with no "so what".
- Recommending based on the most striking chart rather than the metric that matters (rate vs dollars, count vs rate).
- Hiding caveats, or burying the recommendation under so many caveats nobody can act.
- Vague next steps ("further analysis is needed").

> **Interview tip:** Case and take-home interviews are graded on structure as much as on numbers. Open with "My recommendation is X, for three reasons…", and end with caveats and next steps. If you run out of time, the interviewer already has your answer.

> **On the job:**
> - **Healthcare:** quality and operations teams write short memos to committees: "recommend pilot of follow-up calls for heart-failure discharges; expected impact; caveats; ask."
> - **Finance:** risk memos must quantify dollars at stake and false-positive costs (customers whose legitimate transactions get blocked).
> - **Product:** experiment readouts follow the same shape: decision (ship / don't ship), primary metric with interval, guardrails, caveats, next test.

> **AI in practice:** An assistant is good at turning your bullet findings into a draft memo in SCQA form. It is bad at knowing which finding matters and it may invent numbers or overstate certainty. Give it only the numbers you computed, ask it to keep every number unchanged, and check each sentence against your query results before sending.
`,
    resources: [
      yt('pyramid principle Barbara Minto explained', 'The pyramid principle'),
      yt('SCQA framework situation complication question answer', 'SCQA storytelling framework'),
      swd,
    ],
    practice: [
      {
        id: 'viz-4-p1', type: 'mcq', concept: 'pyramid-principle',
        prompt: 'You have 2 minutes with the VP of Product. Which opening follows the pyramid principle?',
        choices: [
          '"I recommend shifting 10% of Paid Search budget to the referral program: referral users upgrade at 26% vs 16% for Paid Search, and the gap is well outside the margin of error."',
          '"First I joined the users and subscriptions tables, then I removed the duplicate events, then I grouped by channel…"',
          '"There are many interesting patterns in the channel data that we could explore."',
          '"Here are 12 charts on acquisition channels; let me know what you think."',
        ],
        answer: 0,
        explanation: 'Answer first, then the key reason with numbers. The chronological walk-through buries the answer; "interesting patterns" has no answer; 12 charts hand the analysis back to the VP.',
      },
      {
        id: 'viz-4-p2', type: 'sql', concept: 'memo-numbers',
        prompt: 'Numbers for the readmissions memo. For **Inpatient** encounters, return `insurance_type` (show `\'Unknown\'` when the patient\'s insurance is NULL), `stays`, `readmissions` (sum of `readmitted_30d`) and `readmit_rate_pct` (readmissions ÷ stays × 100, rounded to 2 decimals).',
        starter: "SELECT \nFROM encounters e\nJOIN patients p ON p.patient_id = e.patient_id\nWHERE e.encounter_type = 'Inpatient'\n",
        solution: "SELECT COALESCE(p.insurance_type, 'Unknown') AS insurance_type,\n       COUNT(*) AS stays,\n       SUM(e.readmitted_30d) AS readmissions,\n       ROUND(100.0 * SUM(e.readmitted_30d) / COUNT(*), 2) AS readmit_rate_pct\nFROM encounters e\nJOIN patients p ON p.patient_id = e.patient_id\nWHERE e.encounter_type = 'Inpatient'\nGROUP BY COALESCE(p.insurance_type, 'Unknown')",
        hint: '`COALESCE(p.insurance_type, \'Unknown\')` in both SELECT and GROUP BY; `100.0 * SUM(...) / COUNT(*)`.',
        explanation: 'Commercial 14.69% (21/143), Medicare 16.09% (14/87), Self-pay 17.78% (8/45), Medicaid 20.99% (17/81), Unknown 25.00% (2/8). Always put the **counts next to the rates** in a memo table: "25% for Unknown" is 2 readmissions out of 8 stays.',
      },
      {
        id: 'viz-4-p3', type: 'numeric', concept: 'sizing',
        prompt: 'Size the opportunity. Medicaid had 81 inpatient stays and 17 readmissions; Commercial had 143 stays and 21 readmissions. If Medicaid\'s readmission rate fell to the Commercial rate, how many **fewer readmissions** would there have been over the two years? (1 decimal)',
        answer: 5.1, tolerance: 0.1,
        hint: 'Expected Medicaid readmissions at the Commercial rate = 81 × 21/143. Subtract that from 17.',
        explanation: '81 × 21/143 = 11.9, so 17 − 11.9 ≈ **5.1 readmissions in two years**, about 2–3 a year. Sizing turns "Medicaid is highest" into "the most we could gain is ~5 readmissions": too small (and too uncertain, p ≈ 0.68) to justify a payer-specific program on its own.',
      },
      {
        id: 'viz-4-p4', type: 'mcq', concept: 'scqa',
        prompt: 'Product memo in SCQA form. Which sentence is the **Complication**?',
        choices: [
          '"But Paid Search users, a quarter of our signups and our largest marketing cost, upgrade at only 16%, the lowest of any channel."',
          '"We acquired 1,500 users in 2025 through five channels."',
          '"How should we reallocate next quarter\'s acquisition budget?"',
          '"Shift 10% of Paid Search budget to the referral program and measure upgrade rate monthly."',
        ],
        answer: 0,
        explanation: 'Situation = undisputed context (1,500 users, five channels). Complication = the tension that creates a need to act (an expensive channel converts worst). Question = what it raises (how to reallocate). Answer = the recommendation.',
      },
      {
        id: 'viz-4-p5', type: 'multi', concept: 'caveats',
        prompt: 'Which caveats belong in the **fraud memo** because they change how confident the reader should be or what they should do? Select all that apply.',
        choices: [
          'Only 62 confirmed fraud cases in total, so per-category rates rest on 4–15 cases each',
          'Only confirmed fraud is labeled; undetected fraud is missing and may sit where review is weakest',
          'The analysis used SQLite rather than the production warehouse',
          'More data is always better',
        ],
        answers: [0, 1],
        explanation: 'Small counts and missing (undetected) fraud both affect how much to trust the category comparison. The SQL engine is irrelevant if the numbers reconcile; "more data is always better" is a ritual caveat that helps nobody decide.',
      },
    ],
    quiz: [
      {
        id: 'viz-4-q1', type: 'mcq', concept: 'so-what',
        prompt: 'Finding: "Entertainment has the highest card fraud rate (2.0%)." In our data Entertainment fraud averages $186 per case, while Travel fraud averages $3,020. What is the best "so what"?',
        choices: [
          'Entertainment fraud is frequent but cheap; losses are concentrated in Travel and Shopping, so that is where review effort pays off',
          'The team should immediately block all Entertainment transactions',
          'Entertainment merchants are causing fraud and should be investigated',
          'The fraud rate is high, which is interesting and worth noting',
        ],
        answer: 0,
        explanation: 'The implication connects the finding to what the business cares about (dollars lost) and points toward an action. Blocking a whole category is disproportionate; "causing" is a causal claim the data can\'t support; "interesting" is not a "so what".',
      },
      {
        id: 'viz-4-q2', type: 'sql', concept: 'memo-numbers',
        prompt: 'The fraud memo\'s table. For card transactions (exclude `Deposit`), return `category`, `fraud_txns` (sum of `is_fraud`), `fraud_rate_pct` (fraud ÷ transactions × 100, rounded to 2 decimals) and `fraud_dollars` (total **positive** amount of fraud transactions, i.e. `-amount`, rounded to 2 decimals), **ordered by `fraud_dollars` descending**.',
        solution: "SELECT category,\n       SUM(is_fraud) AS fraud_txns,\n       ROUND(100.0 * SUM(is_fraud) / COUNT(*), 2) AS fraud_rate_pct,\n       ROUND(SUM(CASE WHEN is_fraud = 1 THEN -amount ELSE 0 END), 2) AS fraud_dollars\nFROM transactions\nWHERE category <> 'Deposit'\nGROUP BY category\nORDER BY fraud_dollars DESC",
        orderMatters: true,
        explanation: 'Travel $24,157.64 (8 cases, 1.09%) tops the dollar ranking while ranking 5th by rate; Entertainment (1.99%, the top rate) is last by dollars ($2,793.16). Putting count, rate and dollars side by side is what lets the reader see the trade-off.',
      },
      {
        id: 'viz-4-q3', type: 'numeric', concept: 'sizing',
        prompt: 'Using the table from the previous question: what **percentage of all fraud dollars** came from Travel? Total fraud losses across card categories are $54,447.04. (1 decimal)',
        answer: 44.4, tolerance: 0.1,
        explanation: '24,157.64 / 54,447.04 = **44.4%**. With Shopping ($11,905.24, 21.9%), the two categories hold about 66% of losses: the headline number in the memo.',
      },
      {
        id: 'viz-4-q4', type: 'mcq', concept: 'caveats',
        prompt: 'Heart failure has the highest inpatient readmission rate among diagnoses: 24.4% (10 of 41 stays). Which caveat is the most important to include?',
        choices: [
          'It is based on 41 stays and 10 readmissions, so the rate is very uncertain (a 95% interval is roughly ±13 percentage points)',
          'Heart failure is a serious condition',
          'The data was stored in a CSV file',
          'Readmission rates can be calculated in several software tools',
        ],
        answer: 0,
        explanation: 'The small sample is what changes the reader\'s confidence: one or two readmissions more or less move the rate by 2–5 points. The other statements are true but don\'t affect the decision.',
      },
      {
        id: 'viz-4-q5', type: 'numeric', concept: 'sizing',
        prompt: 'Entertainment had 752 card transactions with 15 confirmed fraud. Across all card categories there were 62 fraud cases in 5,029 transactions. How many **more** fraud cases did Entertainment have than expected at the overall rate? (2 decimals)',
        answer: 5.73, tolerance: 0.02,
        explanation: 'Expected = 752 × 62/5,029 = 9.27, so excess = 15 − 9.27 = **5.73 cases** in two years. Combined with $186 per case, that is roughly $1,000 of "excess" losses: a useful way to show that the highest rate is not the biggest problem.',
      },
      {
        id: 'viz-4-q6', type: 'multi', concept: 'one-page-memo',
        prompt: 'Which belong in the **main body** of a one-page recommendation memo (not the appendix)? Select all that apply.',
        choices: [
          'The recommendation in the first 2–3 sentences',
          '2–4 supporting reasons, each with a number',
          'The caveats that affect the decision, and next steps with owners and dates',
          'The full SQL query and a description of every cleaning step',
        ],
        answers: [0, 1, 2],
        explanation: 'The body is answer → reasons → caveats → next steps. Method, queries and full tables go in an appendix (or a linked notebook) for the readers who want to check them.',
      },
      {
        id: 'viz-4-q7', type: 'mcq', concept: 'recommendation',
        prompt: 'Which is the strongest recommendation for the readmissions memo, given Medicaid 21.0% vs Commercial 14.7%, an opportunity of ~5 readmissions in two years, and a chi-square p ≈ 0.68 across payers?',
        choices: [
          '"Don\'t launch a payer-specific program on this evidence: payer differences are small and within noise. Instead, pilot post-discharge follow-up calls for the highest-volume diagnoses and measure readmissions for 6 months."',
          '"Launch a Medicaid readmission program immediately: Medicaid has the highest rate."',
          '"Further analysis is needed."',
          '"Readmission rates vary by payer, from 14.7% to 21.0%."',
        ],
        answer: 0,
        explanation: 'It states a clear decision, explains why (size and uncertainty), and gives a specific, measurable next step. The second ignores the evidence that the gap may be noise; "further analysis" is not actionable; the last is a finding, not a recommendation.',
      },
    ],
    takeaways: [
      'Pyramid principle: answer first, then 2–4 MECE reasons, then evidence.',
      'SCQA sets up the answer: Situation, Complication, Question, Answer.',
      'Climb the "so what?" ladder from finding to implication to action; check the metric that matters (rate vs dollars, count vs rate).',
      'A good recommendation is specific, sized, owned, measurable and honest about caveats; "the data doesn\'t support it" is a valid answer.',
    ],
    tips: [
      'Write the memo\'s first sentence before you finish the analysis. If you can\'t, you don\'t know what question you\'re answering yet.',
    ],
    reflection: 'Write the three-line opening (recommendation + two reasons with numbers) of the readmissions memo in your own words, including the most important caveat.',
  },
  // ------------------------------------------------------------------
  {
    id: 'viz-5',
    title: 'Presenting to stakeholders',
    minutes: 50,
    objectives: [
      'Adapt the same analysis for executive and technical audiences',
      'Structure a deck with action titles and deliver a 1-minute summary',
      'Present uncertainty clearly (intervals, plain-language likelihood) without losing the message',
      'Handle questions and pushback, and prepare a take-home presentation for an interview',
    ],
    body: `
## Same analysis, different audiences

| | Executive | Technical (analysts, data scientists, engineers) |
|---|---|---|
| Wants | The decision, the impact, the risk | The method, the assumptions, the reproducibility |
| Opens with | The recommendation and its size | The question and the approach |
| Detail | 3–5 slides, numbers rounded ("about $36K") | Full methodology, exact numbers, code/queries |
| Uncertainty | A range and how confident you are, in words | Intervals, tests, sensitivity checks |
| Time | Assume you'll get 5 minutes of a 30-minute slot | Expect deep questions on the method |

The analysis doesn't change, the **order and depth** do. Executives get the pyramid top-down; technical reviewers get the method up front because that's what they're there to check. Many meetings have both: present for the executive, keep the method in the appendix, and say "happy to go into the method, it's in the appendix".

## Slide structure that works

- **Action titles**: every slide title is the takeaway sentence (from viz-2). Read only the titles in order and they should tell the whole story.
- **One message per slide**: one chart (or one table) that proves the title. If a slide needs two messages, it's two slides.
- **The arc**: (1) title slide with the recommendation, (2) context: why this matters (SCQA), (3–5) one slide per supporting reason, (6) caveats and risks, (7) recommendation and next steps (the ask), then the **appendix**: method, definitions, extra cuts, data quality.
- **Numbers**: round for reading ("26% vs 16%", "$24K"), exact values in the appendix.
- **Callouts on charts**: an annotation on the point you're talking about saves 30 seconds of "if you look at the third bar from the left…".

## The 1-minute summary

You will often get one minute: an elevator, the start of a meeting, a Slack message, the first question of an interview presentation ("so, what did you find?"). Prepare it word for word:

1. **The answer**: "I recommend we focus fraud review on high-value Travel and Shopping transactions."
2. **Why, with one or two numbers**: "They're two-thirds of our fraud losses, $36K of $54K, even though Entertainment has the highest fraud rate."
3. **Confidence and caveat**: "Counts are small, 62 cases, so I'd validate with a pilot."
4. **The ask**: "I need approval for a 4-week pilot."

## Presenting uncertainty

Executives need to know **how sure** you are without a statistics lecture. The stats track gave you the tools; here is how to say them:

- **Give a range with the point estimate**: "Referral users upgrade about 10 points more often than Paid Search users, somewhere between 3 and 18 points." That's the 95% confidence interval for the difference, in plain words.
- **Use consistent likelihood words**: "very likely", "likely", "uncertain". Some teams define them (e.g. "likely" = more than 2 to 1 odds) so they mean the same to everyone.
- **Show intervals on charts**: error bars or shaded bands. Wide bars make "we're not sure about the small groups" visible.
- **Separate "no evidence of a difference" from "evidence of no difference"**: p ≈ 0.68 for payer readmissions means we can't tell the payers apart with this data, not that they're proven equal.

\`\`\`pyrun
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.ticker as mtick

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')
users['upgraded'] = users['user_id'].isin(subs['user_id']).astype(int)
g = users.groupby('acquisition_channel')['upgraded'].agg(['mean', 'count']).sort_values('mean')
g['moe'] = 1.96 * np.sqrt(g['mean'] * (1 - g['mean']) / g['count'])   # 95% margin of error (normal approximation)

fig, ax = plt.subplots(figsize=(8, 3.8))
ax.barh(g.index, g['mean'], xerr=g['moe'], capsize=4, color='#BFBFBF')
ax.xaxis.set_major_formatter(mtick.PercentFormatter(xmax=1.0))
ax.set_title('Referral users upgrade most; small channels have wide intervals', loc='left')
ax.set_xlabel('Upgrade rate, with 95% confidence interval')
ax.spines[['top', 'right']].set_visible(False)
g.assign(low=g['mean'] - g['moe'], high=g['mean'] + g['moe']).round(3)
\`\`\`

Email (113 users) has the widest interval: its 23% could plausibly be anywhere from about 15% to 31%. Saying so up front protects your credibility when next quarter's number moves.

## Handling questions and pushback

- **Clarify, then answer**: "Do you mean upgrade rate within 30 days or ever?" Answer the question asked, in one or two sentences, then stop.
- **"I don't know" is allowed**: "I don't know, I'll check and send it to you today." Then do it. Guessing and being wrong costs more than not knowing.
- **Pushback with an anecdote** ("but I know Medicaid patients come back more often"): acknowledge it, show the data, offer a test. "That matches the direction we see (21% vs 15%), but with this sample the gap is within noise. If we want to be sure, here's what a pilot would look like."
- **Pushback on the method** ("did you account for X?"): if yes, point to the appendix; if no, say so, say whether it could change the conclusion, and offer to check.
- **Disagreement about the decision**: your job is to make the trade-offs clear; the decision is often theirs. "If we prioritize count of fraud cases, Entertainment is first; if we prioritize dollars, Travel. Which matters more for the team's goals?"
- **Don't get defensive**: questions mean people are engaging. Write them down and follow up.

## Interview take-home presentations

Many analyst and data science interviews include a take-home analysis followed by a 15–30 minute presentation to a panel.

- **Read the prompt like a stakeholder brief**: what decision is being asked? Answer that question, not a different interesting one.
- **Structure**: recommendation → context → 2–3 findings with charts → caveats and data quality issues you found → next steps → appendix with method.
- **Time**: plan about one slide per 2 minutes and rehearse out loud with a timer; leave a third of the time for questions.
- **Show judgment**: mention the data problems you found and how you handled them (duplicates, missing values, outliers), what you'd do with more time, and what you would **not** conclude from the data.
- **Expect** "why did you choose this chart?", "how confident are you?", "what would change your recommendation?", "how would you explain this to a non-technical stakeholder?".
- Bring the notebook or queries (clean, commented) and be ready to open them.

## Common mistakes

- Presenting the analysis in the order you did it.
- Reading the slides aloud, or slides full of text.
- Hiding uncertainty until someone asks, or drowning the message in statistics.
- Answering a different question than the one asked, or answering for three minutes.
- Running over time and losing the recommendation and next steps at the end.

> **Interview tip:** Practice the answer to "Tell me about a time you presented findings to a non-technical audience" using an analysis from this app: the situation, the audience, how you simplified (action titles, one chart per message, a range instead of a p-value), the decision that was made.

> **On the job:**
> - **Healthcare:** clinical audiences expect precise definitions and will challenge risk adjustment; administrators want cost and capacity impact.
> - **Finance:** risk committees expect uncertainty and downside scenarios; presenting a single number without a range erodes trust.
> - **Product:** experiment reviews are technical and fast: decision, effect with interval, guardrails, then questions.

> **AI in practice:** Assistants can turn a memo into a slide outline with action titles and can role-play a skeptical stakeholder ("ask me 10 hard questions about this analysis"), which is excellent rehearsal. Don't let them generate the numbers or charts you present without checking each against your own results.
`,
    resources: [
      yt('how to present data to executives analyst', 'Presenting data to executives'),
      yt('data analyst take home assignment presentation tips', 'Take-home presentation tips'),
      swd,
    ],
    practice: [
      {
        id: 'viz-5-p1', type: 'mcq', concept: 'audience',
        prompt: 'You have 10 minutes with the CFO to present the fraud analysis. What do you open with?',
        choices: [
          'The recommendation and its size: focus review on high-value Travel and Shopping transactions, two-thirds of the $54K fraud losses',
          'The data sources, the cleaning steps and the SQL you wrote',
          'A tour of the dashboard, page by page',
          'The definition of fraud and the history of the fraud team',
        ],
        answer: 0,
        explanation: 'Executives want the decision, impact and risk first. Method belongs in the appendix (or in a technical review); a dashboard tour and background make the CFO wait for the point.',
      },
      {
        id: 'viz-5-p2', type: 'python', concept: 'uncertainty',
        prompt: 'Quantify the uncertainty for the product presentation. Referral: 47 of 181 users upgraded; Paid Search: 59 of 373. Compute the **95% margin of error** of the **difference** in upgrade rates (normal approximation): `1.96 * sqrt(p1(1−p1)/n1 + p2(1−p2)/n2)`. Store it in `result` (a fraction, unrounded).',
        starter: `import math

p1, n1 = 47 / 181, 181   # Referral
p2, n2 = 59 / 373, 373   # Paid Search

result = None  # your code here
`,
        solution: `import math

p1, n1 = 47 / 181, 181
p2, n2 = 59 / 373, 373
result = 1.96 * math.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)`,
        tolerance: 0.0005,
        hint: 'Standard error of a difference of two independent proportions: the square root of the sum of the two variances p(1−p)/n.',
        explanation: 'The difference is 10.1 points with a margin of about **7.4 points**, so the 95% interval is roughly **2.8 to 17.5 points**. In the room: "Referral users upgrade about 10 points more often, somewhere between 3 and 18 points." The interval excludes 0, so the gap is unlikely to be noise, but its size is uncertain.',
      },
      {
        id: 'viz-5-p3', type: 'multi', concept: 'pushback',
        prompt: 'A clinical director pushes back: "I don\'t believe readmissions are similar across payers. In my experience Medicaid patients come back far more often." Which responses are good? Select all that apply.',
        choices: [
          'Acknowledge it and show the data: Medicaid is highest in our data too (21% vs 15%), but with 81 stays the gap is within noise',
          'Offer a way to get a firmer answer: more months of data, or risk-adjusting for diagnosis and age',
          'Insist the statistics prove the payers are the same',
          'Drop the analysis and agree to launch a Medicaid program to avoid conflict',
        ],
        answers: [0, 1],
        explanation: 'Validate the experience, show the evidence, and propose how to resolve it. A non-significant test does **not** prove equality ("no evidence of a difference" is not "evidence of no difference"); caving to avoid conflict abandons your role as the honest broker of the data.',
      },
      {
        id: 'viz-5-p4', type: 'mcq', concept: 'uncertainty',
        prompt: 'How should you present the Email channel\'s upgrade rate (23%, from 113 users, 95% interval about 15%–31%) to an executive audience?',
        choices: [
          '"About 23%, but it\'s a small channel, so the true rate could be anywhere from about 15% to 31%."',
          '"23.01%."',
          '"The standard error is 0.0396 and the Wald interval is [0.153, 0.308]."',
          'Leave Email out of the presentation because it\'s uncertain',
        ],
        answer: 0,
        explanation: 'A rounded point estimate plus a plain-language range gives the right level of confidence. Two decimals suggest false precision; the technical phrasing belongs in the appendix; omitting a channel hides information the reader may need.',
      },
      {
        id: 'viz-5-p5', type: 'python', concept: 'error-bars',
        prompt: 'Draw the **upgrade rate by acquisition channel** (users with a row in `subscriptions` ÷ users) as a **bar chart with 95% error bars** (margin = `1.96 * sqrt(p(1−p)/n)`). Use `ax.bar(..., yerr=...)` or `ax.barh(..., xerr=...)`. (Graded on the figure: 5 bars with error bars.)',
        starter: `import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')
`,
        solution: `import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

users = pd.read_csv('users.csv')
subs = pd.read_csv('subscriptions.csv')
users['upgraded'] = users['user_id'].isin(subs['user_id']).astype(int)
g = users.groupby('acquisition_channel')['upgraded'].agg(['mean', 'count']).sort_values('mean', ascending=False)
moe = 1.96 * np.sqrt(g['mean'] * (1 - g['mean']) / g['count'])

fig, ax = plt.subplots(figsize=(8, 4))
ax.bar(g.index, g['mean'], yerr=moe, capsize=4, color='#4C72B0')
ax.set_title('Upgrade rate by channel, with 95% intervals')`,
        resultVar: '',
        check: FIG + `from matplotlib.container import BarContainer, ErrorbarContainer
assert len(ax.patches) == 5, f"Expected 5 bars (one per channel), found {len(ax.patches)}."
has_err = any(isinstance(c, ErrorbarContainer) for c in ax.containers) or any(isinstance(c, BarContainer) and c.errorbar is not None for c in ax.containers)
assert has_err, "Add error bars: ax.bar(x, rates, yerr=margins) (or barh with xerr=)."`,
        hint: 'Flag upgraders with `isin`, then `groupby(\'acquisition_channel\')[\'upgraded\'].agg([\'mean\', \'count\'])`. Margin: `1.96 * np.sqrt(m * (1 - m) / n)`. Then `ax.bar(g.index, g[\'mean\'], yerr=moe, capsize=4)`.',
        explanation: 'Error bars make the uncertainty visible without a word of statistics: Organic (536 users) has a narrow interval, Email (113) a wide one. Referral\'s interval (about 20%–32%) and Paid Search\'s (about 12%–20%) just touch, consistent with the difference interval (3–18 points) from the earlier question.',
      },
    ],
    quiz: [
      {
        id: 'viz-5-q1', type: 'mcq', concept: 'slide-structure',
        prompt: 'In an executive deck, where does the detailed methodology (data cleaning, query logic, statistical test) go?',
        choices: [
          'In an appendix, referenced when someone asks',
          'On the second slide, before any findings',
          'Nowhere: executives never need it',
          'Spread across the footers of every slide',
        ],
        answer: 0,
        explanation: 'The appendix keeps the main story short while the method stays available for anyone who wants to check it, and having it ready builds trust. Leaving it out entirely leaves you unprepared for the first method question.',
      },
      {
        id: 'viz-5-q2', type: 'numeric', concept: 'uncertainty',
        prompt: 'Heart failure inpatient stays: 10 readmissions out of 41 (24.4%). What is the **95% margin of error** in **percentage points**, using `1.96 * sqrt(p(1−p)/n)`? (1 decimal)',
        answer: 13.1, tolerance: 0.15,
        explanation: 'p = 0.2439; sqrt(0.2439 × 0.7561 / 41) = 0.0671; × 1.96 = 0.131 → **±13.1 points**, so roughly 11% to 38%. Present it as "about 24%, but based on only 41 stays, so it could be anywhere from about 11% to 38%".',
      },
      {
        id: 'viz-5-q3', type: 'mcq', concept: 'questions',
        prompt: 'In a presentation, the COO asks a question about Medicare Advantage patients, a segment you didn\'t analyze. Best response?',
        choices: [
          '"I didn\'t break that out. I\'ll check whether the data supports it and send you the answer by tomorrow."',
          'Estimate a number on the spot so you don\'t look unprepared',
          '"That\'s out of scope."',
          'Change the subject to a finding you\'re confident about',
        ],
        answer: 0,
        explanation: 'Honest, specific follow-up beats a guess. A wrong number said in a meeting gets repeated; "out of scope" sounds dismissive; dodging erodes trust.',
      },
      {
        id: 'viz-5-q4', type: 'mcq', concept: 'one-minute-summary',
        prompt: 'Which is the best structure for a 1-minute summary?',
        choices: [
          'Answer → one or two supporting numbers → confidence/caveat → the ask',
          'Background → method → all findings → conclusion',
          'The most surprising chart → questions from the audience',
          'Caveats first so nobody is misled, then the findings',
        ],
        answer: 0,
        explanation: 'A minute is enough for the pyramid\'s top: what, why, how sure, what you need. The chronological structure runs out of time before the answer; a surprising chart isn\'t a summary; caveats first buries the message.',
      },
      {
        id: 'viz-5-q5', type: 'multi', concept: 'take-home',
        prompt: 'You\'re preparing a 20-minute presentation of a take-home analysis for an analyst interview panel. Which are good practices? Select all that apply.',
        choices: [
          'Open with your recommendation and answer the question the prompt actually asked',
          'Mention the data quality issues you found and how you handled them',
          'Rehearse with a timer and leave time for questions',
          'Show every chart you made so the panel sees how much work you did',
          'Avoid stating limitations so you look confident',
        ],
        answers: [0, 1, 2],
        explanation: 'Panels grade judgment: answering the actual question, handling data issues, and communicating within time. Showing everything signals poor prioritization; hiding limitations signals poor judgment (panels often plant data problems to see if you notice).',
      },
      {
        id: 'viz-5-q6', type: 'mcq', concept: 'slide-structure',
        prompt: 'A reviewer reads only the slide titles of your deck, in order. What should they get?',
        choices: [
          'The whole story: each title is the takeaway sentence of its slide',
          'A table of contents: "Background", "Data", "Analysis", "Results"',
          'The names of the charts: "Bar chart of fraud rate"',
          'Nothing: titles should be short labels only',
        ],
        answer: 0,
        explanation: 'Action titles make the deck skimmable and force you to know the point of every slide. Section labels and chart names tell the reader what kind of content is coming, not what it says.',
      },
      {
        id: 'viz-5-q7', type: 'mcq', concept: 'uncertainty',
        prompt: 'The stats track found p ≈ 0.68 for readmission rate differences across payers. Which statement is correct to say to stakeholders?',
        choices: [
          '"With this data we can\'t tell the payers apart: the differences we see could easily be random variation."',
          '"The analysis proves all payers have the same readmission rate."',
          '"There is a 68% chance the payers are the same."',
          '"Medicaid definitely has the highest readmission rate."',
        ],
        answer: 0,
        explanation: 'A large p-value means no evidence of a difference, not evidence of no difference. A p-value is not the probability that the null hypothesis is true. And the Medicaid rate being highest in the sample doesn\'t make it "definitely" highest.',
      },
    ],
    takeaways: [
      'Executives get the answer, the impact and the risk first; technical audiences get the method; the appendix serves both.',
      'Action titles, one message per slide, rounded numbers, callouts on the point you\'re making.',
      'Present uncertainty as a range in plain words, show intervals on charts, and never confuse "no evidence of a difference" with "no difference".',
      'Answer the question asked, say "I\'ll find out" when you don\'t know, and treat pushback as engagement.',
    ],
    tips: [
      'Rehearse your 1-minute summary out loud until you can say it without notes; it\'s also your answer to "so what did you find?" in every interview.',
    ],
    reflection: 'Write the 1-minute summary of the product channel analysis for the VP of Product: answer, two numbers, confidence, and your ask.',
  },
];

export const vizTableauLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'viz-6',
    title: 'Tableau Public: connecting data and building views',
    minutes: 75,
    downloads: ['encounters', 'patients', 'transactions'],
    objectives: [
      'Install Tableau Public and connect to CSV files',
      'Choose relationships over joins, and explain why joins can duplicate measures',
      'Use dimensions/measures, discrete/continuous (blue/green) fields, the shelves and the Marks card',
      'Build the four core views (sorted bar, line, scatter, highlight table) with filters and sorting',
    ],
    body: `
## Why learn a second BI tool?

Power BI and Tableau are the two dominant BI tools in analyst job postings; many postings say "Tableau **or** Power BI". You already know the concepts from PL-300: measures, filters, relationships, visuals, dashboards. This module maps them onto Tableau so you can say "yes" to both in an interview, and **Tableau Public** gives you a free, public portfolio.

> Tableau's products, menus and limits change between versions. Everything below describes the general workflow; when a menu name differs in your version, check **Tableau Help** (help.tableau.com) and the Tableau Public FAQ.

## Install and set up (Windows)

1. Go to **public.tableau.com**, create a free profile and download **Tableau Public** (the desktop app; it runs on Windows and Mac). Tableau Public also offers browser-based authoring for simpler work.
2. Download the CSVs from the **Downloads** box in this lesson: \`encounters.csv\`, \`patients.csv\`, \`transactions.csv\`.
3. Know the trade-off: Tableau Public is free because **what you save is published to your public profile**. Fine for our synthetic data, never for real company or patient data (more in viz-8).

## Connect to a CSV

Open Tableau Public → **Connect → To a File → Text file** → \`encounters.csv\`. You land on the **Data Source page**:

- The grid previews rows. Check each column's **data type icon**: \`#\` number, \`Abc\` string, calendar = date. \`encounter_date\` should be a **date**; if it shows \`Abc\`, click the icon and change it.
- Tableau usually renames fields for display (\`total_charge\` → **Total Charge**).
- Empty cells (pending \`paid_amount\`) become **null**; \`SUM\` and \`AVG\` ignore nulls, as in SQL.
- ID columns are numbers, so Tableau may treat **Encounter Id** and **Patient Id** as measures. In the Data pane, drag them up into the dimensions area (or right-click → **Convert to Dimension**): you never want to \`SUM\` an ID.

## Relationships vs joins

Drag \`patients.csv\` onto the canvas next to \`encounters.csv\`. Tableau draws a line between them (the "noodle") and asks for matching fields: **Patient Id = Patient Id**. That's a **relationship**.

| | Relationship (logical layer, the default) | Join (physical layer) |
|---|---|---|
| How | Drag tables next to each other; define matching fields | Double-click a table to open it, then drag a second table in; pick inner/left/right/full |
| When rows combine | At query time, **only for the fields in the current view**, each table aggregated at its own level | Up front, into one flat table |
| Duplication | Avoided: measures from each table keep their own level of detail | A one-to-many join **repeats** the "one" side's values |

**Why it matters:** in the SQL lessons you saw join fan-out. In our data, \`accounts\` has 663 rows with total balance **$7.27M**. Join it to \`transactions\` (6,000 rows) and \`SUM(balance)\` returns **$65.1M**, because each account's balance repeats once per transaction. A relationship computes \`SUM(balance)\` on \`accounts\` alone and gets it right. Default to **relationships**; use joins when you deliberately need one row-level table (e.g. a row-level calculation that mixes columns of both tables).

(Relationships arrived in Tableau 2020.2. Older tutorials only show joins and "data blending".)

## The workspace

Click **Sheet 1** (bottom left). The pieces:

- **Data pane** (left): fields grouped by table. **Dimensions** (above the line) are categories you group by: Diagnosis, Encounter Type, dates. **Measures** (below) are numbers Tableau aggregates: Total Charge, Length Of Stay. Each table also gets an automatic **count field** (named like \`encounters.csv (Count)\`) that counts its rows.
- **Columns** and **Rows** shelves: what goes across (x) and down (y).
- **Filters** shelf: what's included. **Pages**: animation over a field.
- **Marks card**: mark type (Automatic, Bar, Line, Circle, Square, Text, …) and encodings: **Color, Size, Label, Detail, Tooltip** (and Shape or Path for some marks). **Detail** splits marks by a field without coloring them.
- **Show Me** (top right): suggests chart types for the selected fields. Handy, but you'll be faster building by dragging.

SQL mental model: the dimensions on Rows, Columns, Color and Detail are the **GROUP BY**; each measure pill is an **aggregate** (\`SUM(Total Charge)\`); filters are **WHERE** (dimension filters) and **HAVING** (filters on aggregated measures).

## Blue vs green: discrete vs continuous

Every pill on a shelf is **blue (discrete)** or **green (continuous)**:

- **Discrete (blue)** creates **headers**: separate labeled categories (one bar per diagnosis).
- **Continuous (green)** creates an **axis**: a continuous range of values.

Dimension/measure and discrete/continuous are **different ideas**: dimension vs measure is about **grouping vs aggregating**; discrete vs continuous is about **headers vs axis**. Usually dimensions are blue and measures green, but you can have a continuous date dimension (green) or a discrete measure (blue, e.g. to use values as headers).

**Dates** show the difference best. Drag Encounter Date to Columns and you get **YEAR(Encounter Date)**, blue, with a ➕ to drill to quarter and month. Right-click the pill:

- The **upper** block of options (Year, Quarter, Month, …) gives **discrete date parts**: "Month" means January, February… pooled across years (good for seasonality).
- The **lower** block gives **continuous date values**: "Month" means each actual month (Jan 2024, Feb 2024, …) on a timeline: green. This is what you want for a trend line.

## Build the four core views

Each view is a new sheet (the tab icon at the bottom). Name the sheets: you'll reuse them on a dashboard in viz-8.

**1. Sorted bar: average charge by diagnosis (comparison)**
Drag **Diagnosis** to Rows and **Total Charge** to Columns. Tableau shows \`SUM(Total Charge)\`. Right-click the pill → **Measure → Average**. Click the **sort descending** button on the toolbar. Drag Total Charge onto **Label** (and set it to Average as well) to label bars.

**2. Line: encounters per month by type (trend)**
Drag **Encounter Date** to Columns, right-click → continuous **Month** (green, lower block). Drag the count field \`encounters.csv (Count)\` to Rows (or use \`CNTD(Encounter Id)\`). Drag **Encounter Type** to **Color**: four lines. Click a line's legend item to highlight it.

**3. Scatter: provider average charge vs average paid (relationship)**
Drag **Total Charge** to Columns and **Paid Amount** to Rows, both set to **Average**. You get one mark: everything is aggregated into one number each. Drag **Provider Id** (as a dimension) onto **Detail**: now one circle per provider (40 marks). Add Encounter Type to the **Filters** shelf to compare types.

**4. Highlight table: encounters by type and year (exact values with color)**
Drag **Encounter Type** to Rows and **YEAR(Encounter Date)** to Columns (blue). Drag the count field onto **Text** and again onto **Color**, then set the mark type to **Square**. A highlight table is a table with a color cue: good when people need exact numbers.

## Filters and sorting

- **Dimension filter**: drag **Encounter Type** to Filters → pick values. Right-click the pill → **Show Filter** to give viewers a control (like a Power BI slicer).
- **Measure filter**: drag a measure to Filters → choose the aggregation → a range (like SQL \`HAVING\`).
- **Date filter**: relative dates ("last 3 months"), range of dates, or discrete years/months.
- **Top N**: on a dimension filter's **Top** tab, e.g. top 5 diagnoses by \`SUM(Total Charge)\`.
- **Sorting**: toolbar buttons, or right-click a dimension pill → **Sort** (by field, alphabetic, manual). Sort by the measure unless the categories have a natural order.

## Tableau's order of operations (preview)

Tableau applies filters and calculations in a fixed order. Simplified (see "Tableau's Order of Operations" in Tableau Help for the full diagram):

1. Extract and data source filters
2. **Context filters** (a filter pill you right-click → **Add to Context**; it turns gray)
3. Top N / conditional filters and **FIXED** level-of-detail calculations
4. **Dimension filters**
5. INCLUDE / EXCLUDE level-of-detail calculations, then **measure filters**
6. **Table calculations**, then filters on table calculations

The classic surprise: a **Top 5 diagnoses** filter plus a **Year = 2025** dimension filter gives fewer than 5 bars, because Top N was computed on all years before the year filter removed rows. Fix: **Add to Context** on the year filter, so Top N is computed within 2025.

## Common mistakes

- Summing IDs or using \`SUM\` where you meant a count or an average.
- A date pill on the discrete Month (pooling Januaries across years) when you wanted a timeline.
- A physical join between tables at different grains, then summing the "one"-side measure.
- Forgetting that a filter on the Filters shelf applies only to **that sheet** (unless you set it to apply to related worksheets).

> **Interview tip:** Expect "what's the difference between blue and green pills?" and "dimension vs measure?". Answer: blue = discrete (headers), green = continuous (axis); dimensions group, measures aggregate; the two ideas are independent (a continuous date dimension is green).

> **On the job:**
> - **Healthcare:** Tableau is common in hospital and payer analytics teams for quality and operations dashboards.
> - **Finance:** often used on top of a governed warehouse extract; relationships between transactions, accounts and customers mirror what you built in Power BI.
> - **Product:** quick exploratory views (line by week, colored by platform) before deciding what goes on a dashboard.

> **AI in practice:** Tableau has added AI features (natural-language questions and summaries; names and availability vary by product and license). As with Copilot in Power BI, verify any AI-generated number against a view you built yourself or a SQL query, and check which filters it applied.
`,
    resources: [
      tabPublic,
      tabHelp,
      yt('tableau public tutorial for beginners 2025', 'Tableau Public for beginners'),
    ],
    practice: [
      {
        id: 'viz-6-p1', type: 'computed', concept: 'tableau-bar',
        prompt: 'Build view 1 (sorted bar): **Diagnosis** on Rows, **AVG(Total Charge)** on Columns, sorted descending. What is the average charge of the **top** diagnosis? Enter it rounded to 2 decimals.',
        query: 'SELECT MAX(avg_charge) FROM (SELECT AVG(total_charge) AS avg_charge FROM encounters GROUP BY diagnosis)',
        tolerance: 0.01,
        hint: 'Right-click the SUM(Total Charge) pill → Measure → Average. Drag the measure to Label to read exact values.',
        explanation: 'Breast cancer tops the list at about $17,916 per encounter. SQL equivalent: `SELECT diagnosis, AVG(total_charge) FROM encounters GROUP BY diagnosis ORDER BY 2 DESC`. If you got a much bigger number, the pill was still on SUM.',
      },
      {
        id: 'viz-6-p2', type: 'computed', concept: 'tableau-dates',
        prompt: 'Build view 2 (line): **continuous MONTH(Encounter Date)** on Columns and the encounter count on Rows (no color split). How many encounters were there in the **busiest month**?',
        query: "SELECT MAX(n) FROM (SELECT COUNT(*) AS n FROM encounters GROUP BY substr(encounter_date, 1, 7))",
        tolerance: 0,
        hint: 'Right-click the date pill and pick "Month" from the **lower** block (it shows "May 2015"-style examples): the pill turns green. Hover over the highest point.',
        explanation: '144 encounters in October 2025. If you picked the **upper** "Month" (discrete), you\'d get 12 points that pool both years (e.g. all Octobers), and the peak would be much higher: a classic discrete vs continuous mix-up.',
      },
      {
        id: 'viz-6-p3', type: 'computed', concept: 'tableau-relationships',
        prompt: 'On the Data Source page, relate `patients.csv` to `encounters.csv` on **Patient Id**. In a new sheet, filter **Encounter Type = Inpatient**, put **Insurance Type** (from patients) on Rows and the **encounters** count on Text. How many inpatient stays belong to **Medicaid** patients?',
        query: "SELECT COUNT(*) FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE e.encounter_type = 'Inpatient' AND p.insurance_type = 'Medicaid'",
        tolerance: 0,
        hint: 'Use the encounters table\'s count field (or CNTD(Encounter Id)), not the patients count: you want stays, not people.',
        explanation: '81 stays. With a relationship, Tableau joins the two tables only for this view. Using the **patients** count instead would count distinct Medicaid patients with an inpatient stay: a different question, so always check which table your count comes from. Patients with no insurance on file show as **Null**.',
      },
      {
        id: 'viz-6-p4', type: 'computed', concept: 'tableau-highlight-table',
        prompt: 'Build view 4 (highlight table): **Encounter Type** on Rows, **YEAR(Encounter Date)** (discrete) on Columns, the encounter count on Text and Color, mark type Square. How many **Telehealth** encounters were there in **2025**?',
        query: "SELECT COUNT(*) FROM encounters WHERE encounter_type = 'Telehealth' AND encounter_date >= '2025-01-01'",
        tolerance: 0,
        explanation: 'SQL equivalent: `SELECT encounter_type, strftime(\'%Y\', encounter_date), COUNT(*) … GROUP BY 1, 2`. Highlight tables are the Tableau version of an Excel PivotTable with conditional formatting.',
      },
      {
        id: 'viz-6-p5', type: 'mcq', concept: 'marks-card',
        prompt: 'Your scatter of AVG(Total Charge) vs AVG(Paid Amount) shows a **single dot**. You want one dot per provider, all in the same color. What do you do?',
        choices: [
          'Drag Provider Id (as a dimension) onto Detail on the Marks card',
          'Drag Provider Id onto Color',
          'Change the mark type from Automatic to Circle',
          'Drag Provider Id onto the Filters shelf',
        ],
        answer: 0,
        explanation: '**Detail** adds a dimension to the level of detail (the GROUP BY) without encoding it visually: 40 dots. Color would also split the marks, but with 40 colors. The mark type doesn\'t change the grain; a filter limits which providers are included but still aggregates them into one dot.',
      },
    ],
    quiz: [
      {
        id: 'viz-6-q1', type: 'mcq', concept: 'discrete-continuous',
        prompt: 'In Tableau, what is the difference between a **blue** and a **green** pill?',
        choices: [
          'Blue is discrete and creates headers; green is continuous and creates an axis',
          'Blue is a dimension and green is a measure, always',
          'Blue fields come from the first table, green from related tables',
          'Blue is filtered, green is unfiltered',
        ],
        answer: 0,
        explanation: 'Color shows discrete vs continuous. It often coincides with dimension vs measure, but not always: a continuous date (green) is still a dimension, and a measure can be made discrete (blue).',
      },
      {
        id: 'viz-6-q2', type: 'mcq', concept: 'dimensions-measures',
        prompt: 'In SQL terms, what do the dimensions in a Tableau view (on Rows, Columns, Color, Detail) correspond to?',
        choices: [
          'The GROUP BY columns',
          'The aggregate functions in SELECT',
          'The WHERE clause',
          'The ORDER BY clause',
        ],
        answer: 0,
        explanation: 'Dimensions in the view define the level of detail (one mark per combination), exactly like GROUP BY. Measures are the aggregates; filters are WHERE/HAVING; sorting is ORDER BY.',
      },
      {
        id: 'viz-6-q3', type: 'mcq', concept: 'relationships-joins',
        prompt: 'You physically **join** `accounts` (663 rows) to `transactions` (6,000 rows) on account id and drag `SUM(Balance)` into a view. It shows $65.1M, but total balances are $7.27M. Why, and what\'s the fix?',
        choices: [
          'Each account\'s balance repeats once per transaction in the joined table; use a relationship instead so balance is aggregated on the accounts table',
          'Tableau double counts negative credit card balances; use ABS(Balance)',
          'The join should be a full outer join',
          'SUM should be changed to COUNT',
        ],
        answer: 0,
        explanation: 'A one-to-many join repeats the "one" side (the same fan-out you saw in SQL). Relationships aggregate each table at its own level, so SUM(Balance) is computed on the 663 account rows. ABS, a different join type or COUNT don\'t address the duplication.',
      },
      {
        id: 'viz-6-q4', type: 'computed', concept: 'tableau-filters',
        prompt: 'Connect to `transactions.csv`. Filter **Category = Travel** and **YEAR(Txn Date) = 2025**, and show **SUM(Amount)**. Enter the value as Tableau shows it (spending is negative), rounded to 2 decimals.',
        query: "SELECT ROUND(SUM(amount), 2) FROM transactions WHERE category = 'Travel' AND txn_date >= '2025-01-01'",
        tolerance: 0.01,
        explanation: 'About −$304,489: Travel spend in 2025, negative because card spend is stored as negative amounts. In viz-7 you\'ll write a calculated field that turns spend into positive numbers and excludes deposits, like the Spend measure from the Power BI lessons.',
      },
      {
        id: 'viz-6-q5', type: 'computed', concept: 'tableau-detail',
        prompt: 'Build view 3 (scatter): AVG(Total Charge) on Columns, AVG(Paid Amount) on Rows, **Provider Id** on Detail. Hover over the **right-most** dot. What is that provider\'s average total charge? (2 decimals)',
        query: 'SELECT MAX(a) FROM (SELECT AVG(total_charge) AS a FROM encounters GROUP BY provider_id)',
        tolerance: 0.01,
        explanation: 'About $7,329 (provider 27). The x position of each dot is its provider\'s average charge, so the right-most dot is the maximum. Provider-level scatters like this are how operations teams spot outlier providers before digging into case mix.',
      },
      {
        id: 'viz-6-q6', type: 'mcq', concept: 'tableau-dates',
        prompt: 'You want to compare **seasonality**: is January busier than July, pooling 2024 and 2025? Which date pill do you use?',
        choices: [
          'Discrete MONTH(Encounter Date) (blue, upper block): 12 headers, January to December',
          'Continuous MONTH(Encounter Date) (green, lower block): 24 points on a timeline',
          'Exact date, continuous',
          'YEAR(Encounter Date)',
        ],
        answer: 0,
        explanation: 'The discrete date part pools all Januaries together, which is what a seasonality question needs. The continuous month is the right choice for a trend over time; exact dates and years answer other questions.',
      },
      {
        id: 'viz-6-q7', type: 'mcq', concept: 'order-of-operations',
        prompt: 'A view has a **Top 5 diagnoses by SUM(Total Charge)** filter and a **YEAR = 2025** filter, but shows only 4 bars. What is the fix?',
        choices: [
          'Right-click the year filter → Add to Context, so Top N is computed within 2025',
          'Change the Top 5 to Top 6',
          'Move the year filter to the Columns shelf',
          'Sort the bars descending',
        ],
        answer: 0,
        explanation: 'Context filters are applied before Top N; ordinary dimension filters are applied after it, so the top 5 were picked across all years and then one dropped out when 2025 was applied. Top 6 is a hack that breaks when data changes; moving or sorting doesn\'t change the order of operations.',
      },
    ],
    takeaways: [
      'Tableau Public is free but publishes to a public profile: use it with public or synthetic data only.',
      'Default to relationships: each table is aggregated at its own level, so one-to-many joins can\'t duplicate measures.',
      'Dimensions group (GROUP BY), measures aggregate; blue = discrete headers, green = continuous axis; the two ideas are independent.',
      'Marks card = encodings (Color, Size, Label, Detail, Tooltip); Detail changes the grain without coloring; context filters run before Top N.',
    ],
    tips: [
      'Rebuild each view twice from scratch without notes: drag-and-drop fluency is what interviewers notice in a live Tableau exercise.',
    ],
    reflection: 'Explain, using the accounts and transactions example, why a relationship gives the right total balance while a join does not.',
  },
  // ------------------------------------------------------------------
  {
    id: 'viz-7',
    title: 'Calculated fields and LOD basics',
    minutes: 75,
    downloads: ['encounters', 'transactions'],
    objectives: [
      'Write row-level calculated fields with IF/CASE, string and date functions',
      'Know when a calculation is row-level vs aggregate, and fix "cannot mix aggregate and non-aggregate"',
      'Use table calculations (running total, percent of total) and set Compute Using',
      'Write FIXED, INCLUDE and EXCLUDE LOD expressions and map them to SQL',
    ],
    body: `
## Calculated fields

Right-click in the Data pane → **Create Calculated Field** (or Analysis → Create Calculated Field). Tableau's formula language will feel familiar from Excel and SQL:

\`\`\`text
// Spend: positive card spend, excluding deposits (like the Power BI Spend measure)
IF [Category] <> 'Deposit' THEN -[Amount] END

// Charge band (IF/ELSEIF; the first true branch wins)
IF [Total Charge] >= 10000 THEN 'High'
ELSEIF [Total Charge] >= 2000 THEN 'Medium'
ELSE 'Low'
END

// CASE for exact matches
CASE [Encounter Type]
  WHEN 'Inpatient' THEN 'Hospital'
  WHEN 'Emergency' THEN 'Hospital'
  ELSE 'Ambulatory'
END

// Short form
IIF([Paid Amount] > 0, 'Paid', 'Pending')
\`\`\`

An \`IF\` without \`ELSE\` returns **null** for the other rows (that's how Spend excludes deposits: nulls are ignored by SUM). Comments start with \`//\`.

Useful functions:

| Kind | Tableau | SQL / Excel equivalent |
|---|---|---|
| Nulls | \`ISNULL([Paid Amount])\`, \`ZN([Paid Amount])\` (null → 0), \`IFNULL(x, y)\` | \`IS NULL\`, \`COALESCE(x, 0)\` |
| String | \`LEFT([Diagnosis Code], 1)\`, \`CONTAINS([Merchant], 'Air')\`, \`SPLIT([Name], ' ', 1)\`, \`UPPER\`, \`TRIM\` | \`substr\`, \`LIKE '%Air%'\`, \`LEFT\` |
| Date | \`DATEPART('year', [Encounter Date])\`, \`DATETRUNC('month', [Encounter Date])\`, \`DATEDIFF('day', [Start], [End])\`, \`DATEADD('month', 1, [Date])\`, \`TODAY()\` | \`strftime\`, \`DATE_TRUNC\`, \`julianday\` differences |
| Type | \`STR()\`, \`INT()\`, \`FLOAT()\`, \`DATE()\` | \`CAST\` |
| Aggregate | \`SUM\`, \`AVG\`, \`MIN\`, \`MAX\`, \`COUNT\`, \`COUNTD\`, \`MEDIAN\` | same names (\`COUNTD\` = \`COUNT(DISTINCT …)\`) |

## Row-level vs aggregate calculations

- **Row-level**: computed for each row, then aggregated in the view: \`[Total Charge] - ZN([Paid Amount])\` → appears as \`SUM(Balance Due)\`. Like a calculated column in Power BI.
- **Aggregate**: computed after aggregation, at the view's level of detail: \`SUM([Paid Amount]) / SUM([Total Charge])\` (collection rate). Like a DAX measure.

Mixing them fails: \`[Total Charge] / SUM([Total Charge])\` gives **"Cannot mix aggregate and non-aggregate arguments with this function."** Either aggregate both parts, or make the row-level part an LOD (below).

**Ratios: divide sums, don't average ratios.** A row-level \`[Paid Amount] / [Total Charge]\` averaged over encounters gives every encounter equal weight (a $300 visit counts as much as a $50,000 stay). \`SUM([Paid Amount]) / SUM([Total Charge])\` is the dollar-weighted collection rate the finance team means. Same lesson as in DAX.

## Table calculations

Table calculations are computed **on the aggregated results in the view** (the "virtual table" of marks), at the end of the order of operations. Right-click a measure pill → **Quick Table Calculation**:

- **Running Total**: \`RUNNING_SUM(SUM([Spend]))\`
- **Percent of Total**: \`SUM([Spend]) / TOTAL(SUM([Spend]))\`
- **Difference**, **Percent Difference** (month over month), **Rank**, **Moving Average**, **YTD Total**, **Year over Year Growth**

A table-calc pill shows a small **Δ** triangle. The crucial setting is **Compute Using** (right-click → Edit Table Calculation): **Table (across)**, **Table (down)**, **Pane**, **Cell** or **Specific Dimensions**. It decides the direction and where the calculation restarts (the **partition**). Example: a running total of encounters by month with **Encounter Type** on Color must compute along the **date** (one running total per type); computing along Encounter Type would add types together within each month.

SQL mental model: a table calculation is a **window function** on the result of your GROUP BY: \`SUM(SUM(spend)) OVER (PARTITION BY type ORDER BY month)\`.

## Level of detail (LOD) expressions

Sometimes you need an aggregate at a **different grain than the view**: a customer's first purchase date in a monthly chart, or a category total next to each sub-category. LOD expressions do this:

| LOD | Meaning | Example | SQL equivalent |
|---|---|---|---|
| \`{FIXED [Dim] : AGG(x)}\` | Compute at exactly these dimensions, **ignoring** the view's dimensions | \`{FIXED [Patient Id] : MIN([Encounter Date])}\`: each patient's first visit | \`MIN(encounter_date) OVER (PARTITION BY patient_id)\`, or a GROUP BY subquery joined back |
| \`{INCLUDE [Dim] : AGG(x)}\` | Compute at the view's dimensions **plus** these, then aggregate up | \`AVG({INCLUDE [Patient Id] : SUM([Total Charge])})\`: average charges **per patient** | \`AVG(s) FROM (SELECT patient_id, SUM(total_charge) s … GROUP BY patient_id)\` |
| \`{EXCLUDE [Dim] : AGG(x)}\` | Compute at the view's dimensions **minus** these | \`{EXCLUDE [Encounter Type] : SUM([Total Charge])}\`: diagnosis total on each type row | window \`SUM(...) OVER (PARTITION BY diagnosis)\` |

\`{FIXED : SUM([Spend])}\` with no dimension gives the grand total on every row.

### Worked examples

**First visit date (cohorts).** \`[First Visit] = {FIXED [Patient Id] : MIN([Encounter Date])}\`. Drag YEAR(First Visit) to Columns and \`COUNTD([Patient Id])\` to Rows: new patients by first-visit year. Then \`[Visit Type] = IF [Encounter Date] = [First Visit] THEN 'New' ELSE 'Returning' END\` splits volume into new vs returning, the healthcare twin of the customer first-purchase question from the SQL interview lessons.

**Percent of category.** With Diagnosis and Encounter Type in the view: \`SUM([Total Charge]) / SUM({FIXED [Diagnosis] : SUM([Total Charge])})\` gives each type's share of its diagnosis' charges. (The \`SUM\` around the FIXED is required because the view aggregates; with exactly one diagnosis per mark, \`MIN\` or \`AVG\` would work too.) A quick table calc "Percent of Total" computed along Encounter Type gives the same here; the LOD version also survives filters on Encounter Type, which a table calc wouldn't.

**FIXED and filters.** FIXED is computed **before** dimension filters (order of operations, viz-6). If you filter Encounter Type = Inpatient, \`{FIXED [Diagnosis] : SUM([Total Charge])}\` still returns the diagnosis total over **all** types, which is exactly what you want for "% of category". If you want the FIXED to respect a filter, **Add the filter to Context**. INCLUDE and EXCLUDE are computed after dimension filters, so they respect them.

## Common mistakes

- Averaging a row-level ratio instead of dividing sums.
- A running total with the wrong Compute Using (it restarts or sums across the wrong dimension).
- Expecting a FIXED LOD to respect a normal dimension filter.
- Using a table calc when you need the value in another calculation at a different grain (use an LOD).
- \`IF\` without \`ELSE\` when you actually wanted 0 instead of null (wrap in \`ZN()\`).

> **Interview tip:** "Explain FIXED vs INCLUDE vs EXCLUDE" and "LOD vs table calculation" are the most common Tableau interview questions. Short answer: LODs are computed in the data source at a grain you specify (FIXED ignores the view, INCLUDE adds detail, EXCLUDE removes detail); table calcs are computed last, on the aggregated marks in the view. Then give the SQL equivalents: subquery/window function vs window function on the result.

> **On the job:**
> - **Healthcare:** first-visit date per patient (new vs returning), each unit's share of hospital admissions, days between discharge and readmission with \`DATEDIFF\`.
> - **Finance:** customer first transaction (cohorts), category share of spend, running totals of fraud losses vs budget.
> - **Product:** signup cohort with FIXED, average sessions per user with INCLUDE, week-over-week growth with a table calc.

> **AI in practice:** Assistants write Tableau calculations quickly, but often confuse LOD types or ignore filter interactions. Test every AI-written calc on a case you can check: put the result next to a SQL query on the same data (as in the computed questions below) before using it.
`,
    resources: [
      tabHelp,
      yt('tableau LOD expressions FIXED INCLUDE EXCLUDE explained', 'Tableau LOD expressions'),
      yt('tableau table calculations compute using explained', 'Tableau table calculations and Compute Using'),
    ],
    practice: [
      {
        id: 'viz-7-p1', type: 'computed', concept: 'calculated-fields',
        prompt: 'Connect to `transactions.csv`. Create the calculated field **Spend** = `IF [Category] <> \'Deposit\' THEN -[Amount] END`. What is **SUM(Spend)** over all data? (2 decimals)',
        query: "SELECT ROUND(SUM(CASE WHEN category <> 'Deposit' THEN -amount END), 2) FROM transactions",
        tolerance: 0.01,
        hint: 'Drag Spend to Text on the Marks card (or to Rows) with no other fields in the view.',
        explanation: 'About $1,254,029, the same total as the Power BI Spend measure and the SQL `SUM(CASE WHEN category <> \'Deposit\' THEN -amount END)`. The IF without ELSE returns null for deposits, and SUM ignores nulls.',
      },
      {
        id: 'viz-7-p2', type: 'computed', concept: 'if-case',
        prompt: 'Connect to `encounters.csv`. Create **Charge Band** = `IF [Total Charge] >= 10000 THEN \'High\' ELSEIF [Total Charge] >= 2000 THEN \'Medium\' ELSE \'Low\' END`. Put Charge Band on Rows and the encounter count on Text. How many encounters are **Medium**?',
        query: 'SELECT COUNT(*) FROM encounters WHERE total_charge >= 2000 AND total_charge < 10000',
        tolerance: 0,
        explanation: '913 Medium encounters (515 High, 1,572 Low). ELSEIF branches are tested in order, so the Medium test doesn\'t need `AND [Total Charge] < 10000`: High rows already matched the first branch. Same as SQL `CASE WHEN`.',
      },
      {
        id: 'viz-7-p3', type: 'computed', concept: 'lod-fixed',
        prompt: 'Create **First Visit** = `{FIXED [Patient Id] : MIN([Encounter Date])}`. Put **YEAR(First Visit)** on Columns and **COUNTD(Patient Id)** on Text. How many patients had their **first visit in 2025**?',
        query: "SELECT COUNT(*) FROM (SELECT patient_id, MIN(encounter_date) AS first_visit FROM encounters GROUP BY patient_id) WHERE first_visit >= '2025-01-01'",
        tolerance: 0,
        hint: 'Make sure Patient Id is a dimension so COUNTD counts distinct patients. The FIXED result is a date you can drag like any date field.',
        explanation: 'Only 31 patients: almost everyone was first seen in 2024, the first year of the data. That\'s a classic **left-censoring** caveat for cohort charts: "first visit in our data" is not "first visit ever". SQL: a `GROUP BY patient_id` subquery with `MIN(encounter_date)`.',
      },
      {
        id: 'viz-7-p4', type: 'computed', concept: 'percent-of-total',
        prompt: 'With `transactions.csv`: put **Category** on Rows and **SUM(Spend)** on Text, then apply the quick table calculation **Percent of Total**. What percentage of total spend is **Travel**? (2 decimals, as a percentage, e.g. 12.34)',
        query: "SELECT ROUND(100.0 * SUM(CASE WHEN category = 'Travel' THEN -amount END) / SUM(CASE WHEN category <> 'Deposit' THEN -amount END), 2) FROM transactions",
        tolerance: 0.01,
        hint: 'Right-click the SUM(Spend) pill → Quick Table Calculation → Percent of Total. Deposit shows no value because Spend is null there.',
        explanation: 'Travel is about 49.06% of spend. The table calc is `SUM([Spend]) / TOTAL(SUM([Spend]))`, computed over the marks in the view. If you filter out some categories, the percentages re-base to the remaining ones; a FIXED LOD denominator would not.',
      },
      {
        id: 'viz-7-p5', type: 'computed', concept: 'running-total',
        prompt: 'With `encounters.csv`: continuous **MONTH(Encounter Date)** on Columns, the encounter count on Rows, then Quick Table Calculation → **Running Total**. What is the running total at **June 2024**?',
        query: "SELECT COUNT(*) FROM encounters WHERE encounter_date < '2024-07-01'",
        tolerance: 0,
        explanation: '727 encounters from January through June 2024. If you add YEAR to the view and want the total to restart each year, Edit Table Calculation → set the restart (partition) by year: that is the PARTITION BY of the equivalent window function `SUM(COUNT(*)) OVER (ORDER BY month)`.',
      },
    ],
    quiz: [
      {
        id: 'viz-7-q1', type: 'mcq', concept: 'aggregate-mixing',
        prompt: 'The calculation `[Total Charge] / SUM([Total Charge])` gives "Cannot mix aggregate and non-aggregate arguments". What does each encounter\'s share of the grand total need instead?',
        choices: [
          '`[Total Charge] / {FIXED : SUM([Total Charge])}` (a FIXED LOD for the grand total is row-level, so it can be mixed)',
          '`AVG([Total Charge] / [Total Charge])`',
          '`SUM([Total Charge]) / [Total Charge]`',
          'Converting Total Charge to a dimension',
        ],
        answer: 0,
        explanation: 'An LOD expression returns a row-level value, so it can sit next to `[Total Charge]`. The other options either still mix levels, compute 1 for every row, or turn a measure into a grouping field.',
      },
      {
        id: 'viz-7-q2', type: 'mcq', concept: 'lod-filters',
        prompt: 'A view filters **Encounter Type = Inpatient** (a normal dimension filter) and shows `{FIXED [Diagnosis] : SUM([Total Charge])}`. What does the FIXED expression return?',
        choices: [
          'Each diagnosis\' total charges across **all** encounter types, because FIXED is computed before dimension filters',
          'Each diagnosis\' inpatient charges only',
          'An error, because FIXED cannot be used with filters',
          'The grand total of all charges',
        ],
        answer: 0,
        explanation: 'FIXED runs before dimension filters in the order of operations. To make it respect the filter, add the filter to **context**. It returns per-diagnosis values (not the grand total) because Diagnosis is in the FIXED list.',
      },
      {
        id: 'viz-7-q3', type: 'computed', concept: 'lod-include',
        prompt: 'With `encounters.csv`, create `AVG({INCLUDE [Patient Id] : SUM([Total Charge])})` and show it with **no dimensions** in the view. This is the average total charges **per patient**. What is it? (2 decimals)',
        query: 'SELECT AVG(s) FROM (SELECT patient_id, SUM(total_charge) AS s FROM encounters GROUP BY patient_id)',
        tolerance: 0.01,
        explanation: 'About $30,810.80 per patient (≈ $15.4M ÷ 500 patients). INCLUDE first sums at view level + Patient Id (one value per patient), then the outer AVG averages those. Plain `AVG([Total Charge])` would be the average per **encounter** (about $5,135), a different question.',
      },
      {
        id: 'viz-7-q4', type: 'mcq', concept: 'lod-exclude',
        prompt: 'A view has **Diagnosis** and **Encounter Type** on Rows. You want each row to also show its **diagnosis total** (across types), to compare. Which expression fits best?',
        choices: [
          '`{EXCLUDE [Encounter Type] : SUM([Total Charge])}`',
          '`{INCLUDE [Encounter Type] : SUM([Total Charge])}`',
          '`RUNNING_SUM(SUM([Total Charge]))`',
          '`SUM([Total Charge])`',
        ],
        answer: 0,
        explanation: 'EXCLUDE removes Encounter Type from the view\'s level of detail, so the sum is per diagnosis. (FIXED [Diagnosis] also works but ignores other dimension filters.) INCLUDE adds detail; a running sum accumulates down the table; plain SUM is per diagnosis × type.',
      },
      {
        id: 'viz-7-q5', type: 'mcq', concept: 'ratio-of-sums',
        prompt: 'Finance wants the **collection rate** by payer: dollars paid ÷ dollars billed. Which calculation is right?',
        choices: [
          '`SUM([Paid Amount]) / SUM([Total Charge])`',
          'Row-level `[Paid Amount] / [Total Charge]`, shown as AVG',
          '`AVG([Paid Amount]) / [Total Charge]`',
          '`SUM([Paid Amount] / [Total Charge])`',
        ],
        answer: 0,
        explanation: 'A ratio of sums weights each encounter by its dollars, which is what "dollars paid ÷ dollars billed" means. Averaging row-level ratios weights a $300 visit like a $50,000 stay; summing ratios is meaningless; the third option mixes aggregate and non-aggregate. (Decide too how to treat pending claims with null Paid Amount: excluding them, or ZN as 0.)',
      },
      {
        id: 'viz-7-q6', type: 'computed', concept: 'lod-percent-of-category',
        prompt: 'With Diagnosis and Encounter Type on Rows, create **% of Diagnosis** = `SUM([Total Charge]) / SUM({FIXED [Diagnosis] : SUM([Total Charge])})`. What share of **Heart failure** charges comes from **Inpatient** encounters? (percentage, 2 decimals, e.g. 12.34)',
        query: "SELECT ROUND(100.0 * SUM(CASE WHEN encounter_type = 'Inpatient' THEN total_charge END) / SUM(total_charge), 2) FROM encounters WHERE diagnosis = 'Heart failure'",
        tolerance: 0.01,
        hint: 'Format the calculation as a percentage (right-click → Format → Numbers → Percentage) or multiply by 100.',
        explanation: 'About 31.80% of Heart failure charges come from inpatient stays. The FIXED denominator is the diagnosis total across all types, the numerator the current row. Since FIXED ignores dimension filters, you could filter to Inpatient only and the share would still be against the full diagnosis total.',
      },
      {
        id: 'viz-7-q7', type: 'mcq', concept: 'compute-using',
        prompt: 'A running total of encounters by continuous month has **Encounter Type** on Color. The four lines jump in a strange way: within each month the values seem to add across types. What is wrong?',
        choices: [
          'Compute Using is set along Encounter Type; set it to compute along the date (so each type gets its own running total)',
          'The date should be discrete',
          'Running totals can\'t be colored',
          'The count field should be a FIXED LOD',
        ],
        answer: 0,
        explanation: 'Compute Using decides the direction and the partition of a table calc. Along the date (partitioned by type) gives one running total per type. Discrete dates, colors or LODs aren\'t the issue.',
      },
      {
        id: 'viz-7-q8', type: 'mcq', concept: 'lod-sql',
        prompt: 'What is the closest SQL equivalent of `{FIXED [Customer Id] : MIN([Txn Date])}` added to each transaction row?',
        choices: [
          '`MIN(txn_date) OVER (PARTITION BY customer_id)`',
          '`SELECT MIN(txn_date) FROM transactions`',
          '`ORDER BY txn_date LIMIT 1`',
          '`SUM(MIN(txn_date)) OVER (ORDER BY customer_id)`',
        ],
        answer: 0,
        explanation: 'FIXED computes an aggregate per listed dimension and attaches it to every row: a window function partitioned by that dimension (or a GROUP BY subquery joined back). The other options give a single global value, one row, or a meaningless cumulative sum of dates.',
      },
    ],
    takeaways: [
      'Row-level calcs compute per row then aggregate; aggregate calcs compute at the view\'s grain; don\'t mix them, and divide sums instead of averaging ratios.',
      'Table calcs run last, on the marks in the view (a window function on your GROUP BY); Compute Using sets direction and partition.',
      'FIXED = a grain you name, ignoring the view (and normal dimension filters); INCLUDE adds detail; EXCLUDE removes it.',
      'Check every calculated field against a SQL query on the same data.',
    ],
    tips: [
      'Name calculations clearly (Spend, First Visit, % of Diagnosis) and add a // comment with the definition: your future self and reviewers will thank you.',
    ],
    reflection: 'Explain the difference between an LOD expression and a table calculation using "% of Diagnosis" as the example, and say when you would choose each.',
  },
  // ------------------------------------------------------------------
  {
    id: 'viz-8',
    title: 'Building and publishing a dashboard',
    minutes: 70,
    downloads: ['encounters', 'transactions', 'users', 'subscriptions'],
    objectives: [
      'Lay out a dashboard with containers, a sensible size and a phone layout',
      'Add filter and highlight actions and informative tooltips',
      'Publish safely to Tableau Public and link it from a portfolio',
      'Compare Tableau and Power BI concepts for interviews',
    ],
    body: `
## From sheets to a dashboard

A Tableau **dashboard** is a canvas that holds sheets, filters, legends, text and images. Click the **New Dashboard** tab icon at the bottom. Before dragging anything, apply viz-3: who's the audience, which decisions, which 3–5 KPIs, and sketch the layout.

Build a **fraud monitoring** dashboard from \`transactions.csv\` (with the Spend calc from viz-7):

1. Sheet **KPIs**: Measure Names / Measure Values or separate sheets for card spend, fraud transactions (\`SUM([Is Fraud])\`) and fraud rate (\`SUM([Is Fraud]) / COUNT([Spend])\`: COUNT ignores nulls, so it counts card transactions only). Big numbers, small labels.
2. Sheet **Fraud by category**: sorted bars of fraud transactions by Category (exclude Deposit).
3. Sheet **Fraud trend**: continuous MONTH(Txn Date) on Columns, fraud transactions on Rows.
4. Sheet **Flagged transactions**: a text table of fraud rows (date, merchant, amount), sorted newest first.

### Layout

- **Size**: in the Dashboard pane choose **Fixed size** (predictable layout, the usual choice for Tableau Public), **Automatic** (fills the window, can squash visuals) or **Range**. Pick a size that fits a laptop screen (the one-screen rule).
- **Tiled vs floating**: tiled objects snap into a grid and resize together; floating objects sit on top at exact positions. Build with **tiled** layout and **containers** (Horizontal / Vertical objects) so items align; float only small things like a logo.
- Order: KPIs across the top, the two charts in the middle, the detail table at the bottom (Z pattern).
- Use **Text** objects for a title that states the insight and a footer with definitions and the data date.

### Actions: making views talk to each other

Dashboard → **Actions** → Add Action:

| Action | What it does | Example |
|---|---|---|
| **Filter** | Selecting marks in a source sheet filters target sheets | Click "Entertainment" → trend and table show only Entertainment |
| **Highlight** | Selected marks stay bright, others fade | Hover a category → its marks highlight everywhere |
| **Go to URL** | Opens a web page, can insert field values | Open a case-management page for a transaction id |
| **Go to Sheet** | Navigates to another sheet/dashboard | Drill-through from summary to a detail dashboard |
| **Change Parameter / Change Set Values** | Updates a parameter or set from a click | Switch the measure shown, or compare selected vs rest |

Each action has a **trigger** (Hover, Select, Menu) and a setting for what happens when the selection is cleared (show all values, keep filtered values, or exclude all values). Quick way: on a sheet in the dashboard, click the funnel icon **Use as Filter**. These map to Power BI's cross-filtering, edit interactions and drill-through.

### Tooltips

Click **Tooltip** on a sheet's Marks card to edit the text: insert fields, write a sentence ("**<Category>**: <SUM(Is Fraud)> fraud transactions, <fraud rate> of card spend"). **Viz in Tooltip** (Insert → Sheets in the tooltip editor) shows a small chart on hover, e.g. the monthly trend for the hovered category: the equivalent of Power BI report-page tooltips. Remove fields from tooltips that add noise.

### Device layouts

Click **Device Preview** and add a **Phone** layout (and Tablet if needed). The phone layout usually stacks the most important items vertically: KPIs first, one chart, filters collapsed. Tableau can generate one automatically, but check it; like Power BI's mobile layout, it's a separate arrangement of the same sheets.

## Publishing to Tableau Public

**File → Save to Tableau Public** (sign in with your profile). Tableau uploads the workbook **with its data** (as an extract), and it opens in your browser at a public URL. Things to know (details change: check the Tableau Public FAQ):

- **Everything you save to Tableau Public is public.** Anyone can find and view it. Settings on your profile let you **hide** a viz from your profile page and control whether others may **download** the workbook, but hidden is **not** private: anyone with the link can still see it, and the data shown in the views can be read. Some versions also let you keep a local copy; don't rely on that for confidentiality.
- **Never upload sensitive data**: no PHI (patient data), PII (names, emails, account numbers), employer data or anything under an NDA. Use public datasets or synthetic data like ours, and say so in the description ("synthetic data generated for practice").
- Tableau Public has data size limits and supports mainly file-based sources; check the current limits in the FAQ.
- Republishing with the same name overwrites the viz (keeping the URL).

### Linking from a portfolio

- Give the viz a clear title, a one-paragraph description (question, data, key finding) and good thumbnail (the first dashboard).
- Link your Tableau Public profile and the specific viz from your **GitHub README** (next to the Python take-home from py-22), your **LinkedIn** Featured section and your resume.
- Join community projects like **Makeover Monday** or **Workout Wednesday** to practice and get feedback; recruiters do browse Tableau Public profiles.

## Tableau vs Power BI

| | Power BI | Tableau |
|---|---|---|
| Free option | Power BI Desktop (Windows); sharing needs a paid license or capacity | Tableau Public (Windows/Mac); everything published is public |
| Calculations | DAX measures and calculated columns; Power Query (M) for prep | Calculated fields, LOD expressions, table calcs; Tableau Prep for prep |
| "Total per group regardless of the view" | \`CALCULATE\` with \`ALLEXCEPT\` / \`REMOVEFILTERS\` | \`{FIXED …}\` / \`{EXCLUDE …}\` |
| Modeling | Central: star schema, relationships, filter context | Lighter: relationships/joins in the data source |
| Interactivity | Slicers, cross-filtering, drill-through, bookmarks | Filters, dashboard actions, parameters, Go to Sheet |
| Typical strength | Microsoft ecosystem (Excel, Teams, Fabric), cost in Microsoft shops | Visual flexibility and exploration, large public community |
| Certification | PL-300 (you prepared for it) | Tableau certifications (check Tableau's site for the current list) |

Licensing and feature details change often: check Microsoft and Tableau's official pages. In interviews, the honest answer is: "I'm strongest in Power BI (PL-300 prep) and comfortable in Tableau; the concepts transfer: measures vs LODs, cross-filtering vs actions, star schemas vs relationships."

## Common mistakes

- Dashboards that are sheets dumped on a canvas: no title, no sizing, no flow.
- Floating everything, then breaking the layout on another screen.
- Filter actions with no indication that the view is filtered (add "Click a category to filter" text, and a clear way to reset).
- Publishing real data to Tableau Public "just to test".
- A portfolio link to a dashboard with no description of the question and finding.

> **Interview tip:** Have one polished Tableau Public dashboard you can open on a phone in an interview, and a 1-minute walkthrough (viz-5): the question, the audience, the KPI choice, one interaction, and the insight.

> **On the job:**
> - **Healthcare:** dashboards with PHI live on internal Tableau Server/Cloud with row-level security, never on Public.
> - **Finance:** operational fraud dashboards use filter and URL actions to jump from a flagged transaction to the case system.
> - **Product:** growth dashboards use a channel bar as a filter for cohort and plan charts, with phone layouts for executives on the go.

> **AI in practice:** AI tools can suggest dashboard layouts and write tooltip text. Before publishing anything an assistant helped build, check that every number matches your own queries and that no sensitive field slipped into a tooltip or a detail table.
`,
    resources: [
      tabPublic,
      tabHelp,
      yt('tableau dashboard actions filter highlight tutorial', 'Tableau dashboard actions'),
    ],
    practice: [
      {
        id: 'viz-8-p1', type: 'computed', concept: 'filter-actions',
        prompt: 'Build the fraud dashboard: **Fraud by category** (sorted bars, Deposit excluded) and **Fraud trend** (continuous month). Add a **Filter action** from the category sheet to the trend sheet (trigger: Select). Click **Entertainment** and add YEAR(Txn Date) = 2025 as a filter on the trend (or hover each 2025 month). How many Entertainment fraud transactions were there in **2025**?',
        query: "SELECT SUM(is_fraud) FROM transactions WHERE category = 'Entertainment' AND txn_date >= '2025-01-01'",
        tolerance: 0,
        hint: 'Dashboard → Actions → Add Action → Filter. Source: Fraud by category; Target: Fraud trend; Run on: Select.',
        explanation: '6 fraud transactions in 2025 (9 in 2024). A filter action is Tableau\'s version of Power BI cross-filtering; the "clearing the selection will" setting decides what the trend shows when nothing is selected (usually "Show all values").',
      },
      {
        id: 'viz-8-p2', type: 'computed', concept: 'filter-actions',
        prompt: 'Product dashboard: relate `users.csv` and `subscriptions.csv` on **User Id**. Sheet A: users by **Acquisition Channel** (bars). Sheet B: subscriptions by **Plan** (count of subscription rows). Add a filter action A → B and click **Referral**. How many **Team** subscriptions does sheet B show?',
        query: "SELECT COUNT(*) FROM subscriptions s JOIN users u ON u.user_id = s.user_id WHERE u.acquisition_channel = 'Referral' AND s.plan = 'Team'",
        tolerance: 0,
        hint: 'In sheet B use the subscriptions count field (or COUNTD(Subscription Id)) so you count subscriptions, not users.',
        explanation: '15 Team subscriptions (and 32 Pro) among Referral users. The relationship lets a field from `users` filter a measure from `subscriptions`, like a one-to-many relationship filtering in Power BI.',
      },
      {
        id: 'viz-8-p3', type: 'mcq', concept: 'dashboard-actions',
        prompt: 'You want hovering over a category in the bar chart to make that category stand out in the trend chart **without removing** the other categories. Which action?',
        choices: ['Highlight action, triggered on Hover', 'Filter action, triggered on Select', 'Go to URL action', 'Go to Sheet action'],
        answer: 0,
        explanation: 'Highlight keeps all marks and fades the unselected ones; Hover makes it immediate. A filter removes other categories; URL and Go to Sheet navigate away.',
      },
      {
        id: 'viz-8-p4', type: 'multi', concept: 'publishing',
        prompt: 'Before clicking **Save to Tableau Public**, what should you check? Select all that apply.',
        choices: [
          'The data contains no PHI, PII, employer or NDA data (synthetic or public data only)',
          'Tooltips and detail tables don\'t expose fields you didn\'t intend to share',
          'The viz has a clear title and a description of the question, data source and finding',
          'Hiding the viz from your profile will keep the data private',
        ],
        answers: [0, 1, 2],
        explanation: 'Tableau Public is public: what you upload can be seen. Hiding a viz only removes it from your profile listing; anyone with the link can still view it, so it is not a privacy control.',
      },
    ],
    quiz: [
      {
        id: 'viz-8-q1', type: 'mcq', concept: 'publishing',
        prompt: 'A colleague wants to build a Tableau Public dashboard on a real export of last month\'s patient encounters "just for internal review, with the viz hidden from the profile". What do you say?',
        choices: [
          'No: anything saved to Tableau Public is published with its data, and hidden vizzes are still reachable by link. Use an internal Tableau Server/Cloud site or Power BI with proper access controls',
          'That\'s fine as long as download is disabled',
          'That\'s fine if the dashboard only shows aggregates',
          'That\'s fine for one day if it\'s deleted afterwards',
        ],
        answer: 0,
        explanation: 'Patient data (PHI) must never go to a public service. Disabling download or showing aggregates doesn\'t change that the extract is uploaded to a public platform, and deleting later doesn\'t undo the exposure.',
      },
      {
        id: 'viz-8-q2', type: 'mcq', concept: 'device-layouts',
        prompt: 'Executives open your dashboard on their phones and complain it\'s unreadable. What\'s the Tableau feature for this?',
        choices: [
          'Device Preview → add a Phone layout and arrange the key items vertically',
          'Set the dashboard size to Automatic',
          'Make every object floating',
          'Publish a second workbook with smaller fonts',
        ],
        answer: 0,
        explanation: 'Device layouts give each device type its own arrangement of the same sheets. Automatic sizing just squashes the desktop layout; floating objects break on other sizes; a second workbook doubles maintenance.',
      },
      {
        id: 'viz-8-q3', type: 'computed', concept: 'tooltips',
        prompt: 'Hospital dashboard: a sheet with **Diagnosis** on Rows filtered to **Inpatient**, whose tooltip shows **AVG(Length Of Stay)**. Hover over **Heart failure**. What average length of stay does the tooltip show? (2 decimals)',
        query: "SELECT AVG(length_of_stay) FROM encounters WHERE encounter_type = 'Inpatient' AND diagnosis = 'Heart failure'",
        tolerance: 0.01,
        explanation: 'About 4.83 days. Tooltips are a good place for secondary measures (average LOS next to readmission counts) that would clutter the main chart. Write them as a sentence and drop the fields that add nothing.',
      },
      {
        id: 'viz-8-q4', type: 'mcq', concept: 'dashboard-actions',
        prompt: 'The fraud team wants to click a flagged transaction in the dashboard and open that case in their case-management web app. Which action?',
        choices: ['Go to URL, inserting the transaction id into the link', 'Highlight', 'Filter', 'Change Set Values'],
        answer: 0,
        explanation: 'URL actions open a web address built from field values of the selected mark. Highlight and Filter change what the dashboard shows; set actions update a set.',
      },
      {
        id: 'viz-8-q5', type: 'mcq', concept: 'tableau-vs-powerbi',
        prompt: 'An interviewer asks: "In Power BI you\'d use `CALCULATE(SUM(Sales), ALLEXCEPT(Products, Products[Category]))` for a category total. What\'s the Tableau equivalent?"',
        choices: [
          'A level of detail expression such as `{FIXED [Category] : SUM([Sales])}`',
          'A Go to Sheet action',
          'A quick table calculation "Rank"',
          'A data source filter on Category',
        ],
        answer: 0,
        explanation: 'Both compute a total at a grain different from the visual: DAX by changing filter context, Tableau with an LOD expression. Actions, rank and data source filters do different jobs.',
      },
      {
        id: 'viz-8-q6', type: 'multi', concept: 'portfolio',
        prompt: 'Which make a Tableau Public dashboard stronger as a **portfolio** piece? Select all that apply.',
        choices: [
          'A description stating the business question, the data source (synthetic/public) and the key finding',
          'An insight title and a layout that follows a clear reading order',
          'Links from your GitHub README, LinkedIn and resume',
          'As many chart types as possible on one dashboard to show range',
        ],
        answers: [0, 1, 2],
        explanation: 'Recruiters look for the same things as stakeholders: a question, a clear answer and good design. Packing in every chart type signals poor judgment (viz-1 and viz-3).',
      },
      {
        id: 'viz-8-q7', type: 'mcq', concept: 'dashboard-layout',
        prompt: 'You built your dashboard with every object **floating** at exact pixel positions. On a colleague\'s smaller screen, items overlap. What is the better approach?',
        choices: [
          'Use tiled layout with horizontal/vertical containers and a fixed dashboard size',
          'Ask colleagues to use a larger monitor',
          'Make all fonts smaller',
          'Add more blank objects between items',
        ],
        answer: 0,
        explanation: 'Tiled objects in containers align and resize together; a fixed size makes the layout predictable everywhere. Floating is for small overlays (a logo, a note). Hardware, fonts and spacers don\'t fix the structure.',
      },
    ],
    takeaways: [
      'Design first (viz-3), then build: fixed size, tiled containers, KPIs on top, insight title and definitions.',
      'Filter and highlight actions make sheets interact; tooltips (and Viz in Tooltip) hold secondary detail; add a phone layout.',
      'Tableau Public is public by design: synthetic or public data only; hidden is not private.',
      'Concepts transfer: DAX CALCULATE ↔ LOD, cross-filtering ↔ actions, drill-through ↔ Go to Sheet. Say so in interviews.',
    ],
    tips: [
      'Publish one dashboard per domain (healthcare, finance, product) from this app\'s data, each with a clear question and finding: a ready-made portfolio for your target industries.',
    ],
    reflection: 'Describe the fraud dashboard you built: who it is for, its KPIs, the interaction you added and why, and what you checked before publishing.',
  },
];
