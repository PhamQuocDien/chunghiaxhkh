'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {bandCounts,apportion,parseCsv,toCsv,validateQuestion}=require('../lib/question-utils');
const {buildExamQuestions,analyzeResult}=require('../lib/platform-routes');

test('10 Level đề tạo đúng 40 câu và ma trận Level chính xác',()=>{
 for(let level=1;level<=10;level++){const counts=bandCounts(level,40);assert.equal(counts.reduce((a,b)=>a+b,0),40);}
 assert.deepEqual(bandCounts(5),[10,10,12,6,2]);
 assert.deepEqual(bandCounts(10),[0,2,6,14,18]);
});
test('phần dư lớn nhất phân bổ đủ tổng',()=>{
 assert.deepEqual(apportion(7,[1,1,1]),[3,2,2]);
 assert.deepEqual(apportion(12,[0,0]),[0,0]);
});
function bank(){
 const rows=[];let n=0;
 for(let chapter=1;chapter<=2;chapter++)for(let level=1;level<=20;level++)for(let i=0;i<4;i++)
 rows.push({id:'C'+chapter+'L'+level+'Q'+i,chapterId:chapter,level,stem:'Question '+(++n)});
 return rows;
}
test('tạo đề 40 câu không trùng và đúng phạm vi',()=>{
 const result=buildExamQuestions(bank(),5,[1,2]);
 assert.equal(result.questions.length,40);
 assert.equal(new Set(result.questions.map(q=>q.id)).size,40);
 assert.ok(result.questions.every(q=>[1,2].includes(q.chapterId)));
 assert.deepEqual(result.bandCounts,[10,10,12,6,2]);
});
test('từ chối tạo đề khi thiếu câu ở nhóm Level bắt buộc',()=>{
 const result=buildExamQuestions(bank().filter(q=>q.level<=16),5,[1,2]);
 assert.match(result.error,/Không đủ câu đã duyệt/);
});
test('thống kê kết quả theo chương, nhóm Level và Level riêng',()=>{
 const result=analyzeResult([{chapterId:1,level:1,isCorrect:true},{chapterId:1,level:2,isCorrect:false},{chapterId:2,level:18,isCorrect:true}]);
 assert.deepEqual(result.chapters.map(x=>[x.chapterId,x.total,x.correct,x.accuracy]),[[1,2,1,50],[2,1,1,100]]);
 assert.equal(result.levels.find(x=>x.level===18).accuracy,100);
 assert.equal(result.bands.find(x=>x.minLevel===17).correct,1);
});
test('CSV bảo toàn nội dung tiếng Việt và mảng phương án',()=>{
 const row={id:'CH01-Q0001',chapterId:1,topic:'Khái niệm',stem:'Câu hỏi tiếng Việt, có dấu phẩy?',options:['Đáp án A','B, hai','C "trích dẫn"','Đáp án D'],correctIndex:1,explanation:'Giải thích đầy đủ.',level:7,difficultyReason:'Cần phân biệt khái niệm.',sourceType:'course',sourceReference:'Chương I, Bài 1',sourceFiles:['Chương I.pdf'],sourcePage:10,sourceUrl:'',reviewStatus:'pending-review'};
 const parsed=parseCsv(toCsv([row]))[0];assert.equal(parsed.stem,row.stem);assert.deepEqual(parsed.options,row.options);assert.equal(validateQuestion(parsed).error,undefined);
});
