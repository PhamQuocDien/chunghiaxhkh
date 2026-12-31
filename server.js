'use strict';

const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const AdmZip = require('adm-zip');
const { MongoClient, ObjectId } = require('mongodb');
const { validateRegistration, normalizeIdentity } = require('./lib/auth-validation');
const { enhanceV4IndexHtml } = require('./lib/v4-html-enhancer');
const { loadQuestionBank } = require('./lib/bank-loader');
const { createExamSession, toPublicSession, gradeExamSession } = require('./lib/exam-service');
const { normalizeQuestionPatch } = require('./lib/admin-bank');
const questionEnhancements = require('./public/learning-enhancements');
const questionQuality = require('./public/learning-quality-layer');

const PORT = Number(process.env.PORT || 10000);
const DB_NAME = process.env.MONGODB_DB || 'cnxhkh_ute_v4';
const JWT_SECRET = process.env.JWT_SECRET;
const LEARNHUB_INTERNAL_SECRET = process.env.LEARNHUB_INTERNAL_SECRET || '';
const CNXH_INTERNAL_BYPASS_SECRET = process.env.CNXH_INTERNAL_BYPASS_SECRET || '';
const MONGODB_URI = process.env.MONGODB_URI;
const ROOT = __dirname;
const ASSET_DIR = path.join(ROOT, 'assets');
const RUNTIME_DIR = path.join(os.tmpdir(), 'cnxhkh-ute-v4');
const APP_DIR = path.join(RUNTIME_DIR, 'CNXHKH_UTE_Offline_V4');

if (!JWT_SECRET || JWT_SECRET.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters.');
if (!MONGODB_URI) throw new Error('MONGODB_URI is required.');

function restoreOriginalV4() {
  const names = fs.readdirSync(ASSET_DIR)
    .filter((name) => /^v4\.zip\.b64\.\d{2}(?:[ab]\d?)?$/.test(name))
    .sort();
  if (!names.length) throw new Error('Original V4 archive parts are missing.');
  const encoded = names.map((name) => fs.readFileSync(path.join(ASSET_DIR, name), 'utf8').trim()).join('');
  const archive = Buffer.from(encoded, 'base64');
  const expectedHash = '653f8d969faa94cb1efa7ff6a27262606b68f1318b87349501718403781c39ed';
  if (archive.length !== 162812) throw new Error(`V4 archive length mismatch: ${archive.length}`);
  const actualHash = crypto.createHash('sha256').update(archive).digest('hex');
  if (actualHash !== expectedHash) throw new Error('Original V4 archive SHA-256 verification failed.');

  fs.rmSync(RUNTIME_DIR, { recursive: true, force: true });
  fs.mkdirSync(RUNTIME_DIR, { recursive: true });
  const zip = new AdmZip(archive);
  const expectedPrefix = 'CNXHKH_UTE_Offline_V4/';
  const entries = zip.getEntries();
  for (const entry of entries) {
    if (entry.isDirectory) continue;
    const normalized = entry.entryName;
    if (!normalized.startsWith(expectedPrefix) || normalized.split('/').includes('..')) {
      throw new Error(`Unexpected path in original V4 archive: ${entry.entryName}`);
    }
    const destination = path.join(RUNTIME_DIR, normalized);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, entry.getData());
  }

  for (const name of ['index.html', 'questions.js', 'bank-manifest.json', 'validation-report.json', 'README.txt', 'START.bat']) {
    const file = path.join(APP_DIR, name);
    if (!fs.existsSync(file) || fs.statSync(file).size === 0) throw new Error(`Missing original V4 file: ${name}`);
  }
  console.log(`Verified and restored original V4 archive (${archive.length} bytes, ${entries.length} entries, SHA-256 ${actualHash}).`);
}

restoreOriginalV4();

const loadedQuestionBank = loadQuestionBank(APP_DIR);
const questionBank = loadedQuestionBank.bank;
const questionById = new Map(questionBank.map(question => [question.id, question]));
const configuredAdminEmails = () => new Set(
  String(process.env.ADMIN_EMAILS || '').split(',').map(value => value.trim().toLowerCase()).filter(Boolean)
);


const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(express.json({ limit: '2mb' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false }));

const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
let users;
let learning;
let examSessions;
let examAttempts;
let bankOverrides;
let questionRevisions;
let adminAuditLogs;
let learnHubProCodes;
let learnHubProEntitlements;
let learnHubCourseAccess;
let dbReady = false;

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function safeUser(user) {
  return {
    id: String(user._id),
    username: user.username,
    email: user.email,
    displayName: user.displayName,
    createdAt: user.createdAt,
    role: user.role || 'student',
    subscription: user.subscription || { plan: 'free', status: 'active' }
  };
}

