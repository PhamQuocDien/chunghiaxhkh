(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.CNXHKHLearningInsights=api;
})(typeof window!=='undefined'?window:null,function(){
'use strict';
const n=v=>Number.isFinite(Number(v))&&Number(v)>0?Number(v):0;
const acc=(c,a)=>a?100*c/a:0;
const norm=v=>String(v||'Chưa phân loại').normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('vi');
const set=v=>v instanceof Set?v:new Set(Array.isArray(v)?v:[]);
function stat(q,stats,wrong){
 const s=stats&&stats[q.id]||{},seen=n(s.seenCount),correct=n(s.correctCount),wrongCount=Math.max(n(s.wrongCount),wrong.has(q.id)?1:0),attempts=Math.max(seen,correct+wrongCount),accuracy=acc(correct,attempts);
 return {seen,correct,wrong:wrongCount,attempts,accuracy,unresolved:Boolean(s.needsReview)||(wrongCount>0&&n(s.consecutiveCorrect)<2)||wrong.has(q.id)};
}
const finish=r=>Object.assign(r,{accuracy:acc(r.correct,r.attempts),errorRate:r.attempts?100*r.wrong/r.attempts:0,coverage:r.questionCount?100*r.seenQuestions/r.questionCount:0});
function buildLearningInsights(bank,questionStats={},wrongIds=[]){
 if(!Array.isArray(bank))throw new TypeError('Ngân hàng câu hỏi không hợp lệ.');
 const wrong=set(wrongIds),chapters=new Map(),topics=new Map(),levels=new Map();let attempts=0,correct=0,wrongCount=0,seen=0,unresolved=0;
 for(const q of bank){
  const s=stat(q,questionStats,wrong),ch=Number(q.chapterId),topic=String(q.topic||'Chưa phân loại').trim(),key=ch+'::'+norm(topic);
  attempts+=s.attempts;correct+=s.correct;wrongCount+=s.wrong;if(s.seen||s.attempts)seen++;if(s.unresolved)unresolved++;
  const t=topics.get(key)||{chapterId:ch,chapter:q.chapter||('Chương '+ch),topic,questionCount:0,seenQuestions:0,attempts:0,correct:0,wrong:0,unresolvedQuestions:0};
  t.questionCount++;t.attempts+=s.attempts;t.correct+=s.correct;t.wrong+=s.wrong;if(s.seen||s.attempts)t.seenQuestions++;if(s.unresolved)t.unresolvedQuestions++;topics.set(key,t);
  const c=chapters.get(ch)||{chapterId:ch,chapter:q.chapter||('Chương '+ch),questionCount:0,seenQuestions:0,attempts:0,correct:0,wrong:0,unresolvedQuestions:0};
  c.questionCount++;c.attempts+=s.attempts;c.correct+=s.correct;c.wrong+=s.wrong;if(s.seen||s.attempts)c.seenQuestions++;if(s.unresolved)c.unresolvedQuestions++;chapters.set(ch,c);
  const lv=Number(q.level);if(Number.isInteger(lv)&&lv>=1&&lv<=20){const l=levels.get(lv)||{level:lv,questionCount:0,seenQuestions:0,attempts:0,correct:0,wrong:0,unresolvedQuestions:0};l.questionCount++;l.attempts+=s.attempts;l.correct+=s.correct;l.wrong+=s.wrong;if(s.seen||s.attempts)l.seenQuestions++;if(s.unresolved)l.unresolvedQuestions++;levels.set(lv,l);}
 }
 const byChapter=[...chapters.values()].map(finish).sort((a,b)=>a.chapterId-b.chapterId),byTopic=[...topics.values()].map(finish).sort((a,b)=>a.chapterId-b.chapterId||a.topic.localeCompare(b.topic,'vi'));
 const byLevel=Array.from({length:20},(_,i)=>finish(levels.get(i+1)||{level:i+1,questionCount:bank.filter(q=>Number(q.level)===i+1).length,seenQuestions:0,attempts:0,correct:0,wrong:0,unresolvedQuestions:0}));
 const rank=(r,k)=>Object.assign({},r,{priority:(r.unresolvedQuestions*k+r.wrong+Math.max(0,80-r.accuracy)/10)/Math.sqrt(Math.max(1,r.attempts))});
 const weakTopics=byTopic.filter(r=>r.attempts>0&&(r.unresolvedQuestions>0||(r.attempts>=2&&r.accuracy<80))).map(r=>rank(r,3)).sort((a,b)=>b.priority-a.priority);
 const weakChapters=byChapter.filter(r=>r.attempts>0&&(r.unresolvedQuestions>0||(r.attempts>=4&&r.accuracy<80))).map(r=>rank(r,2)).sort((a,b)=>b.priority-a.priority);
 const weakLevels=byLevel.filter(r=>r.attempts>=2&&(r.unresolvedQuestions>0||r.accuracy<80)).map(r=>rank(r,2)).sort((a,b)=>b.priority-a.priority);
 return {bankSize:bank.length,seenQuestions:seen,totalAttempts:attempts,totalCorrect:correct,totalWrong:wrongCount,overallAccuracy:acc(correct,attempts),unresolvedQuestions:unresolved,byChapter,byTopic,byLevel,weakTopics,weakChapters,weakLevels,weakQuestionIds:bank.filter(q=>stat(q,questionStats,wrong).unresolved).map(q=>q.id)};
}
function sampleTargetedQuestions(bank,questionStats={},options={},rng=Math.random){
 if(!Array.isArray(bank))throw new TypeError('Ngân hàng câu hỏi không hợp lệ.');
 const wrong=set(options.wrongIds),ch=options.chapterId==null||options.chapterId===''?null:Number(options.chapterId),topic=options.topic?norm(options.topic):null,level=options.level==null||options.level===''||options.level==='all'?null:Number(options.level),band=Array.isArray(options.levelBand)?options.levelBand.map(Number):null;
 const pool=bank.filter(q=>(ch===null||Number(q.chapterId)===ch)&&(!topic||norm(q.topic)===topic)&&(level===null||Number(q.level)===level)&&(!band||(Number(q.level)>=band[0]&&Number(q.level)<=band[1])));
 if(!pool.length)return [];
 const count=Math.max(1,Math.min(pool.length,Number(options.count)||20)),rows=pool.map(q=>{const s=stat(q,questionStats,wrong);return {q,w:1+s.wrong*1.8+(s.unresolved?3.5:0)+(s.attempts?Math.max(0,80-s.accuracy)/20:0)+(s.attempts?0:0.45)};}),out=[];
 while(rows.length&&out.length<count){const total=rows.reduce((a,b)=>a+b.w,0);let p=Math.max(0,Math.min(.999999,Number(rng())||0))*total,i=rows.length-1;for(let j=0;j<rows.length;j++){p-=rows[j].w;if(p<0){i=j;break;}}out.push(rows[i].q);rows.splice(i,1);}
 return out;
}
return {buildLearningInsights,sampleTargetedQuestions,normalizeTopic:norm};
});
