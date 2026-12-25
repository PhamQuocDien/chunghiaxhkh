'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const review=require('../public/ute-question-review-round1');
test('round-one review revises exactly ten existing questions without changing IDs or count',()=>{
 const bank=Object.keys(review.revisions).map(id=>({id,chapterId:Number(id.slice(2,4)),level:5}));
 const ids=bank.map(q=>q.id);const out=review.apply(bank);
 assert.equal(out.revisedCount,10);assert.equal(bank.length,10);assert.deepEqual(bank.map(q=>q.id),ids);
 assert.ok(bank.every(q=>q.reviewStatus==='manual-curated-v3'));
});
test('every reviewed question has four distinct options, four explanations and a source page',()=>{
 const bank=Object.keys(review.revisions).map(id=>({id,chapterId:Number(id.slice(2,4)),level:5}));
 review.apply(bank);
 for(const q of bank){
  assert.equal(q.options.length,4,q.id);assert.equal(new Set(q.options).size,4,q.id);
  assert.ok(Number.isInteger(q.correctIndex)&&q.correctIndex>=0&&q.correctIndex<4,q.id);
  assert.equal(q.optionExplanations.length,4,q.id);assert.ok(q.optionExplanations.every(x=>x.length>=35),q.id);
  assert.ok(q.sourceReference.includes('Chương'),q.id);assert.ok(Number.isInteger(q.sourcePage)&&q.sourcePage>0,q.id);
 }
});
test('reviewed correct options are balanced in length',()=>{
 const bank=Object.keys(review.revisions).map(id=>({id,chapterId:Number(id.slice(2,4)),level:5}));
 review.apply(bank);
 for(const q of bank){const lengths=q.options.map(x=>x.length),wrong=lengths.reduce((sum,len,i)=>sum+(i===q.correctIndex?0:len),0)/3;assert.ok(lengths[q.correctIndex]/wrong<=1.5,q.id);}
});
test('round-one source anchors are recorded for each edited chapter and lesson',()=>{
 const expected={'CH01-Q0110':10,'CH02-Q0094':10,'CH03-Q0120':18,'CH03-Q0126':20,'CH04-Q0013':9,'CH04-Q0008':21,'CH05-Q0005':10,'CH06-Q0009':11,'CH07-Q0001':5,'CH07-Q0094':4};
 for(const [id,page] of Object.entries(expected))assert.equal(review.revisions[id].sourcePage,page,id);
});