function issueToken(user) {
  return jwt.sign({ sub: String(user._id) }, JWT_SECRET, { expiresIn: '14d', issuer: 'cnxhkh-ute-v4' });
}

async function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = await new Promise((resolve, reject) => {
    crypto.pbkdf2(password, salt, 210000, 64, 'sha512', (error, key) => error ? reject(error) : resolve(key));
  });
  return { salt, hash: derived.toString('hex') };
}

async function verifyPassword(password, salt, expectedHash) {
  const result = await hashPassword(password, salt);
  const actual = Buffer.from(result.hash, 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

async function requireAdmin(req, res, next) {
  try {
    const user = await users.findOne({ _id: req.userId }, { projection: { role: 1, email: 1 } });
    if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Bạn không có quyền quản trị ngân hàng câu hỏi.' });
    req.adminUser = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

function requireLearnHubInternal(req, res, next) {
  const supplied = req.headers['x-learnhub-internal'] || '';
  const alternate = req.headers['x-learnhub-vercel-internal'] || '';

  const matches = (candidate, expected) => {
    if (!expected || typeof candidate !== 'string') return false;
    const a = Buffer.from(candidate);
    const b = Buffer.from(expected);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  };

  // Keep the original shared-secret path and accept a second server-only
  // credential for the LearnHub Vercel project integration.
  const primaryMatch = matches(supplied, LEARNHUB_INTERNAL_SECRET);
  const alternateMatch = matches(alternate, CNXH_INTERNAL_BYPASS_SECRET);
  if (primaryMatch || alternateMatch) return next();

  console.warn('LearnHub internal auth rejected:', {
    primaryConfigured: Boolean(LEARNHUB_INTERNAL_SECRET),
    primaryExpectedLength: LEARNHUB_INTERNAL_SECRET.length,
    primarySuppliedLength: typeof supplied === 'string' ? supplied.length : 0,
    alternateConfigured: Boolean(CNXH_INTERNAL_BYPASS_SECRET),
    alternateSupplied: Boolean(alternate)
  });

  if (!LEARNHUB_INTERNAL_SECRET && !CNXH_INTERNAL_BYPASS_SECRET) {
    return res.status(503).json({ error: 'LearnHub internal integration is not configured.' });
  }
  return res.status(401).json({ error: 'Unauthorized internal request.' });
}

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ error: 'Vui lòng đăng nhập.' });
  try {
    const payload = jwt.verify(token, JWT_SECRET, { issuer: 'cnxhkh-ute-v4' });
    if (!ObjectId.isValid(payload.sub)) return res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ.' });
    req.userId = new ObjectId(payload.sub);
    next();
  } catch {
    return res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' });
  }
}

app.get('/api/health', (req, res) => res.status(dbReady ? 200 : 503).json({
  status: dbReady ? 'ok' : 'starting',
  service: 'cnxhkh-ute-v4',
  database: dbReady ? 'connected' : 'disconnected',
  offlineBank: 'verified',
  questionCount: loadedQuestionBank.count,
  questionBankSha256: loadedQuestionBank.sha256
}));

// Private LearnHub integration endpoints. The shared secret is never exposed to browsers.
app.post('/api/internal/learnhub/pro-codes', requireLearnHubInternal, asyncRoute(async (req, res) => {
  const codeHash = String(req.body?.codeHash || '').toLowerCase();
  const maxUses = Number(req.body?.maxUses);
  const expiresAt = req.body?.expiresAt ? new Date(req.body.expiresAt) : null;
  const label = String(req.body?.label || '').trim().slice(0, 120);
  if (!/^[a-f0-9]{64}$/.test(codeHash)) return res.status(400).json({ error: 'Mã code không hợp lệ.' });
  if (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > 10000) {
    return res.status(400).json({ error: 'Số lượt dùng phải từ 1 đến 10.000.' });
  }
  if (expiresAt && Number.isNaN(expiresAt.getTime())) return res.status(400).json({ error: 'Ngày hết hạn không hợp lệ.' });
  const now = new Date();
  try {
    await learnHubProCodes.insertOne({
      codeHash,
      codeLast4: String(req.body?.codeLast4 || '').slice(-4),
      label,
      maxUses,
      usedCount: 0,
      redeemedEmails: [],
      active: true,
      createdBy: 'LearnHub Admin',
      createdAt: now,
      expiresAt
    });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'Mã code đã tồn tại, hãy tạo mã khác.' });
    throw error;
  }
  return res.status(201).json({ created: true, codeLast4: String(req.body?.codeLast4 || '').slice(-4), maxUses, usedCount: 0, expiresAt });
}));

