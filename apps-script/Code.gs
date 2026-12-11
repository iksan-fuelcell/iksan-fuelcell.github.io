/**
 * 팀 소개 홈페이지 - 데이터 API (Google Apps Script)
 * 화면(GitHub Pages)이 이 API에 요청하면 구글 시트 데이터를 주고받습니다.
 * [설치] 이 파일 전체를 Apps Script 의 Code.gs 에 붙여넣고 저장 → 배포(웹 앱, 실행: 나, 액세스: 모든 사용자)
 *
 * 시트 탭: 팀소개, 업무소개, 조직도(연락처 G열: 직원 로그인 시에만 전송), KPI, 건의사항, 처리댓글, 사용자
 */
const CONFIG = {
  ALLOW_GUEST: true,             // 게스트(비로그인) 둘러보기 허용
  GUEST_SEE_SUGGESTIONS: true,   // 게스트도 건의사항 처리현황을 볼 수 있음
  KEEP_LOGIN_DAYS: 30,           // '로그인 상태 유지' 기간(일)
  SESSION_HOURS: 12,             // 일반 로그인 유지 시간
  MAX_POSTS_PER_HOUR: 5,         // 한 사람이 1시간에 올릴 수 있는 건의 수
  CATEGORIES: ['안전', '작업환경', '설비·장비', '업무개선', '복지', '기타'],
  STATUSES: ['접수', '검토중', '처리중', '완료', '보류']
};

/** 데이터를 읽는 구글 시트 ID (시트 주소의 /d/ 와 /edit 사이) */
const SHEET_ID = '10eVY9qtVZr7q74bdP6Ell9_Uy4ZLEew95MT0Xgia1Cc';
function ss_() { return SpreadsheetApp.openById(SHEET_ID); }

const SHEET = {
  INFO: '팀소개', SERVICE: '업무소개', ORG: '조직도', KPI: 'KPI',
  POST: '건의사항', COMMENT: '처리댓글', USER: '사용자'
};

/* ===================== API 입구 ===================== */
// 화면에서 호출할 수 있는 기능 목록 (이 목록에 없는 함수는 호출 불가)
const ACTIONS = {
  getBrand: getBrand, login: login, logout: logout, getSiteData: getSiteData,
  getPosts: getPosts, addPost: addPost, addComment: addComment, setPostVisible: setPostVisible
};

function doPost(e) {
  let out;
  try {
    const req = JSON.parse(e.postData.contents);
    const fn = ACTIONS[req.action];
    if (!fn) throw new Error('알 수 없는 요청');
    out = fn.apply(null, Array.isArray(req.args) ? req.args : []);
  } catch (err) {
    out = { ok: false, message: '서버 오류: ' + err.message };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/** 주소를 브라우저로 열었을 때 동작 확인용 */
function doGet() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true, message: 'API 동작 중', team: readInfo_()['팀명'] || '' }))
    .setMimeType(ContentService.MimeType.JSON);
}

/** 로그인 전 첫 화면용 (회사명·팀명 등 공개 정보만) */
function getBrand() {
  const i = readInfo_();
  return { company: i['회사명'] || '', team: i['팀명'] || '', slogan: i['한줄소개'] || '',
           heroImage: i['대표사진URL'] || '', allowGuest: CONFIG.ALLOW_GUEST };
}

/* ===================== 로그인 ===================== */
function login(sabun, pw, keep) {
  sabun = String(sabun || '').trim();
  pw = String(pw || '');
  if (!sabun || !pw) return { ok: false, message: '사번과 비밀번호를 입력하세요.' };
  const cache = CacheService.getScriptCache(), fkey = 'fail_' + sabun;
  const fails = Number(cache.get(fkey) || 0);
  if (fails >= 5) return { ok: false, message: '로그인 실패가 많아 10분간 잠겼습니다.' };
  const rows = sheet_(SHEET.USER).getDataRange().getDisplayValues().slice(1);
  const u = rows.find(r => String(r[0]).trim() === sabun && String(r[1]) === pw);
  if (!u) { cache.put(fkey, String(fails + 1), 600); return { ok: false, message: '사번 또는 비밀번호가 맞지 않습니다.' }; }
  cache.remove(fkey);

  cleanupSessions_();
  const token = Utilities.getUuid();
  const exp = Date.now() + (keep ? CONFIG.KEEP_LOGIN_DAYS * 864e5 : CONFIG.SESSION_HOURS * 36e5);
  const role = String(u[3]).trim() === '관리자' ? 'admin' : 'member';
  PropertiesService.getScriptProperties().setProperty('s_' + token,
    JSON.stringify({ name: String(u[2]), role: role, exp: exp }));
  // 사번은 세션에 저장하지 않습니다 (건의 익명성 보장)
  return { ok: true, token: token };
}

