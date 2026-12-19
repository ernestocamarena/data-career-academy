# Curriculum research (December 2026)

How the curriculum was checked against official programs and current hiring demand, what changed as a result, and the sources.

**Method and limits.** Research used web search. Direct page fetches to learn.microsoft.com, developers.google.com, coursera.org and several job sites were blocked in the build environment, so findings come from search results cross-checked across several sources. Posting-frequency numbers come from different studies with different samples and disagree on exact percentages; the *ordering* of skills is consistent and is what the curriculum relies on. Items marked **(verify)** were seen only in search summaries.

## 1. What employers ask for

| Skill | Internship expectation | Entry-level full-time | Evidence |
|---|---|---|---|
| SQL | Required or strongly preferred almost everywhere | Required | ~53–75% of analyst postings across 2025–26 studies |
| BI tool (Power BI or Tableau) | A plus; either is accepted | Commonly required | BI/visualization tools in ~74% of postings in one 2,585-posting study; Power BI ≈ Tableau |
| Excel | Core requirement in finance | "Advanced" = pivots, XLOOKUP, Power Query, dynamic arrays | 29–81% depending on the study; VBA in under 1% of financial analyst postings (Indeed) |
| Python (pandas) | Often "SQL and/or Python"; required for media/DS interns | ~40–55%; expected in product roles | Multiple posting analyses |
| Statistics / A/B testing | Basic | Expected in product roles; core for data science | Product analytics postings |
| Cloud warehouse, dbt | Rare | A plus (~26% mention the "modern data stack") | Posting analyses |
| AI skills | Occasional | ~45% of data postings *mention* AI; ~7% explicitly *require* GenAI skills; prompt engineering under 1% | Indeed Hiring Lab; posting analyses |

**Important for career changers:** most corporate internships require current student enrollment (e.g. AT&T and Southwest state this). The realistic targets are entry-level, contract and rotational roles; the curriculum treats "internship-ready" as an early milestone, not the end goal.

**Industry must-knows**
- *Healthcare:* SQL on claims/EHR data, Epic reporting concepts (Clarity, Caboodle), ICD-10/CPT codes, HEDIS and CMS Star measures, HIPAA/PHI handling.
- *Finance:* advanced Excel first, then SQL; data governance and quality controls; regulatory reporting basics; VBA only as a "plus".
- *Product/tech:* SQL on event data, Python, A/B testing, funnel/retention/engagement metrics, warehouses like Snowflake/BigQuery.

## 2. Benchmarks against official programs

**Microsoft PL-300 (skills measured as of April 20, 2026):** Prepare the data 25–30%, Model the data 25–30%, Visualize and analyze 25–30%, Manage and secure 15–20%. New items include Copilot skills (narrative visual, creating report pages, summarizing the semantic model), and, per secondary sources, calculation groups, visual calculations and DAX query view **(verify)**. Passing score 700; free annual renewal. → The Power BI track was rebuilt around these four areas, with lessons added for each gap.

**Google Machine Learning Crash Course (refreshed 2024):** ML models (linear/logistic regression, classification), Data (numerical and categorical data, generalization and overfitting), Advanced models (neural networks, embeddings, large language models), Real-world ML (production systems, fairness). → Added regularization, data leakage and pipelines, threshold choice, neural networks and embeddings, LLM concepts, fairness and production monitoring to the ML track.

**Google Data Analytics and Advanced Data Analytics certificates:** the analytics certificate covers spreadsheets, SQL, Tableau, R and an AI-assisted job search, with AI used for cleaning, formulas and chart ideas. The advanced certificate covers Python, EDA, statistics, regression and ML basics. → Confirmed the core analyst order; added Tableau and regression diagnostics; Python is used instead of R because postings favor it.

**Data science interviews:** product data science loops test timed SQL, A/B testing (power, sample ratio mismatch, peeking, multiple testing), metrics and product sense, probability, Python/pandas, and behavioral questions. Deep learning and calculus are rarely tested. → Expanded A/B testing; added probability interview practice and causal thinking.

**Excel (employer usage and MO-201 Expert objectives):** dynamic arrays, LET/LAMBDA, what-if analysis, Power Pivot, financial functions, data validation; macros only as awareness. → New "Advanced Excel" module.

## 3. AI in the curriculum

Fundamentals stay the core. AI appears as:
1. A short **AI Literacy for Analysts** module right after Orientation: how LLMs work, hallucination and verification, privacy (PHI/PII), grounding/RAG, and evaluation, bias and regulation.
2. An **"AI in practice"** lesson inside each track (SQL, Excel, Power BI, Python, Stats, Business, ML, Career). Each is built around a hands-on verification exercise, e.g. "find the bug in this AI-written SQL".

Evidence behind this design:
- Text-to-SQL is weak on realistic schemas: about 10% success on the enterprise-style Spider 2.0 benchmark vs 86% on the simpler Spider 1.0.
- Productivity gains are real but uneven: +14% for novice support agents; consultants faster and better on tasks AI does well but worse on ones it does poorly; experienced developers 19% *slower* while believing they were faster (METR 2025).
- Most analytics professionals already use AI for code (dbt Labs 2025: ~70%), so the employer expectation is verified, responsible use.
- Regulated-industry examples:
  - The Epic Sepsis Model's AUC was 0.63 at an outside hospital.
  - The Obermeyer et al. (2019) proxy-bias finding.
  - CFPB requirements for specific adverse-action reasons in credit decisions.
  - Model risk management guidance (SR 11-7, reportedly updated in 2026 **(verify)**).