app.get('/api/internal/learnhub/pro-codes', requireLearnHubInternal, asyncRoute(async (_req, res) => {
  const rows = await learnHubProCodes.find({}, {
    projection: { codeHash: 0, redeemedEmails: 0 }
  }).sort({ createdAt: -1 }).limit(200).toArray();
  return res.json({ codes: rows.map(row => ({
    id: String(row._id),
    codeLast4: row.codeLast4 || '',
    label: row.label || '',
    maxUses: row.maxUses,
    usedCount: row.usedCount || 0,
    active: row.active !== false,
    createdAt: row.createdAt,
    expiresAt: row.expiresAt || null
  })) });
}));

app.post('/api/internal/learnhub/redeem', requireLearnHubInternal, asyncRoute(async (req, res) => {
  const codeHash = String(req.body?.codeHash || '').toLowerCase();
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(codeHash) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Mã code hoặc email không hợp lệ.' });
  }
  const now = new Date();
  const code = await learnHubProCodes.findOne({ codeHash });
  if (!code || code.active === false) return res.status(404).json({ error: 'Mã Pro không tồn tại hoặc đã bị vô hiệu hóa.' });
  if (code.expiresAt && code.expiresAt <= now) return res.status(410).json({ error: 'Mã Pro đã hết hạn.' });
  if ((code.usedCount || 0) >= code.maxUses) return res.status(410).json({ error: 'Mã Pro đã dùng hết lượt.' });
  if ((code.redeemedEmails || []).includes(email)) return res.status(409).json({ error: 'Tài khoản này đã sử dụng mã Pro.' });

  const updated = await learnHubProCodes.updateOne(
    {
      _id: code._id,
      active: { $ne: false },
      usedCount: { $lt: code.maxUses },
      redeemedEmails: { $ne: email },
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }]
    },
    { $inc: { usedCount: 1 }, $addToSet: { redeemedEmails: email } }
  );
  if (updated.modifiedCount !== 1) {
    return res.status(409).json({ error: 'Mã vừa được dùng hết lượt hoặc tài khoản đã sử dụng mã này.' });
  }

  const entitlement = {
    email,
    plan: 'pro',
    status: 'active',
    source: 'redeem-code',
    codeLast4: code.codeLast4 || '',
    updatedAt: now
  };
  await learnHubProEntitlements.updateOne(
    { email },
    { $set: entitlement, $setOnInsert: { createdAt: now } },
    { upsert: true }
  );
  await users.updateOne(
    { email },
    { $set: { subscription: entitlement, updatedAt: now } }
  );
  return res.json({ redeemed: true, entitlement: { plan: 'pro', status: 'active', email, codeLast4: entitlement.codeLast4, updatedAt: now } });
}));

app.get('/api/internal/learnhub/pro-status', requireLearnHubInternal, asyncRoute(async (req, res) => {
  const email = String(req.query?.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Email không hợp lệ.' });
  const record = await learnHubProEntitlements.findOne({ email });
  return res.json({ entitlement: record ? {
    plan: record.plan, status: record.status, expiresAt: record.expiresAt || null,
    source: record.source, codeLast4: record.codeLast4 || '', updatedAt: record.updatedAt
  } : { plan: 'free', status: 'active', expiresAt: null } });
}));

app.get('/api/internal/learnhub/course-access', requireLearnHubInternal, asyncRoute(async (_req, res) => {
  const record = await learnHubCourseAccess.findOne({ _id: 'global' });
  const defaults = {
    cnxhkh: { locked: false },
    tthcm: { locked: false },
    mangmaytinh: { locked: false },
    ktmt: { locked: false }
  };
  const courses = { ...defaults, ...(record?.courses || {}) };
  return res.json({ courses, updatedAt: record?.updatedAt || null, updatedBy: record?.updatedBy || null });
}));

app.post('/api/internal/learnhub/course-access', requireLearnHubInternal, asyncRoute(async (req, res) => {
  const input = req.body?.courses;
  const keys = ['cnxhkh', 'tthcm', 'mangmaytinh', 'ktmt'];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return res.status(400).json({ error: 'Thiết lập khóa học không hợp lệ.' });
  }
  const courses = {};
  for (const key of keys) {
    if (!input[key] || typeof input[key].locked !== 'boolean') {
      return res.status(400).json({ error: 'Thiếu trạng thái khóa hợp lệ cho học phần: ' + key });
    }
    courses[key] = { locked: input[key].locked };
  }
  const updatedAt = new Date();
  const updatedBy = String(req.body?.updatedBy || 'LearnHub Admin').slice(0, 100);
  await learnHubCourseAccess.updateOne(
    { _id: 'global' },
    { $set: { courses, updatedAt, updatedBy }, $setOnInsert: { createdAt: updatedAt } },
    { upsert: true }
  );
  return res.json({ saved: true, courses, updatedAt, updatedBy });
}));

