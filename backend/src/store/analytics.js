// Phrase-level analytics for incoming feedback.
//
// We do three things here:
//   1. Maintain a frequency Map keyed by a stable content digest (`id`).
//      Drives the "Top phrases" panel.
//   2. Keep a rolling trend log of the last hour of activity, pruned by a
//      periodic sweep. Drives the trend sparkline.
//   3. Aggregate daily counters keyed by ISO date for 7-day totals.

const { digest } = require('../utils/digest');

const MAX_PHRASES = 1024;
const TREND_WINDOW_MS = 60 * 60_000;        // one hour
const DAILY_RETENTION_DAYS = 7;
const SWEEP_INTERVAL_MS = 60_000;

// id -> { count, sample, firstSeen, lastSeen }
//   sample = the first ~80 chars of one observed body, for the dashboard.
const phraseCounts = new Map();

// Append-only sliding window of recent digests for the trend chart. Pruned
// by the periodic sweep below. Bounded in steady state by traffic volume
// during TREND_WINDOW_MS.
const trendLog = [];

// ISO-date (YYYY-MM-DD) -> { total }
const dailyStats = new Map();

// --- helpers --------------------------------------------------------------

function isoDate(ts) {
  return new Date(ts).toISOString().slice(0, 10);
}

function sampleOf(content) {
  // Short human-readable preview for the UI. Independent string — JSON
  // round-trip flattens it so it doesn't retain the source body.
  const cap = 80;
  if (content.length <= cap) return content;
  return JSON.parse(JSON.stringify(content.slice(0, cap)));
}

// --- public API -----------------------------------------------------------

function trackContent(content) {
  if (typeof content !== 'string' || content.length === 0) return;

  const d = digest(content);
  const now = Date.now();

  // 1. update frequency map (keyed by stable hex id)
  const existing = phraseCounts.get(d.id);
  if (existing) {
    existing.count += 1;
    existing.lastSeen = now;
  } else {
    phraseCounts.set(d.id, {
      count: 1,
      sample: sampleOf(content),
      firstSeen: now,
      lastSeen: now,
    });
    if (phraseCounts.size > MAX_PHRASES) sweep(now);
  }

  // 2. append to trend log — store the digest so we can group later
  trendLog.push({ digest: d, ts: now });

  // 3. update daily counter
  const day = isoDate(now);
  const ds = dailyStats.get(day);
  if (ds) ds.total += 1;
  else dailyStats.set(day, { total: 1 });
}

function topPhrases(limit = 10) {
  const out = [];
  for (const [id, stat] of phraseCounts) {
    // Different ids can hash from feedback that shares an opening phrase;
    // surface each visible sample only once in the dashboard.
    const dup = out.find((row) => row.tag === stat.sample);
    if (dup) {
      dup.count += stat.count;
      continue;
    }
    out.push({ tag: stat.sample, id, count: stat.count });
  }
  out.sort((a, b) => b.count - a.count);
  return out.slice(0, limit);
}

function trendBuckets(buckets = 12) {
  const now = Date.now();
  const bucketMs = TREND_WINDOW_MS / buckets;
  const out = new Array(buckets).fill(0);
  for (const entry of trendLog) {
    const idx = Math.floor((now - entry.ts) / bucketMs);
    if (idx >= 0 && idx < buckets) out[buckets - 1 - idx] += 1;
  }
  return out;
}

function dailyTotals() {
  return [...dailyStats.entries()]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([date, v]) => ({ date, total: v.total }));
}

// --- maintenance ----------------------------------------------------------

function sweep(now = Date.now()) {
  // prune trend log
  const trendCutoff = now - TREND_WINDOW_MS;
  let drop = 0;
  while (drop < trendLog.length && trendLog[drop].ts < trendCutoff) drop += 1;
  if (drop > 0) trendLog.splice(0, drop);

  // evict cold phrases when over capacity
  if (phraseCounts.size > MAX_PHRASES) {
    const sorted = [...phraseCounts.entries()].sort(
      (a, b) => a[1].lastSeen - b[1].lastSeen,
    );
    const excess = phraseCounts.size - MAX_PHRASES;
    for (let i = 0; i < excess; i++) phraseCounts.delete(sorted[i][0]);
  }

  // drop daily entries older than retention window
  const retainCutoff = isoDate(now - DAILY_RETENTION_DAYS * 86_400_000);
  for (const day of dailyStats.keys()) {
    if (day < retainCutoff) dailyStats.delete(day);
  }
}

setInterval(sweep, SWEEP_INTERVAL_MS).unref();

function _diagnostics() {
  return {
    phraseCountsSize: phraseCounts.size,
    trendLogLength: trendLog.length,
    dailyStatsSize: dailyStats.size,
  };
}

module.exports = {
  trackContent,
  topPhrases,
  trendBuckets,
  dailyTotals,
  _diagnostics,
};
