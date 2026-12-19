/**
 * Synthetic practice datasets (healthcare, finance, product), generated
 * deterministically from a fixed seed so every learner sees the same data
 * and exercise answers stay stable. All people and companies are fictional.
 */

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Row = (string | number | null)[];
export interface TableData {
  name: string;
  domain: 'Healthcare' | 'Finance' | 'Product';
  description: string;
  columns: { name: string; type: string; note?: string }[];
  rows: Row[];
}

const FIRST = ['James', 'Maria', 'Wei', 'Aisha', 'Carlos', 'Emily', 'Darnell', 'Priya', 'Lucas', 'Sofia', 'Noah', 'Fatima', 'Ethan', 'Mei', 'Diego', 'Grace', 'Omar', 'Hannah', 'Jamal', 'Olivia', 'Mateo', 'Chloe', 'Kenji', 'Zoe', 'Andre', 'Leah', 'Ravi', 'Isabel', 'Tyler', 'Nadia'];
const LAST = ['Smith', 'Garcia', 'Chen', 'Johnson', 'Martinez', 'Nguyen', 'Williams', 'Patel', 'Brown', 'Lopez', 'Kim', 'Davis', 'Hernandez', 'Wilson', 'Ali', 'Anderson', 'Thomas', 'Moore', 'Jackson', 'Rivera'];
const CITIES: [string, string][] = [['Chicago', 'IL'], ['Austin', 'TX'], ['Los Angeles', 'CA'], ['Houston', 'TX'], ['Naperville', 'IL'], ['San Diego', 'CA'], ['Dallas', 'TX'], ['Evanston', 'IL']];

