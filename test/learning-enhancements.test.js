'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const enhancements = require('../public/learning-enhancements');
const { enhanceV4IndexHtml } = require('../lib/v4-html-enhancer');

const projectRoot = path.resolve(__dirname, '..');
const assetDir = path.join(projectRoot, 'assets');
const bankParts = fs.readdirSync(assetDir).filter(name => /^v4\.zip\.b64\.\d{2}(?:[ab]\d?)?$/.test(name)).sort();
const bankZip = Buffer.from(bankParts.map(name => fs.readFileSync(path.join(assetDir, name), 'utf8').trim()).join(''), 'base64');
const expectedZipHash = '653f8d969faa94cb1efa7ff6a27262606b68f1318b87349501718403781c39ed';
function readZipEntry(buffer, wantedName) {
  const eocdSignature = Buffer.from([0x50, 0x4b, 0x05, 0x06]);
  const eocd = buffer.lastIndexOf(eocdSignature);
  if (eocd < 0) throw new Error('ZIP end-of-central-directory record not found.');
  const entries = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);
  for (let n = 0; n < entries; n++) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) throw new Error('Invalid ZIP central-directory entry.');
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLength);
    if (name === wantedName) {
      if (buffer.readUInt32LE(localOffset) !== 0x04034b50) throw new Error('Invalid ZIP local-file header.');
      const localNameLength = buffer.readUInt16LE(localOffset + 26);
      const localExtraLength = buffer.readUInt16LE(localOffset + 28);
      const dataStart = localOffset + 30 + localNameLength + localExtraLength;
      const compressed = buffer.subarray(dataStart, dataStart + compressedSize);
      if (method === 0) return compressed.toString('utf8');
      if (method === 8) return zlib.inflateRawSync(compressed).toString('utf8');
      throw new Error(`Unsupported ZIP compression method ${method}.`);
    }
    offset += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error(`ZIP entry not found: ${wantedName}`);
}

const originalIndex = readZipEntry(bankZip, 'CNXHKH_UTE_Offline_V4/index.html');
const originalQuestionJs = readZipEntry(bankZip, 'CNXHKH_UTE_Offline_V4/questions.js');

function extractBank(source) {
  const start = source.indexOf('[');
  assert.notEqual(start, -1, 'question bank array exists');
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
    } else {
      if (ch === '"') inString = true;
      else if (ch === '[') depth++;
      else if (ch === ']' && --depth === 0) return JSON.parse(source.slice(start, i + 1));
    }
  }
  throw new Error('Could not parse question bank.');
}

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const bank = extractBank(originalQuestionJs);
const bands = [[1, 4], [5, 8], [9, 12], [13, 16], [17, 20]];

test('original V4 question ZIP is intact and has 1,000 bank items', () => {
  assert.equal(crypto.createHash('sha256').update(bankZip).digest('hex'), expectedZipHash);
  assert.equal(bank.length, 1000);
});

test('33 curated question revisions preserve one correct answer and 4 balanced choices', () => {
  const copy = structuredClone(bank);
  const result = enhancements.applyOverrides(copy);
  assert.equal(result.changed, 33);
  for (const q of copy.filter(q => q.questionReview === 'curated-v1')) {
    assert.equal(q.options.length, 4, q.id);
    assert.equal(q.optionExplanations.length, 4, q.id);
    assert.ok(q.optionExplanations.every(x => typeof x === 'string' && x.length > 20), q.id);
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3, q.id);
  }
});


test('curated choices do not reveal the answer by unusually long correct-option text', () => {
  const copy = structuredClone(bank);
  enhancements.applyOverrides(copy);
  for (const q of copy.filter(q => q.questionReview === 'curated-v1')) {
    const lengths = q.options.map(option => option.length);
    const wrongAverage = lengths.reduce((sum, length, index) => sum + (index === q.correctIndex ? 0 : length), 0) / 3;
    assert.ok(lengths[q.correctIndex] / wrongAverage <= 1.5, `${q.id} has an overly long correct option`);
  }
});

test('every bank question can produce four non-empty option explanations', () => {
  const copy = structuredClone(bank);
  enhancements.applyOverrides(copy);
  for (const q of copy) {
    const html = enhancements.renderOptionAnalysis(q, q.correctIndex, copy);
    assert.equal((html.match(/option-analysis-row/g) || []).length, 4, q.id);
    assert.doesNotMatch(html, /<p><\/p>/, q.id);
  }
});

test('chapter practice draws random questions only from the selected chapter', () => {
  const copy = structuredClone(bank);
  enhancements.applyOverrides(copy);
  for (let chapter = 1; chapter <= 7; chapter++) {
    const selected = enhancements.sampleChapterQuestions(copy, chapter, 60, 'all', bands, seeded(chapter));
    assert.equal(selected.length, 60);
    assert.ok(selected.every(q => q.chapterId === chapter));
    assert.equal(new Set(selected.map(q => q.id)).size, selected.length);
  }
});

test('chapter practice respects exact question level and supports the whole chapter bank', () => {
  const selectedLevel = enhancements.sampleChapterQuestions(bank, 4, 1000, 'L3', bands, seeded(44));
  assert.ok(selectedLevel.length > 0);
  assert.ok(selectedLevel.every(q => q.chapterId === 4 && q.level === 3));
  const whole = enhancements.sampleChapterQuestions(bank, 4, 'all', 'all', bands, seeded(45));
  assert.equal(whole.length, bank.filter(q => q.chapterId === 4).length);
});

