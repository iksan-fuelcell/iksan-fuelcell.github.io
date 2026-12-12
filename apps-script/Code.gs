/**
 * 팀 홈페이지 - 데이터 API (Google Apps Script)
 * 화면(GitHub Pages)이 이 API에 요청하면 구글 시트 데이터를 주고받습니다.
 * [설치] 이 파일 전체를 Apps Script 의 Code.gs 에 붙여넣고 저장
 *        → 배포 → 배포 관리 → 수정(연필) → 버전: 새 버전 → 배포
 *
 * 시트 탭: 팀소개, 업무소개, 조직도, KPI, 월간입력, 공지사항, 일정, 자료실, 칭찬, 건의사항, 처리댓글, 사용자, 권한
 * (없는 탭은 처음 실행할 때 자동으로 만듭니다)
 *
 * [처음 한 번] 코드를 붙여넣은 뒤, 위쪽 함수 선택 칸에서 setup 을 고르고 ▶실행 을 누르세요.
 *   → 구글이 '권한 검토'를 물으면 허용 (자료실 파일 저장·미리보기용 드라이브와 외부 서비스 연결, 공지 메일 발송용 Gmail)
 *   → 그다음 배포 → 배포 관리 → 수정 → 새 버전 → 배포
 */
const CONFIG = {
  ALLOW_SIGNUP: true,            // 로그인 화면의 '회원가입' 사용 (가입 후 관리자 승인 필요)
  KEEP_LOGIN_DAYS: 30,           // '로그인 상태 유지' 기간(일)
  SESSION_HOURS: 12,             // 일반 로그인 유지 시간
  MAX_POSTS_PER_HOUR: 5,         // 한 사람이 1시간에 올릴 수 있는 건의 수
  MIN_PW: 4,                     // 비밀번호 최소 길이
  CATEGORIES: ['안전', '작업환경', '설비·장비', '업무개선', '복지', '기타'],
  STATUSES: ['접수', '검토중', '처리중', '완료', '보류'],
  SITE_URL: 'https://iksan-fuelcell.github.io',  // 공지 메일에 넣을 홈페이지 주소
  LIB_CATEGORIES: ['표준작업서', '교육자료', '매뉴얼', 'KPI 자료', '안전', '양식', '기타'],
  LIB_MAX_MB: 15,                // 자료실 파일 1개 최대 크기(MB)
  EVENT_CATEGORIES: ['교육', '안전점검', '회의', '재고실사', '휴무', '행사', '기타'],
  PRAISE_CATEGORIES: ['안전', '협업', '개선', '친절', '책임감', '기타'],
  PRAISE_PER_MONTH: 3,           // 한 사람이 한 달에 추천할 수 있는 수 (같은 사람은 한 달에 한 번)
  XFER_KEEP_DAYS: 7,             // 사진 전달함: 올린 사진을 며칠 뒤 자동 삭제할지
  XFER_MAX_MB: 20,               // 사진 전달함: 파일 1개 최대 크기(MB)
  XFER_PER_DAY: 300              // 사진 전달함: 한 사람이 하루에 올릴 수 있는 파일 수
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
  ['home', '팀소개'], ['notice', '공지 보기'], ['kpi', 'KPI'], ['schedule', '일정 보기'], ['library', '자료실 보기'],
  ['praise', '칭찬 보기'], ['org', '조직도'], ['phone', '연락처'], ['voice', '건의함 보기'],
  ['transfer', '사진 전달'], ['post', '건의 작성'], ['writePraise', '칭찬 추천'], ['writeLibrary', '자료 올리기'],
  ['writeNotice', '공지 작성'], ['writeSchedule', '일정 작성'], ['answer', '건의 답변'], ['report', 'KPI 출력'], ['users', '회원 관리']
];
// 권한 탭에 칸이 없을 때 쓰는 기본값
const DEFAULT_PERMS = {
  '관리자': PERMS.map(p => p[0]),
  '직원': ['home', 'notice', 'kpi', 'schedule', 'library', 'praise', 'org', 'phone', 'voice', 'transfer', 'post', 'writePraise'],
  '게스트': ['home', 'notice', 'kpi', 'schedule', 'praise', 'org', 'voice']
};
const DEFAULT_DESC = { '관리자': '모든 기능', '직원': '우리 팀 직원', '게스트': '로그인 없이 둘러보기 (모두 끄면 둘러보기 버튼이 사라짐)' };
// 관리자만: 권한 탭에서 다른 역할에 O를 줘도 서버가 막음
const ADMIN_ONLY = ['report'];
const GUEST_NEVER = ['transfer', 'post', 'writePraise', 'writeLibrary', 'writeNotice', 'writeSchedule', 'answer', 'report', 'users'];
const ST = { OK: '승인', WAIT: '승인대기', STOP: '중지' };

