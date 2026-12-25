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
    "function startExam(level,chapters){const counts=bandCounts(level,40);const chaptersUse=chapters.length?chapters:CHAPTERS.map(c=>c.id);let selected;try{selected=window.CNXHKHQuestionEnhancements.createExamSample(BANK,chaptersUse,BAND,counts)}catch(e){notify(e.message||'Không thể tạo đề trong phạm vi đã chọn.');return}const qs=shuffle(selected).map(q=>({...q,_optionOrder:shuffle([0,1,2,3])}));state.config.examLevel=Number(level);state.mode='exam';state.questions=qs;state.index=0;state.answers={};state.flagged=[];state.startedAt=Date.now();state.examEnd=Date.now()+50*60*1000;state.page='exam';saveExamDraft();render();startTimer()}function startTimer",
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
  return html;
}

module.exports = { enhanceV4IndexHtml, replaceExact, replaceRegexOnce };
