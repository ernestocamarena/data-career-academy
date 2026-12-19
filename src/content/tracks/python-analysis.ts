import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const mplDocs = { title: 'Matplotlib tutorials (official)', url: 'https://matplotlib.org/stable/tutorials/index.html', kind: 'docs' as const };
const snsDocs = { title: 'seaborn tutorial (official)', url: 'https://seaborn.pydata.org/tutorial.html', kind: 'docs' as const };
const kaggleViz = { title: 'Kaggle Learn: Data Visualization (free course)', url: 'https://www.kaggle.com/learn/data-visualization', kind: 'practice' as const };
const smDocs = { title: 'statsmodels documentation', url: 'https://www.statsmodels.org/stable/index.html', kind: 'docs' as const };
const scipyStats = { title: 'SciPy: statistical functions (scipy.stats)', url: 'https://docs.scipy.org/doc/scipy/reference/stats.html', kind: 'docs' as const };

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

export const pyAnalysisLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'py-17',
    title: 'Plotting with matplotlib',
    minutes: 65,
    objectives: [
      'Use the figure/axes (object-oriented) API instead of relying on pyplot state',
      'Pick the right chart (line, bar/barh, histogram, scatter) for the question',
      'Format titles, labels and axes as dollars or percentages, and annotate a key point',
      'Build subplots, save a figure to a file, and use pandas .plot shortcuts',
    ],
    body: `
## Why matplotlib?

matplotlib is the plotting engine underneath almost everything in Python: pandas \`.plot()\`, seaborn and many dashboard tools call it. You'll rarely ship a matplotlib chart to an executive (that's what Power BI is for), but you'll make dozens a day while exploring, and every take-home assignment expects a few clean ones.

## Two ways to talk to matplotlib

\`\`\`python
# 1) pyplot "state machine": short, but every call acts on an invisible "current" chart
plt.plot(x, y)
plt.title('Charges')
plt.show()

# 2) object-oriented (OO): you hold the objects and call methods on them  ← use this
fig, ax = plt.subplots()
ax.plot(x, y)
ax.set_title('Charges')
\`\`\`

- **Figure** = the whole image (the canvas you save). **Axes** = one chart inside it (with its x-axis, y-axis, title). One figure can hold many Axes.
- Use the **OO style**: it's explicit, works the same with one chart or twelve, and it's what seaborn and pandas hand back to you.
- Names map one-to-one: \`plt.title\` → \`ax.set_title\`, \`plt.xlabel\` → \`ax.set_xlabel\`, \`plt.ylim\` → \`ax.set_ylim\`.

In this app, figures appear under the cell automatically (\`plt.show()\` is optional). In Jupyter they also appear inline; in a .py script you need \`plt.show()\`.

## A line chart for a trend

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.ticker as mtick

enc = pd.read_csv('encounters.csv')
enc['encounter_date'] = pd.to_datetime(enc['encounter_date'])
# resample = "GROUP BY month" on a datetime column ('MS' = month start)
monthly = enc.resample('MS', on='encounter_date')['total_charge'].sum()

fig, ax = plt.subplots(figsize=(9, 3.5))
ax.plot(monthly.index, monthly.values, marker='o', linewidth=1.5)
ax.set_title('Billed charges per month, 2024–2025')
ax.set_xlabel('Month')
ax.set_ylabel('Total billed')
ax.yaxis.set_major_formatter(mtick.StrMethodFormatter('\${x:,.0f}'))   # 600000 → $600,000
ax.set_ylim(bottom=0)
ax.grid(axis='y', alpha=0.3)
plt.show()
\`\`\`

Because the x values are real dates, matplotlib spaces and labels them sensibly. With text months ('2024-01') it also works, as long as they're sorted, but you'd need to rotate the 24 labels (\`ax.tick_params(axis='x', labelrotation=90)\`).

## Choosing the chart (same rules as the Power BI lessons)

| Question | Chart | matplotlib |
|---|---|---|
| How does it change over time? | line | \`ax.plot\` |
| Which category is biggest? | bar, **sorted**; horizontal if labels are long | \`ax.bar\`, \`ax.barh\` |
| What does the distribution look like? | histogram (or box plot) | \`ax.hist\` |
| Do two numbers move together? | scatter | \`ax.scatter\` |
| Part of a whole, few parts | stacked bar (pie only for 2–3 slices) | \`ax.bar(..., bottom=...)\` |

Rules that carry over: bars **start at zero**, sort categories by value unless they have a natural order, one highlight color instead of a rainbow, and a title that states the takeaway when the chart is for others ("Travel is 49% of card spend" beats "Spend by category").

## Sorted horizontal bars with labels and a highlight

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt

enc = pd.read_csv('encounters.csv')
avg = enc.groupby('diagnosis')['total_charge'].mean().sort_values()   # ascending → biggest ends on top

colors = ['#C44E52' if d == 'Heart failure' else '#B0B7C3' for d in avg.index]
fig, ax = plt.subplots(figsize=(7, 4))
bars = ax.barh(avg.index, avg.values, color=colors)
ax.bar_label(bars, labels=[f'\${v:,.0f}' for v in avg.values], padding=3, fontsize=8)
ax.set_title('Average charge per encounter by diagnosis')
ax.set_xlabel('Average total charge')
ax.spines[['top', 'right']].set_visible(False)
plt.show()
\`\`\`

\`barh\` draws the first value at the **bottom**, so sort ascending to put the largest bar on top. \`ax.bar_label\` writes values on the bars, which often lets you drop the axis entirely.

## Distributions and relationships side by side: subplots

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt

enc = pd.read_csv('encounters.csv')
inpatient = enc[enc['encounter_type'] == 'Inpatient']

fig, axes = plt.subplots(1, 2, figsize=(10, 3.8), layout='constrained')   # axes is an array of 2 Axes
axes[0].hist(inpatient['total_charge'], bins=30, color='#4C72B0', edgecolor='white')
axes[0].set_title('Inpatient charges are right-skewed')
axes[0].set_xlabel('Total charge ($)')
axes[0].set_ylabel('Stays')

paid = enc.dropna(subset=['paid_amount'])
axes[1].scatter(paid['total_charge'], paid['paid_amount'], s=6, alpha=0.3)
axes[1].set_title('Paid vs billed (paid claims)')
axes[1].set_xlabel('Total charge ($)')
axes[1].set_ylabel('Paid ($)')
fig.suptitle('Encounters, 2024–2025')
plt.show()
\`\`\`

- \`plt.subplots(1, 2)\` returns **(figure, array of Axes)**. For a grid, \`plt.subplots(2, 2)\` gives a 2×2 array: \`axes[0, 1]\`, or loop over \`axes.flat\`.
- \`layout='constrained'\` (or \`fig.tight_layout()\`) stops titles and labels from overlapping.
- \`alpha\` (transparency) and a small marker size \`s\` make ~2,800 overlapping points readable. You can already see the fan shape that the regression lessons called heteroscedasticity.

## Percent axes and annotations

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.ticker as mtick

users = pd.read_csv('users.csv')
events = pd.read_csv('events.csv')
upgraders = events.loc[events['event_name'] == 'upgrade', 'user_id'].unique()
users['upgraded'] = users['user_id'].isin(upgraders).astype(int)
users['cohort'] = pd.to_datetime(users['signup_date']).dt.to_period('M').dt.to_timestamp()
rate = users.groupby('cohort')['upgraded'].mean()          # mean of a 0/1 column = a rate

fig, ax = plt.subplots(figsize=(9, 3.5))
ax.plot(rate.index, rate.values, marker='o')
ax.yaxis.set_major_formatter(mtick.PercentFormatter(xmax=1.0))   # 0.2 → 20%
ax.set_ylim(0, 0.3)
best = rate.idxmax()
ax.annotate(f'Peak: {rate.max():.1%}', xy=(best, rate.max()), xytext=(best, 0.28),
            ha='center', arrowprops=dict(arrowstyle='->'))
ax.set_title('Share of each signup cohort that upgraded to paid')
ax.set_ylabel('Upgrade rate')
plt.show()
rate.round(3).tail(3)
\`\`\`

- \`PercentFormatter(xmax=1.0)\` is for **fractions** (0.2 → 20%). The default \`xmax=100\` assumes the data are already percentages, so 0.2 would show as "0.2%". A classic bug.
- \`ax.annotate(text, xy=point, xytext=label_position, arrowprops=...)\` labels the one point you want the reader to see. \`ax.axhline(y, linestyle='--')\` adds a target or average line.
- Money: \`StrMethodFormatter('\${x:,.0f}')\`; thousands as "$50K": \`FuncFormatter(lambda x, pos: f'\${x/1000:.0f}K')\`.

## pandas .plot shortcuts

DataFrames and Series have a \`.plot\` method that calls matplotlib for you and **returns the Axes**, so you can keep formatting with the OO API:

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt

enc = pd.read_csv('encounters.csv')
enc['month'] = pd.to_datetime(enc['encounter_date']).dt.to_period('M').dt.to_timestamp()
# PivotTable: rows = month, columns = encounter type, values = count
by_type = enc.pivot_table(index='month', columns='encounter_type', values='encounter_id', aggfunc='count')

ax = by_type.plot(figsize=(9, 3.5), title='Encounters per month by type')   # one line per column
ax.set_ylabel('Encounters')
ax.set_xlabel('')
ax.legend(title='', ncols=4, loc='upper center', bbox_to_anchor=(0.5, -0.12))
by_type.head(3)
\`\`\`

- \`df.plot()\` draws one line per column (wide data); \`s.plot.bar()\`, \`s.plot.barh()\`, \`s.plot.hist(bins=30)\`, \`df.plot.scatter(x=..., y=...)\` cover the rest.
- Pass \`ax=ax\` to draw into an Axes you created (e.g. one panel of a subplot grid).
- Great for exploring. For a chart someone else will read, finish it with \`ax.set_...\` calls.

## Saving figures

\`\`\`pyrun
import os
import pandas as pd
import matplotlib.pyplot as plt

tx = pd.read_csv('transactions.csv')
fraud = tx.groupby('category')['is_fraud'].sum().sort_values()

fig, ax = plt.subplots(figsize=(6, 3.5))
fraud.plot.barh(ax=ax, color='#4C72B0', title='Confirmed fraud transactions by category')
ax.set_xlabel('Fraud transactions')
fig.savefig('fraud_by_category.png', dpi=200, bbox_inches='tight')   # PNG for slides and README files
print(os.path.exists('fraud_by_category.png'), os.path.getsize('fraud_by_category.png') // 1024, 'KB')
\`\`\`

- \`dpi=200\` gives a crisp image for slides; \`bbox_inches='tight'\` trims empty margins. Save as **.svg** or **.pdf** for vector output.
- Call \`savefig\` **before** \`plt.show()\` in scripts: after \`show()\` the figure may be closed and you'd save a blank image.
- In a portfolio repo, save charts to an \`images/\` folder and embed them in the README (lesson py-22).

## Common mistakes

- Mixing \`plt.\` and \`ax.\` calls on a multi-chart figure: \`plt.title\` goes to whichever Axes is "current", often the last one.
- Calling \`axes.set_title\` on the **array** returned by \`plt.subplots(2, 2)\`: AttributeError. Index it first: \`axes[0, 0]\`.
- Unsorted bars, bars that don't start at 0, and dual y-axes that invite fake correlations.
- Plotting text dates that aren't sorted, or unparsed dates like "1/10/2024" that sort alphabetically.
- Forgetting units: always label axes with $, %, days, or counts.

> **Interview tip:** In a take-home or live screen, label everything (title, axes with units, legend) and put the conclusion in the title. Interviewers read "Readmissions are flat across payers" faster than "Chart 3". If asked "why a line and not bars?", answer: "time is continuous and the question is about the trend."

> **On the job:**
> - **Healthcare:** monthly volumes and charges by service line, length-of-stay histograms, payer mix bars for revenue-cycle teams.
> - **Finance:** spend by category (sorted barh), fraud counts over time with an annotated incident, balance distributions.
> - **Product:** cohort conversion lines with percent axes, funnel bars, feature-adoption small multiples.

> **AI in practice:** AI assistants write plotting code quickly but often mix pyplot and OO calls, use \`PercentFormatter()\` on fractions, forget to sort bars, or plot a different column than the title claims. Before you paste an AI chart into a report, check: does the y-axis unit match the data (fraction vs percent)? Do the bar values match a \`groupby\` you ran yourself? Do bars start at 0?
`,
    resources: [
      mplDocs,
      kaggleViz,
      yt('matplotlib tutorial object oriented fig ax subplots', 'matplotlib fig/ax and subplots'),
    ],
    practice: [
      {
        id: 'py-17-p1', type: 'python', concept: 'line-chart',
        prompt: 'Plot the **number of encounters per month** (24 months) as a **line chart** with one line. Set the title to exactly `Encounters per month` and give the y-axis a label. (Graded by inspecting your figure: one line, 24 points that add up to 3,000 encounters, the title, a y label.)',
        starter: `import pandas as pd
import matplotlib.pyplot as plt

enc = pd.read_csv('encounters.csv')
enc['month'] = enc['encounter_date'].str[:7]   # 'YYYY-MM' text sorts correctly

# count encounters per month, then draw a line chart with fig, ax = plt.subplots()
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt

enc = pd.read_csv('encounters.csv')
enc['month'] = enc['encounter_date'].str[:7]
counts = enc.groupby('month').size()

fig, ax = plt.subplots(figsize=(9, 3.5))
ax.plot(counts.index, counts.values, marker='o')
ax.set_title('Encounters per month')
ax.set_ylabel('Encounters')
ax.tick_params(axis='x', labelrotation=90)`,
        resultVar: '',
        check: FIG + `lines = ax.get_lines()
assert len(lines) == 1, f"Expected exactly 1 line, found {len(lines)}."
y = lines[0].get_ydata()
assert len(y) == 24, f"Plot one point per month: expected 24 points, found {len(y)}."
assert abs(sum(float(v) for v in y) - 3000) < 1e-6, "The monthly counts should add up to 3,000 encounters."
assert ax.get_title().strip().lower() == 'encounters per month', "Set the title to 'Encounters per month' (ax.set_title)."
assert ax.get_ylabel().strip() != '', "Label the y-axis (ax.set_ylabel)."`,
        hint: '`counts = enc.groupby(\'month\').size()`, then `fig, ax = plt.subplots()`, `ax.plot(counts.index, counts.values)`, `ax.set_title(...)`, `ax.set_ylabel(...)`.',
        explanation: '`groupby(\'month\').size()` is `SELECT month, COUNT(*) … GROUP BY month`. The OO calls (`ax.plot`, `ax.set_title`, `ax.set_ylabel`) keep everything attached to the one Axes you created. Volumes hover around 125 a month with no clear trend.',
      },
      {
        id: 'py-17-p2', type: 'python', concept: 'bar-chart',
        prompt: 'Card spend by category: from `transactions`, drop `Deposit`, turn `amount` into positive spend (`-amount`), and total it by `category`. Draw a **horizontal bar chart** (7 bars) **sorted so the largest category is at the top**, with an x-axis label. (Graded on your figure: 7 bars, ascending from bottom to top, the largest equal to total Travel spend, an x label.)',
        starter: `import pandas as pd
import matplotlib.pyplot as plt

tx = pd.read_csv('transactions.csv')
# spend by category (positive numbers), sorted, then ax.barh(...)
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt

tx = pd.read_csv('transactions.csv')
spend = tx[tx['category'] != 'Deposit'].assign(spend=lambda d: -d['amount'])
by_cat = spend.groupby('category')['spend'].sum().sort_values()

fig, ax = plt.subplots(figsize=(7, 4))
ax.barh(by_cat.index, by_cat.values)
ax.set_title('Card spend by category, 2024–2025')
ax.set_xlabel('Total spend ($)')`,
        resultVar: '',
        check: FIG + `w = [float(p.get_width()) for p in ax.patches]
assert len(w) == 7, f"Expected 7 bars (one per spend category), found {len(w)}."
assert all(x > 0 for x in w), "Spend should be positive: use -amount."
assert w == sorted(w), "Sort the bars so the largest is at the top (barh draws the first value at the bottom: sort ascending)."
assert abs(max(w) - 615188.79) < 1, f"The largest bar should be total Travel spend (about $615,189); got {max(w):,.2f}."
assert ax.get_xlabel().strip() != '', "Label the x-axis (ax.set_xlabel)."`,
        hint: '`tx[tx[\'category\'] != \'Deposit\']`, then `.groupby(\'category\')[...].sum().sort_values()` (ascending). `ax.barh(s.index, s.values)` puts the first (smallest) value at the bottom.',
        explanation: 'Travel is about $615K of $1.25M total spend (49%), more than the next three categories combined. Sorting ascending before `barh` puts the biggest bar on top, which is how readers scan a ranking.',
      },
      {
        id: 'py-17-p3', type: 'python', concept: 'percent-axis',
        prompt: 'For each `acquisition_channel` in `users`, compute the **upgrade rate**: the share (0–1, unrounded) of users who have at least one `upgrade` event. Store it in `result` as a Series indexed by channel. Then draw a **bar chart** of it with the **y-axis formatted as percentages** (e.g. 20%).',
        starter: `import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.ticker as mtick

users = pd.read_csv('users.csv')
events = pd.read_csv('events.csv')

result = None  # your code here
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.ticker as mtick

users = pd.read_csv('users.csv')
events = pd.read_csv('events.csv')
upgraders = events.loc[events['event_name'] == 'upgrade', 'user_id'].unique()
users['upgraded'] = users['user_id'].isin(upgraders).astype(int)
result = users.groupby('acquisition_channel')['upgraded'].mean().sort_values(ascending=False)

fig, ax = plt.subplots()
ax.bar(result.index, result.values)
ax.yaxis.set_major_formatter(mtick.PercentFormatter(xmax=1.0))
ax.set_title('Upgrade rate by acquisition channel')`,
        check: FIG + `assert len(ax.patches) == 5, f"Expected 5 bars (one per channel), found {len(ax.patches)}."
label = str(ax.yaxis.get_major_formatter()(0.2, 0))
assert '%' in label, "Format the y-axis as percentages, e.g. ax.yaxis.set_major_formatter(mtick.PercentFormatter(xmax=1.0))."
assert '20' in label, f"0.2 should display as 20%, but your axis shows {label!r}. Use PercentFormatter(xmax=1.0) for fractions."`,
        hint: 'Flag upgraders with `isin`, then `groupby(\'acquisition_channel\')[\'upgraded\'].mean()`. For the axis: `ax.yaxis.set_major_formatter(mtick.PercentFormatter(xmax=1.0))`.',
        explanation: 'Referral (26.0%) and Email (23.0%) users upgrade most, Paid Search least (15.8%). `PercentFormatter(xmax=1.0)` tells matplotlib the data are fractions. With the default `xmax=100`, 0.2 would show as 0.2%.',
      },
      {
        id: 'py-17-p4', type: 'python', concept: 'subplots',
        prompt: 'Make **one figure with two panels side by side** (`plt.subplots(1, 2)`): left, a **histogram** of `length_of_stay` for Inpatient encounters; right, a **scatter** of `total_charge` (x) vs `paid_amount` (y). Give the figure an overall title with `fig.suptitle(...)`.',
        starter: `import pandas as pd
import matplotlib.pyplot as plt

enc = pd.read_csv('encounters.csv')
# fig, axes = plt.subplots(1, 2, figsize=(10, 4))
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt

enc = pd.read_csv('encounters.csv')
fig, axes = plt.subplots(1, 2, figsize=(10, 4), layout='constrained')
axes[0].hist(enc.loc[enc['encounter_type'] == 'Inpatient', 'length_of_stay'], bins=15)
axes[0].set_title('Inpatient length of stay')
axes[0].set_xlabel('Days')
axes[1].scatter(enc['total_charge'], enc['paid_amount'], s=5, alpha=0.3)
axes[1].set_title('Paid vs billed')
axes[1].set_xlabel('Total charge ($)')
axes[1].set_ylabel('Paid ($)')
fig.suptitle('Encounter overview')`,
        resultVar: '',
        check: FIG + `assert len(fig.axes) == 2, f"Expected 2 panels, found {len(fig.axes)}."
left, right = fig.axes
assert len(left.patches) > 1, "The left panel should be a histogram (axes[0].hist(...))."
assert len(right.collections) > 0, "The right panel should be a scatter plot (axes[1].scatter(...))."
assert fig.get_suptitle().strip() != '', "Add an overall title with fig.suptitle(...)."`,
        hint: '`fig, axes = plt.subplots(1, 2)` returns two Axes: `axes[0].hist(...)` and `axes[1].scatter(x, y)`. Then `fig.suptitle(\'...\')`.',
        explanation: 'Index the Axes array to target each panel. Rows with a missing `paid_amount` (pending claims) are simply not drawn by `scatter`. `layout=\'constrained\'` keeps the titles from colliding.',
      },
      {
        id: 'py-17-p5', type: 'python', concept: 'annotate-save',
        prompt: 'Plot the **number of confirmed fraud transactions per month** (`is_fraud` summed by `txn_date` month) as a line, **annotate the peak month** with `ax.annotate(...)`, and **save** the figure as `fraud_by_month.png`.',
        starter: `import pandas as pd
import matplotlib.pyplot as plt

tx = pd.read_csv('transactions.csv')
tx['month'] = tx['txn_date'].str[:7]
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt

tx = pd.read_csv('transactions.csv')
tx['month'] = tx['txn_date'].str[:7]
fraud = tx.groupby('month')['is_fraud'].sum()

fig, ax = plt.subplots(figsize=(9, 3.5))
ax.plot(fraud.index, fraud.values, marker='o')
peak = fraud.idxmax()
ax.annotate(f'Peak: {fraud.max()} cases', xy=(peak, fraud.max()), xytext=(peak, fraud.max() + 1),
            ha='center', arrowprops=dict(arrowstyle='->'))
ax.set_title('Confirmed fraud transactions per month')
ax.tick_params(axis='x', labelrotation=90)
fig.savefig('fraud_by_month.png', dpi=150, bbox_inches='tight')`,
        resultVar: '',
        check: FIG + `import os
lines = ax.get_lines()
assert len(lines) >= 1, "Draw the monthly fraud counts as a line (ax.plot)."
assert abs(sum(float(v) for v in lines[0].get_ydata()) - 62) < 1e-6, "The monthly fraud counts should add up to 62 confirmed fraud transactions."
assert len(ax.texts) >= 1, "Annotate the peak month with ax.annotate(...)."
assert os.path.exists('fraud_by_month.png'), "Save the figure with fig.savefig('fraud_by_month.png')."`,
        hint: '`fraud = tx.groupby(\'month\')[\'is_fraud\'].sum()`; `peak = fraud.idxmax()`; `ax.annotate(\'Peak\', xy=(peak, fraud.max()), xytext=..., arrowprops=dict(arrowstyle=\'->\'))`; `fig.savefig(\'fraud_by_month.png\')`.',
        explanation: '`idxmax()` returns the label (month) of the largest value, which is exactly the `xy` position for the annotation. Saving with `fig.savefig` (not after `plt.show()`) guarantees the file contains the chart.',
      },
    ],
    quiz: [
      {
        id: 'py-17-q1', type: 'mcq', concept: 'chart-choice',
        prompt: 'A finance manager asks: "Has our monthly card spend been rising over the last two years?" Which chart answers this best?',
        choices: ['A line chart of total spend by month', 'A pie chart of spend by month', 'A histogram of individual transaction amounts', 'A scatter plot of amount vs merchant'],
        answer: 0,
        explanation: 'A trend over time is a line chart. A 24-slice pie hides the order of months; a histogram shows the distribution of single transactions, not change over time; a scatter vs merchant answers a different question.',
      },
      {
        id: 'py-17-q2', type: 'mcq', concept: 'oo-api',
        prompt: 'What happens here?\n\n```python\nfig, axes = plt.subplots(2, 2)\naxes.set_title(\'Charges\')\n```',
        choices: [
          'AttributeError: `axes` is a 2×2 NumPy array of Axes, not one Axes',
          'All four charts get the title "Charges"',
          'Only the first chart gets the title',
          'The figure gets an overall title',
        ],
        answer: 0,
        explanation: '`plt.subplots(2, 2)` returns an array of Axes. Use `axes[0, 0].set_title(...)`, loop over `axes.flat`, or `fig.suptitle(...)` for an overall title.',
      },
      {
        id: 'py-17-q3', type: 'python', concept: 'bar-chart',
        prompt: 'Draw a **vertical bar chart** of the number of encounters by `encounter_type`, **sorted from most to least**, with the title `Encounters by type`. (Graded on your figure: 4 bars in descending order summing to 3,000, and the title.)',
        starter: `import pandas as pd
import matplotlib.pyplot as plt

enc = pd.read_csv('encounters.csv')
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt

enc = pd.read_csv('encounters.csv')
counts = enc['encounter_type'].value_counts()   # already sorted descending
fig, ax = plt.subplots()
ax.bar(counts.index, counts.values)
ax.set_title('Encounters by type')
ax.set_ylabel('Encounters')`,
        resultVar: '',
        check: FIG + `h = [float(p.get_height()) for p in ax.patches]
assert len(h) == 4, f"Expected 4 bars, found {len(h)}."
assert abs(sum(h) - 3000) < 1e-6, "The bars should add up to 3,000 encounters."
assert h == sorted(h, reverse=True), "Sort the bars from most to least."
assert ax.get_title().strip().lower() == 'encounters by type', "Set the title to 'Encounters by type'."`,
        explanation: '`value_counts()` returns counts sorted descending, ready for a ranked bar chart: Outpatient 1,656, Emergency 544, Telehealth 436, Inpatient 364. `counts.plot.bar(title=...)` would work too.',
      },
      {
        id: 'py-17-q4', type: 'mcq', concept: 'chart-integrity',
        prompt: 'Why should a bar chart\'s value axis start at zero, while a line chart\'s may not?',
        choices: [
          'Readers compare bar **lengths**; cutting the axis exaggerates differences. Lines encode change through position and slope, so zooming in can be fine if labeled',
          'matplotlib cannot draw bars that start above zero',
          'Line charts must always start at zero too',
          'It only matters for horizontal bars',
        ],
        answer: 0,
        explanation: 'On an axis starting at 85, a bar of 100 (drawn 15 units long) looks 3× a bar of 90 (5 units long), although 100 is only 11% more than 90. Lines show change; a zoomed y-axis is acceptable when labeled. matplotlib can draw truncated bars (that\'s the danger), and the rule applies to both orientations.',
      },
      {
        id: 'py-17-q5', type: 'python', concept: 'plot-data-prep',
        prompt: 'Prepare data for a multi-line chart: from `users`, count signups by month (`signup_date` as `YYYY-MM` text) and `device`, shaped **wide**: one row per month (index = month), one column per device (Android, Web, iOS). Store it in `result`, then plot it with one line per device.',
        starter: `import pandas as pd
import matplotlib.pyplot as plt

users = pd.read_csv('users.csv')
users['month'] = users['signup_date'].str[:7]

result = None  # your code here
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt

users = pd.read_csv('users.csv')
users['month'] = users['signup_date'].str[:7]
result = users.pivot_table(index='month', columns='device', values='user_id', aggfunc='count')
ax = result.plot(title='Signups per month by device')`,
        check: FIG + `assert len(ax.get_lines()) == 3, f"Expected one line per device (3), found {len(ax.get_lines())}."`,
        explanation: 'Wide data (a PivotTable) is what `df.plot()` wants: each column becomes a line. `pd.crosstab(users[\'month\'], users[\'device\'])` gives the same table. iOS leads every month.',
      },
      {
        id: 'py-17-q6', type: 'mcq', concept: 'percent-axis',
        prompt: 'Your y values are upgrade rates stored as fractions (0.25 = 25%). You write `ax.yaxis.set_major_formatter(mtick.PercentFormatter())`. What does the tick at 0.25 show?',
        choices: ['About 0.25% (a label like "0.250%"): 100 times too small', '25%', '2500%', '0.25 (no % sign)'],
        answer: 0,
        explanation: '`PercentFormatter()` defaults to `xmax=100`, meaning "the data are already percentages", so 0.25 is labeled as a quarter of one percent ("0.250%"; the number of decimals adapts to the axis range). For fractions use `PercentFormatter(xmax=1.0)`, or format strings like `\'{x:.0%}\'`.',
      },
      {
        id: 'py-17-q7', type: 'multi', concept: 'chart-integrity',
        prompt: 'Which of these are chart **mistakes** to avoid in an analysis you share? (Select all that apply.)',
        choices: [
          'A pie chart with 10 diagnosis slices',
          'A bar chart of fraud counts with the y-axis starting at 40',
          'Two unrelated metrics on a dual y-axis, scaled so they appear to move together',
          'A sorted horizontal bar chart with long category names',
          'A title that states the takeaway, like "Travel drives half of card spend"',
        ],
        answers: [0, 1, 2],
        explanation: 'Many-slice pies, truncated bar axes and dual axes mislead. Sorted horizontal bars for long labels and takeaway titles are good practice (they came up in the Power BI storytelling lessons too).',
      },
      {
        id: 'py-17-q8', type: 'mcq', concept: 'pandas-plot',
        prompt: 'What does `ax = monthly.plot(title=\'Charges\')` give you, for a pandas Series `monthly`?',
        choices: [
          'A matplotlib Axes, so you can keep customizing with ax.set_ylabel, ax.yaxis.set_major_formatter, etc.',
          'A PNG image',
          'A new DataFrame',
          'None: pandas plots cannot be customized',
        ],
        answer: 0,
        explanation: 'pandas `.plot` is a thin wrapper around matplotlib and returns the Axes it drew on. Use `ax.figure.savefig(...)` to save it, or pass `ax=` to draw into an existing subplot.',
      },
    ],
    takeaways: [
      'Use the OO API: fig, ax = plt.subplots(), then ax.plot / ax.bar / ax.set_title. plt.subplots(r, c) returns an array of Axes.',
      'Match chart to question: line = trend, sorted bar = ranking, histogram = distribution, scatter = relationship.',
      'Format units: StrMethodFormatter(\'${x:,.0f}\') for money, PercentFormatter(xmax=1.0) for fractions; annotate the one point that matters.',
      'pandas .plot returns an Axes; fig.savefig(path, dpi=200, bbox_inches=\'tight\') before plt.show().',
    ],
    tips: [
      'Keep a personal "chart snippets" file (money axis, percent axis, sorted barh, annotation) and reuse it in every notebook.',
      'For a shared chart, write the title last: make it the sentence you want the reader to remember.',
    ],
    reflection: 'Explain the difference between a matplotlib Figure and an Axes, and why the object-oriented style is safer than plt.title/plt.xlabel when a figure has several charts.',
  },
  // ------------------------------------------------------------------
  {
    id: 'py-18',
    title: 'Statistical plots with seaborn',
    minutes: 60,
    objectives: [
      'Plot distributions by group with histplot, kdeplot, boxplot and violinplot',
      'Read a seaborn barplot error bar and choose errorbar="ci", "se" or "sd"',
      'Show relationships with scatterplot/regplot and a correlation or crosstab heatmap',
      'Build small multiples with relplot/catplot and decide when to use seaborn vs matplotlib',
    ],
    body: `
## seaborn = matplotlib + statistics + tidy data

seaborn sits on top of matplotlib. You give it a **DataFrame** and **column names**; it groups, aggregates, computes confidence intervals, picks colors and builds the legend:

\`\`\`python
sns.barplot(data=df, x='insurance_type', y='total_charge')   # groups and averages for you
\`\`\`

It expects **long (tidy) data**: one row per observation, one column per variable. That's how our CSV files already look. If you have a wide table (one column per month), reshape with \`df.melt(...)\` first (the opposite of a PivotTable).

Two families of functions:

| Axes-level (draw on one Axes, accept \`ax=\`) | Figure-level (make their own figure, can facet) |
|---|---|
| \`histplot\`, \`kdeplot\`, \`ecdfplot\` | \`displot\` |
| \`scatterplot\`, \`lineplot\` | \`relplot\` |
| \`boxplot\`, \`violinplot\`, \`barplot\`, \`countplot\`, \`stripplot\` | \`catplot\` |
| \`regplot\` | \`lmplot\` |

Axes-level functions return a matplotlib **Axes**, so everything from the last lesson still works (\`ax.set_title\`, formatters). Figure-level functions return a **FacetGrid**.

## Distributions by group

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

sns.set_theme(style='whitegrid')
enc = pd.read_csv('encounters.csv')
sub = enc[enc['encounter_type'].isin(['Emergency', 'Inpatient', 'Outpatient'])]

fig, axes = plt.subplots(1, 2, figsize=(11, 3.8), layout='constrained')
sns.histplot(data=sub, x='total_charge', hue='encounter_type', log_scale=True,
             element='step', stat='density', common_norm=False, ax=axes[0])
axes[0].set_title('Charge distribution by type (log scale)')
sns.kdeplot(data=sub, x='total_charge', hue='encounter_type', log_scale=True, common_norm=False, ax=axes[1])
axes[1].set_title('Same data as smooth density curves')
plt.show()
\`\`\`

- \`hue=\` splits by a column and adds a legend. \`stat='density'\` + \`common_norm=False\` makes each group's area sum to 1, so a big group (Outpatient, 1,656 rows) doesn't dwarf a small one (Inpatient, 364).
- \`log_scale=True\`: money is right-skewed; a log axis shows the shape of each group instead of one tall bar near zero.
- **KDE** is a smoothed histogram. Nice for comparing shapes, but it can draw density where no data exist (e.g. below $0). Use \`cut=0\` or stick to histograms when that matters.

## Box and violin plots: compare many groups at once

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
paid = enc.merge(pat[['patient_id', 'insurance_type']], on='patient_id').dropna(subset=['paid_amount', 'insurance_type'])
paid['collection_rate'] = paid['paid_amount'] / paid['total_charge']
order = paid.groupby('insurance_type')['collection_rate'].median().sort_values(ascending=False).index

fig, axes = plt.subplots(1, 2, figsize=(11, 3.8), layout='constrained')
sns.boxplot(data=paid, x='insurance_type', y='collection_rate', order=order, ax=axes[0])
axes[0].set_title('Share of the bill collected, by payer')
sns.violinplot(data=paid, x='insurance_type', y='collection_rate', order=order, cut=0, inner='quartile', ax=axes[1])
axes[1].set_title('Same, as violins')
plt.show()
paid.groupby('insurance_type')['collection_rate'].median().round(3)
\`\`\`

- **Box plot:** the box is the IQR (Q1 to Q3), the line is the median, whiskers reach the farthest points within 1.5 × IQR of the box, dots beyond are outliers (the same rule as the descriptive-stats lesson).
- **Violin:** a mirrored KDE. It shows bimodality that a box hides. \`cut=0\` stops it at the data's min and max.
- \`order=\` sorts the categories (seaborn otherwise uses order of appearance).

Commercial plans pay about 82% of the bill, Self-pay about 35%: the interaction story from the regression lessons, visible in one chart.

## Bar plots with confidence intervals: what is the error bar?

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat[['patient_id', 'insurance_type']], on='patient_id')

fig, axes = plt.subplots(1, 2, figsize=(11, 3.8), layout='constrained', sharey=True)
sns.barplot(data=df, x='insurance_type', y='total_charge', errorbar=('ci', 95), seed=0, ax=axes[0])
axes[0].set_title('Mean charge, 95% CI (bootstrap)')
sns.barplot(data=df, x='insurance_type', y='total_charge', errorbar='sd', ax=axes[1])
axes[1].set_title('Mean charge, ± 1 standard deviation')
plt.show()
\`\`\`

\`sns.barplot\` draws the **mean** of each group (change with \`estimator='median'\`), and the black line is, by default, a **95% confidence interval for that mean computed by bootstrapping** (1,000 resamples; \`seed=\` makes it reproducible). Other options:

| \`errorbar=\` | Shows | Answers |
|---|---|---|
| \`('ci', 95)\` (default) | uncertainty of the **mean** | "How precisely do we know the average?" |
| \`'se'\` | ± 1 standard error | same idea, narrower (≈ 68%) |
| \`'sd'\` | ± 1 standard deviation | "How spread out are individual encounters?" |
| \`('pi', 50)\` | middle 50% of values | spread, without assuming symmetry |

Always say which one you used: an SD bar is ~√n times wider than an SE bar, so readers can draw opposite conclusions. And don't test significance by eye: CIs that **overlap a little can still differ significantly**, and the right comparison is the CI of the **difference** (stats track). Commercial vs Medicaid here: overlapping bars, and the Welch test gave p ≈ 0.19.

## Relationships: scatterplot, regplot, heatmap

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat[['patient_id', 'insurance_type']], on='patient_id').dropna(subset=['paid_amount'])

fig, axes = plt.subplots(1, 2, figsize=(11, 4), layout='constrained')
sns.scatterplot(data=df, x='total_charge', y='paid_amount', hue='insurance_type', s=10, alpha=0.5, ax=axes[0])
axes[0].set_title('Each payer has its own slope')
sns.regplot(data=df, x='total_charge', y='paid_amount', scatter_kws={'s': 5, 'alpha': 0.2},
            line_kws={'color': 'black'}, ax=axes[1])
axes[1].set_title('One least-squares line (with 95% CI band)')
plt.show()
\`\`\`

\`regplot\` fits the simple regression from the stats track (paid ≈ −47 + 0.689 × charge) and shades its CI. The left panel shows why one line isn't enough: color by payer and the fan splits into four lines (the interaction model, py-19).

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
corr = enc[['total_charge', 'paid_amount', 'length_of_stay', 'readmitted_30d']].corr()

inp = enc[enc['encounter_type'] == 'Inpatient'].merge(pat[['patient_id', 'insurance_type', 'sex']], on='patient_id')
readmit = inp.pivot_table(index='insurance_type', columns='sex', values='readmitted_30d', aggfunc='mean')

fig, axes = plt.subplots(1, 2, figsize=(11, 4), layout='constrained')
sns.heatmap(corr, annot=True, fmt='.2f', cmap='vlag', vmin=-1, vmax=1, center=0, ax=axes[0])
axes[0].set_title('Correlation matrix')
sns.heatmap(readmit, annot=True, fmt='.1%', cmap='Blues', ax=axes[1])
axes[1].set_title('30-day readmission rate, inpatient stays')
plt.show()
readmit.round(3)
\`\`\`

- A **correlation matrix** needs a **diverging** colormap centered at 0 with \`vmin=-1, vmax=1\`; otherwise a weak 0.1 can look as dark as a strong 0.9.
- A **rate table** (PivotTable of means) uses a **sequential** colormap. \`fmt='.1%'\` formats fractions as percentages.
- Small cells make noisy rates: 45 Self-pay stays split by sex leaves 21–24 per cell. Show counts next to rates when you present this.

## Counts and small multiples

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

users = pd.read_csv('users.csv')
users['month'] = pd.to_datetime(users['signup_date']).dt.month
monthly = users.groupby(['month', 'acquisition_channel']).size().reset_index(name='signups')   # long format

g = sns.relplot(data=monthly, x='month', y='signups', col='acquisition_channel', col_wrap=5,
                kind='line', marker='o', height=2.4, aspect=1)
g.set_titles('{col_name}')
g.set_axis_labels('Signup month (2025)', 'Signups')
g.figure.suptitle('Monthly signups by channel', y=1.05)
plt.show()

fig, ax = plt.subplots(figsize=(6, 3))   # a new figure, or countplot would draw on the last panel
sns.countplot(data=users, y='acquisition_channel', order=users['acquisition_channel'].value_counts().index, ax=ax)
ax.set_title('Users by acquisition channel')
plt.show()
\`\`\`

- **Small multiples** (\`col=\`, \`row=\`, \`col_wrap=\`) give each group its own panel with shared axes, much easier to read than five tangled lines on one chart. Power BI calls this the same thing.
- \`countplot\` = \`value_counts\` + bar chart in one call. \`order=...value_counts().index\` sorts it.
- \`catplot(kind='box' | 'bar' | 'violin' | 'strip', col=...)\` does the same faceting for category charts.

## seaborn or matplotlib?

- **seaborn** for exploring and statistical summaries: grouping, hue, CIs, distributions, facets, in one line on a tidy DataFrame.
- **matplotlib** for precise control: custom annotations, unusual layouts, exact styling for a slide.
- In practice you use both: draw with seaborn (\`ax=ax\`), finish with matplotlib (\`ax.set_title\`, formatters, \`ax.annotate\`).
- \`sns.set_theme(style='whitegrid')\` changes the look of all later plots; \`palette='colorblind'\` is a safe default for colors.

## Common mistakes

- Passing \`ax=\` to a figure-level function (\`relplot\`, \`displot\`, \`catplot\`): they make their own figure. Use \`g.set_titles\`, \`g.set_axis_labels\`, \`g.figure.savefig\`.
- Presenting a barplot without saying what the error bar is.
- Comparing raw-count histograms of groups with very different sizes (use \`stat='density'\` or \`'percent'\` with \`common_norm=False\`).
- A sequential colormap on correlations (negative values disappear).

> **Interview tip:** "What does the error bar on this chart mean?" is a favorite product-analytics question. Answer precisely: "a 95% confidence interval for the mean, bootstrapped; it describes uncertainty in the average, not the spread of individual users. For spread I'd show the SD or a box plot."

> **On the job:**
> - **Healthcare:** box plots of length of stay by service line; readmission-rate heatmaps (payer × unit) with counts; violin plots of wait times.
> - **Finance:** distribution of transaction amounts by category (log scale) to set fraud thresholds; correlation heatmaps of risk factors.
> - **Product:** barplots of conversion by variant with CIs; small multiples of signups by channel; ECDF of session counts.

> **AI in practice:** Ask an assistant for "a seaborn chart of X by Y" and it will usually work, but check the defaults it silently accepted: the barplot estimator (mean) and error bar (bootstrap CI), \`common_norm\` on histograms, and the colormap on correlations. Those defaults change the message.
`,
    resources: [
      snsDocs,
      kaggleViz,
      yt('seaborn tutorial histplot boxplot barplot heatmap', 'seaborn statistical plots'),
    ],
    practice: [
      {
        id: 'py-18-p1', type: 'python', concept: 'histplot-hue',
        prompt: 'With **`sns.histplot`**, compare the distribution of `total_charge` for **Emergency vs Inpatient** encounters: one chart, `hue=\'encounter_type\'`, **log-scaled x-axis**, and densities normalized within each group (`stat=\'density\', common_norm=False`). (Graded on the figure: legend with the two types, log x-axis.)',
        starter: `import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

enc = pd.read_csv('encounters.csv')
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

enc = pd.read_csv('encounters.csv')
sub = enc[enc['encounter_type'].isin(['Emergency', 'Inpatient'])]
ax = sns.histplot(data=sub, x='total_charge', hue='encounter_type', log_scale=True,
                  stat='density', common_norm=False, element='step')
ax.set_title('Charges: Emergency vs Inpatient')`,
        resultVar: '',
        check: FIG + `leg = ax.get_legend()
assert leg is not None, "Use hue='encounter_type' so seaborn adds a legend."
labels = sorted(t.get_text() for t in leg.get_texts())
assert labels == ['Emergency', 'Inpatient'], f"The legend should list Emergency and Inpatient only; found {labels}."
assert ax.get_xscale() == 'log', "Use a log-scaled x-axis (log_scale=True)."`,
        hint: 'Filter with `isin([\'Emergency\', \'Inpatient\'])`, then `sns.histplot(data=sub, x=\'total_charge\', hue=\'encounter_type\', log_scale=True, stat=\'density\', common_norm=False)`.',
        explanation: 'Inpatient stays sit clearly to the right (median ≈ $5,146 vs ≈ $2,365 for Emergency, with a long tail to $60K). Without `common_norm=False` the larger Emergency group (544 rows vs 364) would look taller simply because it has more rows.',
      },
      {
        id: 'py-18-p2', type: 'python', concept: 'boxplot',
        prompt: 'Join `encounters` to `patients` for `insurance_type`, keep paid claims with known insurance, and compute `collection_rate = paid_amount / total_charge`. Store the **median collection rate by `insurance_type`** in `result` (Series, unrounded). Then draw a **seaborn box plot** of `collection_rate` by `insurance_type`.',
        starter: `import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')

result = None  # your code here
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat[['patient_id', 'insurance_type']], on='patient_id').dropna(subset=['paid_amount', 'insurance_type'])
df['collection_rate'] = df['paid_amount'] / df['total_charge']
result = df.groupby('insurance_type')['collection_rate'].median()
ax = sns.boxplot(data=df, x='insurance_type', y='collection_rate', order=result.sort_values(ascending=False).index)
ax.set_title('Collection rate by payer')`,
        check: FIG + `ticks = {t.get_text() for t in ax.get_xticklabels()} | {t.get_text() for t in ax.get_yticklabels()}
missing = {'Commercial', 'Medicare', 'Medicaid', 'Self-pay'} - ticks
assert not missing, f"The box plot should show one box per insurance type; missing {sorted(missing)}."`,
        hint: '`merge` on `patient_id`, `dropna(subset=[\'paid_amount\', \'insurance_type\'])`, then `groupby(\'insurance_type\')[\'collection_rate\'].median()`. Plot with `sns.boxplot(data=df, x=\'insurance_type\', y=\'collection_rate\')`.',
        explanation: 'Medians: Commercial ≈ 0.82, Medicare ≈ 0.71, Medicaid ≈ 0.58, Self-pay ≈ 0.35. The boxes barely overlap: payer mix is the main driver of how much of a bill gets collected.',
      },
      {
        id: 'py-18-p3', type: 'python', concept: 'barplot-ci',
        prompt: 'Flag each user as `upgraded` (1 if they have any `upgrade` event, else 0). Store the **upgrade rate by `acquisition_channel`** in `result` (Series, unrounded). Then draw **`sns.barplot`** of `upgraded` by channel with the default 95% CI error bars (use `seed=0`).',
        starter: `import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

users = pd.read_csv('users.csv')
events = pd.read_csv('events.csv')

result = None  # your code here
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

users = pd.read_csv('users.csv')
events = pd.read_csv('events.csv')
upgraders = events.loc[events['event_name'] == 'upgrade', 'user_id'].unique()
users['upgraded'] = users['user_id'].isin(upgraders).astype(int)
result = users.groupby('acquisition_channel')['upgraded'].mean()
ax = sns.barplot(data=users, x='acquisition_channel', y='upgraded', errorbar=('ci', 95), seed=0)
ax.set_title('Upgrade rate by channel (95% CI)')`,
        check: FIG + `assert len(ax.patches) == 5, f"Expected 5 bars (one per channel), found {len(ax.patches)}."
assert len(ax.lines) >= 5, "Keep the error bars (the default errorbar=('ci', 95))."`,
        hint: 'Mean of a 0/1 column = rate. `sns.barplot(data=users, x=\'acquisition_channel\', y=\'upgraded\', seed=0)` computes the same means and adds CIs.',
        explanation: 'Referral ≈ 26% vs Paid Search ≈ 16%, but Email (n = 113) has a wide CI. The bars are the same numbers as `result`; the error bars show how precisely each rate is known. A chi-square test of upgraded × channel is borderline (p ≈ 0.052; you will run it in py-19).',
      },
      {
        id: 'py-18-p4', type: 'python', concept: 'heatmap',
        prompt: 'Store the **correlation matrix** of `total_charge`, `paid_amount`, `length_of_stay` and `readmitted_30d` (in that order, all encounters) in `result`. Then draw it with **`sns.heatmap`** with `annot=True`, a diverging colormap, `vmin=-1, vmax=1`.',
        starter: `import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

enc = pd.read_csv('encounters.csv')
cols = ['total_charge', 'paid_amount', 'length_of_stay', 'readmitted_30d']

result = None  # your code here
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

enc = pd.read_csv('encounters.csv')
cols = ['total_charge', 'paid_amount', 'length_of_stay', 'readmitted_30d']
result = enc[cols].corr()
ax = sns.heatmap(result, annot=True, fmt='.2f', cmap='vlag', vmin=-1, vmax=1, center=0)
ax.set_title('Correlation matrix')`,
        check: FIG + `assert len(ax.collections) >= 1, "Draw the matrix with sns.heatmap(...)."
assert len(ax.texts) >= 16, "Use annot=True so each of the 16 cells shows its value."
lo, hi = ax.collections[0].get_clim()
assert lo <= -0.99 and hi >= 0.99, "Fix the color scale to the full correlation range: vmin=-1, vmax=1."`,
        hint: '`result = enc[cols].corr()`, then `sns.heatmap(result, annot=True, cmap=\'vlag\', vmin=-1, vmax=1, center=0)`.',
        explanation: 'charge–paid r ≈ 0.96; length of stay (r ≈ 0.35) and readmission (r ≈ 0.16) correlate with charges mostly because they are nonzero only for inpatient stays, which are also the expensive ones: a group effect, not a per-day price. `.corr()` uses pairwise complete rows, so pending claims (NaN paid) are skipped only for pairs involving `paid_amount`.',
      },
      {
        id: 'py-18-p5', type: 'python', concept: 'small-multiples',
        prompt: 'Build long-format data for small multiples: signups per **signup month number** (1–12, from `signup_date`) and `acquisition_channel`, with columns `month`, `acquisition_channel`, `signups` (60 rows). Store it in `result`, then draw **`sns.relplot(..., kind=\'line\', col=\'acquisition_channel\')`** so each channel gets its own panel.',
        starter: `import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

users = pd.read_csv('users.csv')

result = None  # your code here
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

users = pd.read_csv('users.csv')
users['month'] = pd.to_datetime(users['signup_date']).dt.month
result = users.groupby(['month', 'acquisition_channel']).size().reset_index(name='signups')
g = sns.relplot(data=result, x='month', y='signups', col='acquisition_channel', col_wrap=3, kind='line', height=2.5)`,
        check: FIG + `assert len(fig.axes) == 5, f"Expected 5 panels (one per channel), found {len(fig.axes)}. Use col='acquisition_channel'."`,
        hint: '`users.groupby([\'month\', \'acquisition_channel\']).size().reset_index(name=\'signups\')`, then `sns.relplot(data=result, x=\'month\', y=\'signups\', col=\'acquisition_channel\', kind=\'line\')`.',
        explanation: '`size().reset_index(name=...)` turns the grouped counts into tidy long data, exactly what figure-level seaborn functions want. Organic is the biggest channel in 11 of 12 months; Email is small and noisy.',
      },
    ],
    quiz: [
      {
        id: 'py-18-q1', type: 'mcq', concept: 'barplot-ci',
        prompt: 'In seaborn 0.13, `sns.barplot(data=df, x=\'insurance_type\', y=\'total_charge\')` draws a black line on each bar. By default, it is:',
        choices: [
          'A 95% confidence interval for the group mean, computed by bootstrapping',
          '± 1 standard deviation of individual charges',
          'The range from the minimum to the maximum charge',
          'The interquartile range',
        ],
        answer: 0,
        explanation: 'The default is `errorbar=(\'ci\', 95)` with 1,000 bootstrap resamples. It shows uncertainty about the mean, not the spread of individual values (that would be `errorbar=\'sd\'` or a box plot).',
      },
      {
        id: 'py-18-q2', type: 'mcq', concept: 'figure-vs-axes-level',
        prompt: 'You write `fig, ax = plt.subplots()` and then `sns.relplot(data=df, x=\'month\', y=\'signups\', col=\'channel\', ax=ax)`. What goes wrong?',
        choices: [
          'relplot is figure-level: it creates its own figure (a FacetGrid) and does not accept ax=, so you get a warning/extra empty figure',
          'Nothing: relplot draws all panels into ax',
          'relplot cannot draw lines',
          'col= only works with matplotlib',
        ],
        answer: 0,
        explanation: 'Figure-level functions (relplot, displot, catplot, lmplot) build a grid of Axes themselves. Use axes-level functions (lineplot, histplot…) with `ax=`, or customize the FacetGrid via `g.set_titles`, `g.set_axis_labels`, `g.figure`.',
      },
      {
        id: 'py-18-q3', type: 'mcq', concept: 'tidy-data',
        prompt: 'You have a wide DataFrame `monthly` with columns `month`, `Organic`, `Referral`, `Social` (signups per channel). Which call reshapes it for `sns.lineplot(data=long, x=\'month\', y=\'signups\', hue=\'channel\')`?',
        choices: [
          "long = monthly.melt(id_vars='month', var_name='channel', value_name='signups')",
          "long = monthly.pivot_table(index='month', columns='channel')",
          "long = monthly.T",
          "long = monthly.stack(level='channel')",
        ],
        answer: 0,
        explanation: '`melt` (unpivot) turns one-column-per-channel into rows of (month, channel, signups): tidy long data. `pivot_table` goes the other way (long → wide), `.T` just transposes, and there is no `channel` level to stack.',
      },
      {
        id: 'py-18-q4', type: 'python', concept: 'countplot',
        prompt: 'Draw **`sns.countplot`** of encounters by `encounter_type` with the bars **ordered from most to least frequent**. (Graded on the figure: 4 bars, heights descending.)',
        starter: `import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

enc = pd.read_csv('encounters.csv')
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

enc = pd.read_csv('encounters.csv')
ax = sns.countplot(data=enc, x='encounter_type', order=enc['encounter_type'].value_counts().index)
ax.set_title('Encounters by type')`,
        resultVar: '',
        check: FIG + `h = [float(p.get_height()) if p.get_height() >= p.get_width() else float(p.get_width()) for p in ax.patches]
assert len(h) == 4, f"Expected 4 bars, found {len(h)}."
assert abs(sum(h) - 3000) < 1e-6, "The bars should add up to 3,000 encounters."
assert h == sorted(h, reverse=True), "Order the bars from most to least frequent: order=enc['encounter_type'].value_counts().index."`,
        explanation: 'seaborn orders categories by first appearance unless you pass `order=`. `value_counts().index` is the standard trick to sort by frequency.',
      },
      {
        id: 'py-18-q5', type: 'python', concept: 'crosstab-heatmap',
        prompt: 'For **Inpatient** encounters with known insurance, build the **30-day readmission rate** table: rows = `insurance_type`, columns = `sex` (F, M), values = mean of `readmitted_30d` (unrounded). Store it in `result` and draw it with `sns.heatmap(..., annot=True)`.',
        starter: `import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')

result = None  # your code here
`,
        solution: `import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
inp = enc[enc['encounter_type'] == 'Inpatient'].merge(pat[['patient_id', 'insurance_type', 'sex']], on='patient_id')
result = inp.pivot_table(index='insurance_type', columns='sex', values='readmitted_30d', aggfunc='mean')
ax = sns.heatmap(result, annot=True, fmt='.1%', cmap='Blues')`,
        check: FIG + `assert len(ax.collections) >= 1 and len(ax.texts) >= 8, "Draw the table with sns.heatmap(result, annot=True)."`,
        explanation: 'This is a PivotTable of means (rows insurance, columns sex). `pivot_table` drops patients with unknown insurance automatically because NaN keys are excluded from groups. Rates range from 12.5% to 24%, but each cell has only 21–75 stays, so most of the variation is noise (the chi-square test on insurance alone gave p ≈ 0.68).',
      },
      {
        id: 'py-18-q6', type: 'mcq', concept: 'ci-overlap',
        prompt: 'Two bars in a seaborn barplot have 95% CIs that **overlap slightly**. What can you conclude?',
        choices: [
          'Not much by eye: the difference may or may not be significant. Test the difference (e.g. Welch t-test) or look at the CI of the difference',
          'The difference is definitely not significant at 5%',
          'The difference is definitely significant',
          'The groups have equal variances',
        ],
        answer: 0,
        explanation: 'Overlapping individual CIs do not imply "no significant difference": two 95% CIs can overlap by up to about a quarter of their length while the difference is still significant at 5%. Non-overlap does imply significance, roughly. Use the proper test.',
      },
      {
        id: 'py-18-q7', type: 'mcq', concept: 'colormaps',
        prompt: 'Which heatmap setting is right for a **correlation matrix**?',
        choices: [
          "A diverging colormap centered at 0 with vmin=-1, vmax=1 (e.g. cmap='vlag', center=0)",
          "A sequential colormap like 'Blues' with automatic limits",
          "A rainbow colormap so every value has a distinct color",
          'No colors: annot=True alone',
        ],
        answer: 0,
        explanation: 'Correlations have a meaningful midpoint (0) and two directions, so they need a diverging map with fixed limits. A sequential map makes −0.8 look like "low" and automatic limits exaggerate weak correlations. Rainbow maps aren\'t perceptually ordered.',
      },
      {
        id: 'py-18-q8', type: 'multi', concept: 'seaborn-vs-matplotlib',
        prompt: 'When is seaborn the better first choice than plain matplotlib? (Select all that apply.)',
        choices: [
          'Comparing a distribution across groups (hue) from a tidy DataFrame',
          'A bar chart of group means with confidence intervals',
          'Small multiples of the same chart for each category',
          'Pixel-exact custom layout for a published figure with unusual annotations',
        ],
        answers: [0, 1, 2],
        explanation: 'seaborn shines at grouping, statistical summaries and faceting on tidy data. For precise, unusual layouts you work in matplotlib (often after drawing with seaborn, since seaborn returns matplotlib objects).',
      },
    ],
    takeaways: [
      'seaborn takes a tidy DataFrame + column names and handles grouping, hue, legends and statistics; melt wide data first.',
      'Axes-level functions (histplot, boxplot, barplot, scatterplot, heatmap) accept ax=; figure-level ones (displot, relplot, catplot, lmplot) build their own FacetGrid.',
      'A barplot\'s default error bar is a bootstrapped 95% CI of the mean, not the spread: say which errorbar you used.',
      'Diverging colormaps centered at 0 for correlations; small multiples (col=) beat tangled multi-line charts.',
    ],
    tips: [
      'Draw with seaborn, finish with matplotlib: sns.boxplot(..., ax=ax) then ax.set_title / ax.yaxis.set_major_formatter.',
      'Set sns.set_theme(style="whitegrid", palette="colorblind") once at the top of a notebook for consistent, accessible charts.',
    ],
    reflection: 'A stakeholder sees two seaborn bars with overlapping error bars and says "so there is no difference". Explain what the error bars represent and how you would actually answer the question.',
  },
  // ------------------------------------------------------------------
  {
    id: 'py-19',
    title: 'Statistics in Python: scipy.stats and statsmodels',
    minutes: 75,
    objectives: [
      'Run one-sample, Welch and paired t-tests with scipy.stats and read the result object (statistic, pvalue, df, confidence_interval)',
      'Test categorical relationships with chi2_contingency and proportions with statsmodels (proportions_ztest, proportion_confint)',
      'Build a reproducible bootstrap confidence interval with np.random.default_rng(seed)',
      'Fit regressions with statsmodels formulas, including C() dummies and interactions, and read the summary table',
      'Preview logistic regression for a yes/no outcome and interpret an odds ratio',
    ],
    body: `
## Why do stats in Python?

In the statistics track you ran these tests with formulas, Excel's \`T.TEST\` and the Data Analysis ToolPak. In Python the same tests are one line each, they run on the full dataset without copy-pasting ranges, and the code **documents exactly what you did**, which is what a reviewer of a take-home or an A/B readout wants to see.

Three libraries cover almost everything an analyst needs:

| Library | Use it for | Import |
|---|---|---|
| **scipy.stats** | classic tests: t-tests, chi-square, distributions, bootstrap | \`from scipy import stats\` |
| **statsmodels** | models with a summary table (OLS, logistic), tests for proportions | \`import statsmodels.formula.api as smf\` |
| **NumPy** | simulation and bootstrap with a seeded random generator | \`import numpy as np\` |

Every result below reproduces a number from the statistics track, so you can check the code against what you already know.

## t-tests: \`ttest_ind\`, \`ttest_1samp\`, \`ttest_rel\`

| Design | scipy function | Excel equivalent |
|---|---|---|
| Two independent groups (Welch) | \`stats.ttest_ind(a, b, equal_var=False)\` | \`T.TEST(a, b, 2, 3)\` |
| One group vs a fixed value | \`stats.ttest_1samp(x, popmean)\` | t by hand + \`T.DIST.2T\` |
| Same units measured twice | \`stats.ttest_rel(after, before)\` | \`T.TEST(a, b, 2, 1)\` |

\`\`\`pyrun
import pandas as pd
from scipy import stats

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat[['patient_id', 'insurance_type']], on='patient_id')

commercial = df.loc[df['insurance_type'] == 'Commercial', 'total_charge']
medicaid = df.loc[df['insurance_type'] == 'Medicaid', 'total_charge']

welch = stats.ttest_ind(commercial, medicaid, equal_var=False)   # Welch: do NOT assume equal variances
print(f"Welch:  t = {welch.statistic:.2f}, df = {welch.df:.1f}, p = {welch.pvalue:.3f}")
ci = welch.confidence_interval()                                  # 95% CI for mean(commercial) - mean(medicaid)
print(f"Difference in means: {commercial.mean() - medicaid.mean():,.0f}, 95% CI ({ci.low:,.0f}, {ci.high:,.0f})")
print(f"Pooled (equal_var=True, the default!): p = {stats.ttest_ind(commercial, medicaid).pvalue:.3f}")

inpatient_los = enc.loc[enc['encounter_type'] == 'Inpatient', 'length_of_stay']
one = stats.ttest_1samp(inpatient_los, popmean=4.5)
ci1 = one.confidence_interval()
print(f"One-sample vs 4.5 days: t = {one.statistic:.2f}, p = {one.pvalue:.4f}, 95% CI ({ci1.low:.2f}, {ci1.high:.2f})")
\`\`\`

The numbers match the statistics track: Welch **t = 1.30, df ≈ 1,332, p ≈ 0.192** (Commercial vs Medicaid charges, no evidence of a difference), and the one-sample test of inpatient stays against 4.5 days gives **t ≈ 3.67, p ≈ 0.0003** with the CI 4.72–5.24 days.

- The result is an object: \`.statistic\`, \`.pvalue\`, \`.df\`, and \`.confidence_interval()\` (95% unless you pass \`confidence_level=0.9\`). Old code unpacks it as \`t, p = stats.ttest_ind(...)\`, which still works.
- **\`ttest_ind\` defaults to \`equal_var=True\`** (the pooled test, p ≈ 0.216 here). Always write \`equal_var=False\` for Welch. This is the most common mistake in AI-written and interview code.
- Two-sided by default. For a one-sided test pass \`alternative='greater'\` or \`'less'\` (decide **before** looking at the data).

### Paired data

\`\`\`pyrun
from scipy import stats

# the blood-pressure example from the stats track: the same 8 patients, before and after
before = [148, 152, 139, 160, 145, 155, 150, 142]
after = [141, 147, 138, 151, 140, 149, 146, 140]

paired = stats.ttest_rel(before, after)                     # tests the mean of (before - after)
wrong = stats.ttest_ind(before, after, equal_var=False)     # ignores the pairing
print(f"Paired: t = {paired.statistic:.2f}, p = {paired.pvalue:.4f}")
print(f"Welch on paired data (wrong design): t = {wrong.statistic:.2f}, p = {wrong.pvalue:.3f}")
\`\`\`

Paired **t ≈ 5.33, p ≈ 0.001** vs **p ≈ 0.13** when the pairing is ignored: same numbers, opposite conclusions. \`ttest_rel(a, b)\` needs the two arrays **aligned row by row** (patient 1 in position 1 of both). With pandas, build one row per unit first (a pivot with one column per period) and pass the two columns.

> **Watch out for NaN:** scipy's default is \`nan_policy='propagate'\`: a single missing value (for example a pending \`paid_amount\`) makes the whole result \`nan\`. Drop missing values deliberately (\`.dropna()\`) so you know how many rows you lost, or pass \`nan_policy='omit'\`.

## Chi-square tests: \`chi2_contingency\`

Give it a **table of counts** (a \`pd.crosstab\`), never percentages:

\`\`\`pyrun
import pandas as pd
from scipy import stats

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
inp = enc[enc['encounter_type'] == 'Inpatient'].merge(pat[['patient_id', 'insurance_type']], on='patient_id')

table = pd.crosstab(inp['insurance_type'], inp['readmitted_30d'])   # counts; unknown insurance drops out
res = stats.chi2_contingency(table)
print(f"chi2 = {res.statistic:.3f}, df = {res.dof}, p = {res.pvalue:.3f}")
print("Expected counts (all should be >= 5):")
print(pd.DataFrame(res.expected_freq, index=table.index, columns=table.columns).round(1))
table
\`\`\`

**χ² ≈ 1.53, df = 3, p ≈ 0.675**, the stats track's result: readmission rates by insurance are consistent with chance. \`res.expected_freq\` lets you check the "expected count ≥ 5" condition (smallest here ≈ 7.6).

- On a **2×2** table, \`chi2_contingency\` applies **Yates' continuity correction** by default, so its p-value is a bit larger than the two-proportion z-test's. Pass \`correction=False\` to get exactly z² and the same p-value. Larger tables are unaffected.
- Tiny expected counts: use \`stats.fisher_exact(table_2x2)\` instead.

## Proportions with statsmodels

\`\`\`pyrun
from statsmodels.stats.proportion import proportions_ztest, proportion_confint, confint_proportions_2indep

# 1) One proportion vs a benchmark: 62 of 364 inpatient stays were readmitted. H0: p = 0.15
z, p = proportions_ztest(count=62, nobs=364, value=0.15, prop_var=0.15, alternative='larger')
print(f"Readmission vs 15%: z = {z:.2f}, one-sided p = {p:.2f}")

# 2) Confidence intervals for one proportion
print("Normal (Wald):", [round(v, 3) for v in proportion_confint(62, 364, alpha=0.05, method='normal')])
print("Wilson:       ", [round(v, 3) for v in proportion_confint(62, 364, alpha=0.05, method='wilson')])

# 3) A/B test from the experiments module: 1,310/10,000 treatment vs 1,200/10,000 control
z, p = proportions_ztest(count=[1310, 1200], nobs=[10000, 10000])        # pooled SE, two-sided
low, high = confint_proportions_2indep(1310, 10000, 1200, 10000, compare='diff', method='wald')
print(f"A/B: z = {z:.2f}, p = {p:.3f}, 95% CI for the difference ({low:+.4f}, {high:+.4f})")
\`\`\`

All three match the stats track: readmission vs 15% **z ≈ 1.09, p ≈ 0.14**; the Wald CI **13.2%–20.9%**; the A/B test **z ≈ 2.35, p ≈ 0.019, CI +0.2 to +2.0 points**.

- **Gotcha:** for one proportion, \`proportions_ztest\` by default computes the standard error from the **sample** proportion p̂, not from the null value. Without \`prop_var=0.15\` you get z ≈ 1.03 instead of the textbook 1.09. Small here, but it's the kind of discrepancy reviewers ask about.
- **Wilson** intervals behave better than the normal formula for small samples and rates near 0 or 1 (fraud, rare adverse events). Prefer \`method='wilson'\` in practice.

## Bootstrap with a seeded generator

For a median, a ratio or a percentile there's no simple SE formula: resample instead (stats-22). Use NumPy's **Generator** with a fixed seed so anyone rerunning your notebook gets the same interval:

\`\`\`pyrun
import numpy as np
import pandas as pd
from scipy import stats

enc = pd.read_csv('encounters.csv')
x = enc.loc[enc['encounter_type'] == 'Inpatient', 'total_charge'].to_numpy()

rng = np.random.default_rng(42)                                   # seeded and reproducible
samples = rng.choice(x, size=(10_000, len(x)), replace=True)      # 10,000 bootstrap samples at once
medians = np.median(samples, axis=1)                              # one median per sample (row)
low, high = np.percentile(medians, [2.5, 97.5])
print(f"Median inpatient charge {np.median(x):,.0f}; 95% bootstrap CI ({low:,.0f}, {high:,.0f})")

# the same percentile interval with scipy's helper
res = stats.bootstrap((x,), np.median, n_resamples=10_000, method='percentile', rng=np.random.default_rng(42))
print(res.confidence_interval)
\`\`\`

The median stay costs about **$5,146**, with a 95% CI of roughly **$3,732 to $8,065**. The interval is lopsided, which a mean ± 1.96·SE formula could never show.

- \`np.random.default_rng(seed)\` is the modern API. You'll still see \`np.random.seed(42)\` + \`np.random.choice\` in older code: it works, but it sets one hidden global state that any other library call can disturb.
- Resample the **unit you randomized or sampled** (users, patients), not rows like page views (stats-32).
- \`stats.bootstrap\` (whose \`rng=\` argument was called \`random_state=\` in older SciPy) defaults to the BCa method, which corrects for skew and gives slightly different numbers. Say which method you used.

## Regression with statsmodels formulas

\`smf.ols('y ~ x1 + x2', data=df)\` uses **R-style formulas**: you name columns and statsmodels builds the design matrix, including the intercept and dummies:

| Formula | Meaning |
|---|---|
| \`paid_amount ~ total_charge\` | simple regression |
| \`+ C(insurance_type)\` | dummies for each level except the reference (alphabetically first: Commercial) |
| \`C(encounter_type, Treatment('Outpatient'))\` | choose the reference level yourself |
| \`total_charge * C(insurance_type)\` | main effects **plus** interactions (\`a * b\` = \`a + b + a:b\`) |
| \`np.log(total_charge)\` | transform inside the formula |

\`\`\`pyrun
import pandas as pd
import statsmodels.formula.api as smf

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat[['patient_id', 'insurance_type']], on='patient_id')

model = smf.ols('paid_amount ~ total_charge + C(insurance_type)', data=df).fit()
print(model.summary())
\`\`\`

This is the stats track's ToolPak output, row for row: intercept 645.09, total_charge 0.6969, Medicare −569.67, Medicaid −1,229.57, Self-pay −2,554.34, R² 0.950, **n = 2,758**. How to read the summary:

| Part | What it tells you |
|---|---|
| **No. Observations** | rows actually used. Formulas silently **drop rows with NaN** in any model column (here pending claims and unknown insurance: 3,000 → 2,758). Always check it |
| **coef** | the bᵢ. \`C(insurance_type)[T.Self-pay]\` = −2,554: for the same charge, Self-pay pays about $2,554 less than **Commercial** (the reference) |
| **std err, t, P>\\|t\\|** | SE, coef ÷ SE, and the p-value for H₀: coefficient = 0 |
| **[0.025 0.975]** | 95% CI for each coefficient |
| **R-squared / Adj. R-squared** | variance explained; adjusted penalizes extra predictors |
| **F-statistic, Prob (F)** | does the model as a whole beat "intercept only"? |
| **AIC / BIC** | compare models on the same rows: lower is better |
| **Notes** | warnings, e.g. a large condition number (scale or multicollinearity) |

Pull pieces programmatically with \`model.params\`, \`model.pvalues\`, \`model.conf_int()\`, \`model.rsquared\`, \`model.nobs\`, and predictions with \`model.predict(new_df)\`.

### Interactions: different slopes per group

\`\`\`pyrun
import pandas as pd
import statsmodels.formula.api as smf

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat[['patient_id', 'insurance_type']], on='patient_id')

inter = smf.ols('paid_amount ~ total_charge * C(insurance_type)', data=df).fit()
b = inter.params
slopes = {'Commercial': b['total_charge']}
for level in ['Medicaid', 'Medicare', 'Self-pay']:
    slopes[level] = b['total_charge'] + b[f'total_charge:C(insurance_type)[T.{level}]']
print({k: round(float(v), 3) for k, v in slopes.items()}, ' R² =', round(inter.rsquared, 3))

robust = smf.ols('paid_amount ~ total_charge + C(insurance_type)', data=df).fit(cov_type='HC3')
robust.bse.round(4)   # heteroscedasticity-robust standard errors
\`\`\`

Slopes of about **0.818 (Commercial), 0.711 (Medicare), 0.576 (Medicaid) and 0.346 (Self-pay)**, R² **0.996**: each payer pays a different share of every dollar, exactly the stats-26 result (and the four lines you saw in the seaborn scatter). The interaction term is the **change in slope** versus the reference.

The last line refits with **robust (HC3) standard errors**. Payments fan out as charges grow (heteroscedasticity, stats-27), so the default SEs are too optimistic: the Self-pay SE roughly doubles (81 → 160). Coefficients don't change, only their uncertainty. Robust SEs are a sensible default for this kind of money data.

## Preview: logistic regression for yes/no outcomes

Readmitted, churned, fraud, converted: when y is 0/1, linear regression can predict values below 0 or above 1. **Logistic regression** models the log-odds instead, and the same formula interface works:

\`\`\`pyrun
import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
inp = enc[enc['encounter_type'] == 'Inpatient'].merge(pat[['patient_id', 'insurance_type']], on='patient_id')

logit = smf.logit('readmitted_30d ~ C(insurance_type)', data=inp).fit(disp=0)   # disp=0 hides the fitting log
out = pd.DataFrame({'odds_ratio': np.exp(logit.params), 'p_value': logit.pvalues})
out.round(3)
\`\`\`

- Coefficients are in **log-odds**; \`np.exp(coef)\` turns them into **odds ratios**. Medicaid's odds ratio ≈ **1.54**: the odds of readmission are about 54% higher than for Commercial patients. With a single categorical predictor this is exactly the crosstab's odds ratio: (17/64) ÷ (21/122) ≈ 1.54.
- But p ≈ 0.23 (the CI for the odds ratio runs from about 0.76 to 3.1): consistent with the chi-square test's p ≈ 0.675. A big-looking ratio from 81 stays is not evidence.
- Odds ratios are **not** risk ratios: 17/81 = 21.0% vs 21/143 = 14.7% is a risk ratio of 1.43. Say "odds" when you report a logistic model.
- The ML track builds on this: more predictors, train/test splits, and scikit-learn's \`LogisticRegression\` for prediction (statsmodels is better for inference: p-values and CIs).

## Common mistakes

- \`ttest_ind\` without \`equal_var=False\` (you silently ran the pooled test).
- Passing a table of **percentages** to \`chi2_contingency\` (it needs counts), or forgetting Yates' correction on 2×2 tables when you compare to a z-test.
- Not checking \`model.nobs\`: formulas drop NaN rows, so two models fit on "the same data" may use different rows (and then their R² and AIC aren't comparable).
- Reading a dummy coefficient without naming the reference level.
- Using \`np.random\` without a seed: your CI changes every run and nobody can reproduce it.
- Running many tests and reporting only the significant one (the multiple-testing problem from the experiments module).

> **Interview tip:** Interviewers for analyst and product data science roles often ask you to run a test live. Say the design first ("two independent groups, unequal variances → Welch"), run it, then report **effect size + CI + p-value** in plain words: "Commercial charges average $495 more, 95% CI −$250 to +$1,240, p = 0.19: no evidence of a difference." The p-value alone is never the answer.

> **On the job:**
> - **Healthcare:** chi-square and logistic models for readmissions and adverse events; Wilson CIs for quality rates with small denominators; robust-SE regressions for cost.
> - **Finance:** paired tests on merchant or branch metrics period over period; bootstrap CIs for loss percentiles; logistic models for default and fraud.
> - **Product:** \`proportions_ztest\` for conversion A/B tests, Welch tests (with capped revenue) for revenue per user, bootstrap for medians and ratio metrics.

> **AI in practice:** Assistants write stats code that runs but answers the wrong question. Check: was \`equal_var=False\` set? Were paired data treated as independent? Was the chi-square given counts? Does \`model.nobs\` match your row count? Is the reference level what the write-up claims? Then rerun one number by hand (a group mean, a crosstab) as a cross-check.
`,
    resources: [
      scipyStats,
      smDocs,
      yt('scipy stats ttest chi2_contingency statsmodels ols python tutorial', 'Hypothesis tests and regression in Python'),
    ],
    practice: [
      {
        id: 'py-19-p1', type: 'python', concept: 'welch-t-test',
        prompt: 'Join `encounters` to `patients` for `insurance_type` and run a **Welch** two-sample t-test comparing `total_charge` for **Commercial** vs **Medicaid** encounters. Store the **two-sided p-value** (unrounded float) in `result`.',
        starter: `import pandas as pd
from scipy import stats

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')

result = None  # your code here
`,
        solution: `import pandas as pd
from scipy import stats

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat[['patient_id', 'insurance_type']], on='patient_id')
commercial = df.loc[df['insurance_type'] == 'Commercial', 'total_charge']
medicaid = df.loc[df['insurance_type'] == 'Medicaid', 'total_charge']
result = stats.ttest_ind(commercial, medicaid, equal_var=False).pvalue`,
        hint: 'Filter two Series with `.loc[mask, \'total_charge\']`, then `stats.ttest_ind(a, b, equal_var=False).pvalue`.',
        explanation: 'p ≈ 0.192 (t ≈ 1.30, df ≈ 1,332), the same as Excel\'s `T.TEST(..., 2, 3)` in the stats track. If you got ≈ 0.216 you ran the pooled test: `ttest_ind` defaults to `equal_var=True`.',
      },
      {
        id: 'py-19-p2', type: 'python', concept: 'paired-t-test',
        prompt: 'Paired test, finance: for each `merchant` (spending only: `category` ≠ `Deposit`, spend = `-amount`), total the spend in **2024** and in **2025** (year from `txn_date`). Run a **paired** t-test of 2025 vs 2024 (`stats.ttest_rel(spend_2025, spend_2024)`) and store the **t statistic** (unrounded) in `result`.',
        starter: `import pandas as pd
from scipy import stats

tx = pd.read_csv('transactions.csv')

result = None  # your code here
`,
        solution: `import pandas as pd
from scipy import stats

tx = pd.read_csv('transactions.csv')
spend = tx[tx['category'] != 'Deposit'].assign(spend=lambda d: -d['amount'], year=lambda d: d['txn_date'].str[:4])
wide = spend.pivot_table(index='merchant', columns='year', values='spend', aggfunc='sum')   # one row per merchant
result = stats.ttest_rel(wide['2025'], wide['2024']).statistic`,
        hint: 'Build one row per merchant with `pivot_table(index=\'merchant\', columns=\'year\', values=\'spend\', aggfunc=\'sum\')`, then pass the two year columns to `stats.ttest_rel`. The pivot aligns each merchant\'s two numbers.',
        explanation: 't ≈ 0.02 (p ≈ 0.98, 20 merchants), matching the SQL version in stats-20: no year-over-year change. The pivot guarantees the pairing: each row is one merchant, so `ttest_rel` compares each merchant with itself. Merchants differ hugely in size, which a two-sample test would wrongly count as noise.',
      },
      {
        id: 'py-19-p3', type: 'python', concept: 'chi-square',
        prompt: 'Product: flag each user as `upgraded` (1 if they have any `upgrade` event, else 0). Test whether upgrading is independent of `acquisition_channel` with **`stats.chi2_contingency`** on a crosstab of counts. Store the **p-value** (unrounded) in `result`.',
        starter: `import pandas as pd
from scipy import stats

users = pd.read_csv('users.csv')
events = pd.read_csv('events.csv')

result = None  # your code here
`,
        solution: `import pandas as pd
from scipy import stats

users = pd.read_csv('users.csv')
events = pd.read_csv('events.csv')
upgraders = events.loc[events['event_name'] == 'upgrade', 'user_id'].unique()
users['upgraded'] = users['user_id'].isin(upgraders).astype(int)
table = pd.crosstab(users['acquisition_channel'], users['upgraded'])
result = stats.chi2_contingency(table).pvalue`,
        hint: '`users[\'user_id\'].isin(upgraders)` flags upgraders. `pd.crosstab(users[\'acquisition_channel\'], users[\'upgraded\'])` gives a 5×2 table of counts.',
        explanation: 'χ² ≈ 9.41, df = 4, p ≈ 0.052: borderline. Rates range from about 16% (Paid Search) to 26% (Referral), but with 5 channels and modest counts the evidence just misses 0.05. Report it as "suggestive, worth a targeted test", not as a finding or a non-finding.',
      },
      {
        id: 'py-19-p4', type: 'python', concept: 'bootstrap',
        prompt: 'Bootstrap a **95% percentile CI for the median `total_charge` of Inpatient encounters**. Use exactly: `rng = np.random.default_rng(42)`, then **10,000** resamples drawn with `rng.choice(x, size=(10_000, len(x)), replace=True)` where `x` is the NumPy array of inpatient charges, a median per resample, and `np.percentile(medians, [2.5, 97.5])`. Store `result = [low, high]` (unrounded floats).',
        starter: `import numpy as np
import pandas as pd

enc = pd.read_csv('encounters.csv')
x = enc.loc[enc['encounter_type'] == 'Inpatient', 'total_charge'].to_numpy()

result = None  # your code here
`,
        solution: `import numpy as np
import pandas as pd

enc = pd.read_csv('encounters.csv')
x = enc.loc[enc['encounter_type'] == 'Inpatient', 'total_charge'].to_numpy()
rng = np.random.default_rng(42)
samples = rng.choice(x, size=(10_000, len(x)), replace=True)
medians = np.median(samples, axis=1)
low, high = np.percentile(medians, [2.5, 97.5])
result = [float(low), float(high)]`,
        tolerance: 0.01,
        hint: 'Each row of `samples` is one bootstrap sample, so `np.median(samples, axis=1)` gives 10,000 medians.',
        explanation: 'About ($3,731.74, $8,065.34) around a median of $5,145.64. The interval is lopsided (−$1,414 / +$2,920), as the skewed data suggest. Same seed, same draws, same interval: that is why you always seed a bootstrap you will report.',
      },
      {
        id: 'py-19-p5', type: 'python', concept: 'ols-dummies',
        prompt: 'Fit `smf.ols(\'paid_amount ~ total_charge + C(insurance_type)\', data=df)` on encounters joined to patients (Commercial is the default reference). Store the **Self-pay coefficient** (unrounded float) in `result`.',
        starter: `import pandas as pd
import statsmodels.formula.api as smf

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat[['patient_id', 'insurance_type']], on='patient_id')

result = None  # your code here
`,
        solution: `import pandas as pd
import statsmodels.formula.api as smf

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat[['patient_id', 'insurance_type']], on='patient_id')
model = smf.ols('paid_amount ~ total_charge + C(insurance_type)', data=df).fit()
result = model.params['C(insurance_type)[T.Self-pay]']`,
        hint: 'After `.fit()`, `model.params` is a Series. Print it to see the exact label of the Self-pay dummy: `C(insurance_type)[T.Self-pay]`.',
        explanation: '≈ −2,554.34: for the same billed charge, a Self-pay encounter collects about $2,554 less than a Commercial one, on average (stats-26 ToolPak output). The model used 2,758 rows: statsmodels dropped pending claims and unknown insurance automatically, so check `model.nobs`.',
      },
    ],
    quiz: [
      {
        id: 'py-19-q1', type: 'mcq', concept: 'choose-test',
        prompt: 'A clinic measures HbA1c for the **same 40 patients** before and after a coaching program, stored in two aligned columns `before` and `after`. Which call fits the design?',
        choices: [
          "stats.ttest_rel(df['after'], df['before'])",
          "stats.ttest_ind(df['after'], df['before'], equal_var=False)",
          "stats.ttest_1samp(df['after'], df['before'].mean())",
          'stats.chi2_contingency(df[[\'before\', \'after\']])',
        ],
        answer: 0,
        explanation: 'Two measurements on the same units → paired test on the per-patient differences. Welch would treat them as independent groups and keep the between-patient variation in the SE. Comparing to the before-mean as a fixed number ignores its uncertainty. Chi-square is for counts of categories.',
      },
      {
        id: 'py-19-q2', type: 'python', concept: 'one-sample-t-test',
        prompt: 'Finance: a budgeting app assumes the average **Dining** transaction is **$65**. Using all Dining transactions (spend = `-amount`), run `stats.ttest_1samp` against 65 and store the **two-sided p-value** (unrounded) in `result`.',
        starter: `import pandas as pd
from scipy import stats

tx = pd.read_csv('transactions.csv')

result = None  # your code here
`,
        solution: `import pandas as pd
from scipy import stats

tx = pd.read_csv('transactions.csv')
dining = -tx.loc[tx['category'] == 'Dining', 'amount']
result = stats.ttest_1samp(dining, popmean=65).pvalue`,
        explanation: 'n = 696, mean ≈ $69.23, t ≈ 2.44, p ≈ 0.015, matching stats-20. But drop the 11 fraud transactions (`is_fraud == 0`) and p ≈ 0.66: the "finding" is driven by fraud. Run the test, then look at what drives it.',
      },
      {
        id: 'py-19-q3', type: 'python', concept: 'proportions-ztest',
        prompt: 'Product A/B test: treatment converted **1,310 of 10,000** users, control **1,200 of 10,000**. Use statsmodels `proportions_ztest` (two-sided, default pooled SE) and store the **p-value** (unrounded) in `result`.',
        starter: `from statsmodels.stats.proportion import proportions_ztest

result = None  # your code here
`,
        solution: `from statsmodels.stats.proportion import proportions_ztest

z, p = proportions_ztest(count=[1310, 1200], nobs=[10000, 10000])
result = p`,
        explanation: 'z ≈ 2.35, p ≈ 0.019, the worked example from the experiments module. `proportions_ztest` returns a (z, p) tuple; pass counts and sample sizes as lists in the same order.',
      },
      {
        id: 'py-19-q4', type: 'mcq', concept: 'proportions-ztest',
        prompt: 'The stats track tested 62 readmissions in 364 stays against a 15% benchmark and got z ≈ 1.09. `proportions_ztest(62, 364, value=0.15)` returns z ≈ 1.03. Why?',
        choices: [
          'By default statsmodels builds the standard error from the sample proportion (0.170) instead of the null value (0.15); pass prop_var=0.15 to match the textbook test',
          'statsmodels applies a continuity correction',
          'statsmodels uses the t distribution with 363 degrees of freedom',
          'One of the two calculations is simply wrong',
        ],
        answer: 0,
        explanation: 'SE = √(p(1−p)/n) with p = 0.1703 gives 0.0197; with p₀ = 0.15 it gives 0.0187, hence 1.03 vs 1.09. Both are legitimate approximations, but say which one you used. There is no continuity correction or t distribution here.',
      },
      {
        id: 'py-19-q5', type: 'mcq', concept: 'chi-square',
        prompt: 'You run `stats.chi2_contingency` on a **2×2** crosstab (sex × readmitted) and a two-proportion z-test on the same counts. The p-values differ (0.77 vs 0.67). What explains it?',
        choices: [
          'chi2_contingency applies Yates\' continuity correction to 2×2 tables by default; with correction=False, χ² equals z² and the p-values match',
          'The chi-square test is one-sided',
          'The z-test needs percentages, not counts',
          'chi2_contingency drops the smallest cell',
        ],
        answer: 0,
        explanation: 'Yates\' correction makes the 2×2 test more conservative (larger p). Without it, χ² = 0.183 = (−0.428)² and both p ≈ 0.669. Tables larger than 2×2 are not corrected. The chi-square test of independence is inherently non-directional, and both tests take counts.',
      },
      {
        id: 'py-19-q6', type: 'python', concept: 'ols-interaction',
        prompt: 'Fit `paid_amount ~ total_charge * C(insurance_type)` on encounters joined to patients. Store the **slope of `total_charge` for Medicaid** in `result` (unrounded): the reference slope plus the Medicaid interaction coefficient.',
        starter: `import pandas as pd
import statsmodels.formula.api as smf

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat[['patient_id', 'insurance_type']], on='patient_id')

result = None  # your code here
`,
        solution: `import pandas as pd
import statsmodels.formula.api as smf

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat[['patient_id', 'insurance_type']], on='patient_id')
b = smf.ols('paid_amount ~ total_charge * C(insurance_type)', data=df).fit().params
result = b['total_charge'] + b['total_charge:C(insurance_type)[T.Medicaid]']`,
        explanation: '0.818 − 0.242 ≈ 0.576: Medicaid pays about 58 cents per billed dollar vs 82 for Commercial. A model with all interactions gives the same slope as fitting Medicaid alone (`smf.ols(\'paid_amount ~ total_charge\', data=df[df.insurance_type == \'Medicaid\'])`), a handy cross-check.',
      },
      {
        id: 'py-19-q7', type: 'mcq', concept: 'regression-summary',
        prompt: 'In `model.summary()` for `paid_amount ~ total_charge + C(insurance_type)`, the row `C(insurance_type)[T.Medicare]` shows coef −569.67, P>|t| 0.000, [0.025 0.975] = −689.11, −450.23. Which reading is correct?',
        choices: [
          'For the same total charge, Medicare encounters collect about $570 less than Commercial (the reference), on average; the 95% CI is roughly $450 to $689 less and excludes 0',
          'Medicare patients pay $570 less than all other patients combined',
          'Medicare charges are $570 lower than Commercial charges',
          'There is a 0% chance that the Medicare effect is zero',
        ],
        answer: 0,
        explanation: 'A dummy coefficient compares that level to the reference, holding the other x\'s (total_charge) fixed, and the outcome is paid_amount, not charges. A p-value is not the probability that H₀ is true; "0.000" just means p < 0.0005.',
      },
      {
        id: 'py-19-q8', type: 'python', concept: 'logistic-regression',
        prompt: 'For **Inpatient** encounters joined to patients, fit `smf.logit(\'readmitted_30d ~ C(insurance_type)\', data=inp).fit(disp=0)`. Store the **odds ratio for Medicaid vs Commercial** (`np.exp` of the coefficient, unrounded) in `result`.',
        starter: `import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')

result = None  # your code here
`,
        solution: `import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
inp = enc[enc['encounter_type'] == 'Inpatient'].merge(pat[['patient_id', 'insurance_type']], on='patient_id')
logit = smf.logit('readmitted_30d ~ C(insurance_type)', data=inp).fit(disp=0)
result = np.exp(logit.params['C(insurance_type)[T.Medicaid]'])`,
        tolerance: 0.0001,
        explanation: '≈ 1.54, which equals the crosstab odds ratio (17/64) ÷ (21/122). Its p ≈ 0.23 and 95% CI ≈ 0.76–3.13 include 1 (no difference), in line with the chi-square p ≈ 0.675. An odds ratio of 1.54 is not "54% more likely": the readmission rates are 21.0% vs 14.7%, a risk ratio of 1.43.',
      },
    ],
    takeaways: [
      'scipy.stats: ttest_ind(a, b, equal_var=False) for Welch, ttest_1samp for a benchmark, ttest_rel for paired data; results expose .statistic, .pvalue, .df and .confidence_interval().',
      'chi2_contingency needs a crosstab of counts (Yates-corrected on 2×2 tables); statsmodels proportions_ztest and proportion_confint (prefer Wilson) handle rates and A/B tests.',
      'Bootstrap with rng = np.random.default_rng(seed): resample the units, compute the statistic per sample, take the 2.5th and 97.5th percentiles.',
      'smf.ols / smf.logit formulas build dummies (C(), Treatment(reference)) and interactions (a * b); check model.nobs, name the reference level, consider cov_type="HC3", and exponentiate logit coefficients to get odds ratios.',
    ],
    tips: [
      'Report every test as effect size + 95% CI + p-value in one plain sentence, and keep the code cell that produced it right next to it.',
      'Before trusting a library result, reproduce one number another way: a group mean with groupby, an odds ratio from a crosstab, a slope from a subset regression.',
    ],
    reflection: 'Pick one test from this lesson (Welch, chi-square or the A/B z-test). Explain which scipy/statsmodels call you would use, which default could silently change the answer, and how you would report the result to a non-technical manager.',
  },
];
