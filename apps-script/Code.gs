/**
 * 팀 홈페이지 - 데이터 API (Google Apps Script)
 * 화면(GitHub Pages)이 이 API에 요청하면 구글 시트 데이터를 주고받습니다.
 * [설치] 이 파일 전체를 Apps Script 의 Code.gs 에 붙여넣고 저장
 *        → 배포 → 배포 관리 → 수정(연필) → 버전: 새 버전 → 배포
 *
 * 시트 탭: 팀소개, 업무소개, 조직도, KPI, 월간입력, 공지사항, 일정, 자료실, 칭찬, 건의사항, 처리댓글, 사용자, 권한, 사진전달, 재고실사, 재고실사기록, 잠재위험, 지게차, 지게차점검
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
  XFER_PER_DAY: 300,             // 사진 전달함: 한 사람이 하루에 올릴 수 있는 파일 수
  STOCK_LOCK_MIN: 30,            // 재고실사: '실사중' 잠금이 자동으로 풀리는 시간(분)
  STOCK_MAX_ROWS: 5000,          // 재고실사: 한 번에 등록할 수 있는 줄 수
  HAZARD_AREAS: ['물류창고', '공장동', '전극동', '사무실', '기타'],        // 잠재위험: 공정 (엑셀 [설정] 시트와 같게)
  HAZARD_KINDS: ['설비', '지게차', '작업방법', '환경', '기타'],       // 잠재위험: 분류 (엑셀 [설정] 시트와 같게)
  S5_KINDS: ['정리', '정돈', '청소', '청결', '습관화', '3정'],          // 3정5S: 해당 항목
  MISS_KINDS: ['오불출', '납입이상'],                                 // 오불출·납입이상: 구분
  FORK_ITEMS: ['브레이크 (페달, 작동, 주차)', '유압 시스템 (리프팅, 틸팅, 조향)', '리프트 체인 (장력, 좌우 평행)', '타이어 (마모, 손상)', '허브 볼트 (조임 상태)',
    '경광등 (이상 유무)', '후진등 (점등)', '브레이크등 (점등)', '전조등 (점등)', '경음기 (음량, 후진 경보음)', '축전지 (배선 손상, 정리 상태)', '안전벨트 (자동 감김)', '키박스 (키 ON에서 빠지는지)',
    '포크 · 마스트 (휨, 균열, 누유)', '방향지시기 · 후미등 (점등)', '헤드가드 · 백레스트 (파손, 고정)'],   // 지게차 점검 항목: 현장 점검표 13개 + 앱에 있던 3개
  HAZARD_MAX_PICS: 4             // 잠재위험: 한 번에 올릴 수 있는 사진 수
};

/** 데이터를 읽는 구글 시트 ID (시트 주소의 /d/ 와 /edit 사이) */
const SHEET_ID = '10eVY9qtVZr7q74bdP6Ell9_Uy4ZLEew95MT0Xgia1Cc';
let SS_CACHE = null;   // 한 번 실행하는 동안 시트를 여러 번 열지 않게
function ss_() { return SS_CACHE || (SS_CACHE = SpreadsheetApp.openById(SHEET_ID)); }

const SHEET = {
  INFO: '팀소개', SERVICE: '업무소개', ORG: '조직도', KPI: 'KPI', MONTHLY: '월간입력',
  NOTICE: '공지사항', POST: '건의사항', COMMENT: '처리댓글', USER: '사용자', ROLE: '권한'
};

/* 권한 항목 (권한 탭의 B열부터 이 순서) */
const PERMS = [
  ['home', '팀소개'], ['notice', '공지 보기'], ['kpi', 'KPI'], ['schedule', '일정 보기'], ['library', '자료실 보기'],
  ['praise', '칭찬 보기'], ['org', '조직도'], ['phone', '연락처'], ['voice', '건의함 보기'],
  ['transfer', '사진 전달'], ['post', '건의 작성'], ['writePraise', '칭찬 추천'], ['writeLibrary', '자료 올리기'],
  ['writeNotice', '공지 작성'], ['writeSchedule', '일정 작성'], ['answer', '건의 답변'], ['report', 'KPI 출력'], ['users', '회원 관리'],
  ['stock', '재고실사'], ['stockAdmin', '재고실사 관리'], ['hazard', '잠재위험']
];
// 권한 탭에 칸이 없을 때 쓰는 기본값
const DEFAULT_PERMS = {
  '관리자': PERMS.map(p => p[0]),
  '직원': ['home', 'notice', 'kpi', 'schedule', 'library', 'praise', 'org', 'phone', 'voice', 'post', 'writePraise', 'stock', 'hazard'],
  '게스트': ['home', 'notice', 'kpi', 'schedule', 'praise', 'org', 'voice']
};
const DEFAULT_DESC = { '관리자': '모든 기능', '직원': '우리 팀 직원', '게스트': '로그인 없이 둘러보기 (모두 끄면 둘러보기 버튼이 사라짐)' };
// 관리자만: 권한 탭에서 다른 역할에 O를 줘도 서버가 막음
const ADMIN_ONLY = ['report', 'stockAdmin', 'transfer'];
const GUEST_NEVER = ['library', 'phone', 'transfer', 'post', 'writePraise', 'writeLibrary', 'writeNotice', 'writeSchedule', 'answer', 'report', 'users', 'stock', 'stockAdmin', 'hazard'];
const ST = { OK: '승인', WAIT: '승인대기', STOP: '중지' };

/* ===================== API 입구 ===================== */
// 화면에서 호출할 수 있는 기능 목록 (이 목록에 없는 함수는 호출 불가)
const ACTIONS = {
  getBrand: getBrand, login: login, logout: logout, signup: signup, changePassword: changePassword,
  getSiteData: getSiteData, saveKpi: saveKpi, getPosts: getPosts, addPost: addPost, addComment: addComment, setPostVisible: setPostVisible,
  addNotice: addNotice, deleteNotice: deleteNotice, saveMyInfo: saveMyInfo,
  addEvent: addEvent, deleteEvent: deleteEvent, addLibrary: addLibrary, deleteLibrary: deleteLibrary, getLibraryFile: getLibraryFile, getLibraryPreview: getLibraryPreview,
  addPraise: addPraise, hidePraise: hidePraise, backupDaily: backupDaily, getBackup: getBackup,
  getTransfers: getTransfers, addTransfer: addTransfer, turnTransfer: turnTransfer, getTransferFile: getTransferFile, deleteTransfer: deleteTransfer, deleteTransfers: deleteTransfers,
  getStock: getStock, getStockResult: getStockResult, startStock: startStock, assignStock: assignStock, claimStock: claimStock, releaseStock: releaseStock, saveStock: saveStock,
  getHazards: getHazards, getHazard: getHazard, getHazardPhoto: getHazardPhoto, addHazard: addHazard, doneHazard: doneHazard, reopenHazard: reopenHazard, deleteHazard: deleteHazard,
  getForks: getForks, saveFork: saveFork, deleteFork: deleteFork, addForkCheck: addForkCheck, confirmForkCheck: confirmForkCheck, fixForkCheck: fixForkCheck, deleteForkCheck: deleteForkCheck, getForkPhoto: getForkPhoto, getForkSign: getForkSign, getPostPhoto: getPostPhoto,
  getParts: getParts, getPartThumbs: getPartThumbs, getPartPhoto: getPartPhoto, addPartPhoto: addPartPhoto, okPartPhoto: okPartPhoto, deletePartPhoto: deletePartPhoto,
  getCsa: getCsa, getCsaLog: getCsaLog, getCsaDay: getCsaDay, saveCsaStock: saveCsaStock, saveCsa: saveCsa, saveCsaAll: saveCsaAll, saveCsaArea: saveCsaArea, importCsa: importCsa, addCsaReq: addCsaReq, doneCsaReq: doneCsaReq,
  recheckStock: recheckStock, endStock: endStock, reopenStock: reopenStock, deleteStock: deleteStock,
  listUsers: listUsers, saveUser: saveUser, addUser: addUser, resetPassword: resetPassword, deleteUser: deleteUser, saveRoles: saveRoles
};

/* ===================== 자료 기억하기 =====================
 * 첫 화면 자료를 시트에서 매번 읽지 않도록 MEMO_SEC 초 동안 구글 캐시에 둠 (사용자 탭은 기억하지 않고 매번 확인)
 * · 앱에서 등록·수정·삭제하면 바로 새로 읽음 (MEMO_KEEP 에 없는 기능은 모두 '바꾸는 기능'으로 봄)
 * · 시트를 직접 고치면 onEdit 가 새로 읽게 함. 줄 삭제처럼 onEdit 가 모르는 변경은 늦어도 MEMO_SEC 초 뒤 반영 */
const MEMO_SEC = 300, MEMO_CHUNK = 30000, MEMO_MAX = 12;
const MEMO_KEEP = ['backupDaily', 'getBackup', 'getBrand', 'login', 'logout', 'getSiteData', 'getPosts', 'getLibraryFile', 'getLibraryPreview', 'getTransfers', 'addTransfer', 'getTransferFile', 'turnTransfer', 'deleteTransfer', 'deleteTransfers',
  'getStock', 'getStockResult', 'claimStock', 'releaseStock', 'saveStock', 'assignStock', 'recheckStock', 'getHazards', 'getHazard', 'getHazardPhoto', 'getForks', 'getForkPhoto', 'getForkSign', 'getPostPhoto',
  'getParts', 'getPartThumbs', 'getPartPhoto', 'addPartPhoto', 'okPartPhoto', 'deletePartPhoto', 'listUsers', 'getCsa', 'getCsaLog', 'getCsaDay', 'saveCsaStock', 'saveCsa', 'saveCsaAll', 'addCsaReq', 'doneCsaReq'];
let MEMO = null, MEMO_OFF = true;   // doPost 의 읽기 기능에서만 켬
function memoKeys_(gen) { const k = []; for (let i = 0; i < MEMO_MAX; i++) k.push('memo_' + gen + '_' + i); return k; }
function memoLoad_() {
  const gen = PropertiesService.getScriptProperties().getProperty('memo_gen') || '0', keys = memoKeys_(gen);
  MEMO = { gen: gen, d: {}, dirty: false };
  try {
    const got = CacheService.getScriptCache().getAll(keys), first = got[keys[0]]; if (!first) return;
    const h = first.split('|', 2), n = Number(h[1]), pre = h[0] + '|' + h[1] + '|'; let t = '';   // 두 사람이 동시에 저장해 조각이 섞였으면 버림
    for (let i = 0; i < n; i++) { const c = got[keys[i]]; if (!c || c.indexOf(pre) !== 0) return; t += c.slice(pre.length); }
    MEMO.d = JSON.parse(t);
  } catch (e) { MEMO.d = {}; }
}
function memo_(key, fn) {
  if (MEMO_OFF) return fn();
  if (!MEMO) memoLoad_();
  const x = MEMO.d[key]; if (x && Date.now() - x.t < MEMO_SEC * 1000) return x.v;
  const v = fn(); MEMO.d[key] = { t: Date.now(), v: v }; MEMO.dirty = true; return v;
}
function memoSave_() {
  if (!MEMO || !MEMO.dirty) return;
  try {
    const t = JSON.stringify(MEMO.d), n = Math.ceil(t.length / MEMO_CHUNK); if (n > MEMO_MAX) return;
    const pre = Utilities.getUuid().slice(0, 8) + '|' + n + '|', keys = memoKeys_(MEMO.gen), o = {};
    for (let i = 0; i < n; i++) o[keys[i]] = pre + t.slice(i * MEMO_CHUNK, (i + 1) * MEMO_CHUNK);
    CacheService.getScriptCache().putAll(o, MEMO_SEC);
  } catch (e) {}
}
function memoBump_() { PropertiesService.getScriptProperties().setProperty('memo_gen', Date.now().toString(36) + Math.floor(Math.random() * 1000)); }
/** 시트를 손으로 고치면 구글이 자동으로 부르는 함수 (이름을 바꾸면 안 됨) */
function onEdit() { try { memoBump_(); } catch (e) {} }

function doPost(e) {
  let out, change = false;
  MEMO = null; MEMO_OFF = true; ROLE_CACHE = null; CSA_SH = {};
  try {
    const req = JSON.parse(e.postData.contents);
    const fn = ACTIONS[req.action];
    if (!fn) throw new Error('알 수 없는 요청');
    change = MEMO_KEEP.indexOf(req.action) < 0; MEMO_OFF = change;
    out = fn.apply(null, Array.isArray(req.args) ? req.args : []);
    if (!change) memoSave_();
  } catch (err) {
    out = { ok: false, message: '서버 오류: ' + err.message };
  }
  if (change) { try { SpreadsheetApp.flush(); memoBump_(); } catch (err) {} }   // 시트에 다 쓴 다음 새로 읽게 함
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
const U = { SABUN: 0, PW: 1, NAME: 2, ROLE: 3, STATUS: 4, DEPT: 5, JOINED: 6, LAST: 7, EMAIL: 8, MAIL: 9, CHAT: 10 };
const UCOLS = 11;
function userSheet_() {
  const sh = sheet_(SHEET.USER);
  if (sh.getMaxColumns() < UCOLS) sh.insertColumnsAfter(sh.getMaxColumns(), UCOLS - sh.getMaxColumns());
  if (String(sh.getRange(1, 5).getValue()) !== '상태' || String(sh.getRange(1, 9).getValue()) !== '이메일' || String(sh.getRange(1, 11).getValue()) !== '대화(Y/N)') {
    sh.getRange(1, 1, 1, UCOLS).setValues([['사번', '비밀번호 (최초 비밀번호 입력 → 첫 로그인 때 본인이 변경, 변경 후에는 암호화)', '이름', '권한', '상태', '소속', '가입일', '최근 로그인', '이메일', '공지메일(Y/N)', '대화(Y/N)']]);
    sh.getRange(1, 1, 1, UCOLS).setFontWeight('bold');
    sh.setFrozenRows(1);
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, UCOLS).getDisplayValues().forEach((r, i) => {   // 대화 칸이 처음 생길 때: 이미 쓰던 관리자는 그대로 쓰게
      if (String(r[U.ROLE]).trim() === '관리자' && !String(r[U.CHAT]).trim()) sh.getRange(i + 2, U.CHAT + 1).setValue('Y');
    });
  }
  return sh;
}
let USERS_SEEN = [];
function users_() {
  const v = sheet_(SHEET.USER).getDataRange().getDisplayValues(), h = v[0] || [];
  if (h[4] === '상태' && h[8] === '이메일' && h[10] === '대화(Y/N)')   // 머리글이 맞으면 한 번에 읽음
    return (USERS_SEEN = v.slice(1).map((r, i) => ({ row: i + 2, r: r.slice(0, UCOLS), sabun: String(r[U.SABUN]).trim() })).filter(u => u.sabun));
  const sh = userSheet_();
  if (sh.getLastRow() < 2) return [];
  return (USERS_SEEN = sh.getRange(2, 1, sh.getLastRow() - 1, UCOLS).getDisplayValues()
    .map((r, i) => ({ row: i + 2, r: r, sabun: String(r[U.SABUN]).trim() }))
    .filter(u => u.sabun));
}
function findUser_(sabun) { sabun = String(sabun || '').trim().toUpperCase(); return users_().find(u => String(u.sabun).toUpperCase() === sabun) || null; }
/** 대화·사진: 관리자 가운데 [사용자] 탭 대화 칸이 Y 인 사람만 */
function chatOk_(u) { return /^y$/i.test(String(u.r[U.CHAT] || '').trim()) && perms_(String(u.r[U.ROLE]).trim() || '직원').transfer; }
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
function roles_() { return ROLE_CACHE || (ROLE_CACHE = memo_('roles', readRoles_)); }
function readRoles_() {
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
  return out;
}
function perms_(role) {
  const r = roles_()[role] || {}, p = {};
  PERMS.forEach(k => { p[k[0]] = !!r[k[0]]; });
  return p;
}

