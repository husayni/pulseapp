import React, { useState } from 'react';
import { createCategory, setCategory } from '../api.js';

// Dropdown value that opens the "new category" form.
const NEW = '__new__';

// Category dropdown for one entry; swaps to a name form when creating a category.
export default function CategoryPicker({ entry, categories, namingId, onNaming, onChanged, onError }) {
  // Value being saved; shown until the refresh confirms it, so the old one doesn't flash back.
  const [pending, setPending] = useState(null);
  const [name, setName] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const naming = namingId === entry.id;

  async function assign(value) {
    setPending(value);
    onError(null);
    try {
      await setCategory(entry.id, value || null);
    } catch (err) {
      onError(err.message);
    }
    await onChanged().catch(() => {});
    setPending(null);
  }

  function choose(e) {
    if (e.target.value !== NEW) return assign(e.target.value);
    setName('');
    setError(null);
    onNaming(entry.id);
  }

  async function submitNew(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const category = await createCategory(name);
      onNaming(null);
      await assign(category.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (naming) {
    return (
      <form className="new-category" onSubmit={submitNew}>
        <input
          autoFocus
          value={name}
          maxLength={40}
          placeholder="Category name"
          aria-label="New category name"
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Escape') onNaming(null); }}
        />
        <button type="submit" disabled={saving || !name.trim()}>Create</button>
        <button type="button" className="link" onClick={() => onNaming(null)}>Cancel</button>
        {error && <span className="sentiment-neg" role="alert">{error}</span>}
      </form>
    );
  }

  return (
    <select
      className="category-select"
      aria-label="Category"
      value={pending ?? entry.categoryId ?? ''}
      disabled={pending !== null}
      onChange={choose}
    >
      <option value="">Uncategorized</option>
      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      <option value={NEW}>+ New category…</option>
    </select>
  );
}
