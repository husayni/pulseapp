const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('../server');

let server;
let base;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(() => {
  server.close();
  server.closeAllConnections();
});

async function call(method, path, body) {
  const r = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: r.status, body: await r.json() };
}

const addFeedback = async (content) => (await call('POST', '/feedback', { content })).body.id;
const addCategory = async (name) => (await call('POST', '/categories', { name })).body;
const findEntry = async (id) =>
  (await call('GET', '/feedback')).body.entries.find((e) => e.id === id);
const countOf = async (id) =>
  (await call('GET', '/categories')).body.categories.find((c) => c.id === id).count;

test('new feedback starts uncategorized', async () => {
  const id = await addFeedback('hello');
  assert.equal((await findEntry(id)).categoryId, null);
  const { body } = await call('GET', '/categories');
  assert.equal(body.uncategorized, 1);
  assert.equal(body.total, 1);
});

test('assign, reassign and clear a category', async () => {
  const id = await addFeedback('assign me');
  const a = await addCategory('Alpha');
  const b = await addCategory('Beta');

  assert.equal((await call('PATCH', `/feedback/${id}`, { categoryId: a.id })).status, 200);
  assert.equal((await findEntry(id)).categoryId, a.id);
  assert.equal(await countOf(a.id), 1);

  await call('PATCH', `/feedback/${id}`, { categoryId: b.id });
  assert.equal(await countOf(a.id), 0);
  assert.equal(await countOf(b.id), 1);

  await call('PATCH', `/feedback/${id}`, { categoryId: null });
  assert.equal((await findEntry(id)).categoryId, null);
  assert.equal(await countOf(b.id), 0);
});

test('category names are cleaned up and validated', async () => {
  const ok = await call('POST', '/categories', { name: '  Mobile   app ' });
  assert.equal(ok.status, 201);
  assert.equal(ok.body.name, 'Mobile app');

  const cases = [
    ['mobile APP', 409, 'category_exists'],
    ['Uncategorized', 409, 'category_reserved'],
    ['   ', 400, 'category_name_required'],
    [undefined, 400, 'category_name_required'],
    [42, 400, 'category_name_required'],
    ['x'.repeat(41), 400, 'category_name_too_long'],
  ];
  for (const [name, status, error] of cases) {
    assert.deepEqual(await call('POST', '/categories', { name }), { status, body: { error } });
  }
  assert.equal((await call('POST', '/categories', { name: 'x'.repeat(40) })).status, 201);
});

test('bad assignments are rejected and change nothing', async () => {
  const id = await addFeedback('leave me alone');
  assert.equal((await call('PATCH', `/feedback/${id}`, {})).body.error, 'category_id_required');
  assert.equal((await call('PATCH', `/feedback/${id}`, { categoryId: 'nope' })).body.error, 'unknown_category');
  assert.equal((await call('PATCH', '/feedback/nope', { categoryId: null })).status, 404);
  assert.equal((await findEntry(id)).categoryId, null);
});

test('entries pushed out of the latest 50 stop counting; the category stays', async () => {
  const id = await addFeedback('oldest');
  const c = await addCategory('Fading');
  await call('PATCH', `/feedback/${id}`, { categoryId: c.id });
  assert.equal(await countOf(c.id), 1);

  for (let i = 0; i < 50; i++) await addFeedback(`filler ${i}`);

  assert.equal((await call('PATCH', `/feedback/${id}`, { categoryId: null })).status, 404);
  assert.equal(await countOf(c.id), 0);
  assert.equal((await call('GET', '/categories')).body.total, 50);
});
