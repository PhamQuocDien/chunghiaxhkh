(() => {
  'use strict';
  const TOKEN_KEY = 'cnx-cloud-token';
  const PREFIX = 'cnxh-offline-';
  const MERGE_RELOAD_KEY = 'cnxh-cloud-merge-reload-v1';
  let user = null, syncing = false, syncPending = false, suppressWrites = false, syncTimer = null, lastSyncAt = null;

  const style = document.createElement('style');
  style.textContent = `
    #cnxCloudDock{position:fixed;right:18px;bottom:18px;z-index:10000;font:14px/1.45 Inter,system-ui,-apple-system,Segoe UI,sans-serif;color:#18243a}
    #cnxCloudToggle{border:0;border-radius:999px;background:#132b4f;color:#fff;padding:12px 17px;box-shadow:0 10px 28px rgba(12,31,61,.24);font-weight:700;cursor:pointer}
    #cnxCloudPanel{position:absolute;right:0;bottom:58px;width:min(370px,calc(100vw - 28px));max-height:78vh;overflow:auto;background:#fff;border:1px solid #dfe6f0;border-radius:18px;box-shadow:0 18px 55px rgba(12,31,61,.2);padding:18px;display:none}
    #cnxCloudPanel.open{display:block}#cnxCloudPanel h3{margin:0 0 5px;font-size:18px;color:#132b4f}#cnxCloudPanel p{margin:5px 0 12px;color:#64748b;font-size:13px}
    #cnxCloudPanel label{display:block;margin:11px 0 5px;font-weight:650;font-size:12px;color:#46546b}#cnxCloudPanel input{width:100%;box-sizing:border-box;border:1px solid #d7dfeb;border-radius:9px;padding:10px 11px;font:14px inherit;outline:none}#cnxCloudPanel input:focus{border-color:#2455a6;box-shadow:0 0 0 3px #2455a61a}
    #cnxCloudPanel button{cursor:pointer;border:0;border-radius:9px;padding:10px 12px;font-weight:700;font-size:13px}#cnxCloudPanel button:disabled{opacity:.62;cursor:wait}#cnxCloudPanel .primary{background:#2455a6;color:white;width:100%;margin-top:14px}#cnxCloudPanel .secondary{background:#eef3fa;color:#1d3559}#cnxCloudPanel .danger{background:#fff0f0;color:#a62f3e}#cnxCloudPanel .tabs{display:flex;gap:7px;margin:13px 0}#cnxCloudPanel .tabs button{flex:1}#cnxCloudPanel .tabs button.active{background:#e8efff;color:#204b93}
    #cnxCloudStatus{font-size:12px;color:#66758a;margin-top:12px;min-height:18px}#cnxCloudPanel .account-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:15px}#cnxCloudPanel .account-name{font-weight:750;color:#132b4f}#cnxCloudPanel .small{font-size:11px;color:#77849a}#cnxCloudOffline{border-radius:9px;background:#f3f6fb;padding:9px 10px;margin-top:12px;font-size:12px;color:#61708a}
    @media(max-width:560px){#cnxCloudDock{right:12px;bottom:12px}#cnxCloudToggle{padding:11px 14px}}
  `;
  document.head.appendChild(style);

  const dock = document.createElement('div');
  dock.id = 'cnxCloudDock';
  dock.innerHTML = `
    <section id="cnxCloudPanel" aria-label="Tài khoản và đồng bộ">
      <div id="cnxCloudAuth">
        <h3>CNXHKH UTE V4 Cloud</h3>
        <p>Đăng nhập để đồng bộ tiến độ giữa các thiết bị. Chế độ luyện offline vẫn hoạt động khi không đăng nhập.</p>
        <div class="tabs"><button class="secondary active" data-tab="login">Đăng nhập</button><button class="secondary" data-tab="register">Tạo tài khoản</button></div>
        <form id="cnxCloudLogin">
          <label for="cnxIdentity">Email hoặc tên đăng nhập</label><input id="cnxIdentity" name="identity" autocomplete="username" required maxlength="160">
          <label for="cnxLoginPassword">Mật khẩu</label><input id="cnxLoginPassword" name="password" type="password" autocomplete="current-password" required minlength="8">
          <button class="primary" type="submit">Đăng nhập và đồng bộ</button>
        </form>
        <form id="cnxCloudRegister" hidden>
          <label for="cnxDisplayName">Tên hiển thị</label><input id="cnxDisplayName" name="displayName" autocomplete="name" required minlength="2" maxlength="80">
          <label for="cnxUsername">Tên đăng nhập</label><input id="cnxUsername" name="username" autocomplete="username" required minlength="3" maxlength="30" pattern="[a-zA-Z0-9._-]+">
          <label for="cnxEmail">Email</label><input id="cnxEmail" name="email" type="email" autocomplete="email" required maxlength="160">
          <label for="cnxRegisterPassword">Mật khẩu (ít nhất 8 ký tự)</label><input id="cnxRegisterPassword" name="password" type="password" autocomplete="new-password" required minlength="8" maxlength="128">
          <button class="primary" type="submit">Tạo tài khoản</button>
        </form>
      </div>
      <div id="cnxCloudAccount" hidden>
        <h3>Đã kết nối tài khoản</h3><p class="account-name" id="cnxCloudName"></p>
        <div id="cnxCloudOffline">Tiến độ được lưu trên thiết bị này và đồng bộ lên tài khoản khi có mạng.</div>
        <div class="account-row"><button class="secondary" id="cnxSyncNow">Đồng bộ ngay</button><button class="danger" id="cnxLogout">Đăng xuất</button></div>
      </div>
      <div id="cnxCloudStatus" role="status">Chưa đăng nhập · Đang dùng chế độ offline.</div>
      <div class="small">Bộ V4 gốc được giữ nguyên; dữ liệu học offline không bị xóa khi đăng xuất.</div>
    </section>
    <button id="cnxCloudToggle" type="button">☁ Tài khoản & đồng bộ</button>
  `;
  if (document.body) document.body.appendChild(dock);
  else document.addEventListener('DOMContentLoaded', () => document.body.appendChild(dock));

  const $ = (selector) => dock.querySelector(selector);
  const setStatus = (message) => { const el = $('#cnxCloudStatus'); if (el) el.textContent = message; };
  const token = () => localStorage.getItem(TOKEN_KEY);
  const getLocal = (name, fallback) => {
    try { const raw = localStorage.getItem(PREFIX + name); return raw ? JSON.parse(raw) : fallback; }
    catch { return fallback; }
  };
  const snapshotLocal = () => ({
    version: 4, progress: getLocal('progress', {}), attempts: getLocal('attempts', []),
    wrongIds: getLocal('wrongIds', []), bookmarks: getLocal('bookmarks', []),
    questionStats: getLocal('questionStats', {}), clientUpdatedAt: new Date().toISOString()
  });

  function stableValue(value) {
    if (Array.isArray(value)) return value.map(stableValue);
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stableValue(value[key])]));
    }
    return value;
  }

  function comparableSnapshot(snapshot) {
    return JSON.stringify(stableValue({
      progress: snapshot.progress || {},
      attempts: snapshot.attempts || [],
      wrongIds: [...new Set(snapshot.wrongIds || [])].sort(),
      bookmarks: [...new Set(snapshot.bookmarks || [])].sort(),
      questionStats: snapshot.questionStats || {}
    }));
  }

  function mergedSnapshotSignature(snapshot) {
    const value = comparableSnapshot(snapshot);
    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
    return value.length + ':' + (hash >>> 0).toString(36);
  }

  function reloadOnceAfterMerge(snapshot) {
    const signature = mergedSnapshotSignature(snapshot);
    try {
      if (sessionStorage.getItem(MERGE_RELOAD_KEY) === signature) {
        setStatus('Đã hợp nhất tiến độ. Hệ thống đã chặn tải lại lặp để giữ ổn định trang.');
        return false;
      }
      sessionStorage.setItem(MERGE_RELOAD_KEY, signature);
    } catch {
      setStatus('Đã hợp nhất tiến độ. Không thể tự tải lại trang trong phiên này; dữ liệu vẫn được giữ.');
      return false;
    }
    location.reload();
    return true;
  }

  function mergeSnapshots(local, remote) {
    const merged = {
      version: 4,
      progress: { ...(remote.progress || {}), ...(local.progress || {}) },
      attempts: [],
      wrongIds: [...new Set([...(remote.wrongIds || []), ...(local.wrongIds || [])])],
      bookmarks: [...new Set([...(remote.bookmarks || []), ...(local.bookmarks || [])])],
      questionStats: { ...(remote.questionStats || {}) },
      clientUpdatedAt: new Date().toISOString()
    };
    for (const [id, current] of Object.entries(local.questionStats || {})) {
      const previous = merged.questionStats[id] || {};
      const newer = String(current.lastAnsweredAt || '') >= String(previous.lastAnsweredAt || '') ? current : previous;
      merged.questionStats[id] = {
        ...previous, ...newer,
        seenCount: Math.max(Number(previous.seenCount || 0), Number(current.seenCount || 0)),
        correctCount: Math.max(Number(previous.correctCount || 0), Number(current.correctCount || 0)),
        wrongCount: Math.max(Number(previous.wrongCount || 0), Number(current.wrongCount || 0)),
        consecutiveCorrect: Number(newer.consecutiveCorrect || 0),
        needsReview: Boolean(previous.needsReview || current.needsReview)
      };
    }
    const attempts = new Map();
    for (const item of [...(remote.attempts || []), ...(local.attempts || [])]) {
      const key = [item.date || '', item.mode || '', item.correct || 0, item.total || 0, (item.questionIds || []).join(',')].join('|');
      attempts.set(key, item);
    }
    merged.attempts = [...attempts.values()].sort((a,b) => String(a.date || '').localeCompare(String(b.date || ''))).slice(-100);
    return merged;
  }

  function writeSnapshot(snapshot) {
    suppressWrites = true;
    try {
      localStorage.setItem(PREFIX + 'progress', JSON.stringify(snapshot.progress || {}));
      localStorage.setItem(PREFIX + 'attempts', JSON.stringify(snapshot.attempts || []));
      localStorage.setItem(PREFIX + 'wrongIds', JSON.stringify(snapshot.wrongIds || []));
      localStorage.setItem(PREFIX + 'bookmarks', JSON.stringify(snapshot.bookmarks || []));
      localStorage.setItem(PREFIX + 'questionStats', JSON.stringify(snapshot.questionStats || {}));
    } finally { suppressWrites = false; }
  }

  async function api(url, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (token()) headers.Authorization = `Bearer ${token()}`;
    let response;
    try {
      response = await fetch(url, { ...options, headers });
    } catch {
      throw new Error('Không kết nối được máy chủ. Kiểm tra Internet rồi thử lại.');
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || `Yêu cầu thất bại (${response.status}).`);
      error.status = response.status;
      throw error;
    }
    return data;
  }

  function setSubmitBusy(form, busy, busyText) {
    const button = form.querySelector('button[type="submit"]');
    if (!button) return;
    if (!button.dataset.originalText) button.dataset.originalText = button.textContent;
    button.disabled = busy;
    button.textContent = busy ? busyText : button.dataset.originalText;
  }

  function showAccount(account) {
    user = account || null;
    $('#cnxCloudAuth').hidden = Boolean(user);
    $('#cnxCloudAccount').hidden = !user;
    $('#cnxCloudName').textContent = user ? `${user.displayName} · @${user.username}` : '';
    $('#cnxCloudToggle').textContent = user ? '☁ Đã kết nối' : '☁ Tài khoản & đồng bộ';
  }

  async function syncNow() {
    if (!token()) return;
    if (syncing) { syncPending = true; return; }
    syncing = true;
    setStatus('Đang đồng bộ tiến độ…');
    try {
      do {
        syncPending = false;
        const snapshot = snapshotLocal();
        const saved = await api('/api/progress', { method: 'PUT', body: JSON.stringify({ snapshot }) });
        lastSyncAt = saved.updatedAt || new Date().toISOString();
      } while (syncPending && token());
      setStatus(`Đã đồng bộ lúc ${new Date(lastSyncAt || Date.now()).toLocaleTimeString('vi-VN')}.`);
    } catch (error) {
      syncPending = false;
      setStatus(`Chưa đồng bộ được: ${error.message}. Dữ liệu trên thiết bị vẫn được giữ.`);
    } finally {
      syncing = false;
      if (syncPending && token()) {
        syncPending = false;
        clearTimeout(syncTimer);
        syncTimer = setTimeout(syncNow, 250);
      }
    }
  }

  async function loginSuccess(data) {
    if (!data || typeof data.token !== 'string' || !data.user || !data.user.id) {
      throw new Error('Máy chủ trả về dữ liệu tài khoản không hợp lệ. Vui lòng thử lại.');
    }
    localStorage.setItem(TOKEN_KEY, data.token);
    showAccount(data.user);
    setStatus('Đã đăng nhập. Đang kiểm tra tiến độ trên cloud…');
    try {
      const remote = await api('/api/progress');
      if (remote.snapshot) {
        const local = snapshotLocal();
        const merged = mergeSnapshots(local, remote.snapshot);
        if (comparableSnapshot(merged) !== comparableSnapshot(local)) {
          writeSnapshot(merged);
          if (reloadOnceAfterMerge(merged)) return;
        } else {
          try { sessionStorage.removeItem(MERGE_RELOAD_KEY); } catch {}
        }
      }
      await syncNow();
    } catch (error) { setStatus(`Đã đăng nhập thành công, nhưng đồng bộ cloud đang gặp lỗi: ${error.message}. Dữ liệu trên thiết bị vẫn an toàn.`); }
  }

  function showTab(tab) {
    const login = tab === 'login';
    $('#cnxCloudLogin').hidden = !login;
    $('#cnxCloudRegister').hidden = login;
    dock.querySelectorAll('[data-tab]').forEach((button) => button.classList.toggle('active', button.dataset.tab === tab));
  }

  $('#cnxCloudToggle').addEventListener('click', () => $('#cnxCloudPanel').classList.toggle('open'));
  dock.querySelectorAll('[data-tab]').forEach((button) => button.addEventListener('click', () => showTab(button.dataset.tab)));
  $('#cnxCloudLogin').addEventListener('submit', async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (formElement.dataset.busy === 'true') return;
    formElement.dataset.busy = 'true';
    setSubmitBusy(formElement, true, 'Đang đăng nhập…');
    const form = new FormData(formElement);
    setStatus('Đang xác thực tài khoản…');
    try {
      await loginSuccess(await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identity: form.get('identity'), password: form.get('password') })
      }));
      formElement.reset();
    } catch (error) {
      setStatus(error.message);
    } finally {
      formElement.dataset.busy = 'false';
      setSubmitBusy(formElement, false);
    }
  });
  $('#cnxCloudRegister').addEventListener('submit', async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (formElement.dataset.busy === 'true') return;
    formElement.dataset.busy = 'true';
    setSubmitBusy(formElement, true, 'Đang tạo tài khoản…');
    const form = new FormData(formElement);
    setStatus('Đang kiểm tra thông tin và tạo tài khoản…');
    try {
      await loginSuccess(await api('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          displayName: form.get('displayName'),
          username: form.get('username'),
          email: form.get('email'),
          password: form.get('password')
        })
      }));
      formElement.reset();
    } catch (error) {
      setStatus(error.message);
    } finally {
      formElement.dataset.busy = 'false';
      setSubmitBusy(formElement, false);
    }
  });
  $('#cnxSyncNow').addEventListener('click', syncNow);
  $('#cnxLogout').addEventListener('click', () => {
    localStorage.removeItem(TOKEN_KEY); user = null; showAccount(null);
    setStatus('Đã đăng xuất. Tiến độ offline trên thiết bị vẫn được giữ.');
  });

  const originalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    originalSetItem.call(this, key, value);
    if (this === localStorage && String(key).startsWith(PREFIX) && !suppressWrites && token()) {
      clearTimeout(syncTimer);
      syncTimer = setTimeout(syncNow, 1200);
    }
  };

  window.CNXHKHCloudApi = Object.freeze({
    request: api,
    isAuthenticated: () => Boolean(token())
  });

  async function boot() {
    if (!token()) { showAccount(null); return; }
    try {
      const me = await api('/api/auth/me'); showAccount(me.user);
      const remote = await api('/api/progress');
      if (remote.snapshot) {
        const local = snapshotLocal();
        const merged = mergeSnapshots(local, remote.snapshot);
        if (comparableSnapshot(merged) !== comparableSnapshot(local)) {
          writeSnapshot(merged);
          if (reloadOnceAfterMerge(merged)) return;
        } else {
          try { sessionStorage.removeItem(MERGE_RELOAD_KEY); } catch {}
        }
      }
      await syncNow();
    } catch (error) {
      if (error.status === 401 || error.status === 404) {
        localStorage.removeItem(TOKEN_KEY);
        showAccount(null);
      }
      setStatus(`${error.message} Tiến độ trên thiết bị vẫn an toàn.`);
    }
  }

  window.addEventListener('online', () => { if (token()) syncNow(); });
  boot();
})();
