/**
 * 팀 홈페이지 - 데이터 API (Google Apps Script)
 * 화면(GitHub Pages)이 이 API에 요청하면 구글 시트 데이터를 주고받습니다.
 * [설치] 이 파일 전체를 Apps Script 의 Code.gs 에 붙여넣고 저장
 *        → 배포 → 배포 관리 → 수정(연필) → 버전: 새 버전 → 배포
 *
 * 시트 탭: 팀소개, 업무소개, 조직도, KPI, 월간입력, 공지사항, 건의사항, 처리댓글, 사용자, 권한
 * (공지사항·권한 탭이 없으면 처음 실행할 때 자동으로 만듭니다)
 */
const CONFIG = {
  ALLOW_SIGNUP: true,            // 로그인 화면의 '회원가입' 사용 (가입 후 관리자 승인 필요)
  KEEP_LOGIN_DAYS: 30,           // '로그인 상태 유지' 기간(일)
  SESSION_HOURS: 12,             // 일반 로그인 유지 시간
  MAX_POSTS_PER_HOUR: 5,         // 한 사람이 1시간에 올릴 수 있는 건의 수
  MIN_PW: 4,                     // 비밀번호 최소 길이
  CATEGORIES: ['안전', '작업환경', '설비·장비', '업무개선', '복지', '기타'],
  STATUSES: ['접수', '검토중', '처리중', '완료', '보류']
};

/** 데이터를 읽는 구글 시트 ID (시트 주소의 /d/ 와 /edit 사이) */
const SHEET_ID = '10eVY9qtVZr7q74bdP6Ell9_Uy4ZLEew95MT0Xgia1Cc';
function ss_() { return SpreadsheetApp.openById(SHEET_ID); }

const SHEET = {
  INFO: '팀소개', SERVICE: '업무소개', ORG: '조직도', KPI: 'KPI', MONTHLY: '월간입력',
  NOTICE: '공지사항', POST: '건의사항', COMMENT: '처리댓글', USER: '사용자', ROLE: '권한'
};

/* 권한 항목 (권한 탭의 B열부터 이 순서) */
const PERMS = [
  ['home', '팀소개'], ['notice', '공지 보기'], ['kpi', 'KPI'], ['org', '조직도'], ['phone', '연락처'],
  ['voice', '건의함 보기'], ['post', '건의 작성'], ['writeNotice', '공지 작성'], ['answer', '건의 답변'], ['users', '회원 관리']
];
const DEFAULT_ROLES = [
  ['관리자', 'O', 'O', 'O', 'O', 'O', 'O', 'O', 'O', 'O', 'O', '모든 기능'],
  ['직원', 'O', 'O', 'O', 'O', 'O', 'O', 'O', 'X', 'X', 'X', '우리 팀 직원'],
  ['게스트', 'O', 'O', 'O', 'O', 'X', 'O', 'X', 'X', 'X', 'X', '로그인 없이 둘러보기 (모두 X면 둘러보기 버튼이 사라짐)']
];
const ST = { OK: '승인', WAIT: '승인대기', STOP: '중지' };

/* ===================== API 입구 ===================== */
// 화면에서 호출할 수 있는 기능 목록 (이 목록에 없는 함수는 호출 불가)
const ACTIONS = {
  getBrand: getBrand, login: login, logout: logout, signup: signup, changePassword: changePassword,
  getSiteData: getSiteData, getPosts: getPosts, addPost: addPost, addComment: addComment, setPostVisible: setPostVisible,
  addNotice: addNotice, deleteNotice: deleteNotice,
  listUsers: listUsers, saveUser: saveUser, addUser: addUser, resetPassword: resetPassword, deleteUser: deleteUser, saveRoles: saveRoles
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
  const g = roles_()['게스트'] || {};
  return { company: i['회사명'] || '', team: i['팀명'] || '', slogan: i['한줄소개'] || '',
           heroImage: i['대표사진URL'] || '', allowGuest: PERMS.some(p => g[p[0]]), allowSignup: CONFIG.ALLOW_SIGNUP };
}

/* ===================== 비밀번호 =====================
 * 관리자가 사용자 탭에 적은 '최초 비밀번호'는 그대로 보이지만,
 * 본인이 바꾼 비밀번호는 암호화(#h$...)되어 저장되어 관리자도 알 수 없습니다. */