/* ===================== API 입구 ===================== */
// 화면에서 호출할 수 있는 기능 목록 (이 목록에 없는 함수는 호출 불가)
const ACTIONS = {
  getBrand: getBrand, login: login, logout: logout, signup: signup, changePassword: changePassword,
  getSiteData: getSiteData, getPosts: getPosts, addPost: addPost, addComment: addComment, setPostVisible: setPostVisible,
  addNotice: addNotice, deleteNotice: deleteNotice, saveMyInfo: saveMyInfo,
  addEvent: addEvent, deleteEvent: deleteEvent, addLibrary: addLibrary, deleteLibrary: deleteLibrary, getLibraryFile: getLibraryFile, getLibraryPreview: getLibraryPreview,
  addPraise: addPraise, hidePraise: hidePraise,
  getTransfers: getTransfers, addTransfer: addTransfer, getTransferFile: getTransferFile, deleteTransfer: deleteTransfer,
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
// 사용자 탭: A 사번 | B 비밀번호 | C 이름 | D 권한 | E 상태 | F 소속 | G 가입일 | H 최근로그인 | I 이메일 | J 공지메일(Y/N)
const U = { SABUN: 0, PW: 1, NAME: 2, ROLE: 3, STATUS: 4, DEPT: 5, JOINED: 6, LAST: 7, EMAIL: 8, MAIL: 9 };
const UCOLS = 10;
function userSheet_() {
  const sh = sheet_(SHEET.USER);
  if (sh.getMaxColumns() < UCOLS) sh.insertColumnsAfter(sh.getMaxColumns(), UCOLS - sh.getMaxColumns());
  if (String(sh.getRange(1, 5).getValue()) !== '상태' || String(sh.getRange(1, 9).getValue()) !== '이메일') {
    sh.getRange(1, 1, 1, UCOLS).setValues([['사번', '비밀번호 (최초 비밀번호 입력 → 첫 로그인 때 본인이 변경, 변경 후에는 암호화)', '이름', '권한', '상태', '소속', '가입일', '최근 로그인', '이메일', '공지메일(Y/N)']]);
    sh.getRange(1, 1, 1, UCOLS).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
function users_() {
  const sh = userSheet_();
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, UCOLS).getDisplayValues()
    .map((r, i) => ({ row: i + 2, r: r, sabun: String(r[U.SABUN]).trim() }))
    .filter(u => u.sabun);
}
function findUser_(sabun) { sabun = String(sabun || '').trim().toUpperCase(); return users_().find(u => String(u.sabun).toUpperCase() === sabun) || null; }
function status_(u) { return String(u.r[U.STATUS]).trim() || ST.OK; }

function roleSheet_() {
  let sh = ss_().getSheetByName(SHEET.ROLE);
  if (!sh) {
    sh = ss_().insertSheet(SHEET.ROLE);
    writeRoles_(sh, ['관리자', '직원', '게스트'].map(n => ({ name: n, desc: DEFAULT_DESC[n], perms: defaultPerms_(n) })));
  }
  return sh;
}
function defaultPerms_(name) { const d = DEFAULT_PERMS[name] || []; const p = {}; PERMS.forEach(k => { p[k[0]] = d.indexOf(k[0]) >= 0; }); return p; }
function writeRoles_(sh, roles) {
  const width = PERMS.length + 2;
  if (sh.getMaxColumns() < width) sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
  sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), Math.max(sh.getLastColumn(), width)).clearContent();
  const rows = [['권한'].concat(PERMS.map(p => p[1])).concat(['설명'])].concat(roles.map(r =>
    [r.name].concat(PERMS.map(p => (r.perms[p[0]] && !(r.name === '게스트' && GUEST_NEVER.indexOf(p[0]) >= 0) && !(r.name !== '관리자' && ADMIN_ONLY.indexOf(p[0]) >= 0)) ? 'O' : 'X')).concat([r.desc || ''])));
  sh.getRange(1, 1, rows.length, width).setValues(rows);
  sh.getRange(1, 1, 1, width).setFontWeight('bold');
  sh.setFrozenRows(1);
}
let ROLE_CACHE = null;
/** 권한 탭을 머리글 이름으로 읽음 (칸 순서가 바뀌거나 새 칸이 없어도 동작) */
function roles_() {
  if (ROLE_CACHE) return ROLE_CACHE;
  const sh = roleSheet_(), out = {};
  const v = sh.getDataRange().getDisplayValues();
  const head = v[0].map(x => String(x).trim());
  const col = {}; PERMS.forEach(p => { col[p[0]] = head.indexOf(p[1]); });
  const dcol = head.indexOf('설명');
  v.slice(1).forEach(r => {
    const name = String(r[0]).trim(); if (!name) return;
    const def = defaultPerms_(name), p = { _desc: dcol >= 0 ? String(r[dcol] || '') : '' };
    PERMS.forEach(k => {
      p[k[0]] = col[k[0]] >= 0 ? /^(o|y|ㅇ|v|예|true|1)$/i.test(String(r[col[k[0]]]).trim()) : def[k[0]];
      if (name === '게스트' && GUEST_NEVER.indexOf(k[0]) >= 0) p[k[0]] = false;
      if (name !== '관리자' && ADMIN_ONLY.indexOf(k[0]) >= 0) p[k[0]] = false;
    });
    out[name] = p;
  });
  return (ROLE_CACHE = out);
}
function perms_(role) {
  const r = roles_()[role] || {}, p = {};
  PERMS.forEach(k => { p[k[0]] = !!r[k[0]]; });
  return p;
}

