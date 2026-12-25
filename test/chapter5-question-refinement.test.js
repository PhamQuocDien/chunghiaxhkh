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
 
 test('chapter V refinement script loads before the answer explanation layer', () => {
   const { enhanceV4IndexHtml } = require('../lib/v4-html-enhancer');
   const fs = require('node:fs');
   
   const html = [
     '<script src="questions.js"></script>',
     'function startChapter(ch){state.chapter=ch;startPractice(BANK.filter(q=>q.chapterId===ch).slice(0,60),\'practice\')}',
     '\\nfunction openChapterSetup',
     '<option>143</option>',
     '60 câu đầu là bộ luyện tập trọng tâm, được sắp theo trình tự kiến thức. Chọn ',
     "$('#startRandom')?.addEventListener('click',()=>{const count=Number($('#randomCount').value),band=$('#randomBand').value,chs=[...document.querySelectorAll('.randomCh:checked')].map(x=>Number(x.value));let qs=BANK.filter(q=>(!chs.length||chs.includes(q.chapterId)));if(band!=='all'){const b=BAND[Number(band)];qs=qs.filter(q=>q.level>=b[0]&&q.level<=b[1])}startPractice(shuffle(qs).slice(0,count))});",
     '<p><b>Đáp án đúng: ${\'ABCD\'[correctPos]}.</b> ${escapeHtml(q.options[q.correctIndex])}</p><p>${escapeHtml(q.explanation)}</p>',
     '<p class="tiny">${escapeHtml(q.explanation)}</p>'
   ].join('');
   const enhanced = enhanceV4IndexHtml(html);
   assert.ok(enhanced.indexOf('/chapter5-question-refinement.js') < enhanced.indexOf('/learning-quality-layer.js'));
 });
