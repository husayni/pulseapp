const express = require('express');
const categories = require('../store/category-store');
const { recent } = require('../store/feedback-store');

const router = express.Router();

// Counts cover only the entries still in the ring buffer, not all time.
router.get('/', (_req, res) => {
  const entries = recent();
  const counts = new Map();
  for (const e of entries) counts.set(e.categoryId, (counts.get(e.categoryId) || 0) + 1);

  res.json({
    categories: categories.list().map((c) => ({ ...c, count: counts.get(c.id) || 0 })),
    uncategorized: counts.get(null) || 0,
    total: entries.length,
  });
});

router.post('/', (req, res) => {
  const { category, error, status } = categories.create(req.body?.name);
  if (error) return res.status(status).json({ error });
  res.status(201).json({ ...category, count: 0 });
});

module.exports = router;
