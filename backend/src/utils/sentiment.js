// Tiny lexicon-based sentiment scorer. Pure function, no shared state.
// Used only to enrich the response payload — kept here so analytics doesn't
// need to know about it.

const POSITIVE = new Set([
  'good', 'great', 'love', 'awesome', 'amazing', 'fantastic', 'happy',
  'excellent', 'cool', 'nice', 'wonderful', 'perfect',
]);

const NEGATIVE = new Set([
  'bad', 'hate', 'terrible', 'awful', 'broken', 'slow', 'buggy',
  'horrible', 'angry', 'sad', 'frustrated',
]);

function score(text) {
  let s = 0;
  const normalized = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
  for (const word of normalized.split(/\W+/)) {
    if (POSITIVE.has(word)) s += 1;
    else if (NEGATIVE.has(word)) s -= 1;
  }
  return s;
}

module.exports = { score };