## 4. Structural changes made

- New tracks: **AI Literacy for Analysts** (Foundations) and **Tools of the Trade** (Git/GitHub early, cloud warehouses, dbt concepts).
- SQL: added data-quality controls, event-level data and AI-drafted SQL.
- Excel: added the Advanced Excel module (dynamic arrays, what-if analysis, Power Pivot, financial functions, healthcare case study, Copilot/Python in Excel).
- Power BI: lessons mapped to PL-300 sub-skills, including storage modes, calculation groups, visual calculations, Performance Analyzer and DAX query view, mobile layout, endorsement, sensitivity labels and Copilot.
- Visualization: added a Tableau crash course.
- Statistics: added bootstrap inference, regression diagnostics, experiment health checks and causal thinking; regression now comes before A/B testing.
- Python: added scipy/statsmodels, SQL from Python, APIs/JSON and a take-home project.
- Business: domain primers expanded (Epic, HEDIS, HIPAA, controls, regulatory reporting) plus AI across industries.
- ML: aligned with Google's ML Crash Course, plus responsible ML (SHAP/reason codes, fairness, monitoring).
- Career: realistic entry paths (student-only internships), and talking about AI use in interviews.
- Job-readiness weights rebalanced to match posting frequency.

## Sources

**Official programs**
- Microsoft PL-300 study guide: https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300
- Microsoft PL-300 skills PDF: https://cdn-dynmedia-1.microsoft.com/is/content/microsoftcorp/microsoft/final/en-us/microsoft-brand/documents/RWREll.pdf
- Microsoft MO-201 exam: https://learn.microsoft.com/en-us/certifications/exams/mo-201
- Copilot in Power BI: https://learn.microsoft.com/power-bi/create-reports/copilot-introduction
- Fabric Copilot capacity: https://learn.microsoft.com/fabric/enterprise/fabric-copilot-capacity
- Excel COPILOT function: https://support.microsoft.com/en-us/excel/copilot-function
- Python in Excel availability: https://support.microsoft.com/en-us/excel/python/python-in-excel-availability
- Google ML Crash Course: https://developers.google.com/machine-learning/crash-course
- Google ML Crash Course announcement: https://blog.google/technology/developers/machine-learning-crash-course/
- Google Data Analytics Certificate: https://www.coursera.org/professional-certificates/google-data-analytics
- Google Advanced Data Analytics Certificate: https://www.coursera.org/professional-certificates/google-advanced-data-analytics
- DeepLearning.AI Machine Learning Specialization: https://www.deeplearning.ai/courses/machine-learning-specialization

**Hiring demand**
- 365 Data Science, data analyst job market: https://365datascience.com/career-advice/the-data-analyst-job-market/
- 2,585-posting analysis: https://interviewstack.io/blog/data-analyst-skills-companies-want-2026
- 2,500-posting analysis: https://dev.to/gnana_6392e836fd500a957dc/data-analyst-skills-companies-want-in-2026-2500-posting-analysis-2518
- Froghire data analyst market: https://www.froghire.ai/job-market/title/data-analyst
- Indeed Hiring Lab, January 2026 labor market update: https://www.hiringlab.org/2026/01/22/january-labor-market-update-jobs-mentioning-ai-are-growing-amid-broader-hiring-weakness
- Minnesota DEED, AI in job postings: https://mn.gov/deed/newscenter/publications/trends/september-2026/ai-job-postings.jsp
- Indeed, financial analyst skills: https://www.indeed.com/hire/duties-and-skills/financial-analyst
- CFA Institute, Excel in finance: https://www.cfainstitute.org/insights/articles/why-excel-skills-matter-in-finance
- AT&T internship requirements: https://careers.att.jobs/careers/college/internships/technology-development-internships/data-analytics-internship/details-and-requirements
- Built In Chicago, entry-level data analyst jobs: https://www.builtinchicago.org/articles/entry-level-data-analyst-jobs-chicago

**Interviews**
- Interview Query, product data science interview: https://www.interviewquery.com/p/product-data-science-interview
- DataInterview, A/B testing questions: https://www.datainterview.com/blog/ab-testing-interview-questions
- Exponent, data science interview guide: https://www.tryexponent.com/blog/data-science-interview-guide

**AI evidence**
- Spider 2.0 text-to-SQL benchmark: https://spider2-sql.github.io/
- METR developer study: https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/
- NBER, generative AI and customer support: https://nber.org/papers/w31161
- BCG "jagged frontier" study: https://mitsloan.mit.edu/sites/default/files/2023-10/SSRN-id4573321.pdf
- dbt Labs, State of Analytics Engineering 2025: https://www.getdbt.com/resources/state-of-analytics-engineering-2025
- Stanford AI Index 2025: https://hai.stanford.edu/ai-index/2025-ai-index-report
- Epic Sepsis Model external validation: https://pubmed.ncbi.nlm.nih.gov/34152360/
- Obermeyer et al., racial bias in a health algorithm: https://pubmed.ncbi.nlm.nih.gov/31649194/
- CFPB adverse-action guidance: https://www.consumerfinance.gov/compliance/circulars/circular-2022-03-adverse-action-notification-requirements-in-connection-with-credit-decisions-based-on-complex-algorithms/
- OCC Bulletin 2026-13 (model risk management): https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-13.html
- FDA guidance on AI device change-control plans: https://www.fda.gov/regulatory-information/search-fda-guidance-documents/marketing-submission-recommendations-predetermined-change-control-plan-artificial