function logout(token) {
  if (token && token !== 'guest') PropertiesService.getScriptProperties().deleteProperty('s_' + token);
  return true;
}

function session_(token) {
  if (token === 'guest') return CONFIG.ALLOW_GUEST ? { name: '게스트', role: 'guest' } : null;
  if (!token) return null;
  const raw = PropertiesService.getScriptProperties().getProperty('s_' + token);
  if (!raw) return null;
  const s = JSON.parse(raw);
  if (s.exp < Date.now()) { logout(token); return null; }
  return s;
}

function cleanupSessions_() {
  const props = PropertiesService.getScriptProperties();
  const all = props.getProperties();
  Object.keys(all).forEach(k => {
    if (k.indexOf('s_') !== 0) return;
    try { if (JSON.parse(all[k]).exp < Date.now()) props.deleteProperty(k); }
    catch (e) { props.deleteProperty(k); }
  });
}

/* ===================== 화면 데이터 ===================== */
function getSiteData(token) {
  const s = session_(token);
  if (!s) return { ok: false, expired: true };
  return {
    ok: true,
    user: { name: s.name, role: s.role },
    config: { categories: CONFIG.CATEGORIES, statuses: CONFIG.STATUSES },
    info: readInfo_(),
    services: rows_(SHEET.SERVICE).map(r => ({ group: r[0], title: r[1], desc: r[2], tags: r[3] }))
      .filter(r => r.title),
    // 연락처(G열)는 로그인한 직원·관리자에게만 보냅니다. 게스트에게는 서버에서 아예 빼고 보냅니다.
    org: rows_(SHEET.ORG).map(r => ({ id: r[0], name: r[1], title: r[2], part: r[3], parent: r[4], role: r[5],
      phone: s.role === 'guest' ? '' : String(r[6] || '').trim() }))
      .filter(r => r.id && r.name),
    kpi: readKpi_(),
    posts: canSeePosts_(s) ? readPosts_(s) : null
  };
}

function getPosts(token) {
  const s = session_(token);
  if (!s) return { ok: false, expired: true };
  if (!canSeePosts_(s)) return { ok: false, message: '로그인 후 볼 수 있습니다.' };
  return { ok: true, posts: readPosts_(s) };
}

function canSeePosts_(s) { return s.role !== 'guest' || CONFIG.GUEST_SEE_SUGGESTIONS; }

function readInfo_() {
  const o = {};
  rows_(SHEET.INFO).forEach(r => { if (r[0]) o[String(r[0]).trim()] = r[1]; });
  return o;
}

function readKpi_() {
  const sh = sheet_(SHEET.KPI);
  const vals = sh.getDataRange().getValues().slice(1);
  const num = v => (v === '' || v === null || v === '-' || typeof v === 'string' && isNaN(Number(v))) ? null : Number(v);
  return vals.filter(r => r[1]).map(r => ({
    cat: String(r[0]), name: String(r[1]), unit: String(r[2]), dir: String(r[3]),
    target: num(r[4]), desc: String(r[5]),
    months: r.slice(6, 18).map(num)
  }));
}

