const express = require('express');
const { add, recent, setCategory, totalCount } = require('../store/feedback-store');
const categories = require('../store/category-store');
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
    // null means uncategorized
    categoryId: null,
    createdAt: new Date().toISOString(),
  };

  trackContent(content);
  add(entry);

  res.status(201).json({ id: entry.id, sentiment, total: totalCount() });
});

router.get('/', (_req, res) => {
  res.json({ entries: recent(), total: totalCount() });
});

// Set an entry's category, or clear it with { categoryId: null }.
router.patch('/:id', (req, res) => {
  const { categoryId } = req.body || {};
  if (categoryId !== null && typeof categoryId !== 'string') {
    return res.status(400).json({ error: 'category_id_required' });
  }
  if (categoryId !== null && !categories.has(categoryId)) {
    return res.status(400).json({ error: 'unknown_category' });
  }
  const entry = setCategory(req.params.id, categoryId);
  if (!entry) return res.status(404).json({ error: 'feedback_not_found' });
  res.json({ id: entry.id, categoryId: entry.categoryId });
});

module.exports = router;