function pad(n: number) {
  return String(n).padStart(2, '0');
}
function dateStr(d: Date) {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
function dateTimeStr(d: Date) {
  return `${dateStr(d)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:00`;
}

export function buildDatasets(): TableData[] {
  const r = mulberry32(20261219);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  const round2 = (x: number) => Math.round(x * 100) / 100;
  const dayFrom = (start: string, maxDays: number) => {
    const d = new Date(start + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + int(0, maxDays));
    return d;
  };
  const weighted = <T,>(items: [T, number][]) => {
    const total = items.reduce((s, [, w]) => s + w, 0);
    let x = r() * total;
    for (const [v, w] of items) {
      if ((x -= w) <= 0) return v;
    }
    return items[items.length - 1][0];
  };

  // ---------------- Healthcare ----------------
  const insurance: [string, number][] = [['Commercial', 45], ['Medicare', 25], ['Medicaid', 20], ['Self-pay', 10]];
  const patients: Row[] = [];
  for (let i = 1; i <= 500; i++) {
    const [city, state] = pick(CITIES);
    const birth = dayFrom('1940-01-01', 365 * 63);
    patients.push([i, pick(FIRST), pick(LAST), r() < 0.52 ? 'F' : 'M', dateStr(birth), city, state, r() < 0.04 ? null : weighted(insurance)]);
  }
  const specialties = ['Cardiology', 'Family Medicine', 'Emergency Medicine', 'Orthopedics', 'Endocrinology', 'Pediatrics', 'Psychiatry', 'Oncology'];
  const providers: Row[] = [];
  for (let i = 1; i <= 40; i++) {
    providers.push([i, `Dr. ${pick(FIRST)} ${pick(LAST)}`, specialties[(i - 1) % specialties.length], pick(CITIES)[0]]);
  }
  const dx: [string, string, number][] = [
    ['I10', 'Essential hypertension', 900],
    ['E11.9', 'Type 2 diabetes', 1200],
    ['J06.9', 'Upper respiratory infection', 250],
    ['I50.9', 'Heart failure', 9500],
    ['M54.5', 'Low back pain', 400],
    ['F32.9', 'Major depressive disorder', 600],
    ['S52.5', 'Fracture of forearm', 3800],
    ['J18.9', 'Pneumonia', 7800],
    ['C50.9', 'Breast cancer', 14000],
    ['R07.9', 'Chest pain', 2600],
  ];
  const encTypes: [string, number][] = [['Outpatient', 55], ['Telehealth', 15], ['Emergency', 18], ['Inpatient', 12]];
  const payRate: Record<string, number> = { Commercial: 0.82, Medicare: 0.71, Medicaid: 0.58, 'Self-pay': 0.35 };
  const encounters: Row[] = [];
  for (let i = 1; i <= 3000; i++) {
    const p = patients[int(0, patients.length - 1)];
    const type = weighted(encTypes);
    const d = pick(dx);
    const mult = type === 'Inpatient' ? 3.2 : type === 'Emergency' ? 1.6 : type === 'Telehealth' ? 0.35 : 1;
    const charge = round2(d[2] * mult * (0.6 + r() * 0.8));
    const rate = payRate[(p[7] as string) ?? 'Self-pay'] ?? 0.35;
    const los = type === 'Inpatient' ? int(1, 9) : 0;
    const readmit = type === 'Inpatient' ? (r() < 0.16 + (p[7] === 'Medicaid' ? 0.06 : 0) ? 1 : 0) : 0;
    encounters.push([i, p[0], int(1, 40), dateStr(dayFrom('2024-01-01', 729)), type, d[0], d[1], charge, r() < 0.05 ? null : round2(charge * rate * (0.9 + r() * 0.2)), los, readmit]);
  }

  // ---------------- Finance ----------------
  const segments: [string, number][] = [['Mass', 60], ['Affluent', 30], ['Private', 10]];
  const customers: Row[] = [];
  for (let i = 1; i <= 400; i++) {
    const [city, state] = pick(CITIES);
    customers.push([i, `${pick(FIRST)} ${pick(LAST)}`, city, state, dateStr(dayFrom('2018-01-01', 365 * 6)), r() < 0.05 ? null : int(540, 840), weighted(segments)]);
  }
  const accounts: Row[] = [];
  let aid = 1;
  for (const c of customers) {
    const n = weighted<number>([[1, 50], [2, 35], [3, 15]]);
    const types = ['Checking', 'Savings', 'Credit Card'].slice(0, n);
    for (const t of types) {
      const seg = c[6] as string;
      const scale = seg === 'Private' ? 12 : seg === 'Affluent' ? 4 : 1;
      const bal = t === 'Credit Card' ? -round2(r() * 4000) : round2((200 + r() * 9000) * scale);
      accounts.push([aid++, c[0], t, c[4], bal]);
    }
  }
  const cats: [string, string[], number, number][] = [
    ['Groceries', ['FreshMart', 'Green Basket', 'Corner Grocer'], 20, 180],
    ['Dining', ['Taco Lab', 'Deep Dish Co', 'Sushi Bar 9'], 10, 120],
    ['Travel', ['SkyWays Air', 'Roadtrip Rentals', 'Harbor Hotels'], 120, 1500],
    ['Utilities', ['City Power', 'AquaWorks', 'FiberNet'], 40, 250],
    ['Shopping', ['MegaMart', 'StyleHouse', 'GadgetHub'], 15, 600],
    ['Healthcare', ['Wellness Pharmacy', 'Lakeside Clinic'], 15, 400],
    ['Entertainment', ['StreamFlix', 'CinemaMax', 'ArcadeZone'], 8, 90],
  ];
  const transactions: Row[] = [];
  for (let i = 1; i <= 6000; i++) {
    const acc = accounts[int(0, accounts.length - 1)];
    const isDeposit = acc[2] !== 'Credit Card' && r() < 0.18;
    const when = dayFrom('2024-01-01', 729);
    if (isDeposit) {
      transactions.push([i, acc[0], dateStr(when), round2(500 + r() * 4500), 'Deposit', 'Payroll', 0]);
    } else {
      const [cat, merchants, lo, hi] = pick(cats);
      const fraud = r() < 0.012 ? 1 : 0;
      const amt = round2(lo + r() * (hi - lo)) * (fraud ? 4 : 1);
      transactions.push([i, acc[0], dateStr(when), -round2(amt), cat, pick(merchants), fraud]);
    }
  }

  // ---------------- Product (subscription app) ----------------
  const users: Row[] = [];
  const channels: [string, number][] = [['Organic', 35], ['Paid Search', 25], ['Social', 20], ['Referral', 12], ['Email', 8]];
  for (let i = 1; i <= 1500; i++) {
    const signup = dayFrom('2025-01-01', 364);
    users.push([i, dateStr(signup), weighted([['US', 70], ['CA', 10], ['MX', 8], ['UK', 7], ['IN', 5]] as [string, number][]), weighted([['iOS', 45], ['Android', 35], ['Web', 20]] as [string, number][]), weighted(channels), 'Free']);
  }
  const events: Row[] = [];
  const subscriptions: Row[] = [];
  let eid = 1;
  let sid = 1;
  for (const u of users) {
    const signup = new Date((u[1] as string) + 'T09:00:00Z');
    const engaged = u[4] === 'Referral' ? 0.75 : u[4] === 'Paid Search' ? 0.45 : 0.55;
    const add = (name: string, dayOffset: number) => {
      const t = new Date(signup.getTime() + dayOffset * 86400000 + int(0, 600) * 60000);
      events.push([eid++, u[0], name, dateTimeStr(t)]);
    };
    add('signup', 0);
    if (r() < 0.85) add('onboarding_complete', 0);
    else continue;
    const sessions = r() < engaged ? int(3, 25) : int(0, 3);
    for (let s = 0; s < sessions; s++) {
      const day = int(0, 90);
      add('session_start', day);
      if (r() < 0.5) add('create_project', day);
      if (r() < 0.15) add('share_project', day);
    }
    if (sessions >= 3 && r() < 0.35 + (u[3] === 'Web' ? 0.1 : 0)) {
      const plan = r() < 0.7 ? 'Pro' : 'Team';
      const price = plan === 'Pro' ? 12 : 29;
      const day = int(3, 45);
      add('upgrade', day);
      const start = new Date(signup.getTime() + day * 86400000);
      const churned = r() < 0.3;
      const end = churned ? new Date(start.getTime() + int(30, 240) * 86400000) : null;
      if (end && end.getTime() > Date.UTC(2026, 0, 31)) {
        subscriptions.push([sid++, u[0], plan, dateStr(start), null, price, 'active']);
      } else {
        subscriptions.push([sid++, u[0], plan, dateStr(start), end ? dateStr(end) : null, price, end ? 'canceled' : 'active']);
        if (end) events.push([eid++, u[0], 'cancel', dateTimeStr(end)]);
      }
      u[5] = plan;
    }
  }

  return [
    {
      name: 'patients', domain: 'Healthcare', description: 'One row per patient at a regional health system.',
      columns: [
        { name: 'patient_id', type: 'INTEGER', note: 'primary key' }, { name: 'first_name', type: 'TEXT' }, { name: 'last_name', type: 'TEXT' },
        { name: 'sex', type: 'TEXT', note: "'F' or 'M'" }, { name: 'birth_date', type: 'TEXT', note: 'YYYY-MM-DD' }, { name: 'city', type: 'TEXT' }, { name: 'state', type: 'TEXT' },
        { name: 'insurance_type', type: 'TEXT', note: 'Commercial, Medicare, Medicaid, Self-pay; NULL = unknown' },
      ], rows: patients,
    },
    {
      name: 'providers', domain: 'Healthcare', description: 'Clinicians who see patients.',
      columns: [{ name: 'provider_id', type: 'INTEGER', note: 'primary key' }, { name: 'provider_name', type: 'TEXT' }, { name: 'specialty', type: 'TEXT' }, { name: 'city', type: 'TEXT' }], rows: providers,
    },
    {
      name: 'encounters', domain: 'Healthcare', description: 'One row per visit or hospital stay (2024–2025).',
      columns: [
        { name: 'encounter_id', type: 'INTEGER', note: 'primary key' }, { name: 'patient_id', type: 'INTEGER', note: '→ patients' }, { name: 'provider_id', type: 'INTEGER', note: '→ providers' },
        { name: 'encounter_date', type: 'TEXT', note: 'YYYY-MM-DD' }, { name: 'encounter_type', type: 'TEXT', note: 'Outpatient, Telehealth, Emergency, Inpatient' },
        { name: 'diagnosis_code', type: 'TEXT', note: 'ICD-10' }, { name: 'diagnosis', type: 'TEXT' }, { name: 'total_charge', type: 'REAL', note: 'billed $' },
        { name: 'paid_amount', type: 'REAL', note: '$ received; NULL = claim pending' }, { name: 'length_of_stay', type: 'INTEGER', note: 'days; 0 unless Inpatient' },
        { name: 'readmitted_30d', type: 'INTEGER', note: '1 if readmitted within 30 days' },
      ], rows: encounters,
    },
    {
      name: 'customers', domain: 'Finance', description: 'Retail bank customers.',
      columns: [
        { name: 'customer_id', type: 'INTEGER', note: 'primary key' }, { name: 'full_name', type: 'TEXT' }, { name: 'city', type: 'TEXT' }, { name: 'state', type: 'TEXT' },
        { name: 'join_date', type: 'TEXT' }, { name: 'credit_score', type: 'INTEGER', note: 'NULL = not on file' }, { name: 'segment', type: 'TEXT', note: 'Mass, Affluent, Private' },
      ], rows: customers,
    },
    {
      name: 'accounts', domain: 'Finance', description: 'Bank accounts; a customer can have several.',
      columns: [
        { name: 'account_id', type: 'INTEGER', note: 'primary key' }, { name: 'customer_id', type: 'INTEGER', note: '→ customers' }, { name: 'account_type', type: 'TEXT', note: 'Checking, Savings, Credit Card' },
        { name: 'open_date', type: 'TEXT' }, { name: 'balance', type: 'REAL', note: 'credit card balances are negative (owed)' },
      ], rows: accounts,
    },
    {
      name: 'transactions', domain: 'Finance', description: 'Card and account transactions (2024–2025). Spending is negative, deposits positive.',
      columns: [
        { name: 'txn_id', type: 'INTEGER', note: 'primary key' }, { name: 'account_id', type: 'INTEGER', note: '→ accounts' }, { name: 'txn_date', type: 'TEXT' },
        { name: 'amount', type: 'REAL' }, { name: 'category', type: 'TEXT' }, { name: 'merchant', type: 'TEXT' }, { name: 'is_fraud', type: 'INTEGER', note: '1 = confirmed fraud' },
      ], rows: transactions,
    },
    {
      name: 'users', domain: 'Product', description: 'Users of a project-management app who signed up in 2025.',
      columns: [
        { name: 'user_id', type: 'INTEGER', note: 'primary key' }, { name: 'signup_date', type: 'TEXT' }, { name: 'country', type: 'TEXT' }, { name: 'device', type: 'TEXT', note: 'iOS, Android, Web' },
        { name: 'acquisition_channel', type: 'TEXT' }, { name: 'current_plan', type: 'TEXT', note: 'Free, Pro, Team' },
      ], rows: users,
    },
    {
      name: 'events', domain: 'Product', description: 'In-app event log (one row per event).',
      columns: [
        { name: 'event_id', type: 'INTEGER', note: 'primary key' }, { name: 'user_id', type: 'INTEGER', note: '→ users' },
        { name: 'event_name', type: 'TEXT', note: 'signup, onboarding_complete, session_start, create_project, share_project, upgrade, cancel' }, { name: 'event_time', type: 'TEXT', note: 'YYYY-MM-DD HH:MM:SS' },
      ], rows: events,
    },
    {
      name: 'subscriptions', domain: 'Product', description: 'Paid subscriptions.',
      columns: [
        { name: 'subscription_id', type: 'INTEGER', note: 'primary key' }, { name: 'user_id', type: 'INTEGER', note: '→ users' }, { name: 'plan', type: 'TEXT' },
        { name: 'start_date', type: 'TEXT' }, { name: 'end_date', type: 'TEXT', note: 'NULL while active' }, { name: 'monthly_price', type: 'REAL' }, { name: 'status', type: 'TEXT', note: 'active or canceled' },
      ], rows: subscriptions,
    },
  ];
}
