// Ring-buffer of recent feedback entries. We deliberately cap the buffer so
// the process footprint stays predictable even under sustained load.

const RING_SIZE = 50;

const ring = new Array(RING_SIZE);
let cursor = 0;
let total = 0;

function add(entry) {
  ring[cursor] = entry;
  cursor = (cursor + 1) % RING_SIZE;
  total += 1;
}

function recent(limit = RING_SIZE) {
  const out = [];
  const n = Math.min(limit, RING_SIZE, total);
  for (let i = 0; i < n; i++) {
    const idx = (cursor - 1 - i + RING_SIZE) % RING_SIZE;
    if (ring[idx]) out.push(ring[idx]);
  }
  return out;
}

// Returns the updated entry, or null if it is no longer in the buffer.
function setCategory(id, categoryId) {
  const entry = ring.find((e) => e && e.id === id);
  if (!entry) return null;
  entry.categoryId = categoryId;
  return entry;
}

function totalCount() {
  return total;
}

module.exports = { add, recent, setCategory, totalCount };