/** 처음 한 번 실행: 탭 만들기·머리글 정리·권한 허용(드라이브, 메일) */
function setup() {
  memoBump_();
  userSheet_();
  const sh = roleSheet_(); ROLE_CACHE = null;
  const cur = roles_();
  writeRoles_(sh, Object.keys(cur).map(n => ({ name: n, desc: cur[n]._desc || DEFAULT_DESC[n] || '', perms: cur[n] })));
  noticeSheet_(); eventSheet_(); librarySheet_(); praiseSheet_(); libFolder_(); xferSheet_(); xferFolder_(); stockSheet_(); stockLogSheet_(); partSheet_(); partPicSheet_(); partFolder_(); hazardSheet_(); hazardFolder_();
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
  const p = perms_(role); p.transfer = p.transfer && chatOk_(u);
  return { token: token, sabun: s.sabun, name: String(u.r[U.NAME]), role: role, perms: p, user: u, raw: s };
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
/** scope 'field' = 퓨얼셀 현장 앱: 자료실·재고실사·잠재위험에 필요한 것만 보냄 / 'team' = 퓨얼셀팀 앱: 자료실은 빼고 보냄 */
function getSiteData(token, scope) {
  const s = session_(token);
  if (!s) return { ok: false, expired: true };
  if (s.mustChange) return { ok: false, mustChange: true };
  const p = s.perms, info = readInfo_(), work = scope === 'field' && !s.guest;
  const out = {
    ok: true,
    user: { name: s.name, role: s.role, guest: !!s.guest, perms: Object.assign({}, p, { parts: !!p.stock && !s.guest }) },   // parts: 자재 찾기 (재고실사 권한과 같음)
    config: { categories: CONFIG.CATEGORIES, statuses: CONFIG.STATUSES, libCategories: CONFIG.LIB_CATEGORIES, libMaxMb: CONFIG.LIB_MAX_MB,
      eventCategories: CONFIG.EVENT_CATEGORIES, praiseCategories: CONFIG.PRAISE_CATEGORIES, praisePerMonth: CONFIG.PRAISE_PER_MONTH },
    info: info,
    services: p.home && !work ? rowsM_(SHEET.SERVICE).map(r => ({ group: r[0], title: r[1], desc: r[2], tags: r[3] })).filter(r => r.title) : [],
    teamSize: work ? 0 : rowsM_(SHEET.ORG).filter(orgMan_).length,
    org: p.org && !work ? rowsM_(SHEET.ORG).map(r => ({ id: r[0], name: r[1], title: r[2], part: r[3], parent: r[4], role: r[5],
      phone: p.phone ? String(r[6] || '').trim() : '' })).filter(r => r.id && r.name) : null,   // 연락처는 '연락처' 권한이 있을 때만 보냄
    kpi: (p.kpi || p.home) && !work ? memo_(p.kpi ? 'kpi' : 'kpi0', () => readKpi_(p.kpi)) : null,
    activity: (p.kpi && !s.guest && !work) ? memo_('act', readActivity_) : null,   // 활동기록(문제·대책·담당자)은 직원 이상만
    notes: (p.kpi && !s.guest && !work) ? memo_('notes', () => readNotes_(info['KPI연도'])) : null,   // 월간 의견·미달 대책도 직원 이상만
    notices: p.notice && !work ? memo_('notice', readNotices_) : null,
    events: p.schedule && !work ? memo_('event', readEvents_) : null,
    library: p.library && scope !== 'team' ? memo_('lib', readLibrary_) : null,
    praise: p.praise && !work ? readPraise_(s) : null,
    me: s.guest ? null : { email: s.user.r[U.EMAIL] || '', mail: String(s.user.r[U.MAIL]).toUpperCase() !== 'N' && !!s.user.r[U.EMAIL] },
    posts: p.voice && !work ? readPosts_(s) : null
  };
  if (p.stock && !s.guest && scope !== 'team') { out.stock = memo_('stock', () => { const o = stockList_().find(x => x.open); return o ? { title: o.title } : null; }); }
  if (p.hazard && work) out.hazard = { open: memo_('hazard', () => hazardRows_().filter(x => x.r[HZ.ST] !== '완료').length) };
  if (p.hazard && !s.guest && (work || p.users)) out.fork = memo_('fork', forkToday_);   // 오늘 지게차 점검 현황 (관리자는 홈페이지에서도 이상을 봄)
  if (p.hazard && work) out.csaReq = csaReqN_();
  if (p.hazard && work) out.csa = memo_('csa', () => !!ss_().getSheetByName('CSA구역'));   // CSA 배치도가 준비되었는지
  if (p.hazard && !s.guest) out.month = memo_('hzmonth', hazardMonth_);   // 이번 달 잠재위험·3정5S 진행 상황 (직원 이상)
  if (p.report) out.kpiUpload = true;   // 화면에서 'KPI 엑셀 올리기' 버튼을 보여도 되는지
  if (p.users) out.sheetUrl = ss_().getUrl();   // 구글 시트 바로가기: 회원 관리 권한이 있는 관리자에게만
  if (!s.guest && bkDue_()) out.bk = true;   // 오늘 백업 전: 화면이 다 뜬 뒤 조용히 부름
  if (p.users) out.pendingUsers = USERS_SEEN.filter(u => status_(u) === ST.WAIT).length;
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

/** 월간의견 탭: A 연도 | B 월 | C 지표 | D 사유 | E 대책 | F 담당자 | G 완료 예정일 | H 상태. 지표가 '(주요 사항)'이면 그 달 전체 의견 */
const NOTE_HEAD = ['연도', '월', '지표', '사유', '대책', '담당자', '완료 예정일', '상태'];
function readNotes_(year) {
  const sh = ss_().getSheetByName('월간의견');
  if (!sh || sh.getLastRow() < 2) return [];
  const tz = ss_().getSpreadsheetTimeZone(), t = v => String(v == null ? '' : v).trim();
  return sh.getDataRange().getValues().slice(1).filter(r => t(r[0]) === t(year) && r[1] >= 1 && r[1] <= 12 && t(r[2])).map(r => ({ month: Number(r[1]), name: t(r[2]),
    why: t(r[3]).slice(0, 500), plan: t(r[4]).slice(0, 500), owner: t(r[5]), due: r[6] instanceof Date ? Utilities.formatDate(r[6], tz, 'yyyy-MM-dd') : t(r[6]).slice(0, 10), status: t(r[7]) })).slice(0, 300);
}
/** 올린 연도 줄만 바꾸고 다른 연도는 그대로 둠 */
function saveNotes_(notes, year) {
  const add = notes.filter(r => Array.isArray(r) && r.length === 7 && r[0] >= 1 && r[0] <= 12 && r[0] % 1 === 0 && r[1])
    .map(r => [year, r[0]].concat(r.slice(1).map((v, c) => txt_(String(v == null ? '' : v).slice(0, c === 1 || c === 2 ? 500 : 60)))));
  if (!add.length && !ss_().getSheetByName('월간의견')) return;
  const sh = ensureSheet_('월간의견', NOTE_HEAD), n = sh.getLastRow() - 1, old = n > 0 ? sh.getRange(2, 1, n, 8).getValues() : [];
  const all = old.filter(r => r.some(v => v !== '') && String(r[0]).trim() !== String(year)).map(r => r.map(v => typeof v === 'string' ? txt_(v) : v)).concat(add);
  if (sh.getMaxRows() < all.length + 1) sh.insertRowsAfter(sh.getMaxRows(), all.length + 1 - sh.getMaxRows());
  if (all.length) sh.getRange(2, 1, all.length, 8).setValues(all);
  if (n > all.length) sh.getRange(all.length + 2, 1, n - all.length, 8).clearContent();
}

function rowsM_(name) { return memo_('r_' + name, () => rows_(name)); }
/** 조직도 줄에 실제 사람이 있는지: 이름이 비었거나 '공석'이면 인원과 칭찬 대상에서 뺌 */
function orgMan_(r) { return !!r[0] && !!r[1] && String(r[1]).trim() !== '공석'; }

function readInfo_() {
  const o = {};
  rowsM_(SHEET.INFO).forEach(r => { if (r[0]) o[String(r[0]).trim()] = r[1]; });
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

/* ===================== KPI 엑셀 올리기 (관리자) =====================
 * 화면에서 엑셀 파일의 숫자만 읽어 보냄. 엑셀 파일 자체는 저장하지 않음
 * d = {year, kpis:[{name, target, desc, months[12]}], detail:[{name, item, months[12]}], acts:[[날짜…사진 12칸]] 또는 null, confirmYear}
 * 연도가 바뀌면 [월간입력]·[KPI] 탭을 '…_2026년' 이름으로 복사해 남긴 뒤 새 연도 숫자로 바꿈 */
function saveKpi(token, d) {
  const s = session_(token);
  if (!s || s.mustChange) return { ok: false, expired: true, message: '다시 로그인해 주십시오.' };
  if (s.guest || !s.perms.report) return { ok: false, message: '관리자만 이용할 수 있습니다.' };
  d = d || {};
  const year = Number(d.year), kpis = Array.isArray(d.kpis) ? d.kpis : [], detail = Array.isArray(d.detail) ? d.detail : [], acts = Array.isArray(d.acts) ? d.acts : null, notes = Array.isArray(d.notes) ? d.notes : null;
  const bad = m => ({ ok: false, message: m });
  if (!(year >= 2020 && year <= 2100 && year % 1 === 0)) return bad('엑셀의 연도를 확인해 주십시오.');
  if (!kpis.length || kpis.length > 60 || !detail.length || detail.length > 300 || (acts && acts.length > 1000) || (notes && notes.length > 300)) return bad('엑셀 내용을 확인해 주십시오.');
  const nums = a => Array.isArray(a) && a.length === 12 && a.every(v => v === null || (typeof v === 'number' && isFinite(v)));
  if (!kpis.every(k => k && k.name && nums(k.months) && (k.target === null || (typeof k.target === 'number' && isFinite(k.target)))) || !detail.every(k => k && k.name && k.item && nums(k.months))) return bad('엑셀에 숫자가 아닌 값이 있습니다.');
  const form2 = d.form === 2;   // 2027년 새 틀: 지표 구성(분야·이름·단위·기준)까지 엑셀을 따름
  if (form2 && !(kpis.every(k => k.cat && k.unit && (k.dir === '↓' || k.dir === '↑')) && kpis.length === new Set(kpis.map(k => String(k.name).trim())).size)) return bad('엑셀의 [목표] 시트를 확인해 주십시오.');
  if (!form2 && !kpis.some(k => k.months.some(v => v !== null))) return bad('엑셀에 실적이 없습니다.');
  const cell = v => v === null ? '' : v, key = v => String(v).trim();
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ks = sheet_(SHEET.KPI), ms = sheet_(SHEET.MONTHLY), kv = ks.getDataRange().getValues(), mv = ms.getDataRange().getValues();
    const head = mv.findIndex(r => key(r[0]) === 'KPI 상세표');
    if (head < 0) return bad('구글 시트 [월간입력] 탭에서 KPI 상세표 줄을 찾을 수 없습니다.');
    const by = {}; kpis.forEach(k => { by[key(k.name)] = k; });
    const names = kv.slice(1).map(r => key(r[1])).filter(x => x), miss = names.filter(n => !by[n]), extra = Object.keys(by).filter(n => names.indexOf(n) < 0);
    if (!form2 && (miss.length || extra.length)) return bad('엑셀과 앱의 지표 이름이 다릅니다: ' + miss.concat(extra).join(', '));
    if (detail.some(x => (form2 ? Object.keys(by) : names).indexOf(key(x.name)) < 0)) return bad('KPI 상세표의 지표 이름이 앱과 다릅니다.');
    const info = sheet_(SHEET.INFO), iv = info.getDataRange().getValues(), yi = iv.findIndex(r => key(r[0]) === 'KPI연도'), oldYear = yi < 0 ? '' : key(iv[yi][1]), change = oldYear !== String(year);
    if (change && !d.confirmYear) return { ok: false, needYear: true, oldYear: oldYear, message: '앱에는 ' + oldYear + '년 KPI가 있습니다. 연도 변경을 확인해 주십시오.' };
    // 활동기록: 올린 연도 줄만 바꾸고 다른 연도는 그대로 둠. 여기서 실패해도 KPI 가 일부만 바뀌지 않도록 가장 먼저 씀
    if (acts) {
      const as = ensureSheet_('활동기록', ['날짜', '유형', '구분', '공정·장소', '내용(문제)', '대책', '담당자', '상태', '완료일', '건수', '절감금액(백만원)', '사진·자료 링크']);
      const n = as.getLastRow() - 1, old = n > 0 ? as.getRange(2, 1, n, 13).getValues() : [], tz = ss_().getSpreadsheetTimeZone(), y = v => v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy') : String(v).slice(0, 4);
      const add = acts.filter(r => Array.isArray(r) && r.length === 12 && String(r[0]).slice(0, 4) === String(year) && /^\d{4}-\d\d-\d\d$/.test(r[0]) && r[1])
        .map(r => r.map((v, c) => typeof v === 'number' && isFinite(v) ? v : c === 11 && !/^https:\/\//.test(String(v || '')) ? '' : txt_(String(v == null ? '' : v).slice(0, 500))).concat(['']));
      const all = old.filter(r => r.some(v => v !== '') && y(r[0]) !== String(year)).map(r => r.map(v => typeof v === 'string' ? clean_(v, 2000) : v)).concat(add);
      const mine = old.some(r => y(r[0]) === String(year));
      if (add.length || mine) {   // 바뀔 것이 없으면 건드리지 않음
      as.getRange(2, 1, as.getMaxRows() - 1, 12).clearDataValidations();   // 예전 선택 목록(발굴/진행중/완료 등)에 막히지 않게 함
      if (as.getMaxRows() < all.length + 1) as.insertRowsAfter(as.getMaxRows(), all.length + 1 - as.getMaxRows());
      if (all.length) as.getRange(2, 1, all.length, 13).setValues(all);
      if (n > all.length) as.getRange(all.length + 2, 1, n - all.length, 13).clearContent();
      SpreadsheetApp.flush();
      }
    }
    if (notes) { saveNotes_(notes, year); SpreadsheetApp.flush(); }
    if (change && oldYear) {   // 이전 연도 보관 (이미 있으면 처음 보관한 것을 그대로 둠)
      [[ms, SHEET.MONTHLY], [ks, SHEET.KPI]].forEach(x => { const n = x[1] + '_' + oldYear + '년'; if (!ss_().getSheetByName(n)) kpiKeep_(x[0], n); });
    }
    if (form2 && !change && (miss.length || extra.length)) [[ms, SHEET.MONTHLY], [ks, SHEET.KPI]].forEach(x => { const n = x[1] + '_' + year + '년_이전 틀'; if (!ss_().getSheetByName(n)) kpiKeep_(x[0], n); });
    if (form2) kpiForm2_(ks, ms, kv.length, mv.length, head, kpis, detail, year); else {
    // 위쪽 요약: [월간입력]의 같은 이름 줄. [KPI] 탭은 수식이면 자동으로 바뀌고, 수식이 아니면 직접 씀
    for (let i = 1; i < head; i++) { const k = by[key(mv[i][1])]; if (k) ms.getRange(i + 1, 3, 1, 12).setValues([k.months.map(cell)]); }
    for (let i = 1; i < kv.length; i++) {
      const k = by[key(kv[i][1])]; if (!k) continue;
      const f = ks.getRange(i + 1, 5, 1, 14).getFormulas()[0];
      if (!f[0]) ks.getRange(i + 1, 5).setValue(cell(k.target));
      if (!f[1] && k.desc) ks.getRange(i + 1, 6).setValue(clean_(k.desc, 200));
      if (!f.slice(2).some(x => x)) ks.getRange(i + 1, 7, 1, 12).setValues([k.months.map(cell)]);
    }
    // 아래쪽 상세표: 통째로 새로 씀. 전년 실적은 같은 연도일 때만 유지
    const prev = {}; if (!change) mv.slice(head + 1).forEach(r => { prev[key(r[0]) + '\n' + key(r[1])] = r[14] == null ? '' : r[14]; });
    const rows = detail.map(x => [clean_(x.name, 60), clean_(x.item, 80)].concat(x.months.map(cell), [prev[key(x.name) + '\n' + key(x.item)] == null ? '' : prev[key(x.name) + '\n' + key(x.item)]]));
    const start = head + 2, have = mv.length - head - 1; if (ms.getMaxRows() < start + rows.length) ms.insertRowsAfter(ms.getMaxRows(), rows.length);
    ms.getRange(start, 1, rows.length, 15).setValues(rows);
    if (have > rows.length) ms.getRange(start + rows.length, 1, have - rows.length, 15).clearContent();
    ms.getRange(head + 1, 15).setValue((year - 1) + '년 실적');
    }
    if (yi < 0) info.appendRow(['KPI연도', year]); else info.getRange(yi + 1, 2).setValue(year);
    SpreadsheetApp.flush();
    return { ok: true, year: year, kept: change && oldYear ? oldYear : '' };
  } finally { lock.releaseLock(); }
}
/** 탭을 값만 남겨 복사 (수식이 새 숫자를 따라가지 않게) */
/** 새 틀: [KPI]·[월간입력] 내용을 엑셀대로 새로 씀. 'KPI 상세표' 줄은 서식이 맞도록 되도록 제자리에 둠 */
function kpiForm2_(ks, ms, kn, mn, head, kpis, detail, year) {
  const cell = v => v === null ? '' : v, room = (sh, n) => { if (sh.getMaxRows() < n) sh.insertRowsAfter(sh.getMaxRows(), n - sh.getMaxRows()); };
  const kr = kpis.map(k => [clean_(k.cat, 20), clean_(k.name, 60), clean_(k.unit, 10), k.dir, cell(k.target), clean_(k.desc || '', 200)].concat(k.months.map(cell)));
  room(ks, kr.length + 1); ks.getRange(2, 1, ks.getMaxRows() - 1, 18).clearDataValidations(); if (kn > 1) ks.getRange(2, 1, kn - 1, 18).clearContent();
  ks.getRange(2, 1, kr.length, 18).setValues(kr);
  const h = Math.max(head, kr.length + 2), mon = []; for (let i = 1; i <= 12; i++) mon.push(i + '월');
  const top = kpis.map(k => [clean_(k.cat, 20), clean_(k.name, 60)].concat(k.months.map(cell), ['']));
  const low = [['KPI 상세표', '구분|항목'].concat(mon, [(year - 1) + '년 실적'])].concat(detail.map(x => [clean_(x.name, 60), clean_(x.item, 80)].concat(x.months.map(cell), [''])));
  room(ms, h + low.length); ms.getRange(2, 1, ms.getMaxRows() - 1, 15).clearDataValidations(); if (mn > 1) ms.getRange(2, 1, mn - 1, 15).clearContent();
  ms.getRange(2, 1, top.length, 15).setValues(top);
  ms.getRange(h + 1, 1, low.length, 15).setValues(low);
}
function kpiKeep_(sh, name) {
  const v = sh.getDataRange().getValues(), c = sh.copyTo(ss_()).setName(name);
  c.getRange(1, 1, v.length, v[0].length).setValues(v);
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
    '<p style="margin-top:18px"><a href="' + CONFIG.SITE_URL + '/#notice" style="background:#1B1F28;color:#fff;padding:10px 16px;border-radius:10px;text-decoration:none;font-weight:700">공지 보기</a></p>' +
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
  const rows = memo_('praise', praiseRows_);
  const mine = rows.filter(x => myKey && x.r[2] === month && x.r[7] === myKey);
  return {
    month: month,
    items: rows.filter(x => String(x.r[8]).toUpperCase() !== 'N' || admin).map(x => ({
      id: x.r[0], date: String(x.r[1]).slice(0, 10), month: x.r[2], name: x.r[3], target: x.r[4], category: x.r[5], text: x.r[6],
      hidden: String(x.r[8]).toUpperCase() === 'N' })).reverse(),
    myCount: mine.length, myTargets: mine.map(x => x.r[4]),
    targets: s.perms.writePraise ? rowsM_(SHEET.ORG).filter(orgMan_).map(r => ({ id: String(r[0]), name: r[1], title: r[2], part: r[3] || '팀장' })) : []
  };
}
function addPraise(token, d) {
  const s = session_(token);
  if (!s || s.mustChange || s.guest || !s.perms.writePraise) return { ok: false, message: '추천 권한이 없습니다. 직원 로그인 후 추천해 주세요.' };
  const t = rows_(SHEET.ORG).find(r => orgMan_(r) && String(r[0]) === String(d && d.target));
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
function xferSheet_() { return ensureSheet_('사진전달', ['번호', '올린시각', '묶음', '보낸사번', '보낸이', '받는사람', '메모', '파일ID', '파일명', '크기', '미리보기', '상태(Y/N)', '회전']); }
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
  return sh.getRange(2, 1, sh.getLastRow() - 1, 13).getValues().map((r, i) => ({
    row: i + 2, rot: Number(r[12]) || 0, id: String(r[0]), ts: Number(r[1]) || 0, batch: String(r[2]), from: String(r[3]).toUpperCase(), fromName: String(r[4]),
    to: String(r[5]), memo: String(r[6]), fileId: String(r[7]), name: String(r[8]), size: Number(r[9]) || 0, thumb: String(r[10] || ''),
    live: String(r[11]).toUpperCase() !== 'N' })).filter(x => x.id !== '');
}
function xferVisible_(x, me) {
  if (x.from === me) return true;
  if (x.to === 'ALL') return true;
  if (x.to === 'ME') return false;
  return x.to.toUpperCase().split(',').indexOf(me) >= 0;
}
/** 바뀐 것이 있는지 알려 주는 표시: 그대로면 시트를 다시 읽지 않음 (대화창이 몇 초마다 물어봄) */
function xferVer_() {
  const c = CacheService.getScriptCache(); let v = c.get('xf_ver');
  if (!v) { v = Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); c.put('xf_ver', v, 21600); }
  return v + '.' + Math.floor(Date.now() / 600000);
}
function xferBump_() { SpreadsheetApp.flush(); CacheService.getScriptCache().put('xf_ver', Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), 21600); }
/** 보관 기간이 지난 사진 지우기 (한 시간에 한 번만 검사) */
function cleanupXfer_() {
  const cache = CacheService.getScriptCache();
  if (cache.get('xfer_clean')) return;
  cache.put('xfer_clean', '1', 3600);
  const limit = Date.now() - CONFIG.XFER_KEEP_DAYS * 864e5, sh = xferSheet_();
  const old = xferRows_().filter(x => x.live && x.ts < limit);
  old.forEach(x => {
    try { DriveApp.getFileById(x.fileId).setTrashed(true); } catch (e) {}
    sh.getRange(x.row, 11, 1, 2).setValues([['', 'N']]);
  });
  if (old.length) xferBump_();
}
function getTransfers(token, ver) {
  const s = session_(token);
  if (!s || s.mustChange || s.guest || !s.perms.transfer) return { ok: false, message: '사진 전달 권한이 없습니다. 직원 로그인 후 사용하세요.' };
  cleanupXfer_();
  const now = xferVer_();
  if (ver && String(ver) === now) return { ok: true, same: true };
  const me = me_(s), names = {};
  const people = users_().filter(u => { names[String(u.sabun).trim().toUpperCase()] = String(u.r[U.NAME]); return status_(u) === ST.OK && chatOk_(u); }).map(u => {
    const sb = String(u.sabun).trim().toUpperCase(); names[sb] = String(u.r[U.NAME]);
    return { sabun: sb, name: String(u.r[U.NAME]), dept: String(u.r[U.DEPT] || '') }; }).filter(p => p.sabun !== me);
  const items = xferRows_().filter(x => x.live && xferVisible_(x, me)).reverse().slice(0, 300).map(x => ({
    id: x.id, ts: x.ts, batch: x.batch, mine: x.from === me, from: x.from, fromName: x.fromName, to: x.to,
    toLabel: x.to === 'ME' ? '나에게' : x.to === 'ALL' ? '전체' : x.to.split(',').map(sb => names[sb.toUpperCase()] || sb).join(', '),
    memo: x.memo, name: x.name, size: x.size, thumb: x.thumb, rot: x.rot }));
  return { ok: true, ver: now, items: items, people: people, keepDays: CONFIG.XFER_KEEP_DAYS, maxMb: CONFIG.XFER_MAX_MB };
}
function addTransfer(token, d) {
  const s = session_(token);
  if (!s || s.mustChange || s.guest || !s.perms.transfer) return { ok: false, message: '사진 전달 권한이 없습니다.' };
  d = d || {};
  const me = me_(s);
  const cache = CacheService.getScriptCache(), ck = 'xfer_n_' + me + '_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd');
  const n = Number(cache.get(ck) || 0);
  const key = clean_(d.key, 60), kk = key && 'xf_k_' + me + '_' + key, was = kk && cache.get(kk);   // 답을 못 받아 다시 보낸 것은 두 번 넣지 않음
  if (was) return { ok: true, id: was };
  if (n >= CONFIG.XFER_PER_DAY) return { ok: false, message: '오늘 올릴 수 있는 수(' + CONFIG.XFER_PER_DAY + '개)를 넘었습니다.' };
  let to = String(d.to || 'ME');
  if (to !== 'ME' && to !== 'ALL') {
    const ok = {}; users_().filter(u => status_(u) === ST.OK && chatOk_(u)).forEach(u => { ok[String(u.sabun).trim().toUpperCase()] = 1; });
    const list = String(to).toUpperCase().split(',').map(x => x.trim()).filter(x => x && ok[x] && x !== me).slice(0, 40);
    if (!list.length) return { ok: false, message: '받는 사람을 골라주세요.' };
    to = list.join(',');
  }
  const memo = String(d.memo == null ? '' : d.memo).trim().slice(0, 1000), only = d.text === true;   // only: 파일 없이 글만
  if (only && !memo) return { ok: false, message: '글을 입력해 주십시오.' };
  const bytes = only ? [] : Utilities.base64Decode(String(d.data || ''));
  if (!only && !bytes.length) return { ok: false, message: '파일이 비어 있습니다.' };
  if (bytes.length > CONFIG.XFER_MAX_MB * 1048576) return { ok: false, message: CONFIG.XFER_MAX_MB + 'MB 이하만 올릴 수 있습니다.' };
  const name = only ? '' : String(d.name || '사진.jpg').replace(/[\\\/:*?"<>|]/g, '_').slice(0, 120);
  const thumb = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(String(d.thumb || '')) && String(d.thumb).length < 45000 ? String(d.thumb) : '';
  const file = only ? null : xferFolder_().createFile(Utilities.newBlob(bytes, String(d.mime || 'application/octet-stream'), name));
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = xferSheet_(), id = nextId_(sh);
    sh.appendRow([id, Date.now(), clean_(d.batch, 40), "'" + me, s.name, "'" + to, txt_(memo), file ? file.getId() : '', name, bytes.length, thumb, 'Y']);
    cache.put(ck, String(n + 1), 86400); if (kk) cache.put(kk, String(id), 21600);
    xferBump_();
    return { ok: true, id: String(id) };
  } finally { lock.releaseLock(); }
}
function getTransferFile(token, id) {
  const s = session_(token);
  if (!s || s.mustChange || s.guest || !s.perms.transfer) return { ok: false, message: '사진 전달 권한이 없습니다.' };
  const x = xferRows_().find(r => r.id === String(id));
  if (!x || !x.live || !x.fileId || !xferVisible_(x, me_(s))) return { ok: false, message: '파일을 찾을 수 없습니다. (보관 기간이 지났거나 삭제됨)' };
  const blob = DriveApp.getFileById(x.fileId).getBlob();
  return { ok: true, name: x.name, mime: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) };
}
/* ===================== 자동 백업 =====================
 * 하루에 한 번, 그날 처음 앱을 연 사람이 있을 때 시트 전체를 드라이브 백업 폴더에 복사 (예약 실행은 새 권한 승인이 필요해 쓰지 않음)
 * 지난 복사본은 BK_KEEP 일 뒤 휴지통으로. 앱이 만든 것만(bk_list) 지우고, 최근 BK_MIN 개는 늘 남김 */
const BK_KEEP = 30, BK_MIN = 7;
function bkList_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('bk_list') || '[]'); } catch (e) { return []; } }   // [[시각, 파일ID], …] 오래된 것부터
function bkDue_() { const L = bkList_(); return !L.length || String(L[L.length - 1][0]).slice(0, 10) !== stamp_().slice(0, 10); }
function bkFolder_() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('bk_folder');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const f = DriveApp.createFolder((readInfo_()['팀명'] || '팀') + ' 자료 백업 (자동 · 지우지 마세요)');
  props.setProperty('bk_folder', f.getId());
  return f;
}
/** now: 관리자가 누른 '지금 백업' */
function backupDaily(token, now) {
  const s = session_(token); if (!s || s.guest || s.mustChange) return { ok: false, message: '로그인 후 사용하세요.' };
  if (now === true && !s.perms.users) return { ok: false, message: '관리자만 사용할 수 있습니다.' };
  if (now !== true && !bkDue_()) return { ok: true, skip: true };
  const props = PropertiesService.getScriptProperties(), lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {   // 두 사람이 함께 열어도 한 번만. 복사하는 동안 다른 저장을 막지 않도록 잠금은 바로 풂
    if (Date.now() - Number(props.getProperty('bk_try') || 0) < (now === true ? 60000 : 600000)) return { ok: now !== true, skip: true, message: '방금 백업을 시작했습니다. 1분 뒤 다시 눌러 주십시오.' };
    props.setProperty('bk_try', String(Date.now()));
  } finally { lock.releaseLock(); }
  try {
    SpreadsheetApp.flush();
    const at = stamp_(), id = DriveApp.getFileById(SHEET_ID).makeCopy('백업 ' + at.replace(':', '시 ') + '분', bkFolder_()).getId();
    let L = bkList_().concat([[at, id]]); const old = stamp_(new Date(Date.now() - BK_KEEP * 864e5));
    while (L.length > BK_MIN && L[0][0] < old || L.length > 60) { const x = L.shift(); try { DriveApp.getFileById(x[1]).setTrashed(true); } catch (e) {} }
    props.setProperty('bk_list', JSON.stringify(L)); props.deleteProperty('bk_err');
    return { ok: true };
  } catch (e) { props.setProperty('bk_err', stamp_() + ' ' + String(e.message).slice(0, 120)); return { ok: false, message: '백업하지 못했습니다. 잠시 후 다시 눌러 주십시오.' }; }
}
function getBackup(token) {
  if (!admin_(token)) return { ok: false, message: '관리자만 볼 수 있습니다.' };
  const L = bkList_(), props = PropertiesService.getScriptProperties(), f = props.getProperty('bk_folder');
  return { ok: true, last: L.length ? L[L.length - 1][0] : '', n: L.length, keep: BK_KEEP, err: props.getProperty('bk_err') ? true : false, url: f ? 'https://drive.google.com/drive/folders/' + f : '' };
}
/** 사진 돌리기: 원본은 그대로 두고 각도(오른쪽으로 90도씩 0~3번)와 미리보기만 저장. 그 대화를 볼 수 있는 사람만 */
function turnTransfer(token, id, rot, thumb) {
  const s = session_(token);
  if (!s || s.mustChange || s.guest || !s.perms.transfer) return { ok: false, message: '사진 전달 권한이 없습니다.' };
  const x = xferRows_().find(r => r.id === String(id)), t = String(thumb || ''), n = Number(rot);
  if (!x || !x.live || !x.fileId || !xferVisible_(x, me_(s))) return { ok: false, message: '파일을 찾을 수 없습니다. (보관 기간이 지났거나 삭제됨)' };
  if ([0, 1, 2, 3].indexOf(n) < 0) return { ok: false, message: '돌릴 각도가 올바르지 않습니다.' };
  const sh = xferSheet_();
  if (/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(t) && t.length < 45000) sh.getRange(x.row, 11).setValue(t);
  sh.getRange(x.row, 13).setValue(n); xferBump_();
  return { ok: true };
}
/** 지우기: 보낸 사람 또는 회원 관리 권한자 */
function deleteTransfer(token, id) {
  const s = session_(token);
  if (!s || s.mustChange || s.guest || !s.perms.transfer) return { ok: false, message: '권한이 없습니다.' };
  const x = xferRows_().find(r => r.id === String(id));
  if (!x || !x.live) return { ok: true };
  if (x.from !== me_(s) && !(s.perms.users && xferVisible_(x, me_(s)))) return { ok: false, message: '보낸 사람만 지울 수 있습니다.' };
  try { DriveApp.getFileById(x.fileId).setTrashed(true); } catch (e) {}
  xferSheet_().getRange(x.row, 11, 1, 2).setValues([['', 'N']]); xferBump_();
  return { ok: true };
}

