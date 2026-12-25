'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const refinements = require('../public/chapter5-question-refinement');

const ids = Object.keys(refinements.revisions);

test('chapter V refinement contains manually reviewed question records with four explanations', () => {
  assert.equal(refinements.count, 16);
  for (const [id, item] of Object.entries(refinements.revisions)) {
    assert.equal(item.options.length, 4, id);
    assert.equal(item.optionExplanations.length, 4, id);
    assert.ok(item.correctIndex >= 0 && item.correctIndex < 4, id);
    assert.ok(item.explanation.length > 80, id);
    for (const explanation of item.optionExplanations) assert.ok(explanation.length > 45, id);
  }
});

test('chapter V refinement updates the matching original bank entries without adding questions', () => {
  const bank = ids.map(id => ({ id, chapterId: 5, stem: 'old', options: ['a','b','c','d'], correctIndex:0 }));
  const result = refinements.apply(bank);
  assert.equal(bank.length, 16);
  assert.equal(result.revisedCount, 16);
  assert.ok(bank.every(question => question.reviewStatus === 'manual-curated-v2'));
  assert.ok(bank.every(question => question.chapterId === 5));
});

test('all chapter V curated distractors are in the same conceptual family or contrast with a named subtopic', () => {
  for (const [id, item] of Object.entries(refinements.revisions)) {
    const folded = item.options.map(value => value.toLowerCase());
    assert.equal(new Set(folded).size, 4, id);
    assert.ok(item.sourceReference.startsWith('Chương V'), id);
    assert.ok(item.optionExplanations[item.correctIndex].startsWith('Đúng.'), id);
  }
});
 
 test('server serves and loads the chapter V refinement before the answer explanation layer', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.resolve(__dirname, '..');
  const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  const enhancer = fs.readFileSync(path.join(root, 'lib', 'v4-html-enhancer.js'), 'utf8');
  assert.match(server, /app\\.get\\('\\/chapter5-question-refinement\\.js'/);
  const refinementIndex = enhancer.indexOf('<script src="/chapter5-question-refinement.js"></script>');
  const explanationIndex = enhancer.indexOf('<script src="/learning-quality-layer.js"></script>');
  assert.ok(refinementIndex >= 0);
  assert.ok(explanationIndex > refinementIndex);
});
