// Sliding-window rate limit by client IP.
//
// Implementation note: we keep a Map<ip, number[]> of timestamps. On every
// request we drop expired timestamps from the front of the list and push the
// current one to the back. When a list becomes empty we delete its entry so
// the Map doesn't accumulate idle IPs.

function rateLimit({ windowMs, max }) {
  const buckets = new Map();

  // Periodically prune empty buckets and bucket entries older than the window.
  setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [ip, list] of buckets) {
      while (list.length && list[0] < cutoff) list.shift();
      if (list.length === 0) buckets.delete(ip);
    }
  }, Math.max(windowMs, 30_000)).unref();

  return function (req, res, next) {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    let list = buckets.get(ip);
    if (!list) {
      list = [];
      buckets.set(ip, list);
    }
    const cutoff = now - windowMs;
    while (list.length > 0 && list[0] < cutoff) {
      list.shift();
    }
    if (list.length >= max) {
      res.status(429).json({ error: 'rate_limited' });
      return;
    }
    list.push(now);
    next();
  };
}

module.exports = { rateLimit };
