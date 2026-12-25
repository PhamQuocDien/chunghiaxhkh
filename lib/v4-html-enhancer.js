'use strict';

function replaceExact(source, search, replacement, label) {
  const first = source.indexOf(search);
  if (first < 0) throw new Error(`Không tìm thấy vị trí cập nhật V4: ${label}.`);
  if (source.indexOf(search, first + search.length) >= 0) throw new Error(`Vị trí cập nhật V4 bị trùng: ${label}.`);
  return source.slice(0, first) + replacement + source.slice(first + search.length);
}

function replaceRegexOnce(source, pattern, replacement, label) {
  const flags = pattern.flags.includes('g') ? pattern.flags : pattern.flags + 'g';
  const globalPattern = new RegExp(pattern.source, flags);
  const matches = [...source.matchAll(globalPattern)];
  if (matches.length !== 1) throw new Error(`Cần đúng một vị trí để cập nhật V4 (${label}), tìm thấy ${matches.length}.`);
  return source.replace(globalPattern, replacement);
}

function enhanceV4IndexHtml(original) {
  let html = original;
  html = replaceExact(
    html,
    '<script src="questions.js"></script>',
    '<script src="questions.js"></script><script src="/learning-enhancements.js"></script><script src="/chapter5-question-refinement.js"></script><script src="/learning-quality-layer.js"></script><script src="/cloud-client.js"></script>',
    'nạp lớp hiệu đính câu hỏi'
  );

  html = replaceRegexOnce(
    html,
    /function startChapter\(ch\)\{[\s\S]*?\}\nfunction openChapterSetup/,
    "function startChapter(ch){const rawCount=$('#practiceCount')?.value||60;const count=rawCount==='all'?'all':Number(rawCount);const level=$('#practiceLevel')?.value||'all';let qs;try{qs=window.CNXHKHQuestionEnhancements.sampleChapterQuestions(BANK,ch,count,level,BAND)}catch(e){notify(e.message||'Không thể tạo lượt luyện tập trong chương này.');return}state.chapter=ch;startPractice(qs,'practice')}\nfunction openChapterSetup",
    'luyện tập ngẫu nhiên theo chương'
  );

  html = replaceExact(html, '<option>143</option>', '<option value="all">Toàn bộ ngân hàng chương</option>', 'chọn toàn bộ ngân hàng chương');
  html = replaceExact(
    html,
    '60 câu đầu là bộ luyện tập trọng tâm, được sắp theo trình tự kiến thức. Chọn 80–143 câu để luyện thêm toàn bộ ngân hàng theo thứ tự chủ đề.',
    'Mỗi lượt bắt đầu sẽ rút ngẫu nhiên câu hỏi trong ngân hàng của chương này. Có thể lọc theo Level; các câu không lặp trong cùng một lượt.',
    'mô tả cơ chế rút câu ngẫu nhiên'
  );

  html = replaceRegexOnce(
    html,
    /function startExam\(level,chapters\)\{[\s\S]*?\}function startTimer/,
    "async function startExam(level,chapters){const api=window.CNXHKHCloudApi;if(!api||!api.isAuthenticated()){notify('Bạn cần đăng nhập tài khoản để bắt đầu kỳ thi có chấm điểm xác thực.');$('#cnxCloudToggle')?.click();return}try{const response=await api.request('/api/exams/start',{method:'POST',body:JSON.stringify({level:Number(level),chapters})});const session=response.session;state.config.examLevel=Number(session.examLevel);state.examSessionId=session.id;state.mode='exam';state.questions=session.questions.map(q=>({...q,_optionOrder:[0,1,2,3]}));state.index=0;state.answers={};state.flagged=[];state.startedAt=new Date(session.startedAt).getTime();state.examEnd=new Date(session.expiresAt).getTime();state.examSubmitting=false;state.page='exam';saveExamDraft();render();startTimer()}catch(e){notify(e.message||'Không thể tạo đề thi trên máy chủ.')} }function startTimer",
    'tạo đề thi ngẫu nhiên theo Level và chương'
  );

  html = replaceExact(
    html,
    '<label class="checkrow"><input type="radio" name="examScope" value="all" checked> Toàn bộ 7 chương</label>',
    '',
    'bỏ lựa chọn phạm vi giả không điều khiển checkbox'
  );
  html = replaceExact(
    html,
    'Chọn một hoặc nhiều chương để giới hạn phạm vi. Nếu không chọn chương, đề lấy ngẫu nhiên toàn bộ ngân hàng.',
    'Chọn một hoặc nhiều chương để giới hạn phạm vi. Nếu không tích chương nào, đề lấy ngẫu nhiên từ cả 7 chương. Các câu được lấy theo ma trận Level và không lặp trong cùng đề.',
    'làm rõ phạm vi đề thi'
  );

  html = replaceExact(
    html,
    "$('#startRandom')?.addEventListener('click',()=>{const count=Number($('#randomCount').value),band=$('#randomBand').value,chs=[...document.querySelectorAll('.randomCh:checked')].map(x=>Number(x.value));let qs=BANK.filter(q=>(!chs.length||chs.includes(q.chapterId)));if(band!=='all'){const b=BAND[Number(band)];qs=qs.filter(q=>q.level>=b[0]&&q.level<=b[1])}startPractice(shuffle(qs).slice(0,count))});",
    "$('#startRandom')?.addEventListener('click',()=>{const count=Number($('#randomCount').value),band=$('#randomBand').value,chs=[...document.querySelectorAll('.randomCh:checked')].map(x=>Number(x.value));let qs;try{qs=window.CNXHKHQuestionEnhancements.sampleRandomQuestions(BANK,chs,count,band==='all'?'all':Number(band),BAND)}catch(e){notify(e.message||'Không có câu hỏi phù hợp với phạm vi đã chọn.');return}startPractice(qs)});",
    'luyện tập ngẫu nhiên trong phạm vi đã chọn'
  );

  html = replaceExact(
    html,
    "<p><b>Đáp án đúng: ${'ABCD'[correctPos]}.</b> ${escapeHtml(q.options[q.correctIndex])}</p><p>${escapeHtml(q.explanation)}</p>",
    "${window.CNXHKHQuestionEnhancements.renderOptionAnalysis(q,state.feedback.selected,BANK,order)}",
    'giải thích đủ bốn phương án sau mỗi câu luyện tập'
  );
  html = replaceExact(
    html,
    '<p class="tiny">${escapeHtml(q.explanation)}</p>',
    '${window.CNXHKHQuestionEnhancements.renderOptionAnalysis(q,r.userAnswers[q.id],BANK,q._optionOrder)}',
    'giải thích đủ phương án ở màn hình kết quả'
  );
  html = replaceExact(html, "function saveExamDraft(){if(state.page!=='exam'||state.questions.length!==40)return;safeStore.set('activeExam',{bankVersion:4,questionIds:state.questions.map(q=>q.id),optionOrders:state.questions.map(q=>q._optionOrder||[0,1,2,3]),index:state.index,answers:state.answers,flagged:state.flagged,startedAt:state.startedAt,examEnd:state.examEnd,examLevel:state.config.examLevel,savedAt:Date.now()})}", "function saveExamDraft(){if(state.page!=='exam'||!state.examSessionId)return;safeStore.set('activeExam',{bankVersion:4,sessionId:state.examSessionId,index:state.index,answers:state.answers,flagged:state.flagged,examLevel:state.config.examLevel,savedAt:Date.now()})}", "lưu bản nháp thi chỉ chứa mã phiên");
  html = replaceExact(html, "function clearExamDraft(){try{localStorage.removeItem('cnxh-offline-activeExam')}catch{}}", "function clearExamDraft(){try{localStorage.removeItem('cnxh-offline-activeExam')}catch{}state.examSessionId=null}", "xóa bản nháp sau khi server chấm bài");
  html = replaceExact(html, "function loadExamDraft(){const d=safeStore.get('activeExam',null);if(!d||d.bankVersion!==4||!Array.isArray(d.questionIds)||d.questionIds.length!==40){if(d)clearExamDraft();return false;}const qs=d.questionIds.map(id=>BANK.find(q=>q.id===id));if(qs.some(q=>!q)){clearExamDraft();return false}state.page='exam';state.mode='exam';state.questions=qs.map((q,i)=>({...q,_optionOrder:Array.isArray(d.optionOrders?.[i])&&d.optionOrders[i].length===4?d.optionOrders[i]:[0,1,2,3]}));state.index=Math.max(0,Math.min(39,Number(d.index)||0));state.answers=d.answers&&typeof d.answers==='object'?d.answers:{};state.flagged=Array.isArray(d.flagged)?d.flagged:[];state.startedAt=Number(d.startedAt)||Date.now();state.examEnd=Number(d.examEnd)||Date.now();state.config.examLevel=Number(d.examLevel)||1;return true}", "async function loadExamDraft(){const d=safeStore.get('activeExam',null);if(!d||d.bankVersion!==4||!d.sessionId){if(d)clearExamDraft();return false}try{const response=await window.CNXHKHCloudApi.request('/api/exams/'+encodeURIComponent(d.sessionId));if(response.status==='submitted'&&response.result){clearExamDraft();finish(response.result);return true}const session=response.session;if(!session||session.status!=='in_progress')throw new Error('Không thể khôi phục phiên thi.');state.page='exam';state.mode='exam';state.examSessionId=session.id;state.questions=session.questions.map(q=>({...q,_optionOrder:[0,1,2,3]}));state.index=Math.max(0,Math.min(39,Number(d.index)||0));state.answers={};state.questions.forEach((q,i)=>{if(Object.prototype.hasOwnProperty.call(session.answers||{},q.id))state.answers[i]=session.answers[q.id]});state.flagged=Array.isArray(d.flagged)?d.flagged:[];state.startedAt=new Date(session.startedAt).getTime();state.examEnd=new Date(session.expiresAt).getTime();state.config.examLevel=Number(session.examLevel)||1;return true}catch(error){notify(error.message||'Không thể khôi phục phiên thi.');return false}}", "khôi phục phiên thi từ server");
  html = replaceExact(html, "function submitExam(auto=false){if(state.page!=='exam')return;stopTimer();const correct=state.questions.filter((q,i)=>state.answers[i]===q.correctIndex).length;const result={mode:'exam',examLevel:state.config.examLevel,questions:state.questions,userAnswers:Object.fromEntries(state.questions.map((q,i)=>[q.id,state.answers[i]])),correct,total:state.questions.length,durationLabel:duration(Date.now()-state.startedAt),auto};for(let i=0;i<state.questions.length;i++){const q=state.questions[i],selected=state.answers[i];if(selected!==undefined)recordQuestionAnswer(q,selected===q.correctIndex,selected)}clearExamDraft();persist();finish(result)}", "async function submitExam(auto=false){if(state.page!=='exam'||state.examSubmitting)return;stopTimer();state.examSubmitting=true;const button=$('#submitExam');if(button)button.disabled=true;try{const response=await window.CNXHKHCloudApi.request('/api/exams/'+encodeURIComponent(state.examSessionId)+'/submit',{method:'POST',body:JSON.stringify({auto:Boolean(auto)})});const result=response.result;if(!result)throw new Error('Máy chủ không trả về kết quả chấm thi.');for(const q of result.questions){const selected=result.userAnswers[q.id];if(selected!==undefined)recordQuestionAnswer(q,selected===q.correctIndex,selected)}clearExamDraft();persist();finish(result)}catch(error){notify(error.message||'Không thể nộp bài lên máy chủ. Hãy thử lại.')}finally{state.examSubmitting=false;const activeButton=$('#submitExam');if(activeButton)activeButton.disabled=false}}", "chấm điểm thi bằng máy chủ");
  html = replaceExact(html, "$('#resumeExam')?.addEventListener('click',()=>{if(loadExamDraft()){render();if(state.examEnd<=Date.now())submitExam(true);else startTimer()}else notify('Không tìm thấy bài thi đang lưu.')});", "$('#resumeExam')?.addEventListener('click',async()=>{if(await loadExamDraft()){if(state.page==='exam'){render();if(state.examEnd<=Date.now())submitExam(true);else startTimer()}}else notify('Không tìm thấy phiên thi đang hoạt động.')});", "khôi phục phiên thi bất đồng bộ");
  html = replaceExact(html, "document.querySelectorAll('[data-answer]').forEach(b=>b.addEventListener('click',()=>{const i=Number(b.dataset.answer);if(state.mode==='exam'){state.answers[state.index]=i;saveExamDraft();render()}else answerPractice(i)}));", "document.querySelectorAll('[data-answer]').forEach(b=>b.addEventListener('click',async()=>{const i=Number(b.dataset.answer);if(state.mode==='exam'){const q=state.questions[state.index];document.querySelectorAll('[data-answer]').forEach(x=>x.disabled=true);try{await window.CNXHKHCloudApi.request('/api/exams/'+encodeURIComponent(state.examSessionId)+'/answers/'+encodeURIComponent(q.id),{method:'PUT',body:JSON.stringify({selectedOption:i})});state.answers[state.index]=i;saveExamDraft();render()}catch(error){notify(error.message||'Không thể lưu đáp án lên máy chủ.');render()}}else answerPractice(i)}));", "lưu lựa chọn lên server trước khi xác nhận");
  return html;
}

module.exports = { enhanceV4IndexHtml, replaceExact, replaceRegexOnce };
