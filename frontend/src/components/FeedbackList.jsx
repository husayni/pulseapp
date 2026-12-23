import React from 'react';
import CategoryPicker from './CategoryPicker.jsx';

function sentimentClass(s) {
  if (s > 0) return 'sentiment-pos';
  if (s < 0) return 'sentiment-neg';
  return 'sentiment-zero';
}

function sentimentLabel(s) {
  if (s > 0) return `+${s}`;
  if (s < 0) return String(s);
  return '0';
}

export default function FeedbackList({ entries, picker, emptyText = 'No feedback yet.' }) {
  if (!entries || entries.length === 0) {
    return <p style={{ color: 'var(--muted)', fontSize: 13 }}>{emptyText}</p>;
  }
  return (
    <div>
      {entries.map((e) => (
        <div key={e.id} className="entry">
          <div className="meta">
            <span>{new Date(e.createdAt).toLocaleTimeString()}</span>
            <span className={sentimentClass(e.sentiment)}>
              sentiment {sentimentLabel(e.sentiment)}
            </span>
            <CategoryPicker entry={e} {...picker} />
          </div>
          <div>{e.content.length > 240 ? e.content.slice(0, 240) + '…' : e.content}</div>
        </div>
      ))}
    </div>
  );
}
