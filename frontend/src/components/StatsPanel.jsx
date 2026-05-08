import React from 'react';

export default function StatsPanel({ stats }) {
  if (!stats) return <p style={{ color: 'var(--muted)', fontSize: 13 }}>Loading…</p>;
  const { topPhrases = [], trend = [] } = stats;
  const max = Math.max(1, ...trend);

  return (
    <div>
      <div className="bars" aria-label="Trend over the last hour">
        {trend.map((v, i) => (
          <div
            key={i}
            className="bar"
            style={{ height: `${Math.max(2, (v / max) * 60)}px` }}
            title={`${v} entries`}
          />
        ))}
      </div>
      <div style={{ marginTop: 12 }}>
        {topPhrases.length === 0 && (
          <p style={{ color: 'var(--muted)', fontSize: 13, margin: 0 }}>
            No phrases yet.
          </p>
        )}
        {topPhrases.map((p) => (
          <div key={p.tag} className="tag-row">
            <code>{p.tag}</code>
            <span>{p.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
