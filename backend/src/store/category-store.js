// In-memory categories, in creation order. Cleared on restart.

const { randomUUID } = require('crypto');

const MAX_NAME_LENGTH = 40;
const MAX_CATEGORIES = 200;
const RESERVED = 'uncategorized';

// id -> { id, name }
const categories = new Map();

// Returns { category } or { error, status }. Names are unique, ignoring case.
function create(rawName) {
  if (typeof rawName !== 'string') return { error: 'category_name_required', status: 400 };
  const name = rawName.normalize('NFC').trim().replace(/\s+/g, ' ');
  if (!name) return { error: 'category_name_required', status: 400 };
  if (name.length > MAX_NAME_LENGTH) return { error: 'category_name_too_long', status: 400 };

  const key = name.toLowerCase();
  if (key === RESERVED) return { error: 'category_reserved', status: 409 };
  for (const c of categories.values()) {
    if (c.name.toLowerCase() === key) return { error: 'category_exists', status: 409 };
  }
  if (categories.size >= MAX_CATEGORIES) return { error: 'category_limit', status: 409 };

  const category = { id: randomUUID(), name };
  categories.set(category.id, category);
  return { category };
}

function has(id) {
  return categories.has(id);
}

function list() {
  return [...categories.values()];
}

module.exports = { create, has, list, MAX_NAME_LENGTH };
