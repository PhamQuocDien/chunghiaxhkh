(() => {
'use strict';
const KEY='cnx-cloud-token',EXAM_KEY='cnxkh-online-exam-id',$=s=>document.querySelector(s);
const state={exam:null,index:0,answers:{},flagged:new Set(),timer:null,saving:Promise.resolve(),submitted:false};
const token=()=>localStorage.getItem(KEY)||'';
async function api(url,options={}){
 const response=await fetch(url,{...options,headers:{'Content-Type':'application/json',...(token()?{Authorization:'Bearer '+token()}:{}),...(options.headers||{})}});
 const data=await response.json().catch(()=>({}));
 if(!response.ok){const e=new Error(data.error||'Yêu cầu thất bại ('+response.status+')');e.status=response.status;e.data=data;throw e;}return data;
}
function say(s){$('#configStatus').textContent=s;}
function chapters(){return [...document.querySelectorAll('#chapterChoices input:checked')].map(x=>Number(x.value));}
function progress(){
 const count=Object.keys(state.answers).length;$('#answeredInfo').textContent='Đã trả lời '+count+'/40 câu';$('#progressFill').style.width=(count/40*100)+'%';$('#submitInfo').textContent='Còn '+(40-count)+' câu chưa trả lời.';
}
function nav(){
 const box=$('#navGrid');box.replaceChildren();state.exam.questions.forEach((q,i)=>{const b=document.createElement('button');b.textContent=String(i+1);
 b.className=[state.answers[q.questionId]!==undefined?'answered':'',state.index===i?'current':'',state.flagged.has(q.questionId)?'flagged':''].filter(Boolean).join(' ');
 b.addEventListener('click',()=>{state.index=i;renderQuestion();});box.append(b);});
}
function renderQuestion(){
 const q=state.exam.questions[state.index];$('#questionNo').textContent='CÂU '+(state.index+1)+' / 40';$('#stem').textContent=q.stem;$('#options').replaceChildren();
 q.options.forEach((value,i)=>{const b=document.createElement('button');b.className='option'+(state.answers[q.questionId]===i?' selected':'');const key=document.createElement('b');key.textContent=String.fromCharCode(65+i);const text=document.createElement('span');text.textContent=value;b.append(key,text);b.addEventListener('click',()=>choose(q.questionId,i));$('#options').append(b);});
 $('#prevBtn').disabled=state.index===0;$('#nextBtn').disabled=state.index===39;$('#flagBtn').textContent=state.flagged.has(q.questionId)?'Bỏ đánh dấu':'Đánh dấu xem lại';nav();progress();
}
function saveAnswers(){
 if(!state.exam||state.submitted)return;
 const payload={answers:state.answers,flagged:[...state.flagged]};
 localStorage.setItem('cnxkh-exam-draft-'+state.exam.id,JSON.stringify(payload));
 state.saving=state.saving.catch(()=>{}).then(()=>api('/api/exams/'+state.exam.id+'/answers',{method:'PUT',body:JSON.stringify(payload)}))
 .catch(e=>{if(e.status===410&&e.data&&e.data.result)showResult(e.data.result);else say('Lưu bài chưa thành công: '+e.message);});
}
function choose(id,index){if(state.submitted)return;state.answers[id]=index;renderQuestion();saveAnswers();}
function clock(){
 clearInterval(state.timer);const tick=()=>{const left=Math.max(0,Math.floor((new Date(state.exam.deadlineAt).getTime()-Date.now())/1000));
 $('#timer').textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');
 if(!left){clearInterval(state.timer);submit(true);}};
 tick();state.timer=setInterval(tick,1000);
}
function showExam(){
 state.submitted=false;$('#config').classList.add('hidden');$('#result').classList.add('hidden');$('#exam').classList.remove('hidden');
 $('#examLevelLabel').textContent='Level '+state.exam.examLevel+'/10';renderQuestion();clock();
}
async function start(){
 if(!token()){say('Đăng nhập tại trang chính trước khi bắt đầu thi.');return;}
 const scope=chapters();if(!scope.length){say('Chọn ít nhất một chương.');return;}
 $('#startBtn').disabled=true;say('Đang tạo đề thi...');
 try{const d=await api('/api/exams',{method:'POST',body:JSON.stringify({examLevel:Number($('#examLevel').value),chapters:scope})});
 state.exam=d.exam;state.answers={...d.exam.answers};state.flagged=new Set(d.exam.flagged||[]);state.index=0;localStorage.setItem(EXAM_KEY,state.exam.id);showExam();
 }catch(e){say(e.message);}finally{$('#startBtn').disabled=false;}
}
async function resume(){
 const id=localStorage.getItem(EXAM_KEY);if(!id||!token())return;
 try{const d=await api('/api/exams/'+id);if(d.submitted){localStorage.removeItem(EXAM_KEY);showResult(d.result);return;}
 state.exam=d.exam;state.answers={...d.exam.answers};state.flagged=new Set(d.exam.flagged||[]);
 const draftRaw=localStorage.getItem('cnxkh-exam-draft-'+id);
 if(draftRaw){try{const draft=JSON.parse(draftRaw);if(draft.answers&&typeof draft.answers==='object')state.answers={...state.answers,...draft.answers};if(Array.isArray(draft.flagged))state.flagged=new Set([...state.flagged,...draft.flagged]);}catch{localStorage.removeItem('cnxkh-exam-draft-'+id);}}
 state.index=0;showExam();saveAnswers();
 }catch(e){if(e.status===404||e.status===401)localStorage.removeItem(EXAM_KEY);say('Không thể khôi phục bài thi: '+e.message);}
}
function seconds(s){return Math.floor(s/60)+' phút '+(s%60)+' giây';}
function bars(box,items,label){
 box.replaceChildren();items.forEach(x=>{const row=document.createElement('div');row.className='barrow';const n=document.createElement('span');n.textContent=label(x);
 const bar=document.createElement('div');bar.className='bar';const fill=document.createElement('i');fill.style.width=x.accuracy+'%';bar.append(fill);
 const p=document.createElement('b');p.textContent=x.accuracy+'%';row.append(n,bar,p);box.append(row);});
}
async function loadHistory(){
 if(!token()){ $('#examHistory').textContent='Đăng nhập để lưu và xem lịch sử thi.';return; }
 try{const data=await api('/api/exams/history');const box=$('#examHistory');box.replaceChildren();if(!data.items.length){box.textContent='Chưa có bài thi trực tuyến nào.';return;}
 data.items.forEach(item=>{const row=document.createElement('div');row.className='review';const title=document.createElement('strong');title.textContent='Level '+item.examLevel+'/10 · '+Number(item.score).toFixed(2)+'/10';const meta=document.createElement('p');meta.className='muted';meta.textContent='Đúng '+item.correctCount+'/40 · '+item.accuracy+'% · '+new Date(item.submittedAt).toLocaleString('vi-VN');const button=document.createElement('button');button.className='btn light';button.textContent='Xem kết quả';button.addEventListener('click',async()=>{try{const result=await api('/api/exams/'+item.id);if(result.submitted)showResult(result.result);}catch(e){say(e.message);}});row.append(title,meta,button);box.append(row);});
 }catch(e){$('#examHistory').textContent=e.message;}
}
function showResult(result){
 state.submitted=true;clearInterval(state.timer);localStorage.removeItem(EXAM_KEY);if(state.exam)localStorage.removeItem('cnxkh-exam-draft-'+state.exam.id);
 $('#exam').classList.add('hidden');$('#config').classList.add('hidden');const root=$('#result');root.classList.remove('hidden');root.replaceChildren();
 const summary=document.createElement('section');summary.className='panel';const title=document.createElement('h1');title.textContent='Kết quả thi thử';title.style.cssText='margin:0 0 5px;color:#142a43;font-size:22px';
 const desc=document.createElement('div');desc.className='muted';desc.textContent='Đề Level '+result.examLevel+'/10 · Thời gian '+seconds(result.usedSeconds);
 const score=document.createElement('div');score.className='result-score';score.textContent=Number(result.score).toFixed(2)+'/10';
 const metrics=document.createElement('div');metrics.className='metrics';
 [['Đúng',result.correctCount],['Sai',result.incorrectCount],['Bỏ trống',result.unansweredCount],['Chính xác',result.accuracy+'%']].forEach(pair=>{const m=document.createElement('div');m.className='metric';const s=document.createElement('span');s.textContent=pair[0];const v=document.createElement('strong');v.textContent=pair[1];m.append(s,v);metrics.append(m);});
 summary.append(title,desc,score,metrics);root.append(summary);
 const analysis=document.createElement('div');analysis.className='grid2';
 const byChapter=document.createElement('section');byChapter.className='panel';const ch=document.createElement('h2');ch.textContent='Kết quả theo chương';const chBars=document.createElement('div');byChapter.append(ch,chBars);bars(chBars,result.analysis.chapters,x=>'Chương '+x.chapterId);
 const chRows=result.analysis.chapters.map(x=>({accuracy:x.accuracy,label:'Chương '+x.chapterId}));chBars.replaceChildren();
 chRows.forEach(x=>{const row=document.createElement('div');row.className='barrow';const l=document.createElement('span');l.textContent=x.label;const b=document.createElement('div');b.className='bar';const f=document.createElement('i');f.style.width=x.accuracy+'%';b.append(f);const p=document.createElement('b');p.textContent=x.accuracy+'%';row.append(l,b,p);chBars.append(row);});
 const byBand=document.createElement('section');byBand.className='panel';const bh=document.createElement('h2');bh.textContent='Phân tích năng lực theo nhóm Level';const bBars=document.createElement('div');byBand.append(bh,bBars);bars(bBars,result.analysis.bands,x=>x.name);analysis.append(byChapter,byBand);root.append(analysis);
 const levelPanel=document.createElement('section');levelPanel.className='panel';const lh=document.createElement('h2');lh.textContent='Thống kê từng Level 1–20';levelPanel.append(lh);
 const levelTable=document.createElement('div');levelTable.style.cssText='display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px';
 result.analysis.levels.forEach(x=>{const cell=document.createElement('div');cell.className='metric';const label=document.createElement('span');label.textContent='Level '+x.level;const value=document.createElement('strong');value.textContent=x.total?x.correct+'/'+x.total+' · '+x.accuracy+'%':'—';cell.append(label,value);levelTable.append(cell);});levelPanel.append(levelTable);root.append(levelPanel);
 const detail=document.createElement('section');detail.className='panel';const dh=document.createElement('h2');dh.textContent='Đáp án và giải thích từng câu';detail.append(dh);
 result.questions.forEach(q=>{const card=document.createElement('article');card.className='review';const tag=document.createElement('div');tag.className=q.isCorrect?'correct':'incorrect';tag.textContent='Câu '+q.questionNumber+' · '+(q.isCorrect?'Đúng':'Chưa đúng')+' · Chương '+q.chapterId+' · Level '+q.level;
 const stem=document.createElement('h3');stem.textContent=q.stem;const your=document.createElement('p');your.className='muted';your.textContent='Bạn chọn: '+(q.selectedOptionIndex===null?'Bỏ trống':String.fromCharCode(65+q.selectedOptionIndex)+' · '+q.options[q.selectedOptionIndex]);
 const correct=document.createElement('p');correct.className='correct';correct.textContent='Đáp án đúng: '+String.fromCharCode(65+q.correctOptionIndex)+' · '+q.options[q.correctOptionIndex];
 const why=document.createElement('p');why.style.cssText='font-size:11px;line-height:1.6;color:#52677c';why.textContent=q.explanation;card.append(tag,stem,your,correct,why);detail.append(card);});root.append(detail);
 const again=document.createElement('button');again.className='btn';again.textContent='Tạo đề mới';again.addEventListener('click',()=>{root.classList.add('hidden');$('#config').classList.remove('hidden');});root.append(again);loadHistory();window.scrollTo({top:0,behavior:'smooth'});
}
async function submit(auto){
 if(!state.exam||state.submitted)return;if(!auto&&!confirm('Bạn chắc chắn muốn nộp bài? Câu chưa trả lời sẽ được tính là bỏ trống.'))return;
 $('#submitBtn').disabled=true;try{await state.saving.catch(()=>{});const d=await api('/api/exams/'+state.exam.id+'/submit',{method:'POST',body:JSON.stringify({answers:state.answers})});showResult(d.result);}
 catch(e){say(e.message);}finally{$('#submitBtn').disabled=false;}
}
$('#startBtn').addEventListener('click',start);
$('#prevBtn').addEventListener('click',()=>{state.index=Math.max(0,state.index-1);renderQuestion();});
$('#nextBtn').addEventListener('click',()=>{state.index=Math.min(39,state.index+1);renderQuestion();});
$('#flagBtn').addEventListener('click',()=>{const id=state.exam.questions[state.index].questionId;if(state.flagged.has(id))state.flagged.delete(id);else state.flagged.add(id);renderQuestion();saveAnswers();});
$('#submitBtn').addEventListener('click',()=>submit(false));
if(!token())say('Đăng nhập tại trang chính trước khi thi trực tuyến.');else loadHistory();resume();
})();