/** 처음 한 번 실행: 탭 만들기·머리글 정리·권한 허용(드라이브, 메일) */
function setup() {
  userSheet_();
  const sh = roleSheet_(); ROLE_CACHE = null;
  const cur = roles_();
  writeRoles_(sh, Object.keys(cur).map(n => ({ name: n, desc: cur[n]._desc || DEFAULT_DESC[n] || '', perms: cur[n] })));
  noticeSheet_(); eventSheet_(); librarySheet_(); praiseSheet_(); libFolder_(); xferSheet_(); xferFolder_();
  Logger.log('준비 완료. 메일 남은 발송량: ' + MailApp.getRemainingDailyQuota());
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
    userSheet_().appendRow(["'" + sabun, makePw_(pw), name, '직원', ST.WAIT, dept, new Date(), '', '', 'N']);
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
    config: { categories: CONFIG.CATEGORIES, statuses: CONFIG.STATUSES, libCategories: CONFIG.LIB_CATEGORIES, libMaxMb: CONFIG.LIB_MAX_MB,
      eventCategories: CONFIG.EVENT_CATEGORIES, praiseCategories: CONFIG.PRAISE_CATEGORIES, praisePerMonth: CONFIG.PRAISE_PER_MONTH },
    info: info,
    services: p.home ? rows_(SHEET.SERVICE).map(r => ({ group: r[0], title: r[1], desc: r[2], tags: r[3] })).filter(r => r.title) : [],
    teamSize: rows_(SHEET.ORG).filter(r => r[0] && r[1]).length,
    org: p.org ? rows_(SHEET.ORG).map(r => ({ id: r[0], name: r[1], title: r[2], part: r[3], parent: r[4], role: r[5],
      phone: p.phone ? String(r[6] || '').trim() : '' })).filter(r => r.id && r.name) : null,   // 연락처는 '연락처' 권한이 있을 때만 보냄
    kpi: (p.kpi || p.home) ? readKpi_(p.kpi) : null,
    activity: (p.kpi && !s.guest) ? readActivity_() : null,   // 활동기록(문제·대책·담당자)은 직원 이상만
    notices: p.notice ? readNotices_() : null,
    events: p.schedule ? readEvents_() : null,
    library: p.library ? readLibrary_() : null,
    praise: p.praise ? readPraise_(s) : null,
    me: s.guest ? null : { email: s.user.r[U.EMAIL] || '', mail: String(s.user.r[U.MAIL]).toUpperCase() !== 'N' && !!s.user.r[U.EMAIL] },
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

/** 활동기록 탭: A 날짜 | B 유형 | C 구분 | D 공정·장소 | E 내용(문제) | F 대책 | G 담당자 | H 상태 | I 완료일 | J 건수 | K 절감금액 | L 사진 */
function readActivity_() {
  const sh = ss_().getSheetByName('활동기록');
  if (!sh || sh.getLastRow() < 2) return [];
  const tz = ss_().getSpreadsheetTimeZone();
  const d = v => v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : String(v || '').trim().slice(0, 10);
  const t = v => String(v == null ? '' : v).trim();
  return sh.getDataRange().getValues().slice(1).map(r => {
    const photo = t(r[11]);
    return { date: d(r[0]), type: t(r[1]).replace(/\s/g, ''), sub: t(r[2]), place: t(r[3]), problem: t(r[4]).slice(0, 500), action: t(r[5]).slice(0, 500),
      owner: t(r[6]), status: t(r[7]), done: d(r[8]), count: num_(r[9]), saving: num_(r[10]), photo: /^https:\/\//.test(photo) ? photo : '' };
  }).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x.date) && x.type).slice(-1500);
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
    let mailed = 0, mailError = '';
    if (n.notify) { try { mailed = mailNotice_(title, body, s.name); } catch (e) { mailError = e.message; } }
    return { ok: true, id: String(id), mailed: mailed, mailError: mailError };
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


/* ===================== 내 정보 (이메일·공지 메일 받기) ===================== */
function saveMyInfo(token, d) {
  const s = session_(token);
  if (!s || s.guest || s.mustChange) return { ok: false, message: '로그인 후 바꿀 수 있습니다.' };
  const email = String(d && d.email || '').trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: '이메일 주소를 확인해 주세요.' };
  userSheet_().getRange(s.user.row, U.EMAIL + 1, 1, 2).setValues([[email, d && d.mail && email ? 'Y' : 'N']]);
  return { ok: true };
}

/** 새 공지를 '공지메일 Y' + '공지 보기' 권한이 있는 회원에게 메일로 보냄 (숨은참조) */
function mailNotice_(title, body, author) {
  const list = users_().filter(u => status_(u) === ST.OK && u.r[U.EMAIL] && String(u.r[U.MAIL]).toUpperCase() === 'Y'
    && perms_(String(u.r[U.ROLE]).trim() || '직원').notice).map(u => String(u.r[U.EMAIL]).trim());
  const to = list.filter((v, i, a) => a.indexOf(v) === i);
  if (!to.length) return 0;
  if (MailApp.getRemainingDailyQuota() < to.length) throw new Error('오늘 보낼 수 있는 메일 수를 넘었습니다.');
  const team = readInfo_()['팀명'] || '팀';
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const html = '<div style="font-family:sans-serif;max-width:560px">' +
    '<div style="background:#1b2a6b;color:#fff;padding:14px 18px;border-radius:10px 10px 0 0;font-weight:700">' + esc(team) + ' 새 공지</div>' +
    '<div style="border:1px solid #e3e6ef;border-top:0;padding:18px;border-radius:0 0 10px 10px">' +
    '<h2 style="margin:0 0 10px;font-size:18px">' + esc(title) + '</h2>' +
    '<div style="white-space:pre-wrap;line-height:1.6;color:#333">' + esc(body.length > 600 ? body.slice(0, 600) + '…' : body) + '</div>' +
    '<p style="margin-top:18px"><a href="' + CONFIG.SITE_URL + '/#notice" style="background:#e8692a;color:#fff;padding:10px 16px;border-radius:20px;text-decoration:none;font-weight:700">홈페이지에서 보기</a></p>' +
    '<p style="color:#999;font-size:12px">작성: ' + esc(author) + ' · 메일을 그만 받으려면 홈페이지 [내 정보]에서 끄세요.</p></div></div>';
  MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), bcc: to.join(','), subject: '[' + team + ' 공지] ' + title, htmlBody: html, name: team });
  return to.length;
}

