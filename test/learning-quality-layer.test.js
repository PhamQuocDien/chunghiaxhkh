'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const base = require('../public/learning-enhancements');
const quality = require('../public/learning-quality-layer');
const { enhanceV4IndexHtml } = require('../lib/v4-html-enhancer');

const root = path.resolve(__dirname, '..');
const parts = fs.readdirSync(path.join(root, 'assets')).filter(name => /^v4\.zip\.b64\.\d{2}(?:[ab]\d?)?$/.test(name)).sort();
const archive = Buffer.from(parts.map(name => fs.readFileSync(path.join(root, 'assets', name), 'utf8').trim()).join(''), 'base64');

function readZipEntry(buffer, wantedName) {
  const end = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  assert.ok(end >= 0, 'V4 archive has a ZIP directory');
  const entries = buffer.readUInt16LE(end + 10);
  let offset = buffer.readUInt32LE(end + 16);
  for (let n = 0; n < entries; n++) {
    assert.equal(buffer.readUInt32LE(offset), 0x02014b50);
    const method = buffer.readUInt16LE(offset + 10);
    const size = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLength);
    if (name === wantedName) {
      assert.equal(buffer.readUInt32LE(localOffset), 0x04034b50);
      const localName = buffer.readUInt16LE(localOffset + 26);
      const localExtra = buffer.readUInt16LE(localOffset + 28);
      const start = localOffset + 30 + localName + localExtra;
      const payload = buffer.subarray(start, start + size);
      if (method === 0) return payload.toString('utf8');
      if (method === 8) return zlib.inflateRawSync(payload).toString('utf8');
      throw new Error('Unsupported ZIP method ' + method);
    }
    offset += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error('Missing ZIP entry: ' + wantedName);
}

const source = readZipEntry(archive, 'CNXHKH_UTE_Offline_V4/questions.js');
const originalIndex = readZipEntry(archive, 'CNXHKH_UTE_Offline_V4/index.html');
const start = source.indexOf('[');
let depth = 0, inString = false, escaped = false, end = -1;
for (let i = start; i < source.length; i++) {
  const ch = source[i];
  if (inString) {
    if (escaped) escaped = false;
    else if (ch === '\\') escaped = true;
    else if (ch === '"') inString = false;
  } else {
    if (ch === '"') inString = true;
    else if (ch === '[') depth++;
    else if (ch === ']' && --depth === 0) { end = i + 1; break; }
  }
}
const bank = JSON.parse(source.slice(start, end));
const bands = [[1, 4], [5, 8], [9, 12], [13, 16], [17, 20]];

function readyBank() {
  const copy = structuredClone(bank);
  base.applyOverrides(copy);
  quality.install(base);
  return copy;
}

test('quality audit covers all 1,000 questions and reports weak-option signals', () => {
  const report = quality.auditBank(bank);
  assert.equal(report.total, 1000);
  assert.equal(report.invalidCount, 0);
  assert.equal(report.duplicateStemGroups.length, 0);
  assert.ok(report.suspiciousDistractorCount >= 100);
  assert.ok(report.correctOptionLengthBiasCount >= 200);
});

test('all four options receive contextual explanations across all 1,000 questions', () => {
  const copy = readyBank();
  for (const question of copy) {
    const explanations = quality.ensureOptionExplanations(question, copy);
    assert.equal(explanations.length, 4, question.id);
    for (const explanation of explanations) assert.ok(explanation.length > 35, question.id);
  }
});

test('wrong-option explanations identify absolute wording and cross-domain confusion', () => {
  const copy = readyBank();
  const question = copy.find(item => item.id === 'CH01-Q0001');
  assert.match(quality.explainWrongOption(question, 0, copy), /tuyệt đối hóa/);
  assert.match(quality.explainWrongOption(question, 1, copy), /dân chủ và nhà nước/);
  assert.match(quality.explainWrongOption(question, 1, copy), /kinh tế và sản xuất/);
});