app.post('/api/internal/learnhub/account', requireLearnHubInternal, asyncRoute(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const displayName = String(req.body?.displayName || '').trim().slice(0, 80);
  const username = String(req.body?.username || '').trim().toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const createIfMissing = req.body?.createIfMissing === true;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    return res.status(400).json({ error: 'Email không hợp lệ.' });
  }
  if (password.length < 8 || password.length > 128) {
    return res.status(400).json({ error: 'Mật khẩu phải có từ 8 đến 128 ký tự.' });
  }
  let user = await users.findOne({ email });
  if (user) {
    if (!(await verifyPassword(password, user.salt, user.hash))) {
      return res.status(401).json({ error: 'Mật khẩu tài khoản CNXHKH không khớp. Hãy kiểm tra tài khoản hiện có.' });
    }
    await users.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date(), updatedAt: new Date() } });
    return res.json({ token: issueToken(user), user: safeUser(user), created: false });
  }
  if (!createIfMissing) return res.status(404).json({ error: 'Tài khoản CNXHKH chưa tồn tại.' });
  if (displayName.length < 2 || !/^[a-z0-9._-]{3,30}$/.test(username)) {
    return res.status(400).json({ error: 'Tên hiển thị hoặc tên đăng nhập không hợp lệ.' });
  }
  const duplicateUsername = await users.findOne({ username });
  if (duplicateUsername) return res.status(409).json({ error: 'Tên đăng nhập CNXHKH đã được sử dụng.' });
  const passwordData = await hashPassword(password);
  try {
    const result = await users.insertOne({
      displayName, username, email, ...passwordData,
      role: 'student',
      subscription: { plan: 'free', status: 'active' },
      createdAt: new Date(), updatedAt: new Date()
    });
    user = await users.findOne({ _id: result.insertedId });
    return res.status(201).json({ token: issueToken(user), user: safeUser(user), created: true });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'Email hoặc tên đăng nhập CNXHKH đã được sử dụng.' });
    throw error;
  }
}));

app.post('/api/auth/register', asyncRoute(async (req, res) => {
  const validation = validateRegistration(req.body);
  if (validation.error) return res.status(400).json({ error: validation.error });
  const { displayName, username, email, password } = validation.data;

  const passwordData = await hashPassword(password);
  try {
    const result = await users.insertOne({
      displayName, username, email, ...passwordData,
      role: configuredAdminEmails().has(email) ? 'admin' : 'student',
      subscription: { plan: 'free', status: 'active' },
      createdAt: new Date(), updatedAt: new Date()
    });
    const user = await users.findOne({ _id: result.insertedId });
    return res.status(201).json({ token: issueToken(user), user: safeUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      const duplicateField = Object.keys(error.keyPattern || {})[0];
      const message = duplicateField === 'email'
        ? 'Email này đã được sử dụng.'
        : duplicateField === 'username'
          ? 'Tên đăng nhập này đã được sử dụng.'
          : 'Email hoặc tên đăng nhập đã được sử dụng.';
      return res.status(409).json({ error: message });
    }
    throw error;
  }
}));

app.post('/api/auth/login', asyncRoute(async (req, res) => {
  const identity = normalizeIdentity(req.body.identity);
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!identity || !password || password.length > 128) {
    return res.status(400).json({ error: 'Nhập email/tên đăng nhập và mật khẩu hợp lệ.' });
  }
  const user = await users.findOne({ $or: [{ email: identity }, { username: identity }] });
  if (!user || !(await verifyPassword(password, user.salt, user.hash))) {
    return res.status(401).json({ error: 'Email/tên đăng nhập hoặc mật khẩu không chính xác.' });
  }
  const roleUpdate = configuredAdminEmails().has(user.email) ? 'admin' : (user.role || 'student');
  await users.updateOne({ _id: user._id }, { $set: { role: roleUpdate, lastLoginAt: new Date(), updatedAt: new Date() } });
  user.role = roleUpdate;
  return res.json({ token: issueToken(user), user: safeUser(user) });
}));

app.get('/api/auth/me', authenticate, asyncRoute(async (req, res) => {
  const user = await users.findOne({ _id: req.userId }, { projection: { hash: 0, salt: 0 } });
  if (!user) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
  res.json({ user: safeUser(user) });
}));

app.post('/api/exams/start', authenticate, asyncRoute(async (req, res) => {
  const sessionId = crypto.randomUUID();
  let session;
  try {
    session = createExamSession({
      sessionId,
      userId: req.userId,
      level: req.body.level,
      chapters: Array.isArray(req.body.chapters) ? req.body.chapters : [],
      bank: questionBank,
      enhancements: questionEnhancements,
      now: new Date(),
      randomInt: max => crypto.randomInt(max)
    });
  } catch (error) {
    return res.status(400).json({ error: error.message || 'Không thể tạo đề thi.' });
  }
  await examSessions.insertOne(session);
  return res.status(201).json({ session: toPublicSession(session) });
}));