/* ===================== 일정 (달력) ===================== */
// 일정 탭: A 번호 | B 시작일 | C 종료일 | D 시간 | E 제목 | F 분류 | G 장소 | H 메모 | I 작성자
function eventSheet_() { return ensureSheet_('일정', ['번호', '시작일', '종료일', '시간', '제목', '분류', '장소', '메모', '작성자']); }
function readEvents_() {
  const sh = eventSheet_();
  if (sh.getLastRow() < 2) return [];
  const tz = ss_().getSpreadsheetTimeZone();
  const d = v => v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : String(v).trim();
  return sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues().filter(r => r[0] !== '' && r[1] !== '' && r[4])
    .map(r => ({ id: String(r[0]), start: d(r[1]), end: d(r[2]) || d(r[1]), time: String(r[3]), title: String(r[4]),
      category: String(r[5]), place: String(r[6]), memo: String(r[7]), author: String(r[8]) }));
}
function addEvent(token, ev) {
  const s = session_(token);
  if (!s || s.mustChange || !s.perms.writeSchedule) return { ok: false, message: '일정을 쓸 권한이 없습니다.' };
  const re = /^\d{4}-\d{2}-\d{2}$/;
  const start = String(ev && ev.start || ''), end = String(ev && ev.end || '') || start;
  if (!re.test(start) || !re.test(end) || end < start) return { ok: false, message: '날짜를 확인해 주세요.' };
  const title = clean_(ev.title, 60); if (!title) return { ok: false, message: '제목을 입력하세요.' };
  const cat = CONFIG.EVENT_CATEGORIES.indexOf(ev.category) >= 0 ? ev.category : '기타';
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = eventSheet_();
    const row = ["'" + start, "'" + end, clean_(ev.time, 30), title, cat, clean_(ev.place, 40), clean_(ev.memo, 500), s.name];
    if (ev.id) {
      const r = findRowById_(sh, ev.id); if (!r) return { ok: false, message: '일정을 찾을 수 없습니다.' };
      sh.getRange(r, 2, 1, 8).setValues([row]); return { ok: true, id: String(ev.id) };
    }
    const id = nextId_(sh);
    sh.appendRow([id].concat(row));
    return { ok: true, id: String(id) };
  } finally { lock.releaseLock(); }
}
function deleteEvent(token, id) {
  const s = session_(token);
  if (!s || s.mustChange || !s.perms.writeSchedule) return { ok: false, message: '일정을 지울 권한이 없습니다.' };
  const sh = eventSheet_(), r = findRowById_(sh, id);
  if (!r) return { ok: false, message: '일정을 찾을 수 없습니다.' };
  sh.deleteRow(r); return { ok: true };
}

/* ===================== 자료실 ===================== */
// 자료실 탭: A 번호 | B 등록일 | C 분류 | D 제목 | E 내용 | F 작성자 | G 첨부(파일ID|이름|크기 ;로 구분) | H 링크 | I 공개(Y/N)
function librarySheet_() { return ensureSheet_('자료실', ['번호', '등록일', '분류', '제목', '내용', '작성자', '첨부파일', '링크', '공개(Y/N)']); }
function libFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('lib_folder');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder((readInfo_()['팀명'] || '팀') + ' 홈페이지 자료실 (지우지 마세요)');
  props.setProperty('lib_folder', f.getId());
  return f;
}
function readLibrary_() {
  const sh = librarySheet_();
  if (sh.getLastRow() < 2) return [];
  const tz = ss_().getSpreadsheetTimeZone();
  const d = v => v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : String(v).slice(0, 10);
  return sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues()
    .filter(r => r[0] !== '' && String(r[8]).toUpperCase() !== 'N')
    .map(r => ({ id: String(r[0]), date: d(r[1]), category: String(r[2]), title: String(r[3]), body: String(r[4]), author: String(r[5]),
      files: String(r[6] || '').split(';').filter(x => x).map(x => { const p = x.split('|'); return { id: p[0], name: p[1] || '파일', size: Number(p[2]) || 0 }; }),
      link: String(r[7] || '') }))
    .reverse();
}
function addLibrary(token, d) {
  const s = session_(token);
  if (!s || s.mustChange || !s.perms.writeLibrary) return { ok: false, message: '자료를 올릴 권한이 없습니다.' };
  const title = clean_(d && d.title, 100);
  if (!title) return { ok: false, message: '제목을 입력하세요.' };
  const cat = CONFIG.LIB_CATEGORIES.indexOf(d.category) >= 0 ? d.category : '기타';
  const link = String(d.link || '').trim();
  if (link && !/^https?:\/\//.test(link)) return { ok: false, message: '링크는 http:// 또는 https:// 로 시작해야 합니다.' };
  const files = Array.isArray(d.files) ? d.files.slice(0, 5) : [];
  if (!files.length && !link && !clean_(d.body, 5000)) return { ok: false, message: '파일, 링크, 내용 중 하나는 있어야 합니다.' };
  const saved = [];
  if (files.length) {
    const folder = libFolder_();
    for (const f of files) {
      const bytes = Utilities.base64Decode(String(f.data || ''));
      if (bytes.length > CONFIG.LIB_MAX_MB * 1048576) return { ok: false, message: f.name + ': ' + CONFIG.LIB_MAX_MB + 'MB 이하만 올릴 수 있습니다.' };
      const name = String(f.name || '파일').replace(/[|;\\/]/g, '_').slice(0, 120);
      const file = folder.createFile(Utilities.newBlob(bytes, String(f.mime || 'application/octet-stream'), name));
      saved.push(file.getId() + '|' + name + '|' + bytes.length);
    }
  }
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = librarySheet_(), id = nextId_(sh);
    sh.appendRow([id, new Date(), cat, title, clean_(d.body, 5000), s.name, saved.join(';'), link, 'Y']);
    return { ok: true, id: String(id) };
  } finally { lock.releaseLock(); }
}
/** 자료 내리기
 *  mode 없음  : 목록에서만 내림 → 첨부파일은 자료실 폴더 안 '내린 자료' 폴더로 옮김 (되살릴 수 있음)
 *  mode 'trash': 완전 삭제 → 첨부파일과 미리보기 파일을 드라이브 휴지통으로 (30일 뒤 구글이 영구 삭제)
 *               관리자 또는 올린 사람만 가능 */
