import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const skClustering = { title: 'scikit-learn user guide: Clustering', url: 'https://scikit-learn.org/stable/modules/clustering.html', kind: 'docs' as const };
const skDecomposition = { title: 'scikit-learn user guide: Decomposing signals (PCA)', url: 'https://scikit-learn.org/stable/modules/decomposition.html', kind: 'docs' as const };
const skOutlier = { title: 'scikit-learn user guide: Novelty and outlier detection', url: 'https://scikit-learn.org/stable/modules/outlier_detection.html', kind: 'docs' as const };
const mlcc = { title: "Google's Machine Learning Crash Course (free)", url: 'https://developers.google.com/machine-learning/crash-course', kind: 'practice' as const };

/** Product engagement features: one row per user (all 1,500), indexed by user_id. Exact duplicate events removed first. */
const ENG = `ev = pd.read_csv('events.csv').drop_duplicates(subset=['user_id', 'event_name', 'event_time'])
feat = pd.crosstab(ev['user_id'], ev['event_name'])[['session_start', 'create_project', 'share_project']]
feat['active_days'] = ev.assign(day=ev['event_time'].str[:10]).groupby('user_id')['day'].nunique()`;

/** Bank spending per customer and category: 400 × 7, indexed by customer_id. */
const CATSPEND = `tx = pd.read_csv('transactions.csv')
acc = pd.read_csv('accounts.csv')
spend = tx[tx['category'] != 'Deposit'].merge(acc[['account_id', 'customer_id']], on='account_id')
spend['spend'] = -spend['amount']
cat = spend.pivot_table(index='customer_id', columns='category', values='spend', aggfunc='sum', fill_value=0)`;

/** Card spending transactions with a per-category z-score. */
const SPEND = `tx = pd.read_csv('transactions.csv')
sp = tx[tx['category'] != 'Deposit'].copy()
sp['spend'] = -sp['amount']`;

/** RFM table per bank customer (400 rows), as of 2026-01-01. */
const RFM = `tx = pd.read_csv('transactions.csv')
acc = pd.read_csv('accounts.csv')
sp = tx[tx['category'] != 'Deposit'].merge(acc[['account_id', 'customer_id']], on='account_id')
sp['spend'] = -sp['amount']
sp['txn_date'] = pd.to_datetime(sp['txn_date'])
as_of = pd.Timestamp('2026-01-01')
rfm = sp.groupby('customer_id').agg(last_txn=('txn_date', 'max'), frequency=('txn_id', 'count'), monetary=('spend', 'sum'))
rfm['recency'] = (as_of - rfm['last_txn']).dt.days
rfm = rfm[['recency', 'frequency', 'monetary']]`;

