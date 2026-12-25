'use strict';
const EDITABLE_FIELDS = [
  'stem', 'options', 'correctIndex', 'explanation',
  'optionExplanations', 'topic', 'level', 'sourceReference', 'sourcePage'
];

function normalizeQuestionPatch(current, input) {
  if (!current || !input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Dữ liệu câu hỏi không hợp lệ.');
  const unknown = Object.keys(input).filter(key => !EDITABLE_FIELDS.includes(key));
  if (unknown.length) throw new Error('Không cho phép sửa trường: ' + unknown.join(', ') + '.');
  const next = { ...current };
  for (const field of EDITABLE_FIELDS) if (Object.prototype.hasOwnProperty.call(input, field)) next[field] = input[field];
  if (typeof next.stem !== 'string' || next.stem.trim().length < 15 || next.stem.length > 1600) throw new Error('Nội dung câu hỏi phải có 15–1.600 ký tự.');
  if (!Array.isArray(next.options) || next.options.length !== 4 ||
      next.options.some(value => typeof value !== 'string' || value.trim().length < 2 || value.length > 900) ||
      new Set(next.options.map(value => value.trim().toLocaleLowerCase('vi'))).size !== 4) {
    throw new Error('Câu hỏi phải có đúng 4 phương án khác nhau và không để trống.');
  }
  if (!Number.isInteger(next.correctIndex) || next.correctIndex < 0 || next.correctIndex > 3) throw new Error('Chỉ số đáp án đúng phải nằm trong khoảng 0–3.');
  if (typeof next.explanation !== 'string' || next.explanation.trim().length < 30 || next.explanation.length > 4000) throw new Error('Lời giải chung phải có 30–4.000 ký tự.');
  if (!Array.isArray(next.optionExplanations) || next.optionExplanations.length !== 4 ||
      next.optionExplanations.some(value => typeof value !== 'string' || value.trim().length < 20 || value.length > 2400)) {
    throw new Error('Cần có giải thích riêng tối thiểu 20 ký tự cho cả 4 phương án.');
  }
  if (!Number.isInteger(next.level) || next.level < 1 || next.level > 20) throw new Error('Level câu hỏi phải nằm trong khoảng 1–20.');
  if (typeof next.topic !== 'string' || !next.topic.trim() || next.topic.length > 180) throw new Error('Chủ đề câu hỏi không hợp lệ.');
  if (typeof next.sourceReference !== 'string' || !next.sourceReference.trim() || next.sourceReference.length > 160) throw new Error('Cần ghi rõ bài/chương nguồn của câu hỏi.');
  if (next.sourcePage !== null && next.sourcePage !== undefined &&
      (!Number.isInteger(next.sourcePage) || next.sourcePage < 1 || next.sourcePage > 2000)) throw new Error('Trang tài liệu phải là số nguyên dương.');
  return {
    stem: next.stem.trim(), options: next.options.map(value => value.trim()),
    correctIndex: next.correctIndex, explanation: next.explanation.trim(),
    optionExplanations: next.optionExplanations.map(value => value.trim()),
    topic: next.topic.trim(), level: next.level,
    sourceReference: next.sourceReference.trim(), sourcePage: next.sourcePage ?? null
  };
}
module.exports = { EDITABLE_FIELDS, normalizeQuestionPatch };