function deleteLibrary(token, id, mode) {
  const s = session_(token);
  if (!s || s.mustChange || !s.perms.writeLibrary) return { ok: false, message: '권한이 없습니다.' };
  const sh = librarySheet_(), r = findRowById_(sh, id);
  if (!r) return { ok: false, message: '자료를 찾을 수 없습니다.' };
  const row = sh.getRange(r, 1, 1, 9).getValues()[0];
  const files = String(row[6] || '').split(';').filter(x => x);
  if (mode === 'trash') {
    if (!s.perms.users && String(row[5]).trim() !== String(s.name).trim())
      return { ok: false, message: '완전 삭제는 관리자나 자료를 올린 사람만 할 수 있습니다.' };
    const props = PropertiesService.getScriptProperties();
    let n = 0;
    files.forEach(x => {
      const fid = x.split('|')[0];
      try { DriveApp.getFileById(fid).setTrashed(true); n++; } catch (e) {}
      const pv = props.getProperty('pv_' + fid);
      if (pv) { try { DriveApp.getFileById(pv).setTrashed(true); } catch (e) {} props.deleteProperty('pv_' + fid); }
    });
    sh.getRange(r, 7).setValue('');            // 첨부 기록도 지움
    sh.getRange(r, 9).setValue('N');
    sh.getRange(r, 5).setValue('(완전 삭제됨 · ' + s.name + ' · ' + Utilities.formatDate(new Date(), ss_().getSpreadsheetTimeZone(), 'yyyy-MM-dd') + ')');
    return { ok: true, trashed: n };
  }
  sh.getRange(r, 9).setValue('N');   // 목록에서 숨김
  // 첨부파일은 지우지 않고 자료실 폴더 안 '내린 자료' 폴더로 옮김 (실수로 내려도 되살릴 수 있게)
  if (files.length) {
    const sub = subFolder_(libFolder_(), '내린 자료 (필요 없으면 지워도 됨)');
    files.forEach(x => { try { DriveApp.getFileById(x.split('|')[0]).moveTo(sub); } catch (e) {} });
  }
  return { ok: true, moved: files.length };
}
function subFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
/** 파일 내려받기: 자료실 권한이 있는 사람에게만, 그 글에 붙은 파일만 */
function getLibraryFile(token, id, fileId) {
  const s = session_(token);
  if (!s || s.mustChange || !s.perms.library) return { ok: false, message: '자료실을 볼 권한이 없습니다.' };
  const item = readLibrary_().find(x => x.id === String(id));
  if (!item || !item.files.some(f => f.id === fileId)) return { ok: false, message: '파일을 찾을 수 없습니다.' };
  const blob = DriveApp.getFileById(fileId).getBlob();
  return { ok: true, name: blob.getName(), mime: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) };
}

