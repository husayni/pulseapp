// Backend error codes -> text shown to the user.
const MESSAGES = {
  category_exists: 'That category already exists. Pick it from the list.',
  category_reserved: '"Uncategorized" is reserved. Pick another name.',
  category_name_required: 'Enter a category name.',
  category_name_too_long: 'Category names can be up to 40 characters.',
  category_limit: 'The category limit has been reached.',
  unknown_category: 'That category no longer exists.',
  feedback_not_found: 'This feedback is no longer available.',
};

// Sends JSON; throws an Error with a user-readable message on failure.
async function send(method, url, body) {
  let r;
  try {
    r = await fetch(url, {
      method,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Couldn't reach the server. Try again.");
  }
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(MESSAGES[json.error] || 'Something went wrong. Try again.');
  return json;
}

export const FEEDBACK_GONE = MESSAGES.feedback_not_found;
export const createCategory = (name) => send('POST', '/api/categories', { name });
export const setCategory = (feedbackId, categoryId) =>
  send('PATCH', `/api/feedback/${encodeURIComponent(feedbackId)}`, { categoryId });
