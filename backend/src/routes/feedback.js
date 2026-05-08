const express = require('express');
const { add, recent, totalCount } = require('../store/feedback-store');
const { trackContent } = require('../store/analytics');
const { score } = require('../utils/sentiment');

const router = express.Router();

router.post('/', (req, res) => {
  const { content } = req.body || {};
  if (typeof content !== 'string' || content.trim().length === 0) {
    return res.status(400).json({ error: 'content_required' });
  }
  if (content.length > 200_000) {
    return res.status(413).json({ error: 'content_too_large' });
  }

  const sentiment = score(content);
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    content,
    sentiment,
    createdAt: new Date().toISOString(),
  };

  trackContent(content);
  add(entry);

  res.status(201).json({ id: entry.id, sentiment, total: totalCount() });
});

router.get('/', (_req, res) => {
  res.json({ entries: recent(), total: totalCount() });
});

module.exports = router;
