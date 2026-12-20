import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const mlcc = (note: string) => ({ title: 'Google Machine Learning Crash Course (free)', url: 'https://developers.google.com/machine-learning/crash-course', kind: 'reading' as const, note });

export const aiLiteracyLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'ai-1',
    title: 'How LLMs work (just enough to use them well)',
    minutes: 45,
    objectives: [
      'Explain tokens, next-token prediction and the difference between training and inference',
      'Estimate token counts and decide whether data fits in a context window',
      'Explain why temperature and sampling make answers vary from run to run',
      'Say why LLMs are strong at language and code but unreliable as calculators or databases, and what reasoning models and tool use change',
    ],
    body: `
## Why an analyst needs a mental model

You don't need to build a language model to use one well. You do need a mental model that predicts **when it will be wrong**. Employers rarely ask "what is a transformer?" in analyst interviews. They do ask "how would you use AI in this role, and how do you know its output is right?". This lesson gives you the five ideas behind a good answer.

## 1. Tokens: what the model actually reads

A large language model (**LLM**) such as the ones behind ChatGPT, Claude, Gemini or Copilot doesn't read letters or words. Text is split into **tokens**: common words are often one token, rarer words are split into pieces, and spaces and punctuation are tokens too.

\`\`\`text
"Readmission rate for inpatient stays"
→ ["Read", "mission", " rate", " for", " in", "patient", " stays"]     (illustrative split)
\`\`\`

The exact split depends on the model's **tokenizer**. A common rule of thumb for English prose is **about 4 characters, or about ¾ of a word, per token**, so 1,000 words ≈ 1,300–1,400 tokens. Numbers, code, CSVs and non-English text usually cost **more** tokens per character. Prices and limits are quoted in tokens, so this estimate matters.

Tokens also explain some odd failures. A number like \`15405397.57\` may be split into several chunks, so the model never "sees" it as one quantity. That's one reason LLMs are shaky at arithmetic and at counting letters.

## 2. Next-token prediction

At its core, an LLM does one thing over and over: given all the tokens so far, it outputs a **probability for every possible next token**, picks one, appends it, and repeats.

\`\`\`text
Prompt: "Our three target cities are Chicago, Austin and"
Next-token probabilities (illustrative):
  " Los"     0.55
  " Dallas"  0.25
  " Houston" 0.15
  other      0.05
\`\`\`

Nothing in that loop looks anything up or checks a fact. The model produces **text that is likely given its training**, and most of the time likely text is also correct. When it isn't, you get a fluent, confident, wrong answer. The next lesson calls this hallucination.

## 3. Training vs inference

| | Training | Inference |
|---|---|---|
| What happens | the model's billions of internal numbers (**weights**) are adjusted to predict text better | the finished model answers your prompt; weights don't change |
| When | once, over weeks to months, by the AI company (plus later fine-tuning, e.g. to follow instructions) | every time you send a message |
| What it means for you | knowledge stops at a **training cutoff**; it has never seen your company's data | your prompt and attached files are its only view of your situation |

Two consequences:

- **The model doesn't learn from your chat.** Saying "remember, readmission excludes transfers" helps only within that conversation (unless a product feature saves notes, which is a separate system).
- **It doesn't know recent events or your internal definitions** unless you provide them, or the product searches the web or your documents for it (lesson 4).

## 4. The context window

Everything the model can "see" at once (your instructions, the conversation so far, pasted data, retrieved documents **and** its own answer) must fit in the **context window**, measured in tokens. Window sizes differ widely between models and change often (from tens of thousands to a million or more tokens as of 2026); check the provider's docs instead of trusting a number you read last year.

**Worked example.** One row of our \`encounters\` table as CSV is roughly 25 tokens. All 3,000 rows ≈ 75,000 tokens. That wouldn't fit in a 32,000-token window at all, and even in a large window, models tend to use information in long inputs **less reliably**, especially details buried in the middle. The analyst move is to **aggregate first** (SQL, Excel, pandas) and send the model a 10-row summary, not the raw table.

## 5. Temperature and non-determinism

After the model computes probabilities, the software **samples** a token. **Temperature** reshapes the probabilities before sampling:

| Next token | T = 0.5 | T = 1 (as trained) | T = 2 |
|---|---|---|---|
| " Los" | 0.78 | 0.55 | 0.40 |
| " Dallas" | 0.16 | 0.25 | 0.27 |
| " Houston" | 0.06 | 0.15 | 0.21 |
| other | 0.01 | 0.05 | 0.12 |

Low temperature → more predictable; high temperature → more varied (and more often wrong). Temperature 0 ("always pick the top token") is close to deterministic, but hosted services can still give slightly different outputs for the same prompt, and many chat products don't let you set it at all. Practical rule: **the same prompt can give a different answer tomorrow.** Save the prompt *and* the output you relied on, and never treat one run as a measurement.

## Why it's good at language and code, but not a calculator or database

| Strong | Weak |
|---|---|
| rewriting, summarizing, explaining | exact arithmetic over many numbers |
| drafting SQL, Excel formulas, Python | counting, sorting, looking up exact values |
| translating jargon for stakeholders | facts after the training cutoff, your internal data |
| brainstorming hypotheses, edge cases, test cases | citations, quotes, statistics "from memory" |

Language and code are full of patterns the model has seen millions of times. A specific sum, such as the total charge of 364 inpatient stays, is not a pattern; it's a calculation. **Use the model to write the query; use the database to compute the number.**

> **On the job:** a finance manager pastes 400 transactions into a chatbot and asks for total spend by category. The output looks perfect and is off by a few thousand dollars. The right workflow: ask the AI for the SQL or pivot-table steps, run them yourself, and keep the query as documentation.

## What "reasoning" models and tool use change (and don't)

**Reasoning models** are trained to generate intermediate steps (sometimes hidden) before the final answer, spending more tokens "thinking". They're noticeably better at multi-step math, logic and code. They are still next-token predictors: they can still be confidently wrong, they still don't know your data, and the shown reasoning isn't guaranteed to be how the answer was really produced.

**Tool use** lets the model call something outside itself: run Python, query a database, search the web, read a file. This fixes real weaknesses (a code tool does arithmetic correctly), but it moves the risk: the model can choose the **wrong table, wrong filter or wrong definition**, and the tool will compute the wrong thing perfectly. **Agents** chain many tool calls, and errors compound: 10 steps that are each 95% reliable succeed together only about 60% of the time (0.95¹⁰ ≈ 0.60).

> **Interview tip:** "How do you use AI?" A strong answer: "I use it to draft SQL and Python, explain unfamiliar code and polish writing. I never let it be the source of a number: every figure comes from a query I've run and sanity-checked, and I keep sensitive data out of unapproved tools." Specific, honest, and it shows judgment.

## Common mistakes
- Treating the model as a search engine or database ("what was our Q3 churn?").
- Pasting raw tables instead of aggregates, then trusting arithmetic done in text.
- Assuming the model remembers yesterday's chat, or knows your metric definitions.
- Judging a tool from one lucky (or unlucky) run.
`,
    resources: [
      yt('3blue1brown large language models explained briefly', 'LLMs explained briefly (3Blue1Brown, ~8 min)'),
      yt('Andrej Karpathy intro to large language models', 'Intro to Large Language Models (Karpathy, ~1 h)'),
      mlcc('Free, self-paced; its LLM and embeddings units go deeper than this lesson'),
    ],
    practice: [
      {
        id: 'ai-1-p1', type: 'numeric', concept: 'tokens',
        prompt: 'Using the rule of thumb **1 token ≈ ¾ of an English word**, about how many tokens is a 3,000-word policy document? (Enter a whole number.)',
        answer: 4000, tolerance: 400,
        hint: 'tokens ≈ words ÷ 0.75',
        explanation: '3,000 ÷ 0.75 = **4,000 tokens** (anything from about 3,600 to 4,400 is a reasonable estimate). The real count depends on the tokenizer; tables and numbers take more tokens than prose.',
      },
      {
        id: 'ai-1-p2', type: 'numeric', concept: 'context-window',
        prompt: 'A model has a **32,000-token** context window. You reserve **2,000 tokens** for your instructions and the answer. Each CSV row of `encounters` costs about **25 tokens**. How many rows can you paste, at most?',
        answer: 1200, tolerance: 0,
        hint: '(window − reserved) ÷ tokens per row',
        explanation: '(32,000 − 2,000) ÷ 25 = **1,200 rows**, well short of the 3,000 in the table. The better fix isn\'t a bigger window: aggregate first (e.g. counts and averages by encounter type) and send the summary.',
      },
      {
        id: 'ai-1-p3', type: 'numeric', concept: 'sampling',
        prompt: 'At temperature 1, a model gives the token " Los" a probability of **0.55** as the next token. You run the identical prompt **3 times**. What is the probability that **all three** runs pick " Los"? (Round to 3 decimals; treat runs as independent.)',
        answer: 0.166, tolerance: 0.002,
        hint: 'Multiply the probability by itself for each run.',
        explanation: '0.55 × 0.55 × 0.55 = 0.55³ ≈ **0.166**. So in about 83% of cases, at least one of three runs starts differently. This is why "I asked it twice and got different answers" is normal behavior, not a bug.',
      },
      {
        id: 'ai-1-p4', type: 'sql', concept: 'llm-vs-database',
        prompt: 'An AI chatbot, given a pasted sample, "calculated" that total billed charges in **2025** were about $8.2 million. Don\'t argue with it: ask the database. The query below is almost complete: add the `WHERE` condition for encounters dated in 2025 (`encounter_date` is text like `2025-03-14`) and run it. Return one column `total_charge_2025`, rounded to 2 decimals.',
        starter: "SELECT ROUND(SUM(total_charge), 2) AS total_charge_2025\nFROM encounters\nWHERE encounter_date >= '2025-01-01' AND encounter_date < '____'",
        solution: "SELECT ROUND(SUM(total_charge), 2) AS total_charge_2025 FROM encounters WHERE encounter_date >= '2025-01-01' AND encounter_date < '2026-01-01'",
        hint: "Replace ____ with the first day of the next year: '2026-01-01'.",
        explanation: 'The true figure is **$7,853,098.30**, about 4% below the chatbot\'s number. The model "computed" from a sample in text; the database computed from every row. You\'ll learn `WHERE` and `SUM` properly in the SQL track; the habit to build now is: *AI drafts, the database decides*.',
      },
      {
        id: 'ai-1-p5', type: 'mcq', concept: 'llm-strengths',
        prompt: 'Which task is the **riskiest** to hand to a chat LLM **without** a code or database tool?',
        choices: [
          'Rewriting a technical finding for a non-technical clinic manager',
          'Adding up 400 transaction amounts pasted into the chat',
          'Drafting a SQL query that you will review and run yourself',
          'Explaining what an unfamiliar Excel formula does',
        ],
        answer: 1,
        explanation: 'Exact arithmetic over many numbers is a calculation, not a language pattern; the model can produce a plausible but wrong total. Rewriting, explaining and drafting code are strengths, and in the drafting case you run and check the result yourself.',
      },
    ],
    quiz: [
      {
        id: 'ai-1-q1', type: 'mcq', concept: 'next-token',
        prompt: 'At each step of generating an answer, what does an LLM fundamentally do?',
        choices: [
          'Looks up the answer in a database of verified facts',
          'Computes a probability for each possible next token, then one token is chosen and appended',
          'Searches the internet and copies the most relevant sentence',
          'Runs a calculation engine and converts the result to words',
        ],
        answer: 1,
        explanation: 'An LLM is a next-token predictor. Fact lookup, web search and calculation only happen if a product connects the model to such a **tool**; the core model itself does none of them.',
      },
      {
        id: 'ai-1-q2', type: 'mcq', concept: 'temperature',
        prompt: 'A colleague says: "I set temperature to 0, so the model is now accurate." What\'s the best response?',
        choices: [
          'Correct: temperature 0 removes hallucinations',
          'Temperature 0 makes output more repeatable, but a repeatable answer can still be consistently wrong',
          'Temperature only affects response speed',
          'Temperature 0 makes the model use a calculator',
        ],
        answer: 1,
        explanation: 'Temperature controls **randomness**, not truth. At temperature 0 the model keeps picking its most likely token, so if the most likely answer is wrong, you get the same wrong answer every time. Hosted services may still vary slightly even at 0.',
      },
      {
        id: 'ai-1-q3', type: 'multi', concept: 'llm-strengths',
        prompt: 'Select **all** tasks where a chat LLM is a good fit, assuming you review its output.',
        choices: [
          'Drafting a first version of a Python function to clean date columns',
          'Reporting last quarter\'s exact churn rate from memory',
          'Suggesting edge cases to test in a readmission query',
          'Turning bullet-point findings into a clear email to a finance director',
          'Providing the exact current HIPAA penalty amounts without a source',
        ],
        answers: [0, 2, 3],
        explanation: 'Drafting code, brainstorming test cases and rewriting text play to its strengths. Your churn rate isn\'t in its training data (it would invent one), and changing legal figures need an official, current source.',
      },
      {
        id: 'ai-1-q4', type: 'mcq', concept: 'training-vs-inference',
        prompt: 'Yesterday you explained your team\'s "active customer" definition in a chat. Today, in a **new** chat, the model uses a different definition. Why?',
        choices: [
          'The model was retrained overnight and forgot',
          'Chatting doesn\'t change the model\'s weights; a new conversation starts without yesterday\'s context unless a memory or project feature supplies it',
          'Temperature was set too high',
          'The definition was longer than one token',
        ],
        answer: 1,
        explanation: 'Inference doesn\'t update weights. What the model "knows" in a conversation is what is in its context window. That\'s why teams keep definitions in documents or a semantic layer (lesson 4) instead of re-explaining them in each chat.',
      },
      {
        id: 'ai-1-q5', type: 'numeric', concept: 'agents',
        prompt: 'An AI agent completes a task in **10 sequential steps**. Each step is correct **95%** of the time, independently. What is the probability that **all 10** are correct? (Round to 2 decimals.)',
        answer: 0.6, tolerance: 0.01,
        hint: '0.95 to the power 10.',
        explanation: '0.95¹⁰ ≈ **0.60**. Small per-step error rates compound. Longer automated chains need checkpoints: row counts, totals that must reconcile, a human review of the final number.',
      },
      {
        id: 'ai-1-q6', type: 'mcq', concept: 'reasoning-models',
        prompt: 'Which statement about "reasoning" models is accurate?',
        choices: [
          'They access your company database automatically',
          'They generate intermediate steps before answering, which tends to help multi-step math and code, but they can still be confidently wrong',
          'Their shown reasoning is a guaranteed, complete record of how they reached the answer',
          'They no longer use tokens',
        ],
        answer: 1,
        explanation: 'Extra "thinking" tokens improve many multi-step tasks; they don\'t give the model your data, guarantee correctness, or provide a faithful audit trail. Verify the result as you would any other.',
      },
      {
        id: 'ai-1-q7', type: 'mcq', concept: 'tool-use',
        prompt: 'An AI assistant with a Python tool reports "average inpatient length of stay = 0.60 days" and shows the code it ran. What should you check **first**?',
        choices: [
          'Whether Python\'s mean function is accurate',
          'Whether the code filtered to the right rows and used the right definition (0.60 looks like an average over all encounters, including outpatient visits with 0 days)',
          'Whether the model used a high enough temperature',
          'Nothing: a tool computed it, so it is correct',
        ],
        answer: 1,
        explanation: 'Tools compute correctly *what they are told*. The risk moves to the choice of data and definition. In our data the average over all encounters is 0.60, while inpatient stays average about 4.98 days. A quick sense check (no hospital averages 0.6-day stays) catches it.',
      },
    ],
    takeaways: [
      'LLMs predict the next token from probabilities; fluency is not the same as correctness.',
      'Training sets the model\'s knowledge (with a cutoff); your prompt and files are its only view of your situation.',
      'The context window limits what it can see: aggregate data before sending it.',
      'Use AI to write queries and code; let databases and code compute the numbers, then check the definition used.',
    ],
    tips: ['Keep a short "prompt log" for work tasks: the prompt, the date, the tool, and which output you used. It makes your work reproducible and reviewable.'],
    reflection: 'Explain to a non-technical manager, in four sentences, why a chatbot can write a correct SQL query but still give a wrong total when asked to add numbers itself.',
  },
  // ------------------------------------------------------------------
  {
    id: 'ai-2',
    title: 'Hallucination, the jagged frontier, and a verification habit',
    minutes: 50,
    objectives: [
      'Define hallucination and explain why fluent AI output can be wrong',
      'Describe the "jagged frontier" field experiment and what it does and does not show',
      'Apply a verification checklist to AI-produced numbers, code and citations',
      'Find the errors in an AI-written data summary and compute the true figures',
    ],
    body: `
## Hallucination: fluent, confident, wrong

A **hallucination** is output that sounds plausible but isn't supported by the data or by reality: an invented statistic, a function that doesn't exist, a citation to a paper nobody wrote. It follows from lesson 1: the model generates *likely* text, and nothing in that loop checks facts. Better models hallucinate less on many tasks, but the rate isn't zero, and it's hardest to spot exactly where you know least.

A real example: in *Mata v. Avianca* (U.S. District Court, S.D.N.Y., 2023), lawyers filed a brief citing court cases that ChatGPT had invented, complete with fake quotes. The court sanctioned them. The lesson isn't "never use AI". It's that **you are accountable for anything you submit**, and "the AI said so" is not a defense.

Analyst versions of the same failure:

- a wrong denominator ("readmission rate" computed over all visits instead of inpatient stays)
- a filter silently dropped (pending claims counted as $0)
- a percent change computed backwards, or a share of the wrong total
- a confident "industry benchmark" with no source

## The jagged frontier

The most-cited field experiment on AI and knowledge work is by **Dell'Acqua and colleagues (2023)**, a working paper from Harvard Business School and co-authors, run with about 750 consultants at Boston Consulting Group using GPT-4.

- On tasks **inside** the AI's capability frontier (creative product ideas, writing, analysis), consultants with AI completed about 12% more tasks, about 25% faster, with output rated over 40% higher in quality.
- On a task designed to be **outside** the frontier (a business-analysis problem whose correct answer depended on carefully combining interview notes with spreadsheet data), consultants using AI were **about 19 percentage points less likely** to reach the correct answer than those without it. The AI's answer was persuasive and wrong, and many people accepted it.

The authors call AI's capability boundary **jagged**: tasks that look equally hard to humans can fall on opposite sides of it, and you can't tell which side you're on from how confident the output sounds.

**Read it carefully.** It's one company, one 2023 model, and tasks built by the researchers; today's models perform differently. What generalizes is the **pattern**: big gains on some tasks, worse-than-human results on others, and an especially dangerous zone where the output is convincing. So build a habit, not a blanket rule.

## The verification checklist

**Numbers**
1. Recompute from the source (SQL, Excel, pandas). Never from the chat text.
2. Check the **definition**: numerator, denominator, filters, date range, grain (per visit? per patient?).
3. Sanity-check the magnitude: is it plausible? Do the parts add up to the total?
4. Spot-check one row by hand.

**Code**
1. Run it. Read it line by line; ask "what does this line do?" for any you can't explain.
2. Compare row counts before and after each join and filter.
3. Test on a tiny case where you know the answer.
4. Check that functions really exist in *your* version (docs, not another chat).

**Citations, quotes and "facts"**
1. Open the source. Does it exist? Does it say what is claimed?
2. Prefer primary sources (the paper, the regulation, the official docs).
3. For things that change (laws, prices, product features), check the date.

## Worked example: an AI summary of our healthcare data

An analyst pasted a sample of \`encounters\` into a chatbot and got:

> *"Across 3,000 encounters, the 30-day readmission rate was **2.1%**, well below the national average. Average length of stay was **0.6 days**. Billed charges totaled **$15.4M**, and the collection rate was **64.5%**. Medicaid patients make up **25%** of patients."*

Check each claim against the definition:

| Claim | What's wrong | Correct check |
|---|---|---|
| Readmission 2.1% | denominator = all encounters; readmission is only defined for inpatient stays | readmissions ÷ inpatient stays |
| LOS 0.6 days | averaged over outpatient visits with 0 days | average over inpatient stays only |
| Charges $15.4M | correct | sum of \`total_charge\` |
| Collection 64.5% | pending claims (\`paid_amount\` NULL) treated as $0 paid | paid ÷ charges, adjudicated claims only |
| Medicaid 25% | no source; invented share | count of Medicaid patients ÷ all patients |
| "below the national average" | unsourced benchmark | find a cited benchmark or delete the phrase |

Three of the five numbers are wrong and one comparison is unsupported, yet the paragraph reads perfectly. You'll compute the true figures in the practice questions. The SQL is scaffolded; you'll learn to write it yourself in the SQL track.

> **On the job:** in healthcare, a readmission rate that's 8× too low can hide a quality problem from the people paid to find it. In finance, a pending-as-zero bug understates revenue. In product, counting canceled users as "paying" overstates revenue (you'll meet that one in lesson 4).

> **Interview tip:** "Tell me about a time you caught an error" works well with an AI example: what it got wrong, how you noticed (definition check, sanity check), how you fixed it, and the process change you made.

## Common mistakes
- Checking only the numbers that look surprising; plausible wrong numbers are the dangerous ones.
- Asking the same chatbot "are you sure?" and accepting a yes. It's not an independent check.
- Verifying the arithmetic but not the definition.
- Citing a source you haven't opened.
`,
    resources: [
      { title: 'Google Scholar: "Navigating the Jagged Technological Frontier" (Dell\'Acqua et al., 2023)', url: 'https://scholar.google.com/scholar?q=Navigating+the+Jagged+Technological+Frontier', kind: 'reading', note: 'Find the free working paper; read the abstract and the section on the task outside the frontier' },
      yt('jagged technological frontier BCG AI experiment explained', 'The jagged frontier study explained'),
      yt('why do large language models hallucinate explained', 'Why LLMs hallucinate'),
    ],
    practice: [
      {
        id: 'ai-2-p1', type: 'sql', concept: 'verify-denominator',
        prompt: 'Compute the true 30-day **readmission rate for inpatient stays**: `readmitted_30d` is 1 or 0, so its average is the rate. Complete the `WHERE` clause so only `encounter_type = \'Inpatient\'` rows count. Return one column `readmit_pct` (percent, rounded to 1 decimal).',
        starter: "SELECT ROUND(100.0 * AVG(readmitted_30d), 1) AS readmit_pct\nFROM encounters\nWHERE ____",
        solution: "SELECT ROUND(100.0 * AVG(readmitted_30d), 1) AS readmit_pct FROM encounters WHERE encounter_type = 'Inpatient'",
        hint: "WHERE encounter_type = 'Inpatient' (text values go in single quotes, and capitalization matters).",
        explanation: 'The true rate is **17.0%** (62 readmissions ÷ 364 inpatient stays), not 2.1%. The AI divided by all 3,000 encounters, including visits where readmission can\'t happen. Wrong denominators are the most common error in AI-written (and human-written) metrics.',
      },
      {
        id: 'ai-2-p2', type: 'sql', concept: 'verify-denominator',
        prompt: 'Now the **average length of stay for inpatient stays**. Complete the query. Return one column `avg_los_days`, rounded to 2 decimals.',
        starter: "SELECT ROUND(AVG(length_of_stay), 2) AS avg_los_days\nFROM encounters\nWHERE ____",
        solution: "SELECT ROUND(AVG(length_of_stay), 2) AS avg_los_days FROM encounters WHERE encounter_type = 'Inpatient'",
        hint: 'Same filter as the previous question.',
        explanation: 'Inpatient stays average **4.98 days**. The AI\'s 0.6 averaged in thousands of outpatient, telehealth and emergency visits recorded as 0 days. A sanity check would have caught it: no hospital has 0.6-day average stays.',
      },
      {
        id: 'ai-2-p3', type: 'sql', concept: 'verify-missing-data',
        prompt: 'Compute the **collection rate on adjudicated claims**: paid ÷ charges, using only rows where `paid_amount IS NOT NULL` (NULL = claim still pending). Complete the `WHERE` clause. Return one column `collection_pct` (percent, rounded to 1 decimal).',
        starter: "SELECT ROUND(100.0 * SUM(paid_amount) / SUM(total_charge), 1) AS collection_pct\nFROM encounters\nWHERE ____",
        solution: 'SELECT ROUND(100.0 * SUM(paid_amount) / SUM(total_charge), 1) AS collection_pct FROM encounters WHERE paid_amount IS NOT NULL',
        hint: 'WHERE paid_amount IS NOT NULL. (In SQL you can\'t write `= NULL`.)',
        explanation: '**67.9%**, not 64.5%. The AI kept the charges of 159 pending claims in the denominator but counted nothing for them in the numerator, as if pending meant "paid $0". Missing ≠ zero.',
      },
      {
        id: 'ai-2-p4', type: 'numeric', concept: 'verify-numbers',
        prompt: 'An AI summary says "card and account **spending grew 12%** from 2024 to 2025." In our data, spending (non-deposit transactions) was **$626,842.76** in 2024 and **$627,186.01** in 2025. What is the true growth, in percent? (Round to 2 decimals.)',
        answer: 0.05, tolerance: 0.01,
        hint: '(new − old) ÷ old × 100',
        explanation: '(627,186.01 − 626,842.76) ÷ 626,842.76 × 100 ≈ **0.05%**: spending was flat. "12%" was invented. Recompute every percent change yourself; it takes ten seconds.',
      },
      {
        id: 'ai-2-p5', type: 'multi', concept: 'verify-citations',
        prompt: 'An AI tool writes: "Per a 2024 CMS report, the national 30-day readmission rate is 14.2%." Select **all** appropriate verification steps before you use this in a deck.',
        choices: [
          'Find and open the actual report on the official CMS site',
          'Confirm the report\'s definition matches yours (which patients, which conditions, which years)',
          'Ask the same chatbot "Are you sure?" and accept a yes',
          'Check that the figure appears in the source exactly as quoted',
          'Keep it, since the precise decimal makes it look researched',
        ],
        answers: [0, 1, 3],
        explanation: 'Open the primary source, confirm the number is there, and confirm the definition matches (national readmission measures cover specific conditions and populations). Asking the model again isn\'t independent, and a precise decimal is a style, not evidence.',
      },
    ],
    quiz: [
      {
        id: 'ai-2-q1', type: 'mcq', concept: 'hallucination',
        prompt: 'Which best describes an AI "hallucination"?',
        choices: [
          'A crash or error message from the AI tool',
          'Plausible-sounding output that isn\'t supported by the data or by reality',
          'Any answer generated at high temperature',
          'Output that contains spelling mistakes',
        ],
        answer: 1,
        explanation: 'Hallucinations are dangerous precisely because they look right: no error, fluent prose, confident numbers. Crashes are easy; plausible fiction is hard.',
      },
      {
        id: 'ai-2-q2', type: 'mcq', concept: 'jagged-frontier',
        prompt: 'In the Dell\'Acqua et al. (2023) BCG experiment, what happened on the task designed to fall **outside** the AI\'s capability frontier?',
        choices: [
          'AI users performed the same as non-users',
          'AI users were less likely to reach the correct answer than consultants working without AI',
          'AI users finished faster with higher accuracy',
          'The AI refused to answer',
        ],
        answer: 1,
        explanation: 'Consultants with AI were roughly 19 percentage points **less** likely to get it right: they accepted a persuasive wrong answer. Inside the frontier the same tool brought large gains. The pattern, not the exact numbers, is what generalizes.',
      },
      {
        id: 'ai-2-q3', type: 'mcq', concept: 'jagged-frontier',
        prompt: 'What\'s the most defensible lesson from the "jagged frontier" idea for an analyst in 2026?',
        choices: [
          'AI is useless for analysis; avoid it',
          'Newer models have fixed the problem, so verification is optional',
          'Gains and failures are task-specific and hard to predict from how confident the output sounds, so verify routinely, especially numbers and conclusions',
          'Use AI only for tasks you can\'t do yourself',
        ],
        answer: 2,
        explanation: 'The frontier moves as models improve, but its jaggedness is the durable lesson. Using AI only where you can\'t judge the output is the worst combination: that\'s where you can\'t catch errors.',
      },
      {
        id: 'ai-2-q4', type: 'sql', concept: 'verify-numbers',
        prompt: 'The AI summary claimed "Medicaid patients make up 25% of patients." Check it: complete the query so it returns the percent of **all** patients whose `insurance_type` is `\'Medicaid\'`. Return one column `medicaid_pct`, rounded to 1 decimal.',
        starter: "SELECT ROUND(100.0 * SUM(CASE WHEN insurance_type = '____' THEN 1 ELSE 0 END) / COUNT(*), 1) AS medicaid_pct\nFROM patients",
        solution: "SELECT ROUND(100.0 * SUM(CASE WHEN insurance_type = 'Medicaid' THEN 1 ELSE 0 END) / COUNT(*), 1) AS medicaid_pct FROM patients",
        explanation: 'It\'s **20.0%** (100 of 500 patients). If you exclude the 15 patients with unknown insurance, it\'s 20.6%. Either way, not 25%; and when you report it, say which denominator you used.',
      },
      {
        id: 'ai-2-q5', type: 'numeric', concept: 'verify-numbers',
        prompt: 'An AI says "inpatient stays are about a quarter of all encounters." Our data has **364** inpatient stays out of **3,000** encounters. What percent is that? (Round to 1 decimal.)',
        answer: 12.1, tolerance: 0.05,
        explanation: '364 ÷ 3,000 = **12.1%**, about one in eight, not one in four. Simple ratios are where unverified AI claims slip through most easily, because nobody thinks to check them.',
      },
      {
        id: 'ai-2-q6', type: 'mcq', concept: 'verify-citations',
        prompt: 'An AI gives you three academic references, with authors, journals and DOIs, supporting your recommendation. What should you do?',
        choices: [
          'Use them; DOIs prove the papers exist',
          'Look up each one, confirm it exists and actually supports the claim, and drop any you can\'t verify',
          'Use only the most recent one',
          'Ask the AI to format them in APA style first',
        ],
        answer: 1,
        explanation: 'Models can invent realistic references, including plausible DOIs, or cite real papers for claims they don\'t make. Open each source. This is exactly the failure in *Mata v. Avianca*.',
      },
      {
        id: 'ai-2-q7', type: 'mcq', concept: 'sanity-check',
        prompt: 'An AI-drafted slide says "average billed charge per encounter: $51,351." In our data the total is about $15.4M over 3,000 encounters. What\'s the quickest sanity check?',
        choices: [
          'Ask the AI to double-check',
          '$15.4M ÷ 3,000 ≈ $5,100, so $51,351 is off by about 10× (likely a misplaced decimal)',
          'Compare it to last year\'s slide',
          'Round it to $51K so it looks cleaner',
        ],
        answer: 1,
        explanation: 'A ten-second estimate (total ÷ count) catches order-of-magnitude errors. The true average is about $5,135.13. Estimating before trusting a number is a core analyst skill, with or without AI.',
      },
      {
        id: 'ai-2-q8', type: 'multi', concept: 'verify-code',
        prompt: 'An AI wrote a SQL query that joins two tables and reports revenue by region. Select **all** good checks before you use it.',
        choices: [
          'Compare the row count before and after the join',
          'Check that the regional totals add up to the overall total computed separately',
          'Trust it because it ran without errors',
          'Read each line and confirm the filters match the metric definition',
          'Spot-check one region by hand',
        ],
        answers: [0, 1, 3, 4],
        explanation: 'Running without errors proves only that the syntax is valid. Row counts catch joins that duplicate rows, reconciliation catches lost or double-counted rows, and reading the filters catches wrong definitions.',
      },
    ],
    takeaways: [
      'Hallucinations look exactly like correct output; fluency is not evidence.',
      'The jagged frontier: AI helps a lot on some tasks and hurts on others, and confidence doesn\'t tell you which.',
      'Verify numbers by recomputing from source and checking the definition, code by running and reconciling, and citations by opening them.',
      'You\'re accountable for anything you ship, whoever drafted it.',
    ],
    tips: ['Before you look at an AI\'s number, write down your own rough estimate. If they differ by more than about 20%, find out why before you go on.'],
    reflection: 'Pick one of the wrong claims in the worked example. Explain to a stakeholder what was wrong, what the true number is, and why it matters for a decision they make.',
  },
  // ------------------------------------------------------------------
  {
    id: 'ai-3',
    title: 'Data privacy and responsible use of AI tools',
    minutes: 45,
    objectives: [
      'Distinguish PII and PHI and list examples of the HIPAA Safe Harbor identifiers',
      'Explain the minimum necessary standard and what a Business Associate Agreement (BAA) does',
      'Recognize financial data rules (GLBA, PCI DSS) and the role of company AI policies and approved tools',
      'De-identify a prompt, and measure why "anonymous" data can still identify people',
    ],
    body: `
## The rule that matters most

When you paste data into an AI tool, it leaves your company's systems and goes to the tool's provider. What happens next (storage, human review, use for training) depends on the **tool and the contract**, not on your intentions. So the first question is never "is this prompt clever?" but **"am I allowed to send this data to this tool?"**

> This lesson is orientation, not legal advice. Your employer's policy and its privacy, compliance or legal team are the authority; regulations change, so check official sources.

## PII and PHI

- **PII (personally identifiable information):** information that can identify a person, alone or combined: name, address, email, phone, Social Security number, account number, IP address, and combinations such as birth date + ZIP code + sex.
- **PHI (protected health information)** under **HIPAA**: individually identifiable health information held or sent by a **covered entity** (health plans, healthcare clearinghouses, and most providers) or its **business associates** (vendors handling PHI for them). A diagnosis linked to a name, MRN or visit date is PHI.

### The 18 Safe Harbor identifiers

HIPAA allows two ways to **de-identify** data: **Expert Determination** (a qualified expert certifies the re-identification risk is very small) and **Safe Harbor**: remove 18 types of identifiers about the person (and relatives, employers, household members), and have no actual knowledge that what remains could identify someone:

1. Names
2. Geographic units smaller than a state (street, city, county, ZIP code; the first 3 ZIP digits may be kept if that area has more than 20,000 people)
3. All elements of dates (except year) directly related to the person (birth, admission, discharge, death dates), and ages over 89
4. Telephone numbers
5. Fax numbers
6. Email addresses
7. Social Security numbers
8. Medical record numbers
9. Health plan beneficiary numbers
10. Account numbers
11. Certificate or license numbers
12. Vehicle identifiers and serial numbers, including license plates
13. Device identifiers and serial numbers
14. Web URLs
15. IP addresses
16. Biometric identifiers (finger and voice prints)
17. Full-face photos and comparable images
18. Any other unique identifying number, characteristic or code

In our \`patients\` table, \`first_name\`, \`last_name\`, \`birth_date\` and \`city\` are all on that list. \`state\`, birth **year** and \`insurance_type\` are not.

### Minimum necessary and BAAs

- **Minimum necessary:** use or disclose only the PHI needed for the purpose. For an AI prompt that means: send aggregates instead of rows, drop columns the question doesn't need, prefer de-identified or synthetic data.
- **Business Associate Agreement (BAA):** a contract required before a vendor creates, receives, keeps or sends PHI for a covered entity. Consumer chatbots generally don't sign BAAs with individual users. Some enterprise AI offerings can be covered by one; whether **your** company has one for a given tool is a question for your compliance team, not something to assume.

## Financial data

- **GLBA (Gramm-Leach-Bliley Act):** requires financial institutions to explain their information-sharing practices and to safeguard customers' nonpublic personal information (the FTC's Safeguards Rule covers many non-bank financial companies; banking regulators cover banks).
- **PCI DSS:** a security **standard** (set by the PCI Security Standards Council, founded by the card brands, and enforced through contracts, not a law) for anyone that stores, processes or sends cardholder data. Full card numbers and security codes never belong in a prompt.
- **State privacy laws** add rules too (e.g. California's CCPA/CPRA; Illinois' biometric privacy law, BIPA; Texas' data privacy act). Which apply depends on the company and the data.

## Company policy and approved tools

Most employers now have an AI policy listing **approved tools** (often enterprise versions with contract terms on data retention and training) and **data classifications** (public, internal, confidential, restricted). Typical rules:

| Usually fine | Never, unless explicitly approved |
|---|---|
| public information, documentation | PHI, patient-level rows, even "just a few" |
| table schemas: column names and types | customer PII: names, SSNs, account numbers, emails |
| synthetic or made-up example rows | full card numbers, security codes |
| your own code with secrets removed | passwords, API keys, connection strings |
| aggregated, non-sensitive results | unreleased financials, M&A plans, contracts |

A consumer tool's "don't train on my data" setting is good hygiene, but it doesn't make the tool approved, and it isn't a BAA.

## De-identifying a prompt

**Before:**

> *Why does this query undercount? Rows: Maria Garcia, DOB 1961-04-02, MRN 448812, Naperville, Heart failure, admitted 2025-03-14…*

**After:**

> *Table \`encounters\`(encounter_id INT, patient_id INT, encounter_type TEXT, encounter_date TEXT, readmitted_30d INT). My query: [query]. Expected about 360 inpatient rows; I get 290. Example rows (synthetic): (1, 10, 'Inpatient', '2025-01-05', 0)…*

The AI needs the **structure** of the problem, not the people in it. The second prompt is also better at getting a good answer.

## Why "anonymous" isn't automatically anonymous

Removing names isn't enough. Latanya Sweeney's well-known research estimated that **ZIP code + full birth date + sex** uniquely identify most Americans. Our data shows the same effect at a small scale: every one of our 500 patients has a unique (birth date, sex, city) combination. In the practice questions you'll count how many stay unique after Safe-Harbor-style generalization (birth year + state) and after coarser grouping (birth decade). Fewer unique combinations means lower re-identification risk. This is the idea behind **k-anonymity**: every combination should be shared by at least k people.

> **On the job:** in healthcare, ask "is there an approved tool, and is this data de-identified?" before any prompt. In banking, expect strict data-loss-prevention controls that may block pasting into websites. In product companies, user emails, IPs and device IDs are personal data under many privacy laws.

> **Interview tip:** "How would you use AI with sensitive data?" Answer with process: "Only approved tools, minimum necessary data (schemas, synthetic rows, aggregates), and I check with privacy or compliance when I'm unsure." Healthcare and finance interviewers listen for this.

## Common mistakes
- "It's only five rows" (five rows of PHI is a disclosure).
- Removing names but keeping full dates, cities or MRNs.
- Pasting connection strings or API keys inside code.
- Assuming an enterprise tool means anything goes: minimum necessary still applies.
`,
    resources: [
      { title: 'HHS: Guidance on de-identification of PHI (HIPAA)', url: 'https://www.hhs.gov/hipaa/for-professionals/privacy/special-topics/de-identification/index.html', kind: 'reading', note: 'The official source for Safe Harbor and Expert Determination' },
      { title: 'HHS: HIPAA home', url: 'https://www.hhs.gov/hipaa/index.html', kind: 'docs', note: 'Privacy Rule, minimum necessary and business associate guidance' },
      { title: 'PCI Security Standards Council', url: 'https://www.pcisecuritystandards.org/', kind: 'docs', note: 'Official home of PCI DSS (check the current version there)' },
    ],
    practice: [
      {
        id: 'ai-3-p1', type: 'multi', concept: 'hipaa-identifiers',
        prompt: 'A patient extract has these fields. Select **all** that are HIPAA Safe Harbor identifiers and must be removed to de-identify it that way.',
        choices: [
          'Full birth date (1961-04-02)',
          'City (Naperville)',
          'Diagnosis (Heart failure)',
          'Medical record number',
          'State (IL)',
          'Patient email address',
          'Year of an admission (2025), patient aged 64',
        ],
        answers: [0, 1, 3, 5],
        explanation: 'Full dates (except year), geographic units smaller than a state, MRNs and emails are on the list. Diagnosis is the health information itself (it\'s what makes identified data PHI, not an identifier). State and year are allowed, except that ages over 89 must be grouped.',
      },
      {
        id: 'ai-3-p2', type: 'sql', concept: 're-identification',
        prompt: 'After Safe-Harbor-style generalization we keep only **birth year, sex and state**. How many patients are still **unique** on that combination? The CTE counts patients per combination; finish the outer query by counting the combinations where `k = 1`. Return one column `unique_patients`.',
        starter: "WITH combos AS (\n  SELECT substr(birth_date, 1, 4) AS birth_year, sex, state, COUNT(*) AS k\n  FROM patients\n  GROUP BY birth_year, sex, state\n)\nSELECT COUNT(*) AS unique_patients\nFROM combos\nWHERE ____",
        solution: "WITH combos AS (SELECT substr(birth_date, 1, 4) AS birth_year, sex, state, COUNT(*) AS k FROM patients GROUP BY birth_year, sex, state) SELECT COUNT(*) AS unique_patients FROM combos WHERE k = 1",
        hint: 'WHERE k = 1',
        explanation: '**108** of 500 patients (about 22%) are still the only person with their birth year, sex and state. Safe Harbor is a legal standard, but a small dataset can still contain people who stand out. That\'s why Safe Harbor also requires no actual knowledge that the data could identify someone, and why Expert Determination exists.',
      },
      {
        id: 'ai-3-p3', type: 'mcq', concept: 'approved-tools',
        prompt: 'You work at a hospital. Your manager asks for a quick summary of 200 rows of claims (with patient names and MRNs) and suggests pasting them into a free consumer chatbot. What\'s the best response?',
        choices: [
          'Paste them; the chatbot has a privacy setting',
          'Paste only 20 rows to limit exposure',
          'Don\'t paste PHI into an unapproved tool; summarize with SQL or Excel, or use an approved tool with de-identified or aggregated data',
          'Replace names with initials and paste the rest',
        ],
        answer: 2,
        explanation: 'Fewer rows is still a disclosure, and initials plus MRNs remain identifiable. The fix is an approved tool (with a BAA where required) and minimum necessary data, or no AI at all: a pivot table does this in minutes.',
      },
      {
        id: 'ai-3-p4', type: 'mcq', concept: 'deidentify-prompt',
        prompt: 'Which prompt is the best way to get help debugging a query on customer transactions?',
        choices: [
          'The query plus 30 real rows including customer names and account numbers',
          'The query, the table schema (column names and types), a few made-up rows, and the expected vs actual row counts',
          'The query plus the database connection string so the AI can test it',
          'A screenshot of the production dashboard with customer names visible',
        ],
        answer: 1,
        explanation: 'Schema, synthetic rows and the symptom give the model everything it needs. Real PII, credentials and screenshots of customer data add risk and no useful information.',
      },
      {
        id: 'ai-3-p5', type: 'mcq', concept: 'baa',
        prompt: 'What does a Business Associate Agreement (BAA) do?',
        choices: [
          'It makes any data automatically de-identified',
          'It\'s a HIPAA-required contract under which a vendor handling PHI for a covered entity agrees to safeguard it and use it only as permitted',
          'It\'s a certification that an AI model is accurate',
          'It replaces the need for a company AI policy',
        ],
        answer: 1,
        explanation: 'A BAA is a legal precondition for sending PHI to a vendor, not a guarantee of quality and not de-identification. Even with one, minimum necessary still applies.',
      },
    ],
    quiz: [
      {
        id: 'ai-3-q1', type: 'mcq', concept: 'minimum-necessary',
        prompt: 'Your hospital has an approved AI tool covered by a BAA. You want help explaining a readmission trend. Following **minimum necessary**, what do you send?',
        choices: [
          'The full encounters table, since the tool is approved',
          'Monthly readmission counts and rates by encounter type (aggregated), plus your question',
          'All readmitted patients\' records so the AI can find patterns',
          'Nothing; AI may never be used in healthcare',
        ],
        answer: 1,
        explanation: 'Approval makes the tool allowed, not every use. Send what the question needs: here, aggregates. Patient-level data is needed only if the task truly requires it and the policy allows it.',
      },
      {
        id: 'ai-3-q2', type: 'multi', concept: 'what-never-to-paste',
        prompt: 'Without specific approval, select **all** items that should **never** go into a general-purpose AI tool.',
        choices: [
          'A production database password inside a code snippet',
          'Column names and data types of the transactions table',
          'Full credit card numbers from a fraud case',
          'Customer names with account balances',
          'Made-up sample rows that mimic the real format',
          'Unreleased quarterly earnings figures',
        ],
        answers: [0, 2, 3, 5],
        explanation: 'Secrets, cardholder data, customer PII and material non-public financials are off-limits. Schemas and synthetic rows are the safe way to get help.',
      },
      {
        id: 'ai-3-q3', type: 'mcq', concept: 'pci',
        prompt: 'Which statement about PCI DSS is accurate?',
        choices: [
          'It\'s a federal law passed by Congress',
          'It\'s a security standard from an industry council, applied through contracts to organizations that handle cardholder data',
          'It covers only healthcare payments',
          'It applies only to banks with more than $10B in assets',
        ],
        answer: 1,
        explanation: 'PCI DSS is an industry standard (PCI Security Standards Council), enforced through card-brand and acquirer agreements. Some states reference it in law, but it\'s not itself a federal statute.',
      },
      {
        id: 'ai-3-q4', type: 'mcq', concept: 'glba',
        prompt: 'GLBA (Gramm-Leach-Bliley Act) mainly concerns:',
        choices: [
          'How hospitals share patient records',
          'How financial institutions disclose their information-sharing practices and safeguard customers\' nonpublic personal information',
          'How AI models must be audited for bias',
          'Credit card security codes only',
        ],
        answer: 1,
        explanation: 'GLBA covers privacy notices and safeguards for financial institutions\' customer data. HIPAA covers health data; PCI DSS covers cardholder data.',
      },
      {
        id: 'ai-3-q5', type: 'sql', concept: 're-identification',
        prompt: 'Generalize further: group patients by **birth decade** (1940, 1950, …), sex and state. How many patients are still **unique**? Complete the `WHERE` clause. Return one column `unique_patients`.',
        starter: "WITH combos AS (\n  SELECT (CAST(substr(birth_date, 1, 4) AS INTEGER) / 10) * 10 AS birth_decade, sex, state, COUNT(*) AS k\n  FROM patients\n  GROUP BY birth_decade, sex, state\n)\nSELECT COUNT(*) AS unique_patients\nFROM combos\nWHERE ____",
        solution: "WITH combos AS (SELECT (CAST(substr(birth_date, 1, 4) AS INTEGER) / 10) * 10 AS birth_decade, sex, state, COUNT(*) AS k FROM patients GROUP BY birth_decade, sex, state) SELECT COUNT(*) AS unique_patients FROM combos WHERE k = 1",
        explanation: 'Only **2** patients remain unique (down from 108 with birth year, and 500 with full birth date and city). Coarser categories trade detail for privacy; the right level depends on what the analysis needs.',
      },
      {
        id: 'ai-3-q6', type: 'mcq', concept: 'deidentification',
        prompt: 'A colleague removed names and MRNs from a patient file and calls it "anonymous". It still has full admission dates and ZIP codes. What\'s the issue?',
        choices: [
          'None; names and MRNs are the only identifiers',
          'Full dates and ZIP codes are Safe Harbor identifiers, and combinations like these can re-identify people',
          'ZIP codes are fine but dates must be removed',
          'The file must also drop the diagnosis column',
        ],
        answer: 1,
        explanation: 'Dates (except year) and geography smaller than a state are on the list, and quasi-identifiers in combination are how re-identification happens. Diagnosis is health information, not an identifier.',
      },
      {
        id: 'ai-3-q7', type: 'mcq', concept: 'approved-tools',
        prompt: 'You turned on "don\'t use my chats for training" in your personal account of a consumer chatbot. Can you now use it with your bank employer\'s customer data?',
        choices: [
          'Yes, the setting makes it compliant',
          'No: a personal setting doesn\'t make a tool approved under your company\'s policy or contracts; use the tools your employer approved',
          'Yes, if you delete the chat afterward',
          'Yes, for fewer than 100 customers',
        ],
        answer: 1,
        explanation: 'Approval comes from the employer\'s policy and contracts (retention, access, security, regulatory terms). A personal privacy toggle isn\'t a contract, and deleting a chat doesn\'t undo the disclosure.',
      },
    ],
    takeaways: [
      'Ask "may I send this data to this tool?" before asking how to prompt.',
      'PHI needs an approved tool (with a BAA where required) and the minimum necessary data; Safe Harbor lists 18 identifiers.',
      'GLBA, PCI DSS and state laws cover financial and personal data; your company policy is the operating rule.',
      'Send schemas, synthetic rows and aggregates; removing names alone doesn\'t make data anonymous.',
    ],
    tips: ['Find your employer\'s AI policy in your first week and note the approved tools and data classes. If none exists, ask; asking signals maturity.'],
    reflection: 'Rewrite a prompt you might send about a real work problem (or one from this lesson) so it contains no personal data but still gets a useful answer. What did you remove, and what did you keep?',
  },
  // ------------------------------------------------------------------
  {
    id: 'ai-4',
    title: 'Grounding, RAG and AI on company data',
    minutes: 45,
    objectives: [
      'Explain grounding and retrieval-augmented generation (RAG) in plain terms',
      'Describe embeddings and similarity search at an intuitive level, and compute a cosine similarity',
      'Diagnose why AI connected to company data still makes mistakes: retrieval misses, stale documents, wrong metric definitions',
      'Explain how semantic layers and metric definitions help, and check AI-written SQL against a definition',
    ],
    body: `
## The problem RAG solves

From lesson 1: a model knows only its training data plus what is in its context window. It has never seen your company's policies, metric definitions or tables. **Grounding** means giving the model trusted, relevant material at answer time and asking it to answer from that material, ideally with citations.

**Retrieval-augmented generation (RAG)** automates this:

\`\`\`text
1. Index (ahead of time):  split documents into chunks → compute an embedding for each chunk → store them
2. Retrieve (per question): embed the question → find the most similar chunks
3. Generate:               put the top chunks + the question into the prompt → the model answers, citing chunks
\`\`\`

Many "chat with your docs", internal copilots and AI features in BI tools work roughly like this; some search with keywords as well as (or instead of) embeddings.

## Embeddings, intuitively

An **embedding** turns a piece of text into a list of numbers (a vector, often hundreds or thousands long) so that texts with **similar meaning** get **similar vectors**. "readmitted within 30 days" and "returned to hospital within a month" end up close together even though they share almost no words.

"Close" is usually measured with **cosine similarity**, the cosine of the angle between two vectors:

\`\`\`text
cos(a, b) = (a · b) / (|a| × |b|)
  a · b = a1·b1 + a2·b2 + …        (dot product)
  |a|   = √(a1² + a2² + …)         (length)
\`\`\`

It's 1 when vectors point the same way, 0 when unrelated (perpendicular). Tiny example: a = (3, 4), b = (4, 3): a · b = 12 + 12 = 24, |a| = |b| = 5, so cos = 24 / 25 = **0.96**. Very similar.

Real embedding dimensions aren't human-readable topics; the toy vectors in the practice questions pretend they are, so you can see what's happening.

## Why AI on company data still gets things wrong

| Failure | What happens | Example |
|---|---|---|
| **Retrieval miss** | the right chunk isn't retrieved, so the model answers from general knowledge or a near-miss | the question says "bounce-backs"; the policy says "30-day readmissions" |
| **Stale or conflicting docs** | similarity search doesn't know which version is current | a 2019 draft definition outranks the 2025 approved one |
| **Wrong metric definition** | the model uses a common-sense definition, not your company's | "active subscribers" counted from a plan field instead of subscription status |
| **Chunking problems** | a table or rule is split across chunks; the exception lands in a chunk that isn't retrieved | "…excluding planned readmissions" is on the next page |
| **Grounded but wrong** | the model has the right chunk and still misreads or over-generalizes it | the policy says "inpatient" and the answer applies it to all visits |

Better models don't fix most of these, because they're **data and content-management problems**. The analyst's value is knowing which definition is right.

## Semantic layers: define the metric once

A **semantic layer** (also called a metrics layer; dbt's semantic layer, LookML in Looker and Power BI semantic models are well-known examples) stores business definitions as code:

\`\`\`text
metric: active_subscribers
  definition: count of subscriptions where status = 'active'
  owner: product analytics      approved: 2025-06
metric: mrr
  definition: sum(monthly_price) over subscriptions where status = 'active'
\`\`\`

When AI tools (and people) query **through** these definitions instead of writing SQL from scratch on raw tables, everyone gets the same number. In general, AI analytics tools are noticeably more reliable when they're given well-described, curated models and metrics than when they're pointed at raw tables. A practical point for your career: writing clear metric definitions and documentation is becoming *more* valuable because of AI, not less.

## Text-to-SQL pitfalls

"Ask a question in English, get SQL" is useful and getting better. Watch for:

- **Wrong definition:** our \`users.current_plan\` still shows Pro or Team for 64 users whose subscription was **canceled**. "How many paying users?" written against \`current_plan\` gives 295; the approved definition (active subscriptions) gives 231.
- **Wrong join or grain:** joining to a table with several rows per key multiplies rows and inflates sums.
- **Silent filters and NULLs:** pending claims dropped or treated as zero; \`WHERE\` on the wrong date column.
- **Ambiguous questions:** "revenue last quarter": billed or collected? calendar or fiscal quarter?
- **Plausible names that don't exist:** columns guessed from the question (\`is_active\`) rather than taken from the schema.

The check is the same as in lesson 2: read the query, compare it to the written definition, reconcile against a known number.

> **On the job:** a product manager asks an AI BI assistant for "paying users by channel" and gets numbers 28% too high. The fix isn't a better prompt; it's an approved \`active_subscribers\` metric in the semantic layer that the assistant must use. Analysts who can spot and fix this are the ones teams trust.

> **AI in practice:** when you ask an assistant for SQL, paste the **definition** along with the schema: "Active subscriber = subscription with status 'active' (not users.current_plan)."

## Common mistakes
- Assuming "connected to our data" means "correct about our data".
- Fixing a bad answer by rewording the prompt instead of fixing the document or definition.
- Leaving old drafts in the indexed folder.
- Judging a RAG tool by a few demo questions instead of a test set (next lesson).
`,
    resources: [
      yt('retrieval augmented generation explained simply', 'RAG explained'),
      yt('embeddings and vector search explained for beginners', 'Embeddings and vector search, intuitively'),
      mlcc('Its embeddings unit shows how similar items end up close together'),
    ],
    practice: [
      {
        id: 'ai-4-p1', type: 'numeric', concept: 'cosine-similarity',
        prompt: 'Compute the cosine similarity of a = (1, 2) and b = (2, 1). (Round to 2 decimals.)',
        answer: 0.8, tolerance: 0.005,
        hint: 'Dot product = 1·2 + 2·1. Each length = √(1² + 2²) = √5.',
        explanation: 'a · b = 4; |a| × |b| = √5 × √5 = 5; cos = 4 / 5 = **0.80**. Fairly similar: the vectors point in related directions.',
      },
      {
        id: 'ai-4-p2', type: 'python', concept: 'retrieval',
        prompt: 'A toy RAG index has four document chunks with 4-number "embeddings" (pretend the dimensions mean billing, clinical, product, finance). Complete `cosine(a, b)` and the code sets `result` to the **title of the chunk most similar to the question**. The code is written; you only fill in one line. Then read the explanation: is the retrieved chunk the one you want?',
        starter: `import numpy as np

chunks = {
    'Readmission rate definition (approved 2025)': [0.10, 0.90, 0.00, 0.30],
    'Readmission rate definition (2019 draft, superseded)': [0.10, 0.95, 0.05, 0.15],
    'Collection rate definition': [0.90, 0.20, 0.00, 0.60],
    'Active subscriber definition': [0.00, 0.05, 0.95, 0.30],
}
question = np.array([0.10, 0.95, 0.05, 0.10])   # "How do we calculate 30-day readmissions?"

def cosine(a, b):
    a, b = np.array(a), np.array(b)
    return 0   # replace: dot product / (length of a * length of b)

scores = {title: cosine(question, vec) for title, vec in chunks.items()}
print(scores)
result = max(scores, key=scores.get)
`,
        solution: `import numpy as np

chunks = {
    'Readmission rate definition (approved 2025)': [0.10, 0.90, 0.00, 0.30],
    'Readmission rate definition (2019 draft, superseded)': [0.10, 0.95, 0.05, 0.15],
    'Collection rate definition': [0.90, 0.20, 0.00, 0.60],
    'Active subscriber definition': [0.00, 0.05, 0.95, 0.30],
}
question = np.array([0.10, 0.95, 0.05, 0.10])

def cosine(a, b):
    a, b = np.array(a), np.array(b)
    return (a @ b) / (np.linalg.norm(a) * np.linalg.norm(b))

scores = {title: cosine(question, vec) for title, vec in chunks.items()}
result = max(scores, key=scores.get)
`,
        hint: '`return (a @ b) / (np.linalg.norm(a) * np.linalg.norm(b))`. `a @ b` is the dot product and `np.linalg.norm` is the length.',
        explanation: 'The top chunk is the **2019 draft (superseded)**, with similarity ≈ 0.999 vs ≈ 0.976 for the approved 2025 definition. Similarity search measures closeness of meaning, not freshness or authority. The fixes are content fixes: remove superseded documents from the index, add metadata (status, date, owner) and filter on it, or route metric questions to a governed definition.',
      },
      {
        id: 'ai-4-p3', type: 'sql', concept: 'text-to-sql',
        prompt: 'An AI assistant answered "How many paying subscribers do we have?" with `SELECT COUNT(*) FROM users WHERE current_plan <> \'Free\'` (295). The approved metric is **subscriptions with `status = \'active\'`**. Complete the query below. Return one column `active_subscribers`.',
        starter: "SELECT COUNT(*) AS active_subscribers\nFROM subscriptions\nWHERE ____",
        solution: "SELECT COUNT(*) AS active_subscribers FROM subscriptions WHERE status = 'active'",
        hint: "WHERE status = 'active'",
        explanation: '**231** active subscribers. The AI\'s 295 includes 64 users whose subscriptions were canceled but whose `current_plan` field was never reset, a 28% overstatement. The query was valid SQL; the definition was wrong. This is what semantic layers prevent.',
      },
      {
        id: 'ai-4-p4', type: 'mcq', concept: 'rag-failures',
        prompt: 'An internal HR assistant (RAG over the policy wiki) says employees get 10 days of PTO. The current policy says 15; the 10-day rule is from a 2021 page still in the wiki. What kind of failure is this, and what\'s the best fix?',
        choices: [
          'A temperature problem; set it to 0',
          'Stale documents in the index; remove or mark superseded pages and filter retrieval by status/date',
          'The model is too small; buy a bigger one',
          'Users should phrase questions more precisely',
        ],
        answer: 1,
        explanation: 'The model faithfully used what retrieval gave it. The fix is in the content and index: retire old versions, add metadata, filter. Temperature and model size don\'t solve a wrong source.',
      },
      {
        id: 'ai-4-p5', type: 'multi', concept: 'text-to-sql',
        prompt: 'Select **all** good practices when using AI-generated SQL on company data.',
        choices: [
          'Give the assistant the schema and the written metric definition',
          'Check the query\'s filters and joins against the definition before trusting the number',
          'Reconcile the result against a known, trusted figure',
          'Accept the result if the SQL runs without errors',
          'Let the assistant guess column names from the question wording',
        ],
        answers: [0, 1, 2],
        explanation: 'Context in, definition check, reconciliation. Running without errors proves only that the syntax is valid, and guessed column names cause errors or, worse, the wrong similarly named column.',
      },
    ],
    quiz: [
      {
        id: 'ai-4-q1', type: 'mcq', concept: 'rag',
        prompt: 'Which is the best one-sentence description of retrieval-augmented generation (RAG)?',
        choices: [
          'Retraining the model on company documents every night',
          'Finding relevant passages from a document collection at question time and including them in the prompt so the model answers from them',
          'A way to make models run faster',
          'A database that stores the model\'s past answers',
        ],
        answer: 1,
        explanation: 'RAG changes the prompt, not the model\'s weights. That makes it cheaper and easier to update than retraining, and its quality depends on what gets retrieved.',
      },
      {
        id: 'ai-4-q2', type: 'mcq', concept: 'embeddings',
        prompt: 'Why can embedding search match "patients who came back within a month" to a chunk about "30-day readmissions"?',
        choices: [
          'Because the phrases share many exact words',
          'Because embeddings place texts with similar meaning close together, even with different wording',
          'Because the model memorized the company\'s wiki during training',
          'Because cosine similarity counts shared letters',
        ],
        answer: 1,
        explanation: 'Embeddings capture meaning learned from huge amounts of text, so paraphrases land near each other. Keyword search would miss this match, which is why many systems combine both.',
      },
      {
        id: 'ai-4-q3', type: 'sql', concept: 'semantic-layer',
        prompt: 'The approved definition of **MRR** (monthly recurring revenue) is the sum of `monthly_price` over subscriptions with `status = \'active\'`. Complete the query. Return one column `mrr`, rounded to 2 decimals.',
        starter: "SELECT ROUND(SUM(monthly_price), 2) AS mrr\nFROM subscriptions\nWHERE ____",
        solution: "SELECT ROUND(SUM(monthly_price), 2) AS mrr FROM subscriptions WHERE status = 'active'",
        explanation: 'MRR = **$3,894.00**. Without the filter you\'d get $4,951 (including canceled subscriptions), 27% too high. Writing the definition down once, and making tools use it, is the point of a semantic layer.',
      },
      {
        id: 'ai-4-q4', type: 'mcq', concept: 'semantic-layer',
        prompt: 'What\'s the main way a semantic layer improves AI answers about business metrics?',
        choices: [
          'It makes the language model smarter',
          'It gives the AI (and people) governed, pre-defined metrics and relationships to use, so "active subscribers" means the same thing everywhere',
          'It encrypts the data',
          'It removes the need to check results',
        ],
        answer: 1,
        explanation: 'The model is unchanged; the input is better. Definitions, joins and filters are decided once by people accountable for them. You still check results, but there are far fewer ways to be wrong.',
      },
      {
        id: 'ai-4-q5', type: 'multi', concept: 'rag-failures',
        prompt: 'A RAG assistant over clinical quality documents gives a wrong answer. Select **all** plausible causes.',
        choices: [
          'The relevant chunk wasn\'t retrieved (retrieval miss)',
          'An outdated version of the document outranked the current one',
          'An exception was in a different chunk that wasn\'t retrieved',
          'The model misread a chunk it did retrieve',
          'RAG systems can\'t be wrong if they show citations',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'All four are real failure modes. Citations help you **check**, but a cited answer can still misstate its source; open the citation.',
      },
      {
        id: 'ai-4-q6', type: 'mcq', concept: 'text-to-sql',
        prompt: 'An AI-generated query for "total spend per customer" joins `transactions` to `accounts` and then to a table with **one row per account per month**. Totals look about 12× too high. What happened?',
        choices: [
          'The AI used the wrong currency',
          'A join to a table at a finer grain duplicated each transaction many times (fan-out)',
          'SQL rounds large numbers incorrectly',
          'Temperature was too high',
        ],
        answer: 1,
        explanation: 'Joining to a table with several rows per key multiplies rows, and SUM adds the copies. Comparing row counts before and after the join catches this. You\'ll practice it in the SQL track.',
      },
      {
        id: 'ai-4-q7', type: 'numeric', concept: 'retrieval-eval',
        prompt: 'You test a RAG assistant with **50** questions whose correct source chunk you know. The correct chunk appears in the top 3 retrieved results for **41** of them. What is retrieval recall@3? (Round to 2 decimals.)',
        answer: 0.82, tolerance: 0.005,
        explanation: '41 ÷ 50 = **0.82**. For the other 18% of questions the model can\'t answer from the right source, however good it is. Measuring retrieval separately from answer quality tells you which part to fix; the next lesson builds on this.',
      },
    ],
    takeaways: [
      'RAG = retrieve relevant chunks, put them in the prompt, answer from them; it changes inputs, not the model.',
      'Embeddings put similar meanings close together; cosine similarity measures closeness, not freshness or authority.',
      'Most errors on company data are content and definition problems: retrieval misses, stale docs, wrong metric definitions.',
      'Semantic layers and written metric definitions are the durable fix, and an analyst skill that AI makes more valuable.',
    ],
    tips: ['When you join a team, find (or start) the metric definitions document. Paste the relevant definition into every AI prompt that touches that metric.'],
    reflection: 'Explain to a product manager why the AI assistant said 295 paying subscribers when the dashboard says 231, and what change would stop it from happening again.',
  },
  // ------------------------------------------------------------------
  {
    id: 'ai-5',
    title: 'Evaluating AI systems: metrics, experiments, fairness and regulation',
    minutes: 50,
    objectives: [
      'Run an offline evaluation: test sets, confusion matrix, precision and recall, human review',
      'Explain how online A/B tests measure the real impact of AI features, including guardrail metrics',
      'Check performance by subgroup and compute a selection-rate impact ratio',
      'Summarize the main regulatory landscape (EU AI Act tiers, US sector rules, NYC Local Law 144) and where to check current details',
    ],
    body: `
## "It works in the demo" is not an evaluation

Every AI feature eventually meets the question: **how good is it, for whom, and compared to what?** Analysts are often the ones who answer it, because evaluation is measurement: test sets, rates, experiments, segments. That's familiar territory for you.

## Offline evaluation: test sets

Before launch, run the system on a **test set** of examples with known correct answers ("labels"), kept separate from anything used to build or tune it.

- **Classifier** (fraud flag, claim-denial risk, ticket routing): compare predictions with labels.
- **Generative output** (summaries, SQL, answers): use rubrics scored by trained human reviewers, automated checks where possible (does the SQL run? does it return the known number?), and sometimes an LLM as a judge, itself checked against human ratings.

### Confusion matrix, precision, recall

A fraud model flags transactions. Against the truth:

| | Actually fraud | Not fraud |
|---|---|---|
| **Flagged** | TP (true positive) | FP (false positive) |
| **Not flagged** | FN (false negative) | TN (true negative) |

\`\`\`text
precision = TP / (TP + FP)    "of what we flagged, how much was really fraud?"
recall    = TP / (TP + FN)    "of all the fraud, how much did we catch?"
accuracy  = (TP + TN) / all   (misleading when positives are rare)
\`\`\`

**Worked evaluation on our data.** A vendor's "AI fraud flag" turns out to be a simple rule: flag any spending transaction of **$1,000 or more** (\`amount <= -1000\`). On the 5,029 non-deposit transactions with confirmed fraud labels:

| | Fraud | Not fraud |
|---|---|---|
| Flagged | 16 | 259 |
| Not flagged | 46 | 4,708 |

- Precision = 16 / 275 ≈ **5.8%**: about 17 alerts for every real fraud.
- Recall = 16 / 62 ≈ **25.8%**: three of four frauds missed.
- Accuracy ≈ 93.9%, which sounds great, yet a model that **never** flags anything scores 98.8%. With rare events, accuracy hides everything that matters.

Which metric matters depends on costs: a missed fraud (FN) costs money, a false alert (FP) costs an analyst's time and annoys a customer. In healthcare screening, missing a sick patient is usually worse than an extra follow-up, so recall gets priority; for alerts that trigger expensive manual review, precision matters more. Raising or lowering the threshold trades one for the other.

### Look inside: subgroups

Overall numbers hide subgroup failures. Break recall down by category (you'll do it in SQL below) and the $1,000 rule catches **no** fraud at all in dining, entertainment, groceries or utilities, because purchases there are small. A model can look acceptable on average and fail completely for a segment. When segments are **people** (age, sex, race, disability, neighborhood), that's a **fairness** problem, and in some domains a legal one.

### Human review

For generative AI, plan reviews: a random sample (not just complaints), a written rubric, two reviewers on part of the sample to check they agree, and enough examples for a stable estimate. Roughly 400 reviewed outputs estimate an error rate within about ±5 percentage points (the statistics track explains why).

## Online evaluation: A/B tests of AI features

Offline metrics don't tell you whether the feature helps users or the business. That's what an **A/B test** does: randomly give some users the AI feature, keep a control group, compare outcomes.

**Example.** A support team tests AI-drafted replies. Control: 4,000 tickets, 62.0% resolved on first contact. Treatment: 4,000 tickets, 65.0%. Lift = **+3.0 percentage points** (about +4.8% relative). Before celebrating, check **guardrail metrics**: customer satisfaction, escalations, reopen rate, compliance errors in replies. A faster wrong answer isn't a win. Whether 3 points is more than noise is a significance question; the statistics track's A/B testing lessons cover it.

## Fairness: a concrete measure

Hiring, lending and insurance use **selection rates** by group. The **impact ratio** is a group's selection rate divided by the rate of the most-selected group. Example: a résumé-screening tool advances 120 of 400 men (30%) and 90 of 400 women (22.5%): impact ratio = 22.5 / 30 = **0.75**. U.S. federal employment guidelines from 1978 use a "**four-fifths rule**" (below 0.8 is generally treated as evidence of adverse impact, a rule of thumb, not a legal verdict). Fairness has several definitions (equal selection rates, equal error rates, calibration) that can conflict; choosing one is a policy decision to make explicitly, with legal input.

## Regulation: a map, not legal advice

Rules are changing quickly; use this as orientation and check official sources for current status.

- **EU AI Act** (Regulation (EU) 2024/1689, in force since August 2024, obligations phasing in over several years; some timelines have faced proposed changes). It sorts AI by risk:
  - **Unacceptable risk: prohibited** (e.g. social scoring by public authorities, certain manipulative techniques);
  - **High risk: strict obligations** (risk management, data governance, documentation, human oversight, accuracy). Examples include AI used in hiring and worker management, creditworthiness scoring, some life and health insurance pricing, and AI in regulated products such as medical devices;
  - **Limited risk: transparency duties** (e.g. telling people they're talking to a chatbot, labeling deepfakes);
  - **Minimal risk:** most other uses; plus separate rules for general-purpose AI models. It can apply to non-EU companies whose AI is used in the EU.
- **United States:** no single comprehensive federal AI law as of this writing; federal policy has shifted between administrations. Existing laws apply to AI: fair lending (ECOA and Regulation B require specific reasons when credit is denied, even if a complex model made the decision), fair credit reporting, anti-discrimination in employment (Title VII, enforced by the EEOC), HIPAA, FDA oversight of AI-enabled medical devices, and FTC rules against unfair or deceptive practices. Several states have passed AI laws (Colorado's is the most comprehensive; Illinois and Texas also have AI laws), with effective dates and scope still changing.
- **NYC Local Law 144** (enforced since July 2023): employers and employment agencies using an **automated employment decision tool** for candidates or employees in New York City must have an independent **bias audit** within the year before use, publish a summary of results (including impact ratios), and notify candidates.

> **On the job:** in finance, model risk management teams (following bank regulators' model risk guidance) review models before use, increasingly including AI. In healthcare, clinical AI is validated on local patients before use. In product, AI features ship behind A/B tests with guardrails. Each needs analysts who can build a test set, compute these metrics by segment and explain trade-offs.

> **Interview tip:** "How would you evaluate this AI feature?" Structure: (1) define success and harms, (2) offline test set with the right metric (precision vs recall) **by segment**, (3) human review for generated output, (4) A/B test with guardrails, (5) monitoring after launch, because data drifts.

## Common mistakes
- Reporting accuracy on rare events.
- Evaluating on examples the system was tuned on.
- Reporting only the overall average, not subgroups.
- Shipping on offline metrics without an online test, or an online win without guardrails.
`,
    resources: [
      mlcc('See its classification unit: confusion matrix, precision, recall, thresholds'),
      { title: 'EUR-Lex: EU AI Act, Regulation (EU) 2024/1689 (official text)', url: 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj', kind: 'docs', note: 'Primary source; check the European Commission\'s AI pages for current timelines' },
      { title: 'NIST AI Risk Management Framework', url: 'https://www.nist.gov/itl/ai-risk-management-framework', kind: 'reading', note: 'Free, voluntary U.S. framework widely used to structure AI governance' },
    ],
    practice: [
      {
        id: 'ai-5-p1', type: 'sql', concept: 'confusion-matrix',
        prompt: 'Build the confusion matrix for the "AI fraud flag" (flag = `amount <= -1000`) on spending transactions (`category <> \'Deposit\'`). Three columns are done; complete `fn` (fraud that was **not** flagged). Return `tp`, `fp`, `fn`, `tn` in that order.',
        starter: "SELECT\n  SUM(CASE WHEN amount <= -1000 AND is_fraud = 1 THEN 1 ELSE 0 END) AS tp,\n  SUM(CASE WHEN amount <= -1000 AND is_fraud = 0 THEN 1 ELSE 0 END) AS fp,\n  SUM(CASE WHEN ____ THEN 1 ELSE 0 END) AS fn,\n  SUM(CASE WHEN amount > -1000 AND is_fraud = 0 THEN 1 ELSE 0 END) AS tn\nFROM transactions\nWHERE category <> 'Deposit'",
        solution: "SELECT SUM(CASE WHEN amount <= -1000 AND is_fraud = 1 THEN 1 ELSE 0 END) AS tp, SUM(CASE WHEN amount <= -1000 AND is_fraud = 0 THEN 1 ELSE 0 END) AS fp, SUM(CASE WHEN amount > -1000 AND is_fraud = 1 THEN 1 ELSE 0 END) AS fn, SUM(CASE WHEN amount > -1000 AND is_fraud = 0 THEN 1 ELSE 0 END) AS tn FROM transactions WHERE category <> 'Deposit'",
        hint: 'Not flagged means amount > -1000; fraud means is_fraud = 1.',
        explanation: 'TP 16, FP 259, FN 46, TN 4,708 (total 5,029). Every evaluation metric comes from these four numbers.',
      },
      {
        id: 'ai-5-p2', type: 'numeric', concept: 'precision',
        prompt: 'Using TP = 16 and FP = 259, what is the flag\'s **precision**? (Decimal, 3 places.)',
        answer: 0.058, tolerance: 0.001,
        hint: 'TP / (TP + FP)',
        explanation: '16 / 275 ≈ **0.058**: about 1 in 17 alerts is real fraud. If each alert takes 10 minutes of analyst time, that\'s about 2.8 hours of review per fraud found.',
      },
      {
        id: 'ai-5-p3', type: 'numeric', concept: 'recall',
        prompt: 'Using TP = 16 and FN = 46, what is the flag\'s **recall**? (Decimal, 3 places.)',
        answer: 0.258, tolerance: 0.001,
        hint: 'TP / (TP + FN)',
        explanation: '16 / 62 ≈ **0.258**: three quarters of fraud goes uncaught. Low precision *and* low recall: this "AI" flag needs work, whatever the vendor deck says.',
      },
      {
        id: 'ai-5-p4', type: 'sql', concept: 'subgroup-evaluation',
        prompt: 'Break recall down by `category`. For spending transactions, return `category`, `fraud_cases` (number of `is_fraud = 1` rows) and `caught` (fraud rows that were also flagged, `amount <= -1000`). Complete the `caught` expression.',
        starter: "SELECT category,\n       SUM(is_fraud) AS fraud_cases,\n       SUM(CASE WHEN ____ THEN 1 ELSE 0 END) AS caught\nFROM transactions\nWHERE category <> 'Deposit'\nGROUP BY category",
        solution: "SELECT category, SUM(is_fraud) AS fraud_cases, SUM(CASE WHEN is_fraud = 1 AND amount <= -1000 THEN 1 ELSE 0 END) AS caught FROM transactions WHERE category <> 'Deposit' GROUP BY category",
        hint: 'Both conditions: is_fraud = 1 AND amount <= -1000.',
        explanation: 'Shopping 7 of 8 and Healthcare 3 of 4 are mostly caught, Travel 6 of 8, but Dining (0/11), Entertainment (0/15), Groceries (0/6) and Utilities (0/10) are **never** caught: a fixed dollar threshold can\'t see fraud in small-ticket categories. The overall 26% recall hid this. Always evaluate by segment.',
      },
      {
        id: 'ai-5-p5', type: 'numeric', concept: 'impact-ratio',
        prompt: 'A résumé-screening tool advances **120 of 400** male applicants and **90 of 400** female applicants. What is the impact ratio for female applicants (their selection rate ÷ the highest group\'s rate)? (Round to 2 decimals.)',
        answer: 0.75, tolerance: 0.005,
        hint: 'Rates: 120/400 and 90/400. Divide the lower by the higher.',
        explanation: '0.225 / 0.30 = **0.75**, below the four-fifths (0.8) rule of thumb, which would normally prompt a closer look at the tool and the job-relatedness of its criteria. NYC Local Law 144 bias audits report impact ratios like this one.',
      },
    ],
    quiz: [
      {
        id: 'ai-5-q1', type: 'numeric', concept: 'accuracy-paradox',
        prompt: 'Among 5,029 spending transactions, 62 are fraud. A "model" that **never** flags anything has what accuracy, in percent? (Round to 1 decimal.)',
        answer: 98.8, tolerance: 0.05,
        explanation: '(5,029 − 62) / 5,029 ≈ **98.8%**, higher than our real flag\'s 93.9%, while catching zero fraud. For rare events, report precision and recall (or similar), never accuracy alone.',
      },
      {
        id: 'ai-5-q2', type: 'mcq', concept: 'precision-recall',
        prompt: 'A hospital uses an AI model to flag patients at high risk of sepsis for a nurse to check. Missing a septic patient is far worse than an extra check. Which metric should the evaluation emphasize?',
        choices: ['Precision', 'Recall', 'Accuracy', 'Average model confidence'],
        answer: 1,
        explanation: 'Recall measures how many true cases are caught. You still watch precision (too many false alarms lead to alert fatigue, and staff start ignoring alerts), but the priority follows the costs of each error.',
      },
      {
        id: 'ai-5-q3', type: 'numeric', concept: 'ab-testing-ai',
        prompt: 'An A/B test of AI-drafted support replies: control resolves **2,480 of 4,000** tickets on first contact; treatment resolves **2,600 of 4,000**. What is the absolute lift in percentage points? (Round to 1 decimal.)',
        answer: 3.0, tolerance: 0.05,
        explanation: '65.0% − 62.0% = **3.0 percentage points** (about 4.8% relative). Next: check significance (statistics track) and guardrails such as satisfaction, reopen rate and escalations before recommending launch.',
      },
      {
        id: 'ai-5-q4', type: 'multi', concept: 'offline-eval',
        prompt: 'Select **all** good practices for an offline evaluation of an AI system.',
        choices: [
          'Use a test set kept separate from examples used to build or tune the system',
          'Report metrics by relevant subgroup, not only overall',
          'Review a random sample of outputs, not only the ones users complained about',
          'Evaluate on the vendor\'s demo examples',
          'Choose the metric after seeing which one looks best',
        ],
        answers: [0, 1, 2],
        explanation: 'Separate test data, segment-level metrics and random sampling give honest estimates. Demo examples are cherry-picked, and choosing the metric afterward is the evaluation version of p-hacking.',
      },
      {
        id: 'ai-5-q5', type: 'mcq', concept: 'eu-ai-act',
        prompt: 'Under the EU AI Act\'s risk-based approach, an AI system that scores individuals\' creditworthiness for loans falls in which category?',
        choices: ['Prohibited', 'High risk', 'Limited risk (transparency only)', 'Out of scope'],
        answer: 1,
        explanation: 'Creditworthiness assessment of natural persons is listed as high-risk (with a narrow exception for fraud detection), bringing obligations such as risk management, data governance, documentation and human oversight. Check the official text and Commission guidance for current timelines.',
      },
      {
        id: 'ai-5-q6', type: 'mcq', concept: 'nyc-aedt',
        prompt: 'What does NYC Local Law 144 require of employers using an automated employment decision tool for NYC candidates?',
        choices: [
          'Nothing; it is voluntary guidance',
          'An independent bias audit within the year before use, a published summary of results, and notice to candidates',
          'A ban on all AI in hiring',
          'Approval from the EU before use',
        ],
        answer: 1,
        explanation: 'Bias audit, public summary (with selection rates and impact ratios), and candidate notice. It doesn\'t ban tools or set a pass mark; the details are on the NYC Department of Consumer and Worker Protection site.',
      },
      {
        id: 'ai-5-q7', type: 'mcq', concept: 'us-regulation',
        prompt: 'A bank\'s AI model denies a credit application. Which statement reflects U.S. rules?',
        choices: [
          'No explanation is needed because AI made the decision',
          'Under ECOA/Regulation B, the applicant must get specific principal reasons for the denial, even when the model is complex',
          'The EU AI Act governs all U.S. bank decisions',
          'Only HIPAA applies',
        ],
        answer: 1,
        explanation: 'Existing fair-lending law applies to AI. The CFPB has said complex algorithms don\'t excuse creditors from giving specific reasons. For analysts this means models must be explainable enough to produce those reasons.',
      },
      {
        id: 'ai-5-q8', type: 'mcq', concept: 'guardrails',
        prompt: 'An AI feature raises first-contact resolution by 3 points in an A/B test, but ticket reopen rate rises from 5% to 9%. What\'s the best recommendation?',
        choices: [
          'Launch: the primary metric improved',
          'Don\'t launch yet: a guardrail worsened, suggesting some "resolutions" were wrong; investigate (e.g. review reopened tickets) and iterate',
          'Ignore reopen rate; it wasn\'t the primary metric',
          'Stop all AI work',
        ],
        answer: 1,
        explanation: 'Guardrails exist to catch wins that are really harms. Here the AI may be closing tickets with wrong answers. Reviewing a sample of reopened tickets would show what went wrong.',
      },
    ],
    takeaways: [
      'Evaluate on a separate test set; for rare events use precision and recall, never accuracy alone.',
      'Always break metrics down by segment; averages hide complete failures and fairness problems.',
      'Offline metrics show the model works; online A/B tests with guardrails show the feature helps.',
      'Regulation is risk-based and fast-moving: know the map (EU AI Act tiers, U.S. sector laws, NYC LL144) and check official sources.',
    ],
    tips: ['In interviews, when asked about any model or AI feature, say "I\'d check it by segment." It shows judgment in seven words.'],
    reflection: 'You\'re asked whether to buy the vendor\'s fraud flag from this lesson. Write a short recommendation with the numbers: precision, recall, the segment failure, and what you\'d test next.',
  },
];
