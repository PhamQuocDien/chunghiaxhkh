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
const { attachPlatformRoutes } = require('./lib/platform-routes');

const PORT = Number(process.env.PORT || 10000);
const DB_NAME = process.env.MONGODB_DB || 'cnxhkh_ute_v4';
const JWT_SECRET = process.env.JWT_SECRET;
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

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(express.json({ limit: '2mb' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false }));

const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
let users;
let learning;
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
    role: user.role || 'student',
    createdAt: user.createdAt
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
  offlineBank: 'verified'
}));

app.post('/api/auth/register', asyncRoute(async (req, res) => {
  const validation = validateRegistration(req.body);
  if (validation.error) return res.status(400).json({ error: validation.error });
  const { displayName, username, email, password } = validation.data;

  const passwordData = await hashPassword(password);
  try {
    const result = await users.insertOne({
      displayName, username, email, role: 'student', ...passwordData,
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
  await users.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date(), updatedAt: new Date() } });
  return res.json({ token: issueToken(user), user: safeUser(user) });
}));

app.get('/api/auth/me', authenticate, asyncRoute(async (req, res) => {
  const user = await users.findOne({ _id: req.userId }, { projection: { hash: 0, salt: 0 } });
  if (!user) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
  res.json({ user: safeUser(user) });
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
app.get('/cloud-client.js', (req, res) => res.sendFile(path.join(ROOT, 'public', 'cloud-client.js')));
app.get('/learning-enhancements.js', (req, res) => res.sendFile(path.join(ROOT, 'public', 'learning-enhancements.js')));
app.use('/portal-assets', express.static(path.join(ROOT, 'public'), { maxAge: '1h' }));
app.get('/admin', (req, res) => res.sendFile(path.join(ROOT, 'public', 'admin.html')));
app.get('/thi-thu-online', (req, res) => res.sendFile(path.join(ROOT, 'public', 'online-exam.html')));
app.get('/downloads/CNXHKH_UTE_Offline_V4.zip', (req, res) => {
  const names = fs.readdirSync(ASSET_DIR)
    .filter((name) => /^v4\.zip\.b64\.\d{2}(?:[ab]\d?)?$/.test(name))
    .sort();
  const archive = Buffer.from(names.map((name) => fs.readFileSync(path.join(ASSET_DIR, name), 'utf8').trim()).join(''), 'base64');
  res.type('application/zip').attachment('CNXHKH_UTE_Offline_V4.zip').send(archive);
});
app.get('/', (req, res) => {
  const original = fs.readFileSync(path.join(APP_DIR, 'index.html'), 'utf8');
  try {
    return res.type('html').send(enhanceV4IndexHtml(original));
  } catch (error) {
    console.error('V4 page enhancement failed:', error);
    return res.status(500).send('Không thể khởi tạo giao diện luyện tập V4 an toàn.');
  }
});

async function start() {
  await client.connect();
  const db = client.db(DB_NAME);
  users = db.collection('users');
  learning = db.collection('learningdatas');
  await Promise.all([
    users.createIndex({ email: 1 }, { unique: true }),
    users.createIndex({ username: 1 }, { unique: true }),
    learning.createIndex({ userId: 1 }, { unique: true }),
    users.createIndex({ role: 1 }, { unique: true, partialFilterExpression: { role: 'admin' } })
  ]);
  const platform = attachPlatformRoutes({ app, users, db, authenticate, appDir: APP_DIR, ObjectId });
  await platform.createIndexes();
  const seed = await platform.seedQuestionBank();
  console.log(`Question bank ready: ${seed.count} records${seed.seeded ? ' (seeded from verified V4 archive)' : ' (existing database retained)'}.`);
  app.use((error, req, res, next) => {
    console.error(error);
    if (res.headersSent) return next(error);
    res.status(500).json({ error: 'Máy chủ gặp lỗi. Vui lòng thử lại.' });
  });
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