app.get('/api/exams/history', authenticate, asyncRoute(async (req, res) => {
  const records = await examAttempts.find({ userId: req.userId })
    .sort({ submittedAt: -1 }).limit(100).toArray();
  return res.json({ attempts: records.map(record => ({
    sessionId: record.sessionId, examLevel: record.examLevel,
    chapterIds: record.chapterIds, correct: record.correct, total: record.total,
    score: record.score, submittedAt: record.submittedAt,
    durationLabel: record.durationLabel, auto: record.auto
  })) });
}));

app.get('/api/exams/:sessionId', authenticate, asyncRoute(async (req, res) => {
  const session = await examSessions.findOne({ _id: req.params.sessionId, userId: req.userId });
  if (!session) return res.status(404).json({ error: 'Không tìm thấy phiên thi.' });
  if (session.status === 'submitted' && session.result) {
    return res.json({ status: 'submitted', result: session.result });
  }
  if (session.status !== 'in_progress') return res.status(410).json({ error: 'Phiên thi này không còn hoạt động.' });
  return res.json({
    status: session.status,
    session: { ...toPublicSession(session), answers: session.answers || {} }
  });
}));

app.put('/api/exams/:sessionId/answers/:questionId', authenticate, asyncRoute(async (req, res) => {
  const selectedOption = req.body.selectedOption;
  if (!Number.isInteger(selectedOption) || selectedOption < 0 || selectedOption > 3) {
    return res.status(400).json({ error: 'Lựa chọn đáp án không hợp lệ.' });
  }
  const now = new Date();
  const filter = {
    _id: req.params.sessionId,
    userId: req.userId,
    status: 'in_progress',
    expiresAt: { $gt: now },
    'questionData.questionId': req.params.questionId
  };
  const field = 'answers.' + req.params.questionId;
  const result = await examSessions.updateOne(filter, {
    $set: { [field]: selectedOption, updatedAt: now }
  });
  if (result.matchedCount !== 1) {
    const session = await examSessions.findOne({ _id: req.params.sessionId, userId: req.userId }, { projection: { status: 1, expiresAt: 1 } });
    if (!session) return res.status(404).json({ error: 'Không tìm thấy phiên thi hoặc câu hỏi.' });
    if (session.status !== 'in_progress') return res.status(409).json({ error: 'Bài thi đã được nộp.' });
    return res.status(410).json({ error: 'Đã hết thời gian. Máy chủ không nhận thêm đáp án.' });
  }
  return res.json({ saved: true, savedAt: now });
}));

app.post('/api/exams/:sessionId/submit', authenticate, asyncRoute(async (req, res) => {
  const session = await examSessions.findOne({ _id: req.params.sessionId, userId: req.userId });
  if (!session) return res.status(404).json({ error: 'Không tìm thấy phiên thi.' });
  if (session.status === 'submitted' && session.result) return res.json({ result: session.result, alreadySubmitted: true });
  if (session.status !== 'in_progress') return res.status(409).json({ error: 'Phiên thi đã đóng.' });

  const now = new Date();
  const deadline = new Date(session.expiresAt);
  const isExpired = now >= deadline;
  let result;
  try {
    result = gradeExamSession(session, session.answers || {}, isExpired ? deadline : now, isExpired || req.body.auto === true);
  } catch (error) {
    return res.status(400).json({ error: error.message || 'Không thể chấm bài thi.' });
  }

  const updated = await examSessions.updateOne(
    { _id: session._id, userId: req.userId, status: 'in_progress' },
    { $set: { status: 'submitted', submittedAt: now, result, updatedAt: now } }
  );
  if (updated.matchedCount !== 1) {
    const latest = await examSessions.findOne({ _id: session._id, userId: req.userId });
    if (latest?.result) return res.json({ result: latest.result, alreadySubmitted: true });
    return res.status(409).json({ error: 'Phiên thi đã được nộp ở một thiết bị khác.' });
  }

  await examAttempts.updateOne(
    { sessionId: String(session._id) },
    { $setOnInsert: {
      sessionId: String(session._id), userId: req.userId, examLevel: result.examLevel,
      chapterIds: result.chapterIds, correct: result.correct, total: result.total,
      score: 10 * result.correct / result.total, startedAt: result.startedAt,
      submittedAt: result.submittedAt, durationLabel: result.durationLabel,
      auto: result.auto, questionIds: result.questions.map(question => question.id)
    } },
    { upsert: true }
  );
  return res.json({ result });
}));