/** 미리보기: 사진·PDF·글은 그대로, 엑셀·워드·파워포인트는 PDF로 바꿔서 (한 번 바꾼 것은 저장해 두고 다시 씀) */
const PV_KIND = {
  doc: 'application/vnd.google-apps.document', docx: 'application/vnd.google-apps.document', rtf: 'application/vnd.google-apps.document', odt: 'application/vnd.google-apps.document',
  xls: 'application/vnd.google-apps.spreadsheet', xlsx: 'application/vnd.google-apps.spreadsheet', xlsm: 'application/vnd.google-apps.spreadsheet', csv: 'application/vnd.google-apps.spreadsheet', ods: 'application/vnd.google-apps.spreadsheet',
  ppt: 'application/vnd.google-apps.presentation', pptx: 'application/vnd.google-apps.presentation', odp: 'application/vnd.google-apps.presentation'
};
function getLibraryPreview(token, id, fileId) {
  const s = session_(token);
  if (!s || s.mustChange || !s.perms.library) return { ok: false, message: '자료실을 볼 권한이 없습니다.' };
  const item = readLibrary_().find(x => x.id === String(id));
  const meta = item && item.files.find(f => f.id === fileId);
  if (!meta) return { ok: false, message: '파일을 찾을 수 없습니다.' };
  const ext = (String(meta.name).match(/\.([a-z0-9]+)$/i) || [])[1];
  const e = ext ? ext.toLowerCase() : '';
  const out = (kind, blob) => ({ ok: true, kind: kind, name: meta.name, mime: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) });
  if (/^(jpe?g|png|gif|webp|bmp)$/.test(e)) return out('image', DriveApp.getFileById(fileId).getBlob());
  if (e === 'pdf') return out('pdf', DriveApp.getFileById(fileId).getBlob());
  if (/^(txt|log|md)$/.test(e)) return out('text', DriveApp.getFileById(fileId).getBlob());
  if (!PV_KIND[e]) return { ok: true, kind: 'none', name: meta.name };
  const props = PropertiesService.getScriptProperties(), key = 'pv_' + fileId;
  const cached = props.getProperty(key);
  if (cached) { try { return out('pdf', DriveApp.getFileById(cached).getBlob()); } catch (err) { props.deleteProperty(key); } }
  try {
    const pdf = toPdf_(fileId, PV_KIND[e], meta.name);
    const saved = subFolder_(libFolder_(), '미리보기 (자동 생성)').createFile(pdf);
    props.setProperty(key, saved.getId());
    return out('pdf', pdf);
  } catch (err) {
    return { ok: true, kind: 'none', name: meta.name, message: '이 파일은 미리보기로 바꾸지 못했습니다. 내려받아서 열어 주세요.' };
  }
}
/** 오피스 파일 → 구글 문서로 임시 변환 → PDF → 임시 파일은 휴지통 */
function toPdf_(fileId, gmime, name) {
  const auth = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
  const res = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + fileId + '/copy?fields=id', {
    method: 'post', contentType: 'application/json', headers: auth, muteHttpExceptions: true,
    payload: JSON.stringify({ name: '_미리보기_임시_' + name, mimeType: gmime })
  });
  if (res.getResponseCode() !== 200) throw new Error('변환 실패 ' + res.getResponseCode());
  const tmp = JSON.parse(res.getContentText()).id;
  try {
    let blob;
    if (gmime === 'application/vnd.google-apps.spreadsheet') {
      // 엑셀은 가로·폭 맞춤·눈금선 없이
      blob = UrlFetchApp.fetch('https://docs.google.com/spreadsheets/d/' + tmp + '/export?format=pdf&portrait=false&fitw=true&gridlines=false&sheetnames=true&printtitle=false&pagenum=UNDEFINED',
        { headers: auth, muteHttpExceptions: true }).getBlob();
    } else {
      blob = DriveApp.getFileById(tmp).getAs('application/pdf');
    }
    return blob.setName(String(name).replace(/\.[^.]+$/, '') + '.pdf');
  } finally {
    try { DriveApp.getFileById(tmp).setTrashed(true); } catch (e) {}
  }
}