test('answer feedback preserves randomized A–D order and marks the selected wrong answer', () => {
  const copy = readyBank();
  const question = copy.find(item => item.id === 'CH07-Q0008');
  const html = base.renderOptionAnalysis(question, 0, copy, [3, 2, 1, 0]);
  assert.equal((html.match(/option-analysis-row/g) || []).length, 4);
  assert.match(html, /BẠN CHỌN · SAI/);
  assert.match(html, /ĐÁP ÁN ĐÚNG/);
  assert.match(html, /Giải thích từng phương án/);
});

test('the live V4 HTML loads the quality layer before inline application code', () => {
  const enhanced = enhanceV4IndexHtml(originalIndex);
  assert.ok(enhanced.indexOf('<script src="/learning-quality-layer.js"></script>') > enhanced.indexOf('<script src="/learning-enhancements.js"></script>'));
  assert.ok(enhanced.indexOf('<script src="/learning-quality-layer.js"></script>') < enhanced.indexOf('const BANK=window.CNXH_QUESTION_BANK'));
});

test('chapter practice and exam sampling remain chapter-scoped after installing explanations', () => {
  const copy = readyBank();
  const practice = base.sampleChapterQuestions(copy, 6, 60, 'all', bands);
  assert.equal(practice.length, 60);
  assert.ok(practice.every(question => question.chapterId === 6));
  const exam = base.createExamSample(copy, [4, 5, 6], bands, [12, 10, 8, 6, 4]);
  assert.equal(exam.length, 40);
  assert.ok(exam.every(question => [4, 5, 6].includes(question.chapterId)));
});

test('option explanations display the question source reference and page', () => {
  const copy = readyBank();
  const question = copy.find(item => item.id === 'CH01-Q0001');
  const html = base.renderOptionAnalysis(question, question.correctIndex, copy);
  assert.match(html, /Nguồn đối chiếu:/);
  assert.match(html, /Chương I, Bài 1/);
  assert.match(html, /trang 8/);
});

test('potentially multiple-correct options are shown as review flags, not confidently marked wrong', () => {
  const copy = readyBank();
  const question = copy.find(item => item.id === 'CH06-Q0034');
  const flags = quality.findQuestionQualityFlags(question);
  assert.ok(flags.some(flag => flag.type === 'possible-multiple-correct' && flag.optionIndex === 1));
  const html = base.renderOptionAnalysis(question, 1, copy);
  assert.match(html, /CẦN RÀ SOÁT/);
  assert.match(html, /Rà soát chất lượng câu hỏi/);
  assert.match(html, /một trong ba nguồn gốc/);
});

test('alliance distractors explain the exact missing and extra member rather than generic mismatch', () => {
  const copy = readyBank();
  const question = copy.find(item => item.id === 'CH05-Q0010');
  const explanation = quality.explainWrongOption(question, 0, copy);
  assert.match(explanation, /thiếu/);
  assert.match(explanation, /đưa thêm/);
  assert.match(explanation, /giai cấp công nhân/);
  assert.match(explanation, /giai cấp nông dân/);
});

test('the quality audit reports flagged multiple-correct risk with a question ID', () => {
  const report = quality.auditBank(bank);
  assert.ok(report.possibleMultipleCorrectCount >= 1);
  assert.ok(report.possibleMultipleCorrect.some(item => item.id === 'CH06-Q0034'));
});

test('old generated context explanations are rebuilt while manual curated explanations are preserved', () => {
  const copy = readyBank();
  const generated = copy.find(item => item.id === 'CH01-Q0001');
  generated.optionExplanationVersion = 'context-v1';
  generated.optionExplanations = ['old generic', 'old generic', 'old generic', 'old generic'];
  quality.ensureOptionExplanations(generated, copy);
  assert.equal(generated.optionExplanationVersion, 'ute-grounded-v2');
  assert.ok(generated.optionExplanations.every(value => !value.startsWith('old generic')));
  const curated = copy.find(item => item.id === 'CH07-Q0008');
  const original = [...curated.optionExplanations];
  quality.ensureOptionExplanations(curated, copy);
  assert.deepEqual(curated.optionExplanations, original);
});
