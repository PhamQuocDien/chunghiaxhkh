'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const insights=require('../public/learning-insights');
const bank=[
{id:'CH01-Q1',chapterId:1,chapter:'Chương I',topic:'Ý nghĩa nghiên cứu',level:4},
{id:'CH01-Q2',chapterId:1,chapter:'Chương I',topic:'Ý nghĩa nghiên cứu',level:4},
{id:'CH01-Q3',chapterId:1,chapter:'Chương I',topic:'Tiền đề khoa học',level:2},
{id:'CH02-Q1',chapterId:2,chapter:'Chương II',topic:'Sứ mệnh hiện nay',level:8},
{id:'CH02-Q2',chapterId:2,chapter:'Chương II',topic:'Sứ mệnh hiện nay',level:9},
{id:'CH03-Q1',chapterId:3,chapter:'Chương III',topic:'Thời kỳ quá độ',level:12}
];
const stats={
'CH01-Q1':{seenCount:4,correctCount:1,wrongCount:3,consecutiveCorrect:0,needsReview:true},
'CH01-Q2':{seenCount:2,correctCount:1,wrongCount:1,consecutiveCorrect:0,needsReview:true},
'CH01-Q3':{seenCount:2,correctCount:2,wrongCount:0,consecutiveCorrect:2,needsReview:false},
'CH02-Q1':{seenCount:3,correctCount:3,wrongCount:0,consecutiveCorrect:3,needsReview:false},
'CH02-Q2':{seenCount:2,correctCount:0,wrongCount:2,consecutiveCorrect:0,needsReview:true}
};
test('aggregates accuracy and unresolved questions by topic, chapter and exact Level',()=>{
 const r=insights.buildLearningInsights(bank,stats,['CH01-Q1','CH01-Q2','CH02-Q2']);
 assert.equal(r.bankSize,6);assert.equal(r.seenQuestions,5);assert.equal(r.unresolvedQuestions,3);
 const t=r.byTopic.find(x=>x.chapterId===1&&x.topic==='Ý nghĩa nghiên cứu');
 assert.equal(t.attempts,6);assert.equal(t.correct,2);assert.equal(t.wrong,4);assert.equal(t.accuracy,100*2/6);
 assert.ok(r.weakTopics.some(x=>x.topic==='Ý nghĩa nghiên cứu'));assert.ok(r.weakChapters.some(x=>x.chapterId===2));assert.ok(r.weakLevels.some(x=>x.level===9));
});
test('targeted practice remains within the chosen topic and chapter, and does not repeat questions',()=>{
 const selected=insights.sampleTargetedQuestions(bank,stats,{topic:'Ý nghĩa nghiên cứu',chapterId:1,count:10},()=>0);
 assert.equal(selected.length,2);assert.ok(selected.every(q=>q.chapterId===1&&q.topic==='Ý nghĩa nghiên cứu'));assert.equal(new Set(selected.map(q=>q.id)).size,2);
});
test('targeted practice prioritizes weak questions and supports exact Level',()=>{
 const weak=insights.sampleTargetedQuestions(bank,stats,{chapterId:1,count:3},()=>0);
 assert.equal(weak.length,3);assert.ok(['CH01-Q1','CH01-Q2'].every(id=>weak.some(q=>q.id===id)));
 const lv=insights.sampleTargetedQuestions(bank,stats,{level:12,count:20},()=>0.5);
 assert.equal(lv.length,1);assert.equal(lv[0].id,'CH03-Q1');
});
test('returns an empty array for a topic outside the selected scope',()=>{
 assert.deepEqual(insights.sampleTargetedQuestions(bank,stats,{topic:'Không tồn tại',count:20}),[]);
});