/** 여러 개 한 번에 지우기 (한 번에 100개까지). 지울 권한이 없는 것은 건너뜀 */
function deleteTransfers(token, ids) {
  const s = session_(token);
  if (!s || s.mustChange || s.guest || !s.perms.transfer) return { ok: false, message: '권한이 없습니다.' };
  const want = {}, me = me_(s); (Array.isArray(ids) ? ids : []).slice(0, 100).forEach(i => { want[String(i)] = 1; });
  const sh = xferSheet_(); let n = 0, no = 0;
  xferRows_().filter(x => want[x.id] && x.live).forEach(x => {
    if (x.from !== me && !(s.perms.users && xferVisible_(x, me))) { no++; return; }
    try { DriveApp.getFileById(x.fileId).setTrashed(true); } catch (e) {}
    sh.getRange(x.row, 11, 1, 2).setValues([['', 'N']]); n++;
  });
  if (n) xferBump_();
  return { ok: true, n: n, skipped: no };
}

/* ===================== 재고실사 =====================
 * [재고실사] 탭: 실사 목록 (한 번 할 때마다 한 줄)
 * [실사_번호] 탭: 그 실사의 품목 (위치마다 한 줄). 실사를 시작할 때 자동으로 만들어짐
 * [재고실사기록] 탭: 누가 언제 몇 개를 입력했는지 모두 남김
 * · 전산 수량·다른 사람이 센 수량은 관리자에게만 보냄 (직원 화면에는 서버에서부터 보내지 않음)
 * · 직원에게는 일치 여부만 알려 줌 (본인이 센 줄만, 얼마나 다른지는 보내지 않음)
 * · 담당을 지정한 실사는 직원에게 본인 담당 줄만 보냄. 지정이 하나도 없으면 모두에게 전체를 보냄
 * · 세는 단위는 위치 한 줄. 줄을 누르면 '실사중'으로 잠기고, CONFIG.STOCK_LOCK_MIN 분이 지나면 자동으로 풀림 */
const SK = { N: 0, P: 1, NAME: 2, LOC: 3, SYS: 4, UNUSED: 5, QTY: 6, ST: 7, SABUN: 8, WHO: 9, AT: 10, MEMO: 11, PREV: 12, PREVWHO: 13, LOCK: 14, ASG: 15, ASGWHO: 16, TRY: 17 };
const SKCOLS = 18;
const SK_HEAD = ['번호', '품번', '품명', '위치', '전산수량', '(미사용)', '실사수량', '상태', '사번', '실사자', '실사시각', '메모', '이전수량', '이전실사자', '잠금시각', '담당사번', '담당자', '입력횟수'];
const SS_ = { ID: 0, TITLE: 1, MODE: 2, START: 3, BY: 4, STATUS: 5, END: 6, COUNT: 7 };
function stockSheet_() { return ensureSheet_('재고실사', ['번호', '제목', '전산수량 방식(위치별/합계)', '시작', '시작한 사람', '상태', '종료', '줄 수']); }
function stockLogSheet_() { return ensureSheet_('재고실사기록', ['시각', '실사번호', '품번', '위치', '수량', '사번', '이름', '메모', '구분']); }
function stockUser_(token, admin) {
  const s = session_(token);
  if (!s || s.mustChange) return { bad: { ok: false, expired: true, message: '다시 로그인해 주십시오.' } };
  if (s.guest || !s.perms.stock || (admin && !s.perms.stockAdmin)) return { bad: { ok: false, message: admin ? '관리자만 이용할 수 있습니다.' : '재고실사 권한이 없습니다.' } };
  return { s: s };
}
function txt_(v) { v = String(v == null ? '' : v); return v ? "'" + v : ''; }   // 00123, 1-2 같은 품번이 숫자·날짜로 바뀌지 않게 글자로 저장
function qty_(v) { if (v === '' || v == null) return null; const n = Number(v); return isFinite(n) ? n : null; }
/** 끊겨서 늦게 온 등록: ago(분) 전에 적은 것으로 기록. 3일까지 */
function lateAt_(ago) { const m = Math.floor(Number(ago)); return stamp_(m > 0 && m <= 4320 ? new Date(Date.now() - m * 60000) : undefined); }
function stamp_(d) { return Utilities.formatDate(d || new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'); }
function stockList_() {
  const sh = stockSheet_();
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 8).getDisplayValues().map((r, i) => ({ row: i + 2, id: String(r[0]), title: r[1], mode: r[2] === '합계' ? 'total' : 'loc',
    start: r[3], by: r[4], open: r[5] === '진행중', end: r[6], count: Number(r[7]) || 0 })).filter(x => x.id);
}
function stockTab_(id) { return ss_().getSheetByName('실사_' + id); }
function stockRows_(sh) { return sh.getLastRow() < 2 ? [] : sh.getRange(2, 1, sh.getLastRow() - 1, SKCOLS).getValues(); }
/** 지금 상태: 잠금 시간이 지난 '실사중'은 풀린 것으로 봄 */
function stockState_(r) {
  const st = String(r[SK.ST]);
  if (st === '실사중' && Date.now() - Number(r[SK.LOCK] || 0) > CONFIG.STOCK_LOCK_MIN * 60000) return stockBase_(r);
  return st;
}
/** 잠금을 풀었을 때 돌아갈 상태 */
function stockBase_(r) { return qty_(r[SK.QTY]) != null ? '완료' : qty_(r[SK.PREV]) != null ? '재확인' : ''; }
function stockVer_() { return 'b' + (PropertiesService.getScriptProperties().getProperty('stock_ver') || '0') + '.' + Math.floor(Date.now() / 300000); }
function stockBump_() { PropertiesService.getScriptProperties().setProperty('stock_ver', Date.now().toString(36) + Math.floor(Math.random() * 1000)); }
/** 줄마다 전산과 맞는지: 'ok' | 'diff' | 'part'(합계 방식에서 다른 위치가 아직 남음) */
function stockCheck_(rows, mode) {
  const g = {}, r6 = v => Math.round(v * 1e6) / 1e6;
  if (mode === 'total') rows.forEach(r => { const k = 'k' + r[SK.P], x = g[k] = g[k] || { q: 0, s: 0, left: 0 }, q = qty_(r[SK.QTY]); if (q == null) x.left++; else x.q += q; x.s += qty_(r[SK.SYS]) || 0; });
  return r => {
    const q = qty_(r[SK.QTY]); if (q == null) return '';
    if (mode !== 'total') return r6(q - (qty_(r[SK.SYS]) || 0)) === 0 ? 'ok' : 'diff';
    const x = g['k' + r[SK.P]]; return x.left ? 'part' : r6(x.q - x.s) === 0 ? 'ok' : 'diff';
  };
}
function stockAssigned_(rows) { return rows.some(r => String(r[SK.ASG] || '')); }
function stockAsg_(r) { return String(r[SK.ASG] || '').toUpperCase(); }
function stockItems_(rows, mode, me, admin) {
  const chk = stockCheck_(rows, mode), only = !admin && stockAssigned_(rows), out = [];
  rows.forEach(r => {
    const st = stockState_(r), mine = !!st && st !== '재확인' && String(r[SK.SABUN]).toUpperCase() === me;
    if (only && !mine && stockAsg_(r) !== me) return;
    const o = { n: Number(r[SK.N]), p: String(r[SK.P]), nm: String(r[SK.NAME]), loc: String(r[SK.LOC]), st: st, who: st && st !== '재확인' ? String(r[SK.WHO]) : '', mine: mine };
    if (mine || admin) { o.qty = qty_(r[SK.QTY]); o.memo = String(r[SK.MEMO] || ''); o.tries = Number(r[SK.TRY]) || 0; if (st === '완료') o.chk = chk(r); }
    if (admin) { o.sys = qty_(r[SK.SYS]); o.at = String(r[SK.AT] || ''); o.prev = qty_(r[SK.PREV]); o.prevWho = String(r[SK.PREVWHO] || ''); o.asg = stockAsg_(r); o.asgWho = String(r[SK.ASGWHO] || ''); }
    out.push(o);
  });
  return out;
}
/** 실사를 맡길 수 있는 회원 (재고실사 권한이 있는 승인된 회원) */
function stockStaff_() {
  const roles = roles_();
  return users_().filter(u => { const n = String(u.r[U.ROLE]).trim() || '직원'; return status_(u) === ST.OK && n !== '게스트' && roles[n] && roles[n].stock; })
    .map(u => ({ s: u.sabun.toUpperCase(), n: String(u.r[U.NAME]) }));
}

/** 실사 화면 자료. ver 이 그대로면 품목을 다시 보내지 않음 (휴대폰이 자주 확인해도 가볍게) */
function getStock(token, ver) {
  const u = stockUser_(token); if (u.bad) return u.bad;
  const now = stockVer_();
  if (ver && ver === now) return { ok: true, same: true, ver: now };
  const admin = !!u.s.perms.stockAdmin, list = stockList_(), cur = list.find(x => x.open) || null;
  const sh = cur && stockTab_(cur.id), rows = sh ? stockRows_(sh) : [];
  return { ok: true, v: 2, ver: now, staff: admin ? stockStaff_() : undefined, me: admin ? me_(u.s) : undefined, lockMin: CONFIG.STOCK_LOCK_MIN, maxRows: CONFIG.STOCK_MAX_ROWS,
    cur: sh ? { id: cur.id, title: cur.title, mode: cur.mode, start: cur.start, by: cur.by, asg: stockAssigned_(rows) } : null,
    items: stockItems_(rows, cur && cur.mode, me_(u.s), admin),
    past: admin ? list.filter(x => !x.open).reverse().map(x => ({ id: x.id, title: x.title, start: x.start, end: x.end, count: x.count })) : [] };
}
/** 끝난 실사 결과 보기 (관리자) */
function getStockResult(token, id) {
  const u = stockUser_(token, true); if (u.bad) return u.bad;
  const x = stockList_().find(y => y.id === String(id)), sh = x && stockTab_(x.id);
  if (!sh) return { ok: false, message: '실사 자료를 찾을 수 없습니다.' };
  return { ok: true, cur: { id: x.id, title: x.title, mode: x.mode, start: x.start, by: x.by, end: x.end }, items: stockItems_(stockRows_(sh), x.mode, me_(u.s), true) };
}
/** 실사 시작 (관리자): d = {title, mode:'loc'|'total', rows:[[품번,품명,위치,전산수량], …]} */
function startStock(token, d) {
  const u = stockUser_(token, true); if (u.bad) return u.bad;
  d = d || {};
  const title = clean_(d.title, 60), total = d.mode === 'total', rows = (Array.isArray(d.rows) ? d.rows : []).filter(r => Array.isArray(r) && String(r[0] == null ? '' : r[0]).trim());
  if (!title) return { ok: false, message: '실사 제목을 입력해 주십시오.' };
  if (!rows.length) return { ok: false, message: '품목이 없습니다.' };
  if (rows.length > CONFIG.STOCK_MAX_ROWS) return { ok: false, message: '한 번에 ' + CONFIG.STOCK_MAX_ROWS + '줄까지 등록할 수 있습니다.' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const list = stockList_();
    if (list.some(x => x.open)) return { ok: false, message: '진행 중인 실사가 있습니다. 먼저 종료해 주십시오.' };
    const seen = {}, cut = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
    const out = rows.map((r, i) => {
      const p = cut(r[0], 60); let sys = qty_(r[3]);
      if (total) { if (seen[p] && sys != null) sys = null; else if (sys != null) seen[p] = 1; }   // 합계 방식: 품번마다 한 줄에만 전체 수량을 둠
      const line = new Array(SKCOLS).fill('');
      line[SK.N] = i + 1; line[SK.P] = txt_(p); line[SK.NAME] = txt_(cut(r[1], 100)); line[SK.LOC] = txt_(cut(r[2], 60));
      line[SK.SYS] = sys == null ? '' : sys;
      return line;
    });
    const props = PropertiesService.getScriptProperties(), id = String(list.reduce((a, x) => Math.max(a, Number(x.id) || 0), Number(props.getProperty('stock_seq')) || 0) + 1);
    props.setProperty('stock_seq', id);   // 삭제한 실사의 번호는 다시 쓰지 않음
    const old = stockTab_(id); if (old) old.setName('실사_' + id + '_이전_' + Date.now());
    const sh = ss_().insertSheet('실사_' + id);
    if (sh.getMaxRows() < out.length + 1) sh.insertRowsAfter(sh.getMaxRows(), out.length + 1 - sh.getMaxRows());
    sh.getRange(1, 1, 1, SKCOLS).setValues([SK_HEAD]); sh.getRange(1, 1, 1, SKCOLS).setFontWeight('bold'); sh.setFrozenRows(1);
    sh.getRange(2, 1, out.length, SKCOLS).setValues(out);
    stockSheet_().appendRow([Number(id), title, total ? '합계' : '위치별', txt_(stamp_()), txt_(u.s.name), '진행중', '', out.length]);
    partMerge_(rows);
    stockBump_();
    return { ok: true, id: id };
  } finally { lock.releaseLock(); }
}
/** 담당 지정 (관리자): list = [[줄 번호, 사번], …]. 사번이 비어 있으면 지정 해제 */
function assignStock(token, id, list) {
  return withStock_(token, id, null, true, x => {
    const staff = {}, want = {}; stockStaff_().forEach(u => { staff[u.s] = u.n; });
    (Array.isArray(list) ? list : []).forEach(v => { if (Array.isArray(v)) want[Number(v[0])] = String(v[1] == null ? '' : v[1]).trim().toUpperCase(); });
    if (Object.keys(want).some(n => want[n] && staff[want[n]] === undefined)) return { ok: false, message: '재고실사를 할 수 없는 회원이 있습니다. 새로고침한 뒤 다시 지정해 주십시오.' };
    let n = 0;
    x.all.forEach(r => { const s = want[Number(r[SK.N])]; if (s === undefined || s === stockAsg_(r)) return; r[SK.ASG] = s; r[SK.ASGWHO] = s ? staff[s] : ''; n++; });
    if (n) {
      x.sh.getRange(1, 1, 1, SKCOLS).setValues([SK_HEAD]);
      x.sh.getRange(2, SK.ASG + 1, x.all.length, 2).setValues(x.all.map(r => [txt_(r[SK.ASG]), txt_(r[SK.ASGWHO])]));
    }
    return { ok: true, count: n, changed: n > 0 };
  });
}
/** 진행 중인 실사에서 품번의 줄들(n 이 있으면 그 줄 하나)을 찾아 fn 실행 (잠금 안에서) */
function withStock_(token, id, p, admin, fn, n) {
  const u = stockUser_(token, admin); if (u.bad) return u.bad;
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const cur = stockList_().find(x => x.open), sh = cur && cur.id === String(id) && stockTab_(cur.id);
    if (!sh) return { ok: false, closed: true, message: '종료된 실사입니다.' };
    const all = stockRows_(sh), idx = [];
    if (p != null) { all.forEach((r, i) => { if (String(r[SK.P]) === String(p) && (n == null || Number(r[SK.N]) === Number(n))) idx.push(i); }); if (!idx.length) return { ok: false, message: '품번을 찾을 수 없습니다.' }; }
    const res = fn({ s: u.s, me: me_(u.s), sh: sh, cur: cur, all: all, rows: idx.map(i => all[i]),
      write: r => { const v = r.slice(SK.QTY); [SK.SABUN, SK.WHO, SK.AT, SK.MEMO, SK.PREVWHO, SK.ASG, SK.ASGWHO].forEach(k => { v[k - SK.QTY] = txt_(v[k - SK.QTY]); }); sh.getRange(all.indexOf(r) + 2, SK.QTY + 1, 1, SKCOLS - SK.QTY).setValues([v]); } });
    if (res.changed) stockBump_();
    delete res.changed;
    return res;
  } finally { lock.releaseLock(); }
}
/** 누르기: '실사중'으로 잠금 */
function claimStock(token, id, p, n) {
  return withStock_(token, id, p, false, x => {
    const st = stockState_(x.rows[0]), who = String(x.rows[0][SK.WHO]), mine = String(x.rows[0][SK.SABUN]).toUpperCase() === x.me;
    if (st === '실사중' && !mine) return { ok: false, taken: true, message: who + '님이 실사 중인 품번입니다.' };
    if (st === '완료' && !mine) return { ok: false, taken: true, message: who + '님이 실사를 마친 품번입니다.' };
    if (!mine && !x.s.perms.stockAdmin && stockAssigned_(x.all) && x.rows.some(r => stockAsg_(r) !== x.me)) return { ok: false, taken: true, message: '담당이 바뀐 품목입니다.' };
    // 한 사람은 하나만 잡음: 전에 잡아 둔 다른 줄은 풀어 줌
    x.all.filter(r => x.rows.indexOf(r) < 0 && String(r[SK.ST]) === '실사중' && String(r[SK.SABUN]).toUpperCase() === x.me).forEach(r => { unlock_(r); x.write(r); });
    x.rows.forEach(r => { r[SK.ST] = '실사중'; r[SK.SABUN] = x.me; r[SK.WHO] = x.s.name; r[SK.LOCK] = Date.now(); x.write(r); });
    return { ok: true, changed: true };
  }, n);
}
function unlock_(r) { r[SK.ST] = stockBase_(r); r[SK.LOCK] = ''; if (r[SK.ST] !== '완료') { r[SK.SABUN] = ''; r[SK.WHO] = ''; } }
/** 잠금 풀기: 본인 또는 관리자 */
function releaseStock(token, id, p, n) {
  return withStock_(token, id, p, false, x => {
    if (String(x.rows[0][SK.ST]) !== '실사중') return { ok: true };
    if (String(x.rows[0][SK.SABUN]).toUpperCase() !== x.me && !x.s.perms.stockAdmin) return { ok: false, message: '다른 직원이 실사 중인 품번입니다.' };
    x.rows.forEach(r => { unlock_(r); x.write(r); });
    return { ok: true, changed: true };
  }, n);
}
/** 수량 저장: d = {id, p, n, counts:[{n, qty}], memo, cid}. n 이 있으면 그 위치 하나, 없으면 품번의 모든 위치 */
function saveStock(token, d) {
  d = d || {};
  const cid = String(d.cid || '').slice(0, 40), cache = CacheService.getScriptCache();
  return withStock_(token, d.id, String(d.p == null ? '' : d.p), false, x => {
    if (cid && cache.get('stk_' + cid)) return { ok: true };   // 인터넷이 끊겨 같은 저장이 두 번 온 경우
    const val = {}; (Array.isArray(d.counts) ? d.counts : []).forEach(c => { val[Number(c.n)] = qty_(c.qty); });
    if (x.rows.some(r => { const q = val[Number(r[SK.N])]; return q == null || q < 0 || q > 1e9; })) return { ok: false, message: '모든 위치의 수량을 0 이상의 숫자로 입력해 주십시오.' };
    const memo = String(d.memo == null ? '' : d.memo).trim().slice(0, 200), at = stamp_();
    const st = stockState_(x.rows[0]), other = String(x.rows[0][SK.SABUN]).toUpperCase() !== x.me;
    const dup = st === '완료' && other, recheck = !dup && x.rows.some(r => qty_(r[SK.PREV]) != null);
    const log = stockLogSheet_();
    x.rows.forEach(r => log.appendRow([txt_(at), Number(d.id), txt_(r[SK.P]), txt_(r[SK.LOC]), val[Number(r[SK.N])], txt_(x.me), txt_(x.s.name), txt_(memo), dup ? '중복 입력' : recheck ? '재확인' : '실사']));
    if (cid) cache.put('stk_' + cid, '1', 21600);
    if (dup) {   // 다른 사람이 먼저 마친 품번: 덮어쓰지 않고, 수량이 다르면 재확인으로 돌림
      if (x.rows.every(r => qty_(r[SK.QTY]) === val[Number(r[SK.N])])) return { ok: true, dup: true, message: '다른 직원이 먼저 입력한 품번이며 수량이 같습니다.' };
      x.rows.forEach(r => { toRecheck_(r); x.write(r); });
      return { ok: true, dup: true, changed: true, message: '다른 직원이 입력한 수량과 달라 재확인으로 바뀌었습니다.' };
    }
    x.rows.forEach(r => { const old = qty_(r[SK.QTY]), v = val[Number(r[SK.N])];
      if (old != null && old !== v) { r[SK.PREV] = old; r[SK.PREVWHO] = x.s.name; }   // 다시 세어 고친 경우 앞의 수량을 남김
      r[SK.TRY] = (Number(r[SK.TRY]) || 0) + 1; r[SK.QTY] = v; r[SK.ST] = '완료'; r[SK.SABUN] = x.me; r[SK.WHO] = x.s.name; r[SK.AT] = at; r[SK.MEMO] = memo; r[SK.LOCK] = ''; x.write(r); });
    return { ok: true, chk: stockCheck_(x.all, x.cur.mode)(x.rows[0]), changed: true };
  }, d.n);
}
function toRecheck_(r) {
  if (qty_(r[SK.QTY]) != null) { r[SK.PREV] = r[SK.QTY]; r[SK.PREVWHO] = r[SK.WHO]; }
  r[SK.QTY] = ''; r[SK.ST] = '재확인'; r[SK.SABUN] = ''; r[SK.WHO] = ''; r[SK.AT] = ''; r[SK.LOCK] = '';
}
/** 재확인 요청 (관리자): 완료된 품번을 다시 세도록 돌림. 위치별 방식이면 다른 위치만 돌리고, 모두 맞으면 전부 돌림 */
function recheckStock(token, id, list) {
  const want = {}; (Array.isArray(list) ? list : []).forEach(p => { want['k' + p] = 1; });
  return withStock_(token, id, null, true, x => {
    const chk = stockCheck_(x.all, x.cur.mode), done = x.all.filter(r => want['k' + r[SK.P]] && String(r[SK.ST]) === '완료'), bad = {}, n = {};
    if (x.cur.mode !== 'total') done.forEach(r => { if (chk(r) === 'diff') bad['k' + r[SK.P]] = 1; });
    const rows = done.filter(r => !bad['k' + r[SK.P]] || chk(r) === 'diff');
    rows.forEach(r => { toRecheck_(r); x.write(r); n[r[SK.P]] = 1; });
    return { ok: true, count: Object.keys(n).length, changed: rows.length > 0 };
  });
}
/** 실사 종료 (관리자). 남은 잠금은 풀고 결과는 그대로 보관 */
function endStock(token, id) {
  return withStock_(token, id, null, true, x => {
    x.all.filter(r => String(r[SK.ST]) === '실사중').forEach(r => { unlock_(r); x.write(r); });
    stockSheet_().getRange(x.cur.row, SS_.STATUS + 1, 1, 2).setValues([['종료', txt_(stamp_())]]);
    return { ok: true, changed: true };
  });
}
/** 끝난 실사 다시 열기 / 삭제 (관리자) */
function reopenStock(token, id) { return pastStock_(token, id, (x, list) => {
  if (list.some(y => y.open)) return { ok: false, message: '진행 중인 실사가 있습니다. 먼저 종료해 주십시오.' };
  stockSheet_().getRange(x.row, SS_.STATUS + 1, 1, 2).setValues([['진행중', '']]); return { ok: true }; }); }