app.get('/api/admin/question-quality', authenticate, requireAdmin, asyncRoute(async (req, res) => {
  const report = questionQuality.auditBank(questionBank);
  const suspicious = new Map(report.suspiciousDistractors.map(item => [item.id, item.weakDistractors]));
  const lengthBias = new Set(report.correctOptionLengthBiasIds);
  const ambiguous = new Map(report.possibleMultipleCorrect.map(item => [item.id, item.message]));
  const rows = questionBank.map(question => {
    const reasons = [];
    if (suspicious.has(question.id)) reasons.push({code:'weak-distractor-signal',label:'Có phương án nhiễu dễ loại'});
    if (lengthBias.has(question.id)) reasons.push({code:'correct-answer-length',label:'Đáp án đúng dài nổi bật'});
    if (!Number.isInteger(question.sourcePage) || question.sourcePage < 1) reasons.push({code:'missing-source-page',label:'Chưa có số trang nguồn'});
    if (ambiguous.has(question.id)) reasons.push({code:'possible-multiple-correct',label:'Có nguy cơ nhiều phương án cùng đúng'});
    if (!reasons.length) return null;
    const reviewed=String(question.reviewStatus||'').startsWith('manual-curated')||question.reviewStatus==='admin-reviewed';
    const priority=(ambiguous.has(question.id)?10:0)+(suspicious.has(question.id)?3:0)+(lengthBias.has(question.id)?2:0)+(!Number.isInteger(question.sourcePage)?1:0);
    return {id:question.id,chapterId:question.chapterId,chapter:question.chapter,topic:question.topic,level:question.level,stem:question.stem,correctOption:question.options[question.correctIndex],sourceReference:question.sourceReference||null,sourcePage:question.sourcePage||null,reviewStatus:question.reviewStatus||'unreviewed',manuallyReviewed:reviewed,reasons,priority};
  }).filter(Boolean);
  const pending=rows.filter(row=>!row.manuallyReviewed).sort((a,b)=>b.priority-a.priority||a.chapterId-b.chapterId);
  const limit=Math.max(1,Math.min(100,Number(req.query.limit)||50)),page=Math.max(1,Number(req.query.page)||1);
  return res.json({summary:{total:questionBank.length,manuallyReviewed:questionBank.filter(q=>String(q.reviewStatus||'').startsWith('manual-curated')||q.reviewStatus==='admin-reviewed').length,pendingCandidates:pending.length,weakDistractorQuestions:report.suspiciousDistractorCount,correctOptionLengthBiasQuestions:report.correctOptionLengthBiasCount,missingSourcePageQuestions:questionBank.filter(q=>!Number.isInteger(q.sourcePage)||q.sourcePage<1).length,possibleMultipleCorrectQuestions:report.possibleMultipleCorrectCount},total:pending.length,page,limit,items:pending.slice((page-1)*limit,page*limit)});
}));

app.get('/api/admin/questions', authenticate, requireAdmin, asyncRoute(async (req, res) => {
const chapter = req.query.chapter ? Number(req.query.chapter) : null;
    const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 40));
    const page = Math.max(1, Number(req.query.page) || 1);
    const query = String(req.query.q || '').trim().toLocaleLowerCase('vi');
    const report = questionQuality.auditBank(questionBank);
    const weakIds = new Set(report.suspiciousDistractors.map(item => item.id));
    const lengthIds = new Set(report.correctOptionLengthBiasIds);
    let rows = questionBank.filter(question => {
      if (chapter && question.chapterId !== chapter) return false;
      if (query && !(question.stem + ' ' + question.topic + ' ' + question.id).toLocaleLowerCase('vi').includes(query)) return false;
      const status = String(req.query.status || 'all');
      if (status === 'flagged' && !weakIds.has(question.id) && !lengthIds.has(question.id)) return false;
      if (status === 'reviewed' && question.reviewStatus !== 'admin-reviewed') return false;
      if (status === 'unreviewed' && question.reviewStatus === 'admin-reviewed') return false;
      return true;
    });
    const total = rows.length;
    rows = rows.slice((page - 1) * limit, page * limit).map(question => ({
      ...question,
      qualityFlags: {
        suspiciousDistractor: weakIds.has(question.id),
        correctOptionLengthBias: lengthIds.has(question.id)
      }
    }));
    return res.json({ items: rows, total, page, limit, qualitySignals: {
      suspiciousDistractorQuestions: report.suspiciousDistractorCount,
      correctOptionLengthBiasQuestions: report.correctOptionLengthBiasCount
    } });
}));

