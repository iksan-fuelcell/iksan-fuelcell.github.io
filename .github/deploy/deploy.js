// 서버 코드(apps-script/Code.gs)를 Apps Script 에 올리고 기존 웹앱 주소 그대로 새 버전을 배포
// 필요한 값: 비밀 보관함의 APPS_SCRIPT_KEY = {"scriptId":"…","auth":{…}}
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const REPO = process.env.REPO_DIR || path.join(__dirname, '..', '..'), CLASP = process.env.CLASP_BIN || path.join(__dirname, 'node_modules', '.bin', 'clasp');
const stop = m => { console.log('::error::' + m); process.exit(1); };
const norm = s => s.replace(/^\uFEFF/, '').replace(/\r/g, '').split('\n').map(x => x.trimEnd()).join('\n').trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function alive(url) {
  await sleep(Number(process.env.WAIT_MS || 15000));   // 새 버전이 적용될 때까지
  for (let i = 0; i < 6; i++) {
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ action: 'getBrand', args: [] }) });
      const d = JSON.parse(await r.text()); if (d && d.team) return true;
    } catch (e) {}
    await sleep(Number(process.env.WAIT_MS || 5000));
  }
  return false;
}

(async () => {
  if (!process.env.APPS_SCRIPT_KEY) { console.log('::notice::APPS_SCRIPT_KEY 가 아직 없어 배포하지 않았습니다.'); return; }
  let key; try { key = JSON.parse(process.env.APPS_SCRIPT_KEY); } catch (e) { stop('APPS_SCRIPT_KEY 값이 올바르지 않습니다. 연결 프로그램을 다시 실행해 붙여넣어 주십시오.'); }
  if (!key.scriptId || !key.auth) stop('APPS_SCRIPT_KEY 에 필요한 값이 없습니다.');
  // 기록에 비밀 값이 남지 않게 가림
  (function mask(o) { if (o && typeof o === 'object') Object.values(o).forEach(mask); else if (typeof o === 'string' && o.length > 15) console.log('::add-mask::' + o); })(key);

  const url = (fs.readFileSync(path.join(REPO, 'config.js'), 'utf8').match(/https:\/\/script\.google\.com\/macros\/s\/([\w-]+)\/exec/) || []);
  if (!url[1]) stop('config.js 에서 웹앱 주소를 찾을 수 없습니다.');
  const code = fs.readFileSync(path.join(REPO, 'apps-script', 'Code.gs'), 'utf8');

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gas-')), auth = path.join(dir, 'auth.json'), work = path.join(dir, 'src'); fs.mkdirSync(work);
  fs.writeFileSync(auth, JSON.stringify(key.auth), { mode: 0o600 });
  fs.writeFileSync(path.join(work, '.clasp.json'), JSON.stringify({ scriptId: key.scriptId }));
  const clasp = (...a) => { try { return execFileSync(CLASP, ['--auth', auth, ...a], { cwd: work, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); }
    catch (e) { stop('clasp ' + a[0] + ' 실패: ' + String(e.stderr || e.message).trim().split('\n').slice(0, 5).join(' / ')); } };
  try {
    // 1) 이 프로젝트에 홈페이지가 쓰는 배포가 있는지
    const deps = JSON.parse(clasp('list-deployments', '--json').replace(/^[^[]*/, '')), dep = deps.find(d => d.deploymentId === url[1]);
    if (!dep) stop('이 Apps Script 에는 홈페이지가 쓰는 배포가 없습니다. 다른 프로젝트를 연결한 것 같습니다.');
    const before = dep.versionNumber;
    // 2) 지금 코드를 받아 확인
    clasp('pull');
    const files = fs.readdirSync(work), js = files.filter(f => /\.(js|gs)$/.test(f) && /function doPost\s*\(/.test(fs.readFileSync(path.join(work, f), 'utf8')));
    if (js.length !== 1) stop('서버 코드 파일을 정확히 하나 찾지 못했습니다 (' + js.length + '개).');
    const target = path.join(work, js[0]), now = norm(fs.readFileSync(target, 'utf8'));
    const git = (...a) => execFileSync('git', ['-C', REPO, ...a], { encoding: 'utf8', maxBuffer: 1 << 26 });
    const known = git('log', '--format=%H', '--', 'apps-script/Code.gs').trim().split('\n').some(h => { try { return norm(git('show', h + ':apps-script/Code.gs')) === now; } catch (e) { return false; } });
    if (!known) stop('Apps Script 에 직접 고친 내용이 있어 덮어쓰지 않고 멈췄습니다.');
    // 3) 웹앱 설정 확인: 이 설정이 없으면 주소가 열리지 않음
    const mf = path.join(work, 'appsscript.json'), m = JSON.parse(fs.readFileSync(mf, 'utf8')), want = { executeAs: 'USER_DEPLOYING', access: 'ANYONE_ANONYMOUS' };
    if (m.webapp && (m.webapp.executeAs !== want.executeAs || m.webapp.access !== want.access)) stop('웹앱 설정이 예상과 다릅니다: ' + JSON.stringify(m.webapp));
    if (!m.webapp) { m.webapp = want; fs.writeFileSync(mf, JSON.stringify(m, null, 2)); }
    // 4) 올리고 배포
    fs.writeFileSync(target, code);
    clasp('push', '--force');
    clasp('update-deployment', url[1], '--description', 'auto ' + String(process.env.GITHUB_SHA || '').slice(0, 7));
    // 5) 열리는지 확인, 안 되면 이전 버전으로 되돌림
    if (await alive(url[0])) { console.log('배포 완료'); return; }
    if (before) { clasp('update-deployment', url[1], '--versionNumber', String(before), '--description', 'rollback'); stop('새 버전이 응답하지 않아 이전 버전(' + before + ')으로 되돌렸습니다.'); }
    stop('새 버전이 응답하지 않습니다.');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
})().catch(e => stop(e.message));
// 다시 배포: 1
