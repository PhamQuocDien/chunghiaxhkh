'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const baseEnhancements = require('../public/learning-enhancements');
const chapterFiveRefinements = require('../public/chapter5-question-refinement');
const questionReviewRound1 = require('../public/ute-question-review-round1');
const qualityLayer = require('../public/learning-quality-layer');

function clone(value) { return JSON.parse(JSON.stringify(value)); }

function loadQuestionBank(appDir) {
  const questionsPath = path.join(appDir, 'questions.js');
  const source = fs.readFileSync(questionsPath, 'utf8');
  const sandboxWindow = Object.create(null);
  const context = vm.createContext({ window: sandboxWindow });
  vm.runInContext(source, context, { timeout: 3000, filename: 'questions.js' });
  if (!Array.isArray(sandboxWindow.CNXH_QUESTION_BANK)) {
    throw new Error('Tệp questions.js không tạo ra CNXH_QUESTION_BANK hợp lệ.');
  }
  const bank = clone(sandboxWindow.CNXH_QUESTION_BANK);
  if (bank.length !== 1000) throw new Error('Ngân hàng V4 phải có 1.000 câu; hiện có ' + bank.length + '.');
  const ids = new Set();
  for (const question of bank) {
    if (!question || typeof question !== 'object' || typeof question.id !== 'string' || ids.has(question.id)) {
      throw new Error('Ngân hàng V4 có câu hỏi không hợp lệ hoặc ID bị trùng.');
    }
    ids.add(question.id);
    if (!Number.isInteger(question.chapterId) || question.chapterId < 1 || question.chapterId > 7) {
      throw new Error('Câu hỏi ' + question.id + ' có chapterId không hợp lệ.');
    }
    if (!Array.isArray(question.options) || question.options.length !== 4 ||
        !Number.isInteger(question.correctIndex) || question.correctIndex < 0 || question.correctIndex > 3) {
      throw new Error('Câu hỏi ' + question.id + ' có cấu trúc đáp án không hợp lệ.');
    }
  }
  const baseResult = baseEnhancements.applyOverrides(bank);
  const chapterFiveResult = chapterFiveRefinements.apply(bank);
  const reviewRound1Result = questionReviewRound1.apply(bank);
  for (const question of bank) qualityLayer.ensureOptionExplanations(question, bank);
  return {
    bank,
    sha256: crypto.createHash('sha256').update(source).digest('hex'),
    baseCuratedCount: baseResult.changed,
    chapterFiveCuratedCount: chapterFiveResult.revisedCount,
    reviewRound1CuratedCount: reviewRound1Result.revisedCount,
    manuallyCuratedCount: baseResult.changed + chapterFiveResult.revisedCount + reviewRound1Result.revisedCount,
    count: bank.length
  };
}
module.exports = { loadQuestionBank, clone };