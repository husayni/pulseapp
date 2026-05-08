import React from 'react';

function fmtBytes(n) {
  if (typeof n !== 'number') return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export default function HealthPanel({ health }) {
  if (!health) return <p style={{ color: 'var(--muted)', fontSize: 13 }}>Loading…</p>;
  const { memory, uptime, feedbackTotal, analytics } = health;
  return (
    <div>
      <div className="health">
        <div>
          <div className="label">RSS</div>
          <div className="value">{fmtBytes(memory.rss)}</div>
        </div>
        <div>
          <div className="label">Heap used</div>
          <div className="value">{fmtBytes(memory.heapUsed)}</div>
        </div>
        <div>
          <div className="label">Uptime</div>
          <div className="value">{uptime.toFixed(0)}s</div>
        </div>
      </div>
      <div className="health">
        <div>
          <div className="label">Feedback total</div>
          <div className="value">{feedbackTotal}</div>
        </div>
        <div>
          <div className="label">Phrases tracked</div>
          <div className="value">{analytics.phraseCountsSize}</div>
        </div>
        <div>
          <div className="label">Trend window size</div>
          <div className="value">{analytics.trendLogLength}</div>
        </div>
      </div>
    </div>
  );
}