function hash_(pw, salt) {
  let h = salt + '|' + pw;
  for (let i = 0; i < 200; i++) {
    h = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + salt, Utilities.Charset.UTF_8)
      .map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
  }
  return h;
}
function makePw_(pw) { const salt = Utilities.getUuid().replace(/-/g, '').slice(0, 16); return '#h$' + salt + '$' + hash_(pw, salt); }
function isHashed_(stored) { return String(stored).indexOf('#h$') === 0; }
function checkPw_(stored, pw) {
  stored = String(stored || '');
  if (!stored) return false;
  if (!isHashed_(stored)) return stored === String(pw);
  const p = stored.split('$');
  return p.length === 3 && hash_(pw, p[1]) === p[2];
}

/* ===================== 사용자 / 권한 탭 ===================== */
// 사용자 탭: A 사번 | B 비밀번호 | C 이름 | D 권한 | E 상태 | F 소속 | G 가입일 | H 최근로그인
const U = { SABUN: 0, PW: 1, NAME: 2, ROLE: 3, STATUS: 4, DEPT: 5, JOINED: 6, LAST: 7 };
function userSheet_() {
  const sh = sheet_(SHEET.USER);
  if (sh.getLastColumn() < 8 || String(sh.getRange(1, 5).getValue()) !== '상태') {
    sh.getRange(1, 1, 1, 8).setValues([['사번', '비밀번호 (최초 비밀번호 입력 → 첫 로그인 때 본인이 변경, 변경 후에는 암호화)', '이름', '권한', '상태', '소속', '가입일', '최근 로그인']]);
    sh.getRange(1, 1, 1, 8).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
function users_() {
  const sh = userSheet_();
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 8).getDisplayValues()
    .map((r, i) => ({ row: i + 2, r: r, sabun: String(r[U.SABUN]).trim() }))
    .filter(u => u.sabun);
}
function findUser_(sabun) { sabun = String(sabun || '').trim(); return users_().find(u => u.sabun === sabun) || null; }
function status_(u) { return String(u.r[U.STATUS]).trim() || ST.OK; }

function roleSheet_() {
  let sh = ss_().getSheetByName(SHEET.ROLE);
  if (!sh) {
    sh = ss_().insertSheet(SHEET.ROLE);
    sh.getRange(1, 1, 1, PERMS.length + 2).setValues([['권한'].concat(PERMS.map(p => p[1])).concat(['설명'])]).setFontWeight('bold');
    sh.getRange(2, 1, DEFAULT_ROLES.length, PERMS.length + 2).setValues(DEFAULT_ROLES);
    sh.setFrozenRows(1);
  }
  return sh;
}
let ROLE_CACHE = null;
function roles_() {
  if (ROLE_CACHE) return ROLE_CACHE;
  const sh = roleSheet_(), out = {};
  if (sh.getLastRow() >= 2) {
    sh.getRange(2, 1, sh.getLastRow() - 1, PERMS.length + 2).getDisplayValues().forEach(r => {
      const name = String(r[0]).trim(); if (!name) return;
      const p = { _desc: String(r[PERMS.length + 1] || '') };
      PERMS.forEach((k, i) => { p[k[0]] = /^(o|y|ㅇ|v|예|true|1)$/i.test(String(r[i + 1]).trim()); });
      out[name] = p;
    });
  }
  return (ROLE_CACHE = out);
}
function perms_(role) {
  const r = roles_()[role] || {}, p = {};
  PERMS.forEach(k => { p[k[0]] = !!r[k[0]]; });
  return p;
}

/* ===================== 로그인 ===================== */
function login(sabun, pw, keep) {
  sabun = String(sabun || '').trim();
  pw = String(pw || '');
  if (!sabun || !pw) return { ok: false, message: '사번과 비밀번호를 입력하세요.' };
  const cache = CacheService.getScriptCache(), fkey = 'fail_' + sabun;
  const fails = Number(cache.get(fkey) || 0);
  if (fails >= 5) return { ok: false, message: '로그인 실패가 많아 10분간 잠겼습니다.' };
  const u = findUser_(sabun);
  if (!u || !checkPw_(u.r[U.PW], pw)) { cache.put(fkey, String(fails + 1), 600); return { ok: false, message: '사번 또는 비밀번호가 맞지 않습니다.' }; }
  cache.remove(fkey);
  const st = status_(u);
  if (st === ST.WAIT) return { ok: false, message: '가입 신청이 접수되었습니다. 관리자 승인 후 로그인할 수 있습니다.' };
  if (st === ST.STOP) return { ok: false, message: '사용이 중지된 계정입니다. 관리자에게 문의하세요.' };

  cleanupSessions_();
  const token = Utilities.getUuid();
  const mustChange = !isHashed_(u.r[U.PW]);
  const exp = Date.now() + (keep ? CONFIG.KEEP_LOGIN_DAYS * 864e5 : CONFIG.SESSION_HOURS * 36e5);
  PropertiesService.getScriptProperties().setProperty('s_' + token, JSON.stringify({ sabun: sabun, exp: exp, mc: mustChange }));
  userSheet_().getRange(u.row, U.LAST + 1).setValue(new Date());
  // 건의 글에는 사번·이름·세션 정보를 저장하지 않습니다 (익명성 보장)
  return { ok: true, token: token, mustChange: mustChange };
}

function logout(token) {
  if (token && token !== 'guest') PropertiesService.getScriptProperties().deleteProperty('s_' + token);
  return true;
}

/** 세션 확인: 매번 사용자 탭의 현재 권한·상태를 다시 읽으므로, 관리자가 바꾸면 바로 적용됩니다 */
function session_(token, allowMustChange) {
  if (token === 'guest') {
    const p = perms_('게스트');
    return PERMS.some(k => p[k[0]]) ? { guest: true, name: '게스트', role: '게스트', perms: p } : null;
  }
  if (!token) return null;
  const props = PropertiesService.getScriptProperties();
  const raw = props.getProperty('s_' + token);
  if (!raw) return null;
  const s = JSON.parse(raw);
  if (s.exp < Date.now() || !s.sabun) { logout(token); return null; }
  const u = findUser_(s.sabun);
  if (!u || status_(u) !== ST.OK) { logout(token); return null; }
  if (s.mc && !allowMustChange) return { mustChange: true };
  const role = String(u.r[U.ROLE]).trim() || '직원';
  return { token: token, sabun: s.sabun, name: String(u.r[U.NAME]), role: role, perms: perms_(role), user: u, raw: s };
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

/* ===================== 회원가입 / 비밀번호 변경 ===================== */
function signup(sabun, name, dept, pw) {
  if (!CONFIG.ALLOW_SIGNUP) return { ok: false, message: '회원가입을 받지 않습니다. 관리자에게 문의하세요.' };
  sabun = String(sabun || '').trim(); name = clean_(name, 20); dept = clean_(dept, 30); pw = String(pw || '');
  if (!/^[0-9A-Za-z-]{3,20}$/.test(sabun)) return { ok: false, message: '사번을 정확히 입력하세요. (숫자·영문)' };
  if (!name) return { ok: false, message: '이름을 입력하세요.' };
  const bad = pwProblem_(pw, sabun); if (bad) return { ok: false, message: bad };
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    if (findUser_(sabun)) return { ok: false, message: '이미 등록된 사번입니다. 관리자에게 받은 최초 비밀번호로 로그인하세요. 모르면 관리자에게 초기화를 요청하세요.' };
    userSheet_().appendRow(["'" + sabun, makePw_(pw), name, '직원', ST.WAIT, dept, new Date(), '']);
    return { ok: true, message: '가입 신청이 완료되었습니다. 관리자 승인 후 로그인할 수 있습니다.' };
  } finally { lock.releaseLock(); }
}

function pwProblem_(pw, sabun) {
  if (pw.length < CONFIG.MIN_PW) return '비밀번호는 ' + CONFIG.MIN_PW + '자 이상으로 정해주세요.';
  if (pw === String(sabun)) return '사번과 같은 비밀번호는 쓸 수 없습니다.';
  if (pw.length > 64) return '비밀번호가 너무 깁니다.';
  return '';
}

function changePassword(token, oldPw, newPw) {
  const s = session_(token, true);
  if (!s || s.guest || s.mustChange) return { ok: false, expired: true, message: '다시 로그인해 주세요.' };
  if (!checkPw_(s.user.r[U.PW], String(oldPw || ''))) return { ok: false, message: '현재 비밀번호가 맞지 않습니다.' };
  newPw = String(newPw || '');
  if (newPw === String(oldPw)) return { ok: false, message: '지금과 다른 비밀번호로 정해주세요.' };
  const bad = pwProblem_(newPw, s.sabun); if (bad) return { ok: false, message: bad };
  userSheet_().getRange(s.user.row, U.PW + 1).setValue(makePw_(newPw));
  s.raw.mc = false;
  PropertiesService.getScriptProperties().setProperty('s_' + token, JSON.stringify(s.raw));
  return { ok: true };
}

/* ===================== 화면 데이터 ===================== */
function getSiteData(token) {
  const s = session_(token);
  if (!s) return { ok: false, expired: true };
  if (s.mustChange) return { ok: false, mustChange: true };
  const p = s.perms, info = readInfo_();
  const out = {
    ok: true,
    user: { name: s.name, role: s.role, guest: !!s.guest, perms: p },
    config: { categories: CONFIG.CATEGORIES, statuses: CONFIG.STATUSES },
    info: info,
    services: p.home ? rows_(SHEET.SERVICE).map(r => ({ group: r[0], title: r[1], desc: r[2], tags: r[3] })).filter(r => r.title) : [],
    teamSize: rows_(SHEET.ORG).filter(r => r[0] && r[1]).length,
    org: p.org ? rows_(SHEET.ORG).map(r => ({ id: r[0], name: r[1], title: r[2], part: r[3], parent: r[4], role: r[5],
      phone: p.phone ? String(r[6] || '').trim() : '' })).filter(r => r.id && r.name) : null,   // 연락처는 '연락처' 권한이 있을 때만 보냄
    kpi: (p.kpi || p.home) ? readKpi_(p.kpi) : null,
    notices: p.notice ? readNotices_() : null,
    posts: p.voice ? readPosts_(s) : null
  };
  if (p.users) out.pendingUsers = users_().filter(u => status_(u) === ST.WAIT).length;
  return out;
}

function getPosts(token) {
  const s = session_(token);
  if (!s || s.mustChange) return { ok: false, expired: true };
  if (!s.perms.voice) return { ok: false, message: '건의함을 볼 권한이 없습니다.' };
  return { ok: true, posts: readPosts_(s) };
}

function readInfo_() {
  const o = {};
  rows_(SHEET.INFO).forEach(r => { if (r[0]) o[String(r[0]).trim()] = r[1]; });
  return o;
}

const num_ = v => (v === '' || v === null || v === '-' || typeof v === 'string' && isNaN(Number(v))) ? null : Number(v);

/** KPI 탭(요약 16개) + 월간입력 탭 아래쪽 'KPI 상세표'(엑셀 KPI 시트 표) */
function readKpi_(withDetail) {
  const vals = sheet_(SHEET.KPI).getDataRange().getValues().slice(1);
  const detail = withDetail ? readKpiDetail_() : {};
  return vals.filter(r => r[1]).map(r => ({
    cat: String(r[0]), name: String(r[1]), unit: String(r[2]), dir: String(r[3]),
    target: num_(r[4]), desc: String(r[5]),
    months: r.slice(6, 18).map(num_),
    detail: detail[String(r[1]).trim()] || []
  }));
}
// 월간입력 탭: A열에 'KPI 상세표'라고 적힌 줄 아래부터
//   A 지표 이름(KPI 탭과 같게) | B '구분|항목' (예: 사고발생|실적) | C~N 1~12월 | O 2025년 실적
function readKpiDetail_() {
  const sh = ss_().getSheetByName(SHEET.MONTHLY);
  const out = {};
  if (!sh) return out;
  const vals = sh.getDataRange().getValues();
  let start = vals.findIndex(r => String(r[0]).trim() === 'KPI 상세표');
  if (start < 0) return out;
  for (let i = start + 1; i < vals.length; i++) {
    const r = vals[i], name = String(r[0]).trim(), lab = String(r[1]).trim();
    if (!name || !lab) continue;
    const parts = lab.split('|');
    (out[name] = out[name] || []).push({ group: parts.length > 1 ? parts[0].trim() : '', item: parts[parts.length - 1].trim(),
      months: r.slice(2, 14).map(num_), prev: num_(r[14]) });
  }
  return out;
}

/* ===================== 공지사항 ===================== */
// 공지사항 탭: A 번호 | B 등록일 | C 제목 | D 내용 | E 작성자 | F 상단고정(Y/N) | G 공개(Y/N)
function noticeSheet_() {
  let sh = ss_().getSheetByName(SHEET.NOTICE);
  if (!sh) {
    sh = ss_().insertSheet(SHEET.NOTICE);
    sh.getRange(1, 1, 1, 7).setValues([['번호', '등록일', '제목', '내용', '작성자', '상단고정(Y/N)', '공개(Y/N)']]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
function readNotices_() {
  const sh = noticeSheet_();
  if (sh.getLastRow() < 2) return [];
  const tz = ss_().getSpreadsheetTimeZone();
  const fmt = v => v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : String(v);
  return sh.getRange(2, 1, sh.getLastRow() - 1, 7).getValues()
    .filter(r => r[0] !== '' && String(r[6]).toUpperCase() !== 'N')
    .map(r => ({ id: String(r[0]), date: fmt(r[1]), title: String(r[2]), body: String(r[3]), author: String(r[4]), pin: String(r[5]).toUpperCase() === 'Y' }))
    .sort((a, b) => (b.pin - a.pin) || (Number(b.id) - Number(a.id)));
}
function addNotice(token, n) {
  const s = session_(token);
  if (!s || s.mustChange || !s.perms.writeNotice) return { ok: false, message: '공지를 쓸 권한이 없습니다.' };
  const title = clean_(n && n.title, 100), body = clean_(n && n.body, 5000);
  if (!title || !body) return { ok: false, message: '제목과 내용을 입력하세요.' };
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = noticeSheet_();
    const ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().flat().map(Number).filter(x => x) : [];
    const id = (ids.length ? Math.max.apply(null, ids) : 0) + 1;
    sh.appendRow([id, new Date(), title, body, s.name, n.pin ? 'Y' : 'N', 'Y']);
    return { ok: true, id: String(id) };
  } finally { lock.releaseLock(); }
}
function deleteNotice(token, id) {
  const s = session_(token);
  if (!s || s.mustChange || !s.perms.writeNotice) return { ok: false, message: '공지를 지울 권한이 없습니다.' };
  const sh = noticeSheet_();
  if (sh.getLastRow() < 2) return { ok: false, message: '공지를 찾을 수 없습니다.' };
  const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().flat().map(String);
  const i = ids.indexOf(String(id));
  if (i < 0) return { ok: false, message: '공지를 찾을 수 없습니다.' };
  sh.getRange(i + 2, 7).setValue('N');   // 지우지 않고 숨김 (시트에 기록은 남음)
  return { ok: true };
}

/* ===================== 건의함 ===================== */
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
    .filter(p => p.visible || s.perms.answer)
    .reverse();
}

function addPost(token, post) {
  const s = session_(token);
  if (!s || s.mustChange || !s.perms.post) return { ok: false, message: '건의를 작성할 권한이 없습니다. 직원 로그인 후 작성해 주세요.' };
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

function addComment(token, id, text, status) {
  const s = session_(token);
  if (!s || s.mustChange || !s.perms.answer) return { ok: false, message: '답변 권한이 없습니다.' };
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
    sheet_(SHEET.COMMENT).appendRow([String(id), now, s.name + ' (' + s.role + ')', text, changed]);
    if (changed) sh.getRange(row, 6).setValue(changed);
    sh.getRange(row, 8).setValue(now);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function setPostVisible(token, id, visible) {
  const s = session_(token);
  if (!s || s.mustChange || !s.perms.answer) return { ok: false, message: '변경 권한이 없습니다.' };
  const row = findPostRow_(id);
  if (!row) return { ok: false, message: '건의를 찾을 수 없습니다.' };
  sheet_(SHEET.POST).getRange(row, 7).setValue(visible ? 'Y' : 'N');
  return { ok: true };
}

/* ===================== 회원 관리 (관리자) ===================== */
function admin_(token) {
  const s = session_(token);
  return (s && !s.mustChange && s.perms.users) ? s : null;
}
function listUsers(token) {
  const s = admin_(token);
  if (!s) return { ok: false, message: '회원 관리 권한이 없습니다.' };
  const roles = roles_();
  return {
    ok: true,
    users: users_().map(u => ({ sabun: u.sabun, name: u.r[U.NAME], role: String(u.r[U.ROLE]).trim() || '직원', status: status_(u),
      dept: u.r[U.DEPT], joined: u.r[U.JOINED], last: u.r[U.LAST], initial: !isHashed_(u.r[U.PW]), me: u.sabun === s.sabun })),
    perms: PERMS,
    roles: Object.keys(roles).map(k => ({ name: k, desc: roles[k]._desc, perms: perms_(k) }))
  };
}
function saveUser(token, sabun, d) {
  const s = admin_(token);
  if (!s) return { ok: false, message: '회원 관리 권한이 없습니다.' };
  const u = findUser_(sabun);
  if (!u) return { ok: false, message: '회원을 찾을 수 없습니다.' };
  const role = String(d.role || '').trim(), st = String(d.status || '').trim();
  if (!roles_()[role]) return { ok: false, message: '없는 권한입니다: ' + role };
  if ([ST.OK, ST.WAIT, ST.STOP].indexOf(st) < 0) return { ok: false, message: '상태가 올바르지 않습니다.' };
  if (u.sabun === s.sabun && (st !== ST.OK || !perms_(role).users)) return { ok: false, message: '내 계정의 관리자 권한은 스스로 내릴 수 없습니다.' };
  const sh = userSheet_();
  sh.getRange(u.row, U.NAME + 1, 1, 3).setValues([[clean_(d.name, 20) || u.r[U.NAME], role, st]]);
  sh.getRange(u.row, U.DEPT + 1).setValue(clean_(d.dept, 30));
  return { ok: true };
}
function addUser(token, d) {
  const s = admin_(token);
  if (!s) return { ok: false, message: '회원 관리 권한이 없습니다.' };
  const sabun = String(d.sabun || '').trim(), pw = String(d.pw || '');
  if (!/^[0-9A-Za-z-]{3,20}$/.test(sabun)) return { ok: false, message: '사번을 정확히 입력하세요.' };
  if (!clean_(d.name, 20)) return { ok: false, message: '이름을 입력하세요.' };
  if (pw.length < CONFIG.MIN_PW) return { ok: false, message: '최초 비밀번호는 ' + CONFIG.MIN_PW + '자 이상으로 정해주세요.' };
  if (!roles_()[d.role]) return { ok: false, message: '권한을 골라주세요.' };
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    if (findUser_(sabun)) return { ok: false, message: '이미 등록된 사번입니다.' };
    userSheet_().appendRow(["'" + sabun, "'" + pw, clean_(d.name, 20), d.role, ST.OK, clean_(d.dept, 30), new Date(), '']);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function resetPassword(token, sabun, pw) {
  const s = admin_(token);
  if (!s) return { ok: false, message: '회원 관리 권한이 없습니다.' };
  pw = String(pw || '');
  if (pw.length < CONFIG.MIN_PW) return { ok: false, message: '최초 비밀번호는 ' + CONFIG.MIN_PW + '자 이상으로 정해주세요.' };
  const u = findUser_(sabun);
  if (!u) return { ok: false, message: '회원을 찾을 수 없습니다.' };
  userSheet_().getRange(u.row, U.PW + 1).setValue("'" + pw);   // 다음 로그인 때 본인이 바꾸게 됨
  return { ok: true };
}
function deleteUser(token, sabun) {
  const s = admin_(token);
  if (!s) return { ok: false, message: '회원 관리 권한이 없습니다.' };
  const u = findUser_(sabun);
  if (!u) return { ok: false, message: '회원을 찾을 수 없습니다.' };
  if (u.sabun === s.sabun) return { ok: false, message: '내 계정은 삭제할 수 없습니다.' };
  userSheet_().deleteRow(u.row);
  return { ok: true };
}
/** 권한 표 저장: roles = [{name, desc, perms:{home:true,...}}] */
function saveRoles(token, roles) {
  const s = admin_(token);
  if (!s) return { ok: false, message: '회원 관리 권한이 없습니다.' };
  if (!Array.isArray(roles) || !roles.length) return { ok: false, message: '저장할 내용이 없습니다.' };
  const names = {}, rows = [];
  for (const r of roles) {
    const name = clean_(r.name, 20);
    if (!name || names[name]) return { ok: false, message: '권한 이름이 비었거나 겹칩니다: ' + (name || '(빈칸)') };
    names[name] = r;
    rows.push([name].concat(PERMS.map(p => (r.perms && r.perms[p[0]]) ? 'O' : 'X')).concat([clean_(r.desc, 100)]));
  }
  if (!names['게스트']) return { ok: false, message: "'게스트' 권한 줄은 지울 수 없습니다. (모두 X로 두면 둘러보기가 꺼집니다)" };
  const mine = names[s.role];
  if (!mine || !mine.perms || !mine.perms.users) return { ok: false, message: '내 권한(' + s.role + ')의 회원 관리를 끄면 다시 켤 수 없어서 저장하지 않았습니다.' };
  const used = users_().map(u => String(u.r[U.ROLE]).trim() || '직원').filter(n => !names[n]);
  if (used.length) return { ok: false, message: '아직 회원이 쓰고 있는 권한은 지울 수 없습니다: ' + used.filter((v, i, a) => a.indexOf(v) === i).join(', ') };
  const sh = roleSheet_();
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, PERMS.length + 2).clearContent();
  sh.getRange(2, 1, rows.length, PERMS.length + 2).setValues(rows);
  ROLE_CACHE = null;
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
