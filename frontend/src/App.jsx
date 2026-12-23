import React, { useEffect, useRef, useState, useCallback } from 'react';
import FeedbackForm from './components/FeedbackForm.jsx';
import FeedbackList from './components/FeedbackList.jsx';
import StatsPanel from './components/StatsPanel.jsx';
import HealthPanel from './components/HealthPanel.jsx';
import CategoriesView from './components/CategoriesView.jsx';
import { FEEDBACK_GONE } from './api.js';

const TABS = [['feedback', 'Feedback'], ['categories', 'Categories']];

export default function App() {
  const [entries, setEntries] = useState([]);
  const [categoryData, setCategoryData] = useState(null);
  const [stats, setStats] = useState(null);
  const [health, setHealth] = useState(null);
  const [tab, setTab] = useState('feedback');
  const [namingId, setNamingId] = useState(null); // entry whose "new category" form is open
  const [notice, setNotice] = useState(null);
  // Refresh sequence numbers: last one started, last one shown.
  const requested = useRef(0);
  const applied = useRef(0);

  const refresh = useCallback(async () => {
    const seq = ++requested.current;
    const responses = await Promise.all([
      fetch('/api/feedback'),
      fetch('/api/categories'),
      fetch('/api/stats'),
      fetch('/api/health'),
    ]);
    const [e, c, s, h] = await Promise.all(responses.map((r) => (r.ok ? r.json() : null)));
    // A slow poll must not overwrite a newer one.
    if (seq < applied.current) return;
    applied.current = seq;
    if (e) setEntries(e.entries);
    if (c) setCategoryData(c);
    if (s) setStats(s);
    if (h) setHealth(h);
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 3000);
    return () => clearInterval(id);
  }, [refresh]);

  // The entry being categorized can drop out of the latest 50 mid-edit.
  useEffect(() => {
    if (namingId && !entries.some((e) => e.id === namingId)) {
      setNamingId(null);
      setNotice(FEEDBACK_GONE);
    }
  }, [entries, namingId]);

  // Props shared by every CategoryPicker.
  const picker = {
    categories: categoryData?.categories ?? [],
    namingId,
    onNaming: (id) => { setNotice(null); setNamingId(id); },
    onChanged: refresh,
    onError: setNotice,
  };

  return (
    <div className="app">
      <h1>Pulse</h1>
      <p className="subtitle">collect feedback, watch the trend</p>
      <nav className="tabs">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-current={tab === key ? 'page' : undefined}
            onClick={() => { setTab(key); setNamingId(null); setNotice(null); }}
          >
            {label}
          </button>
        ))}
      </nav>
      {notice && (
        <div className="notice" role="alert">
          <span>{notice}</span>
          <button type="button" className="link" onClick={() => setNotice(null)}>Dismiss</button>
        </div>
      )}
      {tab === 'categories' ? (
        <CategoriesView data={categoryData} entries={entries} picker={picker} />
      ) : (
        <div className="grid">
          <div className="panel">
            <h2>New feedback</h2>
            <FeedbackForm onSubmitted={refresh} />
          </div>
          <div className="panel">
            <h2>Top phrases</h2>
            <StatsPanel stats={stats} />
          </div>
          <div className="panel" style={{ gridColumn: '1 / -1' }}>
            <h2>Recent</h2>
            <FeedbackList entries={entries} picker={picker} />
          </div>
          <div className="panel" style={{ gridColumn: '1 / -1' }}>
            <h2>Server health</h2>
            <HealthPanel health={health} />
          </div>
        </div>
      )}
    </div>
  );
}
