import React, { useEffect, useState, useCallback } from 'react';
import FeedbackForm from './components/FeedbackForm.jsx';
import FeedbackList from './components/FeedbackList.jsx';
import StatsPanel from './components/StatsPanel.jsx';
import HealthPanel from './components/HealthPanel.jsx';

export default function App() {
  const [entries, setEntries] = useState([]);
  const [stats, setStats] = useState(null);
  const [health, setHealth] = useState(null);

  const refresh = useCallback(async () => {
    const [eRes, sRes, hRes] = await Promise.all([
      fetch('/api/feedback'),
      fetch('/api/stats'),
      fetch('/api/health'),
    ]);
    if (eRes.ok) setEntries((await eRes.json()).entries);
    if (sRes.ok) setStats(await sRes.json());
    if (hRes.ok) setHealth(await hRes.json());
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 3000);
    return () => clearInterval(id);
  }, [refresh]);

  return (
    <div className="app">
      <h1>Pulse</h1>
      <p className="subtitle">collect feedback, watch the trend</p>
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
          <FeedbackList entries={entries} />
        </div>
        <div className="panel" style={{ gridColumn: '1 / -1' }}>
          <h2>Server health</h2>
          <HealthPanel health={health} />
        </div>
      </div>
    </div>
  );
}
