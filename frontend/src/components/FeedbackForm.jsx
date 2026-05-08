import React, { useState } from 'react';

export default function FeedbackForm({ onSubmitted }) {
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  async function submit(e) {
    e.preventDefault();
    if (!content.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const r = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error || `http_${r.status}`);
      }
      setContent('');
      onSubmitted?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="What's on your mind?"
        disabled={submitting}
      />
      <button type="submit" disabled={submitting || !content.trim()}>
        {submitting ? 'Sending…' : 'Send feedback'}
      </button>
      {error && <p className="sentiment-neg" style={{ fontSize: 12 }}>{error}</p>}
    </form>
  );
}