app.get('/api/admin/questions/:questionId/revisions', authenticate, requireAdmin, asyncRoute(async (req, res) => {
    const rows = await questionRevisions.find({ questionId: req.params.questionId })
      .sort({ revision: -1 }).limit(100).toArray();
    res.json({ revisions: rows });
}));

app.patch('/api/admin/questions/:questionId', authenticate, requireAdmin, asyncRoute(async (req, res) => {
    const currentQuestion = questionById.get(req.params.questionId);
    if (!currentQuestion) return res.status(404).json({ error: 'Không tìm thấy câu hỏi.' });
    let data;
    try {
      const { note, ...patchInput } = req.body || {};
      data = normalizeQuestionPatch(currentQuestion, patchInput);
    } catch (error) {
      return res.status(400).json({ error: error.message });
    }
    const currentOverride = await bankOverrides.findOne({ questionId: req.params.questionId });
    const revision = Number(currentOverride?.revision || 0) + 1;
    const now = new Date();
    const record = {
      questionId: req.params.questionId, revision, data, status: 'published',
      updatedBy: req.userId, editNote: String(req.body.note || '').slice(0, 500),
      updatedAt: now
    };
    await bankOverrides.updateOne(
      { questionId: req.params.questionId },
      { $set: record },
      { upsert: true }
    );
    await questionRevisions.insertOne({
      ...record,
      before: currentOverride?.data || null,
      action: currentOverride ? 'updated' : 'created'
    });
    await adminAuditLogs.insertOne({
      actorId: req.userId, action: currentOverride ? 'question.updated' : 'question.created',
      targetId: req.params.questionId, revision, createdAt: now
    });
    Object.assign(currentQuestion, data, { reviewStatus: 'admin-reviewed', questionReview: 'admin-reviewed' });
    questionQuality.ensureOptionExplanations(currentQuestion, questionBank);
    return res.json({ saved: true, question: currentQuestion, revision });
}));

app.post('/api/admin/questions/:questionId/revisions/:revision/restore', authenticate, requireAdmin, asyncRoute(async (req, res) => {
    const currentQuestion = questionById.get(req.params.questionId);
    if (!currentQuestion) return res.status(404).json({ error: 'Không tìm thấy câu hỏi.' });
    const previous = await questionRevisions.findOne({
      questionId: req.params.questionId, revision: Number(req.params.revision)
    });
    if (!previous?.after && !previous?.data) return res.status(404).json({ error: 'Không tìm thấy phiên bản cần khôi phục.' });
    const data = previous.after || previous.data;
    const currentOverride = await bankOverrides.findOne({ questionId: req.params.questionId });
    const revision = Number(currentOverride?.revision || 0) + 1;
    const now = new Date();
    const record = {
      questionId: req.params.questionId, revision, data, status: 'published',
      updatedBy: req.userId, editNote: 'Khôi phục từ phiên bản ' + req.params.revision,
      updatedAt: now
    };
    await bankOverrides.updateOne({ questionId: req.params.questionId }, { $set: record }, { upsert: true });
    await questionRevisions.insertOne({ ...record, before: currentOverride?.data || null, action: 'restored', restoredFrom: Number(req.params.revision) });
    await adminAuditLogs.insertOne({ actorId: req.userId, action: 'question.restored', targetId: req.params.questionId, revision, createdAt: now });
    Object.assign(currentQuestion, data, { reviewStatus: 'admin-reviewed', questionReview: 'admin-reviewed' });
    questionQuality.ensureOptionExplanations(currentQuestion, questionBank);
    return res.json({ restored: true, question: currentQuestion, revision });
}));

app.get('/api/progress', authenticate, asyncRoute(async (req, res) => {
  const record = await learning.findOne({ userId: req.userId });
  res.json({ snapshot: record?.snapshot || null, updatedAt: record?.updatedAt || null });
}));

app.put('/api/progress', authenticate, asyncRoute(async (req, res) => {
  const input = req.body.snapshot;
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return res.status(400).json({ error: 'Dữ liệu tiến độ không hợp lệ.' });
  }
  const snapshot = {
    version: 4,
    progress: input.progress && typeof input.progress === 'object' ? input.progress : {},
    attempts: Array.isArray(input.attempts) ? input.attempts.slice(-100) : [],
    wrongIds: Array.isArray(input.wrongIds) ? [...new Set(input.wrongIds)].slice(0, 2000) : [],
    bookmarks: Array.isArray(input.bookmarks) ? [...new Set(input.bookmarks)].slice(0, 2000) : [],
    questionStats: input.questionStats && typeof input.questionStats === 'object' ? input.questionStats : {},
    clientUpdatedAt: input.clientUpdatedAt || new Date().toISOString()
  };
  if (Buffer.byteLength(JSON.stringify(snapshot)) > 1500000) {
    return res.status(413).json({ error: 'Bản tiến độ vượt quá dung lượng cho phép.' });
  }
  const now = new Date();
  await learning.updateOne(
    { userId: req.userId },
    { $set: { userId: req.userId, snapshot, updatedAt: now }, $setOnInsert: { createdAt: now } },
    { upsert: true }
  );
  res.json({ saved: true, updatedAt: now });
}));