export const mlUnsupervisedLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'ml-12',
    title: 'Clustering with k-means',
    minutes: 70,
    objectives: [
      'Explain what k-means optimizes and why features must be scaled first',
      'Choose k with the elbow (inertia) and the silhouette score, and know their limits',
      'Interpret centroids in original units and profile clusters against outcomes they were not trained on',
      'Recognize when k-means is the wrong tool and what DBSCAN does differently',
    ],
    body: `
## Supervised vs unsupervised

Everything so far in this track had a **label**: readmitted or not, churned or not, a charge to predict. You trained a model to reproduce the label and scored it on a held-out test set.

**Unsupervised learning** has no label. You ask "what structure is in these rows?" instead of "predict y". The three tasks you'll meet on the job:

| Task | Question | Typical method | This module |
|---|---|---|---|
| Clustering | Which rows are similar to each other? | k-means, DBSCAN, hierarchical | this lesson, ml-15 |
| Dimensionality reduction | Can I describe the rows with fewer numbers? | PCA | ml-13 |
| Anomaly detection | Which rows don't look like the rest? | rules, Isolation Forest | ml-14 |

The catch: there is **no test-set accuracy** to tell you that you're right. A clustering is good if it is **stable, interpretable and useful for a decision**. That makes judgment, not code, the hard part, and it's what interviewers probe.

## How k-means works

You pick **k**, the number of clusters. Then:

1. Place k **centroids** (cluster centers), initially at k data points chosen by a smart random scheme (k-means++).
2. **Assign** each row to its nearest centroid (Euclidean distance).
3. **Move** each centroid to the mean of the rows assigned to it.
4. Repeat 2–3 until assignments stop changing.

The quantity it is minimizing is the **inertia**: the sum of squared distances from each row to its centroid (the within-cluster sum of squares). Each step can only lower it, so the algorithm always finishes, but it can get stuck in a **local** minimum that depends on the random start. That is why you set \`n_init=10\` (run 10 starts, keep the lowest inertia) and \`random_state\` (so you and your reviewer get the same answer).

Two consequences you should be able to say in an interview:

- k-means uses **distances**, so a feature measured in dollars will drown out a feature measured in counts unless you **scale**. (Same reason as for k-NN and regularized regression in the supervised lessons.)
- k-means likes **round, similarly sized, similarly spread** clusters, because "nearest centroid" draws straight boundaries halfway between centers.

## A first clustering: product engagement

Our product data has one row per event. To cluster **users** we first need one row per user with numeric features: sessions, projects created, projects shared, and distinct active days. (The 4 exact duplicate events are dropped first; the Python track's data-quality lessons apply here too.)

\`\`\`pyrun
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

${ENG}

scaler = StandardScaler()
X = scaler.fit_transform(feat)                     # each column: mean 0, sd 1
km = KMeans(n_clusters=3, n_init=10, random_state=42).fit(X)

# Centroids are in scaled units; inverse_transform puts them back in sessions, days, etc.
centers = pd.DataFrame(scaler.inverse_transform(km.cluster_centers_), columns=feat.columns).round(1)
centers['users'] = pd.Series(km.labels_).value_counts().sort_index()
centers
\`\`\`

Three groups, readable straight from the centroid table:

- about **937 dormant** users: ~1.5 sessions and ~2.6 active days, then gone;
- about **285 regular** users: ~11.5 sessions on ~12 days;
- about **278 power** users: ~20 sessions, ~10 projects, ~3.5 shares.

**The cluster numbers (0, 1, 2) are arbitrary.** Run it with another \`random_state\` and "cluster 1" may become "cluster 2". Never hard-code a label id in a report or a pipeline: name clusters by their profile ("power users"), and compare clusterings by sizes or centroids, not ids.

## Why scaling matters: a bank example

Cluster bank customers on \`credit_score\` (hundreds) and total deposit balance (tens of thousands of dollars), with and without scaling:

\`\`\`pyrun
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

cust = pd.read_csv('customers.csv').set_index('customer_id')
acc = pd.read_csv('accounts.csv')
deposits = acc[acc['balance'] > 0].groupby('customer_id')['balance'].sum().rename('deposit_balance')
b = cust[['credit_score']].join(deposits).dropna()      # 385 customers with both

for name, X in [('raw', b.to_numpy()), ('scaled', StandardScaler().fit_transform(b))]:
    labels = KMeans(n_clusters=3, n_init=10, random_state=42).fit_predict(X)
    print(name)
    print(b.groupby(labels).agg(['min', 'max']).round(0), '\\n')
\`\`\`

Unscaled, every cluster's credit scores run from the 540s to the 830s: the clusters are **balance bands only**, because a 100-point credit-score gap is tiny next to a $30,000 balance gap. Scaled, credit score splits the bulk of customers (low vs high score) and balance separates the wealthiest. Neither is "right", but only the scaled version uses both features, which is what you meant to do.

Scaling choices:
- \`StandardScaler\` (z-scores) is the default.
- Heavily skewed money features (balances, spend) often work better **log-transformed first** (\`np.log1p\`), otherwise a few whales become their own cluster. You'll do this in the ml-15 project.
- Put the scaler and the model in a \`Pipeline\` (as in the supervised lessons) when the clustering will be applied to new data, so new rows get the same scaling.

## Choosing k: the elbow and the silhouette

Inertia always falls as k grows (with k = number of rows it is 0), so you can't just minimize it. Two standard aids:

- **Elbow:** plot inertia vs k and look for the bend where adding a cluster stops buying much.
- **Silhouette score** (−1 to 1): for each row, compare the mean distance to its own cluster (a) with the mean distance to the nearest other cluster (b): \`(b − a) / max(a, b)\`. Near 1 = well inside its cluster; near 0 = on a border; negative = probably in the wrong cluster. Average over rows; higher is better.

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

${ENG}
X = StandardScaler().fit_transform(feat)

rows = []
for k in range(2, 9):
    km = KMeans(n_clusters=k, n_init=10, random_state=42).fit(X)
    rows.append({'k': k, 'inertia': km.inertia_, 'silhouette': silhouette_score(X, km.labels_)})
scores = pd.DataFrame(rows)

fig, axes = plt.subplots(1, 2, figsize=(9, 3.2), layout='constrained')
axes[0].plot(scores['k'], scores['inertia'], marker='o'); axes[0].set_title('Elbow: inertia vs k'); axes[0].set_xlabel('k')
axes[1].plot(scores['k'], scores['silhouette'], marker='o'); axes[1].set_title('Silhouette vs k'); axes[1].set_xlabel('k')
plt.show()
scores.round(3)
\`\`\`

In our data the silhouette is highest at **k = 2** (≈ 0.69: "active vs dormant"), and the elbow bends around **k = 3–4**. That disagreement is normal. The metrics say "k = 2 is the cleanest split"; the business may still prefer k = 3 because "regular" and "power" users get different actions. Pick the **smallest k that is clean enough and useful**, and say why.

Silhouette costs O(n²) distances: on hundreds of thousands of rows, compute it on a random sample (\`silhouette_score(X, labels, sample_size=10_000, random_state=0)\`).

## Profile clusters against things they didn't see

The strongest evidence that clusters are real: they differ on variables you **didn't** cluster on. Did each group upgrade? Where did they come from?

\`\`\`pyrun
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

${ENG}
km = KMeans(n_clusters=3, n_init=10, random_state=42).fit(StandardScaler().fit_transform(feat))

users = pd.read_csv('users.csv').set_index('user_id')
upgraders = ev.loc[ev['event_name'] == 'upgrade', 'user_id'].unique()
profile = users.join(feat.assign(cluster=km.labels_))
profile['upgraded'] = profile.index.isin(upgraders).astype(int)

# Name clusters by their mean sessions instead of trusting the arbitrary ids
order = profile.groupby('cluster')['session_start'].mean().sort_values().index
names = dict(zip(order, ['dormant', 'regular', 'power']))
profile['segment'] = profile['cluster'].map(names)
profile.groupby('segment').agg(users=('upgraded', 'size'), sessions=('session_start', 'mean'),
                               upgrade_rate=('upgraded', 'mean'),
                               referral_share=('acquisition_channel', lambda s: (s == 'Referral').mean())).round(3)
\`\`\`

Dormant users upgrade far less (≈ 9% vs ≈ 33–37%) and are less often referrals. That is useful, and it is also a reminder: clusters describe **who is similar**, not **why**. "Power users upgrade" is a correlation; an experiment tells you whether pushing dormant users to more sessions causes upgrades (the A/B testing lessons).

## The limits of k-means, and DBSCAN

k-means will **always** return k clusters, even on data with no structure at all. And its straight-line boundaries fail on stretched or curved shapes:

\`\`\`pyrun
import matplotlib.pyplot as plt
from sklearn.datasets import make_moons
from sklearn.cluster import KMeans, DBSCAN

X, _ = make_moons(n_samples=400, noise=0.06, random_state=0)   # two interleaved half-circles
km_labels = KMeans(n_clusters=2, n_init=10, random_state=0).fit_predict(X)
db_labels = DBSCAN(eps=0.2, min_samples=5).fit_predict(X)      # -1 = noise

fig, axes = plt.subplots(1, 2, figsize=(9, 3.4), layout='constrained')
axes[0].scatter(X[:, 0], X[:, 1], c=km_labels, s=8, cmap='coolwarm'); axes[0].set_title('k-means (k=2): cuts straight across')
axes[1].scatter(X[:, 0], X[:, 1], c=db_labels, s=8, cmap='coolwarm'); axes[1].set_title('DBSCAN: follows the shapes')
plt.show()
\`\`\`

**DBSCAN** (density-based clustering) grows clusters from dense regions: a point with at least \`min_samples\` neighbors within distance \`eps\` is a core point, and clusters are chains of core points. It finds **any shape**, picks the number of clusters itself, and labels sparse points **−1 = noise** (handy for outliers). Its downsides: \`eps\` is hard to set (scale first, then try a k-distance plot), and it struggles when clusters have very different densities. Other names you may hear: **hierarchical (agglomerative)** clustering, which builds a tree (dendrogram) you can cut at any k, and **Gaussian mixture models**, which give soft (probabilistic) memberships.

k-means checklist:
- **Numeric features only.** One-hot categories make poor distances; for mixed data, look up k-prototypes or Gower distance, or cluster on the numbers and profile by the categories (as above).
- **Outliers pull centroids**: cap or log-transform first, or remove and treat them separately.
- **Choose features on purpose.** Clusters can only reflect what you feed in; four nearly identical activity counts weight "activity" four times (ml-13 shows how PCA helps).
- **Check stability**: rerun with other seeds or on a bootstrap sample; if segments reshuffle, don't ship them.

## Common mistakes

- Clustering unscaled features, so one dollar column decides everything.
- Reporting "cluster 2" as if the id meant something, or comparing ids across runs.
- \`n_init=1\` without a seed: a different answer every run (and sometimes a worse local minimum).
- Choosing k only from a metric, or only from what the stakeholder hoped to see.
- Treating clusters as ground truth ("the model found 3 types of customers"). It found 3 groups **because you asked for 3**.

> **Interview tip:** A classic question is "How would you segment our users?" Answer in steps: the decision the segments will drive → features (behavioral, recent, scaled, log for money) → k-means with several k → elbow + silhouette + **business usefulness** → profile against outcomes not used in training → check stability → name segments and propose an action per segment. Then mention k-means' assumptions (spherical clusters, scaling, k fixed) and an alternative (DBSCAN, GMM).

> **On the job:**
> - **Healthcare:** grouping patients by utilization (visits, ED use, inpatient days) to target care management; clustering providers by practice patterns. Always review clusters with clinicians.
> - **Finance:** customer segments for marketing and product design; clustering merchants or transaction patterns as an input to fraud models.
> - **Product:** behavioral personas (dormant, regular, power users) for onboarding and lifecycle messaging.

> **AI in practice:** Ask an assistant to "cluster these customers" and you'll usually get runnable code that skips scaling, uses default k, and prints cluster ids as if they were findings. Check the four things it tends to miss: scaling (and log for money), \`n_init\`/\`random_state\`, a justification for k, and a profile in original units.
`,
    resources: [
      skClustering,
      yt('StatQuest k-means clustering', 'StatQuest: k-means clustering'),
      yt('silhouette score elbow method choosing k kmeans', 'Choosing k: elbow and silhouette'),
    ],
    practice: [
      {
        id: 'ml-12-p1', type: 'python', concept: 'kmeans-fit',
        prompt: 'The starter builds the user engagement features `feat` (1,500 users × 4 counts). Scale them with `StandardScaler`, fit `KMeans(n_clusters=3, n_init=10, random_state=42)`, and store the **list of cluster sizes** (number of users per cluster, any order) in `result`.',
        starter: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

${ENG}

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

${ENG}

X = StandardScaler().fit_transform(feat)
km = KMeans(n_clusters=3, n_init=10, random_state=42).fit(X)
result = pd.Series(km.labels_).value_counts().tolist()`,
        hint: '`km.labels_` holds one cluster id per row. `pd.Series(km.labels_).value_counts().tolist()` (or `np.bincount(km.labels_).tolist()`) gives the sizes.',
        explanation: 'Sizes ≈ 937, 285 and 278. The grader ignores the order because the cluster ids are arbitrary: what is stable across runs is the partition (sizes, centroids), not which group is called 0.',
      },
      {
        id: 'ml-12-p2', type: 'python', concept: 'inertia',
        prompt: 'Same scaled features. Fit k-means with **k = 4** (`n_init=10, random_state=42`) and store its **inertia** (unrounded float) in `result`.',
        starter: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

${ENG}
X = StandardScaler().fit_transform(feat)

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

${ENG}
X = StandardScaler().fit_transform(feat)
result = KMeans(n_clusters=4, n_init=10, random_state=42).fit(X).inertia_`,
        tolerance: 0.01,
        hint: 'After `.fit(X)`, the fitted model has an `inertia_` attribute.',
        explanation: 'Inertia ≈ 776.3 (vs ≈ 987.1 at k = 3 and ≈ 1,505.3 at k = 2). It is the within-cluster sum of squared distances, in scaled units. It always falls as k grows, which is why you look for the elbow instead of the minimum.',
      },
      {
        id: 'ml-12-p3', type: 'python', concept: 'silhouette',
        prompt: 'For k = 2, 3, …, 8 fit `KMeans(n_clusters=k, n_init=10, random_state=42)` on the scaled features and compute `silhouette_score(X, labels)`. Store the **k with the highest silhouette** (an int) in `result`.',
        starter: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

${ENG}
X = StandardScaler().fit_transform(feat)

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

${ENG}
X = StandardScaler().fit_transform(feat)
scores = {}
for k in range(2, 9):
    labels = KMeans(n_clusters=k, n_init=10, random_state=42).fit_predict(X)
    scores[k] = silhouette_score(X, labels)
result = max(scores, key=scores.get)`,
        hint: 'Collect the scores in a dict `{k: score}`, then `max(scores, key=scores.get)` returns the key with the largest value.',
        explanation: 'k = 2 (silhouette ≈ 0.69; k = 3 ≈ 0.60). The cleanest split is "active vs dormant". That does not force you to use k = 2: if regular and power users need different actions, k = 3 is a defensible choice with a still-good silhouette. Report both the metric and the reason.',
      },
      {
        id: 'ml-12-p4', type: 'python', concept: 'centroid-interpretation',
        prompt: 'Fit the k = 3 model (`n_init=10, random_state=42`) on the scaled features. Find the cluster with the **highest mean `session_start`** and store that cluster\'s **mean `share_project`** in original units (unrounded float) in `result`. Do not hard-code a cluster id.',
        starter: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

${ENG}

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

${ENG}
labels = KMeans(n_clusters=3, n_init=10, random_state=42).fit_predict(StandardScaler().fit_transform(feat))
means = feat.groupby(labels).mean()
result = means.loc[means['session_start'].idxmax(), 'share_project']`,
        tolerance: 0.001,
        hint: '`feat.groupby(labels).mean()` gives cluster means in original units. `idxmax()` on the `session_start` column returns the id of the most active cluster, whatever number it got.',
        explanation: 'About 3.46 shares per power user (vs ≈ 1.5 for regular and ≈ 0.2 for dormant users). Grouping the original features by the labels gives the same numbers as `scaler.inverse_transform(km.cluster_centers_)`, and is easier to explain.',
      },
      {
        id: 'ml-12-p5', type: 'mcq', concept: 'scaling',
        prompt: 'You cluster bank customers on `credit_score` (540–840) and `deposit_balance` ($0–$160,000) **without scaling**. What happens?',
        choices: [
          'The clusters are essentially balance bands; credit score barely affects which cluster a customer joins',
          'k-means standardizes features internally, so the result is the same as with scaling',
          'The clusters are essentially credit-score bands, because credit score has more distinct values',
          'k-means raises an error because the features are on different scales',
        ],
        answer: 0,
        explanation: 'Euclidean distance adds squared differences: a $10,000 balance gap contributes 10⁸, a 300-point score gap 9×10⁴. In our data every unscaled cluster spans scores from the 540s to the 830s. `KMeans` does not scale for you and raises no error; the number of distinct values is irrelevant to distance.',
      },
    ],
    quiz: [
      {
        id: 'ml-12-q1', type: 'mcq', concept: 'kmeans-objective',
        prompt: 'What does k-means minimize?',
        choices: [
          'The sum of squared distances from each point to its assigned centroid (inertia)',
          'The number of points that are misclassified relative to the true labels',
          'The distance between the k centroids',
          'The average silhouette score',
        ],
        answer: 0,
        explanation: 'k-means minimizes within-cluster sum of squares (inertia). It has no labels, so there is no misclassification. It doesn\'t minimize centroid distances (it tends to push them apart), and silhouette is an evaluation metric that you want high, not something k-means optimizes.',
      },
      {
        id: 'ml-12-q2', type: 'mcq', concept: 'n-init',
        prompt: 'A colleague runs `KMeans(n_clusters=5, n_init=1)` with no `random_state` and gets slightly different segments every morning. What is the best fix?',
        choices: [
          'Use several initializations (`n_init=10`) and a fixed `random_state`, then check the segments are stable across seeds',
          'Increase `max_iter` so the algorithm converges fully',
          'Switch to k = 2, which is always stable',
          'Sort the rows before fitting',
        ],
        answer: 0,
        explanation: 'Each start can end in a different local minimum (in our engagement data, k = 5 with one start lands anywhere from inertia ≈ 642 to ≈ 673 depending on the seed). More starts keep the best; a seed makes it reproducible; a stability check tells you if the segments are real. `max_iter` doesn\'t fix a bad start, k = 2 avoids the question, and row order changes nothing reliable.',
      },
      {
        id: 'ml-12-q3', type: 'mcq', concept: 'silhouette',
        prompt: 'One customer has a silhouette value of **−0.15**. What does that suggest?',
        choices: [
          'It is, on average, closer to points in another cluster than to points in its own: it may be in the wrong cluster',
          'It sits exactly at its centroid',
          'It is an outlier that k-means removed',
          'Its cluster has a negative mean on the scaled features',
        ],
        answer: 0,
        explanation: 'Silhouette = (b − a)/max(a, b): negative means a (own cluster distance) > b (nearest other cluster). A point at its centroid would score high; k-means never removes points (DBSCAN labels noise as −1, which is unrelated); the sign of scaled feature values has nothing to do with silhouette.',
      },
      {
        id: 'ml-12-q4', type: 'python', concept: 'cluster-profiling',
        prompt: 'Fit the k = 3 engagement clustering (scaled features, `n_init=10, random_state=42`). Flag users who have an `upgrade` event. Store the **upgrade rate (0–1) of the cluster with the lowest mean `session_start`** (the dormant users) in `result` (unrounded float).',
        starter: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

${ENG}

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

${ENG}
labels = KMeans(n_clusters=3, n_init=10, random_state=42).fit_predict(StandardScaler().fit_transform(feat))
upgraders = ev.loc[ev['event_name'] == 'upgrade', 'user_id'].unique()
df = feat.assign(cluster=labels, upgraded=feat.index.isin(upgraders).astype(int))
g = df.groupby('cluster').agg(sessions=('session_start', 'mean'), rate=('upgraded', 'mean'))
result = g.loc[g['sessions'].idxmin(), 'rate']`,
        tolerance: 0.0001,
        explanation: 'About 0.090 (≈ 9% of dormant users upgraded, vs ≈ 33–37% in the active clusters). The upgrade flag was not a clustering feature, so the gap is evidence the segments are meaningful. Note `feat.index` is `user_id` (from the crosstab), which is what `isin` needs.',
      },
      {
        id: 'ml-12-q5', type: 'mcq', concept: 'dbscan',
        prompt: 'Which situation calls for **DBSCAN** rather than k-means?',
        choices: [
          'Store locations form irregular, elongated hot spots with scattered isolated points that should not be forced into any group',
          'You need exactly 4 marketing segments of roughly equal size',
          'You have 50 one-hot encoded categorical columns and no numeric ones',
          'You want each customer to have a probability of belonging to each segment',
        ],
        answer: 0,
        explanation: 'DBSCAN finds arbitrary shapes and labels sparse points as noise (−1). A fixed number of segments fits k-means. Pure categorical data needs other methods (k-modes, Gower distance) for both. Soft probabilities are what Gaussian mixture models give.',
      },
      {
        id: 'ml-12-q6', type: 'multi', concept: 'kmeans-pitfalls',
        prompt: 'Select **all** statements that are true about k-means.',
        choices: [
          'It returns k clusters even if the data has no real cluster structure',
          'Cluster ids can change between runs, so name clusters by their profile',
          'A few extreme values (e.g. a $150,000 balance) can pull a centroid or form their own tiny cluster',
          'Inertia is a good way to choose k because the lowest inertia is the best k',
          'It works best on roughly round, similarly sized clusters',
        ],
        answers: [0, 1, 2, 4],
        explanation: 'Inertia always decreases with k (zero when every point is its own cluster), so "lowest inertia" would pick the largest k you try: look for the elbow instead. The other four are core properties to mention in interviews.',
      },
      {
        id: 'ml-12-q7', type: 'mcq', concept: 'clusters-not-causes',
        prompt: 'Your clusters show power users upgrade at ≈ 35% and dormant users at ≈ 9%. A PM concludes: "Getting dormant users to 20 sessions will quadruple their upgrades." What is the best response?',
        choices: [
          'Clusters show association, not cause; test it, e.g. with an A/B test of an engagement nudge on dormant users',
          'Agree: the clusters were built without the upgrade flag, so the effect is causal',
          'Re-run k-means with the upgrade flag included to confirm the effect',
          'Use k = 2 instead, which gives a cleaner silhouette and therefore a causal estimate',
        ],
        answer: 0,
        explanation: 'Users who would upgrade anyway may also be the ones who use the app more (selection). Leaving the flag out of the features makes the profile a fair check of the segmentation, not a causal estimate. Adding it to the features or changing k says nothing about cause. An experiment does.',
      },
    ],
    takeaways: [
      'k-means minimizes within-cluster squared distance (inertia); scale features first, log-transform skewed money features, and always set n_init and random_state.',
      'Choose k with the elbow and silhouette together with business usefulness; inertia alone always prefers more clusters.',
      'Cluster ids are arbitrary: interpret centroids in original units, name clusters by profile, and validate them against variables you did not cluster on.',
      'k-means assumes round, similar clusters and always returns k groups; DBSCAN finds arbitrary shapes and flags noise.',
    ],
    tips: [
      'Keep a one-line "decision" next to every segmentation ("these segments decide which onboarding email each user gets"). If you can\'t write it, you\'re not ready to pick k.',
      'Before presenting segments, rerun with 3–5 different seeds and compare cluster sizes. If they move a lot, the structure is weak.',
    ],
    reflection: 'Explain to a marketing manager, without formulas, how k-means decides which customers belong together, why you scaled the data, and why "cluster 2" is not a name you will use in the deck.',
  },
  // ------------------------------------------------------------------
  {
    id: 'ml-13',
    title: 'Dimensionality reduction with PCA',
    minutes: 65,
    objectives: [
      'Fit PCA on scaled features and read explained variance ratios and a scree plot',
      'Interpret component loadings, and know why their signs are arbitrary',
      'Choose the number of components for a variance target, and recognize data PCA cannot compress',
      'Use PCA before clustering and for 2-D plots, inside a pipeline, without leakage',
    ],
    body: `
## From intuition to practice

In the Math for ML lesson on PCA you saw the idea: find the direction along which the data varies most (the first **principal component**), then the next direction at right angles to it, and so on. Each component is a weighted mix of the original features, and projecting the data onto the first few gives you **fewer columns that keep most of the variation**.

This lesson is the applied side: when PCA helps an analyst or data scientist, how to read its output in scikit-learn, and the traps.

What you'll use it for on the job:
- **Compress redundant features.** Ten highly correlated activity counts are really one or two signals.
- **Prepare for clustering.** Remove redundancy and noise before k-means (correlated features otherwise get counted several times in the distance).
- **Visualize** many-feature data in 2-D to eyeball groups and outliers.
- **Speed up or stabilize** models with many correlated inputs (less common with modern tree models, which handle correlation well).

## PCA on product engagement

Five per-user features: sessions, projects created, projects shared, active days, and whether the user upgraded. As with k-means, **scale first**: PCA looks for directions of large variance, and unscaled, the feature with the biggest units wins.

\`\`\`pyrun
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

${ENG}
upgraders = ev.loc[ev['event_name'] == 'upgrade', 'user_id'].unique()
feat['upgraded'] = feat.index.isin(upgraders).astype(int)

X = StandardScaler().fit_transform(feat)
pca = PCA().fit(X)                       # keep all components to see the full picture
pd.DataFrame({'explained': pca.explained_variance_ratio_,
              'cumulative': pca.explained_variance_ratio_.cumsum()},
             index=[f'PC{i+1}' for i in range(pca.n_components_)]).round(3)
\`\`\`

- \`explained_variance_ratio_\` is the share of total variance each component captures. Here **PC1 ≈ 75%** and **PC1 + PC2 ≈ 92%**: five columns are mostly two signals.
- The ratios always add up to 1 when you keep every component.

## What do the components mean? Loadings

\`pca.components_\` has one row per component and one column per original feature: the weights (loadings).

\`\`\`pyrun
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

${ENG}
upgraders = ev.loc[ev['event_name'] == 'upgrade', 'user_id'].unique()
feat['upgraded'] = feat.index.isin(upgraders).astype(int)

pca = PCA(n_components=2).fit(StandardScaler().fit_transform(feat))
pd.DataFrame(pca.components_, columns=feat.columns, index=['PC1', 'PC2']).round(2)
\`\`\`

- **PC1** puts similar weight (≈ 0.45–0.51) on the four activity features: it's an **overall engagement** score.
- **PC2** is almost entirely \`upgraded\` (≈ 0.97): the part of "upgrading" that activity doesn't explain.

Two cautions:
- **The sign is arbitrary.** A component and its negative describe the same direction; another library or version may flip it. Interpret relative sizes and which features move together, never "positive = good". (This is also why you should not grade or hard-code a loading's sign.)
- Components are **mixtures**, not original features. "PC1" needs a business name ("engagement") before it goes into a slide, and you can only give one if the loadings make sense.

## When PCA can't help: no shared structure

Now the bank: each customer's total spend in 7 categories.

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

${CATSPEND}

pca = PCA().fit(StandardScaler().fit_transform(cat))
ratios = pd.Series(pca.explained_variance_ratio_, index=[f'PC{i+1}' for i in range(7)])

fig, ax = plt.subplots(figsize=(6, 3))
ax.bar(ratios.index, ratios.values)
ax.plot(ratios.index, ratios.cumsum().values, marker='o', color='black', label='cumulative')
ax.set_title('Scree plot: bank category spend'); ax.set_ylim(0, 1); ax.legend()
plt.show()
ratios.round(3)
\`\`\`

PC1 ≈ **35%** (customers who spend more in general spend more everywhere), then every other component is ≈ 9–13%. Reaching 90% of the variance takes **6 of 7** components. The categories are nearly independent, so there's little to compress. That's a finding, not a failure: PCA can only exploit **correlation**. (A **scree plot** is this bar chart; look for the drop-off, as with the k-means elbow.)

Two ways to choose how many components to keep:

\`\`\`python
PCA(n_components=0.90)    # a float in (0, 1): keep as many as needed for 90% of the variance
pca.n_components_         # how many it kept (6 here)
PCA(n_components=2)       # an int: exactly 2 (typical for plots)
\`\`\`

**Unscaled**, the same data gives PC1 ≈ 81% with a Travel loading ≈ 0.99, which looks like a great compression. It's an artifact: Travel spend has a standard deviation around $1,500 vs ≈ $100–540 for the other categories, so PC1 is just "Travel".

## PCA before clustering, and seeing the clusters

The four activity counts in ml-12 are strongly correlated (PC1 alone explains ≈ 90% of them), so k-means effectively counted "activity" four times. A common workflow puts scaling, PCA and k-means in **one pipeline**, then plots the 2-D PCA space the clusters were found in:

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA
from sklearn.cluster import KMeans
from sklearn.pipeline import make_pipeline
from sklearn.metrics import adjusted_rand_score

${ENG}
upgraders = ev.loc[ev['event_name'] == 'upgrade', 'user_id'].unique()
feat['upgraded'] = feat.index.isin(upgraders).astype(int)

pipe = make_pipeline(StandardScaler(), PCA(n_components=2), KMeans(n_clusters=3, n_init=10, random_state=42))
labels = pipe.fit_predict(feat)
Z = pipe[:-1].transform(feat)            # all steps but the last: the 2-D PCA coordinates

full = make_pipeline(StandardScaler(), KMeans(n_clusters=3, n_init=10, random_state=42)).fit_predict(feat)
print('Agreement with clustering on all 5 features (ARI):', round(adjusted_rand_score(labels, full), 3))

fig, ax = plt.subplots(figsize=(6, 4))
sc = ax.scatter(Z[:, 0], Z[:, 1], c=labels, s=6, alpha=0.5, cmap='viridis')
ax.set_xlabel('PC1 (engagement)'); ax.set_ylabel('PC2 (upgrade)'); ax.set_title('Users in PCA space, colored by cluster')
plt.show()
feat.groupby(labels).mean().round(2)
\`\`\`

- The **adjusted Rand index** (ARI) compares two clusterings while ignoring the arbitrary ids: 1 = identical partitions, ≈ 0 = no better than chance. Here ≈ **0.998**: two components lose almost nothing. It's also the tool for stability checks (same data, different seeds or samples).
- The clusters: dormant users, upgraders (\`upgraded\` mean 1.0) and very active users. Notice that one **binary flag** produced a whole cluster: after scaling, a 0/1 feature has big jumps, and k-means loves to split on it. Include flags on purpose or profile by them afterwards (as in ml-12).
- Don't compare silhouette scores computed in **different spaces** (2-D PCA vs 5-D original): the distances aren't the same.

## PCA in supervised models: fit on training data only

PCA learns means, scales and directions from data, so it's a fitted step like a scaler. In a supervised pipeline, put it **inside** the pipeline so cross-validation refits it on each training fold (the leakage lesson from earlier in the track):

\`\`\`python
model = make_pipeline(StandardScaler(), PCA(n_components=0.95), LogisticRegression(max_iter=1000))
model.fit(X_train, y_train)          # PCA sees training rows only
model.score(X_test, y_test)
\`\`\`

Fitting PCA on all rows before the split leaks test information. It's usually a small leak, but interviewers treat it as a red flag. Also: PCA ignores the target, so the highest-variance directions are not guaranteed to be the most **predictive** ones.

## Beyond PCA

**t-SNE** and **UMAP** make striking 2-D maps of complex data (e.g. embeddings of text). They are for **looking**, not measuring: distances between far-apart groups and the sizes of blobs aren't meaningful, and results change with settings. PCA is linear, fast, deterministic up to sign, and explainable, which is why it remains the default first step.

## Common mistakes

- PCA on unscaled features (dollars dominate).
- Reading loading signs as meaningful, or naming a component without checking the loadings.
- Reporting "we reduced 50 features to 5" without the explained variance (5 components could keep 30%).
- Fitting PCA on all data before a train/test split.
- Concluding "no segments exist" from an overlapping 2-D PCA plot that only shows half the variance.

> **Interview tip:** "Explain PCA to a non-technical stakeholder": *"Many of our metrics move together. PCA combines them into a few summary scores that keep most of the information. Here one 'engagement' score captures 75% of what five metrics tell us."* Then the technical follow-ups: scale first, components are orthogonal directions of maximum variance (eigenvectors of the covariance matrix), choose k by explained variance, signs are arbitrary.

> **On the job:**
> - **Healthcare:** summarizing dozens of correlated lab values or utilization metrics before clustering patients; always check that components still make clinical sense.
> - **Finance:** yield-curve and risk-factor analysis (a few components explain most movements in many interest rates); compressing many correlated credit attributes.
> - **Product:** compressing dozens of feature-usage counts into a handful of behavior scores for segmentation and dashboards.

> **AI in practice:** If an assistant writes \`PCA(n_components=2).fit_transform(df)\` on raw columns and declares "two components explain 95% of the variance", check two things: was the data scaled, and does one money column dominate PC1's loadings? That pattern is usually the unscaled artifact you saw with Travel spend.
`,
    resources: [
      skDecomposition,
      yt('StatQuest PCA main ideas', 'StatQuest: PCA main ideas'),
      yt('PCA explained variance scikit-learn tutorial', 'PCA in scikit-learn'),
    ],
    practice: [
      {
        id: 'ml-13-p1', type: 'python', concept: 'explained-variance',
        prompt: 'The starter builds the five engagement features (`session_start`, `create_project`, `share_project`, `active_days`, `upgraded`). Scale them with `StandardScaler`, fit `PCA()`, and store the **explained variance ratio of the first component** (unrounded float) in `result`.',
        starter: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

${ENG}
upgraders = ev.loc[ev['event_name'] == 'upgrade', 'user_id'].unique()
feat['upgraded'] = feat.index.isin(upgraders).astype(int)

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

${ENG}
upgraders = ev.loc[ev['event_name'] == 'upgrade', 'user_id'].unique()
feat['upgraded'] = feat.index.isin(upgraders).astype(int)

pca = PCA().fit(StandardScaler().fit_transform(feat))
result = pca.explained_variance_ratio_[0]`,
        tolerance: 0.0001,
        hint: 'After fitting, `pca.explained_variance_ratio_` is an array with one share per component, largest first.',
        explanation: '≈ 0.754: one "engagement" direction carries three quarters of the variation in five features. Without scaling you would get ≈ 0.98, dominated by the features with the largest raw spread (`session_start` and `active_days`).',
      },
      {
        id: 'ml-13-p2', type: 'python', concept: 'choose-components',
        prompt: 'The starter builds `cat`: each bank customer\'s total spend in 7 categories (400 × 7). Scale it and find the **smallest number of principal components whose cumulative explained variance is at least 0.90**. Store it (an int) in `result`.',
        starter: `import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

${CATSPEND}

result = None  # your code here
`,
        solution: `import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

${CATSPEND}

pca = PCA(n_components=0.90).fit(StandardScaler().fit_transform(cat))
result = int(pca.n_components_)`,
        hint: 'Either `PCA(n_components=0.90)` and read `n_components_`, or fit `PCA()` and use `np.argmax(cumsum >= 0.90) + 1`.',
        explanation: '6 of 7. After PC1 (≈ 35%, overall spending level) the remaining variance is spread almost evenly, because spending in different categories is barely correlated in our data. PCA can only compress correlated features.',
      },
      {
        id: 'ml-13-p3', type: 'python', concept: 'loadings',
        prompt: 'Fit `PCA(n_components=2)` on the scaled five engagement features. Store the **name of the feature with the largest absolute loading on the second component** (a string) in `result`.',
        starter: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

${ENG}
upgraders = ev.loc[ev['event_name'] == 'upgrade', 'user_id'].unique()
feat['upgraded'] = feat.index.isin(upgraders).astype(int)

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

${ENG}
upgraders = ev.loc[ev['event_name'] == 'upgrade', 'user_id'].unique()
feat['upgraded'] = feat.index.isin(upgraders).astype(int)

pca = PCA(n_components=2).fit(StandardScaler().fit_transform(feat))
loadings = pd.Series(pca.components_[1], index=feat.columns)
result = loadings.abs().idxmax()`,
        hint: '`pca.components_[1]` is the second component\'s weights, in the same order as `feat.columns`. Use `.abs()` because the sign is arbitrary.',
        explanation: '`upgraded` (loading ≈ 0.97 in absolute value): PC2 is the "upgraded beyond what activity predicts" direction. Taking the absolute value matters because the sign of a component can flip between runs, versions or libraries.',
      },
      {
        id: 'ml-13-p4', type: 'python', concept: 'pca-before-clustering',
        prompt: 'Build a pipeline `make_pipeline(StandardScaler(), PCA(n_components=2), KMeans(n_clusters=3, n_init=10, random_state=42))` on the five engagement features and store the **list of cluster sizes** (any order) in `result`.',
        starter: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA
from sklearn.cluster import KMeans
from sklearn.pipeline import make_pipeline

${ENG}
upgraders = ev.loc[ev['event_name'] == 'upgrade', 'user_id'].unique()
feat['upgraded'] = feat.index.isin(upgraders).astype(int)

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA
from sklearn.cluster import KMeans
from sklearn.pipeline import make_pipeline

${ENG}
upgraders = ev.loc[ev['event_name'] == 'upgrade', 'user_id'].unique()
feat['upgraded'] = feat.index.isin(upgraders).astype(int)

pipe = make_pipeline(StandardScaler(), PCA(n_components=2), KMeans(n_clusters=3, n_init=10, random_state=42))
labels = pipe.fit_predict(feat)
result = pd.Series(labels).value_counts().tolist()`,
        hint: 'A pipeline ending in a clusterer has `fit_predict`, which returns one label per row.',
        explanation: 'Sizes ≈ 929, 368 and 203 (dormant, very active, upgraders). Clustering on all five scaled features gives nearly the same partition (ARI ≈ 0.998), so two components lose almost nothing here and give you a plot of exactly the space k-means used.',
      },
      {
        id: 'ml-13-p5', type: 'mcq', concept: 'pca-scaling',
        prompt: 'Run **without scaling**, PCA on the 7 bank category-spend columns reports PC1 = 81% of the variance, with a loading of 0.99 on Travel. What is the right reading?',
        choices: [
          'An artifact of units: Travel spend has by far the largest variance in dollars, so PC1 is essentially "Travel spend"',
          'Spending is highly correlated across categories, so one component summarizes it well',
          'Travel is the most important category for predicting customer value',
          'PCA has found a "traveler" customer segment',
        ],
        answer: 0,
        explanation: 'Travel\'s standard deviation is ≈ $1,500 vs ≈ $100–540 for other categories, and PCA maximizes variance, so unscaled PC1 just follows the biggest column. Scaled, PC1 is only ≈ 35%: the categories are weakly correlated. PCA ignores any target, so it says nothing about prediction, and it finds directions, not segments.',
      },
    ],
    quiz: [
      {
        id: 'ml-13-q1', type: 'mcq', concept: 'explained-variance',
        prompt: 'For 12 scaled hospital utilization metrics, PCA gives explained variance ratios starting 0.48, 0.21, 0.09, … What is a correct statement?',
        choices: [
          'Two components keep about 69% of the total variance in the 12 standardized metrics',
          'Two components predict 69% of readmissions',
          'The first component is the most important single original metric',
          'You must keep exactly two components because the third ratio is below 0.10',
        ],
        answer: 0,
        explanation: 'Explained variance is about reconstructing the inputs (0.48 + 0.21 = 0.69), not about predicting any outcome. A component is a weighted mix of all metrics, not one metric. There is no fixed 0.10 rule: choose by a variance target, the scree drop-off and the use case.',
      },
      {
        id: 'ml-13-q2', type: 'python', concept: 'cumulative-variance',
        prompt: 'Using the scaled 7-column bank category spend `cat`, fit `PCA()` and store the **cumulative explained variance of the first two components** (unrounded float) in `result`.',
        starter: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

${CATSPEND}

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

${CATSPEND}

pca = PCA().fit(StandardScaler().fit_transform(cat))
result = pca.explained_variance_ratio_[:2].sum()`,
        tolerance: 0.0001,
        explanation: '≈ 0.478. A 2-D PCA scatter of these customers shows less than half of the variation, so if the bank segments overlap in that plot, it does not prove they are indistinguishable in all 7 dimensions.',
      },
      {
        id: 'ml-13-q3', type: 'mcq', concept: 'loading-sign',
        prompt: 'You rerun the same PCA on a colleague\'s laptop and every PC1 loading has the opposite sign. What happened?',
        choices: [
          'Nothing important: a component and its negative are the same direction, and the sign is arbitrary',
          'The data changed: opposite signs mean the relationships between features reversed',
          'One of the runs forgot to scale the data',
          'PCA is random, so the results cannot be trusted without setting random_state',
        ],
        answer: 0,
        explanation: 'Eigenvectors are defined up to sign. Relative sizes and which features share a sign are what matter. Scaling changes magnitudes, not just signs. With an exact solver PCA is deterministic up to that sign; `random_state` only matters when a randomized solver is used (scikit-learn can pick one automatically for large data).',
      },
      {
        id: 'ml-13-q4', type: 'mcq', concept: 'pca-leakage',
        prompt: 'You predict 30-day readmission with logistic regression on 40 correlated features and want PCA first. What is the correct setup?',
        choices: [
          'Put StandardScaler, PCA and LogisticRegression in one pipeline and fit it on the training set (or inside cross-validation)',
          'Fit PCA on all rows first, then split into train and test',
          'Fit PCA on the test set and the model on the training set',
          'Include the readmission label as a feature in PCA so the components are predictive',
        ],
        answer: 0,
        explanation: 'PCA is a fitted transformation: fitting it on all rows lets test information shape the features (leakage). Fitting it on the test set is the same problem, worse. Putting the label into the inputs is target leakage, and the model would fail on new patients whose label is unknown.',
      },
      {
        id: 'ml-13-q5', type: 'multi', concept: 'pca-uses',
        prompt: 'Select **all** situations where PCA is a reasonable choice.',
        choices: [
          'Plotting 20 behavioral metrics of users in 2-D to look for groups or outliers',
          'Compressing 15 highly correlated lab measures before clustering patients',
          'Reducing 7 nearly uncorrelated features to 2 to make a model "simpler"',
          'Explaining to a regulator exactly which original variables drove a credit decision',
          'Removing redundancy among many correlated activity counts before k-means',
        ],
        answers: [0, 1, 4],
        explanation: 'PCA shines with many correlated features (plots, clustering prep). With nearly uncorrelated features (like our category spend) 2 components would throw away about half the information. Components mix all variables, which makes per-variable explanations harder, not easier: a poor fit for adverse-action explanations in credit.',
      },
      {
        id: 'ml-13-q6', type: 'python', concept: 'adjusted-rand-index',
        prompt: 'Using the **four** activity features from ml-12 (`feat` as built in the starter, no `upgraded`), compare two clusterings with `adjusted_rand_score`: (a) `make_pipeline(StandardScaler(), KMeans(n_clusters=3, n_init=10, random_state=42))` and (b) the same with `PCA(n_components=1)` between the scaler and k-means. Store the ARI (unrounded float) in `result`.',
        starter: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA
from sklearn.cluster import KMeans
from sklearn.pipeline import make_pipeline
from sklearn.metrics import adjusted_rand_score

${ENG}

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA
from sklearn.cluster import KMeans
from sklearn.pipeline import make_pipeline
from sklearn.metrics import adjusted_rand_score

${ENG}

a = make_pipeline(StandardScaler(), KMeans(n_clusters=3, n_init=10, random_state=42)).fit_predict(feat)
b = make_pipeline(StandardScaler(), PCA(n_components=1), KMeans(n_clusters=3, n_init=10, random_state=42)).fit_predict(feat)
result = adjusted_rand_score(a, b)`,
        tolerance: 0.0001,
        explanation: 'ARI ≈ 0.992: a single "engagement" component (≈ 90% of the variance of the four counts) reproduces the 3-cluster solution almost exactly. ARI ignores the arbitrary cluster ids, which is why it (not "% of matching labels") is the right comparison.',
      },
      {
        id: 'ml-13-q7', type: 'mcq', concept: 'tsne-umap',
        prompt: 'A teammate shows a UMAP plot of customer embeddings with two blobs far apart and says "segment A is twice as different from C as from B". What is the best response?',
        choices: [
          'UMAP and t-SNE maps are for exploring: distances between far-apart groups and blob sizes are not reliable measurements',
          'Agree: UMAP preserves all distances exactly, unlike PCA',
          'Rerun with PCA(n_components=2), which always shows the same picture as UMAP',
          'Distances are meaningful only if the explained variance is above 80%',
        ],
        answer: 0,
        explanation: 'Non-linear embeddings preserve local neighborhoods, not global distances, and change with settings. PCA keeps linear structure and gives explained variance, but it won\'t necessarily show the same picture. UMAP and t-SNE have no explained variance ratio.',
      },
    ],
    takeaways: [
      'Scale before PCA; explained_variance_ratio_ tells you how much of the input variation each component keeps, and n_components=0.90 picks the count for a target.',
      'Loadings show which features move together; their signs are arbitrary, so interpret magnitudes and patterns and give components business names only when the loadings support them.',
      'PCA compresses only correlated features: flat explained variance (as with our category spend) means there is little to compress.',
      'Fit PCA inside a pipeline (training data only); use it before k-means to remove redundancy and to plot exactly the space you clustered in, and compare clusterings with the adjusted Rand index.',
    ],
    tips: [
      'Always print the loadings next to the explained variance. A component you can\'t name is fine for a model input, but not for a stakeholder slide.',
      'Use 2-D PCA plots for exploration, and state the variance they show ("PC1–PC2, 48% of variance") on the axis or in the caption.',
    ],
    reflection: 'Explain, using our two examples (engagement metrics vs category spend), why PCA compressed one dataset so well and the other hardly at all, and what that tells you about the data.',
  },
  // ------------------------------------------------------------------
  {
    id: 'ml-14',
    title: 'Anomaly detection: finding fraud',
    minutes: 70,
    objectives: [
      'Flag outliers with z-score and IQR rules, computed within the right peer group',
      'Use IsolationForest and understand what contamination and anomaly scores mean',
      'Evaluate detectors against a fraud label with precision, recall and precision at k, not accuracy',
      'Size an alert queue to the team\'s capacity and explain alert fatigue',
    ],
    body: `
## What anomaly detection is for

An **anomaly** is a row that doesn't look like the rest: a $4,000 dinner, a claim billed at five times the usual charge, a user who logs in from three countries in an hour. Detecting them matters most where mistakes are costly and rare: **card fraud, insurance claims (fraud, waste and abuse), data-quality monitoring, security**.

Two situations:
- **No labels** (the usual start): you can only say "unusual", and humans review what you flag.
- **Some labels** (confirmed fraud from chargebacks or investigations): you can **measure** how well a detector works, and eventually train a supervised classifier (the ml-m2 lessons) on the labels.

Our \`transactions\` table has an \`is_fraud\` column (1 = confirmed fraud): 62 of the 5,029 card spending transactions, ≈ **1.2%**. This lesson builds detectors **without** using the label, then uses the label to grade them, which is exactly how a fraud team evaluates a new rule before turning it on.

## Rule 1: the z-score, and why the peer group matters

The z-score from the statistics track: \`z = (x − mean) / sd\`. Flag |z| > 3 (for spend, only the high side matters).

\`\`\`pyrun
import pandas as pd

${SPEND}

z = (sp['spend'] - sp['spend'].mean()) / sp['spend'].std()
flag = z > 3
print('flags:', flag.sum(), ' confirmed fraud among them:', sp.loc[flag, 'is_fraud'].sum())
sp.loc[flag, 'category'].value_counts()
\`\`\`

143 alerts, only 11 fraud, and almost all of them are **Travel**. A $1,400 flight is normal; it is only "extreme" compared with coffee and groceries. The fix is to compare each transaction with its **peers**, here its category (in production: the same merchant type, the same customer's history, the same time of day):

\`\`\`pyrun
import pandas as pd

${SPEND}

g = sp.groupby('category')['spend']
sp['z'] = (sp['spend'] - g.transform('mean')) / g.transform('std')     # like a window function: AVG() OVER (PARTITION BY category)
flag = sp['z'] > 3

tp = (flag & (sp['is_fraud'] == 1)).sum()
print('flags:', flag.sum(), ' fraud caught:', tp,
      ' precision:', round(tp / flag.sum(), 3), ' recall:', round(tp / sp['is_fraud'].sum(), 3))
\`\`\`

42 alerts, **all 42 fraud**: precision 100%, recall ≈ 68%. Same formula, different peer group, a far better detector. \`groupby().transform\` is the pandas version of \`AVG(...) OVER (PARTITION BY category)\` from the SQL window-function lessons.

## Rule 2: the IQR fence, and robust statistics

The mean and standard deviation are themselves pulled by the outliers you are hunting (**masking**: big frauds inflate the sd, making other frauds look less extreme). Rules based on **medians and quartiles** resist that:

- **IQR fence** (the box-plot rule): flag x > Q3 + 1.5 × IQR, where IQR = Q3 − Q1.
- **Robust z**: (x − median) / (1.4826 × MAD), where MAD is the median absolute deviation (the 1.4826 makes it comparable to an sd for normal data).

\`\`\`pyrun
import pandas as pd

${SPEND}

g = sp.groupby('category')['spend']
q1, q3 = g.transform(lambda s: s.quantile(0.25)), g.transform(lambda s: s.quantile(0.75))
iqr_flag = sp['spend'] > q3 + 1.5 * (q3 - q1)

med = g.transform('median')
mad = g.transform(lambda s: (s - s.median()).abs().median())
robust_z = (sp['spend'] - med) / (1.4826 * mad)

for name, flag in [('IQR fence', iqr_flag), ('robust z > 3.5', robust_z > 3.5)]:
    tp = (flag & (sp['is_fraud'] == 1)).sum()
    print(f'{name:15} flags={flag.sum():3}  fraud={tp:3}  recall={tp / sp["is_fraud"].sum():.3f}')
\`\`\`

The IQR fence flags 47, all fraud (recall ≈ 76%). Rules like these are **transparent** ("over 1.5 IQRs above the typical Dining purchase"), easy to explain to an investigator or an auditor, and cheap to run in SQL. That's why rules remain the first line of defense even at large banks.

## IsolationForest: anomaly scores from random splits

**IsolationForest** builds many random trees that split the data at random thresholds. An unusual point gets **isolated in few splits**, a typical point needs many. The average path length becomes an **anomaly score**. It handles many features at once without you writing a rule per combination.

\`\`\`pyrun
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.metrics import average_precision_score

${SPEND}
g = sp.groupby('category')['spend']
sp['z'] = (sp['spend'] - g.transform('mean')) / g.transform('std')

for cols in [['spend'], ['z']]:
    iso = IsolationForest(n_estimators=100, contamination=0.01, random_state=42).fit(sp[cols])
    flag = iso.predict(sp[cols]) == -1                  # -1 = anomaly, 1 = normal
    score = -iso.score_samples(sp[cols])                # higher = more anomalous
    print(cols, ' flags:', flag.sum(), ' fraud caught:', sp.loc[flag, 'is_fraud'].sum(),
          ' average precision:', round(average_precision_score(sp['is_fraud'], score), 3))
\`\`\`

- On raw \`spend\` it repeats the global z-score mistake (Travel looks anomalous): average precision ≈ 0.18. On the per-category \`z\` it reaches ≈ 0.82, about the same as the z rule itself. **The features carry the signal; the algorithm only uses it.** IsolationForest earns its keep when you have many features (amount vs the customer's usual, merchant, distance from home, time since last transaction, device), where hand-written rules multiply.
- \`contamination\` is **not learned**: it is the share of rows you tell it to flag (it only sets the threshold on the score). \`contamination=0.01\` → about 1% of rows. With the default \`'auto'\`, our data gets **557 flags** (52 fraud): 11% of all transactions sent to review.
- \`score_samples\` gives a continuous score (in scikit-learn, lower = more abnormal, so negate it). **Rank by the score and set the cut-off by capacity** instead of trusting a default.
- Set \`random_state\`: the trees are random.

## Evaluating against a label

Accuracy is useless here: flagging **nothing** is 98.8% accurate. Use the confusion-matrix metrics from the evaluation lesson:

- **Precision** = fraud among alerts: how much of the investigators' time is well spent.
- **Recall** = alerts among fraud: how much fraud (and money) you catch.
- **Precision at k**: precision of the k highest-scoring alerts, where k is the team's daily capacity.
- **Average precision** (area under the precision-recall curve): one number to compare scores across all thresholds; much more informative than ROC AUC when positives are ~1%.

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt

${SPEND}
g = sp.groupby('category')['spend']
sp['z'] = (sp['spend'] - g.transform('mean')) / g.transform('std')

ranked = sp.sort_values('z', ascending=False)
caught = ranked['is_fraud'].cumsum().reset_index(drop=True)      # fraud found in the top k alerts
k = pd.Series(range(1, len(ranked) + 1))
curve = pd.DataFrame({'alerts': k, 'precision': caught / k, 'recall': caught / sp['is_fraud'].sum()})

fig, ax = plt.subplots(figsize=(7, 3.2))
ax.plot(curve['alerts'][:300], curve['precision'][:300], label='precision')
ax.plot(curve['alerts'][:300], curve['recall'][:300], label='recall')
ax.set_xlabel('alerts reviewed (top k by category z-score)'); ax.legend(); ax.set_title('Capacity curve')
plt.show()
curve.iloc[[24, 49, 99, 199]].round(3)
\`\`\`

The first ~50 alerts are almost all fraud; after that, recall stalls around 84% while precision collapses. The remaining ~10 frauds have **normal-looking amounts** (a fraudulent $90 dinner is still a $90 dinner). No amount threshold will find them: they need **other features** (merchant, timing, location, the customer's own history) or a supervised model trained on the labels.

## Alert fatigue

Every alert costs an investigator several minutes, a customer call, or a blocked card. When most alerts are false, people stop reading them: real fraud gets cleared with the noise. In hospitals, the same phenomenon with clinical alarms is a recognized patient-safety problem. Design for it:

- **Size the queue to capacity**: if the team reviews 40 alerts a day, rank by score and send the top 40, not "everything over 3 sd".
- **Track precision of the queue** over time (what share of reviewed alerts are confirmed) and retire rules that fire constantly and catch nothing.
- **Tier the response**: auto-decline the extreme, send a text to confirm the borderline, log the rest.
- **Use the label feedback**: confirmed outcomes become training data for a supervised model, which usually beats unsupervised scores once you have enough of them.

## Common mistakes

- Flagging against the global distribution when the right comparison is a peer group (category, merchant, provider specialty).
- Reporting accuracy on a 1% problem.
- Leaving \`contamination='auto'\` (or "z > 3 everywhere") and never asking how many alerts that produces.
- Computing thresholds on data that includes the fraud you are measuring, then quoting the result as out-of-sample. In production, set thresholds on **past** data and test on later data (the time-split ideas from the evaluation lesson).
- Treating "anomalous" as "fraudulent". Unusual ≠ bad: a customer on vacation is anomalous and innocent.

> **Interview tip:** For "How would you detect fraudulent transactions?", structure: baseline rate (≈ 1% here) → simple peer-group rules as a baseline → anomaly score (IsolationForest) for unlabeled data → evaluate with precision/recall at the team's capacity, not accuracy → supervised model once labels accumulate → monitor drift and alert precision. Mentioning **alert fatigue** and **capacity** signals that you've thought about how the model is used.

> **On the job:**
> - **Finance:** card and ACH fraud, anti-money-laundering (AML) transaction monitoring, unusual trading. Regulators expect alerts to be explainable and reviewed, which keeps rules in the mix.
> - **Healthcare:** payment-integrity teams flag providers or claims billing far above specialty peers (a peer-group z-score is literally the method), and data teams flag impossible values (a 300-day length of stay).
> - **Product:** metric anomaly alerts (sign-ups drop 40% overnight: real, or a broken tracking event?), bot and abuse detection.

> **AI in practice:** AI-generated fraud code often trains on all the data, reports accuracy, and uses \`contamination='auto'\`. Ask: what is the base rate, how many alerts per day does this produce, what is precision at that volume, and were thresholds set on earlier data than they were tested on?
`,
    resources: [
      skOutlier,
      yt('isolation forest anomaly detection explained', 'Isolation Forest explained'),
      yt('precision recall imbalanced data fraud detection', 'Precision and recall for fraud detection'),
    ],
    practice: [
      {
        id: 'ml-14-p1', type: 'python', concept: 'global-z-score',
        prompt: 'Using all card spending transactions (`sp`, spend positive), compute a **global** z-score of `spend` (mean and `std()` over all rows) and flag z > 3. Store `result = [number_of_flags, number_of_flags_that_are_fraud]` (two ints).',
        starter: `import pandas as pd

${SPEND}

result = None  # your code here
`,
        solution: `import pandas as pd

${SPEND}

z = (sp['spend'] - sp['spend'].mean()) / sp['spend'].std()
flag = z > 3
result = [int(flag.sum()), int(sp.loc[flag, 'is_fraud'].sum())]`,
        orderMatters: true,
        hint: 'A boolean Series sums to its count of True values. `sp.loc[flag, \'is_fraud\'].sum()` counts fraud among the flagged rows.',
        explanation: '[143, 11]: precision ≈ 8%. 137 of the 143 flags are Travel purchases, which are large but normal for Travel. The comparison group is wrong, not the z-score.',
      },
      {
        id: 'ml-14-p2', type: 'python', concept: 'peer-group-z-score',
        prompt: 'Now compute the z-score **within each category** (`groupby(\'category\')` + `transform(\'mean\')` / `transform(\'std\')`) and flag z > 3. Store `result = [precision, recall]` against `is_fraud` (unrounded floats).',
        starter: `import pandas as pd

${SPEND}

result = None  # your code here
`,
        solution: `import pandas as pd

${SPEND}

g = sp.groupby('category')['spend']
z = (sp['spend'] - g.transform('mean')) / g.transform('std')
flag = z > 3
tp = (flag & (sp['is_fraud'] == 1)).sum()
result = [tp / flag.sum(), tp / sp['is_fraud'].sum()]`,
        tolerance: 0.0001,
        orderMatters: true,
        hint: 'precision = true positives / flags; recall = true positives / all fraud (62). `sklearn.metrics.precision_score(sp[\'is_fraud\'], flag)` also works.',
        explanation: '[1.0, ≈ 0.677]: 42 flags, all fraud, catching 42 of 62. Comparing each purchase with its own category turns a useless rule into a precise one.',
      },
      {
        id: 'ml-14-p3', type: 'python', concept: 'iqr-rule',
        prompt: 'Apply the **IQR fence within each category**: flag spend > Q3 + 1.5 × (Q3 − Q1), with Q1 and Q3 from pandas `quantile(0.25)` and `quantile(0.75)` (default interpolation) per category. Store the **recall** (share of the 62 fraud transactions flagged, unrounded) in `result`.',
        starter: `import pandas as pd

${SPEND}

result = None  # your code here
`,
        solution: `import pandas as pd

${SPEND}

g = sp.groupby('category')['spend']
q1 = g.transform(lambda s: s.quantile(0.25))
q3 = g.transform(lambda s: s.quantile(0.75))
flag = sp['spend'] > q3 + 1.5 * (q3 - q1)
result = (flag & (sp['is_fraud'] == 1)).sum() / sp['is_fraud'].sum()`,
        tolerance: 0.0001,
        hint: '`g.transform(lambda s: s.quantile(0.75))` puts each category\'s Q3 on every row of that category, aligned with `sp`.',
        explanation: '≈ 0.758 (47 of 62), and all 47 flags are fraud. Quartiles are not inflated by the outliers themselves, so the fence catches a few more frauds than the mean/sd rule at similar precision.',
      },
      {
        id: 'ml-14-p4', type: 'python', concept: 'isolation-forest',
        prompt: 'Fit `IsolationForest(n_estimators=100, contamination=0.01, random_state=42)` on the single feature `z` (the per-category z-score, already in the starter; pass `sp[[\'z\']]`). Rows with `predict(...) == -1` are flagged. Store the **number of confirmed fraud transactions among the flags** (int) in `result`.',
        starter: `import pandas as pd
from sklearn.ensemble import IsolationForest

${SPEND}
g = sp.groupby('category')['spend']
sp['z'] = (sp['spend'] - g.transform('mean')) / g.transform('std')

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.ensemble import IsolationForest

${SPEND}
g = sp.groupby('category')['spend']
sp['z'] = (sp['spend'] - g.transform('mean')) / g.transform('std')

iso = IsolationForest(n_estimators=100, contamination=0.01, random_state=42).fit(sp[['z']])
flag = iso.predict(sp[['z']]) == -1
result = int(sp.loc[flag, 'is_fraud'].sum())`,
        hint: 'scikit-learn expects a 2-D input: `sp[[\'z\']]` (double brackets) is a one-column DataFrame.',
        explanation: '48 fraud among 51 flags (contamination 1% of 5,029 ≈ 50). Note that 3 of the flags are unusually **small** purchases: IsolationForest flags both tails, while our rule looked only at high spend. For fraud, decide whether low outliers matter (e.g. tiny "card testing" charges do).',
      },
      {
        id: 'ml-14-p5', type: 'mcq', concept: 'alert-fatigue',
        prompt: 'With the default `contamination=\'auto\'`, IsolationForest on our per-category z-scores flags **557** of 5,029 transactions; 52 are fraud. The review team can handle about 40 alerts a day. What should you do?',
        choices: [
          'Rank transactions by anomaly score and send only the top alerts that fit capacity, then track the confirmed rate of that queue',
          'Send all 557: recall is highest, and missing fraud is worse than reviewing extra alerts',
          'Retrain with more trees until the flags drop to 40',
          'Switch to accuracy as the metric, since it is 98% either way',
        ],
        answer: 0,
        explanation: 'At ≈ 9% precision, investigators soon learn to dismiss alerts: alert fatigue makes real fraud slip through. More trees change the score\'s noise, not the share flagged (that is what contamination or your own threshold sets). Accuracy is ≈ 98.8% for "flag nothing" and says nothing useful.',
      },
    ],
    quiz: [
      {
        id: 'ml-14-q1', type: 'numeric', concept: 'accuracy-paradox',
        prompt: 'In our data, 62 of 5,029 spending transactions are fraud. What is the **accuracy, in percent**, of a "detector" that never flags anything? (2 decimals)',
        answer: 98.77,
        tolerance: 0.01,
        explanation: '(5,029 − 62) / 5,029 = 98.77%. A useless model with near-perfect accuracy: that is why fraud is measured with precision, recall and precision at k.',
      },
      {
        id: 'ml-14-q2', type: 'mcq', concept: 'peer-group',
        prompt: 'A payment-integrity analyst flags providers whose average charge per visit is more than 3 sd above the mean of **all** providers. Most flags are oncologists and cardiologists. What is the best fix?',
        choices: [
          'Compute the z-score within each specialty (the provider\'s peer group)',
          'Raise the threshold to 5 sd',
          'Remove oncology and cardiology from the analysis',
          'Use the median instead of the mean, still across all providers',
        ],
        answer: 0,
        explanation: 'Specialties have different normal charge levels, just as Travel differs from Dining. A higher threshold or a robust statistic still compares oncologists with family doctors, and dropping specialties hides exactly the high-dollar areas where overbilling costs most.',
      },
      {
        id: 'ml-14-q3', type: 'python', concept: 'robust-z',
        prompt: 'Compute a **robust z-score within each category**: (spend − category median) / (1.4826 × category MAD), where MAD = median of |spend − category median|. Store the **number of transactions with robust z > 3.5** (int) in `result`.',
        starter: `import pandas as pd

${SPEND}

result = None  # your code here
`,
        solution: `import pandas as pd

${SPEND}

g = sp.groupby('category')['spend']
med = g.transform('median')
mad = g.transform(lambda s: (s - s.median()).abs().median())
robust_z = (sp['spend'] - med) / (1.4826 * mad)
result = int((robust_z > 3.5).sum())`,
        explanation: '39 flags, all of them fraud in our data. The median and MAD barely move when fraud is present, so the rule is not "masked" by the outliers it is looking for. 3.5 is a common robust-z cut-off.',
      },
      {
        id: 'ml-14-q4', type: 'mcq', concept: 'masking',
        prompt: 'Why can a mean/standard-deviation z-score miss outliers when several large frauds are in the data?',
        choices: [
          'The frauds inflate the mean and especially the sd, so every value (including other frauds) gets a smaller z: masking',
          'The z-score only works for normally distributed data, and fraud is never normal',
          'z-scores ignore the sign, so large purchases and refunds cancel out',
          'The standard deviation is computed only from the non-fraud rows',
        ],
        answer: 0,
        explanation: 'Extreme values pull the sd up, shrinking everyone\'s z. Medians, quartiles and MAD resist this. z-scores are usable without strict normality as a rule of thumb, they keep the sign, and the sd is computed over all rows (you don\'t know which are fraud).',
      },
      {
        id: 'ml-14-q5', type: 'multi', concept: 'alert-fatigue',
        prompt: 'Select **all** practices that reduce alert fatigue in a fraud or clinical alerting system.',
        choices: [
          'Cap the alert queue at the team\'s review capacity, ordered by score',
          'Track the confirmed rate (precision) of alerts and retire rules that rarely catch anything',
          'Tier responses: auto-block the extreme cases, send a confirmation text for borderline ones',
          'Lower every threshold so no fraud is ever missed',
          'Report the detector\'s accuracy each week',
        ],
        answers: [0, 1, 2],
        explanation: 'Lowering every threshold floods reviewers with false alarms, which is the cause of alert fatigue. Accuracy stays near 99% no matter what, so it can\'t show whether alerts are worth reviewing.',
      },
      {
        id: 'ml-14-q6', type: 'mcq', concept: 'feature-engineering',
        prompt: 'About 10 of the 62 frauds have amounts that look normal for their category, so no amount-based rule finds them. What is the most promising next step?',
        choices: [
          'Add features beyond amount (the customer\'s own usual spend, merchant, time and location patterns) and, with labels available, train a supervised model',
          'Lower the z threshold to 1 so they get flagged',
          'Increase IsolationForest\'s n_estimators to 1,000',
          'Drop them from the evaluation, since they cannot be detected',
        ],
        answer: 0,
        explanation: 'If the only input is amount, those frauds are indistinguishable from normal purchases: you need new information. A threshold of 1 sd would flag about 1 in 9 transactions (≈ 540 alerts). More trees don\'t add information. Dropping hard cases from the evaluation just inflates recall.',
      },
      {
        id: 'ml-14-q7', type: 'mcq', concept: 'unlabeled-evaluation',
        prompt: 'You deploy an anomaly detector for insurance claims where **no fraud labels exist yet**. How do you judge whether it works?',
        choices: [
          'Have investigators review a sample of top-scored claims (and a random sample of normal ones) and track the confirmed rate over time',
          'Use the silhouette score of flagged vs non-flagged claims',
          'Check that exactly 1% of claims are flagged, matching the contamination setting',
          'Without labels a detector cannot be evaluated, so ship it and monitor nothing',
        ],
        answer: 0,
        explanation: 'Human review creates labels: precision from the top of the queue, and a random sample estimates what you miss. Silhouette measures cluster separation, not fraud. The flag rate equals whatever contamination you set, so it proves nothing. Shipping unmonitored is how alert fatigue and missed fraud go unnoticed.',
      },
    ],
    takeaways: [
      'Compare each row with its peer group (category, specialty, the customer\'s own history): the same z-score goes from 8% to 100% precision in our data.',
      'Robust rules (IQR fence, median/MAD z) resist masking and are transparent, which is why rules remain a first line of defense.',
      'IsolationForest turns many features into an anomaly score; contamination only sets how many rows are flagged, so choose the cut-off by review capacity.',
      'Evaluate with precision, recall and precision at k (accuracy is ≈ 99% for doing nothing), and design against alert fatigue.',
    ],
    tips: [
      'Before proposing any detector, compute two numbers: the base rate of the bad outcome and the number of alerts the team can review per day.',
      'Keep the per-peer-group statistics (mean, sd, quartiles) as a small table you refresh on past data; it makes rules auditable and fast in SQL.',
    ],
    reflection: 'Explain to a fraud-operations manager why the global "3 standard deviations" rule produced 143 alerts with only 11 frauds, what you changed, and how you would decide how many alerts to send each day.',
  },
  // ------------------------------------------------------------------
  {
    id: 'ml-15',
    title: 'Project: customer segmentation with RFM and k-means',
    minutes: 90,
    objectives: [
      'Build recency, frequency and monetary (RFM) features from a transaction log with a fixed as-of date',
      'Transform, scale and cluster RFM features, choosing k with metrics and business sense',
      'Profile segments in original units, name them with rules that do not depend on cluster ids, and check stability',
      'Turn segments into actions and a measurement plan a stakeholder can approve',
    ],
    body: `
## The brief

> *Marketing at our retail bank wants to stop sending the same card offer to all 400 customers. Build customer segments from card spending, describe them, and recommend what to do with each.*

This is one of the most common data-science take-homes and on-the-job requests, and it combines this module with your SQL and pandas skills. The steps:

1. **Frame**: what decision will segments drive? (Here: which offer or message each customer gets.)
2. **Features**: RFM from the transaction log.
3. **Prepare**: inspect distributions, transform, scale.
4. **Cluster**: k-means for several k; pick one.
5. **Profile and name** segments in business terms.
6. **Validate**: stability, and comparison with existing segments.
7. **Act**: an action per segment, and how you will measure it.

## Step 1–2: RFM features

**RFM** is a decades-old marketing framework that still works because the three numbers predict future behavior well:

- **Recency**: days since the last purchase (lower = better). Recent customers are the most likely to buy again.
- **Frequency**: number of purchases in the window.
- **Monetary**: total spend in the window.

Fix an **as-of date** (the day you "stand" on). Our data runs to 2025-12-30, so we use 2026-01-01. Never use "today" (\`pd.Timestamp.now()\`): your recency numbers would change every time the notebook runs, and nobody could reproduce your segments.

\`\`\`pyrun
import pandas as pd

${RFM}

print(rfm.shape)
rfm.describe().round(1)
\`\`\`

The SQL version, for comparison (the GROUP BY lessons):

\`\`\`sql
SELECT a.customer_id,
       julianday('2026-01-01') - julianday(MAX(t.txn_date)) AS recency,
       COUNT(*)                                            AS frequency,
       SUM(-t.amount)                                      AS monetary
FROM transactions t JOIN accounts a ON a.account_id = t.account_id
WHERE t.category <> 'Deposit'
GROUP BY a.customer_id;
\`\`\`

All 400 customers have at least one card purchase. (If some had none, you would add them with recency = window length, frequency = 0, monetary = 0, since "never bought" is a segment too.)

## Step 3: distributions, log transform, scaling

\`\`\`pyrun
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

${RFM}

fig, axes = plt.subplots(2, 3, figsize=(10, 5), layout='constrained')
for i, col in enumerate(rfm.columns):
    axes[0, i].hist(rfm[col], bins=30); axes[0, i].set_title(col)
    axes[1, i].hist(np.log1p(rfm[col]), bins=30, color='#55A868'); axes[1, i].set_title(f'log1p({col})')
plt.show()
rfm.skew().round(2)
\`\`\`

All three are right-skewed (recency most: skew ≈ 2.6, a long tail of customers last seen 6–19 months ago). Without a transform, k-means spends its clusters on the tail (a few very lapsed or very big spenders). \`np.log1p\` (log(1 + x), safe for zeros) compresses the tails; then \`StandardScaler\` puts the three on one scale, as in ml-12.

## Step 4: choose k

\`\`\`pyrun
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

${RFM}
X = StandardScaler().fit_transform(np.log1p(rfm))

rows = []
for k in range(2, 8):
    km = KMeans(n_clusters=k, n_init=10, random_state=42).fit(X)
    rows.append({'k': k, 'inertia': km.inertia_, 'silhouette': silhouette_score(X, km.labels_),
                 'sizes': sorted(np.bincount(km.labels_).tolist())})
pd.DataFrame(rows).round(3)
\`\`\`

Silhouette is highest at k = 2 (≈ 0.39) but only ≈ 0.30–0.32 for k = 3–7: this data has **weak natural clusters**. That is normal for customer data: behavior is a continuum. Segments are still useful, but treat them as a **practical partition** for targeting, not "discovered customer types". We take **k = 4**: a reasonable silhouette (≈ 0.32, slightly above k = 3), no tiny clusters (smallest 64), and four groups marketing can act on differently.

## Step 5: fit, profile, name

\`\`\`pyrun
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

${RFM}
X = StandardScaler().fit_transform(np.log1p(rfm))
rfm['cluster'] = KMeans(n_clusters=4, n_init=10, random_state=42).fit_predict(X)

prof = rfm.groupby('cluster').agg(customers=('recency', 'size'), recency=('recency', 'median'),
                                  frequency=('frequency', 'median'), monetary=('monetary', 'median'),
                                  total_spend=('monetary', 'sum'))
prof['spend_share'] = prof['total_spend'] / prof['total_spend'].sum()

# Name by rules on the profile, never by cluster id (ids change between runs)
names = {prof['monetary'].idxmax(): 'Champions', prof['recency'].idxmax(): 'Lapsed'}
rest = prof.drop(index=list(names)).sort_values('recency')
names[rest.index[0]], names[rest.index[1]] = 'Active', 'Cooling'
prof.index = prof.index.map(names)
prof.sort_values('monetary', ascending=False).round(3)
\`\`\`

Medians (robust to skew) in original units:

| Segment | Customers | Recency (days) | Purchases | Spend | Share of spend |
|---|---|---|---|---|---|
| **Champions** | 128 | 24 | 20 | $5,128 | ≈ 56% |
| **Cooling** | 128 | 76 | 10 | $2,319 | ≈ 26% |
| **Active** | 80 | 12 | 10 | $2,166 | ≈ 14% |
| **Lapsed** | 64 | 147 | 5 | $759 | ≈ 4% |

The story in one line: *a third of customers (Champions) drive over half of card spend; a third (Cooling) spend as much per purchase as the Active group but haven't bought in about 2.5 months.*

Naming tips: use names a marketer would use, built from the profile (recency, frequency, value), and avoid labels that judge people. Write the naming **rules** in code as above, so that the names survive a re-run that shuffles the ids.

## Step 6: validate

Three checks before you present:

\`\`\`pyrun
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import adjusted_rand_score

${RFM}
X = StandardScaler().fit_transform(np.log1p(rfm))
base = KMeans(n_clusters=4, n_init=10, random_state=42).fit(X)

# 1) Different seeds: same partition?
for seed in [0, 7, 123]:
    other = KMeans(n_clusters=4, n_init=10, random_state=seed).fit_predict(X)
    print('seed', seed, 'ARI vs base:', round(adjusted_rand_score(base.labels_, other), 3))

# 2) Fit on a random 80% of customers, assign everyone: does the structure survive?
rng = np.random.default_rng(0)
idx = rng.choice(len(X), size=int(0.8 * len(X)), replace=False)
sub = KMeans(n_clusters=4, n_init=10, random_state=42).fit(X[idx])
print('80% subsample ARI:', round(adjusted_rand_score(base.labels_, sub.predict(X)), 3))

# 3) Versus the bank's existing wealth segments
cust = pd.read_csv('customers.csv').set_index('customer_id')
pd.crosstab(base.labels_, cust.loc[rfm.index, 'segment'], normalize='index').round(2)
\`\`\`

1. Across seeds the partition is nearly identical (ARI ≈ 0.94–1.0): the optimizer is stable.
2. On a subsample, the agreement drops to ≈ 0.52: the **boundaries move** when the data change. That matches the weak silhouette: there are no sharp gaps between groups. Say so in the write-up, and re-fit on a schedule rather than treating today's boundaries as permanent. Many teams in this situation switch to simple **RFM score rules** (below), which are easier to keep stable.
3. Every RFM segment is roughly 60–70% Mass, 20–35% Affluent, 5–15% Private: spending behavior is **unrelated to the wealth tier** in our data. That's a genuine finding: the existing segmentation (by balances) and the new one (by card behavior) carry different information, so both are useful.

### The rule-based alternative: RFM scores

The classic marketing approach skips clustering: score each of R, F, M from 1 to 5 by quintile and define segments with rules (e.g. R ≥ 4 and F ≥ 4 = "best customers").

\`\`\`pyrun
import pandas as pd

${RFM}

scores = pd.DataFrame({
    'R': pd.qcut(rfm['recency'].rank(method='first'), 5, labels=[5, 4, 3, 2, 1]).astype(int),   # recent = 5
    'F': pd.qcut(rfm['frequency'].rank(method='first'), 5, labels=[1, 2, 3, 4, 5]).astype(int),
    'M': pd.qcut(rfm['monetary'].rank(method='first'), 5, labels=[1, 2, 3, 4, 5]).astype(int),
})
print('R>=4 and F>=4:', ((scores['R'] >= 4) & (scores['F'] >= 4)).sum(), 'customers')
pd.crosstab(scores['R'], scores['F'])
\`\`\`

\`rank(method='first')\` breaks ties so that \`qcut\` can always make five equal bins. Scores are transparent and stable; k-means adapts to the data's shape and handles several features at once. In interviews, mention both.

## Step 7: from segments to actions

A segmentation is only finished when each segment has an **action** and a **metric**:

| Segment | Action | Success metric |
|---|---|---|
| Champions | Recognition and retention: premium card upgrade, rewards in the categories each customer uses most, no discount needed | Retention and spend vs a holdout |
| Active | Grow frequency: category-based offers, autopay and bill-pay nudges | Purchases per month |
| Cooling | Win back early: a targeted reminder or limited-time cash-back offer **now**, before they lapse | Share making a purchase within 30 days |
| Lapsed | Low-cost reactivation (email), or accept the churn; check whether they moved spending to another card | Reactivation rate vs cost |

**Measure with a holdout.** Randomly keep 10–20% of each segment out of the campaign and compare. Champions buy a lot anyway: without a control group, any campaign aimed at them looks like a success (the A/B testing lessons, and the selection problem from ml-12).

**Operate it.** Write the feature and labeling code as a function of the as-of date, re-score customers monthly with the **same fitted scaler and model** (a pipeline), and watch segment sizes over time: a shrinking Champions group is an early warning.

## Your deliverable

For a portfolio or a take-home: a notebook with the steps above, one table (the segment profile), one or two charts (a recency × frequency scatter colored by segment, or segment sizes and spend shares), and a half-page summary: the segments, the action per segment, the limitations (weak cluster structure, one channel of behavior, synthetic data), and the measurement plan.

## Common mistakes

- Recency from \`now()\` instead of a fixed as-of date.
- Clustering raw, skewed RFM: a few whales or very lapsed customers get their own clusters.
- Presenting cluster ids ("segment 2") or naming segments by hand after looking at one run.
- Claiming "we discovered 4 customer types" when the silhouette is ≈ 0.3: call them segments for targeting.
- No holdout, so the campaign's effect can't be separated from who was targeted.

> **Interview tip:** Expect "Walk me through how you'd segment our customers" or a take-home exactly like this one. Hit the beats: decision first, RFM (or behavioral) features with an as-of date, log + scale, k chosen by metrics **and** actionability, profile in medians, stability check, action per segment, and a holdout to measure impact. Mentioning that weakly separated clusters are a partition, not "truth", shows maturity.

> **On the job:**
> - **Finance:** card and deposit segments for offers, attrition risk lists (the Cooling segment is where churn models start), and fair-lending review of any offer differences across segments.
> - **Healthcare:** segmenting members or patients by utilization recency, frequency and cost to target outreach (e.g. overdue preventive visits); clinical and compliance review of any segment-based messaging.
> - **Product:** RFM on product usage (days since last session, sessions per month, revenue or subscription value) for lifecycle emails and win-back campaigns.

> **AI in practice:** An assistant can draft this whole notebook in a minute. Your job is the part it skips: check the as-of date, the transform, that names come from rules rather than ids, a stability check, and that the recommendations follow from the profile table rather than from generic marketing language.
`,
    resources: [
      skClustering,
      yt('RFM analysis customer segmentation python kmeans', 'RFM segmentation in Python'),
      mlcc,
    ],
    practice: [
      {
        id: 'ml-15-p1', type: 'python', concept: 'rfm-features',
        prompt: 'Build the RFM table for bank customers from card spending (`category` ≠ `Deposit`, spend = `-amount`, joined to `accounts` for `customer_id`), with **as-of date 2026-01-01**: recency = days from the customer\'s last transaction date to the as-of date, frequency = number of transactions, monetary = total spend. Store `result = [median_recency, median_frequency, median_monetary]` (in that order, unrounded).',
        starter: `import pandas as pd

tx = pd.read_csv('transactions.csv')
acc = pd.read_csv('accounts.csv')
as_of = pd.Timestamp('2026-01-01')

result = None  # your code here
`,
        solution: `import pandas as pd

${RFM}

result = [rfm['recency'].median(), rfm['frequency'].median(), rfm['monetary'].median()]`,
        tolerance: 0.01,
        orderMatters: true,
        hint: 'Convert `txn_date` with `pd.to_datetime`, then `groupby(\'customer_id\').agg(last_txn=(\'txn_date\', \'max\'), frequency=(\'txn_id\', \'count\'), monetary=(\'spend\', \'sum\'))`. Recency: `(as_of - rfm[\'last_txn\']).dt.days`.',
        explanation: '[45, 11, 2756.38]: the typical customer last bought 45 days before the as-of date, made 11 purchases and spent $2,756.38 in 2024–2025. If your recency is off by one day, check that you subtracted from 2026-01-01 (not the last date in the data).',
      },
      {
        id: 'ml-15-p2', type: 'python', concept: 'rfm-kmeans',
        prompt: 'Starting from `rfm` (built in the starter), apply `np.log1p`, then `StandardScaler`, then `KMeans(n_clusters=4, n_init=10, random_state=42)`. Store the **list of segment sizes** (any order) in `result`.',
        starter: `import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

${RFM}

result = None  # your code here
`,
        solution: `import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

${RFM}

X = StandardScaler().fit_transform(np.log1p(rfm))
labels = KMeans(n_clusters=4, n_init=10, random_state=42).fit_predict(X)
result = pd.Series(labels).value_counts().tolist()`,
        hint: '`np.log1p(rfm)` returns a DataFrame of the same shape; pass it to `StandardScaler().fit_transform`.',
        explanation: 'Sizes 128, 128, 80 and 64. Without the log transform you would get 245, 107 and 48 at k = 3, or a split dominated by the long recency tail: always look at the distributions before clustering.',
      },
      {
        id: 'ml-15-p3', type: 'python', concept: 'silhouette',
        prompt: 'For the same k = 4 model on log-scaled RFM, store the **silhouette score** (unrounded float) in `result`.',
        starter: `import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

${RFM}

result = None  # your code here
`,
        solution: `import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

${RFM}

X = StandardScaler().fit_transform(np.log1p(rfm))
labels = KMeans(n_clusters=4, n_init=10, random_state=42).fit_predict(X)
result = silhouette_score(X, labels)`,
        tolerance: 0.0001,
        hint: 'Compute the silhouette on the same scaled matrix `X` that k-means saw, not on the raw RFM.',
        explanation: '≈ 0.318: weak-to-moderate structure. Useful for targeting, but report it honestly: these are segments of a continuum, not sharply separated groups (compare ≈ 0.60 for the engagement clusters in ml-12).',
      },
      {
        id: 'ml-15-p4', type: 'python', concept: 'segment-profiling',
        prompt: 'Using the k = 4 labels, find the segment with the **highest median monetary** (the Champions) and store **its share of total spend** across all customers (between 0 and 1, unrounded) in `result`. Do not hard-code a cluster id.',
        starter: `import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

${RFM}
X = StandardScaler().fit_transform(np.log1p(rfm))
rfm['cluster'] = KMeans(n_clusters=4, n_init=10, random_state=42).fit_predict(X)

result = None  # your code here
`,
        solution: `import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

${RFM}
X = StandardScaler().fit_transform(np.log1p(rfm))
rfm['cluster'] = KMeans(n_clusters=4, n_init=10, random_state=42).fit_predict(X)

g = rfm.groupby('cluster')['monetary']
champions = g.median().idxmax()
result = g.sum()[champions] / rfm['monetary'].sum()`,
        tolerance: 0.0001,
        hint: '`rfm.groupby(\'cluster\')[\'monetary\'].median().idxmax()` returns the Champions\' id for this run. Divide that cluster\'s total by the overall total.',
        explanation: '≈ 0.559: 128 Champions (32% of customers) account for about 56% of card spend. This number is the headline of the deck, and the reason losing even a few Champions matters more than reactivating many Lapsed customers.',
      },
      {
        id: 'ml-15-p5', type: 'mcq', concept: 'log-transform',
        prompt: 'Why apply `np.log1p` to the RFM features before scaling and k-means?',
        choices: [
          'They are right-skewed; the log compresses the long tails so a few extreme customers don\'t dominate the distances or get their own clusters',
          'k-means requires normally distributed features and fails otherwise',
          'The log turns recency into "higher is better" like the other two features',
          'StandardScaler cannot handle values above 1,000',
        ],
        answer: 0,
        explanation: 'Recency (skew ≈ 2.6) and monetary (≈ 1.3) have long tails that drive squared distances. k-means has no normality requirement (it just works better on compact, similar clusters). The log keeps recency\'s direction (higher still = less recent). StandardScaler handles any magnitude.',
      },
    ],
    quiz: [
      {
        id: 'ml-15-q1', type: 'mcq', concept: 'as-of-date',
        prompt: 'A colleague computes recency as `(pd.Timestamp.now() - last_txn).dt.days`. What is the main problem?',
        choices: [
          'Results change every time the notebook runs, so segments and their sizes can\'t be reproduced or audited; use a fixed as-of date',
          '`pd.Timestamp.now()` is not supported in pandas 3.0',
          'Recency should be measured in months, not days',
          'There is no problem as long as the data is refreshed daily',
        ],
        answer: 0,
        explanation: 'A moving reference date makes every recency (and potentially every segment) drift between runs, and it can create a gap between the data\'s end and "today". `now()` works fine in pandas 3.0, and days vs months is a choice of units, not an error. Even with daily refreshes, the as-of date should be explicit and saved with the results.',
      },
      {
        id: 'ml-15-q2', type: 'python', concept: 'segment-profiling',
        prompt: 'With the k = 4 log-scaled model, find the **Lapsed** segment (highest median recency). Store `result = [number_of_customers, median_monetary]` for it (in that order, unrounded).',
        starter: `import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

${RFM}
X = StandardScaler().fit_transform(np.log1p(rfm))
rfm['cluster'] = KMeans(n_clusters=4, n_init=10, random_state=42).fit_predict(X)

result = None  # your code here
`,
        solution: `import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

${RFM}
X = StandardScaler().fit_transform(np.log1p(rfm))
rfm['cluster'] = KMeans(n_clusters=4, n_init=10, random_state=42).fit_predict(X)

prof = rfm.groupby('cluster').agg(n=('recency', 'size'), recency=('recency', 'median'), monetary=('monetary', 'median'))
lapsed = prof['recency'].idxmax()
result = [int(prof.loc[lapsed, 'n']), prof.loc[lapsed, 'monetary']]`,
        tolerance: 0.01,
        orderMatters: true,
        explanation: '[64, 758.715]: 64 customers, median spend ≈ $759 over two years, last seen a median of 147 days ago. Low value and long gone: cheap reactivation (email) at most, not expensive offers.',
      },
      {
        id: 'ml-15-q3', type: 'python', concept: 'stability',
        prompt: 'Stability check: fit the k = 4 log-scaled model with `random_state=42` and again with `random_state=7` (both `n_init=10`). Store the **adjusted Rand index** between the two label sets (unrounded) in `result`.',
        starter: `import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import adjusted_rand_score

${RFM}
X = StandardScaler().fit_transform(np.log1p(rfm))

result = None  # your code here
`,
        solution: `import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import adjusted_rand_score

${RFM}
X = StandardScaler().fit_transform(np.log1p(rfm))

a = KMeans(n_clusters=4, n_init=10, random_state=42).fit_predict(X)
b = KMeans(n_clusters=4, n_init=10, random_state=7).fit_predict(X)
result = adjusted_rand_score(a, b)`,
        tolerance: 0.0001,
        explanation: 'ARI ≈ 0.944: nearly the same partition, even though the ids may be numbered differently (ARI ignores ids). Seed stability is necessary but not sufficient: the 80%-subsample check in the lesson gives only ≈ 0.52, because the boundaries between these weak clusters move when the data change.',
      },
      {
        id: 'ml-15-q4', type: 'mcq', concept: 'segment-actions',
        prompt: 'The **Cooling** segment: 128 customers, median 10 purchases and $2,319 of spend (similar to Active), but last purchase a median of 76 days ago. What is the best recommendation?',
        choices: [
          'An early win-back: a targeted reminder or time-limited offer now, measured by the share who purchase within 30 days vs a holdout',
          'No action: their lifetime spend is similar to the Active group, so they are fine',
          'Treat them like Lapsed customers and stop marketing to them',
          'Give them the premium upgrade offered to Champions',
        ],
        answer: 0,
        explanation: 'Valuable but drifting away is exactly when intervention is cheapest. "Lifetime spend is fine" ignores recency, the strongest predictor of the next purchase. Giving up wastes their value; the Champions offer doesn\'t address the problem (inactivity) and costs more.',
      },
      {
        id: 'ml-15-q5', type: 'mcq', concept: 'holdout',
        prompt: 'Marketing sends a rewards offer to all 128 Champions; 90% purchase next month. They call the campaign a success. What is missing?',
        choices: [
          'A randomized holdout of Champions who did not get the offer: they may purchase at nearly the same rate anyway',
          'A larger sample: 128 customers is too few for any conclusion',
          'A silhouette score above 0.5 for the Champions cluster',
          'Re-running k-means after the campaign to see if the Champions grew',
        ],
        answer: 0,
        explanation: 'Champions buy often by definition, so their purchase rate without the offer is high. Only a randomly held-out comparison group isolates the offer\'s effect (the A/B testing lessons). Sample size matters, but no sample size fixes a missing control. Cluster quality and re-clustering say nothing about the offer\'s effect.',
      },
      {
        id: 'ml-15-q6', type: 'multi', concept: 'segmentation-practice',
        prompt: 'Select **all** good practices for presenting this segmentation.',
        choices: [
          'Profile segments with medians in original units (days, purchases, dollars) and each segment\'s share of spend',
          'Name segments with rules based on the profile (e.g. highest median recency = Lapsed) so names survive re-runs',
          'State the limitation that cluster structure is weak (silhouette ≈ 0.3) and segments are a practical partition',
          'Refer to segments by cluster number so the analysis stays objective',
          'Fit a new scaler and k-means each month on that month\'s data and compare the cluster ids with last month\'s',
        ],
        answers: [0, 1, 2],
        explanation: 'Cluster numbers are arbitrary and meaningless to stakeholders. For monthly scoring, apply the same fitted pipeline (or refit deliberately and match segments by profile or ARI); ids from separate fits are not comparable.',
      },
      {
        id: 'ml-15-q7', type: 'mcq', concept: 'existing-segments',
        prompt: 'Each RFM segment turns out to be about 60–70% Mass, 20–35% Affluent and 5–15% Private (the bank\'s wealth tiers). What is the best interpretation?',
        choices: [
          'Card spending behavior is largely unrelated to the wealth tier, so the RFM segments add information the existing tiers don\'t have',
          'The clustering failed, because good segments should match the existing tiers',
          'Private clients should be removed, since they are rare in every segment',
          'The bank should replace wealth tiers with RFM segments everywhere',
        ],
        answer: 0,
        explanation: 'Two segmentations built from different data (balances vs card behavior) can both be valid and complementary. Matching the old tiers isn\'t the goal; you would learn nothing new. Private clients are 9% of all customers, so 5–15% per segment is proportional. Wealth tiers still drive other decisions (relationship managers, deposit products).',
      },
      {
        id: 'ml-15-q8', type: 'python', concept: 'rfm-scores',
        prompt: 'Rule-based RFM scores: compute `R = pd.qcut(rfm[\'recency\'].rank(method=\'first\'), 5, labels=[5, 4, 3, 2, 1]).astype(int)` and `F = pd.qcut(rfm[\'frequency\'].rank(method=\'first\'), 5, labels=[1, 2, 3, 4, 5]).astype(int)`. Store the **number of customers with R ≥ 4 and F ≥ 4** (int) in `result`.',
        starter: `import pandas as pd

${RFM}

result = None  # your code here
`,
        solution: `import pandas as pd

${RFM}

R = pd.qcut(rfm['recency'].rank(method='first'), 5, labels=[5, 4, 3, 2, 1]).astype(int)
F = pd.qcut(rfm['frequency'].rank(method='first'), 5, labels=[1, 2, 3, 4, 5]).astype(int)
result = int(((R >= 4) & (F >= 4)).sum())`,
        explanation: '94 customers are both recent (top 40% by recency) and frequent (top 40% by purchases): a transparent "best customers" rule. All 94 fall in the k-means Champions (73) or Active (21) segments, so the two approaches agree on who is best; the rule is easier to explain and to keep stable from month to month.',
      },
    ],
    takeaways: [
      'RFM (recency, frequency, monetary) from a transaction log, with a fixed as-of date, is a strong and explainable basis for customer segments.',
      'Log-transform skewed RFM before scaling and k-means; choose k from silhouette, elbow and how many groups the business can act on.',
      'Profile with medians in original units, name segments by rules on the profile, and check stability (ARI across seeds and subsamples); weak structure means a practical partition, not discovered types.',
      'Finish with an action and a metric per segment, and measure campaigns against a randomized holdout.',
    ],
    tips: [
      'Put this project in your portfolio: the same notebook works on product data (days since last session, sessions, revenue) and makes a strong talking point for analyst and product DS interviews.',
      'Lead the write-up with the business sentence ("a third of customers drive 56% of spend"), not with the algorithm.',
    ],
    reflection: 'Write the three-sentence summary you would send the head of marketing: what the four segments are, what you recommend for the Cooling segment and why, and how you will know whether it worked.',
  },
];
