'use strict';
const EXAM_PCT = [
  [65,25,10,0,0], [50,30,20,0,0], [40,30,25,5,0], [30,30,30,10,0], [25,25,30,15,5],
  [20,20,30,20,10], [15,20,25,25,15], [10,15,25,30,20], [5,10,20,35,30], [0,5,15,35,45]
];
const BANDS = [[1,4],[5,8],[9,12],[13,16],[17,20]];

function bandCounts(level, total = 40) {
  const numericLevel = Number(level);
  if (!Number.isInteger(numericLevel) || numericLevel < 1 || numericLevel > 10) throw new Error('Level đề thi phải nằm trong khoảng 1–10.');
  const raw = EXAM_PCT[numericLevel - 1].map(value => value * total / 100);
  const counts = raw.map(Math.floor);
  let remaining = total - counts.reduce((sum, value) => sum + value, 0);
  const order = raw.map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (let i = 0; i < remaining; i++) counts[order[i].index]++;
  return counts;
}

function secureShuffle(items, randomInt) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function publicQuestion(snapshot, displayToOriginal) {
  return {
    id: snapshot.id, chapterId: snapshot.chapterId, chapter: snapshot.chapter,
    topic: snapshot.topic, level: snapshot.level, type: snapshot.type,
    stem: snapshot.stem,
    options: displayToOriginal.map(index => snapshot.options[index]),
    _optionOrder: [0,1,2,3]
  };
}

function createExamSession({
  sessionId, userId, level, chapters = [], bank, enhancements,
  now = new Date(), randomInt = max => require('node:crypto').randomInt(max),
  durationMs = 50 * 60 * 1000
}) {
  if (!sessionId || !userId) throw new Error('Thiếu thông tin định danh phiên thi.');
  const examLevel = Number(level);
  const counts = bandCounts(examLevel);
  const chapterIds = Array.isArray(chapters) && chapters.length ? [...new Set(chapters.map(Number))] : [1,2,3,4,5,6,7];
  if (chapterIds.some(ch => !Number.isInteger(ch) || ch < 1 || ch > 7)) throw new Error('Danh sách chương không hợp lệ.');
  const selected = enhancements.createExamSample(bank, chapterIds, BANDS, counts, () => randomInt(0x100000000) / 0x100000000);
  if (selected.length !== 40) throw new Error('Máy chủ không tạo đủ 40 câu cho đề thi.');
  const questionData = selected.map(sourceQuestion => {
    const snapshot = JSON.parse(JSON.stringify(sourceQuestion));
    const displayToOriginal = secureShuffle([0,1,2,3], randomInt);
    return { questionId: snapshot.id, snapshot, displayToOriginal };
  });
  const startedAt = new Date(now);
  const expiresAt = new Date(startedAt.getTime() + durationMs);
  return {
    _id: sessionId, userId, examLevel, chapterIds, status: 'in_progress',
    startedAt, expiresAt, questionData, answers: {}, createdAt: startedAt, updatedAt: startedAt
  };
}

function toPublicSession(session) {
  return {
    id: String(session._id), examLevel: session.examLevel, chapterIds: session.chapterIds,
    status: session.status, startedAt: session.startedAt, expiresAt: session.expiresAt,
    questions: session.questionData.map(entry => publicQuestion(entry.snapshot, entry.displayToOriginal))
  };
}

function formatDuration(milliseconds) {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function gradeExamSession(session, answers = {}, submittedAt = new Date(), auto = false) {
  if (!session || !Array.isArray(session.questionData) || session.questionData.length !== 40) throw new Error('Phiên thi không hợp lệ.');
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) throw new Error('Danh sách đáp án gửi lên không hợp lệ.');
  const allowedIds = new Set(session.questionData.map(item => item.questionId));
  const unknownIds = Object.keys(answers).filter(id => !allowedIds.has(id));
  if (unknownIds.length) throw new Error('Bài nộp chứa câu hỏi không thuộc đề thi.');
  for (const [id, value] of Object.entries(answers)) {
    if (!Number.isInteger(value) || value < 0 || value > 3) throw new Error('Đáp án của câu ' + id + ' không hợp lệ.');
  }
  const userAnswers = {};
  let correct = 0;
  const questions = session.questionData.map(entry => {
    const snapshot = entry.snapshot;
    const selected = Object.prototype.hasOwnProperty.call(answers, entry.questionId) ? answers[entry.questionId] : undefined;
    const displayCorrectIndex = entry.displayToOriginal.indexOf(snapshot.correctIndex);
    if (selected !== undefined) userAnswers[entry.questionId] = selected;
    if (selected === displayCorrectIndex) correct++;
    return {
      ...snapshot,
      options: entry.displayToOriginal.map(index => snapshot.options[index]),
      correctIndex: displayCorrectIndex,
      optionExplanations: entry.displayToOriginal.map(index => snapshot.optionExplanations?.[index] || ''),
      _optionOrder: [0,1,2,3]
    };
  });
  const submitted = new Date(submittedAt);
  const started = new Date(session.startedAt);
  return {
    mode: 'exam', sessionId: String(session._id), examLevel: session.examLevel,
    chapterIds: session.chapterIds, questions, userAnswers, correct, total: questions.length,
    durationLabel: formatDuration(submitted.getTime() - started.getTime()),
    startedAt: started, submittedAt: submitted, auto: Boolean(auto)
  };
}

module.exports = { EXAM_PCT, BANDS, bandCounts, createExamSession, toPublicSession, gradeExamSession };