app.use(express.static(APP_DIR, { index: false, maxAge: '1h' }));
app.get('/cloud-client.js', (req, res) => {
  res.set('Cache-Control', 'no-store, max-age=0');
  res.sendFile(path.join(ROOT, 'public', 'cloud-client.js'));
});
app.get('/learning-enhancements.js', (req, res) => res.sendFile(path.join(ROOT, 'public', 'learning-enhancements.js')));
app.get('/learning-quality-layer.js', (req, res) => res.sendFile(path.join(ROOT, 'public', 'learning-quality-layer.js')));
app.get('/ute-question-review-round1.js', (req, res) => { res.set('Cache-Control','no-store, max-age=0'); res.sendFile(path.join(ROOT,'public','ute-question-review-round1.js')); });
app.get('/learning-insights.js', (req, res) => { res.set('Cache-Control','no-store, max-age=0'); res.sendFile(path.join(ROOT,'public','learning-insights.js')); });
app.get('/chapter5-question-refinement.js', (req, res) => res.sendFile(path.join(ROOT, 'public', 'chapter5-question-refinement.js')));
app.get('/downloads/CNXHKH_UTE_Offline_V4.zip', (req, res) => {
  const names = fs.readdirSync(ASSET_DIR)
    .filter((name) => /^v4\.zip\.b64\.\d{2}(?:[ab]\d?)?$/.test(name))
    .sort();
  const archive = Buffer.from(names.map((name) => fs.readFileSync(path.join(ASSET_DIR, name), 'utf8').trim()).join(''), 'base64');
  res.type('application/zip').attachment('CNXHKH_UTE_Offline_V4.zip').send(archive);
});
app.get('/', (req, res) => {
  res.set('Cache-Control', 'no-store, max-age=0');
  const original = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  try {
    return res.type('html').send(enhanceV4IndexHtml(original));
  } catch (error) {
    console.error('V4 page enhancement failed:', error);
    return res.status(500).send('Không thể khởi tạo giao diện luyện tập V4 an toàn.');
  }
});

app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  res.status(500).json({ error: 'Máy chủ gặp lỗi. Vui lòng thử lại.' });
});

async function start() {
  await client.connect();
  const db = client.db(DB_NAME);
  users = db.collection('users');
  learning = db.collection('learningdatas');
  examSessions = db.collection('examSessions');
  examAttempts = db.collection('examAttempts');
  bankOverrides = db.collection('questionOverrides');
  questionRevisions = db.collection('questionRevisions');
  adminAuditLogs = db.collection('adminAuditLogs');
  learnHubProCodes = db.collection('learnhubProCodes');
  learnHubProEntitlements = db.collection('learnhubProEntitlements');
  learnHubCourseAccess = db.collection('learnhubCourseAccess');
  const persistedOverrides = await bankOverrides.find({ status: 'published' }).toArray();
  for (const override of persistedOverrides) {
    const question = questionById.get(override.questionId);
    if (question && override.data) Object.assign(question, override.data, { reviewStatus: 'admin-reviewed', questionReview: 'admin-reviewed' });
  }
  await Promise.all([
    users.createIndex({ email: 1 }, { unique: true }),
    users.createIndex({ username: 1 }, { unique: true }),
    learning.createIndex({ userId: 1 }, { unique: true }),
    examSessions.createIndex({ userId: 1, status: 1, startedAt: -1 }),
    examAttempts.createIndex({ sessionId: 1 }, { unique: true }),
    examAttempts.createIndex({ userId: 1, submittedAt: -1 }),
    bankOverrides.createIndex({ questionId: 1 }, { unique: true }),
    questionRevisions.createIndex({ questionId: 1, revision: -1 }, { unique: true }),
    adminAuditLogs.createIndex({ actorId: 1, createdAt: -1 }),
    learnHubProCodes.createIndex({ codeHash: 1 }, { unique: true }),
    learnHubProEntitlements.createIndex({ email: 1 }, { unique: true })
  ]);
  dbReady = true;
  app.listen(PORT, '0.0.0.0', () => console.log(`CNXHKH UTE V4 listening on ${PORT}`));
}

start().catch((error) => {
  console.error('Startup failed:', error);
  process.exit(1);
});

process.on('SIGTERM', async () => {
  try { await client.close(); } finally { process.exit(0); }
});