function deleteStock(token, id) { return pastStock_(token, id, x => {
  const sh = stockTab_(x.id); if (sh) ss_().deleteSheet(sh);
  stockSheet_().deleteRow(x.row); partDropDemo_(); return { ok: true }; }); }
function pastStock_(token, id, fn) {
  const u = stockUser_(token, true); if (u.bad) return u.bad;
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const list = stockList_(), x = list.find(y => y.id === String(id));
    if (!x) return { ok: false, message: '실사 자료를 찾을 수 없습니다.' };
    if (x.open) return { ok: false, message: '진행 중인 실사입니다. 먼저 종료해 주십시오.' };
    const r = fn(x, list); if (r.ok) stockBump_(); return r;
  } finally { lock.releaseLock(); }
}

/* ===================== 자재 찾기 (품번별 사진) =====================
 * [자재목록] 탭: 품번 하나에 한 줄. 재고실사를 시작하면 품번·품명·위치가 자동으로 추가·갱신됨 (실사를 지워도 남음)
 * [자재사진] 탭: 사진 한 장에 한 줄. 원본은 드라이브 폴더에 저장하고 현장 앱을 거쳐서만 보여 줌
 * 잘못 찍은 사진을 거르기 위해 관리자가 확인하기 전에는 '확인 전'으로 표시 */
const PT = { ID: 0, P: 1, SABUN: 2, WHO: 3, AT: 4, OK: 5, LIVE: 6, FID: 7, TH: 8 };
const PT_MAX = 3, PT_DEMO = /^SAMPLE-\d+$/;
function partSheet_() { return ensureSheet_('자재목록', ['품번', '품명', '위치', '갱신일']); }
function partPicSheet_() { return ensureSheet_('자재사진', ['번호', '품번', '촬영자 사번', '촬영자', '촬영일시', '관리자 확인', '표시(Y/N)', '사진ID', '미리보기']); }
function partFolder_() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('part_folder');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder((readInfo_()['팀명'] || '팀') + ' 자재 사진 (지우지 마세요)');
  props.setProperty('part_folder', f.getId());
  return f;
}
function partVer_() { return (PropertiesService.getScriptProperties().getProperty('part_ver') || '0') + '.' + Math.floor(Date.now() / 600000); }
function partBump_() { PropertiesService.getScriptProperties().setProperty('part_ver', Date.now().toString(36) + Math.floor(Math.random() * 1000)); }
function partList_() { const sh = partSheet_(); return sh.getLastRow() < 2 ? [] : sh.getRange(2, 1, sh.getLastRow() - 1, 4).getDisplayValues().map(r => r.map(String)); }
/** 사진 목록 (미리보기 칸은 무거워서 읽지 않음) */
function partPics_() {
  const sh = partPicSheet_();
  return sh.getLastRow() < 2 ? [] : sh.getRange(2, 1, sh.getLastRow() - 1, 8).getDisplayValues().map((r, i) => ({ row: i + 2, r: r, id: String(r[PT.ID]) })).filter(x => x.id && x.r[PT.LIVE] !== 'N');
}
function partWrite_(list) {
  const sh = partSheet_(), had = sh.getLastRow() - 1;
  if (sh.getMaxRows() < list.length + 1) sh.insertRowsAfter(sh.getMaxRows(), list.length + 1 - sh.getMaxRows());
  if (list.length) sh.getRange(2, 1, list.length, 4).setValues(list.map(r => r.map(txt_)));
  if (had > list.length) sh.getRange(list.length + 2, 1, had - list.length, 4).clearContent();
  partBump_();
}
/** 실사 품목을 자재 목록에 합침: rows = [[품번, 품명, 위치], …]. 위치는 이번 자료로 바꿈 */
function partMerge_(rows) {
  const list = partList_(), at = {}, fresh = {}, today = stamp_().slice(0, 10);
  list.forEach((r, i) => { at['k' + r[0]] = i; });
  rows.forEach(x => {
    const p = String(x[0] == null ? '' : x[0]).trim().slice(0, 60), nm = String(x[1] == null ? '' : x[1]).trim().slice(0, 100), loc = String(x[2] == null ? '' : x[2]).trim().slice(0, 60), k = 'k' + p;
    if (!p) return;
    if (at[k] === undefined) { at[k] = list.length; list.push([p, '', '', today]); }
    const f = fresh[k] = fresh[k] || { nm: '', locs: [] };
    if (!f.nm) f.nm = nm; if (loc && f.locs.indexOf(loc) < 0) f.locs.push(loc);
  });
  Object.keys(fresh).forEach(k => { const r = list[at[k]], f = fresh[k]; if (f.nm) r[1] = f.nm; if (f.locs.length) r[2] = f.locs.join(', ').slice(0, 400); r[3] = today; });
  partWrite_(list);
}
/** 자재 목록이 비어 있으면 이미 등록된 실사에서 가져옴 (이 기능이 생기기 전에 시작한 실사용) */
function partFill_() {
  if (partSheet_().getLastRow() > 1) return;
  const tabs = stockList_().map(x => stockTab_(x.id)).filter(x => x); if (!tabs.length) return;
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { if (partSheet_().getLastRow() < 2) tabs.forEach(sh => partMerge_(stockRows_(sh).map(r => [r[SK.P], r[SK.NAME], r[SK.LOC]]))); } finally { lock.releaseLock(); }
}
/** 연습용 실사를 지우면 연습용 자재와 사진도 지움 */
function partDropDemo_() {
  const list = partList_(), keep = list.filter(r => !PT_DEMO.test(r[0])); if (keep.length === list.length) return;
  partPics_().filter(x => PT_DEMO.test(x.r[PT.P])).forEach(partKill_);
  partWrite_(keep);
}
function partKill_(x) { partPicSheet_().getRange(x.row, PT.LIVE + 1).setValue('N'); hzTrash_([x.r[PT.FID]]); }