test('random practice obeys one or more selected chapters and defaults to all chapters', () => {
  const one = enhancements.sampleRandomQuestions(bank, [5], 90, 'all', bands, seeded(11));
  assert.equal(one.length, 90);
  assert.ok(one.every(q => q.chapterId === 5));
  const multi = enhancements.sampleRandomQuestions(bank, [4, 6], 40, 1, bands, seeded(12));
  assert.equal(multi.length, 40);
  assert.ok(multi.every(q => [4, 6].includes(q.chapterId) && q.level >= 5 && q.level <= 8));
  const all = enhancements.sampleRandomQuestions(bank, [], 100, 'all', bands, seeded(13));
  assert.equal(all.length, 100);
  assert.ok(new Set(all.map(q => q.chapterId)).size > 1);
});

test('random samples change across runs while remaining duplicate-free', () => {
  const first = enhancements.sampleChapterQuestions(bank, 6, 80, 'all', bands, seeded(101));
  const second = enhancements.sampleChapterQuestions(bank, 6, 80, 'all', bands, seeded(202));
  assert.notDeepEqual(first.map(q => q.id).sort(), second.map(q => q.id).sort());
  assert.equal(new Set(first.map(q => q.id)).size, 80);
});

test('mock exam is random, level-stratified, duplicate-free and strictly chapter-scoped', () => {
  const counts = [12, 10, 8, 6, 4];
  const one = enhancements.createExamSample(bank, [4, 5, 6], bands, counts, seeded(889));
  const two = enhancements.createExamSample(bank, [4, 5, 6], bands, counts, seeded(890));
  assert.equal(one.length, 40);
  assert.equal(new Set(one.map(q => q.id)).size, 40);
  assert.ok(one.every(q => [4, 5, 6].includes(q.chapterId)));
  assert.notDeepEqual(one.map(q => q.id).sort(), two.map(q => q.id).sort());
  for (let i = 0; i < bands.length; i++) {
    assert.equal(one.filter(q => q.level >= bands[i][0] && q.level <= bands[i][1]).length, counts[i]);
  }
});

test('mock exam without selected chapters can use the complete 7-chapter bank', () => {
  const qs = enhancements.createExamSample(bank, [], bands, [12, 10, 8, 6, 4], seeded(712));
  assert.equal(qs.length, 40);
  assert.ok(qs.every(q => q.chapterId >= 1 && q.chapterId <= 7));
});

test('mock exam reports insufficient level questions instead of silently crossing chapter scope', () => {
  assert.throws(
    () => enhancements.createExamSample(bank, [7], bands, [40, 0, 0, 0, 0], seeded(7)),
    /chỉ có|không thể tạo/i
  );
});

test('answer review displays all four options with separate explanations', () => {
  const copy = structuredClone(bank);
  enhancements.applyOverrides(copy);
  const q = copy.find(q => q.id === 'CH07-Q0008');
  const html = enhancements.renderOptionAnalysis(q, 0, copy, [3, 2, 1, 0]);
  assert.match(html, /Giải thích từng phương án/);
  assert.equal((html.match(/option-analysis-row/g) || []).length, 4);
  assert.match(html, /ĐÁP ÁN ĐÚNG/);
  assert.match(html, /BẠN CHỌN · SAI/);
  assert.match(html, /không trực tiếp nói đến quyền tự do lựa chọn/);
});

test('browser loader applies curated revisions before the V4 app reads the bank', () => {
  const context = {
    window: { CNXH_QUESTION_BANK: structuredClone(bank) },
    document: undefined,
    module: { exports: {} },
    exports: {}
  };
  vm.runInNewContext(fs.readFileSync(path.join(projectRoot, 'public', 'learning-enhancements.js'), 'utf8'), context);
  assert.equal(context.window.CNXHKHQuestionEnhancements.CURATED && Object.keys(context.window.CNXHKHQuestionEnhancements.CURATED).length, 33);
  const q = context.window.CNXH_QUESTION_BANK.find(q => q.id === 'CH07-Q0008');
  assert.equal(q.questionReview, 'curated-v1');
  assert.equal(q.stem.includes('không bị ép buộc'), true);
});

test('HTML enhancer inserts scripts before inline app code and patches all practice/review routes', () => {
  const enhanced = enhanceV4IndexHtml(originalIndex);
  assert.ok(enhanced.indexOf('<script src="questions.js"></script>') < enhanced.indexOf('<script src="/learning-enhancements.js"></script>'));
  assert.ok(enhanced.indexOf('<script src="/learning-enhancements.js"></script>') < enhanced.indexOf('const BANK=window.CNXH_QUESTION_BANK'));
  assert.match(enhanced, /sampleChapterQuestions\(BANK,ch,count,level,BAND\)/);
  assert.match(enhanced, /sampleRandomQuestions\(BANK,chs,count/);
  assert.match(enhanced, /api\.request\('\/api\/exams\/start'/);
  assert.match(enhanced, /state\.questions=session\.questions\.map/);
  assert.match(enhanced, /renderOptionAnalysis\(q,state\.feedback\.selected,BANK,order\)/);
  assert.match(enhanced, /renderOptionAnalysis\(q,r\.userAnswers\[q\.id\],BANK,q\._optionOrder\)/);
  assert.match(enhanced, /Toàn bộ ngân hàng chương/);
});
