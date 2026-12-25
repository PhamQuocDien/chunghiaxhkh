'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeQuestionPatch } = require('../lib/admin-bank');
const current = {
  id:'CH05-Q0001', chapterId:5, stem:'Một câu hỏi mẫu có độ dài phù hợp?',
  options:['Phương án thứ nhất','Phương án thứ hai','Phương án thứ ba','Phương án thứ tư'], correctIndex:0,
  explanation:'Lời giải chung giải thích đầy đủ căn cứ lý luận và phạm vi áp dụng của đáp án.',
  optionExplanations:[
    'Đây là đáp án đúng vì phù hợp với nội dung trọng tâm trong bài giảng.',
    'Phương án này không đúng vì mô tả một khái niệm khác và không trả lời yêu cầu.',
    'Phương án này sai vì đảo ngược quan hệ được xác định trong nội dung đang xét.',
    'Phương án này không chính xác vì nhầm phạm vi của luận điểm được hỏi.'
  ],
  topic:'Cơ cấu xã hội', level:5, sourceReference:'Chương V, Bài 1', sourcePage:12
};

test('admin edits only question content and cannot change its identity or chapter', () => {
  const result = normalizeQuestionPatch(current, {
    stem: current.stem, options: current.options, correctIndex: current.correctIndex,
    explanation: current.explanation, optionExplanations: current.optionExplanations,
    topic: current.topic, level: current.level, sourceReference: current.sourceReference,
    sourcePage: current.sourcePage
  });
  assert.equal(result.stem, current.stem);
  assert.equal(result.correctIndex, 0);
});

test('admin edits reject missing explanations and duplicate options', () => {
  const editable = {
    stem: current.stem, options: current.options, correctIndex: current.correctIndex,
    explanation: current.explanation, optionExplanations: current.optionExplanations,
    topic: current.topic, level: current.level, sourceReference: current.sourceReference,
    sourcePage: current.sourcePage
  };
  assert.throws(() => normalizeQuestionPatch(current, { ...editable, optionExplanations:['A','B','C','D'] }), /giải thích riêng/);
  assert.throws(() => normalizeQuestionPatch(current, { ...editable, options:['same','same','other','last'] }), /4 phương án khác nhau/);
});

test('admin edits reject attempts to change identifiers and chapter ownership', () => {
  assert.throws(() => normalizeQuestionPatch(current, { id:'CH01-Q0001' }), /Không cho phép sửa trường/);
  assert.throws(() => normalizeQuestionPatch(current, { chapterId:1 }), /Không cho phép sửa trường/);
});