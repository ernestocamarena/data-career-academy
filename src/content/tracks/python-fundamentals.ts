import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const pyDocs = (path: string, title: string) => ({ title: `Python docs: ${title}`, url: `https://docs.python.org/3/${path}`, kind: 'docs' as const });
const kagglePython = { title: 'Kaggle Learn: Python (free course)', url: 'https://www.kaggle.com/learn/python', kind: 'practice' as const, note: 'Short interactive notebooks with exercises' };

// Note for authors: inside these template literals, a Python f-string like f"${x:,.2f}" must be written f"\${x:,.2f}".

export const pyFundamentalsLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'py-1',
    title: 'Variables, types, operators and strings',
    minutes: 50,
    objectives: [
      'Store values in variables and name the five basic types: int, float, str, bool and None',
      'Use arithmetic operators, including // (floor division), % (remainder) and ** (power)',
      'Explain why 0.1 + 0.2 is not exactly 0.3 and round money correctly',
      'Clean text with strip, lower, replace and split, and format numbers with f-strings',
      'Convert text to numbers safely, including values like "1,200" and "$386.81"',
    ],
    body: `
## Why learn plain Python before pandas?

pandas (next module) does most analyst work in one line. But every pandas screen, every take-home and every "clean this messy column" task assumes you can read and write plain Python: variables, strings, loops, dictionaries and functions. Interviewers for analyst and product data science roles often ask **pure-Python** questions (no pandas allowed) to see whether you can think in code.

**How the code cells work here:** blocks marked with a ▶ button are live. Edit them and run them. Each cell starts from a clean slate (nothing carries over between cells). The value of the **last line** is shown automatically; anything you \`print()\` appears too.

## Variables and the five basic types

A **variable** is a name that points to a value. You create it with \`=\` (assignment, not "equals").

| Type | Example | What it is | SQL cousin |
|---|---|---|---|
| \`int\` | \`length_of_stay = 3\` | whole number | INTEGER |
| \`float\` | \`total_charge = 386.81\` | number with decimals | REAL |
| \`str\` | \`diagnosis = "Low back pain"\` | text (single or double quotes) | TEXT |
| \`bool\` | \`is_fraud = False\` | \`True\` or \`False\` (capitalized) | 0/1 flag |
| \`NoneType\` | \`paid_amount = None\` | "no value" | NULL |

\`\`\`pyrun
# One encounter from encounters.csv, as plain Python values
encounter_id = 1
diagnosis = "Low back pain"
total_charge = 386.81
paid_amount = None          # claim still pending (NULL in SQL)
is_inpatient = False

print(type(encounter_id), type(total_charge), type(diagnosis))
print(type(is_inpatient), type(paid_amount))
paid_amount is None         # the last line's value is displayed
\`\`\`

Names: lowercase with underscores (\`total_charge\`, not \`TotalCharge\` or \`tc\`). Names are case-sensitive, and they can't start with a digit or contain spaces.

## Arithmetic operators

| Operator | Meaning | Example | Result |
|---|---|---|---|
| \`+ - *\` | add, subtract, multiply | \`12 * 207\` | \`2484\` |
| \`/\` | divide (**always** returns a float) | \`7 / 2\` | \`3.5\` |
| \`//\` | floor division (round **down**) | \`7 // 2\` | \`3\` |
| \`%\` | remainder (modulo) | \`7 % 2\` | \`1\` |
| \`**\` | power | \`1.045 ** 10\` | \`1.552…\` |

\`//\` and \`%\` together split a quantity into units: 1,385 minutes is \`1385 // 60\` hours and \`1385 % 60\` minutes. \`%\` is also the classic "is it even?" test (\`n % 2 == 0\`) and the way to bucket IDs (\`user_id % 10\` for a 10% holdout).

\`\`\`pyrun
balance = 10_000            # underscores make big numbers readable
apy = 0.045                 # 4.5% savings rate
years = 10
future = balance * (1 + apy) ** years
print("Future value:", future)

stay_hours = 100
print("Days:", stay_hours // 24, "Hours left:", stay_hours % 24)
print("7 / 2 =", 7 / 2, "| -7 // 2 =", -7 // 2)   # floor goes DOWN, so -3.5 becomes -4
\`\`\`

Operator precedence is the usual math order: \`**\` first, then \`* / // %\`, then \`+ -\`. Use parentheses whenever there's doubt: \`(paid - charge) / charge\`, not \`paid - charge / charge\`.

## Floats are approximations: 0.1 + 0.2

Computers store floats in binary, and most decimals (like 0.1) can't be represented exactly. So:

\`\`\`pyrun
print(0.1 + 0.2)                 # 0.30000000000000004
print(0.1 + 0.2 == 0.3)          # False!
print(round(0.1 + 0.2, 2) == 0.3)

import math
print(math.isclose(0.1 + 0.2, 0.3))   # the right way to compare floats

# round() uses "banker's rounding": ties go to the even number
print(round(2.5), round(3.5))    # 2 4
print(round(2.675, 2))           # 2.67, because 2.675 is stored as 2.67499999...
\`\`\`

What this means at work:

- **Never compare floats with \`==\`.** Use \`math.isclose\`, or round both sides.
- **Round at the end** (for display), not at every step, or the errors add up.
- Summing 3,000 charges gives something like \`15405397.570000002\`. That's normal; round when you report it.
- For exact money (billing systems, ledgers), professionals use integer **cents** or the \`decimal\` module. For analysis, floats plus rounding are fine.
- Excel and SQL \`REAL\` columns have the same issue; Excel just hides it by displaying 15 digits.

## Comparisons and boolean logic

Comparisons return \`True\`/\`False\`: \`==\` (equal: two signs!), \`!=\`, \`<\`, \`<=\`, \`>\`, \`>=\`. Combine them with \`and\`, \`or\`, \`not\` (words, not \`&&\`/\`||\`). Python allows **chained** comparisons like a SQL BETWEEN: \`100 <= amount < 500\`.

\`\`\`pyrun
amount = -480.00
category = "Travel"
is_fraud = 0

large_spend = amount <= -400 and category != "Deposit"
needs_review = large_spend or is_fraud == 1
print("large_spend:", large_spend, "| needs_review:", needs_review)

charge = 386.81
print("Mid-range charge?", 100 <= charge < 500)

# Truthiness: these all count as False in an if: 0, 0.0, "", None, [], {}
paid_amount = None
print(bool(0), bool(""), bool(None), bool("0"), bool("False"))
\`\`\`

Watch out: \`bool("False")\` is \`True\`, because any **non-empty** string is truthy. And test for missing values with \`x is None\`, not \`x == None\`.

## Strings: cleaning text

Strings are sequences of characters. You can index them (\`code[0]\`), take their length (\`len(code)\`), and call **methods** on them. Strings are **immutable**: methods return a *new* string and never change the original, so you must assign the result (\`name = name.strip()\`).

| Method | Example | Result |
|---|---|---|
| \`.strip()\` | \`"  Austin ".strip()\` | \`"Austin"\` (TRIM in SQL/Excel) |
| \`.lower()\` / \`.upper()\` / \`.title()\` | \`"PAID Search".lower()\` | \`"paid search"\` |
| \`.replace(old, new)\` | \`"1,200".replace(",", "")\` | \`"1200"\` |
| \`.split(sep)\` | \`"Dr. Mei Moore".split(" ")\` | \`["Dr.", "Mei", "Moore"]\` |
| \`.startswith()\` / \`.endswith()\` | \`"E11.9".startswith("E11")\` | \`True\` |
| \`in\` | \`"diabetes" in "Type 2 diabetes"\` | \`True\` |

\`\`\`pyrun
raw_channel = "  Paid SEARCH "
clean = raw_channel.strip().lower().replace(" ", "_")   # methods chain left to right
print(repr(raw_channel), "->", repr(clean))

code = "E11.9"
print(code[0], code[:3], len(code), code.startswith("E11"))   # first letter, ICD-10 category, length

event_time = "2025-09-06 10:57:00"
date_part, time_part = event_time.split(" ")
year, month, day = date_part.split("-")
print(date_part, "| month:", month)
\`\`\`

## f-strings: formatting numbers for humans

Put \`f\` before the quotes and write expressions inside \`{}\`. After a colon you can add a **format spec**:

| Spec | Example | Output |
|---|---|---|
| \`,.2f\` | \`f"{33253.2:,.2f}"\` | \`33,253.20\` |
| \`.1%\` | \`f"{0.2534:.1%}"\` | \`25.3%\` (multiplies by 100 for you) |
| \`,\` | \`f"{1234567:,}"\` | \`1,234,567\` |
| \`>8\` | \`f"{12:>8}"\` | right-aligned in 8 characters |
| \`=\` | \`f"{rate=}"\` | \`rate=0.71\` (handy for debugging) |

\`\`\`pyrun
balance = 33253.2
collection_rate = 6745.5 / 9500
mrr = 12 * 207 + 29 * 88

print(f"Balance: \${balance:,.2f}")
print(f"Collection rate: {collection_rate:.1%}")
print(f"MRR: \${mrr:,}")
print(f"{collection_rate=}")
f"{'Pro':<6}|{12:>6.2f}"     # padding: left-align text, right-align numbers
\`\`\`

This is Excel's \`TEXT(A1, "$#,##0.00")\` and SQL's \`printf('%.2f', x)\`. Formatting changes only the **display**: keep the unrounded number for further math.

## Type conversion and its traps

Everything read from a CSV file, a web form or an API arrives as **text**. Converting is your job:

\`\`\`pyrun
print(int("42"), float("386.81"), str(2025) + "-01")
print(int(3.9), round(3.9))      # int() truncates toward zero; round() rounds

raw = "$1,200.50"
amount = float(raw.replace("$", "").replace(",", ""))
print(amount, type(amount))

try:
    int("1,200")                 # commas break int() and float()
except ValueError as e:
    print("ValueError:", e)
\`\`\`

Common traps:

- \`int("1,200")\`, \`float("$5")\`, \`int("386.81")\` all raise **ValueError**. Remove symbols first; use \`float\` for decimals (\`int(float("386.81"))\` if you really want an int).
- \`"Total: " + 5\` raises **TypeError**. Use an f-string: \`f"Total: {5}"\`.
- \`"5" * 3\` is \`"555"\`, not 15. If arithmetic gives strange text, a number is secretly a string.
- \`bool("0")\` is \`True\`. Convert flags with \`int(flag) == 1\`.
- An empty cell is \`""\` in the \`csv\` module, and \`float("")\` fails. Decide what empty means (pending? zero? unknown?) before converting.

## Common mistakes

- \`=\` (assign) vs \`==\` (compare).
- Forgetting that string methods return a new string: \`name.strip()\` alone does nothing useful.
- Comparing floats with \`==\`, or rounding in the middle of a calculation.
- Using \`/\` when you need whole units (\`//\`), or forgetting that \`//\` rounds negatives down.

> **Interview tip:** Interviewers love "What does this print?" questions on \`0.1 + 0.2\`, \`7 // 2\` vs \`-7 // 2\`, \`bool("False")\` and \`"5" * 3\`. Saying *why* (binary floats, floor toward minus infinity, non-empty strings are truthy) is what earns the point.

> **On the job:** In healthcare revenue-cycle data, charges arrive as text like \`"$1,200.50"\` or \`"(45.00)"\` (accounting negative); in finance, a rounding error of one cent across a million transactions is a reconciliation ticket. Clean, convert, compute, and round **only for display**.

> **AI in practice:** AI assistants write f-strings and conversions well, but check two things: that numbers are rounded only when displayed, and that text-to-number code handles commas, dollar signs and empty values. Paste a few messy example values and run them.
`,
    resources: [
      pyDocs('tutorial/introduction.html', 'An informal introduction (numbers and text)'),
      pyDocs('tutorial/floatingpoint.html', 'Floating-point arithmetic: issues and limitations'),
      yt('python f-strings format numbers tutorial', 'Python f-strings and number formatting'),
      kagglePython,
    ],
    practice: [
      {
        id: 'py-1-p1', type: 'python', concept: 'arithmetic',
        prompt: 'A heart-failure inpatient stay was billed `charge = 9500.0` and the insurer paid `paid = 6745.5`.\n\nStore the **collection rate** (paid ÷ charge, as a decimal, **unrounded**) in `result`.',
        starter: 'charge = 9500.0\npaid = 6745.5\n\nresult = None  # your code here\n',
        solution: 'charge = 9500.0\npaid = 6745.5\n\nresult = paid / charge\n',
        hint: 'Use `/`, which always returns a float.',
        explanation: '`result = paid / charge` gives `0.71005…` (about 71.0%). Keep the unrounded value; format it as a percentage only when you display it: `f"{result:.1%}"`.',
      },
      {
        id: 'py-1-p2', type: 'python', concept: 'string-methods',
        prompt: 'A marketing export has messy channel labels like `raw = "  PAID search "`.\n\nStore the cleaned label in `result`: no leading/trailing spaces, all lowercase, and the inner space replaced by an underscore (`"paid_search"`). Use string methods so the same code would work on other labels.',
        starter: 'raw = "  PAID search "\n\nresult = None  # your code here\n',
        solution: 'raw = "  PAID search "\n\nresult = raw.strip().lower().replace(" ", "_")\n',
        hint: 'Chain three methods: `.strip()`, `.lower()`, `.replace(" ", "_")`. Strip first, or the outer spaces become underscores too.',
        explanation: 'Methods run left to right: `strip()` removes outer spaces, `lower()` normalizes case, `replace(" ", "_")` turns the remaining space into an underscore. Order matters: replacing before stripping would give `"__paid_search_"`.',
      },
      {
        id: 'py-1-p3', type: 'python', concept: 'f-strings',
        prompt: 'Account 1 has `balance = 33253.2`.\n\nStore in `result` the string **`Balance: $33,253.20`** (thousands separator and exactly 2 decimals), built with an f-string from the variable.',
        starter: 'balance = 33253.2\n\nresult = None  # your code here\n',
        solution: 'balance = 33253.2\n\nresult = f"Balance: \${balance:,.2f}"\n',
        hint: 'The format spec `:,.2f` adds the comma separator and two decimals. The `$` is plain text before the braces.',
        explanation: '`f"Balance: \${balance:,.2f}"`: the `$` is literal text; `{balance:,.2f}` formats the number with a thousands separator and 2 decimals. Excel equivalent: `="Balance: "&TEXT(A1,"$#,##0.00")`.',
      },
      {
        id: 'py-1-p4', type: 'python', concept: 'type-conversion',
        prompt: 'A billing file stores a charge as text: `raw = "$1,200.50"`.\n\nConvert it to the **float** `1200.5` and store it in `result`.',
        starter: 'raw = "$1,200.50"\n\nresult = None  # your code here\n',
        solution: 'raw = "$1,200.50"\n\nresult = float(raw.replace("$", "").replace(",", ""))\n',
        hint: '`float("$1,200.50")` raises ValueError. Remove the `$` and the comma with `.replace()` first.',
        explanation: '`float(raw.replace("$", "").replace(",", ""))`. Text-to-number conversion fails on any symbol, so strip currency signs and separators first. In py-4 you will wrap this in a reusable `parse_money` function that also handles negatives and blanks.',
      },
      {
        id: 'py-1-p5', type: 'python', concept: 'floor-division-modulo',
        prompt: 'A user\'s total session time is `minutes = 1385`.\n\nStore in `result` the string `"23h 5m"`: whole hours, then the remaining minutes, computed with `//` and `%` (not typed by hand).',
        starter: 'minutes = 1385\n\nresult = None  # your code here\n',
        solution: 'minutes = 1385\n\nhours = minutes // 60\nmins = minutes % 60\nresult = f"{hours}h {mins}m"\n',
        hint: '`minutes // 60` gives whole hours; `minutes % 60` gives the leftover minutes. Combine them with an f-string.',
        explanation: '`1385 // 60 = 23` and `1385 % 60 = 5`, so `f"{hours}h {mins}m"` is `"23h 5m"`. The same pair splits length of stay into weeks and days, or seconds into minutes and seconds.',
      },
    ],
    quiz: [
      {
        id: 'py-1-q1', type: 'mcq', concept: 'floats',
        prompt: 'What does `print(0.1 + 0.2 == 0.3)` print?',
        choices: ['`True`', '`False`', '`0.3`', 'It raises a TypeError'],
        answer: 1,
        explanation: '0.1 and 0.2 have no exact binary representation, so the sum is `0.30000000000000004`, which is not equal to `0.3`. Compare floats with `math.isclose(a, b)` or round both sides. Python never raises an error here; it just compares.',
      },
      {
        id: 'py-1-q2', type: 'mcq', concept: 'floor-division-modulo',
        prompt: 'What are the values of `7 / 2`, `7 // 2` and `-7 // 2`?',
        choices: ['`3.5`, `3`, `-4`', '`3`, `3`, `-3`', '`3.5`, `3`, `-3`', '`3.5`, `3.5`, `-3.5`'],
        answer: 0,
        explanation: '`/` always returns a float (`3.5`). `//` is **floor** division: it rounds down toward minus infinity, so `7 // 2 = 3` but `-7 // 2 = -4` (not -3, which would be truncation toward zero). This matters with negative amounts, such as spending in `transactions`.',
      },
      {
        id: 'py-1-q3', type: 'mcq', concept: 'type-conversion',
        prompt: 'A CSV column has the value `"1,200"`. What does `int("1,200")` do?',
        choices: ['Returns `1200`', 'Returns `1`', 'Raises `ValueError`', 'Returns `None`'],
        answer: 2,
        explanation: '`int()` only accepts digits (with an optional sign and surrounding spaces). The comma makes it raise `ValueError: invalid literal for int()`. Remove it first: `int("1,200".replace(",", ""))`. Python never silently returns None or a partial number here.',
      },
      {
        id: 'py-1-q4', type: 'python', concept: 'string-methods',
        prompt: 'A free-text diagnosis field contains `raw = "  type 2 DIABETES "`.\n\nStore in `result` the cleaned label `"Type 2 Diabetes"` (no outer spaces, each word capitalized), using string methods.',
        starter: 'raw = "  type 2 DIABETES "\n\nresult = None  # your code here\n',
        solution: 'raw = "  type 2 DIABETES "\n\nresult = raw.strip().title()\n',
        explanation: '`raw.strip().title()`. `title()` capitalizes the first letter of each word and lowercases the rest, so it also fixes `DIABETES`. (For real clinical data you would map to standard labels or codes instead, because `title()` turns "COPD" into "Copd".)',
      },
      {
        id: 'py-1-q5', type: 'python', concept: 'f-strings',
        prompt: 'The product team has `pro_users = 207` (Pro, $12/month) and `team_users = 88` (Team, $29/month).\n\nCompute monthly recurring revenue and store in `result` the string **`MRR: $5,036`** (thousands separator, no decimals), built with an f-string.',
        starter: 'pro_users = 207\nteam_users = 88\n\nresult = None  # your code here\n',
        solution: 'pro_users = 207\nteam_users = 88\n\nmrr = 12 * pro_users + 29 * team_users\nresult = f"MRR: \${mrr:,}"\n',
        explanation: '`mrr = 12 * 207 + 29 * 88 = 5036`, then `f"MRR: \${mrr:,}"`. The `,` spec adds the thousands separator to an integer. `f"{mrr:,.0f}"` also works.',
      },
      {
        id: 'py-1-q6', type: 'mcq', concept: 'f-strings',
        prompt: 'What does `f"{0.2534:.1%}"` produce?',
        choices: ['`"0.3%"`', '`"25.3%"`', '`"0.2534%"`', '`"25.34%"`'],
        answer: 1,
        explanation: 'The `%` format spec multiplies by 100 and adds a percent sign; `.1` keeps one decimal, so `25.3%`. Do not multiply by 100 yourself as well, or you get `2534.0%`.',
      },
      {
        id: 'py-1-q7', type: 'multi', concept: 'truthiness',
        prompt: 'Which of these values count as **False** in an `if` statement? Select all that apply.',
        choices: ['`0`', '`""` (empty string)', '`None`', '`"0"`', '`"False"`', '`0.0`'],
        answers: [0, 1, 2, 5],
        explanation: 'Zero numbers (`0`, `0.0`), empty containers and strings (`""`, `[]`, `{}`) and `None` are falsy. **Any non-empty string is truthy**, including `"0"` and `"False"`, a classic bug when flags are read from a CSV as text. Convert first: `int(flag) == 1`.',
      },
      {
        id: 'py-1-q8', type: 'mcq', concept: 'floats',
        prompt: 'You sum 3,000 encounter charges and get `15405397.570000002`. What is the right reaction?',
        choices: ['The data has a corrupted row; find it', 'Normal floating-point error: keep the value and round only when you display or report it', 'Round every charge to 2 decimals before adding to fix it', 'Convert everything to strings before summing'],
        answer: 1,
        explanation: 'Tiny binary representation errors accumulate in float sums; they are expected and harmless for analysis. Round at the end (`round(total, 2)` or `f"{total:,.2f}"`). The charges already have 2 decimals, so rounding each one first does not remove the error, and strings cannot be summed.',
      },
    ],
    takeaways: [
      'Five basic types: int, float, str, bool and None (Python\'s NULL). Data read from files starts as str.',
      '`/` always gives a float; `//` floors (down, even for negatives) and `%` gives the remainder.',
      'Floats are approximate: compare with math.isclose and round only for display.',
      'String methods return new strings; f-strings with `:,.2f` and `:.1%` format numbers for people.',
    ],
    tips: [
      'When a result looks odd, print `type(x)` and `repr(x)`: repr shows hidden spaces and quotes that print hides.',
      'Keep a "messy values" list (`"$1,200.50"`, `""`, `"n/a"`, `" 42 "`) and run every cleaning snippet against it.',
    ],
    reflection: 'Explain to a colleague why 0.1 + 0.2 != 0.3 in Python, and how you would safely compare or report money values in an analysis.',
  },
  // END-OF-LESSONS
];
