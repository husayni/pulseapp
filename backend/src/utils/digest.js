// Compact content digests for analytics.
//
// `digest(content)` returns:
//   - `id`   — short hex string suitable as a Map key.
//   - `head` — first N bytes of the UTF-8 encoding, used by `headEquals`
//              to compare two digests cheaply without re-encoding.

const crypto = require('crypto');

const HEAD_BYTES = 32;
const ID_HEX_CHARS = 16;

function digest(content) {
  const buf = Buffer.from(content, 'utf8');

  const id = crypto
    .createHash('sha1')
    .update(buf)
    .digest('hex')
    .slice(0, ID_HEX_CHARS);

  // Copy, not slice: a slice is a view that keeps the whole encoded body alive.
  const head = Buffer.from(buf.subarray(0, HEAD_BYTES));

  return { id, head };
}

function headEquals(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

module.exports = { digest, headEquals, HEAD_BYTES, ID_HEX_CHARS };
