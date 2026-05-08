// Continuous load test. Hits POST /api/feedback with diverse, multi-KB bodies.
// Press Ctrl+C to stop.
//
// Usage:  node scripts/loadtest.js [--rps=20] [--size=20000] [--duration=300]

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v];
  }),
);

const BASE = process.env.BASE || 'http://localhost:3001';
const RPS = Number(args.rps || 20);
const SIZE = Number(args.size || 20_000);
const DURATION_S = Number(args.duration || 300);

let sent = 0;
let errors = 0;
let stop = false;

function pad(n) { return String(n).padStart(8, ' '); }

const TOPICS = [
  'login flow', 'signup', 'pricing page', 'docs', 'mobile app',
  'dashboard chart', 'export csv', 'team invites', 'integrations',
  'billing', 'search', 'notifications', 'profile settings', 'api',
];

function makeBody(i) {
  const topic = TOPICS[i % TOPICS.length];
  const detail = `the ${topic} feels ${i % 2 ? 'great' : 'slow'} today, ` +
                 `noticed it after ${(i * 17) % 50} clicks. `;
  const filler = 'lorem ipsum dolor sit amet, '.repeat(Math.ceil(SIZE / 30));
  return (detail + filler).slice(0, SIZE);
}

async function postOne(i) {
  try {
    const r = await fetch(`${BASE}/api/feedback`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ content: makeBody(i) }),
    });
    if (!r.ok) errors++;
  } catch {
    errors++;
  }
  sent++;
}

async function getHealth() {
  try {
    const r = await fetch(`${BASE}/api/health`);
    return r.ok ? r.json() : null;
  } catch {
    return null;
  }
}

async function reporter() {
  while (!stop) {
    const h = await getHealth();
    if (h) {
      const mb = (n) => (n / 1024 / 1024).toFixed(1) + 'MB';
      console.log(
        `[t=${pad(Math.floor(h.uptime))}s] sent=${pad(sent)} err=${errors} ` +
        `rss=${mb(h.memory.rss)} heap=${mb(h.memory.heapUsed)} ` +
        `phrases=${h.analytics.phraseCountsSize} trend=${h.analytics.trendLogLength}`,
      );
    }
    await new Promise((r) => setTimeout(r, 5000));
  }
}

async function main() {
  console.log(`Loadtest: ${RPS} req/s of ${SIZE}-byte bodies for ${DURATION_S}s`);
  reporter();

  const intervalMs = 1000 / RPS;
  const startedAt = Date.now();
  let i = 0;
  while (!stop && Date.now() - startedAt < DURATION_S * 1000) {
    postOne(i++);
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  stop = true;
  await new Promise((r) => setTimeout(r, 200));
  const h = await getHealth();
  if (h) {
    const mb = (n) => (n / 1024 / 1024).toFixed(1) + 'MB';
    console.log(`\nFinal: rss=${mb(h.memory.rss)} heap=${mb(h.memory.heapUsed)}`);
  }
}

process.on('SIGINT', () => { stop = true; });
main().catch((e) => { console.error(e); process.exit(1); });
