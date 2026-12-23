import React, { useState } from 'react';
import FeedbackList from './FeedbackList.jsx';
import PieChart from './PieChart.jsx';

const COLORS = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef'];
const OTHER_COLOR = '#b1bac4';
const UNCATEGORIZED_COLOR = '#6e7681';
const UNCATEGORIZED = 'uncategorized';
const OTHER = 'other';

// category id -> index in COLORS; kept so a category's color doesn't change as counts do.
const slots = new Map();

// The largest categories get a color; the rest share the "Other" slice.
function assignSlots(categories) {
  const top = new Set(
    [...categories].sort((a, b) => b.count - a.count).slice(0, COLORS.length).map((c) => c.id),
  );
  for (const id of slots.keys()) if (!top.has(id)) slots.delete(id);
  const used = new Set(slots.values());
  const free = COLORS.map((_, i) => i).filter((i) => !used.has(i));
  for (const c of categories) {
    if (top.has(c.id) && !slots.has(c.id)) slots.set(c.id, free.shift());
  }
}

// Pie chart and legend; selecting either lists that category's feedback.
export default function CategoriesView({ data, entries, picker }) {
  const [selected, setSelected] = useState(null);
  if (!data) return <div className="panel"><p className="hint">Loading…</p></div>;

  const { categories, uncategorized, total } = data;
  assignSlots(categories);
  const others = categories.filter((c) => !slots.has(c.id));

  // rows: every category, for the legend. slices: non-empty ones, with the rest merged.
  const rows = [
    ...categories.map((c) => ({
      key: c.id,
      label: c.name,
      count: c.count,
      color: slots.has(c.id) ? COLORS[slots.get(c.id)] : OTHER_COLOR,
    })),
    { key: UNCATEGORIZED, label: 'Uncategorized', count: uncategorized, color: UNCATEGORIZED_COLOR },
  ];
  const slices = [
    ...rows.filter((r) => slots.has(r.key)).sort((a, b) => slots.get(a.key) - slots.get(b.key)),
    { key: OTHER, label: 'Other', count: others.reduce((n, c) => n + c.count, 0), color: OTHER_COLOR },
    rows[rows.length - 1],
  ].filter((s) => s.count > 0);

  const active = [...rows, ...slices].find((r) => r.key === selected);
  const matches = (e) => {
    if (selected === UNCATEGORIZED) return e.categoryId === null;
    if (selected === OTHER) return others.some((c) => c.id === e.categoryId);
    return e.categoryId === selected;
  };
  const toggle = (key) => setSelected(key === selected ? null : key);

  return (
    <div className="stack">
      <div className="panel">
        <h2>Feedback by category</h2>
        <p className="hint">Latest 50 entries</p>
        {total === 0 ? (
          <p className="hint">No feedback yet.</p>
        ) : (
          <div className="pie-layout">
            <PieChart slices={slices} total={total} selected={active?.key} onSelect={toggle} />
            <ul className="legend">
              {rows.map((r) => (
                <li key={r.key}>
                  <button type="button" aria-pressed={r.key === selected} onClick={() => toggle(r.key)}>
                    <span className="swatch" style={{ background: r.color }} />
                    <span className="name">{r.label}</span>
                    <span>{r.count}</span>
                    <span className="percent">{Math.round((r.count / total) * 100)}%</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {others.length > 0 && (
          <p className="hint">The smallest categories share the light grey "Other" slice.</p>
        )}
      </div>
      <div className="panel">
        <h2>{active ? active.label : 'Feedback'}</h2>
        {active ? (
          <FeedbackList
            entries={entries.filter(matches)}
            picker={picker}
            emptyText="No feedback in this category."
          />
        ) : (
          <p className="hint">Select a category to see its feedback.</p>
        )}
      </div>
    </div>
  );
}
