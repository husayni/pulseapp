const express = require('express');
const cors = require('cors');

const feedbackRoutes = require('./src/routes/feedback');
const categoryRoutes = require('./src/routes/categories');
const statsRoutes = require('./src/routes/stats');
const healthRoutes = require('./src/routes/health');
const { rateLimit } = require('./src/middleware/ratelimit');
const { requestLogger } = require('./src/middleware/logger');

const PORT = Number(process.env.PORT || 3001);

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(requestLogger);
app.use(rateLimit({ windowMs: 60_000, max: 100_000 }));

app.use('/api/feedback', feedbackRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/health', healthRoutes);

app.use((err, req, res, _next) => {
  // eslint-disable-next-line no-console
  console.error('[error]', err.message);
  res.status(err.status || 500).json({ error: err.message });
});

// Only listen when run directly, so tests can import the app.
if (require.main === module) {
  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`pulse backend on http://localhost:${PORT}`);
  });
}

module.exports = { app };
