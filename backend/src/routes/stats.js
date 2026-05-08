const express = require('express');
const { topPhrases, trendBuckets, dailyTotals } = require('../store/analytics');

const router = express.Router();

router.get('/', (_req, res) => {
  res.json({
    topPhrases: topPhrases(10),
    trend: trendBuckets(12),
    daily: dailyTotals(),
  });
});

module.exports = router;
