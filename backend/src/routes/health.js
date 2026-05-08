const express = require('express');
const { _diagnostics } = require('../store/analytics');
const { totalCount } = require('../store/feedback-store');

const router = express.Router();

router.get('/', (_req, res) => {
  const mem = process.memoryUsage();
  res.json({
    uptime: process.uptime(),
    memory: {
      rss: mem.rss,
      heapUsed: mem.heapUsed,
      heapTotal: mem.heapTotal,
      external: mem.external,
      arrayBuffers: mem.arrayBuffers,
    },
    feedbackTotal: totalCount(),
    analytics: _diagnostics(),
  });
});

router.post('/gc', (_req, res) => {
  if (typeof global.gc === 'function') {
    global.gc();
    res.json({ ok: true, ranGc: true });
  } else {
    res.status(400).json({ ok: false, error: 'run node with --expose-gc' });
  }
});

module.exports = router;