function getParts(token, ver) {
  const u = stockUser_(token); if (u.bad) return u.bad;
  partFill_();
  const now = partVer_(); if (ver && ver === now) return { ok: true, same: true, ver: now };
  const by = {}, me = me_(u.s); partPics_().forEach(x => { const k = 'k' + x.r[PT.P]; (by[k] = by[k] || []).push(partOut_(x, me)); });
  return { ok: true, ver: now, max: PT_MAX, items: partList_().filter(r => r[0]).map(r => ({ p: r[0], nm: r[1], loc: r[2], ph: by['k' + r[0]] || [] })) };
}
function partOut_(x, me) { const r = x.r; return { i: x.id, w: r[PT.WHO], a: r[PT.AT].slice(0, 10), ok: !!r[PT.OK], me: String(r[PT.SABUN]).toUpperCase() === me }; }
/** 화면에 보이는 것만 미리보기를 보냄: ids 최대 40개 */
function getPartThumbs(token, ids) {
  const u = stockUser_(token); if (u.bad) return u.bad;
  const want = {}; (Array.isArray(ids) ? ids : []).slice(0, 40).forEach(i => { want['k' + i] = 1; });
  const rows = partPics_().filter(x => want['k' + x.id]), sh = partPicSheet_(), out = {};
  for (let i = 0; i < rows.length;) {   // 가까이 붙은 줄은 한 번에 읽음
    let j = i; while (j + 1 < rows.length && rows[j + 1].row - rows[j].row <= 10) j++;
    const a = rows[i].row, v = sh.getRange(a, PT.TH + 1, rows[j].row - a + 1, 1).getValues();
    for (; i <= j; i++) out[rows[i].id] = String(v[rows[i].row - a][0] || '');
  }
  return { ok: true, th: out };
}
function getPartPhoto(token, id) {
  const u = stockUser_(token); if (u.bad) return u.bad;
  const x = partPics_().find(y => y.id === String(id)); if (!x) return { ok: false, message: '사진을 찾을 수 없습니다.' };
  return { ok: true, data: Utilities.base64Encode(DriveApp.getFileById(x.r[PT.FID]).getBlob().getBytes()) };
}
/** 사진 올리기: d = {p, data, thumb, cid} */
function addPartPhoto(token, d) {
  const u = stockUser_(token); if (u.bad) return u.bad;
  d = d || {};
  const p = String(d.p == null ? '' : d.p).trim(), cache = CacheService.getScriptCache(), cid = 'pt_' + String(d.cid || '').slice(0, 40), me = me_(u.s);
  const find = id => { const x = partPics_().find(y => y.id === String(id)); return x ? { ok: true, photo: partOut_(x, me) } : { ok: true }; };
  const no = () => !partList_().some(r => r[0] === p) ? '자재 목록에 없는 품번입니다.' : partPics_().filter(x => x.r[PT.P] === p).length >= PT_MAX ? '사진은 품번마다 ' + PT_MAX + '장까지 올릴 수 있습니다.' : '';
  const old = d.cid && cache.get(cid); if (old) return find(old);
  partFill_();
  const b = Utilities.base64Decode(String(d.data || '')), t = String(d.thumb || '');
  if (b.length < 4 || (b[0] & 255) !== 0xFF || (b[1] & 255) !== 0xD8 || b.length > 5 * 1048576) return { ok: false, message: '사진 파일이 올바르지 않습니다.' };
  const bad = no(); if (bad) return { ok: false, message: bad };
  const at = stamp_(), fid = partFolder_().createFile(Utilities.newBlob(b, 'image/jpeg', p.replace(/[\\\/:*?"<>|]/g, '_') + '_' + at.replace(/\D/g, '') + '.jpg')).getId();
  const lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (e) { hzTrash_([fid]); throw e; }
  try {
    const again = d.cid && cache.get(cid); if (again) { hzTrash_([fid]); return find(again); }
    const late = no(); if (late) { hzTrash_([fid]); return { ok: false, message: late }; }
    const sh = partPicSheet_(), id = nextId_(sh);
    sh.appendRow([id, txt_(p), txt_(me), txt_(u.s.name), txt_(at), u.s.perms.stockAdmin ? txt_(u.s.name) : '', 'Y', txt_(fid), /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(t) && t.length <= 11000 ? t : '']);
    if (d.cid) cache.put(cid, String(id), 21600);
    partBump_();
    return find(id);
  } finally { lock.releaseLock(); }
}
/** 관리자: 맞는 사진으로 확인 */
function okPartPhoto(token, id) { return partEdit_(token, id, u => u.s.perms.stockAdmin, (x, u) => partPicSheet_().getRange(x.row, PT.OK + 1).setValue(txt_(u.s.name))); }
/** 삭제: 관리자, 또는 확인 전 사진을 올린 본인 */
function deletePartPhoto(token, id) { return partEdit_(token, id, (u, x) => u.s.perms.stockAdmin || (!x.r[PT.OK] && String(x.r[PT.SABUN]).toUpperCase() === me_(u.s)), partKill_); }
function partEdit_(token, id, may, fn) {
  const u = stockUser_(token); if (u.bad) return u.bad;
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const x = partPics_().find(y => y.id === String(id)); if (!x) return { ok: false, message: '사진을 찾을 수 없습니다.' };
    if (!may(u, x)) return { ok: false, message: '관리자만 이용할 수 있습니다.' };
    fn(x, u); partBump_(); return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ===================== 잠재위험·3정5S·오불출 =====================
 * [잠재위험] 탭: 한 건에 한 줄. '종류' 칸이 '3정5S'나 '오불출·납입이상'이면 그 기록, 비어 있으면 잠재위험. 등록(사진·문제·위험한 이유) → 조치 완료(사진·조치 내용)
 * 사진은 드라이브 폴더에 저장하고 현장 앱을 거쳐서만 보여 줌 (게스트에게는 보내지 않음) */
const HZ = { ID: 0, ST: 1, AT: 2, AREA: 3, KIND: 4, SABUN: 5, WHO: 6, ISSUE: 7, WHY: 8, PIC: 9, TH: 10, DAT: 11, DSABUN: 12, DWHO: 13, ACTION: 14, DPIC: 15, DTH: 16, LIVE: 17, TYPE: 18, KEEP: 19, PART: 20, QTY: 21, NOTI: 22 };
const HZCOLS = 23, S5 = '3정5S', MISS = '오불출·납입이상', HZHEAD = ['번호', '상태', '등록일시', '공정', '분류', '작성자 사번', '작성자', '문제', '위험한 이유', '사진ID', '미리보기', '완료일시', '조치자 사번', '조치자', '조치 내용', '조치 사진ID', '조치 미리보기', '표시(Y/N)', '종류', '유지 관리 방법', '품번', '수량', '통보처'];
function hzType_(r) { return r[HZ.TYPE] === S5 ? 'S' : r[HZ.TYPE] === MISS ? 'M' : 'H'; }
function hazardSheet_() { return ensureSheet_('잠재위험', HZHEAD); }
function hazardFolder_() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('hazard_folder');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder((readInfo_()['팀명'] || '팀') + ' 잠재위험 사진 (지우지 마세요)');
  props.setProperty('hazard_folder', f.getId());
  return f;
}
function hazardUser_(token) {
  const s = session_(token);
  if (!s || s.mustChange) return { bad: { ok: false, expired: true, message: '다시 로그인해 주십시오.' } };
  if (s.guest || !s.perms.hazard) return { bad: { ok: false, message: '현장 등록 권한이 없습니다.' } };
  return { s: s };
}
function hazardRows_() {
  const sh = hazardSheet_();
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, HZCOLS).getDisplayValues().map((r, i) => ({ row: i + 2, r: r, id: String(r[HZ.ID]) })).filter(x => x.id && x.r[HZ.LIVE] !== 'N');
}
/** 이번 달 진행 상황: 이번 달에 등록해 조치까지 마친 건수(done), 조치 중(open)과 목표. 오불출·납입이상은 화면에서 둘을 더해 발생 건수로 봄. KPI 엑셀도 등록한 날짜의 달로 집계함 */
function hazardMonth_() {
  const ym = stamp_().slice(0, 7), kpi = memo_('kpi0', () => readKpi_(false)), rows = hazardRows_().filter(x => x.r[HZ.AT].slice(0, 7) === ym);
  const one = (t, re) => { const L = rows.filter(x => hzType_(x.r) === t), k = kpi.find(x => re.test(x.name)), done = L.filter(x => x.r[HZ.ST] === '완료').length;
    return { done: done, open: L.length - done, target: k ? k.target : null }; };
  return { ym: ym, H: one('H', /잠재위험/), S: one('S', /3정\s*5S/), M: one('M', /오불출/) };
}
function hzThumbs_(v) { try { const a = JSON.parse(v || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function hzIds_(v) { return String(v || '').split(',').filter(x => x); }
function hazardOut_(x, me, admin, full) {
  const r = x.r, a = hzThumbs_(r[HZ.TH]), b = hzThumbs_(r[HZ.DTH]), mine = String(r[HZ.SABUN]).toUpperCase() === me, done = r[HZ.ST] === '완료';
  return { id: x.id, type: hzType_(r), keep: r[HZ.KEEP], part: r[HZ.PART], qty: r[HZ.QTY], noti: r[HZ.NOTI], done: done, at: r[HZ.AT], area: r[HZ.AREA], kind: r[HZ.KIND], who: r[HZ.WHO], issue: r[HZ.ISSUE], why: r[HZ.WHY], dat: r[HZ.DAT], dwho: r[HZ.DWHO], action: r[HZ.ACTION],
    pics: full === 0 ? [] : full ? a : a.slice(0, 1), dpics: full === 0 ? [] : full ? b : b.slice(0, 1), n: hzIds_(r[HZ.PIC]).length, dn: hzIds_(r[HZ.DPIC]).length, canDel: admin || (mine && !done), canReopen: admin && done };
}
/** 목록: 미리보기 사진은 최근 60건만 보냄 (휴대폰에서 가볍게) */
function getHazards(token) {
  const u = hazardUser_(token); if (u.bad) return u.bad;
  const me = me_(u.s), admin = !!u.s.perms.users;
  return { ok: true, items: hazardRows_().reverse().slice(0, 1000).map((x, i) => hazardOut_(x, me, admin, i < 60 ? false : 0)), areas: CONFIG.HAZARD_AREAS, kinds: CONFIG.HAZARD_KINDS, s5kinds: CONFIG.S5_KINDS, mkinds: CONFIG.MISS_KINDS, month: hazardMonth_(), maxPics: CONFIG.HAZARD_MAX_PICS };
}
function getHazard(token, id) {
  const u = hazardUser_(token); if (u.bad) return u.bad;
  const x = hazardRows_().find(y => y.id === String(id));
  return x ? { ok: true, item: hazardOut_(x, me_(u.s), !!u.s.perms.users, true) } : { ok: false, message: '삭제되었거나 없는 자료입니다.' };
}
function getHazardPhoto(token, id, after, i) {
  const u = hazardUser_(token); if (u.bad) return u.bad;
  const x = hazardRows_().find(y => y.id === String(id)), fid = x && hzIds_(x.r[after ? HZ.DPIC : HZ.PIC])[Number(i)];
  if (!fid) return { ok: false, message: '사진을 찾을 수 없습니다.' };
  return { ok: true, data: Utilities.base64Encode(DriveApp.getFileById(fid).getBlob().getBytes()) };
}
/** 사진 확인 후 드라이브에 저장. 반환: {ids, thumbs} 또는 {message} */
function hazardPhotos_(list, name) {
  list = (Array.isArray(list) ? list : []).slice(0, CONFIG.HAZARD_MAX_PICS);
  if (!list.length) return { message: '사진을 1장 이상 올려 주십시오.' };
  const bins = [];
  for (let i = 0; i < list.length; i++) {
    const b = Utilities.base64Decode(String((list[i] || {}).data || ''));
    if (b.length < 4 || (b[0] & 255) !== 0xFF || (b[1] & 255) !== 0xD8) return { message: '사진 파일이 올바르지 않습니다.' };
    if (b.length > 5 * 1048576) return { message: '사진 한 장은 5MB 이하만 올릴 수 있습니다.' };
    bins.push(b);
  }
  const f = hazardFolder_();
  return { ids: bins.map((b, i) => f.createFile(Utilities.newBlob(b, 'image/jpeg', name + '_' + (i + 1) + '.jpg')).getId()),
    thumbs: list.map(p => { const t = String(p.thumb || ''); return /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(t) && t.length <= 11000 ? t : ''; }) };
}
function hzTrash_(ids) { ids.forEach(id => { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} }); }
/** 등록: d = {type:'S'면 3정5S·'M'이면 오불출·납입이상(part 품번, qty 수량), area, kind, issue, why(잠재위험만 필수), photos:[{data, thumb}], cid}. 작성자와 날짜는 서버가 기록 */
function addHazard(token, d) {
  const u = hazardUser_(token); if (u.bad) return u.bad;
  d = d || {};
  const cache = CacheService.getScriptCache(), cid = 'hz_' + String(d.cid || '').slice(0, 40), old = d.cid && cache.get(cid);
  if (old) return { ok: true, id: old };   // 응답을 못 받아 다시 보낸 경우 두 번 등록하지 않음
  const s5 = d.type === 'S', miss = d.type === 'M', part = miss ? String(d.part || '').trim().slice(0, 60) : '', qty = miss ? String(d.qty || '').trim().slice(0, 20) : '', area = String(d.area || ''), kind = String(d.kind || ''), issue = String(d.issue || '').trim().slice(0, 1000), why = String(d.why || '').trim().slice(0, 1000);
  if (CONFIG.HAZARD_AREAS.indexOf(area) < 0 || (s5 ? CONFIG.S5_KINDS : miss ? CONFIG.MISS_KINDS : CONFIG.HAZARD_KINDS).indexOf(kind) < 0) return { ok: false, message: s5 ? '장소와 해당 항목을 선택해 주십시오.' : miss ? '구분과 장소를 선택해 주십시오.' : '공정과 분류를 선택해 주십시오.' };
  if (miss && (!part || !(Number(qty) > 0))) return { ok: false, message: '품번과 수량을 입력해 주십시오.' };
  if (!issue || (!why && !s5 && !miss)) return { ok: false, message: s5 || miss ? '무슨 일인지 입력해 주십시오.' : '문제와 위험한 이유를 입력해 주십시오.' };
  const at = lateAt_(d.ago), p = hazardPhotos_(d.photos, (s5 ? '3정5S_' : miss ? '오불출_' : '발굴_') + at.replace(/\D/g, '')); if (p.message) return { ok: false, message: p.message };
  const lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (e) { hzTrash_(p.ids); throw e; }
  try {
    const again = d.cid && cache.get(cid); if (again) { hzTrash_(p.ids); return { ok: true, id: again }; }
    const sh = hazardSheet_(), id = nextId_(sh);
    if (sh.getRange(1, HZ.NOTI + 1).getDisplayValues()[0][0] !== '통보처') sh.getRange(1, HZ.TYPE + 1, 1, 5).setValues([HZHEAD.slice(HZ.TYPE)]);   // 예전에 만든 탭에 칸 추가
    sh.appendRow([id, '조치 필요', txt_(at), area, kind, txt_(me_(u.s)), txt_(u.s.name), txt_(issue), txt_(why), txt_(p.ids.join(',')), JSON.stringify(p.thumbs), '', '', '', '', '', '', 'Y', s5 ? S5 : miss ? MISS : '', '', txt_(part), txt_(qty), '']);
    if (d.cid) cache.put(cid, String(id), 21600);
    return { ok: true, id: String(id) };
  } finally { lock.releaseLock(); }
}
/** 조치 완료: d = {id, action, keep(3정5S 유지 관리 방법, 선택), why·noti(오불출·납입이상 원인과 통보처), photos, cid} */
function doneHazard(token, d) {
  const u = hazardUser_(token); if (u.bad) return u.bad;
  d = d || {};
  const cache = CacheService.getScriptCache(), cid = 'hz_' + String(d.cid || '').slice(0, 40);
  if (d.cid && cache.get(cid)) return { ok: true };
  const action = String(d.action || '').trim().slice(0, 1000);
  if (!action) return { ok: false, message: '조치 내용을 입력해 주십시오.' };
  const find = () => hazardRows_().find(y => y.id === String(d.id)), first = find();
  const no = x => !x ? '삭제되었거나 없는 자료입니다.' : x.r[HZ.ST] === '완료' ? x.r[HZ.DWHO] + '님이 이미 조치 완료로 등록했습니다.' : '';
  if (no(first)) return { ok: false, message: no(first) };
  const miss = hzType_(first.r) === 'M', why = String(d.why || '').trim().slice(0, 1000);
  if (miss && !why && !first.r[HZ.WHY]) return { ok: false, message: '원인을 입력해 주십시오.' };
  const at = stamp_(), p = hazardPhotos_(d.photos, '조치_' + d.id + '_' + at.replace(/\D/g, '')); if (p.message) return { ok: false, message: p.message };
  const lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (e) { hzTrash_(p.ids); throw e; }
  try {
    if (d.cid && cache.get(cid)) { hzTrash_(p.ids); return { ok: true }; }
    const x = find(); if (no(x)) { hzTrash_(p.ids); return { ok: false, message: no(x) }; }
    const sh = hazardSheet_();
    sh.getRange(x.row, HZ.DAT + 1, 1, 6).setValues([[txt_(at), txt_(me_(u.s)), txt_(u.s.name), txt_(action), txt_(p.ids.join(',')), JSON.stringify(p.thumbs)]]);
    if (x.r[HZ.TYPE] === S5) sh.getRange(x.row, HZ.KEEP + 1).setValue(txt_(String(d.keep || '').trim().slice(0, 300)));
    if (miss) { if (why) sh.getRange(x.row, HZ.WHY + 1).setValue(txt_(why)); sh.getRange(x.row, HZ.NOTI + 1).setValue(txt_(String(d.noti || '').trim().slice(0, 200))); }
    sh.getRange(x.row, HZ.ST + 1).setValue('완료');
    if (d.cid) cache.put(cid, '1', 21600);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
/** 완료 취소 (관리자): 조치 기록을 비우고 다시 '조치 필요'로 */
function reopenHazard(token, id) {
  const u = hazardUser_(token); if (u.bad) return u.bad;
  if (!u.s.perms.users) return { ok: false, message: '관리자만 이용할 수 있습니다.' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const x = hazardRows_().find(y => y.id === String(id)); if (!x) return { ok: false, message: '삭제되었거나 없는 자료입니다.' };
    const sh = hazardSheet_(); hzTrash_(hzIds_(x.r[HZ.DPIC]));
    sh.getRange(x.row, HZ.DAT + 1, 1, 6).setValues([['', '', '', '', '', '']]); if (x.r[HZ.KEEP]) sh.getRange(x.row, HZ.KEEP + 1).setValue(''); if (x.r[HZ.NOTI]) sh.getRange(x.row, HZ.NOTI + 1).setValue(''); sh.getRange(x.row, HZ.ST + 1).setValue('조치 필요');
    return { ok: true };
  } finally { lock.releaseLock(); }
}
/** 삭제: 관리자, 또는 조치 전인 자기 글. 시트 줄은 남기고 숨김 */
function deleteHazard(token, id) {
  const u = hazardUser_(token); if (u.bad) return u.bad;
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const x = hazardRows_().find(y => y.id === String(id)); if (!x) return { ok: true };
    if (!hazardOut_(x, me_(u.s), !!u.s.perms.users, 0).canDel) return { ok: false, message: '작성자(조치 전) 또는 관리자만 삭제할 수 있습니다.' };
    const sh = hazardSheet_(); hzTrash_(hzIds_(x.r[HZ.PIC]).concat(hzIds_(x.r[HZ.DPIC])));
    sh.getRange(x.row, HZ.LIVE + 1).setValue('N'); sh.getRange(x.row, HZ.TH + 1).setValue(''); sh.getRange(x.row, HZ.DTH + 1).setValue('');
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ===================== 지게차 작업 전 점검 =====================
 * [지게차] 탭: 지게차 목록 (관리자가 앱에서 등록) / [지게차점검] 탭: 하루에 한 대당 한 줄
 * 점검일·시각·점검자는 서버가 기록하므로 지난 날짜로 넣을 수 없음. 이상이 있으면 조치 상태가 '조치 필요'(관리자 확인 전) → '수리 중'(관리자 확인함) → '완료' 로 바뀜 */
const FK = { ID: 0, DAY: 1, TM: 2, FID: 3, NAME: 4, SABUN: 5, WHO: 6, RES: 7, BAD: 8, NOTE: 9, FIX: 10, FAT: 11, FWHO: 12, FNOTE: 13, PIC: 14, FPIC: 15, ITEMS: 16, LIVE: 17, CAT: 18, CWHO: 19, CNOTE: 20, SIGN: 21 }, FKCOLS = 22;
const FKHEAD = ['번호', '점검일', '시각', '지게차 번호', '지게차', '점검자 사번', '점검자', '결과', '이상 항목', '이상 내용', '조치 상태', '조치일시', '조치자', '조치 내용', '사진ID', '조치 사진ID', '항목별 결과', '표시(Y/N)', '관리자 확인일시', '확인한 관리자', '수리 방법', '서명'], FKLIST = ['번호', '이름', '차량번호·위치', '사용(Y/N)', '톤급', '장비 NO', '지정 운전자'];
/** 예전에 만든 탭이면 모자란 칸을 뒤에 추가 */
function forkWide_(name, head) {
  const sh = ensureSheet_(name, head), n = head.length, k = sh.getMaxColumns(); if (k < n) sh.insertColumnsAfter(k, n - k);
  if (sh.getRange(1, n).getDisplayValues()[0][0] !== head[n - 1]) sh.getRange(1, 1, 1, n).setValues([head]);
  return sh;
}
function forkSheet_() { return forkWide_('지게차', FKLIST); }
function forkLogSheet_() { return forkWide_('지게차점검', FKHEAD); }
function forkOpen_(r) { return r[FK.FIX] === '조치 필요' || r[FK.FIX] === '수리 중'; }
function forkList_() { forkSheet_(); return rows_('지게차').filter(r => r[0] && r[1] && String(r[3]).toUpperCase() !== 'N').map(r => ({ id: String(r[0]), name: String(r[1]), memo: String(r[2] || ''), ton: String(r[4] || ''), no: String(r[5] || ''), drv: String(r[6] || '') })); }
function forkRows_() {
  const sh = forkLogSheet_(); if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, FKCOLS).getDisplayValues().map((r, i) => ({ row: i + 2, r: r, id: String(r[FK.ID]) })).filter(x => x.id && x.r[FK.LIVE] !== 'N');
}
function forkToday_() {
  const day = stamp_().slice(0, 10), L = forkList_(), rows = forkRows_(), live = rows.filter(x => forkOpen_(x.r) && L.some(f => f.id === x.r[FK.FID])), has = f => rows.some(x => x.r[FK.DAY] === day && x.r[FK.FID] === f.id);
  return { day: day, n: L.length, done: L.filter(has).length, bad: live.length, wait: live.filter(x => x.r[FK.FIX] === '조치 필요').length };
}
function forkOut_(x, me, admin, day) {
  const r = x.r; let it = []; try { it = JSON.parse(r[FK.ITEMS] || '[]'); } catch (e) {}
  return { id: x.id, day: r[FK.DAY], tm: r[FK.TM], fork: r[FK.FID], name: r[FK.NAME], who: r[FK.WHO], res: r[FK.RES], note: r[FK.NOTE], fix: r[FK.FIX], fat: r[FK.FAT], fwho: r[FK.FWHO], fnote: r[FK.FNOTE], cat: r[FK.CAT], cwho: r[FK.CWHO], cnote: r[FK.CNOTE],
    items: it, sg: r[FK.SIGN] ? 1 : 0, n: hzIds_(r[FK.PIC]).length, fn: hzIds_(r[FK.FPIC]).length, canDel: admin || (r[FK.DAY] === day && (!r[FK.FIX] || r[FK.FIX] === '조치 필요') && String(r[FK.SABUN]).toUpperCase() === me) };
}
/** ym 달의 점검 기록과, 달과 상관없이 아직 조치하지 않은 이상 건을 보냄 */
function getForks(token, ym) {
  const u = hazardUser_(token); if (u.bad) return u.bad;
  const day = stamp_().slice(0, 10), me = me_(u.s), admin = !!u.s.perms.users;
  ym = /^\d{4}-\d{2}$/.test(String(ym || '')) ? String(ym) : day.slice(0, 7);
  return { ok: true, day: day, ym: ym, forks: forkList_(), items: CONFIG.FORK_ITEMS, today: forkToday_(),
    list: forkRows_().filter(x => x.r[FK.DAY].slice(0, 7) === ym || x.r[FK.DAY] === day || forkOpen_(x.r)).map(x => forkOut_(x, me, admin, day)) };
}
function forkAdmin_(token) { const u = hazardUser_(token); return u.bad || u.s.perms.users ? u : { bad: { ok: false, message: '관리자만 이용할 수 있습니다.' } }; }
function saveFork(token, d) {
  const u = forkAdmin_(token); if (u.bad) return u.bad;
  const name = clean_(d && d.name, 30), memo = clean_(d && d.memo, 40), more = [txt_(clean_(d && d.ton, 20)), txt_(clean_(d && d.no, 30)), txt_(clean_(d && d.drv, 40))]; if (!name) return { ok: false, message: '지게차 이름을 입력해 주십시오.' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (forkList_().some(f => f.name === name && f.id !== String(d.id || ''))) return { ok: false, message: '같은 이름의 지게차가 있습니다.' };
    const sh = forkSheet_();
    if (d.id) { const row = findRowById_(sh, d.id); if (!row) return { ok: false, message: '지게차를 찾을 수 없습니다.' }; sh.getRange(row, 2, 1, 2).setValues([[txt_(name), txt_(memo)]]); sh.getRange(row, 5, 1, 3).setValues([more]); }
    else sh.appendRow([nextId_(sh), txt_(name), txt_(memo), 'Y'].concat(more));
    return { ok: true };
  } finally { lock.releaseLock(); }
}
/** 목록에서만 빼고 지난 점검 기록은 남김 */
function deleteFork(token, id) {
  const u = forkAdmin_(token); if (u.bad) return u.bad;
  const sh = forkSheet_(), row = findRowById_(sh, id); if (!row) return { ok: false, message: '지게차를 찾을 수 없습니다.' };
  sh.getRange(row, 4).setValue('N'); return { ok: true };
}
/** d = {fork, off(오늘 사용 안 함), items:[[항목, 1정상·0이상]], note, photos, sign(서명 선), cid} */
function addForkCheck(token, d) {
  const u = hazardUser_(token); if (u.bad) return u.bad;
  d = d || {};
  const cache = CacheService.getScriptCache(), cid = 'fk_' + String(d.cid || '').slice(0, 40), old = d.cid && cache.get(cid); if (old) return { ok: true, id: old };
  const f = forkList_().find(x => x.id === String(d.fork)); if (!f) return { ok: false, message: '지게차를 찾을 수 없습니다.' };
  const it = d.off ? [] : (Array.isArray(d.items) ? d.items : []).map(x => [String((x || [])[0]), (x || [])[1] === 1 ? 1 : (x || [])[1] === 0 ? 0 : -1]);
  if (!d.off && (it.map(x => x[0]).join('|') !== CONFIG.FORK_ITEMS.join('|'))) return { ok: false, message: '점검 항목이 바뀌었습니다. 앱을 다시 열어 주십시오.' };
  if (it.some(x => x[1] < 0)) return { ok: false, message: '모든 항목을 정상 또는 이상으로 선택해 주십시오.' };
  const bad = it.filter(x => !x[1]).map(x => x[0]), note = d.off ? '' : String(d.note || '').trim().slice(0, 500), pics = d.off || !Array.isArray(d.photos) ? [] : d.photos;
  const sign = d.off ? '' : String(d.sign || ''); if (!d.off && !/^[\d, ;]{15,6000}$/.test(sign)) return { ok: false, message: '서명해 주십시오. 서명 칸이 없으면 앱을 완전히 닫았다 다시 열어 주십시오.' };
  if (bad.length && !note) return { ok: false, message: '이상 내용을 입력해 주십시오.' };
  if (!d.off && !pics.length) return { ok: false, message: bad.length ? '이상 부위 사진을 올려 주십시오.' : '지게차 사진을 1장 이상 올려 주십시오.' };
  const at = lateAt_(d.ago), day = at.slice(0, 10), today = day === stamp_().slice(0, 10), same = () => forkRows_().find(x => x.r[FK.DAY] === day && x.r[FK.FID] === f.id);
  const no = x => x && (d.off || x.r[FK.RES] !== '미사용') ? x.r[FK.WHO] + '님이 ' + (today ? '오늘' : Number(day.slice(5, 7)) + '월 ' + Number(day.slice(8)) + '일에') + ' 이미 등록했습니다.' : '';
  const e = no(same()); if (e) return { ok: false, dup: true, message: e };
  const p = pics.length ? hazardPhotos_(pics, '지게차_' + at.replace(/\D/g, '')) : { ids: [] }; if (p.message) return { ok: false, message: p.message };
  const lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (er) { hzTrash_(p.ids); throw er; }
  try {
    const again = d.cid && cache.get(cid); if (again) { hzTrash_(p.ids); return { ok: true, id: again }; }
    const x = same(), m = no(x); if (m) { hzTrash_(p.ids); return { ok: false, dup: true, message: m }; }
    const sh = forkLogSheet_(), id = nextId_(sh); if (x) sh.getRange(x.row, FK.LIVE + 1).setValue('N');   // '사용 안 함'으로 두었다가 쓰게 된 경우
    sh.appendRow([id, txt_(day), txt_(at.slice(11)), txt_(f.id), txt_(f.name), txt_(me_(u.s)), txt_(u.s.name), d.off ? '미사용' : bad.length ? '이상' : '정상', txt_(bad.join(', ')), txt_(note), bad.length ? '조치 필요' : '', '', '', '', txt_(p.ids.join(',')), '', JSON.stringify(it), 'Y', '', '', '', txt_(sign)]);
    if (d.cid) cache.put(cid, String(id), 21600);
    return { ok: true, id: String(id) };
  } finally { lock.releaseLock(); }
}
/** 관리자 확인: 이상 내용을 보고 수리 방법을 정함. d = {id, how(자체 수리/업체 수리), due(예정일, 선택), note(선택)}. 다시 누르면 내용만 고침 */
function confirmForkCheck(token, d) {
  const u = forkAdmin_(token); if (u.bad) return u.bad;
  d = d || {}; const how = ['자체 수리', '업체 수리'].indexOf(d.how) >= 0 ? d.how : ''; if (!how) return { ok: false, message: '수리 방법을 선택해 주십시오.' };
  const due = /^\d{4}-\d{2}-\d{2}$/.test(String(d.due || '')) ? String(d.due) : '', note = String(d.note || '').trim().slice(0, 300);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const x = forkRows_().find(y => y.id === String(d.id)); if (!x || !forkOpen_(x.r)) return { ok: false, message: '이미 수리가 끝났거나 삭제된 건입니다.' };
    const sh = forkLogSheet_(); sh.getRange(x.row, FK.CAT + 1, 1, 3).setValues([[txt_(stamp_()), txt_(u.s.name), txt_(how + (due ? ' · 예정일 ' + due : '') + (note ? '\n' + note : ''))]]); sh.getRange(x.row, FK.FIX + 1).setValue('수리 중');
    return { ok: true };
  } finally { lock.releaseLock(); }
}
/** 수리 완료: d = {id, note, photos(선택), cid}. 직원은 관리자가 확인한 뒤에만 등록할 수 있음 */
function fixForkCheck(token, d) {
  const u = hazardUser_(token); if (u.bad) return u.bad;
  d = d || {}; const note = String(d.note || '').trim().slice(0, 500); if (!note) return { ok: false, message: '수리 내용을 입력해 주십시오.' };
  const cache = CacheService.getScriptCache(), cid = 'fk_' + String(d.cid || '').slice(0, 40); if (d.cid && cache.get(cid)) return { ok: true };
  const find = () => forkRows_().find(x => x.id === String(d.id)), no = x => !x ? '삭제되었거나 없는 자료입니다.' : !forkOpen_(x.r) ? '이미 수리가 끝난 건입니다.' : x.r[FK.FIX] === '조치 필요' && !u.s.perms.users ? '관리자가 이상을 확인한 뒤에 등록할 수 있습니다.' : '', e = no(find()); if (e) return { ok: false, message: e };
  const at = stamp_(), p = Array.isArray(d.photos) && d.photos.length ? hazardPhotos_(d.photos, '지게차조치_' + d.id + '_' + at.replace(/\D/g, '')) : { ids: [] }; if (p.message) return { ok: false, message: p.message };
  const lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (er) { hzTrash_(p.ids); throw er; }
  try {
    const x = find(), m = no(x); if (m) { hzTrash_(p.ids); return { ok: false, message: m }; }
    const sh = forkLogSheet_(); sh.getRange(x.row, FK.FIX + 1, 1, 4).setValues([['완료', txt_(at), txt_(u.s.name), txt_(note)]]); sh.getRange(x.row, FK.FPIC + 1).setValue(txt_(p.ids.join(',')));
    if (d.cid) cache.put(cid, '1', 21600);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
/** 삭제: 관리자, 또는 오늘 본인이 등록한 것. 시트 줄은 남기고 숨김 */
function deleteForkCheck(token, id) {
  const u = hazardUser_(token); if (u.bad) return u.bad;
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const x = forkRows_().find(y => y.id === String(id)); if (!x) return { ok: true };
    if (!forkOut_(x, me_(u.s), !!u.s.perms.users, stamp_().slice(0, 10)).canDel) return { ok: false, message: '오늘 등록한 본인 또는 관리자만 삭제할 수 있습니다.' };
    hzTrash_(hzIds_(x.r[FK.PIC]).concat(hzIds_(x.r[FK.FPIC]))); forkLogSheet_().getRange(x.row, FK.LIVE + 1).setValue('N'); return { ok: true };
  } finally { lock.releaseLock(); }
}
/** 서명은 목록에 넣지 않고 따로 보냄. d = {id} 한 건(직원) 또는 {ym} 한 달(관리자, 점검표 엑셀용) */
function getForkSign(token, d) {
  const u = hazardUser_(token); if (u.bad) return u.bad;
  d = d || {}; if (!d.id && !u.s.perms.users) return { ok: false, message: '관리자만 이용할 수 있습니다.' };
  const o = {}; forkRows_().forEach(x => { if (x.r[FK.SIGN] && (d.id ? x.id === String(d.id) : x.r[FK.DAY].slice(0, 7) === String(d.ym))) o[x.id] = x.r[FK.SIGN]; });
  return { ok: true, signs: o };
}
function getForkPhoto(token, id, after, i) {
  const u = hazardUser_(token); if (u.bad) return u.bad;
  const x = forkRows_().find(y => y.id === String(id)), fid = x && hzIds_(x.r[after ? FK.FPIC : FK.PIC])[Number(i)];
  return fid ? { ok: true, data: Utilities.base64Encode(DriveApp.getFileById(fid).getBlob().getBytes()) } : { ok: false, message: '사진을 찾을 수 없습니다.' };
}

/* ===================== CSA 현황 =====================
 * 배치도는 처음 한 번 일일 엑셀에서 읽고, 그 뒤로는 앱이 원본임. 직원이 이동·상태 변경·입고·반출을 등록하고, 관리자는 완성된 일일재고 엑셀을 내려받음
 * [CSA구역]·[CSA상태]: 배치도와 상태 / [CSA현황]: 지금 있는 CSA / [CSA기록]: 모든 변경 (이전·이후를 함께 남겨 지난 날짜의 현황을 되돌려 계산함)
 * [기타재고]: CSA가 아닌 재고 표. 한 줄에 숫자 한 칸 (표, 줄, 칸, 수량, 합계 이름) / [기타재고기록]: 바꾸기 전 숫자 */
const CS = { ID: 0, NO: 1, AREA: 2, SLOT: 3, ST: 4, MEMO: 5, AT: 6, WHO: 7, LIVE: 8, DK: 9 }, CSCOLS = 13;   // DK부터 네 칸: 마지막 상·하차 (구분, 위치, 시각, 이름)
const CL = { ID: 0, AT: 1, KIND: 2, NO: 3, FROM: 4, TO: 5, ST0: 6, ST1: 7, SITE: 8, MEMO: 9, WHO: 10, SABUN: 11, CID: 12, A: 13, B: 14, DK: 15 }, CLCOLS = 16;
const CSDK = ['하차', '상차'], CSDKHEAD = ['상·하차', '상·하차 위치', '상·하차 시각', '상·하차 표시한 사람'], CSUNDO = '표시 취소', CSDEL = '삭제', CSBACK = '반출 취소', CSFEED = '공정 불출';
const CSAHEAD = ['번호', '구역', '줄 수', '칸 수', '앱에서 추가(Y)', '엑셀에 넣기(Y/N)', '문·시설 표시'];
/** 'F1:F2, A4:D4=게시판, 위A=출입문, 우1:우2=셔터문' → {F1:1, F2:1, …}. 이름이 없으면 출입문. 위·아래·좌·우는 배치도 바깥. 잘못된 글이면 null */
function csaDoor_(v, rows, cols) {
  const o = {}; rows = rows || 99; cols = cols || 26;
  const L = []; String(v || '').split(/[,\n]+/).forEach(t => { t = t.trim(); if (!t) return; if (t.indexOf('=') < 0) t.split(/\s+/).forEach(q => L.push(q)); else L.push(t); });
  for (const t of L) {
    const m = t.match(/^(위|아래|좌|우)?([A-Za-z]?)(\d{0,2})(?::(위|아래|좌|우)?([A-Za-z]?)(\d{0,2}))?(?:\s*=\s*([^=<>|]{1,14}))?$/); if (!m) return null;
    const side = m[1] || '', two = t.split('=')[0].indexOf(':') > 0; if (two && m[4] && m[4] !== side) return null;
    const c = q => q ? q.toUpperCase().charCodeAt(0) - 64 : 0, c1 = c(m[2]), r1 = Number(m[3] || 0), c2 = two ? c(m[5]) : c1, r2 = two ? Number(m[6] || 0) : r1, hor = side === '위' || side === '아래', ver = side === '좌' || side === '우';
    if (hor ? !c1 || !c2 || r1 || r2 : ver ? c1 || c2 || !r1 || !r2 : !c1 || !c2 || !r1 || !r2) return null;
    if (c2 < c1 || r2 < r1 || c2 > cols || r2 > rows) return null;
    for (let x = c1; x <= c2; x++) for (let y = r1; y <= r2; y++) { const k = side + (x ? String.fromCharCode(64 + x) : '') + (y || ''); if (o[k]) return null; o[k] = 1; }
  }
  return o;
}
function csaSheet_() { return csaOnce_('now', () => csaWide_(ensureSheet_('CSA현황', ['번호', 'CSA No', '구역', '칸', '상태', '메모', '바뀐 시각', '바꾼 사람', '표시(Y/N)'].concat(CSDKHEAD)), CSCOLS)); }
let CSA_SH = {};   // 한 번 실행하는 동안 탭의 칸 수를 여러 번 확인하지 않게
function csaOnce_(k, fn) { return CSA_SH[k] || (CSA_SH[k] = fn()); }
function csaWide_(sh, n) { const k = sh.getMaxColumns(); if (k < n) sh.insertColumnsAfter(k, n - k); return sh; }
function csaLogSheet_() { return csaOnce_('log', () => csaWide_(ensureSheet_('CSA기록', ['번호', '시각', '구분', 'CSA No', '이전 위치', '새 위치', '이전 상태', '새 상태', 'Site', '메모', '이름', '사번', 'CSA 번호(내부)', '이전 자료', '이후 자료', '상·하차']), CLCOLS)); }
/** 예전에 만든 탭에 상·하차 칸 제목 추가 */
function csaHead_() { const c = CacheService.getScriptCache(); if (c.get('cs_head2')) return; c.put('cs_head2', '1', 21600); [[csaSheet_(), CS.DK + 1, CSDKHEAD], [csaLogSheet_(), CL.DK + 1, ['상·하차']]].forEach(q => { const g = q[0].getRange(1, q[1], 1, q[2].length); if (g.getDisplayValues()[0][0] !== q[2][0]) g.setValues([q[2]]); }); }
/** 기록에서 취소하지 않은 상·하차만 (오래된 것부터) */
function csaDocks_(L) { let o = []; L.forEach(r => { if (r[CL.KIND] === CSDEL) o = o.filter(q => q[CL.CID] !== r[CL.CID]); else if (r[CL.KIND] === CSUNDO || r[CL.KIND] === CSBACK) { if (r[CL.KIND] === CSBACK && !r[CL.DK]) return; for (let i = o.length - 1; i >= 0; i--) if (o[i][CL.CID] === r[CL.CID]) { o.splice(i, 1); break; } } else if (r[CL.DK]) o.push(r); }); return o; }
function csaDockOut_(r) { return { id: r[CL.CID], k: r[CL.DK], no: r[CL.NO], loc: r[CL.TO] || r[CL.FROM], at: r[CL.AT], who: r[CL.WHO] }; }
function csaAreaSheet_() { return ensureSheet_('CSA구역', CSAHEAD); }
function csaStSheet_() { return ensureSheet_('CSA상태', ['상태', '색', '비고', '묶음']); }
function csaBody_(sh, n) { const k = sh.getLastRow() - 1; return k < 1 ? [] : csaWords_(sh.getRange(2, 1, k, n).getDisplayValues()); }
/** 예전에 '하역·상역'으로 적은 자료와 아직 새로고침하지 않은 앱이 보낸 것을 지금 말(하차·상차)로 */
function csaWord_(v) { return v === '하역' ? '하차' : v === '상역' ? '상차' : v; }
function csaWords_(L) { return L.map(r => r.map(csaWord_)); }
function csaAreas_() { return !ss_().getSheetByName('CSA구역') ? [] : csaBody_(csaAreaSheet_(), 7).filter(r => r[1]).map(r => ({ n: r[1], rows: Number(r[2]) || 0, cols: Number(r[3]) || 0, own: r[4] === 'Y', xl: r[5] !== 'N', door: r[6] })); }
function csaPut_(sh, rows, n) { const k = sh.getLastRow() - 1; if (k > 0) sh.getRange(2, 1, k, n).clearContent(); if (rows.length) sh.getRange(2, 1, rows.length, n).setValues(rows); }
function csaAreaPut_(L) { const sh = csaAreaSheet_(); sh.getRange(1, 1, 1, 7).setValues([CSAHEAD]); csaPut_(sh, L.map((a, i) => [i + 1, txt_(a.n), Math.min(99, Number(a.rows) || 0), Math.min(26, Number(a.cols) || 0), a.own ? 'Y' : '', a.xl === false ? 'N' : 'Y', txt_(a.door)]), 7); }
function csaRows_() { return csaLive_(csaBody_(csaSheet_(), CSCOLS)); }
function csaLive_(rows) { return rows.map((r, i) => ({ row: i + 2, r: r, id: String(r[CS.ID]) })).filter(x => x.id && x.r[CS.LIVE] !== 'N'); }
/** 번호 앞의 #은 예전 엑셀에서 날짜로 바뀌지 않게 붙인 글자라서 뗌 */
function csaNo_(v) { return String(v == null ? '' : v).toUpperCase().replace(/\s+/g, '').replace(/^#+/, ''); }
function csaTail_(r) { return [0, 1, 2, 3].map(i => txt_(r[CS.DK + i] || '')); }
function csaState_(r) { return { no: r[CS.NO], area: r[CS.AREA], slot: r[CS.SLOT], st: r[CS.ST], memo: r[CS.MEMO] }; }
function csaLoc_(x) { return x ? x.area + ' ' + x.slot : ''; }
/** 최근 기록 max 줄 (0이면 전부) */
function csaLog_(max) {
  const sh = csaLogSheet_(), n = sh.getLastRow() - 1; if (n < 1) return [];
  const k = max ? Math.min(max, n) : n; return csaWords_(sh.getRange(2 + n - k, 1, k, CLCOLS).getDisplayValues());
}
function csaLogOut_(r) { return { id: r[CL.ID], at: r[CL.AT], kind: r[CL.KIND], no: r[CL.NO], from: r[CL.FROM], to: r[CL.TO], st0: r[CL.ST0], st1: r[CL.ST1], site: r[CL.SITE], memo: r[CL.MEMO], who: r[CL.WHO], dock: r[CL.DK] }; }
function csaLogRow_(id, at, kind, a, b, site, memo, u, cid, dock) {
  return [id, txt_(at), kind, txt_((b || a).no), txt_(csaLoc_(a)), txt_(csaLoc_(b)), txt_(a ? a.st : ''), txt_(b ? b.st : ''), txt_(site), txt_(memo), txt_(u.s.name), txt_(me_(u.s)), txt_(cid), a ? JSON.stringify(a) : '', b ? JSON.stringify(b) : '', dock || ''];
}
const CTCOLS = 8;
function csaStockSheet_() { return csaWide_(ensureSheet_('기타재고', ['표', '줄', '칸', '수량', '합계 이름', '바뀐 시각', '바꾼 사람', '직원 수정(Y)']), CTCOLS); }
function csaStockLogSheet_() { return ensureSheet_('기타재고기록', ['시각', '이름', '사번', '바뀐 내용', '이전 자료']); }
function csaStock_() { return !ss_().getSheetByName('기타재고') ? [] : csaBody_(csaStockSheet_(), CTCOLS).map((r, i) => ({ i: i, t: r[0], r: r[1], c: r[2], v: r[3].replace(/,/g, ''), sum: r[4], at: r[5], who: r[6], own: r[7] === 'Y' })).filter(x => x.t && x.c); }
/** 그날 마지막 숫자: 그 뒤에 처음 바뀌기 직전의 자료 */
function csaStockDay_(day) {
  const sh = ss_().getSheetByName('기타재고기록'), x = sh && csaBody_(sh, 5).find(r => r[0].slice(0, 10) > day); return x ? JSON.parse(x[4]) : csaStock_();
}
/** 기타 재고 숫자 바꾸기. 관리자가 아니면 [직원 수정(Y)]가 Y인 줄만. L = [{t, r, c, v, was}]. was = 화면에서 보던 숫자 */
function csaStockPut_(L, u) {
  const now = csaStock_(), P = []; if (!Array.isArray(L) || !L.length || L.length > 200) return { ok: false, message: '바꿀 숫자를 입력해 주십시오.' };
  for (const q of L) {
    const x = now.find(y => y.t === String(q.t) && y.r === String(q.r) && y.c === String(q.c)), v = String(q.v == null ? '' : q.v).replace(/[,\s]/g, ''); if (!x) return { ok: false, stale: true, message: '표가 바뀌었습니다. 다시 열어 주십시오.' };
    if (!x.own && !u.s.perms.users) return { ok: false, message: '관리자만 고칠 수 있는 표입니다.' };
    if (!/^\d{0,6}$/.test(v)) return { ok: false, message: (q.r ? q.r + ' ' : '') + q.c + ': 숫자만 입력해 주십시오.' };
    if (q.was != null && String(q.was) !== x.v) return { ok: false, stale: true, message: (x.who || '다른 사람') + '님이 먼저 바꾸었습니다. 바뀐 숫자를 확인해 주십시오.' };
    if (v !== x.v) P.push([x, v === '' ? '' : String(Number(v))]);
  }
  if (!P.length) return { ok: true, n: 0 };
  const at = stamp_(), sh = csaStockSheet_(), snap = JSON.stringify(now.map(x => ({ t: x.t, r: x.r, c: x.c, v: x.v, sum: x.sum })));
  P.forEach(p => { sh.getRange(p[0].i + 2, 4).setValue(p[1] === '' ? '' : Number(p[1])); sh.getRange(p[0].i + 2, 6, 1, 2).setValues([[txt_(at), txt_(u.s.name)]]); });
  csaStockLogSheet_().appendRow([txt_(at), txt_(u.s.name), txt_(me_(u.s)), txt_(P.map(p => [p[0].t, p[0].r, p[0].c].filter(Boolean).join(' ') + ' ' + (p[0].v || '빈칸') + ' → ' + (p[1] || '빈칸')).join(', ')), snap]);
  return { ok: true, n: P.length };
}
function saveCsaStock(token, d) {
  const u = hazardUser_(token); if (u.bad) return u.bad;
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { return csaStockPut_((d || {}).list, u); } finally { lock.releaseLock(); }
}
/* ---------- 작업 요청: 메일이나 카톡으로 받은 상·하차 요청. 한 줄에 CSA 한 대. 작업자가 그 CSA에 하차·상차를 표시하면 자동으로 완료됨 ---------- */
const CRHEAD = ['번호', '등록 시각', '등록한 사람', '구분', 'CSA No', '할 일', '요청한 곳', '처리', '처리 시각', '처리한 사람', '보낼 곳'];
function csaReqSheet_() { return ensureSheet_('CSA요청', CRHEAD); }
/** 보낼 곳 목록: 'CSA보낼곳' 탭에 [이름, 메일에 쓰는 다른 말(쉼표로 구분)]. 시트에서 고치면 앱 버튼도 바뀜 */
function csaTos_() { const sh = ss_().getSheetByName('CSA보낼곳'); return sh ? csaBody_(sh, 2).filter(r => r[0]).slice(0, 20).map(r => ({ n: r[0].slice(0, 40), a: r[1].split(',').map(v => v.trim()).filter(Boolean) })) : []; }
function csaReqs_() {
  const sh = ss_().getSheetByName('CSA요청'), n = sh ? sh.getLastRow() - 1 : 0; if (n < 1) return [];
  const k = Math.min(n, 300), top = 2 + n - k; return sh.getRange(top, 1, k, CRHEAD.length).getDisplayValues().map((r, i) => ({ row: top + i, id: r[0], at: r[1], by: r[2], k: csaWord_(r[3]), no: r[4], w: r[5], from: r[6], s: r[7], done: r[8], who: r[9], to: r[10] })).filter(r => r.id);
}
/** 남은 요청 수. 저장할 때마다 시트를 읽지 않도록 기억해 둠 */
function csaReqN_(set) { const c = CacheService.getScriptCache(); let n = set == null ? c.get('cs_rq') : String(set); if (n == null) n = String(csaReqs_().filter(r => r.s === '대기').length); else if (set == null) return Number(n); c.put('cs_rq', n, 600); return Number(n); }
function csaCore_(no) { return String(no).replace(/^[A-Z]/, '').replace(/[A-Z]+$/, ''); }
function csaSame_(a, b) { return a === b || (csaCore_(a) === csaCore_(b) && (!/^[A-Z]/.test(a) || !/^[A-Z]/.test(b) || a[0] === b[0])); }
function csaReqSet_(L, s, at, who) { L.forEach(r => csaReqSheet_().getRange(r.row, 8, 1, 3).setValues([[s, txt_(at), txt_(who)]])); }
function csaReqHit_(no, k, at, u, to) { try { if (!csaReqN_()) return; const L = csaReqs_().filter(r => r.s === '대기'), H = L.filter(r => r.k === k && csaSame_(r.no, no)); if (H.length) { csaReqSet_(H, '완료', at, u.s.name); if (to) H.forEach(r => csaReqSheet_().getRange(r.row, CRHEAD.length).setValue(txt_(to))); csaReqN_(L.length - H.length); } } catch (e) { console.log('작업 요청 완료 처리 실패: ' + e.message); } }
/** 하차·상차 표시를 취소하면 오늘 완료된 요청도 다시 남은 것으로 */
function csaReqBack_(no, k) { try { const L = csaReqs_(), day = stamp_().slice(0, 10), H = L.filter(r => r.s === '완료' && r.k === k && r.done.slice(0, 10) === day && csaSame_(r.no, no)).slice(-1); if (H.length) { csaReqSet_(H, '대기', '', ''); csaReqN_(L.filter(r => r.s === '대기').length + 1); } } catch (e) { console.log('작업 요청 되돌리기 실패: ' + e.message); } }
/** 관리자. d = {from, cid, list: [{no, k: 하차|상차|'', w: 할 일}]} */
function addCsaReq(token, d) {
  const u = csaAdmin_(token); if (u.bad) return u.bad;
  d = d || {}; const cache = CacheService.getScriptCache(), cid = 'crq_' + String(d.cid || '').slice(0, 40), from = String(d.from || '').trim().slice(0, 40), L = Array.isArray(d.list) ? d.list : [];
  if (!L.length) return { ok: false, message: '등록할 CSA를 선택해 주십시오.' }; if (L.length > 60) return { ok: false, message: '한 번에 60대까지 등록할 수 있습니다.' };
  const N = []; for (const q of L) { const no = csaNo_(q && q.no), k = csaWord_(String(q && q.k || '')), w = String(q && q.w || '').trim().slice(0, 120), to = String(q && q.to || '').trim().slice(0, 40); if (!/^[A-Z0-9][A-Z0-9-]{1,19}$/.test(no)) return { ok: false, message: 'CSA 번호를 확인해 주십시오.' }; if (k && CSDK.indexOf(k) < 0) return { ok: false, message: '하차 또는 상차를 선택해 주십시오.' }; if (!k && !w) return { ok: false, message: no + ': 할 일을 적어 주십시오.' }; N.push({ no: no, k: k, w: w, to: to }); }
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (d.cid && cache.get(cid)) return { ok: true, n: Number(cache.get(cid)) };
    const sh = csaReqSheet_(), open = csaReqs_().filter(r => r.s === '대기'), at = stamp_(); let id = nextId_(sh); const seen = {};
    const add = N.filter(q => { const key = [q.no, q.k, q.k ? '' : q.w].join('|'); if (seen[key] || open.some(r => r.no === q.no && r.k === q.k && (q.k || r.w === q.w))) return false; seen[key] = 1; return true; });
    if (!add.length) return { ok: false, message: '이미 등록되어 있는 요청입니다.' };
    if (!sh.getRange(1, CRHEAD.length).getDisplayValues()[0][0]) sh.getRange(1, CRHEAD.length).setValue(CRHEAD[CRHEAD.length - 1]).setFontWeight('bold');
    sh.getRange(sh.getLastRow() + 1, 1, add.length, CRHEAD.length).setValues(add.map(q => [id++, txt_(at), txt_(u.s.name), q.k, txt_(q.no), txt_(q.w), txt_(from), '대기', '', '', txt_(q.to)]));
    csaReqN_(open.length + add.length); if (d.cid) cache.put(cid, String(add.length), 21600);
    return { ok: true, n: add.length, skip: N.length - add.length };
  } finally { lock.releaseLock(); }
}
/** d = {id, op: done 완료 | open 다시 남은 것으로 | del 삭제(관리자)} */
function doneCsaReq(token, d) {
  d = d || {}; const op = String(d.op), u = op === 'del' ? csaAdmin_(token) : hazardUser_(token); if (u.bad) return u.bad;
  const to = { done: '완료', open: '대기', del: '삭제' }[op]; if (!to) return { ok: false, message: '다시 시도해 주십시오.' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const L = csaReqs_(), r = L.find(x => x.id === String(d.id)); if (!r || r.s === '삭제') return { ok: false, message: '이미 삭제된 요청입니다.' };
    /* 공정으로 불출해서 완료된 요청이면 CSA도 있던 자리로 되돌림 */
    if (op === 'open' && r.s === '완료' && r.k) { const o = csaOuts_(csaLog_(400)).filter(q => q[CL.KIND] === '반출' && q[CL.DK] === r.k && q[CL.AT] === r.done && csaSame_(q[CL.NO], r.no))[0]; if (o) { const b = csaBack_(u, o[CL.CID], true); if (!b.ok) return b; } }
    if (r.s !== to) { csaReqSet_([r], to, op === 'open' ? '' : stamp_(), op === 'open' ? '' : u.s.name); csaReqN_(L.filter(x => x.s === '대기' && x !== r).length + (op === 'open' ? 1 : 0)); }
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function csaAdmin_(token) { const u = hazardUser_(token); return u.bad || u.s.perms.users ? u : { bad: { ok: false, message: '관리자만 이용할 수 있습니다.' } }; }
function getCsa(token) {
  const u = hazardUser_(token); if (u.bad) return u.bad;
  const areas = csaAreas_(), day = stamp_().slice(0, 10); if (!areas.length) return { ok: true, ready: false, day: day };
  const log = csaLog_(400), sites = []; log.slice().reverse().forEach(r => { if (r[CL.SITE] && sites.indexOf(r[CL.SITE]) < 0 && sites.length < 30) sites.push(r[CL.SITE]); });
  /* 창고마다 마지막 하차와 마지막 상차 (반출된 CSA도 포함). 최근 기록에 없으면 지금 있는 CSA의 표시에서 찾음 */
  const rows = csaRows_(), last = {}, put = q => { const a = areas.find(y => String(q.loc).indexOf(y.n + ' ') === 0); if (!a) return; const o = last[a.n] = last[a.n] || {}; if (!o[q.k] || o[q.k].at < q.at) o[q.k] = q; };
  csaDocks_(log).reverse().forEach(r => put(csaDockOut_(r))); rows.forEach(x => { if (x.r[CS.DK]) put({ id: x.id, k: x.r[CS.DK], no: x.r[CS.NO], loc: x.r[CS.DK + 1], at: x.r[CS.DK + 2], who: x.r[CS.DK + 3] }); });
  return { ok: true, ready: true, day: day, last: last, areas: areas, st: csaBody_(csaStSheet_(), 4).filter(r => r[0]).map(r => ({ n: r[0], c: r[1], note: r[2], grp: r[3] })), sites: sites, to: csaTos_(), stock: csaStock_(), req: csaReqs_().filter(r => r.s === '대기' || (r.s === '완료' && r.done.slice(0, 10) === day)),
    items: rows.map(x => ({ id: x.id, no: x.r[CS.NO], area: x.r[CS.AREA], slot: x.r[CS.SLOT], st: x.r[CS.ST], memo: x.r[CS.MEMO], at: x.r[CS.AT], who: x.r[CS.WHO], dock: x.r[CS.DK] ? { k: x.r[CS.DK], loc: x.r[CS.DK + 1], at: x.r[CS.DK + 2], who: x.r[CS.DK + 3] } : null })),
    today: log.filter(r => r[CL.AT].slice(0, 10) === day && r[CL.KIND] !== '엑셀').length };
}
function csaOuts_(L) { const n = {}, o = []; for (let i = L.length - 1; i >= 0; i--) { const r = L[i], k = r[CL.CID]; if (r[CL.KIND] === CSBACK) n[k] = (n[k] || 0) + 1; else if (r[CL.KIND] === '반출' && n[k]) n[k]--; else o.push(r); } return o; }   // 취소한 반출을 뺀 기록. 최근 것부터
/** d = {day} 하루 기록, 또는 {id} CSA 한 대의 최근 기록, 또는 {out: true} 나간 것 전체 (반출, 그리고 올린 엑셀에서 빠진 것). 최근 500대 */
/** 신규 CSA: 앱에 처음 등록된 번호만. 전에 있었거나 나갔다 돌아온 번호, 잘못 등록해 지운 것은 뺌. 최근 것부터 */
function csaFresh_(L) {
  const seen = {}, last = {}, gone = {}, born = {}, R = [];
  csaOuts_(L).forEach(r => { const k = r[CL.CID]; if (k && !last[k]) last[k] = r; }); L.forEach(r => { if (r[CL.KIND] === CSDEL) gone[r[CL.CID]] = 1; });
  L.forEach(r => {
    const n = r[CL.NO], k = csaCore_(n), had = (seen[k] || []).some(v => csaSame_(v, n)); if (!had && r[CL.KIND] === '입고') { R.push(r); born[r[CL.CID]] = 1; }
    if (!(born[r[CL.CID]] && gone[r[CL.CID]])) { const q = seen[k] = seen[k] || []; if (q.indexOf(n) < 0) q.push(n); }
  });
  return R.filter(r => !gone[r[CL.CID]]).reverse().slice(0, 1000).map(r => { const z = last[r[CL.CID]] || r, out = z[CL.KIND] === '반출' || (z[CL.KIND] === '엑셀' && !z[CL.TO]); return { id: r[CL.CID], no: z[CL.NO], at: r[CL.AT], from: r[CL.TO], st: r[CL.ST1], who: r[CL.WHO], now: out ? '' : z[CL.TO], out: out ? z[CL.SITE] || '보낸 곳 적지 않음' : '', oat: out ? z[CL.AT] : '' }; });
}
function getCsaLog(token, d) {
  const u = hazardUser_(token); if (u.bad) return u.bad;
  d = d || {}; if (d.fresh) return u.s.perms.users ? { ok: true, list: csaFresh_(csaLog_(0)) } : { ok: false, message: '관리자만 이용할 수 있습니다.' };
  const L = csaLog_(0).reverse();
  if (d.out) return { ok: true, list: csaOuts_(L.slice().reverse()).filter(r => r[CL.KIND] === '반출' || (r[CL.KIND] === '엑셀' && r[CL.CID] && r[CL.FROM] && !r[CL.TO])).slice(0, 500).map(r => Object.assign(csaLogOut_(r), { cid: r[CL.CID] })) };
  return { ok: true, list: (d.id ? L.filter(r => r[CL.CID] === String(d.id)).slice(0, 20) : L.filter(r => r[CL.AT].slice(0, 10) === String(d.day))).map(csaLogOut_) };
}
/** 그날 끝났을 때의 현황: 지금 현황에서 그 뒤의 기록을 거꾸로 되돌림 (관리자, 엑셀용) */
function getCsaDay(token, day) {
  const u = csaAdmin_(token); if (u.bad) return u.bad;
  day = String(day || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > stamp_().slice(0, 10)) return { ok: false, message: '날짜를 확인해 주십시오.' };
  const now = {}, L = csaLog_(0); csaRows_().forEach(x => { now[x.id] = csaState_(x.r); });
  if (!L.length || L[0][CL.AT].slice(0, 10) > day) return { ok: false, message: '이 날짜에는 앱 기록이 없습니다.' };
  for (let i = L.length - 1; i >= 0 && L[i][CL.AT].slice(0, 10) > day; i--) { if (L[i][CL.A]) now[L[i][CL.CID]] = JSON.parse(L[i][CL.A]); else delete now[L[i][CL.CID]]; }
  return { ok: true, day: day, items: Object.keys(now).map(k => now[k]), log: (T => { const X = {}; T.forEach(r => { if (r[CL.KIND] === CSDEL) X[r[CL.CID]] = 1; }); return csaOuts_(T).reverse().filter(r => !(r[CL.KIND] === '입고' && X[r[CL.CID]])); })(L.filter(r => r[CL.AT].slice(0, 10) === day)).map(csaLogOut_), docks: csaDocks_(L).filter(r => r[CL.AT].slice(0, 10) === day).map(csaDockOut_), stock: csaStockDay_(day) };
}
/** op: in 입고 {no, area, slot, st, site, memo} / move 이동 {id, area, slot, st}. via: 'in' = 이미 있는 번호를 다른 칸에 새로 등록한 경우 / edit 상태·메모·번호 {id, st, memo, no} / out 반출 {id, site, memo} / del 잘못 등록한 것 삭제 {id} / dock 상·하차 표시 {id, dock} / undock 마지막 표시 취소 {id}. in·move·out 에도 dock(하차, 상차)을 함께 보낼 수 있음. was = 화면에서 보던 위치와 상태 */
function saveCsa(token, d) { const u = hazardUser_(token); return u.bad || csaSave_(u, d); }
/** 앱에 밀린 것을 한 번에 저장. 'new_'로 시작하는 임시 번호는 앞에서 저장한 새 번호로 바꿈. 하나가 거절되면 같은 CSA의 뒷일은 하지 않음 */
function saveCsaAll(token, list) {
  const u = hazardUser_(token); if (u.bad) return u.bad;
  const ids = {}, no = {}, out = []; (Array.isArray(list) ? list : []).slice(0, 30).forEach(d => {
    d = Object.assign({}, d); const k = String(d.id || ''); if (no[k]) { out.push({ ok: false, skip: true }); return; } if (d.op !== 'in' && ids[k]) d.id = ids[k]; if (Array.isArray(d.moves)) d.moves = d.moves.map(m => Object.assign({}, m, { id: ids[String(m && m.id)] || (m && m.id) }));
    let r; try { r = csaSave_(u, d); } catch (e) { r = { ok: false, message: '서버 오류: ' + e.message }; }
    if (!r.ok) no[k] = true; else if (d.op === 'in') ids[k] = r.id; out.push(r);
  });
  return { ok: true, list: out };
}
/** 여러 대를 한 번에 옮김 (자리 바꾸기, 줄 당기기). d = {op:'multi', k, moves:[{id, area, slot, was}], cid}. 하나라도 안 되면 모두 그대로 둠 */
function csaMulti_(u, d) {
  const cache = CacheService.getScriptCache(), cid = 'cs_' + String(d.cid || '').slice(0, 40), M = (Array.isArray(d.moves) ? d.moves : []).slice(0, 99), k = ['자리 바꾸기', '줄 당기기', '되돌리기'].indexOf(d.k) < 0 ? '' : d.k;
  if (!M.length || M.length !== (d.moves || []).length || new Set(M.map(m => String(m.id))).size !== M.length || new Set(M.map(m => m.area + '|' + m.slot)).size !== M.length) return { ok: false, message: '다시 시도해 주십시오.' };
  const areas = memo_('csaAreas', csaAreas_), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (d.cid && cache.get(cid)) return { ok: true, id: cache.get(cid) };
    const sh = csaSheet_(), lg = csaLogSheet_(), L = csaLive_(csaBody_(sh, CSCOLS)), n = Math.max(1, lg.getLastRow()), P = [];
    for (const m of M) {
      const x = L.find(y => y.id === String(m.id)); if (!x) return { ok: false, stale: true, message: '이미 반출되었거나 없는 CSA가 있습니다.' };
      const old = csaState_(x.r); if (String(m.was) !== [old.area, old.slot, old.st].join('|')) return { ok: false, stale: true, message: x.r[CS.WHO] + '님이 ' + old.no + ' 자리를 먼저 바꾸었습니다. 바뀐 내용을 확인해 주십시오.' };
      const a = areas.find(y => y.n === String(m.area)), s = String(m.slot || '').match(/^([A-Z])([1-9]\d?)$/);
      if (!a || !s || s[1].charCodeAt(0) - 65 >= a.cols || Number(s[2]) > a.rows || (csaDoor_(a.door) || {})[s[0]]) return { ok: false, message: '놓을 수 없는 자리가 있습니다.' };
      P.push({ x: x, old: old, b: Object.assign({}, old, { area: a.n, slot: s[0] }) });
    }
    const on = L.find(y => !P.some(p => p.x === y) && P.some(p => p.b.area === y.r[CS.AREA] && p.b.slot === y.r[CS.SLOT])); if (on) return { ok: false, stale: true, message: on.r[CS.SLOT] + '에는 ' + on.r[CS.NO] + '이(가) 있습니다.' };
    const at = stamp_();
    P.forEach(p => sh.getRange(p.x.row, 1, 1, CSCOLS).setValues([[p.x.id, txt_(p.b.no), txt_(p.b.area), p.b.slot, txt_(p.b.st), txt_(p.b.memo), txt_(at), txt_(u.s.name), 'Y'].concat(csaTail_(p.x.r))]));
    P.forEach((p, i) => lg.appendRow(csaLogRow_(n + i, at, '이동', p.old, p.b, '', k, u, p.x.id, '')));
    if (d.cid) cache.put(cid, String(P[0].x.id), 21600);
    return { ok: true, id: String(P[0].x.id) };
  } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
}
/** 반출(공정 불출)을 취소하고 있던 자리로 되돌림. 부르는 쪽에서 잠금. keep이면 작업 요청은 건드리지 않음 */
function csaBack_(u, id, keep) {
  const sh = csaSheet_(), lg = csaLogSheet_(), all = csaBody_(sh, CSCOLS), L = csaLive_(all), log = csaLog_(0), i = all.findIndex(r => String(r[CS.ID]) === String(id)), o = csaOuts_(log).find(r => r[CL.CID] === String(id));
  if (i < 0 || !o || o[CL.KIND] !== '반출' || !o[CL.A] || L.some(y => y.id === String(id))) return { ok: false, stale: true, message: '되돌릴 반출 기록이 없습니다.' };
  const b = JSON.parse(o[CL.A]), a = csaAreas_().find(y => y.n === b.area), m = String(b.slot).match(/^([A-Z])(\d+)$/), dup = L.find(y => y.r[CS.NO] === b.no), on = L.find(y => y.r[CS.AREA] === b.area && y.r[CS.SLOT] === b.slot);
  if (dup) return { ok: false, message: b.no + '은(는) ' + csaLoc_(csaState_(dup.r)) + '에 이미 있습니다.' };
  if (on) return { ok: false, message: '있던 자리(' + csaLoc_(b) + ')에 ' + on.r[CS.NO] + '이(가) 있습니다. 그 CSA를 먼저 옮기거나, 다른 빈칸에 새로 등록해 주십시오.' };
  if (!a || !m || m[1].charCodeAt(0) - 65 >= a.cols || Number(m[2]) > a.rows || (csaDoor_(a.door) || {})[b.slot]) return { ok: false, message: '있던 자리가 없어졌습니다. 다른 빈칸에 새로 등록해 주십시오.' };
  const at = stamp_(), D = csaDocks_(log).filter(r => r[CL.CID] === String(id)), q = D[D.length - (o[CL.DK] ? 2 : 1)], p = q && csaDockOut_(q);
  sh.getRange(i + 2, 1, 1, CSCOLS).setValues([[id, txt_(b.no), txt_(b.area), b.slot, txt_(b.st), txt_(b.memo), txt_(at), txt_(u.s.name), 'Y'].concat(p ? [p.k, txt_(p.loc), txt_(p.at), txt_(p.who)] : ['', '', '', ''])]);
  lg.appendRow(csaLogRow_(Math.max(1, lg.getLastRow()), at, CSBACK, null, b, '', '있던 자리로 되돌림', u, id, o[CL.DK]));
  if (!keep && o[CL.DK]) csaReqBack_(b.no, o[CL.DK]);
  return { ok: true, id: String(id), loc: csaLoc_(b) };
}
function csaSave_(u, d) {
  if (d && d.op === 'multi') return csaMulti_(u, d);
  if (d && d.op === 'back') { const k = LockService.getScriptLock(); k.waitLock(20000); try { return csaBack_(u, d.id); } finally { SpreadsheetApp.flush(); k.releaseLock(); } }
  d = d || {}; const op = String(d.op), cache = CacheService.getScriptCache(), cid = 'cs_' + String(d.cid || '').slice(0, 40); if (['in', 'move', 'edit', 'out', 'del', 'dock', 'undock'].indexOf(op) < 0) return { ok: false, message: '다시 시도해 주십시오.' };
  if (d.cid && cache.get(cid)) return { ok: true, id: cache.get(cid) };
  const site = String(d.site || '').trim().slice(0, 40), memo = String(d.memo || '').trim().slice(0, 200), areas = op === 'in' || op === 'move' ? memo_('csaAreas', csaAreas_) : [], sts = op === 'in' || op === 'move' || op === 'edit' ? memo_('csaSts', () => csaBody_(csaStSheet_(), 1).map(r => r[0])) : [];
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (d.cid && cache.get(cid)) return { ok: true, id: cache.get(cid) };
    /* 읽기를 먼저 모두 끝낸 다음 한꺼번에 씀 (읽기와 쓰기가 섞이면 구글이 그때마다 기다림) */
    const sh = csaSheet_(), lg = csaLogSheet_(), all = csaBody_(sh, CSCOLS), n = Math.max(1, lg.getLastRow());
    const L = csaLive_(all), x = op === 'in' ? null : L.find(y => y.id === String(d.id)), old = x ? csaState_(x.r) : null, no = csaNo_(d.no);
    if (op !== 'in' && !x) return { ok: false, stale: true, message: '이미 반출되었거나 없는 CSA입니다.' };
    if (x && d.was != null && String(d.was) !== [old.area, old.slot, old.st].join('|')) return { ok: false, stale: true, message: x.r[CS.WHO] + '님이 먼저 바꾸었습니다. 바뀐 내용을 확인해 주십시오.' };
    const dk = op === 'edit' || op === 'undock' || op === 'del' ? '' : csaWord_(String(d.dock || '')); if ((dk || op === 'dock') && CSDK.indexOf(dk) < 0) return { ok: false, message: '하차 또는 상차를 선택해 주십시오.' };
    if (dk) csaHead_();
    if (op === 'dock' || op === 'undock') {
      const at = stamp_(), mine = op === 'undock' ? csaDocks_(csaLog_(0)).filter(r => r[CL.CID] === x.id) : []; if (op === 'undock' && !mine.length) return { ok: false, stale: true, message: '취소할 표시가 없습니다.' };
      const p = mine.length > 1 ? csaDockOut_(mine[mine.length - 2]) : null;
      sh.getRange(x.row, CS.DK + 1, 1, 4).setValues([op === 'dock' ? [dk, txt_(csaLoc_(old)), txt_(at), txt_(u.s.name)] : p ? [p.k, txt_(p.loc), txt_(p.at), txt_(p.who)] : ['', '', '', '']]);
      lg.appendRow(csaLogRow_(n, at, op === 'dock' ? dk : CSUNDO, old, old, '', op === 'undock' ? mine[mine.length - 1][CL.DK] + ' 표시를 취소함' : '', u, x.id, dk));
      if (op === 'dock') csaReqHit_(old.no, dk, at, u); else csaReqBack_(old.no, mine[mine.length - 1][CL.DK]);
      if (d.cid) cache.put(cid, String(x.id), 21600);
      return { ok: true, id: x.id };
    }
    const b = op === 'out' || op === 'del' ? null : Object.assign({}, old || {});
    if (op === 'in' || (op === 'edit' && d.no != null)) {
      if (!/^[A-Z0-9][A-Z0-9-]{1,19}$/.test(no)) return { ok: false, message: 'CSA 번호는 영문, 숫자, - 로 입력해 주십시오.' };
      const dup = L.find(y => y !== x && y.r[CS.NO] === no); if (dup) return { ok: false, dup: op === 'in', message: no + '은(는) ' + csaLoc_(csaState_(dup.r)) + '에 이미 있습니다.' + (op === 'in' ? ' 이 자리에 있는 것이 맞으면 이 자리로 옮기기를 눌러 주십시오.' : '') };
      b.no = no;
    }
    if (op === 'in' || op === 'move') {
      const a = areas.find(y => y.n === String(d.area)), m = String(d.slot || '').match(/^([A-Z])([1-9]\d?)$/);
      if (!a || !m || m[1].charCodeAt(0) - 65 >= a.cols || Number(m[2]) > a.rows) return { ok: false, message: '옮길 칸을 선택해 주십시오.' };
      if ((csaDoor_(a.door) || {})[m[0]]) return { ok: false, message: '문이나 시설 자리에는 놓을 수 없습니다.' };
      const on = L.find(y => y !== x && y.r[CS.AREA] === a.n && y.r[CS.SLOT] === m[0]); if (on) return { ok: false, stale: true, message: '그 칸에는 ' + on.r[CS.NO] + '이(가) 있습니다.' };
      b.area = a.n; b.slot = m[0];
    }
    if (b && (op !== 'move' || d.st != null)) { b.st = String(d.st || ''); if (sts.indexOf(b.st) < 0) return { ok: false, message: '상태를 선택해 주십시오.' }; }
    if (op === 'in' || op === 'edit') b.memo = memo;
    if (op === 'move' && b.area === old.area && b.slot === old.slot) return { ok: false, message: '지금 있는 칸입니다.' };
    if (op === 'edit' && ['no', 'st', 'memo'].every(k => b[k] === old[k])) return { ok: true };
    const at = stamp_(), id = x ? x.id : all.reduce((q, r) => Math.max(q, Number(r[0]) || 0), 0) + 1, row = b ? [id, txt_(b.no), txt_(b.area), b.slot, txt_(b.st), txt_(b.memo), txt_(at), txt_(u.s.name), 'Y'] : null, tail = dk ? [dk, txt_(csaLoc_(b || old)), txt_(at), txt_(u.s.name)] : x ? csaTail_(x.r) : ['', '', '', '']; if (row) row.push(...tail);
    if (!x) sh.appendRow(row); else if (b) sh.getRange(x.row, 1, 1, CSCOLS).setValues([row]); else sh.getRange(x.row, CS.AT + 1, 1, 7).setValues([[txt_(at), txt_(u.s.name), 'N'].concat(tail)]);
    const kind = { in: '입고', move: '이동', out: '반출', del: CSDEL, edit: b && old && b.st !== old.st ? '상태' : '수정' }[op];
    lg.appendRow(csaLogRow_(n, at, kind, old, b, op === 'in' || op === 'out' ? site : '', op === 'move' ? (d.via === 'in' ? '새로 등록해서 이전 자리에서 뺌' : '') : op === 'edit' && b.no !== old.no ? '번호 수정: ' + old.no + ' → ' + b.no : memo, u, id, dk));
    if (dk) csaReqHit_((b || old).no, dk, at, u, op === 'out' ? site : ''); else if (op === 'in') csaReqHit_(b.no, '하차', at, u); else if (op === 'del' && x.r[CS.DK]) csaReqBack_(old.no, x.r[CS.DK]);
    if (d.cid) cache.put(cid, String(id), 21600);
    return { ok: true, id: String(id) };
  } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
}
/** 구역 (관리자): op add {n, rows, cols, xl, door} / edit / del {n}. xl = 내려받는 엑셀에 넣을지, door = 문·시설 표시 */
function saveCsaArea(token, d) {
  const u = csaAdmin_(token); if (u.bad) return u.bad;
  d = d || {}; const n = String(d.n || '').trim().replace(/\s+/g, ' '), rows = Math.round(Number(d.rows)), cols = Math.round(Number(d.cols == null ? 6 : d.cols)), key = v => v.replace(/\s/g, '').toUpperCase();
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const L = csaAreas_(); if (!L.length) return { ok: false, message: '배치도를 먼저 만들어 주십시오.' };
    if (d.op !== 'del' && !(rows >= 1 && rows <= 60 && cols >= 2 && cols <= 26)) return { ok: false, message: '줄 수는 1~60, 칸 수는 2~26 사이로 입력해 주십시오.' };
    const door = String(d.door || '').split(/[,\n]+/).map(t => t.trim()).filter(Boolean).map(t => { const k = t.indexOf('='); return k < 0 ? t.toUpperCase() : t.slice(0, k).trim().toUpperCase() + '=' + t.slice(k + 1).trim(); }).join(', '), dm = d.op === 'del' ? {} : csaDoor_(door, rows, cols), dk = Object.keys(dm || {});
    if (d.op !== 'del' && (!dm || door.length > 400)) return { ok: false, message: '문·시설 표시는 A4:D4=게시판, 우1:우2=셔터문 처럼 쉼표로 나누어 적어 주십시오.' };
    if (d.op === 'add') {
      if (!n || n.length > 30 || /[|<>]/.test(n)) return { ok: false, message: '구역 이름을 30자 이내로 입력해 주십시오.' };
      if (L.some(a => key(a.n) === key(n))) return { ok: false, message: '같은 이름의 구역이 있습니다.' };
      if (L.length >= 20) return { ok: false, message: '구역은 20곳까지 만들 수 있습니다.' };
      L.push({ n: n, rows: rows, cols: cols, own: true, xl: d.xl !== false, door: door });
    } else {
      const a = L.find(x => x.n === String(d.n)); if (!a) return { ok: false, message: '구역을 찾을 수 없습니다.' };
      if (d.op === 'del' && L.length < 2) return { ok: false, message: '구역이 하나는 있어야 합니다.' };
      const used = csaRows_().filter(x => x.r[CS.AREA] === a.n).map(x => x.r[CS.SLOT]);
      if (d.op === 'del') { if (used.length) return { ok: false, message: 'CSA ' + used.length + '대가 있습니다. 모두 옮긴 뒤 삭제해 주십시오.' }; L.splice(L.indexOf(a), 1); }
      else { const m = used.reduce((v, x) => Math.max(v, Number(x.slice(1))), 0), c = used.reduce((v, x) => Math.max(v, x.charCodeAt(0) - 64), 0);
        if (rows < m) return { ok: false, message: m + '번 줄에 CSA가 있어 그보다 줄일 수 없습니다.' }; if (cols < c) return { ok: false, message: String.fromCharCode(64 + c) + '칸에 CSA가 있어 그보다 줄일 수 없습니다.' }; const on = dk.find(k => used.indexOf(k) >= 0); if (on) return { ok: false, message: on + ' 칸에 CSA가 있어 문·시설로 바꿀 수 없습니다.' }; a.rows = rows; a.cols = cols; a.door = door; a.xl = d.xl !== false; }
    }
    if (L.reduce((v, a) => v + a.rows * a.cols, 0) > 4000) return { ok: false, message: '모든 구역의 칸이 4,000칸을 넘을 수 없습니다.' };
    csaAreaPut_(L); return { ok: true };
  } finally { lock.releaseLock(); }
}
/** 엑셀 올리기 (관리자)
 *  처음: d = {areas:[{n, rows, cols, door}], st:[{n, c, note, grp}], items:[{no, area, slot, st}], stock:[{t, r, c, v, sum}]} 로 배치도를 만듦
 *  그 뒤: d = {v:2, inc:[구역 이름], items:[{no, area, slot, st, memo}], stock:[{t, r, c, v, was}]}. 앱에서 내려받아 고친 엑셀. inc 에 없는 구역과 배치도는 그대로 둠 */
function importCsa(token, d) {
  const u = csaAdmin_(token); if (u.bad) return u.bad;
  d = d || {}; const v2 = d.v === 2, items = (Array.isArray(d.items) ? d.items : []).map(i => Object.assign({}, i, { no: csaNo_(i.no) })), okA = {}, seen = {}, cell = {};
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const now = csaAreas_(); if (!v2 && now.length) return { ok: false, message: '이미 만든 배치도가 있습니다. 앱에서 내려받은 일일재고 엑셀을 올려 주십시오.' }; if (v2 && !now.length) return { ok: false, message: '배치도를 먼저 만들어 주십시오.' };
    const areas = v2 ? now.filter(a => (d.inc || []).indexOf(a.n) >= 0) : Array.isArray(d.areas) ? d.areas : [], st = v2 ? csaBody_(csaStSheet_(), 1).map(r => ({ n: r[0] })) : Array.isArray(d.st) ? d.st : [];
    if (!areas.length || !st.length || areas.length > 40 || st.length > 40 || items.length > 2000) return { ok: false, message: '엑셀에서 배치도를 찾지 못했습니다.' };
    areas.forEach(a => { okA[a.n] = { a: a, door: csaDoor_(a.door) || {} }; });
    for (const i of items) {
      const no = String(i.no), slot = String(i.slot), at = i.area + ' ' + slot, m = slot.match(/^([A-Z])([1-9]\d?)$/), q = okA[i.area]; if (!no || no.length > 20 || (v2 && !/^[A-Z0-9][A-Z0-9-]{1,19}$/.test(no))) return { ok: false, message: 'CSA 번호를 확인해 주십시오. (' + no.slice(0, 20) + ')' };
      if (!q || !m || m[1].charCodeAt(0) - 64 > q.a.cols || Number(m[2]) > q.a.rows) return { ok: false, message: no + ': 배치도에 없는 칸입니다. (' + at.slice(0, 40) + ')' }; if (q.door[slot]) return { ok: false, message: no + ': 문이나 시설 자리입니다. (' + at + ')' };
      if (v2 && i.st && !st.some(x => x.n === i.st)) return { ok: false, message: no + ': 없는 상태입니다. (' + String(i.st).slice(0, 20) + ')' };
      if (seen[no]) return { ok: false, message: no + '이(가) 엑셀에 두 번 있습니다. 한 곳을 지우고 다시 올려 주십시오.' }; if (cell[at]) return { ok: false, message: at + ' 칸에 ' + cell[at] + '와(과) ' + no + '이(가) 겹칩니다.' }; seen[no] = 1; cell[at] = no;
    }
    const L = csaRows_(), stay = x => v2 && !okA[x.r[CS.AREA]];   // 엑셀에 넣지 않은 창고에 있던 번호가 엑셀에 있으면 옮긴 것으로 봄 (아래에서 이동으로 기록)
    if (v2 && Array.isArray(d.stock) && d.stock.length) { const q = csaStockPut_(d.stock, u); if (!q.ok) return q; }
    if (!v2) {
      csaAreaPut_(areas.map(a => ({ n: a.n, rows: a.rows, cols: a.cols, door: a.door || '' })));
      csaPut_(csaStSheet_(), st.map(x => [txt_(x.n), /^#[0-9A-F]{6}$/i.test(x.c) ? x.c : '', txt_(x.note), txt_(x.grp)]), 4);
      if (Array.isArray(d.stock) && d.stock.length) { const own = {}; csaStock_().forEach(x => { if (x.own) own[x.t] = 1; }); csaPut_(csaStockSheet_(), d.stock.slice(0, 200).map(x => [txt_(x.t), txt_(x.r), txt_(x.c), x.v === '' || x.v == null ? '' : Number(x.v) || 0, txt_(x.sum), '', '', x.own || own[String(x.t)] ? 'Y' : '']), CTCOLS); }
    }
    const sh = csaSheet_(), at = stamp_(), have = {}, rows = [], lg = csaLogSheet_(), log = []; let id = nextId_(sh), n = Math.max(1, lg.getLastRow());
    L.forEach(x => { have[x.r[CS.NO]] = x; });
    const note = (a, b, k) => log.push(csaLogRow_(n++, at, '엑셀', a, b, '', '', u, k));
    items.forEach(i => { const x = have[i.no], a = x ? csaState_(x.r) : null, b = { no: String(i.no), area: i.area, slot: i.slot, st: String(i.st || ''), memo: i.memo != null ? String(i.memo).trim().slice(0, 200) : a ? a.memo : '' }, k = x ? x.id : id++, same = a && ['area', 'slot', 'st', 'memo'].every(q => a[q] === b[q]);
      if (!same) note(a, b, k); rows.push([k, txt_(b.no), txt_(b.area), b.slot, txt_(b.st), txt_(b.memo), txt_(same ? x.r[CS.AT] : at), txt_(same ? x.r[CS.WHO] : u.s.name), 'Y'].concat(x ? csaTail_(x.r) : ['', '', '', ''])); });
    L.filter(x => !seen[x.r[CS.NO]]).forEach(x => { const r = x.r; if (stay(x)) { rows.push([x.id, txt_(r[1]), txt_(r[2]), r[3], txt_(r[4]), txt_(r[5]), txt_(r[6]), txt_(r[7]), 'Y'].concat(csaTail_(r))); return; } note(csaState_(r), null, x.id); });
    /* 번호가 다시 쓰이지 않도록 반출된 줄도 남김 */
    const gone = csaBody_(sh, CSCOLS).filter(r => r[0] && !rows.some(q => String(q[0]) === r[0])).map(r => [Number(r[0]), txt_(r[1]), txt_(r[2]), r[3], txt_(r[4]), txt_(r[5]), txt_(r[6]), txt_(r[7]), 'N'].concat(csaTail_(r)));
    csaPut_(sh, rows.concat(gone), CSCOLS);
    if (log.length) lg.getRange(lg.getLastRow() + 1, 1, log.length, CLCOLS).setValues(log);
    return { ok: true, n: items.length, changed: log.length };
  } finally { lock.releaseLock(); }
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

/* ===================== 개선 제안 (건의사항 탭) =====================
 * 익명: 작성자는 어디에도 기록하지 않음. I열부터 바라는 점, 사진ID, 개선 후 사진ID */
const POST_MORE = ['바라는 점', '사진ID', '개선 후 사진ID'];
function postMore_(sh) { if (sh.getRange(1, 11).getDisplayValues()[0][0] !== POST_MORE[2]) sh.getRange(1, 9, 1, 3).setValues([POST_MORE]); }
function readPosts_(s) { return memo_('post', readPostsAll_).filter(p => p.visible || s.perms.answer); }
function readPostsAll_() {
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
      updated: fmt(r[7]), comments: comments[String(r[0])] || [], idea: String(r[8] || ''), n: hzIds_(r[9]).length, dn: hzIds_(r[10]).length
    }))
    .reverse();
}

function addPost(token, post) {
  const s = session_(token);
  if (!s || s.mustChange || !s.perms.post) return { ok: false, message: '제안을 등록할 권한이 없습니다. 직원 로그인 후 등록해 주십시오.' };
  const title = clean_(post && post.title, 80), body = clean_(post && post.body, 2000), idea = clean_(post && post.idea, 1000);
  const category = CONFIG.CATEGORIES.indexOf(post && post.category) >= 0 ? post.category : '기타';
  if (!title || !body) return { ok: false, message: '제목과 내용을 입력하세요.' };

  // 도배 방지 (세션 기준, 사번은 기록하지 않음)
  const cache = CacheService.getScriptCache(), cid = 'po_' + String(post.cid || '').slice(0, 40), old = post.cid && cache.get(cid); if (old) return { ok: true, id: old };
  const key = 'cnt_' + token;
  const cnt = Number(cache.get(key) || 0);
  if (cnt >= CONFIG.MAX_POSTS_PER_HOUR) return { ok: false, message: '잠시 후 다시 등록해 주세요.' };
  const p = Array.isArray(post.photos) && post.photos.length ? hazardPhotos_(post.photos, '제안_' + stamp_().slice(0, 10)) : { ids: [] }; if (p.message) return { ok: false, message: p.message };

  const lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (e) { hzTrash_(p.ids); throw e; }
  try {
    const again = post.cid && cache.get(cid); if (again) { hzTrash_(p.ids); return { ok: true, id: again }; }
    const sh = sheet_(SHEET.POST); postMore_(sh);
    const ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().flat().map(Number).filter(n => n) : [];
    const id = (ids.length ? Math.max.apply(null, ids) : 0) + 1;
    const now = new Date();
    sh.appendRow([id, now, category, title, body, '접수', 'Y', now, idea, txt_(p.ids.join(',')), '']);
    cache.put(key, String(cnt + 1), 3600); if (post.cid) cache.put(cid, String(id), 21600);
    return { ok: true, id: String(id) };
  } finally { lock.releaseLock(); }
}

function getPostPhoto(token, id, after, i) {
  const s = session_(token);
  if (!s || s.mustChange || s.guest || !s.perms.voice) return { ok: false, message: '사진을 볼 권한이 없습니다.' };
  const r = rows_(SHEET.POST, true).find(x => String(x[0]) === String(id)), fid = r && (String(r[6]) !== 'N' || s.perms.answer) && hzIds_(r[after ? 10 : 9])[Number(i)];
  return fid ? { ok: true, data: Utilities.base64Encode(DriveApp.getFileById(fid).getBlob().getBytes()) } : { ok: false, message: '사진을 찾을 수 없습니다.' };
}

function addComment(token, id, text, status, photos) {
  const s = session_(token);
  if (!s || s.mustChange || !s.perms.answer) return { ok: false, message: '답변 권한이 없습니다.' };
  text = clean_(text, 2000);
  if (status && CONFIG.STATUSES.indexOf(status) < 0) status = '';
  if (!text && !status) return { ok: false, message: '답변 내용이나 상태를 입력하세요.' };
  const p = Array.isArray(photos) && photos.length ? hazardPhotos_(photos, '제안개선_' + String(id)) : { ids: [] }; if (p.message) return { ok: false, message: p.message };

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const row = findPostRow_(id);
    if (!row) { hzTrash_(p.ids); return { ok: false, message: '제안을 찾을 수 없습니다.' }; }
    const now = new Date();
    const sh = sheet_(SHEET.POST);
    const before = String(sh.getRange(row, 6).getValue());
    const changed = status && status !== before ? status : '';
    sheet_(SHEET.COMMENT).appendRow([String(id), now, s.name + ' (' + s.role + ')', text, changed]);
    if (changed) sh.getRange(row, 6).setValue(changed);
    sh.getRange(row, 8).setValue(now);
    if (p.ids.length) { postMore_(sh); const c = sh.getRange(row, 11), a = hzIds_(c.getDisplayValues()[0][0]); c.setValue(txt_(a.concat(p.ids).slice(0, 8).join(','))); }
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function setPostVisible(token, id, visible) {
  const s = session_(token);
  if (!s || s.mustChange || !s.perms.answer) return { ok: false, message: '변경 권한이 없습니다.' };
  const row = findPostRow_(id);
  if (!row) return { ok: false, message: '제안을 찾을 수 없습니다.' };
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
      dept: u.r[U.DEPT], joined: u.r[U.JOINED], last: u.r[U.LAST], email: u.r[U.EMAIL], initial: !isHashed_(u.r[U.PW]), chat: chatOk_(u), me: u.sabun === s.sabun })),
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
  sh.getRange(u.row, U.CHAT + 1).setValue(perms_(role).transfer && (d.chat === undefined ? chatOk_(u) : d.chat === true) ? 'Y' : 'N');
  xferBump_();   // 대화 상대 목록도 바로 바뀌게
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
    userSheet_().appendRow(["'" + sabun, "'" + pw, clean_(d.name, 20), d.role, ST.OK, clean_(d.dept, 30), new Date(), '', String(d.email || '').trim(), d.email ? 'Y' : 'N', d.chat === true && perms_(d.role).transfer ? 'Y' : 'N']);
    xferBump_();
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
  userSheet_().deleteRow(u.row); xferBump_();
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
