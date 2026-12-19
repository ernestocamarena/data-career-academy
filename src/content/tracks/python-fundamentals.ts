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
- Adding up the 2,841 paid amounts in \`encounters.csv\` (you will do it in py-2) gives \`9934588.760000005\`. That's normal; round when you report it.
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
        prompt: 'You add up the 2,841 paid amounts in `encounters.csv` (each with 2 decimals) and get `9934588.760000005`. What is the right reaction?',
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
  // ------------------------------------------------------------------
  {
    id: 'py-2',
    title: 'Lists, tuples and loops',
    minutes: 55,
    objectives: [
      'Create lists, index and slice them, and change them with append, extend and sort',
      'Choose between sort() and sorted(), and between lists and tuples',
      'Write for loops with range, enumerate and zip, and while loops with a stop condition',
      'Accumulate totals, counts and maximums in a loop',
      'Read a CSV file row by row with csv.DictReader and compute a total without pandas',
    ],
    body: `
## Lists: ordered collections

A **list** holds many values in order, inside square brackets. It's the plain-Python version of a column.

\`\`\`pyrun
charges = [386.81, 5848.02, 1204.50, 9120.00, 245.10]

print(len(charges))        # 5 items
print(charges[0])          # first item: indexes start at 0
print(charges[-1])         # last item: negative indexes count from the end
print(charges[1:3])        # slice: items 1 and 2 (the stop index is EXCLUDED)
print(charges[:2], charges[-2:])   # first two, last two
charges[0] = 400.00        # lists are mutable: you can change items
charges
\`\`\`

Slicing \`[start:stop]\` includes \`start\` and excludes \`stop\`, so \`charges[:3]\` is "the first 3" (like \`LIMIT 3\`). An index past the end (\`charges[10]\`) raises **IndexError**, but a slice past the end just returns fewer items.

## Changing lists: append, extend, sort vs sorted

\`\`\`pyrun
event_names = ["signup", "onboarding_complete"]
event_names.append("session_start")              # add ONE item
event_names.extend(["create_project", "upgrade"]) # add each item of another list
print(event_names)

balances = [5769.36, -1250.00, 33253.20, 812.45]
ranked = sorted(balances, reverse=True)   # sorted() returns a NEW list
print("sorted copy:", ranked, "| original:", balances)

balances.sort()                           # .sort() changes the list in place...
oops = balances.sort()                    # ...and returns None
print("in place:", balances, "| oops:", oops)
\`\`\`

- \`append(x)\` adds one item; \`append([1, 2])\` adds a single item that is itself a list. Use \`extend\` to add several.
- \`sorted(x)\` returns a new sorted list and leaves \`x\` alone; \`x.sort()\` sorts \`x\` itself and returns **None**. Writing \`x = x.sort()\` wipes out your data: a very common bug.
- \`sum(x)\`, \`min(x)\`, \`max(x)\`, \`len(x)\` work on any list of numbers.

## Tuples: fixed records

A **tuple** uses parentheses and can't be changed after creation. Use it for a fixed group of values that belong together, like one row: \`("Pro", 12.0)\` or \`(charge, paid)\`. **Unpacking** assigns each part to a name:

\`\`\`python
plan, price = ("Pro", 12.0)
\`\`\`

Functions that return several values (py-4) actually return a tuple.

## for loops, range, enumerate and zip

A \`for\` loop runs its indented block once per item. Indentation (4 spaces) is how Python knows what's inside the loop.

\`\`\`pyrun
charges = [386.81, 5848.02, 1204.50, 9120.00, 245.10]

total = 0                      # accumulator: start at zero...
high = 0                       # ...and a counter
for c in charges:
    total += c                 # same as total = total + c
    if c > 1000:
        high += 1
print(f"Total \${total:,.2f}, {high} charges over $1,000")

for i in range(3):             # range(3) is 0, 1, 2
    print("row", i)

for rank, c in enumerate(sorted(charges, reverse=True), start=1):   # position + value
    print(rank, c)
\`\`\`

\`zip\` walks two lists side by side, like matching two columns row by row:

\`\`\`pyrun
months = ["Jan", "Feb", "Mar", "Apr"]
mrr = [4120, 4385, 4310, 4790]

for m, value in zip(months, mrr):
    print(m, value)

# Month-over-month change: pair each value with the next one
for prev, cur, m in zip(mrr, mrr[1:], months[1:]):
    print(f"{m}: {cur - prev:+}")
\`\`\`

\`zip\` stops at the shorter list, which is exactly why \`zip(mrr, mrr[1:])\` gives "previous, current" pairs: the same idea as SQL's \`LAG()\`.

Two loop controls: \`break\` exits the loop early; \`continue\` skips to the next item. The \`in\` operator checks membership: \`"upgrade" in event_names\` is \`True\` or \`False\` (on lists it scans every item; py-3 shows the faster set version).

## while loops: repeat until a condition changes

Use \`while\` when you don't know the number of steps in advance:

\`\`\`pyrun
balance = 2500.00      # credit card balance
monthly_rate = 0.02    # 2% interest per month
payment = 300
months = 0
while balance > 0:
    balance = balance * (1 + monthly_rate) - payment
    months += 1
print(f"Paid off after {months} months")
\`\`\`

Always make sure something inside the loop moves toward the stop condition, or it runs forever (an **infinite loop**: if a cell never finishes, that's why).

## Reading a CSV without pandas: csv.DictReader

The \`csv\` module reads a file row by row. \`DictReader\` turns each row into a dictionary keyed by the header names (py-3 covers dictionaries; for now, \`row["total_charge"]\` reads that column of the current row).

\`\`\`pyrun
import csv

total_charge = 0.0
n_rows = 0
n_pending = 0
with open("encounters.csv", newline="") as f:     # 'with' closes the file for you
    for row in csv.DictReader(f):
        n_rows += 1
        total_charge += float(row["total_charge"])   # every value is TEXT: convert!
        if row["paid_amount"] == "":                 # an empty cell means NULL (pending)
            n_pending += 1

print(n_rows, "encounters, total billed", f"\${total_charge:,.2f}", "|", n_pending, "pending")
\`\`\`

Things that bite:

- **Every value is a string.** \`row["readmitted_30d"] == 1\` is never true; compare with \`"1"\` or convert with \`int()\`.
- Empty cells are \`""\`, and \`float("")\` raises ValueError, so check for them first.
- \`DictReader\` is used once: after the loop the file is consumed. Re-open it (or store rows in a list with \`list(csv.DictReader(f))\`) to loop again.

Now the same total in pandas, which the next module teaches:

\`\`\`pyrun
import pandas as pd
pd.read_csv("encounters.csv")["total_charge"].sum()
\`\`\`

One line: pandas converts types, treats empty cells as NaN and loops in fast compiled code. You still need loops for logic that doesn't fit a column operation, for interview questions that ban pandas, and to *understand* what pandas does for you.

| Plain Python | pandas | SQL |
|---|---|---|
| loop + \`total += x\` | \`df["x"].sum()\` | \`SUM(x)\` |
| \`if\` inside the loop | boolean filter | \`WHERE\` |
| \`sorted(x, reverse=True)[:5]\` | \`nlargest(5)\` | \`ORDER BY x DESC LIMIT 5\` |

## Common mistakes

- Off-by-one: \`range(1, 10)\` stops at 9; \`x[1:3]\` has two items.
- \`x = x.sort()\` (now \`x\` is None).
- Indentation: a statement meant to run *after* the loop is indented inside it, so it runs every iteration.
- Comparing CSV text to numbers (\`"1" == 1\` is False).

> **Interview tip:** If you're asked to "compute X without pandas", say out loud: "I'll loop once over the rows, keep an accumulator, and convert types as I go." Mention the edge cases (empty values, header row, empty file) before you code. That's what interviewers grade.

> **On the job:** Plain loops still show up in ETL scripts and Airflow tasks that stream large files row by row (finance transaction feeds can be too big to load at once), and in quick checks like "how many claims have no paid amount?" on a file you just received.

> **AI in practice:** AI tools tend to write \`for i in range(len(x))\` loops. They work, but \`for item in x\`, \`enumerate\` and \`zip\` are clearer and less error-prone. Ask the assistant to rewrite in the more Pythonic form, then run both and compare outputs.
`,
    resources: [
      pyDocs('tutorial/datastructures.html', 'Data structures (lists, tuples)'),
      pyDocs('library/csv.html', 'csv module'),
      yt('python for loops lists enumerate zip tutorial', 'Python lists and loops'),
    ],
    practice: [
      {
        id: 'py-2-p1', type: 'python', concept: 'sorting',
        prompt: 'Given the list `charges`, store the **three largest** charges in `result` as a list, **largest first**. Don\'t change the original list.',
        starter: 'charges = [386.81, 5848.02, 1204.5, 9120.0, 245.1, 7311.4, 902.15]\n\nresult = None  # your code here\n',
        solution: 'charges = [386.81, 5848.02, 1204.5, 9120.0, 245.1, 7311.4, 902.15]\n\nresult = sorted(charges, reverse=True)[:3]\n',
        orderMatters: true,
        hint: '`sorted(charges, reverse=True)` returns a new list, largest first. Slice the first 3 with `[:3]`.',
        explanation: '`sorted(charges, reverse=True)[:3]` → `[9120.0, 7311.4, 5848.02]`. This is `ORDER BY total_charge DESC LIMIT 3`. Using `charges.sort(reverse=True)` would also work but changes the original list.',
      },
      {
        id: 'py-2-p2', type: 'python', concept: 'csv-module',
        prompt: 'Using `csv.DictReader` on `encounters.csv` (no pandas), compute the **total `paid_amount`** over all encounters, **skipping pending claims** (empty cells). Store the unrounded float in `result`.',
        starter: 'import csv\n\nresult = 0.0\nwith open("encounters.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        pass  # your code here\n',
        solution: 'import csv\n\nresult = 0.0\nwith open("encounters.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        if row["paid_amount"] != "":\n            result += float(row["paid_amount"])\n',
        hint: 'Inside the loop, skip rows where `row["paid_amount"] == ""`; otherwise add `float(row["paid_amount"])` to `result`.',
        explanation: 'Check for the empty string before converting, because `float("")` raises ValueError. The total is about $9,934,588.76 (Python shows `9934588.760000005`: the float noise from py-1, so round only for display). In SQL, `SUM(paid_amount)` ignores NULLs automatically; in pandas, `.sum()` skips NaN. In plain Python you handle missing values yourself.',
      },
      {
        id: 'py-2-p3', type: 'python', concept: 'zip',
        prompt: 'Monthly MRR is in two parallel lists. Store in `result` the **list of months whose MRR was higher than the previous month**, in calendar order. (January has no previous month, so it is never included.)',
        starter: 'months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]\nmrr = [4120, 4385, 4310, 4790, 4790, 5012]\n\nresult = []\n# your code here\n',
        solution: 'months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]\nmrr = [4120, 4385, 4310, 4790, 4790, 5012]\n\nresult = []\nfor prev, cur, m in zip(mrr, mrr[1:], months[1:]):\n    if cur > prev:\n        result.append(m)\n',
        orderMatters: true,
        hint: '`zip(mrr, mrr[1:], months[1:])` gives (previous, current, month) triples starting at February. Append the month when current > previous.',
        explanation: 'Pairing a list with itself shifted by one (`zip(x, x[1:])`) is the plain-Python `LAG()`. Feb, Apr and Jun grew; Mar fell and May was flat (equal is not "higher"). Result: `["Feb", "Apr", "Jun"]`.',
      },
      {
        id: 'py-2-p4', type: 'python', concept: 'while-loop',
        prompt: 'A savings account starts at `balance = 5000` and earns **4.5% per year**, compounded yearly. Using a `while` loop, store in `result` the number of **full years** until the balance is **at least $10,000**.',
        starter: 'balance = 5000\nrate = 0.045\nyears = 0\n\n# your loop here\n\nresult = None\n',
        solution: 'balance = 5000\nrate = 0.045\nyears = 0\n\nwhile balance < 10000:\n    balance = balance * (1 + rate)\n    years += 1\n\nresult = years\n',
        hint: 'Loop `while balance < 10000:`, multiply the balance by `1 + rate` and add 1 to `years` each time. Then `result = years`.',
        explanation: 'It takes **16** years (after 15 years the balance is about $9,676). Check against the "rule of 72": 72 / 4.5 ≈ 16. A `while` loop fits because the number of iterations is not known in advance.',
      },
      {
        id: 'py-2-p5', type: 'python', concept: 'csv-module',
        prompt: 'Using `csv.DictReader` on `encounters.csv`, count the encounters that are **Inpatient** and have `readmitted_30d` equal to 1. Store the count (an int) in `result`.\n\nCareful: the `csv` module gives you text.',
        starter: 'import csv\n\nresult = 0\nwith open("encounters.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        if row["encounter_type"] == "Inpatient" and row["readmitted_30d"] == 1:\n            result += 1\n',
        solution: 'import csv\n\nresult = 0\nwith open("encounters.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        if row["encounter_type"] == "Inpatient" and row["readmitted_30d"] == "1":\n            result += 1\n',
        hint: 'The starter runs but returns 0. Why? What type is `row["readmitted_30d"]`?',
        explanation: 'The starter compares the **string** `"1"` with the **integer** `1`, which is always False, so it silently counts 0. Compare with `"1"` or convert with `int(row["readmitted_30d"]) == 1`. There are 62 readmissions. Silent wrong answers like this are worse than errors: sanity-check that counts are not zero.',
      },
    ],
    quiz: [
      {
        id: 'py-2-q1', type: 'mcq', concept: 'sorting',
        prompt: 'What does this print?\n\n```python\nbalances = [300, 100, 200]\nbalances = balances.sort()\nprint(balances)\n```',
        choices: ['`[100, 200, 300]`', '`[300, 200, 100]`', '`None`', 'It raises an error'],
        answer: 2,
        explanation: '`.sort()` sorts in place and returns `None`; assigning that back replaces the list with `None`. Use either `balances.sort()` on its own line or `balances = sorted(balances)`.',
      },
      {
        id: 'py-2-q2', type: 'mcq', concept: 'indexing-slicing',
        prompt: 'Given `events = ["signup", "onboarding_complete", "session_start", "create_project", "upgrade"]`, what is `events[1:3]`?',
        choices: ['`["signup", "onboarding_complete", "session_start"]`', '`["onboarding_complete", "session_start"]`', '`["onboarding_complete", "session_start", "create_project"]`', '`["session_start"]`'],
        answer: 1,
        explanation: 'Indexes start at 0 and the stop index is excluded, so `[1:3]` returns items 1 and 2: `"onboarding_complete"` and `"session_start"`. The length of a slice is always stop − start.',
      },
      {
        id: 'py-2-q3', type: 'mcq', concept: 'list-methods',
        prompt: 'What is `len(names)` after this code?\n\n```python\nnames = ["FreshMart", "Taco Lab"]\nnames.append(["StreamFlix", "FiberNet"])\n```',
        choices: ['2', '3', '4', 'It raises an error'],
        answer: 1,
        explanation: '`append` adds its argument as **one** item, here a nested list, so the length is 3. `extend(["StreamFlix", "FiberNet"])` would add two items (length 4).',
      },
      {
        id: 'py-2-q4', type: 'python', concept: 'csv-module',
        prompt: 'Using `csv.DictReader` on `transactions.csv` (no pandas), compute the total **Dining** spend as a **positive** number (spending amounts are stored as negatives). Store the unrounded float in `result`.',
        starter: 'import csv\n\nresult = None  # your code here\n',
        solution: 'import csv\n\nresult = 0.0\nwith open("transactions.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        if row["category"] == "Dining":\n            result -= float(row["amount"])  # spending is negative, so subtracting adds it as a positive\n',
        explanation: 'Loop over rows, keep those with `category == "Dining"`, convert `amount` to float and subtract it: spending is stored as a negative number, so subtracting it grows a positive total. Total ≈ $48,181.61. SQL: `SELECT -SUM(amount) FROM transactions WHERE category = \'Dining\'`.',
      },
      {
        id: 'py-2-q5', type: 'python', concept: 'accumulator',
        prompt: 'Daily signups for a week are in `signups`. Store in `result` the **running total** as a list (day 1, day 1–2, day 1–3, …), in order.',
        starter: 'signups = [12, 9, 15, 4, 11, 20, 7]\n\nresult = None  # your code here\n',
        solution: 'signups = [12, 9, 15, 4, 11, 20, 7]\n\nresult = []\nrunning = 0\nfor n in signups:\n    running += n\n    result.append(running)\n',
        orderMatters: true,
        explanation: 'Keep an accumulator and append it after each addition: `[12, 21, 36, 40, 51, 71, 78]`. This is `SUM(x) OVER (ORDER BY day)` in SQL and `.cumsum()` in pandas. (`itertools.accumulate(signups)` also does it.)',
      },
      {
        id: 'py-2-q6', type: 'mcq', concept: 'csv-module',
        prompt: 'With `csv.DictReader`, the test `if row["is_fraud"] == 1:` never matches, even though the file has fraud rows. Why?',
        choices: ['DictReader skips the first data row', 'Every value from DictReader is a string, so `"1" == 1` is False', '`is_fraud` must be accessed as `row.is_fraud`', 'You need `is` instead of `==`'],
        answer: 1,
        explanation: 'The `csv` module does no type conversion: every field is text. Compare with `"1"` or convert with `int(row["is_fraud"])`. DictReader uses the header row for keys and reads every data row; `is` checks identity, not equality, and must not be used to compare values.',
      },
      {
        id: 'py-2-q7', type: 'python', concept: 'csv-module',
        prompt: 'Using `csv.DictReader` on `accounts.csv`, find the **largest balance among Savings accounts**. Store it as a float in `result`.',
        starter: 'import csv\n\nresult = None  # your code here\n',
        solution: 'import csv\n\nresult = None\nwith open("accounts.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        if row["account_type"] == "Savings":\n            bal = float(row["balance"])\n            if result is None or bal > result:\n                result = bal\n',
        explanation: 'Track the maximum: start with `None` (or collect Savings balances in a list and call `max()`). Convert before comparing: comparing strings is alphabetical, so `"9000" > "10000"` is True. The answer is $95,233.13.',
      },
      {
        id: 'py-2-q8', type: 'mcq', concept: 'range',
        prompt: 'What does `list(range(1, 10, 3))` return?',
        choices: ['`[1, 4, 7]`', '`[1, 4, 7, 10]`', '`[3, 6, 9]`', '`[1, 3, 9]`'],
        answer: 0,
        explanation: '`range(start, stop, step)` starts at 1, adds 3 each time, and stops **before** 10: `[1, 4, 7]`.',
      },
    ],
    takeaways: [
      'Lists are ordered and mutable; index from 0, slices exclude the stop index.',
      'sorted() returns a new list; .sort() changes the list and returns None.',
      'for + an accumulator is how you sum, count and track maximums; zip pairs lists and enumerate numbers items.',
      'csv.DictReader gives text: convert types and handle empty cells yourself (pandas does this for you).',
    ],
    tips: [
      'Before a loop over a big file, test the logic on the first 5 rows (`if n_rows == 5: break`).',
    ],
    reflection: 'Describe, step by step, how you would total the paid amounts in a CSV file with only the csv module, and what pandas would do for you instead.',
  },
  // ------------------------------------------------------------------
  {
    id: 'py-3',
    title: 'Dictionaries, sets and counting',
    minutes: 55,
    objectives: [
      'Look up, add and update values in a dictionary, and use get() for missing keys',
      'Count and group rows with dicts, collections.Counter and defaultdict (plain-Python GROUP BY)',
      'Use sets for unique values, fast membership tests and set operations',
      'Use a dict as a lookup table to "join" two files',
      'Navigate nested, JSON-like records',
    ],
    body: `
## Dictionaries: key → value lookups

A **dictionary** (\`dict\`) maps **keys** to **values**, inside curly braces. Think of it as a two-column lookup table, or Excel's VLOOKUP built into the language.

\`\`\`pyrun
plan_price = {"Free": 0, "Pro": 12, "Team": 29}

print(plan_price["Pro"])                 # look up by key
plan_price["Enterprise"] = 99            # add (or overwrite) a key
print("Team" in plan_price)              # 'in' checks KEYS

print(plan_price.get("Starter"))         # missing key -> None (no error)
print(plan_price.get("Starter", 0))      # ...or a default you choose
# plan_price["Starter"]                  # would raise KeyError

for plan, price in plan_price.items():   # loop over key, value pairs
    print(f"{plan:<11}\${price:>3}")
\`\`\`

- Keys are unique; assigning to an existing key **overwrites** it.
- Keys must be immutable (str, int, tuple). Values can be anything, including lists and other dicts.
- \`d[key]\` raises **KeyError** when the key is missing; \`d.get(key, default)\` doesn't.
- \`.keys()\`, \`.values()\` and \`.items()\` give you the keys, the values, or (key, value) pairs.
- Dicts remember insertion order (Python 3.7+).

## Counting: the most common pattern in data code

Counting "how many of each" is \`GROUP BY x\` + \`COUNT(*)\`. In plain Python there are three ways, from manual to easiest:

\`\`\`pyrun
import csv
from collections import Counter

with open("events.csv", newline="") as f:
    rows = list(csv.DictReader(f))        # keep the rows in a list so we can reuse them

# 1) Plain dict with get()
counts = {}
for row in rows:
    name = row["event_name"]
    counts[name] = counts.get(name, 0) + 1
print(counts)

# 2) Counter does the same in one line, and sorts for you
c = Counter(row["event_name"] for row in rows)
c.most_common(3)                          # top 3, like ORDER BY COUNT(*) DESC LIMIT 3
\`\`\`

\`counts.get(name, 0) + 1\` reads "current count, or 0 if this is the first time, plus one". \`Counter\` is a dict subclass, so everything you know about dicts still works on it (\`c["upgrade"]\`, \`c.items()\`), and a missing key returns 0 instead of raising KeyError.

## Grouping: defaultdict(list) and dict of lists

To compute anything other than a count per group (sum, average, max), collect the values per key first. \`defaultdict(list)\` creates an empty list the first time you touch a key:

\`\`\`pyrun
import csv
from collections import defaultdict

charges_by_type = defaultdict(list)
with open("encounters.csv", newline="") as f:
    for row in csv.DictReader(f):
        charges_by_type[row["encounter_type"]].append(float(row["total_charge"]))

for enc_type, charges in charges_by_type.items():
    avg = sum(charges) / len(charges)
    print(f"{enc_type:<11} n={len(charges):>5}  avg=\${avg:>9,.2f}")
\`\`\`

That loop is \`SELECT encounter_type, COUNT(*), AVG(total_charge) FROM encounters GROUP BY encounter_type\`. Without \`defaultdict\` you'd write \`d.setdefault(key, []).append(value)\`, which does the same thing on a normal dict. \`defaultdict(int)\` and \`defaultdict(float)\` start counts and sums at zero.

## Dicts as lookup tables: a join without pandas

Load the small table into a dict keyed by its ID, then look up each row of the big table. This is a LEFT JOIN (or VLOOKUP):

\`\`\`pyrun
import csv
from collections import defaultdict

with open("customers.csv", newline="") as f:
    segment_of = {row["customer_id"]: row["segment"] for row in csv.DictReader(f)}   # id -> segment

balance_by_segment = defaultdict(float)
with open("accounts.csv", newline="") as f:
    for row in csv.DictReader(f):
        seg = segment_of.get(row["customer_id"], "Unknown")   # the lookup
        balance_by_segment[seg] += float(row["balance"])

{seg: round(total, 2) for seg, total in balance_by_segment.items()}
\`\`\`

(The \`{… for … in …}\` lines are **dict comprehensions**, covered in py-5. Read them as "build a dict from this loop".) A dict lookup takes the same tiny time whether the dict has 10 keys or 10 million, which is why this pattern scales.

## Sets: unique values and set math

A **set** is an unordered collection of **unique** values: \`{1, 2, 3}\` or \`set(some_list)\`. Use it to:

- **deduplicate**: \`set(patient_ids)\` (like \`SELECT DISTINCT\`; \`len(set(x))\` is \`COUNT(DISTINCT x)\`)
- **test membership fast**: \`x in some_set\` is instant; \`x in some_list\` scans the whole list
- **compare groups** with set operations:

| Operation | Operator | Meaning | SQL idea |
|---|---|---|---|
| intersection | \`a & b\` | in both | INNER JOIN / INTERSECT |
| union | \`a \\| b\` | in either | UNION |
| difference | \`a - b\` | in a but not b | EXCEPT / anti-join |
| symmetric difference | \`a ^ b\` | in exactly one | |

\`\`\`pyrun
import csv

er, inpatient = set(), set()          # empty sets (note: {} is an empty DICT)
with open("encounters.csv", newline="") as f:
    for row in csv.DictReader(f):
        if row["encounter_type"] == "Emergency":
            er.add(row["patient_id"])
        elif row["encounter_type"] == "Inpatient":
            inpatient.add(row["patient_id"])

print("ER patients:", len(er), "| inpatient patients:", len(inpatient))
print("both ER and inpatient:", len(er & inpatient))
print("ER but never admitted:", len(er - inpatient))
print("either:", len(er | inpatient))
\`\`\`

Sets have no order and no indexing (\`s[0]\` fails). Sort them when you need to display them: \`sorted(s)\`.

## Nested, JSON-like records

APIs, event trackers and EHR exports send **JSON**: dicts inside lists inside dicts. In Python, JSON becomes exactly that.

\`\`\`pyrun
import json

payload = '{"user_id": 2, "device": "iOS", "subscription": {"plan": "Pro", "monthly_price": 12, "status": "canceled"}, "events": [{"name": "signup", "time": "2025-05-01 09:14:00"}, {"name": "upgrade", "time": "2025-05-23 10:02:00"}]}'

user = json.loads(payload)             # JSON text -> Python dict
print(user["subscription"]["plan"])    # chain lookups to go deeper
print([e["name"] for e in user["events"]])
print(user.get("referrer", {}).get("source", "unknown"))   # safe access to optional nested keys
print(json.dumps(user["subscription"]))                    # Python -> JSON text
\`\`\`

## Common mistakes

- \`{}\` is an empty **dict**; an empty set is \`set()\`.
- Using a list for membership tests inside a loop: \`if user_id in seen_list\` over 100,000 rows is slow; use a set.
- Using \`d[key]\` on data where keys can be missing: use \`get\`, or check \`if key in d\`.
- Lists can't be dict keys or set members (they're mutable). Use a tuple: \`(patient_id, encounter_date)\`.

> **Interview tip:** "Count the frequency of X" or "find the items in A but not B" are the most common pure-Python screen questions. Reach for \`Counter\` and sets, and say why: "a dict lookup is O(1) on average, so this is one pass over the data."

> **On the job:** Product analysts use sets for funnel logic ("users who signed up AND upgraded"), healthcare analysts for cohort overlap ("patients with ER visits AND an admission"), and finance teams for reconciliation ("transaction IDs in the bank file but not in the ledger").

> **AI in practice:** When an AI assistant writes a lookup loop like \`for c in customers: if c["id"] == row["customer_id"]\` inside another loop, that's a slow nested scan. Ask it to build a dict keyed by ID first, then verify both versions give the same totals.
`,
    resources: [
      pyDocs('tutorial/datastructures.html', 'Data structures (dictionaries, sets)'),
      pyDocs('library/collections.html', 'collections: Counter, defaultdict'),
      yt('python dictionaries sets Counter defaultdict tutorial', 'Python dictionaries, sets and Counter'),
    ],
    practice: [
      {
        id: 'py-3-p1', type: 'python', concept: 'counter',
        prompt: 'Using `csv.DictReader` on `transactions.csv`, count the transactions in each `category`. Store a dict `{category: count}` in `result` (a `Counter` is fine).',
        starter: 'import csv\nfrom collections import Counter\n\nresult = None  # your code here\n',
        solution: 'import csv\nfrom collections import Counter\n\nwith open("transactions.csv", newline="") as f:\n    result = Counter(row["category"] for row in csv.DictReader(f))\n',
        hint: 'Inside the `with` block, `Counter(row["category"] for row in csv.DictReader(f))` counts in one line. Or loop and use `counts[k] = counts.get(k, 0) + 1`.',
        explanation: '`Counter(row["category"] for row in reader)` is `SELECT category, COUNT(*) … GROUP BY category`. Deposit has 971 rows; the spending categories have 660–752 each. A Counter is a dict, so it compares equal to the plain-dict version.',
      },
      {
        id: 'py-3-p2', type: 'python', concept: 'grouping',
        prompt: 'Using `csv.DictReader` on `encounters.csv`, compute the **average `total_charge` per `encounter_type`**. Store a dict `{encounter_type: average}` (unrounded floats) in `result`.',
        starter: 'import csv\nfrom collections import defaultdict\n\nresult = None  # your code here\n',
        solution: 'import csv\nfrom collections import defaultdict\n\ncharges = defaultdict(list)\nwith open("encounters.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        charges[row["encounter_type"]].append(float(row["total_charge"]))\n\nresult = {}\nfor t, values in charges.items():\n    result[t] = sum(values) / len(values)\n',
        hint: 'Collect charges into `defaultdict(list)` keyed by type, then loop over `.items()` and divide `sum(values)` by `len(values)`.',
        explanation: 'Group first (dict of lists), then aggregate each list. Inpatient averages far more than Telehealth, as you saw in SQL. An alternative that uses less memory keeps two dicts, `sums` and `counts`, and divides at the end.',
      },
      {
        id: 'py-3-p3', type: 'python', concept: 'sets',
        prompt: 'Using `encounters.csv`, how many **distinct patients** had at least one **Emergency** encounter **and** at least one **Inpatient** encounter? Store the int in `result`.',
        starter: 'import csv\n\ner = set()\ninpatient = set()\n# your code here\n\nresult = None\n',
        solution: 'import csv\n\ner = set()\ninpatient = set()\nwith open("encounters.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        if row["encounter_type"] == "Emergency":\n            er.add(row["patient_id"])\n        elif row["encounter_type"] == "Inpatient":\n            inpatient.add(row["patient_id"])\n\nresult = len(er & inpatient)\n',
        hint: 'Add `patient_id` to the right set in the loop, then take the intersection with `&` and its `len`.',
        explanation: 'Two sets of patient IDs and an intersection: `len(er & inpatient)` = 168. In SQL you would use `INTERSECT` or a self-join on patient_id. Sets dedupe automatically, so patients with several ER visits are counted once.',
      },
      {
        id: 'py-3-p4', type: 'python', concept: 'dict-get',
        prompt: 'Using `users.csv` and the `plan_price` dict, add up the monthly price of every user\'s `current_plan`. Plans missing from the dict count as **0**. Store the total in `result`.',
        starter: 'import csv\n\nplan_price = {"Pro": 12, "Team": 29}   # Free is deliberately missing\n\nresult = 0\nwith open("users.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        result += plan_price[row["current_plan"]]\n',
        solution: 'import csv\n\nplan_price = {"Pro": 12, "Team": 29}   # Free is deliberately missing\n\nresult = 0\nwith open("users.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        result += plan_price.get(row["current_plan"], 0)\n',
        hint: 'The starter raises KeyError on the first Free user. Which dict method returns a default instead?',
        explanation: '`plan_price.get(plan, 0)` returns 0 for Free instead of raising KeyError. Total: 212 × 12 + 83 × 29 = 4,951. Analyst caution: this is not true MRR, because 64 canceled users still show a paid `current_plan` (a known quirk of this data); real MRR should come from active rows in `subscriptions`.',
      },
      {
        id: 'py-3-p5', type: 'python', concept: 'nested-records',
        prompt: 'A customer record arrives as nested JSON-like data (below). Store in `result` the **total balance of the non-credit-card accounts** (Checking and Savings).',
        starter: 'customer = {\n    "customer_id": 1,\n    "name": "Fatima Martinez",\n    "segment": "Affluent",\n    "accounts": [\n        {"account_id": 1, "type": "Checking", "balance": 33253.2},\n        {"account_id": 2, "type": "Savings", "balance": 5769.36},\n        {"account_id": 3, "type": "Credit Card", "balance": -1250.75},\n    ],\n}\n\nresult = None  # your code here\n',
        solution: 'customer = {\n    "customer_id": 1,\n    "name": "Fatima Martinez",\n    "segment": "Affluent",\n    "accounts": [\n        {"account_id": 1, "type": "Checking", "balance": 33253.2},\n        {"account_id": 2, "type": "Savings", "balance": 5769.36},\n        {"account_id": 3, "type": "Credit Card", "balance": -1250.75},\n    ],\n}\n\nresult = 0\nfor acct in customer["accounts"]:\n    if acct["type"] != "Credit Card":\n        result += acct["balance"]\n',
        hint: '`customer["accounts"]` is a list of dicts. Loop over it and add `acct["balance"]` when `acct["type"] != "Credit Card"`.',
        explanation: 'Go one level down (`customer["accounts"]`), loop over the list, filter, and accumulate: 33,253.20 + 5,769.36 = 39,022.56. Nested data like this is what you get from banking and EHR APIs; pandas `json_normalize` flattens it when there are many records.',
      },
    ],
    quiz: [
      {
        id: 'py-3-q1', type: 'mcq', concept: 'dict-get',
        prompt: 'With `plan_price = {"Free": 0, "Pro": 12, "Team": 29}`, what do `plan_price.get("Enterprise")` and `plan_price["Enterprise"]` do?',
        choices: ['Both return `None`', '`get` returns `None`; the bracket lookup raises `KeyError`', 'Both raise `KeyError`', '`get` returns `0`; the bracket lookup returns `None`'],
        answer: 1,
        explanation: '`get` returns `None` (or the default you pass as the second argument) for a missing key; square brackets raise `KeyError`. `get` returns 0 only if you ask for it: `plan_price.get("Enterprise", 0)`.',
      },
      {
        id: 'py-3-q2', type: 'mcq', concept: 'sets',
        prompt: '`signed_up = {1, 2, 3, 4, 5}` and `upgraded = {2, 5, 9}`. What is `upgraded - signed_up`?',
        choices: ['`{9}`', '`{1, 3, 4}`', '`{2, 5}`', '`{1, 2, 3, 4, 5, 9}`'],
        answer: 0,
        explanation: 'Difference keeps items in the **left** set that are not in the right one: user 9 upgraded without a signup record, a data-quality red flag worth investigating. `signed_up - upgraded` is `{1, 3, 4}`, `&` gives `{2, 5}` and `|` gives the union.',
      },
      {
        id: 'py-3-q3', type: 'python', concept: 'sets',
        prompt: 'Using `events.csv`, count the **distinct users** who have at least one `share_project` event. Store the int in `result`.',
        starter: 'import csv\n\nresult = None  # your code here\n',
        solution: 'import csv\n\nsharers = set()\nwith open("events.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        if row["event_name"] == "share_project":\n            sharers.add(row["user_id"])\n\nresult = len(sharers)\n',
        explanation: 'Add each sharing user_id to a set and take its length: `COUNT(DISTINCT user_id)`. 683 users shared at least once. Counting rows instead (1,578) would count events, not users.',
      },
      {
        id: 'py-3-q4', type: 'python', concept: 'counter',
        prompt: 'Using `transactions.csv`, find the **3 merchants with the most transactions, excluding deposits** (`category` "Deposit"). Store `Counter.most_common(3)` style output in `result`: a list of `(merchant, count)` pairs, most frequent first.',
        starter: 'import csv\nfrom collections import Counter\n\nresult = None  # your code here\n',
        solution: 'import csv\nfrom collections import Counter\n\nc = Counter()\nwith open("transactions.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        if row["category"] != "Deposit":\n            c[row["merchant"]] += 1\n\nresult = c.most_common(3)\n',
        orderMatters: true,
        explanation: 'Filter, count, then `most_common(3)`: Wellness Pharmacy (374), Lakeside Clinic (368), CinemaMax (261). `Counter()[key] += 1` works even for new keys because a missing key counts as 0.',
      },
      {
        id: 'py-3-q5', type: 'python', concept: 'sets',
        prompt: 'Using `events.csv`, how many users have a `signup` event but **no** `session_start` event ever? Store the int in `result`.',
        starter: 'import csv\n\nresult = None  # your code here\n',
        solution: 'import csv\n\nsignups, sessions = set(), set()\nwith open("events.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        if row["event_name"] == "signup":\n            signups.add(row["user_id"])\n        elif row["event_name"] == "session_start":\n            sessions.add(row["user_id"])\n\nresult = len(signups - sessions)\n',
        explanation: 'Set difference is an anti-join (`LEFT JOIN … WHERE s.user_id IS NULL` or `NOT EXISTS`): 388 signups never started a session. In a funnel review, that is the first drop-off to investigate.',
      },
      {
        id: 'py-3-q6', type: 'mcq', concept: 'sets',
        prompt: 'You loop over 2 million events and need to check "have I already seen this user_id?" on every row. Which structure should hold the IDs you\'ve seen?',
        choices: ['A list, because it keeps the order', 'A set, because membership checks are fast regardless of size', 'A tuple, because it is immutable', 'A string with IDs separated by commas'],
        answer: 1,
        explanation: '`x in some_set` uses hashing and takes about the same time no matter how many items there are. `x in some_list` scans item by item, so the loop becomes quadratic (hours instead of seconds). Tuples and strings scan too.',
      },
      {
        id: 'py-3-q7', type: 'multi', concept: 'dict-keys',
        prompt: 'Which of these can be used as **dictionary keys**? Select all that apply.',
        choices: ['`"E11.9"` (a string)', '`1042` (an int)', '`(8, "2024-11-18")` (a tuple)', '`[8, "2024-11-18"]` (a list)', '`{"patient_id": 8}` (a dict)'],
        answers: [0, 1, 2],
        explanation: 'Keys must be hashable (immutable): strings, numbers and tuples of those work. Lists and dicts are mutable and raise `TypeError: unhashable type`. A tuple like `(patient_id, encounter_date)` is the way to use a composite key.',
      },
      {
        id: 'py-3-q8', type: 'python', concept: 'lookup-join',
        prompt: 'Join two files without pandas: build a dict from `customers.csv` mapping `customer_id` → `segment`, then loop over `accounts.csv` and add up `balance` per segment. Store a dict `{segment: total_balance}` (unrounded) in `result`.',
        starter: 'import csv\nfrom collections import defaultdict\n\nresult = None  # your code here\n',
        solution: 'import csv\nfrom collections import defaultdict\n\nsegment_of = {}\nwith open("customers.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        segment_of[row["customer_id"]] = row["segment"]\n\ntotals = defaultdict(float)\nwith open("accounts.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        segment = segment_of[row["customer_id"]]\n        totals[segment] += float(row["balance"])\n\nresult = dict(totals)\n',
        explanation: 'The small table becomes a lookup dict (a VLOOKUP / LEFT JOIN), then you aggregate the big table by the looked-up key. Totals: Affluent ≈ $2.99M, Private ≈ $2.60M, Mass ≈ $1.68M. Private has only 35 of the 400 customers (under 9%) but nearly as much money as Affluent, a typical wealth-management pattern.',
      },
    ],
    takeaways: [
      'A dict maps keys to values; get(key, default) avoids KeyError on missing keys.',
      'Counter counts, defaultdict(list) groups: together they are plain-Python GROUP BY.',
      'Sets dedupe and test membership fast; & | - are INTERSECT, UNION and EXCEPT.',
      'Build a dict keyed by ID to join two files in one pass; JSON maps directly to nested dicts and lists.',
    ],
    tips: [
      'When you write `if x in something` inside a loop, ask: is `something` a set or a dict? If it is a list, change it.',
    ],
    reflection: 'Explain how you would find patients who had an ER visit but never an inpatient stay using only sets, and how that maps to a SQL query.',
  },
  // ------------------------------------------------------------------
  {
    id: 'py-4',
    title: 'Functions and modules',
    minutes: 55,
    objectives: [
      'Define functions with parameters, default values and docstrings, and return (not print) results',
      'Return several values at once and explain local vs global scope',
      'Use lambda functions as sort keys for sorted(), max() and min()',
      'Import and use standard modules: math, statistics, datetime and collections',
      'Write a reusable cleaning function and test it with assert, including edge cases',
    ],
    body: `
## Why functions?

The moment you copy-paste a block of code to run it on a second column, write a **function** instead. Functions give a name to a piece of logic, so you write it once, test it once, and reuse it everywhere: in a notebook, in a pandas \`.apply\`, in a scheduled report.

\`\`\`pyrun
def collection_rate(charge, paid):
    """Share of the billed charge that was collected (0-1)."""
    return paid / charge

rate = collection_rate(9500.0, 6745.5)      # call it with arguments
print(f"{rate:.1%}")
print(collection_rate(386.81, 224.90))      # reuse with other values
help(collection_rate)                       # the docstring is the built-in documentation
\`\`\`

Anatomy: \`def name(parameters):\`, an indented body, and \`return value\`. The triple-quoted string right after the \`def\` line is the **docstring**: say what the function expects and returns.

## return vs print

\`print\` shows a value on screen; \`return\` hands it back to the caller so other code can use it. A function without \`return\` returns **None**.

\`\`\`pyrun
def total_print(values):
    print(sum(values))         # shows it... and returns None

def total_return(values):
    return sum(values)

a = total_print([10, 20])
b = total_return([10, 20])
print("a =", a, "| b =", b)
print("b * 2 =", b * 2)        # a * 2 would raise TypeError: None * int
\`\`\`

Rule of thumb: functions **return**; only the top-level script prints. \`return\` also exits the function immediately.

## Parameters, defaults and keyword arguments

\`\`\`pyrun
def fmt_money(amount, decimals=2, symbol="$"):
    """Format a number as money, e.g. 1234.5 -> '$1,234.50'."""
    return f"{symbol}{amount:,.{decimals}f}"

print(fmt_money(1234.5))                    # defaults used
print(fmt_money(1234.5, decimals=0))        # keyword argument: clear at the call site
print(fmt_money(980, symbol="€"))
\`\`\`

- Parameters with defaults go **after** those without.
- Keyword arguments (\`decimals=0\`) make calls readable and order-independent.
- Never use a mutable default like \`def f(items=[])\`: the same list is shared by every call. Use \`items=None\` and create the list inside.

## Returning several values

Return a tuple and unpack it at the call site:

\`\`\`pyrun
import statistics

def summarize(values):
    """Return (n, mean, median, sample stdev) of a list of numbers."""
    return len(values), statistics.mean(values), statistics.median(values), statistics.stdev(values)

charges = [386.81, 5848.02, 1204.5, 9120.0, 245.1, 7311.4, 902.15]
n, mean, median, sd = summarize(charges)
print(f"n={n} mean={mean:,.2f} median={median:,.2f} sd={sd:,.2f}")
\`\`\`

The \`statistics\` module is the stats track in plain Python: \`mean\`, \`median\`, \`mode\`, \`stdev\` (sample, like Excel STDEV.S), \`pstdev\` (population), \`quantiles\`, \`correlation\`.

## Scope: what a function can see

Variables created inside a function are **local**: they vanish when it returns, and they don't change variables with the same name outside. A function can *read* outer (global) variables, but relying on that makes code fragile. Pass what a function needs as parameters, and return what it produces.

\`\`\`python
threshold = 1000
def flag(charge):
    threshold = 5000          # a NEW local variable; the global one is untouched
    return charge > threshold
flag(2000)   # False
threshold    # still 1000
\`\`\`

## lambda: tiny functions for sort keys

\`lambda args: expression\` makes a one-line function without a name. Its main use for analysts is the \`key=\` argument of \`sorted\`, \`max\` and \`min\`, which says **what to compare**:

\`\`\`pyrun
accounts = [
    {"account_id": 1, "type": "Checking", "balance": 33253.20},
    {"account_id": 2, "type": "Savings", "balance": 5769.36},
    {"account_id": 3, "type": "Credit Card", "balance": -1250.75},
]
by_balance = sorted(accounts, key=lambda a: a["balance"], reverse=True)
print([a["account_id"] for a in by_balance])

print(max(accounts, key=lambda a: a["balance"])["type"])        # the whole record with the max
print(sorted([("Pro", 212), ("Team", 83), ("Free", 1205)], key=lambda t: t[1]))   # sort pairs by the 2nd item
\`\`\`

\`key=lambda a: (a["type"], -a["balance"])\` sorts by type, then balance descending: a tuple key is like \`ORDER BY type, balance DESC\`.

## Modules: Python's standard toolbox

\`import\` loads a module. Three styles:

\`\`\`python
import math                          # use as math.ceil(...)
from statistics import mean, median  # use as mean(...)
import datetime as dt                # alias: dt.date(...)
\`\`\`

\`\`\`pyrun
import math
from datetime import date, datetime, timedelta
from collections import Counter

print(math.ceil(1385 / 60), math.floor(4.7), math.sqrt(2500), math.log(100, 10))

signup = date.fromisoformat("2025-05-01")
upgrade = date.fromisoformat("2025-05-23")
print("days to upgrade:", (upgrade - signup).days)
print("30 days after signup:", signup + timedelta(days=30))

t = datetime.strptime("2025-09-06 10:57:00", "%Y-%m-%d %H:%M:%S")
print(t.hour, t.strftime("%b %Y"), t.weekday())   # weekday(): Monday = 0
Counter(["Pro", "Free", "Free", "Team", "Free"]).most_common(1)
\`\`\`

| Module | Analyst uses |
|---|---|
| \`math\` | \`ceil\`, \`floor\`, \`sqrt\`, \`log\`, \`isclose\` |
| \`statistics\` | \`mean\`, \`median\`, \`stdev\`, \`quantiles\` |
| \`datetime\` | parse dates, date differences (tenure, days to upgrade), add \`timedelta\` |
| \`collections\` | \`Counter\`, \`defaultdict\` |
| \`csv\`, \`json\` | read files and API payloads |

Your own \`.py\` files are modules too: put \`parse_money\` in \`cleaning.py\`, then \`from cleaning import parse_money\` in every notebook.

## A reusable cleaning function, tested with assert

\`assert condition, "message"\` does nothing when the condition is true and stops with an AssertionError (and your message) when it's false. A few asserts are the cheapest unit tests there are. Test the **normal case and the edge cases**: blanks, negatives, zero, odd formats.

\`\`\`pyrun
def parse_money(text):
    """'$1,200.50' -> 1200.5; '(45.00)' -> -45.0; blank or None -> None."""
    if text is None or text.strip() == "":
        return None
    s = text.strip()
    negative = s.startswith("(") and s.endswith(")")   # accounting format for negatives
    s = s.strip("()").replace("$", "").replace(",", "")
    value = float(s)
    return -value if negative else value

assert parse_money("$1,200.50") == 1200.5
assert parse_money("(45.00)") == -45.0
assert parse_money("  ") is None, "blank cells should become None"
assert parse_money("-$3.10") == -3.1, "minus sign before the $"
print("all tests passed")
\`\`\`

(Is \`"-$3.10"\` handled? Run it: the minus sign survives the cleanup, so \`float("-3.10")\` works.) Later, in pandas, \`df["charge"].map(parse_money)\` applies the same tested function to a whole column.

## Common mistakes

- Printing instead of returning (the caller gets None).
- Forgetting the parentheses: \`f\` is the function itself; \`f()\` calls it.
- Mutable default arguments (\`def f(x=[])\`).
- Writing the function but never testing the edge cases the real data has.

> **Interview tip:** In a live coding screen, write the function signature and docstring first, then two or three asserts with expected outputs (including an edge case), then the body. It shows structured thinking, and you catch your own bugs before the interviewer does.

> **On the job:** Teams keep shared helper modules (\`parse_money\`, \`clean_icd10\`, \`fiscal_quarter(date)\`) so every analyst computes things the same way. A metric defined once in a tested function is how "revenue" means the same thing in every report.

> **AI in practice:** AI assistants write helper functions quickly, but they rarely handle your data's edge cases unless you list them. Give the assistant your examples (\`"(45.00)"\`, \`""\`, \`"n/a"\`), ask for asserts along with the function, and run the asserts yourself.
`,
    resources: [
      pyDocs('tutorial/controlflow.html', 'More control flow tools (defining functions)'),
      pyDocs('library/datetime.html', 'datetime'),
      pyDocs('library/statistics.html', 'statistics'),
      yt('python functions return arguments lambda tutorial', 'Python functions and lambda'),
    ],
    practice: [
      {
        id: 'py-4-p1', type: 'python', concept: 'functions', resultVar: '',
        prompt: 'Write a function `collection_rate(charge, paid)` that returns `paid / charge`, but returns **`None`** when `paid` is `None` (claim pending) or when `charge` is 0.',
        starter: 'def collection_rate(charge, paid):\n    """Share of the charge collected, or None if it can\'t be computed."""\n    pass  # your code here\n',
        solution: 'def collection_rate(charge, paid):\n    """Share of the charge collected, or None if it can\'t be computed."""\n    if paid is None or charge == 0:\n        return None\n    return paid / charge\n',
        check: 'import math\nassert collection_rate(9500.0, 6745.5) is not None, "collection_rate(9500.0, 6745.5) returned None: did you return the value?"\nassert math.isclose(collection_rate(9500.0, 6745.5), 0.7100526315789474), "collection_rate(9500.0, 6745.5) should be about 0.71"\nassert collection_rate(386.81, None) is None, "a pending claim (paid=None) should return None"\nassert collection_rate(0, 50.0) is None, "a zero charge should return None, not raise ZeroDivisionError"\nassert collection_rate(200.0, 0.0) == 0.0, "paid=0.0 is a real value (nothing collected): return 0.0, not None"\n',
        hint: 'Check `if paid is None or charge == 0: return None` first, then `return paid / charge`. Careful: `if not paid` would also treat a real 0.0 payment as missing.',
        explanation: 'Guard clauses first, then the main calculation. Note the last test: `paid = 0.0` is a valid value (nothing collected), so test `paid is None`, not `not paid`, which treats 0 as missing. That distinction between NULL and 0 is the same one you learned in SQL.',
      },
      {
        id: 'py-4-p2', type: 'python', concept: 'cleaning-functions', resultVar: '',
        prompt: 'Write `parse_money(text)` that converts billing text to a float:\n\n- `"$1,200.50"` → `1200.5`; `"1200"` → `1200.0`; `"  $0 "` → `0.0`\n- negatives: `"-$3.10"` → `-3.1` and accounting style `"(45.00)"` → `-45.0`\n- `""`, `"   "` or `None` → `None`',
        starter: 'def parse_money(text):\n    """Convert money text like \'$1,200.50\' or \'(45.00)\' to a float; blank -> None."""\n    pass  # your code here\n',
        solution: 'def parse_money(text):\n    """Convert money text like \'$1,200.50\' or \'(45.00)\' to a float; blank -> None."""\n    if text is None or text.strip() == "":\n        return None\n    s = text.strip()\n    negative = False\n    if s.startswith("(") and s.endswith(")"):\n        negative = True\n        s = s[1:-1]\n    if s.startswith("-"):\n        negative = True\n        s = s[1:]\n    value = float(s.replace("$", "").replace(",", ""))\n    return -value if negative else value\n',
        check: 'assert parse_money("$1,200.50") == 1200.5, f"parse_money(\'$1,200.50\') returned {parse_money(\'$1,200.50\')!r}, expected 1200.5"\nassert parse_money("1200") == 1200.0, "plain digits should work: \'1200\' -> 1200.0"\nassert parse_money("  $0 ") == 0.0, "\'  $0 \' should be 0.0 (strip spaces first)"\nassert parse_money("-$3.10") == -3.1, "\'-$3.10\' should be -3.1"\nassert parse_money("(45.00)") == -45.0, "accounting negatives: \'(45.00)\' should be -45.0"\nassert parse_money("") is None and parse_money("   ") is None, "blank text should return None"\nassert parse_money(None) is None, "None should return None"\n',
        hint: 'Handle blanks first. Then strip spaces, detect `(...)` and a leading `-`, remove `$` and `,` with `.replace`, convert with `float`, and apply the sign.',
        explanation: 'Order matters: handle missing values, normalize (strip), detect the sign, remove symbols, convert. Each edge case in the tests is something real billing extracts contain. Note `"  $0 "` must return `0.0`, not None: zero is data, blank is missing.',
      },
      {
        id: 'py-4-p3', type: 'python', concept: 'datetime', resultVar: '',
        prompt: 'Write `days_between(start, end)` that takes two `"YYYY-MM-DD"` strings and returns the number of days from `start` to `end` as an **int** (negative if `end` is earlier). Use the `datetime` module.',
        starter: 'from datetime import date\n\ndef days_between(start, end):\n    pass  # your code here\n',
        solution: 'from datetime import date\n\ndef days_between(start, end):\n    return (date.fromisoformat(end) - date.fromisoformat(start)).days\n',
        check: 'assert days_between("2025-01-01", "2025-03-01") == 59, "Jan 1 to Mar 1, 2025 is 59 days"\nassert days_between("2024-01-01", "2024-03-01") == 60, "2024 is a leap year: 60 days"\nassert days_between("2025-05-23", "2025-05-01") == -22, "an earlier end date should give a negative number"\nassert isinstance(days_between("2025-05-01", "2025-05-01"), int) and days_between("2025-05-01", "2025-05-01") == 0, "return an int (0 for the same day)"\n',
        hint: '`date.fromisoformat("2025-01-01")` parses the text. Subtracting two dates gives a `timedelta`; its `.days` attribute is the int you need.',
        explanation: 'Parse, subtract, take `.days`. Never compute date gaps by hand (months have different lengths; 2024 is a leap year). This is SQL\'s `julianday(end) - julianday(start)` and Excel\'s `=end - start`. Use it for tenure, days to upgrade, or length of stay.',
      },
      {
        id: 'py-4-p4', type: 'python', concept: 'functions', resultVar: '',
        prompt: 'Write `fmt_money(amount)` that returns money text with a thousands separator and 2 decimals, putting the minus sign **before** the dollar sign:\n\n- `1234.5` → `"$1,234.50"`\n- `-45` → `"-$45.00"`\n- `0` → `"$0.00"`',
        starter: 'def fmt_money(amount):\n    return f"${amount}"\n',
        solution: 'def fmt_money(amount):\n    if amount < 0:\n        return f"-${-amount:,.2f}"\n    return f"${amount:,.2f}"\n',
        check: 'assert fmt_money(1234.5) == "$1,234.50", f"fmt_money(1234.5) returned {fmt_money(1234.5)!r}"\nassert fmt_money(-45) == "-$45.00", f"fmt_money(-45) returned {fmt_money(-45)!r}, expected \'-$45.00\'"\nassert fmt_money(0) == "$0.00", f"fmt_money(0) returned {fmt_money(0)!r}"\nassert fmt_money(1000000) == "$1,000,000.00", "large numbers need separators"\n',
        hint: 'For negatives, format the absolute value (`abs(amount)` or `-amount`) and put `"-$"` in front. Use the `:,.2f` spec.',
        explanation: '`f"${amount:,.2f}"` alone would give `"$-45.00"` for negatives. Branch on the sign and format the absolute value. Small presentation helpers like this keep every table and email in the same style.',
      },
      {
        id: 'py-4-p5', type: 'python', concept: 'lambda-sort-key',
        prompt: 'Read `accounts.csv` with `csv.DictReader` into a list of rows. Using `sorted` with a `key=lambda …`, store in `result` the **`account_id`s (as ints) of the 5 accounts with the largest balances**, largest first.',
        starter: 'import csv\n\nwith open("accounts.csv", newline="") as f:\n    rows = list(csv.DictReader(f))\n\nresult = None  # your code here\n',
        solution: 'import csv\n\nwith open("accounts.csv", newline="") as f:\n    rows = list(csv.DictReader(f))\n\ntop = sorted(rows, key=lambda r: float(r["balance"]), reverse=True)[:5]\nresult = []\nfor r in top:\n    result.append(int(r["account_id"]))\n',
        orderMatters: true,
        hint: '`sorted(rows, key=lambda r: float(r["balance"]), reverse=True)[:5]`, then collect `int(r["account_id"])` from each. Without `float(...)` the sort is alphabetical.',
        explanation: 'The key function converts each balance to a number for comparison: without it the strings sort alphabetically ("9…" beats "1…"). Top 5: accounts 54, 55, 413, 655, 563 (balances from $109,811.90 down). SQL: `ORDER BY balance DESC LIMIT 5`.',
      },
    ],
    quiz: [
      {
        id: 'py-4-q1', type: 'mcq', concept: 'return-vs-print',
        prompt: 'What does this print?\n\n```python\ndef total(values):\n    print(sum(values))\n\nx = total([100, 250])\nprint(x)\n```',
        choices: ['`350` then `350`', '`350` then `None`', 'Only `None`', 'It raises an error'],
        answer: 1,
        explanation: 'The function prints 350 but has no `return`, so it returns `None`, which is stored in `x` and printed. Using `x` in math (`x * 2`) would then raise TypeError. Functions should `return` results.',
      },
      {
        id: 'py-4-q2', type: 'mcq', concept: 'mutable-default',
        prompt: 'What does the second call return?\n\n```python\ndef add_flag(flag, flags=[]):\n    flags.append(flag)\n    return flags\n\nadd_flag("high_charge")\nadd_flag("pending")\n```',
        choices: ['`["pending"]`', '`["high_charge", "pending"]`', '`[]`', 'It raises an error'],
        answer: 1,
        explanation: 'A default value is created **once**, when the function is defined, so every call without `flags` shares the same list and it keeps growing. Use `def add_flag(flag, flags=None):` and `if flags is None: flags = []` inside.',
      },
      {
        id: 'py-4-q3', type: 'python', concept: 'functions', resultVar: '',
        prompt: 'Write `pct_change(old, new)` returning the relative change `(new - old) / old` as a decimal (e.g. MRR from 4120 to 4385 → `0.0643…`). Return **`None`** when `old` is 0.',
        starter: 'def pct_change(old, new):\n    pass  # your code here\n',
        solution: 'def pct_change(old, new):\n    if old == 0:\n        return None\n    return (new - old) / old\n',
        check: 'import math\nr = pct_change(4120, 4385)\nassert r is not None and math.isclose(r, 265 / 4120), f"pct_change(4120, 4385) returned {r!r}, expected about 0.0643"\nassert math.isclose(pct_change(200, 150), -0.25), "a decrease from 200 to 150 is -0.25"\nassert pct_change(0, 50) is None, "old = 0 should return None (growth from zero is undefined)"\nassert pct_change(80, 80) == 0, "no change should be 0"\n',
        explanation: 'Guard against division by zero first, then `(new - old) / old`. Return the decimal and format it as a percentage only for display (`f"{r:+.1%}"` → `+6.4%`). Growth "from zero" is undefined, which is why dashboards show "n/a" there.',
      },
      {
        id: 'py-4-q4', type: 'mcq', concept: 'scope',
        prompt: 'What does this print?\n\n```python\nthreshold = 1000\n\ndef set_threshold():\n    threshold = 5000\n\nset_threshold()\nprint(threshold)\n```',
        choices: ['`1000`', '`5000`', '`None`', 'It raises an UnboundLocalError'],
        answer: 0,
        explanation: 'Assigning inside a function creates a **local** variable that disappears when the function returns; the global `threshold` is untouched. (The `global` keyword would change that, but returning a value is the cleaner design.)',
      },
      {
        id: 'py-4-q5', type: 'python', concept: 'statistics-module',
        prompt: 'Using `csv.DictReader` on `encounters.csv` and the `statistics` module, compute the **sample standard deviation** of `length_of_stay` for **Inpatient** encounters. Store the unrounded value in `result`.',
        starter: 'import csv\nimport statistics\n\nresult = None  # your code here\n',
        solution: 'import csv\nimport statistics\n\nstays = []\nwith open("encounters.csv", newline="") as f:\n    for row in csv.DictReader(f):\n        if row["encounter_type"] == "Inpatient":\n            stays.append(int(row["length_of_stay"]))\n\nresult = statistics.stdev(stays)\n',
        explanation: 'Collect the stays as ints, then `statistics.stdev` (sample SD, n − 1 in the denominator, like Excel STDEV.S): about 2.51 days around a mean of about 4.98. `statistics.pstdev` would give the population version.',
      },
      {
        id: 'py-4-q6', type: 'python', concept: 'cleaning-functions', resultVar: '',
        prompt: 'Write `split_name(full_name)` that returns a tuple `(first, last)`: the first and last words, with outer spaces removed and each in title case. Middle names are dropped.\n\n- `"Fatima Martinez"` → `("Fatima", "Martinez")`\n- `"  mei   CHEN "` → `("Mei", "Chen")`\n- `"Ana Maria Lopez"` → `("Ana", "Lopez")`',
        starter: 'def split_name(full_name):\n    pass  # your code here\n',
        solution: 'def split_name(full_name):\n    parts = full_name.split()\n    return parts[0].title(), parts[-1].title()\n',
        check: 'assert split_name("Fatima Martinez") == ("Fatima", "Martinez"), f"got {split_name(\'Fatima Martinez\')!r}"\nassert split_name("  mei   CHEN ") == ("Mei", "Chen"), f"got {split_name(\'  mei   CHEN \')!r}: try .split() with no argument"\nassert split_name("Ana Maria Lopez") == ("Ana", "Lopez"), "use the first and the LAST word"\n',
        explanation: '`.split()` with **no argument** splits on any run of whitespace and ignores leading/trailing spaces, so it handles `"  mei   CHEN "`; `.split(" ")` would produce empty strings. Then `parts[0]` and `parts[-1]` are the first and last words, and `return a, b` returns a tuple.',
      },
      {
        id: 'py-4-q7', type: 'mcq', concept: 'lambda-sort-key',
        prompt: '`accounts` is a list of dicts with a numeric `"balance"`. Which call returns them sorted from **highest to lowest** balance?',
        choices: ['`sorted(accounts, key=lambda a: a["balance"], reverse=True)`', '`sorted(accounts, reverse=True)`', '`sorted(accounts["balance"], reverse=True)`', '`accounts.sort(key="balance")`'],
        answer: 0,
        explanation: 'The `key` function tells `sorted` what to compare for each record. Dicts cannot be compared directly (TypeError), a list cannot be indexed with `"balance"`, and `key` must be a function, not a string. `key=lambda a: -a["balance"]` is an equivalent alternative.',
      },
      {
        id: 'py-4-q8', type: 'mcq', concept: 'datetime',
        prompt: 'What does `(date(2025, 3, 1) - date(2025, 1, 1)).days` return?',
        choices: ['`2` (months)', '`59`', '`60`', 'A `timedelta` object'],
        answer: 1,
        explanation: 'Subtracting dates gives a `timedelta`; `.days` turns it into the int 59 (31 days in January + 28 in February 2025). In a leap year such as 2024 it would be 60. Without `.days` you would get the timedelta itself.',
      },
    ],
    takeaways: [
      'Functions return values; print is for people. No return means the function returns None.',
      'Use defaults and keyword arguments for readable calls; never use a mutable default.',
      'lambda is for short key functions: sorted(rows, key=lambda r: r["x"], reverse=True).',
      'math, statistics, datetime and collections cover most analyst needs; test helper functions with assert, especially edge cases.',
    ],
    tips: [
      'Write the asserts before the function body: they are your spec, and they catch regressions when you change the function later.',
    ],
    reflection: 'Walk through how you designed parse_money: which edge cases did you test, and why does it matter that a blank becomes None but "$0" becomes 0.0?',
  },
  // ------------------------------------------------------------------
  {
    id: 'py-5',
    title: 'Comprehensions, errors and debugging',
    minutes: 55,
    objectives: [
      'Write list, dict and set comprehensions with conditions, and know when a plain loop is clearer',
      'Read a traceback from the bottom up to find what failed and where',
      'Recognize KeyError, TypeError, IndexError, ValueError, NameError and IndentationError and their usual causes',
      'Handle dirty data with try / except / else, and raise your own errors for invalid input',
      'Debug systematically with print, small inputs and assert',
    ],
    body: `
## Comprehensions: a loop that builds a collection, in one line

You've written this loop many times:

\`\`\`python
big = []
for c in charges:
    if c > 1000:
        big.append(c * 0.8)
\`\`\`

A **list comprehension** says the same thing in one expression: \`[expression for item in iterable if condition]\`. Read it as "give me *expression* for each *item* … where *condition*", which is close to SQL's \`SELECT expression FROM iterable WHERE condition\`.

\`\`\`pyrun
charges = [386.81, 5848.02, 1204.5, 9120.0, 245.1]

big = [c * 0.8 for c in charges if c > 1000]                 # filter + transform
print(big)

labels = ["high" if c > 5000 else "normal" for c in charges]   # if/else goes BEFORE the for
print(labels)

print(sum(c for c in charges if c > 1000))                    # generator expression: no brackets needed inside sum()
\`\`\`

Two different \`if\`s: a trailing \`if\` **filters** items out; an \`x if cond else y\` **before** the \`for\` chooses a value for every item (like SQL's CASE WHEN).

Dict and set comprehensions use curly braces:

\`\`\`pyrun
import csv

with open("encounters.csv", newline="") as f:
    rows = list(csv.DictReader(f))

# set comprehension: unique values (like SELECT DISTINCT)
er_patients = {r["patient_id"] for r in rows if r["encounter_type"] == "Emergency"}
print(len(er_patients), "distinct ER patients")

# dict comprehension: key: value pairs
plan_price = {"Free": 0, "Pro": 12, "Team": 29}
annual = {plan: price * 12 for plan, price in plan_price.items() if price > 0}
print(annual)

# id -> charge lookup for the first 5 encounters
{int(r["encounter_id"]): float(r["total_charge"]) for r in rows[:5]}
\`\`\`

**Readability rule:** if a comprehension needs two \`for\`s, several conditions, or doesn't fit on one line, write a normal loop. Clever one-liners are hard to debug.

## Reading a traceback: start at the bottom

When code fails, Python prints a **traceback**: the chain of calls that led to the error. Read it **bottom-up**:

1. **Last line:** the error type and message. That's *what* happened.
2. **The line above it:** the file, line number and code that failed. That's *where*.
3. Further up: who called that code (useful when the failing line is inside your function but the bad input came from elsewhere).

\`\`\`pyrun
import traceback

def add_charges(values):
    total = 0
    for v in values:
        total += float(v)
    return total

try:
    add_charges(["386.81", "5848.02", "1,204.50"])
except ValueError:
    traceback.print_exc()        # print the full traceback without stopping the cell
\`\`\`

The last line says \`ValueError: could not convert string to float: '1,204.50'\`: the third value has a comma. The frame above it says \`line 6, in add_charges\`: the \`total += float(v)\` line. The frame above that is the caller (line 10). In a script or notebook, each frame also prints the source line; in this app's cells, errors in your own code show the failing line and the message, the two things you need most.

## The errors you will meet most

| Error | Usual cause | Example | Fix |
|---|---|---|---|
| \`KeyError\` | dict key (or DataFrame column) doesn't exist | \`row["Total_Charge"]\` | check spelling/case; \`get()\`; print \`row.keys()\` |
| \`TypeError\` | wrong type for the operation | \`"Total: " + 5\`; \`None * 2\` | convert types; check for None |
| \`IndexError\` | list position past the end | \`mrr[i + 1]\` on the last \`i\` | fix the range; check \`len\` |
| \`ValueError\` | right type, bad value | \`float("n/a")\`, \`int("1,200")\` | clean the text; try/except |
| \`NameError\` | variable not defined (typo, or the cell that defines it wasn't run) | \`totl += 1\` | spelling; define before use |
| \`IndentationError\` / \`SyntaxError\` | inconsistent indentation, missing colon or bracket | \`for r in rows\` (no colon) | fix the line shown (or the one before it) |
| \`ZeroDivisionError\` | dividing by 0 | rate with 0 visits | guard with \`if\` |
| \`AttributeError\` | method doesn't exist for that type | \`None.strip()\`, \`5.lower()\` | the variable isn't the type you think |

## try / except / else: handling dirty data

Wrap **only the risky line** in \`try\`, and catch the **specific** error you expect:

\`\`\`pyrun
raw_charges = ["386.81", "1,204.50", "n/a", "", "9120"]

clean, bad = [], []
for raw in raw_charges:
    try:
        value = float(raw.replace(",", ""))
    except ValueError:
        bad.append(raw)          # runs only if float() failed
    else:
        clean.append(value)      # runs only if NO error happened
print("clean:", clean)
print("could not parse:", bad)
\`\`\`

- \`except ValueError:\` catches only conversion problems; a typo elsewhere (NameError) still shows up, which is what you want.
- \`else:\` keeps the "success" code out of the \`try\`, so you don't accidentally catch errors from it.
- \`finally:\` (optional) runs no matter what, for cleanup.
- **Never write a bare \`except:\` or \`except Exception: pass\`**: it hides every bug, including your own, and silently drops rows. At minimum, count and log what you skipped.

## Raising errors yourself

Validation functions should **fail loudly** on bad input instead of returning a wrong number:

\`\`\`pyrun
def validate_charge(value):
    """Return the charge as a float; raise ValueError if it is negative or not a number."""
    charge = float(value)                     # raises ValueError for text like "n/a"
    if charge < 0:
        raise ValueError(f"charge cannot be negative: {value!r}")
    return charge

for v in ["386.81", "-50", "n/a"]:
    try:
        print(v, "->", validate_charge(v))
    except ValueError as e:
        print(v, "-> rejected:", e)
\`\`\`

## Debugging: a routine, not luck

1. **Read the error** (bottom line first). Most bugs are solved here.
2. **Reproduce with a tiny input**: 3 rows instead of 3,000.
3. **Print the intermediate values** and their types: \`print(repr(x), type(x))\`. Or use f-string debugging: \`print(f"{total=} {row=}")\`.
4. **Check your assumptions with assert**: \`assert len(rows) > 0, "no rows loaded"\`.
5. **Change one thing at a time** and re-run.
6. **Silent bugs** (no error, wrong answer) are the dangerous ones: a count of 0, a total that doesn't match a known figure, a \`return\` indented inside a loop. Sanity-check results against something you know (a SQL query, a row count).

## Common mistakes

- Putting the \`if ... else\` of a comprehension in the wrong place (\`[x for x in xs if c else y]\` is a SyntaxError).
- Catching everything with a bare \`except\` and silently losing data.
- Wrapping 30 lines in one \`try\`: you can no longer tell which line failed.
- Fixing the line in the error message when the real cause is upstream (the bad value was created earlier).

> **Interview tip:** "Here's some broken code, fix it" is a common screen format. Narrate: read the error, name the type, point to the line, explain the cause, fix, and then test an edge case. Interviewers grade the process as much as the fix.

> **On the job:** Data pipelines in healthcare and finance meet dirty inputs every day (free-text amounts, malformed dates). Good code skips or quarantines bad rows **and reports how many**, so the 2% of claims that failed to parse don't silently vanish from a revenue report.

> **AI in practice:** Pasting a traceback into an AI assistant is a fine first step, but read the bottom line yourself first, and check that the suggested fix addresses the cause (bad data upstream) rather than hiding the symptom (a bare \`except\` that swallows the error).
`,
    resources: [
      pyDocs('tutorial/errors.html', 'Errors and exceptions'),
      pyDocs('tutorial/datastructures.html', 'List comprehensions (section 5.1.3)'),
      yt('python list comprehension dictionary comprehension tutorial', 'Python comprehensions'),
      yt('how to read python traceback debugging beginners', 'Reading tracebacks and debugging'),
    ],
    practice: [
      {
        id: 'py-5-p1', type: 'python', concept: 'list-comprehension',
        prompt: 'Using `transactions.csv` (rows already loaded below), build with a **list comprehension** the list of **fraud** transaction amounts (`is_fraud` is `"1"`) as **positive** floats, in file order. Store it in `result`.',
        starter: 'import csv\n\nwith open("transactions.csv", newline="") as f:\n    rows = list(csv.DictReader(f))\n\nresult = None  # your code here\n',
        solution: 'import csv\n\nwith open("transactions.csv", newline="") as f:\n    rows = list(csv.DictReader(f))\n\nresult = [-float(r["amount"]) for r in rows if r["is_fraud"] == "1"]\n',
        hint: '`[-float(r["amount"]) for r in rows if r["is_fraud"] == "1"]`. Spending is negative, so negate it.',
        explanation: 'Filter with the trailing `if`, transform with the expression in front. 62 fraud transactions, the largest $5,641.40. Remember that the flag is the string `"1"` in the csv module.',
      },
      {
        id: 'py-5-p2', type: 'python', concept: 'dict-comprehension',
        prompt: 'Encounter counts by type are in `counts`. Using a **dict comprehension**, store in `result` each type\'s **share of all encounters** (count ÷ total, unrounded), e.g. `{"Outpatient": 0.552, …}`.',
        starter: 'counts = {"Outpatient": 1656, "Emergency": 544, "Telehealth": 436, "Inpatient": 364}\n\nresult = None  # your code here\n',
        solution: 'counts = {"Outpatient": 1656, "Emergency": 544, "Telehealth": 436, "Inpatient": 364}\n\ntotal = sum(counts.values())\nresult = {t: n / total for t, n in counts.items()}\n',
        hint: 'Compute `total = sum(counts.values())` first (outside the comprehension), then `{t: n / total for t, n in counts.items()}`.',
        explanation: 'Compute the total once, then divide inside the comprehension. Computing `sum(counts.values())` inside the comprehension would also work but recomputes it for every key. This is `COUNT(*) * 1.0 / SUM(COUNT(*)) OVER ()` in SQL, or `value_counts(normalize=True)` in pandas.',
      },
      {
        id: 'py-5-p3', type: 'python', concept: 'debugging', orderMatters: true,
        prompt: 'This code should store the **month-over-month changes** in MRR (`[265, -75, 480, 222]`) in `result`, but it crashes. Run it, read the error, and fix it.',
        starter: 'mrr = [4120, 4385, 4310, 4790, 5012]\n\nresult = []\nfor i in range(len(mrr)):\n    result.append(mrr[i + 1] - mrr[i])\n',
        solution: 'mrr = [4120, 4385, 4310, 4790, 5012]\n\nresult = []\nfor i in range(len(mrr) - 1):\n    result.append(mrr[i + 1] - mrr[i])\n',
        hint: '`IndexError: list index out of range`. On the last loop, `i` is 4. What is `mrr[i + 1]` then?',
        explanation: 'With 5 values there are only 4 changes. On the last iteration `mrr[i + 1]` is `mrr[5]`, past the end, so IndexError. Loop over `range(len(mrr) - 1)`, or avoid indexes entirely: `[cur - prev for prev, cur in zip(mrr, mrr[1:])]`.',
      },
      {
        id: 'py-5-p4', type: 'python', concept: 'try-except', orderMatters: true,
        prompt: 'Parse the raw amounts below. For each value, remove `$` and `,` and convert with `float()`. Values that **still** fail (raise ValueError) are skipped. Store the list of parsed floats, in the original order, in `result`.',
        starter: 'raw = ["1,200", "n/a", "350.5", "", "$75", "12O", "-40"]\n\nresult = []\nfor r in raw:\n    result.append(float(r.replace("$", "").replace(",", "")))\n',
        solution: 'raw = ["1,200", "n/a", "350.5", "", "$75", "12O", "-40"]\n\nresult = []\nfor r in raw:\n    try:\n        value = float(r.replace("$", "").replace(",", ""))\n    except ValueError:\n        continue  # skip values that still do not parse\n    result.append(value)\n',
        hint: 'Wrap the `float(...)` call in `try:` and catch `except ValueError:` and skip the value with `continue`. Append after the `try` block (or in an `else:` block).',
        explanation: '`"n/a"`, `""` and `"12O"` (letter O, a classic data-entry typo) fail; the rest parse: `[1200.0, 350.5, 75.0, -40.0]`. Catch only `ValueError` so real bugs still surface, and in production also count the skipped values so you can report them.',
      },
      {
        id: 'py-5-p5', type: 'python', concept: 'raise', resultVar: '',
        prompt: 'Write `validate_charge(value)` that converts `value` (text) to a float and returns it, but **raises `ValueError`** if the value is not a number **or is negative**.\n\n- `"386.81"` → `386.81`; `"0"` → `0.0`\n- `"-50"`, `"abc"`, `""` → `ValueError`',
        starter: 'def validate_charge(value):\n    return float(value)\n',
        solution: 'def validate_charge(value):\n    charge = float(value)\n    if charge < 0:\n        raise ValueError(f"charge cannot be negative: {value!r}")\n    return charge\n',
        check: 'assert validate_charge("386.81") == 386.81, "a valid charge should be returned as a float"\nassert validate_charge("0") == 0.0, "zero is a valid charge"\nfor bad in ["-50", "abc", ""]:\n    try:\n        validate_charge(bad)\n    except ValueError:\n        pass\n    else:\n        raise AssertionError(f"validate_charge({bad!r}) should raise ValueError")\n',
        hint: '`float(value)` already raises ValueError for text. Add `if charge < 0: raise ValueError("...")` before returning.',
        explanation: '`float()` raises ValueError for non-numbers by itself; negatives need an explicit `raise ValueError(...)` with a helpful message. Failing loudly beats returning a wrong number that quietly flows into a report.',
      },
    ],
    quiz: [
      {
        id: 'py-5-q1', type: 'mcq', concept: 'tracebacks',
        prompt: 'A script stops with:\n\n```text\nTraceback (most recent call last):\n  File "report.py", line 12, in <module>\n    total = add_charges(rows)\n  File "report.py", line 6, in add_charges\n    total += float(row["total_charge"])\nValueError: could not convert string to float: \'1,204.50\'\n```\n\nWhat is the best reading of it?',
        choices: [
          'Line 12 is wrong: `add_charges` should not be called with `rows`',
          'Line 6 failed because one `total_charge` value contains a comma; clean the text before calling `float`',
          'The column `total_charge` does not exist',
          '`total` was never defined',
        ],
        answer: 1,
        explanation: 'Read bottom-up: the last line gives the error (ValueError, the value `\'1,204.50\'`), and the frame just above it shows where (line 6, the `float` call). Line 12 is only the caller. A missing column would be a KeyError and an undefined variable a NameError.',
      },
      {
        id: 'py-5-q2', type: 'mcq', concept: 'list-comprehension',
        prompt: 'What does `[x * 2 for x in range(5) if x % 2 == 0]` return?',
        choices: ['`[0, 4, 8]`', '`[0, 2, 4, 6, 8]`', '`[2, 6]`', '`[0, 2, 4]`'],
        answer: 0,
        explanation: '`range(5)` is 0–4; the filter keeps the even ones (0, 2, 4); the expression doubles them: `[0, 4, 8]`. The filter is applied to `x` before the expression.',
      },
      {
        id: 'py-5-q3', type: 'python', concept: 'debugging', resultVar: '',
        prompt: 'This function should return the **average** of a list of charges, but it returns the wrong number (no error!). Find and fix the bug.\n\n```python\naverage_charge([100.0, 200.0, 600.0])  # should be 300.0\n```',
        starter: 'def average_charge(charges):\n    total = 0\n    for c in charges:\n        total += c\n        return total / len(charges)\n',
        solution: 'def average_charge(charges):\n    total = 0\n    for c in charges:\n        total += c\n    return total / len(charges)\n',
        check: 'assert average_charge([100.0, 200.0, 600.0]) == 300.0, f"average_charge([100.0, 200.0, 600.0]) returned {average_charge([100.0, 200.0, 600.0])!r}, expected 300.0"\nassert average_charge([386.81]) == 386.81, "a single charge is its own average"\n',
        explanation: 'The `return` is indented inside the loop, so the function returns after the first item (100 / 3 ≈ 33.3). Dedent it to run after the loop. Silent bugs like this produce plausible-looking numbers: test with inputs whose answer you know.',
      },
      {
        id: 'py-5-q4', type: 'mcq', concept: 'error-types',
        prompt: '`prices = {"Pro": 12, "Team": 29}`. What does `prices["pro"]` raise?',
        choices: ['`KeyError: \'pro\'`', '`NameError: name \'pro\' is not defined`', '`IndexError`', 'Nothing: it returns 12'],
        answer: 0,
        explanation: 'Dict keys are case-sensitive, so `"pro"` is a missing key: KeyError. NameError is for undefined *variables*, IndexError for list positions. Fix by normalizing case (`.title()`) or with `prices.get(plan, 0)`.',
      },
      {
        id: 'py-5-q5', type: 'python', concept: 'set-comprehension',
        prompt: 'Using `encounters.csv` (rows loaded below), store in `result` the **set** of distinct `diagnosis_code`s of encounters with `total_charge` **greater than 30,000**. Use a set comprehension.',
        starter: 'import csv\n\nwith open("encounters.csv", newline="") as f:\n    rows = list(csv.DictReader(f))\n\nresult = None  # your code here\n',
        solution: 'import csv\n\nwith open("encounters.csv", newline="") as f:\n    rows = list(csv.DictReader(f))\n\nresult = {r["diagnosis_code"] for r in rows if float(r["total_charge"]) > 30000}\n',
        explanation: '`{r["diagnosis_code"] for r in rows if float(r["total_charge"]) > 30000}` → `{"C50.9", "I50.9", "J18.9"}` (breast cancer, heart failure, pneumonia). Convert before comparing: `"9120.0" > "30000"` is True as text.',
      },
      {
        id: 'py-5-q6', type: 'mcq', concept: 'try-except',
        prompt: 'In a `try / except ValueError / else` block, when does the `else` part run?',
        choices: ['Always, after the try block', 'Only when a ValueError was raised', 'Only when the try block raised no exception', 'Only when an exception other than ValueError was raised'],
        answer: 2,
        explanation: '`else` runs only if the `try` block finished without an exception; `except` runs when the matching error happens; `finally` (not `else`) is the one that always runs. Uncaught exceptions of other types propagate and skip `else`.',
      },
      {
        id: 'py-5-q7', type: 'python', concept: 'dict-comprehension',
        prompt: 'Using a **dict comprehension** on `plan_price`, store in `result` the **annual price with a 20% discount** (`monthly × 12 × 0.8`) for every **paid** plan (price above 0). Free must not appear.',
        starter: 'plan_price = {"Free": 0, "Pro": 12, "Team": 29}\n\nresult = None  # your code here\n',
        solution: 'plan_price = {"Free": 0, "Pro": 12, "Team": 29}\n\nresult = {plan: price * 12 * 0.8 for plan, price in plan_price.items() if price > 0}\n',
        explanation: '`{plan: price * 12 * 0.8 for plan, price in plan_price.items() if price > 0}` → `{"Pro": 115.2, "Team": 278.4}`. Loop over `.items()` to get key and value together; the trailing `if` drops Free.',
      },
      {
        id: 'py-5-q8', type: 'mcq', concept: 'try-except',
        prompt: 'A colleague parses claim amounts with:\n\n```python\nfor row in rows:\n    try:\n        total += parse_money(row["paid_amont"])\n    except:\n        pass\n```\n\nThe total comes out as 0. What is the main problem?',
        choices: [
          'The bare `except: pass` hides every error, including the KeyError from the typo `"paid_amont"`, so every row is silently skipped',
          '`try` cannot be used inside a `for` loop',
          '`pass` should be `continue`; with `pass` the loop stops',
          'Nothing: a total of 0 means no claims were paid',
        ],
        answer: 0,
        explanation: 'A bare `except` catches everything, so the column-name typo (KeyError) is swallowed on every row. Catch only the expected error (`except ValueError`), and count skipped rows. `try` works fine in loops, and `pass` vs `continue` makes no difference here since nothing follows in the loop body.',
      },
    ],
    takeaways: [
      'Comprehensions: [expr for x in xs if cond] filters and transforms; {k: v for …} and {x for …} build dicts and sets.',
      'Read tracebacks bottom-up: the last line is what happened, the frame above it is where.',
      'Catch specific errors around the risky line only; use else for the success path and never a bare except.',
      'Raise ValueError on invalid input, and test with small inputs whose answers you know.',
    ],
    tips: [
      'When you are stuck, print `repr()` and `type()` of the value on the failing line: most bugs are a value that is not what you think it is.',
      'Keep comprehensions to one line and one condition; switch to a loop when they grow.',
    ],
    reflection: 'Describe your step-by-step routine for debugging a script that crashes on row 2,417 of a claims file, and how you would make the script handle such rows without losing track of them.',
  },
  // ------------------------------------------------------------------
  {
    id: 'py-6',
    title: 'Python interview practice: core data manipulation',
    minutes: 60,
    timedMinutes: 30,
    objectives: [
      'Use a repeatable approach in live coding screens: clarify, give examples, code, test edge cases, state complexity',
      'Explain time complexity in plain words (one pass, nested loops, sorting) and why sets and dicts make code fast',
      'Solve the classic pure-Python screen patterns: counting, top-k, dedupe, two-sum lookups, merging dicts',
      'Parse log lines, group and average records, sessionize events by time gap and compute moving averages',
      'Write record-validation functions that report what is wrong',
    ],
    body: `
## What a Python screen for analysts looks like

Analyst and product data science screens (CoderPad, HackerRank, a shared doc) usually give you **20–45 minutes** for **2–4 small problems**. Often pandas is not allowed, or the data comes as a list of dicts, to test whether you can think in plain Python. The problems are not LeetCode-hard; they're **data-flavored**: count events, find top items, dedupe IDs, group and average, parse logs, sessionize user activity.

The quiz in this lesson is **timed (30 minutes)**, like a real screen. Practice first.

## A five-step routine (say it out loud)

1. **Clarify** inputs and outputs: types, empty input, ties, duplicates, sorted or not? ("Can the list be empty? How should ties be ordered?")
2. **Examples**: write one small input with its expected output, plus one edge case.
3. **Plan** in one sentence: "One pass with a dict of counts, then sort by count."
4. **Code** the simple correct version first. Clear names, no cleverness.
5. **Test and state complexity**: run your examples, then say "this is O(n) time, O(k) extra memory".

## Complexity in plain words

"Big-O" describes how the work grows as the input grows (n = number of items):

| Code shape | Big-O | Plain words | 1 million rows |
|---|---|---|---|
| dict/set lookup, \`x in some_set\` | O(1) | constant: same time at any size | instant |
| one loop over the data | O(n) | one pass | fast |
| sorting | O(n log n) | a little more than one pass | fast |
| \`x in some_list\` **inside** a loop | O(n²) | every item vs every item | ~10¹² steps: hours |

Most screen questions have an O(n²) "obvious" answer and an O(n) answer with a **dict or set**. Interviewers want to hear you name the difference.

## Pattern 1: counting and top-k (with tie-breaks)

\`\`\`pyrun
from collections import Counter
import heapq

events = ["session_start", "create_project", "session_start", "upgrade", "create_project", "share_project", "session_start", "upgrade"]

counts = Counter(events)                       # O(n)
print(counts.most_common(2))

# Deterministic ties: sort by count descending, then name ascending (a tuple key)
print(sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[:3])

# For a small k on huge data, a heap avoids sorting everything: O(n log k)
print(heapq.nlargest(2, counts.items(), key=lambda kv: kv[1]))
\`\`\`

Always ask how ties should be ordered; \`most_common\` keeps first-seen order for ties, which may not be what the interviewer expects.

## Pattern 2: dedupe preserving order, and the "seen" set

\`\`\`pyrun
ids = [104, 87, 104, 23, 87, 55]

seen = set()
unique = []
for x in ids:
    if x not in seen:          # O(1) check, so the whole loop is O(n)
        seen.add(x)
        unique.append(x)
print(unique)
print(list(dict.fromkeys(ids)))   # one-liner: dict keys are unique and keep insertion order
\`\`\`

\`list(set(ids))\` also removes duplicates but **loses the order**: say so if you use it.

## Pattern 3: two-sum style lookups (complement in a dict)

"Find two transactions that add up to the disputed amount." The brute force checks every pair, O(n²). Instead, for each value, ask whether its **complement** (target − value) was already seen:

\`\`\`pyrun
amounts_cents = [4500, 12000, 3050, 7500, 990]    # money in integer cents: exact equality is safe
target = 10550

seen = {}                         # value -> index where we saw it
for j, x in enumerate(amounts_cents):
    if target - x in seen:
        print("pair:", (seen[target - x], j))
        break
    seen[x] = j
\`\`\`

Note the **cents**: with floats, \`30.5 + 75.0 == 105.5\` happens to work, but many sums don't (\`0.1 + 0.2\`). Converting money to integer cents is the standard fix.

## Pattern 4: parsing log lines

\`\`\`pyrun
line = "2025-03-04 10:15:00 user=42 event=upgrade plan=Pro"

date, time, *pairs = line.split()         # star-unpacking: the rest goes into a list
record = {"timestamp": f"{date} {time}"}
for pair in pairs:
    key, value = pair.split("=", 1)       # maxsplit=1: values may contain "="
    record[key] = value
record["user"] = int(record["user"])
record
\`\`\`

## Pattern 5: grouping, then sessionizing by time gap

Sessionization: sort a user's events by time; a gap of more than 30 minutes starts a new session. Same idea as the SQL \`LAG()\` + running-sum trick.

\`\`\`pyrun
from datetime import datetime

times = ["2025-09-06 10:57:00", "2025-09-06 11:10:00", "2025-09-06 13:02:00", "2025-09-06 13:20:00", "2025-09-07 09:00:00"]
ts = sorted(datetime.strptime(t, "%Y-%m-%d %H:%M:%S") for t in times)

sessions = [[ts[0]]]
for prev, cur in zip(ts, ts[1:]):
    if (cur - prev).total_seconds() > 30 * 60:
        sessions.append([cur])        # gap too long: start a new session
    else:
        sessions[-1].append(cur)      # same session
print(len(sessions), "sessions; events per session:", [len(s) for s in sessions])
\`\`\`

## Pattern 6: moving average with a sliding window

Recomputing \`sum(values[i:i+k])\` for every position is O(n·k). Keep a running window sum instead: add the new value, subtract the one that left. O(n).

\`\`\`pyrun
daily_signups = [12, 9, 15, 4, 11, 20, 7]
k = 3

out = []
window = sum(daily_signups[:k])
out.append(window / k)
for i in range(k, len(daily_signups)):
    window += daily_signups[i] - daily_signups[i - k]
    out.append(window / k)
[round(x, 2) for x in out]
\`\`\`

## Other staples

- **Merging dicts:** \`a | b\` (Python 3.9+) or \`{**a, **b}\`: on duplicate keys **the right side wins**. To *add* counts, use \`Counter(a) + Counter(b)\` (drops zero/negative results) or a loop.
- **Validation:** return a list of problems rather than \`True\`/\`False\`, so the caller can report *why* a record failed.
- **Don't mutate inputs** unless asked: copy first (\`dict(a)\`, \`list(x)\`).

> **Interview tip:** If you're stuck, write the brute-force version, say its complexity, and then improve it. A working O(n²) answer with a clear explanation beats an unfinished clever one. Finish by running at least one edge case (empty input, ties, duplicates).

> **On the job:** These patterns are everyday tools: dedupe event logs (our \`events\` table has 4 duplicate events: same user, event and timestamp), find matching transaction pairs in reconciliation, sessionize clickstreams for product metrics, compute 7-day moving averages for dashboards.

> **AI in practice:** AI tools solve these problems instantly, which is why interviews test *your* reasoning: explaining the approach, the complexity and the edge cases. Practice saying the explanation without looking.
`,
    resources: [
      pyDocs('library/collections.html', 'collections (Counter, defaultdict)'),
      pyDocs('library/heapq.html', 'heapq (nlargest, nsmallest)'),
      yt('python coding interview data analyst questions', 'Python interview questions for data analysts'),
      yt('big O notation explained simply python', 'Big-O notation explained'),
    ],
    practice: [
      {
        id: 'py-6-p1', type: 'python', concept: 'top-k', resultVar: '',
        prompt: 'Write `top_k(items, k)` returning the `k` most frequent items as a list of `(item, count)` tuples, **most frequent first**, with **ties broken alphabetically**. If there are fewer than `k` distinct items, return them all.\n\n```python\ntop_k(["upgrade", "signup", "signup", "cancel", "upgrade", "signup"], 2)\n# [("signup", 3), ("upgrade", 2)]\n```',
        starter: 'from collections import Counter\n\ndef top_k(items, k):\n    pass  # your code here\n',
        solution: 'from collections import Counter\n\ndef top_k(items, k):\n    counts = Counter(items)\n    return sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[:k]\n',
        check: 'r = top_k(["upgrade", "signup", "signup", "cancel", "upgrade", "signup"], 2)\nassert r == [("signup", 3), ("upgrade", 2)], f"basic case: got {r!r}"\nr = top_k(["b", "a", "b", "a", "c"], 2)\nassert r == [("a", 2), ("b", 2)], f"ties must be broken alphabetically: got {r!r}"\nassert top_k(["x"], 5) == [("x", 1)], "k larger than the number of distinct items: return all"\nassert top_k([], 3) == [], "empty input should return []"\n',
        hint: 'Count with `Counter`, then `sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))` and slice `[:k]`. Negating the count sorts it descending while the name sorts ascending.',
        explanation: '**Approach:** count with a hash map (Counter), then sort the (item, count) pairs by a tuple key `(-count, item)`: count descending, then alphabetical. **Complexity:** counting is O(n); sorting the m distinct items is O(m log m). For a tiny k on huge data, `heapq.nsmallest(k, counts.items(), key=lambda kv: (-kv[1], kv[0]))` is O(m log k). `most_common(k)` alone fails the tie test because it keeps first-seen order for ties.',
      },
      {
        id: 'py-6-p2', type: 'python', concept: 'dedupe', resultVar: '',
        prompt: 'Write `dedupe(ids)` that removes duplicates **while keeping the first occurrence order**. Return a new list and don\'t modify the input.\n\n```python\ndedupe([104, 87, 104, 23, 87, 55])  # [104, 87, 23, 55]\n```',
        starter: 'def dedupe(ids):\n    return list(set(ids))\n',
        solution: 'def dedupe(ids):\n    seen = set()\n    out = []\n    for x in ids:\n        if x not in seen:\n            seen.add(x)\n            out.append(x)\n    return out\n',
        check: 'data = [104, 87, 104, 23, 87, 55]\nr = dedupe(data)\nassert r == [104, 87, 23, 55], f"got {r!r}: order of first occurrence must be kept"\nassert data == [104, 87, 104, 23, 87, 55], "do not modify the input list"\nassert dedupe([]) == [], "empty input"\nassert dedupe(["signup", "signup", "upgrade", "signup"]) == ["signup", "upgrade"], "should work for strings too"\n',
        hint: 'Keep a `seen` set and an output list; append an item only the first time you see it. `list(set(ids))` loses the order.',
        explanation: '**Approach:** one pass with a `seen` set; append each item the first time it appears. **Complexity:** O(n) time, because set membership is O(1); O(n) extra memory. Using `x not in out` (a list) instead would be O(n²). One-liner: `list(dict.fromkeys(ids))`, since dict keys keep insertion order. The starter `list(set(ids))` dedupes but scrambles the order.',
      },
      {
        id: 'py-6-p3', type: 'python', concept: 'two-sum', resultVar: '',
        prompt: 'A customer disputes a charge of `target` cents and says it was two transactions. Write `two_sum(amounts, target)` that returns a tuple `(i, j)` of indexes with `i < j` and `amounts[i] + amounts[j] == target`, or `None` if no pair exists. Scan left to right and return the **first `j`** that completes a pair. Aim for one pass.\n\n```python\ntwo_sum([4500, 12000, 3050, 7500, 990], 10550)  # (2, 3)\n```',
        starter: 'def two_sum(amounts, target):\n    pass  # your code here\n',
        solution: 'def two_sum(amounts, target):\n    seen = {}\n    for j, x in enumerate(amounts):\n        if target - x in seen:\n            return (seen[target - x], j)\n        seen[x] = j\n    return None\n',
        check: 'r = two_sum([4500, 12000, 3050, 7500, 990], 10550)\nassert r == (2, 3), f"basic case: got {r!r}, expected (2, 3)"\nassert two_sum([500, 500], 1000) == (0, 1), "the same value can be used twice if it appears twice"\nassert two_sum([1000], 2000) is None, "a single item cannot pair with itself"\nassert two_sum([100, 200, 300], 1000) is None, "no pair should return None"\nassert two_sum([], 5) is None, "empty input should return None"\n',
        hint: 'Keep a dict `value -> index` of what you have seen. For each `x` at index `j`, check whether `target - x` is already in the dict before adding `x`.',
        explanation: '**Approach:** for each amount, the partner you need is `target - x`; look it up in a dict of values seen so far, then record the current value. Checking *before* inserting prevents pairing an item with itself. **Complexity:** O(n) time, O(n) memory, versus O(n²) for checking every pair with two nested loops. Amounts are integer cents so `==` is exact; with float dollars you would need rounding or a tolerance.',
      },
      {
        id: 'py-6-p4', type: 'python', concept: 'string-parsing', resultVar: '',
        prompt: 'Write `parse_log(line)` for lines like:\n\n```text\n2025-03-04 10:15:00 user=42 event=upgrade plan=Pro\n```\n\nReturn a dict with `"timestamp"` (the first two fields joined by a space) plus one key per `key=value` pair (values as strings), except that `"user"` is converted to an **int**. Lines can have any number of pairs.\n\n```python\n{"timestamp": "2025-03-04 10:15:00", "user": 42, "event": "upgrade", "plan": "Pro"}\n```',
        starter: 'def parse_log(line):\n    pass  # your code here\n',
        solution: 'def parse_log(line):\n    parts = line.split()\n    record = {"timestamp": parts[0] + " " + parts[1]}\n    for pair in parts[2:]:\n        key, value = pair.split("=", 1)\n        record[key] = value\n    record["user"] = int(record["user"])\n    return record\n',
        check: 'r = parse_log("2025-03-04 10:15:00 user=42 event=upgrade plan=Pro")\nassert r == {"timestamp": "2025-03-04 10:15:00", "user": 42, "event": "upgrade", "plan": "Pro"}, f"got {r!r}"\nr = parse_log("2025-03-05 08:01:30 user=7 event=session_start")\nassert r == {"timestamp": "2025-03-05 08:01:30", "user": 7, "event": "session_start"}, f"a line with fewer pairs: got {r!r}"\nr = parse_log("2025-03-05 08:02:00  user=7   event=share_project  ref=a=b")\nassert r.get("ref") == "a=b" and r.get("event") == "share_project", f"extra spaces and \'=\' inside a value: got {r!r} (hint: split() with no argument, and split(\'=\', 1))"\n',
        hint: '`line.split()` splits on any whitespace. The first two parts are date and time; for the rest, `key, value = pair.split("=", 1)`.',
        explanation: '**Approach:** tokenize with `split()` (no argument, so repeated spaces are fine), build the timestamp from the first two tokens, then split each remaining token on the **first** `=` only (`maxsplit=1`) so values containing `=` survive. Convert types at the end. **Complexity:** O(L) for a line of length L. For millions of lines this runs in a loop or a generator; for messier formats, the `re` module (regular expressions) is the next tool.',
      },
      {
        id: 'py-6-p5', type: 'python', concept: 'moving-average', resultVar: '',
        prompt: 'Write `moving_average(values, k)` returning the list of averages of each **full** window of `k` consecutive values (so the result has `len(values) - k + 1` items). If `k` is larger than the list, return `[]`. Try to keep a running window sum instead of re-summing each window.\n\n```python\nmoving_average([12, 9, 15, 4, 11, 20, 7], 3)  # [12.0, 9.33…, 10.0, 11.67…, 12.67…]\n```',
        starter: 'def moving_average(values, k):\n    pass  # your code here\n',
        solution: 'def moving_average(values, k):\n    if k > len(values) or k <= 0:\n        return []\n    window = sum(values[:k])\n    out = [window / k]\n    for i in range(k, len(values)):\n        window += values[i] - values[i - k]\n        out.append(window / k)\n    return out\n',
        check: 'import math\nr = moving_average([12, 9, 15, 4, 11, 20, 7], 3)\nexp = [12.0, 28 / 3, 10.0, 35 / 3, 38 / 3]\nassert r is not None and len(r) == 5, f"expected 5 averages, got {r!r}"\nassert all(math.isclose(a, b) for a, b in zip(r, exp)), f"got {r!r}, expected {exp!r}"\nassert moving_average([5, 7], 3) == [], "k larger than the list should return []"\nassert moving_average([4, 6], 1) == [4.0, 6.0], "k = 1 returns each value"\nassert moving_average([2, 4], 2) == [3.0], "one full window"\n',
        hint: 'Start with `window = sum(values[:k])`. Then for each new index `i` from `k` on, add `values[i]` and subtract `values[i - k]`.',
        explanation: '**Approach:** sliding window. Sum the first k values once; each step adds the value entering the window and subtracts the one leaving it. **Complexity:** O(n) time, versus O(n·k) for `sum(values[i:i+k])` at each position (fine for small k, and a good first version to mention). This is `AVG(x) OVER (ORDER BY day ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)` in SQL and `.rolling(3).mean()` in pandas (which also returns NaN for the first k−1 positions instead of dropping them).',
      },
    ],
    quiz: [
      {
        id: 'py-6-q1', type: 'python', concept: 'merge-dicts', resultVar: '',
        prompt: 'Write `merge_counts(a, b)` that combines two dicts of event counts (e.g. from two app servers) by **adding** counts for keys in both. Return a **new** dict; don\'t modify `a` or `b`.\n\n```python\nmerge_counts({"signup": 3, "upgrade": 1}, {"signup": 2, "cancel": 1})\n# {"signup": 5, "upgrade": 1, "cancel": 1}\n```',
        starter: 'def merge_counts(a, b):\n    return a | b\n',
        solution: 'def merge_counts(a, b):\n    out = dict(a)\n    for key, n in b.items():\n        out[key] = out.get(key, 0) + n\n    return out\n',
        check: 'a = {"signup": 3, "upgrade": 1}\nb = {"signup": 2, "cancel": 1}\nr = merge_counts(a, b)\nassert r == {"signup": 5, "upgrade": 1, "cancel": 1}, f"got {r!r}: counts for shared keys must be added"\nassert a == {"signup": 3, "upgrade": 1} and b == {"signup": 2, "cancel": 1}, "do not modify the inputs"\nassert merge_counts({}, {"x": 0}) == {"x": 0}, "keys with a zero count must be kept"\nassert merge_counts({}, {}) == {}, "two empty dicts"\n',
        explanation: '**Approach:** copy `a` (so it is not mutated), then loop over `b` adding with `get(key, 0)`. **Complexity:** O(len(a) + len(b)). The starter `a | b` merges but the right side **overwrites** shared keys (signup would be 2). `Counter(a) + Counter(b)` adds but silently **drops** keys whose total is 0, which fails the zero-count test: know that trade-off.',
      },
      {
        id: 'py-6-q2', type: 'python', concept: 'sessionization', resultVar: '',
        prompt: 'Write `sessionize(times, gap_minutes=30)` for one user\'s event timestamps (`"YYYY-MM-DD HH:MM:SS"` strings, **possibly unsorted**). A gap of **more than** `gap_minutes` between consecutive events starts a new session. Return the list of **event counts per session**, in time order (`[]` for no events).\n\n```python\nsessionize(["2025-09-06 10:57:00", "2025-09-06 13:02:00", "2025-09-06 11:10:00"])  # [2, 1]\n```',
        starter: 'from datetime import datetime\n\ndef sessionize(times, gap_minutes=30):\n    pass  # your code here\n',
        solution: 'from datetime import datetime\n\ndef sessionize(times, gap_minutes=30):\n    if not times:\n        return []\n    ts = sorted(datetime.strptime(t, "%Y-%m-%d %H:%M:%S") for t in times)\n    sizes = [1]\n    for prev, cur in zip(ts, ts[1:]):\n        if (cur - prev).total_seconds() > gap_minutes * 60:\n            sizes.append(1)\n        else:\n            sizes[-1] += 1\n    return sizes\n',
        check: 'r = sessionize(["2025-09-06 10:57:00", "2025-09-06 13:02:00", "2025-09-06 11:10:00"])\nassert r == [2, 1], f"unsorted input must be sorted first: got {r!r}"\nr = sessionize(["2025-09-06 10:00:00", "2025-09-06 10:30:00", "2025-09-06 11:00:01"])\nassert r == [2, 1], f"a gap of exactly 30 minutes stays in the same session; 30m01s splits: got {r!r}"\nassert sessionize([]) == [], "no events -> []"\nassert sessionize(["2025-09-06 10:00:00", "2025-09-06 10:20:00"], gap_minutes=10) == [1, 1], "respect the gap_minutes argument"\nassert sessionize(["2025-09-06 23:50:00", "2025-09-07 00:05:00"]) == [2], "sessions can cross midnight"\n',
        explanation: '**Approach:** parse to datetimes (comparing parsed times, not text, handles midnight and any format), sort, then walk consecutive pairs with `zip(ts, ts[1:])`: if the gap exceeds the threshold start a new session, otherwise extend the current one. **Complexity:** O(n log n) because of the sort; O(n) if the input is already sorted. Clarify "more than" vs "at least" with the interviewer: boundary cases are where answers differ. In SQL this is `LAG()` + a running `SUM` of new-session flags.',
      },
      {
        id: 'py-6-q3', type: 'python', concept: 'group-average', resultVar: '',
        prompt: 'Write `avg_by_key(records, key, value)` that groups a list of dicts by `records[i][key]` and returns `{group: average of value}`. Skip records where the value is `None`.\n\n```python\nrows = [{"plan": "Pro", "mrr": 12}, {"plan": "Team", "mrr": 29}, {"plan": "Pro", "mrr": 10}]\navg_by_key(rows, "plan", "mrr")  # {"Pro": 11.0, "Team": 29.0}\n```',
        starter: 'def avg_by_key(records, key, value):\n    pass  # your code here\n',
        solution: 'def avg_by_key(records, key, value):\n    sums, counts = {}, {}\n    for r in records:\n        v = r[value]\n        if v is None:\n            continue\n        g = r[key]\n        sums[g] = sums.get(g, 0) + v\n        counts[g] = counts.get(g, 0) + 1\n    return {g: sums[g] / counts[g] for g in sums}\n',
        check: 'rows = [{"plan": "Pro", "mrr": 12}, {"plan": "Team", "mrr": 29}, {"plan": "Pro", "mrr": 10}]\nr = avg_by_key(rows, "plan", "mrr")\nassert r == {"Pro": 11.0, "Team": 29.0}, f"got {r!r}"\nenc = [{"type": "ER", "paid": 100.0}, {"type": "ER", "paid": None}, {"type": "ER", "paid": 300.0}, {"type": "Inpatient", "paid": None}]\nr = avg_by_key(enc, "type", "paid")\nassert r == {"ER": 200.0}, f"skip None values (like SQL AVG ignores NULL); a group with only None values should not appear: got {r!r}"\nassert avg_by_key([], "type", "paid") == {}, "empty input"\n',
        explanation: '**Approach:** one pass keeping a running sum and count per group (two dicts, or `defaultdict`), skipping None like SQL\'s AVG skips NULL; divide at the end. **Complexity:** O(n) time, O(g) memory for g groups. Storing sums and counts instead of whole lists of values uses less memory. Mention the SQL equivalent: `SELECT key, AVG(value) … GROUP BY key`.',
      },
      {
        id: 'py-6-q4', type: 'python', concept: 'validation', resultVar: '',
        prompt: 'Write `validate_event(rec)` for event dicts. Return a **list of the names of the invalid fields**, in this order, or `[]` if the record is valid:\n\n1. `"user_id"`: missing, `None`, or not a positive int\n2. `"event_name"`: missing or not one of `signup, onboarding_complete, session_start, create_project, share_project, upgrade, cancel`\n3. `"event_time"`: missing or not parseable as `"%Y-%m-%d %H:%M:%S"`',
        starter: 'from datetime import datetime\n\nVALID_EVENTS = {"signup", "onboarding_complete", "session_start", "create_project", "share_project", "upgrade", "cancel"}\n\ndef validate_event(rec):\n    problems = []\n    # your code here\n    return problems\n',
        solution: 'from datetime import datetime\n\nVALID_EVENTS = {"signup", "onboarding_complete", "session_start", "create_project", "share_project", "upgrade", "cancel"}\n\ndef validate_event(rec):\n    problems = []\n    uid = rec.get("user_id")\n    if not isinstance(uid, int) or isinstance(uid, bool) or uid <= 0:\n        problems.append("user_id")\n    if rec.get("event_name") not in VALID_EVENTS:\n        problems.append("event_name")\n    try:\n        datetime.strptime(rec.get("event_time"), "%Y-%m-%d %H:%M:%S")\n    except (ValueError, TypeError):  # bad format or date / missing (None)\n        problems.append("event_time")\n    return problems\n',
        check: 'ok = {"user_id": 42, "event_name": "upgrade", "event_time": "2025-03-04 10:15:00"}\nassert validate_event(ok) == [], f"a valid record should return []: got {validate_event(ok)!r}"\nr = validate_event({"user_id": None, "event_name": "upgrade", "event_time": "2025-03-04 10:15:00"})\nassert r == ["user_id"], f"user_id None: got {r!r}"\nr = validate_event({"user_id": -3, "event_name": "Upgrade", "event_time": "2025-03-04"})\nassert r == ["user_id", "event_name", "event_time"], f"negative id, wrong-case event, date without time: got {r!r}"\nr = validate_event({"event_name": "signup"})\nassert r == ["user_id", "event_time"], f"missing keys must be reported, not raise KeyError: got {r!r}"\nr = validate_event({"user_id": 7, "event_name": "cancel", "event_time": "2025-02-30 09:00:00"})\nassert r == ["event_time"], f"Feb 30 is not a real date: got {r!r}"\n',
        explanation: '**Approach:** check each rule independently with `rec.get(...)` (so missing keys never raise KeyError) and collect failures in a list, so the caller learns *every* problem at once. Use a set for allowed event names (O(1) lookups) and let `strptime` judge real dates (it rejects Feb 30 with ValueError, and a missing value, `None`, with TypeError). `isinstance(uid, bool)` excludes `True`, which Python treats as an int. **Complexity:** O(1) per record, O(n) for a file. In production, failed records go to a quarantine table with their problem list.',
      },
      {
        id: 'py-6-q5', type: 'mcq', concept: 'complexity',
        prompt: 'A candidate flags repeat customers like this, with 500,000 transactions:\n\n```python\nseen = []\nrepeats = 0\nfor t in transactions:\n    if t["customer_id"] in seen:\n        repeats += 1\n    else:\n        seen.append(t["customer_id"])\n```\n\nWhat is the best feedback?',
        choices: [
          'It is O(n²) because `in` on a list scans it; make `seen` a set to get O(n)',
          'It is already O(n) because there is only one loop',
          'It is O(n log n) because lists are kept sorted',
          'It is fine; `append` is the slow part, so use `insert(0, x)` instead',
        ],
        answer: 0,
        explanation: 'There is one visible loop, but `x in list` is a hidden second loop over everything seen so far, so the total work grows with n². With `seen = set()` and `seen.add(...)`, membership is O(1) and the whole thing is O(n). Lists are not kept sorted, and `append` is already O(1) (`insert(0, x)` is O(n), worse).',
      },
      {
        id: 'py-6-q6', type: 'python', concept: 'streaks', resultVar: '',
        prompt: 'Write `longest_streak(dates)` returning the length of the longest run of **consecutive calendar days** on which a user was active. Input: `"YYYY-MM-DD"` strings, possibly **unsorted and with duplicates**. Return 0 for an empty list.\n\n```python\nlongest_streak(["2025-03-02", "2025-03-01", "2025-03-03", "2025-03-03", "2025-03-07", "2025-03-08"])  # 3\n```',
        starter: 'from datetime import date\n\ndef longest_streak(dates):\n    pass  # your code here\n',
        solution: 'from datetime import date\n\ndef longest_streak(dates):\n    days = sorted({date.fromisoformat(d) for d in dates})\n    if not days:\n        return 0\n    best = run = 1\n    for prev, cur in zip(days, days[1:]):\n        if (cur - prev).days == 1:\n            run += 1\n            best = max(best, run)\n        else:\n            run = 1\n    return best\n',
        check: 'r = longest_streak(["2025-03-02", "2025-03-01", "2025-03-03", "2025-03-03", "2025-03-07", "2025-03-08"])\nassert r == 3, f"got {r!r}, expected 3 (duplicates count once, sort first)"\nassert longest_streak([]) == 0, "empty list -> 0"\nassert longest_streak(["2025-05-01"]) == 1, "one day -> 1"\nassert longest_streak(["2025-02-27", "2025-02-28", "2025-03-01", "2025-03-02"]) == 4, "streaks cross month ends: use real dates, not day numbers"\nassert longest_streak(["2025-01-01", "2025-01-03", "2025-01-05"]) == 1, "no consecutive days -> 1"\n',
        explanation: '**Approach:** parse to `date` objects and dedupe with a set (an active day counts once), sort, then walk consecutive pairs: a 1-day gap extends the current run, anything else resets it; track the best run. Real dates make Feb 28 → Mar 1 consecutive, which day-of-month arithmetic gets wrong. **Complexity:** O(n log n) for the sort. (An O(n) alternative: put all days in a set and only start counting from days whose previous day is not in the set.) This is the classic "gaps and islands" problem, which in SQL uses `date - ROW_NUMBER()`.',
      },
      {
        id: 'py-6-q7', type: 'mcq', concept: 'top-k',
        prompt: 'You need the 10 merchants with the highest total spend out of 2 million distinct merchants, already summed in a dict. Which statement is correct?',
        choices: [
          '`heapq.nlargest(10, totals.items(), key=lambda kv: kv[1])` avoids sorting everything (about O(n log 10)); `sorted(...)[:10]` works too but costs O(n log n)',
          'Only a full sort gives the correct top 10',
          'Call `max(totals)` 10 times, deleting the winner each time: `max` on a dict compares the spend values',
          'Dicts are already ordered by value, so take the first 10 keys',
        ],
        answer: 0,
        explanation: 'A heap of size k keeps the best 10 seen so far, so the work is about n·log k. Sorting gives the same answer at O(n log n): fine to mention as the simple version. `max(totals)` iterates over the dict\'s **keys**, so it returns the alphabetically last merchant name, not the biggest spender (you would need `key=totals.get`), and deleting winners destroys the data; dicts keep **insertion** order, not value order.',
      },
      {
        id: 'py-6-q8', type: 'python', concept: 'reconciliation', resultVar: '',
        prompt: 'Write `reconcile(bank_ids, ledger_ids)` comparing transaction IDs from the bank feed and the internal ledger (lists, possibly with duplicates). Return a dict with two **sorted** lists of unique IDs:\n\n```python\n{"missing_in_ledger": [...],   # in the bank feed, not in the ledger\n "missing_in_bank": [...]}     # in the ledger, not in the bank feed\n```',
        starter: 'def reconcile(bank_ids, ledger_ids):\n    return {"missing_in_ledger": [], "missing_in_bank": []}\n',
        solution: 'def reconcile(bank_ids, ledger_ids):\n    bank, ledger = set(bank_ids), set(ledger_ids)\n    return {\n        "missing_in_ledger": sorted(bank - ledger),\n        "missing_in_bank": sorted(ledger - bank),\n    }\n',
        check: 'r = reconcile([101, 102, 103, 105, 105], [102, 103, 104, 101])\nassert r == {"missing_in_ledger": [105], "missing_in_bank": [104]}, f"got {r!r}"\nr = reconcile([9, 3, 7], [])\nassert r == {"missing_in_ledger": [3, 7, 9], "missing_in_bank": []}, f"lists must be sorted: got {r!r}"\nassert reconcile([], []) == {"missing_in_ledger": [], "missing_in_bank": []}, "two empty feeds"\n',
        explanation: '**Approach:** convert both lists to sets (which also removes duplicates) and take the two set differences, then sort for a stable, readable report. **Complexity:** O(n + m) to build the sets and diff them, plus sorting the (usually small) differences. The nested-loop version (`for x in bank: if x not in ledger_list`) is O(n·m). In SQL this is a FULL OUTER JOIN where one side IS NULL, or two `EXCEPT` queries.',
      },
    ],
    takeaways: [
      'Clarify, give examples, code the simple version, test edge cases, then state complexity: interviewers grade the process.',
      'Most O(n²) answers become O(n) with a dict or set: counting, dedupe, two-sum, reconciliation.',
      'Sort with tuple keys for deterministic ties; use heapq.nlargest for small k on big data.',
      'Sessionization, streaks and moving averages are "compare each item with the previous one" problems: sort, then zip(x, x[1:]) or a sliding window.',
    ],
    tips: [
      'Practice each pattern until you can write it in under 5 minutes while talking, then redo this quiz under the timer a week later.',
      'Always test the empty input: it is the edge case interviewers check first.',
    ],
    reflection: 'Pick one problem from this lesson and explain it as you would in an interview: clarifying questions, your approach, an edge case, and the time complexity in plain words.',
  },
];
