// Lightweight request logger. Avoids printing every request to keep stdout
// quiet during load tests; only logs slow requests and errors.

function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
    if (res.statusCode >= 500 || elapsedMs > 250) {
      // eslint-disable-next-line no-console
      console.log(`[req] ${res.statusCode} ${req.method} ${req.url} ${elapsedMs.toFixed(1)}ms`);
    }
  });
  next();
}

module.exports = { requestLogger };