/* ===================== 칭찬 릴레이 (익명 추천) ===================== */
// 칭찬 탭: A 번호 | B 일시 | C 월(yyyy-MM) | D 대상 이름 | E 대상 번호(조직도) | F 분야 | G 내용 | H 추천자 키(암호화, 중복 방지용) | I 공개(Y/N)
function praiseSheet_() { return ensureSheet_('칭찬', ['번호', '일시', '월', '대상', '대상번호', '분야', '내용', '추천자키(익명)', '공개(Y/N)']); }
function voterKey_(sabun, month) {
  const props = PropertiesService.getScriptProperties();
  let salt = props.getProperty('praise_salt');
  if (!salt) { salt = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('praise_salt', salt); }
  return hash_(sabun + '@' + month, salt).slice(0, 24);
}
function month_() { return Utilities.formatDate(new Date(), ss_().getSpreadsheetTimeZone(), 'yyyy-MM'); }
function praiseRows_() {
  const sh = praiseSheet_();
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 9).getDisplayValues().map((r, i) => ({ row: i + 2, r: r })).filter(x => x.r[0] !== '');
}
function readPraise_(s) {
  const month = month_(), admin = s.perms.users;
  const myKey = (!s.guest && s.sabun) ? voterKey_(s.sabun, month) : '';
  const rows = praiseRows_();
  const mine = rows.filter(x => myKey && x.r[2] === month && x.r[7] === myKey);
  return {
    month: month,
    items: rows.filter(x => String(x.r[8]).toUpperCase() !== 'N' || admin).map(x => ({
      id: x.r[0], date: String(x.r[1]).slice(0, 10), month: x.r[2], name: x.r[3], target: x.r[4], category: x.r[5], text: x.r[6],
      hidden: String(x.r[8]).toUpperCase() === 'N' })).reverse(),
    myCount: mine.length, myTargets: mine.map(x => x.r[4]),
    targets: s.perms.writePraise ? rows_(SHEET.ORG).filter(r => r[0] && r[1]).map(r => ({ id: String(r[0]), name: r[1], title: r[2], part: r[3] || '팀장' })) : []
  };
}
function addPraise(token, d) {
  const s = session_(token);
  if (!s || s.mustChange || s.guest || !s.perms.writePraise) return { ok: false, message: '추천 권한이 없습니다. 직원 로그인 후 추천해 주세요.' };
  const t = rows_(SHEET.ORG).find(r => String(r[0]) === String(d && d.target));
  if (!t) return { ok: false, message: '추천할 사람을 골라주세요.' };
  if (String(t[1]).trim() === String(s.name).trim()) return { ok: false, message: '본인은 추천할 수 없습니다.' };
  const text = clean_(d.text, 500);
  if (text.length < 5) return { ok: false, message: '추천 이유를 5자 이상 적어주세요.' };
  const cat = CONFIG.PRAISE_CATEGORIES.indexOf(d.category) >= 0 ? d.category : '기타';
  const month = month_(), key = voterKey_(s.sabun, month);
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const mine = praiseRows_().filter(x => x.r[2] === month && x.r[7] === key);
    if (mine.length >= CONFIG.PRAISE_PER_MONTH) return { ok: false, message: '이번 달 추천을 모두 사용했습니다. (한 달에 ' + CONFIG.PRAISE_PER_MONTH + '번)' };
    if (mine.some(x => x.r[4] === String(t[0]))) return { ok: false, message: '이번 달에 이미 추천한 사람입니다.' };
    const sh = praiseSheet_(), id = nextId_(sh);
    sh.appendRow([id, "'" + Utilities.formatDate(new Date(), ss_().getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm'), "'" + month, t[1], "'" + t[0], cat, text, key, 'Y']);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function hidePraise(token, id, hide) {
  const s = session_(token);
  if (!s || s.mustChange || !s.perms.users) return { ok: false, message: '관리자만 숨길 수 있습니다.' };
  const r = praiseRows_().find(x => x.r[0] === String(id));
  if (!r) return { ok: false, message: '찾을 수 없습니다.' };
  praiseSheet_().getRange(r.row, 9).setValue(hide === false ? 'Y' : 'N');
  return { ok: true };
}

/* ===================== 사진 전달함 (휴대폰 ↔ PC ↔ 팀원) ===================== */
// 사진전달 탭: A 번호 | B 올린시각(ms) | C 묶음 | D 보낸사번 | E 보낸이 | F 받는사람(ME=나에게 / ALL=팀 전체 / 사번,사번) | G 메모 | H 파일ID | I 파일명 | J 크기 | K 미리보기 | L 상태(Y/N)
// · 보낸 사람과 받는 사람만 볼 수 있고, CONFIG.XFER_KEEP_DAYS 일이 지나면 드라이브 파일까지 자동으로 지웁니다.
function xferSheet_() { return ensureSheet_('사진전달', ['번호', '올린시각', '묶음', '보낸사번', '보낸이', '받는사람', '메모', '파일ID', '파일명', '크기', '미리보기', '상태(Y/N)']); }
function xferFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('xfer_folder');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder((readInfo_()['팀명'] || '팀') + ' 사진 전달함 (자동 삭제 · 지우지 마세요)');
  props.setProperty('xfer_folder', f.getId());
  return f;
}
function me_(s) { return String(s.user.sabun).trim().toUpperCase(); }
function xferRows_() {
  const sh = xferSheet_();
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 12).getValues().map((r, i) => ({
    row: i + 2, id: String(r[0]), ts: Number(r[1]) || 0, batch: String(r[2]), from: String(r[3]).toUpperCase(), fromName: String(r[4]),
    to: String(r[5]), memo: String(r[6]), fileId: String(r[7]), name: String(r[8]), size: Number(r[9]) || 0, thumb: String(r[10] || ''),
    live: String(r[11]).toUpperCase() !== 'N' })).filter(x => x.id !== '');
}
function xferVisible_(x, me) {
  if (x.from === me) return true;
  if (x.to === 'ALL') return true;
  if (x.to === 'ME') return false;
  return x.to.toUpperCase().split(',').indexOf(me) >= 0;
}
/** 보관 기간이 지난 사진 지우기 (한 시간에 한 번만 검사) */
function cleanupXfer_() {
  const cache = CacheService.getScriptCache();
  if (cache.get('xfer_clean')) return;
  cache.put('xfer_clean', '1', 3600);
  const limit = Date.now() - CONFIG.XFER_KEEP_DAYS * 864e5, sh = xferSheet_();
  xferRows_().filter(x => x.live && x.ts < limit).forEach(x => {
    try { DriveApp.getFileById(x.fileId).setTrashed(true); } catch (e) {}
    sh.getRange(x.row, 11, 1, 2).setValues([['', 'N']]);
  });
}
function getTransfers(token) {
  const s = session_(token);
  if (!s || s.mustChange || s.guest || !s.perms.transfer) return { ok: false, message: '사진 전달 권한이 없습니다. 직원 로그인 후 사용하세요.' };
  cleanupXfer_();
  const me = me_(s), names = {};
  const people = users_().filter(u => status_(u) === ST.OK).map(u => {
    const sb = String(u.sabun).trim().toUpperCase(); names[sb] = String(u.r[U.NAME]);
    return { sabun: sb, name: String(u.r[U.NAME]), dept: String(u.r[U.DEPT] || '') }; }).filter(p => p.sabun !== me);
  const items = xferRows_().filter(x => x.live && xferVisible_(x, me)).reverse().slice(0, 300).map(x => ({
    id: x.id, ts: x.ts, batch: x.batch, mine: x.from === me, fromName: x.fromName, to: x.to,
    toLabel: x.to === 'ME' ? '나에게' : x.to === 'ALL' ? '팀 전체' : x.to.split(',').map(sb => names[sb.toUpperCase()] || sb).join(', '),
    memo: x.memo, name: x.name, size: x.size, thumb: x.thumb }));
  return { ok: true, items: items, people: people, keepDays: CONFIG.XFER_KEEP_DAYS, maxMb: CONFIG.XFER_MAX_MB };
}
function addTransfer(token, d) {
  const s = session_(token);
  if (!s || s.mustChange || s.guest || !s.perms.transfer) return { ok: false, message: '사진 전달 권한이 없습니다.' };
  d = d || {};
  const me = me_(s);
  const cache = CacheService.getScriptCache(), ck = 'xfer_n_' + me + '_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd');
  const n = Number(cache.get(ck) || 0);
  if (n >= CONFIG.XFER_PER_DAY) return { ok: false, message: '오늘 올릴 수 있는 수(' + CONFIG.XFER_PER_DAY + '개)를 넘었습니다.' };
  let to = String(d.to || 'ME');
  if (to !== 'ME' && to !== 'ALL') {
    const ok = {}; users_().filter(u => status_(u) === ST.OK).forEach(u => { ok[String(u.sabun).trim().toUpperCase()] = 1; });
    const list = String(to).toUpperCase().split(',').map(x => x.trim()).filter(x => x && ok[x] && x !== me).slice(0, 40);
    if (!list.length) return { ok: false, message: '받는 사람을 골라주세요.' };
    to = list.join(',');
  }
  const bytes = Utilities.base64Decode(String(d.data || ''));
  if (!bytes.length) return { ok: false, message: '파일이 비어 있습니다.' };
  if (bytes.length > CONFIG.XFER_MAX_MB * 1048576) return { ok: false, message: CONFIG.XFER_MAX_MB + 'MB 이하만 올릴 수 있습니다.' };
  const name = String(d.name || '사진.jpg').replace(/[\\\/:*?"<>|]/g, '_').slice(0, 120);
  const thumb = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(String(d.thumb || '')) && String(d.thumb).length < 45000 ? String(d.thumb) : '';
  const file = xferFolder_().createFile(Utilities.newBlob(bytes, String(d.mime || 'application/octet-stream'), name));
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = xferSheet_(), id = nextId_(sh);
    sh.appendRow([id, Date.now(), clean_(d.batch, 40), "'" + me, s.name, "'" + to, clean_(d.memo, 200), file.getId(), name, bytes.length, thumb, 'Y']);
    cache.put(ck, String(n + 1), 86400);
    return { ok: true, id: String(id) };
  } finally { lock.releaseLock(); }
}
function getTransferFile(token, id) {
  const s = session_(token);
  if (!s || s.mustChange || s.guest || !s.perms.transfer) return { ok: false, message: '사진 전달 권한이 없습니다.' };
  const x = xferRows_().find(r => r.id === String(id));
  if (!x || !x.live || !xferVisible_(x, me_(s))) return { ok: false, message: '파일을 찾을 수 없습니다. (보관 기간이 지났거나 삭제됨)' };
  const blob = DriveApp.getFileById(x.fileId).getBlob();
  return { ok: true, name: x.name, mime: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) };
}
/** 지우기: 보낸 사람 또는 회원 관리 권한자 */
function deleteTransfer(token, id) {
  const s = session_(token);
  if (!s || s.mustChange || s.guest || !s.perms.transfer) return { ok: false, message: '권한이 없습니다.' };
  const x = xferRows_().find(r => r.id === String(id));
  if (!x || !x.live) return { ok: true };
  if (x.from !== me_(s) && !s.perms.users) return { ok: false, message: '보낸 사람만 지울 수 있습니다.' };
  try { DriveApp.getFileById(x.fileId).setTrashed(true); } catch (e) {}
  xferSheet_().getRange(x.row, 11, 1, 2).setValues([['', 'N']]);
  return { ok: true };
}

