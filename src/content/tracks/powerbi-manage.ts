import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const learn = (q: string, title: string) => ({ title: `Microsoft Learn: ${title}`, url: `https://learn.microsoft.com/en-us/search/?terms=${encodeURIComponent(q)}`, kind: 'docs' as const });
const STUDY_GUIDE = { title: 'PL-300 study guide (skills measured)', url: 'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300', kind: 'reading' as const };

// Shared SQL fragments
const ENC_PROV = 'FROM encounters e JOIN providers p ON p.provider_id = e.provider_id';
const ACC_CUST = 'FROM accounts a JOIN customers c ON c.customer_id = a.customer_id';

export const pbiManageLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'pbi-20',
    title: 'Workspaces, roles and apps',
    minutes: 50,
    downloads: ['providers', 'encounters'],
    objectives: [
      'Explain the difference between My workspace and a shared workspace, and what "publishing" does',
      'Choose the least-privileged workspace role (Admin, Member, Contributor, Viewer) for a scenario',
      'Decide between sharing an item, giving workspace access, and publishing an app with audiences',
      'Work out which licenses (Free, Pro, PPU, Fabric capacity) a team needs at a high level',
    ],
    body: `
## Where this module fits

PL-300's last skill area, **Manage and secure Power BI (15–20%)**, is about the **Power BI service** (app.powerbi.com): the cloud website where reports are published, shared, refreshed and secured. It's the smallest exam section, but it's full of "which role / which license / which feature" scenario questions that are easy points if you know the rules.

### What you can do for free (read this first)

| Task | Free Power BI Desktop (any Windows PC) | Needs the Power BI service (work/school account) |
|---|---|---|
| Build models, measures, reports | Yes | – |
| Define **RLS roles** and test with **View as** | Yes (lesson pbi-23) | Assigning people to roles |
| Incremental refresh **parameters and policy** | Yes (lesson pbi-22) | The refresh itself |
| Publish, workspaces, apps, sharing | – | Yes |
| Dashboards, alerts, subscriptions | – | Yes |
| Gateways, scheduled refresh | – | Yes |

The service needs a **work or school Microsoft account**; personal addresses like Gmail or Outlook.com can't sign up. If you have a school or employer account, you may be able to start a free trial. If not, learn this module **conceptually**: the exam tests decisions and rules, not clicks. The hands-on questions below use Desktop to build exactly what you would publish.

## Publishing: Desktop → service

**Home → Publish** in Desktop uploads your .pbix to a workspace you choose. In the service it becomes two items:

- a **semantic model** (formerly "dataset"): the tables, relationships, measures, RLS roles and refresh settings
- a **report**: the pages and visuals, connected to that semantic model

Several reports can share one semantic model. That's the "one model, many reports" pattern that keeps numbers consistent across teams.

## My workspace vs workspaces

| | My workspace | Workspace (shared) |
|---|---|---|
| Who it's for | You alone: drafts and experiments | A team or project, e.g. "Clinical Quality – Chicago" |
| Can you add other people? | No | Yes, with roles |
| Can you publish an app from it? | No | Yes, one app per workspace |
| Best practice | Never the home of production content | Production content lives here |

> **Exam tip:** If a scenario says "colleagues must be able to edit the report" or "publish an app", the content must be in a **workspace**, not My workspace.

## Workspace roles

Roles are given to people or (better) **security groups**. From most to least power:

| Capability | Admin | Member | Contributor | Viewer |
|---|:-:|:-:|:-:|:-:|
| View and interact with reports and dashboards | ✓ | ✓ | ✓ | ✓ |
| Create, edit, delete content; publish from Desktop | ✓ | ✓ | ✓ | |
| Schedule refresh, edit semantic model settings | ✓ | ✓ | ✓ | |
| Share items, add Members/Contributors/Viewers | ✓ | ✓ | | |
| Publish or update the workspace **app** | ✓ | ✓ | (update only, if allowed) | |
| Add or remove **Admins**, update or delete the workspace | ✓ | | | |

Two rules worth memorizing:

1. **Least privilege.** Give the lowest role that gets the job done. An analyst who builds and publishes reports but shouldn't manage access → **Contributor**. A manager who only reads → **Viewer** (or the app).
2. **Row-level security only filters Viewers.** Admins, Members and Contributors can edit the semantic model, so RLS doesn't apply to them (more in pbi-23). A nurse manager who must see only her own unit's rows can't be a Contributor.

## Three ways to give access

| Method | Best for | What the recipient gets |
|---|---|---|
| **Workspace role** | Collaborators who build content | Everything in the workspace, per their role |
| **Share an item** (Share button) | A few people, one report, ad hoc | Read access to that item, plus optional "allow reshare" and "allow build" |
| **App** | Broad, read-only distribution to many consumers | A polished, packaged set of reports with its own navigation |

### Apps and audiences

An **app** is a read-only package published **from a workspace** (one app per workspace). Consumers install it, and your edits stay hidden until you **Update app**, so you can work on the next version without breaking what executives see.

**Audiences** let one app show **different reports or pages to different groups**, e.g. the "Executives" audience sees the summary report, the "Care managers" audience also sees the patient-level report.

> **Exam tip:** Audiences control **which items** a group sees, not **which rows**. To limit rows (e.g. each region sees only its own data), you need **row-level security**. Questions love to offer "create an audience" as a wrong answer to a row-filtering requirement.

Other distribution options you should recognize: **embed in Microsoft Teams or SharePoint Online** (respects permissions), and **Publish to web**, which makes a report **public to anyone on the internet**. Never use it for PHI, financial or customer data. Admins often turn it off.

## Licensing at a high level

| License or capacity | What it means |
|---|---|
| **Free** | Use My workspace; **view** content only if it's hosted on a large enough Fabric capacity (F64 or higher) |
| **Pro** (per user) | Publish to and collaborate in workspaces, share, and view shared content (on shared capacity) |
| **Premium Per User (PPU)** | Pro plus premium features (bigger models, more refreshes, deployment pipelines). Content in a PPU workspace can be viewed **only by PPU users** |
| **Fabric capacity (F SKUs)** | Organization buys compute. On **F64 or higher**, users with a **Free** license can view content as Viewers or app users. Smaller SKUs (F2–F32) still require Pro for viewers. Creators still need Pro or PPU to publish and share |

Quick rule: **creators need Pro (or PPU)**. **Viewers** need Pro too, unless the content is on **F64+** capacity.

> **AI in practice:** **Copilot** in Power BI (summaries, report page drafts) runs on paid Fabric capacity (F2 or higher), and it only sees data the signed-in user is allowed to see. RLS and permissions still apply, so workspace security is also AI security.

## SQL / Excel ↔ Power BI service

| You know | Power BI service equivalent |
|---|---|
| A shared database schema with GRANT permissions | A workspace with roles |
| Emailing an Excel file | Sharing a report link (one copy, always current, permissions kept) |
| A read-only "final" folder for executives | An app |
`,
    resources: [
      STUDY_GUIDE,
      learn('power bi workspace roles', 'Roles in workspaces'),
      yt('power bi workspaces roles apps audiences tutorial', 'Workspaces, roles and apps with audiences'),
    ],
    practice: [
      {
        id: 'pbi-20-p1', type: 'computed', concept: 'publish-semantic-model',
        prompt: 'Build the model you would publish to a "Clinical Operations" workspace. In Power BI Desktop, **Get data → Text/CSV** to load **providers.csv** and **encounters.csv**. In **Model view**, confirm the relationship `providers[provider_id]` (1) → `encounters[provider_id]` (*). Create a measure `Total Charges = SUM(encounters[total_charge])` and show it in a **Card**. What does the card show, **rounded to 2 decimals**?',
        query: 'SELECT SUM(total_charge) FROM encounters',
        tolerance: 0.01,
        hint: 'Power BI usually auto-detects the relationship from the matching column names. Card values are abbreviated (e.g. 15.41M); switch the card display units to None or use a Table visual to read the exact value.',
        explanation: 'After **Home → Publish**, this file becomes a **semantic model** (tables, relationship, the measure) plus a **report** (the card) in the workspace. Every report built on that model later shows the same Total Charges, which is the point of "one model, many reports".',
      },
      {
        id: 'pbi-20-p2', type: 'computed', concept: 'app-audiences',
        prompt: 'The workspace app will have an **Austin** audience. For their page, add a **page-level filter** `providers[city]` = **Austin** and a Card with `Encounter Count = COUNTROWS(encounters)`. What does the card show?',
        query: `SELECT COUNT(*) ${ENC_PROV} WHERE p.city = 'Austin'`,
        tolerance: 0,
        hint: 'Filters pane → Filters on this page → drag providers[city] in and tick Austin. The filter flows from providers (one side) to encounters (many side).',
        explanation: 'The page filter on the providers dimension filters encounters through the one-to-many relationship. Be careful: a page filter is **not security**. Anyone with access can clear it or open other pages. Audiences decide which pages people see; RLS (pbi-23) decides which rows.',
      },
      {
        id: 'pbi-20-p3', type: 'mcq', concept: 'workspace-roles',
        prompt: 'A new analyst on the finance team must publish reports to the "Card Fraud" workspace and edit existing ones. She must **not** be able to add other people to the workspace. Which role should you assign (least privilege)?',
        choices: ['Admin', 'Member', 'Contributor', 'Viewer'],
        answer: 2,
        explanation: '**Contributor** can create, edit, delete and publish content but can\'t manage access. **Member** can add people (too much). **Admin** can also manage admins and delete the workspace (far too much). **Viewer** can\'t publish.',
      },
      {
        id: 'pbi-20-p4', type: 'numeric', concept: 'licensing',
        prompt: 'A health system\'s analytics team has **6 report creators** and **150 clinicians** who only view reports. The workspace is on **shared capacity** (no Premium or Fabric capacity). What is the **minimum number of Pro licenses** needed for everyone to publish or view the reports? (Assume no one has PPU.)',
        answer: 156,
        tolerance: 0,
        hint: 'On shared capacity, who needs Pro: creators, viewers, or both?',
        explanation: 'On shared capacity **everyone** who publishes **or** views shared content needs Pro: 6 + 150 = 156. If the workspace moved to an **F64 or larger** Fabric capacity, the 150 viewers could use Free licenses and only the 6 creators would need Pro.',
      },
    ],
    quiz: [
      {
        id: 'pbi-20-q1', type: 'mcq', concept: 'app-audiences',
        prompt: 'You publish an app from the "Product Analytics" workspace. Executives must see only the KPI summary report. Product managers must see the summary **and** the feature-adoption report. All users should install a single app. What should you do?',
        choices: [
          'Create two workspaces, each with its own app',
          'Create two audiences in the app and choose which reports each audience can see',
          'Configure row-level security with two roles',
          'Share each report directly with each group',
        ],
        answer: 1,
        explanation: '**Audiences** show different content inside one app. Two workspaces would mean two apps (the requirement is one). RLS filters **rows**, not which reports appear. Direct sharing works but isn\'t a single app and is hard to manage at scale.',
      },
      {
        id: 'pbi-20-q2', type: 'mcq', concept: 'workspace-roles',
        prompt: 'A regional finance director must view reports in a workspace and must see **only her region\'s rows**, enforced by RLS. Which workspace role should she have?',
        choices: ['Admin', 'Member', 'Contributor', 'Viewer'],
        answer: 3,
        explanation: 'RLS is enforced only for users **without edit rights** on the semantic model. Admin, Member and Contributor can all edit, so RLS doesn\'t filter their data. **Viewer** (or app access) is the only role here where her region filter applies.',
      },
      {
        id: 'pbi-20-q3', type: 'multi', concept: 'workspace-roles',
        prompt: 'Which actions can a workspace **Member** perform? Select all that apply.',
        choices: [
          'Add a Contributor to the workspace',
          'Publish or update the workspace app',
          'Delete the workspace',
          'Share a report with a colleague outside the workspace',
          'Remove a workspace Admin',
        ],
        answers: [0, 1, 3],
        explanation: 'Members can add people **with lower or equal** permissions (Members, Contributors, Viewers), publish/update the app and share items. Only **Admins** can delete the workspace or add/remove Admins.',
      },
      {
        id: 'pbi-20-q4', type: 'mcq', concept: 'licensing',
        prompt: 'Your company buys a Fabric **F64** capacity and assigns the "Claims" workspace to it. 400 claims processors with **Free** licenses need to view the reports through the workspace app. What else do they need?',
        choices: [
          'A Pro license each',
          'A Premium Per User license each',
          'Nothing more: Free users can view app content hosted on F64 or larger capacity',
          'A Power BI Desktop installation',
        ],
        answer: 2,
        explanation: 'On **F64 or higher**, Free users can consume content (as Viewers or app users). Pro is needed for content on shared capacity or smaller F SKUs. PPU is a different model (content in a PPU workspace requires PPU viewers). Desktop is for authoring, not viewing.',
      },
      {
        id: 'pbi-20-q5', type: 'mcq', concept: 'sharing',
        prompt: 'A product manager wants to post a usage dashboard (with customer emails in a table) on the company\'s public website. Someone suggests **Publish to web**. What is the best response?',
        choices: [
          'Use Publish to web; it respects row-level security',
          'Don\'t use Publish to web: anyone with the link can see the data with no sign-in. Remove personal data and use a governed option (embed in SharePoint/Teams for internal users)',
          'Use Publish to web but turn on a sensitivity label',
          'Publish an app with an audience called "Public"',
        ],
        answer: 1,
        explanation: 'Publish to web makes data **public** with no authentication, and RLS doesn\'t apply. Labels don\'t restrict a public embed. An app is only for licensed users in your organization. Personal data must never be published this way.',
      },
      {
        id: 'pbi-20-q6', type: 'computed', concept: 'publish-semantic-model',
        prompt: 'In your Desktop model, the Los Angeles oncology team\'s page uses two page-level filters: `providers[city]` = **Los Angeles** and `providers[specialty]` = **Oncology**. What does a Card with `Encounter Count = COUNTROWS(encounters)` show?',
        query: `SELECT COUNT(*) ${ENC_PROV} WHERE p.city = 'Los Angeles' AND p.specialty = 'Oncology'`,
        tolerance: 0,
        explanation: 'Both filters are on the providers dimension; together they act like `WHERE city = \'Los Angeles\' AND specialty = \'Oncology\'`, and the relationship passes the filter to encounters.',
      },
      {
        id: 'pbi-20-q7', type: 'mcq', concept: 'apps',
        prompt: 'You publish an app and keep improving the report in the workspace. Executives complain they still see last week\'s layout. What is the most likely reason?',
        choices: [
          'The semantic model has not been refreshed',
          'Changes in the workspace don\'t reach app users until someone selects Update app',
          'Executives need a Pro license to see changes',
          'Apps can only be updated once a month',
        ],
        answer: 1,
        explanation: 'Apps are a **published snapshot of the content** (not the data). You can work in the workspace safely, then **Update app** to release. Data refreshes do reach the app automatically, because the app uses the same semantic model.',
      },
    ],
    takeaways: [
      'Publishing turns a .pbix into a semantic model plus a report in a workspace; production content never lives in My workspace.',
      'Roles: Admin > Member (manages people, app) > Contributor (builds and publishes) > Viewer (reads). Use least privilege and security groups.',
      'Apps with audiences distribute read-only content at scale. Audiences choose items, RLS chooses rows.',
      'Creators need Pro or PPU. Viewers need Pro unless the content is on F64+ capacity.',
    ],
    tips: [
      'On the exam, underline the verbs: "edit" → Contributor; "add users" or "publish app" → Member; "delete workspace" → Admin; "only view" → Viewer or app.',
      'In interviews, saying "I published the model once and built several thin reports on it" shows you understand governance, not just visuals.',
    ],
    reflection: 'Your clinic\'s director asks why she can\'t just be an Admin of the workspace "to be safe". Explain least privilege, and what she would lose (RLS filtering) if she were an Admin.',
  },
  // ------------------------------------------------------------------
  {
    id: 'pbi-21',
    title: 'Subscriptions, alerts and endorsement',
    minutes: 45,
    downloads: ['customers', 'accounts', 'transactions'],
    objectives: [
      'Explain how dashboards differ from reports and what pinning a visual or a live page does',
      'Set up data alerts on card, KPI and gauge tiles and predict when they fire',
      'Configure report and dashboard subscriptions, and know what recipients need',
      'Use endorsement (promoted, certified) and lineage view to govern content',
    ],
    body: `
## Dashboards vs reports

They sound alike, but in Power BI they're different things:

| | Report | Dashboard |
|---|---|---|
| Built in | Desktop or the service | **Service only** |
| Pages | Many | **One** canvas of tiles |
| Sources | One semantic model | Tiles can come from **many reports and models** |
| Interactivity | Slicers, cross-filtering, drill | Click a tile → opens the source report |
| Unique features | Bookmarks, drillthrough, tooltips | **Data alerts**, pinned tiles from many sources, Q&A box |

A dashboard is a **one-page "front door"** for executives: the key numbers from several reports in one place.

### Pinning

In a report in the service, hover a visual → **Pin visual** (pushpin icon) → pick a dashboard. Two options:

- **Pin visual**: a static tile showing that visual **with the filters and slicer selections active when you pinned it**. Changing slicers in the report later doesn't change the tile.
- **Pin live page**: the entire report page becomes one tile, **with working slicers** and interactivity.

> **Exam tip:** "Show 2025 fraud count on the dashboard even if users change the report slicer" → pin the visual while the slicer is on 2025. "Users must be able to use slicers on the dashboard" → **pin a live page**.

## Data alerts

A data alert emails you (and notifies you in the service and mobile app) when a number crosses a threshold. Rules:

- Alerts are set on **dashboard tiles** of type **Card, KPI or Gauge** (single-number tiles), not on line charts or tables.
- They're checked when the **data refreshes**, so data that never refreshes never alerts.
- Each alert is **personal**: only the person who set it gets it, even on a shared dashboard.
- Condition: **Above** or **Below** a threshold; frequency at most **once an hour** or **once a day**.
- An alert can start a **Power Automate** flow, e.g. post to a Teams channel when fraud spikes.

Newer Fabric tenants also offer **Activator** ("Set alert" on report visuals) for more complex rules. For PL-300, remember the classic rule: **dashboard tile, card/KPI/gauge**.

## Subscriptions

**Subscribe** (on a report or dashboard) emails a snapshot on a schedule: daily, weekly, monthly, hourly, or **after data refresh**.

- Report subscriptions can attach the **full report as PDF or PowerPoint**, and can keep your current filter state.
- You can subscribe **yourself and others** (others need access to the content; you need a Pro/PPU license or the content on capacity).
- Recipients outside your organization, or users without access, get nothing useful: **subscriptions don't grant access**.
- **Paginated reports** support extra formats (Excel, CSV) and per-recipient options; useful for operational lists.

| Need | Feature |
|---|---|
| "Tell me when readmissions go above 15%" | **Alert** on a card/KPI/gauge tile |
| "Email the CFO the revenue report every Monday 7 AM" | **Subscription** (weekly) |
| "Email the team once today's data has loaded" | Subscription with **After data refresh** |

## Endorsement: which content can I trust?

In a large company there might be twenty "Revenue" semantic models. **Endorsement** labels the trustworthy ones:

| Badge | Who can apply it | Meaning |
|---|---|---|
| **Promoted** | Anyone with **write** permission on the item (Contributor and up) | "We think this is ready to share and reuse" |
| **Certified** | Only reviewers the **Fabric admin authorizes** in tenant settings | "This meets the organization's quality standard"; the official source |
| **Master data** | Admin-authorized reviewers, for data items | Core, single source of truth data (e.g. the customer master) |

Endorsed items appear first when people search for data in the **OneLake catalog** (formerly the data hub) and when they **Get data → Power BI semantic models** from Desktop.

> **Exam tip:** "Ensure analysts can identify the approved semantic model" → **Certify** it (needs admin-enabled certification). If the scenario says "you lack certification rights", the best you can do is **Promote**.

## Lineage view and impact analysis

In a workspace, switch the view to **Lineage**. You'll see the flow left to right:

\`data sources → (dataflows) → semantic models → reports → dashboards → apps\`

Select a semantic model → **Impact analysis** to see every report, dashboard and workspace that depends on it, and **notify contacts** before a breaking change. In SQL terms, it's like checking every view and query that references a table before you drop a column.

## Hands-on note

Dashboards, alerts and subscriptions need the service. In Desktop you can still build **the exact cards** you would pin and alert on, so the numbers below are real.
`,
    resources: [
      learn('power bi data alerts dashboard tiles', 'Data alerts in the Power BI service'),
      learn('power bi endorsement promote certify', 'Endorsement: promote and certify content'),
      yt('power bi dashboard pin visual alerts subscriptions', 'Dashboards, pinning, alerts and subscriptions'),
    ],
    practice: [
      {
        id: 'pbi-21-p1', type: 'computed', concept: 'pin-visual',
        prompt: 'Load **customers**, **accounts** and **transactions** (Text/CSV). Confirm relationships `customers[customer_id]` → `accounts[customer_id]` and `accounts[account_id]` → `transactions[account_id]`. Create `Fraud Count = SUM(transactions[is_fraud])` and put it in a **Card**. Add a **slicer** on `transactions[txn_date]` → **Year** and select **2025**. This is the card you will pin. What does it show?',
        query: "SELECT SUM(is_fraud) FROM transactions WHERE txn_date >= '2025-01-01' AND txn_date < '2026-01-01'",
        tolerance: 0,
        hint: 'Drag txn_date into a slicer; expand the date hierarchy so the slicer lists years (or use a Year column). `is_fraud` is a 0/1 flag, so its sum is a count.',
        explanation: 'SUM over a 0/1 flag counts the fraud rows. In the service, **Pin visual** now would create a tile that keeps showing this 2025 value, because the tile stores the filters active at pin time.',
      },
      {
        id: 'pbi-21-p2', type: 'computed', concept: 'pin-visual',
        prompt: 'Now **clear** the year slicer in the report. What does the **report card** show now? (Think about what a tile pinned in p1 would still show.)',
        query: 'SELECT SUM(is_fraud) FROM transactions',
        tolerance: 0,
        explanation: 'The report card now shows all years (2024 and 2025). A dashboard tile pinned in p1 would **still show the 2025 value**, because pinned visual tiles keep the slicer state from the moment of pinning. If users must change slicers on the dashboard, **pin a live page** instead.',
      },
      {
        id: 'pbi-21-p3', type: 'computed', concept: 'data-alerts',
        prompt: 'The fraud team pins a card filtered to **September 2025** and sets an alert **Above 5**. Build that card in Desktop (`Fraud Count`, filtered to txn_date in September 2025). What value would the alert evaluate?',
        query: "SELECT SUM(is_fraud) FROM transactions WHERE txn_date >= '2025-09-01' AND txn_date < '2025-10-01'",
        tolerance: 0,
        hint: 'Use a visual-level filter on txn_date: Advanced filtering, is on or after 9/1/2025 and is before 10/1/2025. Or a slicer with Year 2025 and Month September.',
        explanation: 'The value is above 5, so after the next refresh the alert fires: an email plus a notification, and optionally a Power Automate flow. Alerts only evaluate on **card, KPI and gauge** dashboard tiles, and only after a data refresh.',
      },
      {
        id: 'pbi-21-p4', type: 'mcq', concept: 'endorsement',
        prompt: 'You are a Contributor in the "Finance Core" workspace. You want analysts across the company to find and reuse your validated "Card Transactions" semantic model, but certification has not been delegated to you. What can you do yourself?',
        choices: ['Certify the semantic model', 'Promote the semantic model', 'Mark it as Master data', 'Publish it to the web'],
        answer: 1,
        explanation: 'Anyone with write permission can **Promote**. **Certify** and **Master data** need reviewers authorized by the Fabric admin. Publish to web makes data public, which is never the goal here.',
      },
    ],
    quiz: [
      {
        id: 'pbi-21-q1', type: 'mcq', concept: 'data-alerts',
        prompt: 'A care manager wants an email whenever the 30-day readmission rate on the "Quality" dashboard rises **above 15%**. The tile is currently a **line chart** of the monthly rate. What should you do first?',
        choices: [
          'Create a subscription on the dashboard',
          'Pin a card (or KPI/gauge) visual showing the current readmission rate and set an alert on that tile',
          'Set an alert directly on the line chart tile',
          'Add a sensitivity label to the dashboard',
        ],
        answer: 1,
        explanation: 'Data alerts work only on **card, KPI and gauge** tiles. A subscription emails on a schedule, not when a threshold is crossed. Sensitivity labels are about data protection, not notifications.',
      },
      {
        id: 'pbi-21-q2', type: 'mcq', concept: 'pin-live-page',
        prompt: 'Executives want the dashboard to show an entire report page, and they need to change the **Region** slicer directly on the dashboard. What should you do?',
        choices: ['Pin each visual separately', 'Pin a live page', 'Create a subscription', 'Create an app audience per region'],
        answer: 1,
        explanation: '**Pin live page** puts the whole page on the dashboard with working slicers. Individually pinned visuals are static (they keep the filter state from pin time). Subscriptions and audiences don\'t add interactivity.',
      },
      {
        id: 'pbi-21-q3', type: 'mcq', concept: 'subscriptions',
        prompt: 'The finance VP wants the month-end revenue report emailed as a **PowerPoint** file each morning, but only **after** that day\'s data load finishes. What should you configure?',
        choices: [
          'A data alert on a revenue card',
          'A report subscription with frequency "After data refresh" and a PowerPoint attachment',
          'A dashboard subscription set to hourly',
          'Share the report with "Allow recipients to share"',
        ],
        answer: 1,
        explanation: 'Report subscriptions support **After data refresh** and full-report attachments (PDF or PowerPoint). Alerts fire on thresholds. An hourly dashboard subscription would send stale or repeated emails and dashboards don\'t attach full reports. Sharing grants access but sends nothing on a schedule.',
      },
      {
        id: 'pbi-21-q4', type: 'multi', concept: 'dashboards-vs-reports',
        prompt: 'Which statements about dashboards are true? Select all that apply.',
        choices: [
          'A dashboard can contain tiles from several different reports',
          'Dashboards can only be created in the Power BI service',
          'A dashboard can have many pages',
          'Data alerts are set on dashboard tiles',
          'Dashboards support drillthrough pages',
        ],
        answers: [0, 1, 3],
        explanation: 'Dashboards are **single-page**, built **in the service**, can combine tiles from **many reports**, and hold **data alerts**. Drillthrough, bookmarks and multiple pages are report features.',
      },
      {
        id: 'pbi-21-q5', type: 'mcq', concept: 'lineage-impact-analysis',
        prompt: 'You plan to rename a column in the "Patients" semantic model. You need to know which reports and dashboards in **other workspaces** might break, and warn their owners. What should you use?',
        choices: ['Lineage view only in your workspace', 'Impact analysis on the semantic model, then notify contacts', 'Performance analyzer', 'Manage roles'],
        answer: 1,
        explanation: '**Impact analysis** lists downstream items across workspaces and lets you **notify contacts**. Lineage view in one workspace is a good start but doesn\'t answer the cross-workspace question as directly. Performance analyzer measures visual speed. Manage roles is RLS.',
      },
      {
        id: 'pbi-21-q6', type: 'computed', concept: 'data-alerts',
        prompt: 'Build a Card for the fraud team: `Fraud Loss 2025 = -CALCULATE(SUM(transactions[amount]), transactions[is_fraud] = 1)`, with a filter for transactions dated in **2025**. (Spending amounts are negative, so the minus sign shows the loss as a positive number.) What does the card show, **rounded to 2 decimals**? An alert set on this tile would compare this value with its threshold.',
        query: "SELECT -SUM(amount) FROM transactions WHERE is_fraud = 1 AND txn_date >= '2025-01-01' AND txn_date < '2026-01-01'",
        tolerance: 0.01,
        explanation: '`CALCULATE` adds the filter `is_fraud = 1`, and the year filter comes from the visual/slicer. SQL: `SELECT -SUM(amount) FROM transactions WHERE is_fraud = 1 AND txn_date BETWEEN ...`. Alerts need a single number like this on a card, KPI or gauge tile.',
      },
      {
        id: 'pbi-21-q7', type: 'mcq', concept: 'endorsement',
        prompt: 'Your organization wants only the data governance team to be able to label semantic models as the official, approved source. What must happen?',
        choices: [
          'Each workspace Admin promotes the models',
          'A Fabric admin enables certification in tenant settings and authorizes the governance team (e.g. a security group) to certify',
          'Apply a "Confidential" sensitivity label',
          'Move the models to My workspace',
        ],
        answer: 1,
        explanation: '**Certification** is restricted to people the **Fabric admin** authorizes. Promotion is open to anyone with write access, so it doesn\'t meet "only the governance team". Sensitivity labels classify data protection, not quality.',
      },
    ],
    takeaways: [
      'Dashboards: one page, service only, tiles from many reports, home of data alerts. Reports: many pages, full interactivity.',
      'Pinned visuals keep the filter state from pin time; pin a live page for working slicers.',
      'Alerts: card/KPI/gauge tiles, checked on refresh, personal. Subscriptions: scheduled emails, including "after data refresh".',
      'Promoted (anyone with write access) vs Certified (admin-authorized reviewers). Use lineage and impact analysis before changing a model.',
    ],
    tips: [
      'For the exam, "notify when a value crosses X" = alert; "send on a schedule" = subscription; "trusted source" = certify.',
    ],
    reflection: 'A fraud manager asks for "an email if fraud gets bad". Turn that into a concrete setup: which measure, which tile type, which threshold and frequency, and who else should be notified (and how).',
  },
  // ------------------------------------------------------------------
  {
    id: 'pbi-22',
    title: 'Refresh and gateways',
    minutes: 50,
    downloads: ['encounters'],
    objectives: [
      'Configure scheduled refresh and know the limits on shared vs premium capacity',
      'Decide when an on-premises data gateway is needed, and choose standard vs personal mode',
      'Diagnose common refresh failures (credentials, gateway offline, timeouts)',
      'Set up incremental refresh parameters (RangeStart/RangeEnd) and a refresh policy in Desktop',
    ],
    body: `
## Why refresh matters

An **Import** model is a copy of the data taken at the last refresh. In the service, someone has to keep that copy fresh. That's **scheduled refresh**, and in a real job "the dashboard didn't update" is one of the most common tickets you'll get.

| Storage mode | Needs scheduled refresh? | Notes |
|---|---|---|
| **Import** | Yes | Fastest visuals; data is as old as the last refresh |
| **DirectQuery** | No (queries the source live) | Dashboard tile caches still refresh periodically; on-prem sources still need a gateway |
| **Composite / Dual** | For the imported parts | Mix of both |

## Scheduled refresh

In the service: workspace → semantic model → **⋯ → Settings → Refresh**:

1. **Data source credentials**: sign in to each source (e.g. OAuth for SharePoint, Basic for a database).
2. **Gateway connection** (only if a source needs one, see below).
3. **Refresh schedule**: frequency (daily/weekly), time zone, time slots.
4. **Failure notifications**: email the owner and other contacts.

| Limit | Shared capacity (Pro) | Premium / PPU / Fabric capacity |
|---|---|---|
| Scheduled refreshes per day | **8** | **48** |
| Refresh time-out | 2 hours | 5 hours |

Also good to know: scheduled refresh is **turned off after 4 consecutive failures**, and it **pauses after about two months with no one visiting** the content.

## When do you need a gateway?

The service lives in Microsoft's cloud. It can reach **cloud** sources directly, but not a server inside your company's network, or a file on your laptop. The **on-premises data gateway** is a small Windows service, installed on a machine inside the network, that relays refresh queries **outbound** to the service (no inbound firewall ports).

| Source | Gateway needed? |
|---|---|
| SQL Server in the hospital's own data center | **Yes** |
| Excel/CSV on a network share (\`\\\\fileserver\\finance\\\`) or local C:\\ drive | **Yes** |
| Azure SQL Database, Snowflake, Databricks (cloud) | No (unless it's reachable only through a private network) |
| Excel file in **OneDrive for Business / SharePoint Online** | No |
| Public web page or cloud API | No |

### Standard vs personal mode

| | **Standard** (enterprise) mode | **Personal** mode |
|---|---|---|
| Users | Many; admins manage shared data source connections | **Only you** |
| DirectQuery / live connection | **Yes** | **No** (Import refresh only) |
| Used by | Power BI, Power Apps, Power Automate, Logic Apps, Fabric | Power BI only |
| High availability | **Gateway clusters** | No |
| Typical use | Production team content | A solo analyst's quick refresh from a laptop |

> **Exam tip:** Keywords → answer. "Multiple users", "DirectQuery", "shared", "high availability" → **standard gateway** (cluster for HA). "Only me, quickly, Import" → personal mode. "Data in Azure SQL / SharePoint Online" → **no gateway**. Azure sources locked behind a virtual network → **VNet data gateway**.

## Refresh failures: a troubleshooting checklist

| Symptom | Likely cause | Fix |
|---|---|---|
| "Credentials are invalid or expired" | Password changed / OAuth token expired | Re-enter credentials in semantic model settings |
| "Gateway is offline / unreachable" | Gateway machine asleep, restarted, or service stopped | Keep the gateway on an always-on server; use a cluster |
| "Data source not found in gateway" | Gateway connection missing or path differs (e.g. \`C:\\Data\` vs \`\\\\server\\Data\`) | Add the connection with the **exact** server/path name |
| Time-out after 2 hours | Model too big or queries slow | Remove unused columns, filter rows, **incremental refresh**, check query folding |
| Refresh works in Desktop but not in the service | Desktop uses your local access; the service uses stored credentials/gateway | Configure credentials and the gateway connection |

Refresh history (semantic model **⋯ → Refresh history**) shows each attempt and its error message. Start there.

## Incremental refresh

Reloading 10 years of claims every night is slow and risky. **Incremental refresh** splits a table into date **partitions**: old ones are kept, only recent ones reload. It works with **Pro** licenses too.

Set up in **Desktop**:

1. **Home → Transform data → Manage parameters → New**: create **RangeStart** and **RangeEnd**, type **Date/Time** (names are case-sensitive and must match exactly).
2. Make the date column **Date/Time** type too (a Date column can't be compared with a Date/Time parameter).
3. Filter the date column: **is after or equal to RangeStart** AND **is before RangeEnd**.

\`\`\`m
= Table.SelectRows(#"Changed Type", each [encounter_date] >= RangeStart and [encounter_date] < RangeEnd)
\`\`\`

4. **Close & Apply.** In Desktop, only rows between the two parameter values load, so set a small range to keep the file light.
5. In Report view, right-click the table → **Incremental refresh**: e.g. *Archive data starting 2 years before refresh date*, *Incrementally refresh data starting 3 months before refresh date*. Optional: **Detect data changes**, **Only refresh complete days**, and (premium) **Get the latest data in real time with DirectQuery**.
6. Publish. The **first refresh in the service** builds all partitions; later refreshes reload only the recent window.

> **Exam tip:** One boundary must be **inclusive** (>=) and the other **exclusive** (<). Using >= and <= makes rows that fall exactly on a partition boundary load **twice**. Also remember: the source query should **fold** (be translated to SQL), or every refresh still reads the whole table. And once incremental refresh is applied in the service, you can't download the model back as a .pbix.

## SQL ↔ Power BI

The RangeStart/RangeEnd filter is just a parameterized \`WHERE\`:

\`\`\`sql
SELECT * FROM encounters
WHERE encounter_date >= @RangeStart AND encounter_date < @RangeEnd;
\`\`\`

The service runs this once per partition, swapping in each partition's start and end dates.

> **AI in practice:** Ask an AI assistant to explain a refresh error message, but verify against **Refresh history** and the gateway's logs before changing settings. Assistants often guess "credentials", when the real cause is a mismatched file path or a sleeping gateway machine.
`,
    resources: [
      learn('power bi on-premises data gateway personal mode', 'On-premises data gateway (standard and personal mode)'),
      learn('power bi incremental refresh RangeStart RangeEnd', 'Incremental refresh for semantic models'),
      yt('power bi incremental refresh RangeStart RangeEnd tutorial', 'Incremental refresh step by step'),
    ],
    practice: [
      {
        id: 'pbi-22-p1', type: 'computed', concept: 'incremental-refresh',
        prompt: 'Load **encounters.csv**. In Power Query: change `encounter_date` to **Date/Time**; create parameters **RangeStart** = 10/1/2025 12:00:00 AM and **RangeEnd** = 1/1/2026 12:00:00 AM (type Date/Time); filter `encounter_date` **is after or equal to** RangeStart **and is before** RangeEnd. Close & Apply. How many rows does a Card with `COUNTROWS(encounters)` show?',
        query: "SELECT COUNT(*) FROM encounters WHERE encounter_date >= '2025-10-01' AND encounter_date < '2026-01-01'",
        tolerance: 0,
        hint: 'Home → Manage parameters → New parameter (Type: Date/Time, Current value as given). In the date column filter, choose "Custom filter", switch the value box from a fixed value to the parameter icon.',
        explanation: 'Desktop loads only the rows between the parameters: Oct–Dec 2025. In the service, the same filter runs once per partition with different dates. SQL: `WHERE encounter_date >= \'2025-10-01\' AND encounter_date < \'2026-01-01\'`.',
      },
      {
        id: 'pbi-22-p2', type: 'computed', concept: 'incremental-refresh',
        prompt: 'Keep the same filter but change the parameters to **RangeStart** = 11/1/2025 and **RangeEnd** = 12/1/2025 (one monthly partition). What does `COUNTROWS(encounters)` show now?',
        query: "SELECT COUNT(*) FROM encounters WHERE encounter_date >= '2025-11-01' AND encounter_date < '2025-12-01'",
        tolerance: 0,
        hint: 'Home → Transform data → select a parameter and edit its Current Value. Then Close & Apply.',
        explanation: 'This is exactly the November 2025 partition. Because the end boundary is **exclusive**, rows dated 12/1/2025 belong only to the December partition.',
      },
      {
        id: 'pbi-22-p3', type: 'computed', concept: 'incremental-refresh',
        prompt: 'A colleague wrote the filter as **is after or equal to RangeStart and is before or equal to RangeEnd**. With RangeStart = 11/1/2025 and RangeEnd = 12/1/2025, how many rows would the November partition load? (Change your filter step to test it, then change it back.)',
        query: "SELECT COUNT(*) FROM encounters WHERE encounter_date >= '2025-11-01' AND encounter_date <= '2025-12-01'",
        tolerance: 0,
        explanation: 'The extra rows are encounters dated exactly 12/1/2025 (midnight). They would load in **both** the November and December partitions, so totals in the service would be **double-counted** for every boundary date. Always use one inclusive and one exclusive bound.',
      },
      {
        id: 'pbi-22-p4', type: 'mcq', concept: 'gateway-mode',
        prompt: 'A hospital\'s readmissions model imports from an **on-premises SQL Server**. Five analysts share the model, one report uses **DirectQuery** to the same server, and IT requires that refresh survive a server reboot. What should you set up?',
        choices: [
          'An on-premises data gateway in personal mode on each analyst\'s laptop',
          'An on-premises data gateway in standard mode, installed as a cluster on two always-on servers',
          'No gateway; the service can reach SQL Server directly',
          'A VNet data gateway',
        ],
        answer: 1,
        explanation: 'Multiple users + **DirectQuery** + high availability → **standard mode** in a **cluster**. Personal mode is single-user and doesn\'t support DirectQuery. The service can\'t reach an on-prem server without a gateway. VNet gateways are for Azure sources in a virtual network.',
      },
    ],
    quiz: [
      {
        id: 'pbi-22-q1', type: 'mcq', concept: 'gateway-needed',
        prompt: 'A finance report combines an Excel budget file stored in **SharePoint Online** with transactions from **Azure SQL Database** (public endpoint). You need scheduled refresh. What do you need?',
        choices: ['A standard gateway', 'A personal gateway', 'No gateway; configure cloud credentials for both sources', 'A gateway cluster'],
        answer: 2,
        explanation: 'Both sources are **cloud** sources the service reaches directly. Gateways are for on-premises (or private-network) sources. Just enter credentials in the semantic model settings.',
      },
      {
        id: 'pbi-22-q2', type: 'numeric', concept: 'scheduled-refresh',
        prompt: 'A product team on **shared capacity (Pro)** wants the usage model refreshed as often as possible. What is the **maximum number of scheduled refreshes per day** they can configure?',
        answer: 8,
        tolerance: 0,
        explanation: 'Shared capacity allows **8** scheduled refreshes a day. Premium, PPU and Fabric capacity allow **48** (every 30 minutes). For near-real-time needs, consider DirectQuery or a premium capacity.',
      },
      {
        id: 'pbi-22-q3', type: 'mcq', concept: 'refresh-failure',
        prompt: 'A report refreshes fine in Desktop. After publishing, scheduled refresh fails with "data source not found" for `C:\\Users\\maria\\Documents\\claims.csv`. A gateway is installed on a server. What is the best fix?',
        choices: [
          'Re-enter Maria\'s password in the semantic model settings',
          'Move the file to a shared location (e.g. SharePoint Online, or a network share the gateway can reach) and point the query and the gateway connection to that exact path',
          'Increase the refresh time-out',
          'Switch the model to DirectQuery',
        ],
        answer: 1,
        explanation: 'The server running the gateway can\'t see a file on Maria\'s laptop. Store files somewhere shared: SharePoint/OneDrive (no gateway needed) or a UNC path the gateway can read, with a matching gateway connection. Credentials and time-outs aren\'t the problem, and CSV files can\'t use DirectQuery.',
      },
      {
        id: 'pbi-22-q4', type: 'multi', concept: 'incremental-refresh',
        prompt: 'You set up incremental refresh on a 6-year claims table. Which requirements must be met? Select all that apply.',
        choices: [
          'Parameters named exactly RangeStart and RangeEnd',
          'The parameters are of type Date/Time',
          'A Premium capacity license',
          'A filter on the date column using RangeStart and RangeEnd, with one bound inclusive and the other exclusive',
          'The table must use DirectQuery',
        ],
        answers: [0, 1, 3],
        explanation: 'Incremental refresh needs the exact parameter names, **Date/Time** type and the filter with one inclusive and one exclusive bound. It works with **Pro** too (real-time DirectQuery partitions are the premium add-on). The table is **Import**, not DirectQuery.',
      },
      {
        id: 'pbi-22-q5', type: 'computed', concept: 'incremental-refresh',
        prompt: 'With the same RangeStart/RangeEnd setup as in practice p1 (RangeStart = 10/1/2025, RangeEnd = 1/1/2026), create `Total Charges = SUM(encounters[total_charge])` in a Card. What does it show, **rounded to 2 decimals**?',
        query: "SELECT SUM(total_charge) FROM encounters WHERE encounter_date >= '2025-10-01' AND encounter_date < '2026-01-01'",
        tolerance: 0.01,
        explanation: 'This is the Q4 2025 slice that Desktop loads. In the service, after the first full refresh, partitions cover the whole archive window, and a nightly refresh would only reload the recent ones.',
      },
      {
        id: 'pbi-22-q6', type: 'mcq', concept: 'refresh-failure',
        prompt: 'You come back from vacation and notice the scheduled refresh setting for your semantic model has been switched off. Refresh history shows four failed attempts in a row because the gateway server was down. What happened?',
        choices: [
          'A workspace Admin disabled it manually',
          'Power BI automatically disables scheduled refresh after four consecutive failures',
          'Your Pro license expired',
          'Scheduled refresh turns off every 30 days',
        ],
        answer: 1,
        explanation: 'The service **turns off** scheduled refresh after **4 consecutive failures**. Fix the cause (bring the gateway back, ideally as a cluster), then re-enable the schedule. Separately, refresh also pauses after about two months of inactivity.',
      },
      {
        id: 'pbi-22-q7', type: 'mcq', concept: 'gateway-mode',
        prompt: 'A solo analyst at a small clinic imports a CSV from her own PC and wants it refreshed nightly in the service. Nobody else uses the model and there is no IT team. What is the simplest option?',
        choices: [
          'On-premises data gateway in personal mode',
          'On-premises data gateway cluster in standard mode',
          'VNet data gateway',
          'Publish to web',
        ],
        answer: 0,
        explanation: '**Personal mode** suits a single user with Import refresh and no shared connections (the PC must be on at refresh time). A standard cluster is overkill here. A VNet gateway is for Azure virtual networks. Publish to web is a sharing option, not refresh.',
      },
    ],
    takeaways: [
      'Import models need scheduled refresh: 8/day on shared capacity, 48/day on premium/PPU/Fabric capacity.',
      'Gateways are for on-premises or private-network sources, not cloud sources. Standard mode = shared, DirectQuery, clusters; personal = only you, Import only.',
      'Refresh troubleshooting starts at Refresh history: credentials, gateway offline, path mismatch, time-outs.',
      'Incremental refresh: Date/Time RangeStart/RangeEnd, filter with >= and <, policy set in Desktop, partitions built in the service.',
    ],
    tips: [
      'Put shared source files in SharePoint/OneDrive for Business rather than a laptop folder: no gateway, and the refresh keeps working when you\'re on vacation.',
    ],
    reflection: 'Explain to a hiring manager how you would make a nightly claims refresh reliable: where the data lives, whether you need a gateway (which mode), what incremental refresh would do, and how you would notice a failure.',
  },
  // ------------------------------------------------------------------
  {
    id: 'pbi-23',
    title: 'Security: row-level security, permissions and sensitivity labels',
    minutes: 70,
    downloads: ['providers', 'patients', 'encounters', 'customers', 'accounts'],
    objectives: [
      'Create static RLS roles in Desktop and test them with Modeling → View as',
      'Build dynamic RLS with USERPRINCIPALNAME() and a user-mapping table',
      'Predict how RLS filters flow through relationships and how multiple roles combine',
      'Choose the right control: RLS, object-level security, semantic model permissions (Read, Build, Reshare) or sensitivity labels',
      'Apply these controls to healthcare (HIPAA/PHI) and finance scenarios',
    ],
    body: `
## The security layers

| Question | Feature |
|---|---|
| Who can open this workspace or item? | Workspace roles, sharing, apps (pbi-20) |
| Which **rows** can this person see? | **Row-level security (RLS)** |
| Which **tables or columns** can this person see at all? | **Object-level security (OLS)** |
| Can this person build new reports on the model? | **Semantic model permissions** (Read, Build, Reshare, Write) |
| How sensitive is this content, and does protection follow exports? | **Sensitivity labels** (Microsoft Purview) |

All of RLS's design and testing happens in the **free Desktop**, so this lesson is fully hands-on.

## Row-level security (RLS)

RLS is a **DAX filter per table** inside a **role**. When someone in the role opens any report built on the model, every query runs as if that filter were in a \`WHERE\` clause.

### Static RLS: create a role

1. **Modeling → Manage roles → + New**. Name it \`Chicago providers\`.
2. Select table **providers** and add the rule \`city\` equals \`Chicago\` (or **Switch to DAX editor** and type the expression):

\`\`\`dax
[city] = "Chicago"
\`\`\`

3. **Save**.
4. **Modeling → View as** → tick **Chicago providers** → OK. A yellow bar shows you're viewing as that role. Every visual is now filtered.
5. **Stop viewing** when you're done.

### How the filter flows

The role filter on **providers** flows along relationships **from the one side to the many side**, exactly like a slicer:

\`providers (Chicago only) → encounters (only Chicago providers' encounters)\`

But it **doesn't** flow backwards to **patients** with a normal single-direction relationship. A card with \`COUNTROWS(patients)\` still shows **all** patients. That's a classic leak: it shows the size of the whole patient list. Fixes:

- put a filter on **patients** too, or
- make the encounters–patients relationship **bidirectional** and tick **Apply security filter in both directions** (use carefully; it can slow the model), or
- count patients through the fact table: \`Patients Seen = DISTINCTCOUNT(encounters[patient_id])\`.

### Multiple roles = union

A user in **two** roles sees the rows allowed by **either** role (roles add up; they never intersect). Someone in "Chicago providers" and "Austin providers" sees both cities.

### Dynamic RLS: one role for everyone

Static roles don't scale: 80 branch managers would need 80 roles. **Dynamic RLS** uses one role plus a mapping table:

| email | city |
|---|---|
| ana@contoso.com | Austin |
| ben@contoso.com | Chicago |
| dana@contoso.com | Chicago |
| dana@contoso.com | Evanston |
| dana@contoso.com | Naperville |

The role's filter on **customers** looks up the signed-in user's cities:

\`\`\`dax
[city] IN
    CALCULATETABLE (
        VALUES ( UserCity[city] ),
        UserCity[email] = USERPRINCIPALNAME ()
    )
\`\`\`

- \`USERPRINCIPALNAME()\` returns the signed-in user's sign-in name (UPN), usually their work email, e.g. \`ben@contoso.com\`.
- \`USERNAME()\` returns \`DOMAIN\\user\` in Desktop but the UPN in the service, so prefer \`USERPRINCIPALNAME()\` for consistent results.
- A common alternative is a **relationship** from the mapping table to the dimension plus a role filter \`[email] = USERPRINCIPALNAME()\` on the mapping table.
- Hide the mapping table from report view; it's plumbing.

Test in Desktop: **Modeling → View as** → tick **Other user** and type \`ben@contoso.com\`, **and** tick the role → OK.

### RLS in the service

- Roles are **defined** in Desktop. People and **security groups** are **assigned** in the service: semantic model **⋯ → Security**.
- You can **Test as role** there too.
- RLS applies only to users who **can't edit** the model: **Viewers**, app users, and people the report is shared with. **Admins, Members and Contributors bypass RLS.**
- With no role assigned, a Viewer of a model that has RLS roles sees **no data**.

> **Exam tip:** Typical PL-300 tasks: "Each sales manager must see only their region, with the least maintenance" → **dynamic RLS with USERPRINCIPALNAME()**. "Validate the role before publishing" → **View as** in Desktop. "Add the regional managers" → **assign the security group to the role in the service**. "A Contributor still sees all rows" → expected: RLS doesn't apply to editors; make them Viewers.

## Object-level security (OLS)

OLS **hides whole tables or columns** from a role. For that role, the object doesn't exist: it doesn't appear in the field list, and visuals that use it show an error. Example: hide \`patients[first_name]\`, \`patients[last_name]\` and \`patients[birth_date]\` from the "Research analysts" role.

- OLS is defined with an external tool such as **Tabular Editor** (Desktop has no OLS editor UI), and members are assigned in the service like RLS.
- It's for removing **columns and tables**. To restrict **rows**, use RLS.

## Semantic model and item permissions

| Permission | Lets a user… |
|---|---|
| **Read** | View reports built on the model (RLS applies) |
| **Build** | Build **new** reports on the model, use **Analyze in Excel**, write DAX queries against it, even from other workspaces |
| **Reshare** | Share the model or report onward with others |
| **Write** | Edit the model itself (comes with Admin/Member/Contributor) |

When you **share a report**, you choose whether recipients may **reshare** and whether they get **Build** on the underlying data. Viewers don't have Build by default.

> **Exam tip:** "Finance analysts in another workspace must create their own reports from your certified model without editing it" → grant **Build** permission (not Contributor on your workspace).

## Sensitivity labels

Labels like **Public, General, Confidential, Highly Confidential** come from your organization's **Microsoft Purview Information Protection** setup.

- Apply them in Desktop (**Home → Sensitivity**, visible only when signed in to an organization that has published labels) or in the service.
- They're **visible** on reports, dashboards and models, and they **travel with exports** to Excel, PowerPoint, PDF and .pbix files. If the label carries encryption, the exported file stays protected.
- Admins can enable **default labels**, **mandatory labeling** and **downstream inheritance**: a label on a semantic model flows to new reports built on it.
- A label **classifies and protects files**; it doesn't filter rows. You still need RLS for that.

## Industry patterns

**Healthcare (HIPAA, PHI):** The "minimum necessary" principle maps directly onto Power BI features:

- RLS so each clinic or care team sees only its own patients.
- OLS (or simply not importing them) to hide identifiers like names, SSN and birth date from roles that don't need them.
- A **Highly Confidential – PHI** label so exports stay encrypted.
- Export settings limited, and **never Publish to web**.

**Finance:** branch or region managers see their own customers (dynamic RLS on a branch mapping table). Auditors get Read but not Build. Card numbers are masked at the source. Labels on anything containing account-level data, because regulators care where exported files end up.

**Product:** customer-level usage data often includes emails (personal data under privacy laws like CCPA). Aggregate for broad audiences, and keep user-level detail in a restricted model.

> **AI in practice:** Copilot answers questions with the **signed-in user's permissions**, so RLS and OLS also limit what Copilot can see and say. A role that leaks data in a visual also leaks it to Copilot. Test with **View as** before you turn on AI features. And never paste PHI or account data into a public AI chatbot to "help write a measure": describe the schema instead.

## SQL ↔ Power BI

| SQL | Power BI |
|---|---|
| A view with \`WHERE city = 'Chicago'\` granted to a group | Static RLS role |
| \`WHERE city IN (SELECT city FROM user_city WHERE email = CURRENT_USER)\` | Dynamic RLS with USERPRINCIPALNAME() |
| \`GRANT SELECT\` on only some columns | Object-level security |
| \`GRANT SELECT\` vs creating views on someone's table | Read vs Build permission |
`,
    resources: [
      learn('power bi row-level security desktop view as roles', 'Row-level security (RLS) with Power BI'),
      { title: 'DAX Guide: USERPRINCIPALNAME', url: 'https://dax.guide/userprincipalname/', kind: 'docs' },
      yt('power bi dynamic row level security USERPRINCIPALNAME', 'Static and dynamic row-level security'),
    ],
    practice: [
      {
        id: 'pbi-23-p1', type: 'computed', concept: 'static-rls',
        prompt: 'Load **providers**, **patients** and **encounters** (relationships: providers → encounters and patients → encounters, both one-to-many, single direction). Create `Total Charges = SUM(encounters[total_charge])` in a Card. **Modeling → Manage roles**: create role **Chicago providers** with the filter `[city] = "Chicago"` on **providers**. Then **Modeling → View as → Chicago providers**. What does the card show, **rounded to 2 decimals**?',
        query: `SELECT SUM(e.total_charge) ${ENC_PROV} WHERE p.city = 'Chicago'`,
        tolerance: 0.01,
        hint: 'The filter goes on the providers table (not patients: patients also has a city column). Card values may be abbreviated; set display units to None.',
        explanation: 'The role filter on providers flows one→many to encounters, so the card sums only encounters by Chicago-based providers. SQL: `SELECT SUM(e.total_charge) FROM encounters e JOIN providers p ON ... WHERE p.city = \'Chicago\'`.',
      },
      {
        id: 'pbi-23-p2', type: 'computed', concept: 'rls-filter-propagation',
        prompt: 'Still viewing as **Chicago providers**, add a Card with `Patient Rows = COUNTROWS(patients)`. What does it show?',
        query: 'SELECT COUNT(*) FROM patients',
        tolerance: 0,
        hint: 'Does a filter on providers flow through encounters to patients when both relationships point one→many into encounters?',
        explanation: 'It shows **every** patient. The providers filter reaches encounters, but it doesn\'t flow back "up" from encounters to patients over a single-direction relationship. In a real PHI model this could reveal the full patient list. Fix it with a filter on patients, a bidirectional relationship with **Apply security filter in both directions**, or a fact-based measure like `DISTINCTCOUNT(encounters[patient_id])`.',
      },
      {
        id: 'pbi-23-p3', type: 'computed', concept: 'rls-filter-propagation',
        prompt: 'Still as **Chicago providers**, create `Patients Seen = DISTINCTCOUNT(encounters[patient_id])` in a Card. What does it show?',
        query: `SELECT COUNT(DISTINCT e.patient_id) ${ENC_PROV} WHERE p.city = 'Chicago'`,
        tolerance: 0,
        explanation: 'Counting patients **through the fact table** respects the role filter: it counts only patients who had an encounter with a Chicago provider. (Some of them live outside Chicago: the role filters by the **provider\'s** city, not the patient\'s.)',
      },
      {
        id: 'pbi-23-p4', type: 'computed', concept: 'dynamic-rls',
        prompt: 'Dynamic RLS for a bank. Load **customers** and **accounts** (customers → accounts, one-to-many). **Home → Enter data**: create table `UserCity` with columns `email`, `city` and rows: ana@contoso.com / Austin; ben@contoso.com / Chicago; dana@contoso.com / Chicago; dana@contoso.com / Evanston; dana@contoso.com / Naperville (no relationship needed). Create role **Branch manager** on **customers** with the DAX filter `[city] IN CALCULATETABLE(VALUES(UserCity[city]), UserCity[email] = USERPRINCIPALNAME())`. Card: `Total Balance = SUM(accounts[balance])`. **View as**: tick **Other user** = `ben@contoso.com` **and** the **Branch manager** role. What does the card show, **rounded to 2 decimals**?',
        query: `SELECT SUM(a.balance) ${ACC_CUST} WHERE c.city = 'Chicago'`,
        tolerance: 0.01,
        hint: 'Both boxes must be ticked in View as: the role (so the filter applies) and Other user (so USERPRINCIPALNAME() returns ben\'s email).',
        explanation: 'USERPRINCIPALNAME() returns `ben@contoso.com`, the CALCULATETABLE returns {Chicago}, and only Chicago customers (and their accounts, via the relationship) remain. Credit card balances are negative, so they reduce the total, like in SQL.',
      },
      {
        id: 'pbi-23-p5', type: 'computed', concept: 'dynamic-rls',
        prompt: 'Change **Other user** to `dana@contoso.com` (keep the Branch manager role ticked). What does `Total Balance` show now, **rounded to 2 decimals**?',
        query: `SELECT SUM(a.balance) ${ACC_CUST} WHERE c.city IN ('Chicago', 'Evanston', 'Naperville')`,
        tolerance: 0.01,
        explanation: 'Dana maps to three cities, so `VALUES(UserCity[city])` returns three rows and `IN` keeps all three. This is why the `IN CALCULATETABLE(VALUES(...))` pattern is safer than `LOOKUPVALUE`, which errors when a user maps to more than one value. No new role was needed: one dynamic role serves every manager.',
      },
    ],
    quiz: [
      {
        id: 'pbi-23-q1', type: 'computed', concept: 'rls-multiple-roles',
        prompt: 'In your healthcare model, add a second role **Austin providers** (`[city] = "Austin"` on providers). **View as** with **both** Chicago providers and Austin providers ticked. What does `Total Charges` show, **rounded to 2 decimals**?',
        query: `SELECT SUM(e.total_charge) ${ENC_PROV} WHERE p.city IN ('Chicago', 'Austin')`,
        tolerance: 0.01,
        explanation: 'Roles combine as a **union**: the user sees rows allowed by **either** role (Chicago **or** Austin), never the intersection.',
      },
      {
        id: 'pbi-23-q2', type: 'computed', concept: 'static-rls',
        prompt: 'A Medicaid program analyst must see only encounters of **Medicaid** patients. Create role **Medicaid** with `[insurance_type] = "Medicaid"` on **patients**, then **View as** that role. What does `Encounter Count = COUNTROWS(encounters)` show?',
        query: "SELECT COUNT(*) FROM encounters e JOIN patients p ON p.patient_id = e.patient_id WHERE p.insurance_type = 'Medicaid'",
        tolerance: 0,
        explanation: 'The filter on patients flows one→many to encounters. Patients with a blank `insurance_type` are excluded, because blank isn\'t equal to "Medicaid".',
      },
      {
        id: 'pbi-23-q3', type: 'mcq', concept: 'dynamic-rls',
        prompt: 'A bank has 120 branch managers. Each must see only customers of their own branch, managers change branches often, and you want minimal maintenance. What should you do?',
        choices: [
          'Create 120 static roles and assign each manager to one',
          'Create one role that filters a user–branch mapping table (or the customer table) using USERPRINCIPALNAME(), and maintain the mapping as data',
          'Create one app audience per branch',
          'Create a page-level filter per branch and hide the filter pane',
        ],
        answer: 1,
        explanation: '**Dynamic RLS** with USERPRINCIPALNAME() needs one role; a branch change is just a row change in the mapping table. 120 static roles are hard to maintain. Audiences and hidden page filters are **not security**: they don\'t restrict the data people can query.',
      },
      {
        id: 'pbi-23-q4', type: 'mcq', concept: 'rls-workspace-roles',
        prompt: 'You published a model with RLS and assigned the "Region West" group to the West role. A user in that group reports she can see **all** regions. She is a **Contributor** in the workspace. Why?',
        choices: [
          'RLS takes 24 hours to apply',
          'RLS applies only to users without edit permission; Contributors (and Members/Admins) see all data. Make her a Viewer or give access through the app',
          'She is in two roles',
          'The model needs a sensitivity label',
        ],
        answer: 1,
        explanation: 'Users who can **edit** the semantic model bypass RLS. RLS applies immediately, and two roles would only show the union of those roles, not every region. Labels don\'t filter rows.',
      },
      {
        id: 'pbi-23-q5', type: 'mcq', concept: 'object-level-security',
        prompt: 'A population-health research team may analyze encounter trends, but must not see patient names or birth dates at all, not even as field names. Care coordinators using the same model must see them. What should you implement?',
        choices: [
          'Row-level security on the patients table',
          'Object-level security that hides the name and birth_date columns for the research role',
          'A sensitivity label of Highly Confidential',
          'Hide the columns in Model view',
        ],
        answer: 1,
        explanation: '**OLS** removes columns or tables for a role, so they don\'t exist for those users. RLS restricts rows, not columns. A label classifies and protects exports but doesn\'t hide columns. **Hiding** a column in Model view is cosmetic: it can still be queried (e.g. with Build permission or Analyze in Excel).',
      },
      {
        id: 'pbi-23-q6', type: 'mcq', concept: 'semantic-model-permissions',
        prompt: 'Analysts in the "Marketing" workspace need to create their own reports on your certified "Subscriptions" semantic model (in the "Product Core" workspace). They must not change the model. What should you grant?',
        choices: [
          'Contributor role on Product Core',
          'Build permission on the semantic model',
          'Reshare permission only',
          'Admin role on Marketing',
        ],
        answer: 1,
        explanation: '**Build** lets users create new content on the model from any workspace (and use Analyze in Excel) without edit rights. Contributor would let them edit and delete items in your workspace. Reshare only lets them pass access on.',
      },
      {
        id: 'pbi-23-q7', type: 'multi', concept: 'sensitivity-labels',
        prompt: 'A hospital labels its readmissions semantic model **Highly Confidential – PHI** (with encryption). Which statements are true? Select all that apply.',
        choices: [
          'Data exported from a report to Excel keeps the label and its protection',
          'The label automatically restricts which rows each nurse can see',
          'With downstream inheritance enabled, new reports built on the model get the label',
          'The label is visible to users viewing the report in the service',
          'The label makes Publish to web safe for this report',
        ],
        answers: [0, 2, 3],
        explanation: 'Labels are **visible**, **travel with exports** (with encryption if configured), and can be **inherited downstream**. They don\'t filter rows (that\'s RLS) and never make public sharing acceptable for PHI.',
      },
      {
        id: 'pbi-23-q8', type: 'mcq', concept: 'rls-testing',
        prompt: 'Before publishing, you must confirm that a user `ana@contoso.com` will see only Austin customers under your dynamic role. What should you do in Power BI Desktop?',
        choices: [
          'Modeling → View as, tick the role and Other user = ana@contoso.com',
          'Publish and ask Ana to check',
          'Use Performance analyzer',
          'Add a slicer on customers[city] set to Austin',
        ],
        answer: 0,
        explanation: '**View as** with the role **and** Other user simulates USERPRINCIPALNAME() for Ana. Publishing first risks exposing data. Performance analyzer measures speed. A slicer is your own filter, not a test of the role.',
      },
    ],
    takeaways: [
      'RLS = a DAX filter per table inside a role. Filters flow one→many; watch for dimensions they don\'t reach.',
      'Multiple roles combine as a union. RLS applies only to Viewers, app users and share recipients, never to Admin/Member/Contributor.',
      'Dynamic RLS: one role, a mapping table and USERPRINCIPALNAME(). Test with View as + Other user.',
      'OLS hides columns/tables; Build lets people create reports on your model; sensitivity labels classify and protect content, including exports.',
    ],
    tips: [
      'For a portfolio project, add a "Security" section: the roles you built, a screenshot of View as, and how it maps to HIPAA minimum necessary. Few junior candidates show this, and healthcare and finance employers notice.',
      'Always test RLS with at least one user who maps to several values and one who maps to none: those two cases cause most real-world bugs.',
    ],
    reflection: 'A hospital asks you to share a readmissions report so each unit manager sees only their unit, researchers see no patient identifiers, and nothing leaves the building unprotected. Describe the roles, OLS, labels and workspace roles you would use, and how you would test them.',
  },
];