function readPosts_(s) {
  const tz = ss_().getSpreadsheetTimeZone();
  const fmt = v => v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd HH:mm') : String(v);
  const comments = {};
  rows_(SHEET.COMMENT, true).forEach(r => {
    const id = String(r[0]);
    (comments[id] = comments[id] || []).push({ date: fmt(r[1]), author: String(r[2]), text: String(r[3]), status: String(r[4]) });
  });
  return rows_(SHEET.POST, true)
    .filter(r => r[0] !== '')
    .map(r => ({
      id: String(r[0]), date: fmt(r[1]), category: String(r[2]), title: String(r[3]),
      body: String(r[4]), status: String(r[5]) || '접수', visible: String(r[6]) !== 'N',
      updated: fmt(r[7]), comments: comments[String(r[0])] || []
    }))
    .filter(p => p.visible || s.role === 'admin')
    .reverse();
}

/* ===================== 건의 작성 (직원) ===================== */
function addPost(token, post) {
  const s = session_(token);
  if (!s || s.role === 'guest') return { ok: false, message: '직원 로그인 후 작성할 수 있습니다.' };
  const title = clean_(post && post.title, 80), body = clean_(post && post.body, 2000);
  const category = CONFIG.CATEGORIES.indexOf(post && post.category) >= 0 ? post.category : '기타';
  if (!title || !body) return { ok: false, message: '제목과 내용을 입력하세요.' };

  // 도배 방지 (세션 기준, 사번은 기록하지 않음)
  const cache = CacheService.getScriptCache();
  const key = 'cnt_' + token;
  const cnt = Number(cache.get(key) || 0);
  if (cnt >= CONFIG.MAX_POSTS_PER_HOUR) return { ok: false, message: '잠시 후 다시 등록해 주세요.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet_(SHEET.POST);
    const ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().flat().map(Number).filter(n => n) : [];
    const id = (ids.length ? Math.max.apply(null, ids) : 0) + 1;
    const now = new Date();
    sh.appendRow([id, now, category, title, body, '접수', 'Y', now]);
    cache.put(key, String(cnt + 1), 3600);
    return { ok: true, id: String(id) };
  } finally { lock.releaseLock(); }
}

/* ===================== 처리 답변 (관리자) ===================== */
function addComment(token, id, text, status) {
  const s = session_(token);
  if (!s || s.role !== 'admin') return { ok: false, message: '관리자만 답변할 수 있습니다.' };
  text = clean_(text, 2000);
  if (status && CONFIG.STATUSES.indexOf(status) < 0) status = '';
  if (!text && !status) return { ok: false, message: '답변 내용이나 상태를 입력하세요.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const row = findPostRow_(id);
    if (!row) return { ok: false, message: '건의를 찾을 수 없습니다.' };
    const now = new Date();
    const sh = sheet_(SHEET.POST);
    const before = String(sh.getRange(row, 6).getValue());
    const changed = status && status !== before ? status : '';
    sheet_(SHEET.COMMENT).appendRow([String(id), now, s.name + ' (관리자)', text, changed]);
    if (changed) sh.getRange(row, 6).setValue(changed);
    sh.getRange(row, 8).setValue(now);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function setPostVisible(token, id, visible) {
  const s = session_(token);
  if (!s || s.role !== 'admin') return { ok: false, message: '관리자만 변경할 수 있습니다.' };
  const row = findPostRow_(id);
  if (!row) return { ok: false, message: '건의를 찾을 수 없습니다.' };
  sheet_(SHEET.POST).getRange(row, 7).setValue(visible ? 'Y' : 'N');
  return { ok: true };
}

/* ===================== 도우미 ===================== */
function sheet_(name) {
  const sh = ss_().getSheetByName(name);
  if (!sh) throw new Error('시트 탭을 찾을 수 없습니다: ' + name);
  return sh;
}
function rows_(name, raw) {
  const r = sheet_(name).getDataRange();
  return (raw ? r.getValues() : r.getDisplayValues()).slice(1);
}
function findPostRow_(id) {
  const sh = sheet_(SHEET.POST);
  if (sh.getLastRow() < 2) return 0;
  const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().flat().map(String);
  const i = ids.indexOf(String(id));
  return i < 0 ? 0 : i + 2;
}
function clean_(v, max) {
  v = String(v == null ? '' : v).trim().slice(0, max);
  return /^[=+\-@]/.test(v) ? "'" + v : v; // 시트 수식 주입 방지
}