/* ===================== 공통 도우미 (탭) ===================== */
function ensureSheet_(name, head) {
  let sh = ss_().getSheetByName(name);
  if (!sh) {
    sh = ss_().insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
function nextId_(sh) {
  const ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().flat().map(Number).filter(x => x) : [];
  return (ids.length ? Math.max.apply(null, ids) : 0) + 1;
}
function findRowById_(sh, id) {
  if (sh.getLastRow() < 2) return 0;
  const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().flat().map(String);
  const i = ids.indexOf(String(id));
  return i < 0 ? 0 : i + 2;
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
      dept: u.r[U.DEPT], joined: u.r[U.JOINED], last: u.r[U.LAST], email: u.r[U.EMAIL], initial: !isHashed_(u.r[U.PW]), me: u.sabun === s.sabun })),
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
    userSheet_().appendRow(["'" + sabun, "'" + pw, clean_(d.name, 20), d.role, ST.OK, clean_(d.dept, 30), new Date(), '', String(d.email || '').trim(), d.email ? 'Y' : 'N']);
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
  const names = {};
  for (const r of roles) {
    const name = clean_(r.name, 20);
    if (!name || names[name]) return { ok: false, message: '권한 이름이 비었거나 겹칩니다: ' + (name || '(빈칸)') };
    names[name] = r;
  }
  if (!names['게스트']) return { ok: false, message: "'게스트' 권한 줄은 지울 수 없습니다. (모두 끄면 둘러보기가 꺼집니다)" };
  const mine = names[s.role];
  if (!mine || !mine.perms || !mine.perms.users) return { ok: false, message: '내 권한(' + s.role + ')의 회원 관리를 끄면 다시 켤 수 없어서 저장하지 않았습니다.' };
  const used = users_().map(u => String(u.r[U.ROLE]).trim() || '직원').filter(n => !names[n]);
  if (used.length) return { ok: false, message: '아직 회원이 쓰고 있는 권한은 지울 수 없습니다: ' + used.filter((v, i, a) => a.indexOf(v) === i).join(', ') };
  writeRoles_(roleSheet_(), roles.map(r => ({ name: clean_(r.name, 20), desc: clean_(r.desc, 100), perms: r.perms || {} })));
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
